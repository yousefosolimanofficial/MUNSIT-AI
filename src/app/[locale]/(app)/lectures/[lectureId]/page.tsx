import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import {
  LectureDetailPage,
  resolveLectureDetail,
  UNAVAILABLE_LECTURE_DETAIL_SOURCE,
} from "@/features/lectures";

/*
 * Lecture Details (Roadmap Phase 11, Batch 01). No Lecture Details backend contract exists, so
 * the source is always `UNAVAILABLE_LECTURE_DETAIL_SOURCE`: an honest unavailable notice, never
 * sample content. The designed workspace is previewed only on the dev fixture route.
 */

export function generateMetadata(): Promise<Metadata> {
  return placeholderMetadata("lectures.detail");
}

export default async function LectureDetailRoute({
  params,
}: {
  params: Promise<{ lectureId: string }>;
}) {
  const { lectureId } = await params;
  const [state, messages, locale] = await Promise.all([
    resolveLectureDetail(UNAVAILABLE_LECTURE_DETAIL_SOURCE, lectureId),
    getMessages(),
    getLocale(),
  ]);
  return <LectureDetailPage state={state} copy={messages.lectureDetail} locale={locale} />;
}
