import type { AppMessages } from "@/i18n/messages";
import type { ROUTES } from "@/i18n/routes";

import type { SettingsScreen } from "../model/settings";

/* Local presentation helpers for Settings (not design tokens). */

export type SettingsCopy = AppMessages["settings"];

/** Production route or the dev fixture with `?screen=`. */
export type SettingsHref =
  | (typeof ROUTES)[
      | "settings"
      | "settings.profile"
      | "settings.preferences"
      | "settings.notifications"
      | "settings.security"
      | "settings.subscription"]
  | { pathname: (typeof ROUTES)["dev.settingsFixture"]; query: { screen: SettingsScreen } };

export type SettingsLinks = Record<SettingsScreen, SettingsHref>;

export const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";

/** Card (Figma: Obsidian 88%, Sky 12% border, radius 20). */
export const PANEL =
  "flex min-w-0 flex-col gap-[16px] rounded-[20px] border border-accent-electric-sky/12 bg-surface-obsidian/88 p-[16px] rail:p-[20px]";

/** Preference option (Figma `Prefs / *` selectors): 44 high, radius 12; selected Sky. */
export const OPTION =
  "flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-[8px] rounded-[12px] border border-text-primary/10 bg-text-primary/4 px-[12px] text-center text-dashboard-body text-text-primary transition-colors has-checked:border-accent-electric-sky/60 has-checked:bg-accent-electric-sky/10 has-checked:text-accent-electric-sky has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-solid has-focus-visible:outline-accent-electric-sky";

/** The same option drawn as a link (app language): selected = `aria-current="true"`. */
export const OPTION_LINK =
  "flex min-h-[44px] min-w-0 items-center justify-center gap-[8px] rounded-[12px] border border-text-primary/10 bg-text-primary/4 px-[12px] text-center text-dashboard-body text-text-primary transition-colors hover:border-accent-electric-sky/30 aria-[current=true]:border-accent-electric-sky/60 aria-[current=true]:bg-accent-electric-sky/10 aria-[current=true]:text-accent-electric-sky";

/** Informational note (Figma: Sky 6% fill, Sky 20% border, alert icon). */
export const NOTE =
  "flex items-start gap-[8px] rounded-[12px] border border-accent-electric-sky/20 bg-accent-electric-sky/6 px-[12px] py-[10px] text-dashboard-caption text-accent-electric-sky";

export const UNAVAILABLE = "cursor-not-allowed! opacity-60";

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? m));
}
