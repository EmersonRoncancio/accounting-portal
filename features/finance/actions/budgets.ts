"use server";

import { hasDatabaseUrl } from "@/db/client";
import { requireUserId } from "@/features/auth/session";
import {
  createBudget,
  isBudgetLockTimeout,
  monthExists,
} from "../data/budgets";
import { revalidateFinanceMutation } from "./revalidation";
import {
  type ActionResult,
  createBudgetSchema,
  formEntries,
} from "../validation/schemas";

export async function createBudgetAction(
  formData: FormData,
): Promise<ActionResult> {
  if (!hasDatabaseUrl())
    return {
      ok: false,
      message:
        "No se pudo guardar el presupuesto. Revisá la conexión e intentá nuevamente.",
    };
  const userId = await requireUserId();
  if (!userId)
    return {
      ok: false,
      message:
        "Tu sesión venció. Volvé a iniciar sesión para guardar el presupuesto.",
    };

  const parsed = createBudgetSchema.safeParse(formEntries(formData));
  if (!parsed.success)
    return {
      ok: false,
      message: "Revisá el mes y los ingresos antes de crear el presupuesto.",
    };

  if (await monthExists(userId, parsed.data.month))
    return {
      ok: false,
      message:
        "Ya existe un presupuesto para ese mes. Elegí otro mes o continuá con el actual.",
    };

  try {
    await createBudget({
      userId,
      month: parsed.data.month,
      incomeCents: parsed.data.income,
    });
    revalidateFinanceMutation("budget");
    return { ok: true, message: "Presupuesto creado." };
  } catch (error) {
    return {
      ok: false,
      message: isBudgetLockTimeout(error)
        ? "Otra actualización de tu presupuesto está demorando más de lo esperado. Esperá unos segundos e intentá nuevamente."
        : "No se pudo guardar el presupuesto. Intentá nuevamente.",
    };
  }
}
