import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import { NoteEditorPage } from "@/features/notes";

/*
 * Create New Note (Roadmap Phase 16, Batch 01). No Notes backend contract exists, so the
 * route renders the honest unavailable state, never sample notes. The designed editor is previewed
 * only on the dev fixture route.
 */

export function generateMetadata(): Promise<Metadata> {
  return placeholderMetadata("notes.new");
}

export default async function NoteEditorRoute() {
  const [messages, locale] = await Promise.all([getMessages(), getLocale()]);
  return <NoteEditorPage state={{ kind: "unavailable" }} copy={messages.notes} locale={locale} />;
}
