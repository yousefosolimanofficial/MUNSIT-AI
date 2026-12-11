/*
 * Settings model (Phase 20, Batch 04). No account backend exists and Authentication is not
 * available, so production pages never show profile, session or plan data: those sources are
 * always unavailable. The dev fixture supplies a sample profile; every account operation (save
 * profile, photo, password, sessions, sign out, delete, data request) ends in an honest
 * "unavailable" outcome — nothing is updated or sent.
 */

export const SETTINGS_SCREENS = [
  "overview",
  "profile",
  "preferences",
  "notifications",
  "security",
  "subscription",
] as const;
export type SettingsScreen = (typeof SETTINGS_SCREENS)[number];

/** Settings navigation items (Figma `Settings / Navigation` 2461:279), in Figma order. */
export const SETTINGS_NAV_ITEMS = [
  { id: "profile", screen: "overview", icon: "user" },
  { id: "preferences", screen: "preferences", icon: "sparkles" },
  { id: "notifications", screen: "notifications", icon: "bell" },
  { id: "security", screen: "security", icon: "target" },
  { id: "subscription", screen: "subscription", icon: "crown" },
  { id: "account", screen: "subscription", icon: "settings" },
] as const;
export type SettingsNavId = (typeof SETTINGS_NAV_ITEMS)[number]["id"];

/** Which nav item is current on each screen (Profile covers Overview and Edit Profile). */
export function activeNavFor(screen: SettingsScreen): SettingsNavId {
  if (screen === "overview" || screen === "profile") return "profile";
  return screen;
}

export type SettingsProfile = {
  name: string;
  email: string;
  university: string;
  major: string;
  year: string;
  plan: string;
};

export type SettingsSource = { kind: "unavailable" } | { kind: "ready"; profile: SettingsProfile };

export const UNAVAILABLE_SETTINGS_SOURCE: SettingsSource = { kind: "unavailable" };

export type ProfileErrors = Partial<Record<"name" | "email", "nameRequired" | "emailInvalid">>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateProfileField(
  field: "name" | "email",
  value: string,
): "nameRequired" | "emailInvalid" | undefined {
  if (field === "name") return value.trim() === "" ? "nameRequired" : undefined;
  return EMAIL.test(value.trim()) ? undefined : "emailInvalid";
}

export function validateProfile(profile: Pick<SettingsProfile, "name" | "email">): ProfileErrors {
  const errors: ProfileErrors = {};
  const name = validateProfileField("name", profile.name);
  const email = validateProfileField("email", profile.email);
  if (name) errors.name = name;
  if (email) errors.email = email;
  return errors;
}

export type PasswordForm = { current: string; next: string; confirm: string };
export type PasswordErrors = Partial<
  Record<keyof PasswordForm, "currentRequired" | "newRequired" | "mismatch">
>;

/** Only presence and match are checked: the password rules are not approved yet (Figma). */
export function validatePassword(form: PasswordForm): PasswordErrors {
  const errors: PasswordErrors = {};
  if (form.current === "") errors.current = "currentRequired";
  if (form.next === "") errors.next = "newRequired";
  if (form.confirm !== form.next) errors.confirm = "mismatch";
  return errors;
}

/** The typed word must match exactly (trimmed). */
export function deleteConfirmed(typed: string, word: string): boolean {
  return typed.trim() === word;
}
