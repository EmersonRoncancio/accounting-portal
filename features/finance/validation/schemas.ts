import { z } from "zod";

import { dollarsToCents } from "../domain/money";

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Usá AAAA-MM.");
const money = z.coerce.number().positive().transform(dollarsToCents);

export const createBudgetSchema = z.object({
  month,
  income: money,
});

export const createExpenseSchema = z.object({
  budgetId: z.uuid(),
  category: z.string().trim().min(1).max(80),
  concept: z.string().trim().min(1).max(160),
  amount: money,
  purchaseId: z.uuid().optional(),
});

export const toggleExpenseSchema = z.object({
  expenseId: z.uuid(),
  nextStatus: z.enum(["pending", "paid"]),
});

export const createDebtSchema = z.object({
  name: z.string().trim().min(1).max(160),
  total: money,
  remaining: money.optional(),
  monthlyInstallment: money,
});

export const recordDebtPaymentSchema = z.object({
  debtId: z.uuid(),
  amount: money,
  budgetId: z.uuid().optional(),
});

export const recordLinkedDebtPaymentSchema = z.object({
  debtId: z.uuid(),
  plannedExpenseId: z.uuid(),
  amount: money,
  idempotencyKey: z.string().trim().min(1).max(80),
});

export const createPurchaseSchema = z.object({
  name: z.string().trim().min(1).max(160),
  targetPrice: money,
  priority: z.enum(["low", "medium", "high"]),
  targetMonth: month,
});

export const convertPurchaseSchema = z.object({
  purchaseId: z.uuid(),
  budgetId: z.uuid(),
  category: z.string().trim().min(1).max(80).default("Lista de deseos"),
});

export const aiAdviceRequestSchema = z.object({
  question: z.string().trim().min(4).max(800),
  month: month.optional(),
});

export type ActionResult = {
  ok: boolean;
  message: string;
};

export function formEntries(formData: FormData) {
  return Object.fromEntries(formData.entries());
}
