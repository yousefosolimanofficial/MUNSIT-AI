import { expect, test } from "../e2e/test";

/*
 * Production smoke for Batch 01: Lecture Details, My Summaries and My Notes show the honest
 * unavailable notice (no backend contracts) and the development fixture pages are 404.
 */

const ROUTES = [
  {
    path: "/lectures/fx-03",
    text: "تفاصيل المحاضرة غير متاحة حاليًا.",
    sample: "Binary Search Trees",
  },
  { path: "/summaries", text: "الملخصات غير متاحة حاليًا.", sample: "OOP Fundamentals" },
  { path: "/notes", text: "الملاحظات غير متاحة حاليًا.", sample: "AVL Tree Rotations" },
] as const;

for (const r of ROUTES) {
  test(`${r.path} shows the unavailable notice and no samples`, async ({ page }) => {
    const response = await page.goto(r.path);
    expect(response?.status()).toBe(200);
    await expect(page.getByText(r.text)).toBeVisible();
    await expect(page.getByText(r.sample)).toHaveCount(0);
  });
}

for (const fixture of ["lecture-details", "summaries", "notes"]) {
  test(`the ${fixture} fixture page is 404 in production`, async ({ request }) => {
    const response = await request.get(`/dev/fixtures/${fixture}`);
    expect(response.status()).toBe(404);
  });
}
