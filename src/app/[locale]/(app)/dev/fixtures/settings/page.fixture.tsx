import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import {
  fixtureSettingsLinks,
  SETTINGS_PROFILE_FIXTURE,
  SETTINGS_SCREENS,
  SettingsView,
} from "@/features/settings";
import type { AppLocale } from "@/i18n/routing";

import { FixtureBanner } from "../Batch02Banner";

/*
 * Development-only demo for Settings (Phase 20, Batch 04). `?screen=` selects overview (default)
 * | profile | preferences | notifications | security | subscription. A sample profile fills the
 * screens; every account operation ends in an honest "unavailable" outcome.
 */

export const metadata: Metadata = {
  title: "Fixture · Settings",
  robots: { index: false, follow: false },
};

export default async function SettingsFixturePage({
  searchParams,
}: {
  searchParams: Promise<{ screen?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const [{ screen }, locale, messages] = await Promise.all([
    searchParams,
    getLocale(),
    getMessages(),
  ]);
  const current = SETTINGS_SCREENS.find((s) => s === screen) ?? "overview";
  return (
    <div className="flex flex-col gap-[16px]">
      <FixtureBanner locale={locale} />
      <SettingsView
        key={current}
        screen={current}
        copy={messages.settings}
        links={fixtureSettingsLinks()}
        locale={locale as AppLocale}
        profile={SETTINGS_PROFILE_FIXTURE[locale === "en" ? "en" : "ar"]}
        demo
      />
    </div>
  );
}
