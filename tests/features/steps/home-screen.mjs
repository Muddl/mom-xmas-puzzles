import { Then, expect } from "./setup.mjs";
import { done, sheet, button } from "./tools.mjs";

const guide = (page) => sheet(page).getByRole("heading", { name: "Add to your Home Screen" });
const offer = (page, answer) => page.evaluate((outcome) => { // what Chrome does when the app can be installed
  const event = new Event("beforeinstallprompt", { cancelable: true });
  event.prompt = () => { window.asked = true; return Promise.resolve({ outcome }); };
  event.userChoice = Promise.resolve({ outcome });
  window.dispatchEvent(event);
}, answer);

Then("the steps slide up on a first visit", async ({ page }) => {
  await expect(guide(page)).toBeVisible();
  await expect(sheet(page).getByRole("listitem").last()).toContainText("Tap Add");
});

Then("once they're put away, they don't come back by themselves", async ({ page }) => {
  await page.evaluate(() => localStorage.setItem("welcomed", "true"));
  await button(page, "Not now").click();
  await expect(sheet(page)).toBeHidden();
  await page.reload();
  await page.waitForTimeout(1300);
  await expect(sheet(page)).toBeHidden();
});

Then("they can be opened again from the bottom of the page", async ({ page }) => {
  await page.getByRole("button", { name: "Add to your Home Screen" }).click();
  await expect(guide(page)).toBeVisible();
});

Then("the page says where its icon is, and how big", async ({ request, page, kept }) => {
  kept.icon = async (address) => {
    const answer = await request.get(address);
    expect(answer.status(), address).toBe(200);
    return (await answer.body()).toString("base64");
  };
  const link = page.locator('link[rel="apple-touch-icon"]');
  await expect(link).toHaveAttribute("sizes", "180x180");
  const size = await page.evaluate(async (png) => {
    const image = new Image(); image.src = "data:image/png;base64," + png; await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  }, await kept.icon(await link.evaluate((l) => l.href)));
  expect(size).toEqual([180, 180]);
});

Then("the same icon is at the top of the site, for browsers that don't pass that on", async ({ kept }) => {
  await expect(await kept.icon("/apple-touch-icon.png")).toBe(await kept.icon("/icons/apple-touch-icon.png"));
});

Then("it's opened as an iPhone app", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
});

Then("the guide doesn't appear, or its button", async ({ page }) => {
  await page.waitForTimeout(1300);
  await expect(guide(page)).toHaveCount(0);
  await expect(page.locator("#install")).toBeHidden();
});

Then("the guide doesn't appear", async ({ page }) => {
  await page.waitForTimeout(1300);
  await expect(guide(page)).toHaveCount(0);
});

Then("it offers one button instead of steps", async ({ page }) => {
  await offer(page, "accepted");
  await expect(guide(page)).toBeVisible();
  await expect(sheet(page).getByRole("listitem")).toHaveCount(0);
});

Then("the button asks Chrome to install it, then the page says where to find it", async ({ page }) => {
  await button(page, "Add it now").click();
  expect(await page.evaluate(() => window.asked)).toBe(true);
  await expect(sheet(page).getByText("Look for Puzzles on your Home Screen")).toBeVisible();
  await done(page);
});

Then("saying no to Chrome goes on to the welcome", async ({ page }) => {
  await offer(page, "dismissed");
  await button(page, "Add it now").click();
  await expect(sheet(page).getByRole("heading", { name: "Welcome" })).toBeVisible();
});

Then("the steps show first", async ({ page }) => {
  await expect(guide(page)).toBeVisible();
  await expect(sheet(page).getByRole("listitem").first()).toContainText("three dots");
});

Then("the button takes their place once Chrome is ready", async ({ page }) => {
  await offer(page, "accepted");
  await expect(button(page, "Add it now")).toBeVisible();
  await expect(sheet(page).getByRole("listitem")).toHaveCount(0);
});

Then("it doesn't ask in a browser tab", async ({ page, kept }) => {
  await page.addInitScript(() => {
    window.asked = 0;
    Object.defineProperty(navigator, "standalone", { get: () => sessionStorage.getItem("home") === "yes" });
    Object.defineProperty(navigator, "storage", { get: () => sessionStorage.getItem("old") ? undefined : { persist: () => { window.asked++; return Promise.reject(new Error("no")); } } });
  });
  kept.errors = [];
  page.on("pageerror", (e) => kept.errors.push(e.message));
  kept.asked = async () => { await page.goto("tiles.html"); return page.evaluate(() => window.asked); };
  await expect(await kept.asked()).toBe(0);
});

Then("it asks once it's on the Home Screen", async ({ page, kept }) => {
  await page.evaluate(() => sessionStorage.setItem("home", "yes"));
  await expect(await kept.asked()).toBe(1);
});

Then("a phone too old to be asked still opens the game", async ({ page, kept }) => {
  await page.evaluate(() => sessionStorage.setItem("old", "yes"));
  expect(await kept.asked()).toBe(0);
  await expect(page.locator("h1")).toBeVisible();
  expect(kept.errors).toEqual([]);
});

Then("it has everything an installable app needs", async ({ page, request }) => {
  const address = await page.locator('link[rel="manifest"]').evaluate((l) => l.href);
  const manifest = await (await request.get(address)).json();
  expect(JSON.stringify(manifest), "anyone in the family can add it").not.toContain("Amy");
  expect(manifest).toMatchObject({ short_name: "Puzzles", display: "standalone", start_url: "./" });
  expect(manifest.icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  const icons = [...manifest.icons.map((i) => i.src), "icons/apple-touch-icon.png"];
  for (const icon of icons) expect((await request.get(new URL(icon, address).href)).ok()).toBe(true);
});
