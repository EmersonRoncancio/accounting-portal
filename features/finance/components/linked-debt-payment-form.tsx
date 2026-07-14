"use client";

import { useId } from "react";

import { recordLinkedDebtPaymentAction } from "../actions/debts";
import { formatMoney } from "../domain/money";
import { ActionFeedbackForm } from "./action-feedback-form";
import { HiddenInput } from "./ui-primitives";

export function LinkedDebtPaymentForm({
  debtId,
  plannedExpenseId,
  outstandingCents,
}: {
  debtId: string;
  plannedExpenseId: string;
  outstandingCents: number;
}) {
  const idempotencyKey = useId();

  return (
    <ActionFeedbackForm
      action={recordLinkedDebtPaymentAction}
      className="mt-4 flex flex-wrap gap-2"
    >
      <HiddenInput name="debtId" value={debtId} />
      <HiddenInput name="plannedExpenseId" value={plannedExpenseId} />
      <HiddenInput name="idempotencyKey" value={idempotencyKey} />
      <label className="sr-only" htmlFor={`linked-payment-${plannedExpenseId}`}>
        Monto a pagar de la cuota
      </label>
      <input
        id={`linked-payment-${plannedExpenseId}`}
        className="min-h-11 min-w-0 flex-1 rounded-xl border bg-[var(--surface)] px-3 text-[var(--foreground)] outline-none focus:border-[var(--action)] focus:ring-2 focus:ring-[var(--focus-ring)]"
        name="amount"
        type="number"
        step="0.01"
        min="0.01"
        max={(outstandingCents / 100).toFixed(2)}
        placeholder={formatMoney(outstandingCents)}
      />
      <button className="min-h-11 rounded-xl bg-[var(--action)] px-4 font-semibold text-[#06111f] transition hover:bg-[var(--action-strong)]">
        Pagar cuota
      </button>
    </ActionFeedbackForm>
  );
}
