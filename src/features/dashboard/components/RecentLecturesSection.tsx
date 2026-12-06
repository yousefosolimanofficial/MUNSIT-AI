import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { Skeleton, SkeletonRegion } from "@/shared/patterns/Skeleton";
import type { StatusBadgeStatus } from "@/shared/ui/Badge";
import { Card } from "@/shared/ui/Card";

import type { RecentLecturesState } from "../model/recent-lectures";
import { RecentLectureRow } from "./RecentLectureRow";

/*
 * Recent Lectures section (Dashboard D2; Figma `Section / Recent Lectures` `2482:1485`, card
 * `2482:1488` / `2482:1526` / `2482:1564`). The parent of Mariam's `RecentLectureRow` (package
 * M-02), which is used unchanged for each row (`size="auto"`: Wide from 720, Compact below).
 *
 * - Section header "آخر المحاضرات" `Dashboard/Title M`, gap 14 to the card (as Progress Summary).
 * - Card: the `surface` Card with padding 16 (`p-md`, design-values D-C3); rows gap 10. At most
 *   three lectures (owner decision 2026-12-07): the first three in the order supplied, never
 *   re-sorted.
 * - Figma defines no loading, empty or error frame: loading shows three row skeletons inside the
 *   card, busy and labelled by the title; unavailable shows the D1-4 ErrorCard `section` layout.
 *   A ready state with no lectures renders nothing (no empty design exists; never fabricated).
 * The production route passes no state (no contract), so nothing renders there.
 */

export interface RecentLecturesSectionCopy {
  title: string;
  open: string;
  status: Record<StatusBadgeStatus, string>;
  unavailable: string;
}

const LIST = "flex flex-col gap-[10px]";

/** Owner decision 2026-12-07: the Dashboard shows at most three recent lectures. */
export const MAX_RECENT_LECTURES = 3;

export function RecentLecturesSection({
  state,
  copy,
}: {
  state: RecentLecturesState;
  copy: RecentLecturesSectionCopy;
}) {
  if (state.status === "ready" && state.items.length === 0) return null;
  const headingId = "dashboard-recent-lectures-title";
  return (
    <section
      aria-labelledby={headingId}
      data-dashboard-recent-lectures={state.status}
      className="flex flex-col gap-[14px]"
    >
      <h2 id={headingId} className="text-dashboard-title-m text-text-primary">
        {copy.title}
      </h2>
      <Card padding="md">
        {state.status === "loading" ? (
          <SkeletonRegion label={copy.title}>
            <ul className={LIST}>
              {[0, 1, 2].map((i) => (
                <li
                  key={i}
                  aria-hidden="true"
                  className="flex h-[110px] items-center gap-[16px] rounded-[14px] border border-accent-electric-sky/12 bg-text-primary/3 px-[16px] py-[12px] rail:h-[70px]"
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-[6px]">
                    <Skeleton width="50%" height={14} />
                    <Skeleton width="35%" height={12} />
                  </span>
                  <Skeleton width={84} height={40} />
                </li>
              ))}
            </ul>
          </SkeletonRegion>
        ) : state.status === "unavailable" ? (
          <ErrorCard layout="section" title={copy.unavailable} headingLevel={3} />
        ) : (
          <ul className={LIST}>
            {state.items.slice(0, MAX_RECENT_LECTURES).map((lecture) => (
              <RecentLectureRow
                key={lecture.id}
                copy={{ openLabel: copy.open, statusLabel: copy.status[lecture.status] }}
                title={lecture.title}
                status={lecture.status}
                {...(lecture.courseLabel !== undefined ? { courseLabel: lecture.courseLabel } : {})}
                {...(lecture.dateLabel !== undefined ? { dateLabel: lecture.dateLabel } : {})}
                {...(lecture.dateTime !== undefined ? { dateTime: lecture.dateTime } : {})}
              />
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}
