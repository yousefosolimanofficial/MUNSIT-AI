"use client";

import { useState } from "react";

import type { ROUTES } from "@/i18n/routes";
import { useGuardedRouter } from "@/shared/hooks/useNavigationGuard";
import { ChoiceList } from "@/shared/patterns/ChoiceList";
import { useLearningPreferences } from "@/shared/preferences/learning-preferences";
import { EmptyState } from "@/shared/patterns/EmptyState";
import { Button } from "@/shared/ui/Button";
import { Icon } from "@/shared/ui/Icon";

import {
  COUNT_PRESETS,
  DIFFICULTIES,
  isValidCount,
  type Difficulty,
  type GeneratorSource,
  type QuizMode,
} from "../model/library";
import { FOCUS, PANEL, unavailable, UNAVAILABLE_PRIMARY, type QuestionBankCopy } from "./ui";

/*
 * Quiz Generator (Phase 15, Batch 02; Figma Desktop `2408:3283`, Validation `2408:3984`, Invalid
 * Count `2494:9656`, Tablet `2408:4651`, Mobile steps `2408:5313`…; states `2416:8409` /
 * `2416:8474` / `2416:8542`).
 * - Five settings sections and a settings summary; validation on blur / submit.
 * - Difficulty and mode start from Settings → Study preferences (FC-02, F-9; stored on this
 *   device). A choice made here applies to this quiz only and never changes the saved defaults.
 * - AI generation has no verified integration: "Generate" never creates questions. It shows the
 *   honest unavailable state (or "not enough content" when the count exceeds the sample source).
 */

type GenType = "mcq" | "trueFalse" | "short" | "mixed";
const GEN_TYPES: readonly GenType[] = ["mcq", "trueFalse", "short", "mixed"];

export interface GeneratorLinks {
  readonly back: (typeof ROUTES)["dev.questionsFixture"] | (typeof ROUTES)["questions"];
  readonly sample: (typeof ROUTES)["dev.quizFixture"] | null;
}

type Outcome = null | "unavailable" | "insufficient";

export function QuizGeneratorForm({
  sources,
  copy,
  onBack,
  onOpenSample,
  enabled,
}: {
  sources: readonly GeneratorSource[];
  copy: QuestionBankCopy;
  onBack: () => void;
  onOpenSample: (() => void) | null;
  /** False in production: the form is shown read-only with an unavailable notice. */
  enabled: boolean;
}) {
  const g = copy.generator;
  const [kind, setKind] = useState<"lecture" | "summary">("lecture");
  const [source, setSource] = useState<string>("");
  const [type, setType] = useState<GenType>("mcq");
  const [stored] = useLearningPreferences();
  const [chosenDifficulty, setDifficulty] = useState<Difficulty | null>(null);
  const difficulty: Difficulty = chosenDifficulty ?? stored.difficulty;
  const [count, setCount] = useState<string>("10");
  const [custom, setCustom] = useState("");
  const [customTouched, setCustomTouched] = useState(false);
  const [chosenMode, setMode] = useState<QuizMode | null>(null);
  const mode: QuizMode = chosenMode ?? stored.quizMode;
  const [submitted, setSubmitted] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(null);

  const list = sources.filter((s) => s.kind === kind);
  const chosen = sources.find((s) => s.id === source);
  const isCustom = count === "custom";
  const customError = isCustom && (customTouched || submitted) && !isValidCount(custom);
  const sourceError = submitted && !chosen;
  const n = isCustom ? (isValidCount(custom) ? Number(custom) : null) : Number(count);

  if (sources.length === 0) {
    return <EmptyState icon="book" title={copy.noSource.title} description={copy.noSource.body} />;
  }

  const generate = () => {
    setSubmitted(true);
    setCustomTouched(true);
    if (!chosen || n === null) {
      setOutcome(null);
      return;
    }
    setOutcome(n > chosen.maxQuestions ? "insufficient" : "unavailable");
  };

  const rows: readonly [string, string][] = [
    [g.summaryRows.source, chosen?.title ?? g.notSelected],
    [g.summaryRows.count, n === null ? g.notSelected : String(n)],
    [g.summaryRows.type, copy.questionType[type]],
    [g.summaryRows.difficulty, copy.difficulty[difficulty]],
    [g.summaryRows.mode, mode === "practice" ? copy.mode.practice : copy.mode.exam],
  ];

  const section = (step: number, title: string, body: React.ReactNode) => (
    <section
      aria-labelledby={`qg-${step}`}
      className="flex flex-col gap-[12px]"
      data-qg-step={step}
    >
      <h2
        id={`qg-${step}`}
        className="flex items-center gap-[10px] text-dashboard-card-title text-text-primary"
      >
        <span
          dir="ltr"
          className="flex size-[26px] items-center justify-center rounded-full bg-accent-electric-sky/14 text-dashboard-meta text-accent-electric-sky"
        >
          {step}
        </span>
        {title}
      </h2>
      {body}
    </section>
  );

  return (
    <div className="flex flex-col gap-[20px]" data-qg-page={enabled ? "demo" : "unavailable"}>
      <header className="flex flex-col gap-[10px]">
        <button
          type="button"
          onClick={onBack}
          className={`flex w-fit items-center gap-[6px] text-dashboard-body text-accent-electric-sky ${FOCUS}`}
          data-qg-back=""
        >
          <Icon name="arrowLeft" size={16} className="rtl:rotate-180" />
          {g.back}
        </button>
        <h1 className="text-dashboard-title-l text-text-primary">{g.title}</h1>
        <p className="text-dashboard-body text-text-secondary">{g.subtitle}</p>
      </header>
      {outcome ? (
        <div
          role="status"
          className={`flex flex-col gap-[10px] p-[16px] ${PANEL} ${outcome === "insufficient" ? "border-semantic-warning/40" : "border-accent-electric-sky/30"}`}
          data-qg-outcome={outcome}
        >
          <p className="flex items-center gap-[8px] text-dashboard-card-title text-text-primary">
            <Icon name={outcome === "insufficient" ? "alert" : "sparkles"} size={18} />
            {outcome === "insufficient" ? g.insufficientTitle : g.unavailableTitle}
          </p>
          <p className="text-dashboard-body text-text-secondary">
            {outcome === "insufficient" ? g.insufficientBody : g.unavailableBody}
          </p>
          {outcome === "unavailable" && onOpenSample ? (
            <Button variant="secondary" className="w-fit" onClick={onOpenSample} data-qg-sample="">
              {g.openSample}
            </Button>
          ) : null}
        </div>
      ) : null}
      <div className="flex flex-col gap-[20px] xl:flex-row xl:items-start">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (enabled) generate();
          }}
          className={`flex min-w-0 flex-1 flex-col gap-[24px] p-[20px] ${PANEL}`}
          aria-describedby={sourceError ? "qg-source-error" : undefined}
        >
          {section(
            1,
            g.steps.source,
            <>
              <ChoiceList
                legend={g.steps.source}
                hideLegend
                layout="inline"
                value={kind}
                onValueChange={(v) => {
                  setKind(v as "lecture" | "summary");
                  setSource("");
                }}
                itemAttribute="data-qg-kind"
                choices={[
                  { value: "lecture", label: g.sourceKind.lecture },
                  { value: "summary", label: g.sourceKind.summary },
                ]}
              />
              <fieldset className="flex min-w-0 flex-col gap-[8px]">
                <legend className="mb-[8px] text-dashboard-caption text-text-secondary">
                  {g.sourceContent}
                </legend>
                {list.map((s) => (
                  <label
                    key={s.id}
                    className={`flex items-center gap-[12px] rounded-[14px] border px-[14px] py-[12px] focus-within:outline-2 focus-within:outline-accent-electric-sky ${s.processing ? "cursor-not-allowed opacity-55" : "cursor-pointer"} ${source === s.id ? "border-accent-electric-sky/55 bg-accent-electric-sky/10" : "border-accent-electric-sky/14 bg-text-primary/3"}`}
                    data-qg-source={s.id}
                  >
                    <input
                      type="radio"
                      name="qg-source"
                      value={s.id}
                      checked={source === s.id}
                      disabled={s.processing}
                      onChange={() => setSource(s.id)}
                      className="sr-only"
                    />
                    <Icon
                      name={s.kind === "lecture" ? "book" : "fileText"}
                      size={18}
                      className="text-accent-electric-sky"
                    />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <bdi
                        dir="ltr"
                        className="truncate text-start text-dashboard-body-medium text-text-primary"
                      >
                        {s.title}
                      </bdi>
                      <bdi
                        dir="ltr"
                        className="text-start text-dashboard-caption text-text-secondary"
                      >
                        {s.course}
                      </bdi>
                    </span>
                    {s.processing ? (
                      <span className="text-dashboard-caption text-semantic-warning">
                        {g.processing}
                      </span>
                    ) : null}
                  </label>
                ))}
              </fieldset>
              {sourceError ? (
                <p
                  id="qg-source-error"
                  role="alert"
                  className="text-dashboard-caption text-accent-coral-pulse"
                  data-qg-error="source"
                >
                  {g.sourceRequired}
                </p>
              ) : null}
            </>,
          )}
          {section(
            2,
            g.steps.type,
            <ChoiceList
              legend={g.steps.type}
              hideLegend
              layout="inline"
              value={type}
              onValueChange={(v) => setType(v as GenType)}
              itemAttribute="data-qg-type"
              choices={GEN_TYPES.map((t) => ({ value: t, label: copy.questionType[t] }))}
            />,
          )}
          {section(
            3,
            g.steps.difficulty,
            <ChoiceList
              legend={g.steps.difficulty}
              hideLegend
              value={difficulty}
              onValueChange={(v) => setDifficulty(v as Difficulty)}
              itemAttribute="data-qg-difficulty"
              choices={DIFFICULTIES.map((d) => ({
                value: d,
                label: copy.difficulty[d],
                description: g.difficultyHint[d],
              }))}
            />,
          )}
          {section(
            4,
            g.steps.count,
            <>
              <ChoiceList
                legend={g.steps.count}
                hideLegend
                layout="inline"
                value={count}
                onValueChange={setCount}
                itemAttribute="data-qg-count"
                choices={[
                  ...COUNT_PRESETS.map((c) => ({ value: String(c), label: String(c) })),
                  { value: "custom", label: g.custom },
                ]}
              />
              {isCustom ? (
                <label className="flex flex-col gap-[6px]">
                  <span className="text-dashboard-caption text-text-secondary">
                    {g.customLabel}
                  </span>
                  <input
                    inputMode="numeric"
                    value={custom}
                    onChange={(e) => setCustom(e.target.value)}
                    onBlur={() => setCustomTouched(true)}
                    aria-invalid={customError}
                    aria-describedby="qg-count-hint"
                    className={`h-[44px] rounded-[12px] border bg-text-primary/4 px-[14px] text-dashboard-body text-text-primary ${customError ? "border-accent-coral-pulse" : "border-accent-electric-sky/14"} ${FOCUS}`}
                    data-qg-custom=""
                  />
                </label>
              ) : null}
              <p
                id="qg-count-hint"
                role={customError ? "alert" : undefined}
                className={`text-dashboard-caption ${customError ? "text-accent-coral-pulse" : "text-text-secondary"}`}
                data-qg-error={customError ? "count" : undefined}
              >
                {customError ? g.countInvalid : g.countHint}
              </p>
            </>,
          )}
          {section(
            5,
            g.steps.mode,
            <ChoiceList
              legend={g.steps.mode}
              hideLegend
              value={mode}
              onValueChange={(v) => setMode(v as QuizMode)}
              itemAttribute="data-qg-mode"
              choices={[
                {
                  value: "practice",
                  label: copy.mode.practice,
                  description: copy.mode.practiceBody,
                },
                { value: "exam", label: copy.mode.exam, description: copy.mode.examBody },
              ]}
            />,
          )}
          <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
        </form>
        <aside
          aria-labelledby="qg-summary"
          className={`flex flex-col gap-[14px] p-[20px] xl:sticky xl:top-[20px] xl:w-[320px] xl:shrink-0 ${PANEL}`}
          data-qg-summary=""
        >
          <h2 id="qg-summary" className="text-dashboard-card-title text-text-primary">
            {g.summary}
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
          {enabled ? (
            <Button onClick={generate} data-qg-generate="">
              <Icon name="sparkles" size={16} />
              {g.generate}
            </Button>
          ) : (
            <Button {...unavailable(copy.unavailableAction)} className={UNAVAILABLE_PRIMARY}>
              {g.generate}
            </Button>
          )}
          <Button variant="secondary" onClick={onBack}>
            {g.previous}
          </Button>
        </aside>
      </div>
    </div>
  );
}

export function QuizGeneratorPage({
  sources,
  copy,
  links,
  enabled,
}: {
  sources: readonly GeneratorSource[];
  copy: QuestionBankCopy;
  links: GeneratorLinks;
  enabled: boolean;
}) {
  const router = useGuardedRouter();
  const sample = links.sample;
  return (
    <QuizGeneratorForm
      sources={sources}
      copy={copy}
      enabled={enabled}
      onBack={() => router.push(links.back)}
      onOpenSample={
        sample
          ? () => router.push({ pathname: sample, query: { id: "qs-bst", mode: "practice" } })
          : null
      }
    />
  );
}
