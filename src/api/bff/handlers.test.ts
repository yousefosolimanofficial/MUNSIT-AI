import { describe, expect, it, vi } from "vitest";

import type { BackendClient } from "../backend/client";
import { BackendError } from "../backend/client";
import {
  handleForgotPassword,
  handleLogin,
  handleLogout,
  handleRegister,
  handleResetPassword,
  handleSession,
  handleResendVerification,
  handleVerifyEmail,
  isSameOriginJsonPost,
  type BffDeps,
  type CookieOptions,
} from "./handlers";
import { deriveSessionKey, seal, unseal } from "./seal";
import { SESSION_COOKIE, createSession, type SessionData } from "./session";
import { RESET_COOKIE, RESET_MAX_AGE_MS, deriveResetKey, writeResetContext } from "./reset-context";
import {
  VERIFY_COOKIE,
  VERIFY_MAX_AGE_MS,
  deriveVerifyKey,
  writeVerifyContext,
} from "./verify-context";

/*
 * BFF handlers with a contract-backed fake backend client (Auth v1, `abb0713`). No network, no
 * Next.js. Values are fixtures.
 */

const ORIGIN = "http://localhost:3000";
const KEY = deriveSessionKey("fixture-secret-that-is-at-least-32-bytes-long");
const VERIFY_KEY = deriveVerifyKey("fixture-secret-that-is-at-least-32-bytes-long");
const RESET_KEY = deriveResetKey("fixture-secret-that-is-at-least-32-bytes-long");
const NOW = 1_800_000_000_000;
const TOKEN = {
  access_token: "fixture.access.1",
  refresh_token: "fixture.refresh.1",
  token_type: "bearer",
  expires_in: 1800,
  role: "student",
};
const USER = {
  id: 7,
  full_name: "Fixture",
  email: "fixture@example.test",
  is_verified: true,
  role: "student",
};

function fakeClient(overrides: Partial<BackendClient> = {}): BackendClient {
  const unexpected = () => Promise.reject(new Error("not expected in this test"));
  return {
    register: vi.fn(() => Promise.resolve({ message: "m", email: USER.email })),
    verifyEmail: vi.fn(unexpected),
    resendVerification: vi.fn(unexpected),
    login: vi.fn(() => Promise.resolve(TOKEN)),
    refresh: vi.fn(() =>
      Promise.resolve({ ...TOKEN, access_token: "fixture.access.2", refresh_token: "r2" }),
    ),
    logout: vi.fn(() => Promise.resolve({ message: "m" })),
    me: vi.fn(() => Promise.resolve(USER)),
    updateMe: vi.fn(unexpected),
    forgotPassword: vi.fn(unexpected),
    resetPassword: vi.fn(unexpected),
    ...overrides,
  };
}

function jar(initial?: string) {
  const store = new Map<string, string>();
  if (initial !== undefined) store.set(SESSION_COOKIE, initial);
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

function deps(client: BackendClient, cookies = jar(), now = NOW): BffDeps {
  return {
    client,
    cookies: cookies.jar,
    key: KEY,
    verifyKey: VERIFY_KEY,
    resetKey: RESET_KEY,
    publicOrigin: ORIGIN,
    now: () => now,
  };
}

function post(path: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(`${ORIGIN}${path}`, {
    method: "POST",
    headers: { Origin: ORIGIN, "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const sealed = (s: SessionData) => seal(s, KEY, SESSION_COOKIE);
const opened = (value: string | undefined) => unseal(value, KEY, SESSION_COOKIE) as SessionData;
const LOGIN = { email: USER.email, password: "Fixture1a" };

describe("CSRF and Origin validation", () => {
  it.each([
    ["no Origin", { Origin: "" }],
    ["another Origin", { Origin: "https://evil.example" }],
    ["cross-site fetch metadata", { "Sec-Fetch-Site": "cross-site" }],
    ["a form content type", { "Content-Type": "application/x-www-form-urlencoded" }],
    ["text/plain", { "Content-Type": "text/plain" }],
  ])("rejects %s with 403 and calls nothing", async (_name, headers) => {
    const client = fakeClient();
    const request = new Request(`${ORIGIN}/api/auth/login`, {
      method: "POST",
      headers: { Origin: ORIGIN, "Content-Type": "application/json", ...headers },
      body: JSON.stringify(LOGIN),
    });
    if ((headers as Record<string, string>).Origin === "") request.headers.delete("origin");
    const response = await handleLogin(request, deps(client));
    expect(response.status).toBe(403);
    expect(client.login).not.toHaveBeenCalled();
  });

  it("accepts a same-origin JSON POST (charset allowed)", () => {
    const request = post("/x", {}, { "Content-Type": "application/json; charset=utf-8" });
    expect(isSameOriginJsonPost(request, ORIGIN)).toBe(true);
  });
});

describe("POST /api/auth/login", () => {
  it("logs in: login → me → sealed HttpOnly Secure Lax cookie; no token in the response", async () => {
    const client = fakeClient();
    const cookies = jar();
    const response = await handleLogin(post("/api/auth/login", LOGIN), deps(client, cookies));
    const text = await response.text();
    expect(response.status).toBe(200);
    expect(JSON.parse(text)).toEqual({ ok: true });
    expect(text).not.toContain("fixture.access");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(client.login).toHaveBeenCalledWith({ username: USER.email, password: "Fixture1a" });
    expect(client.me).toHaveBeenCalledWith(TOKEN.access_token);
    const write = cookies.writes.find((w) => w.name === SESSION_COOKIE);
    expect(write?.options).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    expect(write?.value).not.toContain("fixture");
    expect(opened(write?.value)).toMatchObject({
      accessToken: TOKEN.access_token,
      refreshToken: TOKEN.refresh_token,
      userId: 7,
      role: "student",
    });
  });

  it("replaces an existing session cookie (no fixation)", async () => {
    const old = sealed(createSession({ ...TOKEN, access_token: "old" }, USER, NOW));
    const cookies = jar(old);
    await handleLogin(post("/api/auth/login", LOGIN), deps(fakeClient(), cookies));
    expect(opened(cookies.store.get(SESSION_COOKIE)).accessToken).toBe(TOKEN.access_token);
  });

  it.each([
    [
      new BackendError("unauthorized", 401, "UNAUTHORIZED"),
      "invalid-credentials",
      "invalid-credentials",
    ],
    [new BackendError("validation", 422, "VALIDATION_ERROR"), "rejected", "invalid-input"],
    [new BackendError("rate-limited", 429, "RATE_LIMIT_EXCEEDED"), "rejected", "rate-limited"],
    [new BackendError("server", 500, "INTERNAL_SERVER_ERROR"), "unavailable", "unavailable"],
    [new BackendError("timeout", null), "unavailable", "unavailable"],
    // A 403 with a code that does not mean "not verified" is not treated as unverified.
    [new BackendError("forbidden", 403, "RATE_LIMIT_EXCEEDED"), "unavailable", "unavailable"],
    [new Error("boom"), "unavailable", "unavailable"],
  ])("maps %s → %s / %s and writes no cookie", async (error, failure, reason) => {
    const cookies = jar();
    const client = fakeClient({ login: vi.fn(() => Promise.reject(error)) });
    const response = await handleLogin(post("/api/auth/login", LOGIN), deps(client, cookies));
    expect(await response.json()).toEqual({ ok: false, failure, reason });
    expect(cookies.writes).toEqual([]);
  });

  it("rejects malformed input before calling the backend", async () => {
    const client = fakeClient();
    for (const body of [{ email: "nope", password: "x" }, { email: USER.email }, "not json"]) {
      const response = await handleLogin(post("/api/auth/login", body), deps(client));
      expect(response.status).toBe(400);
    }
    expect(client.login).not.toHaveBeenCalled();
  });

  it("rejects an oversized body", async () => {
    const client = fakeClient();
    const big = { ...LOGIN, pad: "x".repeat(5000) };
    expect((await handleLogin(post("/api/auth/login", big), deps(client))).status).toBe(400);
    expect(client.login).not.toHaveBeenCalled();
  });
});

describe("POST /api/auth/login — email not verified (A1, EV-8)", () => {
  it.each([
    ["FORBIDDEN (today)", "FORBIDDEN"],
    ["EMAIL_NOT_VERIFIED (planned)", "EMAIL_NOT_VERIFIED"],
    ["no recognised code", null],
  ] as const)(
    "403 %s → email-not-verified, verification context set, no session",
    async (_n, code) => {
      const cookies = jar();
      const client = fakeClient({
        login: vi.fn(() => Promise.reject(new BackendError("forbidden", 403, code))),
      });
      const response = await handleLogin(post("/api/auth/login", LOGIN), deps(client, cookies));
      const text = await response.text();
      expect(JSON.parse(text)).toEqual({
        ok: false,
        failure: "email-not-verified",
        reason: "email-not-verified",
      });
      expect(text).not.toContain(USER.email);
      expect(cookies.writes.map((w) => w.name)).toEqual([VERIFY_COOKIE]);
      expect(cookies.store.has(SESSION_COOKIE)).toBe(false);
      expect(unseal(cookies.store.get(VERIFY_COOKIE), VERIFY_KEY, VERIFY_COOKIE)).toEqual({
        v: 1,
        email: USER.email,
        createdAt: NOW,
      });
      expect(client.me).not.toHaveBeenCalled();
    },
  );

  it("a successful login clears any verification context", async () => {
    const cookies = jar();
    writeVerifyContext(cookies.jar, VERIFY_KEY, USER.email, NOW);
    await handleLogin(post("/api/auth/login", LOGIN), deps(fakeClient(), cookies));
    expect(cookies.store.get(VERIFY_COOKIE)).toBe("");
    expect(cookies.writes.at(-1)?.options.maxAge).toBe(0);
  });
});

describe("POST /api/auth/resend-verification (A2)", () => {
  const withContext = (email = USER.email, createdAt = NOW) => {
    const cookies = jar();
    writeVerifyContext(cookies.jar, VERIFY_KEY, email, createdAt);
    cookies.writes.length = 0;
    return cookies;
  };
  const resend = (client: BackendClient, cookies = withContext(), now = NOW, body: unknown = {}) =>
    handleResendVerification(
      post("/api/auth/resend-verification", body),
      deps(client, cookies, now),
    );
  const ok = () => vi.fn(() => Promise.resolve({ message: "Code 123456 sent to you" }));

  it("200 → ok; only the context email is used; the context is neither rewritten nor extended", async () => {
    const client = fakeClient({ resendVerification: ok() });
    const cookies = withContext();
    const before = cookies.store.get(VERIFY_COOKIE);
    const response = await resend(client, cookies, NOW + 60_000, {
      email: "attacker@example.test",
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const text = await response.text();
    expect(text).toBe(JSON.stringify({ ok: true }));
    expect(text).not.toContain("123456");
    expect(text).not.toContain(USER.email);
    expect(client.resendVerification).toHaveBeenCalledWith({ email: USER.email });
    expect(cookies.writes).toEqual([]);
    expect(cookies.store.get(VERIFY_COOKIE)).toBe(before);
  });

  it("known and unknown accounts (both backend 200) give byte-identical public responses", async () => {
    const outputs: string[] = [];
    for (const email of [USER.email, "unknown@example.test"]) {
      const response = await resend(fakeClient({ resendVerification: ok() }), withContext(email));
      outputs.push(JSON.stringify([response.status, await response.text()]));
    }
    expect(outputs[1]).toBe(outputs[0]);
  });

  it.each([
    ["no cookie", () => jar()],
    ["an expired context", () => withContext(USER.email, NOW - VERIFY_MAX_AGE_MS - 1)],
    [
      "a tampered context",
      () => {
        const cookies = jar();
        cookies.store.set(VERIFY_COOKIE, "tampered");
        return cookies;
      },
    ],
  ])("%s → no-context, no backend call", async (_name, make) => {
    const client = fakeClient();
    const response = await resend(client, make());
    expect(await response.json()).toEqual({ ok: false, failure: "rejected", reason: "no-context" });
    expect(client.resendVerification).not.toHaveBeenCalled();
  });

  it.each([
    [
      "429 OTP_COOLDOWN",
      new BackendError("rate-limited", 429, "OTP_COOLDOWN"),
      "rejected",
      "rate-limited",
    ],
    [
      "429 RATE_LIMIT_EXCEEDED",
      new BackendError("rate-limited", 429, "RATE_LIMIT_EXCEEDED"),
      "rejected",
      "rate-limited",
    ],
    ["400", new BackendError("bad-request", 400, "BAD_REQUEST"), "unavailable", "unavailable"],
    ["401", new BackendError("unauthorized", 401, "UNAUTHORIZED"), "unavailable", "unavailable"],
    ["500", new BackendError("server", 500, "INTERNAL_SERVER_ERROR"), "unavailable", "unavailable"],
    ["a network error", new BackendError("network", null), "unavailable", "unavailable"],
    ["an unexpected body", new BackendError("unexpected", 200), "unavailable", "unavailable"],
  ])(
    "%s → %s / %s; context kept; no Retry-After or backend text",
    async (_name, error, failure, reason) => {
      const cookies = withContext();
      const client = fakeClient({ resendVerification: vi.fn(() => Promise.reject(error)) });
      const response = await resend(client, cookies);
      expect(response.status).toBe(200);
      expect(response.headers.get("retry-after")).toBeNull();
      expect(await response.text()).toBe(JSON.stringify({ ok: false, failure, reason }));
      expect(cookies.writes).toEqual([]);
    },
  );

  it("rejects cross-origin requests and non-object bodies before any backend call", async () => {
    const client = fakeClient({ resendVerification: ok() });
    const cross = post("/api/auth/resend-verification", {}, { Origin: "https://evil.example" });
    expect((await handleResendVerification(cross, deps(client, withContext()))).status).toBe(403);
    for (const body of ["not json", [], "x".repeat(5000)]) {
      expect((await resend(client, withContext(), NOW, body)).status).toBe(400);
    }
    expect(client.resendVerification).not.toHaveBeenCalled();
  });

  it("logs nothing", async () => {
    const spies = [vi.spyOn(console, "log"), vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
    await resend(fakeClient({ resendVerification: ok() }));
    await resend(fakeClient({ resendVerification: vi.fn(() => Promise.reject(new Error("x"))) }));
    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
      spy.mockRestore();
    }
  });
});

describe("POST /api/auth/verify-email (A1)", () => {
  const withContext = (email = USER.email, createdAt = NOW) => {
    const cookies = jar();
    writeVerifyContext(cookies.jar, VERIFY_KEY, email, createdAt);
    cookies.writes.length = 0;
    return cookies;
  };
  const verify = (body: unknown, client: BackendClient, cookies = withContext(), now = NOW) =>
    handleVerifyEmail(post("/api/auth/verify-email", body), deps(client, cookies, now));

  it("200 → ok; the email comes from the cookie; context cleared; no session written", async () => {
    const client = fakeClient({ verifyEmail: vi.fn(() => Promise.resolve({ message: "m" })) });
    const cookies = withContext();
    const response = await verify({ otp: "123456" }, client, cookies);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ ok: true });
    expect(client.verifyEmail).toHaveBeenCalledWith({ email: USER.email, otp: "123456" });
    expect(cookies.writes).toEqual([
      expect.objectContaining({
        name: VERIFY_COOKIE,
        value: "",
        options: expect.objectContaining({ maxAge: 0 }),
      }),
    ]);
    expect(cookies.store.has(SESSION_COOKIE)).toBe(false);
  });

  it("keeps leading zeroes: the code is sent as the same string", async () => {
    const client = fakeClient({ verifyEmail: vi.fn(() => Promise.resolve({ message: "m" })) });
    await verify({ otp: "000123" }, client);
    expect(client.verifyEmail).toHaveBeenCalledWith({ email: USER.email, otp: "000123" });
  });

  it("ignores any email in the request body (only the sealed context counts)", async () => {
    const client = fakeClient({ verifyEmail: vi.fn(() => Promise.resolve({ message: "m" })) });
    const response = await verify({ otp: "123456", email: "other@example.test" }, client);
    expect(await response.json()).toEqual({ ok: true });
    expect(client.verifyEmail).toHaveBeenCalledWith({ email: USER.email, otp: "123456" });
  });

  it.each([
    ["5 digits", { otp: "12345" }],
    ["7 digits", { otp: "1234567" }],
    ["letters", { otp: "12a456" }],
    ["Arabic-Indic digits", { otp: "١٢٣٤٥٦" }],
    ["a number, not a string", { otp: 123456 }],
    ["spaces", { otp: " 12345" }],
    ["missing", {}],
    ["not JSON", "otp=123456"],
  ])("rejects %s with 400 before calling the backend", async (_name, body) => {
    const client = fakeClient();
    const response = await verify(body, client);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      ok: false,
      failure: "rejected",
      reason: "invalid-input",
    });
    expect(client.verifyEmail).not.toHaveBeenCalled();
  });

  it("rejects a cross-origin request with 403", async () => {
    const client = fakeClient();
    const request = post(
      "/api/auth/verify-email",
      { otp: "123456" },
      { Origin: "https://evil.example" },
    );
    const response = await handleVerifyEmail(request, deps(client, withContext()));
    expect(response.status).toBe(403);
    expect(client.verifyEmail).not.toHaveBeenCalled();
  });

  it("rejects an oversized body with 400", async () => {
    const client = fakeClient();
    const response = await verify({ otp: "123456", pad: "x".repeat(5000) }, client);
    expect(response.status).toBe(400);
    expect(client.verifyEmail).not.toHaveBeenCalled();
  });

  it("no context, an expired context or a tampered one → no-context; nothing sent", async () => {
    const client = fakeClient();
    expect(await (await verify({ otp: "123456" }, client, jar())).json()).toEqual({
      ok: false,
      failure: "rejected",
      reason: "no-context",
    });

    const expired = withContext(USER.email, NOW - 24 * 60 * 60 * 1000);
    expect((await (await verify({ otp: "123456" }, client, expired)).json()).reason).toBe(
      "no-context",
    );
    expect(expired.store.get(VERIFY_COOKIE)).toBe("");

    const tampered = jar();
    tampered.store.set(VERIFY_COOKIE, sealed(createSession(TOKEN, USER, NOW)));
    expect((await (await verify({ otp: "123456" }, client, tampered)).json()).reason).toBe(
      "no-context",
    );
    expect(client.verifyEmail).not.toHaveBeenCalled();
  });

  it.each([
    // Current behaviour (interim contract)
    [
      "400 BAD_REQUEST (ambiguous today)",
      new BackendError("bad-request", 400, "BAD_REQUEST"),
      "otp-rejected",
    ],
    ["400 without a recognised code", new BackendError("bad-request", 400, null), "otp-rejected"],
    ["404 unknown email (today)", new BackendError("not-found", 404, "NOT_FOUND"), "otp-invalid"],
    ["422 on the code", new BackendError("validation", 422, "VALIDATION_ERROR"), "otp-rejected"],
    [
      "429 after five wrong attempts",
      new BackendError("rate-limited", 429, "RATE_LIMIT_EXCEEDED"),
      "rate-limited",
    ],
    // Planned distinct codes (recognised only when a response carries them)
    ["400 OTP_INVALID", new BackendError("bad-request", 400, "OTP_INVALID"), "otp-invalid"],
    ["400 OTP_EXPIRED", new BackendError("bad-request", 400, "OTP_EXPIRED"), "otp-expired"],
    [
      "400 OTP_NOT_REQUESTED",
      new BackendError("bad-request", 400, "OTP_NOT_REQUESTED"),
      "otp-not-requested",
    ],
    [
      "400 OTP_ATTEMPTS_EXCEEDED",
      new BackendError("bad-request", 400, "OTP_ATTEMPTS_EXCEEDED"),
      "rate-limited",
    ],
    [
      "429 OTP_ATTEMPTS_EXCEEDED",
      new BackendError("rate-limited", 429, "OTP_ATTEMPTS_EXCEEDED"),
      "rate-limited",
    ],
    // Backend v2 documented codes (NOT live-tested)
    ["v2 400 INVALID_OTP", new BackendError("bad-request", 400, "INVALID_OTP"), "otp-invalid"],
    ["v2 429 OTP_COOLDOWN", new BackendError("rate-limited", 429, "OTP_COOLDOWN"), "rate-limited"],
  ] as const)("%s → rejected / %s; the context is kept", async (_name, error, reason) => {
    const client = fakeClient({ verifyEmail: vi.fn(() => Promise.reject(error)) });
    const cookies = withContext();
    const response = await verify({ otp: "123456" }, client, cookies);
    const text = await response.text();
    expect(JSON.parse(text)).toEqual({ ok: false, failure: "rejected", reason });
    expect(text).not.toContain(USER.email);
    expect(cookies.writes).toEqual([]);
  });

  it.each([
    ["401", new BackendError("unauthorized", 401, "UNAUTHORIZED")],
    ["403", new BackendError("forbidden", 403, "FORBIDDEN")],
    ["409", new BackendError("conflict", 409, "CONFLICT")],
    ["500", new BackendError("server", 500, "INTERNAL_SERVER_ERROR")],
    ["timeout", new BackendError("timeout", null)],
    ["unexpected 2xx body", new BackendError("unexpected", 200)],
    ["a thrown non-backend error", new Error("boom")],
  ])("%s → unavailable (never success); the context is kept", async (_name, error) => {
    const client = fakeClient({ verifyEmail: vi.fn(() => Promise.reject(error)) });
    const cookies = withContext();
    const response = await verify({ otp: "123456" }, client, cookies);
    expect(await response.json()).toEqual({
      ok: false,
      failure: "unavailable",
      reason: "unavailable",
    });
    expect(cookies.writes).toEqual([]);
  });

  it("the session cookie is never read or written", async () => {
    const client = fakeClient({ verifyEmail: vi.fn(() => Promise.resolve({ message: "m" })) });
    const cookies = withContext();
    const session = sealed(createSession(TOKEN, USER, NOW));
    cookies.store.set(SESSION_COOKIE, session);
    await verify({ otp: "123456" }, client, cookies);
    expect(cookies.store.get(SESSION_COOKIE)).toBe(session);
    expect(cookies.writes.every((w) => w.name === VERIFY_COOKIE)).toBe(true);
  });
});

describe("request body limit", () => {
  it("stops reading a chunked body past 4 KB, without a Content-Length", async () => {
    const client = fakeClient();
    let pulled = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1;
        if (pulled > 1000) controller.close();
        else controller.enqueue(new Uint8Array(1024).fill(32));
      },
    });
    const request = new Request(`${ORIGIN}/api/auth/login`, {
      method: "POST",
      headers: { Origin: ORIGIN, "Content-Type": "application/json" },
      body: stream,
      duplex: "half",
    } as RequestInit);
    const response = await handleLogin(request, deps(client));
    expect(response.status).toBe(400);
    expect(pulled).toBeLessThan(10);
    expect(client.login).not.toHaveBeenCalled();
  });
});

describe("POST /api/auth/register", () => {
  const BODY = { name: "Fixture User", email: USER.email, password: "Fixture1a" };

  it("registers (maps name → full_name) and never signs in", async () => {
    const client = fakeClient();
    const cookies = jar();
    const response = await handleRegister(post("/api/auth/register", BODY), deps(client, cookies));
    expect(await response.json()).toEqual({ ok: true });
    expect(client.register).toHaveBeenCalledWith({
      full_name: "Fixture User",
      email: USER.email,
      password: "Fixture1a",
    });
    // A1 (EV-7, EV-10): only the verification context is written, never a session.
    expect(cookies.writes.map((w) => w.name)).toEqual([VERIFY_COOKIE]);
    const write = cookies.writes[0];
    expect(write?.options).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 24 * 60 * 60,
    });
    expect(write?.value).not.toContain(USER.email);
    expect(unseal(write?.value, VERIFY_KEY, VERIFY_COOKIE)).toEqual({
      v: 1,
      email: USER.email,
      createdAt: NOW,
    });
  });

  it("stores the email as the backend returned it (normalized), else the submitted one", async () => {
    const cookies = jar();
    const client = fakeClient({
      register: vi.fn(() => Promise.resolve({ message: "m", email: "stored@example.test" })),
    });
    await handleRegister(post("/api/auth/register", BODY), deps(client, cookies));
    expect(unseal(cookies.store.get(VERIFY_COOKIE), VERIFY_KEY, VERIFY_COOKIE)).toMatchObject({
      email: "stored@example.test",
    });

    const fallback = jar();
    const odd = fakeClient({ register: vi.fn(() => Promise.resolve({ message: "m", email: "" })) });
    await handleRegister(post("/api/auth/register", BODY), deps(odd, fallback));
    expect(unseal(fallback.store.get(VERIFY_COOKIE), VERIFY_KEY, VERIFY_COOKIE)).toMatchObject({
      email: USER.email,
    });
  });

  it("writes no cookie when registration fails (409 keeps the Failed state, §3.3)", async () => {
    const cookies = jar();
    const client = fakeClient({
      register: vi.fn(() => Promise.reject(new BackendError("conflict", 409, "CONFLICT"))),
    });
    await handleRegister(post("/api/auth/register", BODY), deps(client, cookies));
    expect(cookies.writes).toEqual([]);
  });

  it.each([
    [new BackendError("bad-request", 400, "BAD_REQUEST"), "rejected", "email-exists"],
    [new BackendError("conflict", 409, "CONFLICT"), "rejected", "email-exists"],
    // Backend v2: 409 EMAIL_EXISTS means any existing account (verified or not).
    [new BackendError("conflict", 409, "EMAIL_EXISTS"), "rejected", "email-exists"],
    [new BackendError("validation", 422, "VALIDATION_ERROR"), "rejected", "invalid-input"],
    [new BackendError("rate-limited", 429, "RATE_LIMIT_EXCEEDED"), "rejected", "rate-limited"],
    [new BackendError("server", 500, "INTERNAL_SERVER_ERROR"), "unavailable", "unavailable"],
  ])("maps %s → %s / %s", async (error, failure, reason) => {
    const client = fakeClient({ register: vi.fn(() => Promise.reject(error)) });
    const response = await handleRegister(post("/api/auth/register", BODY), deps(client));
    expect(await response.json()).toEqual({ ok: false, failure, reason });
  });
});

describe("POST /api/auth/register: duplicate-account privacy", () => {
  const BODY = { name: "Fixture User", email: USER.email, password: "Fixture1a" };
  it("v2 409 EMAIL_EXISTS, v1 400 and v1 bare 409 give byte-identical public responses", async () => {
    const results: { status: number; body: string; cookies: number }[] = [];
    for (const error of [
      new BackendError("conflict", 409, "EMAIL_EXISTS"),
      new BackendError("bad-request", 400, "BAD_REQUEST"),
      new BackendError("conflict", 409, "CONFLICT"),
      new BackendError("conflict", 409, null),
    ]) {
      const cookies = jar();
      const client = fakeClient({ register: vi.fn(() => Promise.reject(error)) });
      const response = await handleRegister(
        post("/api/auth/register", BODY),
        deps(client, cookies),
      );
      results.push({
        status: response.status,
        body: await response.text(),
        cookies: cookies.writes.length,
      });
    }
    expect(new Set(results.map((r) => JSON.stringify(r))).size).toBe(1);
    expect(results[0]?.body).not.toContain("unverified");
  });

  it("validation and rate limits stay distinguishable from a duplicate account", async () => {
    const bodyFor = async (error: BackendError) => {
      const client = fakeClient({ register: vi.fn(() => Promise.reject(error)) });
      return (await handleRegister(post("/api/auth/register", BODY), deps(client))).text();
    };
    const duplicate = await bodyFor(new BackendError("conflict", 409, "EMAIL_EXISTS"));
    expect(await bodyFor(new BackendError("validation", 422, "VALIDATION_ERROR"))).not.toBe(
      duplicate,
    );
    expect(await bodyFor(new BackendError("rate-limited", 429, "RATE_LIMIT_EXCEEDED"))).not.toBe(
      duplicate,
    );
  });
});

describe("POST /api/auth/logout", () => {
  it("revokes the access token and clears the cookie with the same attributes", async () => {
    const client = fakeClient();
    const cookies = jar(sealed(createSession(TOKEN, USER, NOW)));
    const response = await handleLogout(post("/api/auth/logout", {}), deps(client, cookies));
    expect(await response.json()).toEqual({ ok: true });
    // Backend v2 (B-3, documented): the refresh token is sent server-to-server for revocation.
    expect(client.logout).toHaveBeenCalledWith(TOKEN.access_token, TOKEN.refresh_token);
    expect(cookies.writes.at(-1)).toEqual({
      name: SESSION_COOKIE,
      value: "",
      options: { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 },
    });
  });

  it("clears the cookie even when the backend is down", async () => {
    const client = fakeClient({
      logout: vi.fn(() => Promise.reject(new BackendError("network", null))),
    });
    const cookies = jar(sealed(createSession(TOKEN, USER, NOW)));
    await handleLogout(post("/api/auth/logout", {}), deps(client, cookies));
    expect(cookies.store.get(SESSION_COOKIE)).toBe("");
  });

  it("never returns a token to the browser and logs nothing, whatever the backend says", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const err = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      for (const logout of [
        vi.fn(() => Promise.resolve({ message: "m" })),
        vi.fn(() => Promise.reject(new BackendError("unauthorized", 401, "UNAUTHORIZED"))),
        vi.fn(() => Promise.reject(new BackendError("server", 500))),
      ]) {
        const cookies = jar(sealed(createSession(TOKEN, USER, NOW)));
        const response = await handleLogout(
          post("/api/auth/logout", {}),
          deps(fakeClient({ logout }), cookies),
        );
        const text = await response.text();
        expect(text).toBe(JSON.stringify({ ok: true }));
        expect(text).not.toContain(TOKEN.refresh_token);
        expect(response.headers.get("location")).toBeNull();
        expect(cookies.store.get(SESSION_COOKIE)).toBe("");
      }
      expect([...log.mock.calls, ...warn.mock.calls, ...err.mock.calls]).toEqual([]);
    } finally {
      log.mockRestore();
      warn.mockRestore();
      err.mockRestore();
    }
  });

  it("without a session: no backend call, cookie cleared, same response", async () => {
    const client = fakeClient();
    const response = await handleLogout(post("/api/auth/logout", {}), deps(client, jar()));
    expect(await response.json()).toEqual({ ok: true });
    expect(client.logout).not.toHaveBeenCalled();
  });

  it("is protected against cross-site logout", async () => {
    const client = fakeClient();
    const request = post("/api/auth/logout", {}, { Origin: "https://evil.example" });
    expect((await handleLogout(request, deps(client))).status).toBe(403);
    expect(client.logout).not.toHaveBeenCalled();
  });
});

describe("GET /api/auth/session", () => {
  const get = () => new Request(`${ORIGIN}/api/auth/session`);

  it("no cookie → not authenticated, no backend call", async () => {
    const client = fakeClient();
    const response = await handleSession(get(), deps(client));
    expect(await response.json()).toEqual({ authenticated: false, role: null, name: null });
    expect(client.refresh).not.toHaveBeenCalled();
    expect(client.me).not.toHaveBeenCalled();
  });

  it("valid session → { authenticated, role, name } from `me`; no token, email or id", async () => {
    const client = fakeClient();
    const cookies = jar(sealed(createSession(TOKEN, USER, NOW)));
    const response = await handleSession(get(), deps(client, cookies, NOW + 60_000));
    const text = await response.text();
    expect(JSON.parse(text)).toEqual({
      authenticated: true,
      role: "student",
      name: USER.full_name,
    });
    expect(client.me).toHaveBeenCalledWith(TOKEN.access_token);
    expect(text).not.toContain("fixture");
    expect(text).not.toContain(USER.email);
    expect(text).not.toContain('"id"');
  });

  it("`me` rejects the token (401) → signed out and the cookie cleared", async () => {
    const client = fakeClient({
      me: vi.fn(() => Promise.reject(new BackendError("unauthorized", 401, "UNAUTHORIZED"))),
    });
    const cookies = jar(sealed(createSession(TOKEN, USER, NOW)));
    const response = await handleSession(get(), deps(client, cookies, NOW + 60_000));
    expect(await response.json()).toEqual({ authenticated: false, role: null, name: null });
    expect(cookies.store.get(SESSION_COOKIE)).toBe("");
  });

  it("`me` unavailable (outage) → still signed in, no name or role label, cookie kept", async () => {
    const client = fakeClient({
      me: vi.fn(() => Promise.reject(new BackendError("network", null))),
    });
    const cookie = sealed(createSession(TOKEN, USER, NOW));
    const cookies = jar(cookie);
    const response = await handleSession(get(), deps(client, cookies, NOW + 60_000));
    expect(await response.json()).toEqual({ authenticated: true, role: null, name: null });
    expect(cookies.store.get(SESSION_COOKIE)).toBe(cookie);
  });

  it("the role shown is the backend's (`me`), not the sealed one", async () => {
    const client = fakeClient({ me: vi.fn(() => Promise.resolve({ ...USER, role: "admin" })) });
    const cookies = jar(sealed(createSession(TOKEN, USER, NOW)));
    const response = await handleSession(get(), deps(client, cookies, NOW + 60_000));
    expect(await response.json()).toMatchObject({ role: "admin" });
  });

  it("an unknown backend role is not shown (role: null), and the name still is", async () => {
    const client = fakeClient({ me: vi.fn(() => Promise.resolve({ ...USER, role: "superuser" })) });
    const cookies = jar(sealed(createSession(TOKEN, USER, NOW)));
    const response = await handleSession(get(), deps(client, cookies, NOW + 60_000));
    expect(await response.json()).toEqual({
      authenticated: true,
      role: null,
      name: USER.full_name,
    });
  });

  it("access token about to expire → refresh, re-seal, absolute expiry kept", async () => {
    const session = createSession(TOKEN, USER, NOW);
    const cookies = jar(sealed(session));
    const later = session.accessExpiresAt - 10_000;
    const client = fakeClient();
    await handleSession(get(), deps(client, cookies, later));
    expect(client.refresh).toHaveBeenCalledWith(TOKEN.refresh_token);
    const next = opened(cookies.store.get(SESSION_COOKIE));
    expect(next.accessToken).toBe("fixture.access.2");
    expect(next.expiresAt).toBe(session.expiresAt);
  });

  it("documents the strict-rotation risk (ADR-006): two parallel refreshes with one token sign the second out", async () => {
    // Mock of the Backend v2 documented policy: a refresh token works once (rotation, no grace).
    // NOT a production claim: the backend reuse policy is unconfirmed (BACKEND-HANDOFF Q-3).
    const used = new Set<string>();
    const refresh = vi.fn((token: string) => {
      if (used.has(token)) {
        return Promise.reject(new BackendError("unauthorized", 401, "UNAUTHORIZED"));
      }
      used.add(token);
      return Promise.resolve({
        ...TOKEN,
        access_token: "fixture.access.2",
        refresh_token: "fixture.refresh.2",
      });
    });
    const session = createSession(TOKEN, USER, NOW);
    const later = session.accessExpiresAt - 10_000;
    // Two requests from the same browser carry the same cookie before either response lands.
    const first = jar(sealed(session));
    const second = jar(sealed(session));
    const client = fakeClient({ refresh });
    const [a, b] = await Promise.all([
      handleSession(get(), deps(client, first, later)),
      handleSession(get(), deps(client, second, later)),
    ]);
    expect(refresh).toHaveBeenCalledTimes(2);
    expect((await a.json()).authenticated).toBe(true);
    expect((await b.json()).authenticated).toBe(false);
    // The losing response clears the cookie: if it lands last, the browser is signed out.
    expect(second.store.get(SESSION_COOKIE)).toBe("");
  });

  it("refresh rejected (401) → session cleared", async () => {
    const session = createSession(TOKEN, USER, NOW);
    const cookies = jar(sealed(session));
    const client = fakeClient({
      refresh: vi.fn(() => Promise.reject(new BackendError("unauthorized", 401, "UNAUTHORIZED"))),
    });
    const response = await handleSession(get(), deps(client, cookies, session.accessExpiresAt));
    expect(await response.json()).toEqual({ authenticated: false, role: null, name: null });
    expect(cookies.store.get(SESSION_COOKIE)).toBe("");
  });

  it("refresh unavailable, access token already expired → signed out, cookie kept, no `me` (as the guard)", async () => {
    const session = createSession(TOKEN, USER, NOW);
    const cookie = sealed(session);
    const cookies = jar(cookie);
    const client = fakeClient({
      refresh: vi.fn(() => Promise.reject(new BackendError("network", null))),
    });
    const response = await handleSession(get(), deps(client, cookies, session.accessExpiresAt + 1));
    expect(await response.json()).toEqual({ authenticated: false, role: null, name: null });
    expect(client.me).not.toHaveBeenCalled();
    // Not cleared: the refresh token may still work once the backend is back.
    expect(cookies.store.get(SESSION_COOKIE)).toBe(cookie);
  });

  it("refresh unavailable, access token still valid → still signed in until it expires", async () => {
    const session = createSession(TOKEN, USER, NOW);
    const cookies = jar(sealed(session));
    const client = fakeClient({
      refresh: vi.fn(() => Promise.reject(new BackendError("network", null))),
    });
    const response = await handleSession(
      get(),
      deps(client, cookies, session.accessExpiresAt - 5_000),
    );
    expect(await response.json()).toMatchObject({ authenticated: true });
  });

  it("absolute expiry passed → cleared without calling the backend", async () => {
    const session = createSession(TOKEN, USER, NOW);
    const cookies = jar(sealed(session));
    const client = fakeClient();
    const response = await handleSession(get(), deps(client, cookies, session.expiresAt + 1));
    expect(await response.json()).toEqual({ authenticated: false, role: null, name: null });
    expect(client.refresh).not.toHaveBeenCalled();
    expect(client.me).not.toHaveBeenCalled();
  });

  it("tampered cookie → cleared", async () => {
    const cookies = jar("v1.AAAA.BBBB");
    const response = await handleSession(get(), deps(fakeClient(), cookies));
    expect(await response.json()).toEqual({ authenticated: false, role: null, name: null });
    expect(cookies.store.get(SESSION_COOKIE)).toBe("");
  });
});

describe("POST /api/auth/forgot-password (A3)", () => {
  const forgot = (body: unknown, client: BackendClient, cookies = jar(), now = NOW) =>
    handleForgotPassword(post("/api/auth/forgot-password", body), deps(client, cookies, now));

  it("200 and 404 give byte-identical browser responses and both write the reset context", async () => {
    const bodies: string[] = [];
    for (const forgotPassword of [
      vi.fn(() => Promise.resolve({ message: "m" })),
      vi.fn(() => Promise.reject(new BackendError("not-found", 404, "NOT_FOUND"))),
    ]) {
      const client = fakeClient({ forgotPassword });
      const cookies = jar("session-cookie-fixture");
      const response = await forgot({ email: USER.email }, client, cookies);
      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("no-store");
      bodies.push(await response.text());
      expect(forgotPassword).toHaveBeenCalledWith({ email: USER.email });
      expect(cookies.writes.map((w) => w.name)).toEqual([RESET_COOKIE]);
      expect(cookies.writes[0]?.options).toEqual({
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        maxAge: RESET_MAX_AGE_MS / 1000,
      });
      // The context is sealed: the email is not readable in the cookie value.
      expect(cookies.writes[0]?.value).not.toContain(USER.email);
      expect(cookies.store.get(SESSION_COOKIE)).toBe("session-cookie-fixture");
    }
    expect(bodies[0]).toBe('{"ok":true}');
    expect(bodies[1]).toBe(bodies[0]);
  });

  it("429 → rate-limited; the context is not touched", async () => {
    const cookies = jar();
    const client = fakeClient({
      forgotPassword: vi.fn(() => Promise.reject(new BackendError("rate-limited", 429))),
    });
    const response = await forgot({ email: USER.email }, client, cookies);
    expect(await response.json()).toEqual({
      ok: false,
      failure: "rate-limited",
      reason: "rate-limited",
    });
    expect(cookies.writes).toEqual([]);
  });

  it.each([
    ["500", new BackendError("server", 500)],
    ["a timeout", new BackendError("timeout", null)],
    ["an unexpected body", new BackendError("unexpected", 200)],
    ["a 422", new BackendError("validation", 422)],
    ["a non-backend error", new Error("boom")],
  ])("%s → unavailable, no context", async (_name, error) => {
    const cookies = jar();
    const client = fakeClient({ forgotPassword: vi.fn(() => Promise.reject(error)) });
    const response = await forgot({ email: USER.email }, client, cookies);
    expect(await response.json()).toEqual({
      ok: false,
      failure: "unavailable",
      reason: "unavailable",
    });
    expect(cookies.writes).toEqual([]);
  });

  it.each([
    ["an invalid email", { email: "not-an-email" }],
    ["missing", {}],
    ["oversized", { email: USER.email, pad: "x".repeat(5000) }],
    ["not JSON", "email=a@b.test"],
  ])("rejects %s with 400 before calling the backend", async (_name, body) => {
    const client = fakeClient();
    const response = await forgot(body, client);
    expect(response.status).toBe(400);
    expect(client.forgotPassword).not.toHaveBeenCalled();
  });

  it("rejects a cross-origin request with 403", async () => {
    const client = fakeClient();
    const request = post(
      "/api/auth/forgot-password",
      { email: USER.email },
      { Origin: "https://evil.example" },
    );
    const response = await handleForgotPassword(request, deps(client));
    expect(response.status).toBe(403);
    expect(client.forgotPassword).not.toHaveBeenCalled();
  });
});

describe("POST /api/auth/reset-password (A3)", () => {
  const BODY = { otp: "012345", password: "Fixture1a" };
  const withContext = (email = USER.email, createdAt = NOW, session?: string) => {
    const cookies = jar(session);
    writeResetContext(cookies.jar, RESET_KEY, email, createdAt);
    cookies.writes.length = 0;
    return cookies;
  };
  const reset = (body: unknown, client: BackendClient, cookies = withContext(), now = NOW) =>
    handleResetPassword(post("/api/auth/reset-password", body), deps(client, cookies, now));
  const ok = () => vi.fn(() => Promise.resolve({ message: "m" }));

  it("200 → ok; email from the cookie; code kept as a string; context cleared; session untouched", async () => {
    const client = fakeClient({ resetPassword: ok() });
    const cookies = withContext(USER.email, NOW, "session-cookie-fixture");
    const response = await reset({ ...BODY, email: "other@example.test" }, client, cookies);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ ok: true });
    expect(client.resetPassword).toHaveBeenCalledWith({
      email: USER.email,
      otp: "012345",
      new_password: "Fixture1a",
    });
    expect(cookies.writes).toEqual([
      expect.objectContaining({
        name: RESET_COOKIE,
        value: "",
        options: expect.objectContaining({ maxAge: 0 }),
      }),
    ]);
    expect(cookies.store.get(SESSION_COOKIE)).toBe("session-cookie-fixture");
    expect(client.login).not.toHaveBeenCalled();
  });

  it("400 and 404 give byte-identical invalid-code responses; the context stays", async () => {
    const bodies: string[] = [];
    for (const error of [
      new BackendError("bad-request", 400, "BAD_REQUEST"),
      new BackendError("not-found", 404, "NOT_FOUND"),
      // Backend v2 answers an unknown email and a wrong or expired code with 400 INVALID_OTP.
      new BackendError("bad-request", 400, "INVALID_OTP"),
    ]) {
      const cookies = withContext();
      const client = fakeClient({ resetPassword: vi.fn(() => Promise.reject(error)) });
      const response = await reset(BODY, client, cookies);
      expect(response.status).toBe(200);
      bodies.push(await response.text());
      expect(cookies.writes).toEqual([]);
    }
    expect(JSON.parse(bodies[0] ?? "")).toEqual({
      ok: false,
      failure: "invalid-code",
      reason: "otp-rejected",
    });
    expect(bodies[1]).toBe(bodies[0]);
    expect(bodies[2]).toBe(bodies[0]);
  });

  it.each([
    ["429 (attempt limit)", new BackendError("rate-limited", 429), "rate-limited", "rate-limited"],
    [
      "v2 429 OTP_ATTEMPTS_EXCEEDED",
      new BackendError("rate-limited", 429, "OTP_ATTEMPTS_EXCEEDED"),
      "rate-limited",
      "rate-limited",
    ],
    [
      "422 (password policy)",
      new BackendError("validation", 422),
      "password-rejected",
      "password-rejected",
    ],
    ["500", new BackendError("server", 500), "unavailable", "unavailable"],
    ["a network error", new BackendError("network", null), "unavailable", "unavailable"],
    ["an unexpected body", new BackendError("unexpected", 200), "unavailable", "unavailable"],
    ["a 401", new BackendError("unauthorized", 401), "unavailable", "unavailable"],
  ])("%s → %s", async (_name, error, failure, reason) => {
    const client = fakeClient({ resetPassword: vi.fn(() => Promise.reject(error)) });
    const response = await reset(BODY, client);
    expect(await response.json()).toEqual({ ok: false, failure, reason });
  });

  it.each([
    ["5 digits", { ...BODY, otp: "01234" }],
    ["7 digits", { ...BODY, otp: "0123456" }],
    ["letters", { ...BODY, otp: "01a345" }],
    ["Arabic-Indic digits", { ...BODY, otp: "٠١٢٣٤٥" }],
    ["a number, not a string", { ...BODY, otp: 12345 }],
    ["a short password", { ...BODY, password: "Ab1" }],
    ["no password", { otp: "012345" }],
    ["oversized", { ...BODY, pad: "x".repeat(5000) }],
    ["not JSON", "otp=012345"],
  ])("rejects %s with 400 before calling the backend", async (_name, body) => {
    const client = fakeClient();
    const response = await reset(body, client);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      ok: false,
      failure: "rejected",
      reason: "invalid-input",
    });
    expect(client.resetPassword).not.toHaveBeenCalled();
  });

  it("rejects a cross-origin request with 403", async () => {
    const client = fakeClient();
    const request = post("/api/auth/reset-password", BODY, { "Sec-Fetch-Site": "cross-site" });
    const response = await handleResetPassword(request, deps(client, withContext()));
    expect(response.status).toBe(403);
    expect(client.resetPassword).not.toHaveBeenCalled();
  });

  it("missing, expired, tampered or other-key contexts → no-context; nothing sent", async () => {
    const client = fakeClient();
    const expectNoContext = async (cookies: ReturnType<typeof jar>) =>
      expect(await (await reset(BODY, client, cookies)).json()).toEqual({
        ok: false,
        failure: "no-context",
        reason: "no-context",
      });

    await expectNoContext(jar());

    const expired = withContext(USER.email, NOW - RESET_MAX_AGE_MS);
    await expectNoContext(expired);
    expect(expired.store.get(RESET_COOKIE)).toBe("");

    const tampered = jar();
    tampered.store.set(RESET_COOKIE, "v1.AAAA.BBBB");
    await expectNoContext(tampered);

    // A verification context (its own key) never opens as a reset context.
    const verify = jar();
    writeVerifyContext(verify.jar, VERIFY_KEY, USER.email, NOW);
    verify.store.set(RESET_COOKIE, verify.store.get(VERIFY_COOKIE) ?? "");
    await expectNoContext(verify);

    expect(client.resetPassword).not.toHaveBeenCalled();
  });
});
