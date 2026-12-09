/*
 * Lectures feature (Roadmap Phase 10). P10-1: Lecture Library UI.
 * "UI-complete, not functional": no Lectures backend contract exists. The route resolves
 * `UNAVAILABLE_LECTURE_SOURCE` and shows an honest unavailable notice; it never shows sample
 * lectures and never infers an empty library from missing data (D-P10-3).
 */
export { LectureLibraryPage } from "./components/LectureLibraryPage";
export { LectureCard, type LectureCardProps, type LecturesCopy } from "./components/LectureCard";
export {
  LECTURE_STATUSES,
  resolveLectureLibrary,
  UNAVAILABLE_LECTURE_SOURCE,
  type Lecture,
  type LectureArt,
  type LectureCourse,
  type LectureLibraryResult,
  type LectureLibrarySource,
  type LectureLibraryState,
  type LectureStatus,
} from "./model/library";
/** DEVELOPMENT FIXTURE ONLY: labelled samples for the dev fixture page and tests. */
export { FIXTURE_LECTURE_SOURCE, LECTURES_FIXTURE } from "./model/lectures.fixture";
