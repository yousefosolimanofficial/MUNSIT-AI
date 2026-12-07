import type { CourseCardIcon } from "../components/CourseCard";
import type { SectionState } from "./activity-goals";

/*
 * My Courses model (Dashboard D4; card delivered as package M-03). Presentation types only: no
 * backend contract exists, so the production route never builds this state and shows no courses.
 * The lecture-count label arrives preformatted (plural rules belong to the data layer); the icon is
 * chosen by the data source, never mapped from the code or name (U-06).
 */

export interface MyCourse {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly icon: CourseCardIcon;
  readonly lecturesLabel?: string;
  readonly progress?: number;
}

export type MyCoursesState = SectionState<MyCourse>;
