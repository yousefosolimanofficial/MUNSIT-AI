import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import { FoldersLibrary } from "@/features/folders";

/** My Folders (Phase 19). No folders contract exists, so production shows the unavailable state. */
export function generateMetadata(): Promise<Metadata> {
  return placeholderMetadata("folders.detail");
}

export default async function Page() {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  return (
    <FoldersLibrary
      state={{ kind: "unavailable" }}
      copy={messages.folders}
      shared={messages.collections}
      locale={locale}
    />
  );
}
