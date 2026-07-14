import {
  assertTestDatabaseAvailable,
  createTestDatabase,
  getTestDatabaseUrl,
  prepareFinanceSchema,
  truncateFinanceTables,
} from "../helpers/test-database";
import { sessions, users } from "@/db/schema";
import {
  E2E_TEST_SESSION_TOKEN,
  E2E_TEST_USER,
  E2E_RUNTIME_TEST_SESSION_TOKEN,
  E2E_RUNTIME_TEST_USER,
  E2E_SHELL_TEST_SESSION_TOKEN,
  E2E_SHELL_TEST_USER,
  E2E_VISUAL_TEST_SESSION_TOKEN,
  E2E_VISUAL_TEST_USER,
} from "./test-session";

async function globalSetup() {
  process.env.DATABASE_URL = getTestDatabaseUrl();
  await assertTestDatabaseAvailable();

  const { db, pool } = createTestDatabase();
  try {
    await prepareFinanceSchema(db);
    await truncateFinanceTables(db);
    await db
      .insert(users)
      .values([
        E2E_TEST_USER,
        E2E_SHELL_TEST_USER,
        E2E_VISUAL_TEST_USER,
        E2E_RUNTIME_TEST_USER,
      ]);
    await db.insert(sessions).values([
      {
        sessionToken: E2E_TEST_SESSION_TOKEN,
        userId: E2E_TEST_USER.id,
        expires: new Date(Date.now() + 60 * 60 * 1000),
      },
      {
        sessionToken: E2E_SHELL_TEST_SESSION_TOKEN,
        userId: E2E_SHELL_TEST_USER.id,
        expires: new Date(Date.now() + 60 * 60 * 1000),
      },
      {
        sessionToken: E2E_VISUAL_TEST_SESSION_TOKEN,
        userId: E2E_VISUAL_TEST_USER.id,
        expires: new Date(Date.now() + 60 * 60 * 1000),
      },
      {
        sessionToken: E2E_RUNTIME_TEST_SESSION_TOKEN,
        userId: E2E_RUNTIME_TEST_USER.id,
        expires: new Date(Date.now() + 60 * 60 * 1000),
      },
    ]);
  } finally {
    await pool.end();
  }
}

export default globalSetup;
