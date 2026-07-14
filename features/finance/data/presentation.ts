import type {
  ActiveBudget,
  BudgetHistoryItem,
  CategorySummary,
  PaymentSummary,
} from "../components/types";

const boundPercentage = (value: number, total: number) =>
  total > 0 ? Math.max(0, Math.min(100, Math.round((value / total) * 100))) : 0;

export function getCategorySummaries(budget?: ActiveBudget): CategorySummary[] {
  if (!budget) return [];
  const amounts = new Map<string, number>();
  for (const expense of budget.expenses)
    amounts.set(
      expense.category,
      (amounts.get(expense.category) ?? 0) + expense.amountCents,
    );
  return [...amounts]
    .map(([label, amountCents]) => ({
      label,
      amountCents,
      percentage: boundPercentage(amountCents, budget.totals.plannedCents),
    }))
    .toSorted((a, b) => b.amountCents - a.amountCents);
}

export function getPaymentSummary(budget?: ActiveBudget): PaymentSummary {
  return {
    paidCents: budget?.totals.paidCents ?? 0,
    pendingCents: budget?.totals.pendingCents ?? 0,
    percentage: boundPercentage(
      budget?.totals.paidCents ?? 0,
      budget?.totals.plannedCents ?? 0,
    ),
  };
}

export function getBudgetHistory(budgets: ActiveBudget[]): BudgetHistoryItem[] {
  return budgets
    .map(({ month, incomeCents, totals }) => ({
      month,
      incomeCents,
      plannedCents: totals.plannedCents,
      remainingCents: totals.remainingCents,
    }))
    .toSorted((a, b) => b.month.localeCompare(a.month));
}
