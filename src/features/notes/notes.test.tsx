// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { afterEach, describe, expect, it } from "vitest";

import arCopy from "@/i18n/messages/ar/notes.json";
import enCopy from "@/i18n/messages/en/notes.json";

import { NotesPage } from "./components/NotesPage";
import {
  DEFAULT_NOTE_QUERY,
  deriveNotesStats,
  filterNotes,
  queryNotes,
  resolveNotesLibrary,
  UNAVAILABLE_NOTES_SOURCE,
} from "./model/library";
import { NOTES_FIXTURE } from "./model/notes.fixture";

/* Phase 16 (Batch 01): My Notes library. */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };
afterEach(cleanup);

function keysDeep(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keysDeep(v, prefix ? `${prefix}.${k}` : k));
}

const READY = { kind: "ready", notes: NOTES_FIXTURE } as const;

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
  it("stats and filters are derived from the current list", () => {
    expect(deriveNotesStats(NOTES_FIXTURE)).toEqual({ total: 6, linked: 2, favorites: 2 });
    const q = DEFAULT_NOTE_QUERY;
    const folderOf = (id: string) => (id === "nx-1" || id === "nx-2" ? ["f-1"] : []);
    expect(queryNotes(NOTES_FIXTURE, { ...q, folder: "f-1" }, folderOf)).toHaveLength(2);
    expect(queryNotes(NOTES_FIXTURE, { ...q, folder: "f-1" })).toHaveLength(0);
    expect(queryNotes(NOTES_FIXTURE, { ...q, course: "none" }).map((n) => n.id)).toEqual(["nx-6"]);
    expect(queryNotes(NOTES_FIXTURE, { ...q, tag: "Exam" }).map((n) => n.id)).toEqual(["nx-4"]);
    expect(queryNotes(NOTES_FIXTURE, { ...q, sort: "oldest" })[0]?.id).toBe("nx-6");
  });
  it("without the shared folder model (production) the navigator shows only all notes", () => {
    const { container } = render(<NotesPage state={READY} copy={arCopy} locale="ar" />);
    const nav = container.querySelectorAll("[data-note-folder-nav]");
    expect([...nav].map((b) => b.getAttribute("data-note-folder-nav"))).toEqual(["all"]);
    expect(container.querySelectorAll("[data-note-card]")).toHaveLength(6);
  });
});
