import { describe, expect, it } from "vitest";

import {
  addBudgetMonths,
  assertUniqueMonth,
  getPlanningMonthNavigation,
  isValidBudgetMonth,
} from "./month";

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

  it("uses UTC arithmetic across a year rollover", () => {
    expect(addBudgetMonths("2026-12", 1)).toBe("2027-01");
    expect(addBudgetMonths("2027-01", -1)).toBe("2026-12");
  });

  it("accepts only one canonical query month in the inclusive current-to-plus-12 window", () => {
    const now = new Date("2026-12-31T23:30:00-05:00");

    expect(getPlanningMonthNavigation("2027-01", now)).toMatchObject({
      currentMonth: "2027-01",
      maximumMonth: "2028-01",
      isCanonicalRequest: true,
      previousMonth: null,
      nextMonth: "2027-02",
    });
    expect(getPlanningMonthNavigation("2028-01", now)).toMatchObject({
      isCanonicalRequest: true,
      nextMonth: null,
      previousMonth: "2027-12",
    });
  });

  it.each([undefined, ["2027-01", "2027-02"], "2027-1", "2026-12", "2028-02"])(
    "canonicalizes invalid planning month input %j",
    (requestedMonth) => {
      const navigation = getPlanningMonthNavigation(
        requestedMonth,
        new Date("2027-01-01T00:00:00Z"),
      );

      expect(navigation).toMatchObject({
        currentMonth: "2027-01",
        selectedMonth: "2027-01",
        isCanonicalRequest: false,
      });
    },
  );
});
