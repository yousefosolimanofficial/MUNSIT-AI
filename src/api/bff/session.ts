import type { RouteAccess } from "@/types/auth";
import type { BackendToken, BackendUserResponse } from "@/types/backend";

/*
 * Server-side session model (ADR-005). The session lives only inside the sealed `HttpOnly`
 * cookie and in server memory during a request; nothing here is ever sent to the browser except
 * the public view (`publicSession`), which holds no token.
 */

export const SESSION_COOKIE = "__Host-munsit_session";

/** Absolute session lifetime: the backend refresh-token lifetime (7 days), never extended. */
export const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** Refresh the access token when it has less than this left. */
export const REFRESH_MARGIN_MS = 60 * 1000;

export type Role = "student" | "admin";

export interface SessionData {
  readonly v: 1;
  readonly accessToken: string;
  readonly refreshToken: string;
  /** Epoch ms when the access token expires. */
  readonly accessExpiresAt: number;
  /** Epoch ms when the session ends, whatever happens to the tokens. */
  readonly expiresAt: number;
  readonly userId: number;
  readonly role: Role;
}

/** What the browser may learn about its session. No token, no email, no user id. */
export interface PublicSession {
  readonly authenticated: boolean;
  /** Display only: the exact backend role from `me`; `null` when unknown or not available. */
  readonly role: Role | null;
  /** Display name (`full_name` from backend `me`); `null` when signed out or not available. */
  readonly name: string | null;
}

/** Unknown roles fail closed to the least privileged role. */
export function toRole(value: string): Role {
  return value === "admin" ? "admin" : "student";
}

export function createSession(
  token: BackendToken,
  user: BackendUserResponse,
  now: number,
): SessionData {
  return {
    v: 1,
    accessToken: token.access_token,
    refreshToken: token.refresh_token,
    accessExpiresAt: now + token.expires_in * 1000,
    expiresAt: now + SESSION_MAX_AGE_MS,
    userId: user.id,
    // The `me` role is authoritative; the token role is the fallback.
    role: toRole(user.role || token.role),
  };
}

/** New tokens from a refresh; the absolute expiry and the user stay as they were. */
export function refreshSession(
  session: SessionData,
  token: BackendToken,
  now: number,
): SessionData {
  return {
    ...session,
    accessToken: token.access_token,
    refreshToken: token.refresh_token,
    accessExpiresAt: Math.min(now + token.expires_in * 1000, session.expiresAt),
    role: toRole(token.role),
  };
}

export function isExpired(session: SessionData, now: number): boolean {
  return now >= session.expiresAt;
}

export function needsRefresh(session: SessionData, now: number): boolean {
  // Once the access token lasts until the absolute expiry, a refresh cannot extend anything: it
  // would only mint more tokens on every request in the session's last minute (A4).
  if (session.accessExpiresAt >= session.expiresAt) return false;
  return session.accessExpiresAt - now < REFRESH_MARGIN_MS;
}

/** Cookie Max-Age in seconds: the time left in the session, at least 0. */
export function cookieMaxAge(session: SessionData, now: number): number {
  return Math.max(0, Math.floor((session.expiresAt - now) / 1000));
}

/** Structural check of an unsealed value; anything else is treated as no session. */
export function isSessionData(value: unknown): value is SessionData {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Partial<SessionData>;
  return (
    v.v === 1 &&
    typeof v.accessToken === "string" &&
    v.accessToken !== "" &&
    typeof v.refreshToken === "string" &&
    v.refreshToken !== "" &&
    typeof v.accessExpiresAt === "number" &&
    typeof v.expiresAt === "number" &&
    typeof v.userId === "number" &&
    (v.role === "student" || v.role === "admin")
  );
}

/** Display only: an exact backend role, or `null`. Unlike `toRole`, never defaults to student. */
function displayRole(value: string): Role | null {
  return value === "student" || value === "admin" ? value : null;
}

/**
 * The browser view of a session, for display only (never used for authorization; the proxy
 * guard decides on the sealed cookie). Name and role come only from the backend `me` answer: an
 * unknown role or no `me` answer gives `role: null`, so no inaccurate role label is shown.
 */
export function publicSession(
  session: SessionData | null,
  user: BackendUserResponse | null = null,
): PublicSession {
  if (!session) return { authenticated: false, role: null, name: null };
  const name = user?.full_name.trim() ?? "";
  return {
    authenticated: true,
    role: user ? displayRole(user.role) : null,
    name: name === "" ? null : name,
  };
}

export type Authorization = "allow" | "sign-in" | "signed-in" | "forbidden";

/**
 * Route-protection decision for a route access level (D-08-6) and an optional required role.
 * - `public`: always allowed.
 * - `guest-only` (the Auth pages): signed-in users are sent on (`signed-in`).
 * - `protected`: needs a session (`sign-in`); with `requiredRole`, a session with another role is
 *   `forbidden`.
 * Not wired to any route yet: the guard is a separate, later step.
 */
export function authorize(
  session: SessionData | null,
  access: RouteAccess,
  requiredRole?: Role,
): Authorization {
  if (access === "public") return "allow";
  if (access === "guest-only") return session ? "signed-in" : "allow";
  if (!session) return "sign-in";
  if (requiredRole && session.role !== requiredRole) return "forbidden";
  return "allow";
}
