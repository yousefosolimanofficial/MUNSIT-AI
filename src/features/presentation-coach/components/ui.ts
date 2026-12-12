import type { AppMessages } from "@/i18n/messages";

/* Local presentation helpers for the Presentation Coach components (not design tokens). */

export type CoachCopy = AppMessages["presentationCoach"];

export const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";

/** Card surface shared with the other modules (Obsidian 88%, Sky 12% border, radius 20). */
export const PANEL =
  "rounded-[20px] border border-accent-electric-sky/12 bg-surface-obsidian/88 p-[20px] rail:p-[24px]";

export const FIELD =
  "h-[44px] w-full rounded-md border border-neutral-iron bg-surface-ink px-md text-dashboard-body text-text-primary disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Camera stage. The stage stays dark in Light and Dark themes (ADR-007, Figma page 15): a camera
 * image is judged against a dark surface. Text on it uses fixed light values, not theme tokens.
 */
export const STAGE = "relative overflow-hidden rounded-[20px] border border-[#2f3031] bg-[#07080a]";
export const STAGE_TEXT = "text-[#ffffff]";
export const STAGE_CHIP =
  "inline-flex items-center gap-[6px] rounded-full border border-[#ffffff]/20 bg-[#07080a]/80 px-[12px] py-[6px] text-dashboard-caption text-[#ffffff]";

/** Pill-shaped control buttons (Figma `Session Controls`, height 44). */
export const CONTROL =
  "inline-flex h-[44px] items-center justify-center gap-[8px] rounded-md border px-[16px] text-dashboard-button transition-colors disabled:cursor-not-allowed disabled:opacity-50";
export const CONTROL_KIND = {
  neutral: "border-neutral-iron bg-text-primary/6 text-text-primary",
  accent: "border-accent-electric-sky/45 bg-accent-electric-sky/10 text-accent-electric-sky",
  danger: "border-accent-coral-pulse/50 bg-accent-coral-pulse/10 text-accent-coral-pulse",
} as const;

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? m));
}
