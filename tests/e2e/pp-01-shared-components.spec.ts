import AxeBuilder from "@axe-core/playwright";

import { expect, test, waitForHydration } from "./test";

/*
 * PP-01 — Shared Components (O-1…O-7) rendered in Chromium: accessibility (axe, WCAG 2.2 AA incl.
 * contrast) in ar / en × Light / Dark, keyboard operation, focus, direction and component sizes.
 * Plus regression checks on the screens that adopted the components.
 */

type Page = import("@playwright/test").Page;

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const SECTION = '[data-testid="gallery-form-controls"]';

async function openGallery(page: Page, prefix: string, theme: "dark" | "light") {
  await page.emulateMedia({ colorScheme: theme });
  await page.goto(`${prefix}/dev/components`);
  await waitForHydration(page, page.locator('[data-testid="pp01-switch"]'));
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
}

test.describe("PP-01 components across locales and themes", () => {
  for (const prefix of ["", "/en"]) {
    for (const theme of ["dark", "light"] as const) {
      test(`axe clean and direction (${prefix || "/ar"}, ${theme})`, async ({ page }) => {
        await openGallery(page, prefix, theme);
        await expect(page.locator("html")).toHaveAttribute("dir", prefix ? "ltr" : "rtl");
        // Open a tooltip so its surface is analysed too.
        await page.getByTestId("pp01-tooltip-trigger").focus();
        await expect(page.getByRole("tooltip", { name: "Tooltip on top" })).toBeVisible();
        const axe = await new AxeBuilder({ page }).include(SECTION).withTags(WCAG_TAGS).analyze();
        expect(axe.violations).toEqual([]);

        // The Switch thumb sits at the inline start: right in RTL, left in LTR.
        const uncontrolled = page.getByRole("switch", { name: "Switch · uncontrolled" });
        const track = await uncontrolled.boundingBox();
        const thumb = await uncontrolled.locator("span").boundingBox();
        if (!track || !thumb) throw new Error("switch not rendered");
        const thumbCenter = thumb.x + thumb.width / 2;
        const trackCenter = track.x + track.width / 2;
        expect(prefix ? thumbCenter < trackCenter : thumbCenter > trackCenter).toBe(true);
      });
    }
  }
});

test.describe("PP-01 keyboard and sizes", () => {
  test("Switch, Checkbox, Radio and Tooltip work from the keyboard", async ({ page }) => {
    await openGallery(page, "/en", "dark");

    const sw = page.getByTestId("pp01-switch");
    await sw.focus();
    await expect(sw).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Space");
    await expect(sw).toHaveAttribute("aria-checked", "false");
    await page.keyboard.press("Enter");
    await expect(sw).toHaveAttribute("aria-checked", "true");
    expect(await sw.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");

    const box = page.getByRole("checkbox", { name: "Checkbox · unchecked" });
    await box.focus();
    await page.keyboard.press("Space");
    await expect(box).toBeChecked();
    // Visible focus ring on the drawn box (the native input is visually hidden).
    const mark = page.getByTestId("pp01-checkbox").locator("+ span");
    expect(await mark.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");

    const easy = page.getByRole("radio", { name: "Easy" });
    await easy.focus();
    await page.keyboard.press("Space");
    await expect(easy).toBeChecked();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("radio", { name: "Medium" })).toBeChecked();
    await expect(page.getByText("Selected: medium")).toBeVisible();

    const trigger = page.getByTestId("pp01-tooltip-trigger");
    await trigger.focus();
    const tip = page.getByRole("tooltip", { name: "Tooltip on top" });
    await expect(tip).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(tip).toBeHidden();
    await trigger.hover();
    await expect(tip).toBeVisible();
    await tip.hover();
    await expect(tip).toBeVisible();
  });

  test("text fields match the Input contract height and the Switch is 44 × 24", async ({
    page,
  }) => {
    await openGallery(page, "", "light");
    expect((await page.getByTestId("pp01-select").boundingBox())?.height).toBe(46);
    const sw = await page.getByTestId("pp01-switch").boundingBox();
    expect([sw?.width, sw?.height]).toEqual([44, 24]);
    await page.setViewportSize({ width: 320, height: 800 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("PP-01 adopted screens", () => {
  test("Settings notification toggles are the shared Switch", async ({ page }) => {
    await page.goto("/en/dev/fixtures/settings?screen=notifications");
    const toggle = page.locator("[data-settings-toggle]").first();
    await waitForHydration(page, toggle);
    await expect(toggle).toHaveAttribute("role", "switch");
    const before = await toggle.getAttribute("aria-checked");
    await toggle.click();
    await expect(toggle).not.toHaveAttribute("aria-checked", before ?? "");
  });

  test("Presentation Coach setup fields are labelled shared Input and Select", async ({ page }) => {
    await page.goto("/en/dev/fixtures/presentation-coach");
    await waitForHydration(page, page.locator("[data-pc-start]"));
    await page.locator("[data-pc-start]").click();
    const duration = page.locator("[data-pc-duration]");
    await expect(duration).toHaveJSProperty("tagName", "SELECT");
    expect((await duration.boundingBox())?.height).toBe(46);
    await expect(page.getByRole("textbox", { name: /title/i })).toHaveAttribute(
      "aria-describedby",
      /.+/,
    );
  });
});
