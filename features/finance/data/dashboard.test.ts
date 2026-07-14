import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCategorySummaries, getPaymentSummary } from "./presentation";

const getBudgetsWithExpenses = vi.fn();
const getBudgetWithExpenses = vi.fn();
const getDebts = vi.fn();
const getPurchases = vi.fn();

vi.mock("./budgets", () => ({ getBudgetWithExpenses, getBudgetsWithExpenses }));
vi.mock("./debts", () => ({ getDebts }));
vi.mock("./purchases", () => ({ getPurchases }));
vi.mock("@/db/client", () => ({ hasDatabaseUrl: () => true }));
vi.mock("server-only", () => ({}));
vi.mock("react", async (importOriginal) => {
  const react = await importOriginal<typeof import("react")>();
  return {
    ...react,
    cache: <T extends (key: string) => Promise<unknown>>(loader: T) => {
      const values = new Map<string, ReturnType<T>>();
      return ((key: string) => {
        const cached = values.get(key);
        if (cached) return cached;
        const value = loader(key);
        values.set(key, value);
        return value;
      }) as T;
    },
  };
});

describe("dashboard presentation selectors", () => {
  it("returns safe empty and zero-income summaries", () => {
    expect(getCategorySummaries()).toEqual([]);
    expect(getPaymentSummary()).toEqual({
      paidCents: 0,
      pendingCents: 0,
      percentage: 0,
    });
  });

  it("groups categories and bounds payment percentages", () => {
    const budget = {
      id: "b",
      month: "2026-07",
      incomeCents: 0,
      totals: {
        plannedCents: 100,
        paidCents: 150,
        pendingCents: 0,
        remainingCents: -100,
      },
      expenses: [
        {
          id: "1",
          category: "Vivienda",
          concept: "Alquiler",
          amountCents: 60,
          status: "paid" as const,
        },
        {
          id: "2",
          category: "Vivienda",
          concept: "Servicios",
          amountCents: 40,
          status: "pending" as const,
        },
      ],
    };
    expect(getCategorySummaries(budget)).toEqual([
      { label: "Vivienda", amountCents: 100, percentage: 100 },
    ]);
    expect(getPaymentSummary(budget).percentage).toBe(100);
  });
});

describe("focused finance route loaders", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getBudgetsWithExpenses.mockResolvedValue([]);
    getBudgetWithExpenses.mockResolvedValue(undefined);
    getDebts.mockResolvedValue([]);
    getPurchases.mockResolvedValue([]);
  });

  it("scopes summary and selected planning reads to the requested user and month", async () => {
    const { getFinancePlanning, getFinanceSummary } =
      await import("./dashboard");

    await getFinanceSummary("owner-a");
    await getFinancePlanning("owner-b", "2026-08");

    expect(getBudgetsWithExpenses).toHaveBeenCalledWith("owner-a");
    expect(getBudgetWithExpenses).toHaveBeenCalledWith("owner-b", "2026-08");
    expect(getDebts).not.toHaveBeenCalled();
    expect(getPurchases).not.toHaveBeenCalled();
  });

  it("keeps a missing selected month empty instead of falling back to another budget", async () => {
    getBudgetsWithExpenses.mockResolvedValue([{ month: "2026-09" }]);
    getBudgetWithExpenses.mockResolvedValue(undefined);
    const { getFinancePlanning } = await import("./dashboard");

    await expect(getFinancePlanning("owner-a", "2026-08")).resolves.toEqual({
      activeBudget: undefined,
    });
    expect(getBudgetsWithExpenses).not.toHaveBeenCalled();
  });

  it("starts independent debt and purchase route reads together", async () => {
    const { getFinanceDebts, getFinancePurchases } =
      await import("./dashboard");

    await Promise.all([
      getFinanceDebts("owner-parallel"),
      getFinancePurchases("owner-parallel"),
    ]);

    expect(getBudgetsWithExpenses).toHaveBeenCalledWith("owner-parallel");
    expect(getDebts).toHaveBeenCalledWith("owner-parallel");
    expect(getPurchases).toHaveBeenCalledWith("owner-parallel");
  });

  it("loads user-owned linked obligations with the debt route", async () => {
    getDebts.mockResolvedValue([
      {
        id: "debt-1",
        obligations: [
          {
            id: "expense-1",
            paidAmountCents: 2_500,
            status: "partial",
          },
        ],
      },
    ]);
    const { getFinanceDebts } = await import("./dashboard");

    const { debts } = await getFinanceDebts("owner-linked");

    expect(getDebts).toHaveBeenCalledWith("owner-linked");
    expect(debts[0]).toMatchObject({
      id: "debt-1",
      obligations: [{ id: "expense-1", paidAmountCents: 2_500 }],
    });
  });

  it("deduplicates a shared budget read with a primitive user key", async () => {
    const { getFinanceSummary } = await import("./dashboard");

    await Promise.all([
      getFinanceSummary("owner-dedupe"),
      getFinanceSummary("owner-dedupe"),
    ]);

    expect(getBudgetsWithExpenses).toHaveBeenCalledTimes(1);
    expect(getBudgetsWithExpenses).toHaveBeenCalledWith("owner-dedupe");
  });
});
