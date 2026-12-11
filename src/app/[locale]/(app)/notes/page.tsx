import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import { NotesPage, resolveNotesLibrary, UNAVAILABLE_NOTES_SOURCE } from "@/features/notes";

/*
 * My Notes (Roadmap Phase 16, Batch 01). No backend contract exists, so the source is always
 * `UNAVAILABLE_NOTES_SOURCE`: the page header and an honest unavailable notice, never sample data. The
 * designed library is previewed only on the dev fixture route.
 */

export function generateMetadata(): Promise<Metadata> {
  return placeholderMetadata("notes");
}

export default async function NotesPageRoute() {
  const [state, messages, locale] = await Promise.all([
    resolveNotesLibrary(UNAVAILABLE_NOTES_SOURCE),
    getMessages(),
    getLocale(),
  ]);
  return <NotesPage state={state} copy={messages.notes} locale={locale} />;
}
