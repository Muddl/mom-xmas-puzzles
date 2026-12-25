import { readFileSync } from "node:fs";
import { Then, test, expect } from "./setup.mjs";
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

Then("sliding across the whole map doesn't drop a pin", async ({ page, kept }) => {
  kept.board = page.locator("#board");
  kept.pin = page.locator(".pin").first();
  kept.out = page.locator("#out");
  kept.wide = await kept.board.evaluate((b) => b.offsetWidth > 560);
  kept.box = await kept.board.boundingBox();
  kept.spot = (x, y) => ({ x: kept.box.x + kept.box.width * x, y: kept.box.y + kept.box.height * y });
  // How the map is showing: across, down, and how many times closer. And where the pin's point is.
  kept.now = async () => { await settled(page); return kept.board.evaluate((b) => { const m = new DOMMatrix(getComputedStyle(b.querySelector("g")).transform); return { x: m.e, y: m.f, by: m.a }; }); };
  kept.point = () => kept.pin.evaluate((p) => [parseFloat(p.style.left), parseFloat(p.style.top)]);
  kept.slide = async (a, b) => { await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 }); await page.mouse.move(b.x, b.y, { steps: 4 }); await page.waitForTimeout(100); await page.mouse.up(); };
  kept.pinch = (from, to) => kept.board.evaluate((b, [from, to]) => {
    const r = b.getBoundingClientRect(), send = (type, id, apart) => b.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: id, pointerType: "touch", clientX: r.left + r.width / 2 + (id === 91 ? -apart : apart), clientY: r.top + r.height / 2 }));
    send("pointerdown", 91, from); send("pointerdown", 92, from);
    for (let i = 1; i <= 5; i++) for (const id of [91, 92]) send("pointermove", id, from + (to - from) * i / 5);
    send("pointerup", 91, to); send("pointerup", 92, to);
  }, [from, to]);
  await kept.slide(kept.spot(.3, .5), kept.spot(.6, .5));
  await expect(kept.pin).toBeHidden();
  expect((await kept.now()).by).toBe(1);
});

Then("the first way in goes closer to the pin", async ({ page, kept }) => {
  await page.mouse.click(kept.spot(.5, .5).x, kept.spot(.5, .5).y);
  if (kept.wide) await kept.out.click();
  await expect(kept.out).toHaveText("Whole map");
  expect((await kept.now()).by).toBeCloseTo(2.2, 1);
});

Then("sliding moves the map with its pin, and leaves the pin on the same spot", async ({ page, kept }) => {
  const before = await kept.now(), was = await kept.point();
  await kept.slide(kept.spot(.6, .5), kept.spot(.4, .4));
  const after = await kept.now(), is = await kept.point();
  expect(after.x - before.x).toBeLessThan(-100);
  expect(is[0] - was[0]).toBeCloseTo((after.x - before.x) / 970 * 100, 0);
  expect(is[1] - was[1]).toBeCloseTo((after.y - before.y) / 620 * 100, 0);
  await expect(page.locator("#on")).toHaveText("Pin it here");
});

Then("it stops at the edge of the map", async ({ kept }) => {
  for (let i = 0; i < 6; i++) await kept.slide(kept.spot(.1, .5), kept.spot(.9, .5));
  expect((await kept.now()).x).toBeCloseTo(0, 1);
});

Then("two fingers zoom in and out, and the wheel does too", async ({ browserName, page, kept }) => {
  await kept.pinch(30, 60);
  expect((await kept.now()).by).toBeGreaterThan(4);
  await kept.pinch(90, 10);
  expect((await kept.now()).by).toBe(1);
  await expect(kept.pin).toBeVisible();
  if (browserName === "webkit") return; // Playwright has no wheel for an iPhone's WebKit
  await page.mouse.move(kept.spot(.5, .5).x, kept.spot(.5, .5).y);
  for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -100 * (await page.evaluate(() => devicePixelRatio))); // a pretend phone shrinks it
  await expect.poll(async () => (await kept.now()).by).toBeGreaterThan(1.5);
});

Then("“Whole map” goes back out and keeps the pin", async ({ page, kept }) => {
  if (await kept.out.textContent() === "Closer") await kept.out.click();
  await kept.out.click();
  expect((await kept.now()).by).toBe(1);
  await expect(kept.pin).toBeVisible();
  await expect(kept.out).toHaveText("Closer");
  await expect(button(page, "Pin it here")).toBeVisible();
});

Then("with a keyboard, the map follows the pin", async ({ page, kept }) => {
  await kept.board.focus();
  await page.keyboard.press("+");
  await page.keyboard.press("+");
  for (let i = 0; i < 45; i++) await page.keyboard.press("ArrowRight");
  const [x, y] = await kept.point();
  expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
  expect(Math.max(x, y)).toBeLessThanOrEqual(100);
});

Then("the page never moved", async ({ page }) => {
  await expect(await page.evaluate(() => scrollY)).toBe(0);
});

Then("the browser lets a test use a real finger", async ({ browserName }) => {
  test.skip(browserName === "webkit", "real touches need Chromium");
});

Then("up close, the map moves and the page doesn't", async ({ page, kept }) => {
  kept.phone = await page.context().newCDPSession(page);
  kept.box = await page.locator("#board").boundingBox();
  kept.drag = async () => {
    const x = kept.box.x + kept.box.width / 2, y = (i) => kept.box.y + kept.box.height * .9 - i * 15;
    await kept.phone.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: y(0) }] });
    for (let i = 1; i <= 10; i++) await kept.phone.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y(i) }] });
    await kept.phone.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await settled(page);
  };
  kept.map = () => page.locator("#board svg > g").evaluate((g) => new DOMMatrix(getComputedStyle(g).transform).f);
  await page.touchscreen.tap(kept.box.x + kept.box.width / 2, kept.box.y + kept.box.height * .4);
  await expect(button(page, "Whole map")).toBeVisible();
  await settled(page);
  kept.before = await kept.map();
  await kept.drag();
  expect(await kept.map()).toBeLessThan(kept.before - 50);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

Then("with the whole map showing, the rest of a taller page can still be reached", async ({ page, kept }) => {
  await button(page, "Whole map").click();
  await settled(page);
  await kept.drag();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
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
