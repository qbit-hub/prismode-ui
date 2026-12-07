import { defineConfig, devices } from "@playwright/test";
const engine =
  process.env.PLAYWRIGHT_ENGINE === "firefox"
    ? "firefox"
    : process.env.PLAYWRIGHT_ENGINE === "webkit"
      ? "webkit"
      : "chromium";

export default defineConfig({
  testDir: "./e2e",
  testIgnore: "**/pages.spec.ts",
  globalSetup: "./e2e/site-setup.ts",
  outputDir: "test-results/e2e",
  metadata: { packageFixtures: true },
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4178/prismode-ui/",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: engine,
      use: {
        ...devices[
          engine === "firefox"
            ? "Desktop Firefox"
            : engine === "webkit"
              ? "Desktop Safari"
              : "Desktop Chrome"
        ],
        ...(engine === "chromium" && process.env.PLAYWRIGHT_CHANNEL
          ? { channel: process.env.PLAYWRIGHT_CHANNEL }
          : {}),
      },
    },
  ],
});
