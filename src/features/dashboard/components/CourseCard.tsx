import { useId, type CSSProperties } from "react";

import { Button } from "@/shared/ui/Button";
import { Icon } from "@/shared/ui/Icon";
import { normalizeProgress, ProgressBar, type ProgressBarTone } from "@/shared/ui/ProgressBar";

import { UNAVAILABLE_ACTION } from "./unavailable-action";

/*
 * My Course Card (Dashboard D4, package M-03). Figma: component set `Course Card` `2210:251`,
 * `State=Default` `2210:188`, `State=Hover` `2210:209`, `State=Intro` `2210:230` (page
 * 03 — Dashboard). Values re-read from Figma on 2026-12-06 (read-only).
 * "UI-complete, not functional": every value arrives through props; nothing is fetched or invented.
 *
 * - Box: the 228 card itself (Figma draws 232 = a 4px lift allowance + 228). The hover lift is a
 *   `transform`, so it never shifts the grid. No outer margin; the card fills its grid cell.
 * - Surface (local, the shared `Card` does not fit: DESIGN-SPECS): column, gap 14, padding 18,
 *   radius 20, 1px border. Obsidian 88%, Electric Sky 12% border.
 * - Content, inline start → end: Top Row (44 high, space-between: Accent Tile 44 / radius 14 / Sky
 *   14% with the icon 22 in Sky; Code Chip padding 4 / 10, radius 8, Sky 12% (U-08),
 *   `Dashboard/Meta` mono, LTR, truncates at 50% of the row), Course Name (`Dashboard/Stat Small`,
 *   aligned to the page's inline start, its text a `dir="auto"` isolate, clamped to 2 lines), Meta Row (lectures `Dashboard/Caption`
 *   Text Secondary at the start, percent `Dashboard/Caption` Text Primary at the end, both on one
 *   line), the shared `ProgressBar` (fill from the left, U-01) and the shared Secondary `Button`.
 * - Percent: `normalizeProgress(progress)` is the label, and the same `progress` goes to the bar
 *   (U-08). Out of range or `NaN` hides both, never shown as 0. No lectures and no progress: no Meta
 *   Row. No lectures: the percent stays at the inline end.
 * - Icon: an explicit `icon` prop, never mapped from the code or name (U-06). Decorative, not
 *   mirrored.
 * - States, CSS only (no client JavaScript):
 *   - Default: always.
 *   - Hover (Figma `2210:209`): only with `interactive`, on fine-pointer `:hover` or on
 *     `:focus-within`: lift 4px × `--motion-distance` (0 under reduced motion), Graphite 95%, Sky
 *     42% border, shadow `0 8px 24px` Sky 16%. `duration-base`, `ease-standard`. `interactive` is
 *     false in this increment: the action is unavailable, so the card must not look like active
 *     navigation (U-07) and none of these classes is rendered.
 *   - Intro (Figma `2210:230`, opacity 0): an entrance fade 0 → 1 with `@starting-style`,
 *     `duration-slow`, `ease-standard`. With `index`, the fade waits index × `duration-fast`
 *     (index capped at 4). The delay is multiplied by `--motion-distance`, so it is 0 under reduced
 *     motion; the opacity fade stays (design-values §1.3). No keyframes.
 * - Action: the shared Secondary `Button`, full width, `aria-disabled="true"`, no handler or link,
 *   with the Dashboard unavailable look (D1-6, P0-3). Described by the course name, so the identical
 *   "فتح المقرر" buttons stay distinguishable. It is the card's only focusable element.
 *
 * Tailwind reads class names from source text, so every class below is written in full.
 */

export type CourseCardIcon = "network" | "box" | "sigma" | "cpu";

export interface CourseCardCopy {
  /** "فتح المقرر" (Figma 2210:207). */
  actionLabel: string;
}

export interface CourseCardProps {
  copy: CourseCardCopy;
  /** Course code, e.g. "CS201" (Figma property `Code`). Required. */
  code: string;
  /** Course name as written (Figma property `Name`). Required. */
  name: string;
  /** Icon (Figma instance swap `Icon`). Required; chosen by the caller (U-06). */
  icon: CourseCardIcon;
  /** Lecture count label, preformatted with plural rules by the caller, e.g. "24 محاضرة". Optional. */
  lecturesLabel?: string;
  /** Progress 0–100 from a confirmed source. Optional: absent or invalid hides the percent and the track. */
  progress?: number;
  /** Accent tone of the tile, chip and progress fill (caller-chosen). Default `sky`. */
  tone?: CourseCardTone;
  /** Enables the Hover look for later use. Default false; stays false while the action is unavailable (U-07). */
  interactive?: boolean;
  /** Position in its grid, for the optional intro stagger (0-based, capped at 4). */
  index?: number;
  /** Layout only, merged last. */
  className?: string;
}

/** Highest stagger step: index 4 and above all wait 4 × `duration-fast`. */
const COURSE_CARD_MAX_STAGGER = 4;

/** An empty (or blank) string counts as absent, so it never leaves an empty element. */
function present(value: string | undefined): value is string {
  return typeof value === "string" && value.trim() !== "";
}

/** The stagger step for `index`, or `null` when there is no delay. */
function staggerStep(index: number | undefined): number | null {
  if (typeof index !== "number" || !Number.isFinite(index)) return null;
  const step = Math.min(Math.max(Math.floor(index), 0), COURSE_CARD_MAX_STAGGER);
  return step > 0 ? step : null;
}

/*
 * Surface and motion. One transition list: transform, shadow, background and border on
 * `duration-base` (hover), opacity on `duration-slow` with the stagger delay (intro).
 */
const CARD = [
  "flex min-w-0 flex-col gap-[14px] rounded-xl border p-[18px]",
  "border-accent-electric-sky/12 bg-surface-obsidian/88",
  "[transition:transform_var(--transition-duration-base)_var(--ease-standard),box-shadow_var(--transition-duration-base)_var(--ease-standard),background-color_var(--transition-duration-base)_var(--ease-standard),border-color_var(--transition-duration-base)_var(--ease-standard),opacity_var(--transition-duration-slow)_var(--ease-standard)_calc(var(--transition-duration-fast)*var(--cc-intro-step,0)*var(--motion-distance))]",
  "starting:opacity-0",
].join(" ");

/* The Figma Hover variant, rendered only with `interactive` (U-07). */
const CARD_INTERACTIVE = [
  "[@media(hover:hover)_and_(pointer:fine)]:hover:[transform:translateY(calc(-4px*var(--motion-distance)))]",
  "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-color-surface-graphite/95",
  "[@media(hover:hover)_and_(pointer:fine)]:hover:border-accent-electric-sky/42",
  "[@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_8px_24px_color-mix(in_oklab,var(--color-accent-electric-sky)_16%,transparent)]",
  "focus-within:[transform:translateY(calc(-4px*var(--motion-distance)))]",
  "focus-within:bg-color-surface-graphite/95",
  "focus-within:border-accent-electric-sky/42",
  "focus-within:shadow-[0_8px_24px_color-mix(in_oklab,var(--color-accent-electric-sky)_16%,transparent)]",
].join(" ");

const TOP_ROW = "flex h-[44px] items-center justify-between";
const TILE = "flex size-[44px] shrink-0 items-center justify-center rounded-[14px]";
const CHIP = "block min-w-0 max-w-[50%] rounded-sm px-[10px] py-xs font-mono text-dashboard-meta";

/*
 * Integration fix (owner decision 2026-12-07, PR #117 review): optional course accent tone, as on
 * the Figma section instances (`2219:218`, `2224:483`): CS202 Info Blue, MATH101 Success Green,
 * AI301 Cobalt. The tone is chosen by the caller, never derived from the course name or code.
 * `sky` (default) is the delivered look. Tints mirror the default's 14% tile / 12% chip; the Cobalt
 * tile and chip use Cobalt Edge with Electric Sky content, read from the Figma render (exact
 * instance properties NOT re-verified: Figma was not reachable when this was written).
 */
export type CourseCardTone = "sky" | "info" | "success" | "cobalt";

const TONE: Record<CourseCardTone, { tile: string; chip: string; bar: ProgressBarTone }> = {
  sky: {
    tile: "bg-accent-electric-sky/14 text-accent-electric-sky",
    chip: "bg-accent-electric-sky/12 text-accent-electric-sky",
    bar: "sky",
  },
  info: {
    tile: "bg-accent-info-blue/14 text-accent-info-blue",
    chip: "bg-accent-info-blue/12 light:bg-transparent text-accent-info-blue",
    bar: "info",
  },
  success: {
    tile: "bg-accent-success-green/14 text-accent-success-green",
    chip: "bg-accent-success-green/12 light:bg-transparent text-accent-success-green",
    bar: "success",
  },
  cobalt: {
    tile: "bg-accent-cobalt-edge/40 text-accent-electric-sky",
    chip: "bg-accent-cobalt-edge/30 text-accent-electric-sky",
    bar: "cobalt",
  },
};
const CHIP_TEXT = "block truncate";
const NAME = "line-clamp-2 break-words text-start text-dashboard-stat-small text-text-primary";
const META = "flex items-center justify-between";
const LECTURES = "shrink-0 whitespace-nowrap text-dashboard-caption text-text-secondary";
const PERCENT = "ms-auto shrink-0 whitespace-nowrap text-dashboard-caption text-text-primary";

function cx(...parts: (string | false | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

export function CourseCard({
  copy,
  code,
  name,
  icon,
  lecturesLabel,
  progress,
  tone = "sky",
  interactive = false,
  index,
  className,
}: CourseCardProps) {
  const nameId = useId();
  const percent = normalizeProgress(progress);
  const hasLectures = present(lecturesLabel);
  const step = staggerStep(index);
  const style = step === null ? undefined : ({ "--cc-intro-step": String(step) } as CSSProperties);

  return (
    <article
      aria-labelledby={nameId}
      data-dashboard-course-card=""
      data-interactive={interactive ? "true" : "false"}
      data-tone={tone}
      className={cx(CARD, interactive && CARD_INTERACTIVE, className)}
      style={style}
    >
      <div data-cc-top="" className={TOP_ROW}>
        <span data-cc-icon="" aria-hidden="true" className={cx(TILE, TONE[tone].tile)}>
          <Icon name={icon} size={22} />
        </span>
        <span data-cc-code="" className={cx(CHIP, TONE[tone].chip)}>
          <bdi dir="ltr" className={CHIP_TEXT}>
            {code}
          </bdi>
        </span>
      </div>

      {/*
       * Integration fix (owner decision 2026-12-06, as for M-01 and M-02): the heading keeps the page
       * direction, so the name aligns to the inline start (right in Arabic, left in English); the
       * inner `<bdi dir="auto">` keeps a Latin name in its LTR reading order and punctuation.
       */}
      <h3 id={nameId} data-cc-name="" className={NAME}>
        <bdi dir="auto">{name}</bdi>
      </h3>

      {hasLectures || percent !== null ? (
        <div data-cc-meta="" className={META}>
          {hasLectures ? (
            <span data-cc-lectures="" className={LECTURES}>
              {lecturesLabel}
            </span>
          ) : null}
          {percent !== null ? (
            <span data-cc-percent="" aria-hidden="true" className={PERCENT}>
              <bdi dir="ltr">{`${percent}%`}</bdi>
            </span>
          ) : null}
        </div>
      ) : null}

      {percent !== null ? (
        <ProgressBar value={progress} tone={TONE[tone].bar} aria-labelledby={nameId} />
      ) : null}

      <Button
        variant="secondary"
        type="button"
        aria-disabled="true"
        aria-describedby={nameId}
        data-cc-open=""
        className={cx("w-full", UNAVAILABLE_ACTION.secondary)}
      >
        {copy.actionLabel}
      </Button>
    </article>
  );
}
