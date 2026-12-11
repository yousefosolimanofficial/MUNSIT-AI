import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import {
  SUMMARIES_FIXTURE,
  SUMMARY_CREATE_LECTURES_FIXTURE,
  SUMMARY_STATS_FIXTURE,
  SummariesPage,
  type SummaryLibraryState,
} from "@/features/summaries";
import { ROUTES } from "@/i18n/routes";

/*
 * Development-only FIXTURE for My Summaries (Phase 14, Batch 01). Not a route in production
 * (`.fixture.tsx`) and `notFound()` as a second guard. `?state=`: `default` | `loading` | `error`
 * | `empty` | `unavailable` (what production shows). Cards are Figma page 08 samples, not user data.
 */

export const metadata: Metadata = {
  title: "Fixture · My Summaries",
  robots: { index: false, follow: false },
};

const STATES = ["default", "loading", "error", "empty", "unavailable"] as const;
type FixtureState = (typeof STATES)[number];

const BANNER = {
  ar: "معاينة تطوير فقط — بيانات تجريبية وليست بيانات مستخدم حقيقية.",
  en: "Development preview only — sample fixtures, not real user data.",
} as const;

function stateFor(name: FixtureState): SummaryLibraryState {
  switch (name) {
    case "default":
      return { kind: "ready", summaries: SUMMARIES_FIXTURE, stats: SUMMARY_STATS_FIXTURE };
    case "empty":
      return { kind: "ready", summaries: [], stats: { total: 0, courses: 0, saved: 0 } };
    case "loading":
    case "error":
    case "unavailable":
      return { kind: name };
  }
}

export default async function SummariesFixturePage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const [{ state: stateParam }, locale, messages] = await Promise.all([
    searchParams,
    getLocale(),
    getMessages(),
  ]);
  const name = STATES.find((s) => s === stateParam) ?? "default";
  return (
    <div className="flex flex-col gap-[16px]">
      <p
        role="note"
        data-fixture-banner=""
        className="rounded-md bg-semantic-warning px-md py-xs text-center text-dashboard-button text-on-accent"
      >
        {BANNER[locale === "en" ? "en" : "ar"]}
      </p>
      <SummariesPage
        state={stateFor(name)}
        copy={messages.summaries}
        locale={locale}
        demo={{
          readerPath: ROUTES["dev.summaryReaderFixture"],
          createLectures: SUMMARY_CREATE_LECTURES_FIXTURE,
        }}
      />
    </div>
  );
}
