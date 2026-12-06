import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";

import { createBackendClient } from "./api/backend/client";
import {
  guardFailClosed,
  guardRequest,
  isStaticAsset,
  type CookieWrite,
  type GuardResult,
} from "./api/bff/guard";
import { deriveSessionKey } from "./api/bff/seal";
import { SESSION_COOKIE } from "./api/bff/session";
import { getBackendConfig } from "./config/backend";
import { publicEnv } from "./config/env";
import { ADMIN_ONLY_ROUTES } from "./config/route-access";
import { getSessionConfig, resolveGuardMode } from "./config/session";
import { routing } from "./i18n/routing";
import { ROUTES } from "./i18n/routes";

/**
 * Next.js 16 Proxy (formerly `middleware.ts`).
 *
 * 1. Development-only route protection (ADR-005), by mode (`resolveGuardMode`):
 *    - disabled (BFF not enabled, or production): existing behaviour, no guard;
 *    - enabled: the sealed session is validated on the server before any protected page renders;
 *    - misconfigured (explicitly enabled but invalid): fail closed, every request is signed out.
 *    Static assets bypass it only when the path is not a registered route.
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

export default async function proxy(request: NextRequest) {
  // Genuine static assets only: a registered route is never treated as a file, even with a dot.
  if (isStaticAsset(request.nextUrl.pathname, ROUTES)) return NextResponse.next();

  const mode = resolveGuardMode(
    () => getSessionConfig(publicEnv.appEnv),
    () => getBackendConfig(),
  );
  let result: GuardResult = { type: "pass" };
  if (mode.mode === "enabled") {
    result = await guardRequest(
      request.nextUrl,
      request.cookies.get(SESSION_COOKIE)?.value,
      GUARD_CONFIG,
      {
        client: createBackendClient(mode.backend),
        key: deriveSessionKey(mode.session.secret),
        now: Date.now(),
      },
    );
  } else if (mode.mode === "misconfigured") {
    // Explicitly enabled but invalid: never open protected routes.
    result = await guardFailClosed(request.nextUrl, GUARD_CONFIG);
  }

  if (result.type === "redirect") {
    const response = NextResponse.redirect(new URL(result.location, request.url));
    response.headers.set("Cache-Control", "no-store");
    writeCookie(response, result.cookie);
    return response;
  }
  const response = intl(request);
  // Session-dependent pages: never cached anywhere, so Back after logout reaches the guard again.
  if (result.private) response.headers.set("Cache-Control", "private, no-store");
  writeCookie(response, result.cookie);
  return response;
}

export const config = {
  // All pathnames except API and internal routes. Static assets are passed through in `proxy()`
  // (a `.*\..*` clause here breaks Next's static matcher analysis for function exports:
  // only `/` would match).
  matcher: "/((?!api|trpc|_next|_vercel).*)",
};
