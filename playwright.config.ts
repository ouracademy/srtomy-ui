import { defineConfig, devices } from "@playwright/test";
import { AGENT_URL, APP_ORIGIN, E2E_PORT } from "./tests/e2e-env";

// Stub of srtomy-api for the requests the Next server makes (tests/stub-api.mjs).
const E2E_API_PORT = process.env.E2E_API_PORT ?? "8089";

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: "./tests",
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry once on CI; a retry on a timeout costs time, so keep it low. */
  retries: process.env.CI ? 1 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: process.env.CI ? [["list"], ["html"]] : "html",
  /* Fail a single assertion or click in 10s instead of waiting for the whole test. */
  expect: { timeout: 10 * 1000 },
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    baseURL: APP_ORIGIN,

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: "on-first-retry",
    /* The `capturas` job of CI (scripts/evidence.mts) keeps the screen as each test ends. Only
       the visible part: a full-page picture draws the fixed menu and bar in the middle. */
    screenshot: process.env.CAPTURAS ? "on" : "off",
    /* Fail a click or fill that is blocked (e.g. by an overlay) in 10s. */
    actionTimeout: 10 * 1000,
  },

  /* Configure projects for major browsers */
  timeout: 30 * 1000,
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },

    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"] },
    },

    {
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
    },
  ],

  /* Run your local dev server before starting the tests */
  webServer: [
    {
      // The srtomy-api of the calls the Next server makes (the landing's plans).
      command: `node tests/stub-api.mjs`,
      url: `http://localhost:${E2E_API_PORT}/health`,
      reuseExistingServer: !process.env.CI,
      env: { E2E_API_PORT },
    },
    {
      command: `pnpm dev --port ${E2E_PORT}`,
      url: APP_ORIGIN,
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
      // Auth0 values are fixed on purpose: tests/fixtures.ts intercepts requests
      // to test.auth0.local, so they must not come from secrets.
      env: {
        NEXT_PUBLIC_AUTH0_DOMAIN: "test.auth0.local",
        NEXT_PUBLIC_AUTH0_CLIENT_ID: "e2e-client",
        NEXT_PUBLIC_API_URL: "http://localhost:8080",
        SERVER_API_URL: `http://localhost:${E2E_API_PORT}`,
        NEXT_PUBLIC_AGENT_URL: AGENT_URL,
        // Playwright cannot intercept calls the Next server makes, so PostHog is
        // never called and every flag is off. A spec that needs a flag on sets
        // FLAGS_FIXED_VALUES here, e.g. '{"release_<feature>":true}'.
        // release_plans_and_payments: tests/billing.spec.ts.
        // release_single_location: tests/single-location.spec.ts.
        // release_notifications: tests/notifications.spec.ts.
        FLAGS_FIXED_VALUES:
          '{"release_plans_and_payments":true,"release_single_location":true,"release_notifications":true}',
      },
    },
  ],
});
