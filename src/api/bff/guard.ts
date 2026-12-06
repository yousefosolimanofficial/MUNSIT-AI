import type { BackendClient } from "../backend/client";
import { BackendError } from "../backend/client";
import { unseal, seal } from "./seal";
import {
  SESSION_COOKIE,
  authorize,
  cookieMaxAge,
  isExpired,
  isSessionData,
  needsRefresh,
  refreshSession,
  toRole,
  type Role,
  type SessionData,
} from "./session";
import type { RouteAccess } from "@/types/auth";

/*
 * Development-only route protection (ADR-005, D-08-6). Runs in the Next.js proxy before any page
 * is rendered, for full loads and client navigations alike. Framework-free: the proxy injects the
 * route table, the backend client, the key and the clock, so every rule is unit-tested.
 *
 * - The session comes only from the sealed cookie (authenticated encryption): no client-provided
 *   role or header is read. Admin routes re-check the role with the backend (`/me`).
 * - A session counts only while its access token is valid: an expired token is refreshed, and if
 *   that is not possible (rejected or backend down) the request is treated as signed out.
 * - Redirect targets are built here from validated internal paths only (no open redirect).
 */

export type Locale = "ar" | "en";

/** Route table: route key → path template (`[param]` = one segment). `src/i18n/routes.ts`. */
export type RouteTable = Readonly<Record<string, string>>;

export interface GuardConfig {
  readonly routes: RouteTable;
  /** Route keys that require the `admin` role. */
  readonly adminOnly: readonly string[];
  readonly loginPath: string;
  readonly homePath: string;
}

export interface GuardDeps {
  readonly client: BackendClient;
  readonly key: Buffer;
  readonly now: number;
}

export interface CookieWrite {
  readonly value: string;
  readonly maxAge: number;
}

export type GuardResult =
  | {
      readonly type: "pass";
      readonly cookie?: CookieWrite;
      /**
       * The page depends on the session (protected or guest-only): it must never be stored by a
       * shared cache, the browser cache or the back/forward cache, or a signed-out user could see
       * it again without passing the guard (A4).
       */
      readonly private?: true;
    }
  | { readonly type: "redirect"; readonly location: string; readonly cookie?: CookieWrite };

const CLEAR: CookieWrite = { value: "", maxAge: 0 };
const MAX_NEXT_LENGTH = 512;

function templateRegex(template: string): RegExp {
  const pattern = template
    .split("/")
    .map((segment) =>
      /^\[[^\]]+\]$/.test(segment) ? "[^/]+" : segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    )
    .join("/");
  return new RegExp(`^${pattern}$`);
}

/** The route key whose template matches `path` exactly (static templates first), or `null`. */
export function matchRoute(path: string, routes: RouteTable): string | null {
  const entries = Object.entries(routes).sort(
    ([, a], [, b]) => Number(a.includes("[")) - Number(b.includes("[")),
  );
  for (const [key, template] of entries) {
    if (templateRegex(template).test(path)) return key;
  }
  return null;
}

/** Access level of a route key: `landing` public, `auth.*` guest-only, `dev.*` none, else protected. */
export function routeAccess(key: string): RouteAccess | null {
  if (key === "landing") return "public";
  if (key.startsWith("auth.")) return "guest-only";
  if (key.startsWith("dev.")) return null;
  return "protected";
}

/** Splits the locale prefix. `/ar/...` returns `null`: the locale middleware redirects it first. */
export function splitLocale(pathname: string): { locale: Locale; path: string } | null {
  if (pathname === "/ar" || pathname.startsWith("/ar/")) return null;
  if (pathname === "/en") return { locale: "en", path: "/" };
  if (pathname.startsWith("/en/")) return { locale: "en", path: pathname.slice(3) };
  return { locale: "ar", path: pathname };
}

export const localize = (locale: Locale, path: string) =>
  locale === "en" ? (path === "/" ? "/en" : `/en${path}`) : path;

/**
 * A safe post-login destination: an internal, unlocalized path of a protected route, optionally
 * with a query. Anything else (absolute or protocol-relative URLs, backslashes, control
 * characters, encoded tricks, unknown or non-protected routes, too long) gives `null`.
 */
export function safeNextPath(raw: string | null | undefined, routes: RouteTable): string | null {
  if (!raw || raw.length > MAX_NEXT_LENGTH) return null;
  if (!raw.startsWith("/") || raw.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(raw)) {
    return null;
  }
  let url: URL;
  try {
    url = new URL(raw, "http://internal.invalid");
  } catch {
    return null;
  }
  if (url.origin !== "http://internal.invalid" || url.hash) return null;
  // Encoded slashes or backslashes could change the path once decoded downstream.
  if (/%(2f|5c)/i.test(url.pathname)) return null;
  const key = matchRoute(url.pathname, routes);
  if (!key || routeAccess(key) !== "protected") return null;
  return `${url.pathname}${url.search}`;
}

async function loadSession(
  cookie: string | undefined,
  deps: GuardDeps,
): Promise<{ session: SessionData | null; cookie?: CookieWrite }> {
  if (!cookie) return { session: null };
  const value = unseal(cookie, deps.key, SESSION_COOKIE);
  if (!isSessionData(value) || isExpired(value, deps.now)) return { session: null, cookie: CLEAR };
  if (!needsRefresh(value, deps.now)) return { session: value };

  try {
    const token = await deps.client.refresh(value.refreshToken);
    const session = refreshSession(value, token, deps.now);
    return {
      session,
      cookie: {
        value: seal(session, deps.key, SESSION_COOKIE),
        maxAge: cookieMaxAge(session, deps.now),
      },
    };
  } catch (error) {
    if (error instanceof BackendError && error.kind === "unauthorized") {
      return { session: null, cookie: CLEAR };
    }
    // Backend unavailable: the session stands only while its access token is still valid.
    return { session: deps.now < value.accessExpiresAt ? value : null };
  }
}

/** Admin routes: the role must be confirmed by the backend now; any failure denies. */
async function confirmedRole(session: SessionData, deps: GuardDeps): Promise<Role | null> {
  try {
    return toRole((await deps.client.me(session.accessToken)).role);
  } catch {
    return null;
  }
}

export async function guardRequest(
  url: URL,
  cookie: string | undefined,
  config: GuardConfig,
  deps: GuardDeps,
): Promise<GuardResult> {
  const split = splitLocale(url.pathname);
  if (!split) return { type: "pass" };
  const key = matchRoute(split.path, config.routes);
  const access = key ? routeAccess(key) : null;
  // Unknown paths (the not-found catch-all), development previews and public pages: untouched.
  if (!key || access === null || access === "public") return { type: "pass" };

  const loaded = await loadSession(cookie, deps);
  let session = loaded.session;
  const requiredRole: Role | undefined = config.adminOnly.includes(key) ? "admin" : undefined;

  if (session && requiredRole) {
    const role = await confirmedRole(session, deps);
    session = role ? { ...session, role } : null;
    if (!session) {
      return {
        type: "redirect",
        location: localize(split.locale, config.homePath),
        ...(loaded.cookie ? { cookie: loaded.cookie } : {}),
      };
    }
  }

  const decision = authorize(session, access, requiredRole);
  const withCookie = loaded.cookie ? { cookie: loaded.cookie } : {};

  if (decision === "allow") return { type: "pass", private: true, ...withCookie };
  if (decision === "sign-in") {
    const next = safeNextPath(`${split.path}${url.search}`, config.routes);
    const login = localize(split.locale, config.loginPath);
    return {
      type: "redirect",
      location: next ? `${login}?next=${encodeURIComponent(next)}` : login,
      ...withCookie,
    };
  }
  if (decision === "signed-in") {
    const next = safeNextPath(url.searchParams.get("next"), config.routes) ?? config.homePath;
    return { type: "redirect", location: localize(split.locale, next), ...withCookie };
  }
  // forbidden: the user is signed in but lacks the role.
  return { type: "redirect", location: localize(split.locale, config.homePath), ...withCookie };
}

const FILE_EXTENSION = /\.[^/]+$/;

/**
 * A genuine static asset: the path has a file extension AND is not a registered route (in any
 * locale). Route parameters may contain dots (a deck id such as my.deck): those stay guarded.
 */
export function isStaticAsset(pathname: string, routes: RouteTable): boolean {
  if (!FILE_EXTENSION.test(pathname)) return false;
  const split = splitLocale(pathname);
  const path = split ? split.path : pathname.replace(/^\/ar(?=\/|$)/, "") || "/";
  return matchRoute(path, routes) === null;
}

const UNREACHABLE: BackendClient = new Proxy({} as BackendClient, {
  get: () => () => Promise.reject(new Error("The backend is not used when failing closed.")),
});

/**
 * The BFF is explicitly enabled but misconfigured: no session can be trusted, so every request is
 * treated as signed out. Protected routes go to Login (with a validated `next`); public, guest-only,
 * development and unknown paths behave as with no session. No backend call is made.
 */
export function guardFailClosed(url: URL, config: GuardConfig): Promise<GuardResult> {
  return guardRequest(url, undefined, config, {
    client: UNREACHABLE,
    key: Buffer.alloc(32),
    now: Date.now(),
  });
}
