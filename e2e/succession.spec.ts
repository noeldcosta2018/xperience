import { test, expect, type Page } from "@playwright/test";

async function login(page: Page) {
  await page.goto("/login");
  await page.fill('input[name="email"]', "super@qf.test");
  await page.fill('input[name="password"]', "Passw0rd!");
  await page.click('button[type="submit"]');
  await expect(page.getByTestId("user-email")).toContainText("super@qf.test");
}

async function createPerson(page: Page, name: string) {
  await page.goto("/people/new");
  await page.fill('input[name="fullName"]', name);
  await page.getByRole("button", { name: "Create person" }).click();
  await page.waitForURL(/\/people\/[0-9a-f-]+$/);
}

async function registerPosition(page: Page, title: string): Promise<string> {
  await page.goto("/positions/new");
  await page.fill('input[name="title"]', title);
  await page.getByRole("button", { name: "Register position" }).click();
  await page.waitForURL(/\/positions\/[0-9a-f-]+$/);
  return page.url();
}

async function mapPerson(page: Page, name: string) {
  await page.getByTestId("candidate-search").fill(name);
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByTestId("map-candidate").click();
  await expect(page.getByTestId("candidate-card").filter({ hasText: name })).toBeVisible();
}

async function setStatus(page: Page, name: string, statusLabel: string) {
  const card = page.getByTestId("candidate-card").filter({ hasText: name });
  await card.locator('select[name="statusId"]').selectOption({ label: statusLabel });
  await card.getByRole("button", { name: "set" }).click();
  await expect(
    page.getByTestId("status-column").filter({ hasText: statusLabel }).filter({ hasText: name }),
  ).toBeVisible();
}

test("register a position, shortlist candidates, move through status, same person on two positions", async ({
  page,
}) => {
  const stamp = String(Date.now());
  const personA = `Cand A ${stamp}`;
  const personB = `Cand B ${stamp}`;

  await login(page);
  await createPerson(page, personA);
  await createPerson(page, personB);

  // Position 1 — map both, move A to Nominated, B to Under Review.
  const pos1 = await registerPosition(page, `Board Seat ${stamp}`);
  await mapPerson(page, personA);
  await mapPerson(page, personB);
  await setStatus(page, personA, "Nominated");
  await setStatus(page, personB, "Under Review");

  // Position 2 — same person A, but at a different status (Confirmed).
  const pos2 = await registerPosition(page, `Advisory Seat ${stamp}`);
  await mapPerson(page, personA);
  await setStatus(page, personA, "Confirmed");

  // A sits in pos2 as Confirmed...
  await expect(
    page.getByTestId("status-column").filter({ hasText: "Confirmed" }).filter({ hasText: personA }),
  ).toBeVisible();

  // ...and still in pos1 as Nominated.
  await page.goto(pos1);
  await expect(
    page.getByTestId("status-column").filter({ hasText: "Nominated" }).filter({ hasText: personA }),
  ).toBeVisible();
  expect(pos1).not.toBe(pos2);
});
