// A trial: scenarios in plain language, in tests/situations. npm run situations
// It borrows everything else from the main config, and has its own so that nothing about the main tests changes.
import { defineConfig } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";
import main from "./playwright.config.mjs";

export default defineConfig({
  ...main,
  testDir: defineBddConfig({ featuresRoot: "tests/situations" }),
  testMatch: undefined,
  projects: main.projects.filter((p) => ["phone", "iphone"].includes(p.name)).map(({ testMatch, grepInvert, ...p }) => p),
});
