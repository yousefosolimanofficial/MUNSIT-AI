import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import { FavoritesPage, type FavoritesState } from "@/features/favorites";
import { ROUTES } from "@/i18n/routes";

import { buildCollectionsCatalog } from "../_collections/catalog";
import { FixtureBanner } from "../Batch02Banner";

/*
 * Development-only demo for Favorites (Phase 18, Batch 05). Items come from the existing module
 * fixtures; favourites and folders live in the shared session demo store, so stars toggled in
 * Lecture Details, Summaries or Notes show up here (and the other way round).
 * `?state=` demo (default) | loading | error | unavailable (what production shows).
 */

export const metadata: Metadata = {
  title: "Fixture · Favorites",
  robots: { index: false, follow: false },
};

const STATES = ["demo", "loading", "error", "unavailable"] as const;

export default async function FavoritesFixturePage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const [{ state: param }, locale, messages] = await Promise.all([
    searchParams,
    getLocale(),
    getMessages(),
  ]);
  const name = STATES.find((s) => s === param) ?? "demo";
  const state: FavoritesState =
    name === "demo" ? { kind: "demo", catalog: buildCollectionsCatalog() } : { kind: name };
  return (
    <div className="flex flex-col gap-[16px]">
      <FixtureBanner locale={locale} />
      <FavoritesPage
        state={state}
        copy={messages.favorites}
        shared={messages.collections}
        locale={locale}
        links={{
          lectures: ROUTES["dev.lecturesFixture"],
          summaries: ROUTES["dev.summariesFixture"],
          questions: ROUTES["dev.questionsFixture"],
          notes: ROUTES["dev.notesFixture"],
          folders: ROUTES["dev.foldersFixture"],
          folder: ROUTES["dev.folderFixture"],
        }}
      />
    </div>
  );
}
