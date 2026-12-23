// What the app does, not how it looks, so design changes shouldn't break these.
import { test, expect, step } from "./helpers.mjs";

const today = (page) => page.locator("#today h3");
const section = (page, title) =>
  page.locator("#lists section").filter({ has: page.getByRole("heading", { name: title, exact: true }) });
const heart = (area, name) => area.getByRole("button", { name: "Favorite " + name, exact: true });
const at = (page, time) => page.clock.setFixedTime(new Date(time));

test("Greeting", async ({ page }) => {
  await at(page, "2027-01-05T09:00:00-05:00");
  await page.goto("./");
  await step(page, "Says good morning at 9 AM", () =>
    expect(page.getByRole("heading", { level: 1 })).toHaveText(/Good\smorning, Mom/));
  await step(page, "Shows the welcome line from puzzles.js", async () =>
    expect(page.locator("#welcome")).toHaveText(await page.evaluate(() => window.APP.welcome)));
  await at(page, "2027-01-05T20:00:00-05:00");
  await page.reload();
  await step(page, "Says good evening at 8 PM", () =>
    expect(page.getByRole("heading", { level: 1 })).toHaveText(/Good\sevening, Mom/));
});

test("Christmas look", async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00");
  await page.goto("./");
  await step(page, "Says Merry Christmas on Christmas Eve", () =>
    expect(page.getByRole("heading", { level: 1 })).toHaveText(/Merry\sChristmas, Mom/));
  await step(page, "Has the Christmas decorations", async () => {
    await expect(page.locator(".arch .festive")).toBeVisible();
    await expect(page.locator(".arch .everyday")).toBeHidden();
    await page.locator(".village").scrollIntoViewIfNeeded();
    await expect(page.locator(".village")).toBeVisible();
  });
  await at(page, "2027-02-02T10:00:00-05:00");
  await page.evaluate(() => scrollTo(0, 0));
  await page.reload();
  await step(page, "Goes back to the everyday look by February", async () => {
    await expect(page.locator(".arch .everyday")).toBeVisible();
    await expect(page.locator(".arch .festive")).toBeHidden();
    await expect(page.locator(".village")).toBeHidden();
  });
});

test("Today's puzzle", async ({ page }) => {
  await at(page, "2027-01-05T09:00:00-05:00");
  await page.goto("./");
  const first = await today(page).textContent();
  await step(page, "Stays the same all day", async () => {
    await at(page, "2027-01-05T21:00:00-05:00");
    await page.reload();
    await expect(today(page)).toHaveText(first);
  });
  await step(page, "Changes the next day", async () => {
    await at(page, "2027-01-06T09:00:00-05:00");
    await page.reload();
    await expect(today(page)).not.toHaveText(first);
  });
  await step(page, "“Show me a different one” goes through them all", async () => {
    const wanted = await page.evaluate(() =>
      window.APP.puzzles.filter((p) => p.daily !== false).map((p) => p.name).sort());
    const seen = [];
    for (let i = 0; i < wanted.length; i++) {
      seen.push(await today(page).textContent());
      await page.getByRole("button", { name: "Show me a different one" }).click();
    }
    expect(seen.sort()).toEqual(wanted);
  });
});

test("Special days", async ({ page }) => {
  await page.goto("./");
  const days = Object.entries(await page.evaluate(() => window.APP.specialDays || {}));
  for (const [day, name] of days) {
    await at(page, `2026-${day}T10:00:00-05:00`);
    await page.reload();
    await step(page, `${day} shows ${name}`, () => expect(today(page)).toHaveText(name));
  }
});

test("Opening a puzzle", async ({ page }) => {
  await page.goto("./");
  const puzzles = await page.evaluate(() => window.APP.puzzles);
  await step(page, "The Play button opens today's puzzle", async () => {
    const name = await today(page).textContent();
    const play = page.getByRole("link", { name: "Play " + name, exact: true });
    await expect(play).toHaveAttribute("href", puzzles.find((p) => p.name === name).url);
    // Open a stand-in page: a new tab can start loading before the test can intercept it.
    await play.evaluate((a) => { a.href = "about:blank"; });
    const newTab = page.waitForEvent("popup");
    await play.click();
    await (await newTab).close();
  });
  await step(page, "Every puzzle is listed with its own link", async () => {
    for (const p of puzzles) {
      const link = section(page, p.group).getByRole("link", { name: p.name });
      await link.scrollIntoViewIfNeeded();
      await expect(link).toHaveAttribute("href", p.url);
      await expect(link).toHaveAttribute("target", "_blank");
    }
  });
});

test("Favorites", async ({ page }) => {
  await page.goto("./");
  const { name, group } = await page.evaluate(() => window.APP.puzzles.at(-1));
  const favorites = section(page, "Your favorites");
  await step(page, "Tapping a heart saves the puzzle", async () => {
    await heart(section(page, group), name).click();
    await expect(heart(section(page, group), name)).toHaveAttribute("aria-pressed", "true");
  });
  await page.reload();
  await step(page, "It is still there after reopening", async () => {
    await favorites.scrollIntoViewIfNeeded();
    await expect(heart(favorites, name)).toBeVisible();
  });
  await step(page, "Tapping again removes it", async () => {
    await heart(favorites, name).click();
    await expect(heart(favorites, name)).toHaveCount(0);
  });
});

test("Home Screen steps", async ({ page, browser, baseURL }) => {
  await page.goto("./");
  const steps = page.getByRole("heading", { name: "Keep this on your phone" });
  await step(page, "Shown in the iPhone browser", async () => {
    await steps.scrollIntoViewIfNeeded();
    await expect(steps).toBeVisible();
  });
  await step(page, "“I’ve done this” hides them for good", async () => {
    await page.getByRole("button", { name: "I’ve done this" }).click();
    await page.reload();
    await expect(today(page)).toBeVisible();
    await expect(steps).toBeHidden();
  });
  await page.evaluate(() => localStorage.clear());
  await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  await page.reload();
  await step(page, "Hidden once opened from the Home Screen", () => expect(steps).toBeHidden());
  await test.step("Hidden on a computer", async () => {
    const context = await browser.newContext({ baseURL, userAgent: "Mozilla/5.0 (Windows NT 10.0)", isMobile: false });
    const computer = await context.newPage();
    await computer.goto("./");
    await expect(today(computer)).toBeVisible();
    await expect(computer.locator("#install")).toBeHidden();
    await context.close();
  });
});

test("A typo in puzzles.js", async ({ page }) => {
  await page.route("**/puzzles.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: "window.APP = { oops" }));
  await page.goto("./");
  await step(page, "Shows a friendly message, not a blank page", () =>
    expect(page.getByText("The puzzles are taking a little rest")).toBeVisible());
});

test("Large text and small phones", async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00"); // the longest greeting
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("./");
  await page.evaluate(() => { document.documentElement.style.font = "28px sans-serif"; });
  await step(page, "Nothing runs off the side of the screen", async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const words = await page.evaluate(() => {
      const range = document.createRange();
      range.selectNodeContents(document.querySelector("h1"));
      const box = range.getBoundingClientRect();
      return { left: box.left, right: innerWidth - box.right };
    });
    expect(Math.min(words.left, words.right)).toBeGreaterThanOrEqual(0);
  });
});

test.describe("Offline", () => {
  test.use({ serviceWorkers: "allow" });

  test("Opening with no signal", async ({ page, context }) => {
    await page.goto("./");
    test.skip(!(await page.evaluate(() => isSecureContext)), "Offline use needs HTTPS, which isn't on for this address yet");
    await page.evaluate(() => navigator.serviceWorker.ready);
    const name = await today(page).textContent();
    await context.setOffline(true);
    await page.reload();
    await step(page, "Still opens and shows today's puzzle", () => expect(today(page)).toHaveText(name));
  });
});
