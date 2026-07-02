import { test, expect } from "@playwright/test";

// Baseline e2e: the app boots and serves a page. Real flows (login,
// directory, profiles) arrive in later phases.
test("home page renders", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("body")).toBeVisible();
});
