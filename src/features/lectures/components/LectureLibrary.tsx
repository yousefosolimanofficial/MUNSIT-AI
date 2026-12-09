"use client";

import { useMemo, useState, type ReactNode } from "react";

import { EmptyState } from "@/shared/patterns/EmptyState";
import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { Skeleton, SkeletonRegion, SkeletonText } from "@/shared/patterns/Skeleton";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";

import type { Lecture, LectureLibraryState } from "../model/library";
import {
  applyLectureQuery,
  courseOptions,
  DEFAULT_QUERY,
  hasActiveFilters,
  PAGE_SIZE,
  type LectureQuery,
} from "../model/query";
import { LectureCard, type LectureDeviceProps, type LecturesCopy } from "./LectureCard";
import { LectureToolbar, type LectureView } from "./LectureToolbar";
import { UNAVAILABLE_ACTION } from "./unavailable-action";

/*
 * Lecture Library body (Phase 10 P10-1): toolbar, active search, results and Load More, plus the
 * system states (D-P10-2).
 *
 * - `unavailable`: no data source (production). A notice only — no toolbar, no lectures, never
 *   the Empty state.
 * - `loading` / `error` / partial: owner-approved proposed extensions (not drawn in Figma) built
 *   from the shared Skeleton, ErrorCard and EmptyState patterns.
 * - `ready` with no lectures: Figma Empty State (`2268:1839`) through the shared EmptyState. Its
 *   upload CTA is deferred (D-P10-4) and renders unavailable.
 * - Search with no match: Figma No Results (`2576:612`) — active-search caption, then EmptyState
 *   with "مسح البحث". Filters with no match: the PROPOSED filtered-zero variant with "إعادة ضبط".
 * - Load More (`2263:1860`) pages through the already-loaded, filtered list, 6 at a time; it never
 *   fetches. Changing the query returns to the first page.
 * - Optional props (development local library only; production passes none of them): `device`
 *   (cards of saved files open them), `showStatus={false}` (no Status filter) and `emptyAction`
 *   (an enabled Empty-state CTA instead of the unavailable one).
 */

export interface LectureLibraryProps {
  state: LectureLibraryState;
  copy: LecturesCopy;
  locale: string;
  device?: LectureDeviceProps;
  showStatus?: boolean;
  emptyAction?: ReactNode;
}

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

export function LectureLibrary({
  state,
  copy,
  locale,
  device,
  showStatus = true,
  emptyAction,
}: LectureLibraryProps) {
  switch (state.kind) {
    case "unavailable":
      return (
        <Card padding="md" data-lectures-state="unavailable">
          <ErrorCard layout="section" title={copy.states.unavailable} headingLevel={2} />
        </Card>
      );
    case "loading":
      return <LoadingState label={copy.states.loading} />;
    case "error":
      return (
        <div data-lectures-state="error">
          <ErrorCard title={copy.states.errorTitle} description={copy.states.errorBody} />
        </div>
      );
    case "ready":
      if (state.lectures.length === 0 && !state.partial) {
        return (
          <div data-lectures-state="empty">
            <EmptyState
              icon="book"
              title={copy.empty.title}
              description={copy.empty.body}
              headingLevel={2}
              actions={
                emptyAction ?? (
                  <Button aria-disabled="true" className={UNAVAILABLE_ACTION.primary}>
                    {copy.empty.cta}
                  </Button>
                )
              }
            />
          </div>
        );
      }
      return (
        <ReadyLibrary
          lectures={state.lectures}
          partial={state.partial}
          copy={copy}
          locale={locale}
          device={device}
          showStatus={showStatus}
        />
      );
  }
}

function LoadingState({ label }: { label: string }) {
  return (
    <div data-lectures-state="loading">
      <SkeletonRegion label={label}>
        <div className="flex flex-col gap-[24px]">
          <Skeleton height={44} />
          <div className="grid grid-cols-1 gap-[20px] rail:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div
                key={i}
                className="flex flex-col gap-[14px] rounded-[16px] border border-accent-electric-sky/12 bg-surface-obsidian/88 p-[12px]"
              >
                <Skeleton height={168} />
                <SkeletonText lines={2} />
                <Skeleton height={44} />
              </div>
            ))}
          </div>
        </div>
      </SkeletonRegion>
    </div>
  );
}

function ReadyLibrary({
  lectures,
  partial,
  copy,
  locale,
  device,
  showStatus,
}: {
  lectures: readonly Lecture[];
  partial: boolean;
  copy: LecturesCopy;
  locale: string;
  device: LectureDeviceProps | undefined;
  showStatus: boolean;
}) {
  const [query, setQueryState] = useState<LectureQuery>(DEFAULT_QUERY);
  const [view, setView] = useState<LectureView>("grid");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const courses = useMemo(() => courseOptions(lectures), [lectures]);
  const results = useMemo(
    () => applyLectureQuery(lectures, query, locale),
    [lectures, query, locale],
  );

  const setQuery = (next: LectureQuery) => {
    setQueryState(next);
    setVisible(PAGE_SIZE);
  };
  const searching = query.search.trim() !== "";
  const shown = results.slice(0, visible);

  return (
    <div className="flex flex-col gap-[24px]" data-lectures-state={partial ? "partial" : "ready"}>
      <LectureToolbar
        copy={copy}
        query={query}
        onQueryChange={setQuery}
        courses={courses}
        view={view}
        onViewChange={setView}
        showStatus={showStatus}
      />

      {partial ? (
        <Card padding="md" data-lectures-partial="">
          <ErrorCard layout="section" title={copy.states.partial} headingLevel={2} />
        </Card>
      ) : null}

      {searching ? (
        <div className="flex min-h-[44px] flex-wrap items-center justify-between gap-[12px]">
          <p
            role="status"
            data-lectures-search-caption=""
            className="text-dashboard-caption text-text-secondary"
          >
            {fill(copy.search.results, {
              query: "\u2068" + query.search.trim() + "\u2069",
              count: results.length,
            })}
          </p>
          {results.length > 0 ? (
            <Button variant="secondary" onClick={() => setQuery({ ...query, search: "" })}>
              {copy.search.clear}
            </Button>
          ) : null}
        </div>
      ) : null}

      {results.length === 0 ? (
        searching ? (
          <EmptyState
            icon="search"
            title={copy.noResults.title}
            description={copy.noResults.body}
            headingLevel={2}
            actions={
              <Button onClick={() => setQuery({ ...query, search: "" })}>
                {copy.search.clear}
              </Button>
            }
          />
        ) : hasActiveFilters(query) ? (
          <EmptyState
            icon="search"
            title={copy.noFilterResults.title}
            description={copy.noFilterResults.body}
            headingLevel={2}
            actions={
              <Button onClick={() => setQuery({ ...DEFAULT_QUERY, sort: query.sort })}>
                {copy.noFilterResults.reset}
              </Button>
            }
          />
        ) : null
      ) : (
        <>
          <ul
            data-lectures-results={view}
            className={
              view === "grid"
                ? "grid grid-cols-1 gap-[20px] rail:grid-cols-2 xl:grid-cols-3"
                : "flex flex-col gap-[12px]"
            }
          >
            {shown.map((lecture) => (
              <li key={lecture.id}>
                <LectureCard
                  lecture={lecture}
                  layout={view}
                  copy={copy}
                  locale={locale}
                  {...(device ? { device } : {})}
                />
              </li>
            ))}
          </ul>
          <LoadMore
            shown={shown.length}
            total={results.length}
            copy={copy}
            onMore={() => setVisible((v) => v + PAGE_SIZE)}
          />
        </>
      )}
    </div>
  );
}

function LoadMore({
  shown,
  total,
  copy,
  onMore,
}: {
  shown: number;
  total: number;
  copy: LecturesCopy;
  onMore: () => void;
}) {
  const ratio = total === 0 ? 0 : shown / total;
  return (
    <div className="flex flex-col items-center gap-[12px]" data-lectures-load-more="">
      <p aria-live="polite" className="text-center text-dashboard-caption text-text-secondary">
        {fill(copy.loadMore.shown, { shown, total })}
      </p>
      <div
        aria-hidden="true"
        className="h-[4px] w-[160px] overflow-hidden rounded-[2px] bg-text-primary/8"
      >
        <div
          className="h-full rounded-[2px] bg-accent-electric-sky"
          style={{ inlineSize: `${Math.round(ratio * 100)}%` }}
        />
      </div>
      {shown < total ? (
        <Button variant="secondary" onClick={onMore} data-lectures-more="">
          {copy.loadMore.button}
        </Button>
      ) : null}
    </div>
  );
}
