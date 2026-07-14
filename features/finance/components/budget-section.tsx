import Link from "next/link";

import { createBudgetAction } from "../actions/budgets";
import {
  createExpenseAction,
  toggleExpenseStatusAction,
} from "../actions/expenses";
import { formatMoney } from "../domain/money";
import {
  formatBudgetMonthLabel,
  getPlanningMonthNavigation,
} from "../domain/month";
import type { ActiveBudget } from "./types";
import { Empty, HiddenInput, Input, Status, Submit } from "./ui-primitives";
import { ActionFeedbackForm } from "./action-feedback-form";
import { PlanningMonthFocus } from "./planning-month-focus";

const expenseStatusLabels = {
  pending: "Pendiente",
  partial: "Parcial",
  paid: "Pagado",
} as const;

function paymentTone(status: ActiveBudget["expenses"][number]["status"]) {
  return status === "paid"
    ? "success"
    : status === "partial"
      ? "primary"
      : "risk";
}

export function BudgetSection({
  activeBudget,
  navigation,
}: {
  activeBudget?: ActiveBudget;
  navigation: ReturnType<typeof getPlanningMonthNavigation>;
}) {
  const plannedProgress = activeBudget
    ? Math.min(
        100,
        Math.round(
          (activeBudget.totals.plannedCents / activeBudget.incomeCents) * 100,
        ) || 0,
      )
    : 0;

  return (
    <section
      id="planificar"
      aria-labelledby="planning-title"
      className="space-y-5"
    >
      <PlanningMonthFocus selectedMonth={navigation.selectedMonth} />
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="flex items-center gap-2"
            aria-label="Navegación mensual"
          >
            {navigation.previousMonth ? (
              <Link
                aria-label={`Ir a ${formatBudgetMonthLabel(navigation.previousMonth)}`}
                className="grid min-h-11 min-w-11 place-items-center rounded-xl border bg-[var(--surface)] text-[var(--muted)] transition hover:bg-[var(--action-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
                href={`/planificacion?month=${navigation.previousMonth}`}
              >
                ‹
              </Link>
            ) : (
              <button
                aria-label="Anterior"
                className="grid min-h-11 min-w-11 place-items-center rounded-xl border bg-[var(--surface)] text-[var(--muted)] disabled:cursor-not-allowed disabled:opacity-60"
                disabled
              >
                ‹
              </button>
            )}
            <h1
              id="planning-title"
              aria-label="Presupuesto mensual"
              className="text-title-accent font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              {formatBudgetMonthLabel(navigation.selectedMonth)}
            </h1>
            {navigation.nextMonth ? (
              <Link
                aria-label={`Ir a ${formatBudgetMonthLabel(navigation.nextMonth)}`}
                className="grid min-h-11 min-w-11 place-items-center rounded-xl border bg-[var(--surface)] text-[var(--muted)] transition hover:bg-[var(--action-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
                href={`/planificacion?month=${navigation.nextMonth}`}
              >
                ›
              </Link>
            ) : (
              <button
                aria-label="Siguiente"
                className="grid min-h-11 min-w-11 place-items-center rounded-xl border bg-[var(--surface)] text-[var(--muted)] disabled:cursor-not-allowed disabled:opacity-60"
                disabled
              >
                ›
              </button>
            )}
          </div>
          {activeBudget ? <Status tone="primary">En curso</Status> : null}
        </div>
        <p className="max-w-3xl text-sm leading-6 text-[var(--muted)]">
          Navegá entre meses para planificar por adelantado. Marcá cada gasto
          cuando lo pagues.
        </p>
      </header>

      <section className="rounded-[var(--radius-card)] border bg-[var(--surface)] p-5 shadow-[var(--shadow)] sm:p-6">
        <h2 className="text-title-accent font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold tracking-tight">
          {activeBudget
            ? "Crear presupuesto para otro mes"
            : "Crear presupuesto"}
        </h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Definí el ingreso disponible para empezar a asignar gastos.
        </p>
        <ActionFeedbackForm
          action={createBudgetAction}
          className="mt-5 grid gap-3 sm:grid-cols-3"
        >
          <Input
            label="Mes"
            name="month"
            type="month"
            defaultValue={navigation.selectedMonth}
          />
          <Input
            label="Ingresos"
            name="income"
            type="number"
            step="0.01"
            min="0"
          />
          <Submit>Crear presupuesto</Submit>
        </ActionFeedbackForm>
      </section>

      {!activeBudget ? (
        <Empty
          label={`No hay un presupuesto para ${formatBudgetMonthLabel(navigation.selectedMonth)}. Crealo para empezar a planificar gastos.`}
        />
      ) : (
        <>
          <section
            data-testid="planning-allocation-summary"
            className="rounded-[var(--radius-card)] border bg-[var(--surface)] p-5 shadow-[var(--shadow)] sm:p-7"
          >
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
              <div>
                <p className="text-xs font-medium uppercase tracking-[.12em] text-[var(--muted)]">
                  Monto disponible del mes
                </p>
                <p className="mt-2 font-[family-name:var(--font-space-grotesk)] text-4xl font-semibold tracking-tight sm:text-5xl">
                  {formatMoney(activeBudget.incomeCents)}
                </p>
              </div>
              <dl className="grid grid-cols-3 gap-5 text-right">
                <div>
                  <dt className="text-xs text-[var(--muted)]">Asignado</dt>
                  <dd className="mt-1 font-mono text-lg font-semibold">
                    {formatMoney(activeBudget.totals.plannedCents)}
                  </dd>
                </div>
                <div className="border-l pl-5">
                  <dt className="text-xs text-[var(--muted)]">Sin asignar</dt>
                  <dd className="mt-1 font-mono text-lg font-semibold text-[var(--action)]">
                    {formatMoney(activeBudget.totals.unallocatedCents)}
                  </dd>
                </div>
                <div className="border-l pl-5">
                  <dt className="text-xs text-[var(--muted)]">
                    Efectivo restante
                  </dt>
                  <dd
                    data-testid="planning-cash-remaining"
                    className="mt-1 font-mono text-lg font-semibold"
                  >
                    {formatMoney(activeBudget.totals.cashRemainingCents)}
                  </dd>
                </div>
              </dl>
            </div>
            <div
              className="mt-5 h-2 overflow-hidden rounded-full bg-[var(--surface-strong)]"
              aria-label={`${plannedProgress}% del ingreso asignado`}
              role="progressbar"
              aria-valuenow={plannedProgress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-[var(--action)]"
                style={{ width: `${plannedProgress}%` }}
              />
            </div>
            <p className="mt-2 text-sm text-[var(--action)]">
              Aún tenés {formatMoney(activeBudget.totals.unallocatedCents)} sin
              asignar. Podés ahorrarlo o cubrir un imprevisto.
            </p>
          </section>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(20rem,1fr)] lg:items-start">
            <section
              data-testid="planning-expense-ledger"
              className="overflow-hidden rounded-[var(--radius-card)] border bg-[var(--surface)] shadow-[var(--shadow)]"
            >
              <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
                <div>
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold">
                    Gastos planeados
                  </h2>
                  <p className="text-sm text-[var(--muted)]">
                    {activeBudget.expenses.length} gastos
                  </p>
                </div>
                <span className="rounded-lg bg-[var(--action-soft)] px-3 py-2 text-sm font-semibold text-[var(--action)]">
                  Todos
                </span>
              </div>
              <div className="divide-y">
                {activeBudget.expenses.map((expense) => (
                  <div
                    key={expense.id}
                    className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold">{expense.concept}</p>
                      <p className="mt-1 text-sm text-[var(--muted)]">
                        {expense.category}
                      </p>
                    </div>
                    <Status tone={paymentTone(expense.status)}>
                      {expense.debtId
                        ? `Cuota vinculada · ${expenseStatusLabels[expense.status]}`
                        : expenseStatusLabels[expense.status]}
                    </Status>
                    <div className="flex items-center gap-3">
                      <p className="font-mono font-semibold">
                        {formatMoney(expense.amountCents)}
                      </p>
                      {expense.debtId ? null : (
                        <ActionFeedbackForm action={toggleExpenseStatusAction}>
                          <HiddenInput name="expenseId" value={expense.id} />
                          <HiddenInput
                            name="nextStatus"
                            value={
                              expense.status === "paid" ? "pending" : "paid"
                            }
                          />
                          <button className="min-h-11 rounded-xl border px-3 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--action-soft)]">
                            {expense.status === "paid"
                              ? "Marcar pendiente"
                              : "Marcar pagado"}
                          </button>
                        </ActionFeedbackForm>
                      )}
                    </div>
                  </div>
                ))}
                {activeBudget.expenses.length === 0 ? (
                  <div className="p-4">
                    <Empty label="Todavía no hay gastos planificados." />
                  </div>
                ) : null}
              </div>
            </section>

            <aside className="space-y-5">
              <section
                data-testid="planning-expense-composer"
                className="rounded-[var(--radius-card)] border bg-[var(--surface)] p-5 shadow-[var(--shadow)]"
              >
                <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold">
                  Agregar gasto
                </h2>
                <ActionFeedbackForm
                  action={createExpenseAction}
                  className="mt-4 grid gap-3"
                >
                  <HiddenInput name="budgetId" value={activeBudget.id} />
                  <Input label="Categoría" name="category" />
                  <Input label="Concepto" name="concept" />
                  <Input
                    label="Monto"
                    name="amount"
                    type="number"
                    step="0.01"
                    min="0"
                  />
                  <Submit>Agregar al plan</Submit>
                </ActionFeedbackForm>
              </section>
              <section
                data-testid="planning-advice"
                className="rounded-[var(--radius-card)] border border-[var(--action)] bg-[var(--action-soft)] p-5"
              >
                <h2 className="font-[family-name:var(--font-space-grotesk)] font-semibold text-[var(--action)]">
                  Consejo del mes
                </h2>
                <p className="mt-2 text-sm leading-6 text-[var(--foreground)]">
                  Intentá que tus gastos fijos no superen el 50% de tu ingreso.
                  Así te queda margen para imprevistos y tus metas de ahorro.
                </p>
              </section>
            </aside>
          </div>
        </>
      )}
    </section>
  );
}
