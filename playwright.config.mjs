import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

// SITE=https://puzzles.wkaiser.com npm test   checks the live site.
// Without SITE, the tests serve this folder themselves.
const site = process.env.SITE;
const recording = !!process.env.EVIDENCE;
const device = (name) => { const { defaultBrowserType, ...rest } = devices[name]; return rest; };
const iPhone = device("iPhone 15"), upright = device("Galaxy Tab S9"), sideways = device("Galaxy Tab S9 landscape");
const launchOptions = process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {};

export default defineConfig({
  testDir: defineBddConfig({ featuresRoot: "tests/features" }), // bddgen turns the scenarios into tests, in .features-gen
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
    // Screen readers, keyboards, colors and tap sizes, on every page and in every look: npm run accessibility
    { name: "accessibility", timeout: 240000, grep: /@accessibility/, use: { launchOptions } },
    { name: "phone", use: { launchOptions }, grepInvert: /@accessibility/ },
    // The engine inside Safari, and so inside every iPhone browser. On GitHub's machines it sometimes
    // stops for a few seconds, and a whole game of Solitaire takes it up to a minute, so it gets more time.
    { name: "iphone", timeout: 120000, expect: { timeout: 15000 }, use: { browserName: "webkit" }, grepInvert: /@android|@accessibility/ },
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
