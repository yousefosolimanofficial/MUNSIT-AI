// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { getSessionView, resetSessionViewRequests, signOut } from "./bff";

/*
 * P09-R1: overlapping session-view calls in one browser context share one request; nothing is kept
 * after it settles.
 */

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const MONA = { authenticated: true, role: "student", name: "Mona Ali" } as const;
const SIGNED_OUT = { authenticated: false, role: null, name: null } as const;

/** A fetch whose responses are released by hand, to control overlap. */
function deferredFetch() {
  const pending: Array<(r: Response | Error) => void> = [];
  const fn = vi.fn(
    () =>
      new Promise<Response>((resolve, reject) => {
        pending.push((r) => (r instanceof Error ? reject(r) : resolve(r)));
      }),
  );
  const release = (r: Response | Error) => {
    const next = pending.shift();
    if (!next) throw new Error("no pending request");
    next(r);
  };
  return { fetch: fn as unknown as typeof fetch, calls: () => fn.mock.calls.length, release };
}

const sessionCalls = (f: ReturnType<typeof vi.fn>) =>
  f.mock.calls.filter((c) => (c as unknown[])[0] === "/api/auth/session").length;

afterEach(() => {
  resetSessionViewRequests();
});

describe("getSessionView in-flight sharing (P09-R1)", () => {
  it("concurrent callers share one underlying fetch and get the same view", async () => {
    const f = deferredFetch();
    const a = getSessionView(f.fetch);
    const b = getSessionView(f.fetch);
    const c = getSessionView(f.fetch);
    expect(f.calls()).toBe(1);
    f.release(json(200, MONA));
    await expect(Promise.all([a, b, c])).resolves.toEqual([MONA, MONA, MONA]);
  });

  it("a call after the request settled starts a new request (no cached result)", async () => {
    const f = deferredFetch();
    const first = getSessionView(f.fetch);
    f.release(json(200, MONA));
    await expect(first).resolves.toEqual(MONA);

    const second = getSessionView(f.fetch);
    expect(f.calls()).toBe(2);
    f.release(json(200, SIGNED_OUT));
    await expect(second).resolves.toEqual(SIGNED_OUT);
  });

  it.each([
    ["a network error", new TypeError("offline")],
    ["a server error", json(500, {})],
    ["an unrecognised body", new Response("<html>", { status: 200 })],
  ])("releases the in-flight request after %s", async (_name, failure) => {
    const f = deferredFetch();
    const failed = getSessionView(f.fetch);
    const sharedFailure = getSessionView(f.fetch);
    f.release(failure);
    await expect(failed).resolves.toBeNull();
    await expect(sharedFailure).resolves.toBeNull();

    const retry = getSessionView(f.fetch);
    expect(f.calls()).toBe(2);
    f.release(json(200, MONA));
    await expect(retry).resolves.toEqual(MONA);
  });

  it("sign-out drops a pending view, so later callers check the session again", async () => {
    let sessionResponse: Response = json(200, MONA);
    let resolveStale: ((r: Response) => void) | undefined;
    const f = vi.fn((path: string) => {
      if (path === "/api/auth/logout") return Promise.resolve(json(200, { ok: true }));
      if (!resolveStale) {
        return new Promise<Response>((resolve) => {
          resolveStale = resolve;
        });
      }
      return Promise.resolve(sessionResponse);
    });
    const doFetch = f as unknown as typeof fetch;

    const stale = getSessionView(doFetch); // started while signed in, still pending
    await expect(signOut(doFetch)).resolves.toBe(true);
    sessionResponse = json(200, SIGNED_OUT);

    const after = getSessionView(doFetch);
    expect(sessionCalls(f)).toBe(2); // a fresh request, not the pending one
    await expect(after).resolves.toEqual(SIGNED_OUT);

    // The stale answer arrives after logout: it must not restore the signed-in display.
    resolveStale?.(json(200, MONA));
    await expect(stale).resolves.toBeNull();
  });

  it("a view requested before a failed sign-out also fails closed; later calls ask again", async () => {
    let resolveStale: ((r: Response) => void) | undefined;
    const f = vi.fn((path: string) => {
      if (path === "/api/auth/logout") return Promise.reject(new TypeError("offline"));
      if (!resolveStale) {
        return new Promise<Response>((resolve) => {
          resolveStale = resolve;
        });
      }
      return Promise.resolve(json(200, MONA));
    });
    const doFetch = f as unknown as typeof fetch;
    const stale = getSessionView(doFetch);
    await expect(signOut(doFetch)).resolves.toBe(false);
    resolveStale?.(json(200, MONA));
    await expect(stale).resolves.toBeNull(); // display only: no name rather than a stale one
    await expect(getSessionView(doFetch)).resolves.toEqual(MONA);
  });

  it("keeps no authenticated state after revocation", async () => {
    const responses = [json(200, MONA), json(200, SIGNED_OUT)];
    const f = vi.fn(() => Promise.resolve(responses.shift() ?? json(500, {})));
    const doFetch = f as unknown as typeof fetch;
    await expect(getSessionView(doFetch)).resolves.toEqual(MONA);
    // The backend revoked the session in between: the next check reflects it.
    await expect(getSessionView(doFetch)).resolves.toEqual(SIGNED_OUT);
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("does not share between different fetch functions", async () => {
    const one = deferredFetch();
    const two = deferredFetch();
    const a = getSessionView(one.fetch);
    const b = getSessionView(two.fetch);
    expect(one.calls()).toBe(1);
    expect(two.calls()).toBe(1);
    one.release(json(200, MONA));
    two.release(json(200, SIGNED_OUT));
    await expect(a).resolves.toEqual(MONA);
    await expect(b).resolves.toEqual(SIGNED_OUT);
  });

  it("stores nothing in Web Storage", async () => {
    const f = vi.fn(() => Promise.resolve(json(200, MONA)));
    await getSessionView(f as unknown as typeof fetch);
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });
});
