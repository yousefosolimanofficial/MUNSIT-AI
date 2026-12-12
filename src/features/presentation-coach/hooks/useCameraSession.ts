"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/*
 * Local camera for Presentation Coach (Batch 06).
 *
 * - Nothing starts automatically: the camera is requested only from `start()` / `selectDevice()`,
 *   which the UI calls from a user gesture.
 * - The stream stays in the browser and is only attached to a <video>. It is never recorded,
 *   uploaded or analysed here.
 * - Every track is stopped on `stop()`, on unmount and on `pagehide` (route change, tab close).
 * - A track ending by itself (unplugged, revoked, taken by another app) becomes `disconnected`.
 */

export type CameraStatus =
  | "idle"
  | "requesting"
  | "active"
  | "denied"
  | "notFound"
  | "inUse"
  | "unsupported"
  | "disconnected"
  | "error";

export interface CameraDevice {
  readonly id: string;
  readonly label: string;
}

export interface CameraSession {
  readonly status: CameraStatus;
  readonly stream: MediaStream | null;
  readonly devices: readonly CameraDevice[];
  readonly deviceId: string | null;
  start: (deviceId?: string | null) => Promise<void>;
  selectDevice: (id: string) => Promise<void>;
  stop: () => void;
}

function supported(): boolean {
  return (
    typeof navigator !== "undefined" && typeof navigator.mediaDevices?.getUserMedia === "function"
  );
}

const subscribeNever = (): (() => void) => () => undefined;

function statusFromError(error: unknown): CameraStatus {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "denied";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "notFound";
  if (name === "NotReadableError" || name === "AbortError") return "inUse";
  return "error";
}

async function listCameras(): Promise<CameraDevice[]> {
  if (typeof navigator.mediaDevices?.enumerateDevices !== "function") return [];
  const all = await navigator.mediaDevices.enumerateDevices();
  return all
    .filter((d) => d.kind === "videoinput" && d.deviceId !== "")
    .map((d, i) => ({ id: d.deviceId, label: d.label || String(i + 1) }));
}

export function useCameraSession(): CameraSession {
  const [status, setStatus] = useState<CameraStatus>("idle");
  // Support is only known in the browser; the server snapshot (`true`) keeps hydration equal.
  const canUseCamera = useSyncExternalStore(subscribeNever, supported, () => true);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [devices, setDevices] = useState<readonly CameraDevice[]>([]);
  const [deviceId, setDeviceId] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  /** Incremented by every request and by stop(): a late `getUserMedia` result is discarded. */
  const requestRef = useRef(0);
  const intentionalRef = useRef(false);

  const release = useCallback(() => {
    intentionalRef.current = true;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setStream(null);
  }, []);

  const refreshDevices = useCallback(async () => {
    try {
      setDevices(await listCameras());
    } catch {
      setDevices([]);
    }
  }, []);

  const start = useCallback(
    async (wanted?: string | null) => {
      if (!supported()) {
        setStatus("unsupported");
        return;
      }
      const ticket = ++requestRef.current;
      release();
      setStatus("requesting");
      try {
        const next = await navigator.mediaDevices.getUserMedia({
          video: wanted ? { deviceId: { exact: wanted } } : true,
          audio: false,
        });
        if (ticket !== requestRef.current) {
          next.getTracks().forEach((t) => t.stop());
          return;
        }
        intentionalRef.current = false;
        streamRef.current = next;
        const track = next.getVideoTracks()[0];
        track?.addEventListener("ended", () => {
          if (intentionalRef.current || streamRef.current !== next) return;
          next.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
          setStream(null);
          setStatus("disconnected");
        });
        setStream(next);
        setDeviceId(track?.getSettings().deviceId ?? wanted ?? null);
        setStatus("active");
        await refreshDevices();
      } catch (error) {
        if (ticket !== requestRef.current) return;
        setStatus(statusFromError(error));
      }
    },
    [release, refreshDevices],
  );

  const selectDevice = useCallback((id: string) => start(id), [start]);

  const stop = useCallback(() => {
    requestRef.current += 1;
    release();
    setStatus("idle");
  }, [release]);

  // Refresh the device list when cameras are plugged in or out; an active camera that vanished is
  // reported by its track's `ended` event.
  useEffect(() => {
    if (!supported()) return;
    const media = navigator.mediaDevices;
    const onChange = () => {
      if (streamRef.current !== null) void refreshDevices();
    };
    media.addEventListener?.("devicechange", onChange);
    return () => media.removeEventListener?.("devicechange", onChange);
  }, [refreshDevices]);

  // Release on tab close / bfcache entry and on unmount.
  useEffect(() => {
    const onHide = () => {
      requestRef.current += 1;
      release();
    };
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      requestRef.current += 1;
      release();
    };
  }, [release]);

  return {
    status: canUseCamera ? status : "unsupported",
    stream,
    devices,
    deviceId,
    start,
    selectDevice,
    stop,
  };
}
