import { describe, expect, it } from "vitest";

import {
  isDarkOnlyPath,
  parsePreference,
  resolveTheme,
  THEME_INIT_SCRIPT,
  themeFor,
  unprefixedPath,
} from "./theme";

/* ADR-007 theme model and pre-paint script. */

describe("preference and resolution", () => {
  it.each([
    ["light", "light"],
    ["dark", "dark"],
    ["system", "system"],
    [null, "system"],
    ["", "system"],
    ["DARK", "system"],
    ['{"theme":"dark"}', "system"],
    [42, "system"],
  ])("parses %j as %s (malformed → system)", (value, expected) => {
    expect(parsePreference(value)).toBe(expected);
  });

  it("resolves system from the OS and keeps explicit choices", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});

describe("Dark-only routes (owner decision 3)", () => {
  it.each([
    "/",
    "/en",
    "/login",
    "/en/register",
    "/forgot-password",
    "/reset-password",
    "/verify-email/",
    "/flashcards/deck-1/study",
  ])("%s stays dark", (path) => {
    expect(isDarkOnlyPath(path)).toBe(true);
    expect(themeFor(path, "light", false)).toBe("dark");
  });

  it.each(["/dashboard", "/en/dashboard", "/lectures", "/settings/profile", "/flashcards/d1"])(
    "%s follows the preference",
    (path) => {
      expect(isDarkOnlyPath(path)).toBe(false);
      expect(themeFor(path, "light", true)).toBe("light");
      expect(themeFor(path, "system", false)).toBe("light");
    },
  );

  it("removes only the English prefix", () => {
    expect(unprefixedPath("/en")).toBe("/");
    expect(unprefixedPath("/en/dashboard")).toBe("/dashboard");
    expect(unprefixedPath("/english")).toBe("/english");
  });
});

describe("pre-paint script", () => {
  function run(pathname: string, stored: string | null | "throw", systemDark: boolean) {
    const attributes: Record<string, string> = {};
    const env = {
      document: {
        documentElement: { setAttribute: (k: string, v: string) => (attributes[k] = v) },
      },
      localStorage: {
        getItem: () => {
          if (stored === "throw") throw new Error("blocked");
          return stored;
        },
      },
      location: { pathname },
      window: { matchMedia: () => ({ matches: systemDark }) },
    };
    new Function("document", "localStorage", "location", "window", THEME_INIT_SCRIPT)(
      env.document,
      env.localStorage,
      env.location,
      env.window,
    );
    return attributes["data-theme"];
  }

  it("follows the system on a first visit", () => {
    expect(run("/dashboard", null, true)).toBe("dark");
    expect(run("/dashboard", null, false)).toBe("light");
  });

  it("applies an explicit choice, and falls back to system for malformed or blocked storage", () => {
    expect(run("/dashboard", "light", true)).toBe("light");
    expect(run("/en/dashboard", "dark", false)).toBe("dark");
    expect(run("/dashboard", "purple", false)).toBe("light");
    expect(run("/dashboard", "throw", true)).toBe("dark");
  });

  it("keeps Dark-only routes dark", () => {
    expect(run("/login", "light", false)).toBe("dark");
    expect(run("/en", "light", false)).toBe("dark");
  });

  it("contains only constants (no template placeholders)", () => {
    expect(THEME_INIT_SCRIPT).not.toMatch(/\$\{/);
    expect(THEME_INIT_SCRIPT).toContain('"munsit-theme"');
  });
});
