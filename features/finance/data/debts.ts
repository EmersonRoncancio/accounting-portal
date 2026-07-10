import "server-only";

import { and, eq } from "drizzle-orm";

import { getDb, hasDatabaseUrl } from "@/db/client";
import { debtPayments, debts } from "@/db/schema";
import { applyDebtPayment, calculateDebtProgress } from "../domain/totals";
import { userOwnsBudget } from "./budgets";

export async function getDebts(userId: string) {
  if (!hasDatabaseUrl()) return [];
  const rows = await getDb()
    .select()
    .from(debts)
    .where(eq(debts.userId, userId));
  return rows.map((debt) => ({
    ...debt,
    progress: calculateDebtProgress(debt.totalCents, debt.remainingCents),
  }));
}

export async function createDebt(input: {
  userId: string;
  name: string;
  totalCents: number;
  remainingCents: number;
  monthlyInstallmentCents: number;
}) {
  return getDb().insert(debts).values(input);
}

export async function recordDebtPayment(input: {
  userId: string;
  debtId: string;
  amountCents: number;
  budgetId?: string;
}) {
  const db = getDb();
  const budgetId = input.budgetId?.trim() || undefined;
  if (budgetId && !(await userOwnsBudget(input.userId, budgetId))) return;

  const [debt] = await db
    .select()
    .from(debts)
    .where(and(eq(debts.id, input.debtId), eq(debts.userId, input.userId)));
  if (!debt) throw new Error("Debt was not found.");

  const next = applyDebtPayment(debt.remainingCents, input.amountCents);
  await db.insert(debtPayments).values({
    debtId: input.debtId,
    amountCents: next.appliedCents,
    budgetId,
  });
  await db
    .update(debts)
    .set({
      remainingCents: next.nextRemainingCents,
      status: next.status,
      updatedAt: new Date(),
    })
    .where(and(eq(debts.id, input.debtId), eq(debts.userId, input.userId)));
}
