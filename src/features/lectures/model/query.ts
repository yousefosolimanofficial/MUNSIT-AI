import type { Lecture, LectureCourse, LectureStatus } from "./library";

/*
 * Client-side search, filters and sort over the loaded lectures only (owner decision D-P10-6).
 * Pure functions: no fetching, no randomness. Every sort ends with the lecture id, so equal keys
 * always come out in the same order.
 */

export type LectureSort = "newest" | "oldest" | "name";
export const LECTURE_SORTS = ["newest", "oldest", "name"] as const satisfies readonly LectureSort[];

export const ALL = "all";
export type CourseFilter = typeof ALL | string;
export type StatusFilter = typeof ALL | LectureStatus;

export interface LectureQuery {
  readonly search: string;
  readonly course: CourseFilter;
  readonly status: StatusFilter;
  readonly sort: LectureSort;
}

export const DEFAULT_QUERY: LectureQuery = {
  search: "",
  course: ALL,
  status: ALL,
  sort: "newest",
};

/** Page size of "عرض المزيد" (Figma `2263:1860`: "تم عرض 6 من 12 محاضرة"). */
export const PAGE_SIZE = 6;

/* Arabic diacritics (tashkeel, U+064B–U+065F, U+0670) and tatweel (U+0640). */
const ARABIC_MARKS = /[ً-ٰٟـ]/g;

/**
 * Search normalization: Unicode NFKC, case-insensitive, Arabic diacritics and tatweel removed,
 * alef / yeh / teh marbuta variants unified, whitespace collapsed.
 */
export function normalizeSearch(text: string): string {
  return text
    .normalize("NFKC")
    .toLocaleLowerCase("en")
    .replace(ARABIC_MARKS, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

function matchesSearch(lecture: Lecture, needle: string): boolean {
  if (needle === "") return true;
  const haystack = normalizeSearch(
    [lecture.title, lecture.course.code ?? "", lecture.course.name].join(" "),
  );
  return haystack.includes(needle);
}

function byId(a: Lecture, b: Lecture): number {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/* `savedAt` (full ISO timestamp) orders lectures saved on the same day; fall back to the date. */
function when(lecture: Lecture): string {
  return lecture.savedAt ?? lecture.date;
}

function comparator(sort: LectureSort, locale: string): (a: Lecture, b: Lecture) => number {
  switch (sort) {
    case "newest":
      return (a, b) => (when(a) === when(b) ? byId(a, b) : when(a) < when(b) ? 1 : -1);
    case "oldest":
      return (a, b) => (when(a) === when(b) ? byId(a, b) : when(a) < when(b) ? -1 : 1);
    case "name": {
      const collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
      return (a, b) => collator.compare(a.title, b.title) || byId(a, b);
    }
  }
}

/** Applies search, Course, Status and Sort. Never mutates the input. */
export function applyLectureQuery(
  lectures: readonly Lecture[],
  query: LectureQuery,
  locale: string,
): Lecture[] {
  const needle = normalizeSearch(query.search);
  return lectures
    .filter(
      (lecture) =>
        (query.course === ALL || lecture.course.id === query.course) &&
        (query.status === ALL || lecture.status === query.status) &&
        matchesSearch(lecture, needle),
    )
    .sort(comparator(query.sort, locale));
}

/** Courses present in the loaded lectures, in first-appearance order, each once. */
export function courseOptions(lectures: readonly Lecture[]): LectureCourse[] {
  const seen = new Map<string, LectureCourse>();
  for (const lecture of lectures) {
    if (!seen.has(lecture.course.id)) seen.set(lecture.course.id, lecture.course);
  }
  return [...seen.values()];
}

/** True when a filter (not the search) narrows the list. */
export function hasActiveFilters(query: LectureQuery): boolean {
  return query.course !== ALL || query.status !== ALL;
}
