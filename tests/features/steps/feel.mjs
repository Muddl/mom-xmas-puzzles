// The small movements that make finishing something feel good: what sets them off, that they end, and that they're never in the way.
import { expect, Given, When, Then } from "./setup.mjs";

const DAY = Date.UTC(2027, 2, 3) / 864e5;
const button = (page, name) => page.getByRole("button", { name });
const put = (page, all) => page.evaluate((all) => { for (const k in all) localStorage.setItem(k, JSON.stringify(all[k])); }, all);

const moved = (page, name) => page.evaluate((name) => window.moved.filter((m) => m.name.split(" ").includes(name)), name);
const forget = (page) => page.evaluate(() => { window.moved = []; });

// Since most of what moves is over in half a second.
Given("a note is kept of everything that moves", ({ page }) => page.addInitScript(() => {
  window.moved = [];
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (steps, how) { window.moved.push({ name: String(this.className?.baseVal ?? this.className ?? ""), delay: how.delay || 0 }); return animate.call(this, steps, how); };
}));

Then("every card game is dealt out in about a second", async ({ page }) => {
  for (const game of ["solitaire", "freecell", "peaks", "scorpion"]) {
    await page.goto(`cards.html?game=${game}`);
    expect((await moved(page, "card")).length).toBeGreaterThan(20);
    expect(Math.max(...(await moved(page, "card")).map((m) => m.delay))).toBeLessThan(600);
  }
});
Then("a touch in the middle of the deal still counts", async ({ page }) => {
  await page.goto("cards.html?game=solitaire");
  await page.locator(".card.down:not(:disabled)").last().dispatchEvent("pointerdown", { pointerId: 1, isPrimary: true });
  expect(await page.evaluate(() => document.getAnimations().filter((a) => !a.animationName && !a.transitionProperty && a.effect.target.className.includes("card")).length)).toBe(0);
});
Then("a real tap during the deal lands on the card that belongs under the finger", async ({ page }) => {
  await page.goto("cards.html?game=freecell");
  await button(page, "New game").click();
  // Where the last card of the first column will be, though it may still be on its way there.
  const last = await page.evaluate(() => {
    const spot = (c) => new DOMMatrix(c.style.transform), box = document.getElementById("table").getBoundingClientRect();
    const card = [...document.querySelectorAll(".card:not([hidden])")].filter((c) => spot(c).e < 5).sort((a, b) => spot(b).f - spot(a).f)[0];
    return { card: card.dataset.card, x: box.left + spot(card).e + 15, y: box.top + spot(card).f + 25 };
  });
  await page.mouse.move(last.x, last.y);
  await page.mouse.down();
  expect(await page.evaluate(() => [...document.querySelectorAll(".card")].filter((c) => c.hasPointerCapture(1)).map((c) => c.dataset.card))).toEqual([last.card]);
  await page.mouse.up();
  await expect(button(page, "Undo")).toBeEnabled(); // so it made its move
});
Then("a game already begun is just there", async ({ page }) => {
  await page.goto("cards.html?game=solitaire");
  await page.locator(".card.down:not(:disabled)").last().click();
  await page.reload();
  await expect(page.locator(".card:visible").first()).toBeVisible();
  expect((await moved(page, "card")).length).toBe(0);
});
Then("with animations off, so is a new one", async ({ page }) => {
  await put(page, { animations: false });
  await button(page, "New game").click();
  await page.reload();
  await forget(page);
  await button(page, "Today’s game").click();
  await button(page, "New game").click();
  expect(await moved(page, "card")).toEqual([]);
});

// One move from winning Solitaire.
const lastCard = { homes: [13, 13, 13, 12], cols: [[51], [], [], [], [], [], []], down: [0, 0, 0, 0, 0, 0, 0], waste: [], stock: [], moves: 90, day: DAY };
Given("they are back at a game of Solitaire they have just won", async ({ page }) => {
  await page.goto("cards.html?game=solitaire");
  await put(page, { "cards-solitaire": { state: lastCard, past: [lastCard], helped: 0, kept: null } });
  await page.reload();
  await expect(page.locator(".note-done")).toContainText("You won!");
});
Then("there are petals for the suit, and the four kings bow", async ({ page }) => {
  await expect.poll(async () => (await moved(page, "sparkle")).length).toBeGreaterThan(5);
  expect((await moved(page, "card")).length).toBeGreaterThanOrEqual(4);
});
Then("every card ends up square on its pile", ({ page }) => expect.poll(() => page.locator('[data-card="48"],[data-card="51"]').evaluateAll((all) => all.every((c) => getComputedStyle(c).transform === new DOMMatrix(c.style.transform).toString()))).toBe(true));
Then("coming back to it doesn't start it over", async ({ page }) => {
  await page.reload();
  await expect(page.locator(".note-done")).toBeVisible();
  await page.waitForTimeout(500);
  expect((await moved(page, "sparkle")).length + (await moved(page, "card")).length).toBe(0);
});

Then("finishing Word Quilt spreads out from the last patch", async ({ page }) => {
  await page.goto("quilt.html");
  for (let n = 0; n < 120 && await page.locator("#hint").isVisible(); n++) await page.locator("#hint").click();
  await expect(page.locator(".note-done")).toBeVisible();
  const waits = (await moved(page, "set")).map((m) => m.delay).slice(-21);
  expect(Math.min(...waits)).toBe(0);
  expect(Math.max(...waits)).toBeCloseTo(480, 0);
  expect(new Set(waits.map(Math.round)).size).toBeGreaterThan(5);
});
Then("finishing Picture Pairs spreads out from the last pair", async ({ page }) => {
  await page.goto("pairs.html");
  const looks = await page.locator("#board button").evaluateAll((all) => all.map((b) => b.innerHTML));
  for (let i = 0; i < looks.length; i++) {
    const other = looks.indexOf(looks[i], i + 1);
    if (other < 0) continue;
    if (await page.locator("#board .found").count() === 18) await forget(page);
    await page.locator("#board button").nth(i).click();
    await page.locator("#board button").nth(other).click();
  }
  await expect(page.locator(".note-done")).toBeVisible();
  const waits = (await moved(page, "found")).map((m) => m.delay);
  expect(Math.max(...waits)).toBeCloseTo(480, 0);
});

const pair = (page) => page.evaluate(() => {
  const free = [...document.querySelectorAll("#table [data-cell]:not([hidden]):not(.held)")], name = (b) => b.getAttribute("aria-label").split(",")[0];
  for (const a of free) for (const b of free) if (a !== b && name(a) === name(b)) return [a.dataset.cell, b.dataset.cell];
});
const left = (page) => page.locator("#say").textContent().then((words) => parseInt(words, 10));
When("they match three pairs without waiting", async ({ page, kept }) => {
  kept.before = await left(page);
  for (let n = 0; n < 3; n++) for (const cell of await pair(page)) await page.locator(`#table [data-cell="${cell}"]`).click();
});
Then("all three pairs are gone", async ({ page, kept }) => {
  expect(await left(page)).toBe(kept.before - 3);
  await expect(page.locator(".leaving")).toHaveCount(0);
});

const light = (page) => page.locator("#board").evaluate((b) => getComputedStyle(b, "::after").animationName);
Then("no light passes over it yet", async ({ page }) => expect(await light(page)).toBe("none"));
When("they put in every piece", async ({ page }) => {
  for (let n = 0; n < 80 && await page.locator("#help").isVisible(); n++) await page.locator("#help").click();
  await expect(page.locator(".note-done")).toBeVisible();
});
Then("a light passes over it", async ({ page }) => expect(await light(page)).toBe("glint"));
Then("with animations off, no light does", async ({ page }) => {
  await put(page, { animations: false });
  await page.reload();
  await expect(page.locator(".note-done")).toBeVisible();
  expect(await light(page)).toBe("none");
});

Given("they have a full garden, in the dark look", async ({ page }) => {
  await page.goto("./");
  await put(page, { garden: Object.fromEntries(Array.from({ length: 24 }, (_, i) => [DAY - i, 3])), colors: "dark" });
  await page.reload();
});
const parts = { "the smoke": ".smoke circle", "the flowers": "#garden .row-0", "a butterfly": ".wings", "the stars": ".village > g > g", "the sun": ".everyday > g" };
const animations = (page) => page.evaluate((parts) => Object.values(parts).map((p) => getComputedStyle(document.querySelector(p)).animationName), parts);
Then("there is smoke, a breeze, wings, stars and the sun", async ({ page }) => expect(await animations(page)).toEqual(["puff", "breeze", "flap", "twinkle", "beam"]));
Then("nothing leans off the side of the page", async ({ page }) => {
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  for (let n = 0; n < 6; n++) {
    expect(await page.evaluate(() => { const hill = document.querySelector(".ground").getBoundingClientRect(); return [...document.querySelectorAll("#garden i")].every((i) => { const b = i.getBoundingClientRect(); return b.left >= hill.left - 1 && b.right <= hill.right + 1; }); })).toBe(true);
    await page.waitForTimeout(400);
  }
});
Then("one switch stops it all", async ({ page }) => {
  await put(page, { animations: false });
  await page.reload();
  expect(await animations(page)).toEqual(["none", "none", "none", "none", "none"]);
});
