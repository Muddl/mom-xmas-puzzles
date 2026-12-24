import { Then, expect } from "./setup.mjs";
import { sheet, button, settled, slide, middle } from "./tools.mjs";

const garden = async (page) => {
  await expect(page.locator("#garden button")).toHaveCount(64);
  return page.locator("#garden button").evaluateAll((all) => all.map((b) => Number(/bed-(\d)/.exec(b.className)[1])));
};
// Every way to plant a garden, worked out apart from the app: a square for each row.
const plantings = (beds) => {
  const found = [];
  (function plant(row, columns) {
    if (row === 8) return found.push(columns.map((c, r) => r * 8 + c));
    for (let c = 0; c < 8; c++) {
      if (columns.includes(c) || (row && Math.abs(columns[row - 1] - c) < 2)) continue;
      if (columns.some((other, r) => beds[r * 8 + other] === beds[row * 8 + c])) continue;
      plant(row + 1, [...columns, c]);
    }
  })(0, []);
  return found;
};
const square = (page, i) => page.locator(`#garden [data-cell="${i}"]`);

Then("the whole garden game is on the screen", async ({ page, kept }) => {
  kept.beds = await garden(page);
  [kept.answer] = plantings(kept.beds);
  await settled(page);
  const box = await button(page, "Give me a hint").boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height);
});

Then("one tap is a dot, two a flower, three takes it out", async ({ page, kept }) => {
  await square(page, kept.answer[0]).click();
  await expect(square(page, kept.answer[0])).toHaveClass(/dot/);
  await square(page, kept.answer[0]).click();
  await expect(square(page, kept.answer[0])).toHaveAccessibleName(/, flower$/);
  await expect(page.locator("#garden .shade").first()).toBeVisible();
  await square(page, kept.answer[0]).click();
  await expect(page.locator("#garden .shade, #garden .flower, #garden .dot")).toHaveCount(0);
});

Then("sliding across squares dots them, and back again clears them", async ({ page }) => {
  await slide(page, await middle(square(page, 56)), await middle(square(page, 63)));
  await expect(page.locator("#garden .dot")).toHaveCount(8);
  await slide(page, await middle(square(page, 56)), await middle(square(page, 63)));
  await expect(page.locator("#garden .dot")).toHaveCount(0);
});

Then("a flower can't go beside another", async ({ page, kept }) => {
  for (let i = 0; i < 2; i++) await square(page, kept.answer[0]).click();
  await square(page, kept.answer[0] + 8).click();
  await expect(page.locator("#say")).toContainText("can’t go there");
  await expect(page.locator("#garden .flower")).toHaveCount(1);
});

Then("a hint notices a dot where a flower belongs", async ({ page, kept }) => {
  await square(page, kept.answer[7]).click();
  await button(page, "Give me a hint").click();
  await expect(page.locator("#garden .nudge")).toHaveAttribute("data-cell", String(kept.answer[7]));
  await square(page, kept.answer[7]).click();
});

Then("the garden is just as they left it", async ({ page }) => {
  await expect(page.locator("#garden .flower")).toHaveCount(2);
});

Then("the last flower finishes it", async ({ page, kept }) => {
  for (const i of kept.answer.slice(1, 7)) for (let n = 0; n < 2; n++) await square(page, i).click();
  await expect(page.locator("#say strong")).toHaveText("Your garden is planted! Merry Christmas, Amy.");
  await button(page, "Share how it went").click();
  expect((await page.evaluate(() => window.shared)).text).toMatch(/^Flower Beds, Dec 28\n(🌺){8}\nAll 8 flowers, 1 hint\nhttps?:.+flower-beds\.html$/u);
});

Then("there is always another garden", async ({ page, kept }) => {
  await button(page, "New garden").click();
  await expect(page.locator("#garden .flower")).toHaveCount(0);
  expect(await garden(page)).not.toEqual(kept.beds);
  await expect(page.locator("#day")).toHaveText(/^An extra one/);
});

Then("the menu remembers they finished today's garden", async ({ page }) => {
  await expect(sheet(page).locator(".puzzle").filter({ hasText: "Flower Beds" })).toContainText("Finished today");
});

Then("thirty gardens each have exactly one answer, and beds in one piece", async ({ page }) => {
  for (let i = 0; i < 30; i++) {
    const beds = await garden(page);
    expect(plantings(beds)).toHaveLength(1);
    for (let bed = 0; bed < 8; bed++) {
      const squares = beds.flatMap((b, i) => b === bed ? [i] : []), joined = squares.slice(0, 1);
      for (const s of joined) for (const n of [s - 8, s + 8, s % 8 ? s - 1 : -1, s % 8 < 7 ? s + 1 : -1]) if (squares.includes(n) && !joined.includes(n)) joined.push(n);
      expect(joined).toHaveLength(squares.length);
    }
    await button(page, "New garden").click();
  }
});

Then("the hints alone lead to the end, giving a reason each time and never a guess", async ({ page }) => {
  for (let i = 0; i < 100 && await button(page, "Give me a hint").isVisible(); i++) {
    await button(page, "Give me a hint").click();
    const flower = /only one square left/.test(await page.locator("#say").textContent());
    if (!flower) await expect(page.locator("#say")).toContainText("no room");
    const spot = square(page, await page.locator("#garden .nudge").getAttribute("data-cell"));
    for (let n = 0; n < (flower ? 2 : 1); n++) await spot.click();
  }
  await expect(page.locator("#say strong")).toHaveText("Your garden is planted! Well done, Amy.");
});
