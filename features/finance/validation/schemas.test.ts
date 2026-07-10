import { describe, expect, it } from "vitest";

import { aiAdviceRequestSchema, createBudgetSchema } from "./schemas";

describe("finance schemas", () => {
  it("converts budget income dollars to cents", () => {
    expect(
      createBudgetSchema.parse({ month: "2026-07", income: "123.45" }),
    ).toEqual({
      month: "2026-07",
      income: 12_345,
    });
  });

  it("rejects vague AI prompts", () => {
    expect(aiAdviceRequestSchema.safeParse({ question: "yo" }).success).toBe(
      false,
    );
  });
});
