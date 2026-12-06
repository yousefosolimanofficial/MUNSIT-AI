import Image from "next/image";
import { useId } from "react";

import { Button } from "@/shared/ui/Button";
import { Icon } from "@/shared/ui/Icon";
import { Ltr } from "@/shared/ui/Ltr";
import { normalizeProgress, ProgressBar } from "@/shared/ui/ProgressBar";

import { UNAVAILABLE_ACTION } from "./unavailable-action";

/*
 * Continue Learning card (Dashboard D2, package M-01). Figma: Desktop `2217:178` (1160 × 218),
 * Tablet `2224:441` (648 × 298), Mobile `2238:790` (350 × 486), page `2173:808`.
 * "UI-complete, not functional": every value arrives through props; nothing is fetched or invented.
 *
 * - Card: radius 24, 1px Electric Sky 20% (inside), padding 24 (Figma Mobile 25; U-08 says 24),
 *   Obsidian 92% with a Cobalt Edge 20% → 0% wash. The wash is 20% at the inline end (the action
 *   side): physical left in RTL, mirrored in LTR (DESIGN-SPECS).
 * - Layout: Mobile (< 720) a column with gap 18, the thumbnail centred on top. `rail:` a row with
 *   gap 28, items centred, the button inside Lecture Info at full width. `xl:` Lecture Info turns
 *   into a row: the text stack (fills, 564 at 1440) and the 190-wide action column, gap 28. The
 *   button is rendered once; only flex layout moves it.
 * - Thumbnail: 300 × 168, radius 18, 1px Electric Sky 30% (inside). Fill read from Figma
 *   `2217:196` on 2026-12-06: linear gradient, transform [[0.8, 0.6, −0.2], [−0.6, 0.8, 0.3]],
 *   Deep Space (#02193B) at 0 → Cobalt Edge (#143CA3) at 1, both opaque. On the 300:168 box that
 *   is exactly `143.25deg` with stops at 14.286% / 85.714% (Figma's own CSS output). It is written
 *   as a raw `linear-gradient` so it interpolates in sRGB like Figma (Tailwind's `bg-linear-*`
 *   interpolates in OKLab). Figma draws RTL only: the same gradient is kept in LTR, not mirrored,
 *   pending visual review. Below 350 it shrinks with `max-width: 300px` and aspect ratio 300 / 168,
 *   so the angle stays exact. The Figma "BST Diagram" sample art is not recreated (U-03).
 * - Play disc 56 (white 20%, 1.5px white 50%) with `play` 22; duration chip at bottom 10 /
 *   inline start 20, padding 3 / 8, radius 8, Void Black 72%. Both visual only (`aria-hidden`).
 * - Progress: `normalizeProgress(progress)` gives the label and the same `progress` goes to the
 *   shared ProgressBar, so they always agree (U-08). The fill grows from the left in both
 *   directions (U-01, built into ProgressBar). `null` hides the whole row.
 * - `durationLabel` is display-only metadata (U-04): shown as given, never parsed or named.
 * - Action: the shared primary Button, `aria-disabled="true"`, no handler, no link, with the
 *   Dashboard unavailable look (D1-6, P0-3). Focusable; its focus ring is unchanged.
 * - Text: heading on one line, course truncated to one line at the end of its LTR text (also in
 *   RTL), title clamped to two lines (the full text stays in the DOM). The title aligns to the inline start of the page; its text is a `dir="auto"` isolate.
 *
 * Tailwind reads class names from source text, so every class below is written in full.
 */

export interface ContinueLearningCopy {
  /** "تابع من حيث توقفت" (Figma 2217:183). */
  heading: string;
  /** "متابعة المحاضرة" (Figma 2217:180). */
  actionLabel: string;
}

export interface ContinueLearningThumbnail {
  src: string;
  width: number;
  height: number;
  /** Omit for a decorative image (default). */
  alt?: string;
}

export interface ContinueLearningCardProps {
  copy: ContinueLearningCopy;
  /** Lecture title, shown as written (often Latin). Required. */
  lectureTitle: string;
  /** Course line, preformatted by the caller, e.g. "CS201 — Data Structures". Optional. */
  courseLabel?: string;
  /** Progress 0–100, from a confirmed source only. `normalizeProgress` → `null` hides the row. */
  progress?: number;
  /** Preformatted display-only text, e.g. "42:18" (U-04). Absent hides the chip and the row. */
  durationLabel?: string;
  /** Lecture image. Absent shows only the tile background and the play disc (U-03). */
  thumbnail?: ContinueLearningThumbnail;
  /** Layout only (margin, width), merged last. */
  className?: string;
}

/** An empty (or blank) string counts as absent, so it never leaves an empty element. */
function present(value: string | undefined): value is string {
  return typeof value === "string" && value.trim() !== "";
}

/* Cobalt Edge 20% at the inline end → 0% at the inline start. */
const CARD = [
  "flex min-w-0 flex-col gap-[18px] rail:flex-row rail:items-center rail:gap-[28px]",
  "rounded-2xl border border-accent-electric-sky/20 p-[24px]",
  "bg-surface-obsidian/92 bg-origin-border",
  "rtl:bg-[linear-gradient(to_right,color-mix(in_srgb,var(--color-accent-cobalt-edge)_20%,transparent),transparent)]",
  "ltr:bg-[linear-gradient(to_left,color-mix(in_srgb,var(--color-accent-cobalt-edge)_20%,transparent),transparent)]",
].join(" ");

const THUMBNAIL = [
  "relative isolate shrink-0 overflow-hidden rounded-[18px]",
  "aspect-[300/168] w-full max-w-[300px] self-center",
  "rail:h-[168px] rail:w-[300px] rail:max-w-none rail:aspect-auto",
  "bg-origin-border bg-[linear-gradient(143.25deg,var(--color-accent-deep-space)_14.286%,var(--color-accent-cobalt-edge)_85.714%)]",
].join(" ");

/* The inside stroke, drawn above the image as Figma draws it. */
const THUMBNAIL_BORDER =
  "pointer-events-none absolute inset-0 rounded-[18px] border border-accent-electric-sky/30";

const PLAY_DISC = [
  "absolute inset-0 m-auto flex size-[56px] items-center justify-center rounded-full",
  "border-[1.5px] border-text-primary/50 bg-text-primary/20 text-text-primary",
].join(" ");

const CHIP = [
  "absolute bottom-[10px] start-[20px] rounded-sm px-[8px] py-[3px]",
  "bg-surface-void-black/72 font-mono text-dashboard-meta text-text-primary whitespace-nowrap",
].join(" ");

const INFO = [
  "flex w-full min-w-0 flex-col gap-sm rail:flex-1",
  "xl:flex-row xl:items-center xl:gap-[28px]",
].join(" ");

const TEXT_STACK = "flex min-w-0 flex-col gap-sm xl:flex-1";

const HEADING = "truncate text-start text-dashboard-title-m text-text-primary";
/*
 * Course line: Latin text isolated LTR inside the card's direction. The `<p>` keeps the card's
 * direction and `text-align: start`, so the line sits at the inline start (right in RTL). The
 * `<bdi dir="ltr">` is the truncating box (shrink-to-fit, at most the line's width): being LTR, its
 * ellipsis cuts the END of the course text ("CS201 — Data Struc…"). Truncating the RTL `<p>`
 * instead would clip the beginning of the LTR run in Arabic.
 */
const COURSE =
  "overflow-hidden whitespace-nowrap text-start font-mono text-dashboard-meta text-accent-electric-sky";
const COURSE_TEXT = "inline-block max-w-full truncate align-top";
const TITLE = "line-clamp-2 break-words text-start text-heading-small text-text-primary";
const PERCENT = "shrink-0 text-dashboard-stat-small text-accent-electric-sky";
const DURATION = "flex items-center gap-[6px] text-text-secondary";

const ACTION = ["w-full xl:w-[190px] xl:shrink-0", UNAVAILABLE_ACTION.primary].join(" ");

export function ContinueLearningCard({
  copy,
  lectureTitle,
  courseLabel,
  progress,
  durationLabel,
  thumbnail,
  className,
}: ContinueLearningCardProps) {
  const headingId = useId();
  const titleId = useId();
  const percent = normalizeProgress(progress);
  const hasDuration = present(durationLabel);
  const imageAlt = thumbnail && present(thumbnail.alt) ? thumbnail.alt : undefined;

  return (
    <section
      aria-labelledby={headingId}
      data-dashboard-continue-learning=""
      className={[CARD, className].filter(Boolean).join(" ")}
    >
      <div
        data-cl-thumbnail=""
        {...(imageAlt === undefined ? { "aria-hidden": true } : {})}
        className={THUMBNAIL}
      >
        {thumbnail ? (
          <Image
            src={thumbnail.src}
            width={thumbnail.width}
            height={thumbnail.height}
            alt={imageAlt ?? ""}
            sizes="(min-width: 720px) 300px, 100vw"
            className="absolute inset-0 size-full object-cover"
          />
        ) : null}
        <span aria-hidden="true" className={THUMBNAIL_BORDER} />
        <span aria-hidden="true" className={PLAY_DISC}>
          <Icon name="play" size={22} />
        </span>
        {hasDuration ? (
          <span aria-hidden="true" className={CHIP}>
            <Ltr>{durationLabel}</Ltr>
          </span>
        ) : null}
      </div>

      <div data-cl-info="" className={INFO}>
        <div className={TEXT_STACK}>
          <h2 id={headingId} className={HEADING}>
            {copy.heading}
          </h2>
          {present(courseLabel) ? (
            <p data-cl-course="" className={COURSE}>
              {/* The shared `Ltr` takes no class, so the same `<bdi dir="ltr">` is written here. */}
              <bdi dir="ltr" className={COURSE_TEXT}>
                {courseLabel}
              </bdi>
            </p>
          ) : null}
          {/*
           * Integration fix (owner decision 2026-12-06): the paragraph keeps the page direction, so
           * the title aligns to the inline start (right in Arabic, left in English); the inner
           * `<bdi dir="auto">` keeps a Latin title in its LTR reading order and punctuation.
           */}
          <p id={titleId} data-cl-title="" className={TITLE}>
            <bdi dir="auto">{lectureTitle}</bdi>
          </p>
          {percent !== null ? (
            <div data-cl-progress="" className="flex items-center gap-sm">
              <ProgressBar value={progress} aria-labelledby={titleId} className="min-w-0 flex-1" />
              <span aria-hidden="true" className={PERCENT}>
                <Ltr>{`${percent}%`}</Ltr>
              </span>
            </div>
          ) : null}
          {hasDuration ? (
            <p data-cl-duration="" className={DURATION}>
              <Icon name="clock" size={16} />
              <span className="font-mono text-dashboard-meta">
                <Ltr>{durationLabel}</Ltr>
              </span>
            </p>
          ) : null}
        </div>
        <Button aria-disabled="true" aria-describedby={titleId} className={ACTION}>
          {copy.actionLabel}
        </Button>
      </div>
    </section>
  );
}
