import type { AppMessages } from "@/i18n/messages";
import type { BadgeTone } from "@/shared/ui/Badge";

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

/** Generic Badge tones (PP-01, O-7); the Badge owns the Light-theme contrast rule (A-11). */
export const DIFFICULTY_TONE: Record<Difficulty, BadgeTone> = {
  easy: "success",
  medium: "info",
  hard: "danger",
  mixed: "sky",
};

export const STATUS_TONE: Record<SetStatus, BadgeTone> = {
  ready: "sky",
  completed: "success",
  inProgress: "warning",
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
