import { expect, test } from "../e2e/test";
import arLectures from "../../src/i18n/messages/ar/lectures.json" with { type: "json" };

/*
 * Production smoke for the Lecture Library (Phase 10 P10-1, D-P10-3): no data source exists, so
 * `/lectures` shows the honest unavailable notice and never sample lectures; the development
 * fixture page does not exist in production.
 */

test("/lectures shows the unavailable notice and no sample lectures", async ({ page }) => {
  const response = await page.goto("/lectures");
  expect(response?.status()).toBe(200);
  await expect(page.getByText(arLectures.states.unavailable)).toBeVisible();
  await expect(page.locator("[data-lecture-card]")).toHaveCount(0);
  await expect(page.getByText("Lecture 4: Binary Search Trees")).toHaveCount(0);
});

test("the lectures fixture page is 404 in production", async ({ request }) => {
  const response = await request.get("/dev/fixtures/lectures");
  expect(response.status()).toBe(404);
});

test("the local lecture upload page is 404 in production, in both locales", async ({ request }) => {
  for (const path of ["/dev/local-lectures", "/en/dev/local-lectures"]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(404);
  }
});

test("/lectures carries no local-upload code or copy in production", async ({ page }) => {
  const scripts: string[] = [];
  page.on("response", async (response) => {
    if (response.url().endsWith(".js")) scripts.push(await response.text());
  });
  await page.goto("/lectures");
  await expect(page.getByText(arLectures.states.unavailable)).toBeVisible();
  const html = await page.content();
  expect(html).not.toContain("محفوظ على هذا الجهاز");
  expect(html).not.toContain("data-local-upload");
  for (const script of scripts) expect(script).not.toContain("munsit-local-lectures");
});
