"use client";

import { useState } from "react";

import type { AppMessages } from "@/i18n/messages";
import { Link } from "@/i18n/navigation";
import type { ROUTES } from "@/i18n/routes";
import { EmptyState } from "@/shared/patterns/EmptyState";
import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { Skeleton, SkeletonRegion, SkeletonText } from "@/shared/patterns/Skeleton";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { Icon } from "@/shared/ui/Icon";

import {
  filterSummaries,
  type Summary,
  type SummaryLibraryState,
  type SummaryType,
} from "../model/library";

/*
 * My Summaries library (Phase 14, Batch 01; Figma Desktop `2383:248`, Tablet `2385:955`, Mobile
 * `2385:2721`; empty states `2394:7575`).
 * - Header (Title L + Body) with "+ إنشاء ملخص جديد"; overview cards (3); toolbar; card grid
 *   (3 / 2 / 1 columns); "Load more" summary row.
 * - No Summaries backend: create, filters, sort, favourite, card menu, reader and load more render
 *   unavailable (`aria-disabled`). Search filters the loaded list locally.
 * - "Read" links to the Reader only when `readerPath` is given (dev demo); production keeps it
 *   unavailable because the Reader has no data source.
 */

export type SummariesCopy = AppMessages["summaries"];

type ReaderPath = (typeof ROUTES)["dev.summaryReaderFixture"];

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";
const UNAVAILABLE_PRIMARY = "cursor-not-allowed! bg-neutral-slate! text-text-muted! shadow-none!";
const FIELD =
  "flex h-[44px] items-center gap-[12px] rounded-[12px] border border-accent-electric-sky/12 bg-text-primary/4 px-[16px]";

const TYPE_STYLE: Record<
  SummaryType,
  { chip: string; icon: "clock" | "fileText" | "checkSquare" }
> = {
  short: {
    chip: "border-accent-info-blue/26 bg-accent-info-blue/12 text-accent-info-blue",
    icon: "clock",
  },
  detailed: {
    chip: "border-accent-electric-sky/26 bg-accent-electric-sky/12 text-accent-electric-sky",
    icon: "fileText",
  },
  keyPoints: {
    chip: "border-accent-success-green/26 bg-accent-success-green/12 text-accent-success-green",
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
        <span className="text-dashboard-title-m text-text-primary">{value}</span>
        <span className="text-dashboard-caption text-text-secondary">{label}</span>
      </span>
    </li>
  );
}

function SummaryCard({
  summary,
  copy,
  locale,
  readerPath,
}: {
  summary: Summary;
  copy: SummariesCopy;
  locale: string;
  readerPath: ReaderPath | undefined;
}) {
  const type = TYPE_STYLE[summary.type];
  const small = `inline-flex size-[32px] items-center justify-center rounded-[10px] border cursor-not-allowed ${FOCUS}`;
  return (
    <li
      className="flex flex-col gap-[14px] rounded-lg border border-accent-electric-sky/12 bg-surface-obsidian/88 p-[16px]"
      data-summary-card={summary.id}
    >
      <div className="flex items-center justify-between">
        <span className="flex size-[44px] items-center justify-center rounded-[12px] border border-accent-electric-sky/20 bg-accent-electric-sky/10 text-accent-electric-sky">
          <Icon name="fileText" size={22} />
        </span>
        <div className="flex gap-[8px]">
          <button
            type="button"
            aria-label={summary.favorite ? copy.card.favorited : copy.card.favorite}
            aria-pressed={summary.favorite}
            {...unavailable(copy)}
            className={`${small} ${summary.favorite ? "border-accent-electric-sky/40 bg-accent-electric-sky/14 text-accent-electric-sky" : "border-accent-electric-sky/14 bg-text-primary/4 text-text-secondary"}`}
          >
            <Icon name="star" size={16} />
          </button>
          <button
            type="button"
            aria-label={copy.card.more}
            {...unavailable(copy)}
            className={`${small} border-accent-electric-sky/14 bg-text-primary/4 text-text-secondary`}
          >
            <Icon name="more" size={18} />
          </button>
        </div>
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
        <span
          className={`inline-flex items-center gap-[6px] rounded-sm border px-[10px] py-[3px] text-dashboard-caption ${type.chip}`}
        >
          <Icon name={type.icon} size={14} />
          {copy.types[summary.type]}
        </span>
        <span className="text-dashboard-caption text-text-muted-readable">
          {formatDate(summary.date, locale)}
        </span>
      </div>
      {readerPath ? (
        <Link
          href={{ pathname: readerPath, query: { id: summary.id } }}
          data-summary-read=""
          className={`inline-flex h-[44px] w-full items-center justify-center rounded-md bg-accent-electric-sky px-lg text-dashboard-button text-on-accent ${FOCUS}`}
        >
          {copy.card.read}
        </Link>
      ) : (
        <Button {...unavailable(copy)} className={`w-full ${UNAVAILABLE_PRIMARY}`}>
          {copy.card.read}
        </Button>
      )}
    </li>
  );
}

function Library({
  summaries,
  stats,
  copy,
  locale,
  readerPath,
}: {
  summaries: readonly Summary[];
  stats: { total: number; courses: number; saved: number };
  copy: SummariesCopy;
  locale: string;
  readerPath: ReaderPath | undefined;
}) {
  const [search, setSearch] = useState("");
  const visible = filterSummaries(summaries, search);
  const t = copy.toolbar;
  const trigger = `${FIELD} cursor-not-allowed justify-between text-dashboard-body-medium text-text-muted ${FOCUS}`;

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
      <div role="search" aria-label={t.label} className="flex flex-col gap-[12px] xl:flex-row">
        <label
          className={`min-w-0 flex-1 focus-within:outline-2 focus-within:outline-accent-electric-sky ${FIELD}`}
        >
          <Icon name="search" size={18} />
          <span className="sr-only">{t.search}</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.search}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-dashboard-body text-text-primary outline-none placeholder:text-text-secondary"
            data-summary-search=""
          />
        </label>
        <div className="grid grid-cols-3 gap-[12px] xl:flex">
          {[t.course, t.type, t.sort].map((label) => (
            <button
              key={label}
              type="button"
              {...unavailable(copy)}
              className={`${trigger} xl:w-[170px]`}
            >
              {label}
              <Icon name="chevDown" size={16} />
            </button>
          ))}
        </div>
      </div>
      {visible.length === 0 ? (
        <EmptyState
          icon="search"
          title={copy.noResults.title}
          description={copy.noResults.body}
          actions={
            <Button variant="secondary" onClick={() => setSearch("")}>
              {copy.noResults.action}
            </Button>
          }
        />
      ) : (
        <ul aria-label={copy.card.list} className="grid gap-[20px] rail:grid-cols-2 xl:grid-cols-3">
          {visible.map((s) => (
            <SummaryCard
              key={s.id}
              summary={s}
              copy={copy}
              locale={locale}
              readerPath={readerPath}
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

export function SummariesPage({
  state,
  copy,
  locale,
  readerPath,
}: {
  state: SummaryLibraryState;
  copy: SummariesCopy;
  locale: string;
  /** Dev demo only: the Reader fixture route. Omitted in production (reader stays unavailable). */
  readerPath?: ReaderPath;
}) {
  return (
    <div className="flex flex-col gap-[24px]" data-summaries-page={state.kind}>
      <header className="flex flex-col gap-[14px] rail:flex-row rail:items-center rail:justify-between">
        <div className="flex flex-col gap-[6px]">
          <h1 className="text-dashboard-title-l text-text-primary">{copy.title}</h1>
          <p className="text-dashboard-body text-text-secondary">{copy.subtitle}</p>
        </div>
        <Button {...unavailable(copy)} className={`w-full rail:w-auto ${UNAVAILABLE_PRIMARY}`}>
          {copy.create}
        </Button>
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
      ) : (
        <Library
          summaries={state.summaries}
          stats={state.stats}
          copy={copy}
          locale={locale}
          readerPath={readerPath}
        />
      )}
    </div>
  );
}
