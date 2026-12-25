import { Then, expect } from "./setup.mjs";
import { step, OURS } from "../../helpers.mjs";
import { sheet, today, tile } from "./tools.mjs";

const heading = (page, name) => sheet(page).getByRole("heading", { name });
const press = (page, name) => sheet(page).getByRole("button", { name, exact: true }).click();
const nameBox = (page) => sheet(page).getByLabel("What should we call you?");
const greeting = (page) => page.getByRole("heading", { level: 1, includeHidden: true });

Then("the home page works with an older list of puzzles, that doesn't say which are warm-ups", async ({ page, kept }) => {
  kept.errors = [];
  page.on("pageerror", (e) => kept.errors.push(e.message));
  await page.route("**/puzzles.js", async (route) => { const r = await route.fetch(); await route.fulfill({ response: r, body: (await r.text()).replace(/when: "[a-z-]+",/g, "") }); });
  await page.goto("./");
  await expect(today(page)).toHaveCount(3);
  await page.unroute("**/puzzles.js");
});

Then("it works in an older page, without the places for the new parts", async ({ page }) => {
  await page.route("**/", async (route) => {
    const r = await route.fetch();
    await route.fulfill({ response: r, body: (await r.text()).replace(/<div id="shelf"[^>]*><\/div>/, "").replace(/<button id="garden"[^>]*><\/button>/, "").replace('<div id="tiles"', '<button id="garden" class="garden" type="button" hidden></button><div id="tiles"')
      .replace('<div id="pick" hidden></div>', "").replace('<section class="pick">', '<a id="pick" class="tile pick-tile" hidden></a><section class="pick">') });
  });
  await page.route("**/pick.js", (route) => route.fulfill({ contentType: "text/javascript", body: 'window.PICKS = [{ from: "2020-01-01", days: 9999, game: "Trivia" }]' }));
  await page.evaluate(() => localStorage.setItem("garden", '{"20800":1}'));
  await page.goto("./");
  await expect(today(page)).toHaveCount(3);
  const garden = await page.locator("#garden").boundingBox(), three = await page.locator("#today").boundingBox();
  expect(garden.y).toBeGreaterThan(three.y + three.height);
  await expect(page.locator("#pick").getByRole("button")).toContainText("Trivia");
  await expect(page.locator(".icon").first()).toBeVisible();
  await page.unroute("**/");
});

Then("it works with an older garden", async ({ page, kept }) => {
  await page.route("**/garden.js", async (route) => { const r = await route.fetch(); await route.fulfill({ response: r, body: (await r.text()).replace("fillMeadow: fillMeadow,", "") }); });
  await page.goto("./");
  await expect(today(page)).toHaveCount(3);
  expect(kept.errors).toEqual([]);
});

Then("the styles and the page are from before the update", async ({ page }) => {
  // Right after a release, a phone can briefly mix new files with ones it saved earlier.
  await page.route("**/look.js", (route) => route.fulfill({ contentType: "text/javascript", body:
        'window.monthDay = () => "02-02"; window.isChristmasSeason = window.dressPage = () => false;' }));
  await page.route((url) => url.pathname === "/", async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/<div id="drift".*/, "").replace(/<button id="options".*/, "");
    await route.fulfill({ response, body });
  });
});

Then("the welcome still works and still closes", async ({ page }) => {
  await nameBox(page).fill("Amy");
  await press(page, "Continue");
  await press(page, "Let’s play");
  await expect(sheet(page)).toBeHidden();
  await page.reload();
  await expect(greeting(page)).toHaveText(/, Amy/);
});

Then("they have used the app since before the welcome", async ({ page, kept }) => {
  kept.before = { installShown: "true", favorites: '["FreeCell"]', cardsTest: '{"deal":7}',
  added: '[{"name":"My find","url":"https://example.com/","picture":"🧩","time":"example.com","about":"Added by you."}]' };
  await page.evaluate((all) => { localStorage.clear(); Object.entries(all).forEach(([k, v]) => localStorage.setItem(k, v)); }, kept.before);
});

Then("the welcome shows once, even for someone who had the app before", async ({ page }) => {
  await expect(heading(page, "Welcome")).toBeVisible();
  await nameBox(page).fill("Amy");
  await press(page, "Continue");
  await press(page, "Let’s play");
  await expect(sheet(page)).toBeHidden();
});

Then("favorites and everything else saved are still there", async ({ page, kept }) => {
  expect(await page.evaluate(() => ({ ...localStorage }))).toMatchObject(kept.before);
  await tile(page, "Your favorites").click();
  await expect(sheet(page).getByRole("listitem").filter({ hasText: "FreeCell" })).toBeVisible();
});

Then("games still open beside files from before the update", async ({ page }) => {
  await page.route("**/*.html*", async (route) => { // a page saved before daily.js existed, with newer scripts
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replace(/<script src="daily.js".*/, "").replace(/<p id="day".*/, "") });
  });
  for (const [address, thing] of [["word-search.html", "#letters button"], ["jigsaw.html", ".piece"], ["cards.html?game=freecell", ".card:visible"]])
  await step(page, `${address.split(".")[0]} still opens`, async () => {
    await page.goto(address);
    await expect(page.locator(thing).first()).toBeVisible();
  });
});

Then("they are about to check every page", async ({ page, kept }) => {
  kept.keys = ["three", "favorites", "added", "finished", "garden", "cards-solitaire", "cards-solitaire-three", "cards-freecell", "cards-peaks", "cards-scorpion", "jigsaw", "wordSearch", "flowers", "pictures", "tiles", "crossword", "trivia", "trivia-christmas", "quilt", "wreath", "saying", "places", "sudoku-gentle", "sudoku-medium", "sudoku-hard", "sudoku-level", "mystery", "untangle", "calendar", "pairs", "seek", "decorate", "decorate-house"];
  kept.pages = { "": "#today a", ...OURS };
  kept.errors = [];
  page.on("pageerror", (e) => kept.errors.push(e.message));
});

Then("whatever is damaged, every page still opens", async ({ page, kept }) => {
  kept.day = await page.evaluate(() => { const now = new Date(); return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000; });
  for (const damaged of ["{cut off", "null", "[]", "7", "{}", JSON.stringify({ day: kept.day })]) {
    await step(page, `Everything opens with "${damaged}" saved`, async () => {
      for (const [address, shows] of Object.entries(kept.pages)) {
        await page.evaluate(([keys, damaged]) => keys.forEach((k) => localStorage.setItem(k, damaged)), [kept.keys, damaged]);
        await page.goto("./" + address);
        await expect(page.locator(shows).first()).toBeVisible();
      }
      expect(kept.errors).toEqual([]);
    });
  }
});
