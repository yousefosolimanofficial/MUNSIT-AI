"use client";

import { useCallback, useSyncExternalStore } from "react";

import {
  DARK_QUERY,
  DEFAULT_PREFERENCE,
  parsePreference,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "./theme";

/*
 * Browser state of the appearance preference (ADR-007).
 * - `useSyncExternalStore` over localStorage + `prefers-color-scheme`: the server snapshot is the
 *   default ("system" / dark), so hydration always matches the server HTML; the client value
 *   follows immediately after.
 * - Live updates: OS appearance changes (`matchMedia` change), other tabs (`storage` event) and
 *   this tab (`setThemePreference`).
 * - Storage failures (blocked storage, private mode) are ignored: the preference then lives for
 *   this page only and "system" applies on the next load.
 */

const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const query = window.matchMedia(DARK_QUERY);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === THEME_STORAGE_KEY) listener();
  };
  query.addEventListener("change", listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    query.removeEventListener("change", listener);
    window.removeEventListener("storage", onStorage);
  };
}

let memoryPreference: ThemePreference | null = null;

function readPreference(): ThemePreference {
  try {
    return parsePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return memoryPreference ?? DEFAULT_PREFERENCE;
  }
}

function readSystemDark(): boolean {
  return window.matchMedia(DARK_QUERY).matches;
}

export function setThemePreference(preference: ThemePreference): void {
  memoryPreference = preference;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Storage unavailable: keep the in-memory value for this page.
  }
  emit();
}

/** The stored preference and a setter. Server / hydration value: "system". */
export function useThemePreference(): [ThemePreference, (preference: ThemePreference) => void] {
  const preference = useSyncExternalStore(subscribe, readPreference, () => DEFAULT_PREFERENCE);
  const set = useCallback((next: ThemePreference) => setThemePreference(next), []);
  return [preference, set];
}

/** Whether the OS prefers dark. Server / hydration value: `true` (the default theme). */
export function useSystemDark(): boolean {
  return useSyncExternalStore(subscribe, readSystemDark, () => true);
}
