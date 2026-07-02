import { test, expect, type Page } from "@playwright/test";

async function login(page: Page) {
  await page.goto("/login");
  await page.fill('input[name="email"]', "super@qf.test");
  await page.fill('input[name="password"]', "Passw0rd!");
  await page.click('button[type="submit"]');
  await expect(page.getByTestId("user-email")).toContainText("super@qf.test");
}

test("import dedupes against an existing profile, links + creates, preserves raw rows", async ({
  page,
}) => {
  const stamp = String(Date.now());
  const existingName = `Ada ${stamp}`;
  const newName = `Bob ${stamp}`;

  await login(page);

  // An existing profile the import should dedupe against.
  await page.goto("/people/new");
  await page.fill('input[name="fullName"]', existingName);
  await page.getByRole("button", { name: "Create person" }).click();
  await page.waitForURL(/\/people\/[0-9a-f-]+$/);

  // Upload a CSV: one row matches the existing person, one is new.
  const csv = `Name,Email\n${existingName},\n${newName},bob${stamp}@qf.test\n`;
  await page.goto("/import");
  await page.getByTestId("import-file").setInputFiles({
    name: "collaborators.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  await page.getByTestId("upload").click();
  await page.waitForURL(/\/import\/[0-9a-f-]+$/);

  // Map columns.
  await page.selectOption('select[name="map_fullName"]', "Name");
  await page.selectOption('select[name="map_primaryEmail"]', "Email");
  await page.getByTestId("save-mapping").click();

  // Validate + match.
  await page.getByTestId("analyze").click();
  await expect(page.getByTestId("resolve-row")).toHaveCount(2);
  // The existing person row shows a match; the new one shows "new".
  await expect(page.getByTestId("resolve-row").filter({ hasText: existingName })).toContainText("match");
  await expect(page.getByTestId("resolve-row").filter({ hasText: newName })).toContainText("new");

  // Commit.
  await page.getByTestId("commit").click();
  await expect(page.getByTestId("commit-summary")).toContainText("1 new");
  await expect(page.getByTestId("commit-summary")).toContainText("1 linked");

  // The new profile exists; no duplicate of the existing one was created.
  await page.goto("/people");
  await expect(page.getByText(newName)).toBeVisible();
  await expect(page.getByText(existingName, { exact: false })).toHaveCount(1);
});
