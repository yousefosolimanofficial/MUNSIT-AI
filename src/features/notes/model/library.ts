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

/** Overview numbers derived from the current list (dev demo: reflects create / edit / delete). */
export function deriveNotesStats(list: readonly Note[]): NotesStats {
  return {
    total: list.length,
    linked: list.filter((n) => n.lecture !== null).length,
    favorites: list.filter((n) => n.favorite).length,
  };
}

/** Folder Navigator counts derived from the current list. */
export function deriveFolderCounts(list: readonly Note[]): Record<NoteFolder, number> {
  const counts: Record<NoteFolder, number> = {
    all: list.length,
    lectures: 0,
    personal: 0,
    exams: 0,
  };
  for (const n of list) counts[noteFolder(n)] += 1;
  return counts;
}

/** Distinct tags of the current list, in first-seen order. */
export function deriveNoteTags(list: readonly Note[]): readonly string[] {
  return [...new Set(list.flatMap((n) => n.tags))];
}

export const NOTE_SORTS = ["newest", "oldest", "title"] as const;
export type NoteSort = (typeof NOTE_SORTS)[number];
export const ALL_NOTES = "all";
/** Course filter value for notes without a course. */
export const NO_COURSE = "none";

export interface NoteQuery {
  readonly search: string;
  readonly course: string;
  readonly tag: string;
  readonly folder: NoteFolder;
  readonly sort: NoteSort;
}

export const DEFAULT_NOTE_QUERY: NoteQuery = {
  search: "",
  course: ALL_NOTES,
  tag: ALL_NOTES,
  folder: "all",
  sort: "newest",
};

/** Search, course / tag / folder filters and sort over the current list. */
export function queryNotes(list: readonly Note[], q: NoteQuery): readonly Note[] {
  const filtered = filterNotes(list, q.search, q.tag === ALL_NOTES ? null : q.tag).filter(
    (n) =>
      (q.course === ALL_NOTES || (n.course?.code ?? NO_COURSE) === q.course) &&
      (q.folder === "all" || noteFolder(n) === q.folder),
  );
  return [...filtered].sort((a, b) =>
    q.sort === "title"
      ? a.title.localeCompare(b.title, "en")
      : q.sort === "oldest"
        ? a.updated.localeCompare(b.updated)
        : b.updated.localeCompare(a.updated),
  );
}

/** A lecture offered by the Link Lecture dialog (Figma `2432:4322`). */
export interface NoteLinkLecture {
  readonly title: string;
  readonly course: string;
}

/** Returns the note moved to `folder` ("all" clears the explicit folder: derived again). */
export function withFolder(note: Note, folder: NoteFolder): Note {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { folder: _previous, ...rest } = note;
  return folder === "all" ? rest : { ...rest, folder };
}
