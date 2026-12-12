"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import type { AppMessages } from "@/i18n/messages";
import { Link } from "@/i18n/navigation";
import type { ROUTES } from "@/i18n/routes";
import { Button } from "@/shared/ui/Button";
import { Icon } from "@/shared/ui/Icon";
import { Dialog } from "@/shared/ui/Dialog";
import { Menu, MenuItemRadio, MenuRadioGroup } from "@/shared/ui/Menu";
import { Sheet } from "@/shared/ui/Sheet";
import { Tab, TabList, TabPanel, Tabs } from "@/shared/ui/Tabs";

import {
  formatTimestamp,
  HIGHLIGHT_CATEGORIES,
  type HighlightCategory,
  type LectureDetail,
  type QuizOptionId,
} from "../model/detail";
import { SlideArt } from "./SlideArt";
import { UNAVAILABLE_ACTION, unavailableProps } from "./unavailable-action";

/*
 * Lecture Details workspace (Phase 11, Batch 01; Figma page 05). Client Component: player
 * position, tab selection, quiz answer, selected note and slide are local UI state.
 *
 * - Audio Player Card (`2277:2` / Mobile `2277:143`): no lecture audio source exists, so Play
 *   and the player menu render unavailable. The position slider, ±10 and transcript timestamps
 *   move a local position. Speed Menu (`2308:8753`): 1× / 1.25× / 1.5× / 2× (local preference).
 * - Dev demo only (`demoAudio`): the tester may pick an audio file on their own device; it plays
 *   from an object URL (never uploaded, nothing bundled) and drives Play, position and speed.
 * - Slides (`2297:3957`): illustrative BST artwork (`SlideArt`), thumbnails and Expanded View.
 * - Tool tabs: shared `Tabs` — "default" from 45rem, "compact" 3 × 2 grid on Mobile.
 * - AI Assistant: side panel from 80rem; a FAB + bottom Sheet below. No assistant backend:
 *   suggestions, input and send render unavailable.
 * - Every action whose backend does not exist (save, delete, copy, regenerate, download,
 *   favourite, ask) uses the unavailable look with `aria-disabled` (D-P10-4 precedent).
 */

export type LectureDetailCopy = AppMessages["lectureDetail"];

const TOOLS = ["transcript", "summary", "highlights", "questions", "notes", "slides"] as const;
type Tool = (typeof TOOLS)[number];
const TOOL_ICON = {
  transcript: "fileText",
  summary: "sparkles",
  highlights: "lightbulb",
  questions: "help",
  notes: "note",
  slides: "slides",
} as const;

export const CATEGORY_CLASSES: Record<
  HighlightCategory,
  { text: string; chip: string; dot: string }
> = {
  definition: {
    text: "text-accent-electric-sky",
    chip: "border-accent-electric-sky/26 bg-accent-electric-sky/12 text-accent-electric-sky",
    dot: "bg-accent-electric-sky",
  },
  concept: {
    text: "text-accent-success-green",
    chip: "border-accent-success-green/26 bg-accent-success-green/12 light:bg-transparent text-accent-success-green",
    dot: "bg-accent-success-green",
  },
  review: {
    text: "text-accent-coral-pulse",
    chip: "border-accent-coral-pulse/26 bg-accent-coral-pulse/12 light:bg-transparent text-accent-coral-pulse",
    dot: "bg-accent-coral-pulse",
  },
  example: {
    text: "text-accent-info-blue",
    chip: "border-accent-info-blue/26 bg-accent-info-blue/12 light:bg-transparent text-accent-info-blue",
    dot: "bg-accent-info-blue",
  },
};

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";
const ICON_BUTTON = `inline-flex shrink-0 items-center justify-center rounded-[12px] border border-accent-electric-sky/14 bg-text-primary/4 text-text-secondary ${FOCUS}`;
const UNAVAILABLE_ICON = "cursor-not-allowed text-text-muted";
const PANEL =
  "flex min-w-0 flex-col gap-md rounded-lg border border-accent-electric-sky/12 bg-surface-obsidian/88 p-[16px] rail:p-lg";

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? m));
}

const MOBILE_QUERY = "(max-width: 44.999rem)";
function useIsMobile(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(MOBILE_QUERY);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(MOBILE_QUERY).matches,
    () => false,
  );
}

function Unavailable({
  label,
  copy,
  icon,
  className = "",
}: {
  label: string;
  copy: LectureDetailCopy;
  icon?: Parameters<typeof Icon>[0]["name"];
  className?: string;
}) {
  return (
    <button
      type="button"
      {...unavailableProps(copy)}
      className={`inline-flex h-[40px] shrink-0 items-center justify-center gap-[6px] rounded-[12px] border border-accent-electric-sky/20 px-[14px] text-dashboard-caption text-text-muted ${UNAVAILABLE_ICON} ${FOCUS} ${className}`}
    >
      {icon ? <Icon name={icon} size={16} /> : null}
      {label}
    </button>
  );
}

function TimeChip({
  seconds,
  onSeek,
  label,
}: {
  seconds: number;
  onSeek?: (s: number) => void;
  label?: string;
}) {
  const time = formatTimestamp(seconds);
  const cls =
    "inline-flex shrink-0 items-center gap-[4px] rounded-sm border border-accent-electric-sky/22 bg-accent-electric-sky/10 px-[8px] py-[2px] text-dashboard-meta text-accent-electric-sky";
  if (!onSeek)
    return (
      <span dir="ltr" className={cls}>
        <Icon name="clock" size={12} />
        {time}
      </span>
    );
  return (
    <button
      type="button"
      dir="ltr"
      onClick={() => onSeek(seconds)}
      aria-label={label ? `${label} ${time}` : time}
      className={`${cls} ${FOCUS}`}
      data-seek={seconds}
    >
      <Icon name="play" size={12} />
      {time}
    </button>
  );
}

function CategoryBadge({
  category,
  copy,
}: {
  category: HighlightCategory;
  copy: LectureDetailCopy;
}) {
  return (
    <span
      className={`inline-flex items-center gap-[6px] rounded-sm border px-[8px] py-[2px] text-dashboard-caption ${CATEGORY_CLASSES[category].chip}`}
    >
      <span aria-hidden className={`size-[6px] rounded-full ${CATEGORY_CLASSES[category].dot}`} />
      {copy.categories[category]}
    </span>
  );
}

function PanelHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-[12px] xl:flex-row xl:items-start xl:justify-between">
      <div className="flex flex-col gap-[4px]">
        <h2 className="text-dashboard-title-m text-text-primary">{title}</h2>
        <p className="text-dashboard-body text-text-secondary">{subtitle}</p>
      </div>
      {actions ? <div className="flex flex-wrap gap-[8px]">{actions}</div> : null}
    </div>
  );
}

/* ----------------------------------------------------------------------------------------- */

const SPEEDS = ["1", "1.25", "1.5", "2"] as const;

/** Dev demo only: play an audio file chosen on this device (object URL, never uploaded). */
function useLocalAudio(position: number, rate: number, onSeek: (s: number) => void) {
  const ref = useRef<HTMLAudioElement>(null);
  const [file, setFile] = useState<{ url: string; name: string } | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => (file ? URL.revokeObjectURL(file.url) : undefined), [file]);
  useEffect(() => {
    if (ref.current) ref.current.playbackRate = rate;
  }, [rate, file]);
  useEffect(() => {
    const el = ref.current;
    if (el && Math.abs(el.currentTime - position) > 1.5) el.currentTime = position;
  }, [position]);
  const element = file ? (
    <audio
      ref={ref}
      src={file.url}
      preload="metadata"
      onTimeUpdate={(e) => onSeek(Math.floor(e.currentTarget.currentTime))}
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
      onEnded={() => setPlaying(false)}
      data-demo-audio=""
    />
  ) : null;
  return {
    file,
    playing,
    element,
    choose: (f: File) => {
      setPlaying(false);
      setFile({ url: URL.createObjectURL(f), name: f.name });
    },
    toggle: () => {
      const el = ref.current;
      if (!el) return;
      if (el.paused) void el.play().catch(() => setPlaying(false));
      else el.pause();
    },
  };
}

function AudioPlayer({
  lecture,
  position,
  onSeek,
  copy,
  demoAudio,
}: {
  lecture: LectureDetail;
  position: number;
  onSeek: (s: number) => void;
  copy: LectureDetailCopy;
  demoAudio: boolean;
}) {
  const p = copy.player;
  const total = lecture.durationSeconds;
  const pct = total > 0 ? (position / total) * 100 : 0;
  const [rate, setRate] = useState<(typeof SPEEDS)[number]>("1");
  const audio = useLocalAudio(position, Number(rate), onSeek);
  const fileInput = useRef<HTMLInputElement>(null);
  return (
    <section
      aria-label={p.label}
      className="flex flex-col gap-[12px] rounded-xl border border-accent-electric-sky/12 bg-surface-obsidian/88 p-[16px] rail:p-lg"
      data-audio-player=""
    >
      <Image
        src="/lecture-player/waveform-desktop.svg"
        alt=""
        width={1120}
        height={56}
        unoptimized
        className="hidden h-[56px] w-full rail:block"
      />
      <Image
        src="/lecture-player/waveform-mobile.svg"
        alt=""
        width={318}
        height={40}
        unoptimized
        className="h-[40px] w-full rail:hidden"
      />
      <div className="relative h-[12px]" dir="ltr">
        <div className="absolute inset-x-0 top-[4px] h-[4px] rounded-[2px] bg-text-primary/10" />
        <div
          className="absolute start-0 top-[4px] h-[4px] rounded-[2px] bg-linear-to-r from-accent-info-blue to-accent-electric-sky"
          style={{ width: `${pct}%` }}
        />
        <div
          aria-hidden
          className="absolute top-0 size-[12px] -translate-x-1/2 rounded-full bg-accent-electric-sky"
          style={{ left: `${pct}%` }}
        />
        <input
          type="range"
          min={0}
          max={total}
          step={1}
          value={position}
          onChange={(e) => onSeek(Number(e.target.value))}
          aria-label={p.seek}
          aria-valuetext={`${formatTimestamp(position)} / ${formatTimestamp(total)}`}
          className={`absolute inset-0 h-[12px] w-full cursor-pointer opacity-0 ${FOCUS}`}
          data-player-seek=""
        />
      </div>
      <div
        className="flex items-center justify-between text-dashboard-meta text-text-secondary rail:hidden"
        dir="ltr"
      >
        <span>{formatTimestamp(position)}</span>
        <span>{formatTimestamp(total)}</span>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-[12px] rail:justify-between">
        <span
          dir="ltr"
          className="hidden text-dashboard-meta text-text-secondary rail:inline"
          data-player-time=""
        >
          {formatTimestamp(position)} / {formatTimestamp(total)}
        </span>
        <div className="flex items-center gap-[14px]">
          <button
            type="button"
            onClick={() => onSeek(Math.min(total, position + 10))}
            aria-label={p.forward10}
            className={`h-[40px] w-[56px] ${ICON_BUTTON} text-dashboard-meta`}
            data-player-forward=""
          >
            10+
          </button>
          {audio.file ? (
            <button
              type="button"
              aria-label={audio.playing ? p.pause : p.play}
              onClick={audio.toggle}
              className={`inline-flex size-[48px] items-center justify-center rounded-full bg-accent-electric-sky text-on-accent ${FOCUS}`}
              data-player-play=""
            >
              {audio.playing ? (
                <span aria-hidden className="flex gap-[4px]">
                  <span className="h-[16px] w-[4px] rounded-[1px] bg-current" />
                  <span className="h-[16px] w-[4px] rounded-[1px] bg-current" />
                </span>
              ) : (
                <Icon name="play" size={20} />
              )}
            </button>
          ) : (
            <button
              type="button"
              aria-label={p.play}
              {...unavailableProps(copy)}
              className={`inline-flex size-[48px] cursor-not-allowed items-center justify-center rounded-full bg-neutral-slate text-text-muted ${FOCUS}`}
            >
              <Icon name="play" size={20} />
            </button>
          )}
          <button
            type="button"
            onClick={() => onSeek(Math.max(0, position - 10))}
            aria-label={p.back10}
            className={`h-[40px] w-[56px] ${ICON_BUTTON} text-dashboard-meta`}
            data-player-back=""
          >
            10−
          </button>
        </div>
        <div className="flex items-center gap-[8px]">
          <Menu
            label={p.speed}
            align="end"
            trigger={(props) => (
              <button
                {...props}
                type="button"
                aria-label={`${p.speed}، ${rate}×`}
                className={`inline-flex h-[36px] items-center gap-[4px] rounded-[10px] border border-accent-electric-sky/20 px-[10px] font-mono text-dashboard-meta text-text-primary aria-expanded:border-accent-electric-sky/50 ${FOCUS}`}
                data-player-speed={rate}
              >
                <span aria-hidden dir="ltr">
                  {rate}×
                </span>
                <Icon name="chevDown" size={14} />
              </button>
            )}
          >
            <MenuRadioGroup
              value={rate}
              onValueChange={(v) => setRate(SPEEDS.find((x) => x === v) ?? "1")}
              label={p.speed}
            >
              {SPEEDS.map((v) => (
                <MenuItemRadio key={v} value={v}>
                  <span dir="ltr" className="font-mono">
                    {v}×
                  </span>
                </MenuItemRadio>
              ))}
            </MenuRadioGroup>
          </Menu>
          <button
            type="button"
            aria-label={p.more}
            {...unavailableProps(copy)}
            className={`size-[36px] ${ICON_BUTTON} ${UNAVAILABLE_ICON}`}
          >
            <Icon name="more" size={18} />
          </button>
        </div>
      </div>
      {demoAudio ? (
        <div
          className="flex flex-wrap items-center gap-[10px] rounded-[12px] border border-dashed border-semantic-warning/50 px-[12px] py-[8px]"
          data-demo-audio-picker=""
        >
          <input
            ref={fileInput}
            type="file"
            accept="audio/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) audio.choose(f);
              e.target.value = "";
            }}
            data-demo-audio-input=""
          />
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className={`inline-flex h-[36px] items-center gap-[6px] rounded-[10px] border border-accent-electric-sky/30 bg-accent-electric-sky/8 px-[12px] text-dashboard-caption text-accent-electric-sky ${FOCUS}`}
          >
            <Icon name="upload" size={14} />
            {p.demoAudio}
          </button>
          <p className="min-w-0 flex-1 text-dashboard-caption text-text-secondary">
            {audio.file ? (
              <>
                {p.demoAudioLoaded} <bdi>{audio.file.name}</bdi>
              </>
            ) : (
              p.demoAudioHint
            )}
          </p>
          {audio.element}
        </div>
      ) : null}
    </section>
  );
}

/* ----------------------------------------------------------------------------------------- */

function TranscriptPanel({
  lecture,
  copy,
  onSeek,
}: {
  lecture: LectureDetail;
  copy: LectureDetailCopy;
  onSeek: (s: number) => void;
}) {
  const t = copy.transcript;
  const [search, setSearch] = useState("");
  const state = lecture.transcript;
  const entries = useMemo(() => {
    if (state.kind !== "ready") return [];
    const q = search.trim().toLowerCase();
    if (!q) return state.entries;
    return state.entries.filter((e) =>
      e.segments
        .map((s) => s.text)
        .join("")
        .toLowerCase()
        .includes(q),
    );
  }, [state, search]);

  return (
    <div className={PANEL} data-panel="transcript">
      <PanelHeader title={t.title} subtitle={t.subtitle} />
      {state.kind === "error" ? (
        <div
          className="flex flex-col items-center gap-[12px] rounded-[14px] border border-accent-coral-pulse/28 bg-accent-coral-pulse/6 p-lg text-center"
          data-transcript-state="error"
        >
          <span className="flex size-[48px] items-center justify-center rounded-[14px] bg-accent-coral-pulse/12 text-accent-coral-pulse">
            <Icon name="x" size={22} />
          </span>
          <h3 className="text-dashboard-card-title text-text-primary">{t.errorTitle}</h3>
          <p className="text-dashboard-body text-text-secondary">{t.errorBody}</p>
          <Button {...unavailableProps(copy)} className={UNAVAILABLE_ACTION.primary}>
            {t.retry}
          </Button>
        </div>
      ) : state.kind === "empty" ? (
        <div
          className="flex flex-col items-center gap-[12px] rounded-[14px] border border-text-primary/8 bg-text-primary/3 p-lg text-center"
          data-transcript-state="empty"
        >
          <span className="flex size-[48px] items-center justify-center rounded-[14px] bg-accent-electric-sky/12 text-accent-electric-sky">
            <Icon name="fileText" size={22} />
          </span>
          <h3 className="text-dashboard-card-title text-text-primary">{t.emptyTitle}</h3>
          <p className="text-dashboard-body text-text-secondary">{t.emptyBody}</p>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-[10px] rail:flex-row rail:items-center">
            <label className="flex h-[40px] min-w-0 flex-1 items-center gap-[10px] rounded-[12px] border border-accent-electric-sky/12 bg-text-primary/4 px-[14px] focus-within:outline-2 focus-within:outline-accent-electric-sky">
              <Icon name="search" size={16} />
              <span className="sr-only">{t.search}</span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.search}
                className="min-w-0 flex-1 bg-transparent text-dashboard-body text-text-primary outline-none placeholder:text-text-secondary"
                data-transcript-search=""
              />
            </label>
            <div className="flex gap-[8px]">
              <Unavailable label={t.filter} copy={copy} />
              <Unavailable label={t.copySelected} copy={copy} />
            </div>
          </div>
          <ul className="flex flex-wrap gap-[8px]" aria-label={copy.highlights.filterLabel}>
            {HIGHLIGHT_CATEGORIES.map((c) => (
              <li key={c}>
                <CategoryBadge category={c} copy={copy} />
              </li>
            ))}
          </ul>
          {entries.length === 0 ? (
            <p className="text-dashboard-body text-text-secondary" role="status">
              {t.noMatches}
            </p>
          ) : (
            <ol className="flex flex-col gap-[8px]">
              {entries.map((e) => (
                <li
                  key={e.id}
                  className="flex flex-col gap-[8px] rounded-[14px] border border-accent-electric-sky/8 bg-text-primary/2 px-[16px] py-[14px] rail:flex-row rail:items-start"
                >
                  <TimeChip seconds={e.startSeconds} onSeek={onSeek} label={t.seekTo} />
                  <p className="flex-1 text-dashboard-body text-text-primary">
                    {e.segments.map((s, i) =>
                      s.category ? (
                        <mark
                          key={i}
                          className={`bg-transparent font-semibold ${CATEGORY_CLASSES[s.category].text}`}
                        >
                          {s.text}
                        </mark>
                      ) : (
                        <span key={i}>{s.text}</span>
                      ),
                    )}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </div>
  );
}

/** Dev demo only: the Questions tool links to the Quiz Generator fixture. */
export type LectureQuestionBankPath = (typeof ROUTES)["dev.questionGeneratorFixture"];

/** Dev demo only: link from the Summary tool to the Summary Reader fixture. */
export interface LectureSummaryLink {
  readonly pathname: (typeof ROUTES)["dev.summaryReaderFixture"];
  readonly query: { readonly id: string };
}

function SummaryPanel({
  lecture,
  copy,
  summaryLink,
}: {
  lecture: LectureDetail;
  copy: LectureDetailCopy;
  summaryLink: LectureSummaryLink | undefined;
}) {
  const s = copy.summary;
  return (
    <div className={PANEL} data-panel="summary">
      <PanelHeader
        title={s.title}
        subtitle={s.subtitle}
        actions={
          <>
            {summaryLink ? (
              <Link
                href={{ pathname: summaryLink.pathname, query: { ...summaryLink.query } }}
                data-lecture-open-summary=""
                className="inline-flex h-[36px] items-center gap-[6px] rounded-[10px] bg-accent-electric-sky px-[12px] text-dashboard-caption text-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky"
              >
                <Icon name="fileText" size={14} />
                {s.openFull}
              </Link>
            ) : null}
            <Unavailable label={s.copy} copy={copy} />
            <Unavailable label={s.saveToNotes} copy={copy} />
            <Unavailable label={s.regenerate} copy={copy} />
          </>
        }
      />
      {lecture.summary.map((sec) => (
        <section
          key={sec.id}
          className="flex flex-col gap-[8px] rounded-lg border border-accent-electric-sky/12 bg-text-primary/3 px-[18px] py-[16px]"
        >
          <h3 className="flex items-center gap-[10px] text-dashboard-card-title text-text-primary">
            <span className="flex size-[28px] items-center justify-center rounded-[8px] bg-accent-electric-sky/12 text-accent-electric-sky">
              <Icon name="sparkles" size={14} />
            </span>
            {sec.title}
          </h3>
          {sec.body ? <p className="text-dashboard-body text-text-secondary">{sec.body}</p> : null}
          {sec.bullets ? (
            <ul className="flex list-disc flex-col gap-[4px] ps-[20px] text-dashboard-body text-text-secondary">
              {sec.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
    </div>
  );
}

function HighlightsPanel({
  lecture,
  copy,
  onSeek,
}: {
  lecture: LectureDetail;
  copy: LectureDetailCopy;
  onSeek: (s: number) => void;
}) {
  const h = copy.highlights;
  return (
    <div className={PANEL} data-panel="highlights">
      <PanelHeader title={h.title} subtitle={h.subtitle} />
      <ul className="grid gap-[12px] xl:grid-cols-2">
        {lecture.highlights.map((item) => (
          <li
            key={item.id}
            className="flex flex-col gap-[10px] rounded-lg border border-accent-electric-sky/12 bg-text-primary/3 p-[16px]"
          >
            <div className="flex items-center justify-between gap-[8px]">
              <CategoryBadge category={item.category} copy={copy} />
              <TimeChip
                seconds={item.startSeconds}
                onSeek={onSeek}
                label={copy.transcript.seekTo}
              />
            </div>
            <p className="text-dashboard-body text-text-primary">{item.text}</p>
            <p className="text-dashboard-caption text-text-muted-readable">
              {h.source} · <span dir="ltr">{formatTimestamp(item.startSeconds)}</span>
            </p>
            <div className="flex flex-wrap gap-[8px]">
              <Unavailable label={h.save} copy={copy} />
              <Unavailable label={h.ask} copy={copy} icon="sparkles" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

const OPTION_STATE = {
  default: "border-text-primary/10 bg-text-primary/3",
  selected: "border-accent-electric-sky/55 bg-accent-electric-sky/10",
  correct: "border-accent-success-green/55 bg-accent-success-green/10",
  incorrect: "border-accent-coral-pulse/55 bg-accent-coral-pulse/10",
} as const;

function QuestionsPanel({
  lecture,
  copy,
  questionBankPath,
}: {
  lecture: LectureDetail;
  copy: LectureDetailCopy;
  questionBankPath: LectureQuestionBankPath | undefined;
}) {
  const q = copy.questions;
  const quiz = lecture.quiz;
  const [choice, setChoice] = useState<QuizOptionId | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const isCorrect = confirmed && choice === quiz.correctOptionId;

  const field = (label: string, value: string) => (
    <div className="flex min-w-0 flex-1 flex-col gap-[6px]">
      <span className="text-dashboard-caption text-text-secondary">{label}</span>
      <span
        aria-disabled="true"
        className="flex h-[40px] items-center justify-between rounded-[12px] border border-accent-electric-sky/12 bg-surface-ink px-[12px] text-dashboard-body text-text-muted"
      >
        {value}
        <Icon name="chevDown" size={16} />
      </span>
    </div>
  );

  return (
    <div className={PANEL} data-panel="questions">
      <PanelHeader title={q.title} subtitle={q.subtitle} />
      <div className="flex flex-col gap-[12px] rail:flex-row rail:items-end">
        {field(q.typeLabel, q.typeValue)}
        {field(q.difficultyLabel, q.difficultyValue)}
        {field(q.countLabel, q.countValue)}
        {questionBankPath ? (
          <Link
            href={questionBankPath}
            className={`inline-flex h-[44px] shrink-0 items-center justify-center rounded-md bg-accent-electric-sky px-lg text-dashboard-button text-on-accent ${FOCUS}`}
            data-lecture-open-bank=""
          >
            {q.openBank}
          </Link>
        ) : (
          <Button {...unavailableProps(copy)} className={UNAVAILABLE_ACTION.primary}>
            {q.start}
          </Button>
        )}
      </div>
      <fieldset className="flex flex-col gap-[12px] rounded-[18px] border border-accent-electric-sky/16 p-lg">
        <div className="flex items-center justify-between gap-[8px] text-dashboard-caption">
          <span className="rounded-sm bg-accent-electric-sky/12 px-[8px] py-[2px] text-accent-electric-sky">
            {q.typeValue}
          </span>
          <span className="text-text-secondary">
            {fill(q.progress, { current: 1, total: quiz.total })}
          </span>
        </div>
        <legend className="sr-only">{quiz.prompt}</legend>
        <p className="text-dashboard-title-m text-text-primary" aria-hidden>
          {quiz.prompt}
        </p>
        {quiz.options.map((o) => {
          const state = confirmed
            ? o.id === quiz.correctOptionId
              ? "correct"
              : o.id === choice
                ? "incorrect"
                : "default"
            : o.id === choice
              ? "selected"
              : "default";
          return (
            <label
              key={o.id}
              className={`flex cursor-pointer items-center gap-[12px] rounded-[14px] border px-[14px] py-[12px] focus-within:outline-2 focus-within:outline-accent-electric-sky ${OPTION_STATE[state]}`}
              data-option-state={state}
            >
              <input
                type="radio"
                name={quiz.id}
                value={o.id}
                checked={choice === o.id}
                disabled={confirmed}
                onChange={() => setChoice(o.id)}
                className="size-[16px] accent-accent-electric-sky"
              />
              <span className="flex-1 text-dashboard-body text-text-primary">{o.text}</span>
              <span
                dir="ltr"
                className="flex size-[28px] items-center justify-center rounded-[8px] bg-text-primary/6 text-dashboard-meta text-text-secondary"
              >
                {o.id}
              </span>
            </label>
          );
        })}
        {confirmed ? (
          <div
            role="status"
            className={`flex flex-col gap-[6px] rounded-[14px] border p-[14px] ${isCorrect ? OPTION_STATE.correct : OPTION_STATE.incorrect}`}
            data-quiz-feedback={isCorrect ? "correct" : "incorrect"}
          >
            <p
              className={`text-dashboard-card-title ${isCorrect ? "text-accent-success-green" : "text-accent-coral-pulse"}`}
            >
              {isCorrect ? q.correct : q.incorrect}
            </p>
            <p className="text-dashboard-body text-text-secondary">{quiz.explanation}</p>
            <span className="text-dashboard-caption text-text-muted-readable">
              {fill(q.source, { time: formatTimestamp(quiz.sourceSeconds) })}
            </span>
          </div>
        ) : (
          <Button
            disabled={choice === null}
            onClick={() => setConfirmed(true)}
            className="self-start"
            data-quiz-confirm=""
          >
            {q.confirm}
          </Button>
        )}
      </fieldset>
    </div>
  );
}

function NotesPanel({
  lecture,
  copy,
  onSeek,
}: {
  lecture: LectureDetail;
  copy: LectureDetailCopy;
  onSeek: (s: number) => void;
}) {
  const n = copy.notes;
  const [activeId, setActiveId] = useState(lecture.notes[0]?.id ?? null);
  const active = lecture.notes.find((x) => x.id === activeId) ?? null;
  const fieldCls =
    "w-full rounded-[12px] border border-accent-electric-sky/16 bg-surface-ink px-[12px] py-[10px] text-dashboard-body text-text-primary outline-none focus-visible:outline-2 focus-visible:outline-accent-electric-sky";
  return (
    <div className={PANEL} data-panel="notes">
      <PanelHeader
        title={n.title}
        subtitle={n.subtitle}
        actions={<Unavailable label={n.add} copy={copy} />}
      />
      <div className="flex flex-col gap-md xl:flex-row">
        <ul aria-label={n.listLabel} className="flex flex-col gap-[8px] xl:w-[260px] xl:shrink-0">
          {lecture.notes.map((note) => {
            const isActive = note.id === activeId;
            return (
              <li key={note.id}>
                <button
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveId(note.id)}
                  className={`flex w-full flex-col items-start gap-[6px] rounded-[14px] border p-[12px] text-start ${FOCUS} ${isActive ? "border-accent-electric-sky/50 bg-accent-electric-sky/8" : "border-accent-electric-sky/12 bg-text-primary/3"}`}
                >
                  <span dir="auto" className="text-dashboard-stat-small text-text-primary">
                    {note.title}
                  </span>
                  <span className="line-clamp-2 text-dashboard-caption text-text-secondary">
                    {note.body}
                  </span>
                  <TimeChip seconds={note.startSeconds} />
                </button>
              </li>
            );
          })}
        </ul>
        {active ? (
          <div
            key={active.id}
            className="flex flex-1 flex-col gap-[12px] rounded-lg border border-accent-electric-sky/40 p-[18px]"
          >
            <label className="flex flex-col gap-[6px] text-dashboard-caption text-text-secondary">
              {n.titleField}
              <input dir="auto" defaultValue={active.title} className={fieldCls} />
            </label>
            <label className="flex flex-col gap-[6px] text-dashboard-caption text-text-secondary">
              {n.bodyField}
              <textarea rows={5} defaultValue={active.body} className={fieldCls} />
            </label>
            <div className="flex items-center gap-[10px] text-dashboard-caption text-text-secondary">
              {n.linkedTime}
              <TimeChip
                seconds={active.startSeconds}
                onSeek={onSeek}
                label={copy.transcript.seekTo}
              />
            </div>
            <div className="flex gap-[10px]">
              <Button {...unavailableProps(copy)} className={UNAVAILABLE_ACTION.primary}>
                {n.save}
              </Button>
              <Button
                variant="secondary"
                {...unavailableProps(copy)}
                className={UNAVAILABLE_ACTION.secondary}
              >
                {n.delete}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function SlidesPanel({ lecture, copy }: { lecture: LectureDetail; copy: LectureDetailCopy }) {
  const s = copy.slides;
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const count = lecture.slides.length;
  const slide = lecture.slides[index];
  if (!slide) return null;
  const footer = `Munsit AI · ${lecture.course.code}`;
  const nav = `absolute top-1/2 inline-flex size-[40px] -translate-y-1/2 items-center justify-center rounded-full border border-text-primary/14 bg-surface-void-black/60 text-text-primary disabled:opacity-40 ${FOCUS}`;
  const prev = () => setIndex((i) => Math.max(0, i - 1));
  const next = () => setIndex((i) => Math.min(count - 1, i + 1));
  const viewer = (
    <div className="relative" aria-live="polite" data-slide-index={index}>
      <div className="overflow-hidden rounded-[14px] border border-accent-electric-sky/18">
        <SlideArt slide={slide} footer={footer} />
      </div>
      <button
        type="button"
        className={`${nav} start-[12px]`}
        aria-label={s.prev}
        disabled={index === 0}
        onClick={prev}
      >
        <Icon name="arrowLeft" size={18} className="rotate-180 rtl:rotate-0" />
      </button>
      <button
        type="button"
        className={`${nav} end-[12px]`}
        aria-label={s.next}
        disabled={index === count - 1}
        onClick={next}
        data-slide-next=""
      >
        <Icon name="arrowLeft" size={18} className="rtl:rotate-180" />
      </button>
      <span
        dir="ltr"
        className="absolute bottom-[10px] left-1/2 -translate-x-1/2 rounded-[8px] border border-text-primary/12 bg-surface-void-black/60 px-[10px] py-[4px] font-mono text-dashboard-meta text-text-primary"
      >
        {index + 1} / {count}
      </span>
    </div>
  );
  return (
    <div className={PANEL} data-panel="slides">
      <PanelHeader
        title={s.title}
        subtitle={s.subtitle}
        actions={
          <>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-haspopup="dialog"
              data-slide-expand=""
              className={`inline-flex h-[40px] shrink-0 items-center justify-center gap-[6px] rounded-[12px] border border-accent-electric-sky/30 bg-accent-electric-sky/8 px-[14px] text-dashboard-caption text-accent-electric-sky ${FOCUS}`}
            >
              <Icon name="slides" size={16} />
              {s.expand}
            </button>
            <Unavailable label={s.ask} copy={copy} icon="sparkles" />
          </>
        }
      />
      {viewer}
      <ul aria-label={s.thumbs} className="grid grid-cols-2 gap-[8px] rail:grid-cols-4">
        {lecture.slides.map((sl, i) => (
          <li key={sl.id}>
            <button
              type="button"
              aria-current={i === index ? "true" : undefined}
              aria-label={`${i + 1}. ${sl.title}`}
              onClick={() => setIndex(i)}
              className={`block w-full overflow-hidden rounded-[8px] border-2 ${FOCUS} ${i === index ? "border-accent-electric-sky" : "border-text-primary/12 opacity-70"}`}
            >
              <SlideArt slide={sl} footer={footer} className="pointer-events-none" />
            </button>
          </li>
        ))}
      </ul>
      <Dialog
        open={expanded}
        onOpenChange={setExpanded}
        title={slide.title}
        description={slide.caption}
        icon="slides"
        width={640}
        closeLabel={copy.assistant.close}
      >
        <div data-slide-expanded="">{viewer}</div>
      </Dialog>
    </div>
  );
}

/* ----------------------------------------------------------------------------------------- */

function AssistantBody({ lecture, copy }: { lecture: LectureDetail; copy: LectureDetailCopy }) {
  const a = copy.assistant;
  const suggestions = [a.suggestion1, a.suggestion2, a.suggestion3, a.suggestion4];
  return (
    <div className="flex flex-1 flex-col gap-md">
      <div className="flex gap-[10px]">
        <span className="flex size-[28px] shrink-0 items-center justify-center rounded-full bg-accent-electric-sky/16 text-accent-electric-sky">
          <Icon name="sparkles" size={14} />
        </span>
        <div className="flex flex-col gap-[4px] rounded-[14px] border border-accent-electric-sky/12 bg-text-primary/3 p-[12px]">
          <p className="text-dashboard-card-title text-text-primary">{a.welcomeTitle}</p>
          <p className="text-dashboard-body text-text-secondary">
            {fill(a.welcome, { lecture: lecture.title })}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-[8px]">
        <p className="text-dashboard-caption text-text-muted-readable">{a.suggestionsTitle}</p>
        <ul className="flex flex-col gap-[8px]">
          {suggestions.map((s) => (
            <li key={s}>
              <button
                type="button"
                {...unavailableProps(copy)}
                className={`w-full cursor-not-allowed rounded-[12px] border border-accent-electric-sky/20 bg-accent-electric-sky/7 px-[12px] py-[8px] text-start text-dashboard-body text-text-secondary ${FOCUS}`}
              >
                <span dir="auto">{s}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-auto flex items-center gap-[8px]">
        <label className="flex h-[44px] min-w-0 flex-1 items-center rounded-[12px] border border-accent-electric-sky/16 bg-surface-ink px-[12px]">
          <span className="sr-only">{a.placeholder}</span>
          <input
            readOnly
            {...unavailableProps(copy)}
            placeholder={a.placeholder}
            className="min-w-0 flex-1 cursor-not-allowed bg-transparent text-dashboard-body outline-none placeholder:text-text-muted"
          />
        </label>
        <button
          type="button"
          aria-label={a.send}
          {...unavailableProps(copy)}
          className={`inline-flex size-[44px] cursor-not-allowed items-center justify-center rounded-[12px] bg-neutral-slate text-text-muted ${FOCUS}`}
        >
          <Icon name="arrowLeft" size={18} className="ltr:rotate-180" />
        </button>
      </div>
    </div>
  );
}

function AssistantPanel({ lecture, copy }: { lecture: LectureDetail; copy: LectureDetailCopy }) {
  const a = copy.assistant;
  return (
    <aside
      aria-label={a.title}
      className="hidden w-[380px] shrink-0 flex-col gap-md self-start rounded-xl border border-accent-electric-sky/28 bg-surface-obsidian/92 p-lg shadow-[0_0_40px_rgba(99,161,255,0.12)] xl:flex xl:min-h-[660px]"
      data-assistant-panel=""
    >
      <div className="flex items-center gap-[12px]">
        <span className="flex size-[40px] items-center justify-center rounded-[12px] bg-accent-electric-sky/16 text-accent-electric-sky">
          <Icon name="sparkles" size={20} />
        </span>
        <div className="flex flex-1 flex-col">
          <h2 className="text-dashboard-card-title text-text-primary">{a.title}</h2>
          <p className="text-dashboard-caption text-text-secondary">{a.subtitle}</p>
        </div>
      </div>
      <hr className="border-accent-electric-sky/12" />
      <AssistantBody lecture={lecture} copy={copy} />
    </aside>
  );
}

/* ----------------------------------------------------------------------------------------- */

export function LectureWorkspace({
  lecture,
  copy,
  summaryLink,
  questionBankPath,
  demoAudio = false,
}: {
  lecture: LectureDetail;
  copy: LectureDetailCopy;
  summaryLink?: LectureSummaryLink | undefined;
  /** Dev demo only: Questions tool opens the Quiz Generator fixture. */
  questionBankPath?: LectureQuestionBankPath | undefined;
  /** Dev demo only: offer playing a locally chosen audio file (never uploaded). */
  demoAudio?: boolean;
}) {
  const [position, setPosition] = useState(0);
  const [tool, setTool] = useState<Tool>("transcript");
  const [assistantOpen, setAssistantOpen] = useState(false);
  const isMobile = useIsMobile();
  const seek = (s: number) => setPosition(Math.max(0, Math.min(lecture.durationSeconds, s)));

  const panels: Record<Tool, ReactNode> = {
    transcript: <TranscriptPanel lecture={lecture} copy={copy} onSeek={seek} />,
    summary: <SummaryPanel lecture={lecture} copy={copy} summaryLink={summaryLink} />,
    highlights: <HighlightsPanel lecture={lecture} copy={copy} onSeek={seek} />,
    questions: <QuestionsPanel lecture={lecture} copy={copy} questionBankPath={questionBankPath} />,
    notes: <NotesPanel lecture={lecture} copy={copy} onSeek={seek} />,
    slides: <SlidesPanel lecture={lecture} copy={copy} />,
  };

  return (
    <div className="flex flex-col gap-[24px]" data-lecture-workspace="">
      <AudioPlayer
        lecture={lecture}
        position={position}
        onSeek={seek}
        copy={copy}
        demoAudio={demoAudio}
      />
      <Tabs
        label={copy.tabs.label}
        size={isMobile ? "compact" : "default"}
        value={tool}
        onValueChange={(v) => setTool(v as Tool)}
        className="flex flex-col gap-[20px]"
      >
        <TabList className="grid grid-cols-3 gap-[8px] rail:flex rail:gap-[8px] rail:[&>*]:flex-1">
          {TOOLS.map((t) => (
            <Tab key={t} value={t} icon={TOOL_ICON[t]}>
              {copy.tabs[t]}
            </Tab>
          ))}
        </TabList>
        <div className="flex items-start gap-[20px]">
          <div className="min-w-0 flex-1">
            {TOOLS.map((t) => (
              <TabPanel key={t} value={t}>
                {panels[t]}
              </TabPanel>
            ))}
          </div>
          <AssistantPanel lecture={lecture} copy={copy} />
        </div>
      </Tabs>

      <button
        type="button"
        onClick={() => setAssistantOpen(true)}
        aria-label={copy.assistant.open}
        aria-haspopup="dialog"
        className={`fixed end-[16px] bottom-[96px] z-20 inline-flex size-[56px] items-center justify-center rounded-[18px] bg-accent-electric-sky text-on-accent shadow-[0_8px_24px_rgba(99,161,255,0.35)] xl:hidden ${FOCUS}`}
        data-assistant-fab=""
      >
        <Icon name="sparkles" size={24} />
      </button>
      <Sheet
        open={assistantOpen}
        onOpenChange={setAssistantOpen}
        title={copy.assistant.title}
        description={copy.assistant.subtitle}
        closeLabel={copy.assistant.close}
      >
        <AssistantBody lecture={lecture} copy={copy} />
      </Sheet>
    </div>
  );
}
