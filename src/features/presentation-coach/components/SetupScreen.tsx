"use client";

import { useId } from "react";

import { Button } from "@/shared/ui/Button";

import type { CameraSession } from "../hooks/useCameraSession";
import { TARGET_DURATIONS_MIN, TITLE_MAX, fill, type CalibrationState } from "../model/coach";

import { CameraPreview } from "./CameraPreview";
import { CvIcon } from "./CvIcon";
import { PrivacyNote } from "./Metrics";
import { CONTROL, CONTROL_KIND, FIELD, FOCUS, PANEL, type CoachCopy } from "./ui";

/*
 * Session Setup (Figma PC-02, PC-03). Calibration lives inside setup. Without the Computer Vision
 * engine it is explicitly unavailable (camera-only practice stays possible); the optional demo
 * is a clearly labelled demonstration that measures nothing.
 */

export interface SetupValues {
  title: string;
  targetMinutes: number | null;
}

export function SetupScreen({
  copy,
  camera,
  values,
  onValues,
  calibration,
  onCalibration,
  demoCalibration,
  onBack,
  onStart,
}: {
  copy: CoachCopy;
  camera: CameraSession;
  values: SetupValues;
  onValues: (v: SetupValues) => void;
  calibration: CalibrationState;
  onCalibration: (s: CalibrationState) => void;
  /** Development fixture only: enables the labelled calibration demonstration. */
  demoCalibration: boolean;
  onBack: () => void;
  onStart: () => void;
}) {
  const s = copy.setup;
  const ids = { title: useId(), duration: useId(), camera: useId(), help: useId() };
  const active = camera.status === "active";
  const requesting = camera.status === "requesting";
  const failed = !active && !requesting && camera.status !== "idle";

  return (
    <div className="flex flex-col gap-[24px]" data-pc-screen="setup">
      <header className="flex flex-col gap-[4px]">
        <h1 className="text-dashboard-title-l text-text-primary">{s.title}</h1>
        <p className="text-dashboard-body text-text-secondary">{s.subtitle}</p>
        <div>
          <button
            type="button"
            onClick={onBack}
            className={`text-dashboard-body-medium text-accent-electric-sky underline ${FOCUS}`}
            data-pc-back=""
          >
            {s.back}
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-[24px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <section aria-label={s.preview.label} className="flex min-w-0 flex-col gap-[12px]">
          <div
            className="relative aspect-video overflow-hidden rounded-[20px] border border-[#2f3031] bg-[#07080a]"
            data-pc-preview={active ? "on" : "off"}
          >
            {active ? (
              <CameraPreview stream={camera.stream} label={s.preview.label} />
            ) : (
              <div className="flex size-full flex-col items-center justify-center gap-[8px] p-[16px] text-center text-[#ffffff]">
                <CvIcon name="cameraOff" size={32} />
                <p className="text-dashboard-body">{s.preview.off}</p>
              </div>
            )}
          </div>
          <p
            role="status"
            className="text-dashboard-caption text-text-secondary"
            data-pc-camera-status={camera.status}
          >
            {s.status[camera.status]}
          </p>
          {failed ? (
            <div>
              <Button
                variant="secondary"
                onClick={() => void camera.start(camera.deviceId)}
                data-pc-retry=""
              >
                {s.retry}
              </Button>
            </div>
          ) : null}
          <section className={`${PANEL} flex flex-col gap-[6px]`}>
            <h2 className="text-dashboard-body-medium text-text-primary">{s.positioning.title}</h2>
            <p className="text-dashboard-caption text-text-secondary">{s.positioning.body}</p>
          </section>
        </section>

        <div className="flex min-w-0 flex-col gap-[16px]">
          <section className={`${PANEL} flex flex-col gap-[16px]`}>
            <div className="flex flex-col gap-[6px]">
              <label htmlFor={ids.title} className="text-dashboard-caption text-text-secondary">
                {s.titleLabel}
              </label>
              <input
                id={ids.title}
                type="text"
                value={values.title}
                maxLength={TITLE_MAX}
                placeholder={s.titlePlaceholder}
                aria-describedby={`${ids.title}-help`}
                onChange={(e) => onValues({ ...values, title: e.target.value })}
                className={`${FIELD} ${FOCUS}`}
                data-pc-title=""
              />
              <p
                id={`${ids.title}-help`}
                className="text-dashboard-caption text-text-muted-readable"
              >
                {fill(s.titleHelp, { max: TITLE_MAX })}
              </p>
            </div>
            <div className="flex flex-col gap-[6px]">
              <label htmlFor={ids.duration} className="text-dashboard-caption text-text-secondary">
                {s.durationLabel}
              </label>
              <select
                id={ids.duration}
                value={values.targetMinutes ?? ""}
                onChange={(e) =>
                  onValues({
                    ...values,
                    targetMinutes: e.target.value === "" ? null : Number(e.target.value),
                  })
                }
                className={`${FIELD} ${FOCUS}`}
                data-pc-duration=""
              >
                <option value="">{s.durationNone}</option>
                {TARGET_DURATIONS_MIN.map((m) => (
                  <option key={m} value={m}>
                    {fill(s.durationOption, { minutes: m })}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-[6px]">
              <label htmlFor={ids.camera} className="text-dashboard-caption text-text-secondary">
                {s.cameraLabel}
              </label>
              <select
                id={ids.camera}
                value={camera.deviceId ?? ""}
                disabled={!active || camera.devices.length === 0}
                onChange={(e) => void camera.selectDevice(e.target.value)}
                className={`${FIELD} ${FOCUS}`}
                data-pc-camera-select=""
              >
                {camera.devices.length === 0 ? (
                  <option value="">{active ? s.cameraNone : s.cameraDefault}</option>
                ) : (
                  camera.devices.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))
                )}
              </select>
            </div>
          </section>

          <section className={`${PANEL} flex flex-col gap-[12px]`}>
            <h2 className="text-dashboard-body-medium text-text-primary">{s.permission.title}</h2>
            <p className="text-dashboard-caption text-text-secondary">{s.permission.body}</p>
            {active ? (
              <button
                type="button"
                onClick={camera.stop}
                className={`${CONTROL} ${CONTROL_KIND.neutral} ${FOCUS}`}
                data-pc-camera-stop=""
              >
                <CvIcon name="cameraOff" size={18} />
                {s.permission.stop}
              </button>
            ) : (
              <Button
                onClick={() => void camera.start()}
                disabled={requesting}
                data-pc-camera-allow=""
              >
                {requesting ? s.permission.requesting : s.permission.allow}
              </Button>
            )}
          </section>

          <CalibrationCard
            copy={copy}
            state={calibration}
            onState={onCalibration}
            demo={demoCalibration}
          />

          <div className="flex flex-col gap-[8px]">
            <Button
              onClick={onStart}
              disabled={!active}
              aria-describedby={ids.help}
              data-pc-session-start=""
            >
              {s.startCameraOnly}
            </Button>
            <p id={ids.help} className="text-dashboard-caption text-text-secondary">
              {active ? s.cameraOnlyNote : s.startHelp}
            </p>
          </div>
        </div>
      </div>
      <PrivacyNote copy={copy} />
    </div>
  );
}

function CalibrationCard({
  copy,
  state,
  onState,
  demo,
}: {
  copy: CoachCopy;
  state: CalibrationState;
  onState: (s: CalibrationState) => void;
  demo: boolean;
}) {
  const c = copy.setup.calibration;
  return (
    <section className={`${PANEL} flex flex-col gap-[10px]`} data-pc-calibration={state}>
      <h2 className="text-dashboard-body-medium text-text-primary">{c.title}</h2>
      {!demo || state === "unavailable" ? (
        <p className="text-dashboard-caption text-text-secondary">{c.unavailable}</p>
      ) : null}
      {demo ? (
        <div className="flex flex-col gap-[8px]">
          <p className="w-fit rounded-sm border border-dashed border-text-secondary px-[10px] py-[4px] text-dashboard-caption text-text-secondary">
            {c.demoBadge}
          </p>
          <p role="status" className="text-dashboard-caption text-text-primary">
            {state === "demoProgress"
              ? c.demoProgress
              : state === "demoReady"
                ? c.demoReady
                : state === "demoFailed"
                  ? c.demoFailed
                  : c.demoIdle}
          </p>
          <div className="flex flex-wrap gap-[8px]">
            {state === "demoIdle" || state === "unavailable" ? (
              <Button variant="secondary" onClick={() => onState("demoProgress")}>
                {c.start}
              </Button>
            ) : null}
            {state === "demoProgress" ? (
              <>
                <Button variant="secondary" onClick={() => onState("demoReady")}>
                  {c.next}
                </Button>
                <Button variant="secondary" onClick={() => onState("demoFailed")}>
                  {c.fail}
                </Button>
              </>
            ) : null}
            {state === "demoFailed" || state === "demoReady" ? (
              <Button variant="secondary" onClick={() => onState("demoProgress")}>
                {c.retry}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
