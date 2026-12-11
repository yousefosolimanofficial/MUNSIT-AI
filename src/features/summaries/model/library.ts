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
