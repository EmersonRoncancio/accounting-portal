export type FinanceDashboardData = {
  databaseReady: boolean;
  budgets: Array<{
    id: string;
    month: string;
    incomeCents: number;
    totals: {
      plannedCents: number;
      paidCents: number;
      pendingCents: number;
      remainingCents: number;
    };
    expenses: Array<{
      id: string;
      category: string;
      concept: string;
      amountCents: number;
      status: "pending" | "paid";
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

export type ActiveBudget = FinanceDashboardData["budgets"][number];
