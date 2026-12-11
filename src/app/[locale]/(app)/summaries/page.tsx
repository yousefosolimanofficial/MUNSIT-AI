import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import {
  SummariesPage,
  resolveSummaryLibrary,
  UNAVAILABLE_SUMMARY_SOURCE,
} from "@/features/summaries";

/*
 * My Summaries (Roadmap Phase 14, Batch 01). No backend contract exists, so the source is always
 * `UNAVAILABLE_SUMMARY_SOURCE`: the page header and an honest unavailable notice, never sample data. The
 * designed library is previewed only on the dev fixture route.
 */

export function generateMetadata(): Promise<Metadata> {
  return placeholderMetadata("summaries");
}

export default async function SummariesPageRoute() {
  const [state, messages, locale] = await Promise.all([
    resolveSummaryLibrary(UNAVAILABLE_SUMMARY_SOURCE),
    getMessages(),
    getLocale(),
  ]);
  return <SummariesPage state={state} copy={messages.summaries} locale={locale} />;
}
