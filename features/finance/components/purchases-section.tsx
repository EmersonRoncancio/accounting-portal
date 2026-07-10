import {
  convertPurchaseAction,
  createPurchaseAction,
} from "../actions/purchases";
import { formatMoney } from "../domain/money";
import { currentBudgetMonth } from "../domain/month";
import type { ActiveBudget, FinanceDashboardData } from "./types";
import { Empty, Input, Panel, Select, Submit } from "./ui-primitives";

const priorityLabels = {
  low: "Baja",
  medium: "Media",
  high: "Alta",
} as const;

export function PurchasesSection({
  activeBudget,
  purchases,
}: {
  activeBudget?: ActiveBudget;
  purchases: FinanceDashboardData["purchases"];
}) {
  return (
    <Panel
      title="Compras planificadas"
      description="Separá deseos de decisiones reales y convertí solo lo que entra en tu presupuesto."
    >
      <form action={createPurchaseAction} className="grid gap-3 sm:grid-cols-2">
        <Input label="Nombre" name="name" />
        <Input
          label="Precio objetivo"
          name="targetPrice"
          type="number"
          step="0.01"
          min="0"
        />
        <Select
          label="Prioridad"
          name="priority"
          options={[
            { value: "low", label: "Baja" },
            { value: "medium", label: "Media" },
            { value: "high", label: "Alta" },
          ]}
        />
        <Input
          label="Mes objetivo"
          name="targetMonth"
          type="month"
          defaultValue={currentBudgetMonth()}
        />
        <Submit>Planificar compra</Submit>
      </form>
      <div className="mt-5 space-y-3">
        {purchases.map((purchase) => (
          <div
            key={purchase.id}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4"
          >
            <div className="flex justify-between gap-3">
              <div>
                <p className="font-semibold">{purchase.name}</p>
                <p className="text-sm text-[var(--muted)]">
                  Prioridad {priorityLabels[purchase.priority].toLowerCase()} ·{" "}
                  {purchase.targetMonth}
                </p>
              </div>
              <p className="font-mono">
                {formatMoney(purchase.targetPriceCents)}
              </p>
            </div>
            {activeBudget && purchase.status === "planned" && (
              <form action={convertPurchaseAction} className="mt-4">
                <input type="hidden" name="purchaseId" value={purchase.id} />
                <input type="hidden" name="budgetId" value={activeBudget.id} />
                <input type="hidden" name="category" value="Lista de deseos" />
                <button className="rounded-xl border border-[var(--success)] px-4 py-2 text-sm font-semibold text-[var(--success)] hover:bg-[var(--success-soft)]">
                  Convertir en gasto
                </button>
              </form>
            )}
          </div>
        ))}
        {purchases.length === 0 && (
          <Empty label="Todavía no hay compras planificadas." />
        )}
      </div>
    </Panel>
  );
}
