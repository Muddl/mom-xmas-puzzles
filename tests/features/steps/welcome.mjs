import { Then, expect } from "./setup.mjs";
import { step } from "../../helpers.mjs";
import { sheet, today, at, tile } from "./tools.mjs";

const heading = (page, name) => sheet(page).getByRole("heading", { name });
const press = (page, name) => sheet(page).getByRole("button", { name, exact: true }).click();
const nameBox = (page) => sheet(page).getByLabel("What should we call you?");
const greeting = (page) => page.getByRole("heading", { level: 1, includeHidden: true });

Then("it is a morning with the {}", async ({ page, kept }, value) => {
  const [look, day, hello, firstMenu] = [
      ["Christmas look", "2026-12-24T10:00:00-05:00", /Merry\sChristmas/, "Christmas"],
      ["everyday look", "2027-02-02T10:00:00-05:00", /Good\smorning/, "Words"]].find(([look, day, hello, firstMenu]) => String(look) === value);
  Object.assign(kept, { look, day, hello, firstMenu });
  await at(page, kept.day);
});

Then("the welcome opens by itself the first time", async ({ page, kept }) => {
  await expect(heading(page, "Welcome")).toBeVisible();
  await expect(page.locator("html")).toHaveClass(kept.look === "Christmas look" ? /christmas/ : /^$/);
});

Then("it asks for a name without assuming one, and no keyboard pops up", async ({ page, kept }) => {
  await expect(nameBox(page)).toHaveValue("");
  await expect(greeting(page)).toHaveText(new RegExp("^" + kept.hello.source + "$"));
  await expect(nameBox(page)).not.toBeFocused();
});

Then("the greeting uses the name they type", async ({ page, kept }) => {
  await nameBox(page).fill("Grandma Jo");
  await press(page, "Continue");
  await expect(greeting(page)).toHaveText(new RegExp(kept.hello.source + ", Grandma Jo"));
});

Then("three short notes say how it works", async ({ page }) => {
  await expect(heading(page, "How it works")).toBeVisible();
  await expect(sheet(page).getByRole("listitem")).toHaveCount(3);
  await expect(sheet(page).getByRole("button")).toHaveCount(1);
});

Then("“Let’s play” shows the puzzles", async ({ page, kept }) => {
  await press(page, "Let’s play");
  await expect(sheet(page)).toBeHidden();
  await expect(tile(page, kept.firstMenu)).toBeVisible();
});

Then("next time it remembers the name and goes straight in", async ({ page }) => {
  await page.reload();
  await page.waitForTimeout(1300);
  await expect(sheet(page)).toBeHidden();
  await expect(greeting(page)).toHaveText(/Grandma Jo/);
  await expect(page).toHaveTitle("Grandma Jo’s Puzzles");
});

Then("someone is watching everything that moves", async ({ page }) => {
  await page.addInitScript(() => { // notes everything that moves, however slow the computer
    window.moved = [];
    document.addEventListener("animationstart", (e) => window.moved.push(e.animationName));
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...how) { window.moved.push(this.id || this.className); return animate.apply(this, how); };
  });
});

Then("the page puts itself together, then the welcome slides up", async ({ page, kept }) => {
  kept.moved = () => page.evaluate(() => window.moved);
  await expect(heading(page, "Welcome")).toBeVisible();
  expect(await kept.moved()).toContain("grow-up");
  await expect(page.locator("html")).not.toHaveClass(/arriving/);
});

Then("the page behind says hello while the name is typed", async ({ page }) => {
  await nameBox(page).pressSequentially("Rosie");
  await expect(greeting(page)).toHaveText(/, Rosie$/);
});

Then("the next step slides in", async ({ page, kept }) => {
  await press(page, "Continue");
  expect(await kept.moved()).toContain("sheet-title");
  await expect(heading(page, "How it works")).toBeVisible();
});

Then("a little confetti starts things off, and cleans up after itself", async ({ page, kept }) => {
  await press(page, "Let’s play");
  await expect.poll(kept.moved).toContain("confetti");
  await expect(page.locator(".confetti")).toHaveCount(0, { timeout: 8000 });
});

Then("the next visit opens without any of that", async ({ page, kept }) => {
  await page.reload();
  await expect(today(page).first()).toBeVisible();
  expect(await kept.moved()).not.toContain("grow-up");
});

Then("the welcome has the same steps, with nothing moving", async ({ page }) => {
  await press(page, "Continue");
  await press(page, "Let’s play");
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

Then("tapping beside it goes straight to the puzzles, with a greeting that needs no name", async ({ page }) => {
  await expect(heading(page, "Welcome")).toBeVisible();
  await expect(sheet(page).getByRole("button")).toHaveCount(1);
  await page.mouse.click(200, 20);
  await expect(sheet(page)).toBeHidden();
  await expect(greeting(page)).toHaveText(/^Good\s(morning|afternoon|evening)$|^Merry\sChristmas$/);
});

Then("it doesn't come back by itself", async ({ page }) => {
  await page.reload();
  await page.waitForTimeout(1300);
  await expect(sheet(page)).toBeHidden();
});

Then("continuing with no name is fine too", async ({ page }) => {
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await press(page, "Continue");
  await expect(heading(page, "How it works")).toBeVisible();
  await expect(greeting(page)).not.toHaveText(/,/);
});

Then("in Safari, the Home Screen steps come first", async ({ page }) => {
  await expect(heading(page, "Add to your Home Screen")).toBeVisible();
});

Then("“Not now” leads to the welcome", async ({ page }) => {
  await expect(sheet(page).getByRole("button")).toHaveCount(2); // that, and “I’ve added it”
  await press(page, "Not now");
  await expect(heading(page, "Welcome")).toBeVisible();
});

Then("tapping beside the steps puts them away without asking for a name in Safari too", async ({ page }) => {
  await expect(heading(page, "Add to your Home Screen")).toBeVisible();
  await page.mouse.click(200, 20);
  await page.waitForTimeout(1300);
  await expect(sheet(page)).toBeHidden();
});

Then("coming back in Safari brings the welcome there", async ({ page }) => {
  await page.reload();
  await expect(heading(page, "Welcome")).toBeVisible();
});

Then("the name they chose is known in the games", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("name", '"Grandma Jo"'));
  for (const address of ["word-search.html", "cards.html?game=freecell", "jigsaw.html"]) {
    await page.goto(address);
    await step(page, `${address.split(/[.]/)[0]} knows the chosen name`, async () =>
      expect(await page.evaluate(() => window.APP.name)).toBe("Grandma Jo"));
  }
});

Then("the name step fits a small phone", async ({ page, kept }) => {
  await page.evaluate(() => { document.documentElement.style.font = "28px sans-serif"; });
  kept.fits = async () => {
    const over = () => page.evaluate(() => { const b = document.getElementById("sheet-body"); return Math.max(document.documentElement.scrollWidth - innerWidth, b.scrollWidth - b.clientWidth); });
    await expect.poll(over).toBeLessThanOrEqual(0); // once the step has slid in, however slow the machine is
  };
  await nameBox(page).fill("Wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww");
  expect((await nameBox(page).inputValue()).length).toBe(20);
  await kept.fits();
});

Then("so do the notes, and the longest name", async ({ page, kept }) => {
  await press(page, "Continue");
  await kept.fits();
  await press(page, "Let’s play");
  await expect(sheet(page)).toBeHidden();
  const h1 = page.locator("h1");
  expect(await h1.evaluate((h) => h.scrollWidth - h.clientWidth)).toBeLessThanOrEqual(0);
});
