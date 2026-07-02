import { test, expect, type Page } from "@playwright/test";

async function login(page: Page) {
  await page.goto("/login");
  await page.fill('input[name="email"]', "super@qf.test");
  await page.fill('input[name="password"]', "Passw0rd!");
  await page.click('button[type="submit"]');
  await expect(page.getByTestId("user-email")).toContainText("super@qf.test");
}

test("person with two separate timelines; org shows affiliated people; soft-delete archives", async ({
  page,
}) => {
  const stamp = String(Date.now());
  const orgName = `Test Org ${stamp}`;
  const personName = `Test Person ${stamp}`;

  await login(page);

  // Create an organization.
  await page.goto("/organizations/new");
  await page.fill('input[name="name"]', orgName);
  await page.getByRole("button", { name: "Create organization" }).click();
  await page.waitForURL(/\/organizations\/[0-9a-f-]+$/);

  // VoiceInput mic button is wired into the org description field.
  await expect(page.getByTestId("voice-input").first()).toBeVisible();

  // Create a person.
  await page.goto("/people/new");
  await expect(page.getByTestId("voice-input").first()).toBeVisible(); // wired into bio
  await page.fill('input[name="fullName"]', personName);
  await page.getByRole("button", { name: "Create person" }).click();
  await page.waitForURL(/\/people\/[0-9a-f-]+$/);
  const personUrl = page.url();

  // Add a CURRENT affiliation (no end date).
  const aff = page.getByTestId("affiliation-history");
  await aff.locator('select[name="organizationId"]').selectOption({ label: orgName });
  await aff.locator('input[name="role"]').fill("Director");
  await aff.locator('input[name="startDate"]').fill("2020-01-01");
  await page.getByTestId("add-affiliation").click();
  await expect(aff).toContainText("Director");
  await expect(aff).toContainText("Current");

  // Add a PAST affiliation (with an end date).
  await aff.locator('select[name="organizationId"]').selectOption({ label: orgName });
  await aff.locator('input[name="role"]').fill("Advisor");
  await aff.locator('input[name="startDate"]').fill("2015-01-01");
  await aff.locator('input[name="endDate"]').fill("2018-01-01");
  await page.getByTestId("add-affiliation").click();
  await expect(aff).toContainText("Advisor");
  await expect(aff).toContainText("Past");

  // Add a QF interaction.
  const inter = page.getByTestId("interaction-history");
  await inter.locator('input[name="title"]').fill("WISE Keynote");
  await inter.locator('input[name="startDate"]').fill("2021-01-01");
  await page.getByTestId("add-interaction").click();
  await expect(inter).toContainText("WISE Keynote");

  // The two timelines are SEPARATE — never merged.
  await expect(aff).toContainText("Director");
  await expect(aff).not.toContainText("WISE Keynote");
  await expect(inter).toContainText("WISE Keynote");
  await expect(inter).not.toContainText("Director");

  // Organization profile lists the person under affiliated people (past + present).
  await aff.getByRole("link", { name: orgName }).first().click();
  await page.waitForURL(/\/organizations\/[0-9a-f-]+$/);
  await expect(page.getByTestId("affiliated-people")).toContainText(personName);

  // Soft-delete the person: archived banner shows, row stays; list excludes them.
  await page.goto(personUrl);
  await page.getByRole("button", { name: "Archive" }).click();
  await expect(page.getByTestId("archived-banner")).toBeVisible();
  await expect(page.getByTestId("person-name")).toContainText(personName);

  await page.goto("/people");
  await expect(page.getByText(personName)).toHaveCount(0);
});
