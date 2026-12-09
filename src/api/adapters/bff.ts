import type {
  AuthFailure,
  AuthResult,
  ResendVerificationOutcome,
  VerifyEmailOutcome,
} from "@/types/auth";

import { placeholderAuthAdapter, type AuthAdapter } from "./auth";

/*
 * Browser adapter for the development-only Authentication BFF (ADR-005). It only calls the
 * same-origin `/api/auth/*` route handlers: it never sees a token (the BFF keeps them in an
 * `HttpOnly` cookie), never stores anything and never logs input.
 *
 * Fails closed: any status, network error or body it does not recognise resolves to
 * `unavailable`, never to success. A disabled BFF answers 404, which is also `unavailable`.
 *
 * Scope: Login, Register, Verify Email (Phase 21 A1), Forgot and Reset Password with the emailed
 * code (A3), Sign out and the session view (User menu header).
 */

const UNAVAILABLE: AuthResult = Object.freeze({ ok: false, failure: "unavailable" });

/** Failures the BFF sends. The legacy link failures are not among them: they fail closed. */
const FAILURES: readonly AuthFailure[] = [
  "unavailable",
  "invalid-credentials",
  "rejected",
  "email-not-verified",
  "rate-limited",
  "invalid-code",
  "password-rejected",
  "no-context",
];

/** BFF verify reasons that mean "the code was not accepted" (one shared UI state). */
const OTP_REJECTIONS: readonly string[] = [
  "otp-rejected",
  "otp-invalid",
  "otp-expired",
  "otp-not-requested",
  "invalid-input",
];

function toVerifyOutcome(body: unknown): VerifyEmailOutcome {
  if (typeof body !== "object" || body === null) return "unavailable";
  const { ok, reason } = body as { ok?: unknown; reason?: unknown };
  if (ok === true) return "verified";
  if (ok !== false || typeof reason !== "string") return "unavailable";
  if (OTP_REJECTIONS.includes(reason)) return "invalid-code";
  if (reason === "rate-limited") return "rate-limited";
  if (reason === "no-context") return "no-context";
  return "unavailable";
}

/**
 * Submits a verification code (Phase 21 A1): same-origin JSON POST `{ otp }` to
 * `/api/auth/verify-email`. The email stays in the `HttpOnly` verification-context cookie and never
 * passes through the browser. The code is sent as the string it is (leading zeroes kept).
 *
 * Fails closed: any status, network error or unrecognised body gives `unavailable`, never
 * `verified`. Never throws.
 */
export async function verifyEmail(
  otp: string,
  doFetch: typeof fetch = (...a) => fetch(...a),
): Promise<VerifyEmailOutcome> {
  try {
    const response = await doFetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      body: JSON.stringify({ otp }),
    });
    if (![200, 400].includes(response.status)) return "unavailable";
    return toVerifyOutcome(await response.json());
  } catch {
    return "unavailable";
  }
}

/**
 * Requests a new verification code (Phase 21 A2): same-origin JSON POST `{}` to
 * `/api/auth/resend-verification`. The email stays in the `HttpOnly` verification-context cookie;
 * the browser never sends one. Fails closed: anything unrecognised gives `unavailable`. Never
 * throws.
 */
export async function resendVerification(
  doFetch: typeof fetch = (...a) => fetch(...a),
): Promise<ResendVerificationOutcome> {
  try {
    const response = await doFetch("/api/auth/resend-verification", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      body: "{}",
    });
    if (response.status !== 200) return "unavailable";
    const body: unknown = await response.json();
    if (typeof body !== "object" || body === null) return "unavailable";
    const { ok, reason } = body as { ok?: unknown; reason?: unknown };
    if (ok === true) return "resent";
    if (reason === "rate-limited") return "rate-limited";
    if (reason === "no-context") return "no-context";
    return "unavailable";
  } catch {
    return "unavailable";
  }
}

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

const defaultFetch: typeof fetch = (...a) => fetch(...a);

/** Increases when a sign-out starts; views requested earlier then resolve to `null`. */
let signOutGeneration = 0;

/**
 * Sign out (ADR-005, D-02 amendment): same-origin JSON POST to `/api/auth/logout`. The BFF clears
 * the `HttpOnly` session cookie whatever the backend answers; the browser never sees a token.
 *
 * Resolves `true` only when the BFF confirms (`200 { ok: true }`), i.e. the cookie was cleared.
 * A network error, a rejection (403: the cookie is kept), a disabled BFF (404) or anything else
 * resolves `false`: the session may still be valid, so the caller must not report a sign-out.
 * Never throws.
 */
export async function signOut(doFetch: typeof fetch = defaultFetch): Promise<boolean> {
  // P09-R1: a session view requested before sign-out never answers anyone after it starts. Later
  // callers get a new request, and pending callers get `null` instead of the stale view.
  signOutGeneration += 1;
  resetSessionViewRequests(doFetch);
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
 * P09-R1: in-flight session-view requests in this browser context, keyed by fetch function.
 * Only callers that overlap share one request; the entry is removed when it settles (success or
 * failure), so the next call always asks the BFF again. Nothing is cached after that, nothing is
 * stored in Web Storage, and on the server (no `window`) nothing is shared at all, so data never
 * crosses requests or users. This reduces duplicate requests from one page; it does not solve
 * refresh concurrency across tabs, processes or BFF instances (ADR-006).
 */
const inFlight = new WeakMap<typeof fetch, Promise<SessionView | null>>();

/** Drops the in-flight session-view request, so later callers start a new one. */
export function resetSessionViewRequests(doFetch: typeof fetch = defaultFetch): void {
  inFlight.delete(doFetch);
}

/**
 * Reads the session view for display only (the User menu header, the Dashboard greeting). Fails
 * closed: any status, network error or unrecognised body gives `null`, which shows no user data.
 * Authorization never depends on it (the proxy guard decides on the sealed cookie). Overlapping
 * calls in the browser share one request (P09-R1); a view requested before a sign-out started
 * resolves to `null`.
 */
export function getSessionView(doFetch: typeof fetch = defaultFetch): Promise<SessionView | null> {
  if (typeof window === "undefined") return fetchSessionView(doFetch);
  const generation = signOutGeneration;
  let request = inFlight.get(doFetch);
  if (!request) {
    const created = fetchSessionView(doFetch).finally(() => {
      if (inFlight.get(doFetch) === created) inFlight.delete(doFetch);
    });
    inFlight.set(doFetch, created);
    request = created;
  }
  // Fails closed for a view that a sign-out overtook: no stale signed-in display after logout.
  return request.then((view) => (generation === signOutGeneration ? view : null));
}

async function fetchSessionView(doFetch: typeof fetch): Promise<SessionView | null> {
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
    requestPasswordReset: ({ email }) => post("/api/auth/forgot-password", { email }, doFetch),
    // The code stays a string (leading zeroes kept); the email stays in the reset context.
    resetPassword: ({ otp, password }) =>
      post("/api/auth/reset-password", { otp, password }, doFetch),
  };
  return Object.freeze(adapter);
}
