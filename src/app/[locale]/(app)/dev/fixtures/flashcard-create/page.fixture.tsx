import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import { CREATE_SOURCES_FIXTURE, CreateDeckDemo } from "@/features/flashcards";
import { ROUTES } from "@/i18n/routes";

import { FixtureBanner } from "../Batch02Banner";

/*
 * Development-only FIXTURE for Create Flashcards (Phase 17, Batch 02). `?state=loading|error`
 * previews the Figma Loading / Error frames. Creation stays unavailable (no AI integration).
 */

export const metadata: Metadata = {
  title: "Fixture · Create Flashcards",
  robots: { index: false, follow: false },
};

export default async function FlashcardCreateFixturePage({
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
  const previewState = state === "loading" || state === "error" ? state : "default";
  return (
    <div className="flex flex-col gap-[16px]">
      <FixtureBanner locale={locale} />
      <CreateDeckDemo
        sources={CREATE_SOURCES_FIXTURE}
        copy={messages.flashcards}
        previewState={previewState}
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
