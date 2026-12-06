import { useId } from "react";

import { StatusBadge, type StatusBadgeStatus } from "@/shared/ui/Badge";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";

import { UNAVAILABLE_ACTION } from "./unavailable-action";

/*
 * Recent Lecture Row (Dashboard D2, package M-02). Figma: component set
 * `Dashboard / Recent Lecture Row` `2482:1484` (holder `2482:1463`), variants `Size=Wide`
 * `2482:1464` (640 × 68 master; 1126 Desktop, 614 Tablet) and `Size=Compact` `2482:1474`
 * (318 × 106 master; 316 Mobile). Values re-read from Figma on 2026-12-06 (read-only).
 * "UI-complete, not functional": every value arrives through props; nothing is fetched or invented.
 *
 * - Surface: the shared `Card` `variant="inset"` as the `<li>` (white 3%, 1px Sky 12%, radius 14,
 *   padding 12 / 16), unchanged. Layout goes through `className`, as the Card contract allows. The
 *   row is static: no hover, pressed or selected state (none drawn).
 * - One DOM tree, laid out with CSS grid (DESIGN-SPECS "Responsive switching"):
 *   - Wide: `title badge date action`, column gap 16, items centred. The title block (title, then
 *     the course 2 below) fills; badge, date and button hug and never shrink. Two rows: the title
 *     at the bottom of row 1, the course at the top of row 2, and badge, date and button spanning
 *     both. Their extra height splits evenly over the two rows, so the title block stays vertically
 *     centred. Without a course the title spans both rows and centres itself. Height = shared 44 Button + 24 + 2 = 70 (U-02; Figma
 *     draws 68 with a 40 button).
 *   - Compact: `title badge / meta action`, row gap 10. Title row gap 10, meta row gap 12 (the
 *     button's 2px inline-start margin adds to the 10 column gap). The meta text is
 *     `{course} · {date}` in one wrapping run. Its wrapper is `display: contents` in Wide, so the
 *     course sits under the title and the date takes its own column. Every text is in the DOM once.
 *   - `size="auto"` (default) is Compact below 720 and Wide from `rail:` (CSS only, no JS).
 * - Text: title `Dashboard/Body Medium`, clamped to 2 lines, aligned to the page's inline start; its text is a `dir="auto"` isolate.
 *   Course and date `Dashboard/Caption` Text Secondary. Wide: course on 1 line with an ellipsis at
 *   the END of its text (the `<bdi>` is the truncating box, so an LTR course in RTL keeps its start
 *   visible), date on 1 line. Compact: the meta text wraps and clamps to 2 lines.
 * - Missing course or date: the element and the " · " separator disappear.
 * - Status: the shared `StatusBadge` (all four Figma statuses); the caller passes its label.
 * - Action: the shared Secondary `Button` "فتح", `aria-disabled="true"`, no handler, no link,
 *   with the Dashboard unavailable look (D1-6, P0-3). Described by its row's title, so identical
 *   "فتح" buttons stay distinguishable while the name stays the visible label (WCAG 2.5.3).
 *
 * Tailwind reads class names from source text, so every class below is written in full, once per
 * size: `compact`, `wide`, and `auto` (Compact classes plus the Wide ones under `rail:`).
 */

export type RecentLectureRowSize = "auto" | "wide" | "compact";

export interface RecentLectureRowCopy {
  /** "فتح" (Figma 2482:1468). */
  openLabel: string;
  /** Localized status label, e.g. "قيد المعالجة" (Figma 2258:1026). */
  statusLabel: string;
}

export interface RecentLectureRowProps {
  copy: RecentLectureRowCopy;
  /** Lecture title as written. Required. */
  title: string;
  /** Processing status (the four Figma statuses). Required. */
  status: StatusBadgeStatus;
  /** Course line, preformatted, e.g. "CS201 — Data Structures". Optional. */
  courseLabel?: string;
  /** Formatted date shown to the user, e.g. "26 أكتوبر 2026". Optional. */
  dateLabel?: string;
  /** Machine date for `<time dateTime>`, e.g. "2026-10-26". Optional, only with `dateLabel`. */
  dateTime?: string;
  /** Figma `Size`. Default "auto": Compact below 720, Wide from 720. */
  size?: RecentLectureRowSize;
  /** Layout only, merged last. */
  className?: string;
}

/** An empty (or blank) string counts as absent, so it never leaves an empty element. */
function present(value: string | undefined): value is string {
  return typeof value === "string" && value.trim() !== "";
}

type SizeClasses = Record<RecentLectureRowSize, string>;

const ROW: SizeClasses = {
  compact: "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-[10px]",
  wide: "grid grid-cols-[minmax(0,1fr)_auto_auto_auto] grid-rows-[auto_auto] items-center gap-x-[16px] gap-y-0",
  auto: "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-[10px] rail:grid-cols-[minmax(0,1fr)_auto_auto_auto] rail:grid-rows-[auto_auto] rail:gap-x-[16px] rail:gap-y-0",
};

const TITLE_BASE =
  "min-w-0 line-clamp-2 break-words text-start text-dashboard-body-medium text-text-primary";
const TITLE: SizeClasses = {
  compact: "col-start-1 row-start-1",
  wide: "col-start-1 row-start-1 self-end",
  auto: "col-start-1 row-start-1 rail:self-end",
};
/* Without a course the title is alone in its column: it spans both rows and centres itself. */
const TITLE_ALONE: SizeClasses = {
  compact: "col-start-1 row-start-1",
  wide: "col-start-1 row-span-full self-center",
  auto: "col-start-1 row-start-1 rail:row-span-full rail:self-center",
};

/* Course + separator + date. Compact: one wrapping, clamped text run. Wide: `display: contents`. */
const META_BASE = "text-start text-dashboard-caption text-text-secondary";
const META: SizeClasses = {
  compact: "col-start-1 row-start-2 min-w-0 line-clamp-2 break-words",
  wide: "contents",
  auto: "col-start-1 row-start-2 min-w-0 line-clamp-2 break-words rail:contents",
};

const COURSE: SizeClasses = {
  compact: "inline",
  wide: "col-start-1 row-start-2 self-start mt-[2px] min-w-0 overflow-hidden whitespace-nowrap text-start",
  auto: "inline rail:col-start-1 rail:row-start-2 rail:self-start rail:mt-[2px] rail:block rail:min-w-0 rail:overflow-hidden rail:whitespace-nowrap",
};

/* The `<bdi>` is the truncating box in Wide, so the ellipsis cuts the END of the course text. */
const COURSE_TEXT: SizeClasses = {
  compact: "",
  wide: "inline-block max-w-full truncate align-top",
  auto: "rail:inline-block rail:max-w-full rail:truncate rail:align-top",
};

const SEPARATOR: SizeClasses = { compact: "inline", wide: "hidden", auto: "inline rail:hidden" };

const DATE: SizeClasses = {
  compact: "inline",
  wide: "col-start-3 row-span-full whitespace-nowrap",
  auto: "inline rail:col-start-3 rail:row-span-full rail:whitespace-nowrap",
};

const BADGE: SizeClasses = {
  compact: "col-start-2 row-start-1 justify-self-end",
  wide: "col-start-2 row-span-full",
  auto: "col-start-2 row-start-1 justify-self-end rail:row-span-full rail:justify-self-auto",
};

const ACTION: SizeClasses = {
  compact: "col-start-2 row-start-2 justify-self-end ms-[2px]",
  wide: "col-start-4 row-span-full",
  auto: "col-start-2 row-start-2 justify-self-end ms-[2px] rail:col-start-4 rail:row-span-full rail:justify-self-auto rail:ms-0",
};

function cx(...parts: (string | false | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

export function RecentLectureRow({
  copy,
  title,
  status,
  courseLabel,
  dateLabel,
  dateTime,
  size = "auto",
  className,
}: RecentLectureRowProps) {
  const titleId = useId();
  const hasCourse = present(courseLabel);
  const hasDate = present(dateLabel);

  return (
    <Card
      as="li"
      variant="inset"
      data-dashboard-recent-lecture=""
      data-size={size}
      className={cx(ROW[size], className)}
    >
      {/*
       * Integration fix (owner decision 2026-12-06, as for M-01): the paragraph keeps the page
       * direction, so the title aligns to the inline start (right in Arabic, left in English); the
       * inner `<bdi dir="auto">` keeps a Latin title in its LTR reading order and punctuation.
       */}
      <p
        id={titleId}
        data-rl-title=""
        className={cx(TITLE_BASE, (hasCourse ? TITLE : TITLE_ALONE)[size])}
      >
        <bdi dir="auto">{title}</bdi>
      </p>

      {hasCourse || hasDate ? (
        <div className={cx(META_BASE, META[size])}>
          {hasCourse ? (
            <p data-rl-course="" className={COURSE[size]}>
              <bdi className={COURSE_TEXT[size] || undefined}>{courseLabel}</bdi>
            </p>
          ) : null}
          {hasCourse && hasDate ? (
            <span aria-hidden="true" className={SEPARATOR[size]}>
              {" · "}
            </span>
          ) : null}
          {hasDate ? (
            <time
              data-rl-date=""
              {...(present(dateTime) ? { dateTime } : {})}
              className={DATE[size]}
            >
              {dateLabel}
            </time>
          ) : null}
        </div>
      ) : null}

      <StatusBadge status={status} data-rl-status="" className={BADGE[size]}>
        {copy.statusLabel}
      </StatusBadge>

      <Button
        variant="secondary"
        aria-disabled="true"
        aria-describedby={titleId}
        data-rl-open=""
        className={cx(ACTION[size], UNAVAILABLE_ACTION.secondary)}
      >
        {copy.openLabel}
      </Button>
    </Card>
  );
}
