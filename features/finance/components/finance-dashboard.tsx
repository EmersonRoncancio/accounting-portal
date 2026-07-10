import { SignOutButton } from "@/features/auth/components/sign-out-button";

import { AiAdvisor } from "./ai-advisor";
import { BudgetSection } from "./budget-section";
import { DebtsSection } from "./debts-section";
import { PurchasesSection } from "./purchases-section";
import type { FinanceDashboardData } from "./types";
import { Metric } from "./ui-primitives";
import { formatMoney } from "../domain/money";

export function FinanceDashboard({
  dashboard,
}: {
  dashboard: FinanceDashboardData;
}) {
  const activeBudget = dashboard.budgets[0];
  const remainingCents = activeBudget?.totals.remainingCents ?? 0;
  const plannedCents = activeBudget?.totals.plannedCents ?? 0;
  const incomeCents = activeBudget?.incomeCents ?? 0;
  const plannedRatio =
    incomeCents > 0 ? Math.round((plannedCents / incomeCents) * 100) : 0;

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-6 py-10">
        <header className="relative overflow-hidden rounded-[2.5rem] border border-[var(--border)] bg-[var(--surface)] p-8 shadow-[var(--shadow)]">
          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-blue-500/15 blur-3xl" />
          <div className="absolute bottom-0 right-28 h-40 w-40 rounded-full bg-indigo-500/10 blur-2xl" />
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[var(--primary)]">
                Planificador de finanzas personales
              </p>
              <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">
                Resumen de tu mes financiero.
              </h1>
            </div>
            <SignOutButton />
          </div>
          <p className="relative mt-4 max-w-2xl text-[var(--muted)]">
            Registrá ingresos, obligaciones planificadas, gastos pagados, avance
            de deudas, presión de compras y orientación prudente de IA basada en
            tus datos guardados.
          </p>
          <div className="relative mt-6 grid gap-3 sm:grid-cols-3">
            <StatusPill
              label="Uso del presupuesto"
              value={`${plannedRatio}%`}
              tone="risk"
            />
            <StatusPill
              label="Deudas activas"
              value={`${dashboard.debts.length}`}
              tone="neutral"
            />
            <StatusPill
              label="Compras en radar"
              value={`${dashboard.purchases.length}`}
              tone="success"
            />
          </div>
          {!dashboard.databaseReady && (
            <div className="relative mt-6 rounded-2xl border border-amber-400/40 bg-[var(--risk-soft)] p-4 text-sm text-[var(--risk)]">
              La persistencia está configurada, pero inactiva localmente. Definí{" "}
              <code>DATABASE_URL</code> y ejecutá{" "}
              <code>npm run db:generate</code> y después{" "}
              <code>npm run db:migrate</code>.
            </div>
          )}
        </header>

        <section className="grid gap-4 md:grid-cols-4">
          <Metric
            label="Ingresos"
            value={formatMoney(activeBudget?.incomeCents ?? 0)}
            tone="primary"
          />
          <Metric
            label="Planificado"
            value={formatMoney(activeBudget?.totals.plannedCents ?? 0)}
            tone="risk"
          />
          <Metric
            label="Pendiente"
            value={formatMoney(activeBudget?.totals.pendingCents ?? 0)}
            tone="neutral"
          />
          <Metric
            label="Saldo libre"
            value={formatMoney(remainingCents)}
            tone="success"
          />
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
          <BudgetSection activeBudget={activeBudget} />
          <AiAdvisor defaultMonth={activeBudget?.month} />
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <DebtsSection debts={dashboard.debts} />
          <PurchasesSection
            activeBudget={activeBudget}
            purchases={dashboard.purchases}
          />
        </section>
      </section>
    </main>
  );
}

function StatusPill({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "risk" | "success" | "neutral";
}) {
  const toneClass = {
    risk: "text-[var(--risk)] bg-[var(--risk-soft)]",
    success: "text-[var(--success)] bg-[var(--success-soft)]",
    neutral: "text-[var(--primary)] bg-[var(--primary-soft)]",
  }[tone];

  return (
    <div className={`rounded-2xl px-4 py-3 ${toneClass}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-80">
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}
