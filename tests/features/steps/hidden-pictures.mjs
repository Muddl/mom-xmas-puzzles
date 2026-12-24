import { Then, expect } from "./setup.mjs";
import { step } from "../../helpers.mjs";
import { sheet, button, at, settled, slide, middle } from "./tools.mjs";

// With today's finished, every tap on "New" gives another one.
const alreadyFinished = (page, address) => page.addInitScript((address) => {
  const now = new Date();
  localStorage.setItem("finished", JSON.stringify({ day: Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000, urls: [address] }));
}, address);
const numbersBeside = async (page) => {
  await expect(page.locator("#board button")).toHaveCount(81);
  const read = (which) => page.locator(`#board .${which}`).evaluateAll((all) => all.map((clue) => [...clue.querySelectorAll("b")].map((b) => Number(b.textContent)).filter(Boolean)));
  return [...await read("across"), ...await read("down")]; // nine rows, then nine columns
};
// Works a picture out from its numbers alone, apart from the app, only ever filling in what has to be so.
const workedOut = (numbers) => {
  const lines = [...Array(18).keys()].map((n) => [...Array(9).keys()].map((i) => n < 9 ? n * 9 + i : i * 9 + n - 9));
  const every = [...Array(512).keys()].map((n) => n.toString(2).padStart(9, "0"));
  const fits = numbers.map((runs) => every.filter((way) => (way.match(/1+/g) || []).map((run) => run.length).join() === runs.join()));
  const known = Array(81).fill("");
  for (let before; before !== known.join();) {
    before = known.join();
    lines.forEach((squares, line) => {
      const left = fits[line].filter((way) => squares.every((square, i) => !known[square] || known[square] === way[i]));
      squares.forEach((square, i) => { if (left.every((way) => way[i] === left[0][i])) known[square] = left[0][i]; });
    });
  }
  return known; // "1" filled, "0" empty, "" if it would take a guess
};
const pixel = (page, i) => page.locator(`#board [data-cell="${i}"]`);

Then("the whole picture game is on the screen", async ({ page, kept }) => {
  kept.answer = workedOut(await numbersBeside(page));
  kept.goes = kept.answer.flatMap((a, i) => a === "1" ? [i] : []);
  kept.empty = kept.answer.indexOf("0");
  await settled(page);
  const box = await button(page, "Give me a hint").boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height);
});

Then("one tap fills a square, two makes a dot, three empties it", async ({ page, kept }) => {
  await pixel(page, kept.goes[0]).click();
  await expect(pixel(page, kept.goes[0])).toHaveAccessibleName(/, filled$/);
  await pixel(page, kept.goes[0]).click();
  await expect(pixel(page, kept.goes[0])).toHaveAccessibleName(/, dot$/);
  await pixel(page, kept.goes[0]).click();
  await expect(page.locator("#board .fill, #board .dot")).toHaveCount(0);
});

Then("sliding fills squares, and back again empties them", async ({ page }) => {
  await slide(page, await middle(pixel(page, 36)), await middle(pixel(page, 44)));
  await expect(page.locator("#board .fill")).toHaveCount(9);
  await slide(page, await middle(pixel(page, 36)), await middle(pixel(page, 44)));
  await expect(page.locator("#board .fill")).toHaveCount(0);
});

Then("a hint points out a square that shouldn't be filled", async ({ page, kept }) => {
  await pixel(page, kept.empty).click();
  await button(page, "Give me a hint").click();
  await expect(page.locator("#board .nudge")).toHaveAttribute("data-cell", String(kept.empty));
  await pixel(page, kept.empty).click();
  await pixel(page, kept.empty).click();
});

Then("otherwise a hint finds squares that have to be filled", async ({ page, kept }) => {
  await button(page, "Give me a hint").click();
  await expect(page.locator("#say")).toContainText("Look at");
  const shown = await page.locator("#board .nudge").evaluateAll((all) => all.map((b) => Number(b.dataset.cell)));
  expect(shown.length).toBeGreaterThan(0);
  expect(shown.filter((i) => kept.answer[i] !== "1")).toEqual([]);
});

Then("they fill in one square", async ({ page, kept }) => {
  await pixel(page, kept.goes[0]).click();
});

Then("the picture is just as they left it", async ({ page }) => {
  await expect(page.locator("#board .fill")).toHaveCount(1);
});

Then("the last square brings the picture up in color, and says what it is", async ({ page, kept }) => {
  for (const i of kept.goes.slice(1)) await pixel(page, i).click();
  await expect(page.locator("#say strong")).toHaveText(/^It’s an? .+! Merry Christmas, Amy\.$/);
  await expect(page.locator("#board [class^=color-]")).toHaveCount(kept.goes.length);
});

Then("the picture and its name are on the screen together", async ({ page }) => {
  await page.evaluate(() => scrollTo(0, 0));
  const box = await page.locator("#say strong").boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height);
});

Then("sharing doesn't give the picture away", async ({ page }) => {
  await button(page, "Share how it went").click();
  expect((await page.evaluate(() => window.shared)).text).toMatch(/^Hidden Pictures, Dec 26\n🖼️ Found with 2 hints\nhttps?:.+hidden-pictures\.html$/u);
});

Then("there is always another picture", async ({ page, kept }) => {
  await button(page, "New picture").click();
  await expect(page.locator("#board .fill")).toHaveCount(0);
  expect(workedOut(await numbersBeside(page))).not.toEqual(kept.answer);
  await expect(page.locator("#day")).toHaveText(/^An extra one/);
});

Then("the menu remembers they finished today's picture", async ({ page }) => {
  await expect(sheet(page).locator(".puzzle").filter({ hasText: "Hidden Pictures" })).toContainText("Finished today");
});

Then("every picture can be worked out from its numbers, all year", async ({ page }) => {
  for (const [season, date, many] of [["Christmas", "2026-12-24T10:00:00-05:00", 16], ["The rest of the year", "2027-03-03T10:00:00-05:00", 62]]) {
    await at(page, date);
    await alreadyFinished(page, "hidden-pictures.html");
    await page.goto("hidden-pictures.html");
    await step(page, `${season}: all ${many} pictures can be worked out without a guess`, async () => {
      const seen = new Set();
      for (let i = 0; i < many; i++) {
        const answer = workedOut(await numbersBeside(page));
        expect(answer).not.toContain("");
        seen.add(answer.join(""));
        await button(page, "New picture").click();
      }
      expect(seen.size).toBe(many);
    });
  }
});

Then("they haven't finished today's picture", async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem("finished"));
});

Then("hints alone can finish a picture", async ({ page }) => {
  await expect(async () => {
    await button(page, "Give me a hint").click();
    for (const i of await page.locator("#board .nudge:not(.dot)").evaluateAll((all) => all.map((b) => b.dataset.cell))) await pixel(page, i).click();
    await expect(page.locator("#say strong")).toBeVisible({ timeout: 50 });
  }).toPass();
});
