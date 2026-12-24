// The same tests in plain language, in tests/features. npm run situations
// It borrows everything else from the main config, which still runs app.spec.mjs until these take over.
import { defineConfig } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";
import main from "./playwright.config.mjs";

export default defineConfig({
  ...main,
  testDir: defineBddConfig({ featuresRoot: "tests/features" }),
  testMatch: undefined, // the main config names its own file
  // The accessibility scenarios go through every page, so they get longer, and only run in their own project.
  projects: main.projects.map(({ testMatch, ...p }) => p.name === "accessibility" ? { ...p, timeout: 240000, grep: /@accessibility/ }
    : { ...p, grepInvert: [/@accessibility/, p.grepInvert || []].flat() }),
});
