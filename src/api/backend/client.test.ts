import { afterEach, describe, expect, it, vi } from "vitest";

import { BackendError, createBackendClient } from "./client";

/*
 * Backend Auth v1 client against the source-verified contract (backend commit `abb0713`,
 * docs/api/backend/v1-auth-2026-11-30/CONTRACT.md). Contract-backed mocks only: no network. Values
 * are fixtures, not real users or tokens.
 */

const BASE = "https://backend.example.test/base";
const AUTH = `${BASE}/api/v1/auth`;

function reply(status: number, body: unknown) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function clientWith(impl: (url: URL, init: RequestInit) => Promise<Response> | Response) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) =>
    Promise.resolve(impl(new URL(String(input)), init ?? {})),
  );
  return {
    fetchMock,
    client: createBackendClient({
      baseUrl: BASE,
      timeoutMs: 1000,
      fetch: fetchMock as typeof fetch,
    }),
  };
}

function call(fetchMock: ReturnType<typeof clientWith>["fetchMock"], index = 0) {
  const [url, init] = fetchMock.mock.calls[index] as [URL, RequestInit];
  return { url: String(url), init, headers: init.headers as Record<string, string> };
}

async function failure(promise: Promise<unknown>): Promise<BackendError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof BackendError) return error;
    throw error;
  }
  throw new Error("expected a BackendError");
}

const envelope = (error_code: string) => ({
  success: false,
  error_code,
  message: "رسالة من الخادم",
});

const USER = {
  id: 7,
  full_name: "Fixture User",
  email: "fixture@example.test",
  is_verified: true,
  role: "student",
};
const TOKEN = {
  access_token: "fixture.access.jwt",
  refresh_token: "fixture.refresh.jwt",
  token_type: "bearer",
  expires_in: 1800,
  role: "student",
};
const MESSAGE = { message: "تم" };

afterEach(() => vi.useRealTimers());

describe("createBackendClient · requests", () => {
  it("rejects a non-http base URL", () => {
    expect(() => createBackendClient({ baseUrl: "ftp://x.test" })).toThrow();
  });

  it("register: POST JSON {full_name, email, password} to /api/v1/auth/register; 201", async () => {
    const { client, fetchMock } = clientWith(() =>
      reply(201, { message: "تم", email: USER.email }),
    );
    await expect(
      client.register({ full_name: USER.full_name, email: USER.email, password: "Fixture1a" }),
    ).resolves.toEqual({ message: "تم", email: USER.email });
    const { url, init, headers } = call(fetchMock);
    expect(url).toBe(`${AUTH}/register`);
    expect(init.method).toBe("POST");
    expect(headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(String(init.body))).toEqual({
      full_name: USER.full_name,
      email: USER.email,
      password: "Fixture1a",
    });
  });

  it("register: a 200 instead of 201 is unexpected", async () => {
    const { client } = clientWith(() => reply(200, { message: "تم", email: USER.email }));
    const error = await failure(
      client.register({ full_name: "a", email: "a@b.test", password: "Fixture1a" }),
    );
    expect(error.kind).toBe("unexpected");
  });

  it("login: form-urlencoded username (email) and password; 200 → token", async () => {
    const { client, fetchMock } = clientWith(() => reply(200, TOKEN));
    await expect(client.login({ username: USER.email, password: "Fixture1a" })).resolves.toEqual(
      TOKEN,
    );
    const { url, init, headers } = call(fetchMock);
    expect(url).toBe(`${AUTH}/login`);
    expect(headers["Content-Type"]).toBe("application/x-www-form-urlencoded");
    const form = new URLSearchParams(String(init.body));
    expect(Object.fromEntries(form)).toEqual({ username: USER.email, password: "Fixture1a" });
  });

  it.each([
    ["a non-bearer token type", { ...TOKEN, token_type: "mac" }],
    ["a missing refresh token", { ...TOKEN, refresh_token: "" }],
    ["a non-positive expires_in", { ...TOKEN, expires_in: 0 }],
    ["a missing role", { ...TOKEN, role: "" }],
  ])("login: %s fails closed (unexpected)", async (_name, body) => {
    const { client } = clientWith(() => reply(200, body));
    expect((await failure(client.login({ username: "a@b.test", password: "x" }))).kind).toBe(
      "unexpected",
    );
  });

  it("verify-email and resend-verification: JSON bodies", async () => {
    const { client, fetchMock } = clientWith(() => reply(200, MESSAGE));
    await client.verifyEmail({ email: USER.email, otp: "123456" });
    await client.resendVerification({ email: USER.email });
    expect(call(fetchMock, 0).url).toBe(`${AUTH}/verify-email`);
    expect(JSON.parse(String(call(fetchMock, 0).init.body))).toEqual({
      email: USER.email,
      otp: "123456",
    });
    expect(call(fetchMock, 1).url).toBe(`${AUTH}/resend-verification`);
    expect(JSON.parse(String(call(fetchMock, 1).init.body))).toEqual({ email: USER.email });
  });

  it("refresh: JSON {refresh_token}; 200 → new token pair", async () => {
    const { client, fetchMock } = clientWith(() => reply(200, TOKEN));
    await expect(client.refresh("fixture.refresh.jwt")).resolves.toEqual(TOKEN);
    expect(call(fetchMock).url).toBe(`${AUTH}/refresh`);
    expect(JSON.parse(String(call(fetchMock).init.body))).toEqual({
      refresh_token: "fixture.refresh.jwt",
    });
  });

  it("logout, me: bearer access token, no body", async () => {
    const { client, fetchMock } = clientWith((url) =>
      reply(200, url.pathname.endsWith("/me") ? USER : MESSAGE),
    );
    await client.logout("fixture.access.jwt");
    await expect(client.me("fixture.access.jwt")).resolves.toEqual(USER);
    expect(call(fetchMock, 0).url).toBe(`${AUTH}/logout`);
    expect(call(fetchMock, 0).init.method).toBe("POST");
    expect(call(fetchMock, 0).headers.Authorization).toBe("Bearer fixture.access.jwt");
    expect(call(fetchMock, 0).init.body).toBeUndefined();
    expect(call(fetchMock, 1).init.method).toBe("GET");
    expect(call(fetchMock, 1).headers.Authorization).toBe("Bearer fixture.access.jwt");
  });

  it("logout with a refresh token: Bearer access token and JSON { refresh_token } (Backend v2)", async () => {
    const { client, fetchMock } = clientWith(() => reply(200, MESSAGE));
    await client.logout("fixture.access.jwt", "fixture.refresh.jwt");
    expect(call(fetchMock).url).toBe(`${AUTH}/logout`);
    expect(call(fetchMock).init.method).toBe("POST");
    expect(call(fetchMock).headers.Authorization).toBe("Bearer fixture.access.jwt");
    expect(call(fetchMock).headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(String(call(fetchMock).init.body))).toEqual({
      refresh_token: "fixture.refresh.jwt",
    });
    expect(call(fetchMock).url).not.toContain("refresh.jwt");
  });

  it("a v2 error code is recognised; an unknown code becomes null (status still decides)", async () => {
    const { client } = clientWith(() =>
      reply(400, { success: false, error_code: "INVALID_OTP", message: "Arabic text ignored" }),
    );
    const err = await failure(client.verifyEmail({ email: "a@b.test", otp: "123456" }));
    expect([err.kind, err.status, err.code]).toEqual(["bad-request", 400, "INVALID_OTP"]);
    const { client: other } = clientWith(() =>
      reply(429, { success: false, error_code: "SOMETHING_NEW", message: "m" }),
    );
    const err2 = await failure(other.resendVerification({ email: "a@b.test" }));
    expect([err2.kind, err2.code]).toEqual(["rate-limited", null]);
  });

  it("me: a user without is_verified or role fails closed", async () => {
    const { client } = clientWith(() => reply(200, { id: 1, full_name: "a", email: "a@b.test" }));
    expect((await failure(client.me("t"))).kind).toBe("unexpected");
  });

  it("updateMe: PATCH with only the fields that are set", async () => {
    const { client, fetchMock } = clientWith(() => reply(200, USER));
    await client.updateMe("fixture.access.jwt", { full_name: "New Name" });
    const { url, init, headers } = call(fetchMock);
    expect(url).toBe(`${AUTH}/me`);
    expect(init.method).toBe("PATCH");
    expect(headers.Authorization).toBe("Bearer fixture.access.jwt");
    expect(JSON.parse(String(init.body))).toEqual({ full_name: "New Name" });
  });

  it("forgot and reset password: OTP-based JSON bodies", async () => {
    const { client, fetchMock } = clientWith(() => reply(200, MESSAGE));
    await client.forgotPassword({ email: USER.email });
    await client.resetPassword({ email: USER.email, otp: "123456", new_password: "Fixture1a" });
    expect(call(fetchMock, 0).url).toBe(`${AUTH}/forgot-password`);
    expect(call(fetchMock, 1).url).toBe(`${AUTH}/reset-password`);
    expect(JSON.parse(String(call(fetchMock, 1).init.body))).toEqual({
      email: USER.email,
      otp: "123456",
      new_password: "Fixture1a",
    });
  });

  it("every request: no-store cache, redirects refused, JSON accepted", async () => {
    const { client, fetchMock } = clientWith(() => reply(200, USER));
    await client.me("t");
    const { init, headers } = call(fetchMock);
    expect(init.cache).toBe("no-store");
    expect(init.redirect).toBe("error");
    expect(headers.Accept).toBe("application/json");
  });
});

describe("createBackendClient · errors", () => {
  it.each([
    [400, "BAD_REQUEST", "bad-request"],
    [401, "UNAUTHORIZED", "unauthorized"],
    [403, "FORBIDDEN", "forbidden"],
    [404, "NOT_FOUND", "not-found"],
    [409, "CONFLICT", "conflict"],
    [422, "VALIDATION_ERROR", "validation"],
    [429, "RATE_LIMIT_EXCEEDED", "rate-limited"],
    [500, "INTERNAL_SERVER_ERROR", "server"],
    [405, "API_ERROR", "rejected"],
  ] as const)("%i %s → %s, with the verified code", async (status, code, kind) => {
    const { client } = clientWith(() => reply(status, envelope(code)));
    const error = await failure(client.login({ username: "a@b.test", password: "x" }));
    expect(error).toMatchObject({ kind, status, code });
  });

  it("an unknown error_code is kept as null; the kind still follows the status", async () => {
    const { client } = clientWith(() => reply(401, envelope("SOMETHING_NEW")));
    expect(await failure(client.me("t"))).toMatchObject({ kind: "unauthorized", code: null });
  });

  it("a non-JSON error body still maps by status", async () => {
    const { client } = clientWith(() => new Response("<html>bad gateway</html>", { status: 502 }));
    expect(await failure(client.me("t"))).toMatchObject({ kind: "server", code: null });
  });

  it("never exposes backend message text, tokens or credentials", async () => {
    const { client } = clientWith(() => reply(401, envelope("UNAUTHORIZED")));
    const error = await failure(client.login({ username: "a@b.test", password: "Secret1a" }));
    const text = `${error.message} ${JSON.stringify(error)}`;
    expect(text).not.toContain("رسالة");
    expect(text).not.toContain("Secret1a");
    expect(text).not.toContain("a@b.test");
  });

  it("does not retry: a 5xx is fetched exactly once", async () => {
    const { client, fetchMock } = clientWith(() => reply(503, envelope("API_ERROR")));
    await failure(client.register({ full_name: "a", email: "a@b.test", password: "Fixture1a" }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("network failure (including a refused redirect) → network", async () => {
    const { client } = clientWith(() => Promise.reject(new TypeError("redirect mode is error")));
    expect((await failure(client.me("t"))).kind).toBe("network");
  });

  it("timeout before headers → timeout", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        }),
    );
    const client = createBackendClient({
      baseUrl: BASE,
      timeoutMs: 1000,
      fetch: fetchMock as typeof fetch,
    });
    const pending = failure(client.me("t"));
    await vi.advanceTimersByTimeAsync(1000);
    expect((await pending).kind).toBe("timeout");
  });

  it("timeout while the body is still streaming → timeout (deadline covers the body)", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('{"id":'));
          init?.signal?.addEventListener("abort", () => controller.error(new Error("aborted")));
        },
      });
      return Promise.resolve(new Response(stream, { status: 200 }));
    });
    const client = createBackendClient({
      baseUrl: BASE,
      timeoutMs: 1000,
      fetch: fetchMock as typeof fetch,
    });
    const pending = failure(client.me("t"));
    await vi.advanceTimersByTimeAsync(1000);
    expect((await pending).kind).toBe("timeout");
  });
});
