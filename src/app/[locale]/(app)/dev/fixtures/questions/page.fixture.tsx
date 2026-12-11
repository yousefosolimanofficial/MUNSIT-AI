import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import {
  QUESTION_SETS_FIXTURE,
  QUIZ_ATTEMPTS_FIXTURE,
  QuestionBankPage,
  type QuestionBankState,
} from "@/features/question-bank";
import { ROUTES } from "@/i18n/routes";

import { FixtureBanner } from "../Batch02Banner";

/*
 * Development-only FIXTURE for the AI Question Bank library (Phase 15, Batch 02). Not a route in
 * production (`.fixture.tsx`) and `notFound()` as a second guard. `?state=`: `default` |
 * `loading` | `error` | `empty` | `unavailable`. Sets are Figma page 09 samples, not user data.
 */

export const metadata: Metadata = {
  title: "Fixture · Question Bank",
  robots: { index: false, follow: false },
};

const STATES = ["default", "loading", "error", "empty", "unavailable"] as const;

function stateFor(name: (typeof STATES)[number]): QuestionBankState {
  if (name === "default") return { kind: "ready", sets: QUESTION_SETS_FIXTURE };
  if (name === "empty") return { kind: "ready", sets: [] };
  return { kind: name };
}

export default async function QuestionsFixturePage({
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
  const name = STATES.find((s) => s === state) ?? "default";
  return (
    <div className="flex flex-col gap-[16px]">
      <FixtureBanner locale={locale} />
      <QuestionBankPage
        state={stateFor(name)}
        copy={messages.questionBank}
        locale={locale}
        demo={{
          generatorPath: ROUTES["dev.questionGeneratorFixture"],
          quizPath: ROUTES["dev.quizFixture"],
          seedAttempts: name === "default" ? QUIZ_ATTEMPTS_FIXTURE : {},
        }}
      />
    </div>
  );
}
