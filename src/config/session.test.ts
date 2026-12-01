import { describe, expect, it } from "vitest";

import { parseSessionEnv, resolveGuardMode } from "./session";

const SECRET = "fixture-secret-that-is-at-least-32-bytes-long";
const ENABLED = {
  MUNSIT_AUTH_BFF: "enabled",
  MUNSIT_SESSION_SECRET: SECRET,
  MUNSIT_PUBLIC_ORIGIN: "http://localhost:3000",
};

describe("parseSessionEnv (ADR-005)", () => {
  it("is disabled in production, whatever the variables say", () => {
    expect(parseSessionEnv(ENABLED, "production", "production")).toBeNull();
  });

  it("is disabled unless MUNSIT_AUTH_BFF is exactly 'enabled'", () => {
    expect(
      parseSessionEnv({ ...ENABLED, MUNSIT_AUTH_BFF: undefined }, "development", "development"),
    ).toBeNull();
    expect(
      parseSessionEnv({ ...ENABLED, MUNSIT_AUTH_BFF: "true" }, "development", "development"),
    ).toBeNull();
  });

  it("is disabled when NEXT_PUBLIC_APP_ENV was not set explicitly (the app default)", () => {
    expect(parseSessionEnv(ENABLED, "development", undefined)).toBeNull();
    expect(parseSessionEnv(ENABLED, "development", "")).toBeNull();
  });

  it("returns the config when enabled and complete", () => {
    expect(parseSessionEnv(ENABLED, "development", "development")).toEqual({
      secret: SECRET,
      publicOrigin: "http://localhost:3000",
    });
  });

  it("throws when enabled with a short secret or a bad origin", () => {
    expect(() =>
      parseSessionEnv({ ...ENABLED, MUNSIT_SESSION_SECRET: "short" }, "test", "test"),
    ).toThrow(/at least 32 bytes/);
    for (const origin of ["", "localhost:3000", "http://localhost:3000/path", "ftp://x.test"]) {
      expect(() =>
        parseSessionEnv({ ...ENABLED, MUNSIT_PUBLIC_ORIGIN: origin }, "development", "development"),
      ).toThrow(/MUNSIT_PUBLIC_ORIGIN/);
    }
  });

  it("never echoes the secret in an error", () => {
    try {
      parseSessionEnv(
        { ...ENABLED, MUNSIT_SESSION_SECRET: "short-secret-value" },
        "development",
        "development",
      );
    } catch (error) {
      expect(String(error)).not.toContain("short-secret-value");
    }
  });
});

describe("resolveGuardMode (route protection)", () => {
  const SESSION = { secret: SECRET, publicOrigin: "http://localhost:3000" };
  const BACKEND = { baseUrl: "https://backend.example.test", timeoutMs: 10_000 };
  const boom = () => {
    throw new Error("invalid");
  };

  it("disabled BFF → disabled (existing behaviour)", () => {
    expect(
      resolveGuardMode(
        () => null,
        () => BACKEND,
      ),
    ).toEqual({ mode: "disabled" });
  });

  it("fully configured → enabled", () => {
    expect(
      resolveGuardMode(
        () => SESSION,
        () => BACKEND,
      ),
    ).toEqual({
      mode: "enabled",
      session: SESSION,
      backend: BACKEND,
    });
  });

  it.each([
    ["an invalid session secret or origin", boom, () => BACKEND],
    ["a missing backend URL", () => SESSION, () => null],
    ["an invalid backend URL", () => SESSION, boom],
  ])("enabled with %s → misconfigured (fail closed)", (_name, session, backend) => {
    expect(resolveGuardMode(session, backend)).toEqual({ mode: "misconfigured" });
  });

  it("production with the BFF flag set is still disabled (parseSessionEnv returns null)", () => {
    const read = () =>
      parseSessionEnv(
        {
          MUNSIT_AUTH_BFF: "enabled",
          MUNSIT_SESSION_SECRET: "short",
          MUNSIT_PUBLIC_ORIGIN: "nope",
        },
        "production",
        "production",
      );
    expect(resolveGuardMode(read, () => null)).toEqual({ mode: "disabled" });
  });
});
