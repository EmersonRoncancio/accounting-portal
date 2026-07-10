import {
  assertTestDatabaseAvailable,
  createTestDatabase,
  getTestDatabaseUrl,
  prepareFinanceSchema,
  truncateFinanceTables,
} from "../helpers/test-database";

async function globalSetup() {
  process.env.DATABASE_URL = getTestDatabaseUrl();
  await assertTestDatabaseAvailable();

  const { db, pool } = createTestDatabase();
  try {
    await prepareFinanceSchema(db);
    await truncateFinanceTables(db);
  } finally {
    await pool.end();
  }
}

export default globalSetup;
