import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  // The tests share one database.
  workers: 1,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:8080",
    channel: "chrome",
    viewport: { width: 1400, height: 1000 },
    actionTimeout: 10_000,
  },
});
