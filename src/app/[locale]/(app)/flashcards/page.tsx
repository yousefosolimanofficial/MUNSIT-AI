import type { Metadata } from "next";
import { getMessages } from "next-intl/server";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import {
  FlashcardsPage,
  isoDay,
  resolveFlashcards,
  UNAVAILABLE_FLASHCARDS_SOURCE,
} from "@/features/flashcards";

/*
 * AI Flashcards (Roadmap Phase 17, Batch 02). No backend contract exists, so the source is always
 * `UNAVAILABLE_FLASHCARDS_SOURCE`: header and an honest unavailable notice, never sample decks.
 * The designed screens are previewed only on the dev fixture routes.
 */

export function generateMetadata(): Promise<Metadata> {
  return placeholderMetadata("flashcards");
}

export default async function FlashcardsPageRoute() {
  const [state, messages] = await Promise.all([
    resolveFlashcards(UNAVAILABLE_FLASHCARDS_SOURCE),
    getMessages(),
  ]);
  return <FlashcardsPage state={state} copy={messages.flashcards} today={isoDay(new Date())} />;
}
