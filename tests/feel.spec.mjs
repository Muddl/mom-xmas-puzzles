// The small movements that make finishing something feel good: what sets them off, that they end, and that they're never in the way.
import { test, expect, step } from "./helpers.mjs";

const NOON = "2027-03-03T12:00:00-05:00", DAY = Date.UTC(2027, 2, 3) / 864e5;
const button = (page, name) => page.getByRole("button", { name });
const put = (page, all) => page.evaluate((all) => { for (const k in all) localStorage.setItem(k, JSON.stringify(all[k])); }, all);

// Keeps a note of everything that's set moving, since most of it is over in half a second.
async function start(page, day) {
  await page.clock.setFixedTime(new Date(day ? `${day}T12:00:00-05:00` : NOON));
  await page.addInitScript(() => {
    window.moved = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (steps, how) { window.moved.push({ name: String(this.className?.baseVal ?? this.className ?? ""), delay: how.delay || 0 }); return animate.call(this, steps, how); };
  });
}
const moved = (page, name) => page.evaluate((name) => window.moved.filter((m) => m.name.split(" ").includes(name)), name);
const forget = (page) => page.evaluate(() => { window.moved = []; });

// One move from winning Solitaire.
const lastCard = { homes: [13, 13, 13, 12], cols: [[51], [], [], [], [], [], []], down: [0, 0, 0, 0, 0, 0, 0], waste: [], stock: [], moves: 90, day: DAY };

test("A new game of cards is dealt out, and one on the go isn't @tablet", async ({ page }) => {
  await start(page);
  for (const game of ["solitaire", "freecell", "peaks", "scorpion"]) await step(page, `Dealt in ${game}, in about a second`, async () => {
    await page.goto(`cards.html?game=${game}`);
    expect((await moved(page, "card")).length).toBeGreaterThan(20);
    expect(Math.max(...(await moved(page, "card")).map((m) => m.delay))).toBeLessThan(600);
  });
  await step(page, "A touch in the middle of the deal still counts", async () => {
    await page.goto("cards.html?game=solitaire");
    await page.locator(".card.down:not(:disabled)").last().dispatchEvent("pointerdown", { pointerId: 1, isPrimary: true });
    expect(await page.evaluate(() => document.getAnimations().filter((a) => !a.animationName && !a.transitionProperty && a.effect.target.className.includes("card")).length)).toBe(0);
  });
  await step(page, "So does a real tap, on the card that belongs under the finger", async () => {
    await page.goto("cards.html?game=freecell");
    await button(page, "New game").click();
    // Where the last card of the first column will be, though it may still be on its way there.
    const last = await page.evaluate(() => {
      const spot = (c) => new DOMMatrix(c.style.transform), box = document.getElementById("table").getBoundingClientRect();
      const card = [...document.querySelectorAll(".card:not([hidden])")].filter((c) => spot(c).e < 5).sort((a, b) => spot(b).f - spot(a).f)[0];
      return { card: card.dataset.card, x: box.left + spot(card).e + 15, y: box.top + spot(card).f + 25 };
    });
    await page.mouse.move(last.x, last.y);
    await page.mouse.down();
    expect(await page.evaluate(() => [...document.querySelectorAll(".card")].filter((c) => c.hasPointerCapture(1)).map((c) => c.dataset.card))).toEqual([last.card]);
    await page.mouse.up();
    await expect(button(page, "Undo")).toBeEnabled(); // so it made its move
  });
  await step(page, "A game already begun is just there", async () => {
    await page.goto("cards.html?game=solitaire");
    await page.locator(".card.down:not(:disabled)").last().click();
    await page.reload();
    await expect(page.locator(".card:visible").first()).toBeVisible();
    expect((await moved(page, "card")).length).toBe(0);
  });
  await step(page, "And with animations off, so is a new one", async () => {
    await put(page, { animations: false });
    await button(page, "New game").click();
    await page.reload();
    await forget(page);
    await button(page, "Today’s game").click();
    await button(page, "New game").click();
    expect(await moved(page, "card")).toEqual([]);
  });
});

test("The last card home is a small occasion", async ({ page }) => {
  await start(page);
  await page.goto("cards.html?game=solitaire");
  await put(page, { "cards-solitaire": { state: lastCard, past: [lastCard], helped: 0, kept: null } });
  await page.reload();
  await expect(page.locator(".note-done")).toContainText("You won!");
  await step(page, "Petals for the suit, and the four kings bow", async () => {
    await expect.poll(async () => (await moved(page, "sparkle")).length).toBeGreaterThan(5);
    expect((await moved(page, "card")).length).toBeGreaterThanOrEqual(4);
  });
  await step(page, "Every card ends up square on its pile", () => expect.poll(() => page.locator('[data-card="48"],[data-card="51"]').evaluateAll((all) => all.every((c) => getComputedStyle(c).transform === new DOMMatrix(c.style.transform).toString()))).toBe(true));
  await step(page, "Coming back to it doesn't start it over", async () => {
    await page.reload();
    await expect(page.locator(".note-done")).toBeVisible();
    await page.waitForTimeout(500);
    expect((await moved(page, "sparkle")).length + (await moved(page, "card")).length).toBe(0);
  });
});

test("The last move of a puzzle spreads across the board @tablet", async ({ page }) => {
  await start(page);
  const hints = async () => { for (let n = 0; n < 120 && await page.locator("#hint").isVisible(); n++) await page.locator("#hint").click(); };
  await step(page, "In Word Quilt, starting from the last patch", async () => {
    await page.goto("quilt.html");
    await hints();
    await expect(page.locator(".note-done")).toBeVisible();
    const waits = (await moved(page, "set")).map((m) => m.delay).slice(-21);
    expect(Math.min(...waits)).toBe(0);
    expect(Math.max(...waits)).toBeCloseTo(480, 0);
    expect(new Set(waits.map(Math.round)).size).toBeGreaterThan(5);
  });
  await step(page, "In Picture Pairs", async () => {
    await page.goto("pairs.html");
    const looks = await page.locator("#board button").evaluateAll((all) => all.map((b) => b.innerHTML));
    for (let i = 0; i < looks.length; i++) {
      const other = looks.indexOf(looks[i], i + 1);
      if (other < 0) continue;
      if (await page.locator("#board .found").count() === 18) await forget(page);
      await page.locator("#board button").nth(i).click();
      await page.locator("#board button").nth(other).click();
    }
    await expect(page.locator(".note-done")).toBeVisible();
    const waits = (await moved(page, "found")).map((m) => m.delay);
    expect(Math.max(...waits)).toBeCloseTo(480, 0);
    expect((await moved(page, "turner")).length).toBe(20); // and every card turns right round
  });
});

test("Two matching tiles meet and are gone, and the next tap doesn't wait", async ({ page }) => {
  await start(page);
  await page.goto("tiles.html");
  const pair = () => page.evaluate(() => {
    const free = [...document.querySelectorAll("#table [data-cell]:not([hidden]):not(.held)")], name = (b) => b.getAttribute("aria-label").split(",")[0];
    for (const a of free) for (const b of free) if (a !== b && name(a) === name(b)) return [a.dataset.cell, b.dataset.cell];
  });
  const left = () => page.locator("#say").textContent().then((words) => parseInt(words, 10)), before = await left();
  for (let n = 0; n < 3; n++) for (const cell of await pair()) await page.locator(`#table [data-cell="${cell}"]`).click();
  expect(await left()).toBe(before - 3);
  await expect(page.locator(".leaving")).toHaveCount(0);
});

test("A light passes over a finished jigsaw", async ({ page }) => {
  await start(page);
  await page.goto("jigsaw.html");
  const light = () => page.locator("#board").evaluate((b) => getComputedStyle(b, "::after").animationName);
  expect(await light()).toBe("none");
  for (let n = 0; n < 80 && await page.locator("#help").isVisible(); n++) await page.locator("#help").click();
  await expect(page.locator(".note-done")).toBeVisible();
  expect(await light()).toBe("glint");
  await put(page, { animations: false });
  await page.reload();
  await expect(page.locator(".note-done")).toBeVisible();
  expect(await light()).toBe("none");
});

test("The hill is never quite still, unless animations are off @tablet", async ({ page }) => {
  await start(page);
  await page.goto("./");
  await put(page, { garden: Object.fromEntries(Array.from({ length: 24 }, (_, i) => [DAY - i, 3])), colors: "dark" });
  await page.reload();
  const parts = { "the smoke": ".smoke circle", "the flowers": "#garden .row-0", "a butterfly": ".wings", "the stars": ".village > g > g", "the sun": ".everyday > g" };
  const names = () => page.evaluate((parts) => Object.values(parts).map((p) => getComputedStyle(document.querySelector(p)).animationName), parts);
  await step(page, "Smoke, a breeze, wings, stars and the sun", async () => expect(await names()).toEqual(["puff", "breeze", "flap", "twinkle", "beam"]));
  await step(page, "Nothing leans off the side of the page", async () => {
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    for (let n = 0; n < 6; n++) {
      expect(await page.evaluate(() => { const hill = document.querySelector(".ground").getBoundingClientRect(); return [...document.querySelectorAll("#garden i")].every((i) => { const b = i.getBoundingClientRect(); return b.left >= hill.left - 1 && b.right <= hill.right + 1; }); })).toBe(true);
      await page.waitForTimeout(400);
    }
  });
  await step(page, "One switch stops it all", async () => {
    await put(page, { animations: false });
    await page.reload();
    expect(await names()).toEqual(["none", "none", "none", "none", "none"]);
  });
});

test("The neighbors in Cozy Mystery have faces, and whoever did it is shown at the end @tablet", async ({ page }) => {
  await start(page, "2027-02-03");
  await page.goto("mystery.html");
  await step(page, "Every neighbor, place and thing has its picture, in any mystery", async () => {
    for (let n = 0; n < 12; n++) {
      await expect(page.locator("#board .who svg")).toHaveCount(4);
      await expect(page.locator("#board .item svg")).toHaveCount(8);
      await button(page, "New mystery").or(button(page, "Today’s mystery")).click();
    }
    await page.evaluate(() => localStorage.removeItem("mystery"));
    await page.reload();
  });
  await step(page, "The ✕s that a ✓ fills in come one after another", async () => {
    await page.locator("#board button").nth(0).click();
    await page.locator("#board button").nth(0).click();
    const marks = await page.evaluate(() => document.getAnimations().filter((a) => a.effect.target.matches?.("#board .no svg")).map((a) => a.effect.getTiming().delay));
    expect(marks.length).toBe(6);
    expect(new Set(marks).size).toBeGreaterThan(1);
  });
  await step(page, "A line is drawn through a clue that's crossed off", async () => {
    const line = page.locator("#clues button span span").first();
    await expect(line).toHaveCSS("background-size", "0px 1.5px");
    await page.locator("#clues button").first().click();
    await expect(line).toHaveCSS("background-size", "100% 1.5px");
  });
  await step(page, "Whoever did it is on the note, the same face as in the grid", async () => {
    await page.evaluate(() => localStorage.removeItem("mystery")); // that ✓ may not have been right
    await page.reload();
    while (await button(page, "Hint").isVisible()) await button(page, "Hint").click();
    const face = (at) => page.locator(at).evaluate((n) => n.innerHTML);
    expect(await face(".note-done svg.culprit")).toBe(await face("#board .who.did svg"));
  });
});

test("The seal on a Secret Saying breaks once it's solved, and what it means is inside @tablet", async ({ page }) => {
  await start(page, "2027-02-03");
  await page.goto("saying.html");
  const seal = (half) => page.locator("#board").evaluate((b, h) => { const s = getComputedStyle(b, h); return [s.opacity, s.animationName]; }, half);
  await step(page, "Sealed until then", async () => {
    expect(await seal("::before")).toEqual(["1", "none"]);
    await expect(page.locator("#meaning")).toBeHidden();
  });
  await step(page, "Then the two halves fall away", async () => {
    while (await button(page, "Hint").isVisible()) await button(page, "Hint").click();
    expect((await seal("::before"))[1]).toBe("break-left");
    expect((await seal("::after"))[1]).toBe("break-right");
    await expect(page.locator("#meaning")).toBeVisible();
  });
  await step(page, "What it means hangs from the bottom of the saying", async () => {
    const [saying, meaning] = await Promise.all(["#board", "#meaning"].map((at) => page.locator(at).boundingBox()));
    expect(Math.abs(meaning.y - saying.y - saying.height)).toBeLessThan(2);
  });
  await step(page, "Coming back to it, it's open already", async () => {
    await page.reload();
    expect(await seal("::before")).toEqual(["0", "none"]);
  });
});

test("Filling a row, a box or all of a number in Sudoku shows it @tablet", async ({ page }) => {
  await start(page, "2027-02-03");
  await page.goto("sudoku.html");
  const washed = () => page.evaluate(() => document.getAnimations().filter((a) => a.effect.target.matches?.("#board button") && a.effect.getKeyframes().some((k) => k.backgroundColor) && !a.transitionProperty).length);
  // Every number, worked out by going through what fits.
  const answer = await page.locator("#board button").evaluateAll((all) => {
    const cells = all.map((b) => Number(b.textContent) || 0), fits = (i, n) => cells.every((v, j) => v !== n || i === j || (i % 9 !== j % 9 && Math.floor(i / 9) !== Math.floor(j / 9) && (Math.floor(i / 27) !== Math.floor(j / 27) || Math.floor(i % 9 / 3) !== Math.floor(j % 9 / 3))));
    const fill = () => { const i = cells.indexOf(0); if (i < 0) return true; for (let n = 1; n <= 9; n++) if (fits(i, n)) { cells[i] = n; if (fill()) return true; cells[i] = 0; } return false; };
    fill();
    return cells;
  });
  const put = async (i) => {
    if (await page.locator("#board button").nth(i).textContent()) return false;
    await page.locator("#board button").nth(i).click();
    await page.locator("#keys button").nth(answer[i] - 1).click();
    return true;
  };
  await step(page, "Color washes over a row that's just been filled", async () => {
    let seen = 0;
    for (let i = 0; i < 9; i++) if (await put(i)) seen = await washed();
    expect(seen).toBeGreaterThanOrEqual(9);
  });
  await step(page, "The key of a number that's all in steps back with a check", async () => {
    for (let i = 0; i < 81; i++) if (answer[i] === answer[0]) await put(i);
    await expect(page.locator("#keys button").nth(answer[0] - 1)).toHaveClass(/used/);
  });
  await step(page, "A finished one is a patchwork", async () => {
    for (let i = 0; i < 81; i++) await put(i);
    await expect(page.locator(".note-done")).toBeVisible();
    await expect(page.locator("#board")).toHaveClass(/solved/);
    await expect.poll(() => page.locator("#board button").evaluateAll((all) => new Set([0, 3].map((i) => getComputedStyle(all[i]).backgroundColor)).size)).toBe(2);
  });
});

test("Trivia's owl, its stars, and its pile of cards @tablet", async ({ page }) => {
  await start(page, "2027-02-03");
  await page.goto("trivia.html");
  const lines = await page.evaluate(() => (window.TRIVIA + window.TRIVIA_MORE).trim().split("\n").map((l) => l.split("|")));
  const answer = async (isRight) => {
    const question = await page.locator("#question").textContent(), right = lines.find(([q]) => q === question)[1];
    const all = await page.locator("#answers button").allTextContents();
    await page.locator("#answers button").nth(all.findIndex((o) => (o === right) === isRight)).click();
  };
  await step(page, "For a right answer a star flies up to the row, and the owl hops", async () => {
    await answer(true);
    await expect(page.locator(".owl")).toHaveClass(/yes/);
    expect((await moved(page, "flying-star")).length).toBe(1);
    await expect(page.locator(".flying-star")).toHaveCount(0);
    await expect(page.locator("#stars .hit")).toHaveCount(1);
  });
  await step(page, "The answered card slides off, and nothing of it is left behind", async () => {
    await button(page, "Next question").click();
    await expect(page.locator(".owl").first()).not.toHaveClass(/yes/);
    await expect(page.locator(".leaving")).toHaveCount(0);
    await expect(page.locator("#answers button")).toHaveCount(4);
  });
  await step(page, "At a wrong one it only tilts its head", async () => {
    await forget(page);
    await answer(false);
    await expect(page.locator(".owl")).toHaveClass(/hmm/);
    expect((await moved(page, "flying-star")).length).toBe(0);
  });
  await step(page, "The pile is gone by the last question", async () => {
    for (let n = 2; n < 7; n++) { await page.locator("#on").click(); await answer(true); }
    await expect(page.locator("#board")).toHaveAttribute("data-left", "0");
    await page.locator("#on").click();
    await expect(page.locator(".note-done")).toBeVisible();
  });
  await step(page, "With animations off, nothing flies", async () => {
    await put(page, { animations: false });
    await page.reload();
    await button(page, "New questions").click();
    await answer(true);
    await expect(page.locator(".flying-star")).toHaveCount(0);
    await page.locator("#on").click();
    await expect(page.locator(".leaving")).toHaveCount(0);
  });
});

test("The empty squares of a solved Little Crossword come into flower @tablet", async ({ page }) => {
  await start(page, "2027-02-03");
  await page.goto("crossword.html");
  const buds = () => page.locator("#grid i svg").evaluateAll((all) => all.map((s) => [getComputedStyle(s).opacity, getComputedStyle(s).animationName, s.style.animationDelay]));
  await step(page, "Only faint buds until then, even with every word full but one letter wrong", async () => {
    expect((await buds()).length).toBeGreaterThan(3);
    expect((await buds()).every(([opacity]) => opacity === "0.3")).toBe(true);
    await expect(page.locator("#grid")).not.toHaveClass(/solved/);
  });
  await step(page, "A new clue drops in", async () => {
    await forget(page);
    await page.locator("#on").click();
    expect((await page.evaluate(() => window.moved.length))).toBe(1);
  });
  await step(page, "Solved, they open one after another, from the last letter", async () => {
    while (await button(page, "Hint").isVisible()) await button(page, "Hint").click();
    const open = await buds();
    expect(open.every(([, name]) => name === "bloom")).toBe(true);
    expect(new Set(open.map(([, , delay]) => delay)).size).toBeGreaterThan(1);
  });
  await step(page, "Coming back, they're simply in flower", async () => {
    await page.reload();
    expect((await buds()).every(([opacity, name]) => opacity === "1" && name === "none")).toBe(true);
  });
});

test("Words found in the word search have ribbons of their own @tablet", async ({ page }) => {
  await start(page, "2027-02-03");
  await page.goto("word-search.html");
  const words = await page.locator("#words li").allTextContents();
  const places = await page.evaluate((words) => {
    const letters = [...document.querySelectorAll("#letters button")].map((b) => b.textContent), found = {};
    for (let i = 0; i < 64; i++) for (const [r, c] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) for (const word of words) {
      const cells = [...word].map((_, n) => [Math.floor(i / 8) + r * n, i % 8 + c * n]);
      if (cells.every(([y, x], n) => y >= 0 && x >= 0 && y < 8 && x < 8 && letters[y * 8 + x] === word[n])) found[word] = [i, cells.at(-1)[0] * 8 + cells.at(-1)[1]];
    }
    return found;
  }, words);
  const middle = (i) => page.locator("#letters button").nth(i).evaluate((b) => { const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  const slide = async (from, to) => { await page.mouse.move(...await middle(from)); await page.mouse.down(); await page.mouse.move(...await middle(to), { steps: 6 }); };
  await step(page, "The letters stand up under the finger, and a line that's no word fades away", async () => {
    await slide(0, 2);
    await expect(page.locator("#letters .lit")).toHaveCount(3);
    await page.mouse.up();
    await expect(page.locator("#letters .lit")).toHaveCount(0);
    await expect(page.locator("#letters line")).toHaveCount(0);
  });
  await step(page, "Each word has its own color, on the letters and in the list", async () => {
    for (const word of words) { await slide(...places[word]); await page.mouse.up(); }
    const color = (all) => all.map((n) => { const s = getComputedStyle(n); return n.tagName === "LI" ? s.textDecorationColor : s.stroke; }).sort();
    const list = await page.locator("#words .got").evaluateAll(color);
    expect(list).toHaveLength(words.length);
    expect(await page.locator("#letters .found").evaluateAll(color)).toEqual(list);
    expect(new Set(list).size).toBe(words.length);
  });
  await step(page, "Once all are found, the letters left over step back", async () => {
    await expect(page.locator(".note-done")).toBeVisible();
    expect(await page.locator("#letters .spare").count()).toBeGreaterThan(5);
  });
});

test("The sea in Pin the Place has a little life, away from every place @tablet", async ({ page }) => {
  await start(page, "2027-02-03");
  await page.goto("places.html");
  const pin = async () => { await page.locator("#board").click({ position: { x: 60, y: 60 } }); await button(page, "Pin it here").click(); };
  const near = () => page.evaluate(() => {
    const world = document.getElementById("board").classList.contains("wide"), map = window.MAPS[world ? "world" : "us"], box = document.querySelector("#board > svg").getBoundingClientRect();
    const lists = world ? ["PLACES_WORLD", "PLACES_WORLD_MORE"] : ["PLACES", "PLACES_MORE", "PLACES_CHRISTMAS"];
    const all = lists.flatMap((n) => (window[n] || "").trim().split("\n").filter(Boolean)).map((l) => l.split("|")).map((p) => [p[0], map.to(Number(p[2]), Number(p[3]))]);
    const things = [...document.querySelectorAll(".sea .boat, .sea .whale, .sea .compass")].map((g) => g.getBoundingClientRect());
    return all.filter(([, at]) => { const x = box.x + at[0] / map.size[0] * box.width, y = box.y + at[1] / map.size[1] * box.height; return things.some((r) => x > r.left && x < r.right && y > r.top && y < r.bottom); }).map(([name]) => name);
  });
  await step(page, "Nothing in the way on the map of the United States", async () => {
    await expect(page.locator(".sea > g")).toHaveCount(6);
    expect(await near()).toEqual([]);
  });
  await step(page, "A ring where the pin goes in, and a thread that runs to the place", async () => {
    await page.locator("#board").click({ position: { x: 60, y: 60 } });
    expect((await moved(page, "ring")).length).toBe(1);
    await button(page, "Pin it here").click();
    const long = () => page.locator(".thread").evaluate((t) => t.getTotalLength());
    const first = await long();
    await expect.poll(long).toBeGreaterThan(first + 5);
    await expect(page.locator(".pin.truth")).toBeVisible();
    await expect(page.locator(".ring")).toHaveCount(0);
  });
  await step(page, "Nor on the map of the world", async () => {
    await button(page, "Next place").click();
    for (let n = 0; n < 2; n++) { await pin(); await button(page, "Next place").click(); }
    await expect(page.locator("#board")).toHaveClass(/wide/);
    expect(await near()).toEqual([]);
  });
});

test("A found hidden picture is hung in a frame, and its colors spread from the last square @tablet", async ({ page }) => {
  await start(page, "2027-02-03");
  await page.goto("hidden-pictures.html");
  // Worked out from the numbers on the screen.
  const filled = await page.evaluate(() => {
    const read = (w) => [...document.querySelectorAll("#board ." + w)].map((c) => [...c.querySelectorAll("b")].map((b) => Number(b.textContent)).filter(Boolean));
    const nums = [...read("across"), ...read("down")], lines = [...Array(18).keys()].map((n) => [...Array(9).keys()].map((i) => n < 9 ? n * 9 + i : i * 9 + n - 9)), every = [...Array(512).keys()].map((n) => n.toString(2).padStart(9, "0"));
    const fits = nums.map((r) => every.filter((w) => (w.match(/1+/g) || []).map((x) => x.length).join() === r.join())), known = Array(81).fill("");
    for (let before; before !== known.join();) {
      before = known.join();
      lines.forEach((cells, l) => { const left = fits[l].filter((w) => cells.every((s, i) => !known[s] || known[s] === w[i])); cells.forEach((s, i) => { if (left.every((w) => w[i] === left[0][i])) known[s] = left[0][i]; }); });
    }
    return known.flatMap((v, i) => v === "1" ? [i] : []);
  });
  const frame = () => page.locator("#board").evaluate((b) => getComputedStyle(b, "::after").borderTopWidth);
  for (const i of filled) await page.locator("#board button").nth(i).click();
  await step(page, "Framed, and it swings a little", async () => {
    await expect(page.locator("#board")).toHaveClass(/won hung/);
    expect(await frame()).toBe("9px");
    expect(await page.locator("#board").evaluate((b) => getComputedStyle(b).animationName)).toBe("hang");
    const waits = await page.locator("#board button").evaluateAll((all) => all.map((b) => parseFloat(b.style.transitionDelay)));
    expect(waits[filled.at(-1)]).toBe(0);
    expect(Math.max(...waits)).toBeGreaterThan(300);
  });
  await step(page, "The frame stays inside the page, and off the note", async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.waitForTimeout(1800);
    const [last, note] = await Promise.all(["#board button:last-child", ".note-done"].map((at) => page.locator(at).boundingBox()));
    if (note.x < last.x + last.width && last.x < note.x + note.width) expect(note.y - last.y - last.height).toBeGreaterThan(9);
  });
  await step(page, "Coming back, it's hanging still", async () => {
    await page.reload();
    expect(await frame()).toBe("9px");
    expect(await page.locator("#board").evaluate((b) => getComputedStyle(b).animationName)).toBe("none");
  });
});

test("Planting in Flower Beds turns the earth, and a butterfly visits a finished garden @tablet", async ({ page }) => {
  await start(page, "2027-02-03");
  await page.goto("flower-beds.html");
  const plan = await page.locator("#garden button").evaluateAll((all) => {
    const beds = all.map((b) => Number(/bed-(\d)/.exec(b.className)[1])); let found = null;
    (function plant(r, cols) {
      if (found) return;
      if (r === 8) { found = cols.map((c, i) => i * 8 + c); return; }
      for (let c = 0; c < 8; c++) if (!cols.includes(c) && (!r || Math.abs(cols[r - 1] - c) > 1) && !cols.some((x, i) => beds[i * 8 + x] === beds[r * 8 + c])) plant(r + 1, [...cols, c]);
    })(0, []);
    return found;
  });
  const plant = async (i) => { for (let n = 0; n < 2; n++) await page.locator(`#garden [data-cell="${i}"]`).click(); };
  await step(page, "The same few crumbs of earth for any flower, right or not", async () => {
    await plant(plan[0]);
    expect((await moved(page, "earth")).length).toBe(7);
    await expect(page.locator(".earth")).toHaveCount(0);
    await expect(page.locator(".visitor")).toHaveCount(0);
  });
  await step(page, "The butterfly comes once it's all planted, and flies off again", async () => {
    for (const i of plan.slice(1)) await plant(i);
    await expect(page.locator(".visitor")).toHaveCount(1);
    await expect(page.locator("#garden")).toHaveClass(/grown/);
    await expect(page.locator(".visitor")).toHaveCount(0, { timeout: 10000 });
  });
  await step(page, "It doesn't come for a garden that was finished before, or with animations off", async () => {
    await page.reload();
    await expect(page.locator("#garden")).toHaveClass(/grown/);
    await expect(page.locator(".visitor")).toHaveCount(0);
    await put(page, { animations: false });
    await button(page, "New garden").click();
    await page.reload();
    await forget(page);
    await plant(await page.locator("#garden button").first().getAttribute("data-cell"));
    expect((await moved(page, "earth")).length).toBe(0);
  });
});

test("A patch that fits is stitched in, and a needle hems a finished quilt @tablet", async ({ page }) => {
  await start(page, "2027-02-03");
  await page.goto("quilt.html");
  await step(page, "Stitches go in round a patch that has just found its place", async () => {
    await button(page, "Hint").click();
    expect(await page.locator("#board .sewing").count()).toBeGreaterThan(0);
    await expect(page.locator(".hem")).toHaveCount(0);
  });
  await step(page, "The needle goes round once, and leaves its thread", async () => {
    while (await button(page, "Hint").isVisible()) await button(page, "Hint").click();
    await expect(page.locator(".hem > div")).toHaveCount(1);
    await expect(page.locator(".hem > div")).toHaveCount(0, { timeout: 8000 });
    await expect(page.locator(".hem")).toHaveCount(1);
  });
  await step(page, "Coming back, the hem is there without the needle", async () => {
    await page.reload();
    await expect(page.locator(".hem")).toHaveCount(1);
    await expect(page.locator(".hem > div")).toHaveCount(0);
  });
  await step(page, "A new quilt has none yet", async () => {
    await button(page, "New quilt").click();
    await expect(page.locator(".hem")).toHaveCount(0);
  });
});

test("Each word found opens a flower on the wreath, and its letters fly to the list @tablet", async ({ page }) => {
  await start(page, "2027-02-03");
  await page.goto("wreath.html");
  const six = (await page.locator(".letter").allTextContents()).sort().join("");
  const words = (await page.evaluate(() => window.WREATH)).trim().split("\n").map((l) => l.split("|")).find(([l]) => [...l].sort().join("") === six)[1].split(" ");
  const open = page.locator('.bud[opacity="1"]');
  const spell = async (word) => { await page.keyboard.type(word); await page.keyboard.press("Enter"); };
  await step(page, "One word, one flower", async () => {
    await expect(open).toHaveCount(0);
    await spell(words[0]);
    await expect(page.locator("b.flying")).toHaveCount(words[0].length);
    await expect(open).toHaveCount(1);
    await expect(page.locator("b.flying")).toHaveCount(0);
  });
  await step(page, "The same word again, or one that isn't there, opens nothing", async () => {
    await spell(words[0]);
    await spell(six[0] + six[1]);
    await expect(open).toHaveCount(1);
  });
  await step(page, "They're still open after coming back, and a finished wreath is full of them", async () => {
    await page.reload();
    await expect(open).toHaveCount(1);
    for (const word of words.slice(1)) await spell(word);
    await expect(open).toHaveCount(words.length);
    await expect(page.locator(".note-done")).toBeVisible();
  });
  await step(page, "Nothing flies with animations off", async () => {
    await put(page, { animations: false, wreath: null });
    await page.reload();
    await page.keyboard.type(words[0]);
    await page.keyboard.press("Enter");
    await expect(page.locator("b.flying")).toHaveCount(0);
  });
});

test("An ornament swings when it's hung, and everything found in Hide and Seek waves at the end @tablet", async ({ page }) => {
  await start(page, "2026-12-24");
  const turns = () => page.evaluate(() => document.querySelector("#board > button g").getAnimations().map((a) => a.effect.getKeyframes().some((k) => /rotate/.test(k.transform))));
  await step(page, "On the tree it swings from its top", async () => {
    await page.goto("decorate.html");
    await page.locator("#tray button").nth(1).click();
    expect(await turns()).toEqual([true]);
  });
  await step(page, "On a snowman it only lands", async () => {
    await page.clock.setFixedTime(new Date("2027-01-12T12:00:00-05:00"));
    await page.goto("decorate.html");
    await page.locator("#tray button").nth(1).click();
    expect(await turns()).toEqual([false]);
  });
  await step(page, "Hide and Seek waves from the last one found", async () => {
    await page.goto("seek.html");
    const hiding = page.locator("#board button"), many = await hiding.count();
    for (let i = 0; i < many; i++) {
      if (i === many - 1) await forget(page);
      await hiding.nth(i).dispatchEvent("click");
    }
    await expect(page.locator(".note-done")).toBeVisible();
    const waits = await page.evaluate(() => window.moved.map((m) => m.delay || 0));
    expect(waits.filter((w) => Math.round(w) === 480).length).toBeGreaterThan(0);
  });
});

test("A string that comes free in Untangle hums @tablet", async ({ page }) => {
  await start(page, "2027-02-03");
  await page.goto("untangle.html");
  const freed = async () => page.evaluate(() => [...document.querySelectorAll("#board line")].map((l) => [l.getAttribute("class") === "knot", l.getAnimations().some((a) => a.effect.getKeyframes().some((k) => k.strokeWidth === "8px"))]));
  let heard = 0;
  // Each knob is tried in the four corners until one lets a string go.
  for (let n = 0; n < 24 && !heard; n++) {
    const before = await freed(), board = await page.locator("#board").boundingBox(), knob = await page.locator(`[data-knob="${n % 11}"]`).boundingBox();
    await page.mouse.move(knob.x + knob.width / 2, knob.y + knob.height / 2);
    await page.mouse.down();
    await page.mouse.move(board.x + board.width * (n % 2 ? .1 : .9), board.y + board.height * (n % 4 < 2 ? .1 : .9), { steps: 4 });
    await page.mouse.up();
    const after = await freed();
    after.forEach(([knot, hums], i) => expect(hums, `string ${i}`).toBe(before[i][0] && !knot));
    heard = after.filter(([, hums]) => hums).length;
    await page.waitForTimeout(450);
  }
  expect(heard).toBeGreaterThan(0);
});

test("Cozy Mystery beside files saved before it had pictures", async ({ page }) => {
  await page.route("**/mystery-art.js", (route) => route.abort());
  await page.goto("mystery.html");
  while (await button(page, "Hint").isVisible()) await button(page, "Hint").click();
  await expect(page.locator(".note-done strong")).toContainText("It was");
  await expect(page.locator(".note-done svg")).toBeVisible();
});
