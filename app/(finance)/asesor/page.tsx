import { AiAdvisor } from "@/features/finance/components/ai-advisor";
import { getFinanceAdvisor } from "@/features/finance/data/dashboard";
import { getFinanceRouteUserId } from "@/features/finance/data/route-user";
import { throwIfForcedFinanceRouteError } from "@/features/finance/data/test-route-error";

export default async function AdvisorPage() {
  await throwIfForcedFinanceRouteError();
  const userId = await getFinanceRouteUserId();
  const { budgets } = await getFinanceAdvisor(userId);

  return <AiAdvisor defaultMonth={budgets[0]?.month} />;
}
