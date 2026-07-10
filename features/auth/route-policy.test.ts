import { describe, expect, it } from "vitest";

import {
  getApplicationPageAccess,
  isProxyExcludedPath,
  LOGIN_PATH,
  SESSION_MAX_AGE_SECONDS,
  SESSION_UPDATE_AGE_SECONDS,
} from "./route-policy";

describe("application route policy", () => {
  it("rejects unauthenticated private pages", () => {
    expect(getApplicationPageAccess("/", false)).toBe("redirect-to-login");
    expect(getApplicationPageAccess("/planning", false)).toBe(
      "redirect-to-login",
    );
  });

  it("allows the public login page and redirects authenticated visitors home", () => {
    expect(getApplicationPageAccess(LOGIN_PATH, false)).toBe("allow");
    expect(getApplicationPageAccess(LOGIN_PATH, true)).toBe("redirect-to-home");
    expect(getApplicationPageAccess("/login/", true)).toBe("redirect-to-home");
  });

  it("excludes auth APIs and public assets from proxy protection", () => {
    expect(isProxyExcludedPath("/login/")).toBe(true);
    expect(isProxyExcludedPath("/api")).toBe(true);
    expect(isProxyExcludedPath("/api/")).toBe(true);
    expect(isProxyExcludedPath("/api/auth/callback/google")).toBe(true);
    expect(isProxyExcludedPath("/api/ai-advice")).toBe(true);
    expect(isProxyExcludedPath("/_next/static")).toBe(true);
    expect(isProxyExcludedPath("/_next/static/chunks/app.js")).toBe(true);
    expect(isProxyExcludedPath("/_next/image")).toBe(true);
    expect(isProxyExcludedPath("/_next/image?url=%2Flogo.png")).toBe(true);
    expect(isProxyExcludedPath("/favicon.ico")).toBe(true);
    expect(isProxyExcludedPath("/robots.txt")).toBe(true);
    expect(isProxyExcludedPath("/")).toBe(false);
  });
});

describe("application session policy", () => {
  it("uses a conservative 30-day lifetime with daily rolling renewal", () => {
    expect(SESSION_MAX_AGE_SECONDS).toBe(30 * 24 * 60 * 60);
    expect(SESSION_UPDATE_AGE_SECONDS).toBe(24 * 60 * 60);
    expect(SESSION_UPDATE_AGE_SECONDS).toBeLessThan(SESSION_MAX_AGE_SECONDS);
  });
});
