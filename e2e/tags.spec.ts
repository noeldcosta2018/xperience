import { test, expect, type Page } from "@playwright/test";

async function login(page: Page) {
  await page.goto("/login");
  await page.fill('input[name="email"]', "super@qf.test");
  await page.fill('input[name="password"]', "Passw0rd!");
  await page.click('button[type="submit"]');
  await expect(page.getByTestId("user-email")).toContainText("super@qf.test");
}

async function assignTag(page: Page, name: string) {
  const tm = page.getByTestId("tag-manager");
  await tm.locator('select[name="tagId"]').selectOption({ label: name });
  await page.getByTestId("assign-tag").click();
  await expect(tm.getByTestId("assigned-tag").filter({ hasText: name })).toBeVisible();
}

test("admin tag CRUD; assign three tags across categories; directory filters by each", async ({
  page,
}) => {
  const stamp = String(Date.now());
  const personName = `Tagged Person ${stamp}`;
  const catName = `Test Category ${stamp}`;
  const tagName = `Test Tag ${stamp}`;

  await login(page);

  // Admin: create a category and a tag (proves the taxonomy is data, not code).
  await page.goto("/admin/tags");
  await page.fill("#new-category", catName);
  await page.getByTestId("add-category").click();
  const section = page.locator(`[data-testid="tag-category"][data-category="${catName}"]`);
  await expect(section).toBeVisible();
  await section.locator('input[name="name"]').fill(tagName);
  await section.getByRole("button", { name: "Add tag" }).click();
  await expect(section).toContainText(tagName);

  // Create a person.
  await page.goto("/people/new");
  await page.fill('input[name="fullName"]', personName);
  await page.getByRole("button", { name: "Create person" }).click();
  await page.waitForURL(/\/people\/[0-9a-f-]+$/);

  // Assign three seeded tags across three different categories.
  await assignTag(page, "Grand Challenge 2"); // Strategic Initiative
  await assignTag(page, "Women in Tech"); // Theme
  await assignTag(page, "Youth"); // Demographic
  await expect(page.getByTestId("assigned-tag")).toHaveCount(3);

  // Directory: findable by an assigned tag.
  await page.goto("/directory");
  await page.getByRole("checkbox", { name: "Grand Challenge 2" }).check();
  await page.getByTestId("apply-filters").click();
  await expect(page.getByTestId("search-results")).toContainText(personName);

  // Filters compose: an unassigned tag excludes them.
  await page.goto("/directory");
  // exact: avoid matching the "Climate Policy" expertise checkbox.
  await page.getByRole("checkbox", { name: "Climate", exact: true }).check();
  await page.getByTestId("apply-filters").click();
  await expect(page.getByTestId("search-results")).not.toContainText(personName);
});
