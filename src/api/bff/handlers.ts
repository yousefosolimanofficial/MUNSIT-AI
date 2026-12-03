import { z } from "zod";

import type { AuthFailure } from "@/types/auth";
import type { BackendUserResponse } from "@/types/backend";

import { BackendError, type BackendClient } from "../backend/client";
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

/*
 * Authentication BFF request handlers (ADR-005). Framework-free: the route handlers in
 * `src/app/api/auth/*` inject the backend client, the cookie jar, the key and the clock, so every
 * rule here is unit-tested without Next.js or a network.
 *
 * Responses never contain a token, a credential or backend text. Failures carry an `AuthFailure`
 * (the UI's existing states) and a stable `reason` for diagnostics and future UI.
 */

export interface CookieOptions {
  readonly httpOnly: true;
  readonly secure: true;
  readonly sameSite: "lax";
  readonly path: "/";
  readonly maxAge: number;
}

/** The subset of Next's cookie store the BFF uses. */
export interface CookieJar {
  get(name: string): string | undefined;
  set(name: string, value: string, options: CookieOptions): void;
}

export interface BffDeps {
  readonly client: BackendClient;
  readonly cookies: CookieJar;
  readonly key: Buffer;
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
  | "email-unverified"
  | "rate-limited"
  | "unavailable";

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
    return respond({ ok: true } satisfies BffResult);
  } catch (error) {
    if (error instanceof BackendError) {
      if (error.kind === "unauthorized") return fail("invalid-credentials", "invalid-credentials");
      if (error.kind === "forbidden") return fail("rejected", "email-not-verified");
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

  try {
    // Registration creates an unverified account and emails an OTP; it never signs in.
    await deps.client.register({
      full_name: parsed.data.name,
      email: parsed.data.email,
      password: parsed.data.password,
    });
    return respond({ ok: true } satisfies BffResult);
  } catch (error) {
    if (error instanceof BackendError) {
      if (error.kind === "bad-request") return fail("rejected", "email-exists");
      if (error.kind === "conflict") return fail("rejected", "email-unverified");
      if (error.kind === "validation") return fail("rejected", "invalid-input");
    }
    return infrastructure(error);
  }
}

export async function handleLogout(request: Request, deps: BffDeps): Promise<Response> {
  if (!isSameOriginJsonPost(request, deps.publicOrigin)) {
    return fail("rejected", "invalid-request", 403);
  }
  const session = readSession(deps);
  if (session) {
    try {
      // Revokes the access token. The backend does not revoke the refresh token (ADR-005).
      await deps.client.logout(session.accessToken);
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
      // A rejected refresh ends the session; an outage keeps it until the access token is used.
      if (error instanceof BackendError && error.kind === "unauthorized") {
        clearSession(deps);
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
