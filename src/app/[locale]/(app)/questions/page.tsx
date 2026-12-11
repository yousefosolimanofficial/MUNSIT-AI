import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import {
  QuestionBankPage,
  resolveQuestionBank,
  UNAVAILABLE_QUESTION_BANK_SOURCE,
} from "@/features/question-bank";

/*
 * AI Question Bank (Roadmap Phase 15, Batch 02). No backend contract exists, so the source is
 * always `UNAVAILABLE_QUESTION_BANK_SOURCE`: header and an honest unavailable notice, never
 * sample data. The designed screens are previewed only on the dev fixture routes.
 */

export function generateMetadata(): Promise<Metadata> {
  return placeholderMetadata("questions");
}

export default async function QuestionsPageRoute() {
  const [state, messages, locale] = await Promise.all([
    resolveQuestionBank(UNAVAILABLE_QUESTION_BANK_SOURCE),
    getMessages(),
    getLocale(),
  ]);
  return <QuestionBankPage state={state} copy={messages.questionBank} locale={locale} />;
}
