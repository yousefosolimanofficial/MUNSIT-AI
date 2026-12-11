import { Button } from "@/shared/ui/Button";
import { Icon } from "@/shared/ui/Icon";

import { FOCUS, type RecordingCopy } from "./ui";

/*
 * Static previews of the designed post-recording overlays (Figma page 06: Saving `2314:621`,
 * Saved `2314:608`, Processing `2332:3259`, Save Failed `2314:579`, Connection Banner `2314:593`).
 * There is no save / processing / transcription backend, so these states can never be reached by a
 * real recording. They are rendered only on the development fixture with `?preview=`, labelled as
 * design previews; their buttons are inert. The processing stage list is illustrative (Figma
 * annotation `2591:3212`).
 */

export const RECORDING_PREVIEWS = [
  "saving",
  "saved",
  "processing",
  "save-failed",
  "connection",
] as const;
export type RecordingPreviewKind = (typeof RECORDING_PREVIEWS)[number];

const CARD =
  "mx-auto flex w-full max-w-[720px] flex-col items-center gap-[14px] rounded-[20px] border bg-surface-obsidian/88 px-[20px] py-[44px] text-center rail:px-[32px]";

function Tile({
  tone,
  icon,
}: {
  tone: "sky" | "green" | "coral";
  icon: "clock" | "check" | "alert";
}) {
  const c =
    tone === "green"
      ? "border-accent-success-green/32 bg-accent-success-green/12 text-accent-success-green"
      : tone === "coral"
        ? "border-accent-coral-pulse/30 bg-accent-coral-pulse/10 text-accent-coral-pulse"
        : "border-accent-electric-sky/30 bg-accent-electric-sky/10 text-accent-electric-sky";
  return (
    <span className={`flex size-[64px] items-center justify-center rounded-[20px] border ${c}`}>
      <Icon name={icon} size={30} />
    </span>
  );
}

const inert = (copy: RecordingCopy) =>
  ({ "aria-disabled": true, "aria-description": copy.preview }) as const;

export function RecordingPreview({
  kind,
  copy,
}: {
  kind: RecordingPreviewKind;
  copy: RecordingCopy;
}) {
  return (
    <section className="flex flex-col gap-[12px]" data-recording-preview={kind}>
      <p className="text-center text-dashboard-caption text-text-muted-readable">{copy.preview}</p>
      {kind === "saving" ? (
        <div className={`${CARD} border-accent-electric-sky/20`} role="status">
          <Tile tone="sky" icon="clock" />
          <h2 className="text-dashboard-title-m text-text-primary">{copy.saving.title}</h2>
          <p className="text-dashboard-body text-text-secondary">{copy.saving.body}</p>
        </div>
      ) : kind === "saved" ? (
        <div className={`${CARD} border-accent-success-green/28`}>
          <Tile tone="green" icon="check" />
          <h2 className="text-dashboard-title-m text-text-primary">{copy.saved.title}</h2>
          <p className="text-dashboard-body text-text-secondary">{copy.saved.body}</p>
          <p className="rounded-[10px] border border-accent-electric-sky/16 bg-accent-electric-sky/6 px-[14px] py-[8px] text-dashboard-caption text-text-secondary">
            {copy.saved.note}
          </p>
          <div className="flex flex-wrap justify-center gap-[12px]">
            <Button {...inert(copy)}>{copy.saved.open}</Button>
            <Button variant="secondary" {...inert(copy)}>
              {copy.saved.processing}
            </Button>
          </div>
        </div>
      ) : kind === "processing" ? (
        <div className="mx-auto flex w-full max-w-[520px] flex-col gap-[18px] rounded-[24px] border border-accent-electric-sky/18 bg-surface-obsidian/98 p-[24px]">
          <div className="flex flex-col gap-[6px]">
            <h2 className="text-dashboard-title-m text-text-primary">{copy.processing.title}</h2>
            <p className="text-dashboard-body text-text-secondary">{copy.processing.body}</p>
          </div>
          <ol className="flex flex-col">
            {copy.processing.steps.map((label, i) => {
              const done = i === 0;
              const running = i === 1;
              return (
                <li key={label} className="flex gap-[14px]">
                  <div className="flex flex-col items-center gap-[4px]">
                    <span
                      className={`flex size-[32px] items-center justify-center rounded-full border font-mono text-dashboard-meta ${
                        done
                          ? "border-accent-success-green/30 bg-accent-success-green/12 text-accent-success-green"
                          : running
                            ? "border-accent-electric-sky/40 bg-accent-electric-sky/12 text-accent-electric-sky"
                            : "border-text-primary/10 bg-text-primary/5 text-text-muted-readable"
                      }`}
                    >
                      {done ? (
                        <Icon name="check" size={16} />
                      ) : running ? (
                        <Icon name="clock" size={16} />
                      ) : (
                        i + 1
                      )}
                    </span>
                    {i < copy.processing.steps.length - 1 ? (
                      <span
                        className={`h-[24px] w-[2px] rounded-[1px] ${done ? "bg-accent-success-green/35" : "bg-text-primary/10"}`}
                      />
                    ) : null}
                  </div>
                  <div className="flex flex-col gap-[2px] pt-[4px] pb-[18px]">
                    <p
                      className={`text-dashboard-body-medium ${done || running ? "text-text-primary" : "text-text-muted-readable"}`}
                    >
                      {label}
                    </p>
                    <p
                      className={`text-dashboard-caption ${
                        running
                          ? "text-accent-electric-sky"
                          : done
                            ? "text-text-secondary"
                            : "text-text-muted-readable"
                      }`}
                    >
                      {done
                        ? copy.processing.done
                        : running
                          ? copy.processing.running
                          : copy.processing.waiting}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
          <Button variant="secondary" className="w-full" {...inert(copy)}>
            {copy.processing.back}
          </Button>
        </div>
      ) : kind === "save-failed" ? (
        <div className={`${CARD} border-accent-coral-pulse/25`} role="alert">
          <Tile tone="coral" icon="alert" />
          <h2 className="text-dashboard-title-m text-text-primary">{copy.saveFailed.title}</h2>
          <p className="max-w-[440px] text-dashboard-body text-text-secondary">
            {copy.saveFailed.body}
          </p>
          <div className="flex flex-wrap justify-center gap-[12px]">
            <Button {...inert(copy)}>{copy.saveFailed.retry}</Button>
            <Button variant="secondary" {...inert(copy)}>
              {copy.saveFailed.cancel}
            </Button>
          </div>
        </div>
      ) : (
        <div
          role="alert"
          className="mx-auto flex w-full max-w-[720px] flex-col gap-[14px] rounded-[14px] border border-accent-coral-pulse/28 bg-accent-coral-pulse/8 px-[16px] py-[14px] rail:flex-row rail:items-center"
        >
          <Icon name="alert" size={22} className="shrink-0 text-accent-coral-pulse" />
          <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
            <p className="text-dashboard-body-medium text-accent-coral-pulse">
              {copy.connection.title}
            </p>
            <p className="text-dashboard-caption text-text-secondary">{copy.connection.body}</p>
          </div>
          <button
            type="button"
            {...inert(copy)}
            className={`h-[44px] shrink-0 cursor-not-allowed rounded-[12px] border border-accent-electric-sky/30 bg-accent-electric-sky/8 px-[20px] text-dashboard-button text-accent-electric-sky ${FOCUS}`}
          >
            {copy.connection.reconnect}
          </button>
        </div>
      )}
    </section>
  );
}
