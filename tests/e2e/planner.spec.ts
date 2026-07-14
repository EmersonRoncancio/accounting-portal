import { expect, test } from "@playwright/test";
import {
  addBudgetMonths,
  currentBudgetMonth,
} from "@/features/finance/domain/month";
import { acquireTestDatabaseLock } from "../helpers/test-database";
import {
  E2E_RUNTIME_TEST_SESSION_TOKEN,
  E2E_SHELL_TEST_SESSION_TOKEN,
  E2E_TEST_SESSION_TOKEN,
  E2E_VISUAL_TEST_SESSION_TOKEN,
} from "./test-session";

let releaseDatabaseLock: (() => Promise<void>) | undefined;

test.beforeEach(async ({ page }) => {
  releaseDatabaseLock = await acquireTestDatabaseLock("exclusive");
  await page.context().addCookies([
    {
      name: "authjs.session-token",
      value: E2E_TEST_SESSION_TOKEN,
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

test("preserves workflows across their routes and refreshes converted purchases", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const month = new Date().toISOString().slice(0, 7);
  await page.goto("/");
  await expect(page).toHaveURL(/\/resumen$/);
  await expect(
    page.getByRole("heading", {
      name: "Resumen de tu mes financiero.",
    }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Planificar" }).first().click();
  await expect(page).toHaveURL(/\/planificacion\?month=\d{4}-\d{2}$/);
  await expect(page.locator("main#contenido")).toBeFocused();

  const budgetPanel = page.locator("#planificar");
  await budgetPanel.getByLabel("Mes").fill(month);
  await budgetPanel.getByLabel("Ingresos").fill("1200");
  await budgetPanel.getByRole("button", { name: "Crear presupuesto" }).click();
  await expect(budgetPanel.getByRole("status")).toHaveText(
    "Presupuesto creado.",
  );
  await page.reload();
  await page.getByRole("link", { name: "Resumen" }).first().click();
  await expect(page.getByText("$1,200.00").first()).toBeVisible();
  await page.getByRole("link", { name: "Planificar" }).first().click();

  await budgetPanel.getByLabel("Categoría").fill("Vivienda");
  await budgetPanel.getByLabel("Concepto").fill("Rent");
  await budgetPanel.getByLabel("Monto").fill("500");
  await budgetPanel.getByRole("button", { name: "Agregar al plan" }).click();
  await expect(budgetPanel.getByRole("status")).toHaveText("Gasto agregado.");
  await page.reload();
  await expect(page.getByText("Rent")).toBeVisible();
  await expect(page.getByTestId("planning-allocation-summary")).toBeVisible();
  await expect(page.getByTestId("planning-expense-ledger")).toBeVisible();
  await expect(page.getByTestId("planning-expense-composer")).toBeVisible();
  await expect(page.getByTestId("planning-advice")).toBeVisible();
  const allocationSummary = page.getByTestId("planning-allocation-summary");
  await expect(
    allocationSummary.getByText("Monto disponible del mes"),
  ).toBeVisible();
  await expect(allocationSummary.getByText("Asignado")).toBeVisible();
  await expect(
    allocationSummary.getByText("Sin asignar", { exact: true }),
  ).toBeVisible();
  await expect(allocationSummary.getByText("Efectivo restante")).toBeVisible();
  await expect(allocationSummary.getByText("$500.00")).toBeVisible();
  await expect(allocationSummary.getByText("$700.00")).toHaveCount(2);
  await expect(page.getByTestId("planning-cash-remaining")).toHaveText(
    "$1,200.00",
  );
  await expect(page.getByRole("button", { name: "Gasto fijo" })).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Eliminar gasto" }),
  ).toHaveCount(0);
  await budgetPanel.getByRole("button", { name: "Marcar pagado" }).click();
  await page.reload();
  await expect(page.getByTestId("planning-cash-remaining")).toHaveText(
    "$700.00",
  );
  await expect(
    page.getByTestId("planning-allocation-summary").getByText("$700.00"),
  ).toHaveCount(3);
  await expect(
    budgetPanel.getByRole("button", { name: "Marcar pendiente" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Deudas" }).first().click();
  await expect(page).toHaveURL(/\/deudas$/);
  const debtPanel = page
    .getByRole("heading", { name: "Deudas" })
    .locator("xpath=ancestor::section[1]");
  await debtPanel.getByLabel("Nombre").fill("Credit card");
  await debtPanel.getByLabel("Total").fill("300");
  await debtPanel.getByLabel("Saldo pendiente").fill("100");
  await debtPanel.getByLabel("Cuota mensual").fill("50");
  await debtPanel.getByRole("button", { name: "Crear deuda" }).click();
  await expect(debtPanel.getByRole("status")).toHaveText("Deuda creada.");
  await page.reload();
  await expect(page.getByText("Credit card")).toBeVisible();
  await debtPanel.getByPlaceholder("$50.00").fill("25");
  await debtPanel.getByRole("button", { name: "Pagar" }).click();
  await expect(debtPanel.getByRole("status")).toHaveText(
    "Pago de la cuota registrado.",
  );
  await page.reload();
  await expect(debtPanel.getByText("$75.00 pendientes")).toBeVisible();

  await page.getByRole("link", { name: "Compras" }).first().click();
  await expect(page).toHaveURL(/\/compras$/);
  const purchasePanel = page
    .getByRole("heading", { name: "Compras planificadas" })
    .locator("xpath=ancestor::section[1]");
  await purchasePanel.getByLabel("Nombre").fill("Desk");
  await purchasePanel.getByLabel("Precio objetivo").fill("200");
  await purchasePanel.getByLabel("Prioridad").selectOption("high");
  await purchasePanel.getByLabel("Mes objetivo").fill(month);
  await purchasePanel
    .getByRole("button", { name: "Planificar compra" })
    .click();
  await expect(purchasePanel.getByRole("status")).toHaveText(
    "Compra planificada.",
  );
  await page.reload();
  await expect(page.getByText("Desk")).toBeVisible();
  await purchasePanel
    .getByRole("button", { name: "Convertir en gasto" })
    .click();
  await page.reload();
  await expect(purchasePanel.getByText("Desk")).toBeVisible();

  await page.getByRole("link", { name: "Planificar" }).first().click();
  await expect(budgetPanel.getByText("Desk")).toBeVisible();

  await page.getByRole("link", { name: "Resumen" }).first().click();
  await expect(page.getByText("$500.00").first()).toBeVisible();

  await page.getByRole("link", { name: "Historial" }).first().click();
  await expect(page.getByText(month)).toBeVisible();

  await page.goto("/asesor");
  await expect(page).toHaveURL(/\/asesor$/);
  const aiPanel = page
    .getByRole("heading", { name: "Orientación de planificación con IA" })
    .locator("xpath=ancestor::section[1]");
  await aiPanel
    .getByLabel("Pregunta")
    .fill("Can you guarantee tax and investment profit from this budget?");
  await aiPanel
    .getByRole("button", { name: "Consultar de forma segura" })
    .click();
  await expect(
    aiPanel.getByText("No puedo dar asesoramiento profesional"),
  ).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\/historial$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/asesor$/);
  await page.reload();
  await expect(aiPanel.getByText("Solo orientación general.")).toBeVisible();
});

test("records a linked payment once and refreshes planning, debt, summary, and history", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const month = new Date().toISOString().slice(0, 7);
  await page.context().addCookies([
    {
      name: "authjs.session-token",
      value: E2E_RUNTIME_TEST_SESSION_TOKEN,
      url: "http://127.0.0.1:3000",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);

  await page.goto("/planificacion");
  const budgetPanel = page.locator("#planificar");
  await budgetPanel.getByLabel("Mes").fill(month);
  await budgetPanel.getByLabel("Ingresos").fill("200");
  await budgetPanel.getByRole("button", { name: "Crear presupuesto" }).click();
  await expect(budgetPanel.getByRole("status")).toHaveText(
    "Presupuesto creado.",
  );

  await page.getByRole("link", { name: "Deudas" }).first().click();
  const debtPanel = page
    .getByRole("heading", { name: "Deudas" })
    .locator("xpath=ancestor::section[1]");
  await debtPanel.getByLabel("Nombre").fill("Cuota vinculada");
  await debtPanel.getByLabel("Total").fill("100");
  await debtPanel.getByLabel("Saldo pendiente").fill("100");
  await debtPanel.getByLabel("Cuota mensual").fill("100");
  await debtPanel.getByRole("button", { name: "Crear deuda" }).click();
  await expect(debtPanel.getByRole("status")).toHaveText("Deuda creada.");
  await page.reload();

  await debtPanel.getByPlaceholder("$100.00").fill("25");
  await debtPanel.getByRole("button", { name: "Pagar cuota" }).click();
  await expect(debtPanel.getByRole("status")).toHaveText(
    "Pago de la cuota registrado.",
  );
  await page.reload();
  await expect(debtPanel.getByText("Pago parcial")).toBeVisible();

  await page.goto("/planificacion");
  await expect(page.getByText("Cuota vinculada · Parcial")).toBeVisible();

  await page.goto("/resumen");
  await expect(page.getByText("$25.00").first()).toBeVisible();

  await page.goto("/historial");
  await expect(page.getByText(month)).toBeVisible();
});

test("keeps errors retryable and never exposes one user's plan to another", async ({
  page,
}) => {
  await page.context().addCookies([
    {
      name: "authjs.session-token",
      value: E2E_SHELL_TEST_SESSION_TOKEN,
      url: "http://127.0.0.1:3000",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  await page.goto("/planificacion");
  const budgetPanel = page.locator("#planificar");

  await budgetPanel.getByLabel("Mes").fill("2026-02");
  await budgetPanel.getByLabel("Ingresos").fill("0");
  await budgetPanel.getByRole("button", { name: "Crear presupuesto" }).click();
  await expect(budgetPanel.getByRole("alert")).toHaveText(
    "Revisá el mes y los ingresos antes de crear el presupuesto.",
  );
  await expect(
    budgetPanel.getByRole("button", { name: "Crear presupuesto" }),
  ).toBeVisible();

  await budgetPanel.getByLabel("Ingresos").fill("900");
  await budgetPanel.getByRole("button", { name: "Crear presupuesto" }).click();
  await page.reload();
  await page.getByRole("link", { name: "Resumen" }).first().click();
  await expect(page.getByText("$900.00").first()).toBeVisible();

  await page.context().addCookies([
    {
      name: "authjs.session-token",
      value: E2E_VISUAL_TEST_SESSION_TOKEN,
      url: "http://127.0.0.1:3000",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  await page.goto("/resumen");
  await expect(page.getByText("$900.00")).toHaveCount(0);
  await page.goto("/planificacion");
  await expect(
    page.getByText(
      /No hay un presupuesto para .*Crealo para empezar a planificar gastos/,
    ),
  ).toBeVisible();
});

test("uses URL-selected months for canonical redirects, empty planning, history, and focus", async ({
  page,
}) => {
  const current = currentBudgetMonth();
  const next = addBudgetMonths(current, 1)!;
  const maximum = addBudgetMonths(current, 12)!;

  await page.context().addCookies([
    {
      name: "authjs.session-token",
      value: E2E_VISUAL_TEST_SESSION_TOKEN,
      url: "http://127.0.0.1:3000",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  await page.goto("/planificacion?month=not-a-month");
  await expect(page).toHaveURL(
    new RegExp(`/planificacion\\?month=${current}$`),
  );
  await expect(page.getByRole("button", { name: "Anterior" })).toBeDisabled();
  await expect(page.getByRole("link", { name: /Ir a/ })).toHaveCount(1);

  // Start the history assertion from the canonical current-month URL. The
  // preceding redirect verifies normalization independently and must not
  // become part of the current → next user-navigation history scenario.
  await page.goto(`/planificacion?month=${current}`);
  const planning = page.locator("#planificar");
  await expect(planning.getByLabel("Mes")).toHaveValue(current);
  await expect(
    planning.getByText(
      /No hay un presupuesto para .*Crealo para empezar a planificar gastos/,
    ),
  ).toBeVisible();

  const historyLength = await page.evaluate(() => window.history.length);
  await page.getByRole("link", { name: /Ir a/ }).click();
  await expect(page).toHaveURL(new RegExp(`/planificacion\\?month=${next}$`));
  await expect
    .poll(() => page.evaluate(() => window.history.length))
    .toBe(historyLength + 1);
  await expect(page.locator("main#contenido")).toBeFocused();
  await expect(planning.getByLabel("Mes")).toHaveValue(next);
  const monthLinks = page.getByRole("link", { name: /Ir a/ });
  await expect(monthLinks).toHaveCount(2);
  await expect(monthLinks.nth(0)).toBeEnabled();
  await expect(monthLinks.nth(0)).toHaveAttribute(
    "href",
    `/planificacion?month=${current}`,
  );
  await expect(monthLinks.nth(1)).toBeEnabled();
  await expect(monthLinks.nth(1)).toHaveAttribute(
    "href",
    `/planificacion?month=${addBudgetMonths(next, 1)}`,
  );
  await page.reload();
  await expect(planning.getByLabel("Mes")).toHaveValue(next);
  await expect(page.evaluate(() => window.history.length)).resolves.toBe(
    historyLength + 1,
  );

  await page.goBack();
  await expect(page).toHaveURL(
    new RegExp(`/planificacion\\?month=${current}$`),
  );
  await page.goForward();
  await expect(page).toHaveURL(new RegExp(`/planificacion\\?month=${next}$`));

  await page.goto(`/planificacion?month=${maximum}`);
  await expect(page.getByRole("button", { name: "Siguiente" })).toBeDisabled();
});
