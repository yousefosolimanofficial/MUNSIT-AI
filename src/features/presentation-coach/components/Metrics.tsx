import { Icon } from "@/shared/ui/Icon";

import type { MetricId, MetricReading } from "../model/coach";

import { CvIcon } from "./CvIcon";
import type { CvIconName } from "./cv-icons";
import type { CoachCopy } from "./ui";

/*
 * Metric rows and badges. A missing reading (`unavailable`) uses the NEUTRAL treatment and the
 * word "Unavailable": it is never styled as a poor level (no danger / warning color).
 */

const METRIC_ICON: Record<MetricId, CvIconName> = {
  eyeContact: "eye",
  bodyPosture: "userSquare",
  handGestures: "hand",
  headDirection: "scanFace",
  shoulderAlignment: "move",
  bodyMovement: "activity",
};

const LEVEL_CLASS = {
  good: "border-accent-success-green/30 bg-accent-success-green/12 light:bg-transparent text-accent-success-green",
  acceptable: "border-accent-electric-sky/30 bg-accent-electric-sky/12 text-accent-electric-sky",
  needsAttention:
    "border-semantic-warning/35 bg-semantic-warning/12 light:bg-transparent text-semantic-warning",
} as const;

const NEUTRAL_CLASS = "border-text-primary/14 bg-text-primary/6 text-text-secondary";

export function MetricBadge({ reading, copy }: { reading: MetricReading; copy: CoachCopy }) {
  const available = reading.status === "available";
  return (
    <span
      data-metric-state={available ? reading.level : "unavailable"}
      className={`inline-flex items-center gap-[6px] rounded-sm border px-[10px] py-[4px] text-dashboard-caption whitespace-nowrap ${
        available ? LEVEL_CLASS[reading.level] : NEUTRAL_CLASS
      }`}
    >
      <span aria-hidden="true" className="size-[6px] rounded-full bg-current" />
      {available ? copy.levels[reading.level] : copy.unavailable}
    </span>
  );
}

export function MetricRow({
  id,
  reading,
  copy,
}: {
  id: MetricId;
  reading: MetricReading;
  copy: CoachCopy;
}) {
  return (
    <li
      data-metric={id}
      className="flex min-w-0 items-center justify-between gap-[12px] rounded-[14px] border border-text-primary/8 bg-text-primary/4 px-[14px] py-[12px]"
    >
      <span className="flex min-w-0 items-center gap-[12px]">
        <span
          aria-hidden="true"
          className="flex size-[36px] shrink-0 items-center justify-center rounded-[10px] bg-accent-electric-sky/12 text-accent-electric-sky"
        >
          <CvIcon name={METRIC_ICON[id]} size={20} />
        </span>
        <span className="min-w-0 text-dashboard-body-medium text-text-primary">
          {copy.metrics[id]}
        </span>
      </span>
      <MetricBadge reading={reading} copy={copy} />
    </li>
  );
}

export function SampleBadge({ copy }: { copy: CoachCopy }) {
  return (
    <span
      data-sample-badge=""
      className="inline-flex items-center gap-[6px] rounded-sm border border-dashed border-text-secondary px-[10px] py-[4px] text-dashboard-caption text-text-secondary"
    >
      <Icon name="alert" size={12} />
      {copy.sample.badge}
    </span>
  );
}

export function PrivacyNote({ copy }: { copy: CoachCopy }) {
  return (
    <section
      aria-labelledby="pc-privacy"
      data-pc-privacy=""
      className="flex items-start gap-[12px] rounded-[20px] border border-accent-electric-sky/20 bg-accent-electric-sky/6 p-[16px]"
    >
      <span aria-hidden="true" className="mt-[2px] text-accent-electric-sky">
        <CvIcon name="shield" size={20} />
      </span>
      <div className="flex min-w-0 flex-col gap-[2px]">
        <h2 id="pc-privacy" className="text-dashboard-body-medium text-text-primary">
          {copy.privacy.title}
        </h2>
        <p className="text-dashboard-caption text-text-secondary">{copy.privacy.body}</p>
      </div>
    </section>
  );
}
