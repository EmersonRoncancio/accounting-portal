import { formatMoney } from "../domain/money";
import type { BudgetHistoryItem } from "./types";
import { Empty, Panel } from "./ui-primitives";

export function FinanceHistory({ history }: { history: BudgetHistoryItem[] }) {
  return (
    <Panel
      id="historial"
      title="Historial"
      description="Una vista derivada de los presupuestos que ya guardaste."
    >
      <div className="w-full min-w-0 max-w-full overflow-x-auto">
        {history.length ? (
          <table className="w-full min-w-130 text-left text-sm">
            <thead className="border-b text-xs uppercase tracking-[.1em] text-[var(--muted)]">
              <tr>
                <th className="p-3">Mes</th>
                <th className="p-3">Ingresos</th>
                <th className="p-3">Planificado</th>
                <th className="p-3">Saldo libre</th>
              </tr>
            </thead>
            <tbody>
              {history.map((item) => (
                <tr key={item.month} className="border-b last:border-0">
                  <td className="p-3 font-medium">{item.month}</td>
                  <td className="p-3">{formatMoney(item.incomeCents)}</td>
                  <td className="p-3">{formatMoney(item.plannedCents)}</td>
                  <td className="p-3">{formatMoney(item.remainingCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty label="Todavía no hay presupuestos guardados para mostrar en el historial." />
        )}
      </div>
    </Panel>
  );
}
