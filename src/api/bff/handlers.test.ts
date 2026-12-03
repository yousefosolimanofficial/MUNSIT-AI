import { describe, expect, it, vi } from "vitest";

import type { BackendClient } from "../backend/client";
import { BackendError } from "../backend/client";
import {
  handleLogin,
  handleLogout,
  handleRegister,
  handleSession,
  isSameOriginJsonPost,
  type BffDeps,
  type CookieOptions,
} from "./handlers";
import { deriveSessionKey, seal, unseal } from "./seal";
import { SESSION_COOKIE, createSession, type SessionData } from "./session";

/*
 * BFF handlers with a contract-backed fake backend client (Auth v1, `abb0713`). No network, no
 * Next.js. Values are fixtures.
 */

const ORIGIN = "http://localhost:3000";
const KEY = deriveSessionKey("fixture-secret-that-is-at-least-32-bytes-long");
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
  const writes: { value: string; options: CookieOptions }[] = [];
  return {
    store,
    writes,
    jar: {
      get: (name: string) => store.get(name),
      set: (name: string, value: string, options: CookieOptions) => {
        writes.push({ value, options });
        store.set(name, value);
      },
    },
  };
}

function deps(client: BackendClient, cookies = jar(), now = NOW): BffDeps {
  return { client, cookies: cookies.jar, key: KEY, publicOrigin: ORIGIN, now: () => now };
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
    const write = cookies.writes.at(-1);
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
    [new BackendError("forbidden", 403, "FORBIDDEN"), "rejected", "email-not-verified"],
    [new BackendError("validation", 422, "VALIDATION_ERROR"), "rejected", "invalid-input"],
    [new BackendError("rate-limited", 429, "RATE_LIMIT_EXCEEDED"), "rejected", "rate-limited"],
    [new BackendError("server", 500, "INTERNAL_SERVER_ERROR"), "unavailable", "unavailable"],
    [new BackendError("timeout", null), "unavailable", "unavailable"],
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
    expect(cookies.writes).toEqual([]);
  });

  it.each([
    [new BackendError("bad-request", 400, "BAD_REQUEST"), "rejected", "email-exists"],
    [new BackendError("conflict", 409, "CONFLICT"), "rejected", "email-unverified"],
    [new BackendError("validation", 422, "VALIDATION_ERROR"), "rejected", "invalid-input"],
    [new BackendError("rate-limited", 429, "RATE_LIMIT_EXCEEDED"), "rejected", "rate-limited"],
    [new BackendError("server", 500, "INTERNAL_SERVER_ERROR"), "unavailable", "unavailable"],
  ])("maps %s → %s / %s", async (error, failure, reason) => {
    const client = fakeClient({ register: vi.fn(() => Promise.reject(error)) });
    const response = await handleRegister(post("/api/auth/register", BODY), deps(client));
    expect(await response.json()).toEqual({ ok: false, failure, reason });
  });
});

describe("POST /api/auth/logout", () => {
  it("revokes the access token and clears the cookie with the same attributes", async () => {
    const client = fakeClient();
    const cookies = jar(sealed(createSession(TOKEN, USER, NOW)));
    const response = await handleLogout(post("/api/auth/logout", {}), deps(client, cookies));
    expect(await response.json()).toEqual({ ok: true });
    expect(client.logout).toHaveBeenCalledWith(TOKEN.access_token);
    expect(cookies.writes.at(-1)).toEqual({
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
