ALTER TYPE "public"."expense_status" ADD VALUE IF NOT EXISTS 'partial';--> statement-breakpoint
ALTER TABLE "planned_expenses" ADD COLUMN IF NOT EXISTS "user_id" text;--> statement-breakpoint
ALTER TABLE "planned_expenses" ADD COLUMN IF NOT EXISTS "debt_id" uuid;--> statement-breakpoint
ALTER TABLE "planned_expenses" ADD COLUMN IF NOT EXISTS "paid_amount_cents" integer NOT NULL DEFAULT 0;--> statement-breakpoint
ALTER TABLE "debt_payments" ADD COLUMN IF NOT EXISTS "user_id" text;--> statement-breakpoint
ALTER TABLE "debt_payments" ADD COLUMN IF NOT EXISTS "planned_expense_id" uuid;--> statement-breakpoint
ALTER TABLE "debt_payments" ADD COLUMN IF NOT EXISTS "idempotency_key" varchar(80);--> statement-breakpoint

UPDATE "planned_expenses" AS expense
SET "user_id" = budget."user_id"
FROM "monthly_budgets" AS budget
WHERE expense."budget_id" = budget."id"
  AND expense."user_id" IS NULL
  AND budget."user_id" IS NOT NULL;--> statement-breakpoint
UPDATE "planned_expenses"
SET "paid_amount_cents" = "amount_cents"
WHERE "status" = 'paid' AND "paid_amount_cents" = 0;--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "monthly_budgets_id_user_idx" ON "monthly_budgets" ("id", "user_id");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "debts_id_user_idx" ON "debts" ("id", "user_id");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "planned_expenses_id_user_idx" ON "planned_expenses" ("id", "user_id");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "planned_expenses_budget_debt_idx" ON "planned_expenses" ("budget_id", "debt_id") WHERE "debt_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "debt_payments_user_idempotency_idx" ON "debt_payments" ("user_id", "idempotency_key") WHERE "idempotency_key" IS NOT NULL;--> statement-breakpoint

ALTER TABLE "planned_expenses" ADD CONSTRAINT "planned_expenses_budget_user_fk" FOREIGN KEY ("budget_id", "user_id") REFERENCES "monthly_budgets" ("id", "user_id") ON DELETE CASCADE NOT VALID;--> statement-breakpoint
ALTER TABLE "planned_expenses" ADD CONSTRAINT "planned_expenses_debt_user_fk" FOREIGN KEY ("debt_id", "user_id") REFERENCES "debts" ("id", "user_id") ON DELETE CASCADE NOT VALID;--> statement-breakpoint
ALTER TABLE "debt_payments" ADD CONSTRAINT "debt_payments_debt_user_fk" FOREIGN KEY ("debt_id", "user_id") REFERENCES "debts" ("id", "user_id") ON DELETE CASCADE NOT VALID;--> statement-breakpoint
ALTER TABLE "debt_payments" ADD CONSTRAINT "debt_payments_expense_user_fk" FOREIGN KEY ("planned_expense_id", "user_id") REFERENCES "planned_expenses" ("id", "user_id") ON DELETE CASCADE NOT VALID;--> statement-breakpoint

ALTER TABLE "planned_expenses" ADD CONSTRAINT "planned_expenses_amount_positive" CHECK ("amount_cents" > 0) NOT VALID;--> statement-breakpoint
ALTER TABLE "planned_expenses" ADD CONSTRAINT "planned_expenses_paid_amount_range" CHECK ("paid_amount_cents" >= 0 AND "paid_amount_cents" <= "amount_cents") NOT VALID;--> statement-breakpoint
ALTER TABLE "planned_expenses" ADD CONSTRAINT "planned_expenses_status_paid_amount" CHECK (("status" = 'pending' AND "paid_amount_cents" = 0) OR ("status" = 'partial' AND "paid_amount_cents" > 0 AND "paid_amount_cents" < "amount_cents") OR ("status" = 'paid' AND "paid_amount_cents" = "amount_cents")) NOT VALID;--> statement-breakpoint
ALTER TABLE "planned_expenses" ADD CONSTRAINT "planned_expenses_debt_requires_user" CHECK ("debt_id" IS NULL OR "user_id" IS NOT NULL) NOT VALID;--> statement-breakpoint
ALTER TABLE "debt_payments" ADD CONSTRAINT "debt_payments_amount_positive" CHECK ("amount_cents" > 0) NOT VALID;--> statement-breakpoint
ALTER TABLE "debt_payments" ADD CONSTRAINT "debt_payments_linked_requires_owner" CHECK ("planned_expense_id" IS NULL OR ("user_id" IS NOT NULL AND "debt_id" IS NOT NULL)) NOT VALID;
