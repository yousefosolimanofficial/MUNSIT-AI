import { describe, expect, it, vi } from "vitest";

import { createBffAuthAdapter, getSessionView, signOut } from "./bff";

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

  it("Recovery stays on the placeholder (no request)", async () => {
    const { adapter, fetchMock } = adapterWith(json(200, { ok: true }));
    await expect(adapter.requestPasswordReset({ email: "a@b.test" })).resolves.toEqual({
      ok: false,
      failure: "unavailable",
    });
    await expect(adapter.resetPassword({ token: "t", password: "p" })).resolves.toEqual({
      ok: false,
      failure: "unavailable",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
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
