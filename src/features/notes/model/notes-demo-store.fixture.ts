"use client";

import { useEffect, useSyncExternalStore } from "react";

import {
  collectionKey,
  isFavorite,
  purgeItems,
  setFavorite,
} from "@/shared/collections/collections";
import {
  collectionsDemoStore,
  useDemoCollections,
} from "@/shared/collections/collections-demo-store.fixture";

import type { Note } from "./library";
import { migrateNoteFolders } from "./note-folders";

/*
 * DEVELOPMENT FIXTURE ONLY: session-local persistence for the My Notes demo (Batch 01).
 * - Stores edits, new notes and deletions in `sessionStorage` (this tab only; cleared when the tab
 *   closes). Nothing is sent anywhere; there is no Notes backend contract.
 * - Used only by the dev fixture pages (`/dev/fixtures/notes`, `/dev/fixtures/note-editor`).
 *   Production routes resolve `UNAVAILABLE_NOTES_SOURCE` and never read this store.
 */

const KEY = "munsit.demo.notes.v1";
const EVENT = "munsit-demo-notes";

interface Stored {
  readonly upserts: Readonly<Record<string, Note>>;
  readonly deleted: readonly string[];
  /** Ids in creation order (newest last) for notes that are not in the seed. */
  readonly created: readonly string[];
}

const EMPTY: Stored = { upserts: {}, deleted: [], created: [] };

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
  const o = v as Record<string, unknown>;
  return (
    typeof o.upserts === "object" &&
    o.upserts !== null &&
    Array.isArray(o.deleted) &&
    Array.isArray(o.created)
  );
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

function merge(seed: readonly Note[], stored: Stored): readonly Note[] {
  const fromSeed = seed
    .filter((n) => !stored.deleted.includes(n.id))
    .map((n) => stored.upserts[n.id] ?? n);
  const created = [...stored.created]
    .reverse()
    .filter((id) => !stored.deleted.includes(id))
    .map((id) => stored.upserts[id])
    .filter((n): n is Note => n !== undefined);
  return [...created, ...fromSeed];
}

/**
 * The seed list with this tab's demo edits applied. `enabled: false` returns the seed as-is.
 * Batch 05: the favourite flag comes from the shared collections demo store (one source of truth
 * for Notes, Favorites and My Folders).
 */
export function useDemoNotes(seed: readonly Note[], enabled: boolean): readonly Note[] {
  const stored = useSyncExternalStore(
    subscribe,
    () => (enabled ? read() : EMPTY),
    () => EMPTY,
  );
  const collections = useDemoCollections(enabled);
  // FC-02 (F-5): move the former fixed Notes folders into the shared collections model once per
  // session (idempotent; a no-op once `notes-folders-v1` is recorded). Deleted notes are skipped.
  useEffect(() => {
    if (!enabled) return;
    collectionsDemoStore.update((s) => migrateNoteFolders(s, merge(seed, read())));
  }, [enabled, seed, collections]);
  return enabled
    ? merge(seed, stored).map((n) => ({
        ...n,
        favorite: isFavorite(collections, collectionKey("note", n.id)),
      }))
    : seed;
}

/** Sets a note's favourite flag in the shared collections demo store. */
export function setDemoNoteFavorite(id: string, on: boolean): void {
  collectionsDemoStore.update((s) => setFavorite(s, collectionKey("note", id), on));
}

/** `true` once the client store has been read (server render returns `false`). */
export function useDemoHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

let counter = 0;

export const demoNotesStore = {
  /** Creates (when `note.id` is empty) or updates a note; returns the stored note. */
  save(note: Note): Note {
    const current = read();
    const isNew = note.id === "";
    counter += 1;
    const id = isNew ? `local-${Date.now().toString(36)}-${counter}` : note.id;
    const saved: Note = { ...note, id };
    write({
      upserts: { ...current.upserts, [id]: saved },
      deleted: current.deleted.filter((d) => d !== id),
      created: isNew ? [...current.created, id] : current.created,
    });
    return saved;
  },
  remove(id: string): void {
    const current = read();
    if (current.deleted.includes(id)) return;
    write({ ...current, deleted: [...current.deleted, id] });
    // FC-01 (F-3): a deleted note leaves no favourite or folder reference behind.
    collectionsDemoStore.update((s) => purgeItems(s, [collectionKey("note", id)]));
  },
  reset(): void {
    write(EMPTY);
  },
};
