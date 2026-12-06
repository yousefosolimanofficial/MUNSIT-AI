import { describe, expect, it } from "vitest";

import {
  SESSION_MAX_AGE_MS,
  authorize,
  cookieMaxAge,
  createSession,
  isExpired,
  isSessionData,
  needsRefresh,
  publicSession,
  refreshSession,
  toRole,
} from "./session";

const NOW = 1_800_000_000_000;
const TOKEN = {
  access_token: "a1",
  refresh_token: "r1",
  token_type: "bearer",
  expires_in: 1800,
  role: "student",
};
const USER = { id: 7, full_name: "F", email: "f@x.test", is_verified: true, role: "student" };

describe("session model", () => {
  it("createSession: access expiry from expires_in, absolute expiry 7 days", () => {
    const s = createSession(TOKEN, USER, NOW);
    expect(s).toMatchObject({ accessToken: "a1", refreshToken: "r1", userId: 7, role: "student" });
    expect(s.accessExpiresAt).toBe(NOW + 1_800_000);
    expect(s.expiresAt).toBe(NOW + SESSION_MAX_AGE_MS);
  });

  it("the role from `me` is authoritative; unknown roles fail closed to student", () => {
    expect(createSession({ ...TOKEN, role: "admin" }, USER, NOW).role).toBe("student");
    expect(createSession(TOKEN, { ...USER, role: "admin" }, NOW).role).toBe("admin");
    expect(toRole("superuser")).toBe("student");
  });

  it("refreshSession never extends the absolute expiry", () => {
    const s = createSession(TOKEN, USER, NOW);
    const later = s.expiresAt - 60_000;
    const r = refreshSession(s, { ...TOKEN, access_token: "a2", refresh_token: "r2" }, later);
    expect(r.expiresAt).toBe(s.expiresAt);
    expect(r.accessExpiresAt).toBe(s.expiresAt);
    expect(r).toMatchObject({ accessToken: "a2", refreshToken: "r2", userId: 7 });
  });

  it("no refresh once the access token already lasts until the session ends (no refresh storm)", () => {
    const s = createSession(TOKEN, USER, NOW);
    const later = s.expiresAt - 60_000;
    const r = refreshSession(s, { ...TOKEN, access_token: "a2", refresh_token: "r2" }, later);
    // Capped at the absolute expiry: refreshing again could not extend anything.
    expect(needsRefresh(r, later)).toBe(false);
    expect(needsRefresh(r, r.expiresAt - 1)).toBe(false);
  });

  it("expiry, refresh margin and cookie max-age", () => {
    const s = createSession(TOKEN, USER, NOW);
    expect(isExpired(s, NOW)).toBe(false);
    expect(isExpired(s, s.expiresAt)).toBe(true);
    expect(needsRefresh(s, NOW)).toBe(false);
    expect(needsRefresh(s, s.accessExpiresAt - 30_000)).toBe(true);
    expect(cookieMaxAge(s, NOW)).toBe(7 * 24 * 60 * 60);
    expect(cookieMaxAge(s, s.expiresAt + 5000)).toBe(0);
  });

  it("isSessionData rejects anything malformed", () => {
    expect(isSessionData(createSession(TOKEN, USER, NOW))).toBe(true);
    expect(isSessionData({ ...createSession(TOKEN, USER, NOW), role: "root" })).toBe(false);
    expect(isSessionData({ ...createSession(TOKEN, USER, NOW), v: 2 })).toBe(false);
    expect(isSessionData(null)).toBe(false);
  });

  it("publicSession exposes no token; without `me` there is no name and no role label", () => {
    const view = publicSession(createSession(TOKEN, USER, NOW));
    expect(view).toEqual({ authenticated: true, role: null, name: null });
    expect(JSON.stringify(view)).not.toContain("a1");
    expect(publicSession(null)).toEqual({ authenticated: false, role: null, name: null });
  });

  it("publicSession with `me`: its name and role; never the email or id", () => {
    const s = createSession(TOKEN, USER, NOW);
    const view = publicSession(s, { ...USER, full_name: "  Mona Ali  ", role: "admin" });
    expect(view).toEqual({ authenticated: true, role: "admin", name: "Mona Ali" });
    expect(JSON.stringify(view)).not.toMatch(/f@x\.test|"id"|r1|a1/);
    expect(publicSession(s, { ...USER, full_name: "   " }).name).toBeNull();
    expect(publicSession(null, USER)).toEqual({ authenticated: false, role: null, name: null });
  });

  it.each(["superuser", "Admin", "ADMIN", "", "student "])(
    "unknown backend role %j → no role label (display), and no admin rights (authorization)",
    (role) => {
      const s = createSession(TOKEN, { ...USER, role }, NOW);
      expect(publicSession(s, { ...USER, role }).role).toBeNull();
      // Authorization never uses the view: the sealed role fails closed to the least privilege.
      expect(s.role).toBe("student");
      expect(authorize(s, "protected", "admin")).toBe("forbidden");
    },
  );
});

describe("authorize (route access, D-08-6)", () => {
  const student = createSession(TOKEN, USER, NOW);
  const admin = createSession(TOKEN, { ...USER, role: "admin" }, NOW);

  it.each([
    [null, "public", undefined, "allow"],
    [student, "public", undefined, "allow"],
    [null, "guest-only", undefined, "allow"],
    [student, "guest-only", undefined, "signed-in"],
    [null, "protected", undefined, "sign-in"],
    [student, "protected", undefined, "allow"],
    [student, "protected", "admin", "forbidden"],
    [admin, "protected", "admin", "allow"],
  ] as const)("%# → %s", (session, access, role, expected) => {
    expect(authorize(session, access, role)).toBe(expected);
  });
});
