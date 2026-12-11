"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";

import { Link } from "@/i18n/navigation";
import { useLearningPreferences } from "@/shared/preferences/learning-preferences";
import type { ROUTES } from "@/i18n/routes";
import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";
import { Menu, MenuItem } from "@/shared/ui/Menu";
import { ProgressBar } from "@/shared/ui/ProgressBar";
import { Sheet } from "@/shared/ui/Sheet";

import {
  DEFAULT_TUTOR_SETTINGS,
  STEP_MS,
  TREE_NODES,
  TUTOR_AVATARS,
  TUTOR_LANGUAGES,
  TUTOR_LEVELS,
  TUTOR_METHODS,
  frameOf,
  nextSpeed,
  type BoardFrame,
  type BoardNodeValue,
  type BoardView,
  type ChatEntry,
  type NodeState,
  type QuizQuestion,
  type TutorLesson,
  type TutorSettings,
  type TutorSpeed,
} from "../model/tutor";
import { CHIP, DEMO_CHIP, FOCUS, OPTION, PANEL, ROUND, fill, type TutorCopy } from "./ui";

export type TutorBackPath = (typeof ROUTES)["dev.lectureDetailsFixture"];

/** Initial demo state, selected by the fixture page (`?state=`). */
export type TutorDemoState = "setup" | "workspace" | "sample" | "loading" | "error" | "completed";

type Props = {
  copy: TutorCopy;
  lesson: TutorLesson;
  quiz: QuizQuestion[];
  backPath: TutorBackPath;
  libraryPath: (typeof ROUTES)["dev.lecturesFixture"];
  initial?: TutorDemoState;
  /** Figma's sample exchange; shown only for `initial="sample"`, labelled as a fixture. */
  sample?: { question: string; answer: string };
};

let entrySeq = 0;
const nextId = () => `e${++entrySeq}`;

function initialEntries(initial: TutorDemoState, sample: Props["sample"]): ChatEntry[] {
  if (initial === "sample" && sample) {
    return [
      { id: nextId(), kind: "user", text: sample.question },
      { id: nextId(), kind: "sample", text: sample.answer },
    ];
  }
  if (initial === "error" && sample) {
    return [
      { id: nextId(), kind: "user", text: sample.question },
      { id: nextId(), kind: "error", question: sample.question },
    ];
  }
  return [];
}

export function TutorExperience({
  copy,
  lesson,
  quiz,
  backPath,
  libraryPath,
  initial = "setup",
  sample,
}: Props) {
  const [stage, setStage] = useState<"setup" | "workspace">(
    initial === "setup" ? "setup" : "workspace",
  );
  // Defaults come from Settings → Study preferences (stored on this device); a choice made here
  // applies to this session only.
  const [stored] = useLearningPreferences();
  const [chosen, setSettings] = useState<TutorSettings | null>(null);
  const settings: TutorSettings = chosen ?? {
    ...DEFAULT_TUTOR_SETTINGS,
    avatar: stored.avatar,
    level: stored.level,
    method: stored.style,
    language: stored.explanationLanguage === "en" ? "en" : DEFAULT_TUTOR_SETTINGS.language,
  };
  const total = lesson.steps.length;

  const [view, setView] = useState<BoardView>({
    kind: "step",
    index: initial === "completed" ? total - 1 : 0,
  });
  const [started, setStarted] = useState(initial === "completed");
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState(initial === "completed");
  const [visited, setVisited] = useState<number>(initial === "completed" ? total : 0);
  const [speed, setSpeed] = useState<TutorSpeed>(1);
  const [captions, setCaptions] = useState(true);
  const [replayKey, setReplayKey] = useState(0);

  const [entries, setEntries] = useState<ChatEntry[]>(() => initialEntries(initial, sample));
  const [completionOpen, setCompletionOpen] = useState(initial === "completed");
  const [quizOpen, setQuizOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const stepIndex = view.kind === "step" ? view.index : -1;

  // Auto-advance while playing; reaching the end of the last step completes the session.
  useEffect(() => {
    if (!playing || view.kind !== "step") return;
    const id = window.setTimeout(() => {
      if (view.index + 1 < total) {
        setView({ kind: "step", index: view.index + 1 });
        setVisited((v) => Math.max(v, view.index + 2));
      } else {
        setPlaying(false);
        setDone(true);
        setCompletionOpen(true);
      }
    }, STEP_MS / speed);
    return () => window.clearTimeout(id);
  }, [playing, view, speed, total, replayKey]);

  const goStep = (index: number) => {
    const clamped = Math.min(Math.max(index, 0), total - 1);
    setStarted(true);
    setView({ kind: "step", index: clamped });
    setVisited((v) => Math.max(v, clamped + 1));
  };

  const play = () => {
    setStarted(true);
    setDone(false);
    if (view.kind !== "step") setView({ kind: "step", index: Math.max(stepIndex, 0) });
    setVisited((v) => Math.max(v, Math.max(stepIndex, 0) + 1));
    setPlaying(true);
  };

  const replayAll = () => {
    setCompletionOpen(false);
    setDone(false);
    setView({ kind: "step", index: 0 });
    setStarted(true);
    setPlaying(true);
  };

  const replayStep = () => {
    setStarted(true);
    setReplayKey((k) => k + 1);
  };

  const showVariant = (kind: "simpler" | "example") => {
    setStarted(true);
    setPlaying(false);
    setView({ kind });
    setSheetOpen(false);
  };

  const ask = (question: string) => {
    const text = question.trim();
    if (!text) return;
    // No AI service exists: record the question and show the designed error — never an answer.
    setEntries((list) => [
      ...list,
      { id: nextId(), kind: "user", text },
      { id: nextId(), kind: "error", question: text },
    ]);
  };

  const retry = (entryId: string) => {
    // Retrying cannot succeed without a service; re-render the same honest error.
    setEntries((list) => list.map((e) => (e.id === entryId ? { ...e, id: nextId() } : e)));
  };

  const status: keyof TutorCopy["header"]["status"] = done
    ? "done"
    : playing
      ? "active"
      : started
        ? "paused"
        : "ready";

  if (stage === "setup") {
    return (
      <div className="flex flex-col gap-[20px]" data-tutor-page="setup">
        <TutorHeader
          copy={copy}
          lesson={lesson}
          backPath={backPath}
          libraryPath={libraryPath}
          status="ready"
        />
        <TutorSetup
          copy={copy}
          value={settings}
          onChange={setSettings}
          onStart={() => {
            setStage("workspace");
          }}
        />
      </div>
    );
  }

  const frame = frameOf(lesson, view) ?? lesson.steps[0];
  const panel = (
    <AskPanel
      copy={copy}
      lesson={lesson}
      entries={entries}
      loading={initial === "loading"}
      inputRef={inputRef}
      onAsk={ask}
      onRetry={retry}
      onQuick={(action) => {
        if (action === "again" || action === "repeat") replayStep();
        else if (action === "simpler") showVariant("simpler");
        else if (action === "example") showVariant("example");
        else if (action === "steps") {
          goStep(0);
          setSheetOpen(false);
        } else {
          setSheetOpen(false);
          setQuizOpen(true);
        }
      }}
    />
  );

  return (
    <div className="flex flex-col gap-[20px]" data-tutor-page="workspace">
      <TutorHeader
        copy={copy}
        lesson={lesson}
        backPath={backPath}
        libraryPath={libraryPath}
        status={status}
        onSettings={() => {
          setPlaying(false);
          setStage("setup");
        }}
      />

      <div className="grid min-w-0 gap-[20px] xl:grid-cols-[240px_minmax(0,1fr)_360px]">
        <AvatarPanel
          copy={copy}
          settings={settings}
          status={status}
          started={started}
          step={stepIndex}
          total={total}
        />

        <div className="flex min-w-0 flex-col gap-[16px]">
          <Whiteboard
            copy={copy}
            frame={frame}
            view={view}
            captions={captions}
            replayKey={replayKey}
          />
          <PlayerControls
            copy={copy}
            playing={playing}
            speed={speed}
            captions={captions}
            step={stepIndex}
            total={total}
            onPlay={play}
            onPause={() => setPlaying(false)}
            onPrev={() => goStep(stepIndex <= 0 ? 0 : stepIndex - 1)}
            onNext={() => goStep(stepIndex + 1)}
            onReplay={replayStep}
            onSpeed={() => setSpeed((s) => nextSpeed(s))}
            onCaptions={() => setCaptions((c) => !c)}
          />
          <div className="xl:hidden">
            <Button className="w-full" onClick={() => setSheetOpen(true)} data-tutor-open-panel="">
              <Icon name="message" size={20} />
              {copy.panel.open}
            </Button>
          </div>
        </div>

        <aside
          aria-label={copy.panel.title}
          className={`hidden min-w-0 xl:flex ${PANEL} flex-col p-[20px]`}
        >
          {panel}
        </aside>
      </div>

      <Sheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title={copy.panel.title}
        description={copy.panel.subtitle}
        closeLabel={copy.panel.collapse}
      >
        {panel}
      </Sheet>

      <QuizDialog copy={copy} quiz={quiz} open={quizOpen} onOpenChange={setQuizOpen} />

      <Dialog
        open={completionOpen}
        onOpenChange={setCompletionOpen}
        title={copy.completion.title}
        description={copy.completion.body}
        icon="check"
        width={480}
        closeLabel={copy.quiz.close}
        actions={
          <div className="flex w-full flex-col gap-[10px] rail:flex-row">
            <Button
              className="flex-1"
              onClick={() => {
                setCompletionOpen(false);
                setQuizOpen(true);
              }}
              data-tutor-completion-quiz=""
            >
              {copy.completion.quiz}
            </Button>
            <Button
              variant="secondary"
              className="flex-1"
              onClick={replayAll}
              data-tutor-completion-replay=""
            >
              {copy.completion.replay}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-[10px]" data-tutor-completion="">
          <p className="text-dashboard-caption text-text-muted-readable">
            {copy.completion.summaryLabel}
          </p>
          <ul className="flex flex-col gap-[8px]">
            {[
              ...lesson.summary,
              fill(copy.completion.reviewed, { done: Math.min(visited, total), total }),
            ].map((row) => (
              <li
                key={row}
                className="flex items-start gap-[10px] text-dashboard-body text-text-primary"
              >
                <Icon
                  name="check"
                  size={18}
                  className="mt-[3px] shrink-0 text-accent-success-green"
                />
                <span>{row}</span>
              </li>
            ))}
          </ul>
          <Link
            href={backPath}
            className={`self-start text-dashboard-body-medium text-accent-electric-sky underline-offset-4 hover:underline ${FOCUS}`}
          >
            {copy.completion.back}
          </Link>
        </div>
      </Dialog>
    </div>
  );
}

/* ---------------------------------------------------------------- Header */

function TutorHeader({
  copy,
  lesson,
  backPath,
  libraryPath,
  status,
  onSettings,
}: {
  copy: TutorCopy;
  lesson: TutorLesson;
  backPath: TutorBackPath;
  libraryPath: Props["libraryPath"];
  status: keyof TutorCopy["header"]["status"];
  onSettings?: () => void;
}) {
  return (
    <header className="flex flex-col gap-[14px]">
      <div className="flex flex-wrap items-center justify-between gap-[12px]">
        <Link
          href={backPath}
          className={`inline-flex items-center gap-[8px] rounded-[10px] text-dashboard-body-medium text-text-secondary hover:text-text-primary ${FOCUS}`}
          data-tutor-back=""
        >
          <Icon name="arrowLeft" size={18} className="rtl:rotate-180" />
          {copy.header.back}
        </Link>
        <nav
          aria-label={copy.header.breadcrumbLabel}
          className="text-dashboard-caption text-text-muted-readable"
        >
          <ol className="flex flex-wrap items-center gap-[6px]">
            <li>
              <Link href={libraryPath} className={`hover:text-text-primary ${FOCUS}`}>
                {copy.header.crumbLibrary}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href={backPath} className={`hover:text-text-primary ${FOCUS}`}>
                {copy.header.crumbLecture}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-text-secondary">
              {copy.header.crumbCurrent}
            </li>
          </ol>
        </nav>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-[12px]">
        <div className="flex min-w-0 flex-col gap-[6px]">
          <h1 className="text-dashboard-title-l text-text-primary">{copy.header.title}</h1>
          <p className="text-dashboard-body text-text-secondary">{copy.header.subtitle}</p>
          <div className="flex flex-wrap gap-[8px] pt-[4px]">
            <span className={CHIP}>
              <bdi dir="ltr">{lesson.course}</bdi>
            </span>
            <span className={CHIP}>
              <bdi dir="ltr">{lesson.lecture}</bdi>
            </span>
          </div>
        </div>
        <div className="flex items-center gap-[10px]">
          <span
            role="status"
            className="inline-flex h-[32px] items-center gap-[8px] rounded-full border border-text-primary/12 bg-text-primary/5 px-[12px] text-dashboard-caption text-text-secondary"
            data-tutor-status={status}
          >
            <span
              aria-hidden="true"
              className={`size-[8px] rounded-full ${
                status === "active"
                  ? "bg-accent-electric-sky motion-safe:animate-pulse"
                  : status === "done"
                    ? "bg-accent-success-green"
                    : "bg-text-secondary"
              }`}
            />
            {copy.header.status[status]}
          </span>
          {onSettings ? (
            <button
              type="button"
              className={`${ROUND} ${FOCUS}`}
              aria-label={copy.header.settings}
              onClick={onSettings}
              data-tutor-settings=""
            >
              <Icon name="settings" size={20} />
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}

/* ---------------------------------------------------------------- Setup */

function TutorSetup({
  copy,
  value,
  onChange,
  onStart,
}: {
  copy: TutorCopy;
  value: TutorSettings;
  onChange: (next: TutorSettings) => void;
  onStart: () => void;
}) {
  const name = useId();
  return (
    <section
      className={`${PANEL} flex flex-col gap-[24px] p-[20px] rail:p-[28px]`}
      aria-labelledby={`${name}-t`}
    >
      <div className="flex flex-col gap-[6px]">
        <h2 id={`${name}-t`} className="text-dashboard-title-m text-text-primary">
          {copy.setup.title}
        </h2>
        <p className="text-dashboard-body text-text-secondary">{copy.setup.subtitle}</p>
      </div>

      <fieldset className="flex min-w-0 flex-col gap-[12px]">
        <legend className="mb-[12px] text-dashboard-body-medium text-text-primary">
          {copy.setup.avatarsLabel}
        </legend>
        <div className="grid gap-[12px] rail:grid-cols-3">
          {TUTOR_AVATARS.map((a) => (
            <label
              key={a.id}
              className="flex cursor-pointer items-center gap-[14px] rounded-[18px] border border-text-primary/12 bg-text-primary/4 p-[14px] transition-colors has-checked:border-accent-electric-sky/60 has-checked:bg-accent-electric-sky/10 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-solid has-focus-visible:outline-accent-electric-sky rail:flex-col rail:text-center"
              data-tutor-avatar={a.id}
            >
              <input
                type="radio"
                name={`${name}-avatar`}
                className="sr-only"
                checked={value.avatar === a.id}
                onChange={() => onChange({ ...value, avatar: a.id })}
              />
              <Image
                src={a.image}
                alt=""
                width={96}
                height={96}
                className="size-[64px] shrink-0 rounded-full object-cover rail:size-[96px]"
              />
              <span className="flex min-w-0 flex-col gap-[4px] rail:items-center">
                <span className="text-dashboard-body-medium text-text-primary">
                  {copy.avatars[a.id].name}
                </span>
                <span className="text-dashboard-caption text-text-secondary">
                  {copy.avatars[a.id].role}
                </span>
                <span className={DEMO_CHIP}>{copy.setup.representative}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <OptionGroup
        legend={copy.setup.level}
        name={`${name}-level`}
        options={TUTOR_LEVELS.map((l) => ({ id: l, label: copy.setup.levels[l] }))}
        value={value.level}
        onChange={(level) => onChange({ ...value, level })}
      />
      <OptionGroup
        legend={copy.setup.method}
        name={`${name}-method`}
        options={TUTOR_METHODS.map((m) => ({ id: m, label: copy.setup.methods[m] }))}
        value={value.method}
        onChange={(method) => onChange({ ...value, method })}
      />
      <OptionGroup
        legend={copy.setup.language}
        name={`${name}-language`}
        options={TUTOR_LANGUAGES.map((l) => ({ id: l, label: copy.setup.languages[l], lang: l }))}
        value={value.language}
        onChange={(language) => onChange({ ...value, language })}
      />

      <div className="flex flex-col gap-[10px] rail:flex-row rail:items-center">
        <Button onClick={onStart} data-tutor-start="">
          <Icon name="play" size={20} />
          {copy.setup.start}
        </Button>
        <p className="text-dashboard-caption text-text-muted-readable">{copy.setup.sampleNote}</p>
      </div>
    </section>
  );
}

function OptionGroup<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: { id: T; label: string; lang?: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <fieldset className="flex min-w-0 flex-col">
      <legend className="mb-[10px] text-dashboard-body-medium text-text-primary">{legend}</legend>
      <div className="grid grid-cols-1 gap-[10px] min-[22rem]:grid-cols-3">
        {options.map((o) => (
          <label key={o.id} className={OPTION}>
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === o.id}
              onChange={() => onChange(o.id)}
            />
            <span lang={o.lang}>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/* ---------------------------------------------------------------- Avatar panel */

function AvatarPanel({
  copy,
  settings,
  status,
  started,
  step,
  total,
}: {
  copy: TutorCopy;
  settings: TutorSettings;
  status: keyof TutorCopy["header"]["status"];
  started: boolean;
  step: number;
  total: number;
}) {
  const avatar = TUTOR_AVATARS.find((a) => a.id === settings.avatar) ?? TUTOR_AVATARS[0];
  const state =
    status === "done"
      ? copy.avatar.completed
      : status === "active"
        ? copy.avatar.explaining
        : status === "paused"
          ? copy.avatar.paused
          : copy.avatar.idle;
  return (
    <section
      aria-label={copy.avatars[settings.avatar].name}
      className={`${PANEL} flex min-w-0 items-center gap-[14px] p-[16px] xl:flex-col xl:items-stretch xl:p-[20px] xl:text-center`}
      data-tutor-avatar-panel=""
    >
      {avatar ? (
        <Image
          src={avatar.image}
          alt=""
          width={200}
          height={200}
          className="size-[72px] shrink-0 rounded-[18px] object-cover xl:size-auto xl:w-full"
        />
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-[6px] xl:items-center">
        <p className="text-dashboard-body-medium text-text-primary">
          {copy.avatars[settings.avatar].name}
        </p>
        <p className="text-dashboard-meta text-text-muted-readable">{copy.avatar.kind}</p>
        <p className="text-dashboard-caption text-accent-electric-sky" aria-live="polite">
          {state}
        </p>
        <p className="text-dashboard-caption text-text-secondary">
          {started && step >= 0
            ? fill(copy.avatar.step, { current: step + 1, total })
            : copy.avatar.notStarted}
        </p>
        <p className="hidden text-dashboard-meta text-text-muted-readable xl:block">
          {copy.avatar.disclaimer}
        </p>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Whiteboard */

const NODE_POS: Record<BoardNodeValue, [number, number]> = {
  50: [200, 40],
  30: [110, 115],
  70: [290, 115],
  20: [60, 190],
  40: [160, 190],
  60: [240, 190],
  80: [340, 190],
};
const EDGES: [BoardNodeValue, BoardNodeValue][] = [
  [50, 30],
  [50, 70],
  [30, 20],
  [30, 40],
  [70, 60],
  [70, 80],
];
const NODE_CLASS: Record<NodeState, { circle: string; text: string }> = {
  default: {
    circle: "fill-surface-ink stroke-accent-electric-sky/35",
    text: "fill-text-secondary",
  },
  active: {
    circle: "fill-accent-electric-sky/20 stroke-accent-electric-sky",
    text: "fill-text-primary",
  },
  visited: {
    circle: "fill-accent-cobalt-edge/25 stroke-accent-cobalt-edge",
    text: "fill-text-primary",
  },
  found: {
    circle: "fill-accent-success-green/20 stroke-accent-success-green",
    text: "fill-text-primary",
  },
};

function Whiteboard({
  copy,
  frame,
  view,
  captions,
  replayKey,
}: {
  copy: TutorCopy;
  frame: BoardFrame | undefined;
  view: BoardView;
  captions: boolean;
  replayKey: number;
}) {
  if (!frame) return null;
  const chip =
    view.kind === "simpler"
      ? copy.board.simplerChip
      : view.kind === "example"
        ? copy.board.exampleChip
        : null;
  return (
    <section
      aria-label={copy.board.label}
      className={`${PANEL} flex min-w-0 flex-col gap-[14px] p-[16px] rail:p-[24px]`}
      data-tutor-board={view.kind === "step" ? view.index + 1 : view.kind}
    >
      <div className="flex flex-wrap items-center gap-[10px]">
        <h2 className="text-dashboard-title-m text-text-primary" dir="auto">
          {frame.title}
        </h2>
        {chip ? <span className={DEMO_CHIP}>{chip}</span> : null}
      </div>
      <div
        key={replayKey}
        className="rounded-[16px] border border-text-primary/8 bg-surface-void-black/40 p-[8px] transition-opacity duration-base starting:opacity-0"
      >
        <svg
          viewBox="0 0 400 230"
          className="h-auto w-full max-w-[560px] mx-auto"
          role="img"
          aria-label={frame.title}
          direction="ltr"
        >
          {EDGES.map(([a, b]) => {
            const [x1, y1] = NODE_POS[a];
            const [x2, y2] = NODE_POS[b];
            return (
              <line
                key={`${a}-${b}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                className="stroke-text-primary/20"
                strokeWidth={2}
              />
            );
          })}
          {TREE_NODES.map((n) => {
            const [x, y] = NODE_POS[n];
            const s = NODE_CLASS[frame.nodes[n] ?? "default"];
            return (
              <g key={n} data-node={n} data-state={frame.nodes[n] ?? "default"}>
                <circle cx={x} cy={y} r={22} className={s.circle} strokeWidth={2} />
                <text
                  x={x}
                  y={y + 6}
                  textAnchor="middle"
                  className={`${s.text} text-[16px] font-semibold`}
                >
                  {n}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {frame.labels.length > 0 ? (
        <ul className="flex flex-wrap gap-[8px]" aria-label={copy.board.label}>
          {frame.labels.map((l) => (
            <li key={l} className={CHIP} dir="auto">
              {l}
            </li>
          ))}
        </ul>
      ) : null}
      {captions ? (
        <p className="text-dashboard-body text-text-primary" dir="auto" data-tutor-caption="">
          {frame.text}
        </p>
      ) : null}
    </section>
  );
}

/* ---------------------------------------------------------------- Controls */

function PlayerControls({
  copy,
  playing,
  speed,
  captions,
  step,
  total,
  onPlay,
  onPause,
  onPrev,
  onNext,
  onReplay,
  onSpeed,
  onCaptions,
}: {
  copy: TutorCopy;
  playing: boolean;
  speed: TutorSpeed;
  captions: boolean;
  step: number;
  total: number;
  onPlay: () => void;
  onPause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReplay: () => void;
  onSpeed: () => void;
  onCaptions: () => void;
}) {
  const progress = step < 0 ? 0 : ((step + 1) / total) * 100;
  return (
    <div
      role="group"
      aria-label={copy.controls.label}
      className={`${PANEL} flex min-w-0 flex-col gap-[14px] p-[14px] rail:p-[18px]`}
    >
      <ProgressBar value={progress} aria-label={copy.controls.label} />
      <div className="flex flex-wrap items-center justify-between gap-[10px]">
        <div className="flex items-center gap-[8px]">
          <button
            type="button"
            className={`${ROUND} ${FOCUS} aria-pressed:border-accent-electric-sky/60 aria-pressed:text-accent-electric-sky`}
            aria-pressed={captions}
            aria-label={copy.controls.captions}
            onClick={onCaptions}
            data-tutor-captions=""
          >
            <Icon name="fileText" size={18} />
          </button>
          <button
            type="button"
            className={`${ROUND} ${FOCUS} cursor-not-allowed opacity-50`}
            aria-disabled="true"
            aria-label={`${copy.controls.volume} — ${copy.controls.volumeUnavailable}`}
            data-tutor-volume=""
          >
            <Icon name="mic" size={18} />
          </button>
          <button
            type="button"
            className={`${ROUND} ${FOCUS} w-auto px-[12px] text-dashboard-button`}
            aria-label={`${copy.controls.speed}: ${speed}×`}
            onClick={onSpeed}
            data-tutor-speed={speed}
          >
            <bdi dir="ltr">{speed}×</bdi>
          </button>
        </div>
        <div className="flex items-center gap-[8px]" dir="ltr">
          <button
            type="button"
            className={`${ROUND} ${FOCUS}`}
            aria-label={copy.controls.previous}
            onClick={onPrev}
            disabled={step <= 0}
            data-tutor-prev=""
          >
            <Icon name="arrowLeft" size={18} />
          </button>
          <button
            type="button"
            className={`inline-flex size-[52px] items-center justify-center rounded-full bg-accent-electric-sky text-on-accent ${FOCUS}`}
            aria-label={playing ? copy.controls.pause : copy.controls.play}
            onClick={playing ? onPause : onPlay}
            data-tutor-play={playing ? "pause" : "play"}
          >
            {playing ? (
              <span aria-hidden="true" className="flex gap-[4px]">
                <span className="h-[16px] w-[4px] rounded-full bg-current" />
                <span className="h-[16px] w-[4px] rounded-full bg-current" />
              </span>
            ) : (
              <Icon name="play" size={22} />
            )}
          </button>
          <button
            type="button"
            className={`${ROUND} ${FOCUS}`}
            aria-label={copy.controls.next}
            onClick={onNext}
            disabled={step >= total - 1}
            data-tutor-next=""
          >
            <Icon name="arrowLeft" size={18} className="rotate-180" />
          </button>
          <button
            type="button"
            className={`${ROUND} ${FOCUS}`}
            aria-label={copy.controls.replay}
            onClick={onReplay}
            data-tutor-replay=""
          >
            <Icon name="clock" size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Ask panel */

type QuickAction = "again" | "simpler" | "quiz" | "example" | "steps" | "repeat";

function AskPanel({
  copy,
  lesson,
  entries,
  loading,
  inputRef,
  onAsk,
  onRetry,
  onQuick,
}: {
  copy: TutorCopy;
  lesson: TutorLesson;
  entries: ChatEntry[];
  loading: boolean;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  onAsk: (q: string) => void;
  onRetry: (id: string) => void;
  onQuick: (a: QuickAction) => void;
}) {
  const [draft, setDraft] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const id = useId();
  const welcome = fill(copy.panel.welcome, { lecture: lesson.topic });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onAsk(draft);
    setDraft("");
  };

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-[16px]" data-tutor-panel="">
      <div className="hidden flex-col gap-[4px] xl:flex">
        <h2 className="text-dashboard-title-m text-text-primary">{copy.panel.title}</h2>
        <p className="text-dashboard-caption text-text-secondary">{copy.panel.subtitle}</p>
      </div>

      <div className="flex flex-wrap gap-[8px]">
        {(["again", "simpler", "quiz", "example"] as const).map((a) => (
          <button
            key={a}
            type="button"
            className={`inline-flex h-[36px] items-center rounded-full border border-accent-electric-sky/25 bg-accent-electric-sky/8 px-[14px] text-dashboard-caption text-text-primary hover:bg-accent-electric-sky/15 ${FOCUS}`}
            onClick={() => onQuick(a)}
            data-tutor-quick={a}
          >
            {copy.panel.quick[a]}
          </button>
        ))}
        <Menu
          label={copy.panel.menuTitle}
          open={menuOpen}
          onOpenChange={setMenuOpen}
          trigger={(props) => (
            <button
              type="button"
              {...props}
              className={`inline-flex size-[36px] items-center justify-center rounded-full border border-text-primary/12 bg-text-primary/5 text-text-secondary ${FOCUS}`}
              aria-label={copy.panel.menuOpen}
              data-tutor-menu=""
            >
              <Icon name="more" size={18} />
            </button>
          )}
        >
          {(["simpler", "example", "steps", "repeat"] as const).map((a) => (
            <MenuItem key={a} onSelect={() => onQuick(a)}>
              {copy.panel.menu[a]}
            </MenuItem>
          ))}
        </Menu>
      </div>

      <ol
        aria-label={copy.panel.messagesLabel}
        className="flex min-h-0 flex-1 flex-col gap-[12px] overflow-y-auto"
        data-tutor-messages=""
      >
        <li>
          <TutorBubble copy={copy} label={copy.panel.welcomeLabel}>
            <p>{welcome}</p>
            <p className="text-dashboard-meta text-text-muted-readable">
              {copy.panel.source} <bdi dir="ltr">{lesson.source}</bdi>
            </p>
            <div className="flex flex-wrap gap-[12px] pt-[2px]">
              <button
                type="button"
                className={`text-dashboard-caption text-accent-electric-sky ${FOCUS}`}
                onClick={() => {
                  void navigator.clipboard?.writeText(welcome).then(
                    () => setCopied(true),
                    () => undefined,
                  );
                }}
              >
                {copied ? copy.panel.copied : copy.panel.copy}
              </button>
              <button
                type="button"
                className={`text-dashboard-caption text-accent-electric-sky ${FOCUS}`}
                onClick={() => inputRef.current?.focus()}
              >
                {copy.panel.followUp}
              </button>
            </div>
          </TutorBubble>
        </li>

        {entries.length === 0 ? (
          <li className="flex flex-col gap-[8px]" data-tutor-suggestions="">
            <p className="text-dashboard-caption text-text-muted-readable">
              {copy.panel.suggestionsTitle}
            </p>
            {lesson.suggestions.map((s) => (
              <button
                key={s}
                type="button"
                dir="auto"
                className={`rounded-[14px] border border-text-primary/12 bg-text-primary/4 px-[14px] py-[10px] text-start text-dashboard-caption text-text-primary hover:bg-text-primary/8 ${FOCUS}`}
                onClick={() => onAsk(s)}
              >
                {s}
              </button>
            ))}
          </li>
        ) : null}

        {entries.map((e) => (
          <li key={e.id} data-tutor-entry={e.kind}>
            {e.kind === "user" ? (
              <p
                dir="auto"
                className="ms-auto max-w-[85%] rounded-[16px] bg-accent-electric-sky/15 px-[14px] py-[10px] text-dashboard-body text-text-primary"
              >
                {e.text}
              </p>
            ) : e.kind === "sample" ? (
              <TutorBubble copy={copy} label={copy.panel.sampleLabel}>
                <p dir="auto">{e.text}</p>
              </TutorBubble>
            ) : (
              <div
                role="alert"
                className="flex flex-col gap-[8px] rounded-[16px] border border-accent-coral-pulse/35 bg-accent-coral-pulse/8 p-[14px]"
              >
                <p className="flex items-center gap-[8px] text-dashboard-body-medium text-text-primary">
                  <Icon name="alert" size={18} className="text-accent-coral-pulse" />
                  {copy.panel.errorTitle}
                </p>
                <p className="text-dashboard-caption text-text-secondary">{copy.panel.errorBody}</p>
                <Button
                  variant="secondary"
                  className="self-start"
                  onClick={() => onRetry(e.id)}
                  data-tutor-retry=""
                >
                  {copy.panel.retry}
                </Button>
              </div>
            )}
          </li>
        ))}

        {loading ? (
          <li
            role="status"
            className="flex items-center gap-[8px] text-dashboard-caption text-text-secondary"
            data-tutor-typing=""
          >
            <span aria-hidden="true" className="flex gap-[4px]">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="size-[6px] rounded-full bg-accent-electric-sky motion-safe:animate-pulse"
                  style={{ animationDelay: `${i * 150}ms` }}
                />
              ))}
            </span>
            {copy.panel.typing}
          </li>
        ) : null}
      </ol>

      <form onSubmit={submit} className="flex items-end gap-[8px]" data-tutor-form="">
        <label htmlFor={`${id}-q`} className="sr-only">
          {copy.panel.inputLabel}
        </label>
        <textarea
          id={`${id}-q`}
          ref={inputRef}
          rows={1}
          value={draft}
          dir="auto"
          placeholder={copy.panel.placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          className={`min-h-[44px] min-w-0 flex-1 resize-none rounded-[14px] border border-text-primary/12 bg-text-primary/5 px-[14px] py-[10px] text-dashboard-body text-text-primary placeholder:text-text-muted-readable ${FOCUS}`}
          data-tutor-input=""
        />
        <button
          type="submit"
          disabled={draft.trim() === ""}
          className={`inline-flex size-[44px] shrink-0 items-center justify-center rounded-full bg-accent-electric-sky text-on-accent disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`}
          aria-label={copy.panel.send}
          data-tutor-send=""
        >
          <Icon name="arrowLeft" size={20} className="ltr:rotate-180" />
        </button>
      </form>
    </div>
  );
}

function TutorBubble({
  copy,
  label,
  children,
}: {
  copy: TutorCopy;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex max-w-[92%] flex-col gap-[8px] rounded-[16px] border border-text-primary/10 bg-text-primary/5 p-[14px] text-dashboard-body text-text-primary">
      <p className="flex flex-wrap items-center gap-[8px] text-dashboard-caption text-accent-electric-sky">
        <Icon name="sparkles" size={16} />
        {copy.panel.tutorName}
        <span className={DEMO_CHIP}>{label}</span>
      </p>
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------- Quiz */

function QuizDialog({
  copy,
  quiz,
  open,
  onOpenChange,
}: {
  copy: TutorCopy;
  quiz: QuizQuestion[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const name = useId();
  const q = quiz[index];

  const reset = () => {
    setIndex(0);
    setChoice(null);
    setConfirmed(false);
    setScore(0);
    setFinished(false);
  };
  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next) reset();
  };

  const last = index + 1 >= quiz.length;
  const actions = finished ? (
    <Button className="w-full" onClick={() => close(false)}>
      {copy.quiz.close}
    </Button>
  ) : !confirmed ? (
    <Button
      className="w-full"
      disabled={choice === null}
      onClick={() => {
        setConfirmed(true);
        if (q && choice === q.correct) setScore((s) => s + 1);
      }}
      data-tutor-quiz-confirm=""
    >
      {copy.quiz.confirm}
    </Button>
  ) : (
    <Button
      className="w-full"
      onClick={() => {
        if (last) setFinished(true);
        else {
          setIndex((i) => i + 1);
          setChoice(null);
          setConfirmed(false);
        }
      }}
      data-tutor-quiz-next=""
    >
      {last ? copy.quiz.finish : copy.quiz.next}
    </Button>
  );

  return (
    <Dialog
      open={open}
      onOpenChange={close}
      title={copy.quiz.title}
      description={fill(copy.quiz.counter, {
        current: Math.min(index + 1, quiz.length),
        total: quiz.length,
      })}
      icon="help"
      width={520}
      closeLabel={copy.quiz.close}
      actions={actions}
    >
      {finished ? (
        <p className="text-dashboard-body text-text-primary" data-tutor-quiz-result="">
          {fill(copy.quiz.result, { correct: score, total: quiz.length })}
        </p>
      ) : q ? (
        <fieldset className="flex min-w-0 flex-col gap-[10px]" data-tutor-quiz="">
          <legend className="mb-[10px] text-dashboard-body-medium text-text-primary" dir="ltr">
            {q.prompt}
          </legend>
          {q.options.map((o) => {
            const tone = confirmed
              ? o.id === q.correct
                ? "border-accent-success-green/60 bg-accent-success-green/10"
                : o.id === choice
                  ? "border-accent-coral-pulse/60 bg-accent-coral-pulse/10"
                  : ""
              : "";
            return (
              <label key={o.id} className={`${OPTION} justify-start gap-[10px] ${tone}`} dir="ltr">
                <input
                  type="radio"
                  name={`${name}-q`}
                  className="sr-only"
                  checked={choice === o.id}
                  disabled={confirmed}
                  onChange={() => setChoice(o.id)}
                />
                <span className="text-dashboard-body-medium">{o.id}</span>
                <span>{o.label}</span>
              </label>
            );
          })}
          {confirmed ? (
            <div
              role="status"
              className="flex flex-col gap-[4px] pt-[4px]"
              data-tutor-quiz-feedback={choice === q.correct ? "correct" : "incorrect"}
            >
              <p
                className={`text-dashboard-body-medium ${choice === q.correct ? "text-accent-success-green" : "text-accent-coral-pulse"}`}
              >
                {choice === q.correct ? copy.quiz.correct : copy.quiz.incorrect}
              </p>
              <p className="text-dashboard-caption text-text-secondary" dir="auto">
                {q.explanation}
              </p>
            </div>
          ) : null}
        </fieldset>
      ) : null}
    </Dialog>
  );
}

/* ---------------------------------------------------------------- Unavailable */

export function TutorUnavailable({ copy }: { copy: TutorCopy }) {
  return (
    <section
      className={`${PANEL} flex flex-col items-center gap-[10px] p-[28px] text-center`}
      data-tutor-page="unavailable"
    >
      <Icon name="sparkles" size={28} className="text-accent-electric-sky" />
      <h1 className="text-dashboard-title-m text-text-primary">{copy.header.title}</h1>
      <p className="max-w-[460px] text-dashboard-body text-text-secondary">{copy.unavailable}</p>
    </section>
  );
}
