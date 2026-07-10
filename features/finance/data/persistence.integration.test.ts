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

import { debts, plannedExpenses, plannedPurchases, users } from "@/db/schema";
import {
  assertTestDatabaseAvailable,
  createTestDatabase,
  getTestDatabaseUrl,
  prepareFinanceSchema,
  truncateFinanceTables,
} from "@/tests/helpers/test-database";
import { createBudget, getBudgetsWithExpenses } from "./budgets";
import { recordDebtPayment } from "./debts";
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
