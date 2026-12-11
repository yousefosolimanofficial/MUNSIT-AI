import type { SettingsProfile } from "./settings";

/* Dev-only sample profile (values from Figma page 14). Never used by production routes. */

export const SETTINGS_PROFILE_FIXTURE: Record<"ar" | "en", SettingsProfile> = {
  ar: {
    name: "أحمد محمد",
    email: "ahmed@example.com",
    university: "جامعة سيناء",
    major: "Computer Science",
    year: "السنة الرابعة",
    plan: "Starter",
  },
  en: {
    name: "Ahmed Mohamed",
    email: "ahmed@example.com",
    university: "Sinai University",
    major: "Computer Science",
    year: "Fourth year",
    plan: "Starter",
  },
};

/** Sample sessions from Figma (`Security / Active Session Card` 2462:1461), labelled as samples. */
export const SETTINGS_SESSIONS_FIXTURE = [
  { id: "s1", device: "Windows Desktop", kind: "desktop", current: true },
  { id: "s2", device: "iPhone", kind: "phone", current: false },
] as const;
