"use client";

import { useState } from "react";

import type { ROUTES } from "@/i18n/routes";
import { useGuardedRouter } from "@/shared/hooks/useNavigationGuard";
import { EmptyState } from "@/shared/patterns/EmptyState";
import { Button } from "@/shared/ui/Button";
import { Icon } from "@/shared/ui/Icon";

import { flashcardsDemoStore, useFlashcardsDemo } from "../model/flashcards-demo-store.fixture";
import {
  CARD_COUNTS,
  summarizeDeck,
  type CreateSource,
  type Deck,
  type DeckProgress,
  type Rating,
} from "../model/library";
import { StudySession, withRating } from "./StudySession";
import {
  CHIP,
  fill,
  FOCUS,
  PANEL,
  RATING_STYLE,
  unavailable,
  UNAVAILABLE_PRIMARY,
  type FlashcardsCopy,
} from "./ui";

/*
 * Flashcards secondary screens (Phase 17, Batch 02): Deck Details (`2713:1773`), Create
 * (`2713:1283`, Loading `2715:2062`, Error `2715:2253`) and the dev study runner.
 * AI card creation has no verified integration: submitting never creates cards and shows an
 * honest unavailable notice. Loading / Error are previewed only through the fixture `?state=`.
 */

export interface FlashcardLinks {
  readonly library: (typeof ROUTES)["dev.flashcardsFixture"];
  readonly deck: (typeof ROUTES)["dev.flashcardDeckFixture"];
  readonly study: (typeof ROUTES)["dev.flashcardStudyFixture"];
  readonly lecture: (typeof ROUTES)["dev.lectureDetailsFixture"];
}

const PREVIEW_COUNT = 3;

export function DeckDetailsContent({
  deck,
  progress,
  copy,
  onBack,
  onStudy,
  onLecture,
}: {
  deck: Deck;
  progress: DeckProgress | undefined;
  copy: FlashcardsCopy;
  onBack: () => void;
  onStudy: () => void;
  onLecture: (() => void) | null;
}) {
  const d = copy.details;
  const [all, setAll] = useState(false);
  const s = summarizeDeck(deck, progress);
  const shown = all ? deck.cards : deck.cards.slice(0, PREVIEW_COUNT);
  return (
    <div className="flex flex-col gap-[20px]" data-fc-details={deck.id}>
      <header className="flex flex-col gap-[12px] rail:flex-row rail:items-center rail:justify-between">
        <div className="flex items-center gap-[12px]">
          <button
            type="button"
            onClick={onBack}
            aria-label={d.back}
            className={`flex size-[40px] items-center justify-center rounded-[12px] border border-accent-electric-sky/20 bg-text-primary/4 text-text-primary ${FOCUS}`}
            data-fc-details-back=""
          >
            <Icon name="arrowLeft" size={18} className="rtl:rotate-180" />
          </button>
          <h1 className="text-dashboard-title-l text-text-primary">{d.title}</h1>
        </div>
        <Button onClick={onStudy} className="w-full rail:w-[260px]" data-fc-details-study="">
          {d.start}
        </Button>
      </header>
      <div className="grid gap-[16px] xl:grid-cols-[1fr_420px]">
        <section className={`flex flex-col gap-[10px] p-[20px] ${PANEL}`}>
          <div className="flex flex-wrap gap-[6px]">
            <span
              className={`${CHIP} border-accent-info-blue/30 bg-accent-info-blue/10 text-accent-info-blue`}
            >
              {deck.subject}
            </span>
          </div>
          <h2 dir="ltr" className="text-start text-dashboard-title-m text-text-primary">
            {deck.title}
          </h2>
          <p className="flex flex-wrap items-center gap-[6px] text-dashboard-caption text-text-secondary">
            {d.linkedLecture}
            {onLecture ? (
              <button
                type="button"
                onClick={onLecture}
                className={`text-accent-electric-sky underline-offset-2 hover:underline ${FOCUS}`}
                data-fc-lecture-link=""
              >
                {fill(copy.deck.lecture, { number: deck.lecture.number, course: deck.subject })}
              </button>
            ) : (
              <span className="text-accent-electric-sky">
                {fill(copy.deck.lecture, { number: deck.lecture.number, course: deck.subject })}
              </span>
            )}
          </p>
        </section>
        <section
          aria-labelledby="fc-progress"
          className={`flex flex-col gap-[12px] border-accent-electric-sky/30 p-[20px] ${PANEL}`}
        >
          <p className="flex items-center justify-between">
            <span id="fc-progress" className="text-dashboard-card-title text-text-primary">
              {d.progress}
            </span>
            <span
              dir="ltr"
              className="text-dashboard-title-m text-accent-electric-sky"
              data-fc-details-percent=""
            >
              {s.percent}%
            </span>
          </p>
          <span className="h-[6px] overflow-hidden rounded-full bg-text-primary/8">
            <span
              className="block h-full rounded-full bg-accent-electric-sky"
              style={{ width: `${s.percent}%` }}
            />
          </span>
          <dl className="grid grid-cols-3 gap-[8px]">
            {(
              [
                [d.total, s.total, "text-text-primary"],
                [d.reviewed, s.reviewed, "text-accent-success-green"],
                [d.due, s.due, "text-semantic-warning"],
              ] as const
            ).map(([label, value, tone]) => (
              <div key={label} className="flex flex-col">
                <dd className={`text-dashboard-title-m ${tone}`}>{value}</dd>
                <dt className="text-dashboard-caption text-text-secondary">{label}</dt>
              </div>
            ))}
          </dl>
        </section>
      </div>
      <section aria-labelledby="fc-preview" className="flex flex-col gap-[10px]">
        <div className="flex items-center justify-between">
          <h2 id="fc-preview" className="text-dashboard-card-title text-text-primary">
            {d.preview}
          </h2>
          <span className="text-dashboard-caption text-text-secondary">
            {fill(d.showing, { shown: shown.length, total: deck.cards.length })}
          </span>
        </div>
        <ul className="flex flex-col gap-[8px]" data-fc-preview-list="">
          {shown.map((c) => {
            const r: Rating | undefined = progress?.[c.id]?.rating;
            return (
              <li
                key={c.id}
                className={`flex items-center justify-between gap-[12px] px-[16px] py-[12px] ${PANEL}`}
                data-fc-preview={c.id}
              >
                <span
                  dir="ltr"
                  className="min-w-0 flex-1 text-start text-dashboard-body text-text-primary"
                >
                  {c.front}
                </span>
                <span
                  className={`${CHIP} ${r ? `${RATING_STYLE[r].button} ${RATING_STYLE[r].text}` : "border-text-primary/14 text-text-secondary"}`}
                >
                  {r ? d.rating[r] : d.rating.unseen}
                </span>
              </li>
            );
          })}
        </ul>
        {deck.cards.length > PREVIEW_COUNT ? (
          <Button
            variant="secondary"
            className="self-center"
            onClick={() => setAll((v) => !v)}
            aria-expanded={all}
            data-fc-show-all=""
          >
            {all ? d.showLess : d.showAll}
          </Button>
        ) : null}
      </section>
    </div>
  );
}

function NotFound({ copy, onBack }: { copy: FlashcardsCopy; onBack: () => void }) {
  return (
    <EmptyState
      icon="cards"
      title={copy.states.errorTitle}
      description={copy.details.notFound}
      actions={<Button onClick={onBack}>{copy.complete.backToDecks}</Button>}
    />
  );
}

export function DeckDetailsDemo({
  deckId,
  seedDecks,
  seedProgress,
  copy,
  links,
}: {
  deckId: string;
  seedDecks: readonly Deck[];
  seedProgress: Readonly<Record<string, DeckProgress>>;
  copy: FlashcardsCopy;
  links: FlashcardLinks;
}) {
  const { decks, progress } = useFlashcardsDemo(seedDecks, seedProgress, true);
  const router = useGuardedRouter();
  const deck = decks.find((d) => d.id === deckId);
  if (!deck) return <NotFound copy={copy} onBack={() => router.push(links.library)} />;
  const lectureId = deck.lectureId;
  return (
    <DeckDetailsContent
      deck={deck}
      progress={progress[deck.id]}
      copy={copy}
      onBack={() => router.push(links.library)}
      onStudy={() => router.push({ pathname: links.study, query: { id: deck.id } })}
      onLecture={
        lectureId ? () => router.push({ pathname: links.lecture, query: { id: lectureId } }) : null
      }
    />
  );
}

export function StudyDemo({
  deckId,
  only,
  seedDecks,
  seedProgress,
  copy,
  links,
  today,
}: {
  deckId: string;
  only: "due" | null;
  seedDecks: readonly Deck[];
  seedProgress: Readonly<Record<string, DeckProgress>>;
  copy: FlashcardsCopy;
  links: FlashcardLinks;
  today: string;
}) {
  const { decks, progress } = useFlashcardsDemo(seedDecks, seedProgress, true);
  const router = useGuardedRouter();
  const deck = decks.find((d) => d.id === deckId);
  const [queue, setQueue] = useState<readonly string[] | null>(null);
  // Freeze the starting queue so ratings saved during the session don't reshuffle it.
  const [initial] = useState<readonly string[]>(() => {
    const d = seedDecks.find((x) => x.id === deckId);
    if (!d) return [];
    const all = d.cards.map((c) => c.id);
    if (only !== "due") return all;
    const due = d.cards.filter((c) => progress[d.id]?.[c.id]?.rating !== "know").map((c) => c.id);
    return due.length ? due : all;
  });
  if (!deck) return <NotFound copy={copy} onBack={() => router.push(links.library)} />;
  const ids = queue ?? (initial.length ? initial : deck.cards.map((c) => c.id));
  return (
    <StudySession
      key={ids.join(",")}
      deck={deck}
      queue={ids}
      copy={copy}
      onRate={(cardId, rating) => {
        flashcardsDemoStore.saveProgress(
          deck.id,
          withRating(progress[deck.id], cardId, rating, today),
        );
      }}
      onExit={() => router.push(links.library)}
      onRestart={setQueue}
    />
  );
}

type Kind = CreateSource["kind"];
type Level = "easy" | "medium" | "hard";

export function CreateDeckForm({
  sources,
  copy,
  previewState,
  onBack,
  onOpenSample,
  enabled,
}: {
  sources: readonly CreateSource[];
  copy: FlashcardsCopy;
  previewState: "default" | "loading" | "error";
  onBack: () => void;
  onOpenSample: (() => void) | null;
  enabled: boolean;
}) {
  const p = copy.createPage;
  const [kind, setKind] = useState<Kind>("lecture");
  const [sourceId, setSourceId] = useState(sources.find((s) => s.kind === "lecture")?.id ?? "");
  const source = sources.find((s) => s.id === sourceId);
  const [title, setTitle] = useState(source?.suggestedTitle ?? "");
  const [titleTouched, setTitleTouched] = useState(false);
  const [count, setCount] = useState<number>(20);
  const [level, setLevel] = useState<Level>("medium");
  const [result, setResult] = useState<null | "unavailable">(null);
  const titleError = titleTouched && title.trim() === "";
  const busy = previewState === "loading";
  const kinds: readonly [Kind, string, string][] = [
    ["lecture", p.sources.lecture, p.sources.lectureHint],
    ["summary", p.sources.summary, p.sources.summaryHint],
    ["notes", p.sources.notes, p.sources.notesHint],
  ];
  const pickLabel =
    kind === "lecture" ? p.pickSource : kind === "summary" ? p.pickSummary : p.pickNote;
  const choose = (k: Kind) => {
    setKind(k);
    const first = sources.find((s) => s.kind === k);
    setSourceId(first?.id ?? "");
    setTitle(first?.suggestedTitle ?? "");
  };
  const submit = () => {
    setTitleTouched(true);
    if (!enabled || title.trim() === "" || !source) return;
    setResult("unavailable");
  };
  const chips = <T extends string | number>(
    items: readonly T[],
    value: T,
    set: (v: T) => void,
    label: (v: T) => string,
    attr: string,
    legend: string,
  ) => (
    <fieldset className="flex min-w-0 flex-1 flex-col gap-[8px]">
      <legend className="mb-[8px] text-dashboard-caption text-text-secondary">{legend}</legend>
      <div className="flex gap-[8px]">
        {items.map((v) => (
          <label
            key={String(v)}
            className={`flex h-[44px] flex-1 cursor-pointer items-center justify-center rounded-[12px] border text-dashboard-body focus-within:outline-2 focus-within:outline-accent-electric-sky ${v === value ? "border-accent-electric-sky/55 bg-accent-electric-sky/12 text-accent-electric-sky" : "border-text-primary/10 bg-text-primary/3 text-text-primary"}`}
            {...{ [attr]: String(v) }}
          >
            <input
              type="radio"
              name={attr}
              className="sr-only"
              checked={v === value}
              onChange={() => set(v)}
              disabled={busy}
            />
            <span dir="ltr">{label(v)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
  const rows: readonly [string, string][] = [
    [p.summaryRows.source, kinds.find(([k]) => k === kind)?.[1] ?? ""],
    [p.summaryRows.content, source?.title ?? "—"],
    [p.summaryRows.title, title.trim() || "—"],
    [p.summaryRows.count, String(count)],
    [p.summaryRows.difficulty, p.levels[level]],
  ];
  return (
    <div className="flex flex-col gap-[20px]" data-fc-create-page={previewState}>
      <header className="flex flex-col gap-[8px]">
        <button
          type="button"
          onClick={onBack}
          className={`flex w-fit items-center gap-[6px] text-dashboard-body text-accent-electric-sky ${FOCUS}`}
          data-fc-create-back=""
        >
          <Icon name="arrowLeft" size={16} className="rtl:rotate-180" />
          {p.back}
        </button>
        <h1 className="text-dashboard-title-l text-text-primary">{p.title}</h1>
        <p className="text-dashboard-body text-text-secondary">{p.subtitle}</p>
      </header>
      {previewState === "loading" ? (
        <div
          role="status"
          className={`flex flex-col items-center gap-[8px] p-[20px] text-center ${PANEL}`}
          data-fc-create-loading=""
        >
          <span
            aria-hidden="true"
            className="size-[24px] animate-spin rounded-full border-2 border-accent-electric-sky border-t-transparent motion-reduce:animate-none"
          />
          <p className="text-dashboard-card-title text-text-primary">{p.loading}</p>
          <p className="text-dashboard-caption text-text-secondary">{p.loadingHint}</p>
        </div>
      ) : previewState === "error" ? (
        <div
          role="alert"
          className={`flex flex-col gap-[10px] border-accent-coral-pulse/40 p-[20px] ${PANEL}`}
          data-fc-create-error=""
        >
          <p className="text-dashboard-card-title text-accent-coral-pulse">{p.errorTitle}</p>
          <p className="text-dashboard-body text-text-secondary">{p.errorBody}</p>
          <Button
            variant="secondary"
            {...unavailable(copy.unavailableAction)}
            className="w-fit cursor-not-allowed!"
          >
            {p.retry}
          </Button>
        </div>
      ) : result ? (
        <div
          role="status"
          className={`flex flex-col gap-[10px] border-accent-electric-sky/30 p-[20px] ${PANEL}`}
          data-fc-create-unavailable=""
        >
          <p className="flex items-center gap-[8px] text-dashboard-card-title text-text-primary">
            <Icon name="sparkles" size={18} />
            {p.unavailableTitle}
          </p>
          <p className="text-dashboard-body text-text-secondary">{p.unavailableBody}</p>
          {onOpenSample ? (
            <Button
              variant="secondary"
              className="w-fit"
              onClick={onOpenSample}
              data-fc-create-sample=""
            >
              {p.openSample}
            </Button>
          ) : null}
        </div>
      ) : null}
      <div className="flex flex-col gap-[20px] xl:flex-row xl:items-start">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className={`flex min-w-0 flex-1 flex-col gap-[20px] p-[20px] ${PANEL} ${busy ? "opacity-60" : ""}`}
          aria-busy={busy}
        >
          <fieldset className="flex min-w-0 flex-col gap-[8px]">
            <legend className="mb-[8px] text-dashboard-caption text-text-secondary">
              {p.source}
            </legend>
            <div className="grid gap-[10px] rail:grid-cols-3">
              {kinds.map(([k, label, hint]) => (
                <label
                  key={k}
                  className={`flex cursor-pointer flex-col gap-[4px] rounded-[14px] border p-[14px] focus-within:outline-2 focus-within:outline-accent-electric-sky ${kind === k ? "border-accent-electric-sky/55 bg-accent-electric-sky/10" : "border-text-primary/10 bg-text-primary/3"}`}
                  data-fc-source-kind={k}
                >
                  <input
                    type="radio"
                    name="fc-kind"
                    className="sr-only"
                    checked={kind === k}
                    onChange={() => choose(k)}
                    disabled={busy}
                  />
                  <span
                    className={`text-dashboard-card-title ${kind === k ? "text-accent-electric-sky" : "text-text-primary"}`}
                  >
                    {label}
                  </span>
                  <span className="text-dashboard-caption text-text-secondary">{hint}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-[16px] rail:grid-cols-2">
            <label className="flex flex-col gap-[6px]">
              <span className="text-dashboard-caption text-text-secondary">{pickLabel}</span>
              <select
                value={sourceId}
                disabled={busy}
                onChange={(e) => {
                  setSourceId(e.target.value);
                  setTitle(sources.find((s) => s.id === e.target.value)?.suggestedTitle ?? title);
                }}
                className={`h-[44px] rounded-[12px] border border-text-primary/10 bg-surface-ink px-[12px] text-dashboard-body text-text-primary ${FOCUS}`}
                data-fc-source-select=""
              >
                {sources
                  .filter((s) => s.kind === kind)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
              </select>
            </label>
            <label className="flex flex-col gap-[6px]">
              <span className="text-dashboard-caption text-text-secondary">{p.deckTitle}</span>
              <input
                value={title}
                disabled={busy}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={() => setTitleTouched(true)}
                aria-invalid={titleError}
                aria-describedby={titleError ? "fc-title-error" : undefined}
                dir="auto"
                className={`h-[44px] rounded-[12px] border bg-surface-ink px-[12px] text-dashboard-body text-text-primary ${titleError ? "border-accent-coral-pulse" : "border-text-primary/10"} ${FOCUS}`}
                data-fc-title=""
              />
              {titleError ? (
                <span
                  id="fc-title-error"
                  role="alert"
                  className="text-dashboard-caption text-accent-coral-pulse"
                >
                  {p.titleRequired}
                </span>
              ) : null}
            </label>
          </div>
          <div className="flex flex-col gap-[16px] rail:flex-row">
            {chips(
              CARD_COUNTS,
              count as (typeof CARD_COUNTS)[number],
              (v) => setCount(v),
              (v) => String(v),
              "data-fc-count",
              p.count,
            )}
            {chips<Level>(
              ["easy", "medium", "hard"],
              level,
              setLevel,
              (v) => p.levels[v],
              "data-fc-level",
              p.difficulty,
            )}
          </div>
          <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
        </form>
        <aside
          aria-labelledby="fc-summary"
          className={`flex flex-col gap-[12px] p-[20px] xl:w-[340px] xl:shrink-0 ${PANEL}`}
        >
          <h2 id="fc-summary" className="text-dashboard-card-title text-text-primary">
            {p.summary}
          </h2>
          <dl className="flex flex-col gap-[10px]">
            {rows.map(([k, v]) => (
              <div
                key={k}
                className="flex items-start justify-between gap-[12px] text-dashboard-body"
              >
                <dt className="text-text-secondary">{k}</dt>
                <dd className="text-end text-text-primary">
                  <bdi dir="auto">{v}</bdi>
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-dashboard-caption text-text-muted-readable">{p.hint}</p>
          {enabled && !busy ? (
            <Button onClick={submit} data-fc-generate="">
              {p.generate}
            </Button>
          ) : (
            <Button {...unavailable(copy.unavailableAction)} className={UNAVAILABLE_PRIMARY}>
              {p.generate}
            </Button>
          )}
        </aside>
      </div>
    </div>
  );
}

export function CreateDeckDemo({
  sources,
  copy,
  links,
  previewState,
}: {
  sources: readonly CreateSource[];
  copy: FlashcardsCopy;
  links: FlashcardLinks;
  previewState: "default" | "loading" | "error";
}) {
  const router = useGuardedRouter();
  return (
    <CreateDeckForm
      sources={sources}
      copy={copy}
      previewState={previewState}
      enabled
      onBack={() => router.push(links.library)}
      onOpenSample={() => router.push({ pathname: links.study, query: { id: "dk-bst" } })}
    />
  );
}
