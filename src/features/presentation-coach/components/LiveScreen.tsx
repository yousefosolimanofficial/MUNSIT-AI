"use client";

import { useEffect, useState } from "react";

import { Button } from "@/shared/ui/Button";
import { Icon } from "@/shared/ui/Icon";

import type { CameraSession } from "../hooks/useCameraSession";
import {
  PRIMARY_METRICS,
  SECONDARY_METRICS,
  fill,
  formatClock,
  type AnalysisSnapshot,
} from "../model/coach";

import { CameraPreview } from "./CameraPreview";
import { CvIcon } from "./CvIcon";
import { MetricBadge, MetricRow, PrivacyNote, SampleBadge } from "./Metrics";
import {
  CONTROL,
  CONTROL_KIND,
  FOCUS,
  PANEL,
  STAGE,
  STAGE_CHIP,
  STAGE_TEXT,
  type CoachCopy,
} from "./ui";

/*
 * Live Workspace (Figma PC-04, PC-05): camera-first (about 70% camera / 30% analysis on desktop),
 * primary indicators, expandable secondary indicators, collapsible analysis panel, focus mode,
 * timer, pause / resume / end, overlay visibility, one prioritised tip, and the paused,
 * camera-disconnected and analysis-unavailable states.
 */

const DETECTORS = [
  { id: "face", icon: "scanFace", metric: "headDirection" },
  { id: "body", icon: "userSquare", metric: "bodyPosture" },
  { id: "hands", icon: "hand", metric: "handGestures" },
] as const;

export function LiveScreen({
  copy,
  camera,
  analysis,
  elapsedMs,
  targetMinutes,
  paused,
  onPause,
  onResume,
  onRequestEnd,
  onReconnect,
}: {
  copy: CoachCopy;
  camera: CameraSession;
  analysis: AnalysisSnapshot;
  elapsedMs: number;
  targetMinutes: number | null;
  paused: boolean;
  onPause: () => void;
  onResume: () => void;
  onRequestEnd: () => void;
  onReconnect: () => void;
}) {
  const l = copy.live;
  const [panelOpen, setPanelOpen] = useState(true);
  const [moreOpen, setMoreOpen] = useState(false);
  const [overlays, setOverlays] = useState(true);
  const [focus, setFocus] = useState(false);
  const disconnected = camera.status === "disconnected";
  const cameraOn = camera.status === "active";
  const sample = analysis.origin === "sample";
  const noAnalysis = analysis.origin === "none";

  // Esc leaves focus mode (a dialog handles its own Esc first: it is modal).
  useEffect(() => {
    if (!focus) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFocus(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus]);

  return (
    <div
      className="flex flex-col gap-[16px]"
      data-pc-screen="live"
      data-pc-focus={focus ? "on" : "off"}
      data-pc-paused={paused ? "true" : "false"}
    >
      {!focus ? (
        <header className="flex flex-col gap-[4px]">
          <h1 className="text-dashboard-title-l text-text-primary">{l.title}</h1>
          <p className="text-dashboard-body text-text-secondary">{l.subtitle}</p>
          {sample ? <SampleBadge copy={copy} /> : null}
        </header>
      ) : null}

      <div
        className={`grid grid-cols-1 gap-[16px] ${
          focus || !panelOpen ? "" : "xl:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]"
        }`}
      >
        <div className="flex min-w-0 flex-col gap-[12px]">
          <section aria-label={l.stageLabel} className={`${STAGE} aspect-video`} data-pc-stage="">
            {cameraOn ? (
              <CameraPreview stream={camera.stream} label={copy.setup.preview.label} />
            ) : null}

            {/* Status row (kept above the face area, never over it). */}
            <div className="absolute inset-x-[12px] top-[12px] flex flex-wrap items-center justify-between gap-[8px]">
              <span
                role="timer"
                aria-label={l.timerLabel}
                className={`${STAGE_CHIP} font-mono`}
                data-pc-timer=""
              >
                <span
                  aria-hidden="true"
                  className={`size-[8px] rounded-full ${paused ? "bg-[#ffb020]" : "bg-[#ff6363]"}`}
                />
                {formatClock(elapsedMs)}
                {targetMinutes !== null ? (
                  <span className="text-[#c9c9ca]">
                    {" "}
                    · {fill(l.target, { minutes: targetMinutes })}
                  </span>
                ) : null}
              </span>
              <span className={STAGE_CHIP} data-pc-camera-chip={cameraOn ? "on" : "off"}>
                <CvIcon name={cameraOn ? "video" : "cameraOff"} size={14} />
                {cameraOn ? l.cameraOn : l.cameraOff}
              </span>
            </div>

            {overlays && !focus ? (
              <div
                className="absolute inset-x-[12px] bottom-[12px] hidden flex-wrap gap-[8px] rail:flex"
                data-pc-detectors=""
              >
                {DETECTORS.map(({ id, icon, metric }) => (
                  <span
                    key={id}
                    className={STAGE_CHIP}
                    data-detector={id}
                    data-detector-state={analysis.metrics[metric].status}
                  >
                    <CvIcon name={icon} size={14} />
                    {l.detect[id]} ·{" "}
                    <span className="text-[#c9c9ca]">
                      {analysis.metrics[metric].status === "available"
                        ? l.detect.detected
                        : l.detect.unavailable}
                    </span>
                  </span>
                ))}
              </div>
            ) : null}

            {paused && !disconnected ? (
              <div
                role="status"
                className={`absolute inset-0 flex flex-col items-center justify-center gap-[6px] bg-[#07080a]/70 p-[16px] text-center ${STAGE_TEXT}`}
                data-pc-paused-overlay=""
              >
                <CvIcon name="pause" size={28} />
                <p className="text-dashboard-title-m">{l.paused.title}</p>
                <p className="text-dashboard-caption">{l.paused.body}</p>
              </div>
            ) : null}
            {disconnected ? (
              <div
                role="alert"
                className={`absolute inset-0 flex flex-col items-center justify-center gap-[8px] bg-[#07080a]/85 p-[16px] text-center ${STAGE_TEXT}`}
                data-pc-disconnected=""
              >
                <CvIcon name="wifiOff" size={28} />
                <p className="text-dashboard-title-m">{l.disconnected.title}</p>
                <p className="text-dashboard-caption">{l.disconnected.body}</p>
                <Button variant="secondary" onClick={onReconnect} data-pc-reconnect="">
                  {l.disconnected.reconnect}
                </Button>
              </div>
            ) : null}
          </section>

          {/* Detector chips on small widths sit below the stage so they never cover the face. */}
          {overlays && !focus ? (
            <ul
              className="flex flex-wrap gap-[8px] rail:hidden"
              aria-label={l.panel.title}
              data-pc-detectors-mobile=""
            >
              {DETECTORS.map(({ id, icon, metric }) => (
                <li
                  key={id}
                  className="inline-flex items-center gap-[6px] rounded-full border border-text-primary/14 bg-text-primary/6 px-[12px] py-[6px] text-dashboard-caption text-text-primary"
                >
                  <CvIcon name={icon} size={14} />
                  {l.detect[id]} ·{" "}
                  <span className="text-text-secondary">
                    {analysis.metrics[metric].status === "available"
                      ? l.detect.detected
                      : l.detect.unavailable}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}

          {overlays ? (
            <section
              className={`${PANEL} flex items-start gap-[12px]`}
              aria-label={l.tip.title}
              data-pc-tip=""
            >
              <span aria-hidden="true" className="mt-[2px] text-accent-electric-sky">
                <Icon name="sparkles" size={20} />
              </span>
              <p className="text-dashboard-body text-text-secondary">
                {analysis.coachingTip ?? l.tip.unavailable}
              </p>
            </section>
          ) : null}

          <div className="flex flex-wrap gap-[8px]" role="group" aria-label={l.title}>
            {paused ? (
              <button
                type="button"
                onClick={onResume}
                disabled={!cameraOn}
                className={`${CONTROL} ${CONTROL_KIND.accent} ${FOCUS}`}
                data-pc-resume=""
              >
                <Icon name="play" size={18} />
                {l.controls.resume}
              </button>
            ) : (
              <button
                type="button"
                onClick={onPause}
                className={`${CONTROL} ${CONTROL_KIND.accent} ${FOCUS}`}
                data-pc-pause=""
              >
                <CvIcon name="pause" size={18} />
                {l.controls.pause}
              </button>
            )}
            <button
              type="button"
              onClick={() => setOverlays((v) => !v)}
              aria-pressed={!overlays}
              className={`${CONTROL} ${CONTROL_KIND.neutral} ${FOCUS}`}
              data-pc-overlay-toggle=""
            >
              <CvIcon name={overlays ? "eyeOff" : "eye"} size={18} />
              {overlays ? l.controls.hideOverlay : l.controls.showOverlay}
            </button>
            <button
              type="button"
              onClick={() => setFocus((v) => !v)}
              aria-pressed={focus}
              className={`${CONTROL} ${CONTROL_KIND.neutral} ${FOCUS}`}
              data-pc-focus-toggle=""
            >
              <CvIcon name="layers" size={18} />
              {focus ? l.controls.exitFocus : l.controls.focus}
            </button>
            <button
              type="button"
              onClick={onRequestEnd}
              className={`${CONTROL} ${CONTROL_KIND.danger} ${FOCUS}`}
              data-pc-end=""
            >
              <CvIcon name="stop" size={18} />
              {l.controls.end}
            </button>
          </div>
        </div>

        {!focus ? (
          panelOpen ? (
            <aside
              aria-label={l.panel.title}
              className={`${PANEL} flex min-w-0 flex-col gap-[12px] self-start`}
              data-pc-panel="open"
            >
              <div className="flex items-center justify-between gap-[8px]">
                <h2 className="text-dashboard-title-m text-text-primary">{l.panel.title}</h2>
                <button
                  type="button"
                  onClick={() => setPanelOpen(false)}
                  aria-label={l.panel.collapse}
                  className={`flex size-[36px] items-center justify-center rounded-[10px] border border-neutral-iron text-text-primary ${FOCUS}`}
                  data-pc-panel-collapse=""
                >
                  <CvIcon name="chevR" size={18} className="rtl:rotate-180" />
                </button>
              </div>
              {noAnalysis ? (
                <p
                  className="text-dashboard-caption text-text-secondary"
                  data-pc-analysis-unavailable=""
                >
                  {l.panel.note}
                </p>
              ) : null}
              <ul className="flex flex-col gap-[8px]">
                {PRIMARY_METRICS.map((id) => (
                  <MetricRow key={id} id={id} reading={analysis.metrics[id]} copy={copy} />
                ))}
              </ul>
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={moreOpen}
                aria-controls="pc-secondary"
                className={`flex items-center justify-between rounded-[10px] px-[4px] py-[6px] text-dashboard-body-medium text-text-secondary ${FOCUS}`}
                data-pc-more=""
              >
                <span>{moreOpen ? l.panel.less : l.panel.more}</span>
                <span className="rounded-full bg-text-primary/8 px-[8px] text-dashboard-meta">
                  {SECONDARY_METRICS.length}
                </span>
              </button>
              {moreOpen ? (
                <ul id="pc-secondary" className="flex flex-col gap-[8px]" data-pc-secondary="">
                  {SECONDARY_METRICS.map((id) => (
                    <MetricRow key={id} id={id} reading={analysis.metrics[id]} copy={copy} />
                  ))}
                </ul>
              ) : null}
            </aside>
          ) : (
            <aside
              aria-label={l.panel.collapsedLabel}
              className={`${PANEL} flex items-center gap-[12px] self-start`}
              data-pc-panel="collapsed"
            >
              <button
                type="button"
                onClick={() => setPanelOpen(true)}
                aria-label={l.panel.expand}
                className={`flex size-[36px] items-center justify-center rounded-[10px] border border-neutral-iron text-text-primary ${FOCUS}`}
                data-pc-panel-expand=""
              >
                <CvIcon name="chevL" size={18} className="rtl:rotate-180" />
              </button>
              <ul className="flex items-center gap-[8px]" aria-label={l.panel.collapsedLabel}>
                {PRIMARY_METRICS.map((id) => (
                  <li key={id}>
                    <MetricBadge reading={analysis.metrics[id]} copy={copy} />
                    <span className="sr-only">{copy.metrics[id]}</span>
                  </li>
                ))}
              </ul>
            </aside>
          )
        ) : null}
      </div>

      {noAnalysis && !focus ? (
        <section className={`${PANEL} flex items-start gap-[12px]`} data-pc-engine-note="">
          <span aria-hidden="true" className="mt-[2px] text-text-secondary">
            <CvIcon name="info" size={20} />
          </span>
          <div className="flex min-w-0 flex-col gap-[2px]">
            <h2 className="text-dashboard-body-medium text-text-primary">
              {l.analysisUnavailable.title}
            </h2>
            <p className="text-dashboard-caption text-text-secondary">
              {l.analysisUnavailable.body}
            </p>
          </div>
        </section>
      ) : null}
      {!focus ? <PrivacyNote copy={copy} /> : null}
    </div>
  );
}
