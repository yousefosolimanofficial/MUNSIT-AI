"use client";

import { useMemo, type ComponentProps } from "react";

import { FavoritesPage } from "@/features/favorites";
import { FolderDetails, FoldersLibrary } from "@/features/folders";
import { NOTES_FIXTURE, useDemoNotes } from "@/features/notes";
import {
  QUESTION_SETS_FIXTURE,
  QUIZ_ATTEMPTS_FIXTURE,
  useQuestionBankDemo,
} from "@/features/question-bank";
import { SUMMARIES_FIXTURE, useDemoSummaries } from "@/features/summaries";
import type { CollectionItem } from "@/shared/collections/collections";

import { buildCollectionsCatalog } from "./catalog";

/*
 * DEVELOPMENT FIXTURE ONLY (FC-01): Favorites and My Folders read a catalog derived from the live
 * session demo stores of Notes, the Question Bank and Summaries (no new state library; each store
 * is the existing `useSyncExternalStore` source). The server render and the hydration pass use the
 * seed data (every store's server snapshot is empty); the client then re-renders with this tab's
 * changes, so new, renamed, duplicated and deleted items always match their own modules.
 */

export function useLiveCollectionsCatalog(): CollectionItem[] {
  const notes = useDemoNotes(NOTES_FIXTURE, true);
  const { sets } = useQuestionBankDemo(QUESTION_SETS_FIXTURE, QUIZ_ATTEMPTS_FIXTURE, true);
  const summaries = useDemoSummaries(SUMMARIES_FIXTURE, true);
  return useMemo(
    () => buildCollectionsCatalog({ notes, questionSets: sets, summaries }),
    [notes, sets, summaries],
  );
}

type FavoritesProps = ComponentProps<typeof FavoritesPage>;
type FoldersProps = ComponentProps<typeof FoldersLibrary>;
type DemoStateName = "demo" | "loading" | "error" | "unavailable";

export function LiveFavoritesPage({
  stateName,
  ...props
}: Omit<FavoritesProps, "state"> & { stateName: DemoStateName }) {
  const catalog = useLiveCollectionsCatalog();
  return (
    <FavoritesPage
      {...props}
      state={stateName === "demo" ? { kind: "demo", catalog } : { kind: stateName }}
    />
  );
}

export function LiveFoldersLibrary({
  stateName,
  ...props
}: Omit<FoldersProps, "state"> & { stateName: DemoStateName }) {
  const catalog = useLiveCollectionsCatalog();
  return (
    <FoldersLibrary
      {...props}
      state={stateName === "demo" ? { kind: "demo", catalog } : { kind: stateName }}
    />
  );
}

export function LiveFolderDetails(props: Omit<ComponentProps<typeof FolderDetails>, "catalog">) {
  const catalog = useLiveCollectionsCatalog();
  return <FolderDetails {...props} catalog={catalog} />;
}
