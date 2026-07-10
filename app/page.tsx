import { auth } from "@/auth";
import { AuthGate } from "@/features/auth/components/auth-gate";
import { FinanceDashboard } from "@/features/finance/components/finance-dashboard";
import { getFinanceDashboard } from "@/features/finance/data/dashboard";

export default async function Home() {
  const session = await auth();
  if (!session?.user?.id) return <AuthGate />;

  const dashboard = await getFinanceDashboard(session.user.id);
  return <FinanceDashboard dashboard={dashboard} />;
}
