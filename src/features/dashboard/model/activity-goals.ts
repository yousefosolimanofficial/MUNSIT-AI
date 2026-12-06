/*
 * Recent Activity and Upcoming Goals models (Dashboard D5). Presentation types only: nothing here
 * calls a backend, and no backend contract exists yet. The production route never builds these
 * states, so it shows no activity and no goals. Missing data is never read as "no activity" or
 * "no goals". The Figma examples live only in `activity-goals.fixture.ts` (development fixture).
 */

/** The four Figma activity kinds (component set `Activity Item` `2210:276`). */
export type ActivityKind = "lectureStudied" | "quizCompleted" | "aiQuestion" | "summaryDownloaded";

export interface ActivityEvent {
  readonly id: string;
  readonly kind: ActivityKind;
  /** Already formatted by the data source (for example "Studied Lecture 4"). */
  readonly title: string;
  /** Course line, from the data source. */
  readonly subtitle: string;
  /** Relative time, already formatted by the data source (for example "Yesterday"). */
  readonly time: string;
}

export interface Goal {
  readonly id: string;
  readonly label: string;
  readonly done: boolean;
}

/** A section's state. `unavailable`: unknown or failed data, never "empty". */
export type SectionState<T> =
  | { readonly status: "loading" }
  | { readonly status: "unavailable" }
  | { readonly status: "ready"; readonly items: readonly T[] };

export type RecentActivityState = SectionState<ActivityEvent>;
export type UpcomingGoalsState = SectionState<Goal>;

/** Completed / total, derived only from the goals given. */
export function goalProgress(goals: readonly Goal[]): { done: number; total: number } {
  return { done: goals.filter((g) => g.done).length, total: goals.length };
}
