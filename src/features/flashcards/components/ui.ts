import type { AppMessages } from "@/i18n/messages";

import { daysBetween, type DeckStatus, type Rating } from "../model/library";

/* Local presentation helpers shared by the Flashcards components (not design tokens). */

export type FlashcardsCopy = AppMessages["flashcards"];

export const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";
export const UNAVAILABLE_PRIMARY =
  "cursor-not-allowed! bg-neutral-slate! text-text-muted! shadow-none!";
export const PANEL = "rounded-xl border border-accent-electric-sky/12 bg-surface-obsidian/88";
export const CHIP =
  "inline-flex items-center gap-[6px] rounded-full border px-[10px] py-[3px] text-dashboard-caption";

export const STATUS_CHIP: Record<DeckStatus, string> = {
  inReview:
    "border-accent-info-blue/30 bg-accent-info-blue/12 light:bg-transparent text-accent-info-blue",
  needsReview:
    "border-semantic-warning/30 bg-semantic-warning/12 light:bg-transparent text-semantic-warning",
  new: "border-accent-electric-sky/26 bg-accent-electric-sky/10 text-accent-electric-sky",
  mastered:
    "border-accent-success-green/30 bg-accent-success-green/12 light:bg-transparent text-accent-success-green",
};

export const STATUS_BAR: Record<DeckStatus, string> = {
  inReview: "bg-accent-info-blue",
  needsReview: "bg-semantic-warning",
  new: "bg-accent-electric-sky",
  mastered: "bg-accent-success-green",
};

export const RATING_STYLE: Record<Rating, { button: string; dot: string; text: string }> = {
  forgot: {
    button: "border-accent-coral-pulse/50 bg-accent-coral-pulse/10 light:bg-transparent",
    dot: "bg-accent-coral-pulse",
    text: "text-accent-coral-pulse",
  },
  hard: {
    button: "border-semantic-warning/50 bg-semantic-warning/10 light:bg-transparent",
    dot: "bg-semantic-warning",
    text: "text-semantic-warning",
  },
  know: {
    button: "border-accent-success-green/50 bg-accent-success-green/10 light:bg-transparent",
    dot: "bg-accent-success-green",
    text: "text-accent-success-green",
  },
};

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? m));
}

export function unavailable(notice: string) {
  return { "aria-disabled": true, "aria-description": notice } as const;
}

export function lastReviewedLabel(
  last: string | null,
  today: string,
  copy: FlashcardsCopy,
): string {
  if (last === null) return copy.deck.never;
  const days = daysBetween(last, today);
  const when = days <= 0 ? copy.deck.today : fill(copy.deck.daysAgo, { count: days });
  return fill(copy.deck.lastReviewed, { when });
}
