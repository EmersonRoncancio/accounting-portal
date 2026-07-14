import "server-only";

import { createHash } from "node:crypto";

import { getFinanceAdvisorContext } from "../data/dashboard";
import { formatMoney } from "../domain/money";

export async function buildPlannerContext(userId: string, month?: string) {
  const dashboard = await getFinanceAdvisorContext(userId);
  const budgets = month
    ? dashboard.budgets.filter((budget) => budget.month === month)
    : dashboard.budgets.slice(0, 3);

  const summary = {
    budgets: budgets.map((budget) => ({
      month: budget.month,
      income: formatMoney(budget.incomeCents),
      planned: formatMoney(budget.totals.plannedCents),
      paid: formatMoney(budget.totals.paidCents),
      pending: formatMoney(budget.totals.pendingCents),
      remaining: formatMoney(budget.totals.remainingCents),
    })),
    debts: dashboard.debts.map((debt) => ({
      name: debt.name,
      remaining: formatMoney(debt.remainingCents),
      monthlyInstallment: formatMoney(debt.monthlyInstallmentCents),
      progress: `${debt.progress}%`,
      status: debt.status,
    })),
    purchases: dashboard.purchases.map((purchase) => ({
      name: purchase.name,
      targetPrice: formatMoney(purchase.targetPriceCents),
      priority: purchase.priority,
      targetMonth: purchase.targetMonth,
      status: purchase.status,
    })),
  };

  return {
    summary,
    hash: createHash("sha256").update(JSON.stringify(summary)).digest("hex"),
  };
}

export function asksForUnsupportedAdvice(question: string) {
  return /\b(invest|stock|crypto|tax|legal|lawsuit|guarantee|guaranteed|sure profit|certified|invertir|acciones|impuestos|demanda|garant[ií]a|garantizado|ganancia segura|certificado)\b/i.test(
    question,
  );
}

export function buildSafetyPrompt(question: string, context: unknown) {
  return `Sos un asistente prudente de planificación de finanzas personales.

Reglas:
- Respondé siempre en español claro y natural.
- Usá solo el contexto resumido del planificador que aparece abajo.
- Ofrecé alternativas, prioridades y observaciones de planificación.
- No des asesoramiento financiero, fiscal, legal, de inversión ni de resultados garantizados como profesional.
- Si la persona pide asesoramiento no permitido, rechazalo y redirigí a orientación general de presupuesto.

Contexto del planificador:
${JSON.stringify(context, null, 2)}

Pregunta de la persona:
${question}`;
}
