import "server-only";

import { headers } from "next/headers";

export async function throwIfForcedFinanceRouteError() {
  if (process.env.NODE_ENV !== "development") return;

  if ((await headers()).get("x-playwright-force-finance-route-error") === "1") {
    throw new Error("Forced finance route error for Playwright.");
  }
}
