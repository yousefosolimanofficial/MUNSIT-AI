import { getTranslations } from "next-intl/server";

import type { DashboardHomeState } from "../model/home-state";
import type { RecentActivityState, UpcomingGoalsState } from "../model/activity-goals";
import type { NeedsAttentionState, PerformanceState } from "../model/attention-performance";
import type { ContinueLearningState } from "../model/continue-learning";
import type { MyCoursesState } from "../model/my-courses";
import type { ProgressSummaryState } from "../model/progress-summary";
import type { RecentLecturesState } from "../model/recent-lectures";
import { ContinueLearningSection } from "./ContinueLearningSection";
import { FirstTimeState } from "./FirstTimeState";
import { MyCoursesSection } from "./MyCoursesSection";
import { NeedsAttention } from "./NeedsAttention";
import { PerformanceChart } from "./PerformanceChart";
import { ProgressSummary } from "./ProgressSummary";
import { QuickActions } from "./QuickActions";
import { RecentActivity } from "./RecentActivity";
import { RecentLecturesSection } from "./RecentLecturesSection";
import { UnavailableNotice } from "./UnavailableNotice";
import { UpcomingGoals } from "./UpcomingGoals";
import { WelcomeHero } from "./WelcomeHero";

/*
 * Dashboard home (Dashboard D1: Home Foundation and First-Time UI). Rendered inside the existing
 * app shell (Phase 05), which owns the Sidebar, Rail, Top Bar, bottom navigation and `<main>`.
 *
 * - `unavailable` and `default`: the Hero row (Welcome Hero, Quick Actions, AI Motivation Card).
 *   No statistics, lectures, courses or activity: those sections come in later increments and
 *   only from a confirmed data source.
 *   - `unavailable` (owner decisions D1-3, D1-4): the neutral subtitle, which claims no progress,
 *     and the non-blocking data-unavailable notice below the Hero row.
 *   - `default` (confirmed data, and the isolated preview): the Figma progress subtitle.
 * - Continue Learning (D2; card from package M-01): rendered only when `continueLearning` is
 *   given, below the Hero row (and its notice) and above Progress Summary, as in Figma. The
 *   production route passes none (no contract). Its action stays unavailable.
 * - Recent Lectures (D2; rows from package M-02): rendered only when `recentLectures` is given,
 *   after Continue Learning and before Progress Summary, as in Figma. The production route passes
 *   none (no contract). Each row's "Open" action stays unavailable.
 * - Progress Summary (D3): rendered only when `progress` is given. The production route passes
 *   none (no statistics contract), so it shows no numbers; the development fixture passes the
 *   labelled sample, loading and unavailable states. Never shown with First-Time.
 * - My Courses (D4; cards from package M-03): rendered only when `myCourses` is given, after
 *   Progress Summary and before the Chart + Attention row, as in Figma. The production route
 *   passes none (no contract). Each card's "Open course" action stays unavailable.
 * - Row / Activity + Goals (D5): rendered only when `activity` and `goals` are given (the same
 *   rule). Desktop: one row, Recent Activity at the inline start filling the width, Upcoming Goals
 *   500 wide, equal heights; Tablet and Mobile: stacked, Activity first. Gap 20.
 * - Row / Chart + Attention (D6): rendered only when `attention` and `performance` are given (the
 *   same rule), above Activity + Goals as in Figma. Desktop: one row, Needs Attention 540 at the
 *   inline start, the Performance Chart filling the rest, equal heights; Tablet and Mobile:
 *   stacked, Needs Attention first. Gap 20.
 * - `first-time`: the full-width Welcome Hero with the First-Time subtitle, then the First-Time
 *   Empty State (Figma `2482:1599` / `2482:2146` / `2482:2677`: no Quick Actions or Motivation Card).
 *
 * Copy: the `dashboard` namespace (Arabic verbatim from Figma page 03; English PROPOSED).
 */

export interface DashboardHomeProps {
  state: DashboardHomeState;
  /** The development BFF session is enabled: the greeting may read the signed-in user's name. */
  sessionEnabled: boolean;
  /** Development fixture only. */
  previewName?: string;
  /** Continue Learning state. Omitted in production until a contract exists. */
  continueLearning?: ContinueLearningState;
  /** Recent Lectures state. Omitted in production until a contract exists. */
  recentLectures?: RecentLecturesState;
  /** Progress Summary state from a data source. Omitted in production until a contract exists. */
  progress?: ProgressSummaryState;
  /** My Courses state. Omitted in production until a contract exists. */
  myCourses?: MyCoursesState;
  /** Recent Activity and Upcoming Goals states. Omitted in production until a contract exists. */
  activity?: RecentActivityState;
  goals?: UpcomingGoalsState;
  /** Needs Attention and Performance Chart states. Omitted in production until a contract exists. */
  attention?: NeedsAttentionState;
  performance?: PerformanceState;
  /** Development fixture only: the chart's initially selected week (Figma reference: 7). */
  chartWeek?: number;
}

const STACK = "flex flex-col gap-[20px] rail:gap-[24px]";
const HERO_ROW = "flex flex-col gap-[20px] xl:flex-row";

export async function DashboardHome({
  state,
  sessionEnabled,
  previewName,
  continueLearning,
  recentLectures,
  progress,
  myCourses,
  activity,
  goals,
  attention,
  performance,
  chartWeek,
}: DashboardHomeProps) {
  const t = await getTranslations("dashboard");
  const firstTime = state === "first-time";
  const unavailable = state === "unavailable";
  const hero = {
    greeting: t.raw("hero.greeting") as string,
    greetingNoName: t("hero.greetingNoName"),
    subtitle: firstTime
      ? t("hero.subtitleFirstTime")
      : unavailable
        ? t("hero.subtitleUnavailable")
        : t("hero.subtitle"),
  };
  const heroProps = {
    copy: hero,
    sessionEnabled,
    ...(previewName !== undefined ? { previewName } : {}),
  };

  if (firstTime) {
    return (
      <div data-dashboard-home="first-time" className={STACK}>
        <WelcomeHero {...heroProps} />
        <FirstTimeState
          copy={{
            title: t("firstTime.title"),
            body: t("firstTime.body"),
            addFirst: t("firstTime.addFirst"),
            record: t("firstTime.record"),
            footnote: t("firstTime.footnote"),
          }}
        />
      </div>
    );
  }

  return (
    <div data-dashboard-home={state} className={STACK}>
      <div className={HERO_ROW}>
        <WelcomeHero {...heroProps} className="xl:flex-1" />
        <QuickActions
          copy={{
            uploadTitle: t("quickActions.upload.title"),
            uploadFormats: t("quickActions.upload.formats"),
            motivation: t("motivation.text"),
            signature: t("motivation.signature"),
          }}
        />
      </div>
      {unavailable ? <UnavailableNotice message={t("unavailableNotice")} /> : null}
      {continueLearning ? (
        <ContinueLearningSection
          state={continueLearning}
          copy={{
            heading: t("continueLearning.heading"),
            actionLabel: t("continueLearning.action"),
            unavailable: t("unavailableNotice"),
          }}
        />
      ) : null}
      {recentLectures ? (
        <RecentLecturesSection
          state={recentLectures}
          copy={{
            title: t("recentLectures.title"),
            open: t("recentLectures.open"),
            status: {
              ready: t("recentLectures.status.ready"),
              processing: t("recentLectures.status.processing"),
              pending: t("recentLectures.status.pending"),
              failed: t("recentLectures.status.failed"),
            },
            unavailable: t("unavailableNotice"),
          }}
        />
      ) : null}
      {progress ? (
        <ProgressSummary
          state={progress}
          copy={{
            title: t("progress.title"),
            labels: {
              lecturesStudied: t("progress.labels.lecturesStudied"),
              quizAverage: t("progress.labels.quizAverage"),
              aiQuestions: t("progress.labels.aiQuestions"),
              weakPoints: t("progress.labels.weakPoints"),
            },
            unavailable: t("unavailableNotice"),
          }}
        />
      ) : null}
      {myCourses ? (
        <MyCoursesSection
          state={myCourses}
          copy={{
            title: t("myCourses.title"),
            open: t("myCourses.open"),
            unavailable: t("unavailableNotice"),
            lectures: (count) => t("myCourses.lectures", { count }),
          }}
        />
      ) : null}
      {attention && performance ? (
        <div data-dashboard-attention-chart="" className="flex flex-col gap-[20px] xl:flex-row">
          <NeedsAttention
            state={attention}
            copy={{
              title: t("attention.title"),
              countChip: t.raw("attention.countChip") as string,
              levels: { weak: t("attention.levels.weak"), medium: t("attention.levels.medium") },
              smartReview: t("attention.smartReview"),
              unavailable: t("unavailableNotice"),
            }}
            className="xl:w-[540px] xl:shrink-0"
          />
          <PerformanceChart
            state={performance}
            copy={{
              title: t("performance.title"),
              subtitle: t("performance.subtitle"),
              rangeChip: t.raw("performance.rangeChip") as string,
              weekLabel: t.raw("performance.weekLabel") as string,
              tableWeek: t("performance.tableWeek"),
              tableScore: t("performance.tableScore"),
              unavailable: t("unavailableNotice"),
            }}
            className="xl:flex-1"
            {...(chartWeek !== undefined ? { initialWeek: chartWeek } : {})}
          />
        </div>
      ) : null}
      {activity && goals ? (
        <div data-dashboard-activity-goals="" className="flex flex-col gap-[20px] xl:flex-row">
          <RecentActivity
            state={activity}
            copy={{ title: t("activity.title"), unavailable: t("unavailableNotice") }}
            className="xl:flex-1"
          />
          <UpcomingGoals
            state={goals}
            copy={{
              title: t("goals.title"),
              unavailable: t("unavailableNotice"),
              status: { done: t("goals.status.done"), open: t("goals.status.open") },
            }}
            className="xl:w-[500px] xl:shrink-0"
          />
        </div>
      ) : null}
    </div>
  );
}
