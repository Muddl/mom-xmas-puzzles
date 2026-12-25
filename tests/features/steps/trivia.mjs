import { readFileSync } from "node:fs";
import { Then, expect } from "./setup.mjs";
import { step, follow } from "../../helpers.mjs";
import { sheet, button, today, at, tile, settled } from "./tools.mjs";

// The right answer comes first on each line of trivia-questions.js.
const TRIVIA = readFileSync(new URL("../../../trivia-questions.js", import.meta.url), "utf8");
const questionsIn = (name) => TRIVIA.split(`window.${name} = \``)[1].split("`")[0].trim().split("\n").map((line) => line.split("|"));
// Seven questions and a saying for every holiday, asked on the day only.
const ownOf = (file, name) => { const window = {}; new Function("window", readFileSync(new URL("../../../" + file, import.meta.url), "utf8"))(window); return window[name]; };

Then("today's three start with Trivia", async ({ page }) => {
  await expect(today(page).first()).toHaveText("Trivia");
});

Then("today's three start with Christmas Trivia", async ({ page }) => {
  await expect(today(page).first()).toHaveText("Christmas Trivia");
});

Then("they know the answers", async ({ page, kept }) => {
  kept.all = new Map([...questionsIn("TRIVIA_CHRISTMAS"), ...questionsIn("TRIVIA_CHRISTMAS_MORE")].map(([question, ...answers]) => [question, answers]));
  kept.answers = page.locator("#answers button");
  kept.asked = () => page.locator("#question").textContent();
  kept.pick = async (isRight) => {
    const right = kept.all.get(await kept.asked())[0];
    const options = await kept.answers.allTextContents();
    await kept.answers.nth(options.findIndex((o) => (o === right) === isRight)).click();
    return right;
  };
});

Then("it opens on the first of seven questions, with four answers", async ({ page, kept }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Christmas Trivia");
  await expect(kept.answers).toHaveCount(4);
  await expect(page.getByRole("img", { name: "Question 1 of 7, 0 right so far" })).toBeVisible();
});

Then("a right answer turns green, and all of it fits on the screen", async ({ page, kept }) => {
  const right = await kept.pick(true);
  await expect(page.locator("#answers .right")).toHaveText(right);
  await expect(page.locator("#stars .hit")).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
});

Then("changing their mind afterwards doesn't count", async ({ page, kept }) => {
  await kept.answers.nth(0).click({ force: true });
  await kept.answers.nth(1).click({ force: true });
  await expect(page.locator("#stars .hit, #stars .miss")).toHaveCount(1);
});

Then("a wrong answer shows the right one", async ({ page, kept }) => {
  await button(page, "Next question").click();
  const right = await kept.pick(false);
  await expect(page.locator("#answers .right")).toHaveText(right);
  await expect(page.locator("#tell")).toContainText("Not quite. It’s");
  await expect(page.locator("#stars .miss")).toHaveCount(1);
});

Then("coming back goes on with the next question", async ({ page }) => {
  await page.reload();
  await expect(page.getByRole("img", { name: "Question 3 of 7, 1 right so far" })).toBeVisible();
});

Then("the end says how many were right, and can be shared", async ({ page, kept }) => {
  for (let i = 2; i < 7; i++) {
    await kept.pick(true);
    await page.locator("#on").click();
  }
  await expect(page.locator("#done, .note-done strong").first()).toHaveText("You got 6 of 7! Merry Christmas, Amy.");
  await button(page, "Share how it went").click();
  expect((await page.evaluate(() => window.shared)).text).toMatch(/^Christmas Trivia, Dec 26\n⭐▫️⭐⭐⭐⭐⭐\n6 of 7 right\nhttps?:.+trivia\.html\?set=christmas$/u);
});

Then("the home page knows it's finished", async ({ page }) => {
  await follow(page, page.getByRole("link", { name: "All puzzles" }));
  await tile(page, "Christmas").click();
  await expect(sheet(page).getByText("Finished today")).toHaveCount(1);
});

Then("every question and its answers fit", async ({ page }) => {
  for (const [question, ...answers] of ["TRIVIA", "TRIVIA_MORE", "TRIVIA_CHRISTMAS", "TRIVIA_CHRISTMAS_MORE"].flatMap(questionsIn).concat(Object.values(ownOf("trivia-questions.js", "TRIVIA_HOLIDAYS")).flatMap((set) => set.trim().split("\n").map((line) => line.split("|")))).sort((a, b) => b[0].length - a[0].length).slice(0, 6)) {
    await page.evaluate(([question, answers]) => {
      document.getElementById("question").textContent = question;
      document.querySelectorAll("#answers button").forEach((b, i) => { b.textContent = answers[i]; });
    }, [question, answers]);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), question).toBeLessThanOrEqual(0);
  }
});

Then("every line has a question and four different answers", async ({ page }) => {
  for (const name of ["TRIVIA", "TRIVIA_CHRISTMAS"]) await step(page, `${name}: a question and four different answers on every line`, () => {
    const all = [...questionsIn(name), ...questionsIn(name + "_MORE")];
    expect(all.filter((line) => line.length !== 5 || new Set(line).size !== 5 || line.some((part) => part !== part.trim() || !part))).toEqual([]);
    expect(new Set(all.map(([question]) => question)).size).toBe(all.length);
  });
});

Then("none is asked again until they've all had a turn, at Christmas and all year", async ({ page }) => {
  for (const [address, name, from] of [["trivia.html?set=christmas", "TRIVIA_CHRISTMAS", "2027-12-02"], ["trivia.html", "TRIVIA", "2027-02-01"]]) await step(page, `${address}: all different until every one has been asked`, async () => {
    const days = Math.floor((questionsIn(name).length + questionsIn(name + "_MORE").length) / 7), asked = [];
    const start = Math.ceil(Date.parse(from) / 864e5 / days) * days; // when a round of them starts
    for (let day = 0; day < days; day++) {
      await at(page, (start + day) * 864e5 + 17 * 36e5);
      await page.goto(address);
      for (let i = 0; i < 7; i++) {
        asked.push(await page.locator("#question").textContent());
        await page.locator("#answers button").first().evaluate((b) => b.click());
        await page.locator("#on").evaluate((b) => b.click());
      }
    }
    expect(new Set(asked).size).toBe(days * 7);
  });
});

Then("on Christmas Eve and Christmas Day only the older ones are asked, and the newer ones join in afterwards", async ({ page, kept }) => {
  kept.newer = new Set([...questionsIn("TRIVIA_MORE"), ...questionsIn("TRIVIA_CHRISTMAS_MORE")].map(([question]) => question));
  for (const address of ["trivia.html", "trivia.html?set=christmas"]) for (const day of ["2026-12-24", "2026-12-25"]) {
    await at(page, day + "T23:00:00-05:00");
    await page.goto(address);
    expect(kept.newer.has(await page.locator("#question").textContent()), `${address} on ${day}`).toBe(false);
  }
});

Then("each holiday has seven good questions, none of them asked anywhere else", async ({ kept }) => {
  kept.questions = ownOf("trivia-questions.js", "TRIVIA_HOLIDAYS");
  kept.sayings = ownOf("sayings.js", "SAYINGS_HOLIDAYS");
  const all = Object.values(kept.questions).flatMap((set) => set.trim().split("\n").map((line) => line.split("|")));
  for (const [name, set] of Object.entries(kept.questions)) expect(set.trim().split("\n"), name).toHaveLength(7);
  expect(all.filter((line) => line.length !== 5 || new Set(line).size !== 5 || line.some((part) => part !== part.trim() || !part))).toEqual([]);
  const everything = [...all, ...["TRIVIA", "TRIVIA_MORE", "TRIVIA_CHRISTMAS", "TRIVIA_CHRISTMAS_MORE"].flatMap(questionsIn)].map(([question]) => question);
  expect(new Set(everything).size).toBe(everything.length);
});

Then("each asks its own seven questions on the day, and has its own saying", async ({ page, kept }) => {
  kept.days = await page.evaluate(() => window.HOLIDAYS.map((h) => {
    for (let d = new Date(2026, 11, 26, 12); ; d.setDate(d.getDate() + 1)) {
      const on = window.holidayOn(d);
      if (on && on.today && on.name === h.name) return [h.name, h.title || h.name, d.getTime()];
    }
  }));
  expect(kept.days.map(([name]) => name).sort()).toEqual(Object.keys(kept.questions).sort());
  expect(Object.keys(kept.sayings).sort()).toEqual(Object.keys(kept.questions).sort());
  for (const [name, title, day] of kept.days) await step(page, name, async () => {
    await at(page, day);
    await page.goto("trivia.html");
    await expect(page.locator("h1")).toHaveText(title + " Trivia");
    const mine = kept.questions[name].trim().split("\n").map((line) => line.split("|")[0]), asked = [];
    for (let i = 0; i < 7; i++) {
      asked.push(await page.locator("#question").textContent());
      await page.locator("#answers button").first().evaluate((b) => b.click());
      await page.locator("#on").evaluate((b) => b.click());
    }
    expect(asked.sort()).toEqual(mine.sort());
    await page.goto("saying.html");
    await expect(page.locator("#meaning")).toHaveText(kept.sayings[name].split("|")[1]);
    await expect(page.locator("#board .word")).toHaveCount(kept.sayings[name].split("|")[0].split(" ").length);
    expect(kept.sayings[name].split("|")[0]).toMatch(/^[A-Za-z’,.!;: -]+[.!]$/);
    expect(await page.locator("#keys").evaluate((b) => b.getBoundingClientRect().bottom - innerHeight)).toBeLessThanOrEqual(0);
  });
});

Then("an extra round, and the day before, are from the usual list", async ({ page, kept }) => {
  await page.goto("trivia.html");
  await button(page, "New questions").click();
  await expect(page.locator("h1")).toHaveText("Trivia");
  await at(page, kept.days.find(([name]) => name === "Halloween")[2] - 864e5);
  await page.goto("trivia.html");
  await expect(page.locator("h1")).toHaveText("Trivia");
});

Then("trivia fits at six heights, from the whole screen down to one with every bar showing", async ({ page }) => {
  for (const height of [800, 767, 752, 740, 730, 680]) await step(page, `${height} tall`, async () => {
    await page.setViewportSize({ width: 1280, height });
    await page.goto("trivia.html");
    await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  });
});
