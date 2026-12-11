import type { AppMessages } from "@/i18n/messages";

import type { RecordingStatus } from "../model/recording";

/* Local presentation helpers for the Live Recording components (not design tokens). */

export type RecordingCopy = AppMessages["liveRecording"];

export const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";

/** Card surface (Figma: Obsidian 88%, Sky 12% border, radius 20). */
export const PANEL =
  "rounded-[20px] border border-accent-electric-sky/12 bg-surface-obsidian/88 p-[20px] rail:p-[24px]";

export const UNAVAILABLE_PRIMARY =
  "cursor-not-allowed! bg-neutral-slate! text-text-muted! shadow-none!";

/** Status pill colours (Figma `Recording Status` 2313:325). */
export const STATUS_PILL: Record<RecordingStatus, { pill: string; dot: string }> = {
  idle: {
    pill: "border-text-primary/12 bg-text-primary/5 text-text-secondary",
    dot: "bg-text-secondary",
  },
  recording: {
    pill: "border-accent-coral-pulse/30 bg-accent-coral-pulse/10 text-accent-coral-pulse",
    dot: "bg-accent-coral-pulse motion-safe:animate-pulse",
  },
  paused: {
    pill: "border-accent-electric-sky/30 bg-accent-electric-sky/10 text-accent-electric-sky",
    dot: "bg-accent-electric-sky",
  },
  saving: {
    pill: "border-accent-electric-sky/30 bg-accent-electric-sky/10 text-accent-electric-sky",
    dot: "bg-accent-electric-sky",
  },
  saved: {
    pill: "border-accent-success-green/30 bg-accent-success-green/10 text-accent-success-green",
    dot: "bg-accent-success-green",
  },
  error: {
    pill: "border-accent-coral-pulse/30 bg-accent-coral-pulse/10 text-accent-coral-pulse",
    dot: "bg-accent-coral-pulse",
  },
};

/** Recording control pill buttons (Figma `Recording Control Button` 2313:1028, height 56). */
export const CONTROL =
  "inline-flex h-[56px] items-center justify-center gap-[10px] rounded-[28px] px-[26px] text-dashboard-button transition-colors disabled:cursor-not-allowed disabled:opacity-40";

export const CONTROL_KIND = {
  start: "bg-accent-coral-pulse text-on-accent",
  pause: "border border-accent-electric-sky/45 bg-text-primary/6 text-text-primary",
  resume: "bg-accent-electric-sky text-on-accent",
  end: "border border-accent-coral-pulse/50 bg-accent-coral-pulse/10 text-accent-coral-pulse",
} as const;

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? m));
}

export function unavailable(notice: string) {
  return { "aria-disabled": true, "aria-description": notice } as const;
}
