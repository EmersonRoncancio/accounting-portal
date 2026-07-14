import "server-only";

import { and, eq } from "drizzle-orm";

import { getDb, hasDatabaseUrl } from "@/db/client";
import { plannedExpenses, plannedPurchases } from "@/db/schema";
import { userOwnsBudget } from "./budgets";

export async function getPurchases(userId: string) {
  if (!hasDatabaseUrl()) return [];
  return getDb()
    .select()
    .from(plannedPurchases)
    .where(eq(plannedPurchases.userId, userId));
}

export function createPurchase(input: {
  userId: string;
  name: string;
  targetPriceCents: number;
  priority: "low" | "medium" | "high";
  targetMonth: string;
}) {
  return getDb().insert(plannedPurchases).values(input);
}

export async function convertPurchaseToExpense(input: {
  userId: string;
  purchaseId: string;
  budgetId: string;
  category: string;
}) {
  if (!(await userOwnsBudget(input.userId, input.budgetId))) return null;

  const db = getDb();
  const [purchase] = await db
    .select()
    .from(plannedPurchases)
    .where(
      and(
        eq(plannedPurchases.id, input.purchaseId),
        eq(plannedPurchases.userId, input.userId),
      ),
    );
  if (!purchase) throw new Error("Purchase was not found.");

  const [expense] = await db
    .insert(plannedExpenses)
    .values({
      budgetId: input.budgetId,
      userId: input.userId,
      category: input.category,
      concept: purchase.name,
      amountCents: purchase.targetPriceCents,
      purchaseId: purchase.id,
    })
    .returning();

  await db
    .update(plannedPurchases)
    .set({ status: "budgeted", expenseId: expense.id, updatedAt: new Date() })
    .where(
      and(
        eq(plannedPurchases.id, purchase.id),
        eq(plannedPurchases.userId, input.userId),
      ),
    );
  return expense;
}
