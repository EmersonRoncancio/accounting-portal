import { expect, test } from "@playwright/test";
import { acquireTestDatabaseLock } from "../helpers/test-database";

import { E2E_SHELL_TEST_SESSION_TOKEN } from "./test-session";

const financeRoutes = [
  "/resumen",
  "/planificacion",
  "/deudas",
  "/compras",
  "/asesor",
  "/historial",
];

let releaseDatabaseLock: (() => Promise<void>) | undefined;

test.beforeEach(async ({ page }) => {
  releaseDatabaseLock = await acquireTestDatabaseLock("shared");
  await page.context().addCookies([
    {
      name: "authjs.session-token",
      value: E2E_SHELL_TEST_SESSION_TOKEN,
      url: "http://127.0.0.1:3000",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
});

test.afterEach(async () => {
  await releaseDatabaseLock?.();
  releaseDatabaseLock = undefined;
});

test("redirects home and keeps route navigation, active state, and focus aligned", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/resumen$/);

  const planningLink = page.getByRole("link", { name: /Planificar/ }).first();
  await planningLink.click();
  await expect(page).toHaveURL(/\/planificacion$/);
  await expect(planningLink).toHaveAttribute("aria-current", "page");
  await expect(page.locator("main#contenido")).toBeFocused();

  await page.goBack();
  await expect(page).toHaveURL(/\/resumen$/);
  await expect(
    page.getByRole("link", { name: /Resumen/ }).first(),
  ).toHaveAttribute("aria-current", "page");
});

test("protects every finance deep link without exposing finance content", async ({
  browser,
}) => {
  const context = await browser.newContext();
  const page = await context.newPage();

  for (const route of financeRoutes) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: "Entrá a tu planificación" }),
    ).toBeVisible();
    await expect(page.locator("main#contenido")).toHaveCount(0);
  }

  await context.close();
});
