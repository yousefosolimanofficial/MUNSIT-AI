import type { AppLocale } from "@/i18n/routing";

import type { SettingsProfile, SettingsScreen } from "../model/settings";
import { SettingsFrame } from "./SettingsFrame";
import {
  SettingsEditProfile,
  SettingsNotifications,
  SettingsOverview,
  SettingsPreferences,
  SettingsSecurity,
  SettingsSubscription,
} from "./SettingsScreens";
import type { SettingsCopy, SettingsLinks } from "./ui";

/**
 * One Settings screen inside the shared frame. Production passes no `profile` (no account
 * backend, Authentication unavailable) and `demo={false}`; the dev fixture passes the sample.
 */
export function SettingsView({
  screen,
  copy,
  links,
  locale,
  profile,
  demo = false,
}: {
  screen: SettingsScreen;
  copy: SettingsCopy;
  links: SettingsLinks;
  locale: AppLocale;
  profile?: SettingsProfile;
  demo?: boolean;
}) {
  const heading: Record<SettingsScreen, { title: string; subtitle: string }> = {
    overview: copy.overview,
    profile: copy.profile,
    preferences: copy.preferences,
    notifications: copy.notifications,
    security: copy.security,
    subscription: copy.subscription,
  };
  const { title, subtitle } = heading[screen];
  return (
    <SettingsFrame copy={copy} screen={screen} links={links} title={title} subtitle={subtitle}>
      {screen === "overview" ? (
        <SettingsOverview copy={copy} links={links} profile={profile} />
      ) : screen === "profile" ? (
        <SettingsEditProfile copy={copy} profile={profile} />
      ) : screen === "preferences" ? (
        <SettingsPreferences copy={copy} locale={locale} selfHref={links.preferences} />
      ) : screen === "notifications" ? (
        <SettingsNotifications copy={copy} demo={demo} />
      ) : screen === "security" ? (
        <SettingsSecurity copy={copy} demo={demo} />
      ) : (
        <SettingsSubscription copy={copy} profile={profile} />
      )}
    </SettingsFrame>
  );
}
