import { readFileSync, readdirSync } from "node:fs";
import { Then, expect } from "./setup.mjs";
import { step, OURS, PAGES, nameOf } from "../../helpers.mjs";
import { done, sheet, button, today, at, corner } from "./tools.mjs";

const options = (page) => page.getByRole("button", { name: "Options" }).click();
const toggle = (page) => sheet(page).getByRole("switch", { name: "Little animations" });
const moving = (page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
const colors = (page, name) => sheet(page).getByRole("radio", { name, exact: true });

Then("the name can be changed in Options", async ({ page }) => {
  await options(page);
  await sheet(page).getByLabel("Your name").fill("Rosie");
  await done(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/, Rosie$/);
});

Then("“How it works” is there to read again", async ({ page }) => {
  await options(page);
  await sheet(page).getByRole("button", { name: "How it works" }).click();
  await expect(sheet(page).getByRole("listitem")).toHaveCount(3);
});

Then("the season has the {}", async ({ page, kept }, value) => {
  const [look, day, drifting] = [
      ["Christmas look", "2026-12-24T10:00:00-05:00", ".flake"],
      ["everyday look", "2027-02-02T10:00:00-05:00", ".petal"]].find(([look, day, drifting]) => String(look) === value);
  Object.assign(kept, { look, day, drifting });
  await at(page, kept.day);
});

Then("snowflakes or petals drift by", async ({ page, kept }) => {
  await expect(page.locator(".drift " + kept.drifting).first()).toBeVisible();
  await page.waitForTimeout(1500);
  expect(await moving(page)).toBeGreaterThan(0);
});

Then("they never get in the way of a tap", async ({ page }) => {
  await expect(page.locator(".drift")).toHaveCSS("pointer-events", "none");
});

Then("one switch in Options stops everything", async ({ page }) => {
  await options(page);
  await expect(toggle(page)).toHaveAttribute("aria-checked", "true");
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
  await done(page);
  await expect(sheet(page)).toBeHidden();
  await expect(page.locator(".drift")).toBeHidden();
  expect(await moving(page)).toBe(0);
});

Then("it stays off next time", async ({ page }) => {
  await page.reload();
  await expect(today(page).first()).toBeVisible();
  expect(await moving(page)).toBe(0);
  await expect(page.locator(".drift")).toBeHidden();
});

Then("the animations can be turned back on", async ({ page, kept }) => {
  await options(page);
  await toggle(page).click();
  await done(page);
  await expect(sheet(page)).toBeHidden();
  await expect(page.locator(".drift " + kept.drifting).first()).toBeVisible();
});

Then("animations start off", async ({ page }) => {
  await expect(today(page).first()).toBeVisible();
  expect(await moving(page)).toBe(0);
});

Then("they can still be switched on in Options", async ({ page }) => {
  await options(page);
  await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
  await toggle(page).click();
  await done(page);
  await expect(sheet(page)).toBeHidden();
  expect(await moving(page)).toBeGreaterThan(0);
});

Then("the pages stay light in Chrome, even when it darkens websites", async ({ playwright, baseURL, kept }) => {
  kept.browser = await playwright.chromium.launch({ executablePath: process.env.CHROMIUM, args: ["--blink-settings=forceDarkModeEnabled=true"] });
  kept.page = await kept.browser.newPage({ baseURL, serviceWorkers: "block", colorScheme: "dark" });
  for (const address of ["./", "jigsaw.html", "hidden-pictures.html"]) {
    await kept.page.goto(address);
    const picture = (await kept.page.screenshot()).toString("base64");
    const [red, green, blue] = await kept.page.evaluate(async (png) => {
      const image = new Image(); image.src = "data:image/png;base64," + png; await image.decode();
      const pen = document.createElement("canvas").getContext("2d"); pen.drawImage(image, 0, 0);
      return [...pen.getImageData(2, 2, 1, 1).data];
    }, picture);
    expect(red + green + blue, `${address} stays light in the corner`).toBeGreaterThan(500);
  }
  await kept.browser.close();
});

Then("every game makes the same small movements, and none when animations are off", async ({ page, kept }) => {
  await page.addInitScript(() => {
    window.moved = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...how) { window.moved.push(this.className?.baseVal ?? this.className ?? ""); return animate.apply(this, how); };
  });
  kept.again = (name) => () => button(page, name).click();
  kept.games = {
    "word-search.html": [kept.again("New word search")],
    "flower-beds.html": [kept.again("New garden"), async () => { // a flower, and then one that's in its way
      const square = page.locator("#garden button");
      await square.nth(0).click();
      await square.nth(0).click();
      await square.nth(1).click();
    }],
    "hidden-pictures.html": [kept.again("New picture"), async () => {
      while (!(await page.locator("#board .got").count())) {
        await button(page, "Give me a hint").click();
        for (const cell of await page.locator("#board .nudge:not(.dot)").evaluateAll((all) => all.map((b) => b.dataset.cell))) await page.locator(`[data-cell="${cell}"]`).click();
      }
    }],
    "crossword.html": [kept.again("New crossword"), () => page.locator("#keys button").first().click()],
    "tiles.html": [kept.again("New tiles"), () => page.locator("#table button[aria-label$='held in']").first().click()],
    "jigsaw.html": [kept.again("Place one for me")],
    "sudoku.html": [async () => { await page.locator("#board button:not(.given)").first().click(); await page.locator("#keys button").first().click(); }],
    "mystery.html": [() => page.locator("#board button").first().click()],
  };
  for (const [address, moves] of Object.entries(kept.games)) {
    await page.goto(address);
    for (const [n, move] of moves.entries()) {
      await page.evaluate(() => { window.moved = []; });
      await move();
      expect(await page.evaluate(() => window.moved.length), `${address}, ${n}`).toBeGreaterThan(0);
    }
    await page.evaluate(() => { localStorage.clear(); localStorage.animations = "false"; });
    await page.goto(address);
    await page.evaluate(() => { window.moved = []; });
    for (const move of moves) await move();
    expect(await page.evaluate(() => window.moved.length), `${address}, with animations off`).toBe(0);
    await page.evaluate(() => localStorage.clear());
  }
});

Then("every movement has a name of its own", async ({ kept }) => {
  kept.names = (file) => [...readFileSync(new URL("../../../" + file, import.meta.url), "utf8").matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]);
  kept.shared = kept.names("styles.css");
  expect(kept.shared.filter((name, i) => kept.shared.indexOf(name) !== i)).toEqual([]);
  for (const file of readdirSync(new URL("../../..", import.meta.url)).filter((f) => f.endsWith(".css") && f !== "styles.css")) expect(kept.names(file).filter((name) => kept.shared.includes(name)), file).toEqual([]);
});

Then("the app is light until someone picks otherwise", async ({ page }) => {
  expect(await corner(page)).toBeGreaterThan(500);
  await button(page, "Options").click();
  await expect(colors(page, "Light")).toBeChecked();
});

Then("picking Dark in Options changes the page at once", async ({ page }) => {
  await colors(page, "Dark").check();
  await expect.poll(() => corner(page)).toBeLessThan(150);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#231813");
});

Then("every game is dark too", async ({ page }) => {
  await done(page);
  for (const address of PAGES) await step(page, `${nameOf(address)} is dark too`, async () => {
    await page.goto(address);
    await expect(page.locator(OURS[address]).first()).toBeVisible();
    expect(await corner(page)).toBeLessThan(150);
  });
});

Then("Christmas has dark colors of its own", async ({ page }) => {
  await at(page, "2026-12-24T19:00:00-05:00");
  await page.goto("./");
  expect(await corner(page)).toBeLessThan(150);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#15241C");
});

Then("picking Light changes it back", async ({ page }) => {
  await button(page, "Options").click();
  await expect(colors(page, "Dark")).toBeChecked();
  await colors(page, "Light").check();
  await expect.poll(() => corner(page)).toBeGreaterThan(500);
});

Then("the phone is in dark mode", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
});

Then("a dark phone doesn't change the app by itself", async ({ page }) => {
  await expect(await corner(page)).toBeGreaterThan(500);
});

Then("“Same as phone” makes it dark on a dark phone", async ({ page }) => {
  await button(page, "Options").click();
  await colors(page, "Same as phone").check();
  await expect.poll(() => corner(page)).toBeLessThan(150);
});

Then("it turns light again when the phone does", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await expect.poll(() => corner(page)).toBeGreaterThan(500);
});

Then("it's dark before the rest of the page has loaded", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("colors", '"dark"'));
  await page.route("**/look.js", (route) => route.abort()); // everything after dark.js could still be on its way
  for (const address of ["./", "quilt.html", "404.html"]) {
    await page.goto(address);
    expect(await corner(page)).toBeLessThan(150);
  }
});

Then("it shows the shared pieces, and can switch between the looks", async ({ page }) => {
  await expect(button(page, "Q")).toBeVisible();
  await expect(page.locator(".note-done")).toBeVisible();
  await page.getByRole("radio", { name: "Dark", exact: true }).check();
  expect(await corner(page)).toBeLessThan(150);
});

Then("the page can put on any holiday, and take it off again", async ({ page }) => {
  await expect(page.locator("#holidays button:has(svg *)")).toHaveCount(16);
  await button(page, "Halloween").click();
  await expect(page.locator("html")).toHaveClass(/on-halloween/);
  await button(page, "Easter").click();
  await expect(page.locator("html")).not.toHaveClass(/on-halloween/);
  await button(page, "Easter").click();
  await expect(page.locator("html")).not.toHaveClass(/on-/);
});

Then("none of that changes the app itself", async ({ page }) => {
  await page.goto("./");
  expect(await corner(page)).toBeGreaterThan(500);
});
