"use client";

import { useSyncExternalStore } from "react";

import { collectionKey, purgeItems } from "@/shared/collections/collections";
import { collectionsDemoStore } from "@/shared/collections/collections-demo-store.fixture";

import type { Summary } from "./library";

/*
 * DEVELOPMENT FIXTURE ONLY: session-local persistence for the My Summaries demo (FC-01, F-4).
 * - Stores deletions in `sessionStorage` (this tab only), like the Notes and Question Bank demo
 *   stores, so a deleted summary stays deleted after a reload and across modules. Deletion is the
 *   only summary mutation the demo supports (creation is unavailable).
 * - Nothing is sent anywhere; there is no Summaries backend contract. Production routes resolve
 *   `UNAVAILABLE_SUMMARY_SOURCE` and never read this store.
 */

const KEY = "munsit.demo.summaries.v1";
const EVENT = "munsit-demo-summaries";

interface Stored {
  readonly deleted: readonly string[];
}

const EMPTY: Stored = { deleted: [] };

let cacheRaw: string | null = null;
let cacheValue: Stored = EMPTY;

function read(): Stored {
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
    cacheValue = isStored(parsed) ? parsed : EMPTY;
  } catch {
    cacheValue = EMPTY;
  }
  return cacheValue;
}

function isStored(v: unknown): v is Stored {
  if (typeof v !== "object" || v === null) return false;
  const deleted = (v as Record<string, unknown>).deleted;
  return Array.isArray(deleted) && deleted.every((d) => typeof d === "string");
}

function write(next: Stored): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: the demo keeps working for this render only.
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

/** The seed list without this tab's deleted summaries. `enabled: false` returns the seed as-is. */
export function useDemoSummaries(seed: readonly Summary[], enabled: boolean): readonly Summary[] {
  const stored = useSyncExternalStore(
    subscribe,
    () => (enabled ? read() : EMPTY),
    () => EMPTY,
  );
  return enabled ? seed.filter((s) => !stored.deleted.includes(s.id)) : seed;
}

export const summariesDemoStore = {
  remove(id: string): void {
    const cur = read();
    if (cur.deleted.includes(id)) return;
    write({ deleted: [...cur.deleted, id] });
    // A deleted summary leaves no favourite or folder reference behind (F-3).
    collectionsDemoStore.update((s) => purgeItems(s, [collectionKey("summary", id)]));
  },
  reset(): void {
    write(EMPTY);
  },
};
