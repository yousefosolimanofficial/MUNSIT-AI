/*
 * Dashboard feature (Roadmap Phase 09). D1: Home Foundation and First-Time UI; D3: Progress Summary; D5: Recent Activity and Upcoming Goals.
 * "UI-complete, not functional": no Dashboard data source exists; the route renders the
 * `unavailable` state and never infers an empty account from missing data.
 */
export { DashboardHome, type DashboardHomeProps } from "./components/DashboardHome";
export {
  homeStateFrom,
  resolveHomeState,
  UNAVAILABLE_DASHBOARD_SOURCE,
  type DashboardHomeSource,
  type DashboardHomeState,
  type DashboardHomeSummary,
} from "./model/home-state";
export {
  STAT_KINDS,
  type DashboardStat,
  type DashboardStatKind,
  type DashboardStatTone,
  type ProgressSummaryState,
} from "./model/progress-summary";
/** DEVELOPMENT FIXTURE ONLY: Figma sample statistics for the labelled fixture page. */
export { PROGRESS_SUMMARY_FIXTURE } from "./model/progress-summary.fixture";
export {
  goalProgress,
  type ActivityEvent,
  type ActivityKind,
  type Goal,
  type RecentActivityState,
  type UpcomingGoalsState,
} from "./model/activity-goals";
/** DEVELOPMENT FIXTURE ONLY: Figma sample activity and goals for the labelled fixture page. */
export { RECENT_ACTIVITY_FIXTURE, UPCOMING_GOALS_FIXTURE } from "./model/activity-goals.fixture";
