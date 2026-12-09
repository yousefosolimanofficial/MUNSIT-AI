import { describe, expect, it, vi } from "vitest";

import {
  createBffAuthAdapter,
  getSessionView,
  resendVerification,
  signOut,
  verifyEmail,
} from "./bff";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function adapterWith(response: Response | Error) {
  const fetchMock = vi.fn(() =>
    response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
  );
  return { fetchMock, adapter: createBffAuthAdapter(fetchMock as unknown as typeof fetch) };
}

describe("BFF auth adapter (browser)", () => {
  it("signIn: same-origin JSON POST to /api/auth/login; ok → ok", async () => {
    const { adapter, fetchMock } = adapterWith(json(200, { ok: true }));
    await expect(adapter.signIn({ email: "a@b.test", password: "Fixture1a" })).resolves.toEqual({
      ok: true,
    });
    const [path, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(path).toBe("/api/auth/login");
    expect(init).toMatchObject({
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
    });
    expect(JSON.parse(String(init.body))).toEqual({ email: "a@b.test", password: "Fixture1a" });
  });

  it("register: posts name, email, password to /api/auth/register", async () => {
    const { adapter, fetchMock } = adapterWith(json(200, { ok: true }));
    await adapter.register({ name: "A B", email: "a@b.test", password: "Fixture1a" });
    const [path, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(path).toBe("/api/auth/register");
    expect(JSON.parse(String(init.body))).toEqual({
      name: "A B",
      email: "a@b.test",
      password: "Fixture1a",
    });
  });

  it("passes through known failures", async () => {
    const { adapter } = adapterWith(
      json(200, { ok: false, failure: "invalid-credentials", reason: "invalid-credentials" }),
    );
    await expect(adapter.signIn({ email: "a@b.test", password: "x" })).resolves.toEqual({
      ok: false,
      failure: "invalid-credentials",
    });
  });

  it.each([
    ["a disabled BFF (404)", json(404, {})],
    ["a 500", json(500, { ok: true })],
    ["an unknown failure", json(200, { ok: false, failure: "hacked" })],
    ["a non-object body", json(200, "ok")],
    ["a network error", new TypeError("offline")],
  ])("fails closed on %s", async (_name, response) => {
    const { adapter } = adapterWith(response);
    await expect(adapter.signIn({ email: "a@b.test", password: "x" })).resolves.toEqual({
      ok: false,
      failure: "unavailable",
    });
  });

  it("requestPasswordReset: posts only the email to /api/auth/forgot-password (A3)", async () => {
    const { adapter, fetchMock } = adapterWith(json(200, { ok: true }));
    await expect(adapter.requestPasswordReset({ email: "a@b.test" })).resolves.toEqual({
      ok: true,
    });
    const [path, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(path).toBe("/api/auth/forgot-password");
    expect(init).toMatchObject({ method: "POST", credentials: "same-origin", redirect: "error" });
    expect(JSON.parse(String(init.body))).toEqual({ email: "a@b.test" });
  });

  it("resetPassword: posts the code as a string (leading zero kept) and the password only", async () => {
    const { adapter, fetchMock } = adapterWith(json(200, { ok: true }));
    await expect(adapter.resetPassword({ otp: "004219", password: "Fixture1a" })).resolves.toEqual({
      ok: true,
    });
    const [path, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(path).toBe("/api/auth/reset-password");
    expect(String(init.body)).toBe('{"otp":"004219","password":"Fixture1a"}');
  });

  it.each(["rate-limited", "invalid-code", "password-rejected", "no-context"])(
    "passes through the A3 failure %s",
    async (failure) => {
      const { adapter } = adapterWith(json(200, { ok: false, failure, reason: "x" }));
      await expect(
        adapter.resetPassword({ otp: "123456", password: "Fixture1a" }),
      ).resolves.toEqual({ ok: false, failure });
    },
  );

  it.each(["invalid-link", "expired-link"])(
    "the legacy link failure %s fails closed (the BFF never sends it)",
    async (failure) => {
      const { adapter } = adapterWith(json(200, { ok: false, failure }));
      await expect(
        adapter.resetPassword({ otp: "123456", password: "Fixture1a" }),
      ).resolves.toEqual({ ok: false, failure: "unavailable" });
    },
  );
});

describe("signOut (browser)", () => {
  it("same-origin JSON POST to /api/auth/logout; no token or credentials in the request", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(json(200, { ok: true })));
    await expect(signOut(fetchMock as unknown as typeof fetch)).resolves.toBe(true);
    const [path, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(path).toBe("/api/auth/logout");
    expect(init).toMatchObject({
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      body: "{}",
    });
    expect(init.headers).toEqual({
      "Content-Type": "application/json",
      Accept: "application/json",
    });
  });

  it.each([
    ["an unreachable BFF (network error)", new TypeError("offline")],
    ["a server error", json(500, {})],
    ["a disabled BFF (404)", json(404, {})],
    ["a rejection that keeps the cookie (403)", json(403, { ok: false, failure: "rejected" })],
    ["a 200 that does not confirm", json(200, { ok: false, failure: "unavailable" })],
    ["a 200 with an unrecognised body", new Response("<html>", { status: 200 })],
  ])("is not a sign-out on %s (false, never throws)", async (_name, response) => {
    const fetchMock = vi.fn(() =>
      response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
    );
    await expect(signOut(fetchMock as unknown as typeof fetch)).resolves.toBe(false);
  });
});

describe("getSessionView (browser, display only)", () => {
  it("same-origin GET /api/auth/session; returns the validated view", async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve(json(200, { authenticated: true, role: "student", name: "Mona Ali" })),
    );
    await expect(getSessionView(fetchMock as unknown as typeof fetch)).resolves.toEqual({
      authenticated: true,
      role: "student",
      name: "Mona Ali",
    });
    const [path, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(path).toBe("/api/auth/session");
    expect(init).toMatchObject({
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
    });
    expect(init.body).toBeUndefined();
  });

  it.each([
    ["a network error", new TypeError("offline")],
    ["a disabled BFF (404)", json(404, {})],
    ["a server error", json(500, {})],
    ["a missing flag", json(200, { role: "student", name: "x" })],
    ["an unknown role", json(200, { authenticated: true, role: "root", name: "x" })],
    ["a non-string name", json(200, { authenticated: true, role: "student", name: 7 })],
    ["a non-JSON body", new Response("<html>", { status: 200 })],
  ])("fails closed to null on %s", async (_name, response) => {
    const fetchMock = vi.fn(() =>
      response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
    );
    await expect(getSessionView(fetchMock as unknown as typeof fetch)).resolves.toBeNull();
  });
});

describe("getSessionView on the server (P09-R1)", () => {
  it("never shares a request when there is no window (no cross-request data)", async () => {
    expect(typeof window).toBe("undefined");
    const fetchMock = vi.fn(() =>
      Promise.resolve(json(200, { authenticated: true, role: "student", name: "Mona Ali" })),
    );
    const doFetch = fetchMock as unknown as typeof fetch;
    await Promise.all([getSessionView(doFetch), getSessionView(doFetch)]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("resendVerification (browser, Phase 21 A2)", () => {
  const respond = (status: number, body: unknown) =>
    vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status })));

  it("POSTs {} same-origin with no-store; never sends an email", async () => {
    const fetchMock = respond(200, { ok: true });
    expect(await resendVerification(fetchMock as unknown as typeof fetch)).toBe("resent");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/auth/resend-verification");
    expect(init).toMatchObject({
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      body: "{}",
    });
  });

  it.each([
    [200, { ok: false, failure: "rejected", reason: "rate-limited" }, "rate-limited"],
    [200, { ok: false, failure: "rejected", reason: "no-context" }, "no-context"],
    [200, { ok: false, failure: "unavailable", reason: "unavailable" }, "unavailable"],
    [200, "nonsense", "unavailable"],
    [404, { ok: true }, "unavailable"],
    [403, { ok: false }, "unavailable"],
  ] as const)("%i %j → %s", async (status, body, outcome) => {
    expect(await resendVerification(respond(status, body) as unknown as typeof fetch)).toBe(
      outcome,
    );
  });

  it("a network error → unavailable (never throws)", async () => {
    const fetchMock = vi.fn(() => Promise.reject(new TypeError("offline")));
    expect(await resendVerification(fetchMock as unknown as typeof fetch)).toBe("unavailable");
  });
});

describe("verifyEmail (browser, Phase 21 A1)", () => {
  const call = async (response: Response | Error, otp = "012345") => {
    const fetchMock = vi.fn(() =>
      response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
    );
    const outcome = await verifyEmail(otp, fetchMock as unknown as typeof fetch);
    return { outcome, fetchMock };
  };

  it("same-origin JSON POST of { otp } only, as a string with leading zeroes", async () => {
    const { outcome, fetchMock } = await call(json(200, { ok: true }), "000123");
    expect(outcome).toBe("verified");
    const [path, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(path).toBe("/api/auth/verify-email");
    expect(init).toMatchObject({
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
    });
    expect(String(init.body)).toBe('{"otp":"000123"}');
  });

  it.each([
    ["otp-rejected", "invalid-code"],
    ["otp-invalid", "invalid-code"],
    ["otp-expired", "invalid-code"],
    ["otp-not-requested", "invalid-code"],
    ["rate-limited", "rate-limited"],
    ["no-context", "no-context"],
    ["unavailable", "unavailable"],
    ["something-new", "unavailable"],
  ])("reason %s → %s", async (reason, expected) => {
    const failure = reason === "unavailable" ? "unavailable" : "rejected";
    const { outcome } = await call(json(200, { ok: false, failure, reason }));
    expect(outcome).toBe(expected);
  });

  it("400 invalid-input → invalid-code", async () => {
    const { outcome } = await call(
      json(400, { ok: false, failure: "rejected", reason: "invalid-input" }),
    );
    expect(outcome).toBe("invalid-code");
  });

  it.each([
    ["404 (BFF disabled)", new Response(null, { status: 404 })],
    [
      "403 (CSRF rejected)",
      json(403, { ok: false, failure: "rejected", reason: "invalid-request" }),
    ],
    ["500", json(500, { ok: true })],
    ["non-JSON 200", new Response("<html>", { status: 200 })],
    ["200 with an unexpected body", json(200, { ok: "yes" })],
    ["network error", new TypeError("failed")],
  ])("%s → unavailable, never verified", async (_name, response) => {
    const { outcome } = await call(response);
    expect(outcome).toBe("unavailable");
  });
});
