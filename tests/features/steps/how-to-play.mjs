import { Then, expect } from "./setup.mjs";
import { LETTER, step, OURS, PAGES, nameOf } from "../../helpers.mjs";
import { sheet, button } from "./tools.mjs";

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
