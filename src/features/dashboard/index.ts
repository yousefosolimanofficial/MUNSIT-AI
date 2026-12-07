/*
 * Dashboard feature (Roadmap Phase 09). D1: Home Foundation and First-Time UI; D3: Progress Summary; D5: Recent Activity and Upcoming Goals;
 * D6: Needs Attention and Performance Chart.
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
export {
  isDrawableSeries,
  MAX_ATTENTION_TOPICS,
  type AttentionTopic,
  type NeedsAttentionState,
  type PerformancePoint,
  type PerformanceSeries,
  type PerformanceState,
  type TopicLevel,
} from "./model/attention-performance";
/** DEVELOPMENT FIXTURE ONLY: Figma sample topics and scores for the labelled fixture page. */
export {
  NEEDS_ATTENTION_FIXTURE,
  PERFORMANCE_FIXTURE,
} from "./model/attention-performance.fixture";
export {
  ContinueLearningCard,
  type ContinueLearningCardProps,
  type ContinueLearningCopy,
  type ContinueLearningThumbnail,
} from "./components/ContinueLearningCard";
export type { ContinueLearningLecture, ContinueLearningState } from "./model/continue-learning";
/** DEVELOPMENT FIXTURE ONLY: Figma's sample lecture for the labelled fixture page. */
export { CONTINUE_LEARNING_FIXTURE } from "./model/continue-learning.fixture";
export {
  RecentLectureRow,
  type RecentLectureRowCopy,
  type RecentLectureRowProps,
  type RecentLectureRowSize,
} from "./components/RecentLectureRow";
export type { RecentLecture, RecentLecturesState } from "./model/recent-lectures";
/** DEVELOPMENT FIXTURE ONLY: the three Figma sample lectures for the labelled fixture page. */
export { RECENT_LECTURES_FIXTURE } from "./model/recent-lectures.fixture";
export {
  CourseCard,
  type CourseCardCopy,
  type CourseCardIcon,
  type CourseCardTone,
  type CourseCardProps,
} from "./components/CourseCard";
export type { MyCourse, MyCoursesState } from "./model/my-courses";
/** DEVELOPMENT FIXTURE ONLY: the four Figma sample courses for the labelled fixture page. */
export { MY_COURSES_FIXTURE } from "./model/my-courses.fixture";
