import { Button } from "@/shared/ui/Button";

import {
  PRIMARY_METRICS,
  SECONDARY_METRICS,
  formatClock,
  isAnalysisAvailable,
  type MetricLevel,
  type PrimaryMetricId,
  type ReportSection,
  type SessionAnalysis,
  type SessionSummary,
} from "../model/coach";

import { CvIcon } from "./CvIcon";
import { MetricRow, SampleBadge } from "./Metrics";
import { PANEL, type CoachCopy } from "./ui";

/*
 * Performance Report (Figma PC-06). Shows real session facts (title, measured duration, camera
 * use) and only the analysis data that exists. Without analysis, metrics, timeline, strengths,
 * improvements and recommendations render their designed UNAVAILABLE states, never placeholders.
 */

const LEVEL_BAR: Record<MetricLevel, string> = {
  good: "bg-accent-success-green",
  acceptable: "bg-accent-electric-sky",
  needsAttention: "bg-semantic-warning",
};

export function ReportScreen({
  copy,
  summary,
  analysis,
  locale,
  onAgain,
  onOverview,
}: {
  copy: CoachCopy;
  summary: SessionSummary;
  analysis: SessionAnalysis;
  locale: string;
  onAgain: () => void;
  onOverview: () => void;
}) {
  const r = copy.report;
  const sample = analysis.origin === "sample";
  const has = isAnalysisAvailable(analysis);
  // A session with no measured time cannot be summarised.
  const insufficient = summary.elapsedMs < 1000;
  const date = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(summary.endedAt);

  return (
    <div
      className="flex flex-col gap-[24px]"
      data-pc-screen="report"
      data-pc-report={insufficient ? "insufficient" : has ? "analysis" : "unavailable"}
    >
      <header className="flex flex-col gap-[8px] xl:flex-row xl:items-end xl:justify-between">
        <div className="flex flex-col gap-[4px]">
          <h1 className="text-dashboard-title-l text-text-primary">{r.title}</h1>
          <p className="text-dashboard-body text-text-secondary">{r.subtitle}</p>
          {sample ? <SampleBadge copy={copy} /> : null}
        </div>
        <div className="flex flex-wrap gap-[8px]">
          <Button variant="secondary" onClick={onOverview} data-pc-overview="">
            {r.back}
          </Button>
          <Button onClick={onAgain} data-pc-again="">
            {r.again}
          </Button>
        </div>
      </header>

      <section aria-labelledby="pc-sum" className={`${PANEL} flex flex-col gap-[12px]`}>
        <h2 id="pc-sum" className="text-dashboard-title-m text-text-primary">
          {r.summary.title}
        </h2>
        <dl className="grid grid-cols-1 gap-[12px] rail:grid-cols-2 xl:grid-cols-5">
          <Fact
            label={r.summary.presentation}
            value={summary.title.trim() === "" ? r.summary.untitled : summary.title}
          />
          <Fact
            label={r.summary.duration}
            value={
              <span className="font-mono" data-pc-duration-value="">
                {formatClock(summary.elapsedMs)}
              </span>
            }
          />
          <Fact
            label={r.summary.target}
            value={summary.targetMinutes === null ? r.summary.noTarget : `${summary.targetMinutes}`}
          />
          <Fact label={r.summary.date} value={date} />
          <Fact
            label={r.summary.camera}
            value={summary.cameraUsed ? r.summary.cameraUsed : copy.unavailable}
          />
        </dl>
        {summary.interruptions > 0 ? (
          <p className="text-dashboard-caption text-text-secondary">
            {r.summary.interruptions}: {summary.interruptions}
          </p>
        ) : null}
      </section>

      {insufficient ? (
        <section
          role="status"
          className={`${PANEL} flex items-start gap-[12px]`}
          data-pc-insufficient=""
        >
          <span aria-hidden="true" className="mt-[2px] text-text-secondary">
            <CvIcon name="info" size={20} />
          </span>
          <div className="flex flex-col gap-[2px]">
            <h2 className="text-dashboard-body-medium text-text-primary">{r.insufficient.title}</h2>
            <p className="text-dashboard-caption text-text-secondary">{r.insufficient.body}</p>
          </div>
        </section>
      ) : (
        <>
          <section aria-labelledby="pc-metrics" className="flex flex-col gap-[12px]">
            <h2 id="pc-metrics" className="text-dashboard-title-m text-text-primary">
              {r.metrics.title}
            </h2>
            {!has ? (
              <p className="text-dashboard-body text-text-secondary" data-pc-metrics-unavailable="">
                {r.metrics.unavailable}
              </p>
            ) : null}
            <ul className="grid grid-cols-1 gap-[8px] xl:grid-cols-2">
              {[...PRIMARY_METRICS, ...SECONDARY_METRICS].map((id) => (
                <MetricRow key={id} id={id} reading={analysis.metrics[id]} copy={copy} />
              ))}
            </ul>
          </section>

          <Timeline copy={copy} analysis={analysis} />

          <div className="grid grid-cols-1 gap-[16px] xl:grid-cols-3">
            <TextSection
              title={r.strengths.title}
              items={analysis.strengths}
              empty={r.strengths.unavailable}
              kind="strengths"
            />
            <TextSection
              title={r.improvements.title}
              items={analysis.improvements}
              empty={r.improvements.unavailable}
              kind="improvements"
            />
            <TextSection
              title={r.recommendations.title}
              items={analysis.recommendations}
              empty={r.recommendations.unavailable}
              kind="recommendations"
            />
          </div>
        </>
      )}
      <p className="text-dashboard-caption text-text-muted-readable">{r.storage}</p>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-[2px] rounded-[14px] border border-text-primary/8 bg-text-primary/4 px-[14px] py-[10px]">
      <dt className="text-dashboard-caption text-text-secondary">{label}</dt>
      <dd className="min-w-0 break-words text-dashboard-body-medium text-text-primary">{value}</dd>
    </div>
  );
}

function TextSection({
  title,
  items,
  empty,
  kind,
}: {
  title: string;
  items: readonly ReportSection[] | null;
  empty: string;
  kind: string;
}) {
  return (
    <section
      className={`${PANEL} flex flex-col gap-[8px]`}
      aria-label={title}
      data-pc-section={kind}
      data-pc-section-state={items ? "data" : "unavailable"}
    >
      <h2 className="text-dashboard-body-medium text-text-primary">{title}</h2>
      {items ? (
        <ul className="flex list-disc flex-col gap-[6px] ps-[18px] text-dashboard-body text-text-secondary">
          {items.map((i) => (
            <li key={i.id}>{i.text}</li>
          ))}
        </ul>
      ) : (
        <p className="text-dashboard-caption text-text-secondary">{empty}</p>
      )}
    </section>
  );
}

function Timeline({ copy, analysis }: { copy: CoachCopy; analysis: SessionAnalysis }) {
  const t = copy.report.timeline;
  const rows = analysis.timeline
    ? (PRIMARY_METRICS.filter((id) => analysis.timeline?.[id]) as PrimaryMetricId[])
    : [];
  return (
    <section
      aria-labelledby="pc-tl"
      className={`${PANEL} flex flex-col gap-[12px]`}
      data-pc-timeline={rows.length > 0 ? "data" : "unavailable"}
    >
      <h2 id="pc-tl" className="text-dashboard-title-m text-text-primary">
        {t.title}
      </h2>
      {rows.length === 0 ? (
        <p className="text-dashboard-body text-text-secondary">{t.unavailable}</p>
      ) : (
        <div className="flex flex-col gap-[10px]">
          {rows.map((id) => (
            <div key={id} className="flex flex-col gap-[4px]">
              <span className="text-dashboard-caption text-text-secondary">{copy.metrics[id]}</span>
              <div
                className="flex h-[12px] gap-[2px] overflow-hidden rounded-full"
                role="img"
                aria-label={`${copy.metrics[id]}: ${(analysis.timeline?.[id] ?? []).map((p) => copy.levels[p.level]).join(", ")}`}
              >
                {(analysis.timeline?.[id] ?? []).map((p) => (
                  <span key={p.at} className={`flex-1 ${LEVEL_BAR[p.level]}`} />
                ))}
              </div>
            </div>
          ))}
          <div className="flex justify-between text-dashboard-caption text-text-muted-readable">
            <span>{t.start}</span>
            <span>{t.end}</span>
          </div>
        </div>
      )}
    </section>
  );
}
