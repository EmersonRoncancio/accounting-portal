"use server";

import { revalidatePath } from "next/cache";

import { hasDatabaseUrl } from "@/db/client";
import { requireUserId } from "@/features/auth/session";
import { createExpense, setExpenseStatus } from "../data/expenses";
import {
  createExpenseSchema,
  formEntries,
  toggleExpenseSchema,
} from "../validation/schemas";

export async function createExpenseAction(formData: FormData): Promise<void> {
  if (!hasDatabaseUrl()) return;
  const userId = await requireUserId();
  if (!userId) return;

  const parsed = createExpenseSchema.safeParse(formEntries(formData));
  if (!parsed.success) return;

  await createExpense({
    userId,
    budgetId: parsed.data.budgetId,
    category: parsed.data.category,
    concept: parsed.data.concept,
    amountCents: parsed.data.amount,
    purchaseId: parsed.data.purchaseId,
  });
  revalidatePath("/");
}

export async function toggleExpenseStatusAction(
  formData: FormData,
): Promise<void> {
  if (!hasDatabaseUrl()) return;
  const userId = await requireUserId();
  if (!userId) return;

  const parsed = toggleExpenseSchema.safeParse(formEntries(formData));
  if (!parsed.success) return;

  await setExpenseStatus(userId, parsed.data.expenseId, parsed.data.nextStatus);
  revalidatePath("/");
}
