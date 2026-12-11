"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  errorFromException,
  levelsFromTimeDomain,
  WAVEFORM_BARS,
  type RecordingError,
  type RecordingPhase,
  type RecordingResult,
} from "../model/recording";

/*
 * Development-only local audio recorder (Phase 12, Batch 03).
 *
 * - Nothing starts automatically: the microphone is requested only from `start()` or
 *   `requestPermission()`, both called from a user gesture.
 * - Audio stays in the browser (a Blob object URL). Nothing is uploaded, transcribed or analysed.
 * - Every microphone track, the AudioContext and the animation loop are released when recording
 *   stops, when `discard()` runs and when the component unmounts (route change, tab close).
 */

export interface MicDevice {
  readonly id: string;
  readonly label: string;
}

export type PermissionState = "unknown" | "granted" | "prompt" | "denied";

export interface LocalRecorder {
  readonly phase: RecordingPhase;
  readonly error: RecordingError | null;
  readonly elapsedMs: number;
  /** Waveform levels in [0, 1]; empty while not recording. */
  readonly levels: readonly number[];
  readonly devices: readonly MicDevice[];
  readonly deviceId: string | null;
  readonly permission: PermissionState;
  readonly result: RecordingResult | null;
  readonly supported: boolean;
  start: () => Promise<void>;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  discard: () => void;
  requestPermission: () => Promise<void>;
  selectDevice: (id: string | null) => void;
  clearError: () => void;
}

const TICK_MS = 250;

function elapsedOf(base: number, segmentStart: number | null): number {
  return base + (segmentStart === null ? 0 : performance.now() - segmentStart);
}
const LEVEL_INTERVAL_MS = 80;

function isSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function" &&
    typeof window.MediaRecorder === "function"
  );
}

async function listDevices(): Promise<MicDevice[]> {
  if (typeof navigator.mediaDevices?.enumerateDevices !== "function") return [];
  const all = await navigator.mediaDevices.enumerateDevices();
  return all
    .filter((d) => d.kind === "audioinput" && d.deviceId !== "" && d.deviceId !== "default")
    .map((d) => ({ id: d.deviceId, label: d.label }));
}

export function useLocalRecorder(): LocalRecorder {
  const [phase, setPhase] = useState<RecordingPhase>("idle");
  const [error, setError] = useState<RecordingError | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [levels, setLevels] = useState<readonly number[]>([]);
  const [devices, setDevices] = useState<readonly MicDevice[]>([]);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [permission, setPermission] = useState<PermissionState>("unknown");
  const [result, setResult] = useState<RecordingResult | null>(null);
  const [supported] = useState(isSupported);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  /** Accumulated time before the current running segment, and the segment start. */
  const baseRef = useRef(0);
  const segmentRef = useRef<number | null>(null);
  const urlRef = useRef<string | null>(null);

  const stopLoops = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (tickRef.current !== null) clearInterval(tickRef.current);
    tickRef.current = null;
  }, []);

  /** Releases the microphone and audio graph. Safe to call repeatedly. */
  const release = useCallback(() => {
    stopLoops();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    const ctx = audioRef.current;
    audioRef.current = null;
    if (ctx && ctx.state !== "closed") void ctx.close().catch(() => undefined);
  }, [stopLoops]);

  const revoke = useCallback(() => {
    if (urlRef.current !== null) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
  }, []);

  // Read the permission state without prompting (where the Permissions API supports it).
  useEffect(() => {
    let cancelled = false;
    const query = navigator.permissions?.query;
    if (typeof query !== "function") return;
    query
      .call(navigator.permissions, { name: "microphone" as PermissionName })
      .then((status) => {
        if (cancelled) return;
        setPermission(status.state);
        status.onchange = () => setPermission(status.state);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  // Unmount: stop recording, release the microphone and free the object URL.
  useEffect(
    () => () => {
      const rec = recorderRef.current;
      recorderRef.current = null;
      if (rec && rec.state !== "inactive") {
        rec.ondataavailable = null;
        rec.onstop = null;
        rec.stop();
      }
      release();
      revoke();
    },
    [release, revoke],
  );

  const startTicking = useCallback(() => {
    stopLoops();
    tickRef.current = setInterval(
      () => setElapsedMs(elapsedOf(baseRef.current, segmentRef.current)),
      TICK_MS,
    );
    const analyser = audioRef.current ? findAnalyser(audioRef.current) : null;
    if (analyser === null) return;
    const data = new Uint8Array(analyser.fftSize);
    let last = 0;
    const loop = (t: number) => {
      if (t - last >= LEVEL_INTERVAL_MS) {
        last = t;
        analyser.getByteTimeDomainData(data);
        setLevels(levelsFromTimeDomain(data, WAVEFORM_BARS));
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  }, [stopLoops]);

  const finish = useCallback(
    (mimeType: string) => {
      const blob = new Blob(chunksRef.current, { type: mimeType || "audio/webm" });
      chunksRef.current = [];
      revoke();
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      const durationMs = elapsedOf(baseRef.current, segmentRef.current);
      baseRef.current = durationMs;
      segmentRef.current = null;
      setElapsedMs(durationMs);
      setLevels([]);
      setResult({ url, durationMs, mimeType: blob.type, sizeBytes: blob.size });
      setPhase("stopped");
      release();
    },
    [release, revoke],
  );

  const start = useCallback(async () => {
    if (!isSupported()) {
      setError("unsupported");
      return;
    }
    setError(null);
    setPhase("requesting");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: deviceId === null ? true : { deviceId: { exact: deviceId } },
      });
    } catch (err) {
      const kind = errorFromException(err);
      if (kind === "permission") setPermission("denied");
      setError(kind);
      setPhase("idle");
      return;
    }
    setPermission("granted");
    streamRef.current = stream;
    void listDevices()
      .then(setDevices)
      .catch(() => undefined);

    try {
      const AudioCtor = window.AudioContext;
      if (typeof AudioCtor === "function") {
        const ctx = new AudioCtor();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        ctx.createMediaStreamSource(stream).connect(analyser);
        ANALYSERS.set(ctx, analyser);
        audioRef.current = ctx;
      }
    } catch {
      audioRef.current = null; // The waveform stays flat; recording still works.
    }

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream);
    } catch (err) {
      release();
      setError(errorFromException(err));
      setPhase("idle");
      return;
    }
    recorderRef.current = recorder;
    chunksRef.current = [];
    revoke();
    setResult(null);
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => finish(recorder.mimeType);
    for (const track of stream.getAudioTracks()) {
      track.onended = () => {
        // Device unplugged or revoked: keep what was recorded and show the interruption.
        if (recorderRef.current?.state !== "inactive") {
          setError("interrupted");
          recorderRef.current?.stop();
        }
      };
    }
    baseRef.current = 0;
    segmentRef.current = performance.now();
    setElapsedMs(0);
    recorder.start(1000);
    setPhase("recording");
    startTicking();
  }, [deviceId, finish, release, revoke, startTicking]);

  const pause = useCallback(() => {
    const rec = recorderRef.current;
    if (rec?.state !== "recording") return;
    rec.pause();
    baseRef.current = elapsedOf(baseRef.current, segmentRef.current);
    segmentRef.current = null;
    stopLoops();
    setElapsedMs(baseRef.current);
    setLevels([]);
    setPhase("paused");
  }, [stopLoops]);

  const resume = useCallback(() => {
    const rec = recorderRef.current;
    if (rec?.state !== "paused") return;
    rec.resume();
    segmentRef.current = performance.now();
    setPhase("recording");
    startTicking();
  }, [startTicking]);

  const stop = useCallback(() => {
    const rec = recorderRef.current;
    if (rec === null || rec.state === "inactive") return;
    if (rec.state === "recording") {
      baseRef.current = elapsedOf(baseRef.current, segmentRef.current);
      segmentRef.current = null;
    }
    stopLoops();
    rec.stop(); // `onstop` builds the Blob and releases the microphone.
  }, [stopLoops]);

  const discard = useCallback(() => {
    const rec = recorderRef.current;
    recorderRef.current = null;
    if (rec && rec.state !== "inactive") {
      rec.onstop = null;
      rec.stop();
    }
    release();
    revoke();
    chunksRef.current = [];
    baseRef.current = 0;
    segmentRef.current = null;
    setResult(null);
    setElapsedMs(0);
    setLevels([]);
    setError(null);
    setPhase("idle");
  }, [release, revoke]);

  const requestPermission = useCallback(async () => {
    if (!isSupported()) {
      setError("unsupported");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Permission only: the stream is released immediately, nothing is recorded.
      stream.getTracks().forEach((t) => t.stop());
      setPermission("granted");
      setError(null);
      setDevices(await listDevices());
    } catch (err) {
      const kind = errorFromException(err);
      if (kind === "permission") setPermission("denied");
      setError(kind);
    }
  }, []);

  const selectDevice = useCallback((id: string | null) => setDeviceId(id), []);
  const clearError = useCallback(() => setError(null), []);

  return {
    phase,
    error,
    elapsedMs,
    levels,
    devices,
    deviceId,
    permission,
    result,
    supported,
    start,
    pause,
    resume,
    stop,
    discard,
    requestPermission,
    selectDevice,
    clearError,
  };
}

/** Analyser per AudioContext (kept outside React state; released with the context). */
const ANALYSERS = new WeakMap<AudioContext, AnalyserNode>();

function findAnalyser(ctx: AudioContext): AnalyserNode | null {
  return ANALYSERS.get(ctx) ?? null;
}
