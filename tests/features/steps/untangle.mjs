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
// Taps "Move one for me" until it's done, waiting for each to arrive.
async function untangleIt(page) {
  const moves = () => page.evaluate(() => JSON.parse(localStorage.untangle || '{"moves":0}').moves);
  for (let n = 0; n < 11 && await button(page, "Move one for me").isVisible(); n++) {
    const was = await moves();
    await button(page, "Move one for me").click();
    await expect.poll(moves).toBe(was + 1);
  }
}
// What's wrong with the drawing on the page, against the one it says it is: a flower or a string out of place, or a line that's missing.
const drawing = (page) => page.evaluate(() => {
  const board = document.getElementById("board"), wrong = [], key = (p) => p.map((n) => Math.round(n)).join();
  const it = Object.values(window.TANGLE_PICTURES.all).find((p) => board.getAttribute("aria-label") === "The tangle, now " + p.name);
  if (!it) return ["No drawing"];
  const knobs = [...board.querySelectorAll("button")].map((b) => key([parseFloat(b.style.left), parseFloat(b.style.top)]));
  if (knobs.sort().join(" ") !== it.at.map(key).sort().join(" ")) wrong.push("The flowers aren't in their places");
  const joins = new Set(it.parts.flatMap(([, path]) => path.split(" ").slice(1).map((b, n) => [key(it.at[path.split(" ")[n]]), key(it.at[b])].sort().join(" "))));
  const lines = new Set([...board.querySelectorAll("line")].map((l) => [key([+l.getAttribute("x1"), +l.getAttribute("y1")]), key([+l.getAttribute("x2"), +l.getAttribute("y2")])].sort().join(" ")));
  if ([...joins].sort().join() !== [...lines].sort().join()) wrong.push("The strings don't make " + it.name);
  if (!board.querySelector(".shape")) wrong.push("Nothing is filled in");
  return wrong;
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
  await untangleIt(page);
  await expect(kept.board.locator(".free")).toHaveCount(11);
  await expect(page.locator(".note-done strong")).toHaveText("Everything’s in bloom! Well done, Amy.");
  await button(page, "Share how it went").click();
  expect((await page.evaluate(() => window.shared)).text).toMatch(/^Untangle, Apr 9\n🌸 Untangled in \d+ moves, \d+ hints\nhttps?:.+untangle\.html$/u);
});

Then("the finished tangle glides into a drawing", async ({ page, kept }) => {
  await expect(kept.board).toHaveClass(/drawn/);
  expect(await drawing(page)).toEqual([]);
  expect(await crossings(page)).toBe(0);
  await expect(kept.board).toHaveAccessibleName(/^The tangle, now an? /);
});

Then("the drawing is still there after coming back", async ({ page, kept }) => {
  const before = await kept.board.getAttribute("aria-label");
  await page.reload();
  await settled(page);
  await expect(kept.board).toHaveAccessibleName(before);
  expect(await drawing(page)).toEqual([]);
});

Then("a new tangle puts it away", async ({ page, kept }) => {
  await button(page, "New tangle").click();
  await expect(kept.board).not.toHaveClass(/drawn/);
  await expect(kept.board.locator(".shape")).toHaveCount(0);
  await expect(kept.board).toHaveAccessibleName("The tangle");
  expect(await crossings(page)).toBeGreaterThan(8);
});

Then("every drawing uses each flower and string, and each is used on some day", async ({ page }) => {
  expect(await page.evaluate(() => {
    const { all, days } = window.TANGLE_PICTURES, wrong = [], used = Object.values(days).join(" ").split(" ");
    Object.entries(all).forEach(([key, it]) => {
      const joins = new Set(it.parts.flatMap(([, path]) => path.split(" ").map(Number).slice(1).map((b, n) => [+path.split(" ")[n], b].sort((x, y) => x - y).join())));
      if (it.at.length !== 11) wrong.push(key + " needs eleven places");
      if (joins.size > 17) wrong.push(key + " needs more strings than there are");
      if ([...joins].some((j) => j.split(",").some((p) => !it.at[p]))) wrong.push(key + " joins a place that isn't there");
      if (it.at.some((_, i) => ![...joins].some((j) => j.split(",").includes(String(i))))) wrong.push(key + " leaves one with no string");
      if (it.at.some((p) => p.some((n) => n < 5 || n > 95))) wrong.push(key + " goes off the board");
      if (it.at.some((p, i) => it.at.slice(0, i).some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 13))) wrong.push(key + " has two that touch");
      if (!used.includes(key)) wrong.push(key + " is never used");
    });
    used.forEach((key) => { if (!all[key]) wrong.push("There's no " + key); });
    window.HOLIDAYS.forEach((h) => { if (!days[h.name]) wrong.push(h.name + " has no drawing"); });
    return wrong;
  })).toEqual([]);
});

Then("the day is {}", async ({ page, kept }, value) => {
  const [name, when, what] = [["Christmas morning", "2026-12-25T10:00:00-05:00", "a Christmas tree"], ["Valentine’s Day", "2027-02-14T10:00:00-05:00", "a heart"], ["Halloween", "2027-10-31T10:00:00-04:00", "a jack-o’-lantern"]].find(([name, when, what]) => String(name) === value);
  Object.assign(kept, { name, when, what });
  await at(page, kept.when);
});

Then("the finished tangle turns into the drawing", async ({ page, kept }) => {
  await settled(page);
  // Nothing scrolls away before the drawing is done, so look at the moment it is.
  await page.evaluate(() => { const board = document.querySelector("#board"); new MutationObserver(() => {
        const box = board.getBoundingClientRect();
        if (board.classList.contains("drawn")) window.inSight ??= box.top >= -5 && box.bottom <= innerHeight + 5;
      }).observe(board, { attributes: true }); });
  await untangleIt(page);
  await expect(page.locator("#board")).toHaveAccessibleName("The tangle, now " + kept.what);
  expect(await page.evaluate(() => window.inSight)).toBe(true);
  expect(await drawing(page)).toEqual([]);
  await expect(page.locator(".confetti").first()).toBeAttached();
  await expect(page.getByRole("link", { name: /^Next/ })).toBeInViewport({ ratio: .99 });
  await expect(page.locator("#board")).toBeInViewport({ ratio: .985 }); // and it’s still in sight above the note, with its line about petals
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
    expect(await drawing(page)).toEqual([]); // with animations off, it's there at once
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
