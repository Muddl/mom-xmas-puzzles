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
// Goes to the shelf something is on.
const go = async (page, id) => page.getByRole("radio", { name: await page.evaluate((i) => { const t = window.SHOP.find(i); return t.season && !(i in window.SHOP.mine().own) ? "Season" : t.kind.title; }, id) }).check();
async function get(page, id) {
  await go(page, id);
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
    await go(page, "birdbath");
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
    await go(page, "pinwheel");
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
    for (const id of ["berries", "nightsky", "leaves", "pinwheel", "beehive"]) { await go(page, id); await thing(page, id).click(); }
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
    await page.getByRole("radio", { name: "Garden" }).check();
    await expect(page.locator(".item")).toHaveCount(await page.evaluate(() => window.SHOP.ALL.filter((t) => t.kind.id === "garden" && !t.season).length));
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
    await go(page, "butterflies");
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
    await go(page, "beehive");
    await thing(page, "beehive").click();
    await button(page, /^Get it/).scrollIntoViewIfNeeded();
    await expect(button(page, /^Get it/)).toBeInViewport({ ratio: .9 });
    expect((await fits()).cut).toEqual([]);
    await page.locator("#sheet-close").click();
    await expect(sheet(page)).toBeHidden();
  });
});

test("Something is in season every day of the year, and it always comes back", async ({ page }) => {
  await start(page);
  await page.goto("shop.html");
  await step(page, "Each thing is drawn, with a name and a price of its own", async () => {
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
  await step(page, "Four years, a day at a time", async () => {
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
});

test("Something from a holiday is kept when the holiday is over @tablet", async ({ page }) => {
  await start(page, { petals: { [DAY - 1]: 8, [DAY - 2]: 8, [DAY - 3]: 8 } });
  const at = async (time) => { await page.clock.setFixedTime(new Date(time)); await page.goto("shop.html"); };
  const season = page.getByRole("radio", { name: "Season" }), garden = page.getByRole("radio", { name: "Garden" });
  await step(page, "On Halloween there's a ghost, and it says when it goes and that it comes back", async () => {
    await at("2027-10-31T20:00:00-04:00");
    await expect(season).toBeChecked();
    await expect(page.locator("#shelves")).toContainText("Here until November 2, and back every year. What you get is yours to keep.");
    await get(page, "ghost");
    await expect(page.locator("#scene [data-thing=ghost]")).toBeVisible();
  });
  await step(page, "On the last evening the jack-o’-lantern is still there", async () => {
    await at("2027-11-02T23:59:00-04:00");
    await expect(thing(page, "jackolantern")).toBeVisible();
  });
  await step(page, "Past midnight, tapping its button on a page left open does no harm", async () => {
    await thing(page, "jackolantern").click();
    await page.clock.setFixedTime(new Date("2027-11-03T00:01:00-04:00"));
    await button(page, /^Get it for/).click();
    await expect(sheet(page)).toBeHidden();
    await expect(purse(page)).toHaveText("You have 12 petals");
    await expect(thing(page, "jackolantern")).toHaveCount(0);
  });
  await step(page, "The ghost is still theirs, to put away and take out", async () => {
    await at("2027-12-10T12:00:00-05:00");
    await expect(page.locator("#scene [data-thing=ghost]")).toBeVisible();
    await garden.check();
    await expect(thing(page, "jackolantern")).toHaveCount(0);
    await thing(page, "ghost").click();
    await expect(thing(page, "ghost")).toContainText("Put away");
    await thing(page, "ghost").click();
    await page.goto("./");
    await expect(page.locator("#garden .ornament")).toHaveCount(1);
  });
  await step(page, "The jack-o’-lantern is back the next year, at the same price", async () => {
    await at("2028-10-01T00:01:00-04:00");
    await expect(thing(page, "jackolantern")).toContainText("8 petals");
    await expect(thing(page, "ghost")).toContainText("In your garden");
  });
});

test("Everything in the garden can be seen, seven at a time", async ({ page }) => {
  await start(page);
  const all = await page.evaluate(() => window.SHOP.ALL.filter((t) => t.kind.id === "garden").map((t) => t.id));
  const own = Object.fromEntries(all.map((id) => [id, 0]));
  await step(page, "Any seven stand apart from each other, on the hill", async () => {
    for (let n = 0; n < all.length; n++) {
      const use = Array.from({ length: 7 }, (_, i) => all[(n + i * 3) % all.length]);
      await put(page, { shop: { own, use } });
      await page.reload();
      const boxes = await page.locator("#garden .ornament").evaluateAll((things) => things.map((t) => { const b = t.getBoundingClientRect(), g = t.parentNode.getBoundingClientRect(); return [b.left - g.left, b.right - g.left, g.width]; }).sort((a, b) => a[0] - b[0]));
      expect(boxes).toHaveLength(7);
      expect(boxes[0][0]).toBeGreaterThanOrEqual(0);
      expect(boxes[6][1]).toBeLessThanOrEqual(boxes[6][2]);
      for (let i = 1; i < 7; i++) expect(boxes[i][0]).toBeGreaterThanOrEqual(boxes[i - 1][1] - 1);
    }
  });
  await step(page, "An eighth takes the place of the one that's been out longest, and says so", async () => {
    const use = all.slice(0, 7), next = all[7];
    await put(page, { shop: { own, use } });
    await page.goto("shop.html");
    await page.getByRole("radio", { name: "Garden" }).check();
    await thing(page, next).click();
    await expect(page.getByRole("status")).toContainText("The garden was full, so this one is put away for now: Pinwheel.");
    await expect(page.locator("#scene [data-thing]")).toHaveCount(7);
    expect((await saved(page, "shop")).use).toEqual([...use.slice(1), next]);
  });
});

test("Everything in the garden and the shop looks right together @tablet", async ({ page }) => {
  const own = (...ids) => ({ shop: { own: Object.fromEntries(ids.map((id) => [id, 1])), use: ids } });
  const flowers = Object.fromEntries(Array.from({ length: 24 }, (_, i) => [DAY - i, 3]));
  const boxes = (page, what) => page.locator(what).evaluateAll((all) => all.map((e) => { const b = e.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom }; }));
  await start(page, { garden: flowers, petals: { [DAY]: 8 }, ...own("beehive", "hedgehog", "pinwheel", "gnome", "birdbath", "cat", "well") });
  await step(page, "Seven things stand clear of the cottage, and the flowers hide no more than their feet", async () => {
    await expect(page.locator("#garden .ornament")).toHaveCount(7);
    const [hill] = await boxes(page, ".village"), wide = hill.right - hill.left;
    const things = await boxes(page, "#garden .ornament svg"), heads = await boxes(page, "#garden .row-0 svg");
    for (const t of things) {
      expect(t.right < hill.left + wide * .49 || t.left > hill.left + wide * .66, "beside the cottage").toBe(true);
      for (const f of heads) expect(f.top).toBeGreaterThan(t.top + (t.bottom - t.top) * .7);
    }
    for (const f of await boxes(page, "#garden i:not(.ornament) svg")) expect(f.right).toBeLessThanOrEqual(hill.right);
  });
  await step(page, "They stay there with very large text", async () => {
    const feet = async () => { // as a part of the width, which grows with the text on a wide screen
      const [hill] = await boxes(page, ".village"), [thing] = await boxes(page, "#garden .ornament svg");
      return (hill.bottom - thing.bottom) / (hill.right - hill.left);
    };
    const before = await feet();
    await page.evaluate(() => { document.documentElement.style.fontSize = "30px"; });
    expect(Math.abs(await feet() - before)).toBeLessThan(.01);
    await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
  });
  await step(page, "The pinwheel turns, and stops with animations off", async () => {
    const moving = () => page.locator(".ornament .spins").evaluate((g) => getComputedStyle(g).animationName);
    expect(await moving()).toBe("spin");
    await put(page, { animations: false });
    await page.reload();
    expect(await moving()).toBe("none");
    await put(page, { animations: true });
  });
  await step(page, "The grass is green on every holiday, in light and dark", async () => {
    for (const day of ["2027-02-14", "2027-07-04", "2027-10-31", "2027-12-31"]) for (const colors of ["light", "dark"]) {
      await page.clock.setFixedTime(new Date(day + "T12:00:00-05:00"));
      await put(page, { colors });
      await page.reload();
      await expect(page.locator("#today .one")).toHaveCount(3);
      const [r, g, b] = await page.locator(".village > path[fill='var(--sage)']").last().evaluate((p) => getComputedStyle(p).fill.match(/\d+/g).map(Number));
      expect(g > r && g > b, `${day} ${colors}: ${r} ${g} ${b}`).toBe(true);
    }
  });
  await step(page, "The moon is only out in dark colors", async () => {
    const moon = () => page.locator(".village > g").first().evaluate((g) => getComputedStyle(g).fill);
    expect(await moon()).not.toBe("none");
    await put(page, { colors: "light" });
    await page.reload();
    expect(await moon()).toBe("none");
  });
  await step(page, "No name in the shop breaks in the middle of a word", async () => {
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
  await step(page, "Beside an older list of things, they still stand apart in the shop", async () => {
    await older(page, "shop-things.js", (code) => code.replace(", spot: SPOTS.indexOf(near)", ""));
    await page.goto("shop.html");
    const lefts = (await boxes(page, "#scene [data-thing] svg")).map((b) => Math.round(b.left));
    expect(new Set(lefts).size).toBe(7);
    await page.unroute("**/shop-things.js");
  });
  await step(page, "A patterned back is left plain in Picture Pairs, and the usual one keeps its picture", async () => {
    await put(page, own("strawberries"));
    await page.goto("pairs.html");
    await expect(page.locator(".reverse svg").first()).toBeHidden();
    await put(page, own());
    await page.reload();
    await expect(page.locator(".reverse svg").first()).toBeVisible();
  });
});

test("On a wide screen, today's three stops above the list at the bottom", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await start(page);
  await step(page, "It stays in view on the way down", async () => {
    await page.evaluate(() => scrollTo(0, 400));
    await expect(page.locator("#today .one").first()).toBeInViewport();
  });
  await step(page, "At the bottom, nothing covers Options", async () => {
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const card = await page.locator(".today-card").boundingBox(), foot = await page.locator("footer").boundingBox();
    expect(card.y + card.height).toBeLessThanOrEqual(foot.y);
    await button(page, "Options").click();
    await expect(sheet(page)).toBeVisible();
  });
});

test("A card turns over, and is plain to see afterward", async ({ page }) => {
  await start(page, { shop: { own: { tulips: 8 }, use: ["tulips"] } });
  await page.goto("cards.html?game=solitaire");
  await page.locator(".card.down:not(:disabled)").last().click();
  const turned = page.locator(".card.turned");
  await step(page, "Its own back narrows away", async () => {
    await expect(turned).toHaveCount(1);
    expect(await turned.evaluate((c) => getComputedStyle(c, "::after").backgroundImage)).toContain("svg");
  });
  await step(page, "Then only its face is left", () => expect.poll(() => turned.evaluate((c) => getComputedStyle(c, "::after").transform)).toBe("matrix(0, 0, 0, 1, 0, 0)"));
});

test("Petals open out when something is right, and only then @tablet", async ({ page }) => {
  await start(page);
  // Counts them as they're made, since each is gone in under a second.
  await page.addInitScript(() => {
    window.petalsSeen = 0;
    new MutationObserver((all) => all.forEach((m) => m.addedNodes.forEach((n) => { if (n.className === "sparkle") { window.petalsSeen++; window.catches = getComputedStyle(n).pointerEvents !== "none"; } }))).observe(document, { childList: true, subtree: true });
  });
  const seen = () => page.evaluate(() => window.petalsSeen);
  // Answers until the wanted kind comes up, and says how many petals that brought.
  const answer = async (right) => {
    for (;;) {
      const before = await seen();
      await page.locator("#answers button").first().click();
      await page.waitForTimeout(150);
      const won = !(await page.locator("#answers .wrong").count()), came = await seen() - before;
      if (won === right) return came;
      await page.locator("#on").click();
      if (!(await page.locator("#answers button").count())) await page.locator("#next").click();
    }
  };
  await page.goto("trivia.html");
  await step(page, "A right answer in Trivia", async () => {
    expect(await answer(true)).toBeGreaterThan(5);
    expect(await page.evaluate(() => window.catches)).toBe(false);
    await expect(page.locator(".sparkle")).toHaveCount(0);
  });
  await step(page, "A wrong one brings none", async () => {
    await page.evaluate(() => localStorage.removeItem("trivia"));
    await page.reload();
    expect(await answer(false)).toBe(0);
  });
  await step(page, "A pair in Picture Pairs", async () => {
    await page.goto("pairs.html");
    const pair = async () => {
      const looks = await page.locator("#board button").evaluateAll((all) => all.map((b) => b.innerHTML)), i = looks.findIndex((l, n) => looks.indexOf(l, n + 1) > 0);
      await page.locator("#board button").nth(i).click();
      await page.locator("#board button").nth(looks.indexOf(looks[i], i + 1)).click();
      await expect(page.locator("#say")).toContainText("A pair!");
    };
    await pair();
    await expect.poll(seen).toBeGreaterThan(10);
    await expect(page.locator(".sparkle")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await put(page, { animations: false, pairs: null });
    await page.reload();
    await pair();
    await page.waitForTimeout(600);
    expect(await seen()).toBe(0);
  });
});

test("The garden comes up as you reach it, and a new tick lands @tablet", async ({ page }) => {
  await start(page, { garden: Object.fromEntries(Array.from({ length: 9 }, (_, i) => [DAY - i - 1, 1])) });
  const sizes = () => page.locator("#garden .flower").evaluateAll((all) => all.map((f) => Number(getComputedStyle(f).opacity)));
  await step(page, "The flowers wait while they're out of sight", async () => {
    await expect(page.locator("#garden .flower")).toHaveCount(9);
    await page.waitForTimeout(1200);
    expect(Math.max(...await sizes())).toBeLessThan(.1);
  });
  await step(page, "Then every one comes up", async () => {
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await expect.poll(async () => Math.min(...await sizes())).toBe(1);
  });
  await step(page, "Nothing lands on a page that's only opened again", async () => {
    await page.reload();
    await expect(page.locator("#today .one")).toHaveCount(3);
    await expect(page.locator(".landing")).toHaveCount(0);
  });
  await step(page, "The tick for a puzzle just finished lands, once", async () => {
    await page.evaluate((day) => localStorage.setItem("finished", JSON.stringify({ day, urls: [document.querySelector("#today .one").getAttribute("href").replace("./", "")] })), DAY);
    await page.reload();
    await expect(page.locator("#today .got .landing")).toHaveCount(1);
    await page.reload();
    await expect(page.locator("#today .got")).toHaveCount(1);
    await expect(page.locator(".landing")).toHaveCount(0);
  });
  await step(page, "With animations off, the flowers are simply there", async () => {
    await put(page, { animations: false });
    await page.reload();
    await expect(page.locator("#garden .flower")).toHaveCount(10);
    expect(Math.min(...await sizes())).toBe(1);
  });
});

test("Something new lands on the hill, and the petals count down", async ({ page }) => {
  await start(page, { petals: { [DAY]: 8, [DAY - 1]: 8 } });
  await page.goto("shop.html");
  await get(page, "gnome");
  const left = await page.evaluate(() => window.SHOP.balance());
  await step(page, "The number stops where it should", () => expect(purse(page)).toHaveText(`You have ${left} petal${left === 1 ? "" : "s"}`));
  await step(page, "And it stays there", async () => {
    await page.waitForTimeout(600);
    await expect(purse(page)).toHaveText(`You have ${left} petal${left === 1 ? "" : "s"}`);
    await expect(page.locator('#scene [data-thing="gnome"]')).toBeVisible();
  });
});
