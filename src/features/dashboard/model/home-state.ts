/*
 * Dashboard home state (Dashboard D1). The presentation never infers a state from missing data.
 *
 * - `unavailable`: no confirmed Dashboard data source. Shows the approved static UI only (Welcome
 *   Hero, Quick Actions, AI Motivation Card) and no statistics, lectures, courses or activity.
 *   It does NOT mean the account is empty.
 * - `first-time`: the backend has confirmed that the user has no data. Only an adapter that
 *   reports `hasContent: false` produces it.
 * - `default`: the backend has confirmed content. D1 renders the same static UI as `unavailable`;
 *   the data sections come in later increments.
 *
 * No backend endpoint exists yet, so the route uses `UNAVAILABLE_DASHBOARD_SOURCE`. A future adapter
 * implements `DashboardHomeSource` against a confirmed contract; nothing here calls a backend.
 */

export type DashboardHomeState = "unavailable" | "first-time" | "default";

/** What a future backend adapter must report. `null`: unknown or failed, never "empty". */
export interface DashboardHomeSummary {
  /** `false` only when the backend confirms the user has no lectures or other content. */
  readonly hasContent: boolean;
}

export interface DashboardHomeSource {
  getHomeSummary(): Promise<DashboardHomeSummary | null>;
}

/** The only source until a Dashboard backend contract exists: it never reports data. */
export const UNAVAILABLE_DASHBOARD_SOURCE: DashboardHomeSource = {
  getHomeSummary: () => Promise.resolve(null),
};

/** First-time only on a confirmed empty account; unknown data stays `unavailable`. */
export function homeStateFrom(summary: DashboardHomeSummary | null): DashboardHomeState {
  if (summary === null) return "unavailable";
  return summary.hasContent ? "default" : "first-time";
}

export async function resolveHomeState(source: DashboardHomeSource): Promise<DashboardHomeState> {
  try {
    return homeStateFrom(await source.getHomeSummary());
  } catch {
    return "unavailable";
  }
}

/**
 * Splits the greeting template around `{name}` so the name can sit in its own direction isolate.
 * `null` when the template does not contain exactly one `{name}`.
 */
export function splitGreeting(template: string): { before: string; after: string } | null {
  const parts = template.split("{name}");
  if (parts.length !== 2) return null;
  const [before = "", after = ""] = parts;
  return { before, after };
}
