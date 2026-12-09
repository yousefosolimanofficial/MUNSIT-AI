import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import {
  LectureLibraryPage,
  resolveLectureLibrary,
  UNAVAILABLE_LECTURE_SOURCE,
} from "@/features/lectures";

/*
 * Lecture Library (Roadmap Phase 10, P10-1). Inside the app shell; route protection unchanged.
 * No Lectures backend contract exists, so the source is always `UNAVAILABLE_LECTURE_SOURCE`: the
 * page header and an honest unavailable notice, never sample lectures (owner decision D-P10-3).
 */

export function generateMetadata(): Promise<Metadata> {
  return placeholderMetadata("lectures");
}

export default async function LecturesPage() {
  const [state, messages, locale] = await Promise.all([
    resolveLectureLibrary(UNAVAILABLE_LECTURE_SOURCE),
    getMessages(),
    getLocale(),
  ]);
  return <LectureLibraryPage state={state} copy={messages.lectures} locale={locale} />;
}
