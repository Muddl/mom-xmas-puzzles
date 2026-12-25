import { Then, test, expect } from "./setup.mjs";
import { step, OURS, PAGES, nameOf } from "../../helpers.mjs";
import { settled } from "./tools.mjs";

Then("every game asks for several files at a time", async ({ page, kept }) => {
  kept.most = 0;
  kept.now = 0;
  await page.route("**/*.js", async (route) => {
    kept.most = Math.max(kept.most, ++kept.now);
    await new Promise((go) => setTimeout(go, 150));
    kept.now--;
    await route.continue();
  });
  for (const address of PAGES) await step(page, nameOf(address), async () => {
    kept.most = 0;
    await page.goto(address);
    await expect(page.locator(OURS[address]).first()).toBeVisible();
    expect(kept.most).toBeGreaterThan(3); // one after another, it would be 1
  });
});

Then("the styles of Sudoku don't arrive", async ({ page }) => {
  await page.route("**/sudoku.css", (route) => route.abort());
});

Then("the page says that part of it didn't load, and then the signal is back", async ({ page }) => {
  await expect(page.getByRole("alert")).toContainText("Part of this page didn’t load.");
  await page.unroute("**/sudoku.css");
});

Then("the board is there, and the message is gone", async ({ page }) => {
  await expect(page.locator("#board button")).toHaveCount(81);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

Then("a script the games share doesn't arrive", async ({ page, kept }) => {
  kept.lost = true;
  await page.route("**/play.js", (route) => kept.lost ? route.abort() : route.continue());
});

Then("the page says that part of it didn't load, and then the script can be had", async ({ page, kept }) => {
  await expect(page.getByRole("alert")).toContainText("Part of this page didn’t load.");
  kept.lost = false;
});

Then("the whole board is there, and the message is gone", async ({ page }) => {
  await expect(page.locator("#board button")).toHaveCount(81);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

Then("every game lays itself out right when its styles are a second late", async ({ page, kept }) => {
  kept.size = async () => { await settled(page); return page.locator(".card:visible").first().evaluate((card) => card.offsetWidth); };
  kept.usual = await kept.size();
  for (const file of ["styles.css", "cards.css"]) await step(page, file, async () => {
    await page.route("**/" + file, async (route) => { await new Promise((done) => setTimeout(done, 1000)); await route.continue(); });
    await page.reload();
    expect(await kept.size()).toBe(kept.usual);
    await page.unroute("**/" + file);
  });
});

Then("on every page, a plain script after the styles makes the others wait for them", async ({ page }) => {
  for (const address of PAGES) {
    await page.goto(address);
    expect(await page.evaluate(() => {
      const head = [...document.head.querySelectorAll('link[rel="stylesheet"], script')], last = head.pop();
      return last.src.endsWith("dark.js") && !last.defer && !last.async && head.every((n) => n.tagName === "LINK");
    }), address).toBe(true);
  }
});

Then("the browser lets a test reach its saved copies", async ({ browserName }) => {
  test.skip(browserName === "webkit", "Playwright can't reach inside WebKit's service worker");
});

Then("the first page still opens, from the saved copy", async ({ page, context, kept }) => {
  test.skip(!(await page.evaluate(() => isSecureContext)), "Offline use needs HTTPS, which isn't on for this address yet");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  kept.worker = context.serviceWorkers()[0];
  await kept.worker.evaluate(() => { self.quick = self.fetch; self.fetch = (...what) => new Promise((go) => setTimeout(go, 6000)).then(() => self.quick(...what)); });
  kept.opens = async (address, shows) => { const start = Date.now(); await page.goto(address); await expect(page.locator(shows).first()).toBeVisible(); return Date.now() - start; };
  expect(await kept.opens("./crossword.html", "#grid button")).toBeLessThan(6000);
});

Then("the next pages don't wait at all", async ({ kept }) => {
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
  await expect(async () => {
    await page.goto("./quilt.html");
    await expect(page.locator("h1")).toHaveText("Newer Quilt", { timeout: 500 });
  }).toPass();
});
