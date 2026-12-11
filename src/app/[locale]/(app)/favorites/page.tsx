import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import { FavoritesPage } from "@/features/favorites";
import { ROUTES } from "@/i18n/routes";

/** Favorites (Phase 18). No favourites contract exists, so production shows the unavailable state. */
export function generateMetadata(): Promise<Metadata> {
  return placeholderMetadata("favorites");
}

export default async function Page() {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  return (
    <FavoritesPage
      state={{ kind: "unavailable" }}
      copy={messages.favorites}
      shared={messages.collections}
      locale={locale}
      links={{
        lectures: ROUTES.lectures,
        summaries: ROUTES.summaries,
        questions: ROUTES.questions,
        notes: ROUTES.notes,
        folders: ROUTES.folders,
      }}
    />
  );
}
