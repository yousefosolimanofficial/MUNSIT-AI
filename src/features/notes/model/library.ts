/*
 * My Notes model (Roadmap Phase 16, Batch 01; Figma page 10 `2309:12691`).
 * No Notes backend contract exists: production resolves `UNAVAILABLE_NOTES_SOURCE` and shows an
 * honest unavailable notice. These shapes are UI view-models, not an API contract.
 */

export interface Note {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  /** `null`: the note has no course ("بدون مادة"). */
  readonly course: { readonly code: string; readonly name: string } | null;
  /** `null`: the note is not linked to a lecture. */
  readonly lecture: { readonly title: string; readonly startSeconds?: number } | null;
  readonly tags: readonly string[];
  /** ISO date of the last edit. */
  readonly updated: string;
  readonly favorite: boolean;
  /** Folder the note lives in; absent → derived (`lectures` when linked, else `personal`). */
  readonly folder?: NoteFolderId;
}

export const NOTE_FOLDERS = ["all", "lectures", "personal", "exams"] as const;
export type NoteFolder = (typeof NOTE_FOLDERS)[number];
/** A real folder (not the "all notes" view). */
export type NoteFolderId = Exclude<NoteFolder, "all">;
export const NOTE_FOLDER_IDS: readonly NoteFolderId[] = ["lectures", "personal", "exams"];

export function noteFolder(note: Note): NoteFolderId {
  return note.folder ?? (note.lecture ? "lectures" : "personal");
}

export interface NotesStats {
  readonly total: number;
  readonly linked: number;
  readonly favorites: number;
}

export type NotesLibraryState =
  | { readonly kind: "unavailable" }
  | { readonly kind: "loading" }
  | { readonly kind: "error" }
  | {
      readonly kind: "ready";
      readonly notes: readonly Note[];
      readonly stats: NotesStats;
      readonly folderCounts: Readonly<Record<NoteFolder, number>>;
      readonly tags: readonly string[];
    };

export interface NotesLibrarySource {
  load(): Promise<NotesLibraryState>;
}

export const UNAVAILABLE_NOTES_SOURCE: NotesLibrarySource = {
  load: () => Promise.resolve({ kind: "unavailable" }),
};

export function resolveNotesLibrary(source: NotesLibrarySource): Promise<NotesLibraryState> {
  return source.load();
}

/** Local search over title, body, course, lecture and tags; optional tag filter. */
export function filterNotes(
  list: readonly Note[],
  query: string,
  tag: string | null = null,
): readonly Note[] {
  const q = query.trim().toLowerCase();
  return list.filter((n) => {
    if (tag && !n.tags.includes(tag)) return false;
    if (!q) return true;
    return [n.title, n.body, n.course?.code, n.course?.name, n.lecture?.title, ...n.tags].some(
      (v) => v?.toLowerCase().includes(q),
    );
  });
}
