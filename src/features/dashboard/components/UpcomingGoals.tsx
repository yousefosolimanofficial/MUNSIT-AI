import Image from "next/image";

import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { Skeleton, SkeletonRegion } from "@/shared/patterns/Skeleton";
import { Card } from "@/shared/ui/Card";
import { Icon } from "@/shared/ui/Icon";
import { Ltr } from "@/shared/ui/Ltr";

import { goalProgress, type UpcomingGoalsState } from "../model/activity-goals";

/*
 * Upcoming Goals card (Dashboard D5; Figma Desktop `2220:339`, Tablet `2224:545`, Mobile
 * `2238:900`; item component set `Goal Item` `2210:289`). Values: docs/design-values.md §18.
 *
 * - The `surface` Card; gap 16. Header: title `Dashboard/Title M` (inline start) and the Progress
 *   Chip (inline end): "done / total", `Dashboard/Meta` (Geist Mono), Green, Green 12%, padding
 *   5 / 12, radius 10. The count is derived from the goals given, never invented.
 * - Body (gap 16, centred): the list (gap 6) at the inline start, the Goal Target Illustration at
 *   the inline end (104, exported from Figma `2220:345`; decorative, never mirrored, placed with
 *   `order-last`), hidden on Mobile as in Figma `2238:906`.
 * - Item: padding 10 / 12, radius 12, gap 12; label `Dashboard/Body`. Indicator 24, radius 11:
 *   open = 1.5px Sky 45% ring; done (`State=Checked`) = Success Green with a 14 `check` in Void
 *   Black, label muted-readable.
 * - Completion is informational, never interactive (owner decision 2026-12-06): no control, no
 *   interactive role, no tab stop. The 24 indicator is decorative; each goal's list item ends with
 *   a visually hidden status ("مكتمل" / "غير مكتمل"; en "Completed" / "Not completed"), so it is
 *   read with its own goal. `State=Hover` (Sky 6%) is not implemented, for the same reason as
 *   Recent Activity.
 */

const ITEM = "flex items-center gap-[12px] rounded-[12px] px-[12px] py-[10px]";

export interface UpcomingGoalsCopy {
  title: string;
  unavailable: string;
  /** Visually hidden goal status (screen readers only). */
  status: { done: string; open: string };
}

export function UpcomingGoals({
  state,
  copy,
  className,
}: {
  state: UpcomingGoalsState;
  copy: UpcomingGoalsCopy;
  className?: string;
}) {
  const headingId = "dashboard-upcoming-goals-title";
  const progress = state.status === "ready" ? goalProgress(state.items) : null;
  return (
    <Card
      as="section"
      aria-labelledby={headingId}
      data-dashboard-goals={state.status}
      className={`flex min-w-0 flex-col gap-[16px] ${className ?? ""}`}
    >
      <div className="flex items-center justify-between gap-[12px]">
        <h2 id={headingId} className="text-dashboard-title-m text-text-primary">
          {copy.title}
        </h2>
        {progress ? (
          <span
            data-dashboard-goals-progress=""
            className="shrink-0 rounded-[10px] bg-accent-success-green/12 light:bg-transparent px-[12px] py-[5px] font-mono text-dashboard-meta text-accent-success-green"
          >
            <Ltr>{`${progress.done} / ${progress.total}`}</Ltr>
          </span>
        ) : state.status === "loading" ? (
          <span aria-hidden="true" className="flex h-[28px] items-center">
            <Skeleton width={60} height={28} />
          </span>
        ) : null}
      </div>
      {state.status === "unavailable" ? (
        <ErrorCard layout="section" title={copy.unavailable} headingLevel={3} />
      ) : (
        <div className="flex items-center gap-[16px]">
          <Image
            src="/images/dashboard/goal-target.svg"
            alt=""
            width={104}
            height={104}
            unoptimized
            className="order-last hidden size-[104px] shrink-0 rail:block"
          />
          {state.status === "loading" ? (
            <SkeletonRegion label={copy.title}>
              <ul className="flex flex-col gap-[6px]">
                {[0, 1, 2, 3].map((i) => (
                  <li key={i} aria-hidden="true" className={ITEM}>
                    <Skeleton width={24} height={24} />
                    <span className="flex h-[22px] flex-1 items-center">
                      <Skeleton width="55%" height={12} />
                    </span>
                  </li>
                ))}
              </ul>
            </SkeletonRegion>
          ) : (
            <ul className="flex min-w-0 flex-1 flex-col gap-[6px]">
              {state.items.map((goal) => (
                <li
                  key={goal.id}
                  data-dashboard-goal={goal.done ? "done" : "open"}
                  className={ITEM}
                >
                  <span
                    aria-hidden="true"
                    className={
                      goal.done
                        ? "flex size-[24px] shrink-0 items-center justify-center rounded-[11px] bg-accent-success-green text-on-accent"
                        : "size-[24px] shrink-0 rounded-[11px] border-[1.5px] border-accent-electric-sky/45"
                    }
                  >
                    {goal.done ? <Icon name="check" size={14} /> : null}
                  </span>
                  <span
                    className={`min-w-0 flex-1 text-dashboard-body ${goal.done ? "text-text-muted-readable" : "text-text-primary"}`}
                  >
                    {goal.label}
                  </span>
                  <span data-dashboard-goal-status="" className="sr-only">
                    {goal.done ? copy.status.done : copy.status.open}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Card>
  );
}
