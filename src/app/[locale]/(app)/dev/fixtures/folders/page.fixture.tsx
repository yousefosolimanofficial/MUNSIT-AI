import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import { FoldersLibrary, type FoldersState } from "@/features/folders";
import { ROUTES } from "@/i18n/routes";

import { buildCollectionsCatalog } from "../_collections/catalog";
import { FixtureBanner } from "../Batch02Banner";

/*
 * Development-only demo for My Folders (Phase 19, Batch 05). Folder counts are derived from the
 * shared session demo store and the existing module fixtures. `?state=` demo (default) | loading
 * | error | unavailable (what production shows).
 */

export const metadata: Metadata = {
  title: "Fixture · My Folders",
  robots: { index: false, follow: false },
};

const STATES = ["demo", "loading", "error", "unavailable"] as const;

export default async function FoldersFixturePage({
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
  const state: FoldersState =
    name === "demo" ? { kind: "demo", catalog: buildCollectionsCatalog() } : { kind: name };
  return (
    <div className="flex flex-col gap-[16px]">
      <FixtureBanner locale={locale} />
      <FoldersLibrary
        state={state}
        copy={messages.folders}
        shared={messages.collections}
        locale={locale}
        folderPath={ROUTES["dev.folderFixture"]}
      />
    </div>
  );
}
