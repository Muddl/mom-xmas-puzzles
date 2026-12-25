import { Then, expect } from "./setup.mjs";
import { done, sheet, at, tile, outsideGame } from "./tools.mjs";

Then("the page is wearing the {}", async ({ page, kept }, value) => {
  const [look, day] = [["Christmas look", "2026-12-24T10:00:00-05:00"], ["everyday look", "2027-02-02T10:00:00-05:00"]].find(([look, day]) => String(look) === value);
  Object.assign(kept, { look, day });
  await at(page, kept.day);
});

Then("every outside game names its website, and our own don't", async ({ page }) => {
  const menus = await page.locator("[data-menu]:visible").evaluateAll((t) => t.map((x) => x.dataset.menu));
  expect(menus).toContain("Other websites");
  for (const menu of menus) {
    await tile(page, menu).click();
    for (const row of await sheet(page).getByRole("listitem").all()) {
      expect(await row.locator(".site").count() > 0, "in a menu of their own").toBe(menu === "Other websites");
      const name = await row.locator(".name").textContent(), address = await row.getByRole("link").getAttribute("href");
      if (!address.startsWith("http")) await expect(row.locator(".site"), name).toHaveCount(0);
      else await expect(row.locator(".site"), name).toContainText(new URL(address).hostname.replace(/^www\./, ""));
    }
    await done(page);
    await expect(sheet(page)).toBeHidden();
  }
});

Then("today's three are all our own", async ({ page }) => {
  for (const row of await page.locator("#today .one").all()) await expect(row).not.toHaveAttribute("href", /^http/);
});

Then("the game opens on its own page, and the menu is still there afterwards", async ({ page, context, kept }) => {
  kept.game = await outsideGame(page);
  await tile(page, "Other websites").click();
  const opening = context.waitForEvent("page");
  await sheet(page).getByRole("link", { name: "Play " + kept.game.name }).click();
  const outside = await opening;
  await outside.waitForLoadState();
  await outside.close();
  await expect(sheet(page).getByRole("heading", { name: "Other websites" })).toBeVisible();
});

Then("the app says there's no signal, and offers the games that still work", async ({ page, context, kept }) => {
  kept.game = await outsideGame(page);
  await tile(page, "Other websites").click();
  await context.setOffline(true);
  await sheet(page).getByRole("link", { name: "Play " + kept.game.name }).click();
  await expect(sheet(page).getByRole("heading", { name: "No internet right now" })).toBeVisible();
  await expect(sheet(page).getByRole("link", { name: "Play Solitaire" })).toBeVisible();
  await expect(sheet(page).locator(".site")).toHaveCount(0);
  expect(context.pages()).toHaveLength(1);
});

Then("there's nothing extra to tap until the game has been opened", async ({ page, kept }) => {
  kept.game = await outsideGame(page);
  await tile(page, "Other websites").click();
  kept.row = sheet(page).locator(".puzzle").filter({ hasText: kept.game.short || kept.game.about });
  kept.finished = kept.row.getByRole("button", { name: "I finished it" });
  await expect(kept.finished).toBeHidden();
});

Then("after that there's a button to say it's finished", async ({ context, kept }) => {
  const opening = context.waitForEvent("page");
  await kept.row.getByRole("link", { name: "Play " + kept.game.name }).click();
  await (await opening).close();
  await kept.finished.click();
  await expect(kept.row).toContainText("Finished today");
  expect(context.pages(), "the button doesn't open the website again").toHaveLength(1);
});

Then("a tap by mistake can be taken back", async ({ kept }) => {
  await kept.row.getByRole("button", { name: "Finished today" }).click();
  await expect(kept.finished).toBeVisible();
  await kept.finished.click();
});

Then("it's remembered that day, and forgotten the next", async ({ page, kept }) => {
  await page.reload();
  await tile(page, "Other websites").click();
  await expect(kept.row).toContainText("Finished today");
  await at(page, "2026-12-26T10:00:00-05:00");
  await page.reload();
  await tile(page, "Other websites").click();
  await expect(kept.row).toBeVisible();
  await expect(kept.row.locator(".finish")).toBeHidden();
});
