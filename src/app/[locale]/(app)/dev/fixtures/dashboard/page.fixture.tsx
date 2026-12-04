import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { DashboardHome, type DashboardHomeState } from "@/features/dashboard";

/*
 * Development-only FIXTURE for the Dashboard home states (Dashboard D1, owner decision 2026-12-04:
 * labelled development fixtures are allowed for previews and isolated tests).
 * - Not a route in production: `.fixture.tsx` is a page extension only outside production
 *   (next.config.ts). The `notFound()` below is a second guard.
 * - `?state=`: `unavailable` (default) | `first-time` | `default`. These are presentation states,
 *   not data: nothing here calls or simulates a backend.
 * - `?name=sample`: a labelled sample name ("أحمد" / "Ahmed", the Figma example) for the greeting.
 *   It is never used outside this fixture.
 */

export const metadata: Metadata = {
  title: "Fixture · Dashboard",
  robots: { index: false, follow: false },
};

const STATES: readonly DashboardHomeState[] = ["unavailable", "first-time", "default"];
const SAMPLE_NAME = { ar: "أحمد", en: "Ahmed" } as const;
const BANNER = {
  ar: "معاينة تطوير فقط — بيانات تجريبية وليست بيانات مستخدم حقيقية.",
  en: "Development preview only — sample fixtures, not real user data.",
} as const;

export default async function DashboardFixturePage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string; name?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const [{ state: stateParam, name }, locale] = await Promise.all([searchParams, getLocale()]);
  const state = STATES.find((s) => s === stateParam) ?? "unavailable";
  const lang = locale === "en" ? "en" : "ar";

  return (
    <div data-dashboard-fixture={state} className="flex flex-col gap-[16px]">
      <p
        role="note"
        data-dashboard-fixture-banner=""
        className="rounded-md bg-semantic-warning px-md py-xs text-center text-dashboard-button text-surface-void-black"
      >
        {BANNER[lang]}
      </p>
      <DashboardHome
        state={state}
        sessionEnabled={false}
        {...(name === "sample" ? { previewName: SAMPLE_NAME[lang] } : {})}
      />
    </div>
  );
}
