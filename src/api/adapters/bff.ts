import type { AuthFailure, AuthResult } from "@/types/auth";

import { placeholderAuthAdapter, type AuthAdapter } from "./auth";

/*
 * Browser adapter for the development-only Authentication BFF (ADR-005). It only calls the
 * same-origin `/api/auth/*` route handlers: it never sees a token (the BFF keeps them in an
 * `HttpOnly` cookie), never stores anything and never logs input.
 *
 * Fails closed: any status, network error or body it does not recognise resolves to
 * `unavailable`, never to success. A disabled BFF answers 404, which is also `unavailable`.
 *
 * Scope: Login, Register, Sign out and the session view (User menu header). Recovery stays on the
 * placeholder (the backend reset is OTP-based; the approved UI expects a link token).
 */

const UNAVAILABLE: AuthResult = Object.freeze({ ok: false, failure: "unavailable" });

const FAILURES: readonly AuthFailure[] = [
  "unavailable",
  "invalid-credentials",
  "rejected",
  "invalid-link",
  "expired-link",
];

function toResult(body: unknown): AuthResult {
  if (typeof body !== "object" || body === null) return UNAVAILABLE;
  const value = body as { ok?: unknown; failure?: unknown };
  if (value.ok === true) return { ok: true };
  if (
    value.ok === false &&
    typeof value.failure === "string" &&
    (FAILURES as readonly string[]).includes(value.failure)
  ) {
    return { ok: false, failure: value.failure as AuthFailure };
  }
  return UNAVAILABLE;
}

async function post(path: string, body: unknown, doFetch: typeof fetch): Promise<AuthResult> {
  try {
    const response = await doFetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      body: JSON.stringify(body),
    });
    // 200 carries the result; 400 and 403 carry a `rejected` result; anything else fails closed.
    if (![200, 400, 403].includes(response.status)) return UNAVAILABLE;
    return toResult(await response.json());
  } catch {
    return UNAVAILABLE;
  }
}

/**
 * Sign out (ADR-005, D-02 amendment): same-origin JSON POST to `/api/auth/logout`. The BFF clears
 * the `HttpOnly` session cookie whatever the backend answers; the browser never sees a token.
 *
 * Resolves `true` only when the BFF confirms (`200 { ok: true }`), i.e. the cookie was cleared.
 * A network error, a rejection (403: the cookie is kept), a disabled BFF (404) or anything else
 * resolves `false`: the session may still be valid, so the caller must not report a sign-out.
 * Never throws.
 */
export async function signOut(doFetch: typeof fetch = (...a) => fetch(...a)): Promise<boolean> {
  try {
    const response = await doFetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      body: "{}",
    });
    if (response.status !== 200) return false;
    return toResult(await response.json()).ok;
  } catch {
    // The BFF was not reached: the cookie may remain, so this is not a sign-out.
    return false;
  }
}

/** The browser's session view (`GET /api/auth/session`): no token, email or user id. */
export interface SessionView {
  readonly authenticated: boolean;
  readonly role: "student" | "admin" | null;
  readonly name: string | null;
}

function toSessionView(body: unknown): SessionView | null {
  if (typeof body !== "object" || body === null) return null;
  const { authenticated, role, name } = body as Record<string, unknown>;
  if (typeof authenticated !== "boolean") return null;
  if (role !== null && role !== "student" && role !== "admin") return null;
  if (name !== null && typeof name !== "string") return null;
  return { authenticated, role, name };
}

/**
 * Reads the session view for display only (the User menu header). Fails closed: any status,
 * network error or unrecognised body gives `null`, which shows no user data. Authorization never
 * depends on it (the proxy guard decides on the sealed cookie).
 */
export async function getSessionView(
  doFetch: typeof fetch = (...a) => fetch(...a),
): Promise<SessionView | null> {
  try {
    const response = await doFetch("/api/auth/session", {
      method: "GET",
      headers: { Accept: "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
    });
    if (response.status !== 200) return null;
    return toSessionView(await response.json());
  } catch {
    return null;
  }
}

export function createBffAuthAdapter(doFetch: typeof fetch = (...a) => fetch(...a)): AuthAdapter {
  const adapter: AuthAdapter = {
    ...placeholderAuthAdapter,
    signIn: ({ email, password }) => post("/api/auth/login", { email, password }, doFetch),
    register: ({ name, email, password }) =>
      post("/api/auth/register", { name, email, password }, doFetch),
  };
  return Object.freeze(adapter);
}
