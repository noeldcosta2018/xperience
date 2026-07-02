import { test, expect } from "@playwright/test";

// End-to-end proof of the Phase 1 foundation:
// - middleware resolves the (dev-default) slug to the WISE entity on the login page
// - logging in sets the right entity + role in the session
// - the login mutation wrote an AuditLog row (count > 0)
test("login sets entity + role in session and records an audit event", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByTestId("entity-name")).toHaveText("WISE");

  await page.fill('input[name="email"]', "admin.wise@qf.test");
  await page.fill('input[name="password"]', "Passw0rd!");
  await page.click('button[type="submit"]');

  await expect(page.getByTestId("user-email")).toContainText("admin.wise@qf.test");
  await expect(page.getByTestId("user-entity")).toContainText("WISE");
  await expect(page.getByTestId("user-role")).toContainText("ENTITY_ADMIN");

  const auditText = await page.getByTestId("audit-count").textContent();
  const count = Number(auditText?.replace(/\D/g, ""));
  expect(count).toBeGreaterThan(0);
});

test("bad credentials are rejected", async ({ page }) => {
  await page.goto("/login");
  await page.fill('input[name="email"]', "admin.wise@qf.test");
  await page.fill('input[name="password"]', "wrong-password");
  await page.click('button[type="submit"]');
  await expect(page.getByTestId("login-error")).toBeVisible();
});
