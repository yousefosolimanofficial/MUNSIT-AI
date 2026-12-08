import { z } from "zod";

import type { AuthFailure } from "@/types/auth";
import type { BackendUserResponse } from "@/types/backend";

import { BackendError, type BackendClient } from "../backend/client";
import type { CookieJar, CookieOptions } from "./cookies";
import { seal, unseal } from "./seal";
import {
  SESSION_COOKIE,
  cookieMaxAge,
  createSession,
  isExpired,
  isSessionData,
  needsRefresh,
  publicSession,
  refreshSession,
  type SessionData,
} from "./session";
import { clearResetContext, readResetContext, writeResetContext } from "./reset-context";
import { clearVerifyContext, readVerifyContext, writeVerifyContext } from "./verify-context";

/*
 * Authentication BFF request handlers (ADR-005). Framework-free: the route handlers in
 * `src/app/api/auth/*` inject the backend client, the cookie jar, the key and the clock, so every
 * rule here is unit-tested without Next.js or a network.
 *
 * Responses never contain a token, a credential or backend text. Failures carry an `AuthFailure`
 * (the UI's existing states) and a stable `reason` for diagnostics and future UI.
 */

export type { CookieJar, CookieOptions } from "./cookies";

export interface BffDeps {
  readonly client: BackendClient;
  readonly cookies: CookieJar;
  readonly key: Buffer;
  /** The verification-context key (`deriveVerifyKey`), never the session key. */
  readonly verifyKey: Buffer;
  /** The reset-context key (`deriveResetKey`), never the session or verification key. */
  readonly resetKey: Buffer;
  /** The app's public origin; POSTs from any other origin are rejected. */
  readonly publicOrigin: string;
  readonly now?: () => number;
}

export type BffReason =
  | "invalid-request"
  | "invalid-input"
  | "invalid-credentials"
  | "email-not-verified"
  | "email-exists"
  | "rate-limited"
  | "unavailable"
  /** Verify Email: no readable verification context (the page shows the fallback form). */
  | "no-context"
  /** Verify Email: the code was rejected and the backend gave no distinct reason (today's 400). */
  | "otp-rejected"
  /** Verify Email, planned distinct codes (or an unknown email, which must look the same). */
  | "otp-invalid"
  | "otp-expired"
  | "otp-not-requested"
  /** Reset Password: the backend refused the new password (422). */
  | "password-rejected";

export type BffResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly failure: AuthFailure; readonly reason: BffReason };

const MAX_BODY_BYTES = 4096;

const NO_STORE = { "Cache-Control": "no-store" } as const;

function respond(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: NO_STORE });
}

const fail = (failure: AuthFailure, reason: BffReason, status = 200) =>
  respond({ ok: false, failure, reason } satisfies BffResult, status);

function cookieOptions(maxAge: number): CookieOptions {
  return { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge };
}

function writeSession(deps: BffDeps, session: SessionData, now: number): void {
  deps.cookies.set(
    SESSION_COOKIE,
    seal(session, deps.key, SESSION_COOKIE),
    cookieOptions(cookieMaxAge(session, now)),
  );
}

/** Clears with the same attributes, so the browser accepts the `__Host-` deletion. */
function clearSession(deps: BffDeps): void {
  deps.cookies.set(SESSION_COOKIE, "", cookieOptions(0));
}

function readSession(deps: BffDeps): SessionData | null {
  const raw = deps.cookies.get(SESSION_COOKIE);
  if (!raw) return null;
  const value = unseal(raw, deps.key, SESSION_COOKIE);
  if (isSessionData(value)) return value;
  clearSession(deps);
  return null;
}

/**
 * CSRF and Origin validation for every state-changing request: `Origin` must be present and equal
 * the public origin; `Sec-Fetch-Site`, when sent, must be `same-origin`; the body must be JSON
 * (a cross-site form cannot send `application/json` without a CORS preflight).
 */
export function isSameOriginJsonPost(request: Request, publicOrigin: string): boolean {
  if (request.method !== "POST") return false;
  if (request.headers.get("origin") !== publicOrigin) return false;
  const site = request.headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin") return false;
  const type = request.headers.get("content-type") ?? "";
  return type.split(";")[0]?.trim().toLowerCase() === "application/json";
}

/**
 * Reads at most `MAX_BODY_BYTES` from the stream and stops there, so a chunked or mislabelled
 * body can never be buffered in full. Oversized, empty or non-JSON bodies give `undefined`.
 */
async function readJson(request: Request): Promise<unknown> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return undefined;
  if (!request.body) return undefined;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        return undefined;
      }
      chunks.push(value);
    }
  } catch {
    return undefined;
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch {
    return undefined;
  }
}

const loginInput = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(128),
});

/** Exactly six ASCII digits as a string (interim contract): leading zeroes are kept. */
const verifyInput = z.object({
  otp: z.string().regex(/^[0-9]{6}$/),
});

const forgotInput = z.object({
  email: z.email().max(254),
});

/** The code as six ASCII digits (string) and the new password; the email comes from the cookie. */
const resetInput = z.object({
  otp: z.string().regex(/^[0-9]{6}$/),
  password: z.string().min(8).max(128),
});

const registerInput = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().max(254),
  password: z.string().min(8).max(128),
});

/** Infrastructure failures are "unavailable": the UI never shows them as a user error. */
function infrastructure(error: unknown): Response {
  if (error instanceof BackendError && error.kind === "rate-limited") {
    return fail("rejected", "rate-limited");
  }
  return fail("unavailable", "unavailable");
}

export async function handleLogin(request: Request, deps: BffDeps): Promise<Response> {
  if (!isSameOriginJsonPost(request, deps.publicOrigin)) {
    return fail("rejected", "invalid-request", 403);
  }
  const parsed = loginInput.safeParse(await readJson(request));
  if (!parsed.success) return fail("rejected", "invalid-input", 400);
  const now = (deps.now ?? Date.now)();

  try {
    const token = await deps.client.login({
      username: parsed.data.email,
      password: parsed.data.password,
    });
    const user = await deps.client.me(token.access_token);
    // A fresh cookie replaces any earlier session (no session fixation).
    writeSession(deps, createSession(token, user, now), now);
    clearVerifyContext(deps.cookies);
    return respond({ ok: true } satisfies BffResult);
  } catch (error) {
    if (error instanceof BackendError) {
      if (error.kind === "unauthorized") return fail("invalid-credentials", "invalid-credentials");
      // 403 means "email not verified": `FORBIDDEN` today, `EMAIL_NOT_VERIFIED` planned. The backend
      // answers it only after the password matched, so it reveals nothing to a stranger. The status
      // and the code decide; the message text is never read.
      if (error.kind === "forbidden" && isUnverifiedCode(error.code)) {
        writeVerifyContext(deps.cookies, deps.verifyKey, parsed.data.email, now);
        return fail("email-not-verified", "email-not-verified");
      }
      if (error.kind === "validation") return fail("rejected", "invalid-input");
    }
    return infrastructure(error);
  }
}

export async function handleRegister(request: Request, deps: BffDeps): Promise<Response> {
  if (!isSameOriginJsonPost(request, deps.publicOrigin)) {
    return fail("rejected", "invalid-request", 403);
  }
  const parsed = registerInput.safeParse(await readJson(request));
  if (!parsed.success) return fail("rejected", "invalid-input", 400);
  const now = (deps.now ?? Date.now)();

  try {
    // Registration creates an unverified account and emails an OTP; it never signs in.
    const registered = await deps.client.register({
      full_name: parsed.data.name,
      email: parsed.data.email,
      password: parsed.data.password,
    });
    // Remembers the email for Verify Email (EV-7, EV-10), as the backend stored it when usable.
    if (!writeVerifyContext(deps.cookies, deps.verifyKey, registered.email, now)) {
      writeVerifyContext(deps.cookies, deps.verifyKey, parsed.data.email, now);
    }
    return respond({ ok: true } satisfies BffResult);
  } catch (error) {
    if (error instanceof BackendError) {
      // Duplicate account: Backend v2 answers 409 `EMAIL_EXISTS`; the previous backend answered 400
      // (verified) or a bare 409 (unverified). All three give ONE byte-identical public response, so
      // the browser never learns whether an existing account is verified (PR #119 review). This does
      // not remove backend enumeration (register still reveals existence; timing may differ; B-9).
      if (error.kind === "conflict" || error.kind === "bad-request") {
        return fail("rejected", "email-exists");
      }
      if (error.kind === "validation") return fail("rejected", "invalid-input");
    }
    return infrastructure(error);
  }
}

/** Login 403 codes that mean "email not verified". No code (unrecognised envelope) also counts. */
function isUnverifiedCode(code: BackendError["code"]): boolean {
  return code === null || code === "FORBIDDEN" || code === "EMAIL_NOT_VERIFIED";
}

/** Verify Email rejections, from the status and the error code only (never the message text). */
function otpRejection(error: BackendError): BffReason | null {
  if (error.kind === "rate-limited" || error.code === "OTP_ATTEMPTS_EXCEEDED")
    return "rate-limited";
  // Today an unknown email is a 404; the planned contract makes it 400 `OTP_INVALID`. Both look
  // like a wrong code, so the response never reveals whether an account exists.
  if (error.kind === "not-found") return "otp-invalid";
  if (error.kind !== "bad-request" && error.kind !== "validation") return null;
  // `INVALID_OTP` (Backend v2) covers a wrong, expired or cancelled code and an unknown email.
  if (error.code === "OTP_INVALID" || error.code === "INVALID_OTP") return "otp-invalid";
  if (error.code === "OTP_EXPIRED") return "otp-expired";
  if (error.code === "OTP_NOT_REQUESTED") return "otp-not-requested";
  // Today's ambiguous 400 `BAD_REQUEST` (wrong or expired code), or a 422 on the code.
  return "otp-rejected";
}

/**
 * `POST /api/auth/resend-verification` (Phase 21 A2; Backend v2, DOCUMENTED / NOT LIVE-TESTED).
 *
 * The resend target is ONLY the email in the sealed verification-context cookie. Any email in the
 * request body is ignored. The context is read, never rewritten or extended (D-A2-4). Public
 * outcomes:
 * - backend 200 (known or unknown account) → `{ ok: true }`, which the UI shows as the neutral
 *   EV-15 copy (no delivery claim);
 * - backend 429 (`OTP_COOLDOWN`, `RATE_LIMIT_EXCEEDED`) → rate-limited; Retry-After and the backend
 *   message are not forwarded;
 * - anything else (400, 401, 5xx, network, unexpected body) → unavailable.
 */
export async function handleResendVerification(request: Request, deps: BffDeps): Promise<Response> {
  if (!isSameOriginJsonPost(request, deps.publicOrigin)) {
    return fail("rejected", "invalid-request", 403);
  }
  const body = await readJson(request);
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return fail("rejected", "invalid-input", 400);
  }
  const now = (deps.now ?? Date.now)();
  const context = readVerifyContext(deps.cookies, deps.verifyKey, now);
  if (!context) return fail("rejected", "no-context");

  try {
    await deps.client.resendVerification({ email: context.email });
    return respond({ ok: true } satisfies BffResult);
  } catch (error) {
    if (error instanceof BackendError && error.kind === "rate-limited") {
      return fail("rejected", "rate-limited");
    }
    return fail("unavailable", "unavailable");
  }
}

/**
 * `POST /api/auth/verify-email` `{ otp }` (Phase 21 A1; contract §7). The email comes only from the
 * sealed verification-context cookie, never from the request. 200 → the context is cleared and the
 * user signs in separately (EV-9: no session is created here). The session cookie is never touched.
 */
export async function handleVerifyEmail(request: Request, deps: BffDeps): Promise<Response> {
  if (!isSameOriginJsonPost(request, deps.publicOrigin)) {
    return fail("rejected", "invalid-request", 403);
  }
  const parsed = verifyInput.safeParse(await readJson(request));
  if (!parsed.success) return fail("rejected", "invalid-input", 400);
  const now = (deps.now ?? Date.now)();

  const context = readVerifyContext(deps.cookies, deps.verifyKey, now);
  if (!context) return fail("rejected", "no-context");

  try {
    // 200 means verified or already verified (interim contract).
    await deps.client.verifyEmail({ email: context.email, otp: parsed.data.otp });
    clearVerifyContext(deps.cookies);
    return respond({ ok: true } satisfies BffResult);
  } catch (error) {
    if (error instanceof BackendError) {
      const reason = otpRejection(error);
      if (reason) return fail("rejected", reason);
    }
    return fail("unavailable", "unavailable");
  }
}

/**
 * `POST /api/auth/forgot-password` `{ email }` (Phase 21 A3; backend `POST /forgot-password`).
 *
 * 200 (code emailed) and 404 (no such account) give the SAME browser response, `{ ok: true }`, and
 * both write the reset context, so the next step looks identical either way. This removes the
 * difference from the BFF response only: the backend's own 404 and any timing difference remain
 * (docs/api/backend/v1-auth-2026-11-30/BACKEND-HANDOFF.md, B-9). 429 → rate-limited (the context is left as it was).
 * Never creates or touches a session.
 */
export async function handleForgotPassword(request: Request, deps: BffDeps): Promise<Response> {
  if (!isSameOriginJsonPost(request, deps.publicOrigin)) {
    return fail("rejected", "invalid-request", 403);
  }
  const parsed = forgotInput.safeParse(await readJson(request));
  if (!parsed.success) return fail("rejected", "invalid-input", 400);
  const now = (deps.now ?? Date.now)();

  try {
    await deps.client.forgotPassword({ email: parsed.data.email });
  } catch (error) {
    const neutral = error instanceof BackendError && error.kind === "not-found";
    if (!neutral) {
      if (error instanceof BackendError && error.kind === "rate-limited") {
        return fail("rate-limited", "rate-limited");
      }
      return fail("unavailable", "unavailable");
    }
  }
  if (!writeResetContext(deps.cookies, deps.resetKey, parsed.data.email, now)) {
    return fail("unavailable", "unavailable");
  }
  return respond({ ok: true } satisfies BffResult);
}

/**
 * `POST /api/auth/reset-password` `{ otp, password }` (Phase 21 A3; backend `POST /reset-password`
 * `{ email, otp, new_password }`). The email comes only from the sealed reset context.
 *
 * - 200 → the context is cleared; no session is created (the user signs in separately).
 * - 400 (no, expired or wrong code) and 404 (no such account) → the same `invalid-code` response.
 * - 429 (attempt limit) → rate-limited. 422 → password-rejected (the backend policy, which equals
 *   the UI rules; no field-level reason is inferred). Anything else → unavailable.
 */
export async function handleResetPassword(request: Request, deps: BffDeps): Promise<Response> {
  if (!isSameOriginJsonPost(request, deps.publicOrigin)) {
    return fail("rejected", "invalid-request", 403);
  }
  const parsed = resetInput.safeParse(await readJson(request));
  if (!parsed.success) return fail("rejected", "invalid-input", 400);
  const now = (deps.now ?? Date.now)();

  const context = readResetContext(deps.cookies, deps.resetKey, now);
  if (!context) return fail("no-context", "no-context");

  try {
    await deps.client.resetPassword({
      email: context.email,
      otp: parsed.data.otp,
      new_password: parsed.data.password,
    });
    clearResetContext(deps.cookies);
    return respond({ ok: true } satisfies BffResult);
  } catch (error) {
    if (error instanceof BackendError) {
      if (error.kind === "rate-limited") return fail("rate-limited", "rate-limited");
      if (error.kind === "bad-request" || error.kind === "not-found") {
        return fail("invalid-code", "otp-rejected");
      }
      if (error.kind === "validation") return fail("password-rejected", "password-rejected");
    }
    return fail("unavailable", "unavailable");
  }
}

export async function handleLogout(request: Request, deps: BffDeps): Promise<Response> {
  if (!isSameOriginJsonPost(request, deps.publicOrigin)) {
    return fail("rejected", "invalid-request", 403);
  }
  const session = readSession(deps);
  if (session) {
    try {
      // Backend v2 documents that logout revokes the access token and the refresh token sent in the
      // body (B-3; DOCUMENTED, NOT LIVE-TESTED). The refresh token goes server-to-server only.
      await deps.client.logout(session.accessToken, session.refreshToken);
    } catch {
      // Best effort: the local session ends whatever the backend says.
    }
  }
  clearSession(deps);
  return respond({ ok: true } satisfies BffResult);
}

/**
 * Current session for the browser: `{ authenticated, role, name }`, refreshing the access token
 * when due. Never a token, email or user id.
 */
export async function handleSession(_request: Request, deps: BffDeps): Promise<Response> {
  const now = (deps.now ?? Date.now)();
  let session = readSession(deps);

  if (session && isExpired(session, now)) {
    clearSession(deps);
    session = null;
  }

  if (session && needsRefresh(session, now)) {
    try {
      const token = await deps.client.refresh(session.refreshToken);
      session = refreshSession(session, token, now);
      writeSession(deps, session, now);
    } catch (error) {
      if (error instanceof BackendError && error.kind === "unauthorized") {
        // A rejected refresh ends the session.
        clearSession(deps);
        session = null;
      } else if (now >= session.accessExpiresAt) {
        // Outage with an expired access token: signed out, as in the proxy guard (no stale
        // proof). The cookie stays, so the refresh can be retried once the backend is back.
        session = null;
      }
    }
  }

  // Display data (development-only User menu header): `me` with the access token, server-side.
  // A rejected token ends the session; an outage keeps it, without a name.
  let user: BackendUserResponse | null = null;
  if (session) {
    try {
      user = await deps.client.me(session.accessToken);
    } catch (error) {
      if (error instanceof BackendError && error.kind === "unauthorized") {
        clearSession(deps);
        session = null;
      }
    }
  }

  return respond(publicSession(session, user));
}
