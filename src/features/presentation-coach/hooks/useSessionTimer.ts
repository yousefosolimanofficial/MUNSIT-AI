"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/*
 * Session timer. Elapsed time is always computed from `performance.now()` (monotonic), never by
 * counting interval ticks, so it stays accurate when the tab is throttled. The state interval
 * only refreshes the display.
 */

export interface SessionTimer {
  readonly elapsedMs: number;
  readonly running: boolean;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  /** Exact elapsed time right now (use when ending a session). */
  readNow: () => number;
}

const TICK_MS = 250;

export function useSessionTimer(): SessionTimer {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [running, setRunning] = useState(false);
  const baseRef = useRef(0);
  const segmentRef = useRef<number | null>(null);

  const readNow = useCallback(
    () =>
      baseRef.current + (segmentRef.current === null ? 0 : performance.now() - segmentRef.current),
    [],
  );

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setElapsedMs(readNow()), TICK_MS);
    return () => clearInterval(id);
  }, [running, readNow]);

  const resume = useCallback(() => {
    if (segmentRef.current !== null) return;
    segmentRef.current = performance.now();
    setRunning(true);
  }, []);

  const pause = useCallback(() => {
    if (segmentRef.current === null) return;
    baseRef.current += performance.now() - segmentRef.current;
    segmentRef.current = null;
    setElapsedMs(baseRef.current);
    setRunning(false);
  }, []);

  const reset = useCallback(() => {
    baseRef.current = 0;
    segmentRef.current = null;
    setElapsedMs(0);
    setRunning(false);
  }, []);

  return { elapsedMs, running, start: resume, pause, resume, reset, readNow };
}
