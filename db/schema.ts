import {
  check,
  foreignKey,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const expenseStatus = pgEnum("expense_status", [
  "pending",
  "partial",
  "paid",
]);
export const debtStatus = pgEnum("debt_status", ["active", "paid"]);
export const purchasePriority = pgEnum("purchase_priority", [
  "low",
  "medium",
  "high",
]);
export const purchaseStatus = pgEnum("purchase_status", [
  "planned",
  "budgeted",
  "purchased",
  "deferred",
]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
};

export const users = pgTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("email_verified", {
    mode: "date",
    withTimezone: true,
  }),
  image: text("image"),
});

export const accounts = pgTable(
  "accounts",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [
    primaryKey({ columns: [account.provider, account.providerAccountId] }),
  ],
);

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date", withTimezone: true }).notNull(),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
  },
  (verificationToken) => [
    primaryKey({
      columns: [verificationToken.identifier, verificationToken.token],
    }),
  ],
);

export const monthlyBudgets = pgTable(
  "monthly_budgets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    month: varchar("month", { length: 7 }).notNull(),
    incomeCents: integer("income_cents").notNull(),
    ...timestamps,
  },
  (budget) => [
    uniqueIndex("monthly_budgets_user_month_idx").on(
      budget.userId,
      budget.month,
    ),
    uniqueIndex("monthly_budgets_id_user_idx").on(budget.id, budget.userId),
  ],
);

export const debts = pgTable(
  "debts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 160 }).notNull(),
    totalCents: integer("total_cents").notNull(),
    remainingCents: integer("remaining_cents").notNull(),
    monthlyInstallmentCents: integer("monthly_installment_cents").notNull(),
    status: debtStatus("status").default("active").notNull(),
    ...timestamps,
  },
  (debt) => [uniqueIndex("debts_id_user_idx").on(debt.id, debt.userId)],
);

export const plannedExpenses = pgTable(
  "planned_expenses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    budgetId: uuid("budget_id")
      .notNull()
      .references(() => monthlyBudgets.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    debtId: uuid("debt_id"),
    category: varchar("category", { length: 80 }).notNull(),
    concept: varchar("concept", { length: 160 }).notNull(),
    amountCents: integer("amount_cents").notNull(),
    paidAmountCents: integer("paid_amount_cents").default(0).notNull(),
    status: expenseStatus("status").default("pending").notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    purchaseId: uuid("purchase_id"),
    ...timestamps,
  },
  (expense) => [
    uniqueIndex("planned_expenses_id_user_idx").on(expense.id, expense.userId),
    uniqueIndex("planned_expenses_budget_debt_idx")
      .on(expense.budgetId, expense.debtId)
      .where(sql`${expense.debtId} IS NOT NULL`),
    foreignKey({
      columns: [expense.budgetId, expense.userId],
      foreignColumns: [monthlyBudgets.id, monthlyBudgets.userId],
      name: "planned_expenses_budget_user_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [expense.debtId, expense.userId],
      foreignColumns: [debts.id, debts.userId],
      name: "planned_expenses_debt_user_fk",
    }).onDelete("cascade"),
    check("planned_expenses_amount_positive", sql`${expense.amountCents} > 0`),
    check(
      "planned_expenses_paid_amount_range",
      sql`${expense.paidAmountCents} >= 0 AND ${expense.paidAmountCents} <= ${expense.amountCents}`,
    ),
    check(
      "planned_expenses_status_paid_amount",
      sql`(${expense.status} = 'pending' AND ${expense.paidAmountCents} = 0) OR (${expense.status} = 'partial' AND ${expense.paidAmountCents} > 0 AND ${expense.paidAmountCents} < ${expense.amountCents}) OR (${expense.status} = 'paid' AND ${expense.paidAmountCents} = ${expense.amountCents})`,
    ),
    check(
      "planned_expenses_debt_requires_user",
      sql`${expense.debtId} IS NULL OR ${expense.userId} IS NOT NULL`,
    ),
  ],
);

export const debtPayments = pgTable(
  "debt_payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    debtId: uuid("debt_id")
      .notNull()
      .references(() => debts.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    plannedExpenseId: uuid("planned_expense_id"),
    budgetId: uuid("budget_id").references(() => monthlyBudgets.id, {
      onDelete: "set null",
    }),
    idempotencyKey: varchar("idempotency_key", { length: 80 }),
    amountCents: integer("amount_cents").notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }).defaultNow().notNull(),
    ...timestamps,
  },
  (payment) => [
    uniqueIndex("debt_payments_user_idempotency_idx")
      .on(payment.userId, payment.idempotencyKey)
      .where(sql`${payment.idempotencyKey} IS NOT NULL`),
    foreignKey({
      columns: [payment.debtId, payment.userId],
      foreignColumns: [debts.id, debts.userId],
      name: "debt_payments_debt_user_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [payment.plannedExpenseId, payment.userId],
      foreignColumns: [plannedExpenses.id, plannedExpenses.userId],
      name: "debt_payments_expense_user_fk",
    }).onDelete("cascade"),
    check("debt_payments_amount_positive", sql`${payment.amountCents} > 0`),
    check(
      "debt_payments_linked_requires_owner",
      sql`${payment.plannedExpenseId} IS NULL OR (${payment.userId} IS NOT NULL AND ${payment.debtId} IS NOT NULL)`,
    ),
  ],
);

export const plannedPurchases = pgTable("planned_purchases", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 160 }).notNull(),
  targetPriceCents: integer("target_price_cents").notNull(),
  priority: purchasePriority("priority").default("medium").notNull(),
  targetMonth: varchar("target_month", { length: 7 }).notNull(),
  status: purchaseStatus("status").default("planned").notNull(),
  expenseId: uuid("expense_id"),
  ...timestamps,
});

export const aiAdviceRequests = pgTable("ai_advice_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  month: varchar("month", { length: 7 }),
  contextHash: varchar("context_hash", { length: 80 }).notNull(),
  response: text("response").notNull(),
  safetyOutcome: varchar("safety_outcome", { length: 80 }).notNull(),
  ...timestamps,
});
