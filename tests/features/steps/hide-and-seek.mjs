import { Then, expect } from "./setup.mjs";
import { step, follow } from "../../helpers.mjs";
import { sheet, button, one, at, tile, settled } from "./tools.mjs";

const spotted = (page) => page.locator("#board button");

Then("eight things are on the list, and hiding in the picture", async ({ page }) => {
  await expect(page.locator("#list li")).toHaveCount(8);
  await expect(spotted(page)).toHaveCount(8);
  expect(await page.locator("#board img").evaluate(async (i) => { await i.decode(); return i.naturalWidth; })).toBeGreaterThan(0);
});

Then("tapping a hidden thing circles it and crosses it off", async ({ page }) => {
  await spotted(page).first().click();
  await expect(page.locator("#board .found")).toHaveCount(1);
  await expect(page.locator("#list .got")).toHaveCount(1);
  await expect(page.locator("#say")).toHaveText(/^You found the .+! 7 to go\.$/);
});

Then("a tap on nothing does no harm", async ({ page }) => {
  const empty = await page.locator("#board").evaluate((b) => {
    const box = b.getBoundingClientRect();
    for (let y = 20; y < box.height; y += 10) for (let x = 20; x < box.width; x += 10) if (document.elementFromPoint(box.left + x, box.top + y) === b) return { x, y };
  });
  await page.locator("#board").click({ position: empty });
  await expect(page.locator("#board .found")).toHaveCount(1);
});

Then("a hint says what to look for, and circles where", async ({ page }) => {
  await button(page, "Hint").click();
  const name = (await page.locator("#say").textContent()).match(/^Look for the (.+) inside the circle\.$/)[1];
  await expect(page.locator("#list li:not(.got)").filter({ hasText: new RegExp(`^${name}$`, "i") })).toHaveCount(1);
  await settled(page);
  const inside = () => page.evaluate(() => {
    const ring = document.querySelector(".around").getBoundingClientRect(), middle = [ring.x + ring.width / 2, ring.y + ring.height / 2];
    return [...document.querySelectorAll("#board button:not(.found)")].filter((b) => { const r = b.getBoundingClientRect(); return Math.hypot(r.x + r.width / 2 - middle[0], r.y + r.height / 2 - middle[1]) < ring.width / 2; }).length;
  });
  expect(await inside()).toBeGreaterThan(0);
  const wide = (await page.locator(".around").boundingBox()).width;
  await button(page, "Hint").click();
  await expect.poll(async () => (await page.locator(".around").boundingBox()).width).toBeLessThan(wide);
  expect(await inside()).toBeGreaterThan(0);
});

Then("what's found is still found after leaving", async ({ page }) => {
  await page.reload();
  await expect(page.locator("#board .found")).toHaveCount(1);
});

Then("finding all eight things finishes it", async ({ page }) => {
  while (await page.locator("#board button:not(.found)").count()) await page.locator("#board button:not(.found)").first().click();
  await expect(page.locator(".note-done strong")).toHaveText("You found them all! Well done, Amy.");
  await button(page, "Share how it went").click();
  expect((await page.evaluate(() => window.shared)).text).toMatch(/^Hide and Seek, Apr 7\n🔍 Found all 8, 2 hints\nhttps?:.+\/seek\.html$/);
});

Then("finding another thing keeps the circle, and the words say what it's for", async ({ page, kept }) => {
  kept.wanted = (await page.locator("#say").textContent()).match(/^Look for the (.+) inside the circle\.$/)[1];
  await settled(page);
  // The buttons go from left to right, not in the order of the list, and the first isn't the one in the circle that day.
  await page.locator("#board button").first().click();
  await expect(page.locator(".around")).toBeVisible();
  await expect(page.locator("#say")).toHaveText(new RegExp(`^You found the .+! 7 to go\\. Look for the ${kept.wanted} inside the circle\\.$`));
});

Then("each holiday hides ten of its own thing", async ({ page, kept }) => {
  kept.pictures = new Set();
  for (const [day, name, what] of [["2027-01-01", "Clock Hunt", "clocks"], ["2027-02-14", "Heart Hunt", "hearts"], ["2027-02-15", "Top Hat Hunt", "top hats"], ["2027-03-17", "Shamrock Hunt", "shamrocks"], ["2027-03-28", "Egg Hunt", "eggs"], ["2027-05-09", "Bouquet Hunt", "bouquets"],
    ["2027-06-20", "Necktie Hunt", "neckties"], ["2027-07-04", "Star Hunt", "stars"], ["2027-09-06", "Picnic Hunt", "picnic baskets"], ["2027-10-31", "Ghost Hunt", "ghosts"], ["2027-11-25", "Pie Hunt", "slices of pie"]]) {
    await step(page, `${name}, on ${day}`, async () => {
      await at(page, day + "T10:00:00-05:00");
      await page.goto("./");
      await expect(one(page, name)).toBeVisible();
      kept.pictures.add(await one(page, name).locator(".picture").innerHTML()); // of what's hiding
      await follow(page, one(page, name));
      await expect(page.locator("h1")).toHaveText(name);
      await expect(spotted(page)).toHaveCount(10);
      await expect(page.locator("#list li")).toHaveCount(10);
    });
  }
});

Then("Christmas and New Year's Eve have hunts among today's games", async ({ page }) => {
  for (const [day, name, what] of [["2026-12-24", "Candy Cane Hunt", "candy canes"], ["2026-12-25", "Candy Cane Hunt", "candy canes"], ["2026-12-31", "Clock Hunt", "clocks"]]) await step(page, `${name}, on ${day}, in the menu`, async () => {
    await at(page, day + "T10:00:00-05:00");
    await page.goto("./");
    await tile(page, "Pictures and places").click();
    await follow(page, sheet(page).getByRole("link", { name: "Play " + name }));
    await expect(page.locator("#how")).toContainText(`Ten ${what} are hiding`);
    await expect(spotted(page)).toHaveCount(10);
  });
});

Then("finding all ten candy canes fills the row", async ({ page, kept }) => {
  expect(kept.pictures.size).toBe(11);
  for (let n = 1; n <= 10; n++) {
    await page.locator("#board button:not(.found)").first().click();
    await expect(page.locator("#list .got")).toHaveCount(n);
  }
  await expect(page.locator(".note-done")).toContainText("You found them all!");
});

Then("sixty pictures through the year have every thing in sight and big enough to tap", async ({ page }) => {
  for (let n = 0; n < 60; n++) {
    await at(page, new Date(Date.UTC(2026, 11, 24 + n * 7, 15)).toISOString());
    await page.goto("seek.html");
    await expect(spotted(page).first()).toBeVisible();
    const found = await page.evaluate(() => {
      const box = document.getElementById("board").getBoundingClientRect(), all = [...document.querySelectorAll("#board button")].map((b) => b.getBoundingClientRect());
      const middle = (r) => [r.x + r.width / 2, r.y + r.height / 2];
      return {
        many: all.length, wanted: document.querySelectorAll("#list li").length,
        out: all.filter((r) => r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1).length,
        closest: Math.min(...all.flatMap((a, i) => all.slice(i + 1).map((b) => Math.hypot(middle(a)[0] - middle(b)[0], middle(a)[1] - middle(b)[1])))) / box.width,
        hidden: all.filter((r) => !document.elementFromPoint(...middle(r)).closest("button")).length,
      };
    });
    expect(found.many, `week ${n}`).toBe(found.wanted);
    expect([8, 10]).toContain(found.many);
    expect(found.out).toBe(0);
    expect(found.closest).toBeGreaterThan(.11);
    expect(found.hidden).toBe(0);
  }
});

Then("every name fits on the list, at any size of text", async ({ page }) => {
  for (const width of [320, 360, 390]) for (const size of [16, 20, 23, 26]) {
    await page.setViewportSize({ width, height: 800 });
    const cut = await page.evaluate((size) => {
      document.documentElement.style.fontSize = size + "px";
      const spot = document.querySelector("#list span"), before = spot.textContent;
      const cut = Object.keys({ ...SEEK_THINGS, ...SEEK_FESTIVE }).filter((name) => {
        // The two longest may break between their two words
        return name.replace(/er(?=melon|bread)/, "er ").split(" ").some((word) => { spot.textContent = word; return spot.getClientRects()[0].height > size * 1.7; });
      });
      spot.textContent = before;
      return cut;
    }, size);
    expect(cut, `cut in two at ${width} wide, with text at ${size}`).toEqual([]);
  }
});
