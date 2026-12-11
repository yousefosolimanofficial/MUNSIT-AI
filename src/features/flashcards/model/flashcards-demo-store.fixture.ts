"use client";

import { useSyncExternalStore } from "react";

import type { Deck, DeckProgress } from "./library";

/*
 * DEVELOPMENT FIXTURE ONLY: session-local persistence for the Flashcards demo (Batch 02).
 * Stores card ratings and deck deletions in `sessionStorage` (this tab only). Nothing is sent
 * anywhere. Used only by the dev fixture routes; production never reads this store.
 */

const KEY = "munsit.demo.flashcards.v1";
const EVENT = "munsit-demo-flashcards";

interface Stored {
  /** Deck id → full progress (replaces the seed progress for that deck). */
  readonly progress: Readonly<Record<string, DeckProgress>>;
  readonly deleted: readonly string[];
}

const EMPTY: Stored = { progress: {}, deleted: [] };
let cacheRaw: string | null = null;
let cacheValue: Stored = EMPTY;

function isStored(v: unknown): v is Stored {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return typeof o.progress === "object" && o.progress !== null && Array.isArray(o.deleted);
}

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

function write(next: Stored): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: the demo keeps working for this render only.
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

export interface FlashcardsDemoData {
  readonly decks: readonly Deck[];
  readonly progress: Readonly<Record<string, DeckProgress>>;
}

export function useFlashcardsDemo(
  seedDecks: readonly Deck[],
  seedProgress: Readonly<Record<string, DeckProgress>>,
  enabled: boolean,
): FlashcardsDemoData {
  const stored = useSyncExternalStore(
    subscribe,
    () => (enabled ? read() : EMPTY),
    () => EMPTY,
  );
  const s = enabled ? stored : EMPTY;
  return {
    decks: seedDecks.filter((d) => !s.deleted.includes(d.id)),
    progress: { ...seedProgress, ...s.progress },
  };
}

export const flashcardsDemoStore = {
  saveProgress(deckId: string, progress: DeckProgress): void {
    const cur = read();
    write({ ...cur, progress: { ...cur.progress, [deckId]: progress } });
  },
  remove(id: string): void {
    const cur = read();
    if (!cur.deleted.includes(id)) write({ ...cur, deleted: [...cur.deleted, id] });
  },
  reset(): void {
    write(EMPTY);
  },
};
