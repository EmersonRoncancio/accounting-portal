import { FinanceSummary } from "@/features/finance/components/finance-summary";
import {
  getCategorySummaries,
  getPaymentSummary,
} from "@/features/finance/data/presentation";
import { getFinanceSummary } from "@/features/finance/data/dashboard";
import { getFinanceRouteUserId } from "@/features/finance/data/route-user";
import { throwIfForcedFinanceRouteError } from "@/features/finance/data/test-route-error";

export default async function SummaryPage() {
  await throwIfForcedFinanceRouteError();
  const userId = await getFinanceRouteUserId();
  const { budgets } = await getFinanceSummary(userId);
  const activeBudget = budgets[0];

  return (
    <FinanceSummary
      incomeCents={activeBudget?.incomeCents ?? 0}
      plannedCents={activeBudget?.totals.plannedCents ?? 0}
      remainingCents={activeBudget?.totals.remainingCents ?? 0}
      categories={getCategorySummaries(activeBudget)}
      payment={getPaymentSummary(activeBudget)}
    />
  );
}
