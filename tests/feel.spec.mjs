// The small movements that make finishing something feel good: what sets them off, that they end, and that they're never in the way.
import { test, expect, step } from "./helpers.mjs";

const NOON = "2027-03-03T12:00:00-05:00", DAY = Date.UTC(2027, 2, 3) / 864e5;
const button = (page, name) => page.getByRole("button", { name });
const put = (page, all) => page.evaluate((all) => { for (const k in all) localStorage.setItem(k, JSON.stringify(all[k])); }, all);

// Keeps a note of everything that's set moving, since most of it is over in half a second.
async function start(page) {
  await page.clock.setFixedTime(new Date(NOON));
  await page.addInitScript(() => {
    window.moved = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (steps, how) { window.moved.push({ name: String(this.className?.baseVal ?? this.className ?? ""), delay: how.delay || 0 }); return animate.call(this, steps, how); };
  });
}
const moved = (page, name) => page.evaluate((name) => window.moved.filter((m) => m.name.split(" ").includes(name)), name);
const forget = (page) => page.evaluate(() => { window.moved = []; });

// One move from winning Solitaire.
const lastCard = { homes: [13, 13, 13, 12], cols: [[51], [], [], [], [], [], []], down: [0, 0, 0, 0, 0, 0, 0], waste: [], stock: [], moves: 90, day: DAY };

test("A new game of cards is dealt out, and one on the go isn't @tablet", async ({ page }) => {
  await start(page);
  for (const game of ["solitaire", "freecell", "peaks", "scorpion"]) await step(page, `Dealt in ${game}, in about a second`, async () => {
    await page.goto(`cards.html?game=${game}`);
    expect((await moved(page, "card")).length).toBeGreaterThan(20);
    expect(Math.max(...(await moved(page, "card")).map((m) => m.delay))).toBeLessThan(600);
  });
  await step(page, "A touch in the middle of the deal still counts", async () => {
    await page.goto("cards.html?game=solitaire");
    await page.locator(".card.down:not(:disabled)").last().dispatchEvent("pointerdown", { pointerId: 1, isPrimary: true });
    expect(await page.evaluate(() => document.getAnimations().filter((a) => !a.animationName && !a.transitionProperty && a.effect.target.className.includes("card")).length)).toBe(0);
  });
  await step(page, "So does a real tap, on the card that belongs under the finger", async () => {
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
  await step(page, "A game already begun is just there", async () => {
    await page.goto("cards.html?game=solitaire");
    await page.locator(".card.down:not(:disabled)").last().click();
    await page.reload();
    await expect(page.locator(".card:visible").first()).toBeVisible();
    expect((await moved(page, "card")).length).toBe(0);
  });
  await step(page, "And with animations off, so is a new one", async () => {
    await put(page, { animations: false });
    await button(page, "New game").click();
    await page.reload();
    await forget(page);
    await button(page, "Today’s game").click();
    await button(page, "New game").click();
    expect(await moved(page, "card")).toEqual([]);
  });
});

test("The last card home is a small occasion", async ({ page }) => {
  await start(page);
  await page.goto("cards.html?game=solitaire");
  await put(page, { "cards-solitaire": { state: lastCard, past: [lastCard], helped: 0, kept: null } });
  await page.reload();
  await expect(page.locator(".note-done")).toContainText("You won!");
  await step(page, "Petals for the suit, and the four kings bow", async () => {
    await expect.poll(async () => (await moved(page, "sparkle")).length).toBeGreaterThan(5);
    expect((await moved(page, "card")).length).toBeGreaterThanOrEqual(4);
  });
  await step(page, "Every card ends up square on its pile", () => expect.poll(() => page.locator('[data-card="48"],[data-card="51"]').evaluateAll((all) => all.every((c) => getComputedStyle(c).transform === new DOMMatrix(c.style.transform).toString()))).toBe(true));
  await step(page, "Coming back to it doesn't start it over", async () => {
    await page.reload();
    await expect(page.locator(".note-done")).toBeVisible();
    await page.waitForTimeout(500);
    expect((await moved(page, "sparkle")).length + (await moved(page, "card")).length).toBe(0);
  });
});

test("The last move of a puzzle spreads across the board @tablet", async ({ page }) => {
  await start(page);
  const hints = async () => { for (let n = 0; n < 120 && await page.locator("#hint").isVisible(); n++) await page.locator("#hint").click(); };
  await step(page, "In Word Quilt, starting from the last patch", async () => {
    await page.goto("quilt.html");
    await hints();
    await expect(page.locator(".note-done")).toBeVisible();
    const waits = (await moved(page, "set")).map((m) => m.delay).slice(-21);
    expect(Math.min(...waits)).toBe(0);
    expect(Math.max(...waits)).toBeCloseTo(480, 0);
    expect(new Set(waits.map(Math.round)).size).toBeGreaterThan(5);
  });
  await step(page, "In Picture Pairs", async () => {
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
});

test("Two matching tiles meet and are gone, and the next tap doesn't wait", async ({ page }) => {
  await start(page);
  await page.goto("tiles.html");
  const pair = () => page.evaluate(() => {
    const free = [...document.querySelectorAll("#table [data-cell]:not([hidden]):not(.held)")], name = (b) => b.getAttribute("aria-label").split(",")[0];
    for (const a of free) for (const b of free) if (a !== b && name(a) === name(b)) return [a.dataset.cell, b.dataset.cell];
  });
  const left = () => page.locator("#say").textContent().then((words) => parseInt(words, 10)), before = await left();
  for (let n = 0; n < 3; n++) for (const cell of await pair()) await page.locator(`#table [data-cell="${cell}"]`).click();
  expect(await left()).toBe(before - 3);
  await expect(page.locator(".leaving")).toHaveCount(0);
});

test("A light passes over a finished jigsaw", async ({ page }) => {
  await start(page);
  await page.goto("jigsaw.html");
  const light = () => page.locator("#board").evaluate((b) => getComputedStyle(b, "::after").animationName);
  expect(await light()).toBe("none");
  for (let n = 0; n < 80 && await page.locator("#help").isVisible(); n++) await page.locator("#help").click();
  await expect(page.locator(".note-done")).toBeVisible();
  expect(await light()).toBe("glint");
  await put(page, { animations: false });
  await page.reload();
  await expect(page.locator(".note-done")).toBeVisible();
  expect(await light()).toBe("none");
});

test("The hill is never quite still, unless animations are off @tablet", async ({ page }) => {
  await start(page);
  await page.goto("./");
  await put(page, { garden: Object.fromEntries(Array.from({ length: 24 }, (_, i) => [DAY - i, 3])), colors: "dark" });
  await page.reload();
  const parts = { "the smoke": ".smoke circle", "the flowers": "#garden .row-0", "a butterfly": ".wings", "the stars": ".village > g > g", "the sun": ".everyday > g" };
  const names = () => page.evaluate((parts) => Object.values(parts).map((p) => getComputedStyle(document.querySelector(p)).animationName), parts);
  await step(page, "Smoke, a breeze, wings, stars and the sun", async () => expect(await names()).toEqual(["puff", "breeze", "flap", "twinkle", "beam"]));
  await step(page, "Nothing leans off the side of the page", async () => {
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    for (let n = 0; n < 6; n++) {
      expect(await page.evaluate(() => { const hill = document.querySelector(".ground").getBoundingClientRect(); return [...document.querySelectorAll("#garden i")].every((i) => { const b = i.getBoundingClientRect(); return b.left >= hill.left - 1 && b.right <= hill.right + 1; }); })).toBe(true);
      await page.waitForTimeout(400);
    }
  });
  await step(page, "One switch stops it all", async () => {
    await put(page, { animations: false });
    await page.reload();
    expect(await names()).toEqual(["none", "none", "none", "none", "none"]);
  });
});

test("The neighbors in Cozy Mystery have faces, and whoever did it is shown at the end @tablet", async ({ page }) => {
  await start(page, "2027-02-03");
  await page.goto("mystery.html");
  await step(page, "Every neighbor, place and thing has its picture, in any mystery", async () => {
    for (let n = 0; n < 12; n++) {
      await expect(page.locator("#board .who svg")).toHaveCount(4);
      await expect(page.locator("#board .item svg")).toHaveCount(8);
      await button(page, "New mystery").or(button(page, "Today’s mystery")).click();
    }
    await page.evaluate(() => localStorage.removeItem("mystery"));
    await page.reload();
  });
  await step(page, "The ✕s that a ✓ fills in come one after another", async () => {
    await page.locator("#board button").nth(0).click();
    await page.locator("#board button").nth(0).click();
    const marks = await page.evaluate(() => document.getAnimations().filter((a) => a.effect.target.matches?.("#board .no svg")).map((a) => a.effect.getTiming().delay));
    expect(marks.length).toBe(6);
    expect(new Set(marks).size).toBeGreaterThan(1);
  });
  await step(page, "A line is drawn through a clue that's crossed off", async () => {
    const line = page.locator("#clues button span span").first();
    await expect(line).toHaveCSS("background-size", "0px 1.5px");
    await page.locator("#clues button").first().click();
    await expect(line).toHaveCSS("background-size", "100% 1.5px");
  });
  await step(page, "Whoever did it is on the note, the same face as in the grid", async () => {
    while (await button(page, "Hint").isVisible()) await button(page, "Hint").click();
    const face = (at) => page.locator(at).evaluate((n) => n.innerHTML);
    expect(await face(".note-done svg.culprit")).toBe(await face("#board .who.did svg"));
  });
});

test("Cozy Mystery beside files saved before it had pictures", async ({ page }) => {
  await page.route("**/mystery-art.js", (route) => route.abort());
  await page.goto("mystery.html");
  while (await button(page, "Hint").isVisible()) await button(page, "Hint").click();
  await expect(page.locator(".note-done strong")).toContainText("It was");
  await expect(page.locator(".note-done svg")).toBeVisible();
});
