export type ExpenseLike = {
  amountCents: number;
  status: "pending" | "paid";
};

export function calculateBudgetTotals(
  incomeCents: number,
  expenses: ExpenseLike[],
) {
  const plannedCents = expenses.reduce(
    (sum, expense) => sum + expense.amountCents,
    0,
  );
  const paidCents = expenses.reduce(
    (sum, expense) =>
      sum + (expense.status === "paid" ? expense.amountCents : 0),
    0,
  );
  const pendingCents = plannedCents - paidCents;

  return {
    incomeCents,
    plannedCents,
    paidCents,
    pendingCents,
    remainingCents: incomeCents - plannedCents,
  };
}

export function applyDebtPayment(remainingCents: number, paymentCents: number) {
  const appliedCents = Math.min(Math.max(paymentCents, 0), remainingCents);
  const nextRemainingCents = remainingCents - appliedCents;

  return {
    appliedCents,
    nextRemainingCents,
    status: nextRemainingCents === 0 ? "paid" : "active",
  } as const;
}

export function calculateDebtProgress(
  totalCents: number,
  remainingCents: number,
) {
  if (totalCents <= 0) return 100;
  return Math.min(
    100,
    Math.round(((totalCents - remainingCents) / totalCents) * 100),
  );
}
