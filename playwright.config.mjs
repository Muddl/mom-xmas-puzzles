import { defineConfig, devices } from "@playwright/test";

// SITE=https://puzzles.wkaiser.com npm test   checks the live site.
// Without SITE, the tests serve this folder themselves.
const site = process.env.SITE;
const recording = !!process.env.EVIDENCE;
const { defaultBrowserType, ...iPhone } = devices["iPhone 15"];

export default defineConfig({
  testDir: "tests",
  timeout: recording ? 120000 : 60000, // FreeCell plays a whole game
  fullyParallel: true,
  reporter: recording ? [["list"], ["json", { outputFile: "test-results/results.json" }]] : "list",
  use: {
    ...iPhone,
    baseURL: site ? site.replace(/\/*$/, "/") : "http://localhost:4173/",
    timezoneId: "America/New_York",
    serviceWorkers: "block", // only the offline test needs it
    video: recording ? { mode: "on", size: iPhone.viewport } : "off",
    launchOptions: process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {},
  },
  webServer: site ? undefined : {
    command: "python3 -m http.server 4173",
    stderr: "ignore",
    port: 4173,
    reuseExistingServer: true,
  },
});
