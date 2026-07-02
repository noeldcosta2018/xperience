import { test, expect, type Page } from "@playwright/test";

async function login(page: Page) {
  await page.goto("/login");
  await page.fill('input[name="email"]', "super@qf.test");
  await page.fill('input[name="password"]', "Passw0rd!");
  await page.click('button[type="submit"]');
  await expect(page.getByTestId("user-email")).toContainText("super@qf.test");
}

test("AI matching: ranked suggestions with rationale, human confirms into a mapping", async ({
  page,
}) => {
  const stamp = String(Date.now());
  const token = `zzq${stamp}`; // a distinctive keyword shared by bio + criteria
  const personName = `Match Cand ${stamp}`;

  await login(page);

  // Candidate whose bio carries the distinctive keyword.
  await page.goto("/people/new");
  await page.fill('input[name="fullName"]', personName);
  await page.fill("#person-bio", `${token} specialist`);
  await page.getByRole("button", { name: "Create person" }).click();
  await page.waitForURL(/\/people\/[0-9a-f-]+$/);

  // Position whose criteria carries the same keyword.
  await page.goto("/positions/new");
  await page.fill('input[name="title"]', "AI Seat");
  await page.fill("#position-criteria", token);
  await page.getByRole("button", { name: "Register position" }).click();
  await page.waitForURL(/\/positions\/[0-9a-f-]+$/);

  // Get ranked suggestions, each with a rationale.
  await page.getByTestId("suggest").click();
  const suggestion = page.getByTestId("suggestion").filter({ hasText: personName });
  await expect(suggestion).toBeVisible();
  await expect(suggestion).toContainText("shared:"); // rationale
  await expect(suggestion).toContainText("score");

  // Human confirms → it becomes a real mapping on the board.
  await suggestion.getByTestId("confirm-suggestion").click();
  await expect(page.getByTestId("candidate-card").filter({ hasText: personName })).toBeVisible();
});
