import { formatMoney } from "../domain/money";
import type { CategorySummary, PaymentSummary } from "./types";
import { Empty, Metric, Progress } from "./ui-primitives";

export function FinanceSummary({
  incomeCents,
  plannedCents,
  remainingCents,
  categories,
  payment,
}: {
  incomeCents: number;
  plannedCents: number;
  remainingCents: number;
  categories: CategorySummary[];
  payment: PaymentSummary;
}) {
  return (
    <section id="resumen" className="scroll-mt-5">
      <div className="flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-title-accent text-xs font-semibold uppercase tracking-[.18em]">
            Panorama mensual
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold tracking-tight sm:text-4xl">
            Resumen de tu mes financiero.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">
            Una lectura directa de lo que planeaste, pagaste y todavía podés
            decidir.
          </p>
        </div>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Metric label="Ingresos" value={formatMoney(incomeCents)} />
        <Metric
          label="Planificado"
          value={formatMoney(plannedCents)}
          tone="risk"
        />
        <Metric
          label="Saldo libre"
          value={formatMoney(remainingCents)}
          tone={remainingCents >= 0 ? "success" : "danger"}
        />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="rounded-[var(--radius-card)] border bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">
            Distribución por categoría
          </h2>
          <div className="mt-5 space-y-4">
            {categories.length ? (
              categories.map((category) => (
                <div key={category.label}>
                  <Progress
                    value={category.percentage}
                    label={`${category.label} · ${formatMoney(category.amountCents)}`}
                  />
                </div>
              ))
            ) : (
              <Empty label="Todavía no hay gastos para distribuir por categoría." />
            )}
          </div>
        </section>
        <section className="rounded-[var(--radius-card)] border bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">
            Estado de pagos
          </h2>
          <div className="mt-5">
            <Progress
              value={payment.percentage}
              label="Gastos planificados pagados"
            />
            <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-[var(--surface-muted)] p-3">
                <dt className="text-[var(--muted)]">Pagado</dt>
                <dd className="mt-1 font-semibold">
                  {formatMoney(payment.paidCents)}
                </dd>
              </div>
              <div className="rounded-xl bg-[var(--surface-muted)] p-3">
                <dt className="text-[var(--muted)]">Pendiente</dt>
                <dd className="mt-1 font-semibold">
                  {formatMoney(payment.pendingCents)}
                </dd>
              </div>
            </dl>
          </div>
        </section>
      </div>
    </section>
  );
}
