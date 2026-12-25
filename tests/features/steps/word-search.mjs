import { Then, expect } from "./setup.mjs";
import { follow } from "../../helpers.mjs";
import { sheet, button, one, today, at, tile, settled, findWord } from "./tools.mjs";

Then("the Christmas word search is one of today's three on Christmas Eve, and opens in the app", async ({ page }) => {
  await follow(page, one(page, "Christmas Word Search"));
  await expect(page.getByRole("heading", { name: "Christmas Word Search" })).toBeVisible();
  await expect(page.locator("#letters button")).toHaveCount(64); // the letters arrive just after the page
  await settled(page);
});

Then("sliding across a word finds it", async ({ page, kept }) => {
  kept.letter = (cell) => page.locator(`#letters [data-cell="${cell}"]`);
  kept.words = await page.locator("#words li").allTextContents();
  kept.letters = await page.locator("#letters button").allTextContents();
  kept.ends = (word) => {
    const cells = findWord(kept.letters, word)[0];
    return [cells[0], cells.at(-1)];
  };
  const [from, to] = kept.ends(kept.words[0]);
  const a = await kept.letter(from).boundingBox(), b = await kept.letter(to).boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 });
  await page.mouse.up();
  await expect(page.locator("#words .got")).toHaveText([kept.words[0]]);
});

Then("tapping the first and last letters works too", async ({ page, kept }) => {
  for (const cell of kept.ends(kept.words[1])) await kept.letter(cell).click();
  await expect(page.locator("#words .got")).toHaveCount(2);
});

Then("the words they found are still marked", async ({ page }) => {
  await expect(page.locator("#words .got")).toHaveCount(2);
});

Then("the hint circles a first letter", async ({ page }) => {
  await page.getByRole("button", { name: "Hint" }).click();
  await expect(page.locator("#letters .nudge")).toHaveCount(1);
});

Then("finding every word says Merry Christmas", async ({ page, kept }) => {
  for (const word of kept.words.slice(2)) for (const cell of kept.ends(word)) await kept.letter(cell).click();
  await expect(page.locator("#done strong")).toHaveText("You found them all! Merry Christmas, Amy.");
});

Then("the result to share shows which word needed the hint", async ({ page }) => {
  await page.evaluate(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  await page.getByRole("button", { name: "Share how it went" }).click();
  expect((await page.evaluate(() => window.shared)).text).toMatch(/^Christmas Word Search, Dec 24\n(?=.*💡)(🎄|💡){8}\nAll 8 words, 1 hint\nhttps?:/);
});

Then("there is always another word search", async ({ page, kept }) => {
  await page.getByRole("button", { name: "New word search" }).click();
  await expect(page.locator("#words .got")).toHaveCount(0);
  expect(await page.locator("#words li").allTextContents()).not.toEqual(kept.words);
});

Then("the link at the top goes back", async ({ page }) => {
  await follow(page, page.getByRole("link", { name: "All puzzles" }));
  await expect(today(page).first()).toBeVisible();
});

Then("it is an ordinary morning for word searches, {}", async ({ page, kept }, value) => {
  const [season, day] = [["at Christmas", "2026-12-24T10:00:00-05:00"], ["all year", "2027-02-02T10:00:00-05:00"]].find(([season, day]) => String(season) === value);
  Object.assign(kept, { season, day });
  await at(page, kept.day);
});

Then("in sixty word searches, every word is there once, in all directions, and the words cross", async ({ page, kept }) => {
  kept.boards = [];
  for (let i = 0; i < 60; i++) { // "New word search" makes them the same way as each day's own
    kept.boards.push(await page.evaluate(() => [...document.querySelectorAll("#letters button, #words li")].map((x) => x.textContent)));
    await page.locator("#next").evaluate((b) => b.click());
  }
  expect(new Set(kept.boards.map(String)).size).toBe(60);
  kept.used = { across: 0, backwards: 0, down: 0, up: 0, slanting: 0 };
  for (const board of kept.boards) {
    const letters = board.slice(0, 64), words = board.slice(64), times = {};
    expect(words).toHaveLength(8);
    let slanting = 0;
    for (const word of words) {
      const places = findWord(letters, word);
      expect(places, `${word} can be found, in one place only`).toHaveLength(1);
      const way = { 1: "across", [-1]: "backwards", 8: "down", [-8]: "up" }[places[0][1] - places[0][0]] || "slanting";
      kept.used[way]++;
      if (way === "slanting") slanting++;
      for (const cell of places[0]) times[cell] = (times[cell] || 0) + 1;
    }
    expect(slanting, "most words aren't on a slant").toBeLessThanOrEqual(3);
    expect(Object.values(times).filter((n) => n > 1).length, "words cross and share letters").toBeGreaterThanOrEqual(4);
  }
  for (const way in kept.used) expect(kept.used[way], way).toBeGreaterThan(20);
});

Then("no rude word shows on the days that once had one", async ({ page }) => {
  // The words are backwards here, as in word-search.js. Any direction counts.
  for (const [day, word] of [["2027-05-05", "SUNA"], ["2027-05-13", "NMAD"], ["2027-08-25", "NOOC"], ["2028-04-19", "TAWT"]]) {
    await at(page, day + "T10:00:00-04:00");
    await page.goto("word-search.html");
    expect(findWord(await page.locator("#letters button").allTextContents(), word), day).toHaveLength(0);
  }
});

Then("none hides inside a word on the list, which could then never be used", async ({ page }) => {
  const script = await (await page.request.get("word-search.js")).text();
  const never = script.match(/NEVER = \[([^\]]+)/)[1].match(/[A-Z]+/g).flatMap((word) => [word, [...word].reverse().join("")]);
  const listed = script.slice(script.indexOf("CHRISTMAS ="), script.indexOf("SIZE =")).match(/\b[A-Z]{4,8}\b/g);
  expect(listed.length).toBeGreaterThan(200);
  expect(listed.filter((word) => never.some((n) => word.includes(n)))).toEqual([]);
});

Then("through December, a word stays away for days once it's been used", async ({ page, kept }) => {
  kept.seen = new Map();
  for (let day = 1; day < 31; day++) { // New Year's Eve has its own words
    await at(page, new Date(Date.UTC(2027, 11, day, 15)).toISOString());
    await page.goto("word-search.html");
    for (const word of await page.locator("#words li").allTextContents()) {
      expect(day - (kept.seen.get(word) ?? -99), `${word}, December ${day}`).toBeGreaterThan(3);
      kept.seen.set(word, day);
    }
  }
});

Then("at Christmas there's only the Christmas one", async ({ page }) => {
  await tile(page, "Words").click();
  await expect(sheet(page).getByRole("link", { name: "Play Word Search", exact: true })).toHaveCount(0);
});

Then("the word search now has an everyday theme", async ({ page }) => {
  await tile(page, "Words").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Word Search", exact: true }));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^(?!Christmas)[A-Z][a-z]+ Word Search$/);
  await expect(page.locator("html")).not.toHaveClass(/christmas/);
  await expect(page.locator("#words li")).toHaveCount(8);
});

Then("it can be finished and shared like the others", async ({ page, kept }) => {
  kept.theme = await page.getByRole("heading", { level: 1 }).textContent();
  await page.evaluate(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  const letters = await page.locator("#letters button").allTextContents();
  for (const word of await page.locator("#words li").allTextContents()) {
    const cells = findWord(letters, word)[0];
    for (const cell of [cells[0], cells.at(-1)]) await page.locator(`#letters [data-cell="${cell}"]`).click();
  }
  await expect(page.locator("#done strong")).toHaveText("You found them all! Well done, Amy.");
  await page.getByRole("button", { name: "Share how it went" }).click();
  expect((await page.evaluate(() => window.shared)).text).toMatch(new RegExp(`^${kept.theme}, Feb 2\n🌼{8}\nAll 8 words, no hints\nhttps?:`, "u"));
});

Then("another day has another theme", async ({ page, kept }) => {
  await at(page, "2027-02-03T10:00:00-05:00");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Word Search$/);
  await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(kept.theme);
});

Then("an older word search is half done", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("wordSearch",
  JSON.stringify({ day: Math.floor(Date.UTC(2026, 11, 24) / 864e5), round: 0, found: [["NUTMEG", 34, 39], ["STAR", 8, 32]], hinted: ["STAR"] })));
});

Then("it starts the new puzzle fresh, with no stray marks", async ({ page }) => {
  await expect(page.locator("#words li")).toHaveCount(8);
  await expect(page.locator("#words .got")).toHaveCount(0);
  await expect(page.locator("#letters .found")).toHaveCount(0);
});

Then("the first hint circles where a word starts, and marks it in the list", async ({ page }) => {
  await button(page, "Hint").click();
  await expect(page.locator("#letters .nudge")).toHaveCount(1);
  await expect(page.locator("#words .asked")).toHaveCount(1);
});

Then("the second hint circles its last letter too, and tapping both finds it", async ({ page, kept }) => {
  kept.word = await page.locator("#words .asked").textContent();
  await button(page, "Hint").click();
  await expect(page.locator("#letters .nudge")).toHaveCount(2);
  const ends = await page.locator("#letters .nudge").evaluateAll((all) => all.map((b) => b.dataset.cell));
  for (const cell of ends) await page.locator(`#letters [data-cell="${cell}"]`).click();
  await expect(page.locator("#words .got")).toHaveText(kept.word);
  await expect(page.locator("#words .asked")).toHaveCount(0);
});

Then("the line at the top says the puzzle is the same for everyone", async ({ page, kept }) => {
  kept.line = page.locator("#day");
  await expect(kept.line).toHaveText("Today’s word search, the same for everyone");
  kept.before = await button(page, "Hint").boundingBox();
});

Then("the line says which word starts there", async ({ page, kept }) => {
  kept.word = await page.locator("#words .asked").textContent();
  await expect(kept.line).toHaveText(`${kept.word} starts here`);
});

Then("the line goes back once the word is found", async ({ page, kept }) => {
  await expect(kept.line).toHaveText(`${kept.word} starts and ends here`);
  expect((await button(page, "Hint").boundingBox()).y, "nothing moves").toBe(kept.before.y);
  for (const cell of await page.locator("#letters .nudge").evaluateAll((all) => all.map((b) => b.dataset.cell))) await page.locator(`#letters [data-cell="${cell}"]`).click();
  await expect(kept.line).toHaveText("Today’s word search, the same for everyone");
});

Then("a screen reader isn't told the same line again with every word", async ({ page }) => {
  await page.evaluate(() => { window.said = 0; new MutationObserver(() => window.said++).observe(document.getElementById("day"), { childList: true, characterData: true, subtree: true }); });
  const letters = await page.locator("#letters button").allTextContents(), next = await page.locator("#words li:not(.got)").first().textContent(), cells = findWord(letters, next)[0];
  for (const cell of [cells[0], cells.at(-1)]) await page.locator(`#letters [data-cell="${cell}"]`).click();
  await expect(page.locator("#words .got")).toHaveCount(2);
  expect(await page.evaluate(() => window.said)).toBe(0);
});
