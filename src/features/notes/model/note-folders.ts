import {
  addToFolder,
  collectionKey,
  createFolder,
  removeFromFolder,
  type CollectionFolder,
  type CollectionsState,
} from "@/shared/collections/collections";

import type { LegacyNoteFolder, Note } from "./library";

/*
 * FC-02 (F-5): My Notes reads its folders from the shared collections model (My Folders is the
 * single source of truth for folder definitions and memberships). A note's folders are the
 * collection folders holding its `note:<id>` reference; a note may sit in several folders.
 *
 * Migration (`notes-folders-v1`, idempotent): the former fixed Notes folders (Lectures, Personal,
 * Exams) become ordinary collection folders, and every note that is in none of them is added to
 * the folder it used to show in (its explicit legacy `folder`, else Lectures when linked, else
 * Personal). It runs once per state: the marker stops it re-adding a note the user later removed.
 */

export const NOTES_FOLDERS_MIGRATION = "notes-folders-v1";

/** The former fixed Notes folders, as collection folders (names are stored data, like any folder). */
export const LEGACY_NOTE_FOLDERS: Readonly<Record<LegacyNoteFolder, { id: string; name: string }>> =
  {
    lectures: { id: "notes-lectures", name: "ملاحظات المحاضرات" },
    personal: { id: "notes-personal", name: "ملاحظات شخصية" },
    exams: { id: "notes-exams", name: "مراجعة الامتحانات" },
  };

const LEGACY_ORDER: readonly LegacyNoteFolder[] = ["lectures", "personal", "exams"];

/** The folder a note showed in before FC-02. */
export function legacyNoteFolder(note: Note): LegacyNoteFolder {
  return note.folder ?? (note.lecture ? "lectures" : "personal");
}

function sameName(a: string, b: string): boolean {
  return a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();
}

/**
 * Applies `notes-folders-v1` once. A legacy folder is reused when a folder with the same id or
 * name already exists (no duplicates); otherwise it is created. Returns `state` unchanged when the
 * migration was already applied.
 */
export function migrateNoteFolders(
  state: CollectionsState,
  notes: readonly Note[],
  date?: string,
): CollectionsState {
  if (state.migrations?.includes(NOTES_FOLDERS_MIGRATION)) return state;
  let next = state;
  const target: Partial<Record<LegacyNoteFolder, string>> = {};
  for (const legacy of [...LEGACY_ORDER].reverse()) {
    const def = LEGACY_NOTE_FOLDERS[legacy];
    const existing =
      next.folders.find((f) => f.id === def.id) ??
      next.folders.find((f) => sameName(f.name, def.name));
    if (existing) {
      target[legacy] = existing.id;
    } else {
      next = createFolder(next, { ...def, description: "", color: "sky" }, date);
      target[legacy] = def.id;
    }
  }
  const legacyIds = new Set(Object.values(target));
  for (const note of notes) {
    const key = collectionKey("note", note.id);
    const inLegacy = next.folders.some(
      (f) => legacyIds.has(f.id) && f.items.some((i) => i.key === key),
    );
    const id = target[legacyNoteFolder(note)];
    if (!inLegacy && id) next = addToFolder(next, id, [key], date);
  }
  return { ...next, migrations: [...(next.migrations ?? []), NOTES_FOLDERS_MIGRATION] };
}

/** Ids of the folders holding the note. */
export function noteFolderIds(state: CollectionsState, noteId: string): readonly string[] {
  const key = collectionKey("note", noteId);
  return state.folders.filter((f) => f.items.some((i) => i.key === key)).map((f) => f.id);
}

/** The note's first folder in My Folders order, or `null` when it is in none. */
export function primaryNoteFolder(state: CollectionsState, noteId: string): string | null {
  return noteFolderIds(state, noteId)[0] ?? null;
}

/**
 * Moves a note from `from` to `to` (`null` = no folder). Other folder memberships are kept, so a
 * note filed elsewhere in My Folders stays there.
 */
export function moveNote(
  state: CollectionsState,
  noteId: string,
  from: string | null,
  to: string | null,
  date?: string,
): CollectionsState {
  if (from === to) return state;
  const key = collectionKey("note", noteId);
  let next = state;
  if (from && next.folders.some((f) => f.id === from && f.items.some((i) => i.key === key)))
    next = removeFromFolder(next, from, [key], date);
  if (to) next = addToFolder(next, to, [key], date);
  return next;
}

export interface NoteFolderView {
  readonly id: string;
  readonly name: string;
  /** Notes of the current list in this folder. */
  readonly count: number;
}

/** Folder Navigator rows: every collection folder with its note count from the current list. */
export function deriveNoteFolders(
  folders: readonly CollectionFolder[],
  notes: readonly Note[],
): readonly NoteFolderView[] {
  const keys = new Set(notes.map((n) => collectionKey("note", n.id)));
  return folders.map((f) => ({
    id: f.id,
    name: f.name,
    count: f.items.filter((i) => keys.has(i.key)).length,
  }));
}
