import { useId, type ReactNode } from "react";

import type { IconName } from "@/design-system/icons/manifest";
import type { AppMessages } from "@/i18n/messages";
import { StatusBadge } from "@/shared/ui/Badge";
import { Button } from "@/shared/ui/Button";
import { Icon } from "@/shared/ui/Icon";

import { courseLabel, formatDuration, formatFileSize, formatLectureDate } from "../model/format";
import type { Lecture, LectureDevice, LectureFileKind, LectureStatus } from "../model/library";
import { LectureThumbnail } from "./LectureThumbnail";
import { ProcessingIndicator } from "./ProcessingIndicator";
import { UNAVAILABLE_ACTION } from "./unavailable-action";

/*
 * Lecture Card (Phase 10 P10-1). Figma component set `Lecture / Card` `2260:1853`:
 * Layout (Grid | List) × Status (Ready | Processing | Pending | Failed) × State (Default | Hover |
 * Pressed). Values: docs/design-values.md §19. Feature-scoped (D-P10-7).
 *
 * - Every value comes from the `lecture` prop; nothing is fetched or invented. A missing duration
 *   (Pending / Failed in Figma, or unknown) removes the duration group.
 * - The card itself is not a link: no lecture destination exists yet, so the Pressed state
 *   (`2271:4773`, Ink 99% / Sky 65%) is recorded but not applied. Hover (`2260:1079`: Obsidian
 *   97%, Sky 42% border, Sky 14% shadow 0 8 14) shows on fine pointers only.
 * - Actions ("فتح المحاضرة", "عرض الحالة", "إعادة المحاولة") and the More button have no
 *   destination or backend yet (D-P10-4): `aria-disabled` shared Buttons with the unavailable look,
 *   described by the card title so identical labels stay distinguishable.
 * - Per-card status is preserved (D-P10-2): each card shows its own badge, features area and action.
 * - Order follows the Figma RTL frames; logical properties only, so English mirrors it.
 * - Device variant (development local adapter only, PROPOSED — docs/design-values.md §20): when
 *   the lecture has `device` AND the caller passes `device` props, the status badge becomes
 *   "محفوظ على هذا الجهاز" (neutral Pending tone), the features area shows the file type and
 *   size instead of AI tools (nothing was processed), and the action opens the saved file.
 */

export type LectureCardLayout = "grid" | "list";
export type LecturesCopy = AppMessages["lectures"];

/** Copy and handler for lectures saved on this device (development local adapter). */
export interface LectureDeviceProps {
  copy: Pick<AppMessages["lecturesLocal"], "savedOnDevice" | "kind" | "open">;
  onOpen: (lecture: Lecture) => void;
}

export interface LectureCardProps {
  lecture: Lecture;
  layout: LectureCardLayout;
  copy: LecturesCopy;
  locale: string;
  /** Only the development local library passes this. */
  device?: LectureDeviceProps;
}

const KIND_ICON: Record<LectureFileKind, IconName> = {
  audio: "mic",
  video: "play",
  pdf: "fileText",
};

function DeviceFileInfo({
  file,
  copy,
  layout,
}: {
  file: LectureDevice;
  copy: LectureDeviceProps["copy"];
  layout: LectureCardLayout;
}) {
  return (
    <p
      data-lecture-file={file.kind}
      className={`flex items-center gap-[8px] text-dashboard-caption text-text-secondary ${layout === "grid" ? "min-h-[72px] items-start" : "min-h-[32px]"}`}
    >
      <Icon name={KIND_ICON[file.kind]} size={16} />
      <span>
        {copy.kind[file.kind]}
        {" · "}
        <span dir="ltr" className="font-mono text-dashboard-meta whitespace-nowrap">
          {formatFileSize(file.sizeBytes)}
        </span>
      </span>
    </p>
  );
}

const CARD_BASE =
  "rounded-[16px] border border-accent-electric-sky/12 bg-surface-obsidian/88 transition-[background-color,border-color,box-shadow] duration-base ease-standard [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent-electric-sky/42 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface-obsidian/97 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_8px_14px_color-mix(in_srgb,var(--color-accent-electric-sky)_14%,transparent)]";

const CARD_LAYOUT: Record<LectureCardLayout, string> = {
  grid: "flex h-full flex-col gap-[14px] p-[12px]",
  list: "flex flex-wrap items-center gap-[16px] p-[14px] rail:flex-nowrap",
};

/* Feature order is the Figma inline-start order (Ready chips `2260:1013`, List tiles `2260:1403`). */
const FEATURES = [
  { key: "transcript", icon: "fileText" },
  { key: "summary", icon: "sparkles" },
  { key: "questions", icon: "help" },
  { key: "notes", icon: "file" },
] as const satisfies readonly { key: keyof LecturesCopy["features"]; icon: IconName }[];

function actionFor(status: LectureStatus, copy: LecturesCopy) {
  switch (status) {
    case "ready":
      return { label: copy.card.open, variant: "primary" as const };
    case "processing":
    case "pending":
      return { label: copy.card.viewStatus, variant: "secondary" as const };
    case "failed":
      return { label: copy.card.retry, variant: "danger" as const };
  }
}

function CardAction({
  status,
  copy,
  describedBy,
  className,
}: {
  status: LectureStatus;
  copy: LecturesCopy;
  describedBy: string;
  className: string;
}) {
  const action = actionFor(status, copy);
  return (
    <Button
      variant={action.variant}
      aria-disabled="true"
      aria-describedby={describedBy}
      data-lecture-action={status}
      className={`${className} ${action.variant === "primary" ? UNAVAILABLE_ACTION.primary : UNAVAILABLE_ACTION.secondary}`}
    >
      {action.label}
    </Button>
  );
}

function MoreButton({
  layout,
  label,
  describedBy,
}: {
  layout: LectureCardLayout;
  label: string;
  describedBy: string;
}) {
  const look =
    layout === "grid"
      ? "absolute end-[11px] top-[11px] size-[32px] rounded-[16px] border-text-primary/12 bg-surface-void-black/55"
      : "size-[36px] shrink-0 rounded-[12px] border-accent-electric-sky/14 bg-text-primary/4";
  return (
    <button
      type="button"
      aria-disabled="true"
      aria-label={label}
      aria-describedby={describedBy}
      data-lecture-more=""
      className={`flex cursor-not-allowed items-center justify-center border text-text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-electric-sky ${look}`}
    >
      <Icon name="more" size={18} />
    </button>
  );
}

function MetaRow({
  lecture,
  copy,
  locale,
  layout,
}: {
  lecture: Lecture;
  copy: LecturesCopy;
  locale: string;
  layout: LectureCardLayout;
}) {
  const date = formatLectureDate(lecture.date, locale);
  const duration = formatDuration(lecture.durationSeconds);
  if (!date && !duration) return null;
  return (
    <div
      className={`flex items-center ${layout === "grid" ? "justify-between" : "gap-[14px]"} text-text-secondary`}
    >
      {date ? (
        <time dateTime={lecture.date} className="text-dashboard-caption whitespace-nowrap">
          {date}
        </time>
      ) : null}
      {duration ? (
        <span className="flex items-center gap-[6px]">
          <Icon name="clock" size={14} />
          <span className="sr-only">{copy.card.duration}</span>
          <span dir="ltr" className="font-mono text-dashboard-meta whitespace-nowrap">
            {duration}
          </span>
        </span>
      ) : null}
    </div>
  );
}

function GridFeatures({ status, copy }: { status: LectureStatus; copy: LecturesCopy }) {
  let content: ReactNode;
  switch (status) {
    case "ready": {
      const rows = [FEATURES.slice(0, 2), FEATURES.slice(2)];
      content = (
        <ul aria-label={copy.features.label} className="flex flex-col gap-[6px]">
          {rows.map((row) => (
            <li key={row[0]?.key} className="flex flex-wrap gap-[6px]">
              {row.map((feature) => (
                <span
                  key={feature.key}
                  className="flex items-center gap-[6px] rounded-[8px] border border-accent-electric-sky/16 bg-accent-electric-sky/8 px-[8px] py-[5px] text-dashboard-caption whitespace-nowrap text-text-secondary"
                >
                  <Icon name={feature.icon} size={14} />
                  {copy.features[feature.key]}
                </span>
              ))}
            </li>
          ))}
        </ul>
      );
      break;
    }
    case "processing":
      content = (
        <div className="flex flex-col gap-[6px]">
          <ProcessingIndicator label={copy.card.processing} />
          <p className="text-dashboard-caption text-text-muted-readable">
            {copy.card.processingNote}
          </p>
        </div>
      );
      break;
    case "pending":
      content = (
        <p className="flex items-center gap-[8px] text-dashboard-caption text-text-secondary">
          <Icon name="clock" size={16} />
          <span>{copy.card.pendingNote}</span>
        </p>
      );
      break;
    case "failed":
      content = (
        <p className="flex items-center gap-[8px] rounded-[10px] border border-accent-coral-pulse/22 bg-accent-coral-pulse/8 px-[12px] py-[10px] text-dashboard-caption text-accent-coral-pulse">
          <Icon name="alert" size={16} />
          <span>{copy.card.failedNote}</span>
        </p>
      );
      break;
  }
  return <div className="min-h-[72px]">{content}</div>;
}

function ListFeatures({ status, copy }: { status: LectureStatus; copy: LecturesCopy }) {
  switch (status) {
    case "ready":
      return (
        <ul aria-label={copy.features.label} className="flex min-h-[32px] items-center gap-[6px]">
          {FEATURES.map((feature) => (
            <li
              key={feature.key}
              title={copy.features[feature.key]}
              className="flex size-[28px] items-center justify-center rounded-[8px] border border-accent-electric-sky/16 bg-accent-electric-sky/8 text-text-secondary"
            >
              <Icon name={feature.icon} size={14} />
              <span className="sr-only">{copy.features[feature.key]}</span>
            </li>
          ))}
        </ul>
      );
    case "processing":
      return (
        <div className="min-h-[32px]">
          <ProcessingIndicator label={copy.card.processing} />
        </div>
      );
    case "pending":
      return (
        <p className="min-h-[32px] text-dashboard-caption text-text-secondary">
          {copy.card.pendingNoteShort}
        </p>
      );
    case "failed":
      return (
        <p className="min-h-[32px] text-dashboard-caption text-accent-coral-pulse">
          {copy.card.failedNoteShort}
        </p>
      );
  }
}

export function LectureCard({ lecture, layout, copy, locale, device }: LectureCardProps) {
  const titleId = useId();
  const course = courseLabel(lecture.course);
  const file = device && lecture.device ? lecture.device : null;
  const badge = file ? (
    <StatusBadge status="pending" data-lecture-device="">
      {device?.copy.savedOnDevice}
    </StatusBadge>
  ) : (
    <StatusBadge status={lecture.status} data-lecture-status={lecture.status}>
      {copy.status[lecture.status]}
    </StatusBadge>
  );
  const action = (className: string) =>
    file && device ? (
      <Button
        aria-describedby={titleId}
        data-lecture-open=""
        onClick={() => device.onOpen(lecture)}
        className={className}
      >
        {device.copy.open}
      </Button>
    ) : (
      <CardAction status={lecture.status} copy={copy} describedBy={titleId} className={className} />
    );
  const title = (
    <h3
      id={titleId}
      className="line-clamp-2 text-start font-sans text-dashboard-stat-small break-words text-text-primary"
    >
      <bdi dir="auto">{lecture.title}</bdi>
    </h3>
  );
  const courseLine = (
    <p className="truncate text-start font-mono text-dashboard-meta text-accent-electric-sky">
      <bdi dir="auto">{course}</bdi>
    </p>
  );

  if (layout === "grid") {
    return (
      <article
        aria-labelledby={titleId}
        data-lecture-card="grid"
        className={`${CARD_BASE} ${CARD_LAYOUT.grid}`}
      >
        <div className="relative">
          <LectureThumbnail art={lecture.art} layout="grid" />
          <div className="absolute start-[11px] top-[11px]">{badge}</div>
          <MoreButton layout="grid" label={copy.card.more} describedBy={titleId} />
        </div>
        <div className="flex flex-1 flex-col gap-[14px] px-[4px] pb-[4px]">
          <div className="flex flex-col gap-[6px]">
            {courseLine}
            {title}
            <MetaRow lecture={lecture} copy={copy} locale={locale} layout="grid" />
          </div>
          <div className="flex-1">
            {file && device ? (
              <DeviceFileInfo file={file} copy={device.copy} layout="grid" />
            ) : (
              <GridFeatures status={lecture.status} copy={copy} />
            )}
          </div>
          {action("w-full")}
        </div>
      </article>
    );
  }

  return (
    <article
      aria-labelledby={titleId}
      data-lecture-card="list"
      className={`${CARD_BASE} ${CARD_LAYOUT.list}`}
    >
      <LectureThumbnail art={lecture.art} layout="list" />
      <div className="flex min-w-0 flex-1 basis-[200px] flex-col gap-[4px]">
        {title}
        {courseLine}
        <MetaRow lecture={lecture} copy={copy} locale={locale} layout="list" />
        {file && device ? (
          <DeviceFileInfo file={file} copy={device.copy} layout="list" />
        ) : (
          <ListFeatures status={lecture.status} copy={copy} />
        )}
      </div>
      <div className="flex shrink-0 items-center gap-[16px]">
        {badge}
        {action("w-[120px] px-0")}
        <MoreButton layout="list" label={copy.card.more} describedBy={titleId} />
      </div>
    </article>
  );
}
