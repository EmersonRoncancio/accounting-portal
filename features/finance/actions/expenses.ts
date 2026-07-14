"use server";

import { hasDatabaseUrl } from "@/db/client";
import { requireUserId } from "@/features/auth/session";
import { createExpense, setExpenseStatus } from "../data/expenses";
import { revalidateFinanceMutation } from "./revalidation";
import {
  type ActionResult,
  createExpenseSchema,
  formEntries,
  toggleExpenseSchema,
} from "../validation/schemas";

export async function createExpenseAction(
  formData: FormData,
): Promise<ActionResult> {
  if (!hasDatabaseUrl())
    return {
      ok: false,
      message:
        "No se pudo guardar el gasto. Revisá la conexión e intentá nuevamente.",
    };
  const userId = await requireUserId();
  if (!userId)
    return {
      ok: false,
      message:
        "Tu sesión venció. Volvé a iniciar sesión para guardar el gasto.",
    };

  const parsed = createExpenseSchema.safeParse(formEntries(formData));
  if (!parsed.success)
    return {
      ok: false,
      message:
        "Revisá la categoría, el concepto y el monto antes de agregar el gasto.",
    };

  try {
    const expense = await createExpense({
      userId,
      budgetId: parsed.data.budgetId,
      category: parsed.data.category,
      concept: parsed.data.concept,
      amountCents: parsed.data.amount,
      purchaseId: parsed.data.purchaseId,
    });
    if (!expense)
      return {
        ok: false,
        message:
          "No encontramos ese presupuesto. Actualizá la página e intentá nuevamente.",
      };
    revalidateFinanceMutation("budget");
    return { ok: true, message: "Gasto agregado." };
  } catch {
    return {
      ok: false,
      message: "No se pudo guardar el gasto. Intentá nuevamente.",
    };
  }
}

export async function toggleExpenseStatusAction(
  formData: FormData,
): Promise<ActionResult> {
  if (!hasDatabaseUrl())
    return {
      ok: false,
      message:
        "No se pudo actualizar el pago. Revisá la conexión e intentá nuevamente.",
    };
  const userId = await requireUserId();
  if (!userId)
    return {
      ok: false,
      message:
        "Tu sesión venció. Volvé a iniciar sesión para actualizar el pago.",
    };

  const parsed = toggleExpenseSchema.safeParse(formEntries(formData));
  if (!parsed.success)
    return {
      ok: false,
      message:
        "No se pudo actualizar el estado del pago. Actualizá la página e intentá nuevamente.",
    };

  try {
    const updated = await setExpenseStatus(
      userId,
      parsed.data.expenseId,
      parsed.data.nextStatus,
    );
    if (!updated)
      return {
        ok: false,
        message:
          "No encontramos ese gasto. Actualizá la página e intentá nuevamente.",
      };
    revalidateFinanceMutation("budget");
    return { ok: true, message: "Estado de pago actualizado." };
  } catch {
    return {
      ok: false,
      message: "No se pudo actualizar el pago. Intentá nuevamente.",
    };
  }
}
