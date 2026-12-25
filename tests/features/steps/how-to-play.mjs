import { Then, expect } from "./setup.mjs";
import { LETTER, step, OURS, PAGES, DAILY, nameOf } from "../../helpers.mjs";
import { sheet, button, at } from "./tools.mjs";

const howTo = (page) => button(page, "How to play");

Then("the guide says ten candy canes are hiding", async ({ page }) => {
  await expect(page.locator("dialog[open]")).toContainText("Ten candy canes are hiding");
});

Then("the guide talks about the things on the list", async ({ page }) => {
  await expect(page.locator("dialog[open]")).toContainText("each thing on the list");
});

Then("every guide has a few short steps and a drawing, and names buttons that are really there", async ({ page, kept }) => {
  kept.seen = [];
  for (const address of PAGES) {
    await page.goto(address);
    await expect(page.locator(OURS[address]).first()).toBeVisible();
    await step(page, `${nameOf(address)}: a few steps and a drawing, and it goes away again`, async () => {
      await howTo(page).click();
      const steps = await sheet(page).getByRole("listitem").allTextContents();
      expect(steps.length).toBeGreaterThan(1);
      expect(steps.length).toBeLessThanOrEqual(4);
      for (const words of steps) expect(words.length, words).toBeLessThan(150);
      expect(await sheet(page).locator("svg.example > *").count()).toBeGreaterThan(0);
      expect(await page.evaluate(() => { const b = document.querySelector(".guide .sheet-body"); return b.scrollWidth - b.clientWidth; }), "nothing off the side").toBeLessThanOrEqual(0);
      // Every button it names is one the game has.
      const named = await sheet(page).locator("li b").allTextContents();
      const there = await page.evaluate(() => [].map.call(document.querySelectorAll("main button, main a"), (b) => b.textContent.trim()));
      for (const name of named) if (name !== "Done" || !address.startsWith("wreath")) expect(there, `${name} in ${address}`).toContain(name); // the wreath's button says Mix until a word is begun
      kept.seen.push(address.split("?level")[0].split("?set")[0].split("?scene")[0] + "|" + steps.join());
      await sheet(page).getByRole("button", { name: "Done" }).click();
      await expect(sheet(page)).toBeHidden();
      await expect(howTo(page)).toBeFocused();
    });
  }
  kept.games = new Set(kept.seen.map((s) => s.split("|")[0]));
  expect(new Set(kept.seen.map((s) => s.split("|")[1])).size, "each game has its own words").toBe(kept.games.size);
});

Then("typing with the guide open doesn't reach the crossword behind it", async ({ page, kept }) => {
  await page.locator("#grid button").first().click();
  await page.keyboard.type("A");
  kept.letters = () => page.locator("#grid button b").allTextContents();
  kept.before = await kept.letters();
  expect(kept.before.join("")).toBe("A");
  await howTo(page).click();
  await expect(sheet(page)).toBeVisible();
  await page.keyboard.type("BC");
  expect(await kept.letters()).toEqual(kept.before);
});

Then("the Escape key, or a tap beside it, puts the guide away", async ({ page, kept }) => {
  await page.keyboard.press("Escape");
  await expect(sheet(page)).toBeHidden();
  await howTo(page).click();
  await expect(sheet(page)).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(sheet(page)).toBeHidden();
  expect(await kept.letters()).toEqual(kept.before);
});

Then("in every game, both buttons share a line and the guide fits", async ({ page }) => {
  for (const address of PAGES) {
    await page.goto(address);
    await page.evaluate(() => { document.documentElement.style.font = "28px sans-serif"; });
    await step(page, `${nameOf(address)}: both buttons share a line, and the last step can be reached`, async () => {
      const tops = await page.locator(".top .back").evaluateAll((all) => all.map((b) => Math.round(b.getBoundingClientRect().top)));
      expect(tops.length).toBe(2);
      expect(tops[0]).toBe(tops[1]);
      await howTo(page).click();
      const last = sheet(page).getByRole("listitem").last();
      await last.scrollIntoViewIfNeeded();
      await expect(last).toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
  }
});

Then("the guide says how a word search goes", async ({ page }) => {
  await page.goto(LETTER);
  await howTo(page).click();
  await expect(sheet(page).getByRole("listitem").first()).toContainText("Find each word");
});

Then("there's no guide where there's nothing to play", async ({ page }) => {
  await page.goto("about:blank");
  await page.goto("letter.html");
  await expect(page.locator("#write")).toBeVisible();
  await expect(howTo(page)).toHaveCount(0);
  await page.goto("about:blank");
  await page.goto(LETTER.slice(0, 40));
  await expect(page.getByRole("heading", { name: "This link got cut short" })).toBeVisible();
  await expect(howTo(page)).toBeHidden();
});

const lines = (page) => page.locator("header p").filter({ visible: true }).allTextContents();
const hintsFinish = async (page) => {
  const last = page.locator(".note-done");
  for (let i = 0; i < 60 && !(await last.count()); i++) await button(page, "Hint").click();
};

Then("a game they haven't finished before says how it goes, and that it's the same for everyone", async ({ page, kept }) => {
  await page.goto("saying.html");
  kept.first = await lines(page);
  expect(kept.first).toEqual(["Each number is one letter, the same all through.", "Today’s saying, the same for everyone"]);
});

Then("it keeps saying so as they finish it, so nothing jumps", async ({ page, kept }) => {
  await hintsFinish(page);
  await expect(page.locator(".note-done")).toBeVisible();
  expect(await lines(page)).toEqual(kept.first);
});

Then("the next one leaves that out, and so does the page from then on", async ({ page }) => {
  await button(page, "New saying").click();
  await expect.poll(() => lines(page)).toEqual(["An extra one"]);
  await at(page, "2027-02-03T10:00:00-05:00");
  await page.reload();
  await expect.poll(() => lines(page)).toEqual(["Today’s saying"]);
});

Then("How to play is still there for anyone who forgets", async ({ page }) => {
  await howTo(page).click();
  await expect(sheet(page).getByRole("listitem").first()).toContainText("Every number stands for one letter");
});

Then("a game they haven't finished still says how it goes", async ({ page }) => {
  await page.goto("flower-beds.html");
  expect(await lines(page)).toHaveLength(2);
});

const knows = (page) => page.evaluate(() => document.documentElement.classList.contains("knows"));
Then("finishing one card game leaves the words in the others, and any level or way of turning the cards counts for its game", async ({ page }) => {
  await page.goto("cards.html?game=solitaire&turn=3");
  await page.evaluate(() => {
    const box = document.createElement("div");
    for (const url of ["cards.html?game=solitaire&turn=3", "sudoku.html?level=hard"]) window.daily.note(box, { game: "", url, title: "", today: true, result: [] });
  });
  for (const [address, yes] of [["cards.html?game=solitaire", true], ["cards.html?game=solitaire&turn=3", true], ["cards.html?game=freecell", false], ["sudoku.html", true], ["sudoku.html?level=medium", true], ["quilt.html", false]]) {
    await page.goto(address);
    expect(await knows(page), address).toBe(yes);
  }
});

Then("every game of ours has its quieter page, with nothing but the day under its name", async ({ page }) => {
  await page.evaluate((all) => localStorage.setItem("known", JSON.stringify(all)), [...new Set(DAILY.map((a) => a.replace("&turn=3", "").split(/\?(?:level|set)/)[0]))]);
  for (const address of DAILY) {
    await page.goto(address);
    await expect(page.locator(OURS[address]).first()).toBeVisible();
    const said = await lines(page);
    expect(said.length, address).toBeLessThanOrEqual(1);
    for (const words of said) expect(words, address).toMatch(/^Today’s [a-z ]+$/);
  }
});
