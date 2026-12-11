import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import { QUESTION_SETS_FIXTURE, QUIZ_ATTEMPTS_FIXTURE, QuizRunner } from "@/features/question-bank";
import { ROUTES } from "@/i18n/routes";

import { FixtureBanner } from "../Batch02Banner";

/*
 * Development-only FIXTURE for Quiz → Results → Answer Review (Phase 15, Batch 02).
 * `?id=<set>` (default `qs-bst`), `?mode=practice|exam` starts a fresh attempt, `?view=review`
 * opens the review of a submitted attempt, `?seconds=N` shortens the exam timer (testing).
 */

export const metadata: Metadata = {
  title: "Fixture · Quiz",
  robots: { index: false, follow: false },
};

export default async function QuizFixturePage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; mode?: string; view?: string; seconds?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const [params, locale, messages] = await Promise.all([searchParams, getLocale(), getMessages()]);
  const mode = params.mode === "practice" || params.mode === "exam" ? params.mode : null;
  const seconds =
    params.seconds && /^\d{1,4}$/.test(params.seconds) ? Number(params.seconds) : null;
  const setId = params.id ?? "qs-bst";
  return (
    <div className="flex flex-col gap-[16px]">
      <FixtureBanner locale={locale} />
      <QuizRunner
        key={`${setId}-${mode ?? ""}-${params.view ?? ""}`}
        setId={setId}
        seedSets={QUESTION_SETS_FIXTURE}
        seedAttempts={QUIZ_ATTEMPTS_FIXTURE}
        copy={messages.questionBank}
        links={{
          library: ROUTES["dev.questionsFixture"],
          lecture: ROUTES["dev.lectureDetailsFixture"],
        }}
        mode={mode}
        initialView={params.view === "review" ? "review" : null}
        timerSeconds={seconds}
      />
    </div>
  );
}
