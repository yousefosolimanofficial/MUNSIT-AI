import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import { GENERATOR_SOURCES_FIXTURE, QuizGeneratorPage } from "@/features/question-bank";
import { ROUTES } from "@/i18n/routes";

import { FixtureBanner } from "../Batch02Banner";

/*
 * Development-only FIXTURE for the Quiz Generator (Phase 15, Batch 02). `?state=no-source` shows
 * the "no eligible source" empty state. Generation stays unavailable (no AI integration).
 */

export const metadata: Metadata = {
  title: "Fixture · Quiz Generator",
  robots: { index: false, follow: false },
};

export default async function QuestionGeneratorFixturePage({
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
  return (
    <div className="flex flex-col gap-[16px]">
      <FixtureBanner locale={locale} />
      <QuizGeneratorPage
        sources={state === "no-source" ? [] : GENERATOR_SOURCES_FIXTURE}
        copy={messages.questionBank}
        enabled
        links={{ back: ROUTES["dev.questionsFixture"], sample: ROUTES["dev.quizFixture"] }}
      />
    </div>
  );
}
