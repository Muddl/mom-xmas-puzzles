import { defineConfig, devices } from "@playwright/test";

// SITE=https://puzzles.wkaiser.com npm test   checks the live site.
// Without SITE, the tests serve this folder themselves.
const site = process.env.SITE;
const recording = !!process.env.EVIDENCE;
const device = (name) => { const { defaultBrowserType, ...rest } = devices[name]; return rest; };
const iPhone = device("iPhone 15"), upright = device("Galaxy Tab S9"), sideways = device("Galaxy Tab S9 landscape");
const launchOptions = process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {};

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
  },
  projects: [
    { name: "phone", use: { launchOptions } },
    // The engine inside Safari, and so inside every iPhone browser. It takes about twice as long over a whole game of Solitaire.
    { name: "iphone", timeout: 120000, use: { browserName: "webkit" }, grepInvert: /@android/ },
    // Chromium again, since that is the engine inside Chrome on Android.
    { name: "android", use: { ...upright, launchOptions }, grep: /@tablet/ },
    { name: "android-sideways", use: { ...sideways, launchOptions }, grep: /@tablet/ },
  ],
  webServer: site ? undefined : {
    command: "python3 tests/server.py 4173",
    stderr: "ignore",
    port: 4173,
    reuseExistingServer: true,
  },
});
