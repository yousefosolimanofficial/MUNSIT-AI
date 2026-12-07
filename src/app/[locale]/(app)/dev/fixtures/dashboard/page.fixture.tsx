import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import {
  CONTINUE_LEARNING_FIXTURE,
  DashboardHome,
  MY_COURSES_FIXTURE,
  NEEDS_ATTENTION_FIXTURE,
  PERFORMANCE_FIXTURE,
  RECENT_LECTURES_FIXTURE,
  PROGRESS_SUMMARY_FIXTURE,
  RECENT_ACTIVITY_FIXTURE,
  UPCOMING_GOALS_FIXTURE,
  type ContinueLearningState,
  type DashboardHomeState,
  type MyCoursesState,
  type NeedsAttentionState,
  type PerformanceState,
  type RecentLecturesState,
  type ProgressSummaryState,
  type RecentActivityState,
  type UpcomingGoalsState,
} from "@/features/dashboard";

/*
 * Development-only FIXTURE for the Dashboard home states (Dashboard D1, owner decision 2026-12-04:
 * labelled development fixtures are allowed for previews and isolated tests).
 * - Not a route in production: `.fixture.tsx` is a page extension only outside production
 *   (next.config.ts). The `notFound()` below is a second guard.
 * - `?state=`: `unavailable` (default) | `first-time` | `default`. These are presentation states,
 *   not data: nothing here calls or simulates a backend.
 * - `?name=sample`: a labelled sample name ("أحمد" / "Ahmed", the Figma example) for the greeting.
 *   It is never used outside this fixture.
 * - `?stats=` (Dashboard D3): `sample` (the Figma sample statistics, labelled fixture values) |
 *   `loading` | `unavailable`. Omitted: no Progress Summary, exactly as in production.
 * - `?row=` (Dashboard D5, Recent Activity and Upcoming Goals): `sample` | `loading` |
 *   `unavailable`. Omitted: no row, exactly as in production.
 * - `?continue=` (Dashboard D2, Continue Learning): `sample` | `loading` | `unavailable`. Omitted: no
 *   section, exactly as in production.
 * - `?lectures=` (Dashboard D2, Recent Lectures): `sample` | `loading` | `unavailable`. Omitted: no
 *   section, exactly as in production.
 * - `?courses=` (Dashboard D4, My Courses): `sample` | `loading` | `unavailable`. Omitted: no
 *   section, exactly as in production.
 * - `?chart=` (Dashboard D6, Needs Attention and Performance Chart): `sample` | `loading` |
 *   `unavailable`. Omitted: no row, exactly as in production. `&week=7` selects week 7, the Figma
 *   reference frame; the default selection is the most recent week.
 */

export const metadata: Metadata = {
  title: "Fixture · Dashboard",
  robots: { index: false, follow: false },
};

const STATES: readonly DashboardHomeState[] = ["unavailable", "first-time", "default"];
const SAMPLE_NAME = { ar: "أحمد", en: "Ahmed" } as const;
const BANNER = {
  ar: "معاينة تطوير فقط — بيانات تجريبية وليست بيانات مستخدم حقيقية.",
  en: "Development preview only — sample fixtures, not real user data.",
} as const;

export default async function DashboardFixturePage({
  searchParams,
}: {
  searchParams: Promise<{
    state?: string;
    name?: string;
    stats?: string;
    row?: string;
    chart?: string;
    week?: string;
    continue?: string;
    lectures?: string;
    courses?: string;
  }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const [
    { state: stateParam, name, stats, row, chart, week, continue: cont, lectures, courses },
    locale,
  ] = await Promise.all([searchParams, getLocale()]);
  const state = STATES.find((s) => s === stateParam) ?? "unavailable";
  const lang = locale === "en" ? "en" : "ar";
  const progress: ProgressSummaryState | undefined =
    stats === "sample"
      ? { status: "ready", stats: PROGRESS_SUMMARY_FIXTURE[lang] }
      : stats === "loading" || stats === "unavailable"
        ? { status: stats }
        : undefined;
  const rowStatus = row === "loading" || row === "unavailable" ? row : null;
  const chartStatus = chart === "loading" || chart === "unavailable" ? chart : null;
  const attention: NeedsAttentionState | undefined =
    chart === "sample"
      ? { status: "ready", items: NEEDS_ATTENTION_FIXTURE }
      : chartStatus
        ? { status: chartStatus }
        : undefined;
  const performance: PerformanceState | undefined =
    chart === "sample"
      ? { status: "ready", series: PERFORMANCE_FIXTURE }
      : chartStatus
        ? { status: chartStatus }
        : undefined;
  const chartWeek = week === "7" ? 7 : undefined;
  const myCourses: MyCoursesState | undefined =
    courses === "sample"
      ? { status: "ready", items: MY_COURSES_FIXTURE[lang] }
      : courses === "loading" || courses === "unavailable"
        ? { status: courses }
        : undefined;
  const recentLectures: RecentLecturesState | undefined =
    lectures === "sample"
      ? { status: "ready", items: RECENT_LECTURES_FIXTURE[lang] }
      : lectures === "loading" || lectures === "unavailable"
        ? { status: lectures }
        : undefined;
  const continueLearning: ContinueLearningState | undefined =
    cont === "sample"
      ? { status: "ready", lecture: CONTINUE_LEARNING_FIXTURE }
      : cont === "loading" || cont === "unavailable"
        ? { status: cont }
        : undefined;
  const activity: RecentActivityState | undefined =
    row === "sample"
      ? { status: "ready", items: RECENT_ACTIVITY_FIXTURE[lang] }
      : rowStatus
        ? { status: rowStatus }
        : undefined;
  const goals: UpcomingGoalsState | undefined =
    row === "sample"
      ? { status: "ready", items: UPCOMING_GOALS_FIXTURE[lang] }
      : rowStatus
        ? { status: rowStatus }
        : undefined;

  return (
    <div data-dashboard-fixture={state} className="flex flex-col gap-[16px]">
      <p
        role="note"
        data-dashboard-fixture-banner=""
        className="rounded-md bg-semantic-warning px-md py-xs text-center text-dashboard-button text-surface-void-black"
      >
        {BANNER[lang]}
      </p>
      <DashboardHome
        state={state}
        sessionEnabled={false}
        {...(name === "sample" ? { previewName: SAMPLE_NAME[lang] } : {})}
        {...(progress ? { progress } : {})}
        {...(activity && goals ? { activity, goals } : {})}
        {...(attention && performance ? { attention, performance } : {})}
        {...(chartWeek !== undefined ? { chartWeek } : {})}
        {...(continueLearning ? { continueLearning } : {})}
        {...(recentLectures ? { recentLectures } : {})}
        {...(myCourses ? { myCourses } : {})}
      />
    </div>
  );
}
