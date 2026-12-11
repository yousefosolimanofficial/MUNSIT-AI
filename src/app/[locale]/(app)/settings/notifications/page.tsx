import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import { PRODUCTION_SETTINGS_LINKS, SettingsView } from "@/features/settings";
import type { AppLocale } from "@/i18n/routing";

/*
 * Settings — notifications (Roadmap Phase 20, Batch 04). No account backend and Authentication is
 * unavailable, so account data is never shown: profile, notification, security and subscription
 * sections render their unavailable state. Theme, app language and learning defaults work locally.
 */

export function generateMetadata(): Promise<Metadata> {
  return placeholderMetadata("settings.notifications");
}

export default async function Page() {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  return (
    <SettingsView
      screen="notifications"
      copy={messages.settings}
      links={PRODUCTION_SETTINGS_LINKS}
      locale={locale as AppLocale}
    />
  );
}
