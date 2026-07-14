import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": new URL("./", import.meta.url).pathname,
    },
  },
  test: {
    allowOnly: false,
    environment: "node",
    include: [
      "features/**/*.test.ts",
      "features/**/*.integration.test.ts",
      "tests/helpers/**/*.test.ts",
    ],
  },
});
