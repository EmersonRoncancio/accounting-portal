import "server-only";

import { and, desc, eq, inArray } from "drizzle-orm";

import { getDb, hasDatabaseUrl } from "@/db/client";
import { monthlyBudgets, plannedExpenses } from "@/db/schema";
import { calculateBudgetTotals } from "../domain/totals";

export type BudgetDto = Awaited<
  ReturnType<typeof getBudgetsWithExpenses>
>[number];

export async function getBudgetsWithExpenses(userId: string) {
  if (!hasDatabaseUrl()) return [];

  const db = getDb();
  const budgets = await db
    .select()
    .from(monthlyBudgets)
    .where(eq(monthlyBudgets.userId, userId))
    .orderBy(desc(monthlyBudgets.month));
  const expenses =
    budgets.length > 0
      ? await db
          .select()
          .from(plannedExpenses)
          .where(
            inArray(
              plannedExpenses.budgetId,
              budgets.map((budget) => budget.id),
            ),
          )
      : [];

  return budgets.map((budget) => {
    const budgetExpenses = expenses.filter(
      (expense) => expense.budgetId === budget.id,
    );
    return {
      ...budget,
      expenses: budgetExpenses,
      totals: calculateBudgetTotals(budget.incomeCents, budgetExpenses),
    };
  });
}

export async function createBudget(input: {
  userId: string;
  month: string;
  incomeCents: number;
}) {
  const [budget] = await getDb()
    .insert(monthlyBudgets)
    .values({
      userId: input.userId,
      month: input.month,
      incomeCents: input.incomeCents,
    })
    .returning();
  return budget;
}

export async function monthExists(userId: string, month: string) {
  if (!hasDatabaseUrl()) return false;
  const [budget] = await getDb()
    .select({ id: monthlyBudgets.id })
    .from(monthlyBudgets)
    .where(
      and(eq(monthlyBudgets.userId, userId), eq(monthlyBudgets.month, month)),
    );
  return Boolean(budget);
}

export async function userOwnsBudget(userId: string, budgetId: string) {
  const [budget] = await getDb()
    .select({ id: monthlyBudgets.id })
    .from(monthlyBudgets)
    .where(
      and(eq(monthlyBudgets.id, budgetId), eq(monthlyBudgets.userId, userId)),
    );
  return Boolean(budget);
}
