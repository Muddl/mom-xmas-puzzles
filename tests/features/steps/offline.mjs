import { Given, Then, test, expect } from "./setup.mjs";
import { LETTER, step, serveFolder, OURS, nameOf } from "../../helpers.mjs";
import { button, today, names, anotherPicture } from "./tools.mjs";

Then("the browser lets a test look inside its storage", async ({ browserName }) => {
  test.skip(browserName === "webkit", "Playwright can't reach inside WebKit's service worker");
});

Then("the phone is full, and the crossword was never saved", async ({ page, context }) => {
  test.skip(!(await page.evaluate(() => isSecureContext)), "Offline use needs HTTPS, which isn't on for this address yet");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  // Nothing new can be saved, and the crossword was never saved.
  await page.evaluate(async () => {
        const cache = await caches.open("mom-puzzles");
        for (const file of ["crossword.html", "crossword.css", "crossword.js", "crossword-words.js"]) await cache.delete(file);
      });
  await context.serviceWorkers()[0].evaluate(() => { Cache.prototype.put = () => Promise.reject(new DOMException("Full", "QuotaExceededError")); });
});

Then("a new puzzle still opens from the internet", async ({ page }) => {
  await expect(page.locator("#clue")).toHaveText(/^1 Across.+/);
});

Then("the saved copies can't be reached at all", async ({ context }) => {
  await context.serviceWorkers()[0].evaluate(() => { caches.open = () => Promise.reject(new Error("Storage is broken")); });
});

Then("everything still opens from the internet", async ({ page }) => {
  await expect(page.locator("#garden button")).toHaveCount(64);
});

Then("the home page has been opened once, and then the signal goes", async ({ browserName, context, page, kept }) => {
  // Playwright's WebKit can't open a page while it plays at being offline, so there a small server of our own goes away instead.
  kept.own = browserName === "webkit" && await serveFolder();
  test.skip(browserName === "webkit" && !!process.env.SITE, "Needs a server that can be switched off");
  if (kept.own) await context.unrouteAll();
  kept.go = (address) => page.goto(kept.own ? kept.own.address + address : "./" + address);
  await kept.go("");
  test.skip(!(await page.evaluate(() => isSecureContext)), "Offline use needs HTTPS, which isn't on for this address yet");
  await page.evaluate(() => navigator.serviceWorker.ready);
  kept.three = await names(page);
  await (kept.own ? kept.own.stop() : context.setOffline(true));
});

Then("the app still opens and shows today's three", async ({ page, kept }) => {
  await expect(today(page)).toHaveText(kept.three);
});

Then("the word search works offline too", async ({ page, kept }) => {
  await kept.go("word-search.html");
  await expect(page.locator("#letters button")).toHaveCount(64);
});

Then("a puzzle someone made works offline too", async ({ page, kept }) => {
  await kept.go(LETTER);
  await button(page, "Open it").click();
  await expect(page.locator("#letters button")).toHaveCount(64);
});

Then("every one of our games works offline", async ({ page, kept }) => {
  for (const [address, shows] of Object.entries(OURS)) await step(page, `So does ${nameOf(address)}`, async () => {
    await kept.go(address);
    await expect(page.locator(shows).first()).toBeVisible();
  });
});

Then("every jigsaw picture works offline", async ({ page, kept }) => {
  await kept.go("jigsaw.html");
  for (let i = 0; i < 13; i++) {
    await expect(page.locator(".piece")).toHaveCount(24);
    const now = await page.locator("#guide").getAttribute("src");
    await anotherPicture(page);
    await expect(page.locator("#guide")).not.toHaveAttribute("src", now);
  }
});

Given("the app is saved for later, and the signal is very weak", async ({ page, context, browserName, kept }) => {
  test.skip(browserName === "webkit", "Playwright can't reach inside WebKit's service worker");
  await page.goto("./");
  test.skip(!(await page.evaluate(() => isSecureContext)), "Offline use needs HTTPS, which isn't on for this address yet");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  kept.worker = context.serviceWorkers()[0];
  await kept.worker.evaluate(() => { self.quick = self.fetch; self.fetch = (...what) => new Promise((go) => setTimeout(go, 6000)).then(() => self.quick(...what)); });
  kept.opens = async (address, shows) => { const start = Date.now(); await page.goto(address); await expect(page.locator(shows).first()).toBeVisible(); return Date.now() - start; };
});

Then("the first page still opens, from the saved copy", async ({ page, kept }) => {
  expect(await kept.opens("./crossword.html", "#grid button")).toBeLessThan(6000);
});

Then("the next pages don't wait at all", async ({ page, kept }) => {
  expect(await kept.opens("./quilt.html", "#board button")).toBeLessThan(1400);
  expect(await kept.opens("./trivia.html", "#board button")).toBeLessThan(1400);
});

Then("a page whose files each take a second doesn't wait for them all", async ({ page, kept }) => {
  await kept.worker.evaluate(() => { self.fetch = self.quick; });
  await page.goto("./sudoku.html"); // a good signal, for now
  await page.waitForTimeout(500);
  await kept.worker.evaluate(() => { self.fetch = (...what) => new Promise((go) => setTimeout(go, 1000)).then(() => self.quick(...what)); });
  expect(await kept.opens("./mystery.html", "#board button")).toBeLessThan(3000);
});

Then("with a good signal again, a change shows once more", async ({ page, kept }) => {
  await kept.worker.evaluate(() => { self.fetch = self.quick; });
  await page.waitForTimeout(1500); // the slow ones still on their way
  await page.goto("./quilt.html"); // finds the signal is back
  await page.waitForTimeout(500);
  await kept.worker.evaluate(() => { self.fetch = async (...what) => { const page = await self.quick(...what); return String(what[0]).includes("quilt.html") ? new Response((await page.text()).replace("<h1>Word Quilt", "<h1>Newer Quilt"), { headers: page.headers }) : page; }; });
  await page.goto("./quilt.html");
  await expect(page.locator("h1")).toHaveText("Newer Quilt");
});
