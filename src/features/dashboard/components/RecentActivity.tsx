import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { Skeleton, SkeletonRegion } from "@/shared/patterns/Skeleton";
import { Card } from "@/shared/ui/Card";
import { Icon } from "@/shared/ui/Icon";

import type { ActivityKind, RecentActivityState } from "../model/activity-goals";

/*
 * Recent Activity card (Dashboard D5; Figma Desktop `2220:368`, Tablet `2224:563`, Mobile
 * `2238:893`; item component set `Activity Item` `2210:276`). Values: docs/design-values.md §18.
 *
 * - The `surface` Card (Obsidian 88%, Sky 14%, radius 20, padding 20); title `Dashboard/Title M`,
 *   then the timeline, gap 16.
 * - Item: padding 8 / 10, radius 14, gap 12. DOM order: indicator column (inline start), text stack,
 *   time (inline end, `Dashboard/Caption`, muted-readable, never wraps).
 * - Indicator 36, radius 18, tone 16%, icon 18; connector 2 × 18 (radius 1), tone 25%, gap 6, on
 *   every item except the last.
 * - `State=Hover` (Sky 6% fill) is NOT implemented: the items have no approved action, and a row
 *   highlight would suggest one (owner rule 2026-12-06). Items are static, not focusable.
 */

const TONE: Record<
  ActivityKind,
  { icon: "play" | "check" | "message" | "download"; dot: string; line: string }
> = {
  lectureStudied: {
    icon: "play",
    dot: "bg-accent-electric-sky/16 text-accent-electric-sky",
    line: "bg-accent-electric-sky/25",
  },
  quizCompleted: {
    icon: "check",
    dot: "bg-accent-success-green/16 text-accent-success-green",
    line: "bg-accent-success-green/25",
  },
  aiQuestion: {
    icon: "message",
    dot: "bg-accent-info-blue/16 text-accent-info-blue",
    line: "bg-accent-info-blue/25",
  },
  summaryDownloaded: {
    icon: "download",
    dot: "bg-accent-electric-sky/16 text-accent-electric-sky",
    line: "bg-accent-electric-sky/25",
  },
};

const ITEM = "flex items-start gap-[12px] rounded-[14px] px-[10px] py-[8px]";
const INDICATOR = "flex size-[36px] shrink-0 items-center justify-center rounded-[18px]";

export interface RecentActivityCopy {
  title: string;
  unavailable: string;
}

export function RecentActivity({
  state,
  copy,
  className,
}: {
  state: RecentActivityState;
  copy: RecentActivityCopy;
  className?: string;
}) {
  const headingId = "dashboard-recent-activity-title";
  return (
    <Card
      as="section"
      aria-labelledby={headingId}
      data-dashboard-activity={state.status}
      className={`flex min-w-0 flex-col gap-[16px] ${className ?? ""}`}
    >
      <h2 id={headingId} className="text-dashboard-title-m text-text-primary">
        {copy.title}
      </h2>
      {state.status === "loading" ? (
        <SkeletonRegion label={copy.title}>
          <ul className="flex flex-col">
            {[0, 1, 2, 3].map((i) => (
              <li key={i} aria-hidden="true" className={ITEM}>
                <span className="flex flex-col items-center gap-[6px]">
                  <Skeleton width={36} height={36} />
                  {i < 3 ? <span className="block h-[18px] w-[2px]" /> : null}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
                  <span className="flex h-[22px] items-center">
                    <Skeleton width="45%" height={12} />
                  </span>
                  <span className="flex h-[18px] items-center">
                    <Skeleton width="60%" height={12} />
                  </span>
                </span>
                <span className="flex h-[18px] items-center">
                  <Skeleton width={56} height={12} />
                </span>
              </li>
            ))}
          </ul>
        </SkeletonRegion>
      ) : state.status === "unavailable" ? (
        <ErrorCard layout="section" title={copy.unavailable} headingLevel={3} />
      ) : (
        <ol className="flex flex-col">
          {state.items.map((event, index) => {
            const tone = TONE[event.kind];
            const last = index === state.items.length - 1;
            return (
              <li key={event.id} data-dashboard-activity-item={event.kind} className={ITEM}>
                <span aria-hidden="true" className="flex shrink-0 flex-col items-center gap-[6px]">
                  <span className={`${INDICATOR} ${tone.dot}`}>
                    <Icon name={tone.icon} size={18} />
                  </span>
                  {last ? null : (
                    <span className={`block h-[18px] w-[2px] rounded-[1px] ${tone.line}`} />
                  )}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
                  <span className="text-dashboard-body-medium text-text-primary">
                    {event.title}
                  </span>
                  <span className="text-dashboard-caption text-text-secondary">
                    {event.subtitle}
                  </span>
                </span>
                <span className="shrink-0 text-dashboard-caption whitespace-nowrap text-text-muted-readable">
                  {event.time}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
