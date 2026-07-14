"use server";

import { hasDatabaseUrl } from "@/db/client";
import { requireUserId } from "@/features/auth/session";
import { convertPurchaseToExpense, createPurchase } from "../data/purchases";
import { revalidateFinanceMutation } from "./revalidation";
import {
  type ActionResult,
  convertPurchaseSchema,
  createPurchaseSchema,
  formEntries,
} from "../validation/schemas";

export async function createPurchaseAction(
  formData: FormData,
): Promise<ActionResult> {
  if (!hasDatabaseUrl())
    return {
      ok: false,
      message:
        "No se pudo guardar la compra. Revisá la conexión e intentá nuevamente.",
    };
  const userId = await requireUserId();
  if (!userId)
    return {
      ok: false,
      message:
        "Tu sesión venció. Volvé a iniciar sesión para guardar la compra.",
    };

  const parsed = createPurchaseSchema.safeParse(formEntries(formData));
  if (!parsed.success)
    return {
      ok: false,
      message: "Revisá los datos de la compra antes de planificarla.",
    };

  try {
    await createPurchase({
      userId,
      name: parsed.data.name,
      targetPriceCents: parsed.data.targetPrice,
      priority: parsed.data.priority,
      targetMonth: parsed.data.targetMonth,
    });
    revalidateFinanceMutation("purchase");
    return { ok: true, message: "Compra planificada." };
  } catch {
    return {
      ok: false,
      message: "No se pudo guardar la compra. Intentá nuevamente.",
    };
  }
}

export async function convertPurchaseAction(
  formData: FormData,
): Promise<ActionResult> {
  if (!hasDatabaseUrl())
    return {
      ok: false,
      message:
        "No se pudo convertir la compra. Revisá la conexión e intentá nuevamente.",
    };
  const userId = await requireUserId();
  if (!userId)
    return {
      ok: false,
      message:
        "Tu sesión venció. Volvé a iniciar sesión para convertir la compra.",
    };

  const parsed = convertPurchaseSchema.safeParse(formEntries(formData));
  if (!parsed.success)
    return {
      ok: false,
      message:
        "No se pudo convertir la compra. Actualizá la página e intentá nuevamente.",
    };

  try {
    const expense = await convertPurchaseToExpense({ ...parsed.data, userId });
    if (!expense)
      return {
        ok: false,
        message:
          "No encontramos esa compra o presupuesto. Actualizá la página e intentá nuevamente.",
      };
    revalidateFinanceMutation("purchaseConversion");
    return { ok: true, message: "Compra convertida en gasto." };
  } catch {
    return {
      ok: false,
      message: "No se pudo convertir la compra. Intentá nuevamente.",
    };
  }
}
