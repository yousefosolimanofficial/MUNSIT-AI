import { describe, expect, it } from "vitest";

import {
  createFolder,
  deleteFolder,
  updateFolder,
  type CollectionsState,
} from "@/shared/collections/collections";
import { COLLECTIONS_SEED } from "@/shared/collections/collections.fixture";

import type { Note } from "./model/library";
import {
  deriveNoteFolders,
  LEGACY_NOTE_FOLDERS,
  migrateNoteFolders,
  moveNote,
  noteFolderIds,
  NOTES_FOLDERS_MIGRATION,
  primaryNoteFolder,
} from "./model/note-folders";
import { NOTES_FIXTURE } from "./model/notes.fixture";

/* FC-02 (F-5): Notes folders read from the shared collections model. */

const D = "2026-12-12";
const EMPTY: CollectionsState = { favorites: [], folders: [] };
const L = LEGACY_NOTE_FOLDERS;

function note(id: string, extra: Partial<Note> = {}): Note {
  return {
    id,
    title: id,
    body: "",
    course: null,
    lecture: null,
    tags: [],
    updated: D,
    favorite: false,
    ...extra,
  };
}

describe("note folders migration (notes-folders-v1)", () => {
  it("creates Lectures, Personal and Exams and files each note where it used to show", () => {
    const notes = [
      note("a", { lecture: { title: "L1" } }),
      note("b"),
      note("c", { folder: "exams" }),
    ];
    const s = migrateNoteFolders(EMPTY, notes, D);
    expect(s.folders.map((f) => f.id)).toEqual([L.lectures.id, L.personal.id, L.exams.id]);
    expect(primaryNoteFolder(s, "a")).toBe(L.lectures.id);
    expect(primaryNoteFolder(s, "b")).toBe(L.personal.id);
    expect(primaryNoteFolder(s, "c")).toBe(L.exams.id);
    expect(s.migrations).toEqual([NOTES_FOLDERS_MIGRATION]);
  });

  it("is idempotent: a second run returns the same state object", () => {
    const once = migrateNoteFolders(COLLECTIONS_SEED, NOTES_FIXTURE, D);
    expect(migrateNoteFolders(once, NOTES_FIXTURE, D)).toBe(once);
  });

  it("keeps existing My Folders folders and memberships, without duplicates", () => {
    const s = migrateNoteFolders(COLLECTIONS_SEED, NOTES_FIXTURE, D);
    for (const f of COLLECTIONS_SEED.folders) {
      expect(s.folders.find((x) => x.id === f.id)?.items).toEqual(f.items);
    }
    expect(s.folders).toHaveLength(COLLECTIONS_SEED.folders.length + 3);
    for (const f of s.folders) {
      const keys = f.items.map((i) => i.key);
      expect(new Set(keys).size).toBe(keys.length);
    }
    // Every fixture note sits in exactly one former Notes folder.
    const legacyIds = new Set(Object.values(L).map((x) => x.id));
    for (const n of NOTES_FIXTURE) {
      expect(noteFolderIds(s, n.id).filter((id) => legacyIds.has(id))).toHaveLength(1);
    }
  });

  it("reuses a folder with the same name instead of creating a duplicate", () => {
    const pre = createFolder(
      EMPTY,
      { id: "mine", name: L.exams.name, description: "", color: "info" },
      D,
    );
    const s = migrateNoteFolders(pre, [note("x", { folder: "exams" })], D);
    expect(s.folders.filter((f) => f.name === L.exams.name)).toHaveLength(1);
    expect(primaryNoteFolder(s, "x")).toBe("mine");
  });

  it("does not re-add a note the user removed after the migration", () => {
    const s = migrateNoteFolders(EMPTY, [note("b")], D);
    const removed = moveNote(s, "b", L.personal.id, null, D);
    expect(primaryNoteFolder(migrateNoteFolders(removed, [note("b")], D), "b")).toBeNull();
  });
});

describe("note folder operations", () => {
  const base = migrateNoteFolders(EMPTY, [note("a"), note("b"), note("c")], D);

  it("moving keeps other folder memberships and never duplicates", () => {
    const withOther = createFolder(
      base,
      { id: "other", name: "Other", description: "", color: "sky" },
      D,
    );
    const filed = moveNote(withOther, "a", null, "other", D);
    const moved = moveNote(filed, "a", L.personal.id, L.exams.id, D);
    expect([...noteFolderIds(moved, "a")].sort()).toEqual([L.exams.id, "other"].sort());
    expect(
      moveNote(moved, "a", null, L.exams.id, D).folders.find((f) => f.id === L.exams.id)?.items,
    ).toHaveLength(1);
  });

  it("counts are derived from the current notes; deleted notes do not count", () => {
    const counts = deriveNoteFolders(base.folders, [note("a"), note("b")]);
    expect(counts.find((f) => f.id === L.personal.id)?.count).toBe(2);
  });

  it("renaming a folder renames it everywhere; deleting keeps the notes", () => {
    const renamed = updateFolder(base, L.personal.id, { name: "Renamed" }, D);
    expect(deriveNoteFolders(renamed.folders, []).find((f) => f.id === L.personal.id)?.name).toBe(
      "Renamed",
    );
    const deleted = deleteFolder(renamed, L.personal.id);
    expect(deleted.folders.some((f) => f.id === L.personal.id)).toBe(false);
    expect(primaryNoteFolder(deleted, "a")).toBeNull();
  });
});
