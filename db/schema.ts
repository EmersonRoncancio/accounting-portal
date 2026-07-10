import {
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

export const expenseStatus = pgEnum("expense_status", ["pending", "paid"]);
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
  ],
);

export const plannedExpenses = pgTable("planned_expenses", {
  id: uuid("id").defaultRandom().primaryKey(),
  budgetId: uuid("budget_id")
    .notNull()
    .references(() => monthlyBudgets.id, { onDelete: "cascade" }),
  category: varchar("category", { length: 80 }).notNull(),
  concept: varchar("concept", { length: 160 }).notNull(),
  amountCents: integer("amount_cents").notNull(),
  status: expenseStatus("status").default("pending").notNull(),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  purchaseId: uuid("purchase_id"),
  ...timestamps,
});

export const debts = pgTable("debts", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 160 }).notNull(),
  totalCents: integer("total_cents").notNull(),
  remainingCents: integer("remaining_cents").notNull(),
  monthlyInstallmentCents: integer("monthly_installment_cents").notNull(),
  status: debtStatus("status").default("active").notNull(),
  ...timestamps,
});

export const debtPayments = pgTable("debt_payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  debtId: uuid("debt_id")
    .notNull()
    .references(() => debts.id, { onDelete: "cascade" }),
  budgetId: uuid("budget_id").references(() => monthlyBudgets.id, {
    onDelete: "set null",
  }),
  amountCents: integer("amount_cents").notNull(),
  paidAt: timestamp("paid_at", { withTimezone: true }).defaultNow().notNull(),
  ...timestamps,
});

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
