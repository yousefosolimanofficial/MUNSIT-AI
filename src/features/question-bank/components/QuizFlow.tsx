"use client";

import { useEffect, useRef, useState } from "react";

import {
  AssistantShell,
  AssistantSuggestion,
  AssistantWelcome,
} from "@/shared/patterns/AssistantShell";
import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";

import {
  needsReview,
  questionsOf,
  scoreAttempt,
  topicScores,
  type OptionId,
  type QuestionSet,
  type QuizAttempt,
  type QuizQuestion,
} from "../model/library";
import { CHIP, fill, FOCUS, formatClock, PANEL, unavailable, type QuestionBankCopy } from "./ui";

/*
 * Quiz flow (Phase 15, Batch 02). Hook-free of router / toast so it can be unit tested; the dev
 * wrapper (`QuizRunner`) supplies navigation and persistence.
 * - Quiz: Practice `2413:4165`, Exam `2413:4722`; navigator `2413:8209`; Exit `2413:7128`,
 *   Submit `2413:7196`, Time Expired `2413:7282`; Ask Munsit `2413:7347` (always unavailable).
 * - Results `2414:5374`; Answer Review `2415:7466` with filters; Review Ask `2416:8610`.
 * Scores are computed locally from the learner's own answers to sample questions.
 */

export interface QuizSessionProps {
  set: QuestionSet;
  attempt: QuizAttempt;
  copy: QuestionBankCopy;
  onChange: (next: QuizAttempt) => void;
  onExit: () => void;
  onSubmit: (final: QuizAttempt) => void;
}

const OPTION_STATE = {
  idle: "border-accent-electric-sky/14 bg-text-primary/3",
  selected: "border-accent-electric-sky/55 bg-accent-electric-sky/10",
  correct: "border-accent-success-green/55 bg-accent-success-green/10",
  incorrect: "border-accent-coral-pulse/55 bg-accent-coral-pulse/10",
} as const;

function AskPanel({ copy, onClose }: { copy: QuestionBankCopy; onClose: () => void }) {
  const a = copy.quiz.assistant;
  return (
    <AssistantShell
      title={a.title}
      subtitle={a.subtitle}
      placeholder={a.placeholder}
      sendLabel={a.send}
      unavailableNotice={a.unavailable}
      closeLabel={a.close}
      onClose={onClose}
      dataAttribute="data-qb-assistant"
      className="w-full xl:w-[380px] xl:shrink-0"
    >
      <AssistantWelcome title={a.welcomeTitle} body={a.welcome} botLabel={a.welcomeTitle} />
      <p className="text-dashboard-caption text-text-secondary">{a.suggestionsLabel}</p>
      {a.suggestions.map((s) => (
        <AssistantSuggestion key={s} label={s} unavailableNotice={a.unavailable} />
      ))}
    </AssistantShell>
  );
}

function Navigator({
  questions,
  attempt,
  copy,
  onGo,
}: {
  questions: readonly QuizQuestion[];
  attempt: QuizAttempt;
  copy: QuestionBankCopy;
  onGo: (i: number) => void;
}) {
  const n = copy.quiz.navigator;
  const legend = [
    ["current", n.current, "bg-accent-electric-sky"],
    ["answered", n.answered, "bg-accent-success-green"],
    ["marked", n.marked, "bg-semantic-warning"],
    ["unanswered", n.unanswered, "bg-text-primary/20"],
  ] as const;
  return (
    <nav
      aria-label={n.title}
      className={`flex flex-col gap-[14px] p-[16px] ${PANEL}`}
      data-qb-navigator=""
    >
      <h2 className="text-dashboard-card-title text-text-primary">{n.title}</h2>
      <ol className="grid grid-cols-5 gap-[8px]">
        {questions.map((q, i) => {
          const current = i === attempt.current;
          const marked = attempt.marked.includes(q.id);
          const answered = attempt.answers[q.id] !== undefined;
          const cls = current
            ? "border-accent-electric-sky bg-accent-electric-sky text-on-accent"
            : marked
              ? "border-semantic-warning/60 bg-semantic-warning/14 text-semantic-warning"
              : answered
                ? "border-accent-success-green/50 bg-accent-success-green/12 text-accent-success-green"
                : "border-text-primary/14 bg-text-primary/4 text-text-secondary";
          return (
            <li key={q.id}>
              <button
                type="button"
                aria-label={fill(n.goTo, { number: i + 1 })}
                aria-current={current ? "step" : undefined}
                onClick={() => onGo(i)}
                className={`flex h-[36px] w-full items-center justify-center rounded-[10px] border text-dashboard-meta ${cls} ${FOCUS}`}
                data-qb-nav-item={i + 1}
              >
                {i + 1}
              </button>
            </li>
          );
        })}
      </ol>
      <ul className="grid grid-cols-2 gap-[8px]">
        {legend.map(([k, label, dot]) => (
          <li
            key={k}
            className="flex items-center gap-[6px] text-dashboard-caption text-text-secondary"
          >
            <span aria-hidden="true" className={`size-[8px] rounded-full ${dot}`} />
            {label}
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function QuizSession({ set, attempt, copy, onChange, onExit, onSubmit }: QuizSessionProps) {
  const q = copy.quiz;
  const questions = questionsOf(set, attempt);
  const [exitOpen, setExitOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [expired, setExpired] = useState(false);
  const [asking, setAsking] = useState(false);
  const latest = useRef(attempt);
  useEffect(() => {
    latest.current = attempt;
  });
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  });
  const practice = attempt.mode === "practice";
  const timed = attempt.remainingSeconds !== null;

  useEffect(() => {
    if (!timed || expired) return;
    const id = window.setInterval(() => {
      const cur = latest.current;
      const left = (cur.remainingSeconds ?? 0) - 1;
      change.current({ ...cur, remainingSeconds: Math.max(0, left) });
      if (left <= 0) {
        window.clearInterval(id);
        setExpired(true);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [timed, expired]);

  const index = Math.min(attempt.current, questions.length - 1);
  const question = questions[index];
  if (!question) return null;
  const chosen = attempt.answers[question.id];
  const confirmed = practice && attempt.confirmed.includes(question.id);
  const marked = attempt.marked.includes(question.id);
  const answeredCount = questions.filter((x) => attempt.answers[x.id] !== undefined).length;
  const last = index === questions.length - 1;

  const update = (patch: Partial<QuizAttempt>) => onChange({ ...attempt, ...patch });
  const choose = (id: OptionId) => {
    if (confirmed) return;
    update({ answers: { ...attempt.answers, [question.id]: id } });
  };
  const go = (i: number) => update({ current: Math.max(0, Math.min(questions.length - 1, i)) });
  const stateOf = (id: OptionId): keyof typeof OPTION_STATE => {
    if (confirmed) {
      if (id === question.correct) return "correct";
      if (id === chosen) return "incorrect";
      return "idle";
    }
    return id === chosen ? "selected" : "idle";
  };
  const optionLabel = (id: OptionId) => question.options.find((o) => o.id === id)?.text ?? "";

  return (
    <div className="flex flex-col gap-[20px]" data-qb-quiz={attempt.mode}>
      <header className={`flex flex-col gap-[14px] p-[16px] ${PANEL}`}>
        <div className="flex flex-col gap-[10px] rail:flex-row rail:items-center rail:justify-between">
          <div className="flex min-w-0 flex-col gap-[6px]">
            <h1 className="text-dashboard-title-m text-text-primary">
              <bdi dir="ltr">{set.title}</bdi>
            </h1>
            <p className="flex flex-wrap items-center gap-[8px] text-dashboard-caption text-text-secondary">
              <span
                className={`${CHIP} border-accent-electric-sky/26 bg-accent-electric-sky/12 text-accent-electric-sky`}
              >
                {practice ? copy.mode.practice : copy.mode.exam}
              </span>
              <span dir="ltr">
                {set.course.code} — {set.course.name}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-[8px]">
            {timed ? (
              <span
                role="timer"
                aria-label={q.timer}
                className={`${CHIP} border-semantic-warning/30 bg-semantic-warning/12 text-semantic-warning`}
                data-qb-timer=""
              >
                <Icon name="clock" size={14} />
                <span dir="ltr">{formatClock(attempt.remainingSeconds ?? 0)}</span>
              </span>
            ) : null}
            <Button
              variant="secondary"
              onClick={() => setExitOpen(true)}
              aria-haspopup="dialog"
              data-qb-exit=""
            >
              {q.exit}
            </Button>
          </div>
        </div>
        <div className="flex items-center gap-[12px]">
          <span className="text-dashboard-caption text-text-secondary" data-qb-progress="">
            {fill(q.progress, { current: index + 1, total: questions.length })}
          </span>
          <span
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={questions.length}
            aria-valuenow={index + 1}
            aria-label={fill(q.progress, { current: index + 1, total: questions.length })}
            className="h-[6px] flex-1 overflow-hidden rounded-full bg-text-primary/8"
          >
            <span
              className="block h-full rounded-full bg-accent-electric-sky"
              style={{ width: `${((index + 1) / questions.length) * 100}%` }}
            />
          </span>
        </div>
      </header>
      <div className="flex flex-col gap-[20px] xl:flex-row xl:items-start">
        <section
          aria-labelledby="qb-question"
          className={`flex min-w-0 flex-1 flex-col gap-[16px] p-[20px] ${PANEL}`}
          data-qb-question={question.id}
        >
          <div className="flex flex-wrap items-center justify-between gap-[8px]">
            <span dir="ltr" className="text-dashboard-meta text-text-secondary">
              {fill(q.counter, {
                current: String(index + 1).padStart(2, "0"),
                total: questions.length,
              })}
            </span>
            <div className="flex items-center gap-[8px]">
              <span
                className={`${CHIP} border-text-primary/12 bg-text-primary/4 text-text-secondary`}
              >
                {copy.questionType[question.kind]}
              </span>
              <button
                type="button"
                aria-pressed={marked}
                onClick={() =>
                  update({
                    marked: marked
                      ? attempt.marked.filter((m) => m !== question.id)
                      : [...attempt.marked, question.id],
                  })
                }
                className={`${CHIP} ${marked ? "border-semantic-warning/40 bg-semantic-warning/14 text-semantic-warning" : "border-text-primary/12 bg-text-primary/4 text-text-secondary"} ${FOCUS}`}
                data-qb-mark=""
              >
                <Icon name="star" size={14} />
                {marked ? q.marked : q.mark}
              </button>
            </div>
          </div>
          <h2
            id="qb-question"
            dir="ltr"
            className="text-start text-dashboard-title-m text-text-primary"
          >
            {question.prompt}
          </h2>
          <fieldset className="flex min-w-0 flex-col gap-[10px]">
            <legend className="sr-only">{q.options}</legend>
            {question.options.map((o) => (
              <label
                key={o.id}
                className={`flex cursor-pointer items-center gap-[12px] rounded-[14px] border px-[14px] py-[12px] focus-within:outline-2 focus-within:outline-accent-electric-sky ${OPTION_STATE[stateOf(o.id)]} ${confirmed ? "cursor-default" : ""}`}
                data-qb-option={o.id}
                data-qb-option-state={stateOf(o.id)}
              >
                <input
                  type="radio"
                  name={`q-${question.id}`}
                  value={o.id}
                  checked={chosen === o.id}
                  disabled={confirmed}
                  onChange={() => choose(o.id)}
                  className="sr-only"
                />
                <span
                  dir="ltr"
                  className="flex size-[28px] shrink-0 items-center justify-center rounded-[8px] border border-text-primary/16 text-dashboard-meta text-text-secondary"
                >
                  {o.id.toUpperCase()}
                </span>
                <span dir="ltr" className="flex-1 text-start text-dashboard-body text-text-primary">
                  {o.text}
                </span>
              </label>
            ))}
          </fieldset>
          {confirmed ? (
            <div
              role="status"
              className={`flex flex-col gap-[6px] rounded-[14px] border p-[14px] ${chosen === question.correct ? OPTION_STATE.correct : OPTION_STATE.incorrect}`}
              data-qb-feedback={chosen === question.correct ? "correct" : "incorrect"}
            >
              <p className="text-dashboard-card-title text-text-primary">
                {chosen === question.correct ? q.correct : q.incorrect}
              </p>
              {chosen === question.correct ? null : (
                <p className="text-dashboard-body text-text-primary">
                  {fill(q.correctAnswer, { answer: "" })}
                  <bdi dir="ltr">{optionLabel(question.correct)}</bdi>
                </p>
              )}
              <p className="text-dashboard-body text-text-secondary">
                <span className="text-text-primary">{q.explanation}: </span>
                {question.explanation}
              </p>
            </div>
          ) : null}
          <div className="flex flex-col-reverse gap-[10px] rail:flex-row rail:items-center rail:justify-between">
            <div className="flex gap-[8px]">
              <Button
                variant="secondary"
                onClick={() => go(index - 1)}
                {...(index === 0 ? { "aria-disabled": true } : {})}
                className={index === 0 ? "opacity-45" : ""}
                data-qb-prev=""
              >
                {q.previous}
              </Button>
              <Button
                variant="secondary"
                onClick={() => setAsking((v) => !v)}
                aria-expanded={asking}
                data-qb-ask=""
              >
                <Icon name="sparkles" size={16} />
                {q.ask}
              </Button>
            </div>
            {practice && !confirmed ? (
              <Button
                onClick={() => chosen && update({ confirmed: [...attempt.confirmed, question.id] })}
                {...(chosen ? {} : { "aria-disabled": true })}
                className={chosen ? "" : "cursor-not-allowed! opacity-45"}
                data-qb-confirm=""
              >
                {q.confirm}
              </Button>
            ) : last ? (
              <Button onClick={() => setSubmitOpen(true)} aria-haspopup="dialog" data-qb-finish="">
                {q.finish}
              </Button>
            ) : (
              <Button onClick={() => go(index + 1)} data-qb-next="">
                {q.next}
              </Button>
            )}
          </div>
        </section>
        {asking ? <AskPanel copy={copy} onClose={() => setAsking(false)} /> : null}
        <div className="flex flex-col gap-[12px] xl:w-[280px] xl:shrink-0">
          <Navigator questions={questions} attempt={attempt} copy={copy} onGo={go} />
          {last ? null : (
            <Button
              variant="secondary"
              onClick={() => setSubmitOpen(true)}
              aria-haspopup="dialog"
              data-qb-submit-early=""
            >
              {q.finish}
            </Button>
          )}
        </div>
      </div>
      <Dialog
        open={exitOpen}
        onOpenChange={setExitOpen}
        title={q.exitDialog.title}
        description={q.exitDialog.body}
        icon="alert"
        width={440}
        closeLabel={q.exitDialog.stay}
        actions={
          <>
            <Button variant="secondary" onClick={() => setExitOpen(false)}>
              {q.exitDialog.stay}
            </Button>
            <Button variant="danger" onClick={onExit} data-qb-exit-confirm="">
              {q.exitDialog.leave}
            </Button>
          </>
        }
      />
      <Dialog
        open={submitOpen}
        onOpenChange={setSubmitOpen}
        title={q.submitDialog.title}
        description={q.submitDialog.body}
        icon="check"
        width={520}
        closeLabel={q.submitDialog.back}
        actions={
          <>
            <Button variant="secondary" onClick={() => setSubmitOpen(false)}>
              {q.submitDialog.back}
            </Button>
            <Button
              onClick={() => onSubmit({ ...attempt, submitted: true })}
              data-qb-submit-confirm=""
            >
              {q.submitDialog.confirm}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-[12px]" data-qb-submit-dialog="">
          <dl className="grid grid-cols-2 gap-[8px] rail:grid-cols-4">
            {(
              [
                [q.submitDialog.total, questions.length, "text-text-primary"],
                [q.submitDialog.answered, answeredCount, "text-accent-success-green"],
                [
                  q.submitDialog.unanswered,
                  questions.length - answeredCount,
                  "text-accent-coral-pulse",
                ],
                [q.submitDialog.marked, attempt.marked.length, "text-accent-info-blue"],
              ] as const
            ).map(([label, value, tone]) => (
              <div
                key={label}
                className="flex flex-col items-center gap-[4px] rounded-[12px] border border-text-primary/10 bg-text-primary/3 p-[10px] text-center"
              >
                <dd className={`text-dashboard-title-m ${tone}`}>{value}</dd>
                <dt className="text-dashboard-caption text-text-secondary">{label}</dt>
              </div>
            ))}
          </dl>
          {questions.length - answeredCount > 0 ? (
            <p
              role="alert"
              className="flex items-center gap-[8px] rounded-[12px] border border-accent-coral-pulse/30 bg-accent-coral-pulse/10 px-[12px] py-[10px] text-dashboard-body text-accent-coral-pulse"
            >
              <Icon name="alert" size={16} />
              {fill(q.submitDialog.warningGeneric, { count: questions.length - answeredCount })}
            </p>
          ) : null}
        </div>
      </Dialog>
      <Dialog
        open={expired}
        onOpenChange={() => onSubmit({ ...latest.current, submitted: true })}
        title={q.timeDialog.title}
        description={q.timeDialog.body}
        icon="clock"
        role="alertdialog"
        width={440}
        actions={
          <Button
            onClick={() => onSubmit({ ...latest.current, submitted: true })}
            data-qb-time-results=""
          >
            {q.timeDialog.results}
          </Button>
        }
      />
    </div>
  );
}

export interface ResultActions {
  onReview: () => void;
  onPracticeMistakes: (() => void) | null;
  onRetake: () => void;
  onBank: () => void;
  onLecture: (() => void) | null;
}

export function QuizResults({
  set,
  attempt,
  copy,
  actions,
}: {
  set: QuestionSet;
  attempt: QuizAttempt;
  copy: QuestionBankCopy;
  actions: ResultActions;
}) {
  const r = copy.results;
  const sc = scoreAttempt(set, attempt);
  const topics = topicScores(set, attempt);
  const R = 52;
  const C = 2 * Math.PI * R;
  const stats = [
    [r.correct, sc.correct, "text-accent-success-green"],
    [r.wrong, sc.wrong, "text-accent-coral-pulse"],
    [r.unanswered, sc.unanswered, "text-semantic-warning"],
    [r.total, sc.total, "text-text-primary"],
  ] as const;
  return (
    <div className="flex flex-col gap-[20px]" data-qb-results="">
      <h1 className="text-dashboard-title-l text-text-primary">{r.title}</h1>
      <section className={`flex flex-col items-center gap-[16px] p-[24px] ${PANEL}`}>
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
              strokeDashoffset={C * (1 - sc.percent / 100)}
            />
          </svg>
          <p
            dir="ltr"
            className="absolute inset-0 flex flex-col items-center justify-center"
            aria-label={`${r.scoreLabel}: ${sc.correct} / ${sc.total}`}
          >
            <span className="text-dashboard-title-m text-text-primary" data-qb-result-score="">
              {sc.correct} / {sc.total}
            </span>
            <span className="text-dashboard-caption text-text-secondary">{sc.percent}%</span>
          </p>
        </div>
        <p className="text-dashboard-title-m text-text-primary">{r.done}</p>
        <p dir="ltr" className="text-dashboard-caption text-text-secondary">
          {set.title}
        </p>
        <dl className="grid w-full grid-cols-2 gap-[10px] rail:grid-cols-4">
          {stats.map(([label, value, tone]) => (
            <div
              key={label}
              className="flex flex-col items-center gap-[4px] rounded-[12px] border border-text-primary/10 bg-text-primary/3 p-[12px]"
            >
              <dd className={`text-dashboard-title-m ${tone}`} data-qb-result-stat={label}>
                {value}
              </dd>
              <dt className="text-dashboard-caption text-text-secondary">{label}</dt>
            </div>
          ))}
        </dl>
      </section>
      <section aria-labelledby="qb-next" className="flex flex-col gap-[12px]">
        <h2 id="qb-next" className="text-dashboard-card-title text-text-primary">
          {r.nextSteps}
        </h2>
        <div className="grid gap-[10px] rail:grid-cols-2 xl:grid-cols-4">
          <Button onClick={actions.onReview} data-qb-results-review="">
            {r.review}
          </Button>
          {actions.onPracticeMistakes ? (
            <Button
              variant="secondary"
              onClick={actions.onPracticeMistakes}
              data-qb-practice-mistakes=""
            >
              {r.practiceMistakes}
            </Button>
          ) : (
            <Button
              variant="secondary"
              {...unavailable(r.noMistakes)}
              className="cursor-not-allowed! opacity-45"
            >
              {r.practiceMistakes}
            </Button>
          )}
          <Button variant="secondary" onClick={actions.onRetake} data-qb-retake="">
            {r.retake}
          </Button>
          {actions.onLecture ? (
            <Button variant="secondary" onClick={actions.onLecture} data-qb-results-lecture="">
              {r.backToLecture}
            </Button>
          ) : (
            <Button variant="secondary" onClick={actions.onBank} data-qb-results-bank="">
              {r.backToBank}
            </Button>
          )}
        </div>
      </section>
      <section aria-labelledby="qb-topics" className="flex flex-col gap-[12px]">
        <h2 id="qb-topics" className="text-dashboard-card-title text-text-primary">
          {r.byTopic}
        </h2>
        <ul className="grid gap-[12px] rail:grid-cols-2 xl:grid-cols-4">
          {topics.map((t) => {
            const weak = needsReview(t);
            return (
              <li
                key={t.topic}
                className={`flex flex-col gap-[8px] p-[14px] ${PANEL}`}
                data-qb-topic={t.topic}
              >
                <p dir="ltr" className="text-start text-dashboard-body-medium text-text-primary">
                  {t.topic}
                </p>
                <p
                  dir="ltr"
                  className={`text-start text-dashboard-meta ${weak ? "text-semantic-warning" : "text-accent-success-green"}`}
                >
                  {t.correct} / {t.total}
                </p>
                <span className="h-[6px] overflow-hidden rounded-full bg-text-primary/8">
                  <span
                    className={`block h-full rounded-full ${weak ? "bg-semantic-warning" : "bg-accent-success-green"}`}
                    style={{ width: `${(t.correct / t.total) * 100}%` }}
                  />
                </span>
                {weak ? (
                  <p className="text-dashboard-caption text-semantic-warning">{r.needsReview}</p>
                ) : null}
                {weak ? (
                  <Button variant="secondary" onClick={actions.onReview}>
                    {r.reviewTopic}
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

const REVIEW_FILTERS = ["all", "correct", "wrong", "unanswered", "marked"] as const;
type ReviewFilter = (typeof REVIEW_FILTERS)[number];

function outcome(q: QuizQuestion, attempt: QuizAttempt): "correct" | "wrong" | "unanswered" {
  const a = attempt.answers[q.id];
  if (a === undefined) return "unanswered";
  return a === q.correct ? "correct" : "wrong";
}

export function AnswerReview({
  set,
  attempt,
  copy,
  onBack,
  onLecture,
}: {
  set: QuestionSet;
  attempt: QuizAttempt;
  copy: QuestionBankCopy;
  onBack: () => void;
  onLecture: (() => void) | null;
}) {
  const v = copy.review;
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [asking, setAsking] = useState(false);
  const questions = questionsOf(set, attempt);
  const matches = (q: QuizQuestion, f: ReviewFilter) =>
    f === "all" ? true : f === "marked" ? attempt.marked.includes(q.id) : outcome(q, attempt) === f;
  const visible = questions.filter((q) => matches(q, filter));
  const weak = topicScores(set, attempt).filter(needsReview);
  const badge = {
    correct: [
      v.correctBadge,
      "border-accent-success-green/30 bg-accent-success-green/12 text-accent-success-green",
    ],
    wrong: [
      v.wrongBadge,
      "border-accent-coral-pulse/30 bg-accent-coral-pulse/12 text-accent-coral-pulse",
    ],
    unanswered: [
      v.unansweredBadge,
      "border-semantic-warning/30 bg-semantic-warning/12 text-semantic-warning",
    ],
  } as const;
  const text = (q: QuizQuestion, id: OptionId | undefined) =>
    id ? (q.options.find((o) => o.id === id)?.text ?? "") : "";
  return (
    <div className="flex flex-col gap-[20px]" data-qb-review="">
      <header className="flex flex-col gap-[12px] rail:flex-row rail:items-center rail:justify-between">
        <h1 className="text-dashboard-title-l text-text-primary">{v.title}</h1>
        <Button variant="secondary" onClick={onBack} data-qb-review-back="">
          {v.back}
        </Button>
      </header>
      <div role="group" aria-label={v.filters} className="flex flex-wrap gap-[8px]">
        {REVIEW_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`${CHIP} h-[36px] ${filter === f ? "border-accent-electric-sky/50 bg-accent-electric-sky/14 text-accent-electric-sky" : "border-text-primary/12 bg-text-primary/4 text-text-secondary"} ${FOCUS}`}
            data-qb-review-filter={f}
          >
            {v[f]} <span dir="ltr">({questions.filter((q) => matches(q, f)).length})</span>
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-[20px] xl:flex-row xl:items-start">
        {visible.length === 0 ? (
          <p className="flex-1 text-dashboard-body text-text-secondary">{v.empty}</p>
        ) : (
          <ol className="flex min-w-0 flex-1 flex-col gap-[12px]">
            {visible.map((q) => {
              const o = outcome(q, attempt);
              const [label, cls] = badge[o];
              const n = questions.indexOf(q) + 1;
              return (
                <li
                  key={q.id}
                  className={`flex flex-col gap-[10px] p-[16px] ${PANEL}`}
                  data-qb-review-item={q.id}
                  data-qb-outcome={o}
                >
                  <div className="flex flex-wrap items-center gap-[8px]">
                    <span dir="ltr" className="text-dashboard-meta text-text-secondary">
                      #{n}
                    </span>
                    <span className={`${CHIP} ${cls}`}>{label}</span>
                    <span
                      dir="ltr"
                      className={`${CHIP} border-text-primary/12 bg-text-primary/4 text-text-secondary`}
                    >
                      {q.topic}
                    </span>
                  </div>
                  <p dir="ltr" className="text-start text-dashboard-body-medium text-text-primary">
                    {q.prompt}
                  </p>
                  <dl className="grid gap-[6px] rail:grid-cols-2">
                    <div className="flex flex-col gap-[2px]">
                      <dt className="text-dashboard-caption text-text-secondary">{v.yourAnswer}</dt>
                      <dd
                        dir="ltr"
                        className={`text-start text-dashboard-body ${o === "correct" ? "text-accent-success-green" : o === "wrong" ? "text-accent-coral-pulse" : "text-text-muted-readable"}`}
                      >
                        {text(q, attempt.answers[q.id]) || v.noAnswer}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-[2px]">
                      <dt className="text-dashboard-caption text-text-secondary">
                        {v.rightAnswer}
                      </dt>
                      <dd
                        dir="ltr"
                        className="text-start text-dashboard-body text-accent-success-green"
                      >
                        {text(q, q.correct)}
                      </dd>
                    </div>
                  </dl>
                  <p className="text-dashboard-body text-text-secondary">
                    <span className="text-text-primary">{v.explanation}: </span>
                    {q.explanation}
                  </p>
                  <p className="text-dashboard-caption text-text-muted-readable">
                    {fill(v.source, { lecture: "" })}
                    <bdi dir="ltr">{set.lecture.title}</bdi>
                  </p>
                  <div className="flex flex-wrap gap-[8px]">
                    <Button
                      variant="secondary"
                      {...unavailable(copy.generator.unavailableTitle)}
                      className="cursor-not-allowed! opacity-45"
                    >
                      {v.similar}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => setAsking(true)}
                      data-qb-review-ask=""
                    >
                      {v.ask}
                    </Button>
                    {onLecture ? (
                      <Button variant="secondary" onClick={onLecture} data-qb-review-lecture="">
                        {v.openLecture}
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <div className="flex flex-col gap-[12px] xl:w-[320px] xl:shrink-0">
          {asking ? <AskPanel copy={copy} onClose={() => setAsking(false)} /> : null}
          {weak.length ? (
            <section
              aria-labelledby="qb-weak"
              className={`flex flex-col gap-[10px] p-[16px] ${PANEL}`}
              data-qb-weak-topics=""
            >
              <h2 id="qb-weak" className="text-dashboard-card-title text-text-primary">
                {v.topicsTitle}
              </h2>
              <ul className="flex flex-col gap-[8px]">
                {weak.map((t) => (
                  <li
                    key={t.topic}
                    dir="ltr"
                    className="flex justify-between text-dashboard-body text-text-secondary"
                  >
                    <span>{t.topic}</span>
                    <span className="text-semantic-warning">
                      {t.correct} / {t.total}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
