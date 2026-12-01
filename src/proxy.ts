import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";

import { createBackendClient } from "./api/backend/client";
import { guardRequest, type CookieWrite, type GuardResult } from "./api/bff/guard";
import { deriveSessionKey } from "./api/bff/seal";
import { SESSION_COOKIE } from "./api/bff/session";
import { getBackendConfig } from "./config/backend";
import { publicEnv } from "./config/env";
import { ADMIN_ONLY_ROUTES } from "./config/route-access";
import { getSessionConfig } from "./config/session";
import { routing } from "./i18n/routing";
import { ROUTES } from "./i18n/routes";

/**
 * Next.js 16 Proxy (formerly `middleware.ts`).
 *
 * 1. Development-only route protection (ADR-005): only when the Authentication BFF is enabled
 *    (never in production, never when unconfigured). It validates the sealed session on the server
 *    before any protected page renders, and redirects to Login with a validated `next`.
 * 2. Locale from the URL only: unprefixed → Arabic (internally rewritten to `/ar/...`),
 *    `/en/...` → English, `/ar/...` → redirected to the unprefixed URL. No Accept-Language
 *    detection, no cookie.
 */

const intl = createMiddleware(routing);

const GUARD_CONFIG = {
  routes: ROUTES,
  adminOnly: ADMIN_ONLY_ROUTES,
  loginPath: ROUTES["auth.login"],
  homePath: ROUTES.dashboard,
} as const;

function guardEnabled() {
  try {
    const session = getSessionConfig(publicEnv.appEnv);
    const backend = session ? getBackendConfig() : null;
    return session && backend ? { session, backend } : null;
  } catch {
    // A misconfigured BFF must not open protected routes: the BFF routes report the error, and
    // the guard stays off exactly as when the BFF is disabled (no Authentication anywhere).
    return null;
  }
}

function writeCookie(response: NextResponse, cookie: CookieWrite | undefined) {
  if (!cookie) return;
  response.cookies.set(SESSION_COOKIE, cookie.value, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: cookie.maxAge,
  });
}

/** Files with an extension (e.g. `/brand/*.png`) are static assets: neither guarded nor localized. */
const STATIC_FILE = /\.[^/]+$/;

export default async function proxy(request: NextRequest) {
  if (STATIC_FILE.test(request.nextUrl.pathname)) return NextResponse.next();
  const enabled = guardEnabled();
  let result: GuardResult = { type: "pass" };
  if (enabled) {
    result = await guardRequest(
      request.nextUrl,
      request.cookies.get(SESSION_COOKIE)?.value,
      GUARD_CONFIG,
      {
        client: createBackendClient(enabled.backend),
        key: deriveSessionKey(enabled.session.secret),
        now: Date.now(),
      },
    );
  }

  if (result.type === "redirect") {
    const response = NextResponse.redirect(new URL(result.location, request.url));
    response.headers.set("Cache-Control", "no-store");
    writeCookie(response, result.cookie);
    return response;
  }
  const response = intl(request);
  writeCookie(response, result.cookie);
  return response;
}

export const config = {
  // All pathnames except API and internal routes. Files with an extension are passed through in
  // `proxy()` (a `.*\..*` clause here breaks Next's static matcher analysis for function exports:
  // only `/` would match).
  matcher: "/((?!api|trpc|_next|_vercel).*)",
};
