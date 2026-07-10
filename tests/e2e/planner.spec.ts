import { expect, test } from "@playwright/test";

test("covers budget, expenses, debts, purchases, and AI refusal", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Resumen de tu mes financiero.",
    }),
  ).toBeVisible();
  await expect(page.getByText("Solo orientación general.")).toBeVisible();

  const budgetPanel = page
    .getByRole("heading", { name: "Presupuesto mensual" })
    .locator("xpath=ancestor::section[1]");
  await budgetPanel.getByLabel("Mes").fill("2026-02");
  await budgetPanel.getByLabel("Ingresos").fill("1200");
  await budgetPanel.getByRole("button", { name: "Crear presupuesto" }).click();
  await expect(page.getByText("$1,200.00").first()).toBeVisible();

  await budgetPanel.getByLabel("Categoría").fill("Vivienda");
  await budgetPanel.getByLabel("Concepto").fill("Rent");
  await budgetPanel.getByLabel("Monto").fill("500");
  await budgetPanel.getByRole("button", { name: "Agregar gasto" }).click();
  await expect(page.getByText("Rent")).toBeVisible();
  await budgetPanel.getByRole("button", { name: "Pendiente" }).click();
  await expect(
    budgetPanel.getByRole("button", { name: "Pagado" }),
  ).toBeVisible();

  const debtPanel = page
    .getByRole("heading", { name: "Deudas" })
    .locator("xpath=ancestor::section[1]");
  await debtPanel.getByLabel("Nombre").fill("Credit card");
  await debtPanel.getByLabel("Total").fill("300");
  await debtPanel.getByLabel("Saldo pendiente").fill("100");
  await debtPanel.getByLabel("Cuota mensual").fill("50");
  await debtPanel.getByRole("button", { name: "Crear deuda" }).click();
  await expect(page.getByText("Credit card")).toBeVisible();
  await debtPanel.getByPlaceholder("$50.00").fill("25");
  await debtPanel.getByRole("button", { name: "Pagar" }).click();
  await expect(debtPanel.getByText("$75.00 pendientes")).toBeVisible();

  const purchasePanel = page
    .getByRole("heading", { name: "Compras planificadas" })
    .locator("xpath=ancestor::section[1]");
  await purchasePanel.getByLabel("Nombre").fill("Desk");
  await purchasePanel.getByLabel("Precio objetivo").fill("200");
  await purchasePanel.getByLabel("Prioridad").selectOption("high");
  await purchasePanel.getByLabel("Mes objetivo").fill("2026-02");
  await purchasePanel
    .getByRole("button", { name: "Planificar compra" })
    .click();
  await expect(page.getByText("Desk")).toBeVisible();
  await purchasePanel
    .getByRole("button", { name: "Convertir en gasto" })
    .click();
  await expect(budgetPanel.getByText("Desk")).toBeVisible();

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
});
