import { Then, expect } from "./setup.mjs";
import { button } from "./tools.mjs";

Then("the computer can only copy a result", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
    Object.defineProperty(navigator, "clipboard", { value: { writeText: (words) => { window.copied = words; return Promise.resolve(); } } });
  });
});

Then("the result is copied instead", async ({ page }) => {
  await expect(page.locator(".piece")).toHaveCount(24);
  for (let i = 0; i < 24; i++) await button(page, "Place one for me").click();
  await button(page, "Share how it went").click();
  await expect(button(page, "Copied")).toBeVisible();
  expect(await page.evaluate(() => window.copied)).toMatch(/^Jigsaw Puzzle, Dec 24\n/);
});

Then("Messages can show a picture, a title and a few words, with nobody's name in them", async ({ request, kept }) => {
  kept.html = await (await request.get("./")).text(); // Messages reads the page as it is, without running it
  kept.tag = (name) => (new RegExp(`property="og:${name}" content="([^"]+)"`).exec(kept.html) || [])[1];
  expect(kept.tag("title")).toBeTruthy();
  expect(kept.tag("description")).toBeTruthy();
  expect(kept.tag("title") + kept.tag("description")).not.toContain("Amy");
  expect(kept.tag("image")).toMatch(/^https:\/\/puzzles\.wkaiser\.com\//);
  kept.image = await request.get(new URL(kept.tag("image")).pathname.slice(1));
  expect(kept.image.ok()).toBe(true);
  kept.bytes = await kept.image.body();
  expect(kept.bytes.readUInt32BE(16), "at least 900 wide, as Apple asks").toBeGreaterThanOrEqual(900);
  expect(kept.bytes.length).toBeLessThan(1e6);
});

Then("it opens the phone's own share sheet with the link", async ({ page }) => {
  await button(page, "Share with family").click();
  const shared = await page.evaluate(() => window.shared);
  expect(shared).toEqual({ title: "Puzzle Nook", url: new URL("./", page.url()).href });
});

Then("the computer can only copy a link", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
    Object.defineProperty(navigator, "clipboard", { value: { writeText: (t) => { window.copied = t; return Promise.resolve(); } } });
  });
});

Then("it copies the link instead, and says so", async ({ page }) => {
  await button(page, "Share with family").click();
  await expect(button(page, "Link copied")).toBeVisible();
  expect(await page.evaluate(() => window.copied)).toBe(new URL("./", page.url()).href);
});
