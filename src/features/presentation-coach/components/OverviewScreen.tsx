import { Button } from "@/shared/ui/Button";
import { Icon } from "@/shared/ui/Icon";

import { CvIcon } from "./CvIcon";
import type { CvIconName } from "./cv-icons";
import { PrivacyNote, SampleBadge } from "./Metrics";
import { PANEL, type CoachCopy } from "./ui";

const CAPS: readonly { id: "eyeContact" | "bodyPosture" | "handGestures"; icon: CvIconName }[] = [
  { id: "eyeContact", icon: "eye" },
  { id: "bodyPosture", icon: "userSquare" },
  { id: "handGestures", icon: "hand" },
];

/** Coach Overview (Figma PC-01): hero, capabilities, how it works, privacy, history. */
export function OverviewScreen({
  copy,
  onStart,
  sample,
}: {
  copy: CoachCopy;
  onStart: () => void;
  sample: boolean;
}) {
  const o = copy.overview;
  return (
    <div className="flex flex-col gap-[24px]" data-pc-screen="overview">
      <section
        className={`${PANEL} flex flex-col gap-[16px] xl:flex-row xl:items-center xl:justify-between`}
      >
        <div className="flex min-w-0 flex-col gap-[8px]">
          <h1 className="text-dashboard-title-l text-text-primary">{copy.pageTitle}</h1>
          <p className="text-dashboard-body-medium text-text-primary">{o.heroTitle}</p>
          <p className="text-dashboard-body text-text-secondary">{o.heroBody}</p>
          {sample ? <SampleBadge copy={copy} /> : null}
        </div>
        <Button onClick={onStart} data-pc-start="">
          {o.start}
        </Button>
      </section>

      <section aria-labelledby="pc-cap" className="flex flex-col gap-[12px]">
        <h2 id="pc-cap" className="text-dashboard-title-m text-text-primary">
          {o.capabilities.title}
        </h2>
        <ul className="grid grid-cols-1 gap-[16px] rail:grid-cols-3">
          {CAPS.map(({ id, icon }) => (
            <li key={id} className={`${PANEL} flex flex-col gap-[8px]`}>
              <span
                aria-hidden="true"
                className="flex size-[40px] items-center justify-center rounded-[12px] bg-accent-electric-sky/12 text-accent-electric-sky"
              >
                <CvIcon name={icon} size={22} />
              </span>
              <h3 className="text-dashboard-body-medium text-text-primary">
                {o.capabilities[id].title}
              </h3>
              <p className="text-dashboard-caption text-text-secondary">
                {o.capabilities[id].body}
              </p>
            </li>
          ))}
        </ul>
        <p className="text-dashboard-caption text-text-secondary">{o.capabilities.note}</p>
      </section>

      <section aria-labelledby="pc-how" className="flex flex-col gap-[12px]">
        <h2 id="pc-how" className="text-dashboard-title-m text-text-primary">
          {o.how.title}
        </h2>
        <ol className="grid grid-cols-1 gap-[16px] rail:grid-cols-3">
          {(["step1", "step2", "step3"] as const).map((k, i) => (
            <li key={k} className={`${PANEL} flex items-start gap-[12px]`}>
              <span
                aria-hidden="true"
                className="flex size-[32px] shrink-0 items-center justify-center rounded-full border border-accent-electric-sky/40 bg-accent-electric-sky/12 font-mono text-dashboard-meta text-accent-electric-sky"
              >
                {i + 1}
              </span>
              <div className="flex min-w-0 flex-col gap-[2px]">
                <h3 className="text-dashboard-body-medium text-text-primary">{o.how[k].title}</h3>
                <p className="text-dashboard-caption text-text-secondary">{o.how[k].body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <PrivacyNote copy={copy} />

      <section
        aria-labelledby="pc-history"
        className={`${PANEL} flex items-start gap-[12px]`}
        data-pc-history="unavailable"
      >
        <span aria-hidden="true" className="mt-[2px] text-text-secondary">
          <Icon name="clock" size={20} />
        </span>
        <div className="flex min-w-0 flex-col gap-[4px]">
          <h2 id="pc-history" className="text-dashboard-title-m text-text-primary">
            {o.history.title}
          </h2>
          <p className="text-dashboard-body text-text-secondary">{o.history.unavailable}</p>
        </div>
      </section>
    </div>
  );
}
