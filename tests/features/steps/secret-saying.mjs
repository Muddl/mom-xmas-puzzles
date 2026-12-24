import { readFileSync } from "node:fs";
import { Then, expect } from "./setup.mjs";
import { step } from "../../helpers.mjs";
import { button, at, settled } from "./tools.mjs";

// Each line of sayings.js is a saying and what it means.
const SAYINGS = readFileSync(new URL("../../../sayings.js", import.meta.url), "utf8");
const sayingsIn = (name) => SAYINGS.split(`window.${name} = \``)[1].split("`")[0].trim().split("\n").map((line) => line.split("|"));

Then("some letters are given, a number is the same letter all through, and it all fits", async ({ page, kept }) => {
  kept.boxes = page.locator("#board button");
  kept.key = (letter) => page.locator("#keys").getByRole("button", { name: letter, exact: true });
  kept.read = () => kept.boxes.evaluateAll((all) => all.map((b) => ({ n: b.dataset.n, letter: b.querySelector("b").textContent, given: b.classList.contains("given") })));
  kept.start = await kept.read();
  kept.shape = await page.locator("#board .word").evaluateAll((all) => all.map((w) => w.querySelectorAll("button").length).join());
  [kept.saying, kept.meaning] = sayingsIn("SAYINGS_CHRISTMAS").find(([s]) => {
    const letters = s.toUpperCase().replace(/[^A-Z]/g, "");
    return s.split(" ").map((w) => w.replace(/[^a-z]/gi, "").length).join() === kept.shape && kept.start.every((b, i) => !b.given || b.letter === letters[i]);
  });
  kept.answer = kept.saying.toUpperCase().replace(/[^A-Z]/g, "");
  for (const [i, box] of kept.start.entries()) for (const [j, other] of kept.start.entries()) expect(box.n === other.n, `${i} and ${j}`).toBe(kept.answer[i] === kept.answer[j]);
  expect(kept.start.some((b) => b.given)).toBe(true);
  expect(kept.start.some((b) => !b.letter)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
});

Then("a letter goes in every box with that number", async ({ kept }) => {
  kept.open = kept.start.findIndex((b) => !b.letter);
  await kept.boxes.nth(kept.open).click();
  await kept.key(kept.answer[kept.open]).click();
  for (const [i, box] of (await kept.read()).entries()) if (kept.answer[i] === kept.answer[kept.open]) expect(box.letter).toBe(kept.answer[kept.open]);
});

Then("two letters the wrong way round are counted once every box is full", async ({ page, kept }) => {
  const left = [...new Set((await kept.read()).map((b, i) => b.letter ? "" : kept.answer[i]).filter(Boolean))];
  const put = async (place, letter) => { await kept.boxes.nth(kept.answer.indexOf(place)).click(); await kept.key(letter).click(); };
  for (const letter of left.slice(2)) await put(letter, letter);
  await put(left[0], left[1]);
  await put(left[1], left[0]);
  await expect(page.locator("#say")).toHaveText("So close! Two letters aren’t right yet.");
});

Then("the saying is as they left it after coming back", async ({ page, kept }) => {
  const before = await kept.read();
  await page.reload();
  expect(await kept.read()).toEqual(before);
});

Then("two hints put them right, and it says what the saying is from", async ({ page, kept }) => {
  await button(page, "Give me a hint").click();
  await button(page, "Give me a hint").click();
  await expect(page.locator(".note-done strong")).toHaveText("You cracked it! Merry Christmas, Amy.");
  await expect(page.locator("#meaning")).toHaveText(kept.meaning);
  await button(page, "Share how it went").click();
  expect((await page.evaluate(() => window.shared)).text).toMatch(/^Secret Saying, Dec 26\n🗝️ Solved with 2 hints\nhttps?:.+saying\.html$/u);
});

Then("each tap on Erase takes back the last letter typed, and then stops", async ({ page, kept }) => {
  kept.typed = page.locator("#board button:not(.given) > b:not(:empty)");
  kept.given = await page.locator("#board .given b").allTextContents();
  [kept.first, kept.second] = [..."QZXJV"].filter((letter) => !kept.given.includes(letter));
  kept.key = (name) => page.locator("#keys").getByRole("button", { name, exact: true });
  kept.box = await page.locator("#board .on").getAttribute("data-n");
  await kept.key(kept.first).click();
  await kept.key(kept.second).click();
  await kept.key("Erase").click();
  expect([...new Set(await kept.typed.allTextContents())]).toEqual([kept.first]);
  await kept.key("Erase").click();
  await expect(kept.typed).toHaveCount(0);
  await expect(page.locator("#board .on")).toHaveAttribute("data-n", kept.box);
  await kept.key("Erase").click(); // nothing left to take back
  await expect(kept.typed).toHaveCount(0);
});

Then("all 215 of them fit and can be solved", async ({ page }) => {
  for (const [name, day, count] of [["SAYINGS", "2027-02-02T10:00:00-05:00", 185], ["SAYINGS_CHRISTMAS", "2026-12-24T10:00:00-05:00", 30]]) await step(page, `${name}: ${count} of them`, async () => {
    const all = sayingsIn(name);
    expect(new Set(all.map(([saying]) => saying)).size).toBe(count);
    for (const [saying, meaning] of all) {
      expect(saying).toMatch(/^[A-Za-z’,.!: -]+[.!]$/);
      expect(meaning, saying).toMatch(/^[A-Z“].*[.”]$/);
    }
    await at(page, day);
    for (const [width, height] of [[375, 553], [960, 600]]) {
      await page.setViewportSize({ width, height });
      await page.goto("saying.html");
      // The longest is given to the page in place of the day's own.
      const longest = all.map(([saying]) => saying).sort((a, b) => b.length - a.length).slice(0, 4);
      for (const saying of longest) {
        await page.route("**/sayings.js", (route) => route.fulfill({ contentType: "text/javascript", body: `window.${name} = ${JSON.stringify(saying + "|x")};` }));
        await page.reload();
        await expect(page.locator("#board .word")).toHaveCount(saying.split(" ").length);
        expect(await page.locator(width < 400 ? "#keys" : "#next").evaluate((b) => b.getBoundingClientRect().bottom - innerHeight), `${saying} at ${width}`).toBeLessThanOrEqual(0);
        await page.unroute("**/sayings.js");
      }
    }
  });
});

Then("the letters and numbers are bigger on a tall phone, and still fit", async ({ page }) => {
  for (const [width, height] of [[375, 812], [430, 932]]) for (let n = 0; n < 6; n++) {
    await page.setViewportSize({ width, height });
    await at(page, new Date(Date.UTC(2026, 11, 26 + n * 17, 15)).toISOString());
    for (const [address, what, size] of [["saying.html", "#board small", 14], ["crossword.html", "#grid b", 26], ["wreath.html", ".finds b", 19]]) {
      await page.goto(address);
      await settled(page);
      expect(parseFloat(await page.locator(what).first().evaluate((e) => getComputedStyle(e).fontSize)), address).toBeGreaterThanOrEqual(size);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), address).toBeLessThanOrEqual(0);
      const choices = await page.locator(".choices").boundingBox();
      expect(choices.y + choices.height, address).toBeLessThanOrEqual(height - 81); // what an iPhone keeps for itself at the top and bottom
    }
  }
});
