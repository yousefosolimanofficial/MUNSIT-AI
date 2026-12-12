// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import arCopy from "@/i18n/messages/ar/settings.json";
import enCopy from "@/i18n/messages/en/settings.json";
import { NavigationGuardContext } from "@/shared/hooks/navigation-guard-context";
import {
  DEFAULT_LEARNING_PREFERENCES,
  LEARNING_PREFERENCES_KEY,
  parseLearningPreferences,
  saveLearningPreferences,
} from "@/shared/preferences/learning-preferences";

import { SettingsView } from "./components/SettingsView";
import { fixtureSettingsLinks, PRODUCTION_SETTINGS_LINKS } from "./model/links";
import {
  activeNavFor,
  deleteConfirmed,
  SETTINGS_SCREENS,
  validatePassword,
  validateProfile,
  type SettingsScreen,
} from "./model/settings";
import { SETTINGS_PROFILE_FIXTURE } from "./model/settings.fixture";

/* Phase 20 (Batch 04): Settings. */

// jsdom ignores the responsive CSS that hides either the tablet chips or the desktop rail, so both
// navs look visible here; landmark-unique is checked in a real browser by the e2e axe pass.
const AXE_OPTIONS = {
  rules: { "color-contrast": { enabled: false }, "landmark-unique": { enabled: false } },
};

function keysDeep(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keysDeep(v, prefix ? `${prefix}.${k}` : k));
}

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});
afterEach(cleanup);

const register = vi.fn(() => () => undefined);

function shell(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="ar" messages={null}>
      <NavigationGuardContext.Provider value={{ register, requestNavigation: (go) => go() }}>
        {ui}
      </NavigationGuardContext.Provider>
    </NextIntlClientProvider>,
  );
}

function view(screenId: SettingsScreen, demo: boolean) {
  return shell(
    <SettingsView
      screen={screenId}
      copy={arCopy}
      links={demo ? fixtureSettingsLinks() : PRODUCTION_SETTINGS_LINKS}
      locale="ar"
      profile={demo ? SETTINGS_PROFILE_FIXTURE.ar : undefined}
      demo={demo}
    />,
  );
}

const q = (c: ParentNode, attr: string) => {
  const el = c.querySelector<HTMLElement>(`[${attr}]`);
  if (!el) throw new Error(`missing ${attr}`);
  return el;
};

describe("settings model", () => {
  it("locales match and Figma copy is verbatim", () => {
    expect(keysDeep(enCopy)).toEqual(keysDeep(arCopy));
    expect(arCopy.overview.title).toBe("حسابي وإعداداتي");
    expect(arCopy.subscription.deleteFailed).toBe("تعذر تنفيذ طلب حذف الحساب. حسابك لسه زي ما هو.");
  });

  it("validates profile and password like the Figma form states", () => {
    expect(validateProfile({ name: " ", email: "ahmed@example" })).toEqual({
      name: "nameRequired",
      email: "emailInvalid",
    });
    expect(validateProfile({ name: "أحمد", email: "a@b.co" })).toEqual({});
    expect(validatePassword({ current: "", next: "x", confirm: "y" })).toEqual({
      current: "currentRequired",
      confirm: "mismatch",
    });
    expect(deleteConfirmed(" حذف ", "حذف")).toBe(true);
    expect(deleteConfirmed("delete", "حذف")).toBe(false);
  });

  it("profile nav item is current on overview and edit profile", () => {
    expect(activeNavFor("overview")).toBe("profile");
    expect(activeNavFor("profile")).toBe("profile");
    expect(activeNavFor("security")).toBe("security");
  });
});

describe("learning preferences store", () => {
  it("parses only known values and falls back to defaults", () => {
    expect(parseLearningPreferences("not json")).toEqual(DEFAULT_LEARNING_PREFERENCES);
    expect(parseLearningPreferences({ level: "advanced", avatar: "x", extra: 1 })).toEqual({
      ...DEFAULT_LEARNING_PREFERENCES,
      level: "advanced",
    });
  });

  it("reads the legacy summary type `brief` as canonical `short` (FC-02, F-10)", () => {
    expect(DEFAULT_LEARNING_PREFERENCES.summaryType).toBe("short");
    const legacy = JSON.stringify({
      ...DEFAULT_LEARNING_PREFERENCES,
      summaryType: "brief",
      level: "medium",
    });
    expect(parseLearningPreferences(legacy)).toEqual({
      ...DEFAULT_LEARNING_PREFERENCES,
      summaryType: "short",
      level: "medium",
    });
    expect(parseLearningPreferences({ summaryType: "detailed" }).summaryType).toBe("detailed");
    expect(parseLearningPreferences({ summaryType: "nonsense" }).summaryType).toBe("short");
  });

  it("saves to this device", () => {
    saveLearningPreferences({ ...DEFAULT_LEARNING_PREFERENCES, quizMode: "exam" });
    expect(JSON.parse(window.localStorage.getItem(LEARNING_PREFERENCES_KEY) ?? "{}")).toMatchObject(
      {
        quizMode: "exam",
      },
    );
    window.localStorage.removeItem(LEARNING_PREFERENCES_KEY);
  });
});

describe("production: no account data", () => {
  it.each(["overview", "profile", "notifications", "security", "subscription"] as const)(
    "%s shows the unavailable state and no sample profile",
    (s) => {
      const { container } = view(s, false);
      expect(container.querySelector("[data-settings-unavailable]")).not.toBeNull();
      expect(container.textContent).not.toContain("ahmed@example.com");
      expect(container.textContent).not.toContain("Windows Desktop");
    },
  );
});

describe("demo flows never fake success", () => {
  it("edit profile validates on blur and save reports the unavailable outcome", () => {
    const { container } = view("profile", true);
    const email = q(container, "data-settings-email") as HTMLInputElement;
    fireEvent.change(email, { target: { value: "ahmed@example" } });
    fireEvent.blur(email);
    expect(container.textContent).toContain(arCopy.profile.emailInvalid);
    fireEvent.change(email, { target: { value: "ahmed@example.com" } });
    expect(container.textContent).not.toContain(arCopy.profile.emailInvalid);
    fireEvent.change(q(container, "data-settings-name"), { target: { value: "أحمد علي" } });
    expect(q(container, "data-settings-unsaved")).toBeTruthy();
    expect(register).toHaveBeenCalledWith(expect.objectContaining({ kind: "unsaved" }));
    fireEvent.submit(q(container, "data-settings-profile-form"));
    expect(screen.getByText(arCopy.profile.saveFailedBody)).toBeTruthy();
  });

  it("password form checks match before reporting it is unavailable", () => {
    const { container } = view("security", true);
    fireEvent.change(q(container, 'data-settings-password="current"'), { target: { value: "a" } });
    fireEvent.change(q(container, 'data-settings-password="next"'), { target: { value: "b" } });
    fireEvent.change(q(container, 'data-settings-password="confirm"'), { target: { value: "c" } });
    fireEvent.submit(q(container, "data-settings-password-form"));
    expect(container.textContent).toContain(arCopy.security.mismatch);
    fireEvent.change(q(container, 'data-settings-password="confirm"'), { target: { value: "b" } });
    fireEvent.submit(q(container, "data-settings-password-form"));
    expect(screen.getByText(arCopy.security.changeFailedBody)).toBeTruthy();
  });

  it("delete account needs the typed word and ends unchanged", () => {
    const { container } = view("subscription", true);
    fireEvent.click(q(container, "data-settings-delete"));
    fireEvent.click(q(document.body, "data-settings-delete-continue"));
    const confirm = q(document.body, "data-settings-delete-confirm") as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.change(q(document.body, "data-settings-delete-input"), { target: { value: "حذف" } });
    expect(confirm.disabled).toBe(false);
    fireEvent.click(confirm);
    expect(screen.getByText(arCopy.subscription.deleteFailed)).toBeTruthy();
  });

  it("notification switches are preview-only and toggle", () => {
    const { container } = view("notifications", true);
    const sw = q(container, 'data-settings-toggle="reminders"');
    expect(sw.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(sw);
    expect(sw.getAttribute("aria-checked")).toBe("true");
    expect(container.textContent).toContain(arCopy.notifications.demoNote);
  });
});

describe("accessibility", () => {
  it.each(SETTINGS_SCREENS.filter((s) => s !== "preferences"))(
    "%s (demo) has no axe violations",
    async (s) => {
      const { container } = view(s, true);
      expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
    },
  );
});
