import { Then, expect } from "./setup.mjs";
import { step, follow } from "../../helpers.mjs";
import { button, at } from "./tools.mjs";

// What's on each card, found the way a person would: turn over two, look, and remember.
async function lookAtAll(page) {
  const cards = page.locator("#board button"), names = [];
  for (let i = 0; i < 20; i++) {
    if (!/face down/.test(await cards.nth(i).getAttribute("aria-label"))) { names[i] = null; continue; }
    await cards.nth(i).click();
    names[i] = (await cards.nth(i).getAttribute("aria-label")).split(", ")[1];
  }
  return names;
}

Then("there are twenty cards, all face down, and all on the screen", async ({ page, kept }) => {
  kept.cards = page.locator("#board button");
  kept.up = page.locator("#board .up");
  await expect(kept.cards).toHaveCount(20);
  await expect(kept.up).toHaveCount(0);
  const last = await kept.cards.last().boundingBox();
  expect(last.y + last.height).toBeLessThan(page.viewportSize().height);
});

Then("a peek shows them all for a moment", async ({ page, kept }) => {
  await button(page, "Peek at them all").click();
  await expect(kept.up).toHaveCount(20);
  kept.names = await kept.cards.evaluateAll((all) => all.map((b) => b.getAttribute("aria-label").split(", ")[1]));
  expect(new Set(kept.names).size).toBe(10);
  for (const name of kept.names) expect(kept.names.filter((n) => n === name)).toHaveLength(2);
  await expect(kept.up).toHaveCount(0);
});

Then("two cards that don't match turn back over", async ({ page, kept }) => {
  kept.other = (i) => kept.names.indexOf(kept.names[i], i + 1);
  kept.odd = kept.names.findIndex((n, i) => i && n !== kept.names[0]);
  await kept.cards.nth(0).click();
  await kept.cards.nth(kept.odd).click();
  await expect(page.locator("#say")).toContainText("Not a pair.");
  await expect(kept.up).toHaveCount(2);
  await expect(kept.up).toHaveCount(0);
});

Then("two cards that match stay, and are still there after coming back", async ({ page, kept }) => {
  await kept.cards.nth(0).click();
  await kept.cards.nth(kept.other(0)).click();
  await expect(page.locator("#say")).toContainText("A pair! 9 to go.");
  await page.reload();
  await expect(page.locator("#board .found")).toHaveCount(2);
});

Then("finding all the pairs finishes the game", async ({ page, kept }) => {
  for (let i = 1; i < 20; i++) if (kept.other(i) > 0) {
    await kept.cards.nth(i).click();
    await kept.cards.nth(kept.other(i)).click();
  }
  await expect(page.locator(".note-done strong")).toHaveText("You found them all! Well done, Amy.");
  await button(page, "Share how it went").click();
  expect((await page.evaluate(() => window.shared)).text).toMatch(/^Picture Pairs, Feb 2\n🔎 10 pairs in 11 turns, 1 peek\nhttps?:.+pairs\.html$/u);
});

Then("another kind of puzzle is one tap away", async ({ page }) => {
  const next = page.locator(".note-done").getByRole("link", { name: /^Next: / });
  const name = (await next.textContent()).replace("Next: ", "");
  await follow(page, next);
  await expect(page.locator("h1")).toHaveText(name);
});

Then("Christmas and other holidays have their own pictures on the cards", async ({ page }) => {
  for (const [day, some] of [["2026-12-24", ["Stocking", "Candy cane", "Snowflake", "Snowman", "Gingerbread", "Bell", "Holly", "Mitten", "Candle", "Ornament", "Present"]], ["2027-02-14", ["Heart", "Rose"]], ["2027-10-31", ["Bat", "Ghost"]]]) await step(page, day, async () => {
    await at(page, day + "T10:00:00-05:00");
    await page.goto("pairs.html");
    await button(page, "Peek at them all").click();
    const names = await page.locator("#board button").evaluateAll((all) => all.map((b) => b.getAttribute("aria-label").split(", ")[1]));
    expect(new Set(names).size).toBe(10);
    expect(new Set(names.filter((n) => some.includes(n))).size).toBeGreaterThanOrEqual(Math.min(8, some.length));
  });
});

Then("tapping quickly through every card never leaves one stuck", async ({ page, kept }) => {
  kept.names = await lookAtAll(page); // never waits for the last two to turn back
  expect(kept.names.filter(Boolean).length).toBeGreaterThan(17);
  await expect(page.locator("#board .up:not(.found)")).toHaveCount(0);
});
