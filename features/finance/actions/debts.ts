"use server";

import { revalidatePath } from "next/cache";

import { hasDatabaseUrl } from "@/db/client";
import { requireUserId } from "@/features/auth/session";
import { createDebt, recordDebtPayment } from "../data/debts";
import {
  createDebtSchema,
  formEntries,
  recordDebtPaymentSchema,
} from "../validation/schemas";

export async function createDebtAction(formData: FormData): Promise<void> {
  if (!hasDatabaseUrl()) return;
  const userId = await requireUserId();
  if (!userId) return;

  const parsed = createDebtSchema.safeParse(formEntries(formData));
  if (!parsed.success) return;

  await createDebt({
    userId,
    name: parsed.data.name,
    totalCents: parsed.data.total,
    remainingCents: parsed.data.remaining ?? parsed.data.total,
    monthlyInstallmentCents: parsed.data.monthlyInstallment,
  });
  revalidatePath("/");
}

export async function recordDebtPaymentAction(
  formData: FormData,
): Promise<void> {
  if (!hasDatabaseUrl()) return;
  const userId = await requireUserId();
  if (!userId) return;

  const parsed = recordDebtPaymentSchema.safeParse(formEntries(formData));
  if (!parsed.success) return;

  await recordDebtPayment({
    userId,
    debtId: parsed.data.debtId,
    amountCents: parsed.data.amount,
    budgetId: parsed.data.budgetId,
  });
  revalidatePath("/");
}
