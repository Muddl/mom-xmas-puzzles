import { Then, expect } from "./setup.mjs";
import { step, follow, OURS } from "../../helpers.mjs";

const NOON = "2027-03-03T12:00:00-05:00", DAY = Date.UTC(2027, 2, 3) / 864e5;
const button = (page, name) => page.getByRole("button", { name });
const sheet = (page) => page.getByRole("dialog");
const thing = (page, id) => page.locator(`[data-id="${id}"]`);
const purse = (page) => page.locator("#purse");
const shopTile = (page) => page.getByRole("link", { name: /^Petal Shop/ });
const saved = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const put = (page, all) => page.evaluate((all) => { for (const k in all) localStorage.setItem(k, JSON.stringify(all[k])); }, all);
const finish = (page, ...urls) => page.evaluate((urls) => urls.forEach((u) => window.daily.finish(u)), urls);
const earned = async (page) => (await saved(page, "petals"))?.[DAY] || 0;
// Everything a page asks for, with one file as it was before the shop.
const older = (page, file, change) => page.route("**/" + file, async (route) => { const r = await route.fetch(); await route.fulfill({ response: r, body: change(await r.text()) }); });
async function start(page, all = {}) {
  await page.clock.setFixedTime(new Date(NOON));
  await page.goto("./");
  await put(page, all);
  await page.reload();
  await expect(page.locator("#today .one")).toHaveCount(3);
}
async function playToTheEnd(page, url) {
  await page.goto(url);
  await expect(page.locator(OURS[url]).first()).toBeVisible();
  for (let n = 0; n < 120 && await page.locator("#hint").isVisible(); n++) await page.locator("#hint").click();
  await expect(page.locator(".note-done")).toBeVisible();
}
// Goes to the shelf something is on.
const go = async (page, id) => page.getByRole("radio", { name: await page.evaluate((i) => { const t = window.SHOP.find(i); return t.season && !(i in window.SHOP.mine().own) ? "Season" : t.kind.title; }, id) }).check();
async function get(page, id) {
  await go(page, id);
  await thing(page, id).click();
  await button(page, /^Get it for/).click();
  await expect(sheet(page)).toBeHidden();
}

Then("before anything is finished, it says how to earn some", async ({ page, kept }) => {
  await start(page);
  kept.HINTED = ["quilt.html", "saying.html", "wreath.html", "pairs.html", "sudoku.html", "crossword.html", "mystery.html", "flower-beds.html", "hidden-pictures.html"];
  kept.three = (await saved(page, "three")).first;
  kept.mine = kept.three.find((u) => kept.HINTED.includes(u));
  kept.other = kept.HINTED.find((u) => !kept.three.includes(u));
  expect(kept.mine, "one of the three can be finished with hints").toBeTruthy();
  await expect(shopTile(page)).toContainText("Finish a puzzle to earn petals");
});

Then("finishing one of today's three earns two", async ({ page, kept }) => {
  await playToTheEnd(page, kept.mine);
  await expect(page.locator(".note-done")).toContainText("You earned 2 petals for the shop.");
});

Then("finishing any other puzzle earns one", async ({ page, kept }) => {
  await playToTheEnd(page, kept.other);
  await expect(page.locator(".note-done")).toContainText("You earned 1 petal for the shop.");
});

Then("looking at a finished puzzle again earns nothing more", async ({ page, kept }) => {
  await page.goto(kept.mine);
  await page.goto("./");
  await expect(shopTile(page)).toContainText("3 petals to spend");
});

Then("another day's puzzles add to them", async ({ page }) => {
  await put(page, { petals: { [DAY - 1]: 8, [DAY]: 3 } });
  await page.reload();
  await expect(shopTile(page)).toContainText("11 petals to spend");
});

Then("the shop is one tap away", async ({ page }) => {
  await follow(page, shopTile(page));
  await expect(purse(page)).toHaveText("You have 11 petals");
});

Then("the shop shows a birdbath in the garden before anything is spent", async ({ page }) => {
  await go(page, "birdbath");
  await thing(page, "birdbath").click();
  await expect(sheet(page).locator('[data-thing="birdbath"]')).toBeVisible();
  await expect(sheet(page).locator("h2")).toHaveText("Birdbath");
  await button(page, "Not now").click();
  await expect(sheet(page)).toBeHidden();
  await expect(purse(page)).toHaveText("You have 11 petals");
});

Then("after they get it, it's theirs", async ({ page }) => {
  await get(page, "birdbath");
  await expect(purse(page)).toHaveText("You have 3 petals");
  await expect(page.locator("#scene [data-thing=birdbath]")).toBeVisible();
  await expect(page.getByRole("status")).toContainText("in your garden now");
  await expect(thing(page, "birdbath")).toHaveAttribute("aria-pressed", "true");
});

Then("something that costs more says how many petals are left to earn, with nothing to press", async ({ page }) => {
  await thing(page, "gnome").click();
  await expect(sheet(page)).toContainText("You have 3, so 9 more to go.");
  await expect(button(page, /^Get it/)).toHaveCount(0);
  await button(page, "Done").click();
  await expect(sheet(page)).toBeHidden();
});

Then("the birdbath stands on the hill at the bottom of the home page", async ({ page }) => {
  await page.goto("./");
  await page.locator("#garden").scrollIntoViewIfNeeded();
  await expect(page.locator("#garden .ornament")).toHaveCount(1);
});

Then("they have petals from a week of puzzles", async ({ page, kept }) => {
  await start(page, { petals: { [DAY - 9]: 8, [DAY - 8]: 8, [DAY - 7]: 8, [DAY - 6]: 8, [DAY - 5]: 8, [DAY - 4]: 8, [DAY - 3]: 8 } });
  // The three colors of the rainbow, then the sun
  kept.bands = () => page.locator(".arch").evaluate((a) => [...[0, 2, 4].map((n) => a.querySelectorAll(":scope > path")[n]), a.querySelector(".everyday circle")].map((part) => getComputedStyle(part).fill));
  kept.before = await kept.bands();
});

Then("any number of things fit in the garden", async ({ page, kept }) => {
  kept.classes = () => page.locator("html").getAttribute("class");
  await get(page, "pinwheel");
  await get(page, "beehive");
  await expect(page.locator("#scene [data-thing]")).toHaveCount(2);
});

Then("a thing put away is still theirs, and costs nothing to put back", async ({ page }) => {
  await go(page, "pinwheel");
  await thing(page, "pinwheel").click();
  await expect(thing(page, "pinwheel")).toContainText("Put away");
  await expect(page.locator("#scene [data-thing]")).toHaveCount(1);
  await thing(page, "pinwheel").click();
  await expect(page.locator("#scene [data-thing]")).toHaveCount(2);
  await expect(purse(page)).toHaveText("You have 40 petals");
});

Then("there's only one rainbow at a time", async ({ page }) => {
  await get(page, "seaside");
  await get(page, "berries");
  await expect(thing(page, "seaside")).toHaveAttribute("aria-pressed", "false");
  await expect(thing(page, "berries")).toHaveAttribute("aria-pressed", "true");
});

Then("the home page wears the rainbow, and the garden has both things", async ({ page, kept }) => {
  await page.goto("./");
  expect(await kept.bands()).toEqual(["rgb(168, 55, 90)", "rgb(233, 167, 160)", "rgb(106, 76, 128)", kept.before[3]]); // the sun stays gold
  await expect(page.locator("#garden .ornament")).toHaveCount(2);
});

Then("the backs of the cards change in the card games and in Picture Pairs", async ({ page, kept }) => {
  await page.goto("shop.html");
  await get(page, "nightsky");
  for (const [game, back] of [["cards.html?game=solitaire", ".card.down"], ["pairs.html", ".reverse"]]) {
    await page.goto(game);
    await expect(page.locator(back).first()).toHaveCSS("background-color", "rgb(44, 53, 99)");
  }
  expect(await kept.classes()).toContain("with-nightsky");
});

Then("chosen confetti comes down, right away and after a puzzle", async ({ page }) => {
  await page.goto("shop.html");
  await get(page, "leaves");
  await expect(page.locator(".confetti svg").first()).toBeAttached();
  await page.goto("quilt.html");
  await page.evaluate(() => window.daily.celebrate());
  const same = await page.evaluate(() => { const box = document.createElement("i"); box.innerHTML = "<svg>" + window.daily.CONFETTI.leaves[0] + "</svg>"; return document.querySelector(".confetti svg").innerHTML === box.firstChild.innerHTML; });
  expect(same).toBe(true);
});

Then("everything can go back to how it was", async ({ page, kept }) => {
  await page.goto("shop.html");
  for (const id of ["berries", "nightsky", "leaves", "pinwheel", "beehive"]) { await go(page, id); await thing(page, id).click(); }
  expect((await saved(page, "shop")).use).toEqual([]);
  await page.goto("./");
  await expect(page.locator("#garden .ornament")).toHaveCount(0);
  expect(await kept.bands()).toEqual(kept.before);
});

Then("the first three still earned two each after asking for three more", async ({ page, kept }) => {
  await start(page);
  ({ first: kept.first, urls: kept.urls } = await saved(page, "three"));
  expect(kept.first).toEqual(kept.urls);
  await finish(page, ...kept.first);
  expect(await earned(page)).toBe(6);
  await page.reload();
  await button(page, "Three more").click();
  await page.reload();
  expect(await earned(page)).toBe(6);
  expect((await saved(page, "three")).first).toEqual(kept.first);
});

Then("eight petals is the most in a day, and the note doesn't mention petals after that", async ({ page, kept }) => {
  await page.evaluate(() => window.daily.finish("one.html"));
  await page.goto("quilt.html");
  await finish(page, "two.html", "three.html", "four.html");
  expect(await earned(page)).toBe(8);
  await playToTheEnd(page, "saying.html");
  if (!kept.first.includes("saying.html")) await expect(page.locator(".note-done")).not.toContainText("You earned");
  expect(await earned(page)).toBe(8);
});

Then("a new day starts again, and yesterday's stay", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-03-04T12:00:00-05:00"));
  await page.goto("./");
  await finish(page, "x.html");
  expect(await saved(page, "petals")).toEqual({ [DAY]: 8, [DAY + 1]: 1 });
});

Then("a missed week takes nothing away and isn't mentioned", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-03-14T12:00:00-04:00"));
  await page.reload();
  await expect(shopTile(page)).toHaveText(/9 petals to spend/);
});

Then("it is noon on an ordinary day in March", async ({ page }) => {
  await page.clock.setFixedTime(new Date(NOON));
});

Then("a game on another website is Wade's pick", async ({ page, kept }) => {
  kept.away = await page.evaluate(() => window.APP.puzzles.find((p) => /^http/.test(p.url) && !p.christmas && p.daily !== false));
  await page.route("**/pick.js", (route) => route.fulfill({ contentType: "text/javascript", body: `window.PICKS = [{ from: "2027-03-01", days: 9, game: ${JSON.stringify(kept.away.name)} }]` }));
});

Then("the pick has been opened", async ({ page, kept }) => {
  await put(page, { finished: { day: DAY, urls: [], opened: [kept.away.url] } });
});

Then("saying it's finished earns two", async ({ page }) => {
  await page.locator("#pick").getByRole("button").click();
  await button(page, "I finished it").click();
  expect(await earned(page)).toBe(2);
});

Then("taking it back and saying so again is still two", async ({ page }) => {
  for (let n = 0; n < 2; n++) { await button(page, "Finished today").click(); await button(page, "I finished it").click(); }
  expect(await earned(page)).toBe(2);
});

Then("they have a petal for each puzzle finished before, up to eight a day", async ({ page }) => {
  await start(page, { garden: { [DAY - 30]: 1, [DAY - 20]: 3, [DAY - 10]: 12 } });
  await expect(shopTile(page)).toContainText("12 petals to spend");
});

Then("they have a birdbath from the shop", async ({ page }) => {
  await start(page, { petals: { [DAY - 2]: 8, [DAY - 1]: 8 }, garden: { [DAY - 2]: 2, [DAY - 1]: 2 }, shop: { own: { birdbath: 8 }, use: ["birdbath"] } });
});

Then("an empty device gets the shop just as it was", async ({ page, kept }) => {
  await expect(page.locator("#screen")).toContainText("1 thing from the shop");
  kept.text = await page.evaluate(() => window.saves.pack(window.saves.collect()));
  kept.bring = (text) => page.evaluate((t) => { window.saves.merge(window.saves.unpack(t)); }, text);
  kept.wipe = (all) => page.evaluate((all) => { localStorage.clear(); for (const k in all) localStorage.setItem(k, JSON.stringify(all[k])); }, all);
  kept.left = () => page.evaluate(() => window.SHOP.balance());
  await kept.wipe({});
  await kept.bring(kept.text);
  expect(await saved(page, "shop")).toEqual({ own: { birdbath: 8 }, use: ["birdbath"] });
  expect(await kept.left()).toBe(8);
});

Then("bringing it in a second time changes nothing", async ({ kept }) => {
  await kept.bring(kept.text);
  expect(await kept.left()).toBe(8);
});

Then("when both spent the same petals, both things stay and nobody owes any", async ({ page, kept }) => {
  await kept.wipe({ petals: { [DAY - 2]: 8, [DAY - 1]: 8 }, shop: { own: { cat: 15 }, use: ["cat"] } });
  await kept.bring(kept.text);
  expect(await saved(page, "shop")).toEqual({ own: { cat: 15, birdbath: 1 }, use: ["cat"] });
  expect(await kept.left()).toBe(0);
  await finish(page, "x.html");
  expect(await kept.left()).toBe(1);
});

Then("a made-up copy can't bring in anything odd", async ({ page, kept }) => {
  await kept.wipe({});
  await kept.bring(await page.evaluate((day) => window.saves.pack({ petals: [day, "z"], shop: { own: { "<b>": 1, gnome: -5, cat: "x", constructor: 1, well: 1e9, beehive: 2 }, use: ["<b>", "gnome", "beehive", {}, "beehive"] } }), DAY - 1));
  expect(await saved(page, "petals")).toEqual({ [DAY - 1]: 8 });
  expect(await saved(page, "shop")).toEqual({ own: { beehive: 2 }, use: ["beehive"] });
});

Then("the garden and the shop still open, whatever was saved", async ({ page, kept }) => {
  kept.errors = [];
  page.on("pageerror", (e) => kept.errors.push(e.message));
  await start(page);
  for (const [petals, shop] of [["x", 7], [[1], []], [{ [DAY]: "x", a: 9 }, { own: null, use: "x" }], [{}, { own: { later: 3, birdbath: "x" }, use: ["later", null, "birdbath"] }]]) {
    await put(page, { petals, shop });
    for (const address of ["./", "shop.html", "quilt.html", "move.html"]) await page.goto(address);
    await page.goto("shop.html");
    await page.getByRole("radio", { name: "Garden" }).check();
    await expect(page.locator(".item")).toHaveCount(await page.evaluate(() => window.SHOP.ALL.filter((t) => t.kind.id === "garden" && !t.season).length));
  }
  expect(kept.errors).toEqual([]);
});

Then("an older home page works without the shop's file", async ({ page, kept }) => {
  kept.errors = [];
  page.on("pageerror", (e) => kept.errors.push(e.message));
  await start(page, { petals: { [DAY - 1]: 8, [DAY - 2]: 8 }, shop: { own: { hearts: 6 }, use: ["hearts"] } });
  await older(page, "", (s) => s.replace(/<script defer src="shop-things.js"><\/script>/, ""));
  await page.goto("./");
  await expect(page.locator("#today .one")).toHaveCount(3);
  await expect(page.locator("#ask")).toBeVisible();
  await page.unrouteAll();
});

Then("the shop works beside an older daily.js and garden.js", async ({ page, kept }) => {
  await older(page, "daily.js", (s) => s.replace("CONFETTI: CONFETTI, MOST: MOST,", ""));
  await older(page, "garden.js", (s) => s.replace("last: last, ", ""));
  await page.goto("shop.html");
  await expect(purse(page)).toHaveText("You have 10 petals");
  await go(page, "butterflies");
  await thing(page, "butterflies").click();
  await button(page, "Not now").click();
  await get(page, "birdbath");
  await page.unrouteAll();
  expect(kept.errors).toEqual([]);
});

Then("they have been playing for a while", async ({ page }) => {
  await start(page, { petals: { [DAY - 1]: 8, [DAY - 2]: 8 } });
});

Then("the shop fits on four kinds of screen", async ({ page, kept }) => {
  kept.fits = () => page.evaluate(() => ({ page: document.documentElement.scrollWidth - innerWidth, cut: [].filter.call(document.querySelectorAll(".item,.purse,dialog[open] .play"), (b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent) }));
  for (const [size, wide, tall] of [["16px", 320, 568], ["30px", 390, 664], ["26px", 844, 390], ["17px", 1024, 768]]) await step(page, `${size} text on ${wide} by ${tall}`, async () => {
    await page.setViewportSize({ width: wide, height: tall });
    await page.evaluate((s) => { document.documentElement.style.fontSize = s; }, size);
    expect(await kept.fits()).toEqual({ page: 0, cut: [] });
    await go(page, "beehive");
    await thing(page, "beehive").click();
    await button(page, /^Get it/).scrollIntoViewIfNeeded();
    await expect(button(page, /^Get it/)).toBeInViewport({ ratio: .9 });
    expect((await kept.fits()).cut).toEqual([]);
    await page.locator("#sheet-close").click();
    await expect(sheet(page)).toBeHidden();
  });
});

Then("it is noon in the Petal Shop", async ({ page }) => {
  await start(page);
});

Then("each thing is drawn, with a name and a price of its own", async ({ page }) => {
  const css = await (await page.request.get("card-backs.css")).text();
  const all = await page.evaluate(() => window.SHOP.ALL.map((t) => ({ id: t.id, kind: t.kind.id, price: t.price, words: t.words, name: t.name, art: window.SHOP.pictureOf(t) })));
  expect(new Set(all.map((t) => t.id)).size).toBe(all.length);
  expect(new Set(all.map((t) => t.name)).size).toBe(all.length);
  for (const t of all) {
    expect(t.id).toMatch(/^[a-z]{2,20}$/); // saves.js only takes these
    expect(t.art, t.id).not.toMatch(/undefined|NaN/);
    expect(t.price, t.id).toBeGreaterThan(5);
    expect(t.words, t.id).toMatch(/[.]$/);
    if (t.kind === "cards") expect(css, t.id).toContain(`html.with-${t.id} .card.down`);
  }
});

Then("something is in season every day for four years, and all of it comes back", async ({ page }) => {
  const days = await page.evaluate(() => {
    const out = {};
    for (let n = 0; n < 1461; n++) { const d = new Date(2026, 11, 25 + n, 23, 30); out[d.toLocaleDateString("en-CA")] = window.SHOP.seasonal(d).map((s) => [s.season.name, s.until.toLocaleDateString("en-CA"), s.things.length]); }
    return out;
  });
  for (const [day, seasons] of Object.entries(days)) {
    expect(seasons.length, day).toBeGreaterThan(0);
    for (const [name, until, many] of seasons) { expect(until >= day, `${name} on ${day}`).toBe(true); expect(many, name).toBeGreaterThan(1); }
  }
  const names = (day) => days[day].map((s) => s[0]);
  expect(names("2026-12-25")).toEqual(["Christmas"]);
  expect(names("2027-01-06")).toEqual(["Christmas", "New Year’s"]);
  expect(names("2027-01-07")).toEqual(["Winter"]);
  expect(names("2027-02-14")).toEqual(["Valentine’s", "Winter"]);
  expect(days["2028-02-29"]).toEqual([["Winter", "2028-02-29", 2]]);
  expect(names("2027-03-28")).toEqual(["Easter", "Spring"]);
  expect(names("2027-03-31")).toEqual(["Spring"]);
  expect(names("2027-05-09")).toContain("Mother’s Day");
  expect(names("2027-06-20")).toContain("Father’s Day");
  expect(names("2027-07-04")).toContain("Fourth of July");
  expect(names("2027-11-02")).toContain("Halloween");
  expect(names("2027-11-03")).toEqual(["Autumn"]);
  expect(names("2027-11-25")).toContain("Thanksgiving");
  // Nothing on sale is named for a day of remembrance.
  expect(new Set(Object.values(days).flat().map((s) => s[0])).size).toBe(14);
});

Then("on Halloween there's a ghost, and it says when it goes and that it comes back", async ({ page, kept }) => {
  await start(page, { petals: { [DAY - 1]: 8, [DAY - 2]: 8, [DAY - 3]: 8 } });
  kept.at = async (time) => { await page.clock.setFixedTime(new Date(time)); await page.goto("shop.html"); };
  kept.season = page.getByRole("radio", { name: "Season" });
  kept.garden = page.getByRole("radio", { name: "Garden" });
  await kept.at("2027-10-31T20:00:00-04:00");
  await expect(kept.season).toBeChecked();
  await expect(page.locator("#shelves")).toContainText("Here until November 2, and back every year. What you get is yours to keep.");
  await get(page, "ghost");
  await expect(page.locator("#scene [data-thing=ghost]")).toBeVisible();
});

Then("on the last evening the jack-o’-lantern is still there", async ({ page, kept }) => {
  await kept.at("2027-11-02T23:59:00-04:00");
  await expect(thing(page, "jackolantern")).toBeVisible();
});

Then("past midnight, tapping its button on a page left open does no harm", async ({ page }) => {
  await thing(page, "jackolantern").click();
  await page.clock.setFixedTime(new Date("2027-11-03T00:01:00-04:00"));
  await button(page, /^Get it for/).click();
  await expect(sheet(page)).toBeHidden();
  await expect(purse(page)).toHaveText("You have 12 petals");
  await expect(thing(page, "jackolantern")).toHaveCount(0);
});

Then("the ghost is still theirs, to put away and take out", async ({ page, kept }) => {
  await kept.at("2027-12-10T12:00:00-05:00");
  await expect(page.locator("#scene [data-thing=ghost]")).toBeVisible();
  await kept.garden.check();
  await expect(thing(page, "jackolantern")).toHaveCount(0);
  await thing(page, "ghost").click();
  await expect(thing(page, "ghost")).toContainText("Put away");
  await thing(page, "ghost").click();
  await page.goto("./");
  await expect(page.locator("#garden .ornament")).toHaveCount(1);
});

Then("the jack-o’-lantern is back the next year, at the same price", async ({ page, kept }) => {
  await kept.at("2028-10-01T00:01:00-04:00");
  await expect(thing(page, "jackolantern")).toContainText("8 petals");
  await expect(thing(page, "ghost")).toContainText("In your garden");
});

Then("any seven stand apart from each other, on the hill", async ({ page, kept }) => {
  await start(page);
  kept.all = await page.evaluate(() => window.SHOP.ALL.filter((t) => t.kind.id === "garden").map((t) => t.id));
  kept.own = Object.fromEntries(kept.all.map((id) => [id, 0]));
  for (let n = 0; n < kept.all.length; n++) {
    const use = Array.from({ length: 7 }, (_, i) => kept.all[(n + i * 3) % kept.all.length]);
    await put(page, { shop: { own: kept.own, use } });
    await page.reload();
    const boxes = await page.locator("#garden .ornament").evaluateAll((things) => things.map((t) => { const b = t.getBoundingClientRect(), g = t.parentNode.getBoundingClientRect(); return [b.left - g.left, b.right - g.left, g.width]; }).sort((a, b) => a[0] - b[0]));
    expect(boxes).toHaveLength(7);
    expect(boxes[0][0]).toBeGreaterThanOrEqual(0);
    expect(boxes[6][1]).toBeLessThanOrEqual(boxes[6][2]);
    for (let i = 1; i < 7; i++) expect(boxes[i][0]).toBeGreaterThanOrEqual(boxes[i - 1][1] - 1);
  }
});

Then("an eighth takes the place of the one that's been out longest, and says so", async ({ page, kept }) => {
  const use = kept.all.slice(0, 7), next = kept.all[7];
  await put(page, { shop: { own: kept.own, use } });
  await page.goto("shop.html");
  await page.getByRole("radio", { name: "Garden" }).check();
  await thing(page, next).click();
  await expect(page.getByRole("status")).toContainText("The garden was full, so this one is put away for now: Pinwheel.");
  await expect(page.locator("#scene [data-thing]")).toHaveCount(7);
  expect((await saved(page, "shop")).use).toEqual([...use.slice(1), next]);
});

Then("seven things stand clear of the cottage, and the flowers hide no more than their feet", async ({ page, kept }) => {
  kept.own = (...ids) => ({ shop: { own: Object.fromEntries(ids.map((id) => [id, 1])), use: ids } });
  kept.flowers = Object.fromEntries(Array.from({ length: 24 }, (_, i) => [DAY - i, 3]));
  kept.boxes = (page, what) => page.locator(what).evaluateAll((all) => all.map((e) => { const b = e.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom }; }));
  await start(page, { garden: kept.flowers, petals: { [DAY]: 8 }, ...kept.own("beehive", "hedgehog", "pinwheel", "gnome", "birdbath", "cat", "well") });
  await expect(page.locator("#garden .ornament")).toHaveCount(7);
  const [hill] = await kept.boxes(page, ".village"), wide = hill.right - hill.left;
  const things = await kept.boxes(page, "#garden .ornament svg"), heads = await kept.boxes(page, "#garden .row-0 svg");
  for (const t of things) {
    expect(t.right < hill.left + wide * .49 || t.left > hill.left + wide * .66, "beside the cottage").toBe(true);
    for (const f of heads) expect(f.top).toBeGreaterThan(t.top + (t.bottom - t.top) * .7);
  }
  for (const f of await kept.boxes(page, "#garden i:not(.ornament) svg")) expect(f.right).toBeLessThanOrEqual(hill.right);
});

Then("they stay there with very large text", async ({ page, kept }) => {
  const feet = async () => { // as a part of the width, which grows with the text on a wide screen
    const [hill] = await kept.boxes(page, ".village"), [thing] = await kept.boxes(page, "#garden .ornament svg");
    return (hill.bottom - thing.bottom) / (hill.right - hill.left);
  };
  const before = await feet();
  await page.evaluate(() => { document.documentElement.style.fontSize = "30px"; });
  expect(Math.abs(await feet() - before)).toBeLessThan(.01);
  await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
});

Then("the pinwheel turns, and stops with animations off", async ({ page }) => {
  const moving = () => page.locator(".ornament .spins").evaluate((g) => getComputedStyle(g).animationName);
  expect(await moving()).toBe("spin");
  await put(page, { animations: false });
  await page.reload();
  expect(await moving()).toBe("none");
  await put(page, { animations: true });
});

Then("the grass is green on every holiday, in light and dark", async ({ page }) => {
  for (const day of ["2027-02-14", "2027-07-04", "2027-10-31", "2027-12-31"]) for (const colors of ["light", "dark"]) {
    await page.clock.setFixedTime(new Date(day + "T12:00:00-05:00"));
    await put(page, { colors });
    await page.reload();
    await expect(page.locator("#today .one")).toHaveCount(3);
    const [r, g, b] = await page.locator(".village > path[fill='var(--sage)']").last().evaluate((p) => getComputedStyle(p).fill.match(/\d+/g).map(Number));
    expect(g > r && g > b, `${day} ${colors}: ${r} ${g} ${b}`).toBe(true);
  }
});

Then("the moon is only out in dark colors", async ({ page }) => {
  const moon = () => page.locator(".village > g").first().evaluate((g) => getComputedStyle(g).fill);
  expect(await moon()).not.toBe("none");
  await put(page, { colors: "light" });
  await page.reload();
  expect(await moon()).toBe("none");
});

Then("no name in the shop breaks in the middle of a word", async ({ page }) => {
  await page.clock.setFixedTime(new Date(NOON));
  await page.goto("shop.html");
  for (const kind of ["Garden", "Rainbow", "Cards", "Confetti"]) {
    await page.getByRole("radio", { name: kind }).check();
    expect(await page.locator(".item b").evaluateAll((names) => names.filter((n) => {
      const range = document.createRange(), text = n.firstChild;
      let at = 0;
      return text.data.split(" ").some((word) => { range.setStart(text, at); range.setEnd(text, at + word.length); at += word.length + 1; return range.getClientRects().length > 1; });
    }).map((n) => n.textContent))).toEqual([]);
  }
});

Then("beside an older list of things, they still stand apart in the shop", async ({ page, kept }) => {
  await older(page, "shop-things.js", (code) => code.replace(", spot: SPOTS.indexOf(near)", ""));
  await page.goto("shop.html");
  const lefts = (await kept.boxes(page, "#scene [data-thing] svg")).map((b) => Math.round(b.left));
  expect(new Set(lefts).size).toBe(7);
  await page.unroute("**/shop-things.js");
});

Then("a patterned back is left plain in Picture Pairs, and the usual one keeps its picture", async ({ page, kept }) => {
  await put(page, kept.own("strawberries"));
  await page.goto("pairs.html");
  await expect(page.locator(".reverse svg").first()).toBeHidden();
  await put(page, kept.own());
  await page.reload();
  await expect(page.locator(".reverse svg").first()).toBeVisible();
});

Then("today's three stay in view on the way down", async ({ page }) => {
  await start(page);
  await page.evaluate(() => scrollTo(0, 400));
  await expect(page.locator("#today .one").first()).toBeInViewport();
});

Then("at the bottom, nothing covers Options", async ({ page }) => {
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  const card = await page.locator(".today-card").boundingBox(), foot = await page.locator("footer").boundingBox();
  expect(card.y + card.height).toBeLessThanOrEqual(foot.y);
  await button(page, "Options").click();
  await expect(sheet(page)).toBeVisible();
});

Then("they use the cards with tulips on the back", async ({ page }) => {
  await start(page, { shop: { own: { tulips: 8 }, use: ["tulips"] } });
});

Then("a card's own back narrows away", async ({ page, kept }) => {
  await page.locator(".card.down:not(:disabled)").last().click();
  kept.turned = page.locator(".card.turned");
  await expect(kept.turned).toHaveCount(1);
  expect(await kept.turned.evaluate((c) => getComputedStyle(c, "::after").backgroundImage)).toContain("svg");
});

Then("only its face is left afterward", async ({ kept }) => {
  await expect.poll(() => kept.turned.evaluate((c) => getComputedStyle(c, "::after").transform)).toBe("matrix(0, 0, 0, 1, 0, 0)");
});

Then("someone is counting each burst of petals", async ({ page, kept }) => {
  await start(page);
  // Counts them as they're made, since each is gone in under a second.
  await page.addInitScript(() => {
      window.petalsSeen = 0;
      new MutationObserver((all) => all.forEach((m) => m.addedNodes.forEach((n) => { if (n.className === "sparkle") { window.petalsSeen++; window.catches = getComputedStyle(n).pointerEvents !== "none"; } }))).observe(document, { childList: true, subtree: true });
    });
  kept.seen = () => page.evaluate(() => window.petalsSeen);
  // Answers until the wanted kind comes up, and says how many petals that brought.
  kept.answer = async (right) => {
      for (;;) {
        const before = await kept.seen();
        await page.locator("#answers button").first().click();
        await page.waitForTimeout(150);
        const won = !(await page.locator("#answers .wrong").count()), came = await kept.seen() - before;
        if (won === right) return came;
        await page.locator("#on").click();
        if (!(await page.locator("#answers button").count())) await page.locator("#next").click();
      }
    };
});

Then("a right answer in Trivia opens a burst of petals", async ({ page, kept }) => {
  expect(await kept.answer(true)).toBeGreaterThan(5);
  expect(await page.evaluate(() => window.catches)).toBe(false);
  await expect(page.locator(".sparkle")).toHaveCount(0);
});

Then("a wrong answer brings none", async ({ page, kept }) => {
  await page.evaluate(() => localStorage.removeItem("trivia"));
  await page.reload();
  expect(await kept.answer(false)).toBe(0);
});

Then("a pair in Picture Pairs opens one too", async ({ page, kept }) => {
  await page.goto("pairs.html");
  const pair = async () => {
    const looks = await page.locator("#board button").evaluateAll((all) => all.map((b) => b.innerHTML)), i = looks.findIndex((l, n) => looks.indexOf(l, n + 1) > 0);
    await page.locator("#board button").nth(i).click();
    await page.locator("#board button").nth(looks.indexOf(looks[i], i + 1)).click();
    await expect(page.locator("#say")).toContainText("A pair!");
  };
  await pair();
  await expect.poll(kept.seen).toBeGreaterThan(10);
  await expect(page.locator(".sparkle")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await put(page, { animations: false, pairs: null });
  await page.reload();
  await pair();
  await page.waitForTimeout(600);
  expect(await kept.seen()).toBe(0);
});

Then("the flowers wait while they're out of sight", async ({ page, kept }) => {
  await start(page, { garden: Object.fromEntries(Array.from({ length: 9 }, (_, i) => [DAY - i - 1, 1])) });
  kept.sizes = () => page.locator("#garden .flower").evaluateAll((all) => all.map((f) => Number(getComputedStyle(f).opacity)));
  await expect(page.locator("#garden .flower")).toHaveCount(9);
  await page.waitForTimeout(1200);
  expect(Math.max(...await kept.sizes())).toBeLessThan(.1);
});

Then("every flower comes up once it's in sight", async ({ page, kept }) => {
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect.poll(async () => Math.min(...await kept.sizes())).toBe(1);
});

Then("nothing lands on a page that's only opened again", async ({ page }) => {
  await page.reload();
  await expect(page.locator("#today .one")).toHaveCount(3);
  await expect(page.locator(".landing")).toHaveCount(0);
});

Then("the tick for a puzzle just finished lands, once", async ({ page }) => {
  await page.evaluate((day) => localStorage.setItem("finished", JSON.stringify({ day, urls: [document.querySelector("#today .one").getAttribute("href").replace("./", "")] })), DAY);
  await page.reload();
  await expect(page.locator("#today .got .landing")).toHaveCount(1);
  await page.reload();
  await expect(page.locator("#today .got")).toHaveCount(1);
  await expect(page.locator(".landing")).toHaveCount(0);
});

Then("with animations off, the flowers are simply there", async ({ page, kept }) => {
  await put(page, { animations: false });
  await page.reload();
  await expect(page.locator("#garden .flower")).toHaveCount(10);
  expect(Math.min(...await kept.sizes())).toBe(1);
});

Then("they have sixteen petals", async ({ page }) => {
  await start(page, { petals: { [DAY]: 8, [DAY - 1]: 8 } });
});

Then("the number of petals counts down and stops where it should", async ({ page, kept }) => {
  await get(page, "gnome");
  kept.left = await page.evaluate(() => window.SHOP.balance());
  await expect(purse(page)).toHaveText(`You have ${kept.left} petal${kept.left === 1 ? "" : "s"}`);
});

Then("the new thing stays on the hill", async ({ page, kept }) => {
  await page.waitForTimeout(600);
  await expect(purse(page)).toHaveText(`You have ${kept.left} petal${kept.left === 1 ? "" : "s"}`);
  await expect(page.locator('#scene [data-thing="gnome"]')).toBeVisible();
});
