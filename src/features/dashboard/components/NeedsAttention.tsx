import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { Skeleton, SkeletonRegion } from "@/shared/patterns/Skeleton";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { Icon } from "@/shared/ui/Icon";
import { Ltr } from "@/shared/ui/Ltr";
import { normalizeProgress, ProgressBar } from "@/shared/ui/ProgressBar";

import {
  MAX_ATTENTION_TOPICS,
  type NeedsAttentionState,
  type TopicLevel,
} from "../model/attention-performance";
import { UNAVAILABLE_ACTION } from "./unavailable-action";

/*
 * Needs Attention card (Dashboard D6; Figma Desktop `2220:279`, Tablet `2224:501`, Mobile
 * `2238:840`). Values: docs/design-values.md §18 (D6).
 *
 * - The `surface` Card; gap 16. Header: title `Dashboard/Title M` (inline start) and the Count Chip
 *   (inline end): "أهم {count} مواضيع", Coral, Coral 12%, padding 5 / 12, radius 10. The count is
 *   the number of topics shown, never invented.
 * - Topics: at most three (owner decision), in the data source's order; gap 10.
 * - Topic row: White 3%, 1px Sky 8%, radius 14, padding 14, gap 12. DOM order: Icon Tile (inline
 *   start; 40, radius 12, tone 12%, `alert` 20), text, Status pill (inline end; padding 3 / 10,
 *   radius 8, tone 14%, `Dashboard/Caption`).
 *   - Text, gap 6: name `Dashboard/Body Medium`; course `Dashboard/Meta` (Geist Mono, muted-
 *     readable); Understanding row (gap 10): the shared ProgressBar, then the percentage
 *     (`Dashboard/Stat Small`, in the tone) at the inline end, as in the Figma RTL frame. The fill follows the percentage (owner decision: Figma's equal 156
 *     fills are not authoritative); a value outside 0–100 shows neither.
 *   - Tones by the source's level: weak = Coral Pulse, medium = Semantic Warning. The component
 *     never classifies a topic.
 * - Smart Review: the shared Primary Button, full width, UNAVAILABLE (D1-6): `aria-disabled`, no
 *   handler, no navigation, no request; it stays focusable so the state is announced.
 */

const TONE: Record<
  TopicLevel,
  { tile: string; pill: string; text: string; bar: "coral" | "warning" }
> = {
  weak: {
    tile: "bg-accent-coral-pulse/12 text-accent-coral-pulse",
    pill: "bg-accent-coral-pulse/14 text-accent-coral-pulse",
    text: "text-accent-coral-pulse",
    bar: "coral",
  },
  medium: {
    tile: "bg-semantic-warning/12 text-semantic-warning",
    pill: "bg-semantic-warning/14 text-semantic-warning",
    text: "text-semantic-warning",
    bar: "warning",
  },
};

const ROW =
  "flex items-center gap-[12px] rounded-[14px] border border-accent-electric-sky/8 bg-text-primary/3 p-[14px]";

export interface NeedsAttentionCopy {
  title: string;
  /** Count chip template with `{count}`. */
  countChip: string;
  levels: Record<TopicLevel, string>;
  smartReview: string;
  unavailable: string;
}

export function NeedsAttention({
  state,
  copy,
  className,
}: {
  state: NeedsAttentionState;
  copy: NeedsAttentionCopy;
  className?: string;
}) {
  const headingId = "dashboard-needs-attention-title";
  const topics = state.status === "ready" ? state.items.slice(0, MAX_ATTENTION_TOPICS) : [];
  return (
    <Card
      as="section"
      aria-labelledby={headingId}
      data-dashboard-attention={state.status}
      className={`flex min-w-0 flex-col gap-[16px] ${className ?? ""}`}
    >
      <div className="flex items-center justify-between gap-[12px]">
        <h2
          id={headingId}
          className="min-w-0 text-dashboard-title-m wrap-break-word text-text-primary"
        >
          {copy.title}
        </h2>
        {state.status === "ready" && topics.length > 0 ? (
          <span
            data-dashboard-attention-count=""
            className="shrink-0 rounded-[10px] bg-accent-coral-pulse/12 px-[12px] py-[5px] text-dashboard-caption text-accent-coral-pulse"
          >
            {copy.countChip.replace("{count}", String(topics.length))}
          </span>
        ) : state.status === "loading" ? (
          <span aria-hidden="true" className="flex h-[28px] items-center">
            <Skeleton width={96} height={28} />
          </span>
        ) : null}
      </div>

      {state.status === "unavailable" ? (
        <ErrorCard layout="section" title={copy.unavailable} headingLevel={3} />
      ) : state.status === "loading" ? (
        <SkeletonRegion label={copy.title}>
          <ul className="flex flex-col gap-[10px]">
            {[0, 1, 2].map((i) => (
              <li key={i} aria-hidden="true" className={ROW}>
                <Skeleton width={40} height={40} />
                <span className="flex min-w-0 flex-1 flex-col gap-[6px]">
                  <span className="flex flex-col">
                    <span className="flex h-[22px] items-center">
                      <Skeleton width="45%" height={12} />
                    </span>
                    <span className="flex h-[18px] items-center">
                      <Skeleton width="60%" height={12} />
                    </span>
                  </span>
                  <span className="flex h-[22px] items-center">
                    <Skeleton height={6} />
                  </span>
                </span>
                <Skeleton width={54} height={24} />
              </li>
            ))}
          </ul>
        </SkeletonRegion>
      ) : (
        <>
          <ul className="flex flex-col gap-[10px]">
            {topics.map((topic) => {
              const tone = TONE[topic.level];
              const percent = normalizeProgress(topic.understanding);
              return (
                <li key={topic.id} data-dashboard-topic={topic.level} className={ROW}>
                  <span
                    aria-hidden="true"
                    className={`flex size-[40px] shrink-0 items-center justify-center rounded-md ${tone.tile}`}
                  >
                    <Icon name="alert" size={20} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-[6px]">
                    <span className="flex flex-col">
                      <span
                        id={`dashboard-topic-${topic.id}`}
                        className="text-dashboard-body-medium wrap-break-word text-text-primary"
                      >
                        {topic.name}
                      </span>
                      <span className="font-mono text-dashboard-meta wrap-break-word text-text-muted-readable">
                        {topic.course}
                      </span>
                    </span>
                    {percent !== null ? (
                      <span className="flex items-center gap-[10px]">
                        <ProgressBar
                          value={percent}
                          tone={tone.bar}
                          aria-labelledby={`dashboard-topic-${topic.id}`}
                          className="min-w-0 flex-1"
                        />
                        <span
                          className={`shrink-0 text-dashboard-stat-small whitespace-nowrap ${tone.text}`}
                        >
                          <Ltr>{`${percent}%`}</Ltr>
                        </span>
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={`shrink-0 rounded-sm px-[10px] py-[3px] text-dashboard-caption whitespace-nowrap ${tone.pill}`}
                  >
                    {copy.levels[topic.level]}
                  </span>
                </li>
              );
            })}
          </ul>
          <Button
            type="button"
            aria-disabled="true"
            data-dashboard-smart-review=""
            className={`w-full ${UNAVAILABLE_ACTION.primary}`}
          >
            {copy.smartReview}
          </Button>
        </>
      )}
    </Card>
  );
}
