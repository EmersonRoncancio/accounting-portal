import { eq, sql } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

vi.mock("server-only", () => ({}));

import { getMutationDb } from "@/db/client";
import {
  debtPayments,
  debts,
  plannedExpenses,
  plannedPurchases,
  users,
} from "@/db/schema";
import {
  assertTestDatabaseAvailable,
  createTestDatabase,
  getTestDatabaseUrl,
  prepareFinanceSchema,
  truncateFinanceTables,
} from "@/tests/helpers/test-database";
import {
  createBudget,
  getBudgetWithExpenses,
  getBudgetsWithExpenses,
} from "./budgets";
import {
  createDebt,
  isMutationLockTimeout,
  recordDebtPayment,
  recordLinkedDebtPayment,
} from "./debts";
import { createExpense, setExpenseStatus } from "./expenses";
import {
  convertPurchaseToExpense,
  createPurchase,
  getPurchases,
} from "./purchases";

describe.skipIf(process.env.FINANCE_INTEGRATION_TESTS !== "1")(
  "finance Drizzle persistence",
  () => {
    const { db, pool } = createTestDatabase();
    const userA = "user-a";
    const userB = "user-b";

    beforeAll(async () => {
      process.env.DATABASE_URL = getTestDatabaseUrl();
      await assertTestDatabaseAvailable();
      await prepareFinanceSchema(db);
    });

    beforeEach(async () => {
      await truncateFinanceTables(db);
      await db.insert(users).values([
        { id: userA, email: "a@example.com" },
        { id: userB, email: "b@example.com" },
      ]);
    });

    afterAll(async () => {
      await pool.end();
    });

    it("persists budget and expense totals across reload reads", async () => {
      const budget = await createBudget({
        userId: userA,
        month: "2026-02",
        incomeCents: 180_000,
      });
      await createExpense({
        userId: userA,
        budgetId: budget.id,
        category: "Rent",
        concept: "Apartment",
        amountCents: 70_000,
      });

      const [firstRead] = await getBudgetsWithExpenses(userA);
      expect(firstRead.month).toBe("2026-02");
      expect(firstRead.totals).toMatchObject({
        plannedCents: 70_000,
        pendingCents: 70_000,
        paidCents: 0,
        remainingCents: 110_000,
      });

      await setExpenseStatus(userA, firstRead.expenses[0].id, "paid");
      const [reloadRead] = await getBudgetsWithExpenses(userA);
      expect(reloadRead.totals).toMatchObject({
        plannedCents: 70_000,
        pendingCents: 0,
        paidCents: 70_000,
        remainingCents: 110_000,
      });
    });

    it("uses a transaction-capable mutation connection that rolls back atomically", async () => {
      await expect(
        getMutationDb().transaction(async (tx) => {
          await tx.insert(debts).values({
            name: "Rollback-only debt",
            userId: userA,
            totalCents: 10_000,
            remainingCents: 10_000,
            monthlyInstallmentCents: 1_000,
          });
          tx.rollback();
        }),
      ).rejects.toThrow();

      await expect(db.select().from(debts)).resolves.toEqual([]);
    });

    it("links a planned purchase to the converted expense", async () => {
      const budget = await createBudget({
        userId: userA,
        month: "2026-03",
        incomeCents: 220_000,
      });
      const [purchase] = await createPurchase({
        userId: userA,
        name: "Laptop",
        targetPriceCents: 130_000,
        priority: "high",
        targetMonth: "2026-03",
      }).returning();

      await convertPurchaseToExpense({
        userId: userA,
        purchaseId: purchase.id,
        budgetId: budget.id,
        category: "Wishlist",
      });

      const [converted] = await db.select().from(plannedPurchases);
      const [expense] = await db.select().from(plannedExpenses);
      expect(converted.status).toBe("budgeted");
      expect(converted.expenseId).toBe(expense.id);
      expect(expense.purchaseId).toBe(purchase.id);
      expect(expense.amountCents).toBe(130_000);
    });

    it("caps debt payments and persists paid status", async () => {
      const [debt] = await db
        .insert(debts)
        .values({
          name: "Card",
          userId: userA,
          totalCents: 50_000,
          remainingCents: 20_000,
          monthlyInstallmentCents: 10_000,
        })
        .returning();

      await recordDebtPayment({
        userId: userA,
        debtId: debt.id,
        amountCents: 25_000,
      });

      const [updatedDebt] = await db.select().from(debts);
      expect(updatedDebt.remainingCents).toBe(0);
      expect(updatedDebt.status).toBe("paid");
      await expect(db.select().from(debtPayments)).resolves.toMatchObject([
        { amountCents: 20_000 },
      ]);
    });

    it("serializes concurrent legacy payments without overpaying the debt", async () => {
      const [debt] = await db
        .insert(debts)
        .values({
          name: "Concurrent card",
          userId: userA,
          totalCents: 10_000,
          remainingCents: 10_000,
          monthlyInstallmentCents: 1_000,
        })
        .returning();

      const results = await Promise.all([
        recordDebtPayment({
          userId: userA,
          debtId: debt.id,
          amountCents: 8_000,
        }),
        recordDebtPayment({
          userId: userA,
          debtId: debt.id,
          amountCents: 8_000,
        }),
      ]);

      const [updatedDebt] = await db.select().from(debts);
      const payments = await db.select().from(debtPayments);
      expect(results).toEqual([true, true]);
      expect(updatedDebt).toMatchObject({ remainingCents: 0, status: "paid" });
      expect(payments).toHaveLength(2);
      expect(
        payments.reduce((sum, payment) => sum + payment.amountCents, 0),
      ).toBe(10_000);
    });

    it("does not insert a zero-value legacy payment for an already paid debt", async () => {
      const [debt] = await db
        .insert(debts)
        .values({
          name: "Paid card",
          userId: userA,
          totalCents: 10_000,
          remainingCents: 10_000,
          monthlyInstallmentCents: 1_000,
        })
        .returning();

      await recordDebtPayment({
        userId: userA,
        debtId: debt.id,
        amountCents: 10_000,
      });
      await expect(
        recordDebtPayment({
          userId: userA,
          debtId: debt.id,
          amountCents: 1,
        }),
      ).resolves.toBe(false);
      await expect(db.select().from(debtPayments)).resolves.toHaveLength(1);
    });

    it("bounds monthly plan creation while the user reservation lock is held", async () => {
      await getMutationDb().transaction(async (tx) => {
        await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${userA}))`);
        await expect(
          createBudget({
            userId: userA,
            month: "2026-07",
            incomeCents: 100_000,
          }),
        ).rejects.toSatisfy(isMutationLockTimeout);
      });

      await expect(getBudgetsWithExpenses(userA)).resolves.toEqual([]);
    });

    it("reserves one capped obligation for an active debt created before a current plan", async () => {
      const [debt] = await db
        .insert(debts)
        .values({
          name: "Final installment",
          userId: userA,
          totalCents: 50_000,
          remainingCents: 7_500,
          monthlyInstallmentCents: 10_000,
        })
        .returning();
      const budget = await createBudget({
        userId: userA,
        month: new Date().toISOString().slice(0, 7),
        incomeCents: 100_000,
      });

      const obligations = await db
        .select()
        .from(plannedExpenses)
        .where(eq(plannedExpenses.debtId, debt.id));
      expect(budget).toBeDefined();
      expect(obligations).toMatchObject([
        {
          budgetId: budget?.id,
          userId: userA,
          amountCents: 7_500,
          status: "pending",
        },
      ]);
    });

    it("excludes paid, zero-balance, and foreign debts from a new owner's planning data", async () => {
      const month = new Date().toISOString().slice(0, 7);
      const [eligible, paid, zeroBalance, foreign] = await db
        .insert(debts)
        .values([
          {
            name: "Eligible owner debt",
            userId: userA,
            totalCents: 20_000,
            remainingCents: 7_500,
            monthlyInstallmentCents: 10_000,
          },
          {
            name: "Paid owner debt",
            userId: userA,
            totalCents: 20_000,
            remainingCents: 7_500,
            monthlyInstallmentCents: 5_000,
            status: "paid",
          },
          {
            name: "Zero-balance owner debt",
            userId: userA,
            totalCents: 20_000,
            remainingCents: 0,
            monthlyInstallmentCents: 5_000,
          },
          {
            name: "Foreign active debt",
            userId: userB,
            totalCents: 20_000,
            remainingCents: 20_000,
            monthlyInstallmentCents: 5_000,
          },
        ])
        .returning();
      const budget = await createBudget({
        userId: userA,
        month,
        incomeCents: 100_000,
      });

      const obligations = await db
        .select()
        .from(plannedExpenses)
        .where(eq(plannedExpenses.budgetId, budget.id));
      expect(obligations).toEqual([
        expect.objectContaining({
          debtId: eligible.id,
          userId: userA,
          amountCents: 7_500,
        }),
      ]);
      expect(obligations.map((obligation) => obligation.debtId)).not.toEqual(
        expect.arrayContaining([paid.id, zeroBalance.id, foreign.id]),
      );

      const planning = await getBudgetWithExpenses(userA, month);
      expect(planning?.expenses).toEqual([
        expect.objectContaining({ debtId: eligible.id }),
      ]);
    });

    it("reserves current plans when a debt is created later without guessing historical plans", async () => {
      const currentMonth = new Date().toISOString().slice(0, 7);
      const historical = await createBudget({
        userId: userA,
        month: "2020-01",
        incomeCents: 100_000,
      });
      const current = await createBudget({
        userId: userA,
        month: currentMonth,
        incomeCents: 100_000,
      });
      const debt = await createDebt({
        userId: userA,
        name: "Created after plan",
        totalCents: 50_000,
        remainingCents: 50_000,
        monthlyInstallmentCents: 10_000,
      });

      const obligations = await db
        .select()
        .from(plannedExpenses)
        .where(eq(plannedExpenses.debtId, debt?.id ?? ""));
      expect(obligations).toHaveLength(1);
      expect(obligations[0].budgetId).toBe(current?.id);
      expect(obligations[0].budgetId).not.toBe(historical?.id);
    });

    it("records partial and final linked payments once with durable idempotency", async () => {
      const [debt] = await db
        .insert(debts)
        .values({
          name: "Installment debt",
          userId: userA,
          totalCents: 20_000,
          remainingCents: 10_000,
          monthlyInstallmentCents: 10_000,
        })
        .returning();
      const budget = await createBudget({
        userId: userA,
        month: new Date().toISOString().slice(0, 7),
        incomeCents: 100_000,
      });
      const [obligation] = await db
        .select()
        .from(plannedExpenses)
        .where(eq(plannedExpenses.budgetId, budget?.id ?? ""));

      const [first, retry] = await Promise.all([
        recordLinkedDebtPayment({
          userId: userA,
          debtId: debt.id,
          plannedExpenseId: obligation.id,
          amountCents: 4_000,
          idempotencyKey: "payment-1",
        }),
        recordLinkedDebtPayment({
          userId: userA,
          debtId: debt.id,
          plannedExpenseId: obligation.id,
          amountCents: 4_000,
          idempotencyKey: "payment-1",
        }),
      ]);
      await recordLinkedDebtPayment({
        userId: userA,
        debtId: debt.id,
        plannedExpenseId: obligation.id,
        amountCents: 6_000,
        idempotencyKey: "payment-2",
      });

      const [updatedDebt] = await db.select().from(debts);
      const [updatedObligation] = await db.select().from(plannedExpenses);
      expect([first.idempotent, retry.idempotent].toSorted()).toEqual([
        false,
        true,
      ]);
      expect(updatedDebt).toMatchObject({ remainingCents: 0, status: "paid" });
      expect(updatedObligation).toMatchObject({
        paidAmountCents: 10_000,
        status: "paid",
      });
      await expect(db.select().from(debtPayments)).resolves.toHaveLength(2);
    });

    it("rejects cross-user and excessive linked payments without partial effects", async () => {
      const [debt] = await db
        .insert(debts)
        .values({
          name: "Protected debt",
          userId: userA,
          totalCents: 10_000,
          remainingCents: 10_000,
          monthlyInstallmentCents: 10_000,
        })
        .returning();
      const budget = await createBudget({
        userId: userA,
        month: new Date().toISOString().slice(0, 7),
        incomeCents: 100_000,
      });
      const [obligation] = await db
        .select()
        .from(plannedExpenses)
        .where(eq(plannedExpenses.budgetId, budget?.id ?? ""));

      await expect(
        recordLinkedDebtPayment({
          userId: userB,
          debtId: debt.id,
          plannedExpenseId: obligation.id,
          amountCents: 1_000,
          idempotencyKey: "foreign-payment",
        }),
      ).rejects.toThrow("Debt obligation was not found");
      await expect(
        recordLinkedDebtPayment({
          userId: userA,
          debtId: debt.id,
          plannedExpenseId: obligation.id,
          amountCents: 10_001,
          idempotencyKey: "too-large",
        }),
      ).rejects.toThrow("Payment exceeds");

      await expect(db.select().from(debtPayments)).resolves.toEqual([]);
      const [unchangedDebt] = await db.select().from(debts);
      const [unchangedObligation] = await db.select().from(plannedExpenses);
      expect(unchangedDebt.remainingCents).toBe(10_000);
      expect(unchangedObligation.paidAmountCents).toBe(0);
    });

    it("reloads purchase rows from PostgreSQL", async () => {
      await createPurchase({
        userId: userA,
        name: "Desk",
        targetPriceCents: 45_000,
        priority: "medium",
        targetMonth: "2026-04",
      });

      await expect(getPurchases(userA)).resolves.toMatchObject([
        { name: "Desk", targetPriceCents: 45_000, status: "planned" },
      ]);
    });

    it("prevents cross-user reads and mutations", async () => {
      const budgetA = await createBudget({
        userId: userA,
        month: "2026-05",
        incomeCents: 200_000,
      });
      await createExpense({
        userId: userA,
        budgetId: budgetA.id,
        category: "Servicios",
        concept: "Internet",
        amountCents: 20_000,
      });

      await createExpense({
        userId: userB,
        budgetId: budgetA.id,
        category: "Ataque",
        concept: "No permitido",
        amountCents: 1_000,
      });

      const userABudgets = await getBudgetsWithExpenses(userA);
      const userBBudgets = await getBudgetsWithExpenses(userB);
      expect(userABudgets).toHaveLength(1);
      expect(userABudgets[0].expenses).toHaveLength(1);
      expect(userBBudgets).toHaveLength(0);

      await setExpenseStatus(userB, userABudgets[0].expenses[0].id, "paid");
      const [afterCrossUserToggle] = await getBudgetsWithExpenses(userA);
      expect(afterCrossUserToggle.expenses[0].status).toBe("pending");
    });
  },
);
