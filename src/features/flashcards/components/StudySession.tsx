"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/shared/ui/Button";
import { Icon } from "@/shared/ui/Icon";

import { RATINGS, type Deck, type DeckProgress, type Rating } from "../model/library";
import { CHIP, fill, FOCUS, PANEL, RATING_STYLE, type FlashcardsCopy } from "./ui";

/*
 * Study session (Phase 17, Batch 02; Figma Front `2713:1938`, Back `2713:1967`, Card 05 /
 * Final Card 20 variants, Session Complete `2713:2012`; components Flashcard Front `2674:115`,
 * Back `2674:125`, Study Progress `2674:140`, Recall Rating Buttons `2674:144`).
 * Hook-free of router / toast: callbacks come from the dev wrapper. Space flips; 1 / 2 / 3 rate.
 * The completion figures are computed only from this session's ratings.
 */

export interface StudySessionProps {
  deck: Deck;
  /** Card ids to study, in order. */
  queue: readonly string[];
  copy: FlashcardsCopy;
  onRate: (cardId: string, rating: Rating) => void;
  onExit: () => void;
  onRestart: (cardIds: readonly string[]) => void;
}

function Completion({
  deck,
  ratings,
  copy,
  onExit,
  onRestart,
}: {
  deck: Deck;
  ratings: Readonly<Record<string, Rating>>;
  copy: FlashcardsCopy;
  onExit: () => void;
  onRestart: (ids: readonly string[]) => void;
}) {
  const c = copy.complete;
  const ids = Object.keys(ratings);
  const count = (r: Rating) => ids.filter((id) => ratings[id] === r).length;
  const know = count("know");
  const hard = count("hard");
  const forgot = count("forgot");
  const total = ids.length;
  const percent = total ? Math.round((know / total) * 100) : 0;
  const weak = ids.filter((id) => ratings[id] !== "know");
  const R = 52;
  const C = 2 * Math.PI * R;
  const rows = [
    [c.reviewed, total, "bg-text-secondary", "text-text-primary"],
    [copy.study.rate.know, know, RATING_STYLE.know.dot, RATING_STYLE.know.text],
    [copy.study.rate.hard, hard, RATING_STYLE.hard.dot, RATING_STYLE.hard.text],
    [copy.study.rate.forgot, forgot, RATING_STYLE.forgot.dot, RATING_STYLE.forgot.text],
  ] as const;
  return (
    <div
      className="flex flex-col items-center gap-[24px] py-[24px] xl:flex-row xl:items-center xl:justify-center xl:gap-[48px]"
      data-fc-complete=""
    >
      <div className="flex w-full max-w-[360px] flex-col items-center gap-[14px] text-center">
        <div className="relative size-[128px]">
          <svg viewBox="0 0 128 128" className="size-full -rotate-90" aria-hidden="true">
            <circle
              cx="64"
              cy="64"
              r={R}
              fill="none"
              strokeWidth="10"
              className="stroke-text-primary/10"
            />
            <circle
              cx="64"
              cy="64"
              r={R}
              fill="none"
              strokeWidth="10"
              strokeLinecap="round"
              className="stroke-accent-success-green"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - percent / 100)}
            />
          </svg>
          <p className="absolute inset-0 flex flex-col items-center justify-center">
            <span dir="ltr" className="text-dashboard-title-m text-text-primary" data-fc-recall="">
              {percent}%
            </span>
            <span className="text-dashboard-caption text-text-secondary">{c.recall}</span>
          </p>
        </div>
        <h1 className="text-dashboard-title-l text-text-primary">{c.title}</h1>
        <p className="text-dashboard-caption text-text-secondary">
          {fill(c.body, { count: total, deck: "" })}
          <bdi dir="ltr">{deck.title}</bdi>
        </p>
        <div className="flex w-full flex-col gap-[10px]">
          {weak.length ? (
            <Button onClick={() => onRestart(weak)} data-fc-review-hard="">
              {c.reviewHard}
            </Button>
          ) : (
            <p className="text-dashboard-caption text-accent-success-green">{c.noHard}</p>
          )}
          <Button
            variant="secondary"
            onClick={() => onRestart(deck.cards.map((x) => x.id))}
            data-fc-restart=""
          >
            {c.restart}
          </Button>
          <Button variant="secondary" onClick={onExit} data-fc-back-decks="">
            {c.backToDecks}
          </Button>
        </div>
      </div>
      <section
        aria-labelledby="fc-session"
        className={`flex w-full max-w-[370px] flex-col gap-[12px] p-[16px] ${PANEL}`}
      >
        <p className="flex items-center justify-between">
          <span id="fc-session" className="text-dashboard-card-title text-text-primary">
            {c.sessionProgress}
          </span>
          <span dir="ltr" className="text-dashboard-meta text-text-secondary">
            {total} / {total}
          </span>
        </p>
        <div className="flex h-[6px] gap-[4px]" aria-hidden="true">
          {(["forgot", "hard", "know"] as const).map((r) =>
            count(r) ? (
              <span
                key={r}
                className={`rounded-full ${RATING_STYLE[r].dot}`}
                style={{ flexGrow: count(r) }}
              />
            ) : null,
          )}
        </div>
        <dl className="flex flex-col gap-[8px]">
          {rows.map(([label, value, dot, tone]) => (
            <div key={label} className="flex items-center justify-between text-dashboard-body">
              <dt className="flex items-center gap-[8px] text-text-secondary">
                <span aria-hidden="true" className={`size-[6px] rounded-full ${dot}`} />
                {label}
              </dt>
              <dd className={tone} data-fc-count={label}>
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

export function StudySession({ deck, queue, copy, onRate, onExit, onRestart }: StudySessionProps) {
  const s = copy.study;
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [ratings, setRatings] = useState<Record<string, Rating>>({});
  const cards = queue
    .map((id) => deck.cards.find((c) => c.id === id))
    .filter((c) => c !== undefined);
  const card = cards[index];
  const faceRef = useRef<HTMLButtonElement | null>(null);

  const rate = (r: Rating) => {
    if (!card || !flipped) return;
    onRate(card.id, r);
    setRatings((prev) => ({ ...prev, [card.id]: r }));
    setFlipped(false);
    setIndex((i) => i + 1);
  };
  const rateRef = useRef(rate);
  useEffect(() => {
    rateRef.current = rate;
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target instanceof HTMLElement ? e.target : null;
      if (
        el &&
        (el.closest("input, textarea, [role=dialog]") ||
          (el.tagName === "BUTTON" && (e.key === " " || e.key === "Enter")))
      )
        return;
      if (e.key === " ") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === "1" || e.key === "2" || e.key === "3") {
        const r = RATINGS[Number(e.key) - 1];
        if (r) rateRef.current(r);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    faceRef.current?.focus({ preventScroll: true });
  }, [flipped, index]);

  if (!card) {
    return (
      <Completion
        deck={deck}
        ratings={ratings}
        copy={copy}
        onExit={onExit}
        onRestart={(ids) => {
          setRatings({});
          setIndex(0);
          setFlipped(false);
          onRestart(ids);
        }}
      />
    );
  }

  const total = cards.length;
  return (
    <div className="mx-auto flex w-full max-w-[840px] flex-col gap-[16px]" data-fc-study={deck.id}>
      <header className="flex items-center gap-[12px]">
        <button
          type="button"
          onClick={onExit}
          aria-label={s.back}
          className={`flex size-[40px] shrink-0 items-center justify-center rounded-[12px] border border-accent-electric-sky/20 bg-text-primary/4 text-text-primary ${FOCUS}`}
          data-fc-exit=""
        >
          <Icon name="arrowLeft" size={18} className="rtl:rotate-180" />
        </button>
        <div className="flex flex-col">
          <span className="text-dashboard-caption text-text-secondary">
            {fill(copy.deck.lecture, { number: deck.lecture.number, course: deck.subject })}
          </span>
          <h1 dir="ltr" className="text-start text-dashboard-card-title text-text-primary">
            {deck.title}
          </h1>
        </div>
      </header>
      <div className="flex items-center gap-[12px]">
        <span dir="ltr" className="text-dashboard-meta text-text-secondary" data-fc-position="">
          {index + 1} / {total}
        </span>
        <span
          role="progressbar"
          aria-label={fill(s.progress, { current: index + 1, total })}
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={index + 1}
          className="h-[4px] flex-1 overflow-hidden rounded-full bg-text-primary/8"
        >
          <span
            className="block h-full rounded-full bg-accent-electric-sky transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${((index + 1) / total) * 100}%` }}
          />
        </span>
      </div>
      <div className="[perspective:1600px]">
        <div
          className={`relative min-h-[360px] transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none rail:min-h-[420px] ${flipped ? "[transform:rotateY(180deg)]" : ""}`}
        >
          <button
            ref={flipped ? undefined : faceRef}
            type="button"
            aria-hidden={flipped}
            tabIndex={flipped ? -1 : 0}
            onClick={() => setFlipped(true)}
            className={`absolute inset-0 flex flex-col items-center justify-between gap-[16px] p-[20px] [backface-visibility:hidden] ${PANEL} ${FOCUS}`}
            data-fc-face="front"
          >
            <span
              className={`${CHIP} self-start border-accent-electric-sky/30 bg-accent-electric-sky/10 text-accent-electric-sky`}
            >
              {s.question}
            </span>
            <span
              dir="ltr"
              className="text-center text-dashboard-title-m text-text-primary"
              data-fc-front=""
            >
              {card.front}
            </span>
            <span className="flex items-center gap-[8px] text-dashboard-caption text-text-secondary">
              <Icon name="play" size={14} />
              {s.reveal}
            </span>
          </button>
          <div
            aria-hidden={!flipped}
            className={`absolute inset-0 flex flex-col gap-[14px] overflow-auto border-accent-electric-sky/30 p-[20px] [backface-visibility:hidden] [transform:rotateY(180deg)] ${PANEL} ${flipped ? "" : "invisible"}`}
            data-fc-face="back"
          >
            <div className="flex items-center justify-between">
              <span
                className={`${CHIP} border-accent-success-green/30 bg-accent-success-green/10 light:bg-transparent text-accent-success-green`}
              >
                {s.answer}
              </span>
              <button
                ref={flipped ? faceRef : undefined}
                type="button"
                tabIndex={flipped ? 0 : -1}
                onClick={() => setFlipped(false)}
                className={`${CHIP} border-accent-electric-sky/30 text-accent-electric-sky ${FOCUS}`}
                data-fc-unflip=""
              >
                {s.backToQuestion}
              </button>
            </div>
            <p
              dir="ltr"
              className="text-start text-dashboard-body-medium text-text-primary"
              data-fc-back=""
            >
              {card.back}
            </p>
            {card.explanation ? (
              <div className="flex flex-col gap-[6px] border-t border-text-primary/8 pt-[12px]">
                <p className="text-dashboard-caption text-text-secondary">{s.explanation}</p>
                <p className="text-dashboard-body text-text-primary">{card.explanation}</p>
              </div>
            ) : null}
            {card.detail ? (
              <p className="flex items-center gap-[8px] text-dashboard-caption text-text-secondary">
                {s.complexity}
                <code
                  dir="ltr"
                  className="rounded-[8px] border border-text-primary/12 bg-surface-ink px-[8px] py-[3px] font-mono text-accent-electric-sky"
                >
                  {card.detail}
                </code>
              </p>
            ) : null}
          </div>
        </div>
      </div>
      {flipped ? (
        <div className="flex flex-col gap-[10px]" data-fc-rating="">
          <p className="text-center text-dashboard-caption text-text-secondary">{s.ratePrompt}</p>
          <div className="grid grid-cols-3 gap-[10px]">
            {RATINGS.map((r, i) => (
              <button
                key={r}
                type="button"
                onClick={() => rate(r)}
                aria-keyshortcuts={String(i + 1)}
                className={`flex h-[52px] flex-col items-center justify-center gap-[4px] rounded-[14px] border text-dashboard-body ${RATING_STYLE[r].button} ${RATING_STYLE[r].text} ${FOCUS}`}
                data-fc-rate={r}
              >
                <span
                  aria-hidden="true"
                  className={`size-[6px] rounded-full ${RATING_STYLE[r].dot}`}
                />
                {s.rate[r]}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <p className="hidden text-center text-dashboard-caption text-text-muted-readable rail:block">
        {s.keyboard}
      </p>
    </div>
  );
}

/** Merge one rating into a deck's progress. */
export function withRating(
  progress: DeckProgress | undefined,
  cardId: string,
  rating: Rating,
  today: string,
): DeckProgress {
  return { ...(progress ?? {}), [cardId]: { rating, on: today } };
}
