import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { Skeleton, SkeletonRegion } from "@/shared/patterns/Skeleton";
import { Card } from "@/shared/ui/Card";

import { isDrawableSeries, type PerformanceState } from "../model/attention-performance";
import { PerformanceChartPlot } from "./PerformanceChartPlot";

/*
 * Performance Chart card (Dashboard D6; Figma Desktop `2220:271`, Tablet `2224:492`, Mobile
 * `2238:883`). Values: docs/design-values.md §18 (D6).
 *
 * - The `surface` Card; gap 16. Header: title stack (inline start; "مخطط الأداء" `Dashboard/Title M`
 *   over "درجات الاختبارات" `Dashboard/Caption` secondary, gap 2) and the Range Chip (inline end;
 *   "آخر {count} أسابيع", Sky, Sky 10%, padding 5 / 12, radius 10). The count is the number of
 *   weeks given. The header is localized; only the plot runs left to right.
 * - Accessibility: a `figure` named by the title. The plot is one slider (keyboard selection) and
 *   its SVG is hidden; a visually hidden table holds every week and score (headers "الأسبوع" /
 *   "الدرجة"; en "Week" / "Score"), captioned by the same title.
 * - A series that is not drawable (invalid domain, a value outside it, unordered weeks) shows
 *   Unavailable: values are never clamped or invented.
 */

export interface PerformanceChartCopy {
  title: string;
  subtitle: string;
  /** Range chip template with `{count}`. */
  rangeChip: string;
  /** Week label template with `{week}`. */
  weekLabel: string;
  tableWeek: string;
  tableScore: string;
  unavailable: string;
}

export function PerformanceChart({
  state,
  copy,
  className,
  initialWeek,
}: {
  state: PerformanceState;
  copy: PerformanceChartCopy;
  className?: string;
  /** Development-only reference selection (Figma frame: week 7). */
  initialWeek?: number;
}) {
  const headingId = "dashboard-performance-title";
  const ready = state.status === "ready" && isDrawableSeries(state.series);
  const status = state.status === "ready" && !ready ? "unavailable" : state.status;
  return (
    <Card
      as="section"
      aria-labelledby={headingId}
      data-dashboard-performance={status}
      className={`flex min-w-0 flex-col gap-[16px] ${className ?? ""}`}
    >
      <div className="flex items-center justify-between gap-[12px]">
        <div className="flex min-w-0 flex-col gap-[2px]">
          <h2 id={headingId} className="text-dashboard-title-m wrap-break-word text-text-primary">
            {copy.title}
          </h2>
          <p className="text-dashboard-caption text-text-secondary">{copy.subtitle}</p>
        </div>
        {ready && state.status === "ready" ? (
          <span
            data-dashboard-performance-range=""
            className="shrink-0 rounded-[10px] bg-accent-electric-sky/10 px-[12px] py-[5px] text-dashboard-caption text-accent-electric-sky"
          >
            {copy.rangeChip.replace("{count}", String(state.series.points.length))}
          </span>
        ) : status === "loading" ? (
          <span aria-hidden="true" className="flex h-[28px] items-center">
            <Skeleton width={81} height={28} />
          </span>
        ) : null}
      </div>

      {status === "unavailable" ? (
        <ErrorCard layout="section" title={copy.unavailable} headingLevel={3} />
      ) : status === "loading" ? (
        <SkeletonRegion label={copy.title}>
          <span className="block h-[230px] rail:h-[250px]">
            <Skeleton height="100%" />
          </span>
        </SkeletonRegion>
      ) : ready && state.status === "ready" ? (
        <figure aria-labelledby={headingId} className="m-0">
          <PerformanceChartPlot
            series={state.series}
            labelledBy={headingId}
            weekLabel={copy.weekLabel}
            {...(initialWeek !== undefined ? { initialWeek } : {})}
          />
          <table className="sr-only">
            <caption>{copy.title}</caption>
            <thead>
              <tr>
                <th scope="col">{copy.tableWeek}</th>
                <th scope="col">{copy.tableScore}</th>
              </tr>
            </thead>
            <tbody>
              {state.series.points.map((p) => (
                <tr key={p.week}>
                  <td>{copy.weekLabel.replace("{week}", String(p.week))}</td>
                  <td>{`${p.score}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </figure>
      ) : null}
    </Card>
  );
}
