/*
 * AI Flashcards model (Roadmap Phase 17, Batch 02; Figma page 11 `2670:2`).
 * No Flashcards backend contract exists: production resolves `UNAVAILABLE_FLASHCARDS_SOURCE` and
 * shows an honest unavailable notice. These shapes are UI view-models, not an API contract.
 * Progress figures are computed only from ratings the learner gives in the demo.
 */

export interface Flashcard {
  readonly id: string;
  readonly front: string;
  readonly back: string;
  readonly explanation: string | null;
  /** Optional monospace detail (e.g. a time complexity). */
  readonly detail: string | null;
}

export interface Deck {
  readonly id: string;
  readonly title: string;
  readonly subject: string;
  readonly lecture: { readonly number: number; readonly title: string };
  /** Lecture Details id when the source lecture can be opened, else null. */
  readonly lectureId: string | null;
  readonly cards: readonly Flashcard[];
}

export const RATINGS = ["forgot", "hard", "know"] as const;
export type Rating = (typeof RATINGS)[number];

export interface CardReview {
  readonly rating: Rating;
  /** ISO date (YYYY-MM-DD) of the rating. */
  readonly on: string;
}

export type DeckProgress = Readonly<Record<string, CardReview>>;

export type DeckStatus = "new" | "inReview" | "needsReview" | "mastered";

export type FlashcardsState =
  | { readonly kind: "unavailable" }
  | { readonly kind: "loading" }
  | { readonly kind: "error" }
  | { readonly kind: "ready"; readonly decks: readonly Deck[] };

export interface FlashcardsSource {
  load(): Promise<FlashcardsState>;
}

export const UNAVAILABLE_FLASHCARDS_SOURCE: FlashcardsSource = {
  load: () => Promise.resolve({ kind: "unavailable" }),
};

export function resolveFlashcards(source: FlashcardsSource): Promise<FlashcardsState> {
  return source.load();
}

export interface DeckSummary {
  readonly total: number;
  readonly reviewed: number;
  readonly know: number;
  readonly hard: number;
  readonly forgot: number;
  /** Cards not yet known (unseen, hard or forgot). */
  readonly due: number;
  /** Reviewed share, 0–100 rounded. */
  readonly percent: number;
  /** Most recent rating date, or null. */
  readonly lastReviewed: string | null;
}

export function summarizeDeck(deck: Deck, progress: DeckProgress | undefined): DeckSummary {
  let know = 0;
  let hard = 0;
  let forgot = 0;
  let last: string | null = null;
  for (const c of deck.cards) {
    const r = progress?.[c.id];
    if (!r) continue;
    if (r.rating === "know") know += 1;
    else if (r.rating === "hard") hard += 1;
    else forgot += 1;
    if (last === null || r.on > last) last = r.on;
  }
  const total = deck.cards.length;
  const reviewed = know + hard + forgot;
  return {
    total,
    reviewed,
    know,
    hard,
    forgot,
    due: total - know,
    percent: total === 0 ? 0 : Math.round((reviewed / total) * 100),
    lastReviewed: last,
  };
}

export function deckStatus(s: DeckSummary): DeckStatus {
  if (s.reviewed === 0) return "new";
  if (s.know === s.total) return "mastered";
  if (s.hard + s.forgot > s.know) return "needsReview";
  return "inReview";
}

export const DAILY_TARGET = 30;

export interface LibraryStats {
  readonly cards: number;
  readonly decks: number;
  /** Share of reviewed cards rated "know", or null when nothing was reviewed. */
  readonly recall: number | null;
  readonly reviewedToday: number;
  readonly target: number;
}

export function deriveLibraryStats(
  decks: readonly Deck[],
  progress: Readonly<Record<string, DeckProgress>>,
  today: string,
): LibraryStats {
  let cards = 0;
  let reviewed = 0;
  let know = 0;
  let reviewedToday = 0;
  for (const d of decks) {
    cards += d.cards.length;
    const p = progress[d.id];
    for (const c of d.cards) {
      const r = p?.[c.id];
      if (!r) continue;
      reviewed += 1;
      if (r.rating === "know") know += 1;
      if (r.on === today) reviewedToday += 1;
    }
  }
  return {
    cards,
    decks: decks.length,
    recall: reviewed === 0 ? null : Math.round((know / reviewed) * 100),
    reviewedToday,
    target: Math.min(DAILY_TARGET, cards),
  };
}

export const DECK_SORTS = ["recent", "name", "progress", "due"] as const;
export type DeckSort = (typeof DECK_SORTS)[number];
export const ALL_SUBJECTS = "all";

export interface DeckQuery {
  readonly search: string;
  readonly subject: string;
  readonly sort: DeckSort;
}

export const DEFAULT_DECK_QUERY: DeckQuery = { search: "", subject: ALL_SUBJECTS, sort: "recent" };

export function deckSubjects(decks: readonly Deck[]): readonly string[] {
  return [...new Set(decks.map((d) => d.subject))];
}

export function queryDecks(
  decks: readonly Deck[],
  query: DeckQuery,
  progress: Readonly<Record<string, DeckProgress>>,
): readonly Deck[] {
  const q = query.search.trim().toLowerCase();
  const list = decks.filter(
    (d) =>
      (query.subject === ALL_SUBJECTS || d.subject === query.subject) &&
      (!q ||
        [d.title, d.subject, d.lecture.title, ...d.cards.map((c) => c.front)].some((v) =>
          v.toLowerCase().includes(q),
        )),
  );
  const sum = (d: Deck) => summarizeDeck(d, progress[d.id]);
  const sorted = [...list];
  switch (query.sort) {
    case "recent":
      sorted.sort((a, b) => (sum(b).lastReviewed ?? "").localeCompare(sum(a).lastReviewed ?? ""));
      break;
    case "name":
      sorted.sort((a, b) => a.title.localeCompare(b.title));
      break;
    case "progress":
      sorted.sort((a, b) => sum(b).percent - sum(a).percent);
      break;
    case "due":
      sorted.sort((a, b) => sum(b).due / sum(b).total - sum(a).due / sum(a).total);
      break;
  }
  return sorted;
}

/** Whole days between two ISO dates (b − a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

export function isoDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export interface CreateSource {
  readonly id: string;
  readonly kind: "lecture" | "summary" | "notes";
  readonly title: string;
  readonly suggestedTitle: string;
}

export const CARD_COUNTS = [10, 20, 30, 40] as const;
