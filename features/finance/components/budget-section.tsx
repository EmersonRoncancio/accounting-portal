import { createBudgetAction } from "../actions/budgets";
import {
  createExpenseAction,
  toggleExpenseStatusAction,
} from "../actions/expenses";
import { formatMoney } from "../domain/money";
import { currentBudgetMonth } from "../domain/month";
import type { ActiveBudget } from "./types";
import { Empty, Input, Panel, Submit } from "./ui-primitives";

const expenseStatusLabels = {
  pending: "Pendiente",
  paid: "Pagado",
} as const;

export function BudgetSection({
  activeBudget,
}: {
  activeBudget?: ActiveBudget;
}) {
  return (
    <Panel
      title="Presupuesto mensual"
      description="Definí ingresos, gastos previstos y qué obligaciones ya quedaron pagadas."
    >
      <form action={createBudgetAction} className="grid gap-3 sm:grid-cols-3">
        <Input
          label="Mes"
          name="month"
          type="month"
          defaultValue={currentBudgetMonth()}
        />
        <Input
          label="Ingresos"
          name="income"
          type="number"
          step="0.01"
          min="0"
        />
        <Submit>Crear presupuesto</Submit>
      </form>

      {activeBudget ? (
        <div className="mt-6 space-y-4">
          <form
            action={createExpenseAction}
            className="grid gap-3 md:grid-cols-5"
          >
            <input type="hidden" name="budgetId" value={activeBudget.id} />
            <Input label="Categoría" name="category" />
            <Input label="Concepto" name="concept" />
            <Input
              label="Monto"
              name="amount"
              type="number"
              step="0.01"
              min="0"
            />
            <Submit>Agregar gasto</Submit>
          </form>

          <div className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]">
            {activeBudget.expenses.map((expense) => (
              <div
                key={expense.id}
                className="grid gap-3 p-4 sm:grid-cols-[1fr_auto_auto] sm:items-center"
              >
                <div>
                  <p className="font-semibold">{expense.concept}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {expense.category}
                  </p>
                </div>
                <p className="font-mono">{formatMoney(expense.amountCents)}</p>
                <form action={toggleExpenseStatusAction}>
                  <input type="hidden" name="expenseId" value={expense.id} />
                  <input
                    type="hidden"
                    name="nextStatus"
                    value={expense.status === "paid" ? "pending" : "paid"}
                  />
                  <button className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-sm text-[var(--foreground)] hover:bg-[var(--primary-soft)]">
                    {expenseStatusLabels[expense.status]}
                  </button>
                </form>
              </div>
            ))}
            {activeBudget.expenses.length === 0 && (
              <Empty label="Todavía no hay gastos planificados." />
            )}
          </div>
        </div>
      ) : (
        <Empty label="Creá un presupuesto para empezar a planificar gastos." />
      )}
    </Panel>
  );
}
