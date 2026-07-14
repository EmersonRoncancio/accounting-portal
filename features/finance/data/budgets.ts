import "server-only";

import { and, desc, eq, inArray, sql } from "drizzle-orm";

import { getDb, getMutationDb, hasDatabaseUrl } from "@/db/client";
import { debts, monthlyBudgets, plannedExpenses } from "@/db/schema";
import { calculateBudgetTotals } from "../domain/totals";

const mutationLockTimeout = "1500ms";

export function isBudgetLockTimeout(error: unknown) {
  if (typeof error !== "object" || error === null) return false;
  const databaseError = error as { code?: unknown; cause?: unknown };
  if (databaseError.code === "55P03") return true;
  return (
    typeof databaseError.cause === "object" &&
    databaseError.cause !== null &&
    "code" in databaseError.cause &&
    databaseError.cause.code === "55P03"
  );
}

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

export async function getBudgetWithExpenses(userId: string, month: string) {
  if (!hasDatabaseUrl()) return undefined;

  const db = getDb();
  const [budget] = await db
    .select()
    .from(monthlyBudgets)
    .where(
      and(eq(monthlyBudgets.userId, userId), eq(monthlyBudgets.month, month)),
    );
  if (!budget) return undefined;

  const expenses = await db
    .select()
    .from(plannedExpenses)
    .where(eq(plannedExpenses.budgetId, budget.id));

  return {
    ...budget,
    expenses,
    totals: calculateBudgetTotals(budget.incomeCents, expenses),
  };
}

export async function createBudget(input: {
  userId: string;
  month: string;
  incomeCents: number;
}) {
  return getMutationDb().transaction(async (tx) => {
    await tx.execute(
      sql`SET LOCAL lock_timeout = '${sql.raw(mutationLockTimeout)}'`,
    );
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtext(${input.userId}))`,
    );
    const [budget] = await tx
      .insert(monthlyBudgets)
      .values({
        userId: input.userId,
        month: input.month,
        incomeCents: input.incomeCents,
      })
      .returning();

    if (budget && !isHistoricalMonth(budget.month)) {
      await reserveActiveDebtObligations(tx, budget);
    }

    return budget;
  });
}

type MutationDb = ReturnType<typeof getMutationDb>;
type MutationTransaction = Parameters<
  Parameters<MutationDb["transaction"]>[0]
>[0];

function isHistoricalMonth(month: string) {
  return month < new Date().toISOString().slice(0, 7);
}

export async function reserveActiveDebtObligations(
  tx: MutationTransaction,
  budget: { id: string; userId: string | null; month: string },
) {
  if (!budget.userId || isHistoricalMonth(budget.month)) return;

  const activeDebts = await tx
    .select()
    .from(debts)
    .where(
      and(
        eq(debts.userId, budget.userId),
        eq(debts.status, "active"),
        sql`${debts.remainingCents} > 0`,
      ),
    );

  for (const debt of activeDebts) {
    await tx
      .insert(plannedExpenses)
      .values({
        budgetId: budget.id,
        userId: budget.userId,
        debtId: debt.id,
        category: "Debt",
        concept: debt.name,
        amountCents: Math.min(
          debt.monthlyInstallmentCents,
          debt.remainingCents,
        ),
      })
      .onConflictDoNothing();
  }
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
