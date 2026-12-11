import { ROUTES } from "@/i18n/routes";

import type { SettingsLinks } from "../components/ui";
import { SETTINGS_SCREENS } from "./settings";

/** Links between Settings screens: production routes, or the dev fixture with `?screen=`. */
export const PRODUCTION_SETTINGS_LINKS: SettingsLinks = {
  overview: ROUTES.settings,
  profile: ROUTES["settings.profile"],
  preferences: ROUTES["settings.preferences"],
  notifications: ROUTES["settings.notifications"],
  security: ROUTES["settings.security"],
  subscription: ROUTES["settings.subscription"],
};

export function fixtureSettingsLinks(): SettingsLinks {
  return Object.fromEntries(
    SETTINGS_SCREENS.map((screen) => [
      screen,
      { pathname: ROUTES["dev.settingsFixture"], query: { screen } },
    ]),
  ) as SettingsLinks;
}
