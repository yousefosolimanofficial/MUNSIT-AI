import { describe, expect, it, vi } from "vitest";

import { createBffAuthAdapter } from "./bff";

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
