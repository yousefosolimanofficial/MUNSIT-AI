import { describe, expect, it } from "vitest";

import type { CookieOptions } from "./cookies";
import {
  RESET_COOKIE,
  RESET_MAX_AGE_MS,
  clearResetContext,
  deriveResetKey,
  readResetContext,
  writeResetContext,
} from "./reset-context";
import { deriveSessionKey, seal } from "./seal";
import { SESSION_COOKIE } from "./session";
import { VERIFY_COOKIE, deriveVerifyKey, writeVerifyContext } from "./verify-context";

/* Reset context (Phase 21 A3). Values are fixtures. */

const SECRET = "fixture-secret-that-is-at-least-32-bytes-long";
const KEY = deriveResetKey(SECRET);
const NOW = 1_800_000_000_000;
const EMAIL = "fixture@example.test";

function jar() {
  const store = new Map<string, string>();
  const writes: { name: string; value: string; options: CookieOptions }[] = [];
  return {
    store,
    writes,
    jar: {
      get: (name: string) => store.get(name),
      set: (name: string, value: string, options: CookieOptions) => {
        writes.push({ name, value, options });
        store.set(name, value);
      },
    },
  };
}

describe("reset context", () => {
  it("has its own key: never the session or verification key", () => {
    expect(KEY.equals(deriveSessionKey(SECRET))).toBe(false);
    expect(KEY.equals(deriveVerifyKey(SECRET))).toBe(false);
    expect(KEY).toHaveLength(32);
  });

  it("writes a sealed __Host- cookie (HttpOnly, Secure, Lax, path /, 15 min) and reads it back", () => {
    const c = jar();
    expect(writeResetContext(c.jar, KEY, EMAIL, NOW)).toBe(true);
    expect(c.writes).toHaveLength(1);
    const [write] = c.writes;
    expect(write?.name).toBe(RESET_COOKIE);
    expect(RESET_COOKIE.startsWith("__Host-")).toBe(true);
    expect(write?.options).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 15 * 60,
    });
    expect(write?.value).not.toContain(EMAIL);
    expect(readResetContext(c.jar, KEY, NOW + 1000)).toEqual({
      v: 1,
      email: EMAIL,
      createdAt: NOW,
    });
  });

  it("refuses an unusable email and writes nothing", () => {
    const c = jar();
    expect(writeResetContext(c.jar, KEY, "not an email", NOW)).toBe(false);
    expect(c.writes).toEqual([]);
  });

  it("expires at exactly 15 minutes and is cleared; reading never extends it", () => {
    const c = jar();
    writeResetContext(c.jar, KEY, EMAIL, NOW);
    c.writes.length = 0;
    expect(readResetContext(c.jar, KEY, NOW + RESET_MAX_AGE_MS - 1)).not.toBeNull();
    expect(c.writes).toEqual([]);
    expect(readResetContext(c.jar, KEY, NOW + RESET_MAX_AGE_MS)).toBeNull();
    expect(c.store.get(RESET_COOKIE)).toBe("");
  });

  it.each([
    ["tampered", () => "v1.AAAA.BBBB"],
    [
      "sealed with the session key",
      () => seal({ v: 1, email: EMAIL, createdAt: NOW }, deriveSessionKey(SECRET), RESET_COOKIE),
    ],
    [
      "sealed for another cookie name",
      () => seal({ v: 1, email: EMAIL, createdAt: NOW }, KEY, SESSION_COOKIE),
    ],
    [
      "with an extra key",
      () => seal({ v: 1, email: EMAIL, createdAt: NOW, otp: "123456" }, KEY, RESET_COOKIE),
    ],
    [
      "from the future",
      () => seal({ v: 1, email: EMAIL, createdAt: NOW + 60_000 }, KEY, RESET_COOKIE),
    ],
  ])("a %s value is treated as absent and cleared", (_name, value) => {
    const c = jar();
    c.store.set(RESET_COOKIE, value());
    expect(readResetContext(c.jar, KEY, NOW)).toBeNull();
    expect(c.store.get(RESET_COOKIE)).toBe("");
  });

  it("a verification context never opens as a reset context", () => {
    const c = jar();
    writeVerifyContext(c.jar, deriveVerifyKey(SECRET), EMAIL, NOW);
    c.store.set(RESET_COOKIE, c.store.get(VERIFY_COOKIE) ?? "");
    expect(readResetContext(c.jar, KEY, NOW)).toBeNull();
  });

  it("clears with the same attributes (so the browser accepts the __Host- deletion)", () => {
    const c = jar();
    clearResetContext(c.jar);
    expect(c.writes).toEqual([
      {
        name: RESET_COOKIE,
        value: "",
        options: { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 },
      },
    ]);
  });
});
