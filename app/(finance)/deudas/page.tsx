import { DebtsSection } from "@/features/finance/components/debts-section";
import { getFinanceDebts } from "@/features/finance/data/dashboard";
import { getFinanceRouteUserId } from "@/features/finance/data/route-user";
import { throwIfForcedFinanceRouteError } from "@/features/finance/data/test-route-error";

export default async function DebtsPage() {
  await throwIfForcedFinanceRouteError();
  const userId = await getFinanceRouteUserId();
  const { debts } = await getFinanceDebts(userId);

  return <DebtsSection debts={debts} />;
}
