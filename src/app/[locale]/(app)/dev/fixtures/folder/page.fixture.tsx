import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import { FolderDetails } from "@/features/folders";
import { ROUTES } from "@/i18n/routes";

import { buildCollectionsCatalog } from "../_collections/catalog";
import { FixtureBanner } from "../Batch02Banner";

/*
 * Development-only demo for Folder Details (Phase 19, Batch 05). `?id=` is a folder id from the
 * shared session demo store (default `final-review`); an unknown id shows the "folder could not
 * be opened" state.
 */

export const metadata: Metadata = {
  title: "Fixture · Folder",
  robots: { index: false, follow: false },
};

export default async function FolderFixturePage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const [{ id }, locale, messages] = await Promise.all([searchParams, getLocale(), getMessages()]);
  const folderId = id ?? "final-review";
  return (
    <div className="flex flex-col gap-[16px]">
      <FixtureBanner locale={locale} />
      <FolderDetails
        key={folderId}
        folderId={folderId}
        catalog={buildCollectionsCatalog()}
        copy={messages.folders}
        shared={messages.collections}
        locale={locale}
        foldersPath={ROUTES["dev.foldersFixture"]}
      />
    </div>
  );
}
