"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { themeFor } from "./theme";
import { useSystemDark, useThemePreference } from "./useTheme";

/*
 * Keeps `<html data-theme>` in sync after the first paint (ADR-007): preference changes, live OS
 * appearance changes, other tabs, and client navigations into or out of the Dark-only routes.
 * The first paint is handled by `ThemeScript` in `<head>`. Renders nothing.
 */
export function ThemeController() {
  const pathname = usePathname();
  const [preference] = useThemePreference();
  const systemDark = useSystemDark();

  useEffect(() => {
    const theme = themeFor(pathname, preference, systemDark);
    const root = document.documentElement;
    if (root.getAttribute("data-theme") !== theme) root.setAttribute("data-theme", theme);
  }, [pathname, preference, systemDark]);

  return null;
}
