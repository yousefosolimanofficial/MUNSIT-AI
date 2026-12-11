import AxeBuilder from "@axe-core/playwright";

import ar from "../../src/i18n/messages/ar/settings.json" with { type: "json" };
import { expect, test, waitForHydration } from "./test";

/*
 * Batch 04 (Phase 20): Settings. Production routes show honest unavailable states; the dev fixture
 * route demonstrates the Figma screens. Theme and app language use the real ADR-007 provider and
 * locale routing; learning preferences persist on this device; account operations never fake success.
 */

type Page = import("@playwright/test").Page;
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const SCREENS = ["overview", "profile", "preferences", "notifications", "security", "subscription"];
const PROD = ["/settings", ...SCREENS.slice(1).map((s) => `/settings/${s}`)];
const fixture = (s: string) => `/dev/fixtures/settings?screen=${s}`;
const ready = (page: Page) => waitForHydration(page, page.locator("main button, main a"));
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe("Batch 04 production Settings stay honest", () => {
  for (const path of PROD) {
    test(`${path} has no sample account data and no axe violations`, async ({ page }) => {
      await page.goto(path);
      await ready(page);
      if (path !== "/settings/preferences") {
        await expect(page.locator("[data-settings-unavailable]").first()).toBeVisible();
      }
      await expect(page.locator("main")).not.toContainText("ahmed@example.com");
      const axe = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(axe.violations).toEqual([]);
    });
  }
});

test.describe("Batch 04 Settings fixture", () => {
  for (const s of SCREENS) {
    test(`${s}: axe clean`, async ({ page }) => {
      await page.goto(fixture(s));
      await ready(page);
      const axe = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(axe.violations).toEqual([]);
    });
  }

  test("edit profile validates on blur; save is reported unavailable", async ({ page }) => {
    await page.goto(fixture("profile"));
    await ready(page);
    const email = page.locator("[data-settings-email]");
    await email.fill("ahmed@example");
    await email.blur();
    await expect(page.getByText(ar.profile.emailInvalid)).toBeVisible();
    await email.fill("ahmed@example.com");
    await expect(page.getByText(ar.profile.emailInvalid)).toHaveCount(0);
    await page.locator("[data-settings-name]").fill("أحمد علي");
    await expect(page.locator("[data-settings-unsaved]")).toBeVisible();
    await page.locator("[data-settings-save]").click();
    await expect(page.getByText(ar.profile.saveFailedBody)).toBeVisible();
  });

  test("learning preferences persist on this device after reload", async ({ page }) => {
    await page.goto(fixture("preferences"));
    await ready(page);
    await page.locator('[data-settings-option="level:advanced"]').click();
    await page.locator("[data-settings-prefs-save]").click();
    await expect(page.getByText(ar.preferences.saved).first()).toBeVisible();
    await page.reload();
    await ready(page);
    await expect(page.locator('[data-settings-option="level:advanced"] input')).toBeChecked();
  });

  test("theme applies immediately through the shared provider", async ({ page }) => {
    await page.goto(fixture("preferences"));
    await ready(page);
    await page.locator('[data-settings-option="theme:dark"]').click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.locator('[data-settings-option="theme:light"]').click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });

  test("app language switches to English", async ({ page }) => {
    await page.goto(fixture("preferences"));
    await ready(page);
    await page.locator('[data-settings-app-language="en"]').click();
    await expect(page).toHaveURL(/\/en\/dev\/fixtures\/settings/);
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  });

  test("logout and delete account never fake success", async ({ page }) => {
    await page.goto(fixture("subscription"));
    await ready(page);
    await page.locator("[data-settings-logout]").click();
    await page.locator("[data-settings-logout-confirm]").click();
    await expect(page.getByText(ar.subscription.logoutFailed)).toBeVisible();
    await page.keyboard.press("Escape");
    await page.locator("[data-settings-delete]").click();
    await page.locator("[data-settings-delete-continue]").click();
    await expect(page.locator("[data-settings-delete-confirm]")).toBeDisabled();
    await page.locator("[data-settings-delete-input]").fill(ar.subscription.deleteWord);
    await page.locator("[data-settings-delete-confirm]").click();
    await expect(page.getByText(ar.subscription.deleteFailed)).toBeVisible();
  });

  test("mobile shows the section list and back link; tablet shows chips", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(fixture("overview"));
    await ready(page);
    await expect(page.locator("[data-settings-mobile-list]")).toBeVisible();
    await page.goto(fixture("security"));
    await ready(page);
    await expect(page.locator("[data-settings-back]")).toBeVisible();
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.locator('[data-settings-nav="security"]').first()).toBeVisible();
  });

  for (const width of [1440, 768, 390, 320]) {
    test(`no horizontal overflow at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const s of SCREENS) {
        await page.goto(fixture(s));
        await ready(page);
        expect(await overflow(page), `${s} @ ${width}`).toBeLessThanOrEqual(0);
      }
    });
  }
});
