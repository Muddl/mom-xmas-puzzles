// The same game open twice, such as in two tabs.
import { Given, When, Then, expect } from "./setup.mjs";

// The tests' browser never hides a page, so this says it has been, and dispatches what a phone would.
const hide = (tab, hidden) => tab.evaluate((h) => { Object.defineProperty(document, "hidden", { value: h, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }, hidden);
const filled = (tab) => tab.locator("#grid b:not(:empty)"), hint = (tab) => tab.getByRole("button", { name: "Give me a hint" }).click();

Given("they have Little Crossword open twice", async ({ page, context, kept }) => {
  kept.other = await context.newPage();
  await kept.other.clock.setFixedTime(new Date(await page.evaluate(() => Date.now())));
  for (const tab of [page, kept.other]) await tab.goto("crossword.html");
});
Given("they get further in the second copy, with the first out of sight", async ({ page, kept }) => {
  await hide(page, true);
  for (let i = 0; i < 4; i++) await hint(kept.other);
  kept.had = await filled(kept.other).count();
  expect(kept.had).toBeGreaterThan(1);
});
When("they go back to the first copy", async ({ page, kept }) => {
  await hide(kept.other, true);
  await hide(page, false);
});
Then("it shows what was done in the second, and they can carry on", async ({ page, kept }) => {
  await expect(filled(page)).toHaveCount(kept.had);
  await hint(page);
  await expect.poll(() => filled(page).count()).toBeGreaterThan(kept.had);
});
Then("it stays as it is when nothing else changed", async ({ page }) => {
  await page.evaluate(() => { window.same = true; });
  await hide(page, true);
  await hide(page, false);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.same)).toBe(true);
});
Then("a page Safari kept in memory catches up too, on swiping back to it", async ({ page, kept }) => {
  const now = await filled(page).count();
  await page.evaluate(() => { dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })); });
  await kept.other.reload();
  await hint(kept.other);
  await page.evaluate(() => { dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })); });
  await expect.poll(() => filled(page).count()).toBeGreaterThan(now);
});
