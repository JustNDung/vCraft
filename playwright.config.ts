import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 180000,
  expect: { timeout: 15000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.APP_URL || "http://localhost:3017",
    channel: "chrome",
    headless: true,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer:
    process.env.VCRAFT_TEST_SERVER_MANAGED === "true"
      ? undefined
      : {
          command:
            "node node_modules/next/dist/bin/next dev -p " +
            (process.env.VCRAFT_TEST_PORT || "3017") +
            " -H 127.0.0.1",
          url: process.env.APP_URL || "http://localhost:3017",
          reuseExistingServer: false,
          timeout: 120000,
        },
});
