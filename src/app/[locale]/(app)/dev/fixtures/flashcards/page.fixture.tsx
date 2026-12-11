import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import {
  DECKS_FIXTURE,
  deckProgressFixture,
  FlashcardsPage,
  isoDay,
  type FlashcardsState,
} from "@/features/flashcards";
import { ROUTES } from "@/i18n/routes";

import { FixtureBanner } from "../Batch02Banner";

/*
 * Development-only FIXTURE for the Flashcards library (Phase 17, Batch 02). `?state=`: `default`
 * | `loading` | `error` | `empty` | `unavailable`. Decks are Figma page 11 samples.
 */

export const metadata: Metadata = {
  title: "Fixture · Flashcards",
  robots: { index: false, follow: false },
};

const STATES = ["default", "loading", "error", "empty", "unavailable"] as const;

function stateFor(name: (typeof STATES)[number]): FlashcardsState {
  if (name === "default") return { kind: "ready", decks: DECKS_FIXTURE };
  if (name === "empty") return { kind: "ready", decks: [] };
  return { kind: name };
}

export default async function FlashcardsFixturePage({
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
  const today = isoDay(new Date());
  return (
    <div className="flex flex-col gap-[16px]">
      <FixtureBanner locale={locale} />
      <FlashcardsPage
        state={stateFor(name)}
        copy={messages.flashcards}
        today={today}
        demo={{
          createPath: ROUTES["dev.flashcardCreateFixture"],
          deckPath: ROUTES["dev.flashcardDeckFixture"],
          studyPath: ROUTES["dev.flashcardStudyFixture"],
          seedProgress: name === "default" ? deckProgressFixture(today) : {},
        }}
      />
    </div>
  );
}
