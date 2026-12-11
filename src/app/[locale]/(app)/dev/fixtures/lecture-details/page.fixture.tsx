import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import {
  LECTURE_DETAIL_FIXTURE,
  LectureDetailPage,
  type LectureDetailState,
} from "@/features/lectures";
import { ROUTES } from "@/i18n/routes";

/*
 * Development-only FIXTURE for Lecture Details (Phase 11, Batch 01).
 * - Not a route in production (`.fixture.tsx`, next.config.ts) and `notFound()` as a second guard.
 * - `?state=`: `ready` (default) | `loading` | `processing` | `error` | `transcript-empty` |
 *   `transcript-error` | `unavailable` (what production shows).
 * - Content is Figma page 05 sample content (model/lecture-detail.fixture.ts), not user data.
 */

export const metadata: Metadata = {
  title: "Fixture · Lecture Details",
  robots: { index: false, follow: false },
};

const STATES = [
  "ready",
  "loading",
  "processing",
  "error",
  "transcript-empty",
  "transcript-error",
  "unavailable",
] as const;
type FixtureState = (typeof STATES)[number];

const BANNER = {
  ar: "معاينة تطوير فقط — بيانات تجريبية وليست بيانات مستخدم حقيقية.",
  en: "Development preview only — sample fixtures, not real user data.",
} as const;

function stateFor(name: FixtureState): LectureDetailState {
  const lecture = LECTURE_DETAIL_FIXTURE;
  switch (name) {
    case "ready":
      return { kind: "ready", lecture };
    case "processing":
      return { kind: "processing", lecture };
    case "transcript-empty":
      return { kind: "ready", lecture: { ...lecture, transcript: { kind: "empty" } } };
    case "transcript-error":
      return { kind: "ready", lecture: { ...lecture, transcript: { kind: "error" } } };
    case "loading":
    case "error":
    case "unavailable":
      return { kind: name };
  }
}

export default async function LectureDetailsFixturePage({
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
  const name = STATES.find((s) => s === stateParam) ?? "ready";

  return (
    <div className="flex flex-col gap-[16px]">
      <p
        role="note"
        data-fixture-banner=""
        className="rounded-md bg-semantic-warning px-md py-xs text-center text-dashboard-button text-on-accent"
      >
        {BANNER[locale === "en" ? "en" : "ar"]}
      </p>
      <LectureDetailPage
        state={stateFor(name)}
        copy={messages.lectureDetail}
        locale={locale}
        backPath={ROUTES["dev.lecturesFixture"]}
        summaryLink={{ pathname: ROUTES["dev.summaryReaderFixture"], query: { id: "sx-1" } }}
        questionBankPath={ROUTES["dev.questionGeneratorFixture"]}
        tutorPath={ROUTES["dev.tutorFixture"]}
        demoAudio
      />
    </div>
  );
}
