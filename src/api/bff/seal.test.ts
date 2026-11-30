import { describe, expect, it } from "vitest";

import { deriveSessionKey, seal, unseal } from "./seal";

const KEY = deriveSessionKey("fixture-secret-that-is-at-least-32-bytes-long");
const OTHER = deriveSessionKey("another-fixture-secret-of-32-bytes-or-more!!");
const NAME = "__Host-munsit_session";

describe("session seal (AES-256-GCM)", () => {
  it("round-trips a value", () => {
    const value = { v: 1, role: "student", n: 42 };
    expect(unseal(seal(value, KEY, NAME), KEY, NAME)).toEqual(value);
  });

  it("never contains the plaintext and uses a fresh IV each time", () => {
    const a = seal({ accessToken: "fixture.access.jwt" }, KEY, NAME);
    const b = seal({ accessToken: "fixture.access.jwt" }, KEY, NAME);
    expect(a).not.toContain("fixture");
    expect(a).not.toBe(b);
    expect(a.startsWith("v1.")).toBe(true);
  });

  it("rejects another key, another cookie name, tampering and garbage", () => {
    const token = seal({ ok: true }, KEY, NAME);
    expect(unseal(token, OTHER, NAME)).toBeNull();
    expect(unseal(token, KEY, "other_cookie")).toBeNull();
    const parts = token.split(".");
    const body = Buffer.from(parts[2] ?? "", "base64url");
    body[0] = (body[0] ?? 0) ^ 1;
    expect(unseal(`${parts[0]}.${parts[1]}.${body.toString("base64url")}`, KEY, NAME)).toBeNull();
    expect(unseal(token.replace(/^v1/, "v2"), KEY, NAME)).toBeNull();
    expect(unseal("not-a-session", KEY, NAME)).toBeNull();
    expect(unseal("", KEY, NAME)).toBeNull();
    expect(unseal(undefined, KEY, NAME)).toBeNull();
  });
});
