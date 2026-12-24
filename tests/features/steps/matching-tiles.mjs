import { Then, expect } from "./setup.mjs";
import { sheet, button, at, settled } from "./tools.mjs";

// What can be seen on the table: { name, at, free }. Tiles on their way out have no data-cell.
const tiles = (page) => page.locator("#table [data-cell]:visible").evaluateAll((all) => all.map((b) => {
  const [name, ...rest] = b.getAttribute("aria-label").split(", ");
  return { name, at: b.dataset.cell, free: !rest.includes("held in") };
}));
const tileAt = (page, at) => page.locator(`#table [data-cell="${at}"]`);
const matching = (all) => {
  const free = all.filter((t) => t.free);
  for (const a of free) for (const b of free) if (a !== b && a.name === b.name) return [a, b];
};

Then("the tiles are all on the screen", async ({ page, kept }) => {
  await settled(page);
  kept.pairs = Number(/^(\d+) pairs to go\.$/.exec(await page.locator("#say").textContent())[1]);
  for (const box of await page.locator("#table button:visible").evaluateAll((all) => all.map((b) => b.getBoundingClientRect().toJSON()))) {
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(page.viewportSize().width);
    expect(box.bottom).toBeLessThanOrEqual(page.viewportSize().height);
    expect(box.width).toBeGreaterThanOrEqual(44);
  }
});

Then("a tile with others on both sides says it's held in", async ({ page }) => {
  await tileAt(page, (await tiles(page)).find((t) => !t.free).at).click();
  await expect(page.locator("#say")).toContainText("held in");
  await expect(page.locator("#table .chosen")).toHaveCount(0);
});

Then("two different tiles don't go, and the second is the one picked", async ({ page, kept }) => {
  const free = (await tiles(page)).filter((t) => t.free), other = free.find((t) => t.name !== free[0].name);
  await tileAt(page, free[0].at).click();
  await tileAt(page, other.at).click();
  await expect(page.locator("#table .chosen")).toHaveAttribute("data-cell", other.at);
  await tileAt(page, other.at).click();
  await expect(page.locator("#table .chosen")).toHaveCount(0);
  await expect(page.locator("#say")).toHaveText(`${kept.pairs} pairs to go.`);
});

Then("two the same are cleared away", async ({ page, kept }) => {
  const two = matching(await tiles(page));
  for (const t of two) await tileAt(page, t.at).click();
  await expect(page.locator("#say")).toHaveText(`${kept.pairs - 1} pairs to go.`);
  expect((await tiles(page)).some((t) => t.name === two[0].name)).toBe(false);
});

Then("Safari doesn't focus what's tapped, and no other tile gets a ring for it", async ({ page }) => {
  const two = matching(await tiles(page));
  await page.evaluate((two) => {
    document.activeElement.blur();
    two.forEach((t) => document.querySelector(`#table [data-cell="${t.at}"]`).click());
  }, two);
  await expect(page.locator("#table :focus")).toHaveCount(0);
});

Then("with a keyboard, they carry on from the nearest tile", async ({ page }) => {
  for (const t of matching(await tiles(page))) {
    await tileAt(page, t.at).focus();
    await page.keyboard.press("Enter");
  }
  await expect(page.locator("#table :focus")).toHaveCount(1);
});

Then("a hint shows two that match", async ({ page }) => {
  await button(page, "Give me a hint").click();
  const two = page.locator("#table .nudge");
  await expect(two).toHaveCount(2);
  const names = await two.evaluateAll((all) => all.map((b) => b.getAttribute("aria-label").split(",")[0]));
  expect(names[0]).toBe(names[1]);
});

Then("they remember how the tiles lie", async ({ page, kept }) => {
  kept.before = await tiles(page);
});

Then("the tiles are just as they left them", async ({ page, kept }) => {
  await expect(await tiles(page)).toEqual(kept.before);
});

Then("clearing the rest finishes it", async ({ page, kept }) => {
  for (let n = kept.pairs - 3; n > 0; n--) for (const t of matching(await tiles(page))) await tileAt(page, t.at).click();
  await expect(page.locator("#say strong")).toHaveText("You cleared every tile! Merry Christmas, Amy.");
  await button(page, "Share how it went").click();
  expect((await page.evaluate(() => window.shared)).text).toMatch(new RegExp(`^Matching Tiles, Dec 28\\n.+\\nAll ${kept.pairs} pairs, 1 hint\\nhttps?:.+tiles\\.html$`, "u"));
});

Then("the note about the tiles is still there when they come back", async ({ page }) => {
  await expect(page.locator("#say strong")).toContainText("You cleared every tile!");
});

Then("there are always more tiles", async ({ page }) => {
  await button(page, "New tiles").click();
  await expect(page.locator("#day")).toHaveText(/^An extra one/);
  await expect(page.locator("#table button:visible").first()).toBeVisible();
});

Then("the menu remembers they finished today's set of tiles", async ({ page }) => {
  await expect(sheet(page).locator(".puzzle").filter({ hasText: "Matching Tiles" })).toContainText("Finished today");
});

Then("today's tiles are one tap away from an extra set, even after leaving", async ({ page, kept }) => {
  for (const t of matching(await tiles(page))) await tileAt(page, t.at).click();
  kept.todays = await tiles(page);
  await button(page, "New tiles").click();
  await expect(page.locator("#day")).toHaveText(/^An extra one/);
  await page.reload();
  await button(page, "Today’s tiles").click();
  await expect(page.locator("#day")).toHaveText(/^Today’s/);
  expect(await tiles(page)).toEqual(kept.todays);
});

Then("it is a day for tiles {}", async ({ page, kept }, value) => {
  const [season, day] = [["at Christmas", "2026-12-28"], ["in spring", "2027-04-03"]].find(([season, day]) => String(season) === value);
  Object.assign(kept, { season, day });
  await at(page, `${kept.day}T10:00:00-05:00`);
});

Then("twenty tables can each be cleared in any old order", async ({ page }) => {
  // Played inside the page, because it's more than a thousand taps.
  const played = await page.evaluate(() => {
    const results = [], see = () => [...document.querySelectorAll("#table [data-cell]:not([hidden])")];
    for (let i = 0; i < 20; i++) {
      const pairs = parseInt(document.getElementById("say").textContent, 10), cleared = [];
      for (;;) {
        const free = see().filter((b) => !b.classList.contains("held")), name = (b) => b.getAttribute("aria-label").split(",")[0];
        const twos = free.flatMap((a, i) => free.slice(i + 1).filter((b) => name(a) === name(b)).map((b) => [a, b]));
        if (!twos.length) break;
        const two = twos[Math.floor(Math.random() * twos.length)];
        cleared.push(name(two[0]));
        two.forEach((b) => b.click());
      }
      results.push({ pairs, cleared: new Set(cleared).size, left: see().length });
      document.getElementById("next").click();
    }
    return results;
  });
  for (const { pairs, cleared, left } of played) {
    expect(left).toBe(0);
    expect(cleared).toBe(pairs); // every picture was on exactly two tiles
  }
});
