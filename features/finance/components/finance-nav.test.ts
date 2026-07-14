import { describe, expect, it } from "vitest";

import { FINANCE_NAV_ITEMS, getFinanceNavItemState } from "./finance-nav";

describe("finance navigation", () => {
  it("defines all labeled finance destinations with 44px targets", () => {
    expect(FINANCE_NAV_ITEMS.map((item) => item.href)).toEqual([
      "/resumen",
      "/planificacion",
      "/deudas",
      "/compras",
      "/asesor",
      "/historial",
    ]);
    expect(FINANCE_NAV_ITEMS.every((item) => item.minTargetSize === 44)).toBe(
      true,
    );
    expect(FINANCE_NAV_ITEMS.every((item) => item.label.length > 0)).toBe(true);
  });

  it("marks only the current destination with semantic, non-color active state", () => {
    const current = getFinanceNavItemState("/deudas", "/deudas");
    const other = getFinanceNavItemState("/compras", "/deudas");

    expect(current).toEqual({
      ariaCurrent: "page",
      isActive: true,
      stateLabel: "Sección actual",
    });
    expect(other).toEqual({
      ariaCurrent: undefined,
      isActive: false,
      stateLabel: undefined,
    });
  });
});
