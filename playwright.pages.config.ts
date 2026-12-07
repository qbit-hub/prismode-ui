import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "pages.spec.ts",
  globalSetup: "./e2e/site-setup.ts",
  outputDir: "test-results/pages",
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4180/prismode-ui/",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "pages-chromium",
      use: {
        ...devices["Desktop Chrome"],
        ...(process.env.PLAYWRIGHT_CHANNEL
          ? { channel: process.env.PLAYWRIGHT_CHANNEL }
          : {}),
      },
    },
  ],
});
