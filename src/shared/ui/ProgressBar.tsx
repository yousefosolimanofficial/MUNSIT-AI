import type { ComponentPropsWithRef } from "react";

/*
 * MUNSIT AI — Progress Bar (Phase 09 P0-2). Figma: component `Progress Bar` `2210:303`
 * (page 03 — Dashboard), and the Course Card "Progress Track" frames that repeat it.
 *
 * - Track: 6 high, radius 3, white 8% (`text-primary` #ffffff at 8%). Width comes from the caller
 *   (`className`); the Figma master is 240 wide and every instance stretches to its container.
 * - Fill: radius 3, in one of the three colours the Figma instances use (`tone`):
 *   `sky` Accent / Electric Sky (Continue Learning, Course Card), `coral` Accent / Coral Pulse and
 *   `warning` Semantic / Warning (Needs Attention topics); `info` Info Blue, `success` Success Green
 *   and `cobalt` (Cobalt Edge → Electric Sky gradient) for the Course Card accent tones (M-03).
 * - Direction: the fill grows from the physical LEFT in Arabic and English, as drawn in every
 *   Figma frame (owner decision U-01, 2026-12-05). The track is `dir="ltr"` so the fill's start is
 *   always the left edge.
 * - Value: a percentage 0–100. `normalizeProgress` is the single source for the fill and any
 *   visible label, so they never disagree (owner decision U-08). A value outside 0–100 or not a
 *   finite number renders nothing: no progress is ever invented.
 * - Accessibility: `role="progressbar"` with `aria-valuemin` 0, `aria-valuemax` 100 and
 *   `aria-valuenow`; an accessible name is required (`aria-label` or `aria-labelledby`).
 * - Server Component: no state or effects. The width change on a new value is a short transition
 *   (`duration-slow`, `ease-standard`), none under reduced motion.
 *
 * Tailwind reads class names from source text, so every class below is written in full.
 */

/** Fill colours used by the Figma instances. */
export type ProgressBarTone = "sky" | "coral" | "warning" | "info" | "success" | "cobalt";

/** Rounded percentage 0–100, or `null` when the value cannot be shown (missing, NaN, out of range). */
export function normalizeProgress(value: number | null | undefined): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  if (value < 0 || value > 100) return null;
  return Math.round(value);
}

type AccessibleName =
  | { "aria-label": string; "aria-labelledby"?: never }
  | { "aria-labelledby": string; "aria-label"?: never };

export type ProgressBarProps = {
  /** Percentage 0–100. Anything else renders nothing. */
  value: number | null | undefined;
  /** Fill colour (Figma instance). Default `sky`. */
  tone?: ProgressBarTone;
  /** Layout only (width, margin). Never colour, height or radius. */
  className?: string;
} & AccessibleName &
  Omit<
    ComponentPropsWithRef<"div">,
    | "className"
    | "children"
    | "role"
    | "dir"
    | "style"
    | "aria-label"
    | "aria-labelledby"
    | "aria-valuemin"
    | "aria-valuemax"
    | "aria-valuenow"
    | "dangerouslySetInnerHTML"
  >;

/** Component sizes, not tokens: 6 high, radius 3 (Figma `2210:303`). */
const TRACK_CLASSES = "block h-[6px] w-full overflow-hidden rounded-[3px] bg-text-primary/8";
const FILL_CLASSES =
  "block h-full rounded-[3px] transition-[width] duration-slow ease-standard motion-reduce:transition-none";

const TONE_CLASSES: Record<ProgressBarTone, string> = {
  sky: "bg-accent-electric-sky",
  coral: "bg-accent-coral-pulse",
  warning: "bg-semantic-warning",
  info: "bg-accent-info-blue",
  success: "bg-accent-success-green",
  cobalt: "bg-linear-to-r from-accent-cobalt-edge to-accent-electric-sky",
};

export function ProgressBar({ value, tone = "sky", className, ...rest }: ProgressBarProps) {
  const percent = normalizeProgress(value);
  if (percent === null) return null;

  return (
    <div
      {...rest}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      dir="ltr"
      data-tone={tone}
      className={[TRACK_CLASSES, className].filter(Boolean).join(" ")}
    >
      <span
        aria-hidden="true"
        data-progress-fill=""
        className={`${FILL_CLASSES} ${TONE_CLASSES[tone]}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
