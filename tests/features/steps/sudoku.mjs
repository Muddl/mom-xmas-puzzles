import { Then, expect } from "./setup.mjs";
import { step, follow } from "../../helpers.mjs";
import { done, sheet, button, at, tile } from "./tools.mjs";

const SUDOKU_GROUPS = [...Array(9).keys()].flatMap((g) => [[...Array(9).keys()].map((n) => g * 9 + n), [...Array(9).keys()].map((n) => n * 9 + g),
[...Array(9).keys()].map((n) => Math.floor(g / 3) * 27 + g % 3 * 3 + Math.floor(n / 3) * 9 + n % 3)]);
// Every answer to a sudoku, up to two, worked out apart from the app.
const sudokuAnswers = (cells) => {
  const found = [], grid = [...cells], near = grid.map((_, i) => [...new Set(SUDOKU_GROUPS.filter((g) => g.includes(i)).flat())].filter((j) => j !== i));
  const go = () => {
    let best = -1, options = null;
    for (let i = 0; i < 81; i++) if (!grid[i]) {
      const can = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => !near[i].some((j) => grid[j] === v));
      if (!options || can.length < options.length) { best = i; options = can; }
      if (!can.length) return;
    }
    if (best < 0) return found.push([...grid]);
    for (const v of options) { grid[best] = v; go(); if (found.length > 1) return; }
    grid[best] = 0;
  };
  go();
  return found;
};
const numbersIn = (page) => page.locator("#board button").evaluateAll((all) => all.map((b) => Number(b.querySelector("b")?.textContent || 0)));

Then("in every level, each has one answer and can be worked out", async ({ page }) => {
  for (const [level, address, fewest, most] of [["Gentle", "sudoku.html", 36, 40], ["Medium", "sudoku.html?level=medium", 28, 34], ["Harder", "sudoku.html?level=hard", 24, 32]]) {
    await step(page, `${level}: thirty days of them`, async () => {
      const seen = new Set();
      for (let n = 0; n < 30; n++) {
        await at(page, new Date(Date.UTC(2026, 11, 24 + n * 37, 15)).toISOString());
        await page.goto(address);
        const cells = await numbersIn(page), given = cells.filter(Boolean).length;
        expect(cells).toHaveLength(81);
        expect(given).toBeGreaterThanOrEqual(fewest);
        expect(given).toBeLessThanOrEqual(most);
        expect(sudokuAnswers(cells)).toHaveLength(1);
        seen.add(cells.join(""));
      }
      expect(seen.size).toBe(30);
    });
  }
});

Then("tapping a square and then a number fills it in", async ({ page, kept }) => {
  kept.square = (i) => page.locator("#board button").nth(i);
  kept.key = (n) => page.locator("#keys button").nth(n - 1);
  kept.start = await numbersIn(page);
  [kept.answer] = sudokuAnswers(kept.start);
  kept.empty = kept.start.flatMap((v, i) => v ? [] : [i]);
  await kept.key(5).click();
  await expect(page.locator("#say")).toHaveText("Tap a square first, then a number.");
  await kept.square(kept.empty[0]).click();
  await kept.key(kept.answer[kept.empty[0]]).click();
  expect((await numbersIn(page))[kept.empty[0]]).toBe(kept.answer[kept.empty[0]]);
});

Then("the numbers it came with stay put", async ({ page, kept }) => {
  await kept.square(kept.start.findIndex(Boolean)).click();
  await kept.key(1).click();
  await expect(page.locator("#say")).toHaveText("That one came with the puzzle, so it stays.");
});

Then("two of the same in a line show at once, and one can be erased", async ({ page, kept }) => {
  const i = kept.empty[1], twin = kept.start.find((v, j) => v && j !== i && Math.floor(j / 9) === Math.floor(i / 9));
  await kept.square(i).click();
  await kept.key(twin).click();
  await expect(kept.square(i)).toHaveClass(/clash/);
  await button(page, "Erase").click();
  expect((await numbersIn(page))[i]).toBe(0);
});

Then("notes keep small numbers in a square, and tidy themselves", async ({ page, kept }) => {
  const i = kept.empty[1], [a, b] = [kept.answer[i], kept.answer[i] % 9 + 1];
  await button(page, "Notes").click();
  await kept.key(a).click();
  await kept.key(b).click();
  await expect(kept.square(i).locator("small").filter({ hasText: /\d/ })).toHaveText([a, b].sort().map(String));
  await button(page, "Notes").click();
  const other = kept.empty.find((j) => j !== i && j !== kept.empty[0] && kept.answer[j] === a);
  await kept.square(other).click();
  await kept.key(a).click(); // somewhere else, so the note may stay
  await kept.square(i).click();
  await kept.key(a).click();
  expect((await numbersIn(page))[i]).toBe(a);
});

Then("a hint points to a certain square and says why", async ({ page }) => {
  await button(page, "Hint").click();
  await expect(page.locator("#say")).toHaveText(/^In this (box|row|column), an? \d can only go here\.$|^Only an? \d fits here/);
  await expect(page.locator("#board .here")).toHaveCount(1);
});

Then("the sudoku is as they left it after coming back", async ({ page }) => {
  const before = await numbersIn(page);
  await page.reload();
  expect(await numbersIn(page)).toEqual(before);
});

Then("the last number finishes it", async ({ page, kept }) => {
  const now = await numbersIn(page);
  for (const i of kept.empty.filter((j) => !now[j])) { await kept.square(i).click(); await kept.key(kept.answer[i]).click(); }
  await expect(page.locator(".note-done strong")).toHaveText("Every number’s in place! Merry Christmas, Amy.");
  await button(page, "Share how it went").click();
  expect((await page.evaluate(() => window.shared)).text).toMatch(/^Sudoku, Dec 26\n🔢 Solved with 1 hint\nhttps?:.+sudoku\.html$/u);
});

Then("the other levels have puzzles of their own, still to do", async ({ page, kept }) => {
  await follow(page, page.getByRole("link", { name: "Harder" }));
  await expect(page.locator("#day")).toHaveText("Today’s sudoku, the same for everyone");
  await expect(page.getByRole("link", { name: "Harder" })).toHaveAttribute("aria-current", "page");
  expect(await numbersIn(page)).not.toEqual(kept.start);
});

Then("following the hints one at a time fills it in", async ({ page }) => {
  while (await button(page, "Hint").isVisible()) {
    await button(page, "Hint").click();
    const n = Number(/\b(\d) (can|fits)/.exec(await page.locator("#say").textContent())[1]);
    await page.locator("#keys button").nth(n - 1).click();
  }
  await expect(page.locator(".note-done strong")).toContainText("Every number’s in place!");
});

Then("a square tapped twice still takes a number", async ({ page, kept }) => {
  kept.square = page.locator("#board button:not(.given)").first();
  await kept.square.click();
  await kept.square.click();
  await page.locator("#keys button").first().click();
  await expect(kept.square).not.toHaveText("");
});

Then("Sudoku opens on the level played last", async ({ page }) => {
  await expect(page.getByRole("link", { name: "Gentle" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "Medium" }).click();
  await expect(page.getByRole("link", { name: "Medium" })).toHaveAttribute("aria-current", "page");
  await page.goto("sudoku.html");
  await expect(page.getByRole("link", { name: "Medium" })).toHaveAttribute("aria-current", "page");
});

Then("finishing Medium marks Sudoku finished on the home page", async ({ page }) => {
  await page.evaluate(() => window.daily.finish("sudoku.html?level=medium"));
  await page.goto("./");
  await tile(page, "Trivia and logic").click();
  await expect(sheet(page).locator("li", { hasText: "Sudoku" }).first()).toContainText("Finished today");
  await done(page);
});

Then("Gentle can be picked again", async ({ page }) => {
  await page.goto("sudoku.html");
  await page.getByRole("link", { name: "Gentle" }).click();
  await expect(page.getByRole("link", { name: "Gentle" })).toHaveAttribute("aria-current", "page");
  await page.goto("sudoku.html");
  await expect(page.getByRole("link", { name: "Gentle" })).toHaveAttribute("aria-current", "page");
});

Then("the hint turns notes off, and the number it names fills the square", async ({ page, kept }) => {
  await expect(button(page, "Notes")).toHaveAttribute("aria-pressed", "false");
  kept.right = (await page.locator("#say").textContent()).match(/\d/)[0];
  await page.locator("#keys").getByRole("button", { name: kept.right, exact: true }).click();
  await expect(page.locator("#board .here")).toHaveText(kept.right);
});

Then("the small notes are easy to read, and bigger when the phone's text is", async ({ page, kept }) => {
  kept.size = async () => {
    await page.goto("sudoku.html");
    await page.locator("#board button:not(.given)").first().click();
    if (await page.locator("#board small").count() === 0) { await button(page, "Notes").click(); await page.locator("#keys button").first().click(); }
    return page.locator("#board small").first().evaluate((n) => parseFloat(getComputedStyle(n).fontSize));
  };
  kept.usual = await kept.size();
  expect(kept.usual).toBeGreaterThanOrEqual(10);
  await page.route("**/styles.css", async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: await answer.text() + "html{font-size:23px}" }); });
  expect(await kept.size()).toBeGreaterThan(kept.usual);
});
