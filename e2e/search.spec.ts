import { test, expect, type Page } from "@playwright/test";

async function login(page: Page) {
  await page.goto("/login");
  await page.fill('input[name="email"]', "super@qf.test");
  await page.fill('input[name="password"]', "Passw0rd!");
  await page.click('button[type="submit"]');
  await expect(page.getByTestId("user-email")).toContainText("super@qf.test");
}

test("a climate-policy expert is findable by expertise + region + QF involvement; filters compose", async ({
  page,
}) => {
  const stamp = String(Date.now());
  const personName = `Climate Expert ${stamp}`;

  await login(page);

  // Create a person: Climate Policy expertise + region MENA.
  await page.goto("/people/new");
  await page.fill('input[name="fullName"]', personName);
  await page.fill('input[name="region"]', "MENA");
  await page.getByRole("checkbox", { name: "Climate Policy" }).check();
  await page.getByRole("button", { name: "Create person" }).click();
  await page.waitForURL(/\/people\/[0-9a-f-]+$/);

  // Give them QF involvement (an interaction).
  const inter = page.getByTestId("interaction-history");
  await inter.locator('input[name="title"]').fill("COP Panel");
  await inter.locator('input[name="startDate"]').fill("2021-11-01");
  await page.getByTestId("add-interaction").click();
  await expect(inter).toContainText("COP Panel");

  // Directory: voice search is present.
  await page.goto("/directory");
  await expect(page.getByTestId("voice-input")).toBeVisible();

  // Find by expertise + region + QF involvement, all in one place.
  await page.getByRole("checkbox", { name: "Climate Policy" }).check();
  await page.fill('input[name="region"]', "MENA");
  await page.getByRole("checkbox", { name: "Previous QF involvement" }).check();
  await page.getByTestId("apply-filters").click();

  await expect(page.getByTestId("search-results")).toContainText(personName);

  // Filters compose: a non-matching region excludes them.
  await page.fill('input[name="region"]', "Antarctica");
  await page.getByTestId("apply-filters").click();
  await expect(page.getByTestId("search-results")).not.toContainText(personName);
});
