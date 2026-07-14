import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool, type PoolClient } from "pg";

import * as schema from "@/db/schema";

export const defaultTestDatabaseUrl =
  "postgresql://accounting:accounting@127.0.0.1:54329/accounting_portal_test";

const testDatabaseLockTimeout = "15s";
const testDatabaseLockKey = 1919349609;

export function getTestDatabaseUrl() {
  return (
    process.env.TEST_DATABASE_URL ??
    process.env.DATABASE_URL ??
    defaultTestDatabaseUrl
  );
}

export function createTestDatabase() {
  const pool = new Pool({
    connectionString: getTestDatabaseUrl(),
    connectionTimeoutMillis: 1_500,
  });

  return {
    pool,
    db: drizzle(pool, { schema }),
  };
}

export async function acquireTestDatabaseLock(mode: "exclusive" | "shared") {
  const { pool } = createTestDatabase();
  const operation =
    mode === "exclusive" ? "pg_advisory_lock" : "pg_advisory_lock_shared";
  const releaseOperation =
    mode === "exclusive" ? "pg_advisory_unlock" : "pg_advisory_unlock_shared";
  let client: PoolClient | undefined;

  try {
    client = await pool.connect();
    await client.query(`SET lock_timeout = '${testDatabaseLockTimeout}'`);
    await client.query(`SELECT ${operation}(${testDatabaseLockKey})`);
  } catch (error) {
    const acquisitionError =
      error instanceof Error
        ? error
        : new Error("Unknown lock acquisition error");

    try {
      client?.release(acquisitionError);
    } catch {
      // pool.end() below still closes the dedicated pool if release fails.
    }
    try {
      await pool.end();
    } catch {
      // Preserve the actionable acquisition error instead of a cleanup failure.
    }

    throw new Error(
      `Unable to acquire the ${mode} E2E database lock within ${testDatabaseLockTimeout}. Another E2E run may be holding it; wait for that run to finish or stop its test process.`,
      { cause: error },
    );
  }

  return async () => {
    try {
      await client.query(`SELECT ${releaseOperation}(${testDatabaseLockKey})`);
    } finally {
      client.release();
      await pool.end();
    }
  };
}

export async function assertTestDatabaseAvailable() {
  const { pool } = createTestDatabase();
  try {
    await pool.query("select 1");
  } catch (error) {
    throw new Error(
      `Test PostgreSQL is not available at ${getTestDatabaseUrl()}. Run \`docker compose up -d postgres\` before DB-backed tests.`,
      { cause: error },
    );
  } finally {
    await pool.end();
  }
}

export async function prepareFinanceSchema(
  db: ReturnType<typeof createTestDatabase>["db"],
) {
  await db.execute(sql`CREATE EXTENSION IF NOT EXISTS pgcrypto`);
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE expense_status AS ENUM ('pending', 'partial', 'paid');
    EXCEPTION WHEN duplicate_object THEN null;
    END $$;
  `);
  await db.execute(sql`
    ALTER TYPE expense_status ADD VALUE IF NOT EXISTS 'partial'
  `);
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE debt_status AS ENUM ('active', 'paid');
    EXCEPTION WHEN duplicate_object THEN null;
    END $$;
  `);
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE purchase_priority AS ENUM ('low', 'medium', 'high');
    EXCEPTION WHEN duplicate_object THEN null;
    END $$;
  `);
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE purchase_status AS ENUM ('planned', 'budgeted', 'purchased', 'deferred');
    EXCEPTION WHEN duplicate_object THEN null;
    END $$;
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS users (
      id text PRIMARY KEY,
      name text,
      email text UNIQUE,
      email_verified timestamptz,
      image text
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS accounts (
      user_id text NOT NULL REFERENCES users(id) ON DELETE cascade,
      type text NOT NULL,
      provider text NOT NULL,
      provider_account_id text NOT NULL,
      refresh_token text,
      access_token text,
      expires_at integer,
      token_type text,
      scope text,
      id_token text,
      session_state text,
      PRIMARY KEY (provider, provider_account_id)
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS sessions (
      session_token text PRIMARY KEY,
      user_id text NOT NULL REFERENCES users(id) ON DELETE cascade,
      expires timestamptz NOT NULL
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS verification_tokens (
      identifier text NOT NULL,
      token text NOT NULL,
      expires timestamptz NOT NULL,
      PRIMARY KEY (identifier, token)
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS monthly_budgets (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id text REFERENCES users(id) ON DELETE cascade,
      month varchar(7) NOT NULL,
      income_cents integer NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    ALTER TABLE monthly_budgets
    DROP CONSTRAINT IF EXISTS monthly_budgets_month_key
  `);
  await db.execute(sql`
    ALTER TABLE monthly_budgets
    ADD COLUMN IF NOT EXISTS user_id text REFERENCES users(id) ON DELETE cascade
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS monthly_budgets_user_month_idx
    ON monthly_budgets(user_id, month)
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS planned_expenses (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      budget_id uuid NOT NULL REFERENCES monthly_budgets(id) ON DELETE cascade,
      category varchar(80) NOT NULL,
      concept varchar(160) NOT NULL,
      amount_cents integer NOT NULL,
      status expense_status NOT NULL DEFAULT 'pending',
      paid_at timestamptz,
      purchase_id uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    ALTER TABLE planned_expenses
      ADD COLUMN IF NOT EXISTS user_id text REFERENCES users(id) ON DELETE cascade,
      ADD COLUMN IF NOT EXISTS debt_id uuid,
      ADD COLUMN IF NOT EXISTS paid_amount_cents integer NOT NULL DEFAULT 0
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS debts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id text REFERENCES users(id) ON DELETE cascade,
      name varchar(160) NOT NULL,
      total_cents integer NOT NULL,
      remaining_cents integer NOT NULL,
      monthly_installment_cents integer NOT NULL,
      status debt_status NOT NULL DEFAULT 'active',
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    ALTER TABLE debts
    ADD COLUMN IF NOT EXISTS user_id text REFERENCES users(id) ON DELETE cascade
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS debt_payments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      debt_id uuid NOT NULL REFERENCES debts(id) ON DELETE cascade,
      budget_id uuid REFERENCES monthly_budgets(id) ON DELETE set null,
      amount_cents integer NOT NULL,
      paid_at timestamptz NOT NULL DEFAULT now(),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    ALTER TABLE debt_payments
      ADD COLUMN IF NOT EXISTS user_id text REFERENCES users(id) ON DELETE cascade,
      ADD COLUMN IF NOT EXISTS planned_expense_id uuid,
      ADD COLUMN IF NOT EXISTS idempotency_key varchar(80)
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS planned_purchases (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id text REFERENCES users(id) ON DELETE cascade,
      name varchar(160) NOT NULL,
      target_price_cents integer NOT NULL,
      priority purchase_priority NOT NULL DEFAULT 'medium',
      target_month varchar(7) NOT NULL,
      status purchase_status NOT NULL DEFAULT 'planned',
      expense_id uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    ALTER TABLE planned_purchases
    ADD COLUMN IF NOT EXISTS user_id text REFERENCES users(id) ON DELETE cascade
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS ai_advice_requests (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id text REFERENCES users(id) ON DELETE cascade,
      question text NOT NULL,
      month varchar(7),
      context_hash varchar(80) NOT NULL,
      response text NOT NULL,
      safety_outcome varchar(80) NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    ALTER TABLE ai_advice_requests
    ADD COLUMN IF NOT EXISTS user_id text REFERENCES users(id) ON DELETE cascade
  `);
}

export async function truncateFinanceTables(
  db: ReturnType<typeof createTestDatabase>["db"],
) {
  await db.execute(sql`
    TRUNCATE TABLE
      ai_advice_requests,
      debt_payments,
      planned_expenses,
      planned_purchases,
      debts,
      monthly_budgets,
      sessions,
      accounts,
      verification_tokens,
      users
    RESTART IDENTITY CASCADE
  `);
}
