import { createDebtAction, recordDebtPaymentAction } from "../actions/debts";
import { formatMoney } from "../domain/money";
import type { FinanceDashboardData } from "./types";
import { Empty, Input, Panel, Submit } from "./ui-primitives";

const debtStatusLabels = {
  active: "Activa",
  paid: "Pagada",
} as const;

export function DebtsSection({
  debts,
}: {
  debts: FinanceDashboardData["debts"];
}) {
  return (
    <Panel
      title="Deudas"
      description="Seguimiento sobrio del saldo pendiente para evitar sorpresas al cierre del mes."
    >
      <form action={createDebtAction} className="grid gap-3 sm:grid-cols-2">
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
      </form>
      <div className="mt-5 space-y-3">
        {debts.map((debt) => (
          <div
            key={debt.id}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4"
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
            <div className="mt-4 h-2 rounded-full bg-[var(--border)]">
              <div
                className="h-2 rounded-full bg-[var(--success)]"
                style={{ width: `${debt.progress}%` }}
              />
            </div>
            <form action={recordDebtPaymentAction} className="mt-4 flex gap-2">
              <input type="hidden" name="debtId" value={debt.id} />
              <input
                className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[var(--foreground)] outline-none focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary-soft)]"
                name="amount"
                type="number"
                step="0.01"
                min="0"
                placeholder={formatMoney(debt.monthlyInstallmentCents)}
              />
              <button className="rounded-xl bg-[var(--primary)] px-4 py-2 font-semibold text-white">
                Pagar
              </button>
            </form>
          </div>
        ))}
        {debts.length === 0 && (
          <Empty label="Todavía no hay deudas cargadas." />
        )}
      </div>
    </Panel>
  );
}
