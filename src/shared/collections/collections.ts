/*
 * Collections (Batch 05, Phases 18 Favorites and 19 My Folders): the one shared model for
 * favourites and folders across modules. Figma page 12 (Organization note) and page 13 state that
 * favourites and folders hold REFERENCES: removing from a folder or from favourites never deletes
 * the original content, deleting a folder never deletes its items, and an item appears at most once
 * per folder.
 *
 * Pure functions only: no storage, no backend. There is no favourites or folders API contract;
 * production routes show honest unavailable states.
 */

import type { useGuardedRouter } from "@/shared/hooks/useNavigationGuard";

/** A typed app route (built from ROUTES by the dev fixture layer); usable by Link and router.push. */
export type CollectionHref = Parameters<ReturnType<typeof useGuardedRouter>["push"]>[0];

export const COLLECTION_TYPES = ["lecture", "summary", "questions", "note"] as const;
export type CollectionType = (typeof COLLECTION_TYPES)[number];
export type CollectionKey = `${CollectionType}:${string}`;

export function collectionKey(type: CollectionType, id: string): CollectionKey {
  return `${type}:${id}`;
}

export function parseCollectionKey(key: string): { type: CollectionType; id: string } | null {
  const at = key.indexOf(":");
  const type = COLLECTION_TYPES.find((t) => t === key.slice(0, at));
  return type && at > 0 ? { type, id: key.slice(at + 1) } : null;
}

/** Figma Folder Color Selector (`2449:721`): the four approved brand colours. */
export const FOLDER_COLORS = ["sky", "cobalt", "info", "success"] as const;
export type FolderColor = (typeof FOLDER_COLORS)[number];

export interface FolderEntry {
  readonly key: CollectionKey;
  /** ISO date the item was added. */
  readonly added: string;
}

export interface CollectionFolder {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly color: FolderColor;
  /** ISO date of the last change. */
  readonly updated: string;
  readonly items: readonly FolderEntry[];
}

export interface FavoriteEntry {
  readonly key: CollectionKey;
  /** ISO date it was saved. */
  readonly saved: string;
}

export interface CollectionsState {
  readonly favorites: readonly FavoriteEntry[];
  readonly folders: readonly CollectionFolder[];
  /** One-time data migrations already applied to this state (FC-02: `notes-folders-v1`). */
  readonly migrations?: readonly string[];
}

/** Display data for one referenced item (built from each module's own data). */
export type CollectionMeta =
  | { readonly kind: "lecture"; readonly durationSeconds: number | null; readonly ready: boolean }
  | { readonly kind: "summary"; readonly summaryType: "short" | "detailed" | "keyPoints" }
  | {
      readonly kind: "questions";
      readonly count: number;
      readonly difficulty: "easy" | "medium" | "hard" | "mixed";
    }
  | { readonly kind: "note"; readonly startSeconds: number | null; readonly linked: boolean };

export interface CollectionCourse {
  readonly code: string | null;
  readonly name: string;
}

/** Filter key for a course: its code, or its name when it has no code. */
export function courseKey(course: CollectionCourse): string {
  return course.code ?? course.name;
}

/** "CODE — Name", or just the name when there is no code. */
export function courseLabel(course: CollectionCourse): string {
  return course.code ? `${course.code} — ${course.name}` : course.name;
}

export interface CollectionItem {
  readonly key: CollectionKey;
  readonly type: CollectionType;
  readonly title: string;
  /** `code` is `null` when the source has no course code (never invented). */
  readonly course: CollectionCourse | null;
  /** Source lecture title, when the item belongs to one. */
  readonly lectureTitle: string | null;
  readonly description: string;
  readonly meta: CollectionMeta;
  /** Where "open original" goes; `null` when the original cannot be opened. */
  readonly href: CollectionHref | null;
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/* ---------- favourites ---------- */

export function isFavorite(state: CollectionsState, key: string): boolean {
  return state.favorites.some((f) => f.key === key);
}

export function setFavorite(
  state: CollectionsState,
  key: CollectionKey,
  on: boolean,
  date = today(),
): CollectionsState {
  const has = isFavorite(state, key);
  if (on === has) return state;
  return {
    ...state,
    favorites: on
      ? [{ key, saved: date }, ...state.favorites]
      : state.favorites.filter((f) => f.key !== key),
  };
}

/* ---------- folders ---------- */

export type FolderNameError = "required" | "duplicate";

export function validateFolderName(
  name: string,
  folders: readonly CollectionFolder[],
  exceptId?: string,
): FolderNameError | null {
  const n = name.trim();
  if (n === "") return "required";
  const lower = n.toLocaleLowerCase();
  return folders.some((f) => f.id !== exceptId && f.name.trim().toLocaleLowerCase() === lower)
    ? "duplicate"
    : null;
}

export function foldersContaining(
  state: CollectionsState,
  key: string,
): readonly CollectionFolder[] {
  return state.folders.filter((f) => f.items.some((i) => i.key === key));
}

function mapFolder(
  state: CollectionsState,
  id: string,
  fn: (f: CollectionFolder) => CollectionFolder,
): CollectionsState {
  return { ...state, folders: state.folders.map((f) => (f.id === id ? fn(f) : f)) };
}

export function createFolder(
  state: CollectionsState,
  input: { id: string; name: string; description: string; color: FolderColor },
  date = today(),
): CollectionsState {
  const folder: CollectionFolder = {
    id: input.id,
    name: input.name.trim(),
    description: input.description.trim(),
    color: input.color,
    updated: date,
    items: [],
  };
  return { ...state, folders: [folder, ...state.folders] };
}

export function updateFolder(
  state: CollectionsState,
  id: string,
  patch: Partial<Pick<CollectionFolder, "name" | "description" | "color">>,
  date = today(),
): CollectionsState {
  return mapFolder(state, id, (f) => ({
    ...f,
    ...patch,
    name: patch.name !== undefined ? patch.name.trim() : f.name,
    updated: date,
  }));
}

/** Deletes the folder only: its items stay in their own modules (and in favourites). */
export function deleteFolder(state: CollectionsState, id: string): CollectionsState {
  return { ...state, folders: state.folders.filter((f) => f.id !== id) };
}

/** Adds references; an item already in the folder is skipped (no duplicates). */
export function addToFolder(
  state: CollectionsState,
  id: string,
  keys: readonly CollectionKey[],
  date = today(),
): CollectionsState {
  return mapFolder(state, id, (f) => {
    const fresh = keys.filter((k, i) => keys.indexOf(k) === i && !f.items.some((x) => x.key === k));
    return fresh.length === 0
      ? f
      : { ...f, updated: date, items: [...fresh.map((key) => ({ key, added: date })), ...f.items] };
  });
}

export function removeFromFolder(
  state: CollectionsState,
  id: string,
  keys: readonly string[],
  date = today(),
): CollectionsState {
  return mapFolder(state, id, (f) => ({
    ...f,
    updated: date,
    items: f.items.filter((i) => !keys.includes(i.key)),
  }));
}

/** Moves references from one folder to another (Figma: removed from the current one, added once). */
export function moveBetweenFolders(
  state: CollectionsState,
  from: string,
  to: string,
  keys: readonly CollectionKey[],
  date = today(),
): CollectionsState {
  if (from === to) return state;
  return addToFolder(removeFromFolder(state, from, keys, date), to, keys, date);
}

/**
 * Removes every reference to deleted originals: their favourites and folder memberships (FC-01,
 * F-3). Folder `updated` dates change only for folders that actually lost an item.
 */
export function purgeItems(
  state: CollectionsState,
  keys: readonly string[],
  date = today(),
): CollectionsState {
  if (keys.length === 0) return state;
  const favorites = state.favorites.filter((f) => !keys.includes(f.key));
  let changed = favorites.length !== state.favorites.length;
  const folders = state.folders.map((f) => {
    const items = f.items.filter((i) => !keys.includes(i.key));
    if (items.length === f.items.length) return f;
    changed = true;
    return { ...f, items, updated: date };
  });
  return changed ? { ...state, favorites, folders } : state;
}

export interface TypeCounts {
  readonly all: number;
  readonly lecture: number;
  readonly summary: number;
  readonly questions: number;
  readonly note: number;
}

export function countByType(keys: readonly string[]): TypeCounts {
  const types = keys.map((k) => parseCollectionKey(k)?.type);
  const n = (t: CollectionType) => types.filter((x) => x === t).length;
  return {
    all: keys.length,
    lecture: n("lecture"),
    summary: n("summary"),
    questions: n("questions"),
    note: n("note"),
  };
}

export const COLLECTION_SORTS = ["newest", "oldest", "name"] as const;
export type CollectionSort = (typeof COLLECTION_SORTS)[number];

/** Items present in the catalog (an unknown key — e.g. deleted original — is dropped from views). */
export function resolveItems<T extends { key: string }>(
  entries: readonly T[],
  catalog: readonly CollectionItem[],
): (T & { item: CollectionItem })[] {
  return entries.flatMap((e) => {
    const item = catalog.find((c) => c.key === e.key);
    return item ? [{ ...e, item }] : [];
  });
}

export function formatCollectionDate(iso: string, locale: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime())
    ? iso
    : new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ar-EG-u-nu-latn", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(d);
}

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

export function fillTemplate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? m));
}
