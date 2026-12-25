import { Then, expect } from "./setup.mjs";
import { step } from "../../helpers.mjs";
import { button, at, settled, cluesIn } from "./tools.mjs";

// The answers, worked out from the clues on the screen: [{ clue, word, cells }].
const answers = async (page, christmas) => {
  const known = [...(christmas ? [...cluesIn("CROSSWORD_CHRISTMAS"), ...cluesIn("CROSSWORD_CHRISTMAS_MORE")] : []), ...cluesIn("CROSSWORD"), ...cluesIn("CROSSWORD_MORE")], found = [], count = await page.locator("#grid [data-number]").count();
  for (let i = 0; i < 12; i++) {
    const clue = await page.locator("#clue").textContent();
    if (found.some((f) => f.clue === clue)) break;
    const cells = await page.locator("#grid .word, #grid .here").evaluateAll((all) => all.map((b) => b.dataset.cell));
    const says = clue.replace(/^\d+ (Across|Down)/, "");
    found.push({ clue, cells, words: known.filter(([word, c]) => c === says && word.length === cells.length).map(([word]) => word) });
    await button(page, "Next clue").click();
  }
  expect(found.length).toBeGreaterThanOrEqual(count - 2);
  return found;
};
const box = (page, i) => page.locator(`#grid [data-cell="${i}"]`);

Then("the whole crossword game is on the screen", async ({ page, kept }) => {
  await settled(page);
  kept.all = await answers(page, true);
  kept.first = kept.all[0];
  kept.key = (letter) => page.locator("#keys").getByRole("button", { name: letter, exact: true });
  const hint = await button(page, "Hint").boundingBox();
  expect(hint.y + hint.height).toBeLessThanOrEqual(page.viewportSize().height);
});

Then("letters go in one after another", async ({ page, kept }) => {
  await box(page, kept.first.cells[0]).click();
  if (await page.locator("#clue").textContent() !== kept.first.clue) await box(page, kept.first.cells[0]).click(); // a second tap turns the corner
  await expect(page.locator("#clue")).toHaveText(kept.first.clue);
  await kept.key("Q").click();
  await kept.key(kept.first.words[0][1]).click();
  await expect(box(page, kept.first.cells[0])).toHaveText(/Q$/);
  await expect(box(page, kept.first.cells[1])).toHaveText(kept.first.words[0][1]);
  await expect(box(page, kept.first.cells[2])).toHaveClass("here");
});

Then("each letter is big, and inside its square", async ({ page, kept }) => {
  const [square, letter] = await box(page, kept.first.cells[0]).evaluate((b) => [b.getBoundingClientRect().height, parseFloat(getComputedStyle(b.querySelector("b")).fontSize)]);
  expect(letter / square).toBeGreaterThan(.45);
  expect(letter / square).toBeLessThan(.75);
});

Then("a hint finds a wrong letter first", async ({ page, kept }) => {
  await button(page, "Hint").click();
  await expect(page.locator("#say")).toContainText("isn’t right");
  await expect(box(page, kept.first.cells[0])).toHaveClass(/wrong/);
  await kept.key(kept.first.words[0][0]).click();
  await expect(page.locator("#grid .wrong")).toHaveCount(0);
});

Then("then a hint fills one in", async ({ page }) => {
  const filled = await page.locator("#grid b:not(:empty)").count();
  await button(page, "Hint").click();
  await expect(page.locator("#grid b:not(:empty)")).toHaveCount(filled + 1);
});

Then("Erase takes a letter out", async ({ page, kept }) => {
  await box(page, kept.first.cells[1]).click();
  await kept.key("Erase").click();
  await expect(box(page, kept.first.cells[1])).toHaveText("");
  await kept.key(kept.first.words[0][1]).click();
});

Then("they remember the letters so far", async ({ page, kept }) => {
  kept.before = await page.locator("#grid").textContent();
});

Then("the letters are just as they left them", async ({ page, kept }) => {
  await expect(page.locator("#grid")).toHaveText(kept.before);
});

Then("typing on a keyboard finishes it", async ({ page, kept }) => {
  for (const { cells, words } of kept.all) for (const [n, cell] of cells.entries()) {
    if (await page.locator("#say strong").count()) break;
    await box(page, cell).click();
    await page.keyboard.press(words[0][n].toLowerCase());
  }
  await expect(page.locator("#say strong")).toHaveText("You solved it! Merry Christmas, Amy.");
  await button(page, "Share how it went").click();
  expect((await page.evaluate(() => window.shared)).text).toMatch(new RegExp(`^Little Crossword, Dec 28\\n(🎄){${kept.all.length}}\\nAll ${kept.all.length} words, 2 hints\\nhttps?:.+crossword\\.html$`, "u"));
});

Then("the note about the crossword is still there when they come back", async ({ page }) => {
  await expect(page.locator("#say strong")).toContainText("You solved it!");
});

Then("there is always another crossword", async ({ page }) => {
  await button(page, "New crossword").click();
  await expect(page.locator("#day")).toHaveText(/^An extra one/);
  await expect(page.locator("#grid b:not(:empty)")).toHaveCount(0);
});

Then("each is three to five capital letters, with a clue that doesn't give it away", async () => {
  for (const name of ["CROSSWORD", "CROSSWORD_MORE", "CROSSWORD_CHRISTMAS", "CROSSWORD_CHRISTMAS_MORE"]) for (const [word, clue] of cluesIn(name)) {
    expect(word).toMatch(/^[A-Z]{3,5}$/);
    expect(clue, word).toBeTruthy();
    expect(clue, word).not.toMatch(new RegExp(`\\b${word}\\b`, "i"));
  }
});

Then("over twenty days, no answer comes back within two weeks", async ({ page, kept }) => {
  expect([...cluesIn("CROSSWORD_MORE").keys()].filter((word) => cluesIn("CROSSWORD").has(word))).toEqual([]);
  kept.seen = new Map();
  for (let day = 20; day < 40; day++) {
    await at(page, new Date(Date.UTC(2027, 1, day, 15)).toISOString()); // February 20 to March 11, with no holiday's words
    await page.goto("crossword.html");
    for (const { clue } of await answers(page, false)) {
      const says = clue.replace(/^\d+ (Across|Down)/, "");
      expect(day - (kept.seen.get(says) ?? -99), `${says}, day ${day}`).toBeGreaterThan(13);
      kept.seen.set(says, day);
    }
  }
});

Then("through December, a clue stays away for days once it's been used", async ({ page, kept }) => {
  kept.seen = new Map();
  for (let day = 1; day <= 31; day++) {
    await at(page, new Date(Date.UTC(2027, 11, day, 15)).toISOString());
    await page.goto("crossword.html");
    for (const { clue } of await answers(page, true)) {
      const says = clue.replace(/^\d+ (Across|Down)/, "");
      expect(day - (kept.seen.get(says) ?? -99), `${says}, December ${day}`).toBeGreaterThan(3);
      kept.seen.set(says, day);
    }
  }
});

Then("every holiday has some words, ready to use", async ({ page, kept }) => {
  [kept.names, kept.all] = await page.evaluate(() => [window.HOLIDAYS.map((h) => h.name), window.CROSSWORD_HOLIDAYS]);
  kept.lines = (text) => text.trim().split("\n").map((line) => line.split("|"));
  expect(Object.keys(kept.all).sort()).toEqual([...kept.names].sort());
  for (const name of kept.names) {
    const words = kept.lines(kept.all[name]);
    expect(new Set(words.map(([word]) => word)).size, name).toBe(words.length);
    for (const n of [3, 4, 5]) expect(words.filter(([word]) => word.length === n).length, `${name}: ${n} letters`).toBeGreaterThan(1);
    for (const [word, clue] of words) {
      expect(word).toMatch(/^[A-Z]{3,5}$/);
      expect(clue, word).toBeTruthy();
      expect(clue, word).not.toMatch(new RegExp(`\\b${word}\\b`, "i"));
    }
  }
});

Then("each holiday uses some of its own words on the day", async ({ page, kept }) => {
  for (const [day, name] of [["2026-12-31", "New Year’s Eve"], ["2027-01-18", "Martin Luther King Jr. Day"], ["2027-02-14", "Valentine’s Day"], ["2027-02-15", "Presidents’ Day"], ["2027-03-17", "St. Patrick’s Day"], ["2027-03-28", "Easter"], ["2027-05-09", "Mother’s Day"], ["2027-05-31", "Memorial Day"],
    ["2027-06-19", "Juneteenth"], ["2027-06-20", "Father’s Day"], ["2027-07-04", "Fourth of July"], ["2027-09-06", "Labor Day"], ["2027-10-31", "Halloween"], ["2027-11-11", "Veterans Day"], ["2027-11-25", "Thanksgiving"]]) await step(page, `At least two on ${name}`, async () => {
    await at(page, day + "T10:00:00-05:00");
    await page.goto("crossword.html");
    const clues = [], own = new Map(kept.lines(kept.all[name]).map(([word, clue]) => [clue, word]));
    for (let i = 0; i < 12; i++) {
      const clue = (await page.locator("#clue").textContent()).replace(/^\d+ (Across|Down)/, "");
      if (!clues.includes(clue)) clues.push(clue);
      await button(page, "Next clue").click();
    }
    expect(clues.filter((clue) => own.has(clue)).length).toBeGreaterThanOrEqual(2);
  });
});

Then("each letter lands in the next square of the same word", async ({ page, kept }) => {
  kept.word = await page.locator("#grid .word").evaluateAll((all) => all.map((b) => b.dataset.cell));
  kept.read = () => Promise.all(kept.word.map((cell) => page.locator(`#grid [data-cell="${cell}"] b`).textContent()));
  await page.keyboard.type("Q".repeat(kept.word.length));
  await page.locator(`#grid [data-cell="${kept.word[0]}"]`).click();
  if ((await page.locator("#grid .word").first().getAttribute("data-cell")) !== kept.word[0] || (await page.locator("#grid .word").nth(1).getAttribute("data-cell")) !== kept.word[1]) await page.locator(`#grid [data-cell="${kept.word[0]}"]`).click();
  const typed = "XYZXYZX".slice(0, kept.word.length);
  await page.keyboard.type(typed);
  expect((await kept.read()).join("")).toBe(typed);
});

Then("the buttons stay where they are when a hint speaks, on a phone with the room", async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 932 });
  const top = () => page.locator("#hint").evaluate((b) => Math.round(b.getBoundingClientRect().top + scrollY));
  const before = await top();
  await button(page, "Hint").click();
  await expect(page.locator("#say")).toContainText("isn’t right");
  expect(await top()).toBe(before);
});

Then("it is a day for crosswords {}", async ({ page, kept }, value) => {
  const [season, day, christmas] = [["at Christmas", "2026-12-24", true], ["in spring", "2027-04-03", false]].find(([season, day, christmas]) => String(season) === value);
  Object.assign(kept, { season, day, christmas });
  await at(page, `${kept.day}T10:00:00-05:00`);
});

Then("six in a row can be solved, with every word crossing and none used twice", async ({ page, kept }) => {
  for (let i = 0; i < 6; i++) {
    const all = await answers(page, kept.christmas), letters = {};
    expect(new Set(all.flatMap(({ words }) => words[0])).size).toBe(all.length);
    for (const { cells, words } of all) {
      expect(cells.filter((c) => all.filter((other) => other.cells.includes(c)).length === 2).length).toBeGreaterThanOrEqual(2);
      const word = words.find((w) => cells.every((c, n) => !letters[c] || letters[c] === w[n]));
      expect(word).toBeTruthy();
      cells.forEach((c, n) => { letters[c] = word[n]; });
    }
    if (kept.christmas) expect(all.filter(({ words }) => cluesIn("CROSSWORD_CHRISTMAS").has(words[0])).length).toBeGreaterThanOrEqual(2);
    for (const [cell, letter] of Object.entries(letters)) {
      await box(page, cell).click();
      await page.keyboard.press(letter);
    }
    await expect(page.locator("#say strong")).toContainText("You solved it!");
    await button(page, "New crossword").click();
  }
});

Then("every key is in sight on two sizes of small iPhone", async ({ page }) => {
  for (const [width, height, where] of [[375, 548, "an iPhone SE in Safari"], [320, 568, "the first iPhone SE"]]) await step(page, where, async () => {
    await page.setViewportSize({ width, height });
    await page.goto("crossword.html");
    await settled(page);
    await expect(page.locator("#keys button").last()).toBeInViewport({ ratio: 1 });
    expect((await page.locator("#grid button").first().boundingBox()).width).toBeGreaterThanOrEqual(27);
  });
});
