import { readFileSync } from "node:fs";
import { Then, expect } from "./setup.mjs";
import { step } from "../../helpers.mjs";
import { button, today, at, choosing, corner } from "./tools.mjs";

// Every holiday in holidays.js, on the days it really falls (from the government's lists of federal holidays, and church calendars for Easter).
const HOLIDAYS = [
  ["New Year’s Day", "Happy New Year", "2027-01-01"], ["Martin Luther King Jr. Day", "", "2027-01-18", "2028-01-17"],
  ["Valentine", "Happy Valentine’s Day", "2027-02-14"], ["Presidents’ Day", "Happy Presidents’ Day", "2027-02-15", "2028-02-21"],
  ["St. Patrick’s Day", "Happy St. Patrick’s Day", "2027-03-17"], ["Easter", "Happy Easter", "2027-03-28", "2028-04-16", "2029-04-01", "2030-04-21"],
  ["Mother’s Day", "Happy Mother’s Day", "2027-05-09", "2028-05-14"], ["Memorial Day", "", "2027-05-31", "2028-05-29"],
  ["Juneteenth", "Happy Juneteenth", "2027-06-19"], ["Father’s Day", "Happy Father’s Day", "2027-06-20", "2028-06-18"],
  ["Fourth of July", "Happy Fourth of July", "2027-07-04"], ["Labor Day", "Happy Labor Day", "2027-09-06", "2028-09-04"],
  ["Halloween", "Happy Halloween", "2027-10-31"], ["Veterans Day", "", "2027-11-11"],
  ["Thanksgiving", "Happy Thanksgiving", "2027-11-25", "2028-11-23"], ["New Year’s Eve", "Happy New Year’s Eve", "2027-12-31"],
];

Then("each day has its own wish in the finished note", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("name", '"Amy"'));
  for (const [day, wish] of [["2026-12-30", "Merry Christmas"], ["2026-12-31", "Happy New Year’s Eve"], ["2027-01-01", "Happy New Year"], ["2027-01-04", "Happy New Year"],
    ["2027-01-18", "Well done"], ["2027-10-20", "Well done"], ["2027-10-31", "Happy Halloween"]]) await step(page, `${day}: ${wish}`, async () => {
    await at(page, day + "T10:00:00-05:00");
    await page.goto("pieces.html");
    expect(await page.evaluate(() => {
      const box = document.createElement("div");
      window.daily.note(box, { game: "Solitaire", url: "cards.html?game=solitaire", title: "You won!", today: true, result: ["Won"] });
      return box.querySelector("strong").textContent;
    })).toBe(`You won! ${wish}, Amy.`);
  });
});

Then("each holiday has its greeting, its look and its own word search, on the right day every year", async ({ page }) => {
  expect(await page.evaluate(() => window.HOLIDAYS.length)).toBe(HOLIDAYS.length);
  for (const [name, greeting, ...days] of HOLIDAYS) for (const day of days) await step(page, `${name}, ${day}`, async () => {
    await at(page, day + "T10:00:00-05:00");
    await page.goto("./");
    expect((await page.locator("h1").textContent()).replace(/\s/g, " ")).toBe((greeting || "Good morning") + ", Amy");
    const quiet = page.locator("#occasion"); // the solemn ones are named more quietly
    if (greeting) await expect(quiet).toBeHidden(); else await expect(quiet).toHaveText("Today is " + name);
    const newYear = name.startsWith("New Year"); // within the Christmas look
    await expect(page.locator(".arch .emblem")).toHaveCount(newYear ? 0 : 1);
    await expect(page.locator(".arch .everyday")).toBeHidden();
    await expect(today(page)).toContainText([name === "New Year’s Day" ? "Clock Hunt" : await page.evaluate(() => !document.documentElement.classList.contains("christmas") && window.holiday.hunt?.[0]) || name + " Word Search"]);
    await page.goto("word-search.html");
    await expect(page.locator("h1")).toHaveText(name + " Word Search");
    await expect(page.locator("#words li")).toHaveCount(8);
  });
});

Then("an extra word search that day has an ordinary theme", async ({ page }) => {
  await at(page, "2027-11-25T10:00:00-05:00");
  await page.reload();
  await button(page, "New word search").click();
  await expect(page.locator("h1")).not.toHaveText(/Thanksgiving/);
});

Then("an ordinary day has none of it", async ({ page }) => {
  for (const day of ["2027-05-02", "2027-11-26", "2027-08-10"]) {
    await at(page, day + "T10:00:00-05:00");
    await page.goto("./");
    expect((await page.locator("h1").textContent()).replace(/\s/g, " ")).toBe("Good morning, Amy");
    await expect(page.locator(".arch .emblem")).toHaveCount(0);
    await expect(page.locator(".arch .everyday")).toBeVisible();
  }
});

Then("the look comes on ahead of the day, with an ordinary greeting", async ({ page }) => {
  await expect(page.locator("html")).toHaveClass(/on-halloween/);
  expect((await page.locator("h1").textContent()).replace(/\s/g, " ")).toBe("Good morning, Amy");
  await expect(page.locator(".drift svg").first()).toBeAttached();
});

Then("Flower Beds grows pumpkins, and says so", async ({ page }) => {
  await page.goto("flower-beds.html");
  await expect(page.locator("header p").first()).toHaveText("Plant one pumpkin in each row, column and colored bed. Pumpkins can’t touch, even at the corners.");
  const bed = page.locator("#garden button").nth(20);
  await bed.click();
  await bed.click();
  await expect(bed).toHaveAccessibleName(/, pumpkin$/);
});

Then("Matching Tiles has a pumpkin, a bat, a ghost and candy corn, two of each", async ({ page }) => {
  await page.goto("tiles.html");
  await expect(page.locator("#table button:visible").first()).toBeVisible();
  const taps = [];
  while (await button(page, "Hint").isVisible()) { // two at a time, until they've all been seen
    await button(page, "Hint").click();
    const two = await page.locator("#table .nudge").evaluateAll((all) => all.map((b) => [b.dataset.cell, b.getAttribute("aria-label").split(", ")[0]]));
    expect(two.length).toBe(2);
    for (const [cell, name] of two) { taps.push(name); await page.locator(`#table [data-cell="${cell}"]:not(.leaving)`).click(); }
  }
  for (const name of ["Jack-o’-lantern", "Bat", "Ghost", "Candy corn"]) expect(taps.filter((t) => t === name)).toHaveLength(2);
});

Then("the jigsaw has a Halloween picture to choose before the day, and starts with it on the day", async ({ page }) => {
  await page.goto("jigsaw.html");
  await choosing(page).click();
  await expect(page.locator(".pictures button")).toHaveCount(21);
  await expect(page.locator(".pictures button").first()).not.toHaveAccessibleName(/Halloween/);
  await expect(button(page, "A crooked old house on Halloween night")).toBeVisible();
  await at(page, "2027-10-31T10:00:00-05:00");
  await page.goto("jigsaw.html");
  await choosing(page).click();
  await expect(page.locator(".pictures button").first()).toHaveAccessibleName(/Halloween night, today’s/);
});

Then("on the day, the hidden picture is a pumpkin", async ({ page }) => {
  await page.goto("hidden-pictures.html");
  await expect(page.locator("#board button").first()).toBeVisible();
  while (await button(page, "Hint").isVisible()) {
    await button(page, "Hint").click();
    const squares = await page.locator("#board button").evaluateAll((all) => all.flatMap((b, i) => b.classList.contains("nudge") ? [i] : []));
    for (const i of squares) await page.locator("#board button").nth(i).click();
  }
  await expect(page.locator(".note-done strong")).toContainText("pumpkin");
});

Then("every holiday is dark too", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("colors", '"dark"'));
  for (const [name, , day] of HOLIDAYS) await step(page, name, async () => {
    await at(page, day + "T19:00:00-05:00");
    await page.goto("./");
    expect(await corner(page)).toBeLessThan(150);
  });
});

Then("each holiday has its drawings, enough words, and a hidden picture that exists", async ({ page, kept }) => {
  kept.hidden = readFileSync(new URL("../../../hidden-pictures.js", import.meta.url), "utf8");
  kept.all = await page.evaluate(() => window.HOLIDAYS.map((h) => ({ ...h, missing: h.art.concat(h.flower ? h.flower[1] : []).filter((a) => !window.holidayArt(a)) })));
  for (const h of kept.all) {
    expect(h.missing, h.name).toEqual([]);
    const words = h.words.split(" ");
    expect(new Set(words).size, h.name).toBeGreaterThanOrEqual(12);
    for (const word of words) expect(word, h.name).toMatch(/^[A-Z]{4,8}$/);
    if (h.picture) expect(kept.hidden).toContain(`["${h.picture}"`);
  }
});

Then("each holiday has its own drawings in the confetti, some have fireworks, and quiet days have neither", async ({ page }) => {
  for (const [day, art, fireworks] of [["2027-02-02", 0, 0], ["2026-12-24", 12, 0], ["2026-12-31", 12, 48], ["2027-02-14", 12, 0], ["2027-07-04", 12, 48], ["2027-10-31", 12, 0], ["2027-05-31", 0, 0]]) await step(page, day, async () => {
    await at(page, day + "T10:00:00-05:00");
    await page.goto("trivia.html");
    expect(await page.evaluate(() => {
      window.daily.celebrate();
      const all = [...document.querySelectorAll(".confetti")];
      return [all.filter((b) => b.querySelector("svg > *")).length, all.filter((b) => b.matches(".spark")).length, all.length > 30];
    })).toEqual([art, fireworks, true]);
    await expect(page.locator(".confetti")).toHaveCount(0, { timeout: 9000 }); // and it cleans up after itself
  });
});
