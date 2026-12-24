import { readFileSync } from "node:fs";
import { Then, expect } from "./setup.mjs";
import { step } from "../../helpers.mjs";
import { button, at, settled, slide, middle, cluesIn } from "./tools.mjs";

// What a finished quilt says, from letting hints finish the same one somewhere else.
const sewnQuilt = async (browser, info, time) => {
  const context = await browser.newContext({ baseURL: info.project.use.baseURL, timezoneId: "America/New_York", serviceWorkers: "block" });
  const page = await context.newPage();
  await at(page, time);
  await page.goto("quilt.html");
  while (await button(page, "Give me a hint").isVisible()) await button(page, "Give me a hint").evaluate((b) => b.click());
  const letters = await page.locator("#board > *").allTextContents();
  await context.close();
  return letters;
};
const quiltWords = (letters) => [0, 2, 4].flatMap((n) => [[0, 1, 2, 3, 4].map((i) => letters[n * 5 + i]).join(""), [0, 1, 2, 3, 4].map((i) => letters[i * 5 + n]).join("")]);
// Each line of wreath-words.js is six letters and the words to find in them.
const WREATHS = readFileSync(new URL("../../../wreath-words.js", import.meta.url), "utf8");
const wreathsIn = (name) => WREATHS.split(`window.${name} = \``)[1].split("`")[0].trim().split("\n").map((line) => line.split("|"));

Then("it is the morning of December 26, with the finished quilt known", async ({ browser, $testInfo, page, kept }) => {
  kept.day = "2026-12-26T10:00:00-05:00";
  kept.answer = await sewnQuilt(browser, $testInfo, kept.day);
  await at(page, kept.day);
});

Then("a few letters are already in place, and it all fits on the screen", async ({ page, kept }) => {
  kept.patches = page.locator("#board > *");
  kept.letters = () => kept.patches.allTextContents();
  // Two patches where a swap puts the first one right.
  kept.pair = async () => {
      const now = await kept.letters(), to = now.findIndex((l, i) => l && l !== kept.answer[i]);
      return [now.findIndex((l, i) => i !== to && l === kept.answer[to] && l !== kept.answer[i]), to];
    };
  const set = await page.locator("#board .set").count();
  expect(set).toBeGreaterThan(3);
  expect(set).toBeLessThan(9);
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
});

Then("green and gold tell the truth", async ({ kept }) => {
  const now = await kept.letters(), looks = await kept.patches.evaluateAll((all) => all.map((b) => b.className));
  for (let i = 0; i < 25; i++) if (now[i]) {
    expect(looks[i] === "set", `patch ${i}`).toBe(now[i] === kept.answer[i]);
    const lines = [];
    if (Math.floor(i / 5) % 2 === 0) lines.push([0, 1, 2, 3, 4].map((n) => i - i % 5 + n));
    if (i % 5 % 2 === 0) lines.push([0, 1, 2, 3, 4].map((n) => n * 5 + i % 5));
    if (looks[i] === "near") expect(lines.some((line) => line.some((c) => c !== i && kept.answer[c] === now[i] && now[c] !== kept.answer[c])), `patch ${i}`).toBe(true);
  }
});

Then("tapping two letters swaps them", async ({ page, kept }) => {
  const before = await kept.letters(), [from, to] = await kept.pair();
  await kept.patches.nth(from).click();
  await expect(kept.patches.nth(from)).toHaveAttribute("aria-pressed", "true");
  await kept.patches.nth(to).click();
  await expect(kept.patches.nth(to)).toHaveText(before[from]);
  await expect(kept.patches.nth(from)).toHaveText(before[to]);
  await expect(kept.patches.nth(to)).toHaveClass(/set/);
  await expect(page.locator("#count")).toHaveText("1 swap so far");
});

Then("so does dragging one onto the other", async ({ page, kept }) => {
  await settled(page);
  const [from, to] = await kept.pair(), a = await middle(kept.patches.nth(from)), b = await middle(kept.patches.nth(to));
  await slide(page, a, b);
  await expect(kept.patches.nth(to)).toHaveClass(/set/);
  await expect(page.locator("#count")).toHaveText("2 swaps so far");
});

Then("a letter in its place stays there", async ({ page }) => {
  await settled(page);
  await page.locator("#board .set").first().click();
  await expect(page.locator("#say")).toHaveText("That one is already in its place.");
  await expect(page.locator("#count")).toHaveText("2 swaps so far");
});

Then("the quilt is as they left it after coming back", async ({ page, kept }) => {
  const before = await kept.letters();
  await page.reload();
  expect(await kept.letters()).toEqual(before);
});

Then("the last swap finishes it", async ({ page, kept }) => {
  while (!(await page.locator(".note-done").count())) for (const patch of await kept.pair()) await kept.patches.nth(patch).evaluate((b) => b.click());
  await expect(page.locator(".note-done strong")).toHaveText("It all fits! Merry Christmas, Amy.");
  await button(page, "Share how it went").click();
  expect((await page.evaluate(() => window.shared)).text).toMatch(/^Word Quilt, Dec 26\n🧵 Six words in \d+ swaps\nNo hints\nhttps?:.+quilt\.html$/u);
});

Then("it is a day for quilts {}, with every word they can use to hand", async ({ page, kept }, value) => {
  const [season, day] = [["at Christmas", "2026-12-24T10:00:00-05:00"], ["all year", "2027-02-02T10:00:00-05:00"]].find(([season, day]) => String(season) === value);
  Object.assign(kept, { season, day });
  kept.script = await (await page.request.get("quilt.js")).text();
  kept.festive = [...cluesIn("CROSSWORD_CHRISTMAS").keys()];
  kept.known = new Set([...kept.script.match(/\b[A-Z]{5}\b/g), ...cluesIn("CROSSWORD").keys(), ...kept.festive]);
  await at(page, kept.day);
});

Then("twenty-five quilts are all different, and made of real words", async ({ page, kept }) => {
  kept.seen = new Set();
  for (let i = 0; i < 25; i++) {
    const letters = await page.evaluate(() => {
      while (!document.getElementById("hint").hidden) document.getElementById("hint").click();
      const letters = [...document.querySelectorAll("#board > *")].map((b) => b.textContent);
      document.getElementById("next").click();
      return letters;
    });
    const words = quiltWords(letters);
    expect(words.filter((w) => !kept.known.has(w))).toEqual([]);
    expect(new Set(words).size).toBe(6);
    if (kept.season === "at Christmas") expect(words.some((w) => kept.festive.includes(w)), words.join()).toBe(true);
    kept.seen.add(words.join());
  }
  expect(kept.seen.size).toBe(25);
});

Then("there are six letters, and the words to find as empty boxes, all on one screen", async ({ page, kept }) => {
  kept.letters = page.locator("#board .letter");
  kept.says = page.locator("#word");
  kept.found = page.locator("#words .found");
  kept.six = (await kept.letters.allTextContents()).sort().join("");
  kept.words = wreathsIn("WREATH_CHRISTMAS").find(([base]) => [...base].sort().join("") === kept.six)[1].split(" ");
  // The place of each letter of a word, never the same one twice.
  kept.places = async (word) => {
      const now = await kept.letters.allTextContents();
      return [...word].map((l) => { const i = now.indexOf(l); now[i] = ""; return i; });
    };
  kept.tapOut = async (word) => { for (const i of await kept.places(word)) await kept.letters.nth(i).click(); };
  await expect(kept.letters).toHaveCount(6);
  expect(await page.locator("#words li").evaluateAll((all) => all.map((li) => li.children.length))).toEqual(kept.words.map((w) => w.length));
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
});

Then("tapping letters and Done finds a word", async ({ page, kept }) => {
  await kept.tapOut(kept.words[0]);
  await expect(kept.says).toHaveText(kept.words[0]);
  await button(page, "Done").click();
  await expect(kept.found).toHaveText([kept.words[0]]);
  await expect(kept.says).toContainText(kept.words[0]);
});

Then("so does sliding from letter to letter", async ({ page, kept }) => {
  await settled(page);
  const word = kept.words[kept.words.length - 2], spots = [];
  for (const i of await kept.places(word)) spots.push(await middle(kept.letters.nth(i)));
  await page.mouse.move(spots[0].x, spots[0].y);
  await page.mouse.down();
  // Round by the center when the straight way would touch another letter.
  const center = await middle(page.locator("#board"));
  for (const spot of spots.slice(1)) {
    await page.mouse.move(center.x, center.y, { steps: 4 });
    await page.mouse.move(spot.x, spot.y, { steps: 4 });
  }
  await expect(kept.says).toHaveText(word);
  await page.mouse.up();
  await expect(kept.found).toHaveCount(2);
});

Then("the same word again, and letters that aren't a word, are told apart kindly", async ({ page, kept }) => {
  await kept.tapOut(kept.words[0]);
  await button(page, "Done").click();
  await expect(kept.says).toHaveText(`You have ${kept.words[0]} already`);
  const nonsense = (await kept.letters.allTextContents()).filter((l) => !"AEIOU".includes(l)).slice(0, 3).join("");
  await kept.tapOut(nonsense);
  await button(page, "Done").click();
  await expect(kept.says).toHaveText(`${nonsense} isn’t in our list`);
  await expect(kept.found).toHaveCount(2);
});

Then("“Mix” moves the letters, and keeps them all", async ({ page, kept }) => {
  const before = await kept.letters.first().boundingBox();
  await button(page, "Mix").click();
  await settled(page);
  const spots = await page.locator("#board .letter").evaluateAll((all) => all.map((b) => b.style.left + b.style.top));
  expect(new Set(spots).size).toBe(6);
  expect(await kept.letters.first().boundingBox()).not.toEqual(before);
});

Then("the wreath is as they left it after coming back", async ({ page, kept }) => {
  await page.reload();
  await expect(kept.found).toHaveCount(2);
});

Then("a hint gives the next letter, and the last word finishes it", async ({ page, kept }) => {
  await button(page, "Give me a hint").click();
  await expect(page.locator("#words li:not(.found) b:not(:empty)")).toHaveCount(1);
  const have = await kept.found.allTextContents();
  for (const word of kept.words.filter((w) => !have.includes(w))) { await kept.tapOut(word); await button(page, "Done").click(); }
  await expect(page.locator(".note-done strong")).toHaveText("Every word found! Merry Christmas, Amy.");
  await button(page, "Share how it went").click();
  expect((await page.evaluate(() => window.shared)).text).toMatch(/^Word Wreath, Dec 26\n🌿 \d+ words\n1 hint\nhttps?:.+wreath\.html$/u);
});

Then("typing a real word that isn't on the list counts it as an extra", async ({ page, kept }) => {
  kept.six = await page.locator("#board .letter").allTextContents();
  kept.fits = (word) => { const left = [...kept.six]; return [...word].every((l) => { const i = left.indexOf(l); left[i] = ""; return i >= 0; }); };
  kept.words = wreathsIn("WREATH").find(([base]) => kept.fits(base))[1].split(" ");
  kept.extra = WREATHS.split("window.WREATH_EXTRA = `")[1].split("`")[0].trim().split(/\s+/).find((w) => kept.fits(w) && !kept.words.includes(w));
  await page.keyboard.type(kept.extra);
  await page.keyboard.press("Enter");
  await expect(page.locator("#word")).toHaveText(`${kept.extra} is an extra word. That makes 1.`);
  await expect(page.locator("#words .found")).toHaveCount(0);
});

Then("each holiday has its own words in both", async ({ page, kept }) => {
  kept.own = await page.evaluate(() => window.CROSSWORD_HOLIDAYS);
  kept.wreaths = wreathsIn("WREATH_HOLIDAYS");
  kept.names = Object.keys(kept.own);
  expect(kept.wreaths.map(([name]) => name).sort()).toEqual([...kept.names].sort());
  for (const [day, name] of [["2026-12-31", "New Year’s Eve"], ["2027-01-18", "Martin Luther King Jr. Day"], ["2027-02-14", "Valentine’s Day"], ["2027-02-15", "Presidents’ Day"], ["2027-03-17", "St. Patrick’s Day"], ["2027-03-28", "Easter"], ["2027-05-09", "Mother’s Day"], ["2027-05-31", "Memorial Day"],
    ["2027-06-19", "Juneteenth"], ["2027-06-20", "Father’s Day"], ["2027-07-04", "Fourth of July"], ["2027-09-06", "Labor Day"], ["2027-10-31", "Halloween"], ["2027-11-11", "Veterans Day"], ["2027-11-25", "Thanksgiving"]]) await step(page, name, async () => {
    await at(page, day + "T10:00:00-05:00");
    await page.goto("quilt.html");
    const letters = await page.evaluate(() => {
      while (!document.getElementById("hint").hidden) document.getElementById("hint").click();
      return [...document.querySelectorAll("#board > *")].map((b) => b.textContent);
    });
    const known = kept.own[name].trim().split("\n").map((line) => line.split("|")[0]);
    expect(quiltWords(letters).some((w) => known.includes(w)), quiltWords(letters).join()).toBe(true);
    await page.goto("wreath.html");
    const [, base, words] = kept.wreaths.find(([n]) => n === name);
    expect((await page.locator("#board .letter").allTextContents()).sort()).toEqual([...base].sort());
    await expect(page.locator("#words li")).toHaveCount(words.split(" ").length);
  });
});

Then("every word in every wreath can be made from its six letters", async ({ kept }) => {
  kept.lists = [wreathsIn("WREATH"), wreathsIn("WREATH_CHRISTMAS")];
  expect(kept.lists.map((l) => l.length)).toEqual([154, 28]);
  for (const [base, line] of [...kept.lists.flat(), ...wreathsIn("WREATH_HOLIDAYS").map((l) => l.slice(1))]) {
    const words = line.split(" ");
    expect(base).toMatch(/^[A-Z]{6}$/);
    expect(words).toContain(base);
    expect(new Set(words).size, base).toBe(words.length);
    expect(words.length, base).toBeGreaterThan(6);
    expect(words.length, base).toBeLessThan(10);
    for (const word of words) {
      const left = [...base];
      expect(word.length, word).toBeGreaterThan(2);
      for (const l of word) { expect(left, `${word} from ${base}`).toContain(l); left.splice(left.indexOf(l), 1); }
    }
  }
});

Then("Word Wreath says how to start", async ({ page }) => {
  await expect(page.locator("#word")).toHaveText("Slide or tap letters to spell a word.");
});

Then("the words about starting are gone", async ({ page }) => {
  await expect(page.locator("#word")).toHaveText("");
});

Then("they are still gone", async ({ page }) => {
  await expect(page.locator("#word")).toHaveText("");
});

Then("Secret Saying says how to start", async ({ page }) => {
  await expect(page.locator("#say")).toHaveText("Each number stands for one letter.");
});

Then("those words go too", async ({ page }) => {
  await expect(page.locator("#say")).toHaveText("");
});

Then("a taller phone has room to say how it works all the time", async ({ page }) => {
  await button(page, "Today’s saying").or(button(page, "New saying")).click();
  await expect(page.locator(".how")).toBeVisible();
  await expect(page.locator("#say")).toHaveText("");
});
