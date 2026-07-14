import { hasDatabaseUrl } from "@/db/client";
import { FinanceShell } from "@/features/finance/components/finance-shell";
import { getFinanceRouteUserId } from "@/features/finance/data/route-user";

export default async function FinanceLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await getFinanceRouteUserId();

  return (
    <FinanceShell databaseReady={hasDatabaseUrl()}>{children}</FinanceShell>
  );
}
