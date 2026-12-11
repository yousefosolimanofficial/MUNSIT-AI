import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import {
  NOTE_COURSES_FIXTURE,
  NOTE_LINK_LECTURES_FIXTURE,
  NOTE_EDITOR_BODIES_FIXTURE,
  NoteEditorPage,
  NOTES_FIXTURE,
  type NoteEditorState,
} from "@/features/notes";
import { ROUTES } from "@/i18n/routes";

/*
 * Development-only FIXTURE for the Note Editor and Create New Note (Phase 16, Batch 01). Not a
 * route in production (`.fixture.tsx`) and `notFound()` as a second guard.
 * - `?id=`: note id (default `nx-1`); `?id=new` opens Create New Note.
 * - `?state=`: `ready` (default) | `loading` | `error` | `unavailable` (what production shows).
 * Edits persist in this browser tab only (sessionStorage); sample notes are Figma page 10 content.
 */

export const metadata: Metadata = {
  title: "Fixture · Note Editor",
  robots: { index: false, follow: false },
};

const STATES = ["ready", "loading", "error", "unavailable"] as const;

const BANNER = {
  ar: "معاينة تطوير فقط — بيانات تجريبية وتعديلاتك محفوظة في هذا التبويب فقط.",
  en: "Development preview only — sample data; your edits are kept in this tab only.",
} as const;

export default async function NoteEditorFixturePage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string; id?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const [{ state: stateParam, id }, locale, messages] = await Promise.all([
    searchParams,
    getLocale(),
    getMessages(),
  ]);
  const name = STATES.find((s) => s === stateParam) ?? "ready";
  const state: NoteEditorState =
    name === "ready"
      ? {
          kind: "demo",
          id: id === "new" ? null : (id ?? "nx-1"),
          seed: NOTES_FIXTURE,
          bodies: NOTE_EDITOR_BODIES_FIXTURE,
          courses: NOTE_COURSES_FIXTURE,
          lectures: NOTE_LINK_LECTURES_FIXTURE,
        }
      : { kind: name };
  return (
    <div className="flex flex-col gap-[16px]">
      <p
        role="note"
        data-fixture-banner=""
        className="rounded-md bg-semantic-warning px-md py-xs text-center text-dashboard-button text-on-accent"
      >
        {BANNER[locale === "en" ? "en" : "ar"]}
      </p>
      <NoteEditorPage
        state={state}
        copy={messages.notes}
        locale={locale}
        links={{ library: ROUTES["dev.notesFixture"], editor: ROUTES["dev.noteEditorFixture"] }}
      />
    </div>
  );
}
