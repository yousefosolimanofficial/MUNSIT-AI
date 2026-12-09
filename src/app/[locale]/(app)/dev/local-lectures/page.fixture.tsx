import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import { LocalLectureLibrary } from "@/features/lectures/local";

/*
 * DEVELOPMENT-ONLY local Lecture Library (Phase 10, local upload increment).
 * - Not a route in production: `.fixture.tsx` is a page extension only outside production
 *   (next.config.ts). The `notFound()` below is a second guard.
 * - Real files the user saves are kept in this browser's IndexedDB only. No backend call, no
 *   upload, no sync. Never mixed with the sample fixtures of /dev/fixtures/lectures.
 * - The production /lectures route is unchanged (UNAVAILABLE_LECTURE_SOURCE).
 */

export const metadata: Metadata = {
  title: "Local · Lecture Library",
  robots: { index: false, follow: false },
};

const BANNER = {
  ar: "بيئة تطوير فقط — المحاضرات محفوظة في هذا المتصفح ولا تُرفع إلى أي خادم.",
  en: "Development environment only — lectures are saved in this browser and not uploaded anywhere.",
} as const;

export default async function LocalLecturesPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);

  return (
    <div className="flex flex-col gap-[16px]">
      <p
        role="note"
        data-dev-banner=""
        className="rounded-md bg-semantic-warning px-md py-xs text-center text-dashboard-button text-surface-void-black"
      >
        {BANNER[locale === "en" ? "en" : "ar"]}
      </p>
      <LocalLectureLibrary
        copy={messages.lectures}
        localCopy={messages.lecturesLocal}
        locale={locale}
      />
    </div>
  );
}
