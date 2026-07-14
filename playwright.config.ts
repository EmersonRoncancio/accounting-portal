import { defineConfig } from "@playwright/test";

import { getTestDatabaseUrl } from "./tests/helpers/test-database";

export default defineConfig({
  forbidOnly: true,
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  use: {
    baseURL: "http://127.0.0.1:3000",
  },
  webServer: {
    command: "npm run db:test:prepare && npm run dev",
    env: {
      ...process.env,
      DATABASE_URL: getTestDatabaseUrl(),
      GEMINI_API_KEY: process.env.GEMINI_API_KEY ?? "",
    },
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
  },
});
