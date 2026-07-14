"use server";

import * as Sentry from "@sentry/nextjs";

import { hasDatabaseUrl } from "@/db/client";
import { requireUserId } from "@/features/auth/session";
import {
  createDebt,
  isMutationLockTimeout,
  recordDebtPayment,
  recordLinkedDebtPayment,
} from "../data/debts";
import { revalidateFinanceMutation } from "./revalidation";
import {
  type ActionResult,
  createDebtSchema,
  formEntries,
  recordLinkedDebtPaymentSchema,
  recordDebtPaymentSchema,
} from "../validation/schemas";

export async function createDebtAction(
  formData: FormData,
): Promise<ActionResult> {
  if (!hasDatabaseUrl())
    return {
      ok: false,
      message:
        "No se pudo guardar la deuda. Revisá la conexión e intentá nuevamente.",
    };
  const userId = await requireUserId();
  if (!userId)
    return {
      ok: false,
      message:
        "Tu sesión venció. Volvé a iniciar sesión para guardar la deuda.",
    };

  const parsed = createDebtSchema.safeParse(formEntries(formData));
  if (!parsed.success)
    return {
      ok: false,
      message: "Revisá los datos de la deuda antes de guardarla.",
    };

  try {
    await createDebt({
      userId,
      name: parsed.data.name,
      totalCents: parsed.data.total,
      remainingCents: parsed.data.remaining ?? parsed.data.total,
      monthlyInstallmentCents: parsed.data.monthlyInstallment,
    });
    revalidateFinanceMutation("debt");
    return { ok: true, message: "Deuda creada." };
  } catch (error) {
    Sentry.captureException(error, { tags: { action: "create_debt" } });
    return {
      ok: false,
      message: isMutationLockTimeout(error)
        ? "Otra actualización de tus deudas está demorando más de lo esperado. Esperá unos segundos e intentá nuevamente."
        : "No se pudo guardar la deuda. Intentá nuevamente.",
    };
  }
}

export async function recordDebtPaymentAction(
  formData: FormData,
): Promise<ActionResult> {
  if (!hasDatabaseUrl())
    return {
      ok: false,
      message:
        "No se pudo registrar el pago. Revisá la conexión e intentá nuevamente.",
    };
  const userId = await requireUserId();
  if (!userId)
    return {
      ok: false,
      message:
        "Tu sesión venció. Volvé a iniciar sesión para registrar el pago.",
    };

  const parsed = recordDebtPaymentSchema.safeParse(formEntries(formData));
  if (!parsed.success)
    return {
      ok: false,
      message: "Revisá el monto del pago antes de registrarlo.",
    };

  try {
    const payment = await recordDebtPayment({
      userId,
      debtId: parsed.data.debtId,
      amountCents: parsed.data.amount,
      budgetId: parsed.data.budgetId,
    });
    if (!payment)
      return {
        ok: false,
        message:
          "No encontramos esa deuda o presupuesto. Actualizá la página e intentá nuevamente.",
      };
    try {
      revalidateFinanceMutation("debt");
    } catch {
      return {
        ok: true,
        message:
          "Pago registrado. La pantalla no se actualizó; recargala antes de registrar otro pago.",
      };
    }
    return { ok: true, message: "Pago registrado." };
  } catch (error) {
    return {
      ok: false,
      message: isMutationLockTimeout(error)
        ? "Otro pago de tus deudas está demorando más de lo esperado. Esperá unos segundos e intentá nuevamente."
        : "No se pudo registrar el pago. Intentá nuevamente.",
    };
  }
}

export async function recordLinkedDebtPaymentAction(
  formData: FormData,
): Promise<ActionResult> {
  if (!hasDatabaseUrl())
    return {
      ok: false,
      message:
        "No se pudo registrar el pago. Revisá la conexión e intentá nuevamente.",
    };
  const userId = await requireUserId();
  if (!userId)
    return {
      ok: false,
      message:
        "Tu sesión venció. Volvé a iniciar sesión para registrar el pago.",
    };

  const parsed = recordLinkedDebtPaymentSchema.safeParse(formEntries(formData));
  if (!parsed.success)
    return {
      ok: false,
      message: "Revisá el monto antes de registrar el pago de esta cuota.",
    };

  try {
    const result = await recordLinkedDebtPayment({
      userId,
      debtId: parsed.data.debtId,
      plannedExpenseId: parsed.data.plannedExpenseId,
      amountCents: parsed.data.amount,
      idempotencyKey: parsed.data.idempotencyKey,
    });
    try {
      revalidateFinanceMutation("debt");
    } catch {
      return {
        ok: true,
        message:
          "Pago registrado. La pantalla no se actualizó; recargala antes de registrar otro pago.",
      };
    }
    return {
      ok: true,
      message: result.idempotent
        ? "Ese pago ya estaba registrado. Mostramos el estado actualizado."
        : "Pago de la cuota registrado.",
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "Payment exceeds the outstanding debt obligation.") {
      return {
        ok: false,
        message: "El pago supera el saldo pendiente de esta cuota.",
      };
    }
    if (
      message === "Debt obligation was not found." ||
      message === "Debt was not found."
    ) {
      return {
        ok: false,
        message:
          "No encontramos esta cuota. Actualizá la página e intentá nuevamente.",
      };
    }
    if (isMutationLockTimeout(error)) {
      return {
        ok: false,
        message:
          "Otro pago de tus deudas está demorando más de lo esperado. Esperá unos segundos e intentá nuevamente.",
      };
    }
    return {
      ok: false,
      message: "No se pudo registrar el pago. Intentá nuevamente.",
    };
  }
}
