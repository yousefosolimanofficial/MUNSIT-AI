import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { deriveSessionKey, seal } from "@/api/bff/seal";
import { VERIFY_COOKIE, deriveVerifyKey, writeVerifyContext } from "@/api/bff/verify-context";

/*
 * The Verify Email page's server read of the verification context (Increment C). Only the masked
 * email leaves this function; the BFF flag gates it; anything unreadable is the fallback (`null`).
 */

const store = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: () =>
    Promise.resolve({
      get: (name: string) => {
        const value = store.get(name);
        return value === undefined ? undefined : { name, value };
      },
    }),
}));

const flags = vi.hoisted(() => ({ enabled: true }));
vi.mock("./bff", () => ({ isAuthBffEnabled: () => flags.enabled }));

const SECRET = "fixture-secret-that-is-at-least-32-bytes-long";
const EMAIL = "mona.ali@example.com";

function setCookie(email: string, createdAt = Date.now(), key = deriveVerifyKey(SECRET)) {
  writeVerifyContext(
    { get: () => undefined, set: (name, value) => store.set(name, value) },
    key,
    email,
    createdAt,
  );
}

beforeEach(() => {
  store.clear();
  flags.enabled = true;
  vi.stubEnv("MUNSIT_AUTH_BFF", "enabled");
  vi.stubEnv("MUNSIT_SESSION_SECRET", SECRET);
  vi.stubEnv("MUNSIT_PUBLIC_ORIGIN", "http://localhost:3100");
  vi.stubEnv("NEXT_PUBLIC_APP_ENV", "development");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

async function read() {
  const { readMaskedVerifyEmail } = await import("./verify-context");
  return readMaskedVerifyEmail();
}

describe("readMaskedVerifyEmail", () => {
  it("returns only the masked email (EV-13), never the full address", async () => {
    setCookie(EMAIL);
    const masked = await read();
    expect(masked).toBe("m•••@example.com");
    expect(masked).not.toContain("mona");
  });

  it("BFF disabled → null without reading the cookie", async () => {
    setCookie(EMAIL);
    flags.enabled = false;
    expect(await read()).toBeNull();
  });

  it("no cookie → null (fallback form)", async () => {
    expect(await read()).toBeNull();
  });

  it("expired, tampered or session-keyed cookies → null", async () => {
    setCookie(EMAIL, Date.now() - 25 * 60 * 60 * 1000);
    expect(await read()).toBeNull();

    store.set(VERIFY_COOKIE, "v1.AAAA.BBBB");
    expect(await read()).toBeNull();

    store.set(
      VERIFY_COOKIE,
      seal({ v: 1, email: EMAIL, createdAt: Date.now() }, deriveSessionKey(SECRET), VERIFY_COOKIE),
    );
    expect(await read()).toBeNull();
  });
});
