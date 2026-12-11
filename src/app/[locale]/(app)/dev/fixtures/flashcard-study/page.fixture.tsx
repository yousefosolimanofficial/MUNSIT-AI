import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import { DECKS_FIXTURE, deckProgressFixture, isoDay, StudyDemo } from "@/features/flashcards";
import { ROUTES } from "@/i18n/routes";

import { FixtureBanner } from "../Batch02Banner";

/*
 * Development-only FIXTURE for Flashcards Study Session (Phase 17, Batch 02). `?id=<deck>` (default
 * `dk-bst`).  `?only=due` studies only cards not yet known. Ratings persist in this tab only (session demo store).
 */

export const metadata: Metadata = {
  title: "Fixture · Study Session",
  robots: { index: false, follow: false },
};

export default async function FlashcardStudyFixturePage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; only?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const [params, locale, messages] = await Promise.all([searchParams, getLocale(), getMessages()]);
  const today = isoDay(new Date());
  const deckId = params.id ?? "dk-bst";
  return (
    <div className="flex flex-col gap-[16px]">
      <FixtureBanner locale={locale} />
      <StudyDemo
        key={deckId}
        deckId={deckId}
        seedDecks={DECKS_FIXTURE}
        seedProgress={deckProgressFixture(today)}
        copy={messages.flashcards}
        only={params.only === "due" ? "due" : null}
        today={today}
        links={{
          library: ROUTES["dev.flashcardsFixture"],
          deck: ROUTES["dev.flashcardDeckFixture"],
          study: ROUTES["dev.flashcardStudyFixture"],
          lecture: ROUTES["dev.lectureDetailsFixture"],
        }}
      />
    </div>
  );
}
