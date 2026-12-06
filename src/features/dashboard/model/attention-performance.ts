import type { SectionState } from "./activity-goals";

/*
 * Needs Attention and Performance Chart models (Dashboard D6). Presentation types only: nothing
 * here calls a backend, and no backend contract exists yet. The production route never builds
 * these states, so it shows no weak topics and no scores. Missing data is never read as "0%" or
 * "no weak topics". The Figma examples live only in `attention-performance.fixture.ts`.
 */

/** Topic level, classified by the data source (never inside the component). */
export type TopicLevel = "weak" | "medium";

export interface AttentionTopic {
  readonly id: string;
  readonly name: string;
  /** Course line, from the data source. */
  readonly course: string;
  /** Understanding percentage 0–100, from the data source. */
  readonly understanding: number;
  readonly level: TopicLevel;
}

/** Owner decision 2026-12-06: at most three topics, in the order the data source gives. */
export const MAX_ATTENTION_TOPICS = 3;

export type NeedsAttentionState = SectionState<AttentionTopic>;

export interface PerformancePoint {
  /** Week number from the data source (labels "أسبوع n" / "Week n"). */
  readonly week: number;
  /** Score on the series domain. */
  readonly score: number;
}

export interface PerformanceSeries {
  /** Explicit plot domain. The Figma fixture uses 40–100; real data waits for the contract. */
  readonly domain: { readonly min: number; readonly max: number };
  /** Y-axis ticks, top to bottom; the first is `max`, the last is `min`. */
  readonly ticks: readonly number[];
  /** Chronological points; no point is ever invented for a missing week. */
  readonly points: readonly PerformancePoint[];
}

export type PerformanceState =
  | { readonly status: "loading" }
  | { readonly status: "unavailable" }
  | { readonly status: "ready"; readonly series: PerformanceSeries };

/**
 * A series is drawable only when its domain and every point are valid. Values outside the domain
 * are NOT clamped: the series is rejected and the card shows Unavailable (owner rule, D6).
 */
export function isDrawableSeries(series: PerformanceSeries): boolean {
  const { min, max } = series.domain;
  if (!Number.isFinite(min) || !Number.isFinite(max) || min >= max) return false;
  if (series.ticks.length < 2) return false;
  if (series.ticks[0] !== max || series.ticks[series.ticks.length - 1] !== min) return false;
  if (series.ticks.some((t) => !Number.isFinite(t) || t < min || t > max)) return false;
  if (series.points.length === 0) return false;
  let previous = -Infinity;
  for (const p of series.points) {
    if (!Number.isInteger(p.week) || p.week <= previous) return false;
    if (!Number.isFinite(p.score) || p.score < min || p.score > max) return false;
    previous = p.week;
  }
  return true;
}

/**
 * Monotone cubic path (Fritsch–Carlson) through the given points, sorted by x. It never overshoots
 * the supplied values: between two points the curve stays within their y range.
 */
export function monotonePath(points: readonly { x: number; y: number }[]): string {
  const n = points.length;
  const first = points[0];
  if (!first) return "";
  if (n === 1) return `M${first.x},${first.y}`;
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (!a || !b) return "";
    dx.push(b.x - a.x);
    slope.push((b.y - a.y) / (b.x - a.x));
  }
  const tangent: number[] = new Array<number>(n).fill(0);
  tangent[0] = slope[0] ?? 0;
  tangent[n - 1] = slope[n - 2] ?? 0;
  for (let i = 1; i < n - 1; i++) {
    const s0 = slope[i - 1] ?? 0;
    const s1 = slope[i] ?? 0;
    tangent[i] = s0 * s1 <= 0 ? 0 : (s0 + s1) / 2;
  }
  for (let i = 0; i < n - 1; i++) {
    const s = slope[i] ?? 0;
    if (s === 0) {
      tangent[i] = 0;
      tangent[i + 1] = 0;
      continue;
    }
    const a = (tangent[i] ?? 0) / s;
    const b = (tangent[i + 1] ?? 0) / s;
    const h = a * a + b * b;
    if (h > 9) {
      const t = 3 / Math.sqrt(h);
      tangent[i] = t * a * s;
      tangent[i + 1] = t * b * s;
    }
  }
  let d = `M${first.x},${first.y}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const h = dx[i] ?? 0;
    if (!p0 || !p1) break;
    const c1x = p0.x + h / 3;
    const c1y = p0.y + ((tangent[i] ?? 0) * h) / 3;
    const c2x = p1.x - h / 3;
    const c2y = p1.y - ((tangent[i + 1] ?? 0) * h) / 3;
    d += ` C${c1x},${c1y} ${c2x},${c2y} ${p1.x},${p1.y}`;
  }
  return d;
}
