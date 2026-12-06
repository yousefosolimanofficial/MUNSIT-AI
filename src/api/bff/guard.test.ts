import { describe, expect, it, vi } from "vitest";

import type { BackendClient } from "../backend/client";
import { BackendError } from "../backend/client";
import {
  guardFailClosed,
  guardRequest,
  isStaticAsset,
  matchRoute,
  safeNextPath,
  splitLocale,
  type GuardConfig,
  type GuardResult,
} from "./guard";
import { deriveSessionKey, seal, unseal } from "./seal";
import { SESSION_COOKIE, createSession, type SessionData } from "./session";

/*
 * Route protection (ADR-005, development only) with a contract-backed fake backend. A fixture
 * route table mirrors the shapes of src/i18n/routes.ts, plus one admin-only fixture route.
 */

const ROUTES = {
  landing: "/",
  "auth.login": "/login",
  "auth.register": "/register",
  dashboard: "/dashboard",
  "flashcards.new": "/flashcards/new",
  "flashcards.deck": "/flashcards/[deckId]",
  "admin.fixture": "/admin-fixture",
  "dev.tokens": "/dev/tokens",
} as const;

const CONFIG: GuardConfig = {
  routes: ROUTES,
  adminOnly: ["admin.fixture"],
  loginPath: "/login",
  homePath: "/dashboard",
};

const KEY = deriveSessionKey("fixture-secret-that-is-at-least-32-bytes-long");
const NOW = 1_800_000_000_000;
const TOKEN = {
  access_token: "fixture.access.1",
  refresh_token: "fixture.refresh.1",
  token_type: "bearer",
  expires_in: 1800,
  role: "student",
};
const USER = { id: 7, full_name: "F", email: "f@x.test", is_verified: true, role: "student" };

function client(overrides: Partial<BackendClient> = {}): BackendClient {
  const no = () => Promise.reject(new Error("not expected"));
  return {
    register: vi.fn(no),
    verifyEmail: vi.fn(no),
    resendVerification: vi.fn(no),
    login: vi.fn(no),
    refresh: vi.fn(() => Promise.resolve({ ...TOKEN, access_token: "fixture.access.2" })),
    logout: vi.fn(no),
    me: vi.fn(() => Promise.resolve(USER)),
    updateMe: vi.fn(no),
    forgotPassword: vi.fn(no),
    resetPassword: vi.fn(no),
    ...overrides,
  };
}

const student = (now = NOW) => createSession(TOKEN, USER, now);
const admin = (now = NOW) => createSession(TOKEN, { ...USER, role: "admin" }, now);
const cookieOf = (s: SessionData) => seal(s, KEY, SESSION_COOKIE);

function run(
  path: string,
  cookie?: string,
  c = client(),
  now = NOW + 60_000,
): Promise<GuardResult> {
  return guardRequest(new URL(path, "http://localhost:3000"), cookie, CONFIG, {
    client: c,
    key: KEY,
    now,
  });
}

describe("route matching and locale", () => {
  it("matches static before dynamic templates; unknown paths give null", () => {
    expect(matchRoute("/flashcards/new", ROUTES)).toBe("flashcards.new");
    expect(matchRoute("/flashcards/abc", ROUTES)).toBe("flashcards.deck");
    expect(matchRoute("/flashcards/abc/extra", ROUTES)).toBeNull();
    expect(matchRoute("/nope", ROUTES)).toBeNull();
  });

  it("splits /en; leaves /ar to the locale middleware", () => {
    expect(splitLocale("/en/dashboard")).toEqual({ locale: "en", path: "/dashboard" });
    expect(splitLocale("/en")).toEqual({ locale: "en", path: "/" });
    expect(splitLocale("/dashboard")).toEqual({ locale: "ar", path: "/dashboard" });
    expect(splitLocale("/ar/dashboard")).toBeNull();
  });
});

describe("anonymous access", () => {
  it("protected page → /login with the validated destination; no backend call", async () => {
    const c = client();
    expect(await run("/flashcards/abc?tab=2", undefined, c)).toEqual({
      type: "redirect",
      location: `/login?next=${encodeURIComponent("/flashcards/abc?tab=2")}`,
    });
    expect(c.refresh).not.toHaveBeenCalled();
  });

  it("keeps the locale: /en/dashboard → /en/login", async () => {
    expect(await run("/en/dashboard")).toEqual({
      type: "redirect",
      location: `/en/login?next=${encodeURIComponent("/dashboard")}`,
    });
  });

  it.each(["/", "/en", "/login", "/dev/tokens", "/no-such-page", "/ar/dashboard"])(
    "%s is outside the guard or allowed (no redirect)",
    async (path) => {
      expect((await run(path)).type).toBe("pass");
    },
  );
});

describe("session-dependent pages are never cached (A4)", () => {
  it("an allowed protected page is marked private (no shared cache, no restore after logout)", async () => {
    expect(await run("/dashboard", cookieOf(student()))).toEqual({ type: "pass", private: true });
  });

  it("guest-only pages are marked private too: their answer depends on the session", async () => {
    expect(await run("/login")).toEqual({ type: "pass", private: true });
    expect(await run("/en/register")).toEqual({ type: "pass", private: true });
  });

  it.each(["/", "/en", "/dev/tokens", "/no-such-page", "/ar/dashboard"])(
    "%s does not depend on the session and is not marked",
    async (path) => {
      expect(await run(path, cookieOf(student()))).toEqual({ type: "pass" });
    },
  );

  it("fail-closed mode marks guest-only pages private as well", async () => {
    expect(await guardFailClosed(new URL("http://localhost:3000/login"), CONFIG)).toEqual({
      type: "pass",
      private: true,
    });
  });
});

describe("signed-in access", () => {
  it("student → protected page allowed", async () => {
    expect(await run("/dashboard", cookieOf(student()))).toMatchObject({ type: "pass" });
  });

  it("student → admin-only route → Dashboard, after the backend confirms the role", async () => {
    const c = client();
    expect(await run("/admin-fixture", cookieOf(student()), c)).toEqual({
      type: "redirect",
      location: "/dashboard",
    });
    expect(c.me).toHaveBeenCalledWith(TOKEN.access_token);
  });

  it("admin → admin-only route allowed when the backend confirms admin", async () => {
    const c = client({ me: vi.fn(() => Promise.resolve({ ...USER, role: "admin" })) });
    expect(await run("/admin-fixture", cookieOf(admin()), c)).toEqual({
      type: "pass",
      private: true,
    });
  });

  it("a cookie that says admin is not enough: the backend says student → denied", async () => {
    expect((await run("/admin-fixture", cookieOf(admin()))).type).toBe("redirect");
  });

  it("admin route with the backend down → denied (fail closed)", async () => {
    const c = client({ me: vi.fn(() => Promise.reject(new BackendError("network", null))) });
    expect(await run("/en/admin-fixture", cookieOf(admin()), c)).toEqual({
      type: "redirect",
      location: "/en/dashboard",
    });
  });

  it("signed-in user on /login → safe next or Dashboard; a malicious next is ignored", async () => {
    const s = cookieOf(student());
    expect(await run("/login?next=%2Fflashcards%2Fabc", s)).toEqual({
      type: "redirect",
      location: "/flashcards/abc",
    });
    expect(await run("/en/login?next=https%3A%2F%2Fevil.example", s)).toEqual({
      type: "redirect",
      location: "/en/dashboard",
    });
  });
});

describe("invalid, expired and refreshed sessions", () => {
  it.each([
    ["a tampered cookie", "v1.AAAA.BBBB"],
    [
      "a cookie sealed with another key",
      seal(student(), deriveSessionKey("x".repeat(40)), SESSION_COOKIE),
    ],
    ["a non-session value", seal({ role: "admin" }, KEY, SESSION_COOKIE)],
  ])("%s → signed out, cookie cleared", async (_name, cookie) => {
    const result = await run("/dashboard", cookie);
    expect(result).toMatchObject({ type: "redirect", cookie: { value: "", maxAge: 0 } });
  });

  it("absolute expiry passed → signed out, cleared, no refresh", async () => {
    const s = student();
    const c = client();
    const result = await run("/dashboard", cookieOf(s), c, s.expiresAt + 1);
    expect(result).toMatchObject({ type: "redirect", cookie: { value: "", maxAge: 0 } });
    expect(c.refresh).not.toHaveBeenCalled();
  });

  it("access token due → refreshed; new sealed cookie, absolute expiry kept", async () => {
    const s = student();
    const result = await run("/dashboard", cookieOf(s), client(), s.accessExpiresAt - 10_000);
    expect(result.type).toBe("pass");
    const next = unseal(result.cookie?.value, KEY, SESSION_COOKIE) as SessionData;
    expect(next.accessToken).toBe("fixture.access.2");
    expect(next.expiresAt).toBe(s.expiresAt);
  });

  it("refresh rejected (401) → signed out and cleared", async () => {
    const s = student();
    const c = client({
      refresh: vi.fn(() => Promise.reject(new BackendError("unauthorized", 401, "UNAUTHORIZED"))),
    });
    const result = await run("/dashboard", cookieOf(s), c, s.accessExpiresAt - 10_000);
    expect(result).toMatchObject({ type: "redirect", cookie: { value: "", maxAge: 0 } });
  });

  it("backend down, access token already expired → signed out (no stale proof)", async () => {
    const s = student();
    const c = client({ refresh: vi.fn(() => Promise.reject(new BackendError("timeout", null))) });
    const result = await run("/dashboard", cookieOf(s), c, s.accessExpiresAt + 1);
    expect(result.type).toBe("redirect");
  });

  it("backend down, access token still valid for a few seconds → allowed until it expires", async () => {
    const s = student();
    const c = client({ refresh: vi.fn(() => Promise.reject(new BackendError("timeout", null))) });
    expect((await run("/dashboard", cookieOf(s), c, s.accessExpiresAt - 5_000)).type).toBe("pass");
  });
});

describe("safeNextPath", () => {
  it.each([
    ["/dashboard", "/dashboard"],
    ["/flashcards/abc?tab=2", "/flashcards/abc?tab=2"],
  ])("accepts %s", (raw, expected) => {
    expect(safeNextPath(raw, ROUTES)).toBe(expected);
  });

  it.each([
    "https://evil.example/dashboard",
    "//evil.example/dashboard",
    "/\\evil.example",
    "\\\\evil.example",
    "javascript:alert(1)",
    "/%2F%2Fevil.example",
    "/dashboard%5c..",
    "/dashboard#x",
    "/login",
    "/",
    "/dev/tokens",
    "/no-such-page",
    "/en/dashboard",
    "/dash\nboard",
    `/dashboard?${"x".repeat(600)}`,
    "",
    null,
    undefined,
  ])("rejects %s", (raw) => {
    expect(safeNextPath(raw, ROUTES)).toBeNull();
  });
});

describe("static assets vs dotted route parameters (regression)", () => {
  it.each([
    "/flashcards/my.deck",
    "/en/flashcards/my.deck",
    "/ar/flashcards/my.deck",
    "/flashcards/v1.2.3",
  ])("%s is a route, not a static file", (path) => {
    expect(isStaticAsset(path, ROUTES)).toBe(false);
  });

  it.each(["/brand/Munsit_Logo_Full.png", "/favicon.ico", "/landing/hero.webp", "/en/robots.txt"])(
    "%s is a static asset",
    (path) => {
      expect(isStaticAsset(path, ROUTES)).toBe(true);
    },
  );

  it.each(["/dashboard", "/flashcards/abc", "/"])(
    "%s (no extension) is not a static asset",
    (path) => {
      expect(isStaticAsset(path, ROUTES)).toBe(false);
    },
  );

  it("an anonymous request to a dotted protected route is redirected to Login", async () => {
    expect(await run("/flashcards/my.deck")).toEqual({
      type: "redirect",
      location: `/login?next=${encodeURIComponent("/flashcards/my.deck")}`,
    });
    expect(await run("/en/flashcards/my.deck")).toEqual({
      type: "redirect",
      location: `/en/login?next=${encodeURIComponent("/flashcards/my.deck")}`,
    });
  });
});

describe("misconfigured BFF: fail closed", () => {
  const closed = (path: string) => guardFailClosed(new URL(path, "http://localhost:3000"), CONFIG);

  it("protected routes go to Login even with a cookie (no session is trusted)", async () => {
    expect(await closed("/dashboard")).toEqual({
      type: "redirect",
      location: `/login?next=${encodeURIComponent("/dashboard")}`,
    });
    expect(await closed("/en/admin-fixture")).toMatchObject({ type: "redirect" });
  });

  it.each(["/", "/login", "/en/register", "/dev/tokens", "/no-such-page"])(
    "%s is not blocked",
    async (path) => {
      expect((await closed(path)).type).toBe("pass");
    },
  );
});
