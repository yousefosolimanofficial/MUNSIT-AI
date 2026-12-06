/*
 * Progress Summary model (Dashboard D3). Presentation types only: nothing here calls a backend.
 *
 * No Dashboard statistics contract exists yet, so the production route never builds a
 * `ProgressSummaryState`: the Dashboard stays in its `unavailable` home state and shows no numbers.
 * A future adapter maps a confirmed contract to `DashboardStat` values. The Figma sample values
 * live only in `progress-summary.fixture.ts` (development fixture).
 */

/** The four Figma statistics (`Section / Progress Summary` `2219:149`). Labels are i18n copy. */
export type DashboardStatKind = "lecturesStudied" | "quizAverage" | "aiQuestions" | "weakPoints";

/** Delta Chip colour (Figma: Success Green, Info Blue, Coral Pulse). */
export type DashboardStatTone = "success" | "info" | "coral";

export interface DashboardStat {
  readonly kind: DashboardStatKind;
  /** Already formatted by the adapter (for example "78%"). Never computed or invented here. */
  readonly value: string;
  /** Optional chip text from the data source (for example "+2 this week"). */
  readonly delta?: { readonly text: string; readonly tone: DashboardStatTone };
}

/**
 * - `loading`: skeletons at the loaded geometry (no layout shift).
 * - `unavailable`: the section's data failed or does not exist; no values are shown.
 * - `ready`: values from a data source (or the labelled development fixture).
 */
export type ProgressSummaryState =
  | { readonly status: "loading" }
  | { readonly status: "unavailable" }
  | { readonly status: "ready"; readonly stats: readonly DashboardStat[] };

/** Figma order (inline start first). */
export const STAT_KINDS: readonly DashboardStatKind[] = [
  "lecturesStudied",
  "quizAverage",
  "aiQuestions",
  "weakPoints",
];
