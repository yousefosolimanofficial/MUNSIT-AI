import { hkdfSync } from "node:crypto";

import type { CookieJar, CookieOptions } from "./cookies";
import { seal, unseal } from "./seal";

/*
 * Verification context (Phase 21, Increment A0; contract docs/phases/phase-21-verify-email-contract.md
 * §2.4 and §4). Written on Register 201 and Login 403, read and cleared by the Verify Email route
 * (Increment A1, src/api/bff/handlers.ts).
 *
 * - It remembers WHICH email is being verified between Register/Login and the Verify Email page, so the
 *   email never travels in a URL or browser storage. It grants nothing: it is not a session, never
 *   signs in and is never read by the route guard.
 * - Cryptographically separated from the session cookie: its own HKDF-derived key (distinct salt and
 *   info label) and its own cookie name as authenticated data. Neither cookie opens as the other.
 * - At most 24 hours from creation, never extended (no sliding expiry): reading never re-writes it.
 * - Anything it cannot authenticate or validate is treated as absent and cleared.
 * - Nothing here logs the email, the secret or the key.
 */

export const VERIFY_COOKIE = "__Host-munsit_verify";

/** Maximum lifetime (EV-10). A frontend lifetime, not the code's expiry (unknown, Q-2). */
export const VERIFY_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/** RFC 5321 path limit; longer values are not usable addresses. */
const MAX_EMAIL_LENGTH = 254;

const MASK = "•••";

export interface VerifyContext {
  readonly v: 1;
  readonly email: string;
  /** Epoch ms when the context was created. The expiry is always `createdAt + 24 h`. */
  readonly createdAt: number;
}

/**
 * The verification-context key: HKDF-SHA256 of the server secret with a salt and info label of its
 * own, so it never equals the session key derived from the same secret (`deriveSessionKey`).
 */
export function deriveVerifyKey(secret: string): Buffer {
  return Buffer.from(hkdfSync("sha256", secret, "munsit-verify-context", "verify-context-v1", 32));
}

/** One `@`, a non-empty local part and domain, no whitespace or control characters. */
function splitEmail(value: unknown): { local: string; domain: string } | null {
  if (typeof value !== "string" || value.length === 0 || value.length > MAX_EMAIL_LENGTH) {
    return null;
  }
  if (/[\s\u0000-\u001f\u007f]/u.test(value)) return null;
  const parts = value.split("@");
  if (parts.length !== 2) return null;
  const [local = "", domain = ""] = parts;
  if (local === "" || domain === "") return null;
  return { local, domain };
}

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/**
 * EV-13 masked email: the first whole character (grapheme) of the local part, a fixed `•••`, then
 * `@` and the full domain. A one-character local part shows nothing of it (`•••@domain`). The mask
 * length never depends on the local part, so its length is not revealed. Unusable values → `null`
 * (the page then shows the fallback email form).
 */
export function maskEmail(value: unknown): string | null {
  const split = splitEmail(value);
  if (!split) return null;
  const iterator = graphemes.segment(split.local)[Symbol.iterator]();
  const first = iterator.next();
  if (first.done) return null;
  const only = iterator.next().done === true;
  return only ? `${MASK}@${split.domain}` : `${first.value.segment}${MASK}@${split.domain}`;
}

/** Exactly `{ v: 1, email, createdAt }`: any other key (a token, a code, an id) is rejected. */
export function isVerifyContext(value: unknown): value is VerifyContext {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const keys = Object.keys(value).sort();
  if (keys.length !== 3 || keys[0] !== "createdAt" || keys[1] !== "email" || keys[2] !== "v") {
    return false;
  }
  const { v, email, createdAt } = value as Record<string, unknown>;
  return (
    v === 1 &&
    splitEmail(email) !== null &&
    typeof createdAt === "number" &&
    Number.isSafeInteger(createdAt) &&
    createdAt > 0
  );
}

function options(maxAgeSeconds: number): CookieOptions {
  return { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: maxAgeSeconds };
}

/**
 * Writes a new context for `email` (created now, 24 h). Returns `false` and writes nothing for an
 * unusable email. Always a fresh `createdAt`: an earlier context is replaced, never extended.
 */
export function writeVerifyContext(
  cookies: CookieJar,
  key: Buffer,
  email: string,
  now: number,
): boolean {
  if (!splitEmail(email)) return false;
  const context: VerifyContext = { v: 1, email, createdAt: now };
  cookies.set(VERIFY_COOKIE, seal(context, key, VERIFY_COOKIE), options(VERIFY_MAX_AGE_MS / 1000));
  return true;
}

export function clearVerifyContext(cookies: CookieJar): void {
  cookies.set(VERIFY_COOKIE, "", options(0));
}

/**
 * The current context, or `null`. A present cookie that is tampered, sealed with another key
 * (including the session key), malformed, of another version, from the future or older than 24 h
 * is cleared. A valid cookie is never re-written (no sliding expiry).
 */
export function readVerifyContext(
  cookies: CookieJar,
  key: Buffer,
  now: number,
): VerifyContext | null {
  const raw = cookies.get(VERIFY_COOKIE);
  if (!raw) return null;
  const value = unseal(raw, key, VERIFY_COOKIE);
  if (
    isVerifyContext(value) &&
    value.createdAt <= now &&
    now < value.createdAt + VERIFY_MAX_AGE_MS
  ) {
    return value;
  }
  clearVerifyContext(cookies);
  return null;
}
