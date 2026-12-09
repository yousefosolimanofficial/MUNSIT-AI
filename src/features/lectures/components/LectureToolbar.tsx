"use client";

import { useState } from "react";

import { Button } from "@/shared/ui/Button";
import { Icon } from "@/shared/ui/Icon";
import { Sheet } from "@/shared/ui/Sheet";

import type { LectureCourse } from "../model/library";
import { ALL, DEFAULT_QUERY, LECTURE_SORTS, type LectureQuery } from "../model/query";
import { LECTURE_STATUSES } from "../model/library";
import type { LecturesCopy } from "./LectureCard";
import { FilterDropdown, type FilterOption } from "./FilterDropdown";
import { LectureGlyph } from "./LectureGlyph";

/*
 * Lecture Library toolbar (Figma Desktop Toolbar `2263:1426`, Tablet `2269:1676`, Mobile Search
 * Row `2269:2072`) and the Mobile Filter Sheet (`2268:1863`, D-P10-4).
 *
 * - Desktop (≥ 80rem): one row, gap 12 — Search (fills) · Course 200 · Status 170 · Sort 170 ·
 *   View Switcher.
 * - Tablet (45–80rem): row 1 Search + View Switcher; row 2 Course · Status · Sort, equal widths.
 * - Mobile (< 45rem): Search + 44 Filter Button (gap 10); the button opens the Filter Sheet. No
 *   View Switcher is drawn on Mobile.
 * - DOM order = reading order at every size (search, filters, view), so Tab order matches.
 * - Search filters as you type (local data only). Fields: white 4% fill, Sky 12% border, radius 12.
 * - `showStatus={false}` (development local library: saved files have no processing status) hides
 *   the Status filter everywhere; on Tablet, Course and Sort then share row 2 equally (PROPOSED).
 */

export type LectureView = "grid" | "list";

interface ToolbarProps {
  copy: LecturesCopy;
  query: LectureQuery;
  onQueryChange: (query: LectureQuery) => void;
  courses: readonly LectureCourse[];
  view: LectureView;
  onViewChange: (view: LectureView) => void;
  /** Status filter shown (default). `false` only for the development local library. */
  showStatus?: boolean;
}

const FIELD =
  "rounded-[12px] border border-accent-electric-sky/12 bg-text-primary/4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent-electric-sky";

const STATUS_DOT: Record<(typeof LECTURE_STATUSES)[number], string> = {
  ready: "bg-accent-success-green",
  processing: "bg-accent-electric-sky",
  pending: "bg-text-secondary",
  failed: "bg-accent-coral-pulse",
};

export function useFilterOptions(copy: LecturesCopy, courses: readonly LectureCourse[]) {
  const course: FilterOption[] = [
    { value: ALL, label: copy.toolbar.courseAll },
    ...courses.map((c) => ({ value: c.id, label: c.name, latin: true })),
  ];
  const status: FilterOption[] = [
    { value: ALL, label: copy.toolbar.statusAllOption },
    ...LECTURE_STATUSES.map((s) => ({
      value: s,
      label: copy.status[s],
      dotClassName: STATUS_DOT[s],
    })),
  ];
  const sort: FilterOption[] = LECTURE_SORTS.map((s) => ({ value: s, label: copy.sort[s] }));
  return { course, status, sort };
}

export function LectureToolbar({
  copy,
  query,
  onQueryChange,
  courses,
  view,
  onViewChange,
  showStatus = true,
}: ToolbarProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const options = useFilterOptions(copy, courses);
  const t = copy.toolbar;

  return (
    <div
      role="search"
      aria-label={t.label}
      className="flex gap-[10px] rail:grid rail:grid-cols-6 rail:gap-[12px] xl:flex xl:gap-[12px]"
    >
      <label
        className={`flex h-[44px] min-w-0 flex-1 items-center gap-[12px] px-[16px] rail:col-span-6 rail:col-start-1 rail:row-start-1 rail:me-[98px] xl:me-0 ${FIELD}`}
      >
        <span className="flex shrink-0 text-text-secondary">
          <Icon name="search" size={18} />
        </span>
        <span className="sr-only">{t.searchLabel}</span>
        <input
          type="search"
          value={query.search}
          onChange={(e) => onQueryChange({ ...query, search: e.target.value })}
          placeholder={t.searchPlaceholder}
          autoComplete="off"
          data-lecture-search=""
          className="min-w-0 flex-1 bg-transparent text-dashboard-body text-text-primary outline-none placeholder:text-text-secondary"
        />
      </label>

      <div className="hidden rail:contents">
        <div
          className={`flex min-w-0 ${showStatus ? "rail:col-span-2" : "rail:col-span-3"} rail:row-start-2 xl:w-[200px] xl:shrink-0`}
        >
          <FilterDropdown
            fieldLabel={t.courseLabel}
            value={query.course}
            options={options.course}
            onValueChange={(course) => onQueryChange({ ...query, course })}
            className="w-full"
          />
        </div>
        {showStatus ? (
          <div className="flex min-w-0 rail:col-span-2 rail:row-start-2 xl:w-[170px] xl:shrink-0">
            <FilterDropdown
              fieldLabel={t.statusLabel}
              value={query.status}
              options={options.status}
              firstOptionTriggerLabel={t.statusAll}
              onValueChange={(status) =>
                onQueryChange({ ...query, status: status as LectureQuery["status"] })
              }
              className="w-full"
            />
          </div>
        ) : null}
        <div
          className={`flex min-w-0 ${showStatus ? "rail:col-span-2" : "rail:col-span-3"} rail:row-start-2 xl:w-[170px] xl:shrink-0`}
        >
          <FilterDropdown
            fieldLabel={t.sortLabel}
            value={query.sort}
            options={options.sort}
            onValueChange={(sort) =>
              onQueryChange({ ...query, sort: sort as LectureQuery["sort"] })
            }
            className="w-full"
          />
        </div>
        <div
          role="radiogroup"
          aria-label={t.viewLabel}
          className="flex items-center gap-[4px] justify-self-end rounded-[12px] border border-accent-electric-sky/12 bg-text-primary/4 p-[4px] rail:col-start-6 rail:row-start-1"
        >
          {(["list", "grid"] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={view === v}
              aria-label={v === "grid" ? t.viewGrid : t.viewList}
              data-lecture-view={v}
              onClick={() => onViewChange(v)}
              onKeyDown={(e) => {
                if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
                  e.preventDefault();
                  const next = v === "grid" ? "list" : "grid";
                  onViewChange(next);
                  e.currentTarget.parentElement
                    ?.querySelector<HTMLButtonElement>(`[data-lecture-view="${next}"]`)
                    ?.focus();
                }
              }}
              tabIndex={view === v ? 0 : -1}
              className={`flex size-[36px] cursor-pointer items-center justify-center rounded-[9px] border transition-colors duration-fast ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-electric-sky ${
                view === v
                  ? "border-accent-electric-sky/32 bg-accent-electric-sky/14 text-accent-electric-sky"
                  : "border-transparent text-text-secondary [@media(hover:hover)_and_(pointer:fine)]:hover:bg-text-primary/5"
              }`}
            >
              <LectureGlyph name={v} />
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        aria-label={t.filterButton}
        aria-haspopup="dialog"
        data-lecture-filter-button=""
        onClick={() => setSheetOpen(true)}
        className={`flex size-[44px] shrink-0 cursor-pointer items-center justify-center text-accent-electric-sky rail:hidden ${FIELD} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-electric-sky`}
      >
        <LectureGlyph name="filter" />
      </button>

      <FilterSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        copy={copy}
        query={query}
        onApply={onQueryChange}
        options={options}
        showStatus={showStatus}
      />
    </div>
  );
}

function FilterSheet({
  open,
  onOpenChange,
  copy,
  query,
  onApply,
  options,
  showStatus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  copy: LecturesCopy;
  query: LectureQuery;
  onApply: (query: LectureQuery) => void;
  options: ReturnType<typeof useFilterOptions>;
  showStatus: boolean;
}) {
  /* A draft: nothing changes until "تطبيق". Re-seeded from the live query each time it opens. */
  const [draft, setDraft] = useState(query);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(query);
  }
  const t = copy.toolbar;
  const allFields = [
    {
      label: t.courseLabel,
      value: draft.course,
      options: options.course,
      trigger: undefined,
      set: (course: string) => setDraft({ ...draft, course }),
    },
    {
      label: t.statusLabel,
      value: draft.status,
      options: options.status,
      trigger: t.statusAll,
      set: (status: string) => setDraft({ ...draft, status: status as LectureQuery["status"] }),
    },
    {
      label: t.sortLabel,
      value: draft.sort,
      options: options.sort,
      trigger: undefined,
      set: (sort: string) => setDraft({ ...draft, sort: sort as LectureQuery["sort"] }),
    },
  ];
  const fields = showStatus ? allFields : allFields.filter((f) => f.label !== t.statusLabel);

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={copy.sheet.title}
      closeLabel={copy.sheet.close}
      actions={
        <div className="flex gap-[12px]">
          <Button
            className="flex-1"
            data-lecture-sheet-apply=""
            onClick={() => {
              onApply({ ...draft, search: query.search });
              onOpenChange(false);
            }}
          >
            {copy.sheet.apply}
          </Button>
          <Button
            variant="secondary"
            className="w-[120px]"
            data-lecture-sheet-reset=""
            onClick={() => setDraft({ ...DEFAULT_QUERY, search: query.search })}
          >
            {copy.sheet.reset}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-[16px]">
        {fields.map((field) => (
          <div key={field.label} className="flex flex-col gap-[8px]">
            <span aria-hidden="true" className="text-dashboard-body-medium text-text-secondary">
              {field.label}
            </span>
            <FilterDropdown
              fieldLabel={field.label}
              value={field.value}
              options={field.options}
              firstOptionTriggerLabel={field.trigger}
              onValueChange={field.set}
              className="w-full"
            />
          </div>
        ))}
      </div>
    </Sheet>
  );
}
