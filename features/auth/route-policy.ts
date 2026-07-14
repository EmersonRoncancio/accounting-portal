export const LOGIN_PATH = "/login";
export const AUTHENTICATED_HOME_PATH = "/resumen";

export const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
export const SESSION_UPDATE_AGE_SECONDS = 24 * 60 * 60;

export type ApplicationPageAccess =
  "allow" | "redirect-to-login" | "redirect-to-home";

export function getApplicationPageAccess(
  pathname: string,
  isAuthenticated: boolean,
): ApplicationPageAccess {
  const normalizedPathname = pathname.replace(/\/+$/, "") || "/";

  if (normalizedPathname === LOGIN_PATH) {
    return isAuthenticated ? "redirect-to-home" : "allow";
  }

  return isAuthenticated ? "allow" : "redirect-to-login";
}

export function isProxyExcludedPath(pathname: string) {
  return (
    pathname === LOGIN_PATH ||
    pathname.startsWith(`${LOGIN_PATH}/`) ||
    pathname === "/api" ||
    pathname.startsWith("/api/") ||
    pathname === "/_next/static" ||
    pathname.startsWith("/_next/static/") ||
    pathname === "/_next/image" ||
    pathname.startsWith("/_next/image/") ||
    pathname === "/favicon.ico" ||
    /\.(svg|png|jpe?g|gif|webp|avif|ico|txt|xml|webmanifest|css|js|map|woff2?|ttf|eot|pdf)$/i.test(
      pathname,
    )
  );
}
