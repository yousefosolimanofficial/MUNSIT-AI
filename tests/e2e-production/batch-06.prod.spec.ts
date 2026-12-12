import { expect, test } from "../e2e/test";

/*
 * Production smoke for Batch 06: the AI Presentation Coach route renders without any sample data
 * and the development fixture page is a 404 in a production build.
 */

test("the Presentation Coach route is served and shows no sample data", async ({ page }) => {
  const response = await page.goto("/presentation-coach");
  expect(response?.status()).toBe(200);
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator("[data-sample-badge]")).toHaveCount(0);
  await expect(page.getByText("Sample tip")).toHaveCount(0);
});

test("the Presentation Coach fixture page is 404 in production", async ({ request }) => {
  const response = await request.get("/dev/fixtures/presentation-coach");
  expect(response.status()).toBe(404);
});
