import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import {
  TUTOR_LESSON_FIXTURE,
  TUTOR_QUIZ_FIXTURE,
  TUTOR_SAMPLE_CONVERSATION,
  TutorExperience,
  TutorUnavailable,
  type TutorDemoState,
} from "@/features/ai-tutor";
import { ROUTES } from "@/i18n/routes";

import { FixtureBanner } from "../Batch02Banner";

/*
 * Development-only demo for the AI Tutor (Phase 13, Batch 03). Plays a fixed sample lesson from
 * Figma; typed questions always return the designed error (no AI service, no fabricated answer).
 * `?state=` selects: setup (default) | workspace | sample | loading | error | completed | unavailable.
 */

export const metadata: Metadata = {
  title: "Fixture · AI Tutor",
  robots: { index: false, follow: false },
};

const STATES: readonly TutorDemoState[] = [
  "setup",
  "workspace",
  "sample",
  "loading",
  "error",
  "completed",
];

export default async function TutorFixturePage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const [{ state }, locale, messages] = await Promise.all([
    searchParams,
    getLocale(),
    getMessages(),
  ]);
  const lang = locale === "en" ? "en" : "ar";
  const initial = STATES.find((s) => s === state) ?? "setup";
  return (
    <div className="flex flex-col gap-[16px]">
      <FixtureBanner locale={locale} />
      {state === "unavailable" ? (
        <TutorUnavailable copy={messages.aiTutor} />
      ) : (
        <TutorExperience
          key={initial}
          copy={messages.aiTutor}
          lesson={TUTOR_LESSON_FIXTURE[lang]}
          quiz={TUTOR_QUIZ_FIXTURE[lang]}
          sample={TUTOR_SAMPLE_CONVERSATION[lang]}
          initial={initial}
          backPath={ROUTES["dev.lectureDetailsFixture"]}
          libraryPath={ROUTES["dev.lecturesFixture"]}
        />
      )}
    </div>
  );
}
