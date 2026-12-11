/*
 * My Summaries model (Roadmap Phase 14, Batch 01; Figma page 08 `2309:12689`).
 * No Summaries backend contract exists: production resolves `UNAVAILABLE_SUMMARY_SOURCE` and shows
 * an honest unavailable notice. These shapes are UI view-models, not an API contract.
 */

export const SUMMARY_TYPES = ["short", "detailed", "keyPoints"] as const;
export type SummaryType = (typeof SUMMARY_TYPES)[number];

export interface Summary {
  readonly id: string;
  readonly title: string;
  readonly course: { readonly code: string; readonly name: string };
  readonly lectureTitle: string;
  readonly preview: string;
  /** ISO date. */
  readonly date: string;
  readonly type: SummaryType;
  readonly favorite: boolean;
}

export interface SummaryStats {
  readonly total: number;
  readonly courses: number;
  readonly saved: number;
}

export type SummaryLibraryState =
  | { readonly kind: "unavailable" }
  | { readonly kind: "loading" }
  | { readonly kind: "error" }
  | {
      readonly kind: "ready";
      readonly summaries: readonly Summary[];
      readonly stats: SummaryStats;
    };

export interface SummaryLibrarySource {
  load(): Promise<SummaryLibraryState>;
}

export const UNAVAILABLE_SUMMARY_SOURCE: SummaryLibrarySource = {
  load: () => Promise.resolve({ kind: "unavailable" }),
};

export function resolveSummaryLibrary(source: SummaryLibrarySource): Promise<SummaryLibraryState> {
  return source.load();
}

/** Local, case-insensitive search over title, course, lecture and preview. */
export function filterSummaries(list: readonly Summary[], query: string): readonly Summary[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter((s) =>
    [s.title, s.course.code, s.course.name, s.lectureTitle, s.preview].some((v) =>
      v.toLowerCase().includes(q),
    ),
  );
}

export const SUMMARY_SORTS = ["newest", "oldest", "name"] as const;
export type SummarySort = (typeof SUMMARY_SORTS)[number];
export const ALL_SUMMARIES = "all";

export interface SummaryQuery {
  readonly search: string;
  /** Course code, or `ALL_SUMMARIES`. */
  readonly course: string;
  readonly type: SummaryType | typeof ALL_SUMMARIES;
  readonly sort: SummarySort;
}

export const DEFAULT_SUMMARY_QUERY: SummaryQuery = {
  search: "",
  course: ALL_SUMMARIES,
  type: ALL_SUMMARIES,
  sort: "newest",
};

/** Local search, course / type filters and sort over the loaded list. */
export function querySummaries(list: readonly Summary[], q: SummaryQuery): readonly Summary[] {
  const filtered = filterSummaries(list, q.search).filter(
    (s) =>
      (q.course === ALL_SUMMARIES || s.course.code === q.course) &&
      (q.type === ALL_SUMMARIES || s.type === q.type),
  );
  return [...filtered].sort((a, b) =>
    q.sort === "name"
      ? a.title.localeCompare(b.title, "en")
      : q.sort === "oldest"
        ? a.date.localeCompare(b.date)
        : b.date.localeCompare(a.date),
  );
}

/** Unique courses of the loaded list, in first-seen order. */
export function summaryCourses(list: readonly Summary[]): readonly Summary["course"][] {
  const seen = new Map<string, Summary["course"]>();
  for (const s of list) if (!seen.has(s.course.code)) seen.set(s.course.code, s.course);
  return [...seen.values()];
}

/** Overview numbers derived from the loaded list (total, distinct courses, favourites). */
export function deriveSummaryStats(list: readonly Summary[]): SummaryStats {
  return {
    total: list.length,
    courses: summaryCourses(list).length,
    saved: list.filter((s) => s.favorite).length,
  };
}

/** A lecture that can be summarised (Create Summary modal, Figma `2391:3821`). */
export interface SummaryCreateLecture {
  readonly id: string;
  readonly title: string;
  readonly course: string;
  /** Summary type that already exists for this lecture, if any. */
  readonly existing: SummaryType | null;
}
