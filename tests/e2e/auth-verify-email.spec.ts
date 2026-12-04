import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import arAuth from "../../src/i18n/messages/ar/authentication.json" with { type: "json" };
import enAuth from "../../src/i18n/messages/en/authentication.json" with { type: "json" };
import { expect, test, waitForHydration } from "./test";

/*
 * Phase 21 Increment C: Verify Email, UI only (owner approval 2026-12-04; design-values §17.8).
 *
 * - `/verify-email` is "UI-complete, not functional". Nothing sets the verification cookie before
 *   Increment A1, so the route shows the fallback form; every backend-dependent action ends in the
 *   approved "unavailable" message and the page makes NO request to the BFF or the backend.
 * - The code view and the other looks are isolated fixtures on `/dev/auth/verify-email?state=…`
 *   (404 in production). Production keeps `/verify-email` at 404
 *   (tests/e2e-production/auth-routes.prod.spec.ts).
 */

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const PREVIEW = "/dev/auth/verify-email";

async function open(page: Page, path: string, width: number) {
  await page.setViewportSize({ width, height: 900 });
  const response = await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
  return response;
}

async function hydrated(page: Page) {
  await waitForHydration(page, page.locator("[data-auth-card] input").first());
}

/** Requests the page makes to any API or backend path after load. */
function trackApiRequests(page: Page): string[] {
  const urls: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/api/") || url.pathname.includes("/auth/v1/")) urls.push(url.href);
  });
  return urls;
}

async function layoutOrder(page: Page) {
  return page
    .locator("[data-auth-layout] > *")
    .evaluateAll((els) =>
      els
        .filter((el) => getComputedStyle(el).display !== "none")
        .map((el) =>
          el.hasAttribute("data-auth-form-column")
            ? "form"
            : el.hasAttribute("data-auth-marketing")
              ? "panel"
              : "logo",
        ),
    );
}

async function noHorizontalOverflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  );
}

/** Code boxes: rects (rounded), gaps and the digit font size. */
async function codeBoxes(page: Page) {
  return page.locator("[data-auth-code-box]").evaluateAll((els) => {
    const rects = els.map((el) => el.getBoundingClientRect());
    const card = document.querySelector("[data-auth-card]")?.getBoundingClientRect();
    return {
      count: els.length,
      widths: rects.map((r) => Math.round(r.width)),
      heights: rects.map((r) => Math.round(r.height)),
      gaps: rects.slice(1).map((r, i) => Math.round(r.left - (rects[i]?.right ?? 0))),
      lefts: rects.map((r) => r.left),
      insetStart: Math.round((rects[0]?.left ?? 0) - (card?.left ?? 0)),
      insetEnd: Math.round((card?.right ?? 0) - (rects[rects.length - 1]?.right ?? 0)),
      fontSize: getComputedStyle(els[0] as Element).fontSize,
      fontWeight: getComputedStyle(els[0] as Element).fontWeight,
      radius: getComputedStyle(els[0] as Element).borderTopLeftRadius,
    };
  });
}

async function paste(page: Page, text: string) {
  await page.evaluate((value) => {
    const data = new DataTransfer();
    data.setData("text", value);
    document.activeElement?.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
    );
  }, text);
}

async function axe(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(WCAG_TAGS)
    .exclude("nextjs-portal")
    .analyze();
  return results.violations.map((v) => ({ id: v.id, target: v.nodes[0]?.target }));
}

test.use({ reducedMotion: "reduce" });

test.describe("Verify Email route (development, UI only)", () => {
  for (const { prefix, auth, lang, title } of [
    { prefix: "", auth: arAuth, lang: "ar", title: /^تأكيد البريد الإلكتروني · / },
    { prefix: "/en", auth: enAuth, lang: "en", title: /^Verify your email · / },
  ] as const) {
    test(`${prefix}/verify-email: fallback form, one h1, noindex, ${lang}`, async ({ page }) => {
      const response = await open(page, `${prefix}/verify-email`, 1440);
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(auth.verify.heading);
      await expect(page.getByText(auth.verify.fallback)).toBeVisible();
      await expect(page.locator("[data-auth-code-box]")).toHaveCount(0);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        "content",
        "noindex, nofollow",
      );
      await expect(page.locator("[data-auth-preview-banner]")).toHaveCount(0);
      await expect(page.locator("html")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
      await expect(page).toHaveTitle(title);
      await expect(page.getByRole("link", { name: auth.register.login })).toHaveAttribute(
        "href",
        `${prefix}/login`,
      );
    });

    test(`${prefix}/verify-email: marketing panel copy (D-4), no lead, recovery photo`, async ({
      page,
    }) => {
      await open(page, `${prefix}/verify-email`, 1440);
      const panel = page.locator("[data-auth-marketing]:visible");
      await expect(panel.locator("p")).toHaveText([
        auth.marketing.verify.heading,
        ...auth.marketing.verify.body,
      ]);
      await expect(panel.locator("img")).toHaveAttribute("src", /recovery\.png/);
    });
  }

  test("fallback submit: 'unavailable' and no API request", async ({ page }) => {
    const api = trackApiRequests(page);
    await open(page, "/verify-email", 1440);
    await hydrated(page);
    await page.getByLabel(arAuth.forgot.email, { exact: true }).fill("mona@example.com");
    await page.getByRole("button", { name: arAuth.verify.resend }).click();
    await expect(page.locator("[data-auth-status-banner]")).toHaveText(
      arAuth.errors.unavailable.verify,
    );
    expect(api).toEqual([]);
  });

  for (const lang of ["", "/en"]) {
    test(`axe: ${lang}/verify-email`, async ({ page }) => {
      await open(page, `${lang}/verify-email`, 1440);
      expect(await axe(page)).toEqual([]);
    });
  }
});

test.describe("Verify Email layout (code view fixture)", () => {
  for (const { width, order, card, box, gap, font } of [
    { width: 1440, order: ["form", "panel"], card: 480, box: 60, gap: 12, font: "24px" },
    { width: 768, order: ["logo", "panel", "form"], card: 480, box: 60, gap: 12, font: "24px" },
    { width: 390, order: ["logo", "form", "panel"], card: 350, box: 52, gap: 8, font: "20px" },
  ] as const) {
    test(`${width}: order, card ${card}, boxes ${box} gap ${gap}, digits ${font}`, async ({
      page,
    }) => {
      await open(page, `${PREVIEW}?state=filled`, width);
      expect(await layoutOrder(page)).toEqual(order);
      const cardWidth = await page
        .locator("[data-auth-card]")
        .evaluate((el) => Math.round(el.getBoundingClientRect().width));
      expect(cardWidth).toBe(card);
      const m = await codeBoxes(page);
      expect(m.count).toBe(6);
      for (const w of m.widths) expect(Math.abs(w - box)).toBeLessThanOrEqual(1);
      for (const [i, h] of m.heights.entries()) expect(h).toBe(m.widths[i]); // square
      for (const g of m.gaps) expect(Math.abs(g - gap)).toBeLessThanOrEqual(1);
      expect(Math.abs(m.insetStart - m.insetEnd)).toBeLessThanOrEqual(1); // centred
      expect(m.fontSize).toBe(font);
      expect(m.fontWeight).toBe("600");
      expect(m.radius).toBe("12px");
      expect(await noHorizontalOverflow(page)).toBe(true);
    });
  }

  test("320: boxes 40 wide × 48 high, gap 8, no overflow", async ({ page }) => {
    await open(page, `${PREVIEW}?state=filled`, 320);
    const m = await codeBoxes(page);
    for (const w of m.widths) expect(w).toBe(40);
    for (const h of m.heights) expect(h).toBe(48);
    for (const g of m.gaps) expect(g).toBe(8);
    expect(await noHorizontalOverflow(page)).toBe(true);
  });

  test("boxes run left to right in Arabic (box 1 is the leftmost)", async ({ page }) => {
    await open(page, `${PREVIEW}?state=filled`, 1440);
    const m = await codeBoxes(page);
    expect([...m.lefts].sort((a, b) => a - b)).toEqual(m.lefts);
  });

  for (const state of ["default", "long-domain", "invalid", "unavailable", "fallback", "success"]) {
    for (const width of [320, 390, 768, 1440]) {
      test(`${state} at ${width}: no horizontal overflow`, async ({ page }) => {
        await open(page, `${PREVIEW}?state=${state}`, width);
        expect(await noHorizontalOverflow(page)).toBe(true);
      });
    }
  }

  test("the masked email is an LTR isolate inside the Arabic sentence", async ({ page }) => {
    await open(page, PREVIEW, 1440);
    const email = page.locator("bdi[data-verify-email]");
    await expect(email).toHaveText("m•••@example.com");
    await expect(email).toHaveAttribute("dir", "ltr");
    expect(await email.evaluate((el) => getComputedStyle(el).fontWeight)).toBe("600");
  });
});

test.describe("Verify Email interaction (code view fixture)", () => {
  test("keyboard: type, Backspace, arrows; Verify complete → 'unavailable', no API request", async ({
    page,
  }) => {
    const api = trackApiRequests(page);
    await open(page, PREVIEW, 1440);
    await hydrated(page);
    const boxes = page.locator("[data-auth-code-box]");
    await boxes.nth(3).click(); // focus never lands past the first empty box
    await expect(boxes.nth(0)).toBeFocused();
    await page.keyboard.type("12a3");
    await expect(boxes.nth(3)).toBeFocused();
    await page.keyboard.press("Backspace");
    await expect(boxes.nth(2)).toBeFocused();
    await expect(boxes.nth(2)).toHaveValue("");
    await page.keyboard.press("ArrowLeft");
    await expect(boxes.nth(1)).toBeFocused();
    await page.keyboard.press("End");
    await expect(boxes.nth(2)).toBeFocused();
    await page.keyboard.type("3456");
    for (const [i, digit] of ["1", "2", "3", "4", "5", "6"].entries()) {
      await expect(boxes.nth(i)).toHaveValue(digit);
    }
    await page.keyboard.press("Enter");
    await expect(page.locator("[data-auth-status-banner]")).toHaveText(
      arAuth.errors.unavailable.verify,
    );
    await expect(page.getByText(arAuth.verify.success.heading)).toHaveCount(0);
    expect(api).toEqual([]);
  });

  test("full-code paste fills every box", async ({ page }) => {
    await open(page, PREVIEW, 1440);
    await hydrated(page);
    const boxes = page.locator("[data-auth-code-box]");
    await boxes.nth(0).focus();
    await paste(page, "482 159");
    for (const [i, digit] of ["4", "8", "2", "1", "5", "9"].entries()) {
      await expect(boxes.nth(i)).toHaveValue(digit);
    }
    await expect(boxes.nth(5)).toBeFocused();
  });

  test("Resend → 'unavailable'; Use a different email → fallback form; no API request", async ({
    page,
  }) => {
    const api = trackApiRequests(page);
    await open(page, PREVIEW, 1440);
    await hydrated(page);
    await page.getByRole("button", { name: arAuth.verify.resend }).click();
    await expect(page.locator("[data-auth-status-banner]")).toHaveText(
      arAuth.errors.unavailable.verify,
    );
    await page.getByRole("button", { name: arAuth.verify.differentEmail }).click();
    await expect(page.getByText(arAuth.verify.fallback)).toBeVisible();
    expect(api).toEqual([]);
  });

  test("Tab order: boxes, Verify, Resend, Use a different email, with a visible focus ring", async ({
    page,
  }) => {
    await open(page, `${PREVIEW}?state=filled`, 1440);
    await hydrated(page);
    await page.locator("[data-auth-code-box]").nth(5).focus();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: arAuth.verify.submit })).toBeFocused();
    await page.keyboard.press("Tab");
    const resend = page.getByRole("button", { name: arAuth.verify.resend });
    await expect(resend).toBeFocused();
    expect(await resend.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: arAuth.verify.differentEmail })).toBeFocused();
  });

  for (const state of [
    "default",
    "invalid",
    "verifying",
    "rate-limited",
    "resent",
    "unavailable",
    "success",
  ]) {
    test(`axe: preview ${state}`, async ({ page }) => {
      await open(page, `${PREVIEW}?state=${state}`, 1440);
      expect(await axe(page)).toEqual([]);
    });
  }

  test("axe: English preview default", async ({ page }) => {
    await open(page, `/en${PREVIEW}`, 1440);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(enAuth.verify.heading);
    expect(await axe(page)).toEqual([]);
  });
});
