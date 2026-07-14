import "server-only";

import { and, eq, gte, inArray, sql } from "drizzle-orm";

import { getDb, getMutationDb, hasDatabaseUrl } from "@/db/client";
import {
  debtPayments,
  debts,
  monthlyBudgets,
  plannedExpenses,
} from "@/db/schema";
import { applyDebtPayment, calculateDebtProgress } from "../domain/totals";
import { reserveActiveDebtObligations } from "./budgets";

const mutationLockTimeout = "1500ms";

export function isMutationLockTimeout(error: unknown) {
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

export async function getDebts(userId: string) {
  if (!hasDatabaseUrl()) return [];
  const db = getDb();
  const rows = await db.select().from(debts).where(eq(debts.userId, userId));
  const debtIds = rows.map((debt) => debt.id);
  const obligations =
    debtIds.length > 0
      ? await db
          .select()
          .from(plannedExpenses)
          .where(
            and(
              eq(plannedExpenses.userId, userId),
              inArray(plannedExpenses.debtId, debtIds),
            ),
          )
      : [];
  return rows.map((debt) => ({
    ...debt,
    progress: calculateDebtProgress(debt.totalCents, debt.remainingCents),
    obligations: obligations.filter(
      (obligation) => obligation.debtId === debt.id,
    ),
  }));
}

export async function createDebt(input: {
  userId: string;
  name: string;
  totalCents: number;
  remainingCents: number;
  monthlyInstallmentCents: number;
}) {
  return getMutationDb().transaction(async (tx) => {
    await tx.execute(
      sql`SET LOCAL lock_timeout = '${sql.raw(mutationLockTimeout)}'`,
    );
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtext(${input.userId}))`,
    );
    const [debt] = await tx.insert(debts).values(input).returning();
    if (!debt || debt.status !== "active" || debt.remainingCents <= 0) {
      return debt;
    }

    const currentMonth = new Date().toISOString().slice(0, 7);
    const budgets = await tx
      .select()
      .from(monthlyBudgets)
      .where(
        and(
          eq(monthlyBudgets.userId, input.userId),
          gte(monthlyBudgets.month, currentMonth),
        ),
      );
    for (const budget of budgets) {
      await reserveActiveDebtObligations(tx, budget);
    }
    return debt;
  });
}

export async function recordLinkedDebtPayment(input: {
  userId: string;
  debtId: string;
  plannedExpenseId: string;
  amountCents: number;
  idempotencyKey: string;
}) {
  if (!Number.isSafeInteger(input.amountCents) || input.amountCents <= 0) {
    throw new Error("Payment amount must be a positive integer.");
  }
  const idempotencyKey = input.idempotencyKey.trim();
  if (!idempotencyKey) throw new Error("An idempotency key is required.");

  return getMutationDb().transaction(async (tx) => {
    await tx.execute(
      sql`SET LOCAL lock_timeout = '${sql.raw(mutationLockTimeout)}'`,
    );
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtext(${input.userId}))`,
    );
    const [existingPayment] = await tx
      .select()
      .from(debtPayments)
      .where(
        and(
          eq(debtPayments.userId, input.userId),
          eq(debtPayments.idempotencyKey, idempotencyKey),
        ),
      );
    if (existingPayment) return { payment: existingPayment, idempotent: true };

    const [obligation] = await tx
      .select()
      .from(plannedExpenses)
      .where(
        and(
          eq(plannedExpenses.id, input.plannedExpenseId),
          eq(plannedExpenses.debtId, input.debtId),
          eq(plannedExpenses.userId, input.userId),
        ),
      )
      .for("update");
    if (!obligation) throw new Error("Debt obligation was not found.");

    const [debt] = await tx
      .select()
      .from(debts)
      .where(and(eq(debts.id, input.debtId), eq(debts.userId, input.userId)))
      .for("update");
    if (!debt) throw new Error("Debt was not found.");

    const outstandingCents = Math.min(
      obligation.amountCents - obligation.paidAmountCents,
      debt.remainingCents,
    );
    if (input.amountCents > outstandingCents) {
      throw new Error("Payment exceeds the outstanding debt obligation.");
    }

    const [payment] = await tx
      .insert(debtPayments)
      .values({
        debtId: debt.id,
        userId: input.userId,
        plannedExpenseId: obligation.id,
        budgetId: obligation.budgetId,
        idempotencyKey,
        amountCents: input.amountCents,
      })
      .returning();
    const paidAmountCents = obligation.paidAmountCents + input.amountCents;
    const remainingCents = debt.remainingCents - input.amountCents;

    await tx
      .update(plannedExpenses)
      .set({
        paidAmountCents,
        status: paidAmountCents === obligation.amountCents ? "paid" : "partial",
        paidAt: paidAmountCents === obligation.amountCents ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(plannedExpenses.id, obligation.id));
    await tx
      .update(debts)
      .set({
        remainingCents,
        status: remainingCents === 0 ? "paid" : "active",
        updatedAt: new Date(),
      })
      .where(eq(debts.id, debt.id));

    return { payment, idempotent: false };
  });
}

export async function recordDebtPayment(input: {
  userId: string;
  debtId: string;
  amountCents: number;
  budgetId?: string;
}) {
  if (!Number.isSafeInteger(input.amountCents) || input.amountCents <= 0) {
    throw new Error("Payment amount must be a positive integer.");
  }
  const budgetId = input.budgetId?.trim() || undefined;

  /**
   * This legacy route cannot safely provide a durable client idempotency key.
   * The linked planning payment flow is the retry-safe payment route.
   */
  return getMutationDb().transaction(async (tx) => {
    await tx.execute(
      sql`SET LOCAL lock_timeout = '${sql.raw(mutationLockTimeout)}'`,
    );
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtext(${input.userId}))`,
    );
    if (budgetId) {
      const [budget] = await tx
        .select({ id: monthlyBudgets.id })
        .from(monthlyBudgets)
        .where(
          and(
            eq(monthlyBudgets.id, budgetId),
            eq(monthlyBudgets.userId, input.userId),
          ),
        )
        .for("update");
      if (!budget) return false;
    }

    const [debt] = await tx
      .select()
      .from(debts)
      .where(and(eq(debts.id, input.debtId), eq(debts.userId, input.userId)))
      .for("update");
    if (!debt) throw new Error("Debt was not found.");
    if (debt.remainingCents <= 0) return false;

    const next = applyDebtPayment(debt.remainingCents, input.amountCents);
    await tx.insert(debtPayments).values({
      debtId: input.debtId,
      userId: input.userId,
      amountCents: next.appliedCents,
      budgetId,
    });
    await tx
      .update(debts)
      .set({
        remainingCents: next.nextRemainingCents,
        status: next.status,
        updatedAt: new Date(),
      })
      .where(and(eq(debts.id, input.debtId), eq(debts.userId, input.userId)));
    return true;
  });
}
