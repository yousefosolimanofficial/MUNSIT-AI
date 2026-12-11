import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import {
  NOTE_FOLDER_COUNTS_FIXTURE,
  NOTE_TAGS_FIXTURE,
  NOTES_FIXTURE,
  NOTES_STATS_FIXTURE,
  NotesPage,
  type NotesLibraryState,
} from "@/features/notes";
import { ROUTES } from "@/i18n/routes";

/*
 * Development-only FIXTURE for My Notes (Phase 16, Batch 01). Not a route in production
 * (`.fixture.tsx`) and `notFound()` as a second guard. `?state=`: `default` | `loading` | `error`
 * | `empty` | `unavailable` (what production shows). Cards are Figma page 10 samples, not user data.
 */

export const metadata: Metadata = {
  title: "Fixture · My Notes",
  robots: { index: false, follow: false },
};

const STATES = ["default", "loading", "error", "empty", "unavailable"] as const;
type FixtureState = (typeof STATES)[number];

const BANNER = {
  ar: "معاينة تطوير فقط — بيانات تجريبية وليست بيانات مستخدم حقيقية.",
  en: "Development preview only — sample fixtures, not real user data.",
} as const;

function stateFor(name: FixtureState): NotesLibraryState {
  switch (name) {
    case "default":
      return {
        kind: "ready",
        notes: NOTES_FIXTURE,
        stats: NOTES_STATS_FIXTURE,
        folderCounts: NOTE_FOLDER_COUNTS_FIXTURE,
        tags: NOTE_TAGS_FIXTURE,
      };
    case "empty":
      return {
        kind: "ready",
        notes: [],
        stats: { total: 0, linked: 0, favorites: 0 },
        folderCounts: { all: 0, lectures: 0, personal: 0, exams: 0 },
        tags: [],
      };
    case "loading":
    case "error":
    case "unavailable":
      return { kind: name };
  }
}

export default async function NotesFixturePage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const [{ state: stateParam }, locale, messages] = await Promise.all([
    searchParams,
    getLocale(),
    getMessages(),
  ]);
  const name = STATES.find((s) => s === stateParam) ?? "default";
  return (
    <div className="flex flex-col gap-[16px]">
      <p
        role="note"
        data-fixture-banner=""
        className="rounded-md bg-semantic-warning px-md py-xs text-center text-dashboard-button text-on-accent"
      >
        {BANNER[locale === "en" ? "en" : "ar"]}
      </p>
      <NotesPage
        state={stateFor(name)}
        copy={messages.notes}
        locale={locale}
        editorPath={ROUTES["dev.noteEditorFixture"]}
      />
    </div>
  );
}
