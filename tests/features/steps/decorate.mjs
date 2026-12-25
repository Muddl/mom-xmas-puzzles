import { Then, expect } from "./setup.mjs";
import { step, follow } from "../../helpers.mjs";
import { sheet, button, at, tile, settled } from "./tools.mjs";

const hung = (page) => page.locator("#board > button"), tray = (page) => page.locator("#tray button");
const middleOf = async (thing) => { const b = await thing.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };

Then("the phone can share pictures", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.canShare = () => true;
    navigator.share = (what) => { window.shared = what; return Promise.resolve(); };
  });
});

Then("tapping hangs things on the tree, each in its own place", async ({ page }) => {
  await expect(tray(page)).toHaveCount(12);
  await expect(page.locator("#say")).toContainText("Tap something to hang it");
  for (const name of ["Gold star", "Red ball", "Bell"]) await button(page, "Add: " + name).click();
  await expect(hung(page)).toHaveCount(3);
  const [a, b, c] = await Promise.all([0, 1, 2].map((i) => middleOf(hung(page).nth(i))));
  expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(20);
  expect(Math.hypot(c[0] - b[0], c[1] - b[1])).toBeGreaterThan(20);
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
});

Then("a decoration can be made bigger, turned, or taken off", async ({ page }) => {
  const before = (await hung(page).nth(2).boundingBox()).width;
  await button(page, "Bigger").click();
  expect((await hung(page).nth(2).boundingBox()).width).toBeGreaterThan(before * 1.1);
  await button(page, "Turn").click();
  await expect(hung(page).nth(2).locator("svg")).toHaveCSS("transform", /matrix\(0\.9/);
  await button(page, "Take off").click();
  await expect(hung(page)).toHaveCount(2);
  await expect(button(page, "Bigger")).toBeHidden();
});

Then("the color of the lights can change", async ({ page }) => {
  const lights = () => page.locator("#picture").innerHTML(), before = await lights();
  await button(page, "Red lights").click();
  expect(await lights()).not.toBe(before);
  await expect(button(page, "Red lights")).toHaveAttribute("aria-pressed", "true");
});

Then("the tree is just as they left it, even the next day", async ({ page }) => {
  await at(page, "2026-12-25T09:00:00-05:00");
  await page.goto("decorate.html");
  await expect(hung(page)).toHaveCount(2);
  await expect(button(page, "Red lights")).toHaveAttribute("aria-pressed", "true");
});

Then("“All done” lights it up, and the picture can be sent", async ({ page }) => {
  await button(page, "All done").click();
  await expect(page.locator(".note-done strong")).toHaveText("What a beautiful tree! Merry Christmas, Amy.");
  await expect(page.locator("#board.lit .shine").first()).toBeAttached();
  const send = button(page, "Send the picture");
  await expect(async () => {
    await send.click();
    expect(await page.evaluate(() => !!window.shared)).toBe(true);
  }).toPass();
  const sent = await page.evaluate(async () => {
    const [file] = window.shared.files, picture = await createImageBitmap(file), c = document.createElement("canvas").getContext("2d");
    c.drawImage(picture, -540, -300); // the green near the top of the tree
    const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
    return { name: file.name, type: file.type, size: [picture.width, picture.height], green: g > r && g > b, text: window.shared.text };
  });
  expect(sent).toMatchObject({ name: "trim-the-tree.png", type: "image/png", size: [1200, 1200], green: true });
  expect(sent.text).toMatch(/^Look at my Christmas tree! 🎄\nhttps?:.+\/decorate\.html$/u);
});

Then("they can change something, or start again and think better of it", async ({ page }) => {
  await button(page, "Change something").click();
  await button(page, "Add: Candy cane").click();
  await expect(hung(page)).toHaveCount(3);
  await button(page, "Start again").click();
  await expect(hung(page)).toHaveCount(0);
  await button(page, "Put it all back").click();
  await expect(hung(page)).toHaveCount(3);
});

Then("a decoration slides straight from the tray to where it goes", async ({ page, kept }) => {
  kept.slide = async (from, to) => { await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 4 }); await page.mouse.move(...to, { steps: 4 }); await page.mouse.up(); };
  [kept.x, kept.y] = await middleOf(page.locator("#board"));
  await kept.slide(await middleOf(tray(page).nth(1)), [kept.x + 30, kept.y + 20]);
  await expect(hung(page)).toHaveCount(1);
  await settled(page);
  const [a, b] = await middleOf(hung(page).first());
  expect(Math.hypot(a - kept.x - 30, b - kept.y - 20)).toBeLessThan(6);
});

Then("it slides from one place to another", async ({ page, kept }) => {
  await kept.slide([kept.x + 30, kept.y + 20], [kept.x - 40, kept.y - 50]);
  const [a, b] = await middleOf(hung(page).first());
  expect(Math.hypot(a - kept.x + 40, b - kept.y + 50)).toBeLessThan(6);
});

Then("it moves with the arrow keys", async ({ page }) => {
  const [a] = await middleOf(hung(page).first());
  await hung(page).first().focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  expect((await middleOf(hung(page).first()))[0]).toBeGreaterThan(a + 10);
});

Then("sliding it off the side takes it away", async ({ page, kept }) => {
  const box = await page.locator("#board").boundingBox();
  await kept.slide(await middleOf(hung(page).first()), box.x + box.width + 40 < page.viewportSize().width ? [box.x + box.width + 40, kept.y] : [kept.x, box.y + box.height + 40]);
  await expect(hung(page)).toHaveCount(0);
});

Then("there's a cake, an egg, a pumpkin or a tree, in the right season", async ({ page }) => {
  for (const [day, group, name, first] of [["2027-01-07", "Just for fun", "Build a Snowman", "Coal eyes"], ["2027-02-02", "Just for fun", "Decorate a Cake", "Icing swirl"], ["2027-03-27", "Just for fun", "Decorate an Egg", "Pink flower"], ["2027-07-04", "Just for fun", "Decorate a Cake", "Fireworks"],
    ["2027-10-31", "Just for fun", "Carve a Pumpkin", "Triangle eye"], ["2027-12-05", "Christmas", "Trim the Tree", "Gold star"]]) await step(page, `${name}, on ${day}`, async () => {
    await at(page, day + "T10:00:00-05:00");
    await page.goto("./");
    await tile(page, group).click();
    await follow(page, sheet(page).getByRole("link", { name: "Play " + name }));
    await expect(page.locator("h1")).toHaveText(name);
    await expect(tray(page).first()).toHaveAttribute("aria-label", "Add: " + first);
    for (let i = 0; i < 12; i++) await tray(page).nth(i).click(); // every one has a drawing, and lands on the picture
    await expect(hung(page)).toHaveCount(12);
    expect(await hung(page).evaluateAll((all) => all.filter((b) => !b.querySelector("svg > *")).length)).toBe(0);
    await button(page, "All done").click();
    await expect(page.locator(".note-done")).toBeVisible();
  });
});

Then("a tap puts the hat on the head, and the buttons down the front", async ({ page, kept }) => {
  kept.put = (name) => page.locator(`[data-name="${name}"]`).click();
  kept.middle = async (n) => { const box = await hung(page).nth(n).boundingBox(), all = await page.locator("#board").boundingBox(); return [(box.x + box.width / 2 - all.x) / all.width, (box.y + box.height / 2 - all.y) / all.height]; };
  await kept.put("Top hat");
  await kept.put("Buttons");
  const [hat, buttons] = [await kept.middle(0), await kept.middle(1)];
  expect(hat[0]).toBeCloseTo(.5, 1);
  expect(hat[1]).toBeLessThan(.2);
  expect(buttons[1]).toBeGreaterThan(.45);
});

Then("a second hat goes beside it, not on top", async ({ kept }) => {
  await kept.put("Top hat");
  const [first, second] = [await kept.middle(0), await kept.middle(2)];
  expect(Math.hypot(first[0] - second[0], first[1] - second[1])).toBeGreaterThan(.1);
});

Then("the snowman's evening is lit once it's done", async ({ page }) => {
  await button(page, "All done").click();
  await expect(page.locator(".note-done strong")).toContainText("What a fine snowman!");
  await expect(page.locator("#picture .shine")).toHaveCount(1);
});

Then("every candy has a drawing, and goes on the house", async ({ page }) => {
  await expect(page.locator("h1")).toHaveText("Gingerbread House");
  for (let i = 0; i < 12; i++) await tray(page).nth(i).click();
  await expect(hung(page)).toHaveCount(12);
  expect(await hung(page).evaluateAll((all) => all.filter((b) => !b.querySelector("svg > *")).length)).toBe(0);
  await button(page, "Pink icing").click();
});

Then("“All done” lights the windows, and it counts for the day", async ({ page }) => {
  await button(page, "All done").click();
  await expect(page.locator(".note-done strong")).toContainText("Too pretty to eat!");
  await expect(page.locator("#board.lit .shine").first()).toBeAttached();
  expect(await page.evaluate(() => localStorage.getItem("finished"))).toContain("decorate.html?scene=house");
});

Then("the tree and the house are each kept", async ({ page }) => {
  await page.goto("decorate.html");
  await expect(page.locator("h1")).toHaveText("Trim the Tree");
  await expect(hung(page)).toHaveCount(1);
  await page.goto("decorate.html?scene=house");
  await expect(hung(page)).toHaveCount(12);
  await expect(button(page, "Change something")).toBeVisible();
});
