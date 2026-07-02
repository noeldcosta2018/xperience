import { test, expect, type Page } from "@playwright/test";

async function loginAs(page: Page, email: string) {
  await page.context().clearCookies();
  await page.goto("/login");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', "Passw0rd!");
  await page.click('button[type="submit"]');
  await expect(page.getByTestId("user-email")).toContainText(email);
}

test("segmented access: owner edits, another entity is view-only until granted", async ({
  page,
}) => {
  const personName = `Owned Person ${Date.now()}`;

  // WISE entity-admin creates a person → owned by WISE.
  await loginAs(page, "admin.wise@qf.test");
  await page.goto("/people/new");
  await page.fill('input[name="fullName"]', personName);
  await page.getByRole("button", { name: "Create person" }).click();
  await page.waitForURL(/\/people\/[0-9a-f-]+$/);
  const personUrl = page.url();

  // Owner can edit and manage access.
  await expect(page.getByRole("link", { name: "Edit" })).toBeVisible();
  await expect(page.getByTestId("access-manager")).toBeVisible();

  // R&D editor: reads the profile (open) but has NO edit/add/grant controls.
  await loginAs(page, "editor.rnd@qf.test");
  await page.goto(personUrl);
  await expect(page.getByTestId("person-name")).toContainText(personName); // read is open
  await expect(page.getByRole("link", { name: "Edit" })).toHaveCount(0);
  await expect(page.getByTestId("add-affiliation")).toHaveCount(0);
  await expect(page.getByTestId("access-manager")).toHaveCount(0);

  // WISE admin grants R&D entity EDIT on this profile.
  await loginAs(page, "admin.wise@qf.test");
  await page.goto(personUrl);
  const am = page.getByTestId("access-manager");
  await am.locator('select[name="subjectEntityId"]').selectOption({ label: "QF R&D" });
  await am.locator('select[name="level"]').selectOption("EDIT");
  await page.getByTestId("grant-access").click();
  await expect(page.getByTestId("grant-row")).toContainText("QF R&D");

  // R&D editor now has edit access via the grant.
  await loginAs(page, "editor.rnd@qf.test");
  await page.goto(personUrl);
  await expect(page.getByRole("link", { name: "Edit" })).toBeVisible();
});
