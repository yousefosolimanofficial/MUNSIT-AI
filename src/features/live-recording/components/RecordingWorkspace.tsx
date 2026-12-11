"use client";

import { useId, useRef, useState, type ReactNode } from "react";

import { Link } from "@/i18n/navigation";
import type { ROUTES } from "@/i18n/routes";
import { useNavigationGuard } from "@/shared/hooks/useNavigationGuard";
import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";
import { Menu, MenuItemRadio, MenuRadioGroup } from "@/shared/ui/Menu";

import { useLocalRecorder, type LocalRecorder } from "../hooks/useLocalRecorder";
import {
  formatBytes,
  formatStamp,
  formatTimer,
  statusOf,
  WAVEFORM_BARS,
  type RecordingContext,
  type RecordingNote,
  type RecordingStatus,
} from "../model/recording";
import {
  CONTROL,
  CONTROL_KIND,
  FOCUS,
  PANEL,
  STATUS_PILL,
  unavailable,
  UNAVAILABLE_PRIMARY,
  type RecordingCopy,
} from "./ui";

/*
 * Live Recording workspace (Phase 12, Batch 03; Figma page 06: Desktop `2312:2`, Tablet `2312:74`,
 * Mobile `2312:143`, workspace variants `2325:1547`, components `2312:506`).
 *
 * Development demo only. Audio is recorded locally with the browser's MediaRecorder and stays in
 * the browser as an object URL: no upload, no transcription, no AI highlights. Transcript and Key
 * Points therefore show their designed waiting / unavailable states, never sample text. Notes are
 * real local notes stamped with the real recording time.
 */

export type RecordingBackPath =
  (typeof ROUTES)["lectures"] | (typeof ROUTES)["dev.lecturesFixture"];

const DEFAULT_DEVICE = "default";

export function RecordingWorkspace({
  copy,
  context,
  backPath,
}: {
  copy: RecordingCopy;
  context: RecordingContext;
  backPath: RecordingBackPath;
}) {
  const rec = useLocalRecorder();
  const [courseId, setCourseId] = useState(context.courseId);
  const [lectureName, setLectureName] = useState(context.lectureName);
  const [notes, setNotes] = useState<readonly RecordingNote[]>([]);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [micOpen, setMicOpen] = useState(false);

  const live = rec.phase === "recording" || rec.phase === "paused";
  const status = statusOf(rec.phase, rec.error);
  // Leaving loses audio that only exists in this tab (Figma leave-guard annotation `2588:338`).
  useNavigationGuard({
    when: live || rec.result !== null,
    kind: "recording",
    onLeave: rec.discard,
  });

  const addNote = (text: string) =>
    setNotes((prev) => [
      ...prev,
      { id: `n-${prev.length + 1}-${Date.now()}`, atMs: rec.elapsedMs, text },
    ]);

  return (
    <div className="flex flex-col gap-[24px]" data-recording-page={rec.phase}>
      <Header
        copy={copy}
        context={context}
        backPath={backPath}
        courseId={courseId}
        onCourse={setCourseId}
        lectureName={lectureName}
        onLectureName={setLectureName}
        locked={live}
      />
      <div className="grid grid-cols-1 gap-[24px] xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-[24px]">
          {rec.phase === "stopped" && rec.result ? (
            <Review
              copy={copy}
              rec={rec}
              interrupted={rec.error === "interrupted"}
              onDiscard={() => setConfirmDiscard(true)}
            />
          ) : (
            <Recorder
              copy={copy}
              rec={rec}
              status={status}
              micOpen={micOpen}
              onMicOpen={setMicOpen}
              onEnd={() => setConfirmEnd(true)}
            />
          )}
          <Transcript copy={copy} live={live} />
        </div>
        <aside className="flex min-w-0 flex-col gap-[24px]" aria-label={copy.notes.title}>
          <Highlights copy={copy} />
          <Notes
            copy={copy}
            notes={notes}
            onAdd={addNote}
            onRemove={(id) => setNotes((prev) => prev.filter((n) => n.id !== id))}
          />
        </aside>
      </div>
      <Dialog
        open={confirmEnd}
        onOpenChange={setConfirmEnd}
        role="alertdialog"
        tone="danger"
        icon="alert"
        width={420}
        title={copy.endConfirm.title}
        description={copy.endConfirm.body}
        actions={
          <>
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setConfirmEnd(false)}
              data-recording-continue=""
            >
              {copy.endConfirm.continue}
            </Button>
            <Button
              className="flex-1"
              onClick={() => {
                setConfirmEnd(false);
                rec.stop();
              }}
              data-recording-end-confirm=""
            >
              {copy.endConfirm.confirm}
            </Button>
          </>
        }
      />
      <Dialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        role="alertdialog"
        tone="danger"
        icon="alert"
        width={420}
        title={copy.discard.title}
        description={copy.discard.body}
        actions={
          <>
            <Button variant="secondary" className="flex-1" onClick={() => setConfirmDiscard(false)}>
              {copy.discard.cancel}
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              onClick={() => {
                setConfirmDiscard(false);
                rec.discard();
              }}
              data-recording-discard-confirm=""
            >
              {copy.discard.confirm}
            </Button>
          </>
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------ header */

function Header({
  copy,
  context,
  backPath,
  courseId,
  onCourse,
  lectureName,
  onLectureName,
  locked,
}: {
  copy: RecordingCopy;
  context: RecordingContext;
  backPath: RecordingBackPath;
  courseId: string;
  onCourse: (id: string) => void;
  lectureName: string;
  onLectureName: (name: string) => void;
  locked: boolean;
}) {
  const courseIdAttr = useId();
  const nameId = useId();
  const field =
    "h-[44px] w-full rounded-[12px] border border-accent-electric-sky/20 bg-surface-ink px-[14px] text-dashboard-body text-text-primary disabled:opacity-60";
  return (
    <header className="flex flex-col gap-[16px]">
      <nav
        aria-label={copy.breadcrumbLabel}
        className="flex items-center justify-between gap-[12px]"
      >
        <Link
          href={backPath}
          className={`inline-flex h-[36px] items-center gap-[8px] rounded-[10px] border border-accent-electric-sky/14 bg-text-primary/4 px-[12px] text-dashboard-caption text-text-secondary ${FOCUS}`}
          data-recording-back=""
        >
          <Icon name="arrowLeft" size={16} className="rtl:rotate-180" />
          {copy.back}
        </Link>
        <p className="hidden text-dashboard-caption text-text-secondary rail:block">
          {copy.crumbLibrary} /{" "}
          <span aria-current="page" className="text-text-primary">
            {copy.pageTitle}
          </span>
        </p>
      </nav>
      <div className="flex flex-col gap-[16px] xl:flex-row xl:items-end xl:justify-between">
        <div className="flex flex-col gap-[4px]">
          <h1 className="text-dashboard-title-l text-text-primary">{copy.pageTitle}</h1>
          <p className="text-dashboard-body text-text-secondary">{copy.subtitle}</p>
        </div>
        <div className="grid grid-cols-1 gap-[12px] rail:grid-cols-2 xl:w-[400px] xl:shrink-0">
          <div className="flex min-w-0 flex-col gap-[6px]">
            <label htmlFor={nameId} className="text-dashboard-caption text-text-secondary">
              {copy.lectureLabel}
            </label>
            <input
              id={nameId}
              dir="auto"
              value={lectureName}
              onChange={(e) => onLectureName(e.target.value)}
              disabled={locked}
              className={`${field} ${FOCUS}`}
              data-recording-lecture=""
            />
          </div>
          <div className="flex min-w-0 flex-col gap-[6px]">
            <label htmlFor={courseIdAttr} className="text-dashboard-caption text-text-secondary">
              {copy.courseLabel}
            </label>
            <select
              id={courseIdAttr}
              dir="ltr"
              value={courseId}
              onChange={(e) => onCourse(e.target.value)}
              disabled={locked}
              className={`${field} ${FOCUS}`}
              data-recording-course=""
            >
              {context.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ recorder */

function StatusPill({ status, copy }: { status: RecordingStatus; copy: RecordingCopy }) {
  const s = STATUS_PILL[status];
  return (
    <p
      role="status"
      className={`inline-flex h-[40px] items-center gap-[8px] rounded-[18px] border px-[14px] text-dashboard-body-medium ${s.pill}`}
      data-recording-status={status}
    >
      <span aria-hidden="true" className={`size-[8px] rounded-full ${s.dot}`} />
      {copy.status[status]}
    </p>
  );
}

function MicSelector({
  copy,
  rec,
  open,
  onOpen,
}: {
  copy: RecordingCopy;
  rec: LocalRecorder;
  open: boolean;
  onOpen: (open: boolean) => void;
}) {
  const live = rec.phase === "recording" || rec.phase === "paused";
  const blocked = rec.error === "permission" || rec.permission === "denied";
  const missing = rec.error === "noMic";
  const label = missing
    ? copy.mic.none
    : (rec.devices.find((d) => d.id === rec.deviceId)?.label ?? copy.mic.default);
  const sub = missing
    ? copy.mic.unavailable
    : blocked
      ? copy.mic.needsPermission
      : live
        ? copy.mic.active
        : copy.mic.ready;
  const border =
    missing || blocked
      ? "border-accent-coral-pulse/40"
      : live
        ? "border-accent-success-green/35"
        : "border-accent-electric-sky/14";
  const tile =
    missing || blocked
      ? "bg-accent-coral-pulse/12 text-accent-coral-pulse"
      : live
        ? "bg-accent-success-green/12 text-accent-success-green"
        : "bg-accent-electric-sky/12 text-accent-electric-sky";
  const subColor =
    missing || blocked
      ? "text-accent-coral-pulse"
      : live
        ? "text-accent-success-green"
        : "text-text-secondary";
  return (
    <Menu
      label={copy.mic.menuTitle}
      open={open}
      onOpenChange={(next) => onOpen(live ? false : next)}
      trigger={(props) => (
        <button
          type="button"
          {...props}
          {...(live ? unavailable(copy.mic.lockedWhileRecording) : {})}
          aria-label={`${copy.mic.trigger}: ${label}`}
          className={`flex h-[56px] w-full min-w-0 items-center gap-[12px] rounded-[14px] border bg-text-primary/4 ps-[12px] pe-[16px] text-start rail:w-[300px] ${border} ${FOCUS}`}
          data-recording-mic=""
        >
          <span
            className={`flex size-[36px] shrink-0 items-center justify-center rounded-[10px] ${tile}`}
          >
            <Icon name="mic" size={18} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-dashboard-body-medium text-text-primary">{label}</span>
            <span className={`text-dashboard-caption ${subColor}`}>{sub}</span>
          </span>
          <Icon name="chevDown" size={18} className="shrink-0 text-text-secondary" />
        </button>
      )}
    >
      <MenuRadioGroup
        label={copy.mic.menuTitle}
        value={rec.deviceId ?? DEFAULT_DEVICE}
        onValueChange={(v) => rec.selectDevice(v === DEFAULT_DEVICE ? null : v)}
      >
        <MenuItemRadio value={DEFAULT_DEVICE}>{copy.mic.default}</MenuItemRadio>
        {rec.devices.map((d) => (
          <MenuItemRadio key={d.id} value={d.id}>
            <span dir="auto">{d.label || copy.mic.default}</span>
          </MenuItemRadio>
        ))}
      </MenuRadioGroup>
    </Menu>
  );
}

function Waveform({ rec, copy }: { rec: LocalRecorder; copy: RecordingCopy }) {
  const recording = rec.phase === "recording";
  const paused = rec.phase === "paused";
  return (
    <div
      role="img"
      aria-label={copy.waveformLabel}
      className="flex h-[96px] w-full max-w-[560px] items-center justify-center gap-[4px] overflow-hidden"
      data-recording-waveform={recording ? "live" : paused ? "paused" : "idle"}
    >
      {Array.from({ length: WAVEFORM_BARS }, (_, i) => {
        if (!recording && !paused) {
          return <span key={i} className="size-[3px] shrink-0 rounded-full bg-text-muted/60" />;
        }
        const level = recording ? (rec.levels[i] ?? 0) : 0;
        const height = Math.max(4, Math.round(level * 72));
        return (
          <span
            key={i}
            style={{ height }}
            className={`w-[3px] shrink-0 rounded-full transition-[height] duration-100 motion-reduce:transition-none ${
              paused
                ? "bg-text-muted/50"
                : i % 3 === 0
                  ? "bg-accent-electric-sky"
                  : "bg-accent-info-blue"
            }`}
          />
        );
      })}
    </div>
  );
}

function Recorder({
  copy,
  rec,
  status,
  micOpen,
  onMicOpen,
  onEnd,
}: {
  copy: RecordingCopy;
  rec: LocalRecorder;
  status: RecordingStatus;
  micOpen: boolean;
  onMicOpen: (open: boolean) => void;
  onEnd: () => void;
}) {
  const live = rec.phase === "recording" || rec.phase === "paused";
  const busy = rec.phase === "requesting";
  const blocking = rec.error !== null && rec.error !== "interrupted" ? rec.error : null;
  return (
    <section
      className={`${PANEL} flex flex-col items-center gap-[24px]`}
      aria-labelledby="rec-title"
    >
      <h2 id="rec-title" className="sr-only">
        {copy.pageTitle}
      </h2>
      <div className="flex w-full flex-col-reverse gap-[12px] rail:flex-row rail:items-center rail:justify-between">
        <MicSelector copy={copy} rec={rec} open={micOpen} onOpen={onMicOpen} />
        <StatusPill status={status} copy={copy} />
      </div>
      {blocking ? (
        <ErrorPanel kind={blocking} copy={copy} rec={rec} onChooseMic={() => onMicOpen(true)} />
      ) : (
        <div className="flex w-full flex-col items-center gap-[8px]">
          <p
            role="timer"
            aria-label={copy.timerLabel}
            dir="ltr"
            className={`font-mono text-[40px] leading-[48px] tracking-[0.04em] rail:text-[56px] rail:leading-[64px] ${
              live ? "text-text-primary" : "text-text-muted"
            }`}
            data-recording-timer=""
          >
            {formatTimer(rec.elapsedMs)}
          </p>
          <p className="text-dashboard-caption text-text-secondary">{copy.timerLabel}</p>
          <Waveform rec={rec} copy={copy} />
        </div>
      )}
      <div className="flex w-full flex-wrap items-center justify-center gap-[12px]">
        {rec.phase === "recording" ? (
          <button
            type="button"
            onClick={rec.pause}
            className={`${CONTROL} ${CONTROL_KIND.pause} ${FOCUS}`}
            data-recording-pause=""
          >
            <PauseGlyph />
            {copy.controls.pause}
          </button>
        ) : rec.phase === "paused" ? (
          <button
            type="button"
            onClick={rec.resume}
            className={`${CONTROL} ${CONTROL_KIND.resume} ${FOCUS}`}
            data-recording-resume=""
          >
            <Icon name="play" size={20} />
            {copy.controls.resume}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void rec.start()}
            disabled={busy || blocking === "unsupported"}
            className={`${CONTROL} ${CONTROL_KIND.start} ${FOCUS}`}
            data-recording-start=""
          >
            <span aria-hidden="true" className="size-[12px] rounded-full bg-on-accent" />
            {copy.controls.start}
          </button>
        )}
        <button
          type="button"
          onClick={onEnd}
          disabled={!live}
          className={`${CONTROL} ${CONTROL_KIND.end} ${FOCUS}`}
          data-recording-end=""
        >
          <span aria-hidden="true" className="size-[12px] rounded-[3px] bg-accent-coral-pulse" />
          {copy.controls.end}
        </button>
        <button
          type="button"
          aria-label={copy.controls.settings}
          onClick={() => onMicOpen(true)}
          {...(live ? unavailable(copy.mic.lockedWhileRecording) : {})}
          className={`flex size-[56px] items-center justify-center rounded-[16px] border border-accent-electric-sky/14 bg-text-primary/4 text-text-secondary ${FOCUS}`}
          data-recording-settings=""
        >
          <Icon name="settings" size={22} />
        </button>
      </div>
    </section>
  );
}

function PauseGlyph() {
  return (
    <span aria-hidden="true" className="flex h-[14px] items-center gap-[3px]">
      <span className="h-full w-[4px] rounded-[1px] bg-current" />
      <span className="h-full w-[4px] rounded-[1px] bg-current" />
    </span>
  );
}

function ErrorPanel({
  kind,
  copy,
  rec,
  onChooseMic,
}: {
  kind: "permission" | "noMic" | "unsupported";
  copy: RecordingCopy;
  rec: LocalRecorder;
  onChooseMic: () => void;
}) {
  const [help, setHelp] = useState(false);
  const c =
    kind === "permission" ? copy.permission : kind === "noMic" ? copy.noMic : copy.unsupported;
  return (
    <div
      role="alert"
      className="flex w-full flex-col items-center gap-[14px] rounded-[20px] border border-accent-coral-pulse/25 bg-surface-obsidian/88 px-[20px] py-[32px] text-center"
      data-recording-error={kind}
    >
      <span className="flex size-[56px] items-center justify-center rounded-[18px] border border-accent-coral-pulse/30 bg-accent-coral-pulse/10 text-accent-coral-pulse">
        <Icon name={kind === "permission" ? "mic" : "alert"} size={26} />
      </span>
      <h3 className="text-dashboard-title-m text-text-primary">{c.title}</h3>
      <p className="max-w-[440px] text-dashboard-body text-text-secondary">{c.body}</p>
      {kind === "permission" ? (
        <>
          <div className="flex flex-wrap justify-center gap-[12px]">
            <Button onClick={() => void rec.requestPermission()} data-recording-allow="">
              {copy.permission.allow}
            </Button>
            <Button variant="secondary" aria-expanded={help} onClick={() => setHelp((v) => !v)}>
              {copy.permission.help}
            </Button>
          </div>
          {help ? (
            <p className="max-w-[440px] text-dashboard-caption text-text-secondary">
              {copy.permission.helpBody}
            </p>
          ) : null}
        </>
      ) : kind === "noMic" ? (
        <div className="flex flex-wrap justify-center gap-[12px]">
          <Button onClick={() => void rec.start()} data-recording-retry="">
            {copy.noMic.retry}
          </Button>
          <Button variant="secondary" onClick={onChooseMic}>
            {copy.noMic.choose}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ review */

function Review({
  copy,
  rec,
  interrupted,
  onDiscard,
}: {
  copy: RecordingCopy;
  rec: LocalRecorder;
  interrupted: boolean;
  onDiscard: () => void;
}) {
  const result = rec.result;
  if (result === null) return null;
  return (
    <section
      className={`${PANEL} flex flex-col gap-[16px]`}
      aria-labelledby="rec-review"
      data-recording-review=""
    >
      {interrupted ? (
        <div
          role="alert"
          className="flex items-start gap-[12px] rounded-[14px] border border-accent-coral-pulse/28 bg-accent-coral-pulse/8 px-[16px] py-[14px]"
        >
          <Icon name="alert" size={20} className="mt-[2px] shrink-0 text-accent-coral-pulse" />
          <div className="flex flex-col gap-[2px]">
            <p className="text-dashboard-body-medium text-accent-coral-pulse">
              {copy.interrupted.title}
            </p>
            <p className="text-dashboard-caption text-text-secondary">{copy.interrupted.body}</p>
          </div>
        </div>
      ) : null}
      <div className="flex items-start gap-[12px]">
        <span className="flex size-[48px] shrink-0 items-center justify-center rounded-[14px] border border-accent-success-green/30 bg-accent-success-green/10 text-accent-success-green">
          <Icon name="check" size={22} />
        </span>
        <div className="flex min-w-0 flex-col gap-[4px]">
          <h2 id="rec-review" className="text-dashboard-title-m text-text-primary">
            {copy.review.title}
          </h2>
          <p className="text-dashboard-body text-text-secondary">{copy.review.body}</p>
        </div>
      </div>
      <audio
        controls
        src={result.url}
        aria-label={copy.review.player}
        className="w-full"
        data-recording-audio=""
      />
      <dl className="flex flex-wrap gap-[16px] text-dashboard-caption text-text-secondary">
        <div className="flex gap-[6px]">
          <dt>{copy.review.duration}</dt>
          <dd dir="ltr" className="font-mono text-text-primary" data-recording-duration="">
            {formatTimer(result.durationMs)}
          </dd>
        </div>
        <div className="flex gap-[6px]">
          <dt className="sr-only">MIME</dt>
          <dd dir="ltr" className="font-mono">
            {formatBytes(result.sizeBytes)}
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-[12px]">
        <Button
          aria-disabled="true"
          aria-description={copy.review.saveUnavailable}
          className={UNAVAILABLE_PRIMARY}
          data-recording-save=""
        >
          {copy.review.save}
        </Button>
        <Button variant="secondary" onClick={onDiscard} data-recording-discard="">
          {copy.review.discard}
        </Button>
      </div>
      <p className="text-dashboard-caption text-text-muted-readable">
        {copy.review.saveUnavailable}
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------ side cards */

function Transcript({ copy, live }: { copy: RecordingCopy; live: boolean }) {
  return (
    <section
      className={`${PANEL} flex flex-col gap-[16px]`}
      aria-labelledby="rec-transcript"
      data-recording-transcript={live ? "unavailable" : "waiting"}
    >
      <div className="flex flex-col gap-[12px] rail:flex-row rail:items-start rail:justify-between">
        <div className="flex flex-col gap-[4px]">
          <h2 id="rec-transcript" className="text-dashboard-title-m text-text-primary">
            {copy.transcript.title}
          </h2>
          <p className="text-dashboard-caption text-text-secondary">{copy.transcript.subtitle}</p>
        </div>
        <p
          className={`inline-flex shrink-0 items-center gap-[8px] self-start rounded-[10px] border px-[12px] py-[6px] text-dashboard-caption ${
            live
              ? "border-accent-coral-pulse/22 bg-accent-coral-pulse/8 text-accent-coral-pulse"
              : "border-text-primary/12 bg-text-primary/5 text-text-secondary"
          }`}
        >
          <Icon name={live ? "alert" : "clock"} size={14} />
          {live ? copy.transcript.unavailable : copy.transcript.waiting}
        </p>
      </div>
      <p className="rounded-[14px] border border-dashed border-text-primary/14 px-[16px] py-[28px] text-center text-dashboard-body text-text-secondary">
        {live ? copy.transcript.unavailableBody : copy.transcript.empty}
      </p>
    </section>
  );
}

function Highlights({ copy }: { copy: RecordingCopy }) {
  return (
    <section className={`${PANEL} flex flex-col gap-[14px]`} aria-labelledby="rec-highlights">
      <div className="flex flex-col gap-[4px]">
        <h2 id="rec-highlights" className="text-dashboard-title-m text-text-primary">
          {copy.highlights.title}
        </h2>
        <p className="text-dashboard-caption text-text-secondary">{copy.highlights.subtitle}</p>
      </div>
      <p className="flex items-start gap-[10px] rounded-[14px] border border-accent-electric-sky/16 bg-accent-electric-sky/5 px-[14px] py-[12px] text-dashboard-caption text-text-secondary">
        <Icon name="sparkles" size={16} className="mt-[1px] shrink-0 text-accent-electric-sky" />
        {copy.highlights.empty}
      </p>
    </section>
  );
}

function Notes({
  copy,
  notes,
  onAdd,
  onRemove,
}: {
  copy: RecordingCopy;
  notes: readonly RecordingNote[];
  onAdd: (text: string) => void;
  onRemove: (id: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const submit = () => {
    const text = draft.trim();
    if (text === "") return;
    onAdd(text);
    setDraft("");
    inputRef.current?.focus();
  };
  return (
    <section
      className={`${PANEL} flex flex-col gap-[14px]`}
      aria-labelledby="rec-notes"
      data-recording-notes={notes.length}
    >
      <div className="flex flex-col gap-[4px]">
        <h2 id="rec-notes" className="text-dashboard-title-m text-text-primary">
          {copy.notes.title}
        </h2>
        <p className="text-dashboard-caption text-text-secondary">{copy.notes.subtitle}</p>
      </div>
      <form
        className="flex gap-[8px]"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label htmlFor={inputId} className="sr-only">
          {copy.notes.label}
        </label>
        <input
          id={inputId}
          ref={inputRef}
          dir="auto"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={copy.notes.placeholder}
          className={`h-[44px] min-w-0 flex-1 rounded-[12px] border border-accent-electric-sky/14 bg-surface-ink px-[12px] text-dashboard-caption text-text-primary placeholder:text-text-muted-readable ${FOCUS}`}
          data-recording-note-input=""
        />
        <Button type="submit" variant="secondary" className="shrink-0" data-recording-note-add="">
          {copy.notes.add}
        </Button>
      </form>
      {notes.length > 0 ? (
        <ul aria-label={copy.notes.list} className="flex flex-col gap-[8px]">
          {notes.map((n) => (
            <NoteRow key={n.id} note={n} copy={copy} onRemove={() => onRemove(n.id)} />
          ))}
        </ul>
      ) : null}
      <p className="text-dashboard-caption text-text-muted-readable">{copy.notes.localOnly}</p>
    </section>
  );
}

function NoteRow({
  note,
  copy,
  onRemove,
}: {
  note: RecordingNote;
  copy: RecordingCopy;
  onRemove: () => void;
}) {
  return (
    <li
      className="flex items-start gap-[10px] rounded-[12px] border border-text-primary/8 bg-text-primary/3 px-[12px] py-[10px]"
      data-recording-note=""
    >
      <span
        dir="ltr"
        className="shrink-0 rounded-[8px] border border-accent-electric-sky/24 bg-accent-electric-sky/8 px-[8px] py-[2px] font-mono text-dashboard-meta text-accent-electric-sky"
      >
        {formatStamp(note.atMs)}
      </span>
      <p dir="auto" className="min-w-0 flex-1 break-words text-dashboard-body text-text-primary">
        {note.text}
      </p>
      <button
        type="button"
        aria-label={copy.notes.remove}
        onClick={onRemove}
        className={`flex size-[28px] shrink-0 items-center justify-center rounded-[8px] text-text-secondary hover:text-text-primary ${FOCUS}`}
      >
        <Icon name="x" size={14} />
      </button>
    </li>
  );
}

/* ------------------------------------------------------------------ production */

export function RecordingUnavailable({
  copy,
  state = "unavailable",
  children,
}: {
  copy: RecordingCopy;
  state?: "unavailable" | "ready";
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-[24px]" data-recording-page={state}>
      <div className="flex flex-col gap-[4px]">
        <h1 className="text-dashboard-title-l text-text-primary">{copy.pageTitle}</h1>
        <p className="text-dashboard-body text-text-secondary">{copy.subtitle}</p>
      </div>
      <section
        className={`${PANEL} flex items-start gap-[12px]`}
        role="status"
        data-recording-unavailable=""
      >
        <Icon name="alert" size={20} className="mt-[2px] shrink-0 text-semantic-warning" />
        <p className="text-dashboard-body text-text-secondary">{copy.unavailable}</p>
      </section>
      {children}
    </div>
  );
}
