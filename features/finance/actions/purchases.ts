"use server";

import { revalidatePath } from "next/cache";

import { hasDatabaseUrl } from "@/db/client";
import { requireUserId } from "@/features/auth/session";
import { convertPurchaseToExpense, createPurchase } from "../data/purchases";
import {
  convertPurchaseSchema,
  createPurchaseSchema,
  formEntries,
} from "../validation/schemas";

export async function createPurchaseAction(formData: FormData): Promise<void> {
  if (!hasDatabaseUrl()) return;
  const userId = await requireUserId();
  if (!userId) return;

  const parsed = createPurchaseSchema.safeParse(formEntries(formData));
  if (!parsed.success) return;

  await createPurchase({
    userId,
    name: parsed.data.name,
    targetPriceCents: parsed.data.targetPrice,
    priority: parsed.data.priority,
    targetMonth: parsed.data.targetMonth,
  });
  revalidatePath("/");
}

export async function convertPurchaseAction(formData: FormData): Promise<void> {
  if (!hasDatabaseUrl()) return;
  const userId = await requireUserId();
  if (!userId) return;

  const parsed = convertPurchaseSchema.safeParse(formEntries(formData));
  if (!parsed.success) return;

  await convertPurchaseToExpense({ ...parsed.data, userId });
  revalidatePath("/");
}
