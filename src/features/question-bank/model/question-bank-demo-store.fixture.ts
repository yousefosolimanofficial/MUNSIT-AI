"use client";

import { useSyncExternalStore } from "react";

import { collectionKey, purgeItems } from "@/shared/collections/collections";
import { collectionsDemoStore } from "@/shared/collections/collections-demo-store.fixture";

import type { QuestionSet, QuizAttempt } from "./library";

/*
 * DEVELOPMENT FIXTURE ONLY: session-local persistence for the Question Bank demo (Batch 02).
 * - Stores quiz attempts, duplicated sets and deletions in `sessionStorage` (this tab only).
 *   Nothing is sent anywhere; there is no Question Bank backend contract.
 * - Used only by the dev fixture routes. Production routes resolve
 *   `UNAVAILABLE_QUESTION_BANK_SOURCE` and never read this store.
 */

const KEY = "munsit.demo.questionBank.v1";
const EVENT = "munsit-demo-question-bank";

interface Stored {
  readonly attempts: Readonly<Record<string, QuizAttempt | null>>;
  readonly created: readonly QuestionSet[];
  readonly deleted: readonly string[];
}

const EMPTY: Stored = { attempts: {}, created: [], deleted: [] };

let cacheRaw: string | null = null;
let cacheValue: Stored = EMPTY;

function isStored(v: unknown): v is Stored {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.attempts === "object" &&
    o.attempts !== null &&
    Array.isArray(o.created) &&
    Array.isArray(o.deleted)
  );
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

export interface QuestionBankDemoData {
  readonly sets: readonly QuestionSet[];
  readonly attempts: Readonly<Record<string, QuizAttempt>>;
}

function merge(
  seedSets: readonly QuestionSet[],
  seedAttempts: Readonly<Record<string, QuizAttempt>>,
  stored: Stored,
): QuestionBankDemoData {
  const sets = [...stored.created, ...seedSets].filter((s) => !stored.deleted.includes(s.id));
  const attempts: Record<string, QuizAttempt> = {};
  for (const s of sets) {
    const override = stored.attempts[s.id];
    const a = override === undefined ? seedAttempts[s.id] : override;
    if (a) attempts[s.id] = a;
  }
  return { sets, attempts };
}

/** Seed data with this tab's demo changes applied. `enabled: false` returns the seed as-is. */
export function useQuestionBankDemo(
  seedSets: readonly QuestionSet[],
  seedAttempts: Readonly<Record<string, QuizAttempt>>,
  enabled: boolean,
): QuestionBankDemoData {
  const stored = useSyncExternalStore(
    subscribe,
    () => (enabled ? read() : EMPTY),
    () => EMPTY,
  );
  return merge(seedSets, seedAttempts, enabled ? stored : EMPTY);
}

let counter = 0;

export const questionBankDemoStore = {
  saveAttempt(attempt: QuizAttempt): void {
    const cur = read();
    write({ ...cur, attempts: { ...cur.attempts, [attempt.setId]: attempt } });
  },
  clearAttempt(setId: string): void {
    const cur = read();
    write({ ...cur, attempts: { ...cur.attempts, [setId]: null } });
  },
  duplicate(set: QuestionSet, title: string): QuestionSet {
    const cur = read();
    counter += 1;
    const copy: QuestionSet = {
      ...set,
      id: `local-${Date.now().toString(36)}-${counter}`,
      title,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    write({ ...cur, created: [copy, ...cur.created] });
    return copy;
  },
  remove(id: string): void {
    const cur = read();
    if (cur.deleted.includes(id)) return;
    write({ ...cur, deleted: [...cur.deleted, id] });
    // FC-01 (F-3): a deleted set leaves no favourite or folder reference behind.
    collectionsDemoStore.update((st) => purgeItems(st, [collectionKey("questions", id)]));
  },
  reset(): void {
    write(EMPTY);
  },
};
