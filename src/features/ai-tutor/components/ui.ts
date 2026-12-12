import type { AppMessages } from "@/i18n/messages";

/* Local presentation helpers for the AI Tutor components (not design tokens). */

export type TutorCopy = AppMessages["aiTutor"];

export const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";

/** Card surface (Figma: Obsidian 88%, Sky 12% border, radius 20). */
export const PANEL = "rounded-[20px] border border-accent-electric-sky/12 bg-surface-obsidian/88";

/** Small round icon control (Figma explanation controls, 40px; play/pause 52px). */
export const ROUND =
  "inline-flex size-[40px] shrink-0 items-center justify-center rounded-full border border-text-primary/12 bg-text-primary/5 text-text-primary transition-colors hover:bg-text-primary/10 disabled:cursor-not-allowed disabled:opacity-40";

/** Selectable chip / segmented option (radio label). */
export const OPTION =
  "flex min-h-[44px] cursor-pointer items-center justify-center rounded-[14px] border border-text-primary/12 bg-text-primary/5 px-[14px] text-dashboard-body text-text-secondary transition-colors has-checked:border-accent-electric-sky/60 has-checked:bg-accent-electric-sky/12 has-checked:text-text-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-solid has-focus-visible:outline-accent-electric-sky";

export const CHIP =
  "inline-flex h-[28px] items-center rounded-full border border-accent-electric-sky/25 bg-accent-electric-sky/10 px-[12px] text-dashboard-caption text-accent-electric-sky";

export const DEMO_CHIP =
  "inline-flex h-[24px] items-center rounded-full border border-semantic-warning/35 bg-semantic-warning/10 light:bg-transparent px-[10px] text-dashboard-meta text-semantic-warning";

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? m));
}
