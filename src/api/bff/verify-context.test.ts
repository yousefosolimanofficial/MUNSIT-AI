import { describe, expect, it } from "vitest";

import type { CookieJar, CookieOptions } from "./handlers";
import { deriveSessionKey, seal, unseal } from "./seal";
import { SESSION_COOKIE, createSession, isSessionData } from "./session";
import {
  VERIFY_COOKIE,
  VERIFY_MAX_AGE_MS,
  clearVerifyContext,
  deriveVerifyKey,
  isVerifyContext,
  maskEmail,
  readVerifyContext,
  writeVerifyContext,
} from "./verify-context";

/*
 * Increment A0 (contract §2.4, §4, §8): verification-context cookie and email masking.
 * Security boundaries: key separation, cross-cookie rejection, tampering, expiry, payload shape,
 * attributes, no sliding expiry, masking edge cases, nothing sensitive in outputs.
 */

const SECRET = "fixture-secret-that-is-at-least-32-bytes-long";
const VERIFY_KEY = deriveVerifyKey(SECRET);
const SESSION_KEY = deriveSessionKey(SECRET);
const NOW = 1_800_000_000_000;
const EMAIL = "mona.ali+test@example.com";

function jar(initial?: string) {
  const store = new Map<string, string>();
  if (initial !== undefined) store.set(VERIFY_COOKIE, initial);
  const writes: { name: string; value: string; options: CookieOptions }[] = [];
  const cookies: CookieJar = {
    get: (name) => store.get(name),
    set: (name, value, options) => {
      writes.push({ name, value, options });
      store.set(name, value);
    },
  };
  return { store, writes, cookies };
}

const sealedContext = (value: unknown, key = VERIFY_KEY) => seal(value, key, VERIFY_COOKIE);

describe("key separation", () => {
  it("the verification key differs from the session key derived from the same secret", () => {
    expect(VERIFY_KEY).toHaveLength(32);
    expect(VERIFY_KEY.equals(SESSION_KEY)).toBe(false);
    expect(deriveVerifyKey(SECRET).equals(VERIFY_KEY)).toBe(true); // deterministic
    expect(deriveVerifyKey("x".repeat(40)).equals(VERIFY_KEY)).toBe(false);
  });

  it("the session key derivation is unchanged by this module", () => {
    // Same output as before A0: a session sealed with deriveSessionKey still opens with it.
    const session = createSession(
      {
        access_token: "a",
        refresh_token: "r",
        token_type: "bearer",
        expires_in: 1800,
        role: "student",
      },
      { id: 1, full_name: "F", email: "f@x.test", is_verified: true, role: "student" },
      NOW,
    );
    expect(
      isSessionData(
        unseal(seal(session, SESSION_KEY, SESSION_COOKIE), SESSION_KEY, SESSION_COOKIE),
      ),
    ).toBe(true);
  });
});

describe("cross-cookie rejection", () => {
  const session = seal({ v: 1, email: EMAIL, createdAt: NOW }, SESSION_KEY, SESSION_COOKIE);

  it("a session-cookie value is never accepted as a verification context", () => {
    const { cookies, store } = jar(session);
    expect(readVerifyContext(cookies, VERIFY_KEY, NOW + 1000)).toBeNull();
    expect(store.get(VERIFY_COOKIE)).toBe(""); // cleared
  });

  it("a verification-context value never opens as a session (name or key)", () => {
    const { cookies, store } = jar();
    writeVerifyContext(cookies, VERIFY_KEY, EMAIL, NOW);
    const value = store.get(VERIFY_COOKIE);
    expect(unseal(value, SESSION_KEY, SESSION_COOKIE)).toBeNull(); // the session's key and name
    expect(unseal(value, VERIFY_KEY, SESSION_COOKIE)).toBeNull(); // right key, session name
    expect(unseal(value, SESSION_KEY, VERIFY_COOKIE)).toBeNull(); // session key, right name
  });

  it("a context sealed with the session key under the verify name is rejected", () => {
    const { cookies } = jar(sealedContext({ v: 1, email: EMAIL, createdAt: NOW }, SESSION_KEY));
    expect(readVerifyContext(cookies, VERIFY_KEY, NOW + 1000)).toBeNull();
  });
});

describe("write, read, clear", () => {
  it("round-trip: only { v, email, createdAt } is sealed; the value is opaque", () => {
    const { cookies, store } = jar();
    expect(writeVerifyContext(cookies, VERIFY_KEY, EMAIL, NOW)).toBe(true);
    const raw = store.get(VERIFY_COOKIE) ?? "";
    expect(raw).toMatch(/^v1\./);
    expect(raw).not.toContain("mona");
    expect(raw).not.toContain("example");
    expect(unseal(raw, VERIFY_KEY, VERIFY_COOKIE)).toEqual({ v: 1, email: EMAIL, createdAt: NOW });
    expect(readVerifyContext(cookies, VERIFY_KEY, NOW + 1000)).toEqual({
      v: 1,
      email: EMAIL,
      createdAt: NOW,
    });
  });

  it("attributes: HttpOnly, Secure, SameSite=Lax, Path=/, no Domain, Max-Age 24 h", () => {
    const { cookies, writes } = jar();
    writeVerifyContext(cookies, VERIFY_KEY, EMAIL, NOW);
    expect(writes[0]?.name).toBe("__Host-munsit_verify");
    expect(writes[0]?.options).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 86_400,
    });
    expect(writes[0]?.options).not.toHaveProperty("domain");
  });

  it("clear writes an empty value with Max-Age 0 and the same attributes", () => {
    const { cookies, writes } = jar();
    clearVerifyContext(cookies);
    expect(writes[0]).toEqual({
      name: VERIFY_COOKIE,
      value: "",
      options: { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 },
    });
  });

  it("no cookie → null, nothing written", () => {
    const { cookies, writes } = jar();
    expect(readVerifyContext(cookies, VERIFY_KEY, NOW)).toBeNull();
    expect(writes).toHaveLength(0);
  });

  it.each([
    "",
    "no-at-sign",
    "a@b@c",
    "@example.com",
    "mona@",
    "mo na@example.com",
    "x".repeat(250) + "@e.co",
  ])("an unusable email %j is not written", (email) => {
    const { cookies, writes } = jar();
    expect(writeVerifyContext(cookies, VERIFY_KEY, email, NOW)).toBe(false);
    expect(writes).toHaveLength(0);
  });
});

describe("expiry and no sliding", () => {
  it("valid just before 24 h; expired at 24 h → null and cleared", () => {
    const { cookies, store } = jar();
    writeVerifyContext(cookies, VERIFY_KEY, EMAIL, NOW);
    expect(readVerifyContext(cookies, VERIFY_KEY, NOW + VERIFY_MAX_AGE_MS - 1)).not.toBeNull();
    expect(readVerifyContext(cookies, VERIFY_KEY, NOW + VERIFY_MAX_AGE_MS)).toBeNull();
    expect(store.get(VERIFY_COOKIE)).toBe("");
  });

  it("reading never re-writes the cookie (no sliding expiry)", () => {
    const { cookies, writes } = jar();
    writeVerifyContext(cookies, VERIFY_KEY, EMAIL, NOW);
    readVerifyContext(cookies, VERIFY_KEY, NOW + 1000);
    readVerifyContext(cookies, VERIFY_KEY, NOW + 60 * 60 * 1000);
    expect(writes).toHaveLength(1);
  });

  it("a context created in the future is rejected and cleared", () => {
    const { cookies, store } = jar(sealedContext({ v: 1, email: EMAIL, createdAt: NOW + 60_000 }));
    expect(readVerifyContext(cookies, VERIFY_KEY, NOW)).toBeNull();
    expect(store.get(VERIFY_COOKIE)).toBe("");
  });

  it("a later write replaces the context with a new 24 h window, never extends the old one", () => {
    const { cookies, store } = jar();
    writeVerifyContext(cookies, VERIFY_KEY, EMAIL, NOW);
    writeVerifyContext(cookies, VERIFY_KEY, "other@example.com", NOW + 1000);
    expect(unseal(store.get(VERIFY_COOKIE), VERIFY_KEY, VERIFY_COOKIE)).toEqual({
      v: 1,
      email: "other@example.com",
      createdAt: NOW + 1000,
    });
  });
});

describe("tampered, malformed and unsupported values are rejected and cleared", () => {
  const valid = sealedContext({ v: 1, email: EMAIL, createdAt: NOW });
  const flipped = `${valid.slice(0, -2)}${valid.endsWith("A") ? "B" : "A"}${valid.slice(-1)}`;

  it.each([
    ["a tampered tag", flipped],
    ["a truncated value", valid.slice(0, 20)],
    ["garbage", "v1.AAAA.BBBB"],
    [
      "another key",
      sealedContext({ v: 1, email: EMAIL, createdAt: NOW }, deriveVerifyKey("y".repeat(40))),
    ],
    ["version 2", sealedContext({ v: 2, email: EMAIL, createdAt: NOW })],
    ["no version", sealedContext({ email: EMAIL, createdAt: NOW })],
    [
      "an extra token field",
      sealedContext({ v: 1, email: EMAIL, createdAt: NOW, accessToken: "a" }),
    ],
    ["an extra code field", sealedContext({ v: 1, email: EMAIL, createdAt: NOW, otp: "123456" })],
    ["a non-string email", sealedContext({ v: 1, email: 7, createdAt: NOW })],
    ["an unusable email", sealedContext({ v: 1, email: "nope", createdAt: NOW })],
    ["a string createdAt", sealedContext({ v: 1, email: EMAIL, createdAt: String(NOW) })],
    ["a non-object", sealedContext("mona@example.com")],
    ["an array", sealedContext([1, EMAIL, NOW])],
  ])("%s", (_name, value) => {
    const { cookies, store } = jar(value);
    expect(readVerifyContext(cookies, VERIFY_KEY, NOW + 1000)).toBeNull();
    expect(store.get(VERIFY_COOKIE)).toBe("");
  });

  it("isVerifyContext accepts exactly { v: 1, email, createdAt }", () => {
    expect(isVerifyContext({ v: 1, email: EMAIL, createdAt: NOW })).toBe(true);
    expect(isVerifyContext({ v: 1, email: EMAIL, createdAt: NOW, userId: 7 })).toBe(false);
    expect(isVerifyContext(null)).toBe(false);
  });
});

describe("maskEmail (EV-13)", () => {
  it.each([
    ["mona@example.com", "m•••@example.com"],
    ["mo@example.com", "m•••@example.com"],
    ["m@example.com", "•••@example.com"],
    ["mona.ali+test@example.com", "m•••@example.com"],
    ["منى@example.com", "م•••@example.com"],
    ["ج@example.com", "•••@example.com"],
    ["éclair@example.com", "é•••@example.com"],
    ["éclair@example.com", "é•••@example.com"], // combining mark kept whole
    ["👩‍💻dev@example.com", "👩‍💻•••@example.com"], // ZWJ emoji kept whole
    ["mona@sub.mail.example.co.uk", "m•••@sub.mail.example.co.uk"],
  ])("%s → %s", (email, masked) => {
    expect(maskEmail(email)).toBe(masked);
  });

  it("the mask never reveals the local-part length", () => {
    const short = maskEmail("ab@example.com");
    const long = maskEmail(`a${"b".repeat(60)}@example.com`);
    expect(short).toBe("a•••@example.com");
    expect(long).toBe(short);
  });

  it("never contains the full local part", () => {
    for (const email of ["mona@example.com", "zz@example.com", "abcdef@example.com"]) {
      const local = email.split("@")[0] ?? "";
      expect(maskEmail(email)).not.toContain(local);
    }
  });

  it.each([
    null,
    undefined,
    7,
    "",
    "no-at-sign",
    "a@b@example.com",
    "@example.com",
    "mona@",
    "mona @example.com",
    "mona@exa\nmple.com",
    "mona@exa\u0000mple.com",
    `${"x".repeat(250)}@e.co`,
  ])("unusable %j → null", (value) => {
    expect(maskEmail(value)).toBeNull();
  });
});
