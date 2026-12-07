import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { Skeleton, SkeletonRegion } from "@/shared/patterns/Skeleton";
import { Card } from "@/shared/ui/Card";

import { MAX_MY_COURSES, type MyCoursesState } from "../model/my-courses";
import { CourseCard } from "./CourseCard";

/*
 * My Courses section (Dashboard D4; Figma `Section / My Courses` Desktop `2219:218`, Tablet
 * `2224:483`). The parent of Mariam's `CourseCard` (package M-03), used unchanged for each course
 * with `interactive` false (U-07: the action is unavailable, so no hover look) and its grid index
 * for the intro stagger.
 *
 * - Section header "مقرراتي" `Dashboard/Title M`, gap 14 to the grid (as the other sections).
 * - Grid (Figma "Course Cards"): Desktop 4 columns gap 20; Tablet (`rail:`) 2 columns gap 20;
 *   Mobile 1 column gap 12. Cells align to the start so each card keeps its content height.
 *   At most `MAX_MY_COURSES` (4) courses: the first four in the data source's order, never sorted.
 * - Lecture counts are formatted here with `copy.lectures` (locale plural rules), not in the card.
 * - Figma defines no loading, empty or error frame: loading shows four card-sized skeletons, busy
 *   and labelled by the title; unavailable shows the D1-4 ErrorCard `section` layout in a surface
 *   Card. A ready state with no courses renders nothing (no empty design; never fabricated).
 * The production route passes no state (no contract), so nothing renders there.
 */

export interface MyCoursesSectionCopy {
  title: string;
  open: string;
  unavailable: string;
  /** Formats a lecture count with the locale's plural rules, e.g. 3 → "3 محاضرات". */
  lectures: (count: number) => string;
}

const GRID =
  "grid grid-cols-1 items-start gap-[12px] rail:grid-cols-2 rail:gap-[20px] xl:grid-cols-4";

/** A confirmed, non-negative whole number of lectures; anything else hides the label. */
function isCount(value: number | undefined): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

export function MyCoursesSection({
  state,
  copy,
}: {
  state: MyCoursesState;
  copy: MyCoursesSectionCopy;
}) {
  if (state.status === "ready" && state.items.length === 0) return null;
  const headingId = "dashboard-my-courses-title";
  return (
    <section
      aria-labelledby={headingId}
      data-dashboard-my-courses={state.status}
      className="flex flex-col gap-[14px]"
    >
      <h2 id={headingId} className="text-dashboard-title-m text-text-primary">
        {copy.title}
      </h2>
      {state.status === "loading" ? (
        <SkeletonRegion label={copy.title}>
          <ul className={GRID}>
            {[0, 1, 2, 3].map((i) => (
              <li
                key={i}
                aria-hidden="true"
                className="flex h-[228px] flex-col gap-[14px] rounded-xl border border-accent-electric-sky/12 bg-surface-obsidian/88 p-[18px]"
              >
                <span className="flex items-center justify-between">
                  <Skeleton width={44} height={44} />
                  <Skeleton width={56} height={26} />
                </span>
                <Skeleton width="60%" height={18} />
                <Skeleton height={14} />
                <Skeleton height={6} />
                <Skeleton height={44} />
              </li>
            ))}
          </ul>
        </SkeletonRegion>
      ) : state.status === "unavailable" ? (
        <Card padding="md">
          <ErrorCard layout="section" title={copy.unavailable} headingLevel={3} />
        </Card>
      ) : (
        <ul className={GRID}>
          {state.items.slice(0, MAX_MY_COURSES).map((course, index) => (
            <li key={course.id} className="min-w-0">
              <CourseCard
                copy={{ actionLabel: copy.open }}
                code={course.code}
                name={course.name}
                icon={course.icon}
                index={index}
                {...(isCount(course.lectureCount)
                  ? { lecturesLabel: copy.lectures(course.lectureCount) }
                  : {})}
                {...(course.tone !== undefined ? { tone: course.tone } : {})}
                {...(course.progress !== undefined ? { progress: course.progress } : {})}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
