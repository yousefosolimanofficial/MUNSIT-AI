import type { AppMessages } from "@/i18n/messages";

import type { Difficulty, QuestionKind, SetStatus } from "../model/library";

/* Local presentation helpers shared by the Question Bank components (not design tokens). */

export type QuestionBankCopy = AppMessages["questionBank"];

export const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";
export const UNAVAILABLE_PRIMARY =
  "cursor-not-allowed! bg-neutral-slate! text-text-muted! shadow-none!";
export const PANEL = "rounded-xl border border-accent-electric-sky/12 bg-surface-obsidian/88";
export const CHIP =
  "inline-flex items-center gap-[6px] rounded-sm border px-[10px] py-[3px] text-dashboard-caption";

// Light: no tint under the info / green labels keeps them at >= 4.5:1 (FC-02, A-11). Dark unchanged.
export const DIFFICULTY_CHIP: Record<Difficulty, string> = {
  easy: "border-accent-success-green/26 bg-accent-success-green/12 light:bg-transparent text-accent-success-green",
  medium:
    "border-accent-info-blue/26 bg-accent-info-blue/12 light:bg-transparent text-accent-info-blue",
  hard: "border-accent-coral-pulse/26 bg-accent-coral-pulse/12 text-accent-coral-pulse",
  mixed: "border-accent-electric-sky/26 bg-accent-electric-sky/12 text-accent-electric-sky",
};

export const STATUS_CHIP: Record<SetStatus, string> = {
  ready: "border-accent-electric-sky/26 bg-accent-electric-sky/12 text-accent-electric-sky",
  completed:
    "border-accent-success-green/26 bg-accent-success-green/12 light:bg-transparent text-accent-success-green",
  inProgress: "border-semantic-warning/30 bg-semantic-warning/12 text-semantic-warning",
};

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? m));
}

export function unavailable(notice: string) {
  return { "aria-disabled": true, "aria-description": notice } as const;
}

export function kindsLabel(kinds: readonly QuestionKind[], copy: QuestionBankCopy): string {
  return kinds.map((k) => copy.questionType[k]).join(" + ");
}

export function formatDate(iso: string, locale: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime())
    ? iso
    : new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ar-EG-u-nu-latn", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(d);
}

export function formatClock(seconds: number): string {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
