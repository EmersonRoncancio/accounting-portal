import { execFileSync } from "node:child_process";

import { describe, expect, it } from "vitest";

import { GET } from "@/app/api/health/route";

describe("production health endpoint", () => {
  it("returns a minimal uncached health response", async () => {
    const response = GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({ status: "ok" });
  });
});

describe("release validation script", () => {
  it("is non-destructive by default and documents the required Vercel commands", () => {
    const output = execFileSync("node", ["scripts/release-validation.mjs"], {
      encoding: "utf8",
    });

    expect(output).toContain("npm run format:check");
    expect(output).toContain("vercel promote");
    expect(output).toContain("vercel rollback");
  });
});
