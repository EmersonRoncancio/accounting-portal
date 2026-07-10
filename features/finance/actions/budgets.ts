"use server";

import { revalidatePath } from "next/cache";

import { hasDatabaseUrl } from "@/db/client";
import { requireUserId } from "@/features/auth/session";
import { createBudget, monthExists } from "../data/budgets";
import { createBudgetSchema, formEntries } from "../validation/schemas";

export async function createBudgetAction(formData: FormData): Promise<void> {
  if (!hasDatabaseUrl()) return;
  const userId = await requireUserId();
  if (!userId) return;

  const parsed = createBudgetSchema.safeParse(formEntries(formData));
  if (!parsed.success) return;

  if (await monthExists(userId, parsed.data.month)) return;

  await createBudget({
    userId,
    month: parsed.data.month,
    incomeCents: parsed.data.income,
  });
  revalidatePath("/");
}
