import { describe, expect, it } from "vitest";

import {
  applyDebtPayment,
  calculateBudgetTotals,
  calculateDebtProgress,
} from "./totals";

describe("finance totals", () => {
  it("keeps remaining balance based on all planned expenses", () => {
    expect(
      calculateBudgetTotals(300_000, [
        { amountCents: 100_000, status: "paid" },
        { amountCents: 50_000, status: "pending" },
      ]),
    ).toEqual({
      incomeCents: 300_000,
      plannedCents: 150_000,
      paidCents: 100_000,
      pendingCents: 50_000,
      unallocatedCents: 150_000,
      cashRemainingCents: 200_000,
      remainingCents: 150_000,
    });
  });

  it("keeps allocation fixed while partial payments reduce cash exactly once", () => {
    expect(
      calculateBudgetTotals(300_000, [
        { amountCents: 100_000, paidAmountCents: 40_000, status: "partial" },
        { amountCents: 50_000, paidAmountCents: 0, status: "pending" },
      ]),
    ).toEqual({
      incomeCents: 300_000,
      plannedCents: 150_000,
      paidCents: 40_000,
      pendingCents: 110_000,
      unallocatedCents: 150_000,
      cashRemainingCents: 260_000,
      remainingCents: 150_000,
    });
  });

  it("caps debt overpayments at the remaining balance", () => {
    expect(applyDebtPayment(10_000, 25_000)).toEqual({
      appliedCents: 10_000,
      nextRemainingCents: 0,
      status: "paid",
    });
  });

  it("caps debt progress at 100%", () => {
    expect(calculateDebtProgress(10_000, -5_000)).toBe(100);
  });
});
