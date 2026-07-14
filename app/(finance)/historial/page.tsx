import { FinanceHistory } from "@/features/finance/components/finance-history";
import { getFinanceHistory } from "@/features/finance/data/dashboard";
import { getBudgetHistory } from "@/features/finance/data/presentation";
import { getFinanceRouteUserId } from "@/features/finance/data/route-user";
import { throwIfForcedFinanceRouteError } from "@/features/finance/data/test-route-error";

export default async function HistoryPage() {
  await throwIfForcedFinanceRouteError();
  const userId = await getFinanceRouteUserId();
  const { budgets } = await getFinanceHistory(userId);

  return <FinanceHistory history={getBudgetHistory(budgets)} />;
}
