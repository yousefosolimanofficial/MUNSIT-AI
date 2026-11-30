import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

/*
 * Authenticated encryption of the session cookie (ADR-005). AES-256-GCM with a key derived from
 * the server secret by HKDF-SHA256, a random 96-bit IV per seal, and the format version plus the
 * cookie name as additional authenticated data. Output: `v1.<iv>.<ciphertext+tag>` (base64url).
 *
 * `unseal` returns `null` for anything it cannot authenticate (tampered, truncated, another key,
 * another version, not JSON): callers treat that as "no session" and clear the cookie. Nothing
 * here logs the secret, the key or the plaintext.
 */

const VERSION = "v1";
const IV_BYTES = 12;
const TAG_BYTES = 16;

export function deriveSessionKey(secret: string): Buffer {
  return Buffer.from(
    hkdfSync("sha256", secret, "munsit-session-v1", "session-cookie-aes-256-gcm", 32),
  );
}

export function seal(value: unknown, key: Buffer, cookieName: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(`${VERSION}:${cookieName}`));
  const body = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  const sealed = Buffer.concat([body, cipher.getAuthTag()]);
  return `${VERSION}.${iv.toString("base64url")}.${sealed.toString("base64url")}`;
}

export function unseal(token: string | undefined, key: Buffer, cookieName: string): unknown {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== VERSION) return null;
  const iv = Buffer.from(parts[1] ?? "", "base64url");
  const sealed = Buffer.from(parts[2] ?? "", "base64url");
  if (iv.length !== IV_BYTES || sealed.length <= TAG_BYTES) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAAD(Buffer.from(`${VERSION}:${cookieName}`));
    decipher.setAuthTag(sealed.subarray(sealed.length - TAG_BYTES));
    const plain = Buffer.concat([
      decipher.update(sealed.subarray(0, sealed.length - TAG_BYTES)),
      decipher.final(),
    ]);
    return JSON.parse(plain.toString("utf8")) as unknown;
  } catch {
    return null;
  }
}
