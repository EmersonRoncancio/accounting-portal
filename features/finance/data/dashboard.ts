import "server-only";

import { cache } from "react";

import { getBudgetWithExpenses, getBudgetsWithExpenses } from "./budgets";
import { getDebts } from "./debts";
import { getPurchases } from "./purchases";

const getCachedBudgets = cache(async (userId: string) =>
  getBudgetsWithExpenses(userId),
);

export async function getFinanceSummary(userId: string) {
  const budgets = await getCachedBudgets(userId);
  return { budgets };
}

export async function getFinancePlanning(userId: string, month: string) {
  const activeBudget = await getBudgetWithExpenses(userId, month);
  return { activeBudget };
}

export async function getFinanceDebts(userId: string) {
  const [budgets, debts] = await Promise.all([
    getCachedBudgets(userId),
    getDebts(userId),
  ]);
  return { budgets, debts };
}

export async function getFinancePurchases(userId: string) {
  const [budgets, purchases] = await Promise.all([
    getCachedBudgets(userId),
    getPurchases(userId),
  ]);
  return { budgets, purchases };
}

export async function getFinanceAdvisor(userId: string) {
  const budgets = await getCachedBudgets(userId);
  return { budgets };
}

export async function getFinanceAdvisorContext(userId: string) {
  const [budgets, debts, purchases] = await Promise.all([
    getCachedBudgets(userId),
    getDebts(userId),
    getPurchases(userId),
  ]);
  return { budgets, debts, purchases };
}

export async function getFinanceHistory(userId: string) {
  const budgets = await getCachedBudgets(userId);
  return { budgets };
}
