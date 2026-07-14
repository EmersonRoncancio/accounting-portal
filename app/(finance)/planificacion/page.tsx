import { redirect } from "next/navigation";

import { BudgetSection } from "@/features/finance/components/budget-section";
import { getFinancePlanning } from "@/features/finance/data/dashboard";
import { getFinanceRouteUserId } from "@/features/finance/data/route-user";
import { throwIfForcedFinanceRouteError } from "@/features/finance/data/test-route-error";
import { getPlanningMonthNavigation } from "@/features/finance/domain/month";

export default async function PlanningPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  await throwIfForcedFinanceRouteError();
  const navigation = getPlanningMonthNavigation((await searchParams).month);
  if (!navigation.isCanonicalRequest) {
    redirect(`/planificacion?month=${navigation.currentMonth}`);
  }

  const userId = await getFinanceRouteUserId();
  const { activeBudget } = await getFinancePlanning(
    userId,
    navigation.selectedMonth,
  );

  return <BudgetSection activeBudget={activeBudget} navigation={navigation} />;
}
