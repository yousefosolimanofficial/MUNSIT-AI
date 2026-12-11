import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import {
  LECTURES_FIXTURE,
  LectureLibraryPage,
  type LectureLibraryState,
} from "@/features/lectures";
import { ROUTES } from "@/i18n/routes";

/*
 * Development-only FIXTURE for the Lecture Library (Phase 10 P10-1, owner decision D-P10-3).
 * - Not a route in production: `.fixture.tsx` is a page extension only outside production
 *   (next.config.ts). The `notFound()` below is a second guard.
 * - `?state=`: `default` (12 labelled samples) | `loading` | `error` | `partial` (the first 8
 *   samples, flagged partial) | `empty` (a confirmed empty library) | `unavailable` (what
 *   production shows).
 * - Every lecture is a labelled SAMPLE (src/features/lectures/model/lectures.fixture.ts): Figma's
 *   six example cards plus six sample rows. None is user data; nothing calls or simulates a
 *   backend.
 */

export const metadata: Metadata = {
  title: "Fixture · Lecture Library",
  robots: { index: false, follow: false },
};

const STATES = ["default", "loading", "error", "partial", "empty", "unavailable"] as const;
type FixtureState = (typeof STATES)[number];

const BANNER = {
  ar: "معاينة تطوير فقط — بيانات تجريبية وليست بيانات مستخدم حقيقية.",
  en: "Development preview only — sample fixtures, not real user data.",
} as const;

function stateFor(name: FixtureState): LectureLibraryState {
  switch (name) {
    case "default":
      return { kind: "ready", lectures: LECTURES_FIXTURE, partial: false };
    case "partial":
      return { kind: "ready", lectures: LECTURES_FIXTURE.slice(0, 8), partial: true };
    case "empty":
      return { kind: "ready", lectures: [], partial: false };
    case "loading":
    case "error":
    case "unavailable":
      return { kind: name };
  }
}

export default async function LectureLibraryFixturePage({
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
      <LectureLibraryPage
        state={stateFor(name)}
        copy={messages.lectures}
        locale={locale}
        detailPath={ROUTES["dev.lectureDetailsFixture"]}
        recordPath={ROUTES["dev.recordingFixture"]}
      />
    </div>
  );
}
