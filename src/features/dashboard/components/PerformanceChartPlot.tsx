"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

import { monotonePath, type PerformanceSeries } from "../model/attention-performance";

/*
 * Performance Chart plot (Dashboard D6): a hand-written SVG, no charting library. Figma component
 * sets `Performance Chart / Desktop` `2222:407`, `/ Tablet`, `/ Mobile` (`Week=7`, `Week=4`).
 * Values: docs/design-values.md §18 (D6).
 *
 * Geometry (Figma, per plot width W):
 * - Desktop and Tablet (`rail:` and up): 250 high. Y labels 36 wide at x 0; grid x 44 → W − 12;
 *   points x 60 → W − 28; grid y 14 (max) → 206 (min); week labels "أسبوع n" 56 wide, top 226.
 * - Mobile: 230 high. Y labels 22 wide; grid x 30 → W − 12; points x 46 → W − 28; grid y 14 → 186;
 *   week labels: the digit only, 20 wide, top 206.
 * - Grid 1px White 7%. Line 3px Sky, monotone (never overshoots). Area: Sky 32% → 0%. Points 8:
 *   Ink fill, 2px Sky. Selected: halo 26 Sky 22%, dot 12 white with a 3px Sky stroke, dashed guide
 *   1px Sky 45% (4 / 4) to the baseline; its week label is Sky.
 * - Tooltip 66 × 60 (Graphite, 1px Sky 50%, radius 10, padding 8 / 12, shadow 0 6 16 black 45%):
 *   value `Dashboard/Stat Small`, week `Dashboard/Caption` secondary; centred on the point,
 *   78 above it, kept inside the plot.
 *
 * Direction: time runs LEFT TO RIGHT in Arabic and English (owner decision); the plot is
 * `dir="ltr"`, and ← / → move to the previous / next week in both locales.
 *
 * Interaction (informational only; no navigation, no mutation): pointer hover and touch select the
 * nearest week; the plot is one focusable slider (Home / End / ← / →) whose value text is the
 * selected week and score. The default selection is the most recent week. The SVG is hidden from
 * assistive technology: the card's visually hidden table is the complete alternative.
 * No animation, so nothing changes under reduced motion. The box height is set in CSS per
 * breakpoint so the server render has the right height before the geometry is measured.
 */

interface Geometry {
  height: number;
  yLabelWidth: number;
  gridX0: number;
  firstX: number;
  endInset: number;
  gridTop: number;
  gridBottom: number;
  xLabelTop: number;
  xLabelWidth: number;
}

const DESKTOP: Geometry = {
  height: 250,
  yLabelWidth: 36,
  gridX0: 44,
  firstX: 60,
  endInset: 28,
  gridTop: 14,
  gridBottom: 206,
  xLabelTop: 226,
  xLabelWidth: 56,
};

const MOBILE: Geometry = {
  height: 230,
  yLabelWidth: 22,
  gridX0: 30,
  firstX: 46,
  endInset: 28,
  gridTop: 14,
  gridBottom: 186,
  xLabelTop: 206,
  xLabelWidth: 20,
};

/** Tablet breakpoint (`rail:` = 45rem) — the Mobile geometry applies below it. */
const RAIL_QUERY = "(min-width: 45rem)";
const TOOLTIP = { width: 66, height: 60, above: 78 };

export interface PerformanceChartPlotProps {
  series: PerformanceSeries;
  /** Accessible name source (the card title id). */
  labelledBy: string;
  /** Week label template with `{week}` ("أسبوع {week}"). */
  weekLabel: string;
  /** Development-only reference: the initially selected week (Figma frame shows week 7). */
  initialWeek?: number;
}

export function PerformanceChartPlot({
  series,
  labelledBy,
  weekLabel,
  initialWeek,
}: PerformanceChartPlotProps) {
  const gradientId = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(558);
  const [wide, setWide] = useState(true);
  const lastIndex = series.points.length - 1;
  const initialIndex = Math.max(
    0,
    series.points.findIndex((p) => p.week === initialWeek),
  );
  const [selected, setSelected] = useState(initialWeek === undefined ? lastIndex : initialIndex);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const media = window.matchMedia(RAIL_QUERY);
    const update = () => {
      setWidth(el.clientWidth);
      setWide(media.matches);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    media.addEventListener("change", update);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", update);
    };
  }, []);

  const g = wide ? DESKTOP : MOBILE;
  const { min, max } = series.domain;
  const lastX = width - g.endInset;
  const step = series.points.length > 1 ? (lastX - g.firstX) / (series.points.length - 1) : 0;
  const yOf = (v: number) => g.gridTop + ((max - v) / (max - min)) * (g.gridBottom - g.gridTop);
  const coords = series.points.map((p, i) => ({ x: g.firstX + i * step, y: yOf(p.score) }));
  const line = monotonePath(coords);
  const firstCoord = coords[0];
  const lastCoord = coords[coords.length - 1];
  const area =
    firstCoord && lastCoord
      ? `${line} L${lastCoord.x},${g.gridBottom} L${firstCoord.x},${g.gridBottom} Z`
      : "";
  const current = coords[selected];
  const point = series.points[selected];
  const label = (week: number) => weekLabel.replace("{week}", String(week));

  const select = (index: number) => setSelected(Math.min(lastIndex, Math.max(0, index)));
  const nearest = (clientX: number) => {
    const el = ref.current;
    if (!el || step === 0) return 0;
    const x = clientX - el.getBoundingClientRect().left;
    return Math.round((x - g.firstX) / step);
  };
  const onPointer = (event: PointerEvent<HTMLDivElement>) => select(nearest(event.clientX));
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next =
      event.key === "ArrowRight" || event.key === "ArrowUp"
        ? selected + 1
        : event.key === "ArrowLeft" || event.key === "ArrowDown"
          ? selected - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? lastIndex
              : null;
    if (next === null) return;
    event.preventDefault();
    select(next);
  };

  // Anchored to the plot edge near the ends, centred on the point otherwise, so a wider
  // (translated) tooltip never leaves the plot.
  const half = TOOLTIP.width / 2;
  const tipX: CSSProperties = !current
    ? {}
    : current.x - half < 0
      ? { left: 0 }
      : current.x + half > width
        ? { right: 0 }
        : { left: current.x, transform: "translateX(-50%)" };
  const tipTop = current ? Math.max(current.y - TOOLTIP.above, 0) : 0;

  return (
    <div
      ref={ref}
      dir="ltr"
      role="slider"
      tabIndex={0}
      aria-labelledby={labelledBy}
      aria-valuemin={series.points[0]?.week}
      aria-valuemax={series.points[lastIndex]?.week}
      aria-valuenow={point?.week}
      aria-valuetext={point ? `${label(point.week)}: ${point.score}%` : undefined}
      aria-orientation="horizontal"
      data-dashboard-chart-plot=""
      data-selected-week={point?.week}
      onPointerMove={onPointer}
      onPointerDown={onPointer}
      onKeyDown={onKeyDown}
      className="relative h-[230px] w-full touch-pan-y overflow-hidden rail:h-[250px] rounded-md select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid focus-visible:outline-accent-electric-sky"
    >
      <svg
        aria-hidden="true"
        focusable="false"
        width={width}
        height={g.height}
        className="absolute inset-0 overflow-visible"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--color-accent-electric-sky)" stopOpacity="0.32" />
            <stop offset="1" stopColor="var(--color-accent-electric-sky)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {series.ticks.map((t) => (
          <line
            key={t}
            x1={g.gridX0}
            x2={width - 12}
            y1={yOf(t)}
            y2={yOf(t)}
            stroke="var(--color-text-primary)"
            strokeOpacity="0.07"
          />
        ))}
        <path d={area} fill={`url(#${gradientId})`} />
        {current ? (
          <line
            x1={current.x}
            x2={current.x}
            y1={current.y}
            y2={g.gridBottom}
            stroke="var(--color-accent-electric-sky)"
            strokeOpacity="0.45"
            strokeDasharray="4 4"
          />
        ) : null}
        <path
          d={line}
          fill="none"
          stroke="var(--color-accent-electric-sky)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {coords.map((c, i) =>
          i === selected ? null : (
            <circle
              key={i}
              cx={c.x}
              cy={c.y}
              r="4"
              fill="var(--color-surface-ink)"
              stroke="var(--color-accent-electric-sky)"
              strokeWidth="2"
            />
          ),
        )}
        {current ? (
          <g data-dashboard-chart-selected="">
            <circle
              cx={current.x}
              cy={current.y}
              r="13"
              fill="var(--color-accent-electric-sky)"
              fillOpacity="0.22"
            />
            <circle
              cx={current.x}
              cy={current.y}
              r="6"
              fill="var(--color-text-primary)"
              stroke="var(--color-accent-electric-sky)"
              strokeWidth="3"
            />
          </g>
        ) : null}
      </svg>

      <div aria-hidden="true">
        {series.ticks.map((t) => (
          <span
            key={t}
            className="absolute font-mono text-dashboard-meta text-text-muted-readable"
            style={{ left: 0, top: yOf(t) - 9, width: g.yLabelWidth }}
          >
            {t}
          </span>
        ))}
        {series.points.map((p, i) => (
          <span
            key={p.week}
            dir="auto"
            className={`absolute text-center text-dashboard-caption whitespace-nowrap ${i === selected ? "text-accent-electric-sky" : "text-text-muted-readable"}`}
            style={{
              left: (coords[i]?.x ?? 0) - g.xLabelWidth / 2,
              top: g.xLabelTop,
              width: g.xLabelWidth,
            }}
          >
            {wide ? label(p.week) : p.week}
          </span>
        ))}
        {current && point ? (
          <span
            data-dashboard-chart-tooltip=""
            className="absolute flex flex-col items-center gap-[2px] rounded-[10px] border border-accent-electric-sky/50 bg-color-surface-graphite px-[12px] py-[8px] text-center whitespace-nowrap shadow-[0_6px_16px_0_color-mix(in_srgb,var(--color-surface-void-black)_45%,transparent)]"
            style={{ ...tipX, top: tipTop, minWidth: TOOLTIP.width }}
          >
            <span className="text-dashboard-stat-small text-text-primary">{`${point.score}%`}</span>
            <span dir="auto" className="text-dashboard-caption text-text-secondary">
              {label(point.week)}
            </span>
          </span>
        ) : null}
      </div>
    </div>
  );
}
