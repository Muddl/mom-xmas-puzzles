import { readFileSync } from "node:fs";
import { Then, expect } from "./setup.mjs";
import { step } from "../../helpers.mjs";
import { button, settled } from "./tools.mjs";

// Each line of places-map.js is a place, its state or country, and where it is.
const PLACES = readFileSync(new URL("../../../places-map.js", import.meta.url), "utf8");
const placesIn = (name) => PLACES.split(`window.${name} = \``)[1].split("`")[0].trim().split("\n").map((line) => line.split("|"));

Then("the map and everything under it fits on the screen", async ({ page, kept }) => {
  kept.board = page.locator("#board");
  kept.tells = page.locator("#tell");
  kept.all = ["PLACES", "PLACES_MORE", "PLACES_CHRISTMAS", "PLACES_WORLD", "PLACES_WORLD_MORE"].flatMap((name) => placesIn(name).map((p) => [...p, name.includes("WORLD") ? "world" : "us"]));
  // Taps where a place is on the map, as much of it as is showing.
  kept.tapPlace = async () => {
      await settled(page);
      const said = (await page.locator("#place").evaluate((h) => h.firstChild.textContent)).replace(/^Where is (.+)\?$/, "$1"), area = await page.locator("#place small").textContent();
      const [, , lat, lon, map] = kept.all.find((p) => p[0] === said && p[1] === area);
      const spot = await page.evaluate(([map, lat, lon]) => {
        const to = window.MAPS[map].to(Number(lat), Number(lon)), size = window.MAPS[map].size, now = new DOMMatrix(getComputedStyle(document.querySelector("#board g")).transform);
        const seen = now.transformPoint(new DOMPoint(to[0], to[1])), box = document.getElementById("board").getBoundingClientRect();
        return { x: seen.x / size[0] * box.width, y: seen.y / size[1] * box.height };
      }, [map, lat, lon]);
      await kept.board.click({ position: spot }); // waits until the page has faded in and takes taps
    };
  kept.wide = await kept.board.evaluate((b) => b.offsetWidth > 560);
  await expect(kept.tells).toHaveText("Tap the map where you think it is.");
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
});

Then("a tap drops a pin, and on a phone brings the map closer", async ({ page, kept }) => {
  await kept.tapPlace();
  await expect(page.locator(".pin").first()).toBeVisible();
  if (!kept.wide) await expect(button(page, "Whole map")).toBeVisible();
});

Then("the pin can be moved before it's pinned, and then it says how near it was", async ({ page, kept }) => {
  await settled(page);
  const box = await kept.board.boundingBox();
  await kept.board.click({ position: { x: box.width * .3, y: box.height * .3 } });
  await kept.tapPlace();
  await button(page, "Pin it here").click();
  await expect(kept.tells).toHaveText(/^(Spot on|Right there|You found it)! Only (a mile|\d+ miles?) away\.$/);
  await expect(page.locator(".pin.truth")).toBeVisible();
  await expect(page.locator("#stars .hit")).toHaveCount(1);
});

Then("far off, it shows the way from the pin to the place", async ({ page, kept }) => {
  await button(page, "Next place").click();
  await settled(page);
  const box = await kept.board.boundingBox();
  await kept.board.click({ position: { x: 6, y: box.height - 20 } });
  await button(page, "Pin it here").click();
  await expect(kept.tells).toHaveText(/^It’s over here, [\d,]+ miles from your pin\.$/);
  expect(await page.locator(".thread").getAttribute("d")).toMatch(/^M.+L.+/);
});

Then("it carries on from the next place after coming back", async ({ page }) => {
  await page.reload();
  await expect(page.locator("#stars .now")).toHaveCount(1);
  await expect(page.locator("#stars .hit, #stars .miss")).toHaveCount(2);
});

Then("four more places finish it", async ({ page, kept }) => {
  for (let i = 0; i < 4; i++) {
    await kept.tapPlace();
    if (!kept.wide) await expect(button(page, "Whole map")).toBeVisible();
    await kept.tapPlace();
    await button(page, "Pin it here").click();
    await expect(kept.tells).toContainText("Only");
    await button(page, i === 3 ? "See how you did" : "Next place").click();
  }
  await expect(page.locator(".note-done strong")).toHaveText("You know your way around! 5 of 6 spot on. Merry Christmas, Amy.");
  await button(page, "Share how it went").click();
  expect((await page.evaluate(() => window.shared)).text).toMatch(/^Pin the Place, Dec 26\n📍▫️📍📍📍📍\n5 of 6 spot on, the best within .+\nhttps?:.+places\.html$/u);
});

Then("a double tap on the button shows the answer, and stops there", async ({ page }) => {
  await page.locator("#board").click();
  await settled(page);
  await page.locator("#on").dblclick();
  await expect(page.locator("#on")).toHaveText("Next place");
  await expect(page.locator(".pin.truth")).toBeVisible();
});

Then("the next place is waiting for a pin", async ({ page }) => {
  await expect(page.locator("#on")).toHaveText("Pin it here");
});

Then("every place on both maps is on land, and none is asked again until they've all had a turn", async ({ page }) => {
  for (const [name, map, count] of [["PLACES", "us", 66], ["PLACES_MORE", "us", 90], ["PLACES_CHRISTMAS", "us", 15], ["PLACES_WORLD", "world", 57], ["PLACES_WORLD_MORE", "world", 67]]) await step(page, `${name}: ${count} places`, async () => {
    const places = placesIn(name);
    expect(new Set(places.map((p) => p[0])).size).toBe(count);
    const lost = await page.evaluate(([map, places]) => {
      const land = document.createElementNS("http://www.w3.org/2000/svg", "path"), svg = document.querySelector("#board svg");
      land.setAttribute("d", window.MAPS[map].land);
      svg.appendChild(land);
      const near = map === "us" ? 8 : 6; // a coast is drawn a little roughly
      return places.filter(([, , lat, lon]) => {
        const [x, y] = window.MAPS[map].to(Number(lat), Number(lon)), [backLat, backLon] = window.MAPS[map].from(x, y);
        const on = [0, 1, near].some((d) => [[d, 0], [-d, 0], [0, d], [0, -d]].some(([dx, dy]) => land.isPointInFill(new DOMPoint(x + dx, y + dy))));
        return !on || Math.abs(backLat - lat) > .01 || Math.abs(backLon - lon) > .01;
      }).map((p) => p[0]);
    }, [map, places]);
    expect(lost).toEqual([]);
  });
});
