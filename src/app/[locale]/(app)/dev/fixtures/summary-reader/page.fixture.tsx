import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import {
  SUMMARY_DOCUMENT_FIXTURE,
  summaryDocumentFixture,
  SummaryReaderPage,
  type SummaryReaderState,
} from "@/features/summaries";
import { ROUTES } from "@/i18n/routes";

/*
 * Development-only FIXTURE for the Summary Reader (Phase 14, Batch 01). Not a route in production
 * (`.fixture.tsx`) and `notFound()` as a second guard.
 * - `?id=`: summary id (default `sx-1`, the only one with Figma reader content; others `notFound`).
 * - `?state=`: `ready` (default) | `loading` | `error` | `lecture-missing` | `unavailable`.
 * Content is Figma page 08 sample content, not user data.
 */

export const metadata: Metadata = {
  title: "Fixture · Summary Reader",
  robots: { index: false, follow: false },
};

const STATES = ["ready", "loading", "error", "lecture-missing", "unavailable"] as const;
type FixtureState = (typeof STATES)[number];

const BANNER = {
  ar: "معاينة تطوير فقط — بيانات تجريبية وليست بيانات مستخدم حقيقية.",
  en: "Development preview only — sample fixtures, not real user data.",
} as const;

function stateFor(name: FixtureState, id: string): SummaryReaderState {
  switch (name) {
    case "ready": {
      const summary = summaryDocumentFixture(id);
      return summary ? { kind: "ready", summary } : { kind: "notFound" };
    }
    case "lecture-missing":
      return { kind: "ready", summary: { ...SUMMARY_DOCUMENT_FIXTURE, lectureId: null } };
    case "loading":
    case "error":
    case "unavailable":
      return { kind: name };
  }
}

export default async function SummaryReaderFixturePage({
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
  return (
    <div className="flex flex-col gap-[16px]">
      <p
        role="note"
        data-fixture-banner=""
        className="rounded-md bg-semantic-warning px-md py-xs text-center text-dashboard-button text-on-accent"
      >
        {BANNER[locale === "en" ? "en" : "ar"]}
      </p>
      <SummaryReaderPage
        state={stateFor(name, id ?? SUMMARY_DOCUMENT_FIXTURE.id)}
        copy={messages.summaries}
        links={{
          back: ROUTES["dev.summariesFixture"],
          lecture: ROUTES["dev.lectureDetailsFixture"],
          questions: ROUTES["dev.questionGeneratorFixture"],
        }}
      />
    </div>
  );
}
