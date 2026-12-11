import type { Metadata } from "next";
import { getMessages } from "next-intl/server";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import {
  resolveSummaryReader,
  SummaryReaderPage,
  UNAVAILABLE_SUMMARY_READER_SOURCE,
} from "@/features/summaries";

/*
 * Summary Reader (Roadmap Phase 14, Batch 01). No Summaries backend contract exists, so the source
 * is always `UNAVAILABLE_SUMMARY_READER_SOURCE`: an honest unavailable notice, never sample
 * content. The designed reader is previewed only on the dev fixture route.
 */

export function generateMetadata(): Promise<Metadata> {
  return placeholderMetadata("summaries.reader");
}

export default async function SummaryReaderRoute({
  params,
}: {
  params: Promise<{ summaryId: string }>;
}) {
  const { summaryId } = await params;
  const [state, messages] = await Promise.all([
    resolveSummaryReader(UNAVAILABLE_SUMMARY_READER_SOURCE, summaryId),
    getMessages(),
  ]);
  return <SummaryReaderPage state={state} copy={messages.summaries} />;
}
