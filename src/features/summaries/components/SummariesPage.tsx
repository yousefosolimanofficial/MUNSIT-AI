"use client";

import { useState } from "react";

import type { AppMessages } from "@/i18n/messages";
import { Link } from "@/i18n/navigation";
import type { ROUTES } from "@/i18n/routes";
import { collectionKey, isFavorite, setFavorite } from "@/shared/collections/collections";
import {
  collectionsDemoStore,
  useDemoCollections,
} from "@/shared/collections/collections-demo-store.fixture";
import { useGuardedRouter } from "@/shared/hooks/useNavigationGuard";
import { ChoiceList } from "@/shared/patterns/ChoiceList";
import { EmptyState } from "@/shared/patterns/EmptyState";
import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { FilterDropdown } from "@/shared/patterns/FilterDropdown";
import { Skeleton, SkeletonRegion, SkeletonText } from "@/shared/patterns/Skeleton";
import { useToast } from "@/shared/patterns/Toast";
import { ViewSwitcher, type LibraryView } from "@/shared/patterns/ViewSwitcher";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { Dialog } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";
import { Menu, MenuItem, MenuSeparator } from "@/shared/ui/Menu";

import {
  ALL_SUMMARIES,
  DEFAULT_SUMMARY_QUERY,
  deriveSummaryStats,
  querySummaries,
  SUMMARY_SORTS,
  SUMMARY_TYPES,
  summaryCourses,
  type Summary,
  type SummaryCreateLecture,
  type SummaryLibraryState,
  type SummaryQuery,
  type SummaryType,
} from "../model/library";
import { summariesDemoStore, useDemoSummaries } from "../model/summaries-demo-store.fixture";

/*
 * My Summaries library (Phase 14, Batch 01; Figma Desktop Grid `2383:248`, List `2383:1203`,
 * Tablet `2385:955`, Mobile `2385:2721`; empty states `2394:7575`).
 * - Header with "+ إنشاء ملخص جديد"; overview cards (3); toolbar (search, course, type, sort,
 *   view switcher); Grid (3 / 2 / 1 columns) or List rows; "Load more" row.
 * - Search, filters, sort and view work locally on the loaded list.
 * - Dev demo (`demo` given): card options menu (`2392:4242`), favourite, copy, export dialog,
 *   delete with confirmation, and the Create Summary modal (`2391:3821`). Changes are local to the
 *   page; overview numbers are derived from the current list. Creating a summary needs the AI
 *   service, so the modal's submit explains that it is unavailable — nothing is generated.
 * - Production (no `demo`): favourite, menu, create, reader and load more stay unavailable.
 */

export type SummariesCopy = AppMessages["summaries"];

type ReaderPath = (typeof ROUTES)["dev.summaryReaderFixture"];

export interface SummariesDemo {
  readerPath: ReaderPath;
  createLectures: readonly SummaryCreateLecture[];
}

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";
const UNAVAILABLE_PRIMARY = "cursor-not-allowed! bg-neutral-slate! text-text-muted! shadow-none!";
const FIELD =
  "flex h-[44px] items-center gap-[12px] rounded-[12px] border border-accent-electric-sky/12 bg-text-primary/4 px-[16px]";
const READ_LINK = `inline-flex h-[44px] items-center justify-center rounded-md bg-accent-electric-sky px-lg text-dashboard-button text-on-accent ${FOCUS}`;

const TYPE_STYLE: Record<
  SummaryType,
  { chip: string; icon: "clock" | "fileText" | "checkSquare" }
> = {
  short: {
    chip: "border-accent-info-blue/26 bg-accent-info-blue/12 light:bg-transparent text-accent-info-blue",
    icon: "clock",
  },
  detailed: {
    chip: "border-accent-electric-sky/26 bg-accent-electric-sky/12 text-accent-electric-sky",
    icon: "fileText",
  },
  keyPoints: {
    chip: "border-accent-success-green/26 bg-accent-success-green/12 light:bg-transparent text-accent-success-green",
    icon: "checkSquare",
  },
};

function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? m));
}

function unavailable(copy: SummariesCopy) {
  return { "aria-disabled": true, "aria-description": copy.unavailableAction } as const;
}

function formatDate(iso: string, locale: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime())
    ? iso
    : new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ar-EG-u-nu-latn", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(d);
}

function StatCard({
  value,
  label,
  icon,
}: {
  value: number;
  label: string;
  icon: "fileText" | "book" | "star";
}) {
  return (
    <li className="flex flex-1 items-center gap-[12px] rounded-lg border border-accent-electric-sky/12 bg-surface-obsidian/88 px-[16px] py-[14px]">
      <span className="flex size-[40px] shrink-0 items-center justify-center rounded-[12px] bg-accent-electric-sky/12 text-accent-electric-sky">
        <Icon name={icon} size={20} />
      </span>
      <span className="flex flex-col">
        <span className="text-dashboard-title-m text-text-primary" data-summary-stat={icon}>
          {value}
        </span>
        <span className="text-dashboard-caption text-text-secondary">{label}</span>
      </span>
    </li>
  );
}

interface CardActions {
  onToggleFavorite: (s: Summary) => void;
  onCopy: (s: Summary) => void;
  onExport: (s: Summary) => void;
  onDelete: (s: Summary) => void;
  onRead: (s: Summary) => void;
}

function TypeBadge({ type, copy }: { type: SummaryType; copy: SummariesCopy }) {
  const t = TYPE_STYLE[type];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-[6px] rounded-sm border px-[10px] py-[3px] text-dashboard-caption ${t.chip}`}
    >
      <Icon name={t.icon} size={14} />
      {copy.types[type]}
    </span>
  );
}

function CardControls({
  summary,
  copy,
  actions,
}: {
  summary: Summary;
  copy: SummariesCopy;
  actions: CardActions | null;
}) {
  const small = `inline-flex size-[36px] shrink-0 items-center justify-center rounded-[10px] border ${FOCUS}`;
  const favClass = summary.favorite
    ? "border-accent-electric-sky/40 bg-accent-electric-sky/14 text-accent-electric-sky"
    : "border-accent-electric-sky/14 bg-text-primary/4 text-text-secondary";
  const m = copy.menu;
  return (
    <div className="flex gap-[8px]">
      <button
        type="button"
        aria-label={copy.card.favorite}
        aria-pressed={summary.favorite}
        {...(actions ? { onClick: () => actions.onToggleFavorite(summary) } : unavailable(copy))}
        className={`${small} ${favClass} ${actions ? "" : "cursor-not-allowed"}`}
        data-summary-favorite={summary.id}
      >
        <Icon name="star" size={16} />
      </button>
      {actions ? (
        <Menu
          label={copy.card.more}
          align="end"
          trigger={(props) => (
            <button
              {...props}
              type="button"
              aria-label={copy.card.more}
              className={`${small} border-accent-electric-sky/14 bg-text-primary/4 text-text-secondary`}
              data-summary-more={summary.id}
            >
              <Icon name="more" size={18} />
            </button>
          )}
        >
          <MenuItem icon="book" onSelect={() => actions.onRead(summary)}>
            {m.read}
          </MenuItem>
          <MenuItem icon="file" onSelect={() => actions.onCopy(summary)}>
            {m.copy}
          </MenuItem>
          <MenuItem icon="download" onSelect={() => actions.onExport(summary)}>
            {m.export}
          </MenuItem>
          <MenuItem icon="star" onSelect={() => actions.onToggleFavorite(summary)}>
            {summary.favorite ? m.unfavorite : m.favorite}
          </MenuItem>
          <MenuSeparator />
          <MenuItem icon="x" tone="danger" onSelect={() => actions.onDelete(summary)}>
            {m.delete}
          </MenuItem>
        </Menu>
      ) : (
        <button
          type="button"
          aria-label={copy.card.more}
          {...unavailable(copy)}
          className={`${small} cursor-not-allowed border-accent-electric-sky/14 bg-text-primary/4 text-text-secondary`}
        >
          <Icon name="more" size={18} />
        </button>
      )}
    </div>
  );
}

function ReadAction({
  summary,
  copy,
  readerPath,
  className,
}: {
  summary: Summary;
  copy: SummariesCopy;
  readerPath: ReaderPath | undefined;
  className: string;
}) {
  return readerPath ? (
    <Link
      href={{ pathname: readerPath, query: { id: summary.id } }}
      data-summary-read=""
      className={`${READ_LINK} ${className}`}
    >
      {copy.card.read}
    </Link>
  ) : (
    <Button {...unavailable(copy)} className={`${className} ${UNAVAILABLE_PRIMARY}`}>
      {copy.card.read}
    </Button>
  );
}

function SummaryCard({
  summary,
  copy,
  locale,
  readerPath,
  actions,
}: {
  summary: Summary;
  copy: SummariesCopy;
  locale: string;
  readerPath: ReaderPath | undefined;
  actions: CardActions | null;
}) {
  return (
    <li
      className="flex flex-col gap-[14px] rounded-lg border border-accent-electric-sky/12 bg-surface-obsidian/88 p-[16px]"
      data-summary-card={summary.id}
    >
      <div className="flex items-center justify-between">
        <span className="flex size-[44px] items-center justify-center rounded-[12px] border border-accent-electric-sky/20 bg-accent-electric-sky/10 text-accent-electric-sky">
          <Icon name="fileText" size={22} />
        </span>
        <CardControls summary={summary} copy={copy} actions={actions} />
      </div>
      <div className="flex flex-col gap-[6px]">
        <h2 dir="ltr" className="text-start text-dashboard-stat-small text-text-primary">
          {summary.title}
        </h2>
        <p dir="ltr" className="text-start text-dashboard-meta text-accent-electric-sky">
          {summary.course.code} — {summary.course.name}
        </p>
        <p className="flex items-center gap-[6px] text-dashboard-caption text-text-secondary">
          <Icon name="book" size={14} />
          <span dir="ltr">{summary.lectureTitle}</span>
        </p>
      </div>
      <p className="line-clamp-2 min-h-[44px] text-dashboard-body text-text-secondary">
        {summary.preview}
      </p>
      <div className="flex items-center justify-between gap-[8px]">
        <TypeBadge type={summary.type} copy={copy} />
        <span className="text-dashboard-caption text-text-muted-readable">
          {formatDate(summary.date, locale)}
        </span>
      </div>
      <ReadAction summary={summary} copy={copy} readerPath={readerPath} className="w-full" />
    </li>
  );
}

/** List row (Figma Summary Card Layout=List, `2383:1349`): 100 high, padding 14, gap 16. */
function SummaryRow({
  summary,
  copy,
  locale,
  readerPath,
  actions,
}: {
  summary: Summary;
  copy: SummariesCopy;
  locale: string;
  readerPath: ReaderPath | undefined;
  actions: CardActions | null;
}) {
  return (
    <li
      className="flex flex-col gap-[14px] rounded-lg border border-accent-electric-sky/12 bg-surface-obsidian/88 p-[14px] rail:flex-row rail:items-center rail:gap-[16px]"
      data-summary-card={summary.id}
      data-summary-layout="list"
    >
      <div className="flex min-w-0 flex-1 items-center gap-[16px]">
        <span className="flex size-[52px] shrink-0 items-center justify-center rounded-[12px] border border-accent-electric-sky/20 bg-accent-electric-sky/10 text-accent-electric-sky">
          <Icon name="fileText" size={22} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <h2 className="truncate text-start text-dashboard-stat-small text-text-primary">
            <bdi dir="ltr">{summary.title}</bdi>
          </h2>
          <p className="flex flex-wrap items-center gap-x-[12px] text-dashboard-caption">
            <span dir="ltr" className="text-dashboard-meta text-accent-electric-sky">
              {summary.course.code} — {summary.course.name}
            </span>
            <span dir="ltr" className="text-text-secondary">
              {summary.lectureTitle}
            </span>
            <span className="text-text-muted-readable">{formatDate(summary.date, locale)}</span>
          </p>
          <p className="truncate text-dashboard-body text-text-secondary">{summary.preview}</p>
        </div>
      </div>
      <div className="flex items-center gap-[16px] max-rail:justify-between">
        <TypeBadge type={summary.type} copy={copy} />
        <ReadAction
          summary={summary}
          copy={copy}
          readerPath={readerPath}
          className="w-[132px] px-[20px]!"
        />
        <CardControls summary={summary} copy={copy} actions={actions} />
      </div>
    </li>
  );
}

function CreateSummaryDialog({
  open,
  onOpenChange,
  lectures,
  copy,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lectures: readonly SummaryCreateLecture[];
  copy: SummariesCopy;
}) {
  const c = copy.createDialog;
  const [lecture, setLecture] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const ready = lecture !== null && type !== null;
  const close = (next: boolean) => {
    if (!next) {
      setLecture(null);
      setType(null);
      setTried(false);
    }
    onOpenChange(next);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={close}
      title={c.title}
      description={c.body}
      icon="sparkles"
      width={560}
      closeLabel={c.close}
      actions={
        <>
          <Button variant="secondary" onClick={() => close(false)}>
            {c.cancel}
          </Button>
          <Button
            aria-disabled={!ready || tried}
            aria-description={tried ? c.unavailable : undefined}
            onClick={() => {
              if (ready) setTried(true);
            }}
            className={ready && !tried ? "" : "cursor-not-allowed! opacity-45"}
            data-summary-create-submit=""
          >
            {c.submit}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-lg" data-summary-create-dialog="">
        <ChoiceList
          legend={c.lectureLabel}
          value={lecture}
          onValueChange={setLecture}
          itemAttribute="data-create-lecture"
          choices={lectures.map((l) => ({
            value: l.id,
            label: <bdi dir="ltr">{l.title}</bdi>,
            description: <bdi dir="ltr">{l.course}</bdi>,
            badge: l.existing ? fill(c.existing, { type: copy.types[l.existing] }) : undefined,
          }))}
        />
        <ChoiceList
          legend={c.typeLabel}
          value={type}
          onValueChange={setType}
          layout="inline"
          itemAttribute="data-create-type"
          choices={(["keyPoints", "detailed", "short"] as const).map((t) => ({
            value: t,
            label: copy.types[t],
          }))}
        />
        {tried ? (
          <p
            role="status"
            className="rounded-[12px] border border-semantic-warning/30 bg-semantic-warning/10 px-[14px] py-[10px] text-dashboard-body text-text-primary"
            data-summary-create-unavailable=""
          >
            {c.unavailable}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}

function LibraryContent({
  summaries,
  stats,
  copy,
  locale,
  readerPath,
  actions,
}: {
  summaries: readonly Summary[];
  stats: { total: number; courses: number; saved: number };
  copy: SummariesCopy;
  locale: string;
  readerPath: ReaderPath | undefined;
  actions: CardActions | null;
}) {
  const [query, setQuery] = useState<SummaryQuery>(DEFAULT_SUMMARY_QUERY);
  const [view, setView] = useState<LibraryView>("grid");
  const visible = querySummaries(summaries, query);
  const t = copy.toolbar;

  if (summaries.length === 0) {
    return (
      <EmptyState
        icon="fileText"
        title={copy.empty.title}
        description={copy.empty.body}
        actions={
          <Button {...unavailable(copy)} className={UNAVAILABLE_PRIMARY}>
            {copy.empty.action}
          </Button>
        }
      />
    );
  }

  const courseOptions = [
    { value: ALL_SUMMARIES, label: t.allCourses },
    ...summaryCourses(summaries).map((c) => ({ value: c.code, label: c.name, latin: true })),
  ];
  const typeOptions = [
    { value: ALL_SUMMARIES, label: t.allTypes },
    ...SUMMARY_TYPES.map((ty) => ({ value: ty, label: copy.types[ty] })),
  ];
  const sortLabel = { newest: t.sortNewest, oldest: t.sortOldest, name: t.sortName } as const;
  const sortOptions = SUMMARY_SORTS.map((s) => ({ value: s, label: sortLabel[s] }));
  const Item = view === "list" ? SummaryRow : SummaryCard;

  return (
    <>
      <ul
        aria-label={copy.stats.label}
        className="flex flex-col gap-[12px] rail:flex-row rail:gap-[20px]"
      >
        <StatCard value={stats.total} label={copy.stats.total} icon="fileText" />
        <StatCard value={stats.courses} label={copy.stats.courses} icon="book" />
        <StatCard value={stats.saved} label={copy.stats.saved} icon="star" />
      </ul>
      <div
        role="search"
        aria-label={t.label}
        className="flex flex-col gap-[12px] xl:flex-row xl:items-center"
      >
        <label
          className={`min-w-0 flex-1 focus-within:outline-2 focus-within:outline-accent-electric-sky ${FIELD}`}
        >
          <Icon name="search" size={18} />
          <span className="sr-only">{t.search}</span>
          <input
            type="search"
            value={query.search}
            onChange={(e) => setQuery({ ...query, search: e.target.value })}
            placeholder={t.search}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-dashboard-body text-text-primary outline-none placeholder:text-text-secondary"
            data-summary-search=""
          />
        </label>
        <div className="grid grid-cols-3 gap-[12px] xl:flex">
          <FilterDropdown
            fieldLabel={t.courseLabel}
            value={query.course}
            options={courseOptions}
            onValueChange={(course) => setQuery({ ...query, course })}
            className="w-full xl:w-[200px]"
          />
          <FilterDropdown
            fieldLabel={t.typeLabel}
            value={query.type}
            options={typeOptions}
            onValueChange={(type) => setQuery({ ...query, type: type as SummaryQuery["type"] })}
            className="w-full xl:w-[170px]"
          />
          <FilterDropdown
            fieldLabel={t.sortLabel}
            value={query.sort}
            options={sortOptions}
            onValueChange={(sort) => setQuery({ ...query, sort: sort as SummaryQuery["sort"] })}
            className="w-full xl:w-[170px]"
          />
        </div>
        <ViewSwitcher
          view={view}
          onViewChange={setView}
          label={t.viewLabel}
          gridLabel={t.viewGrid}
          listLabel={t.viewList}
          itemAttribute="data-summary-view"
          className="self-end xl:self-auto"
        />
      </div>
      {visible.length === 0 ? (
        <EmptyState
          icon="search"
          title={copy.noResults.title}
          description={copy.noResults.body}
          actions={
            <Button variant="secondary" onClick={() => setQuery(DEFAULT_SUMMARY_QUERY)}>
              {copy.noResults.action}
            </Button>
          }
        />
      ) : (
        <ul
          aria-label={copy.card.list}
          className={
            view === "list"
              ? "flex flex-col gap-[12px]"
              : "grid gap-[20px] rail:grid-cols-2 xl:grid-cols-3"
          }
          data-summary-list={view}
        >
          {visible.map((s) => (
            <Item
              key={s.id}
              summary={s}
              copy={copy}
              locale={locale}
              readerPath={readerPath}
              actions={actions}
            />
          ))}
        </ul>
      )}
      <div className="flex flex-col items-center gap-[12px]">
        <p className="text-dashboard-caption text-text-secondary">
          {fill(copy.loadMore.shown, { shown: visible.length, total: stats.total })}
        </p>
        <Button
          variant="secondary"
          {...unavailable(copy)}
          className="cursor-not-allowed! text-text-muted!"
        >
          {copy.loadMore.button}
        </Button>
      </div>
    </>
  );
}

function DemoLibrary({
  initial,
  copy,
  locale,
  demo,
}: {
  initial: readonly Summary[];
  copy: SummariesCopy;
  locale: string;
  demo: SummariesDemo;
}) {
  // FC-01 (F-4): deletions live in the session demo store, so they survive reloads and reach
  // Favorites and My Folders.
  const list = useDemoSummaries(initial, true);
  // Batch 05: favourites come from the shared demo store (also used by Favorites and My Folders).
  const collections = useDemoCollections(true);
  const summaries = list.map((s) => ({
    ...s,
    favorite: isFavorite(collections, collectionKey("summary", s.id)),
  }));
  const [exporting, setExporting] = useState<Summary | null>(null);
  const [deleting, setDeleting] = useState<Summary | null>(null);
  const router = useGuardedRouter();
  const toast = useToast();

  const copyText = async (s: Summary) => {
    try {
      await navigator.clipboard.writeText(
        `${s.title}\n${s.course.code} — ${s.course.name}\n${s.lectureTitle}\n\n${s.preview}`,
      );
      toast.show({ kind: "success", message: copy.toast.copied });
    } catch {
      toast.show({ kind: "error", message: copy.toast.copyFailed });
    }
  };

  const actions: CardActions = {
    onToggleFavorite: (s) => {
      collectionsDemoStore.update((st) =>
        setFavorite(st, collectionKey("summary", s.id), !s.favorite),
      );
      toast.show({
        kind: "success",
        message: s.favorite ? copy.toast.unfavorited : copy.toast.favorited,
      });
    },
    onCopy: (s) => void copyText(s),
    onExport: setExporting,
    onDelete: setDeleting,
    onRead: (s) => router.push({ pathname: demo.readerPath, query: { id: s.id } }),
  };

  return (
    <>
      <LibraryContent
        summaries={summaries}
        stats={deriveSummaryStats(summaries)}
        copy={copy}
        locale={locale}
        readerPath={demo.readerPath}
        actions={actions}
      />
      <Dialog
        open={exporting !== null}
        onOpenChange={(o) => !o && setExporting(null)}
        title={copy.reader.export.title}
        description={copy.reader.export.body}
        icon="download"
        width={440}
        closeLabel={copy.reader.export.close}
        actions={
          <>
            <Button variant="secondary" onClick={() => setExporting(null)}>
              {copy.reader.export.close}
            </Button>
            <Button
              onClick={() => {
                if (exporting) void copyText(exporting);
                setExporting(null);
              }}
            >
              {copy.reader.export.copy}
            </Button>
          </>
        }
      />
      <Dialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={copy.deleteDialog.title}
        description={fill(copy.deleteDialog.body, { title: deleting?.title ?? "" })}
        icon="alert"
        tone="danger"
        role="alertdialog"
        width={420}
        closeLabel={copy.deleteDialog.cancel}
        actions={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)}>
              {copy.deleteDialog.cancel}
            </Button>
            <Button
              variant="danger"
              data-summary-delete-confirm=""
              onClick={() => {
                if (deleting) summariesDemoStore.remove(deleting.id);
                setDeleting(null);
                toast.show({ kind: "success", message: copy.toast.deleted });
              }}
            >
              {copy.deleteDialog.confirm}
            </Button>
          </>
        }
      />
    </>
  );
}

export function SummariesPage({
  state,
  copy,
  locale,
  demo,
}: {
  state: SummaryLibraryState;
  copy: SummariesCopy;
  locale: string;
  /** Dev demo only: Reader route and Create modal lectures. Omitted in production. */
  demo?: SummariesDemo;
}) {
  const [creating, setCreating] = useState(false);
  return (
    <div className="flex flex-col gap-[24px]" data-summaries-page={state.kind}>
      <header className="flex flex-col gap-[14px] rail:flex-row rail:items-center rail:justify-between">
        <div className="flex flex-col gap-[6px]">
          <h1 className="text-dashboard-title-l text-text-primary">{copy.title}</h1>
          <p className="text-dashboard-body text-text-secondary">{copy.subtitle}</p>
        </div>
        {demo && state.kind === "ready" ? (
          <Button
            onClick={() => setCreating(true)}
            aria-haspopup="dialog"
            className="w-full rail:w-auto"
            data-summary-create=""
          >
            {copy.create}
          </Button>
        ) : (
          <Button {...unavailable(copy)} className={`w-full rail:w-auto ${UNAVAILABLE_PRIMARY}`}>
            {copy.create}
          </Button>
        )}
      </header>
      {state.kind === "unavailable" ? (
        <Card padding="md">
          <ErrorCard layout="section" title={copy.states.unavailable} headingLevel={2} />
        </Card>
      ) : state.kind === "error" ? (
        <ErrorCard title={copy.states.errorTitle} description={copy.states.errorBody} />
      ) : state.kind === "loading" ? (
        <SkeletonRegion label={copy.states.loading}>
          <div className="grid gap-[20px] rail:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col gap-[12px]">
                <Skeleton height={44} />
                <SkeletonText lines={3} />
                <Skeleton height={44} />
              </div>
            ))}
          </div>
        </SkeletonRegion>
      ) : demo ? (
        <DemoLibrary initial={state.summaries} copy={copy} locale={locale} demo={demo} />
      ) : (
        <LibraryContent
          summaries={state.summaries}
          stats={deriveSummaryStats(state.summaries)}
          copy={copy}
          locale={locale}
          readerPath={undefined}
          actions={null}
        />
      )}
      {demo ? (
        <CreateSummaryDialog
          open={creating}
          onOpenChange={setCreating}
          lectures={demo.createLectures}
          copy={copy}
        />
      ) : null}
    </div>
  );
}
