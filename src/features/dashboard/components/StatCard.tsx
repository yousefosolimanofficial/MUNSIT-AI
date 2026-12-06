import { Skeleton } from "@/shared/patterns/Skeleton";
import { Icon } from "@/shared/ui/Icon";
import { Ltr } from "@/shared/ui/Ltr";

import type { DashboardStatTone } from "../model/progress-summary";

/*
 * Statistic Card (Figma component set `Statistic Card` `2210:187`). Dashboard-scoped (owner
 * decision 2026-12-06): it moves to `src/shared/patterns` only when another feature needs it.
 * Values: docs/design-values.md §18 (D3).
 *
 * - Wrapper: `pt-4` reserves the Hover lift, so the 144-high instance never shifts the row.
 * - Card (`State=Default`): Obsidian 88%, 1px Sky 12%, radius 18, padding 16, column gap 10.
 * - Top Row: Delta Chip (inline end) and Icon Tile (inline start), justify-between.
 *   - Chip: px 8, py 3, radius 8 (`rounded-sm`), tone at 12%, `Dashboard/Caption` in the tone.
 *   - Tile: 40, radius 12 (`rounded-md`), Sky 12% (Coral 12% for `tile="coral"`), icon 20.
 * - Text Stack: value `Dashboard/Stat` (primary, LTR-isolated), label `Dashboard/Body` secondary.
 * - `State=Hover`: lifts 4, Graphite 95%, 1px Sky 42%, shadow 0 8 24 Sky 16%. Decorative: the card
 *   is static (no action, not focusable). No lift and no transition under reduced motion.
 * - `State=Intro` draws the same as Default; no entry animation is implemented.
 * - Height grows with the label (Mobile wraps to 166); labels are never truncated.
 */

const WRAPPER = "group/stat flex min-w-0 flex-col pt-[4px]";

const CARD = [
  "flex flex-col gap-[10px] p-[16px] rounded-[18px] border",
  "bg-surface-obsidian/88 border-accent-electric-sky/12",
  "transition-[translate,background-color,border-color,box-shadow] duration-base ease-standard",
  "group-hover/stat:-translate-y-[4px] group-hover/stat:bg-color-surface-graphite/95",
  "group-hover/stat:border-accent-electric-sky/42",
  "group-hover/stat:shadow-[0_8px_24px_0_color-mix(in_srgb,var(--color-accent-electric-sky)_16%,transparent)]",
  "motion-reduce:transition-none motion-reduce:group-hover/stat:translate-y-0",
].join(" ");

const TOP_ROW = "flex items-center justify-between gap-[8px]";

const CHIP: Record<DashboardStatTone, string> = {
  success: "bg-accent-success-green/12 text-accent-success-green",
  info: "bg-accent-info-blue/12 text-accent-info-blue",
  coral: "bg-accent-coral-pulse/12 text-accent-coral-pulse",
};

const TILE = {
  sky: "bg-accent-electric-sky/12 text-accent-electric-sky",
  coral: "bg-accent-coral-pulse/12 text-accent-coral-pulse",
} as const;

export type StatCardIcon = "book" | "target" | "message" | "alert";

export interface StatCardProps {
  value: string;
  label: string;
  icon: StatCardIcon;
  tile?: keyof typeof TILE;
  delta?: { text: string; tone: DashboardStatTone } | undefined;
}

export function StatCard({ value, label, icon, tile = "sky", delta }: StatCardProps) {
  return (
    <li data-dashboard-stat="" className={WRAPPER}>
      <div className={CARD}>
        {/* DOM order: tile first (inline start, right in RTL), then the chip. */}
        <div className={TOP_ROW}>
          <span
            aria-hidden="true"
            className={`flex size-[40px] shrink-0 items-center justify-center rounded-md ${TILE[tile]}`}
          >
            <Icon name={icon} size={20} />
          </span>
          {delta ? (
            <span
              data-dashboard-stat-delta={delta.tone}
              className={`min-w-0 rounded-sm px-[8px] py-[3px] text-center text-dashboard-caption ${CHIP[delta.tone]}`}
            >
              {delta.text}
            </span>
          ) : null}
        </div>
        <p className="flex flex-col text-start">
          <span className="text-dashboard-stat text-text-primary">
            <Ltr>{value}</Ltr>
          </span>
          <span className="text-dashboard-body text-text-secondary">{label}</span>
        </p>
      </div>
    </li>
  );
}

/** Loading geometry: the same boxes as the loaded card (Top Row 40, value 34, label 22). */
export function StatCardSkeleton() {
  return (
    <li
      data-dashboard-stat-skeleton=""
      aria-hidden="true"
      className="flex min-w-0 flex-col pt-[4px]"
    >
      <div className="flex flex-col gap-[10px] rounded-[18px] border border-accent-electric-sky/12 bg-surface-obsidian/88 p-[16px]">
        <div className={TOP_ROW}>
          <Skeleton width={40} height={40} />
          <Skeleton width={72} height={24} />
        </div>
        <div className="flex flex-col">
          <span className="flex h-[34px] items-center">
            <Skeleton width={48} height={24} />
          </span>
          <span className="flex h-[22px] items-center">
            <Skeleton width="70%" height={12} />
          </span>
        </div>
      </div>
    </li>
  );
}
