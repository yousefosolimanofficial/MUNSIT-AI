"use client";

import { useState } from "react";

import type { ROUTES } from "@/i18n/routes";
import { useGuardedRouter } from "@/shared/hooks/useNavigationGuard";
import { EmptyState } from "@/shared/patterns/EmptyState";
import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { Skeleton, SkeletonRegion, SkeletonText } from "@/shared/patterns/Skeleton";
import { useToast } from "@/shared/patterns/Toast";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { Dialog } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";
import { Menu, MenuItem, MenuItemRadio, MenuRadioGroup, MenuSeparator } from "@/shared/ui/Menu";

import { flashcardsDemoStore, useFlashcardsDemo } from "../model/flashcards-demo-store.fixture";
import {
  ALL_SUBJECTS,
  DECK_SORTS,
  DEFAULT_DECK_QUERY,
  deckStatus,
  deckSubjects,
  deriveLibraryStats,
  queryDecks,
  summarizeDeck,
  type Deck,
  type DeckProgress,
  type DeckQuery,
  type FlashcardsState,
} from "../model/library";
import {
  CHIP,
  fill,
  FOCUS,
  lastReviewedLabel,
  PANEL,
  STATUS_BAR,
  STATUS_CHIP,
  unavailable,
  UNAVAILABLE_PRIMARY,
  type FlashcardsCopy,
} from "./ui";

/*
 * Flashcards library (Phase 17, Batch 02; Figma Desktop `2712:1528`, Tablet `2698:753`, Mobile
 * `2674:231`; Empty `2715:1445`, Search Results `2715:1619`, No Results `2715:1871`; Deck Card
 * `2674:230`).
 * - Production (no `demo`): header and an unavailable notice; every action is unavailable.
 * - Dev demo: sample decks; today's review, stats and deck progress are computed from ratings
 *   given in this tab (plus labelled seed ratings). Search, subject chips and sort are local.
 */

export interface FlashcardsDemo {
  readonly createPath: (typeof ROUTES)["dev.flashcardCreateFixture"];
  readonly deckPath: (typeof ROUTES)["dev.flashcardDeckFixture"];
  readonly studyPath: (typeof ROUTES)["dev.flashcardStudyFixture"];
  readonly seedProgress: Readonly<Record<string, DeckProgress>>;
}

interface DeckActions {
  onStudy: (d: Deck) => void;
  onOpen: (d: Deck) => void;
  onReset: (d: Deck) => void;
  onDelete: (d: Deck) => void;
}

function DeckCard({
  deck,
  progress,
  copy,
  today,
  actions,
}: {
  deck: Deck;
  progress: DeckProgress | undefined;
  copy: FlashcardsCopy;
  today: string;
  actions: DeckActions | null;
}) {
  const s = summarizeDeck(deck, progress);
  const status = deckStatus(s);
  return (
    <li
      className={`flex flex-col gap-[12px] p-[16px] ${PANEL}`}
      data-fc-deck={deck.id}
      data-fc-status={status}
    >
      <div className="flex items-center justify-between gap-[8px]">
        <div className="flex flex-wrap gap-[6px]">
          <span
            className={`${CHIP} border-accent-info-blue/30 bg-accent-info-blue/10 light:bg-transparent text-accent-info-blue`}
          >
            {deck.subject}
          </span>
          <span className={`${CHIP} ${STATUS_CHIP[status]}`}>{copy.status[status]}</span>
        </div>
        {actions ? (
          <Menu
            label={copy.deck.more}
            align="end"
            trigger={(props) => (
              <button
                {...props}
                type="button"
                aria-label={copy.deck.more}
                className={`inline-flex size-[32px] items-center justify-center rounded-[10px] text-text-secondary ${FOCUS}`}
                data-fc-more={deck.id}
              >
                <Icon name="more" size={18} />
              </button>
            )}
          >
            <MenuItem icon="cards" onSelect={() => actions.onOpen(deck)}>
              {copy.deck.open}
            </MenuItem>
            <MenuItem icon="play" onSelect={() => actions.onStudy(deck)}>
              {copy.deck.start}
            </MenuItem>
            <MenuItem icon="clock" onSelect={() => actions.onReset(deck)}>
              {copy.deck.reset}
            </MenuItem>
            <MenuSeparator />
            <MenuItem icon="x" tone="danger" onSelect={() => actions.onDelete(deck)}>
              {copy.deck.delete}
            </MenuItem>
          </Menu>
        ) : null}
      </div>
      <h2 dir="ltr" className="text-start text-dashboard-stat-small text-text-primary">
        {actions ? (
          <button
            type="button"
            onClick={() => actions.onOpen(deck)}
            className={`text-start hover:text-accent-electric-sky ${FOCUS}`}
            data-fc-open={deck.id}
          >
            {deck.title}
          </button>
        ) : (
          deck.title
        )}
      </h2>
      <p className="text-dashboard-caption text-text-secondary">
        {fill(copy.deck.lecture, { number: deck.lecture.number, course: deck.subject })}
      </p>
      <div className="flex flex-col gap-[6px]">
        <p className="flex items-center justify-between text-dashboard-caption text-text-secondary">
          <span>{copy.deck.progress}</span>
          <span
            dir="ltr"
            className="text-dashboard-meta text-text-primary"
            data-fc-progress={deck.id}
          >
            {s.reviewed} / {s.total}
          </span>
        </p>
        <span className="h-[6px] overflow-hidden rounded-full bg-text-primary/8">
          <span
            className={`block h-full rounded-full ${STATUS_BAR[status]}`}
            style={{ width: `${s.percent}%` }}
          />
        </span>
      </div>
      <p className="flex items-center justify-between text-dashboard-caption text-text-muted-readable">
        <span>{lastReviewedLabel(s.lastReviewed, today, copy)}</span>
        <span>{fill(copy.deck.cards, { count: s.total })}</span>
      </p>
      {actions ? (
        <Button variant="secondary" onClick={() => actions.onStudy(deck)} data-fc-study={deck.id}>
          {copy.deck.start}
        </Button>
      ) : (
        <Button
          variant="secondary"
          {...unavailable(copy.unavailableAction)}
          className="cursor-not-allowed! text-text-muted!"
        >
          {copy.deck.start}
        </Button>
      )}
    </li>
  );
}

function LibraryContent({
  decks,
  progress,
  copy,
  today,
  actions,
  onCreate,
}: {
  decks: readonly Deck[];
  progress: Readonly<Record<string, DeckProgress>>;
  copy: FlashcardsCopy;
  today: string;
  actions: DeckActions | null;
  onCreate: (() => void) | null;
}) {
  const [query, setQuery] = useState<DeckQuery>(DEFAULT_DECK_QUERY);
  const t = copy.toolbar;
  if (decks.length === 0) {
    return (
      <EmptyState
        icon="cards"
        title={copy.empty.title}
        description={copy.empty.body}
        actions={
          onCreate ? (
            <Button onClick={onCreate} data-fc-empty-create="">
              + {copy.empty.action}
            </Button>
          ) : (
            <Button {...unavailable(copy.unavailableAction)} className={UNAVAILABLE_PRIMARY}>
              + {copy.empty.action}
            </Button>
          )
        }
      />
    );
  }
  const stats = deriveLibraryStats(decks, progress, today);
  const visible = queryDecks(decks, query, progress);
  const left = Math.max(0, stats.target - stats.reviewedToday);
  const sortLabel = {
    recent: t.sortRecent,
    name: t.sortName,
    progress: t.sortProgress,
    due: t.sortDue,
  } as const;
  const chip = (value: string, label: string) => (
    <button
      key={value}
      type="button"
      aria-pressed={query.subject === value}
      onClick={() => setQuery({ ...query, subject: value })}
      className={`${CHIP} h-[36px] px-[14px] ${query.subject === value ? "border-accent-electric-sky/50 bg-accent-electric-sky/14 light:bg-transparent text-accent-electric-sky" : "border-text-primary/12 bg-text-primary/4 text-text-secondary"} ${FOCUS}`}
      data-fc-subject={value}
    >
      {label}
    </button>
  );
  return (
    <>
      <div className="flex flex-col gap-[6px]">
        <div className="grid grid-cols-3 gap-[12px] xl:grid-cols-[2fr_1fr_1fr_1fr]">
          <section
            aria-labelledby="fc-today"
            className={`col-span-3 flex flex-col gap-[10px] border-accent-electric-sky/30 p-[16px] xl:col-span-1 ${PANEL}`}
            data-fc-today=""
          >
            <p className="flex items-center justify-between">
              <span id="fc-today" className="text-dashboard-card-title text-text-primary">
                {copy.today.title}
              </span>
              <span
                dir="ltr"
                className="text-dashboard-meta text-accent-electric-sky"
                data-fc-today-count=""
              >
                {stats.reviewedToday} / {stats.target}
              </span>
            </p>
            <span className="h-[6px] overflow-hidden rounded-full bg-text-primary/8">
              <span
                className="block h-full rounded-full bg-accent-electric-sky"
                style={{
                  width: `${stats.target ? Math.min(100, (stats.reviewedToday / stats.target) * 100) : 0}%`,
                }}
              />
            </span>
            <p className="text-dashboard-caption text-text-secondary">
              {left ? fill(copy.today.remaining, { count: left }) : copy.today.done}
            </p>
          </section>
          <ul aria-label={copy.stats.label} className="contents">
            {(
              [
                [String(stats.cards), copy.stats.cards, "cards"],
                [String(stats.decks), copy.stats.decks, "decks"],
                [stats.recall === null ? "—" : `${stats.recall}%`, copy.stats.recall, "recall"],
              ] as const
            ).map(([value, label, key]) => (
              <li
                key={key}
                className={`flex flex-col justify-center gap-[4px] p-[12px] rail:p-[16px] ${PANEL}`}
              >
                <span
                  dir="ltr"
                  className="text-start text-dashboard-title-m text-text-primary"
                  data-fc-stat={key}
                >
                  {value}
                </span>
                <span className="text-dashboard-caption text-text-secondary">{label}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-dashboard-caption text-text-muted-readable">{copy.stats.sample}</p>
      </div>
      <div
        role="search"
        aria-label={t.label}
        className="flex flex-col gap-[12px] xl:flex-row xl:items-center"
      >
        <div className="flex gap-[10px] xl:min-w-0 xl:flex-1">
          <label className="flex h-[44px] min-w-0 flex-1 items-center gap-[12px] rounded-[12px] border border-accent-electric-sky/12 bg-text-primary/4 px-[16px] focus-within:outline-2 focus-within:outline-accent-electric-sky">
            <Icon name="search" size={18} />
            <span className="sr-only">{t.search}</span>
            <input
              type="search"
              value={query.search}
              onChange={(e) => setQuery({ ...query, search: e.target.value })}
              placeholder={t.search}
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent text-dashboard-body text-text-primary outline-none placeholder:text-text-secondary"
              data-fc-search=""
            />
            {query.search ? (
              <button
                type="button"
                aria-label={t.clear}
                onClick={() => setQuery({ ...query, search: "" })}
                className={`text-text-secondary ${FOCUS}`}
              >
                <Icon name="x" size={16} />
              </button>
            ) : null}
          </label>
          <Menu
            label={t.sortLabel}
            align="end"
            trigger={(props) => (
              <button
                {...props}
                type="button"
                aria-label={`${t.sortLabel}: ${sortLabel[query.sort]}`}
                className={`inline-flex size-[44px] shrink-0 items-center justify-center rounded-[12px] border border-accent-electric-sky/14 bg-text-primary/4 text-text-secondary ${FOCUS}`}
                data-fc-sort=""
              >
                <Icon name="menu" size={18} />
              </button>
            )}
          >
            <MenuRadioGroup
              label={t.sortLabel}
              value={query.sort}
              onValueChange={(sort) => setQuery({ ...query, sort: sort as DeckQuery["sort"] })}
            >
              {DECK_SORTS.map((s) => (
                <MenuItemRadio key={s} value={s}>
                  {sortLabel[s]}
                </MenuItemRadio>
              ))}
            </MenuRadioGroup>
          </Menu>
        </div>
        <div role="group" aria-label={t.subjects} className="flex flex-wrap gap-[8px]">
          {chip(ALL_SUBJECTS, t.all)}
          {deckSubjects(decks).map((s) => chip(s, s))}
        </div>
      </div>
      <div className="flex items-center justify-between">
        <h2 className="text-dashboard-card-title text-text-primary">{copy.myDecks}</h2>
        <p role="status" className="text-dashboard-caption text-text-secondary">
          {fill(copy.deckCount, { count: visible.length })}
        </p>
      </div>
      {visible.length === 0 ? (
        <EmptyState
          icon="search"
          title={copy.noResults.title}
          description={copy.noResults.body}
          actions={
            <Button onClick={() => setQuery(DEFAULT_DECK_QUERY)} data-fc-clear="">
              {copy.noResults.action}
            </Button>
          }
        />
      ) : (
        <ul
          aria-label={copy.myDecks}
          className="grid gap-[16px] rail:grid-cols-2 xl:grid-cols-4"
          data-fc-list=""
        >
          {visible.map((d) => (
            <DeckCard
              key={d.id}
              deck={d}
              progress={progress[d.id]}
              copy={copy}
              today={today}
              actions={actions}
            />
          ))}
        </ul>
      )}
    </>
  );
}

function DemoLibrary({
  seedDecks,
  copy,
  today,
  demo,
}: {
  seedDecks: readonly Deck[];
  copy: FlashcardsCopy;
  today: string;
  demo: FlashcardsDemo;
}) {
  const { decks, progress } = useFlashcardsDemo(seedDecks, demo.seedProgress, true);
  const [deleting, setDeleting] = useState<Deck | null>(null);
  const router = useGuardedRouter();
  const toast = useToast();
  const actions: DeckActions = {
    onStudy: (d) => router.push({ pathname: demo.studyPath, query: { id: d.id } }),
    onOpen: (d) => router.push({ pathname: demo.deckPath, query: { id: d.id } }),
    onReset: (d) => {
      flashcardsDemoStore.saveProgress(d.id, {});
      toast.show({ kind: "success", message: copy.toast.reset });
    },
    onDelete: setDeleting,
  };
  return (
    <>
      <LibraryContent
        decks={decks}
        progress={progress}
        copy={copy}
        today={today}
        actions={actions}
        onCreate={() => router.push(demo.createPath)}
      />
      <Dialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={copy.deleteDialog.title}
        description={fill(copy.deleteDialog.body, { title: deleting?.title ?? "" })}
        icon="alert"
        tone="danger"
        role="alertdialog"
        width={440}
        closeLabel={copy.deleteDialog.cancel}
        actions={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)}>
              {copy.deleteDialog.cancel}
            </Button>
            <Button
              variant="danger"
              data-fc-delete-confirm=""
              onClick={() => {
                if (deleting) flashcardsDemoStore.remove(deleting.id);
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

function CreateLink({ copy, path }: { copy: FlashcardsCopy; path: FlashcardsDemo["createPath"] }) {
  const router = useGuardedRouter();
  return (
    <Button onClick={() => router.push(path)} className="w-full rail:w-auto" data-fc-create="">
      + {copy.create}
    </Button>
  );
}

export function FlashcardsPage({
  state,
  copy,
  today,
  demo,
}: {
  state: FlashcardsState;
  copy: FlashcardsCopy;
  today: string;
  demo?: FlashcardsDemo;
}) {
  return (
    <div className="flex flex-col gap-[24px]" data-fc-page={state.kind}>
      <header className="flex flex-col gap-[14px] rail:flex-row rail:items-center rail:justify-between">
        <div className="flex flex-col gap-[6px]">
          <h1 className="text-dashboard-title-l text-text-primary">{copy.title}</h1>
          <p className="text-dashboard-body text-text-secondary">{copy.subtitle}</p>
        </div>
        {demo && state.kind === "ready" ? (
          <CreateLink copy={copy} path={demo.createPath} />
        ) : (
          <Button
            {...unavailable(copy.unavailableAction)}
            className={`w-full rail:w-auto ${UNAVAILABLE_PRIMARY}`}
          >
            + {copy.create}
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
          <div className="grid gap-[16px] rail:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col gap-[12px]">
                <Skeleton height={28} />
                <SkeletonText lines={3} />
                <Skeleton height={44} />
              </div>
            ))}
          </div>
        </SkeletonRegion>
      ) : demo ? (
        <DemoLibrary seedDecks={state.decks} copy={copy} today={today} demo={demo} />
      ) : (
        <LibraryContent
          decks={state.decks}
          progress={{}}
          copy={copy}
          today={today}
          actions={null}
          onCreate={null}
        />
      )}
    </div>
  );
}
