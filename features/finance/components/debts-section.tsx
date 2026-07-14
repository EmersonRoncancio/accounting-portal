import { createDebtAction, recordDebtPaymentAction } from "../actions/debts";
import { formatMoney } from "../domain/money";
import type { FinanceData } from "./types";
import { Empty, HiddenInput, Input, Panel, Submit } from "./ui-primitives";
import { ActionFeedbackForm } from "./action-feedback-form";
import { LinkedDebtPaymentForm } from "./linked-debt-payment-form";

const debtStatusLabels = {
  active: "Activa",
  paid: "Pagada",
} as const;

export function DebtsSection({ debts }: { debts: FinanceData["debts"] }) {
  return (
    <Panel
      id="deudas"
      title="Deudas"
      description="Seguimiento sobrio del saldo pendiente para evitar sorpresas al cierre del mes."
    >
      <ActionFeedbackForm
        action={createDebtAction}
        className="grid gap-3 sm:grid-cols-2"
      >
        <Input label="Nombre" name="name" />
        <Input label="Total" name="total" type="number" step="0.01" min="0" />
        <Input
          label="Saldo pendiente"
          name="remaining"
          type="number"
          step="0.01"
          min="0"
        />
        <Input
          label="Cuota mensual"
          name="monthlyInstallment"
          type="number"
          step="0.01"
          min="0"
        />
        <Submit>Crear deuda</Submit>
      </ActionFeedbackForm>
      <div className="mt-5 space-y-3">
        {debts.map((debt) => (
          <div
            key={debt.id}
            className="rounded-xl border bg-[var(--surface-muted)] p-4"
          >
            <div className="flex justify-between gap-3">
              <div>
                <p className="font-semibold">{debt.name}</p>
                <p className="text-sm text-[var(--muted)]">
                  {debt.progress}% pagado · {formatMoney(debt.remainingCents)}{" "}
                  pendientes
                </p>
              </div>
              <span className="text-sm font-semibold text-[var(--success)]">
                {debtStatusLabels[debt.status]}
              </span>
            </div>
            <div className="mt-4 h-2 rounded-full bg-[var(--surface-strong)]">
              <div
                className="h-2 rounded-full bg-[var(--success)]"
                style={{ width: `${debt.progress}%` }}
              />
            </div>
            {debt.obligations.length > 0 ? (
              <div className="mt-4 space-y-3" aria-label="Cuotas vinculadas">
                {debt.obligations.map((obligation) => {
                  const outstandingCents =
                    obligation.amountCents - obligation.paidAmountCents;
                  return (
                    <div
                      key={obligation.id}
                      className="rounded-lg border border-[var(--border)] p-3"
                    >
                      <p className="text-sm font-semibold">
                        Cuota planificada ·{" "}
                        {formatMoney(obligation.amountCents)}
                      </p>
                      <p className="mt-1 text-sm text-[var(--muted)]">
                        {formatMoney(outstandingCents)} pendientes ·{" "}
                        {obligation.status === "partial"
                          ? "Pago parcial"
                          : obligation.status === "paid"
                            ? "Pagada"
                            : "Pendiente"}
                      </p>
                      {outstandingCents > 0 ? (
                        <LinkedDebtPaymentForm
                          debtId={debt.id}
                          plannedExpenseId={obligation.id}
                          outstandingCents={outstandingCents}
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : (
              <ActionFeedbackForm
                action={recordDebtPaymentAction}
                className="mt-4 flex gap-2"
              >
                <HiddenInput name="debtId" value={debt.id} />
                <input
                  aria-label={`Monto a pagar de ${debt.name}`}
                  className="min-h-11 min-w-0 flex-1 rounded-xl border bg-[var(--surface)] px-3 text-[var(--foreground)] outline-none focus:border-[var(--action)] focus:ring-2 focus:ring-[var(--focus-ring)]"
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder={formatMoney(debt.monthlyInstallmentCents)}
                />
                <button className="min-h-11 rounded-xl bg-[var(--action)] px-4 font-semibold text-[#06111f] hover:bg-[var(--action-strong)]">
                  Pagar
                </button>
              </ActionFeedbackForm>
            )}
          </div>
        ))}
        {debts.length === 0 && (
          <Empty label="Todavía no hay deudas cargadas." />
        )}
      </div>
    </Panel>
  );
}
