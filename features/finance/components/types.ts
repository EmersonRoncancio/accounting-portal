export type FinanceData = {
  budgets: Array<{
    id: string;
    month: string;
    incomeCents: number;
    totals: {
      plannedCents: number;
      paidCents: number;
      pendingCents: number;
      remainingCents: number;
      unallocatedCents: number;
      cashRemainingCents: number;
    };
    expenses: Array<{
      id: string;
      category: string;
      concept: string;
      amountCents: number;
      paidAmountCents: number;
      debtId: string | null;
      status: "pending" | "partial" | "paid";
    }>;
  }>;
  debts: Array<{
    id: string;
    name: string;
    totalCents: number;
    remainingCents: number;
    monthlyInstallmentCents: number;
    status: "active" | "paid";
    progress: number;
    obligations: Array<{
      id: string;
      budgetId: string;
      amountCents: number;
      paidAmountCents: number;
      status: "pending" | "partial" | "paid";
    }>;
  }>;
  purchases: Array<{
    id: string;
    name: string;
    targetPriceCents: number;
    priority: "low" | "medium" | "high";
    targetMonth: string;
    status: "planned" | "budgeted" | "purchased" | "deferred";
  }>;
};

export type ActiveBudget = FinanceData["budgets"][number];

export type CategorySummary = {
  label: string;
  amountCents: number;
  percentage: number;
};
export type PaymentSummary = {
  paidCents: number;
  pendingCents: number;
  percentage: number;
};
export type BudgetHistoryItem = {
  month: string;
  incomeCents: number;
  plannedCents: number;
  remainingCents: number;
};
