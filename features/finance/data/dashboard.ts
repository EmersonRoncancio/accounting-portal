import "server-only";

import { hasDatabaseUrl } from "@/db/client";
import { getBudgetsWithExpenses } from "./budgets";
import { getDebts } from "./debts";
import { getPurchases } from "./purchases";

export async function getFinanceDashboard(userId: string) {
  const [budgets, debts, purchases] = await Promise.all([
    getBudgetsWithExpenses(userId),
    getDebts(userId),
    getPurchases(userId),
  ]);

  return {
    databaseReady: hasDatabaseUrl(),
    budgets,
    debts,
    purchases,
  };
}
