import { ROUTES } from "@/i18n/routes";

/*
 * MUNSIT AI — appearance (theme) model (ADR-007). Pure: no React, no DOM access at import time.
 *
 * - Preference: "light" | "dark" | "system" (default), stored in localStorage under
 *   `munsit-theme`. Only this non-sensitive value is stored; it is unrelated to authentication.
 * - Resolved theme: "light" | "dark", written to `<html data-theme>` (and `color-scheme`).
 *   "system" follows `prefers-color-scheme` live.
 * - Excluded routes (owner decision 3): Landing, Authentication and Focus are not migrated yet,
 *   so they always resolve to "dark", whatever the preference.
 */

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "munsit-theme";
export const THEME_PREFERENCES = [
  "light",
  "dark",
  "system",
] as const satisfies readonly ThemePreference[];
export const DEFAULT_PREFERENCE: ThemePreference = "system";
export const DARK_QUERY = "(prefers-color-scheme: dark)";

/** Missing or malformed values fall back to "system". */
export function parsePreference(value: unknown): ThemePreference {
  return value === "light" || value === "dark" || value === "system" ? value : DEFAULT_PREFERENCE;
}

export function resolveTheme(preference: ThemePreference, systemDark: boolean): ResolvedTheme {
  if (preference === "system") return systemDark ? "dark" : "light";
  return preference;
}

/* Route keys that stay Dark-only until their follow-up increment (Landing, Authentication,
 * Focus study mode). The development-only auth previews (`/dev/auth…`) are not listed: they
 * follow the theme (documented limitation). */
const EXCLUDED_KEYS = [
  "landing",
  "auth.login",
  "auth.register",
  "auth.forgotPassword",
  "auth.resetPassword",
  "auth.verifyEmail",
  "flashcards.study",
] as const;

function templateSource(template: string): string {
  return template
    .split("/")
    .map((segment) =>
      /^\[[^\]]+\]$/.test(segment) ? "[^/]+" : segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    )
    .join("/");
}

/** One regex source over the unprefixed path (the `/en` prefix is removed first). */
export const EXCLUDED_PATH_SOURCE = `^(?:${EXCLUDED_KEYS.map((key) => templateSource(ROUTES[key])).join("|")})/?$`;

const EXCLUDED_PATH = new RegExp(EXCLUDED_PATH_SOURCE);

/** Removes the English locale prefix ("/en" + path → path; "/en" alone → the root). */
export function unprefixedPath(pathname: string): string {
  const path = pathname.replace(/^\/en(?=\/|$)/, "");
  return path === "" ? "/" : path;
}

/** True for routes that stay Dark-only (not yet migrated). */
export function isDarkOnlyPath(pathname: string): boolean {
  return EXCLUDED_PATH.test(unprefixedPath(pathname));
}

/** The theme to apply for a route, preference and system appearance. */
export function themeFor(
  pathname: string,
  preference: ThemePreference,
  systemDark: boolean,
): ResolvedTheme {
  return isDarkOnlyPath(pathname) ? "dark" : resolveTheme(preference, systemDark);
}

/**
 * Inline script run in `<head>` before first paint: applies the resolved theme to `<html>` so
 * the page never shows the wrong theme. Self-contained (no imports), wrapped in try/catch
 * (storage may be blocked: then "system" applies), and built only from constants above — it
 * never contains user data.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var d=document.documentElement,p=null;try{p=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)})}catch(e){}if(p!=="light"&&p!=="dark")p="system";var path=location.pathname.replace(/^\\/en(?=\\/|$)/,"")||"/";var t=new RegExp(${JSON.stringify(
  EXCLUDED_PATH_SOURCE,
)}).test(path)?"dark":p==="system"?(window.matchMedia(${JSON.stringify(
  DARK_QUERY,
)}).matches?"dark":"light"):p;d.setAttribute("data-theme",t)}catch(e){}})();`;
