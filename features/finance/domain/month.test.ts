import { describe, expect, it } from "vitest";

import { assertUniqueMonth, isValidBudgetMonth } from "./month";

describe("budget months", () => {
  it("accepts only YYYY-MM months", () => {
    expect(isValidBudgetMonth("2026-07")).toBe(true);
    expect(isValidBudgetMonth("2026-13")).toBe(false);
  });

  it("prevents duplicate month ambiguity", () => {
    expect(() => assertUniqueMonth(["2026-07"], "2026-07")).toThrow(
      "already exists",
    );
  });
});
