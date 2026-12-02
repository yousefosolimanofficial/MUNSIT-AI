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
 * Scope: Login, Register and Sign out. Recovery stays on the placeholder (the backend reset is
 * OTP-based; the approved UI expects a link token). `getSession` is not used by the UI yet; the
 * session view is `GET /api/auth/session`.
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
 * Never throws: the caller always continues to Login.
 */
export async function signOut(doFetch: typeof fetch = (...a) => fetch(...a)): Promise<void> {
  try {
    await doFetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      body: "{}",
    });
  } catch {
    // The BFF was not reached, so the cookie may remain; the caller still continues to Login.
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
