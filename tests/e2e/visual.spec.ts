import { expect, test, type Locator, type Page } from "@playwright/test";
import { acquireTestDatabaseLock } from "../helpers/test-database";

import {
  E2E_RUNTIME_TEST_SESSION_TOKEN,
  E2E_VISUAL_TEST_SESSION_TOKEN,
} from "./test-session";

const viewports = [
  { name: "phone", width: 375, height: 812 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "laptop", width: 1024, height: 900 },
  { name: "desktop", width: 1440, height: 960 },
] as const;

const financeRoutes = [
  {
    path: "/resumen",
    label: "Resumen",
    heading: "Resumen de tu mes financiero.",
  },
  {
    path: "/planificacion",
    label: "Planificar",
    heading: "Presupuesto mensual",
  },
  { path: "/deudas", label: "Deudas", heading: "Deudas" },
  { path: "/compras", label: "Compras", heading: "Compras planificadas" },
  {
    path: "/asesor",
    label: "IA",
    heading: "Orientación de planificación con IA",
  },
  { path: "/historial", label: "Historial", heading: "Historial" },
] as const;

let releaseDatabaseLock: (() => Promise<void>) | undefined;

async function addSession(page: Page, sessionToken: string) {
  await page.context().addCookies([
    {
      name: "authjs.session-token",
      value: sessionToken,
      url: "http://127.0.0.1:3000",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
}

async function expectNoHorizontalOverflow(page: Page) {
  const dimensions = await page.locator("body").evaluate((body) => ({
    scrollWidth: body.scrollWidth,
    viewportWidth: window.innerWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
}

async function expectTouchSized(control: Locator) {
  await expect(control).toBeVisible();
  const boundingBox = await control.boundingBox();
  expect(boundingBox).not.toBeNull();
  expect(boundingBox?.width).toBeGreaterThanOrEqual(44);
  expect(boundingBox?.height).toBeGreaterThanOrEqual(44);
}

async function expectVisiblePrimaryNavTargets(page: Page) {
  const targets = page.locator(
    'nav[aria-label="Secciones financieras"] a:visible',
  );
  expect(await targets.count()).toBe(6);

  for (let index = 0; index < (await targets.count()); index += 1) {
    await expectTouchSized(targets.nth(index));
  }
}

test.describe("login visual regression", () => {
  test.beforeEach(async () => {
    releaseDatabaseLock = await acquireTestDatabaseLock("shared");
  });

  test.afterEach(async () => {
    await releaseDatabaseLock?.();
    releaseDatabaseLock = undefined;
  });

  for (const viewport of viewports) {
    test(`remains reachable without overflow at ${viewport.name}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto("/login");
      await expect(
        page.getByRole("button", { name: "Continuar con Google" }),
      ).toBeVisible();
      await expectNoHorizontalOverflow(page);
    });
  }

  test("has visible keyboard focus and deterministic dark and light baselines", async ({
    page,
  }) => {
    const button = page.getByRole("button", { name: "Continuar con Google" });
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto("/login");
    await button.focus();
    await expect(button).toBeFocused();
    await expect(page).toHaveScreenshot("login-dark-desktop.png", {
      animations: "disabled",
      maxDiffPixelRatio: 0.02,
    });

    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.reload();
    await expect(page).toHaveScreenshot("login-light-desktop.png", {
      animations: "disabled",
      maxDiffPixelRatio: 0.02,
    });
  });
});

test.describe("route-separated finance visual and accessibility baselines", () => {
  test.beforeEach(async ({ page }) => {
    releaseDatabaseLock = await acquireTestDatabaseLock("shared");
    await addSession(page, E2E_VISUAL_TEST_SESSION_TOKEN);
  });

  test.afterEach(async () => {
    await releaseDatabaseLock?.();
    releaseDatabaseLock = undefined;
  });

  test("keeps a single content landmark and skip-link focus contract", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize(viewports[0]);
    await page.goto("/resumen");

    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator("main#contenido")).toHaveCount(1);
    await page.keyboard.press("Tab");
    await expect(page.locator('a[href="#contenido"]')).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("main#contenido")).toBeFocused();
    await expect(page.locator("main#contenido")).toHaveCSS(
      "outline-style",
      "solid",
    );
    await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
  });

  for (const route of financeRoutes) {
    for (const viewport of viewports) {
      test(`${route.path} default theme at ${viewport.width}x${viewport.height} keeps responsive route evidence`, async ({
        page,
      }) => {
        await page.emulateMedia({
          colorScheme: "dark",
          reducedMotion: "reduce",
        });
        await page.setViewportSize(viewport);
        await page.goto(route.path);

        await expect(
          page.getByRole("heading", { name: route.heading }),
        ).toBeVisible();
        await expect(
          page.getByRole("link", { name: route.label }).first(),
        ).toHaveAttribute("aria-current", "page");
        await expect(page.locator("main")).toHaveCount(1);
        await expectNoHorizontalOverflow(page);
        await expectVisiblePrimaryNavTargets(page);
        await expect(page).toHaveScreenshot(
          `route-${route.path.slice(1)}-default-${viewport.name}-${viewport.width}x${viewport.height}.png`,
          {
            animations: "disabled",
            fullPage: true,
            maxDiffPixelRatio: 0.02,
          },
        );
      });
    }
  }

  test("planning keeps the Rumbo workspace hierarchy and blue-only primary actions", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto("/planificacion");

    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(11, 12, 16)",
    );
    await expect(
      page.getByRole("button", { name: "Crear presupuesto" }),
    ).toHaveCSS("background-color", "rgb(109, 182, 255)");
    await expect(
      page.getByRole("button", { name: "Crear presupuesto" }),
    ).not.toHaveCSS("background-color", /(?:95, 227, 164|8, 127, 75)/);
    await expect(page.getByRole("button", { name: "Anterior" })).toBeDisabled();
    await expect(page.getByRole("link", { name: /Ir a/ })).toHaveCount(1);
    await expectTouchSized(page.getByRole("link", { name: /Ir a/ }));
    await expect(page.getByRole("button", { name: "Gasto fijo" })).toHaveCount(
      0,
    );
    await expectNoHorizontalOverflow(page);
  });

  for (const route of financeRoutes) {
    for (const scheme of ["dark", "light"] as const) {
      test(`${route.path} has an intentional ${scheme} desktop baseline and title accent`, async ({
        page,
      }) => {
        await page.emulateMedia({
          colorScheme: scheme,
          reducedMotion: "reduce",
        });
        await page.setViewportSize({ width: 1440, height: 960 });
        await page.goto(route.path);
        await expect(
          page.getByRole("heading", { name: route.heading }),
        ).toBeVisible();
        await expect(
          page.getByRole("link", { name: route.label }).first(),
        ).toHaveAttribute("aria-current", "page");
        await expectNoHorizontalOverflow(page);

        const accent =
          scheme === "dark" ? "rgb(109, 182, 255)" : "rgb(7, 94, 168)";
        const titles = page.locator(".text-title-accent");
        const titleCount = await titles.count();
        expect(titleCount).toBeGreaterThan(0);
        for (let index = 0; index < titleCount; index += 1) {
          await expect(titles.nth(index)).toHaveCSS("color", accent);
          await expect(titles.nth(index)).not.toHaveCSS(
            "color",
            /(?:8, 127, 75|95, 227, 164)/,
          );
        }

        await expect(page).toHaveScreenshot(
          `route-${route.path.slice(1)}-${scheme}-desktop.png`,
          {
            animations: "disabled",
            fullPage: true,
            maxDiffPixelRatio: 0.02,
          },
        );
      });
    }
  }
});

test.describe("route recovery and authorization boundaries", () => {
  test.beforeEach(async () => {
    releaseDatabaseLock = await acquireTestDatabaseLock("shared");
  });

  test.afterEach(async () => {
    await releaseDatabaseLock?.();
    releaseDatabaseLock = undefined;
  });

  test("does not expose finance content to an unauthenticated route request", async ({
    page,
  }) => {
    await page.goto("/compras");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator("main#contenido")).toHaveCount(0);
  });

  test("renders the route error boundary and recovers with retry", async ({
    page,
  }) => {
    await addSession(page, E2E_RUNTIME_TEST_SESSION_TOKEN);
    await page.route("**/*", async (route) => {
      await route.continue({
        headers: {
          ...route.request().headers(),
          "x-playwright-force-finance-route-error": "1",
        },
      });
    });
    await page.goto("/resumen");
    await expect(
      page.getByRole("heading", { name: "No pudimos cargar esta sección" }),
    ).toBeVisible();

    await page.unroute("**/*");
    await page.getByRole("button", { name: "Reintentar carga" }).click();
    await expect(
      page.getByRole("heading", { name: "Resumen de tu mes financiero." }),
    ).toBeVisible();
  });
});
