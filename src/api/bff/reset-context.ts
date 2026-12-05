import { hkdfSync } from "node:crypto";

import type { CookieJar, CookieOptions } from "./cookies";
import { seal, unseal } from "./seal";
import { isVerifyContext } from "./verify-context";

/*
 * Password-reset context (Phase 21 A3). Written by `POST /api/auth/forgot-password` on its neutral
 * outcome, read by `POST /api/auth/reset-password`, cleared after a successful reset.
 *
 * - It remembers WHICH email asked for a reset code, so the email never travels in a URL, a form
 *   field or browser storage. It grants nothing: it is not a session and never signs in.
 * - Cryptographically separated from the session and verification cookies: its own HKDF-derived key
 *   (distinct salt and info label) and its own cookie name as authenticated data. None of the three
 *   opens as another.
 * - Same content shape as the verification context (`{ v: 1, email, createdAt }`, validated by
 *   `isVerifyContext`); any other key is rejected.
 * - At most 15 minutes from creation, never extended. The backend code lives 10 minutes; the margin
 *   only covers the gap between the request and the email. An expired code is rejected by the
 *   backend anyway.
 * - Anything it cannot authenticate or validate is treated as absent and cleared.
 * - Nothing here logs the email, the secret or the key.
 */

export const RESET_COOKIE = "__Host-munsit_reset";

export const RESET_MAX_AGE_MS = 15 * 60 * 1000;

export interface ResetContext {
  readonly v: 1;
  readonly email: string;
  readonly createdAt: number;
}

/** HKDF-SHA256 of the server secret with its own salt and info label (never the session key). */
export function deriveResetKey(secret: string): Buffer {
  return Buffer.from(hkdfSync("sha256", secret, "munsit-reset-context", "reset-context-v1", 32));
}

function options(maxAgeSeconds: number): CookieOptions {
  return { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: maxAgeSeconds };
}

/** Writes a fresh context for `email`. Returns `false` and writes nothing for an unusable email. */
export function writeResetContext(
  cookies: CookieJar,
  key: Buffer,
  email: string,
  now: number,
): boolean {
  const context: ResetContext = { v: 1, email, createdAt: now };
  if (!isVerifyContext(context)) return false;
  cookies.set(RESET_COOKIE, seal(context, key, RESET_COOKIE), options(RESET_MAX_AGE_MS / 1000));
  return true;
}

export function clearResetContext(cookies: CookieJar): void {
  cookies.set(RESET_COOKIE, "", options(0));
}

/**
 * The current context, or `null`. A present cookie that is tampered, sealed with another key,
 * malformed, from the future or older than 15 minutes is cleared. Reading never re-writes it.
 */
export function readResetContext(
  cookies: CookieJar,
  key: Buffer,
  now: number,
): ResetContext | null {
  const raw = cookies.get(RESET_COOKIE);
  if (!raw) return null;
  const value = unseal(raw, key, RESET_COOKIE);
  if (
    isVerifyContext(value) &&
    value.createdAt <= now &&
    now < value.createdAt + RESET_MAX_AGE_MS
  ) {
    return value;
  }
  clearResetContext(cookies);
  return null;
}
