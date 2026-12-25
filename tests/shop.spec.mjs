// The Petal Shop: earning petals by playing, spending them, and never losing any.
import { test, expect, step, follow, OURS } from "./helpers.mjs";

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
async function get(page, id) {
  await thing(page, id).click();
  await button(page, /^Get it for/).click();
  await expect(sheet(page)).toBeHidden();
}

test("Earning petals, and the first thing from the shop @tablet", async ({ page }) => {
  await start(page);
  const HINTED = ["quilt.html", "saying.html", "wreath.html", "pairs.html", "sudoku.html", "crossword.html", "mystery.html", "flower-beds.html", "hidden-pictures.html"];
  const three = (await saved(page, "three")).first, mine = three.find((u) => HINTED.includes(u)), other = HINTED.find((u) => !three.includes(u));
  expect(mine, "one of the three can be finished with hints").toBeTruthy();
  await step(page, "Before anything is finished, it says how to earn some", () => expect(shopTile(page)).toContainText("Finish a puzzle to earn petals"));
  await step(page, "One of today's three earns two", async () => {
    await playToTheEnd(page, mine);
    await expect(page.locator(".note-done")).toContainText("You earned 2 petals for the shop.");
  });
  await step(page, "Any other puzzle earns one", async () => {
    await playToTheEnd(page, other);
    await expect(page.locator(".note-done")).toContainText("You earned 1 petal for the shop.");
  });
  await step(page, "Looking at a finished puzzle again earns nothing more", async () => {
    await page.goto(mine);
    await page.goto("./");
    await expect(shopTile(page)).toContainText("3 petals to spend");
  });
  await step(page, "Another day's puzzles add to them", async () => {
    await put(page, { petals: { [DAY - 1]: 8, [DAY]: 3 } });
    await page.reload();
    await expect(shopTile(page)).toContainText("11 petals to spend");
  });
  await step(page, "The shop is one tap away", async () => {
    await follow(page, shopTile(page));
    await expect(purse(page)).toHaveText("You have 11 petals");
  });
  await step(page, "It shows a birdbath in the garden before anything is spent", async () => {
    await thing(page, "birdbath").click();
    await expect(sheet(page).locator('[data-thing="birdbath"]')).toBeVisible();
    await expect(sheet(page).locator("h2")).toHaveText("Birdbath");
    await button(page, "Not now").click();
    await expect(sheet(page)).toBeHidden();
    await expect(purse(page)).toHaveText("You have 11 petals");
  });
  await step(page, "Then it's theirs", async () => {
    await get(page, "birdbath");
    await expect(purse(page)).toHaveText("You have 3 petals");
    await expect(page.locator("#scene [data-thing=birdbath]")).toBeVisible();
    await expect(page.getByRole("status")).toContainText("in your garden now");
    await expect(thing(page, "birdbath")).toHaveAttribute("aria-pressed", "true");
  });
  await step(page, "One that costs more says how many are left to earn, with nothing to press", async () => {
    await thing(page, "gnome").click();
    await expect(sheet(page)).toContainText("You have 3, so 9 more to go.");
    await expect(button(page, /^Get it/)).toHaveCount(0);
    await button(page, "Done").click();
    await expect(sheet(page)).toBeHidden();
  });
  await step(page, "It stands on the hill at the bottom of the home page", async () => {
    await page.goto("./");
    await page.locator("#garden").scrollIntoViewIfNeeded();
    await expect(page.locator("#garden .ornament")).toHaveCount(1);
  });
});

test("Putting things out and away", async ({ page }) => {
  await start(page, { petals: { [DAY - 9]: 8, [DAY - 8]: 8, [DAY - 7]: 8, [DAY - 6]: 8, [DAY - 5]: 8, [DAY - 4]: 8, [DAY - 3]: 8 } });
  // The three colors of the rainbow, then the sun
  const bands = () => page.locator(".arch").evaluate((a) => [...[0, 2, 4].map((n) => a.querySelectorAll(":scope > path")[n]), a.querySelector(".everyday circle")].map((part) => getComputedStyle(part).fill));
  const before = await bands();
  await page.goto("shop.html");
  const classes = () => page.locator("html").getAttribute("class");
  await step(page, "Any number of things fit in the garden", async () => {
    await get(page, "pinwheel");
    await get(page, "beehive");
    await expect(page.locator("#scene [data-thing]")).toHaveCount(2);
  });
  await step(page, "One put away is still theirs, and costs nothing to put back", async () => {
    await thing(page, "pinwheel").click();
    await expect(thing(page, "pinwheel")).toContainText("Put away");
    await expect(page.locator("#scene [data-thing]")).toHaveCount(1);
    await thing(page, "pinwheel").click();
    await expect(page.locator("#scene [data-thing]")).toHaveCount(2);
    await expect(purse(page)).toHaveText("You have 40 petals");
  });
  await step(page, "Only one rainbow at a time", async () => {
    await get(page, "seaside");
    await get(page, "berries");
    await expect(thing(page, "seaside")).toHaveAttribute("aria-pressed", "false");
    await expect(thing(page, "berries")).toHaveAttribute("aria-pressed", "true");
  });
  await step(page, "The home page wears it, and the garden has both", async () => {
    await page.goto("./");
    expect(await bands()).toEqual(["rgb(168, 55, 90)", "rgb(233, 167, 160)", "rgb(106, 76, 128)", before[3]]); // the sun stays gold
    await expect(page.locator("#garden .ornament")).toHaveCount(2);
  });
  await step(page, "The backs of the cards change in the card games and in Picture Pairs", async () => {
    await page.goto("shop.html");
    await get(page, "nightsky");
    for (const [game, back] of [["cards.html?game=solitaire", ".card.down"], ["pairs.html", ".reverse"]]) {
      await page.goto(game);
      await expect(page.locator(back).first()).toHaveCSS("background-color", "rgb(44, 53, 99)");
    }
    expect(await classes()).toContain("with-nightsky");
  });
  await step(page, "Chosen confetti comes down, right away and after a puzzle", async () => {
    await page.goto("shop.html");
    await get(page, "leaves");
    await expect(page.locator(".confetti svg").first()).toBeAttached();
    await page.goto("quilt.html");
    await page.evaluate(() => window.daily.celebrate());
    const same = await page.evaluate(() => { const box = document.createElement("i"); box.innerHTML = "<svg>" + window.daily.CONFETTI.leaves[0] + "</svg>"; return document.querySelector(".confetti svg").innerHTML === box.firstChild.innerHTML; });
    expect(same).toBe(true);
  });
  await step(page, "Everything can go back to how it was", async () => {
    await page.goto("shop.html");
    for (const id of ["berries", "nightsky", "leaves", "pinwheel", "beehive"]) await thing(page, id).click();
    expect((await saved(page, "shop")).use).toEqual([]);
    await page.goto("./");
    await expect(page.locator("#garden .ornament")).toHaveCount(0);
    expect(await bands()).toEqual(before);
  });
});

test("A day's petals are fair", async ({ page }) => {
  await start(page);
  const { first, urls } = await saved(page, "three");
  expect(first).toEqual(urls);
  await step(page, "The first three keep their two each after asking for three more", async () => {
    await finish(page, ...first);
    expect(await earned(page)).toBe(6);
    await page.reload();
    await button(page, "Three more").click();
    await page.reload();
    expect(await earned(page)).toBe(6);
    expect((await saved(page, "three")).first).toEqual(first);
  });
  await step(page, "Eight is the most in a day, and the note doesn't mention petals after that", async () => {
    await page.evaluate(() => window.daily.finish("one.html"));
    await page.goto("quilt.html");
    await finish(page, "two.html", "three.html", "four.html");
    expect(await earned(page)).toBe(8);
    await playToTheEnd(page, "saying.html");
    if (!first.includes("saying.html")) await expect(page.locator(".note-done")).not.toContainText("You earned");
    expect(await earned(page)).toBe(8);
  });
  await step(page, "A new day starts again, and yesterday's stay", async () => {
    await page.clock.setFixedTime(new Date("2027-03-04T12:00:00-05:00"));
    await page.goto("./");
    await finish(page, "x.html");
    expect(await saved(page, "petals")).toEqual({ [DAY]: 8, [DAY + 1]: 1 });
  });
  await step(page, "A missed week takes nothing away and isn't mentioned", async () => {
    await page.clock.setFixedTime(new Date("2027-03-14T12:00:00-04:00"));
    await page.reload();
    await expect(shopTile(page)).toHaveText(/9 petals to spend/);
  });
});

test("The day's pick earns two, and taking back a tap can't earn more", async ({ page }) => {
  await page.clock.setFixedTime(new Date(NOON));
  await page.goto("./");
  const away = await page.evaluate(() => window.APP.puzzles.find((p) => /^http/.test(p.url) && !p.christmas && p.daily !== false));
  await page.route("**/pick.js", (route) => route.fulfill({ contentType: "text/javascript", body: `window.PICKS = [{ from: "2027-03-01", days: 9, game: ${JSON.stringify(away.name)} }]` }));
  await page.goto("./");
  await put(page, { finished: { day: DAY, urls: [], opened: [away.url] } });
  await page.reload();
  await page.locator("#pick").getByRole("button").click();
  await step(page, "Saying it's finished earns two", async () => {
    await button(page, "I finished it").click();
    expect(await earned(page)).toBe(2);
  });
  await step(page, "Back and forth is still two", async () => {
    for (let n = 0; n < 2; n++) { await button(page, "Finished today").click(); await button(page, "I finished it").click(); }
    expect(await earned(page)).toBe(2);
  });
});

test("Someone who has played for a while starts with petals", async ({ page }) => {
  await start(page, { garden: { [DAY - 30]: 1, [DAY - 20]: 3, [DAY - 10]: 12 } });
  await step(page, "One for each puzzle finished before, up to eight a day", () => expect(shopTile(page)).toContainText("12 petals to spend"));
});

test("The shop moves to another device", async ({ page }) => {
  await start(page, { petals: { [DAY - 2]: 8, [DAY - 1]: 8 }, garden: { [DAY - 2]: 2, [DAY - 1]: 2 }, shop: { own: { birdbath: 8 }, use: ["birdbath"] } });
  await page.goto("move.html");
  await expect(page.locator("#screen")).toContainText("1 thing from the shop");
  const text = await page.evaluate(() => window.saves.pack(window.saves.collect()));
  const bring = (text) => page.evaluate((t) => { window.saves.merge(window.saves.unpack(t)); }, text);
  const wipe = (all) => page.evaluate((all) => { localStorage.clear(); for (const k in all) localStorage.setItem(k, JSON.stringify(all[k])); }, all);
  const left = () => page.evaluate(() => window.SHOP.balance());
  await step(page, "To an empty one, just as it was", async () => {
    await wipe({});
    await bring(text);
    expect(await saved(page, "shop")).toEqual({ own: { birdbath: 8 }, use: ["birdbath"] });
    expect(await left()).toBe(8);
  });
  await step(page, "A second time changes nothing", async () => {
    await bring(text);
    expect(await left()).toBe(8);
  });
  await step(page, "When both spent the same petals, both things stay and nobody owes any", async () => {
    await wipe({ petals: { [DAY - 2]: 8, [DAY - 1]: 8 }, shop: { own: { cat: 15 }, use: ["cat"] } });
    await bring(text);
    expect(await saved(page, "shop")).toEqual({ own: { cat: 15, birdbath: 1 }, use: ["cat"] });
    expect(await left()).toBe(0);
    await finish(page, "x.html");
    expect(await left()).toBe(1);
  });
  await step(page, "A made-up copy can't bring in anything odd", async () => {
    await wipe({});
    await bring(await page.evaluate((day) => window.saves.pack({ petals: [day, "z"], shop: { own: { "<b>": 1, gnome: -5, cat: "x", constructor: 1, well: 1e9, beehive: 2 }, use: ["<b>", "gnome", "beehive", {}, "beehive"] } }), DAY - 1));
    expect(await saved(page, "petals")).toEqual({ [DAY - 1]: 8 });
    expect(await saved(page, "shop")).toEqual({ own: { beehive: 2 }, use: ["beehive"] });
  });
});

test("Damaged or unknown things in the shop's memory do no harm", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await start(page);
  for (const [petals, shop] of [["x", 7], [[1], []], [{ [DAY]: "x", a: 9 }, { own: null, use: "x" }], [{}, { own: { later: 3, birdbath: "x" }, use: ["later", null, "birdbath"] }]]) {
    await put(page, { petals, shop });
    for (const address of ["./", "shop.html", "quilt.html", "move.html"]) await page.goto(address);
    await page.goto("shop.html");
    await expect(page.locator(".item")).toHaveCount(await page.evaluate(() => window.SHOP.ALL.length));
  }
  expect(errors).toEqual([]);
});

test("The shop beside files saved before it", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await start(page, { petals: { [DAY - 1]: 8, [DAY - 2]: 8 }, shop: { own: { hearts: 6 }, use: ["hearts"] } });
  await step(page, "An older home page, which doesn't have the shop's file", async () => {
    await older(page, "", (s) => s.replace(/<script defer src="shop-things.js"><\/script>/, ""));
    await page.goto("./");
    await expect(page.locator("#today .one")).toHaveCount(3);
    await expect(page.locator("#ask")).toBeVisible();
    await page.unrouteAll();
  });
  await step(page, "An older daily.js and garden.js", async () => {
    await older(page, "daily.js", (s) => s.replace("CONFETTI: CONFETTI, MOST: MOST,", ""));
    await older(page, "garden.js", (s) => s.replace("last: last, ", ""));
    await page.goto("shop.html");
    await expect(purse(page)).toHaveText("You have 10 petals");
    await thing(page, "butterflies").click();
    await button(page, "Not now").click();
    await get(page, "birdbath");
    await page.unrouteAll();
  });
  expect(errors).toEqual([]);
});

test("The shop fits, with large text and on its side @tablet", async ({ page }) => {
  await start(page, { petals: { [DAY - 1]: 8, [DAY - 2]: 8 } });
  await page.goto("shop.html");
  const fits = () => page.evaluate(() => ({ page: document.documentElement.scrollWidth - innerWidth, cut: [].filter.call(document.querySelectorAll(".item,.purse,dialog[open] .play"), (b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent) }));
  for (const [size, wide, tall] of [["16px", 320, 568], ["30px", 390, 664], ["26px", 844, 390], ["17px", 1024, 768]]) await step(page, `${size} text on ${wide} by ${tall}`, async () => {
    await page.setViewportSize({ width: wide, height: tall });
    await page.evaluate((s) => { document.documentElement.style.fontSize = s; }, size);
    expect(await fits()).toEqual({ page: 0, cut: [] });
    await thing(page, "beehive").click();
    await button(page, /^Get it/).scrollIntoViewIfNeeded();
    await expect(button(page, /^Get it/)).toBeInViewport({ ratio: .9 });
    expect((await fits()).cut).toEqual([]);
    await page.locator("#sheet-close").click();
    await expect(sheet(page)).toBeHidden();
  });
});
