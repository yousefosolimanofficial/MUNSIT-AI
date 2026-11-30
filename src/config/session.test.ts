import { describe, expect, it } from "vitest";

import { parseSessionEnv } from "./session";

const SECRET = "fixture-secret-that-is-at-least-32-bytes-long";
const ENABLED = {
  MUNSIT_AUTH_BFF: "enabled",
  MUNSIT_SESSION_SECRET: SECRET,
  MUNSIT_PUBLIC_ORIGIN: "http://localhost:3000",
};

describe("parseSessionEnv (ADR-005)", () => {
  it("is disabled in production, whatever the variables say", () => {
    expect(parseSessionEnv(ENABLED, "production")).toBeNull();
  });

  it("is disabled unless MUNSIT_AUTH_BFF is exactly 'enabled'", () => {
    expect(parseSessionEnv({ ...ENABLED, MUNSIT_AUTH_BFF: undefined }, "development")).toBeNull();
    expect(parseSessionEnv({ ...ENABLED, MUNSIT_AUTH_BFF: "true" }, "development")).toBeNull();
  });

  it("returns the config when enabled and complete", () => {
    expect(parseSessionEnv(ENABLED, "development")).toEqual({
      secret: SECRET,
      publicOrigin: "http://localhost:3000",
    });
  });

  it("throws when enabled with a short secret or a bad origin", () => {
    expect(() => parseSessionEnv({ ...ENABLED, MUNSIT_SESSION_SECRET: "short" }, "test")).toThrow(
      /at least 32 bytes/,
    );
    for (const origin of ["", "localhost:3000", "http://localhost:3000/path", "ftp://x.test"]) {
      expect(() =>
        parseSessionEnv({ ...ENABLED, MUNSIT_PUBLIC_ORIGIN: origin }, "development"),
      ).toThrow(/MUNSIT_PUBLIC_ORIGIN/);
    }
  });

  it("never echoes the secret in an error", () => {
    try {
      parseSessionEnv({ ...ENABLED, MUNSIT_SESSION_SECRET: "short-secret-value" }, "development");
    } catch (error) {
      expect(String(error)).not.toContain("short-secret-value");
    }
  });
});
