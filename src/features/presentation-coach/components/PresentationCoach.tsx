"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useNavigationGuard } from "@/shared/hooks/useNavigationGuard";

import { useCameraSession } from "../hooks/useCameraSession";
import { useSessionTimer } from "../hooks/useSessionTimer";
import {
  UNAVAILABLE_SOURCE,
  type CalibrationState,
  type CoachStep,
  type PresentationDataSource,
  type SessionAnalysis,
  type SessionSummary,
} from "../model/coach";

import { EndSessionDialog } from "./EndSessionDialog";
import { LiveScreen } from "./LiveScreen";
import { OverviewScreen } from "./OverviewScreen";
import { ReportScreen } from "./ReportScreen";
import { SetupScreen, type SetupValues } from "./SetupScreen";
import type { CoachCopy } from "./ui";

/*
 * AI Presentation Coach flow (Figma PC-10): Overview → Session Setup → Live Practice → End
 * Session confirmation → Performance Report → Practice Again, on the single `/presentation-coach`
 * route.
 *
 * Production passes no `source`, so every indicator is unavailable (no Computer Vision engine is
 * connected). The development fixture passes `SAMPLE_SOURCE` and `demoCalibration`; both are
 * labelled as sample / demonstration in the UI.
 *
 * Camera: never started on load; released when the session ends, is cancelled (Back), when the
 * user leaves the page, and on unmount (see `useCameraSession`). The stream is local only.
 */

export function PresentationCoach({
  copy,
  locale,
  source = UNAVAILABLE_SOURCE,
  demoCalibration = false,
}: {
  copy: CoachCopy;
  locale: string;
  source?: PresentationDataSource;
  demoCalibration?: boolean;
}) {
  const camera = useCameraSession();
  const timer = useSessionTimer();
  const [step, setStep] = useState<CoachStep>("overview");
  const [values, setValues] = useState<SetupValues>({ title: "", targetMinutes: null });
  const [calibration, setCalibration] = useState<CalibrationState>(
    demoCalibration ? "demoIdle" : "unavailable",
  );
  const [paused, setPaused] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [interruptions, setInterruptions] = useState(0);
  const [result, setResult] = useState<{
    summary: SessionSummary;
    analysis: SessionAnalysis;
  } | null>(null);
  const droppedRef = useRef(false);

  const { stop: stopCamera, start: startCamera } = camera;

  // Leaving a live session (any in-app link or Back) asks first; the camera is released on leave.
  useNavigationGuard({ when: step === "live", kind: "unsaved", onLeave: stopCamera });

  // The camera stopping by itself pauses the timer and puts the session in the paused state.
  useEffect(() => {
    if (step !== "live") return;
    if (camera.status === "disconnected" && !droppedRef.current) {
      droppedRef.current = true;
      timer.pause();
      setPaused(true);
      setInterruptions((n) => n + 1);
    }
    if (camera.status === "active") droppedRef.current = false;
  }, [camera.status, step, timer]);

  const goOverview = useCallback(() => {
    stopCamera();
    timer.reset();
    setPaused(false);
    setStep("overview");
  }, [stopCamera, timer]);

  const startSession = () => {
    timer.reset();
    timer.start();
    setPaused(false);
    setInterruptions(0);
    droppedRef.current = false;
    setStep("live");
  };

  const pause = () => {
    timer.pause();
    setPaused(true);
  };
  const resume = () => {
    if (camera.status !== "active") return;
    timer.resume();
    setPaused(false);
  };

  const finish = () => {
    const elapsedMs = timer.readNow();
    timer.pause();
    stopCamera();
    const summary: SessionSummary = {
      title: values.title,
      targetMinutes: values.targetMinutes,
      elapsedMs,
      cameraUsed: true,
      interruptions,
      endedAt: new Date(),
    };
    setResult({ summary, analysis: source.report(summary) });
    setConfirmEnd(false);
    setPaused(false);
    setStep("report");
  };

  const again = () => {
    timer.reset();
    setResult(null);
    setStep("setup");
  };

  return (
    <div className="flex flex-col gap-[24px]" data-pc-root={step}>
      {step === "overview" ? (
        <OverviewScreen
          copy={copy}
          sample={source.analysis.origin === "sample"}
          onStart={() => setStep("setup")}
        />
      ) : null}
      {step === "setup" ? (
        <SetupScreen
          copy={copy}
          camera={camera}
          values={values}
          onValues={setValues}
          calibration={calibration}
          onCalibration={setCalibration}
          demoCalibration={demoCalibration}
          onBack={goOverview}
          onStart={startSession}
        />
      ) : null}
      {step === "live" ? (
        <>
          <LiveScreen
            copy={copy}
            camera={camera}
            analysis={source.analysis}
            elapsedMs={timer.elapsedMs}
            targetMinutes={values.targetMinutes}
            paused={paused}
            onPause={pause}
            onResume={resume}
            onRequestEnd={() => setConfirmEnd(true)}
            onReconnect={() => void startCamera(camera.deviceId)}
          />
          <EndSessionDialog
            open={confirmEnd}
            onOpenChange={setConfirmEnd}
            onConfirm={finish}
            copy={copy}
          />
        </>
      ) : null}
      {step === "report" && result ? (
        <ReportScreen
          copy={copy}
          locale={locale}
          summary={result.summary}
          analysis={result.analysis}
          onAgain={again}
          onOverview={goOverview}
        />
      ) : null}
    </div>
  );
}
