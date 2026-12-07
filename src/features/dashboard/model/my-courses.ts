import type { CourseCardIcon, CourseCardTone } from "../components/CourseCard";
import type { SectionState } from "./activity-goals";

/*
 * My Courses model (Dashboard D4; card delivered as package M-03). Presentation types only: no
 * backend contract exists, so the production route never builds this state and shows no courses.
 * The lecture count is a number from the data source; the section formats it with the locale's
 * plural rules (`myCourses.lectures`), never the card. The icon and accent tone are chosen by the
 * data source, never mapped from the code or name (U-06; PR #117 review).
 */

export interface MyCourse {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly icon: CourseCardIcon;
  /** Confirmed lecture count; absent hides the label (never invented). */
  readonly lectureCount?: number;
  /** Accent tone (Figma section instances). Absent keeps the default Electric Sky. */
  readonly tone?: CourseCardTone;
  readonly progress?: number;
}

export type MyCoursesState = SectionState<MyCourse>;

/** The Dashboard shows at most four courses (Figma shows four), the first four in source order. */
export const MAX_MY_COURSES = 4;
