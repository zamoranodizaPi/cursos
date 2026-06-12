const { defineConfig, devices } = require("@playwright/test");

const baseURL = process.env.TRAINING_HUB_WEB_URL || "http://localhost:8090";
const browserName = process.env.TRAINING_HUB_QA_BROWSER || "chromium";
const channel = process.env.TRAINING_HUB_QA_BROWSER_CHANNEL || "msedge";

module.exports = defineConfig({
  testDir: "./visual",
  timeout: 60_000,
  expect: {
    timeout: 8_000
  },
  retries: 0,
  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report", open: "never" }]
  ],
  outputDir: "test-results",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
    actionTimeout: 12_000,
    navigationTimeout: 25_000
  },
  projects: [
    {
      name: "desktop-1366",
      use: {
        ...devices["Desktop Chrome"],
        browserName,
        channel,
        viewport: { width: 1366, height: 768 }
      }
    },
    {
      name: "desktop-1920",
      use: {
        ...devices["Desktop Chrome"],
        browserName,
        channel,
        viewport: { width: 1920, height: 1080 }
      }
    },
    {
      name: "compact-1280",
      use: {
        ...devices["Desktop Chrome"],
        browserName,
        channel,
        viewport: { width: 1280, height: 800 }
      }
    }
  ]
});
