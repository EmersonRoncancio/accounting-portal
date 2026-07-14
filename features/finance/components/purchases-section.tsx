import {
  convertPurchaseAction,
  createPurchaseAction,
} from "../actions/purchases";
import { formatMoney } from "../domain/money";
import { currentBudgetMonth } from "../domain/month";
import type { ActiveBudget, FinanceData } from "./types";
import {
  Empty,
  HiddenInput,
  Input,
  Panel,
  Select,
  Submit,
} from "./ui-primitives";
import { ActionFeedbackForm } from "./action-feedback-form";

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
  purchases: FinanceData["purchases"];
}) {
  return (
    <Panel
      id="compras"
      title="Compras planificadas"
      description="Separá deseos de decisiones reales y convertí solo lo que entra en tu presupuesto."
    >
      <ActionFeedbackForm
        action={createPurchaseAction}
        className="grid gap-3 sm:grid-cols-2"
      >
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
      </ActionFeedbackForm>
      <div className="mt-5 space-y-3">
        {purchases.map((purchase) => (
          <div
            key={purchase.id}
            className="rounded-xl border bg-[var(--surface-muted)] p-4"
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
              <ActionFeedbackForm
                action={convertPurchaseAction}
                className="mt-4"
              >
                <HiddenInput name="purchaseId" value={purchase.id} />
                <HiddenInput name="budgetId" value={activeBudget.id} />
                <HiddenInput name="category" value="Lista de deseos" />
                <button className="min-h-11 rounded-xl border border-[var(--success)] px-4 text-sm font-semibold text-[var(--success)] hover:bg-[var(--success-soft)]">
                  Convertir en gasto
                </button>
              </ActionFeedbackForm>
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
