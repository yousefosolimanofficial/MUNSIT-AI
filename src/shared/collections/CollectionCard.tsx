import type { ReactNode } from "react";

import type { AppMessages } from "@/i18n/messages";
import { Link } from "@/i18n/navigation";
import { Icon } from "@/shared/ui/Icon";

import {
  courseLabel,
  fillTemplate,
  formatClock,
  type CollectionItem,
  type CollectionType,
} from "./collections";

/*
 * Shared content card for Favorites (Figma `2437:467`) and My Folders (`2449:648`): type badge,
 * controls slot (star / select / menu), title, course, source lecture, description, meta chips, a
 * date line and the open action. Grid card or list row. Latin titles and courses are isolated LTR.
 */

export type CollectionsCopy = AppMessages["collections"];

export const COLLECTION_FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";

export const TYPE_ICON: Record<CollectionType, "book" | "fileText" | "help" | "note"> = {
  lecture: "book",
  summary: "fileText",
  questions: "help",
  note: "note",
};

// Light: lighter tints keep the accent label at >= 4.5:1 (FC-02, A-11). Dark is unchanged.
const TYPE_CHIP: Record<CollectionType, string> = {
  lecture: "border-accent-electric-sky/26 bg-accent-electric-sky/12 text-accent-electric-sky",
  summary:
    "border-accent-info-blue/26 bg-accent-info-blue/12 light:bg-accent-info-blue/5 text-accent-info-blue",
  questions:
    "border-accent-success-green/26 bg-accent-success-green/12 light:bg-accent-success-green/5 text-accent-success-green",
  note: "border-text-secondary/26 bg-text-primary/6 text-text-secondary",
};

const CHIP =
  "inline-flex items-center gap-[6px] rounded-sm border border-accent-electric-sky/14 bg-text-primary/4 px-[8px] py-[2px] text-dashboard-caption text-text-secondary";

export function TypeBadge({ type, copy }: { type: CollectionType; copy: CollectionsCopy }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-[6px] rounded-sm border px-[10px] py-[3px] text-dashboard-caption ${TYPE_CHIP[type]}`}
    >
      <Icon name={TYPE_ICON[type]} size={14} />
      {copy.types[type]}
    </span>
  );
}

function MetaChips({ item, copy }: { item: CollectionItem; copy: CollectionsCopy }) {
  const m = item.meta;
  const t = copy.meta;
  const chips: ReactNode[] = [];
  if (m.kind === "lecture") {
    if (m.durationSeconds !== null)
      chips.push(
        <span key="d" className={CHIP}>
          <Icon name="clock" size={12} />
          <span dir="ltr">{formatClock(m.durationSeconds)}</span>
        </span>,
      );
    chips.push(
      <span key="s" className={CHIP}>
        {m.ready ? t.ready : t.processing}
      </span>,
    );
  } else if (m.kind === "summary") {
    chips.push(
      <span key="t" className={CHIP}>
        {t.summaryTypes[m.summaryType]}
      </span>,
    );
  } else if (m.kind === "questions") {
    chips.push(
      <span key="c" className={CHIP}>
        {fillTemplate(t.questionCount, { count: m.count })}
      </span>,
      <span key="d" className={CHIP}>
        {t.difficulty[m.difficulty]}
      </span>,
    );
  } else {
    chips.push(
      <span key="t" className={CHIP}>
        {m.startSeconds !== null ? <span dir="ltr">{formatClock(m.startSeconds)}</span> : t.noTime}
      </span>,
    );
    if (m.linked)
      chips.push(
        <span key="l" className={CHIP}>
          {t.linked}
        </span>,
      );
  }
  return <div className="flex flex-wrap items-center gap-[8px]">{chips}</div>;
}

export function OpenOriginal({
  item,
  label,
  unavailableLabel,
  unavailableDescription,
  className = "",
}: {
  item: CollectionItem;
  label: string;
  /** Visible label when the original has no page to open (FC-01, F-7). */
  unavailableLabel: string;
  unavailableDescription: string;
  className?: string;
}) {
  const base = `inline-flex h-[40px] items-center justify-center rounded-md border border-accent-electric-sky/30 bg-accent-electric-sky/6 px-[16px] text-dashboard-button text-accent-electric-sky ${COLLECTION_FOCUS} ${className}`;
  return item.href ? (
    <Link href={item.href} className={base} data-collection-open={item.key}>
      {label}
    </Link>
  ) : (
    <button
      type="button"
      {...{ "aria-disabled": true, "aria-description": unavailableDescription }}
      title={unavailableDescription}
      className={`${base} cursor-not-allowed opacity-60`}
      data-collection-open-unavailable={item.key}
    >
      {unavailableLabel}
    </button>
  );
}

export function CollectionCard({
  item,
  copy,
  dateLabel,
  openLabel,
  controls,
  layout,
  selected = false,
}: {
  item: CollectionItem;
  copy: CollectionsCopy;
  dateLabel: string;
  openLabel: string;
  /** Star / select / menu buttons (module-specific). */
  controls: ReactNode;
  layout: "grid" | "list";
  selected?: boolean;
}) {
  const border = selected ? "border-accent-electric-sky/60" : "border-accent-electric-sky/12";
  const course = item.course ? (
    <p dir="ltr" className="text-start font-mono text-dashboard-meta text-accent-electric-sky">
      {courseLabel(item.course)}
    </p>
  ) : (
    <p className="text-dashboard-meta text-text-secondary">{copy.meta.noCourse}</p>
  );
  const lecture =
    item.lectureTitle && item.type !== "lecture" ? (
      <p className="flex items-center gap-[6px] text-dashboard-caption text-text-secondary">
        <Icon name="book" size={14} />
        <bdi dir="ltr">{item.lectureTitle}</bdi>
      </p>
    ) : null;
  const open = (
    <OpenOriginal
      item={item}
      label={openLabel}
      unavailableLabel={copy.openUnavailable}
      unavailableDescription={copy.openUnavailableHint}
      className={layout === "grid" ? "w-full" : "w-full rail:w-[160px]"}
    />
  );

  if (layout === "list") {
    return (
      <li
        className={`flex flex-col gap-[12px] rounded-lg border bg-surface-obsidian/88 p-[14px] rail:flex-row rail:items-center rail:gap-[16px] ${border}`}
        data-collection-card={item.key}
        data-collection-layout="list"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-[6px]">
          <div className="flex flex-wrap items-center gap-[8px]">
            <TypeBadge type={item.type} copy={copy} />
            <h2 className="min-w-0 truncate text-dashboard-stat-small text-text-primary">
              <bdi dir="ltr">{item.title}</bdi>
            </h2>
          </div>
          {course}
          <p className="truncate text-dashboard-body text-text-secondary">{item.description}</p>
          <div className="flex flex-wrap items-center gap-x-[12px] gap-y-[6px]">
            <MetaChips item={item} copy={copy} />
            <span className="text-dashboard-caption text-text-muted-readable">{dateLabel}</span>
          </div>
        </div>
        <div className="flex items-center gap-[12px] max-rail:justify-between">
          {open}
          {controls}
        </div>
      </li>
    );
  }

  return (
    <li
      className={`flex flex-col gap-[12px] rounded-lg border bg-surface-obsidian/88 p-[16px] ${border}`}
      data-collection-card={item.key}
    >
      <div className="flex items-center justify-between gap-[8px]">
        <TypeBadge type={item.type} copy={copy} />
        {controls}
      </div>
      <div className="flex flex-col gap-[6px]">
        <h2 dir="ltr" className="text-start text-dashboard-stat-small text-text-primary">
          {item.title}
        </h2>
        {course}
        {lecture}
      </div>
      <p className="line-clamp-2 text-dashboard-body text-text-secondary">{item.description}</p>
      <MetaChips item={item} copy={copy} />
      <p className="text-dashboard-caption text-text-muted-readable">{dateLabel}</p>
      <div className="mt-auto">{open}</div>
    </li>
  );
}

/** Arabic counting forms for "N items" (Figma: عنصران, 7 عناصر, 18 عنصر). */
export function countLabel(count: number, copy: CollectionsCopy): string {
  const c = copy.count;
  const template = count === 1 ? c.one : count === 2 ? c.two : count <= 10 ? c.few : c.many;
  return fillTemplate(template, { count });
}
