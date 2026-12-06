import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { SkeletonRegion } from "@/shared/patterns/Skeleton";
import { Card } from "@/shared/ui/Card";

import {
  STAT_KINDS,
  type DashboardStatKind,
  type ProgressSummaryState,
} from "../model/progress-summary";
import { StatCard, StatCardSkeleton, type StatCardIcon } from "./StatCard";

/*
 * Progress Summary section (Dashboard D3; Figma Desktop `2219:149`, Tablet `2224:475`, Mobile
 * `2238:823`). Values: docs/design-values.md §18 (D3).
 *
 * - Header "ملخص تقدمك": `Dashboard/Title M`, then the Stat Cards, gap 14.
 * - Grid: Mobile 2 × 2, gap 12 (169 wide at 390); Tablet (`rail:`) 2 × 2, gap 20 (314 wide at
 *   768); Desktop (`xl:`) one row of four, gap 20 (275 wide at 1440). Cards align to the top, so a
 *   card whose label wraps grows on its own (Figma Mobile: 166 next to 144).
 * - States: `loading` (skeletons at the loaded geometry), `unavailable` (the section's error inside
 *   a surface Card, D1-4 look, no values), `ready`. Production renders none of them until a
 *   Dashboard statistics contract exists.
 */

const ICON: Record<DashboardStatKind, { icon: StatCardIcon; tile: "sky" | "coral" }> = {
  lecturesStudied: { icon: "book", tile: "sky" },
  quizAverage: { icon: "target", tile: "sky" },
  aiQuestions: { icon: "message", tile: "sky" },
  weakPoints: { icon: "alert", tile: "coral" },
};

const GRID = "grid grid-cols-2 items-start gap-[12px] rail:gap-[20px] xl:grid-cols-4";

export interface ProgressSummaryCopy {
  title: string;
  labels: Record<DashboardStatKind, string>;
  unavailable: string;
}

export function ProgressSummary({
  state,
  copy,
}: {
  state: ProgressSummaryState;
  copy: ProgressSummaryCopy;
}) {
  const headingId = "dashboard-progress-summary-title";
  return (
    <section
      aria-labelledby={headingId}
      data-dashboard-progress={state.status}
      className="flex flex-col gap-[14px]"
    >
      <h2 id={headingId} className="text-dashboard-title-m text-text-primary">
        {copy.title}
      </h2>
      {state.status === "loading" ? (
        <SkeletonRegion label={copy.title}>
          <ul className={GRID}>
            {STAT_KINDS.map((kind) => (
              <StatCardSkeleton key={kind} />
            ))}
          </ul>
        </SkeletonRegion>
      ) : state.status === "unavailable" ? (
        <Card padding="md">
          <ErrorCard layout="section" title={copy.unavailable} headingLevel={3} />
        </Card>
      ) : (
        <ul className={GRID}>
          {state.stats.map((stat) => (
            <StatCard
              key={stat.kind}
              value={stat.value}
              label={copy.labels[stat.kind]}
              icon={ICON[stat.kind].icon}
              tile={ICON[stat.kind].tile}
              delta={stat.delta}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
