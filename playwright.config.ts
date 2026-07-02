import { defineConfig, devices } from "@playwright/test";

// E2E + screenshot checks. Runs separately from `npm run verify`
// via `npm run test:e2e`. Boots the dev server automatically.
export default defineConfig({
  testDir: "./e2e",
  timeout: 45_000,
  // Serial: the tests share one dev server + DB; parallel cold-compile under
  // load caused flaky first-navigation timeouts.
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    timeout: 120_000,
    reuseExistingServer: !process.env.CI,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
