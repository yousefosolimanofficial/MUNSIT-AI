import type { StatusBadgeStatus } from "@/shared/ui/Badge";

/*
 * Lecture Library data contract (Phase 10, P10-1; owner decision D-P10-3).
 *
 * No Lectures backend contract is confirmed, so the route uses `UNAVAILABLE_LECTURE_SOURCE` and
 * shows an honest "unavailable" notice. It never shows sample lectures and never infers an empty
 * library from missing data. Labelled development fixtures exist only for the dev fixture page.
 * A future adapter implements `LectureLibrarySource` against a confirmed contract.
 */

/** The four Figma processing statuses (Status Badge `2258:1026`). */
export type LectureStatus = StatusBadgeStatus;

export const LECTURE_STATUSES = [
  "ready",
  "processing",
  "pending",
  "failed",
] as const satisfies readonly LectureStatus[];

/**
 * The six verified Figma thumbnail artworks (`Thumbnail Art` `2258:1038`, owner decision
 * D-P10-5). A lecture without a matching subject gets the neutral fallback, never invented art.
 */
export type LectureArt = "bst" | "avl" | "inheritance" | "derivatives" | "integration" | "ai";

export interface LectureCourse {
  /** Stable course id, used by the Course filter. */
  readonly id: string;
  /** Course code, e.g. "CS201". Optional. */
  readonly code?: string;
  /** Course name as written, e.g. "Data Structures". */
  readonly name: string;
}

/** Media families a lecture file can belong to. */
export type LectureFileKind = "audio" | "video" | "pdf";

/**
 * A file saved in this browser only (development local adapter, `local.ts`). Never set by a
 * backend source. A lecture with `device` has not been processed: the card shows "Saved on this
 * device" instead of a processing status, and never shows AI tool chips.
 */
export interface LectureDevice {
  readonly kind: LectureFileKind;
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
}

export interface Lecture {
  readonly id: string;
  readonly title: string;
  readonly course: LectureCourse;
  /** Calendar date of the lecture, ISO `YYYY-MM-DD`. */
  readonly date: string;
  /** Length in whole seconds. `null` when unknown (Pending and Failed lectures in Figma). */
  readonly durationSeconds: number | null;
  /** Processing status. Not displayed for `device` lectures (they are never processed). */
  readonly status: LectureStatus;
  /** Figma artwork; `null` uses the neutral fallback. */
  readonly art: LectureArt | null;
  /** Full ISO timestamp, when known. Orders lectures saved on the same day. */
  readonly savedAt?: string;
  /** Present only for a file saved in this browser (development local adapter). */
  readonly device?: LectureDevice;
}

/**
 * What a source reports.
 * - `unavailable`: no data source exists (production today). Never "empty".
 * - `error`: the source failed.
 * - `ready`: `lectures` were loaded. `partial` = some could not be loaded; `lectures` is then the
 *   part that did. An empty `lectures` with `partial: false` is a confirmed empty library.
 */
export type LectureLibraryResult =
  | { readonly kind: "unavailable" }
  | { readonly kind: "error" }
  | { readonly kind: "ready"; readonly lectures: readonly Lecture[]; readonly partial: boolean };

/** What the page renders: a source result, or `loading` while it is pending. */
export type LectureLibraryState = LectureLibraryResult | { readonly kind: "loading" };

export interface LectureLibrarySource {
  listLectures(): Promise<LectureLibraryResult>;
}

/** The only production source until a Lectures backend contract exists. */
export const UNAVAILABLE_LECTURE_SOURCE: LectureLibrarySource = {
  listLectures: () => Promise.resolve({ kind: "unavailable" }),
};

/** A throwing source is an `error`, never an empty library. */
export async function resolveLectureLibrary(
  source: LectureLibrarySource,
): Promise<LectureLibraryResult> {
  try {
    return await source.listLectures();
  } catch {
    return { kind: "error" };
  }
}
