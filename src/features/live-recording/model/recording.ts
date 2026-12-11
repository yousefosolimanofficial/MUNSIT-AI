/*
 * Live Recording model (Roadmap Phase 12, Batch 03). Pure functions and types only.
 *
 * No backend contract exists for saving, uploading, transcribing or analysing a recording, so the
 * production route always resolves `UNAVAILABLE_RECORDING_SOURCE`. The development demo records
 * audio locally in the browser (MediaRecorder) and never uploads it.
 */

export type RecordingPhase = "idle" | "requesting" | "recording" | "paused" | "stopped";

/** Why recording cannot start or had to stop. */
export type RecordingError = "permission" | "noMic" | "unsupported" | "interrupted";

/** Status pill states (Figma `Recording Status` 2313:325). */
export type RecordingStatus = "idle" | "recording" | "paused" | "saving" | "saved" | "error";

export interface RecordingContext {
  readonly courses: readonly { readonly id: string; readonly name: string }[];
  readonly courseId: string;
  readonly lectureName: string;
}

export interface RecordingNote {
  readonly id: string;
  /** Recording time (ms) when the note was added. */
  readonly atMs: number;
  readonly text: string;
}

export interface RecordingResult {
  readonly url: string;
  readonly durationMs: number;
  readonly mimeType: string;
  readonly sizeBytes: number;
}

export type RecordingPageState =
  { readonly kind: "unavailable" } | { readonly kind: "ready"; readonly context: RecordingContext };

export interface RecordingSource {
  readonly kind: "unavailable";
}

export const UNAVAILABLE_RECORDING_SOURCE: RecordingSource = { kind: "unavailable" };

export async function resolveRecording(source: RecordingSource): Promise<RecordingPageState> {
  return { kind: source.kind };
}

export function statusOf(phase: RecordingPhase, error: RecordingError | null): RecordingStatus {
  if (error !== null && error !== "interrupted") return "error";
  if (phase === "recording") return "recording";
  if (phase === "paused") return "paused";
  return "idle";
}

/** `HH:MM:SS` (Figma timer `00:12:35`). Negative and NaN inputs clamp to zero. */
export function formatTimer(ms: number): string {
  const total = Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 1000) : 0;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

/** `MM:SS` stamp for notes (Figma `06:25`); hours are folded in past one hour (`75:10`). */
export function formatStamp(ms: number): string {
  const total = Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 1000) : 0;
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Maps a getUserMedia / MediaRecorder failure to the designed error card. */
export function errorFromException(err: unknown): RecordingError {
  const name = err instanceof Error || err instanceof DOMException ? err.name : "";
  if (name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError") {
    return "permission";
  }
  if (
    name === "NotFoundError" ||
    name === "OverconstrainedError" ||
    name === "NotReadableError" ||
    name === "DevicesNotFoundError"
  ) {
    return "noMic";
  }
  return "unsupported";
}

/** Number of waveform bars (Figma Wide 1000 px ≈ 48 bars of 3 px with 4 px gaps). */
export const WAVEFORM_BARS = 48;

/** Converts analyser bytes (0–255, 128 = silence) to `count` levels in [0, 1]. */
export function levelsFromTimeDomain(data: ArrayLike<number>, count: number): number[] {
  const out: number[] = [];
  if (data.length === 0 || count <= 0) return out;
  const size = Math.max(1, Math.floor(data.length / count));
  for (let i = 0; i < count; i++) {
    let peak = 0;
    for (let j = i * size; j < Math.min(data.length, (i + 1) * size); j++) {
      const v = Math.abs((data[j] ?? 128) - 128) / 128;
      if (v > peak) peak = v;
    }
    out.push(Math.min(1, peak * 2.2));
  }
  return out;
}

/** Size label with Latin numerals (numerals stay LTR in both locales). */
export function formatBytes(bytes: number): string {
  const kb = bytes / 1024;
  const unit = kb >= 1024 ? "MB" : "KB";
  const value = kb >= 1024 ? kb / 1024 : kb;
  return `${new Intl.NumberFormat("en", { maximumFractionDigits: 1 }).format(value)} ${unit}`;
}
