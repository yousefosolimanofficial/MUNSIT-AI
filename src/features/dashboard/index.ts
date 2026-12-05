/*
 * Dashboard feature (Roadmap Phase 09). Increment D1: Home Foundation and First-Time UI.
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
