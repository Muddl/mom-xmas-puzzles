import { Then, expect } from "./setup.mjs";
import { button, at, settled, slide, middle } from "./tools.mjs";

// Which strings on the page cross, from where they're drawn, apart from the app's own sums.
const crossings = (page) => page.locator("#board line").evaluateAll((all) => {
  const lines = all.map((l) => ["x1", "y1", "x2", "y2"].map((k) => Number(l.getAttribute(k))));
  const side = (a, b, c, d, x, y) => Math.sign((c - a) * (y - b) - (d - b) * (x - a));
  let count = 0;
  lines.forEach((s, i) => lines.slice(i + 1).forEach((t) => {
    const shared = [[0, 1], [2, 3]].some(([a, b]) => [[0, 1], [2, 3]].some(([c, d]) => s[a] === t[c] && s[b] === t[d]));
    if (!shared && side(...s, t[0], t[1]) !== side(...s, t[2], t[3]) && side(...t, s[0], s[1]) !== side(...t, s[2], s[3])) count++;
  }));
  return count;
});

Then("it starts in a tangle, with nothing in bloom", async ({ page, kept }) => {
  await settled(page);
  kept.board = page.locator("#board");
  kept.knob = (i) => kept.board.locator("button").nth(i);
  kept.spot = async (i) => { const b = await kept.knob(i).boundingBox(), a = await kept.board.boundingBox(); return [(b.x + b.width / 2 - a.x) / a.width, (b.y + b.height / 2 - a.y) / a.height]; };
  expect(await crossings(page)).toBeGreaterThan(10);
  await expect(kept.board.locator(".free")).toHaveCount(0);
});

Then("a flower slides to where it's let go, and its strings follow", async ({ page, kept }) => {
  const box = await kept.board.boundingBox(), from = await middle(kept.knob(0));
  await slide(page, from, { x: box.x + box.width * .5, y: box.y + box.height * .5 });
  const [x, y] = await kept.spot(0);
  expect(Math.abs(x - .5) + Math.abs(y - .5)).toBeLessThan(.03);
});

Then("a flower can be tapped, and then its new place", async ({ kept }) => {
  await kept.knob(1).click();
  await expect(kept.knob(1)).toHaveClass(/chosen/);
  const box = await kept.board.boundingBox();
  await kept.board.click({ position: { x: box.width * .3, y: box.height * .62 } });
  const [x, y] = await kept.spot(1);
  expect(Math.abs(x - .3) + Math.abs(y - .62)).toBeLessThan(.03);
});

Then("it never leaves the board", async ({ page, kept }) => {
  const from = await middle(kept.knob(0)), box = await kept.board.boundingBox();
  await slide(page, from, { x: box.x + box.width * .5, y: box.y - 60 });
  expect((await kept.spot(0))[1]).toBeCloseTo(.07, 1);
});

Then("the tangle is as they left it after coming back", async ({ page, kept }) => {
  const before = [await kept.spot(0), await kept.spot(1)];
  await page.reload();
  await settled(page);
  expect([await kept.spot(0), await kept.spot(1)]).toEqual(before);
});

Then("once every flower is in its place, everything blooms", async ({ page, kept }) => {
  for (let n = 0; n < 11 && await button(page, "Move one for me").isVisible(); n++) {
    const was = await page.evaluate(() => JSON.parse(localStorage.untangle).moves);
    await button(page, "Move one for me").click();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.untangle).moves)).toBe(was + 1);
  }
  expect(await crossings(page)).toBe(0);
  await expect(kept.board.locator(".free")).toHaveCount(11);
  await expect(page.locator(".note-done strong")).toHaveText("Everything’s in bloom! Well done, Amy.");
  await button(page, "Share how it went").click();
  expect((await page.evaluate(() => window.shared)).text).toMatch(/^Untangle, Apr 9\n🌸 Untangled in \d+ moves, \d+ hints\nhttps?:.+untangle\.html$/u);
});

Then("on Halloween every flower turns into a pumpkin", async ({ page, kept }) => {
  await expect(page.locator("#how")).toContainText("turns into a pumpkin");
  kept.pumpkin = await page.evaluate(() => { const g = document.createElement("div"); g.innerHTML = `<svg>${window.holidayArt("lantern")}</svg>`; return g.firstChild.innerHTML; });
  expect(await page.locator("#board .bloom").evaluateAll((all) => all.map((g) => g.innerHTML))).toEqual(Array(11).fill(kept.pumpkin));
});

Then("twenty-five tangles through the year can all be untangled with hints", async ({ page }) => {
  await page.addInitScript(() => { localStorage.animations = "false"; });
  for (let n = 0; n < 25; n++) {
    await at(page, new Date(Date.UTC(2026, 11, 24 + n * 31, 15)).toISOString());
    await page.goto("untangle.html");
    expect(await crossings(page)).toBeGreaterThan(8);
    await page.evaluate(() => { for (let n = 0; n < 11 && !document.getElementById("hint").hidden; n++) document.getElementById("hint").click(); });
    expect(await crossings(page)).toBe(0);
    await expect(page.locator(".note-done")).toBeVisible();
  }
});

Then("after every hint the flowers are still apart", async ({ page }) => {
  await page.addInitScript(() => { localStorage.animations = "false"; });
  for (let n = 0; n < 25; n++) {
    await at(page, new Date(Date.UTC(2026, 11, 26 + n * 17, 15)).toISOString());
    await page.goto("untangle.html");
    const closest = await page.evaluate(() => {
      const spots = () => [...document.querySelectorAll("#board button")].map((b) => [parseFloat(b.style.left), parseFloat(b.style.top)]);
      let least = 100;
      for (let n = 0; n < 11 && !document.getElementById("hint").hidden; n++) {
        document.getElementById("hint").click();
        const all = spots();
        all.forEach((p, i) => all.slice(0, i).forEach((q) => { least = Math.min(least, Math.hypot(p[0] - q[0], p[1] - q[1])); }));
      }
      return least;
    });
    expect(closest).toBeGreaterThan(8); // in hundredths of the board; a flower is about 11 wide
  }
});
