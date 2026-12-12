"use client";

import { useCallback, useSyncExternalStore } from "react";

/*
 * Learning preferences (Phase 20, Batch 04): defaults for the AI Tutor, quizzes and summaries.
 * Stored on this device only (localStorage, `munsit-learning-preferences`) — there is no account
 * backend yet. Same pattern as the theme store (`src/shared/theme/useTheme.ts`): the server /
 * hydration snapshot is the defaults; other tabs follow through the `storage` event. Modules read
 * the values as defaults only; nothing here changes existing content.
 */

export const LEARNING_PREFERENCES_KEY = "munsit-learning-preferences";

export const PREFERENCE_OPTIONS = {
  explanationLanguage: ["ar", "en", "content"],
  avatar: ["adam", "nour", "munsit"],
  level: ["simple", "medium", "advanced"],
  style: ["steps", "examples", "quick"],
  quizMode: ["practice", "exam"],
  difficulty: ["easy", "medium", "hard", "mixed"],
  // FC-02 (F-10): `short` is the canonical internal summary type (same as Summaries). Internal
  // frontend decision only, not an API contract; legacy stored `brief` is read as `short`.
  summaryType: ["short", "detailed", "keyPoints"],
} as const;

type Options = typeof PREFERENCE_OPTIONS;
export type LearningPreferences = { [K in keyof Options]: Options[K][number] };

export const DEFAULT_LEARNING_PREFERENCES: LearningPreferences = {
  explanationLanguage: "ar",
  avatar: "adam",
  level: "simple",
  style: "steps",
  quizMode: "practice",
  difficulty: "easy",
  summaryType: "short",
};

/** Values stored before FC-02, mapped to their canonical value when read. */
const LEGACY_VALUES: {
  readonly [K in keyof Options]?: Readonly<Record<string, Options[K][number]>>;
} = { summaryType: { brief: "short" } };

/**
 * Keeps only known keys with allowed values (legacy values normalized, e.g. `brief` → `short`);
 * anything else falls back to the default.
 */
export function parseLearningPreferences(raw: unknown): LearningPreferences {
  let value: unknown = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      value = null;
    }
  }
  const source =
    typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  const result = { ...DEFAULT_LEARNING_PREFERENCES };
  for (const key of Object.keys(PREFERENCE_OPTIONS) as (keyof Options)[]) {
    const raw = source[key];
    const candidate = (typeof raw === "string" && LEGACY_VALUES[key]?.[raw]) || raw;
    if ((PREFERENCE_OPTIONS[key] as readonly unknown[]).includes(candidate)) {
      (result as Record<string, unknown>)[key] = candidate;
    }
  }
  return result;
}

const listeners = new Set<() => void>();
let memory: string | null = null;
let cachedRaw: string | null | undefined;
let cached: LearningPreferences = DEFAULT_LEARNING_PREFERENCES;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === LEARNING_PREFERENCES_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function read(): LearningPreferences {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(LEARNING_PREFERENCES_KEY);
  } catch {
    raw = memory;
  }
  // Stable snapshot for useSyncExternalStore: a new object only when the stored text changes.
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseLearningPreferences(raw);
  }
  return cached;
}

export function saveLearningPreferences(next: LearningPreferences): void {
  const raw = JSON.stringify(next);
  memory = raw;
  try {
    window.localStorage.setItem(LEARNING_PREFERENCES_KEY, raw);
  } catch {
    // Storage unavailable: keep the in-memory value for this page.
  }
  for (const listener of listeners) listener();
}

/** Stored learning preferences and a saver. Server / hydration value: the defaults. */
export function useLearningPreferences(): [
  LearningPreferences,
  (next: LearningPreferences) => void,
] {
  const value = useSyncExternalStore(subscribe, read, () => DEFAULT_LEARNING_PREFERENCES);
  const save = useCallback((next: LearningPreferences) => saveLearningPreferences(next), []);
  return [value, save];
}
