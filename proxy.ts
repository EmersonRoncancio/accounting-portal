export { auth as proxy } from "@/auth";

export const config = {
  // APIs remain excluded because each Route Handler and Server Action verifies auth itself.
  matcher: [
    "/((?!api(?:/|$)|login(?:/|$)|_next/static(?:/|$)|_next/image(?:/|$)|favicon\\.ico$|.*\\.(?:svg|png|jpe?g|gif|webp|avif|ico|txt|xml|webmanifest|css|js|map|woff2?|ttf|eot|pdf)$).*)",
  ],
};
