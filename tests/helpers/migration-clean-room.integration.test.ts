import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, describe, expect, it } from "vitest";
import { Pool } from "pg";

import { getTestDatabaseUrl } from "./test-database";

async function executeMigrationFile(pool: Pool, filename: string) {
  const source = await readFile(
    path.join(process.cwd(), "drizzle", filename),
    "utf8",
  );
  for (const statement of source.split("--> statement-breakpoint")) {
    if (statement.trim()) await pool.query(statement);
  }
}

describe.skipIf(process.env.FINANCE_INTEGRATION_TESTS !== "1")(
  "durable debt migration clean room",
  () => {
    const databaseName = `accounting_migration_${randomUUID().replaceAll(
      "-",
      "",
    )}`;
    const targetUrl = new URL(getTestDatabaseUrl());
    targetUrl.pathname = `/${databaseName}`;
    const adminUrl = new URL(getTestDatabaseUrl());
    adminUrl.pathname = "/postgres";
    const adminPool = new Pool({ connectionString: adminUrl.toString() });
    let migratedPool: Pool | undefined;

    afterAll(async () => {
      await migratedPool?.end();
      await adminPool.query(`DROP DATABASE IF EXISTS "${databaseName}"`);
      await adminPool.end();
    });

    it("applies every migration to a blank database and enforces new write safety", async () => {
      await adminPool.query(`CREATE DATABASE "${databaseName}"`);
      migratedPool = new Pool({ connectionString: targetUrl.toString() });
      const db = drizzle(migratedPool);

      await migrate(db, {
        migrationsFolder: path.join(process.cwd(), "drizzle"),
      });

      const partialStatus = await migratedPool.query(
        "SELECT 1 FROM pg_enum WHERE enumtypid = 'expense_status'::regtype AND enumlabel = 'partial'",
      );
      const debtMonthIndex = await migratedPool.query(
        "SELECT 1 FROM pg_indexes WHERE indexname = 'planned_expenses_budget_debt_idx'",
      );
      const paymentKeyIndex = await migratedPool.query(
        "SELECT 1 FROM pg_indexes WHERE indexname = 'debt_payments_user_idempotency_idx'",
      );
      const constraints = await migratedPool.query(
        "SELECT conname FROM pg_constraint WHERE conname IN ('planned_expenses_status_paid_amount', 'debt_payments_amount_positive')",
      );

      expect(partialStatus.rowCount).toBe(1);
      expect(debtMonthIndex.rowCount).toBe(1);
      expect(paymentKeyIndex.rowCount).toBe(1);
      expect(constraints.rows.map((row) => row.conname).toSorted()).toEqual([
        "debt_payments_amount_positive",
        "planned_expenses_status_paid_amount",
      ]);

      await migratedPool.query(
        "INSERT INTO users (id, email) VALUES ('migration-user', 'migration@example.com')",
      );
      const budget = await migratedPool.query(
        "INSERT INTO monthly_budgets (user_id, month, income_cents) VALUES ('migration-user', '2026-07', 100000) RETURNING id",
      );
      const debt = await migratedPool.query(
        "INSERT INTO debts (user_id, name, total_cents, remaining_cents, monthly_installment_cents) VALUES ('migration-user', 'Migration debt', 10000, 10000, 10000) RETURNING id",
      );
      const values = [budget.rows[0].id, debt.rows[0].id];

      await expect(
        migratedPool.query(
          "INSERT INTO planned_expenses (budget_id, user_id, debt_id, category, concept, amount_cents, paid_amount_cents, status) VALUES ($1, 'migration-user', $2, 'Debt', 'Invalid', 10000, 1, 'pending')",
          values,
        ),
      ).rejects.toThrow();

      await migratedPool.query(
        "INSERT INTO planned_expenses (budget_id, user_id, debt_id, category, concept, amount_cents, paid_amount_cents, status) VALUES ($1, 'migration-user', $2, 'Debt', 'Valid', 10000, 0, 'pending')",
        values,
      );
      await expect(
        migratedPool.query(
          "INSERT INTO planned_expenses (budget_id, user_id, debt_id, category, concept, amount_cents, paid_amount_cents, status) VALUES ($1, 'migration-user', $2, 'Debt', 'Duplicate', 10000, 0, 'pending')",
          values,
        ),
      ).rejects.toThrow();
    });

    it("preserves ambiguous legacy payment history without creating a debt link", async () => {
      const legacyDatabaseName = `accounting_legacy_${randomUUID().replaceAll(
        "-",
        "",
      )}`;
      const legacyUrl = new URL(getTestDatabaseUrl());
      legacyUrl.pathname = `/${legacyDatabaseName}`;
      const legacyPool = new Pool({ connectionString: legacyUrl.toString() });

      try {
        await adminPool.query(`CREATE DATABASE "${legacyDatabaseName}"`);
        await executeMigrationFile(legacyPool, "0000_mysterious_scrambler.sql");
        await legacyPool.query(
          "INSERT INTO users (id, email) VALUES ('legacy-user', 'legacy@example.com')",
        );
        const budget = await legacyPool.query(
          "INSERT INTO monthly_budgets (user_id, month, income_cents) VALUES ('legacy-user', '2025-12', 100000) RETURNING id",
        );
        const debt = await legacyPool.query(
          "INSERT INTO debts (user_id, name, total_cents, remaining_cents, monthly_installment_cents) VALUES ('legacy-user', 'Legacy card', 10000, 5000, 1000) RETURNING id",
        );
        const expense = await legacyPool.query(
          "INSERT INTO planned_expenses (budget_id, category, concept, amount_cents, status) VALUES ($1, 'Debt', 'Legacy card', 1000, 'pending') RETURNING id",
          [budget.rows[0].id],
        );
        const payment = await legacyPool.query(
          "INSERT INTO debt_payments (debt_id, budget_id, amount_cents) VALUES ($1, $2, 1000) RETURNING id, debt_id, budget_id, amount_cents",
          [debt.rows[0].id, budget.rows[0].id],
        );

        await executeMigrationFile(
          legacyPool,
          "0001_durable_debt_obligations.sql",
        );

        await expect(
          legacyPool.query(
            "SELECT user_id, debt_id, paid_amount_cents, status FROM planned_expenses WHERE id = $1",
            [expense.rows[0].id],
          ),
        ).resolves.toMatchObject({
          rows: [
            {
              user_id: "legacy-user",
              debt_id: null,
              paid_amount_cents: 0,
              status: "pending",
            },
          ],
        });
        await expect(
          legacyPool.query(
            "SELECT id, debt_id, budget_id, amount_cents, user_id, planned_expense_id, idempotency_key FROM debt_payments WHERE id = $1",
            [payment.rows[0].id],
          ),
        ).resolves.toMatchObject({
          rows: [
            {
              ...payment.rows[0],
              user_id: null,
              planned_expense_id: null,
              idempotency_key: null,
            },
          ],
        });
      } finally {
        await legacyPool.end();
        await adminPool.query(
          `DROP DATABASE IF EXISTS "${legacyDatabaseName}"`,
        );
      }
    });
  },
);
