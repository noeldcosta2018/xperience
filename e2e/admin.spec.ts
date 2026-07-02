import { test, expect, type Page } from "@playwright/test";

async function login(page: Page) {
  await page.goto("/login");
  await page.fill('input[name="email"]', "super@qf.test");
  await page.fill('input[name="password"]', "Passw0rd!");
  await page.click('button[type="submit"]');
  await expect(page.getByTestId("user-email")).toContainText("super@qf.test");
}

test("admin CRUD: add expertise + status + user; audit log records them", async ({ page }) => {
  const stamp = String(Date.now());
  const expertiseName = `Test Expertise ${stamp}`;
  const statusName = `Test Status ${stamp}`;
  const userEmail = `admin.test.${stamp}@qf.test`;

  await login(page);

  // Expertise taxonomy — data, not code.
  await page.goto("/admin/expertise");
  await page.fill('input[name="name"]', expertiseName);
  await page.getByTestId("add-expertise").click();
  // The new expertise appears as a rename-input value in the list.
  await expect(page.locator(`input[value="${expertiseName}"]`)).toBeVisible();

  // Succession status stage — admin-managed lookup.
  await page.goto("/admin/statuses");
  await page.fill('input[name="name"]', statusName);
  await page.getByTestId("add-status").click();
  await expect(page.locator(`input[value="${statusName}"]`)).toBeVisible();

  // Provision a user.
  await page.goto("/admin/users");
  await page.fill('input[name="name"]', `Test User ${stamp}`);
  await page.fill('input[name="email"]', userEmail);
  await page.fill('input[name="password"]', "Passw0rd!");
  await page.selectOption('select[name="qfEntityId"]', { label: "WISE" });
  await page.selectOption('select[name="roleId"]', { label: "EDITOR" });
  await page.getByTestId("add-user").click();
  await expect(page.getByTestId("user-row").filter({ hasText: userEmail })).toBeVisible();

  // Audit log records the mutations.
  await page.goto("/admin/audit");
  await expect(page.getByTestId("audit-row").first()).toBeVisible();
  await page.selectOption('select[name="action"]', "CREATE");
  await page.getByRole("button", { name: "Filter" }).click();
  await expect(page.getByTestId("audit-row").filter({ hasText: "User" }).first()).toBeVisible();
});
