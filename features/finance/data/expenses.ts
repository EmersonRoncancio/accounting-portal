import "server-only";

import { and, eq, isNull } from "drizzle-orm";

import { getDb } from "@/db/client";
import { monthlyBudgets, plannedExpenses } from "@/db/schema";
import { userOwnsBudget } from "./budgets";

export async function createExpense(input: {
  userId: string;
  budgetId: string;
  category: string;
  concept: string;
  amountCents: number;
  purchaseId?: string;
}) {
  if (!(await userOwnsBudget(input.userId, input.budgetId))) return null;

  const [expense] = await getDb()
    .insert(plannedExpenses)
    .values({
      budgetId: input.budgetId,
      userId: input.userId,
      category: input.category,
      concept: input.concept,
      amountCents: input.amountCents,
      purchaseId: input.purchaseId,
    })
    .returning();
  return expense;
}

export async function setExpenseStatus(
  userId: string,
  expenseId: string,
  status: "pending" | "paid",
) {
  const db = getDb();
  const [ownedExpense] = await db
    .select({
      id: plannedExpenses.id,
      amountCents: plannedExpenses.amountCents,
    })
    .from(plannedExpenses)
    .innerJoin(monthlyBudgets, eq(plannedExpenses.budgetId, monthlyBudgets.id))
    .where(
      and(
        eq(plannedExpenses.id, expenseId),
        eq(monthlyBudgets.userId, userId),
        isNull(plannedExpenses.debtId),
      ),
    );

  if (!ownedExpense) return false;

  await db
    .update(plannedExpenses)
    .set({
      status,
      paidAmountCents: status === "paid" ? ownedExpense.amountCents : 0,
      paidAt: status === "paid" ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(eq(plannedExpenses.id, expenseId));
  return true;
}
