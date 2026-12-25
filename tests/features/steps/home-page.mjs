import { Then, expect } from "./setup.mjs";
import { step, follow, PAGES } from "../../helpers.mjs";
import { done, sheet, button, one, today, at, names, tile } from "./tools.mjs";

Then("it says good morning at 9 AM", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Good\smorning, Amy/);
});

Then("it says good evening at 8 PM", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Good\sevening, Amy/);
});

Then("it says Merry Christmas on Christmas Eve", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Merry\sChristmas, Amy/);
});

Then("it has the Christmas decorations", async ({ page }) => {
  await expect(page.locator(".arch .festive")).toBeVisible();
  await expect(page.locator(".arch .everyday")).toBeHidden();
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "icons/tab-christmas.png");
  await page.locator(".village").scrollIntoViewIfNeeded();
  await expect(page.locator(".village")).toBeVisible();
});

Then("it has a menu of Christmas puzzles", async ({ page }) => {
  await expect(tile(page, "Christmas")).toBeVisible();
});

Then("they go back to the top", async ({ page }) => {
  await page.evaluate(() => scrollTo(0, 0));
});

Then("the everyday look is back by February", async ({ page }) => {
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "icons/tab-everyday.png");
  await expect(page.locator(".arch .everyday")).toBeVisible();
  await expect(page.locator(".arch .festive")).toBeHidden();
  await expect(tile(page, "Christmas")).toHaveCount(0);
});

Then("there's a warm-up, a thinker and a wind-down", async ({ page, kept }) => {
  kept.first = await names(page);
  await expect(page.locator("#today .meta")).toHaveText([/^A warm-up, \d+\smin$/, /^A thinker, \d+\smin$/, /^A wind-down, \d+\smin$/]);
});

Then("they stay the same all day", async ({ page, kept }) => {
  await at(page, "2027-01-05T21:00:00-05:00");
  await page.reload();
  await expect(today(page)).toHaveText(kept.first);
});

Then("they're all new the next day", async ({ page, kept }) => {
  await at(page, "2027-01-06T09:00:00-05:00");
  await page.reload();
  await expect(today(page)).toHaveCount(3);
  expect((await names(page)).filter((name) => kept.first.includes(name))).toEqual([]);
});

Then("each special day has its own puzzle at the top", async ({ page, kept }) => {
  kept.days = Object.entries(await page.evaluate(() => window.APP.specialDays || {}));
  for (const [day, name] of kept.days) {
    await at(page, `2026-${day}T10:00:00-05:00`);
    await page.reload();
    await step(page, `${day} has ${name}`, () => expect(one(page, day === "01-01" ? "Clock Hunt" : name)).toHaveCount(1)); // Hide and Seek, by its name for the day
  }
});

Then("each of our games is there once, under its kind, and no other website is", async ({ page, kept }) => {
  kept.shelf = page.locator("#shelf");
  kept.icon = (name) => kept.shelf.getByRole("link", { name, exact: true });
  const wanted = await page.evaluate(() => window.APP.puzzles.filter((p) => !p.christmas && !/^http/.test(p.url)).map((p) => p.url).sort());
  expect((await kept.shelf.getByRole("link").evaluateAll((all) => all.map((a) => a.getAttribute("href").replace("./", "")))).sort()).toEqual(wanted);
});

Then("one tap opens a game", async ({ page, kept }) => {
  await follow(page, kept.icon("Trivia"));
  await expect(page.locator("h1")).toHaveText("Trivia");
});

Then("one that's finished today has a check mark, for the eye and the ear", async ({ page, kept }) => {
  await page.evaluate(() => window.daily.finish("trivia.html"));
  await page.goto("./");
  const trivia = kept.shelf.getByRole("link", { name: "Trivia finished today" });
  await expect(trivia.locator(".picture svg").last()).toBeVisible();
  await expect(kept.shelf.locator(".got")).toHaveCount(1);
});

Then("the check mark is gone the next day", async ({ page, kept }) => {
  await at(page, "2027-02-03T10:00:00-05:00");
  await page.reload();
  await expect(kept.shelf.locator(".icon").first()).toBeVisible();
  await expect(kept.shelf.locator(".got")).toHaveCount(0);
});

Then("the games on other websites are together in a menu of their own", async ({ page }) => {
  await tile(page, "Other websites").click();
  const count = await page.evaluate(() => window.APP.puzzles.filter((p) => !p.christmas && /^http/.test(p.url)).length);
  await expect(sheet(page).locator(".site")).toHaveCount(count);
});

Then("there are three each day for three weeks", async ({ page, kept }) => {
  kept.daily = await page.evaluate(() => window.APP.puzzles.filter((p) => p.daily !== false && !p.christmas && !p.url.startsWith("http")).map((p) => p.name));
  kept.days = [];
  for (let day = 1; day <= 21; day++) {
    await at(page, Date.UTC(2027, 3, day, 17));
    await page.reload();
    await expect(today(page)).toHaveCount(3);
    kept.days.push(await names(page));
  }
});

Then("every daily puzzle of ours gets its turn, and no other website does", async ({ kept }) => {
  await expect([...new Set(kept.days.flat())].sort()).toEqual(kept.daily.sort());
});

Then("none of them comes two days running", async ({ kept }) => {
  await expect(kept.days.filter((three, i) => i && three.some((name) => kept.days[i - 1].includes(name)))).toEqual([]);
});

Then("the same three never meet twice", async ({ kept }) => {
  await expect(new Set(kept.days.map(String)).size).toBe(kept.days.length);
});

Then("today's three and the puzzles sit side by side", async ({ page }) => {
  const left = await page.locator(".today").boundingBox(), right = await page.locator(".pick").boundingBox();
  expect(right.x).toBeGreaterThan(left.x + left.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

Then("today's three stay in view while the list goes by", async ({ page }) => {
  await page.evaluate(() => scrollTo(0, 400));
  await expect(page.locator("#today .one").first()).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => scrollTo(0, 0));
});

Then("menus open in the middle of the screen", async ({ page }) => {
  await tile(page, "Words").click();
  await page.waitForTimeout(450);
  const box = await sheet(page).boundingBox();
  expect(Math.abs(box.x + box.width / 2 - 640)).toBeLessThan(10);
  expect(box.y).toBeGreaterThan(20);
  expect(box.y + box.height).toBeLessThan(780);
});

Then("the Escape key closes them", async ({ page }) => {
  await page.keyboard.press("Escape");
  await expect(sheet(page)).toBeHidden();
});

Then("the same games are in sight after playing one", async ({ page, kept }) => {
  await page.evaluate(() => document.fonts.ready.then(() => {})); // the page gets shorter as its own letters arrive, which moves everything below
  kept.link = page.locator('a[href*="sudoku.html"]').last();
  await kept.link.scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollBy(0, 150));
  kept.place = () => page.evaluate(() => Math.round(scrollY));
  // Where the game is on the screen, not how far down the page. Our letters are shorter than the ones shown until they arrive,
  // so the page above gets shorter, and the browser changes the number to keep the same games in sight.
  kept.seen = () => page.locator('a[href*="sudoku.html"]').last().evaluate((a) => Math.round(a.getBoundingClientRect().top));
  expect(await kept.place()).toBeGreaterThan(100);
  kept.before = await kept.seen();
  await follow(page, kept.link);
  await follow(page, page.getByRole("link", { name: "All puzzles" }));
  await expect.poll(async () => Math.abs(await kept.seen() - kept.before)).toBeLessThan(110);
  await expect(page.locator('a[href*="sudoku.html"]').last()).toBeInViewport();
});

Then("a new day starts at the top", async ({ page, kept }) => {
  await follow(page, page.locator('a[href*="sudoku.html"]').last());
  await at(page, "2026-12-25T10:00:00-05:00");
  await follow(page, page.getByRole("link", { name: "All puzzles" }));
  await expect(page.locator("#today a").first()).toBeInViewport();
  expect(await kept.place()).toBe(0);
});

Then("the page says so kindly, and leads back to the puzzles", async ({ page }) => {
  await page.goto("404.html");
  await expect(page.getByRole("heading", { name: "This piece is missing" })).toBeVisible();
  await follow(page, page.getByRole("link", { name: "See the puzzles" }));
  await expect(today(page).first()).toBeVisible();
});

Then("the footer says nothing is tracked, and links to the code", async ({ page }) => {
  await expect(page.locator("footer")).toContainText("No accounts and no tracking.");
  await expect(page.getByRole("link", { name: "See the code" })).toHaveAttribute("href", "https://github.com/Muddl/puzzle-nook");
});

Then("robots.txt lets pages load", async ({ request }) => {
  await expect(await (await request.get("robots.txt")).text()).toMatch(/^Allow: \/$/m);
});

Then("every request is for one of the app's own files", async ({ page, baseURL, kept }) => {
  kept.elsewhere = [];
  page.on("request", (r) => { if (!r.url().startsWith("data:") && new URL(r.url()).origin !== new URL(baseURL).origin || r.method() !== "GET") kept.elsewhere.push(r.url()); });
  for (const address of ["./", ...PAGES]) { await page.goto(address); await page.waitForTimeout(400); }
  expect(kept.elsewhere).toEqual([]);
});

Then("someone made a typing mistake in the list of puzzles", async ({ page }) => {
  await page.route("**/puzzles.js", (route) =>
  route.fulfill({ contentType: "text/javascript", body: "window.APP = { oops" }));
});

Then("it shows a friendly message, not a blank page", async ({ page }) => {
  await expect(page.getByText("The puzzles are taking a little rest")).toBeVisible();
});

Then("a dot shows that something was added", async ({ page, kept }) => {
  kept.open = button(page, "What’s new");
  kept.dotted = () => kept.open.evaluate((b) => b.classList.contains("unseen"));
  await expect(await kept.dotted()).toBe(true);
});

Then("the list starts with the newest few, and a button shows them all", async ({ page, kept }) => {
  await kept.open.click();
  const items = sheet(page).getByRole("listitem");
  await expect(items).toHaveCount(8);
  const newest = await items.allTextContents();
  await sheet(page).getByRole("button", { name: "Show all of it" }).click();
  await expect(sheet(page).getByRole("button", { name: "Show all of it" })).toHaveCount(0);
  expect(await items.count()).toBe(await page.evaluate(() => window.NEWS.reduce((sum, day) => sum + day.changes.length, 0)));
  expect((await items.allTextContents()).slice(0, 8)).toEqual(newest);
  await expect(items.nth(8)).toBeFocused(); // so reading carries on from there
});

Then("the list says what, newest first, with a way to try it", async ({ page }) => {
  const days = await sheet(page).getByRole("heading", { level: 3 }).allTextContents();
  expect(days.length).toBeGreaterThan(1);
  expect(days.map(Date.parse)).toEqual(days.map(Date.parse).sort((a, b) => b - a));
  expect(await sheet(page).locator(".news .picture:has(svg)").count()).toBe(await sheet(page).getByRole("listitem").count());
  const links = await sheet(page).getByRole("link").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
  for (const address of links) expect([...PAGES, "letter.html"]).toContain(address.replace("./", ""));
});

Then("the dot goes away once it's been read, and stays away", async ({ page, kept }) => {
  await done(page);
  expect(await kept.dotted()).toBe(false);
  await page.reload();
  expect(await kept.dotted()).toBe(false);
});
