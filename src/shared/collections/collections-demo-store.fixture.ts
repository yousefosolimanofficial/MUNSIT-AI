"use client";

import { useSyncExternalStore } from "react";

import { isFavorite, setFavorite, type CollectionKey, type CollectionsState } from "./collections";
import { COLLECTIONS_SEED } from "./collections.fixture";

/*
 * DEVELOPMENT FIXTURE ONLY (Batch 05): one session-local store for favourites and folders, shared
 * by every module's dev demo (Lecture Details, Summaries, Notes, Favorites, My Folders), so a star
 * toggled anywhere shows up everywhere. `sessionStorage` (this tab only); nothing is sent anywhere.
 * Production routes never enable it (`enabled: false` returns an empty state and writes nothing).
 */

const KEY = "munsit.demo.collections.v1";
const EVENT = "munsit-demo-collections";
const EMPTY: CollectionsState = { favorites: [], folders: [] };

let cacheRaw: string | null | undefined;
let cacheValue: CollectionsState = COLLECTIONS_SEED;

function isState(v: unknown): v is CollectionsState {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    Array.isArray(o.favorites) &&
    Array.isArray(o.folders) &&
    (o.migrations === undefined || Array.isArray(o.migrations))
  );
}

function read(): CollectionsState {
  let raw: string | null = null;
  try {
    raw = window.sessionStorage.getItem(KEY);
  } catch {
    raw = null;
  }
  if (raw === cacheRaw) return cacheValue;
  cacheRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    cacheValue = isState(parsed) ? parsed : COLLECTIONS_SEED;
  } catch {
    cacheValue = COLLECTIONS_SEED;
  }
  return cacheValue;
}

function write(next: CollectionsState): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: keep the change in memory for this page.
    cacheRaw = undefined;
    cacheValue = next;
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export const collectionsDemoStore = {
  get: (): CollectionsState => read(),
  /** Applies a pure update (see `collections.ts`) and returns the previous state (for undo). */
  update(fn: (s: CollectionsState) => CollectionsState): CollectionsState {
    const prev = read();
    const next = fn(prev);
    // No-op updates (e.g. an already-applied migration) write nothing and notify nobody.
    if (next !== prev) write(next);
    return prev;
  },
  replace(next: CollectionsState): void {
    write(next);
  },
  reset(): void {
    try {
      window.sessionStorage.removeItem(KEY);
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event(EVENT));
  },
};

/** The demo state; the server render (and `enabled: false`) sees the seed / empty state. */
export function useDemoCollections(enabled: boolean): CollectionsState {
  return useSyncExternalStore(
    subscribe,
    () => (enabled ? read() : EMPTY),
    () => (enabled ? COLLECTIONS_SEED : EMPTY),
  );
}

/** Favourite flag for one item in a module's dev demo. `enabled: false` → never favourite. */
export function useDemoFavorite(
  key: CollectionKey,
  enabled: boolean,
): readonly [boolean, (on: boolean) => void] {
  const state = useDemoCollections(enabled);
  return [
    enabled && isFavorite(state, key),
    (on: boolean) => {
      if (enabled) collectionsDemoStore.update((s) => setFavorite(s, key, on));
    },
  ] as const;
}
