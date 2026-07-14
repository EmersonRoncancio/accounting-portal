import { PurchasesSection } from "@/features/finance/components/purchases-section";
import { getFinancePurchases } from "@/features/finance/data/dashboard";
import { getFinanceRouteUserId } from "@/features/finance/data/route-user";
import { throwIfForcedFinanceRouteError } from "@/features/finance/data/test-route-error";

export default async function PurchasesPage() {
  await throwIfForcedFinanceRouteError();
  const userId = await getFinanceRouteUserId();
  const { budgets, purchases } = await getFinancePurchases(userId);

  return <PurchasesSection activeBudget={budgets[0]} purchases={purchases} />;
}
