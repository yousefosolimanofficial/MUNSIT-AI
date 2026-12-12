/*
 * Summaries feature (Roadmap Phase 14, Batch 01): My Summaries library.
 * "UI-complete, not functional": no Summaries backend contract exists. The route resolves
 * `UNAVAILABLE_SUMMARY_SOURCE` and shows an honest unavailable notice, never sample summaries.
 */
export { SummariesPage, type SummariesCopy, type SummariesDemo } from "./components/SummariesPage";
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
export {
  SUMMARIES_FIXTURE,
  SUMMARY_CREATE_LECTURES_FIXTURE,
  SUMMARY_STATS_FIXTURE,
} from "./model/summaries.fixture";
export {
  SummaryReaderPage,
  TreeDiagram,
  type SummaryReaderCopy,
  type SummaryReaderLinks,
} from "./components/SummaryReader";
export {
  resolveSummaryReader,
  summaryToText,
  UNAVAILABLE_SUMMARY_READER_SOURCE,
  type ReaderBlock,
  type SummaryDocument,
  type SummaryReaderSource,
  type SummaryReaderState,
} from "./model/reader";
/** DEVELOPMENT FIXTURE ONLY: the Figma Reader sample (Binary Search Trees). */
export { SUMMARY_DOCUMENT_FIXTURE, summaryDocumentFixture } from "./model/reader.fixture";
export { useDemoSummaries } from "./model/summaries-demo-store.fixture";
