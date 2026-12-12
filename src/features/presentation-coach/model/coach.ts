/*
 * AI Presentation Coach — frontend presentation model (Batch 06, Figma page 15 PC-00…PC-10).
 *
 * This is an ISOLATED INTERNAL BOUNDARY, not an approved external integration contract. It only
 * describes what the UI needs to render. The verified Computer Vision engine, owned by another
 * team member, will later be adapted to `AnalysisSnapshot` and `SessionReport`; until then the
 * production data is always `UNAVAILABLE_*`.
 *
 * Nothing here invents a score, a confidence threshold, a calibration rule or a recommendation.
 * Storage, retention, ownership and processing location of metrics are deliberately undefined:
 * no video recording, uploading or metric persistence exists or is enabled by default.
 */

/** Student journey inside the single `/presentation-coach` route (Figma PC-10). */
export type CoachStep = "overview" | "setup" | "live" | "report";

export const PRIMARY_METRICS = ["eyeContact", "bodyPosture", "handGestures"] as const;
export const SECONDARY_METRICS = ["headDirection", "shoulderAlignment", "bodyMovement"] as const;
export type PrimaryMetricId = (typeof PRIMARY_METRICS)[number];
export type SecondaryMetricId = (typeof SECONDARY_METRICS)[number];
export type MetricId = PrimaryMetricId | SecondaryMetricId;

/**
 * Qualitative level only. There is deliberately no number and no threshold: a level can exist
 * only when a verified engine supplies it (or a development fixture, labelled as sample data).
 */
export type MetricLevel = "good" | "acceptable" | "needsAttention";

/**
 * `unavailable` = no detection data. It is NEVER a performance level and never styled as poor
 * performance (neutral treatment, not the danger color).
 */
export type MetricReading =
  | { readonly status: "unavailable" }
  | { readonly status: "available"; readonly level: MetricLevel };

/** Where the data came from. `sample` is development-only and always labelled in the UI. */
export type AnalysisOrigin = "none" | "sample";

export interface AnalysisSnapshot {
  readonly origin: AnalysisOrigin;
  readonly metrics: Readonly<Record<MetricId, MetricReading>>;
  /** A single prioritized coaching message, or null when there is none. Never fabricated. */
  readonly coachingTip: string | null;
}

const UNAVAILABLE: MetricReading = { status: "unavailable" };

/** Production value: no Computer Vision engine is connected, so every indicator is unavailable. */
export const UNAVAILABLE_ANALYSIS: AnalysisSnapshot = {
  origin: "none",
  metrics: {
    eyeContact: UNAVAILABLE,
    bodyPosture: UNAVAILABLE,
    handGestures: UNAVAILABLE,
    headDirection: UNAVAILABLE,
    shoulderAlignment: UNAVAILABLE,
    bodyMovement: UNAVAILABLE,
  },
  coachingTip: null,
};

export interface TimelinePoint {
  /** Position in the session, 0–1. */
  readonly at: number;
  readonly level: MetricLevel;
}

export interface ReportSection {
  readonly id: string;
  readonly text: string;
}

/** Aggregated metrics for the report. Absent (`null`) = unavailable, never zero. */
export interface SessionAnalysis {
  readonly origin: AnalysisOrigin;
  readonly metrics: Readonly<Record<MetricId, MetricReading>>;
  readonly timeline: Readonly<Partial<Record<PrimaryMetricId, readonly TimelinePoint[]>>> | null;
  readonly strengths: readonly ReportSection[] | null;
  readonly improvements: readonly ReportSection[] | null;
  readonly recommendations: readonly ReportSection[] | null;
}

export const UNAVAILABLE_SESSION_ANALYSIS: SessionAnalysis = {
  origin: "none",
  metrics: UNAVAILABLE_ANALYSIS.metrics,
  timeline: null,
  strengths: null,
  improvements: null,
  recommendations: null,
};

/** What the user set up and what really happened: real, measured values only. */
export interface SessionSummary {
  readonly title: string;
  readonly targetMinutes: number | null;
  readonly elapsedMs: number;
  readonly cameraUsed: boolean;
  /** Real count of times the camera stopped on its own during the session. */
  readonly interruptions: number;
  readonly endedAt: Date;
}

/**
 * Internal data source seam. Production passes nothing and receives `UNAVAILABLE_*`; the future
 * engine adapter (frontend model only) or a development fixture implements it.
 */
export interface PresentationDataSource {
  readonly analysis: AnalysisSnapshot;
  /** Builds the post-session analysis for a finished session. */
  readonly report: (session: SessionSummary) => SessionAnalysis;
}

export const UNAVAILABLE_SOURCE: PresentationDataSource = {
  analysis: UNAVAILABLE_ANALYSIS,
  report: () => UNAVAILABLE_SESSION_ANALYSIS,
};

/** Calibration states from Figma PC-03. Without the engine only `unavailable` is real. */
export type CalibrationState =
  "unavailable" | "demoIdle" | "demoProgress" | "demoReady" | "demoFailed";

export const TARGET_DURATIONS_MIN = [5, 10, 15, 20] as const;

/** Session title limit: a UI constraint only. */
export const TITLE_MAX = 80;

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number): string => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export function isAnalysisAvailable(a: Pick<AnalysisSnapshot, "metrics">): boolean {
  return Object.values(a.metrics).some((m) => m.status === "available");
}

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? m));
}
