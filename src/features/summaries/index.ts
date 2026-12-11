/*
 * Summaries feature (Roadmap Phase 14, Batch 01): My Summaries library.
 * "UI-complete, not functional": no Summaries backend contract exists. The route resolves
 * `UNAVAILABLE_SUMMARY_SOURCE` and shows an honest unavailable notice, never sample summaries.
 */
export { SummariesPage, type SummariesCopy } from "./components/SummariesPage";
export {
  filterSummaries,
  resolveSummaryLibrary,
  SUMMARY_TYPES,
  UNAVAILABLE_SUMMARY_SOURCE,
  type Summary,
  type SummaryLibrarySource,
  type SummaryLibraryState,
  type SummaryType,
} from "./model/library";
/** DEVELOPMENT FIXTURE ONLY: Figma sample cards for the dev fixture page and tests. */
export { SUMMARIES_FIXTURE, SUMMARY_STATS_FIXTURE } from "./model/summaries.fixture";
