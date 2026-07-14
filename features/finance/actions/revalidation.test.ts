import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePath = vi.fn();
const captureException = vi.fn();
const requireUserId = vi.fn();
const createBudget = vi.fn();
const isBudgetLockTimeout = vi.fn();
const monthExists = vi.fn();
const createExpense = vi.fn();
const setExpenseStatus = vi.fn();
const createDebt = vi.fn();
const isMutationLockTimeout = vi.fn();
const recordDebtPayment = vi.fn();
const recordLinkedDebtPayment = vi.fn();
const createPurchase = vi.fn();
const convertPurchaseToExpense = vi.fn();

vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@sentry/nextjs", () => ({ captureException }));
vi.mock("@/db/client", () => ({ hasDatabaseUrl: () => true }));
vi.mock("@/features/auth/session", () => ({ requireUserId }));
vi.mock("../data/budgets", () => ({
  createBudget,
  isBudgetLockTimeout,
  monthExists,
}));
vi.mock("../data/expenses", () => ({ createExpense, setExpenseStatus }));
vi.mock("../data/debts", () => ({
  createDebt,
  isMutationLockTimeout,
  recordDebtPayment,
  recordLinkedDebtPayment,
}));
vi.mock("../data/purchases", () => ({
  convertPurchaseToExpense,
  createPurchase,
}));

const id = "00000000-0000-4000-8000-000000000001";
const formData = (entries: Record<string, string>) => {
  const form = new FormData();
  Object.entries(entries).forEach(([key, value]) => form.set(key, value));
  return form;
};

describe.sequential("finance action route revalidation", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    requireUserId.mockResolvedValue("owner-1");
    monthExists.mockResolvedValue(false);
    isBudgetLockTimeout.mockImplementation(
      (error: { code?: string }) => error.code === "55P03",
    );
    createExpense.mockResolvedValue({ id });
    isMutationLockTimeout.mockImplementation(
      (error: { code?: string }) => error.code === "55P03",
    );
    setExpenseStatus.mockResolvedValue(true);
    recordDebtPayment.mockResolvedValue(true);
    recordLinkedDebtPayment.mockResolvedValue({ idempotent: false });
    convertPurchaseToExpense.mockResolvedValue({ id });
  });

  it.each([
    [
      "budget creation",
      () =>
        import("./budgets").then(({ createBudgetAction }) =>
          createBudgetAction(formData({ month: "2026-07", income: "1000" })),
        ),
      ["/resumen", "/planificacion", "/historial"],
    ],
    [
      "expense creation",
      () =>
        import("./expenses").then(({ createExpenseAction }) =>
          createExpenseAction(
            formData({
              budgetId: id,
              category: "Hogar",
              concept: "Luz",
              amount: "10",
            }),
          ),
        ),
      ["/resumen", "/planificacion", "/historial"],
    ],
    [
      "expense status change",
      () =>
        import("./expenses").then(({ toggleExpenseStatusAction }) =>
          toggleExpenseStatusAction(
            formData({ expenseId: id, nextStatus: "paid" }),
          ),
        ),
      ["/resumen", "/planificacion", "/historial"],
    ],
    [
      "debt creation",
      () =>
        import("./debts").then(({ createDebtAction }) =>
          createDebtAction(
            formData({
              name: "Tarjeta",
              total: "500",
              monthlyInstallment: "50",
            }),
          ),
        ),
      ["/resumen", "/planificacion", "/deudas", "/historial"],
    ],
    [
      "debt payment",
      () =>
        import("./debts").then(({ recordDebtPaymentAction }) =>
          recordDebtPaymentAction(formData({ debtId: id, amount: "50" })),
        ),
      ["/resumen", "/planificacion", "/deudas", "/historial"],
    ],
    [
      "linked debt payment",
      () =>
        import("./debts").then(({ recordLinkedDebtPaymentAction }) =>
          recordLinkedDebtPaymentAction(
            formData({
              debtId: id,
              plannedExpenseId: id,
              amount: "50",
              idempotencyKey: "same-request-key",
            }),
          ),
        ),
      ["/resumen", "/planificacion", "/deudas", "/historial"],
    ],
    [
      "purchase creation",
      () =>
        import("./purchases").then(({ createPurchaseAction }) =>
          createPurchaseAction(
            formData({
              name: "Silla",
              targetPrice: "100",
              priority: "medium",
              targetMonth: "2026-07",
            }),
          ),
        ),
      ["/compras"],
    ],
    [
      "purchase conversion",
      () =>
        import("./purchases").then(({ convertPurchaseAction }) =>
          convertPurchaseAction(
            formData({ purchaseId: id, budgetId: id, category: "Hogar" }),
          ),
        ),
      ["/resumen", "/planificacion", "/compras", "/historial"],
    ],
  ])(
    "refreshes only the affected routes after successful %s",
    async (_, action, paths) => {
      await action();

      expect(revalidatePath).toHaveBeenCalledTimes(paths.length);
      expect(revalidatePath).toHaveBeenNthCalledWith(1, paths[0]);
      paths.slice(1).forEach((path, index) => {
        expect(revalidatePath).toHaveBeenNthCalledWith(index + 2, path);
      });
      expect(revalidatePath).not.toHaveBeenCalledWith("/");
      expect(revalidatePath).not.toHaveBeenCalledWith("/asesor");
    },
  );

  it("reports a committed legacy payment truthfully when cache refresh fails", async () => {
    revalidatePath.mockImplementationOnce(() => {
      throw new Error("cache unavailable");
    });

    const { recordDebtPaymentAction } = await import("./debts");
    await expect(
      recordDebtPaymentAction(formData({ debtId: id, amount: "50" })),
    ).resolves.toEqual({
      ok: true,
      message:
        "Pago registrado. La pantalla no se actualizó; recargala antes de registrar otro pago.",
    });
  });

  it("reports a committed idempotent linked payment truthfully when cache refresh fails", async () => {
    recordLinkedDebtPayment.mockResolvedValueOnce({ idempotent: true });
    revalidatePath.mockImplementationOnce(() => {
      throw new Error("cache unavailable");
    });

    const { recordLinkedDebtPaymentAction } = await import("./debts");
    await expect(
      recordLinkedDebtPaymentAction(
        formData({
          debtId: id,
          plannedExpenseId: id,
          amount: "50",
          idempotencyKey: "same-request-key",
        }),
      ),
    ).resolves.toEqual({
      ok: true,
      message:
        "Pago registrado. La pantalla no se actualizó; recargala antes de registrar otro pago.",
    });
  });

  it("maps advisory lock timeouts to actionable debt feedback", async () => {
    const timeout = Object.assign(new Error("lock timeout"), { code: "55P03" });
    createDebt.mockRejectedValueOnce(timeout);

    const { createDebtAction } = await import("./debts");
    await expect(
      createDebtAction(
        formData({
          name: "Tarjeta",
          total: "500",
          monthlyInstallment: "50",
        }),
      ),
    ).resolves.toMatchObject({
      ok: false,
      message: expect.stringContaining("demorando más de lo esperado"),
    });
  });

  it("captures create-debt failures for observability", async () => {
    const error = new Error("database");
    createDebt.mockRejectedValueOnce(error);

    const { createDebtAction } = await import("./debts");
    await createDebtAction(
      formData({
        name: "Tarjeta",
        total: "500",
        monthlyInstallment: "50",
      }),
    );

    expect(captureException).toHaveBeenCalledWith(error, {
      tags: { action: "create_debt" },
    });
  });

  it("maps advisory lock timeouts to truthful budget feedback", async () => {
    const timeout = Object.assign(new Error("lock timeout"), { code: "55P03" });
    createBudget.mockRejectedValueOnce(timeout);

    const { createBudgetAction } = await import("./budgets");
    await expect(
      createBudgetAction(formData({ month: "2026-07", income: "1000" })),
    ).resolves.toMatchObject({
      ok: false,
      message: expect.stringContaining("demorando más de lo esperado"),
    });
  });

  it.each([
    [
      "budget creation",
      () => createBudget.mockRejectedValueOnce(new Error("database")),
      () =>
        import("./budgets").then(({ createBudgetAction }) =>
          createBudgetAction(formData({ month: "2026-07", income: "1000" })),
        ),
    ],
    [
      "expense creation",
      () => createExpense.mockResolvedValueOnce(null),
      () =>
        import("./expenses").then(({ createExpenseAction }) =>
          createExpenseAction(
            formData({
              budgetId: id,
              category: "Hogar",
              concept: "Luz",
              amount: "10",
            }),
          ),
        ),
    ],
    [
      "expense status change",
      () => setExpenseStatus.mockResolvedValueOnce(false),
      () =>
        import("./expenses").then(({ toggleExpenseStatusAction }) =>
          toggleExpenseStatusAction(
            formData({ expenseId: id, nextStatus: "paid" }),
          ),
        ),
    ],
    [
      "debt creation",
      () => createDebt.mockRejectedValueOnce(new Error("database")),
      () =>
        import("./debts").then(({ createDebtAction }) =>
          createDebtAction(
            formData({
              name: "Tarjeta",
              total: "500",
              monthlyInstallment: "50",
            }),
          ),
        ),
    ],
    [
      "debt payment",
      () => recordDebtPayment.mockResolvedValueOnce(false),
      () =>
        import("./debts").then(({ recordDebtPaymentAction }) =>
          recordDebtPaymentAction(formData({ debtId: id, amount: "50" })),
        ),
    ],
    [
      "linked debt payment",
      () =>
        recordLinkedDebtPayment.mockRejectedValueOnce(new Error("database")),
      () =>
        import("./debts").then(({ recordLinkedDebtPaymentAction }) =>
          recordLinkedDebtPaymentAction(
            formData({
              debtId: id,
              plannedExpenseId: id,
              amount: "50",
              idempotencyKey: "same-request-key",
            }),
          ),
        ),
    ],
    [
      "purchase creation",
      () => createPurchase.mockRejectedValueOnce(new Error("database")),
      () =>
        import("./purchases").then(({ createPurchaseAction }) =>
          createPurchaseAction(
            formData({
              name: "Silla",
              targetPrice: "100",
              priority: "medium",
              targetMonth: "2026-07",
            }),
          ),
        ),
    ],
    [
      "purchase conversion",
      () => convertPurchaseToExpense.mockResolvedValueOnce(null),
      () =>
        import("./purchases").then(({ convertPurchaseAction }) =>
          convertPurchaseAction(
            formData({ purchaseId: id, budgetId: id, category: "Hogar" }),
          ),
        ),
    ],
  ])(
    "does not invalidate any route when %s does not commit",
    async (_, arrange, action) => {
      arrange();

      await action();

      expect(revalidatePath).not.toHaveBeenCalled();
    },
  );
});
