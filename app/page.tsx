import { auth } from "@/auth";
import { FinanceDashboard } from "@/features/finance/components/finance-dashboard";
import { getFinanceDashboard } from "@/features/finance/data/dashboard";
import { redirect } from "next/navigation";

export default async function Home() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const dashboard = await getFinanceDashboard(session.user.id);
  return <FinanceDashboard dashboard={dashboard} />;
}
