/*
 * Lecture Details model (Roadmap Phase 11, Batch 01; Figma page 05 `2173:810`).
 * No Lecture Details backend contract exists: production resolves
 * `UNAVAILABLE_LECTURE_DETAIL_SOURCE` and shows an honest unavailable notice. The shapes below are
 * UI view-models only, not an API contract; an adapter maps a future contract onto them.
 */

export const HIGHLIGHT_CATEGORIES = ["definition", "concept", "review", "example"] as const;
export type HighlightCategory = (typeof HIGHLIGHT_CATEGORIES)[number];

export interface TranscriptSegment {
  readonly text: string;
  /** Highlighted span; plain text when absent. */
  readonly category?: HighlightCategory;
}

export interface TranscriptEntry {
  readonly id: string;
  readonly startSeconds: number;
  readonly segments: readonly TranscriptSegment[];
}

export type TranscriptState =
  | { readonly kind: "ready"; readonly entries: readonly TranscriptEntry[] }
  | { readonly kind: "empty" }
  | { readonly kind: "error" };

export interface SummarySection {
  readonly id: string;
  readonly title: string;
  readonly body?: string;
  readonly bullets?: readonly string[];
}

export interface LectureHighlight {
  readonly id: string;
  readonly category: HighlightCategory;
  readonly startSeconds: number;
  readonly text: string;
}

export const QUIZ_OPTION_IDS = ["A", "B", "C", "D"] as const;
export type QuizOptionId = (typeof QUIZ_OPTION_IDS)[number];

export interface QuizQuestion {
  readonly id: string;
  readonly prompt: string;
  readonly options: readonly { readonly id: QuizOptionId; readonly text: string }[];
  readonly correctOptionId: QuizOptionId;
  readonly explanation: string;
  readonly sourceSeconds: number;
  readonly total: number;
}

export interface LectureNote {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly startSeconds: number;
}

/** Illustrative diagram drawn on a slide (Figma Slides Viewer `2294:2306`, BST sample deck). */
export type LectureSlideDiagram = "overview" | "property" | "search" | "unbalanced";

export interface LectureSlide {
  readonly id: string;
  readonly title: string;
  readonly caption: string;
  readonly diagram?: LectureSlideDiagram;
}

export interface LectureDetailHeader {
  readonly id: string;
  readonly title: string;
  readonly course: { readonly code: string; readonly name: string };
  /** ISO date. */
  readonly date: string;
  readonly durationSeconds: number;
}

export interface LectureDetail extends LectureDetailHeader {
  readonly transcript: TranscriptState;
  readonly summary: readonly SummarySection[];
  readonly highlights: readonly LectureHighlight[];
  readonly quiz: QuizQuestion;
  readonly notes: readonly LectureNote[];
  readonly slides: readonly LectureSlide[];
}

export type LectureDetailState =
  | { readonly kind: "unavailable" }
  | { readonly kind: "loading" }
  | { readonly kind: "error" }
  | { readonly kind: "processing"; readonly lecture: LectureDetailHeader }
  | { readonly kind: "ready"; readonly lecture: LectureDetail };

export interface LectureDetailSource {
  load(lectureId: string): Promise<LectureDetailState>;
}

/** Production source: no backend contract, so every lecture is honestly "unavailable". */
export const UNAVAILABLE_LECTURE_DETAIL_SOURCE: LectureDetailSource = {
  load: () => Promise.resolve({ kind: "unavailable" }),
};

export function resolveLectureDetail(
  source: LectureDetailSource,
  lectureId: string,
): Promise<LectureDetailState> {
  return source.load(lectureId);
}

/** "mm:ss" for timestamps inside a lecture (Geist Mono, LTR). */
export function formatTimestamp(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}
