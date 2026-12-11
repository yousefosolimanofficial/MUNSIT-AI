// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { afterEach, describe, expect, it } from "vitest";

import arCopy from "@/i18n/messages/ar/notes.json";
import enCopy from "@/i18n/messages/en/notes.json";

import { NotesPage } from "./components/NotesPage";
import {
  DEFAULT_NOTE_QUERY,
  deriveFolderCounts,
  deriveNotesStats,
  filterNotes,
  noteFolder,
  queryNotes,
  resolveNotesLibrary,
  UNAVAILABLE_NOTES_SOURCE,
  withFolder,
} from "./model/library";
import {
  NOTE_FOLDER_COUNTS_FIXTURE,
  NOTE_TAGS_FIXTURE,
  NOTES_FIXTURE,
  NOTES_STATS_FIXTURE,
} from "./model/notes.fixture";

/* Phase 16 (Batch 01): My Notes library. */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };
afterEach(cleanup);

function keysDeep(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keysDeep(v, prefix ? `${prefix}.${k}` : k));
}

const READY = {
  kind: "ready",
  notes: NOTES_FIXTURE,
  stats: NOTES_STATS_FIXTURE,
  folderCounts: NOTE_FOLDER_COUNTS_FIXTURE,
  tags: NOTE_TAGS_FIXTURE,
} as const;

describe("notes", () => {
  it("copy is verbatim and locales match", () => {
    expect(arCopy.title).toBe("ملاحظاتي الذكية");
    expect(arCopy.card.unlinked).toBe("غير مرتبطة بمحاضرة");
    expect(keysDeep(enCopy)).toEqual(keysDeep(arCopy));
  });
  it("production source is unavailable and renders no cards", async () => {
    const state = await resolveNotesLibrary(UNAVAILABLE_NOTES_SOURCE);
    expect(state).toEqual({ kind: "unavailable" });
    const { container } = render(<NotesPage state={state} copy={arCopy} locale="ar" />);
    expect(screen.getByText(arCopy.states.unavailable)).toBeTruthy();
    expect(container.querySelectorAll("[data-note-card]")).toHaveLength(0);
  });
  it("search and tag chips filter locally", () => {
    expect(filterNotes(NOTES_FIXTURE, "", "Exam")).toHaveLength(1);
    expect(filterNotes(NOTES_FIXTURE, "avl")).toHaveLength(1);
    const { container } = render(<NotesPage state={READY} copy={arCopy} locale="ar" />);
    expect(container.querySelectorAll("[data-note-card]")).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: "Important" }));
    expect(container.querySelectorAll("[data-note-card]")).toHaveLength(1);
  });
  it("has no axe violations", async () => {
    const { container } = render(<NotesPage state={READY} copy={arCopy} locale="ar" />);
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
  });
  it("stats, folder counts and filters are derived from the current list", () => {
    expect(deriveNotesStats(NOTES_FIXTURE)).toEqual({ total: 6, linked: 2, favorites: 2 });
    expect(deriveFolderCounts(NOTES_FIXTURE)).toEqual({
      all: 6,
      lectures: 2,
      personal: 4,
      exams: 0,
    });
    const q = DEFAULT_NOTE_QUERY;
    expect(queryNotes(NOTES_FIXTURE, { ...q, folder: "lectures" })).toHaveLength(2);
    expect(queryNotes(NOTES_FIXTURE, { ...q, course: "none" }).map((n) => n.id)).toEqual(["nx-6"]);
    expect(queryNotes(NOTES_FIXTURE, { ...q, tag: "Exam" }).map((n) => n.id)).toEqual(["nx-4"]);
    expect(queryNotes(NOTES_FIXTURE, { ...q, sort: "oldest" })[0]?.id).toBe("nx-6");
  });
  it("moving to a folder sets it; 'all' falls back to the derived folder", () => {
    const note = NOTES_FIXTURE[0];
    if (!note) throw new Error("fixture");
    const moved = withFolder(note, "exams");
    expect(noteFolder(moved)).toBe("exams");
    expect(noteFolder(withFolder(moved, "all"))).toBe("lectures");
  });
  it("folder navigator filters the grid", () => {
    const { container } = render(<NotesPage state={READY} copy={arCopy} locale="ar" />);
    fireEvent.click(container.querySelector('[data-note-folder-nav="lectures"]') as HTMLElement);
    expect(container.querySelectorAll("[data-note-card]")).toHaveLength(2);
  });
});
