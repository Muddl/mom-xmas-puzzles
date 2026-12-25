// The small movements that make finishing something feel good: what sets them off, that they end, and that they're never in the way.
import { expect, Given, When, Then } from "./setup.mjs";

const DAY = Date.UTC(2027, 2, 3) / 864e5;
const button = (page, name) => page.getByRole("button", { name });
const put = (page, all) => page.evaluate((all) => { for (const k in all) localStorage.setItem(k, JSON.stringify(all[k])); }, all);

const moved = (page, name) => page.evaluate((name) => window.moved.filter((m) => m.name.split(" ").includes(name)), name);
const hints = async (page) => { while (await button(page, "Hint").isVisible()) await button(page, "Hint").click(); };
const forget = (page) => page.evaluate(() => { window.moved = []; });

// Since most of what moves is over in half a second.
Given("a note is kept of everything that moves", ({ page }) => page.addInitScript(() => {
  window.moved = [];
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (steps, how) { window.moved.push({ name: String(this.className?.baseVal ?? this.className ?? ""), delay: how.delay || 0 }); return animate.call(this, steps, how); };
}));

Then("every card game is dealt out in about a second", async ({ page }) => {
  for (const game of ["solitaire", "freecell", "peaks", "scorpion"]) {
    await page.goto(`cards.html?game=${game}`);
    expect((await moved(page, "card")).length).toBeGreaterThan(20);
    expect(Math.max(...(await moved(page, "card")).map((m) => m.delay))).toBeLessThan(600);
  }
});
Then("a touch in the middle of the deal still counts", async ({ page }) => {
  await page.goto("cards.html?game=solitaire");
  await page.locator(".card.down:not(:disabled)").last().dispatchEvent("pointerdown", { pointerId: 1, isPrimary: true });
  expect(await page.evaluate(() => document.getAnimations().filter((a) => !a.animationName && !a.transitionProperty && a.effect.target.className.includes("card")).length)).toBe(0);
});
Then("a real tap during the deal lands on the card that belongs under the finger", async ({ page }) => {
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
Then("a game already begun is just there", async ({ page }) => {
  await page.goto("cards.html?game=solitaire");
  await page.locator(".card.down:not(:disabled)").last().click();
  await page.reload();
  await expect(page.locator(".card:visible").first()).toBeVisible();
  expect((await moved(page, "card")).length).toBe(0);
});
Then("with animations off, so is a new one", async ({ page }) => {
  await put(page, { animations: false });
  await button(page, "New game").click();
  await page.reload();
  await forget(page);
  await button(page, "Today’s game").click();
  await button(page, "New game").click();
  expect(await moved(page, "card")).toEqual([]);
});

// One move from winning Solitaire.
const lastCard = { homes: [13, 13, 13, 12], cols: [[51], [], [], [], [], [], []], down: [0, 0, 0, 0, 0, 0, 0], waste: [], stock: [], moves: 90, day: DAY };
Given("they are back at a game of Solitaire they have just won", async ({ page }) => {
  await page.goto("cards.html?game=solitaire");
  await put(page, { "cards-solitaire": { state: lastCard, past: [lastCard], helped: 0, kept: null } });
  await page.reload();
  await expect(page.locator(".note-done")).toContainText("You won!");
});
Then("there are petals for the suit, and the four kings bow", async ({ page }) => {
  await expect.poll(async () => (await moved(page, "sparkle")).length).toBeGreaterThan(5);
  expect((await moved(page, "card")).length).toBeGreaterThanOrEqual(4);
});
Then("every card ends up square on its pile", ({ page }) => expect.poll(() => page.locator('[data-card="48"],[data-card="51"]').evaluateAll((all) => all.every((c) => getComputedStyle(c).transform === new DOMMatrix(c.style.transform).toString()))).toBe(true));
Then("coming back to it doesn't start it over", async ({ page }) => {
  await page.reload();
  await expect(page.locator(".note-done")).toBeVisible();
  await page.waitForTimeout(500);
  expect((await moved(page, "sparkle")).length + (await moved(page, "card")).length).toBe(0);
});

Then("finishing Word Quilt spreads out from the last patch", async ({ page }) => {
  await page.goto("quilt.html");
  for (let n = 0; n < 120 && await page.locator("#hint").isVisible(); n++) await page.locator("#hint").click();
  await expect(page.locator(".note-done")).toBeVisible();
  const waits = (await moved(page, "set")).map((m) => m.delay).slice(-21);
  expect(Math.min(...waits)).toBe(0);
  expect(Math.max(...waits)).toBeCloseTo(480, 0);
  expect(new Set(waits.map(Math.round)).size).toBeGreaterThan(5);
});
Then("finishing Picture Pairs spreads out from the last pair", async ({ page }) => {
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

const pair = (page) => page.evaluate(() => {
  const free = [...document.querySelectorAll("#table [data-cell]:not([hidden]):not(.held)")], name = (b) => b.getAttribute("aria-label").split(",")[0];
  for (const a of free) for (const b of free) if (a !== b && name(a) === name(b)) return [a.dataset.cell, b.dataset.cell];
});
const left = (page) => page.locator("#say").textContent().then((words) => parseInt(words, 10));
When("they match three pairs without waiting", async ({ page, kept }) => {
  kept.before = await left(page);
  for (let n = 0; n < 3; n++) for (const cell of await pair(page)) await page.locator(`#table [data-cell="${cell}"]`).click();
});
Then("all three pairs are gone", async ({ page, kept }) => {
  expect(await left(page)).toBe(kept.before - 3);
  await expect(page.locator(".leaving")).toHaveCount(0);
});

const light = (page) => page.locator("#board").evaluate((b) => getComputedStyle(b, "::after").animationName);
Then("no light passes over it yet", async ({ page }) => expect(await light(page)).toBe("none"));
When("they put in every piece", async ({ page }) => {
  for (let n = 0; n < 80 && await page.locator("#help").isVisible(); n++) await page.locator("#help").click();
  await expect(page.locator(".note-done")).toBeVisible();
});
Then("a light passes over it", async ({ page }) => expect(await light(page)).toBe("glint"));
Then("with animations off, no light does", async ({ page }) => {
  await put(page, { animations: false });
  await page.reload();
  await expect(page.locator(".note-done")).toBeVisible();
  expect(await light(page)).toBe("none");
});

Given("they have a full garden, in the dark look", async ({ page }) => {
  await page.goto("./");
  await put(page, { garden: Object.fromEntries(Array.from({ length: 24 }, (_, i) => [DAY - i, 3])), colors: "dark" });
  await page.reload();
});
const parts = { "the smoke": ".smoke circle", "the flowers": "#garden .row-0", "a butterfly": ".wings", "the stars": ".village > g > g", "the sun": ".everyday > g" };
const animations = (page) => page.evaluate((parts) => Object.values(parts).map((p) => getComputedStyle(document.querySelector(p)).animationName), parts);
Then("there is smoke, a breeze, wings, stars and the sun", async ({ page }) => expect(await animations(page)).toEqual(["puff", "breeze", "flap", "twinkle", "beam"]));
Then("nothing leans off the side of the page", async ({ page }) => {
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  for (let n = 0; n < 6; n++) {
    expect(await page.evaluate(() => { const hill = document.querySelector(".ground").getBoundingClientRect(); return [...document.querySelectorAll("#garden i")].every((i) => { const b = i.getBoundingClientRect(); return b.left >= hill.left - 1 && b.right <= hill.right + 1; }); })).toBe(true);
    await page.waitForTimeout(400);
  }
});
Then("one switch stops it all", async ({ page }) => {
  await put(page, { animations: false });
  await page.reload();
  expect(await animations(page)).toEqual(["none", "none", "none", "none", "none"]);
});

// A holiday's drawing under the rainbow
const drawing = (page) => page.evaluate(() => {
  const it = document.querySelector(".emblem g g"), under = it.getBoundingClientRect(), arch = document.querySelector(".arch").getBoundingClientRect();
  return { moving: document.getAnimations().filter((a) => it.contains(a.effect.target)).length, inside: under.left > arch.left && under.right < arch.right && under.top > arch.top && under.bottom <= arch.bottom + 1 };
});
Then("the drawing moves a little on every holiday, and stays under the rainbow", async ({ page }) => {
  for (const day of ["01-18", "02-14", "02-15", "03-17", "03-28", "05-09", "05-31", "06-19", "06-20", "07-04", "09-06", "10-31", "11-11", "11-25"]) {
    await page.clock.setFixedTime(new Date(`2027-${day}T10:00:00-05:00`));
    await page.goto("./");
    const { moving, inside } = await drawing(page);
    expect(moving, `something moves on ${day}`).toBeGreaterThan(0);
    expect(inside, `it stays under the rainbow on ${day}`).toBe(true);
  }
});
Then("with animations off, the holiday's drawing is still", async ({ page }) => {
  await put(page, { animations: false });
  await page.reload();
  expect((await drawing(page)).moving).toBe(0);
});

// The things from the shop
Given("the cat, the snowy owl, the barbecue and the rocket are out in the garden", async ({ page }) => {
  await page.goto("./");
  await put(page, { shop: { own: { cat: 15, snowyowl: 12, barbecue: 10, rocket: 10 }, use: ["cat", "snowyowl", "barbecue", "rocket"] } });
  await page.reload();
});
Then("each of them has something that moves", async ({ page }) => expect(await page.locator(".meadow .ornament").evaluateAll((all) => all.map((one) => [...one.querySelectorAll("g[class]")].map((g) => getComputedStyle(g).animationName).join()).sort())).toEqual(["blinking", "breathe", "hover", "twinkle"]));

// The home page rests when nobody is touching it
const busy = (page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").map((a) => a.animationName));
Then("nothing out of sight is moving", async ({ page }) => {
  await page.evaluate(() => scrollTo(0, 0));
  await expect.poll(() => busy(page)).toContain("beam");
  await expect.poll(() => busy(page)).not.toContain("puff");
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect.poll(() => busy(page)).toContain("puff");
  await expect.poll(() => busy(page)).not.toContain("beam");
});
When("twenty seconds go by without a touch", ({ page }) => page.clock.runFor(21000));
Then("everything finishes what it was doing and rests", ({ page }) => expect.poll(async () => (await busy(page)).filter((name) => name !== "fall"), { timeout: 30000 }).toEqual([]));
Then("it all starts again when they touch the page", async ({ page }) => {
  await page.locator(".village").dispatchEvent("pointerdown");
  await expect.poll(() => busy(page)).toEqual(expect.arrayContaining(["puff", "breeze"]));
});

// The neighbors in Cozy Mystery have faces
Then("every neighbor, place and thing has its picture, in any mystery", async ({ page }) => {
  for (let n = 0; n < 12; n++) {
    await expect(page.locator("#board .who svg")).toHaveCount(4);
    await expect(page.locator("#board .item svg")).toHaveCount(8);
    await button(page, "New mystery").or(button(page, "Today’s mystery")).click();
  }
  await page.evaluate(() => localStorage.removeItem("mystery"));
  await page.reload();
});
Then("the crosses that a check fills in come one after another", async ({ page }) => {
  await page.locator("#board button").nth(0).click();
  await page.locator("#board button").nth(0).click();
  const marks = await page.evaluate(() => document.getAnimations().filter((a) => a.effect.target.matches?.("#board .no svg")).map((a) => a.effect.getTiming().delay));
  expect(marks.length).toBe(6);
  expect(new Set(marks).size).toBeGreaterThan(1);
});
Then("a line is drawn through a clue they cross off", async ({ page }) => {
  const line = page.locator("#clues button span span").first();
  await expect(line).toHaveCSS("background-size", "0px 1.5px");
  await page.locator("#clues button").first().click();
  await expect(line).toHaveCSS("background-size", "100% 1.5px");
});
Then("whoever did it is on the finished note, with the same face as in the grid", async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem("mystery")); // that ✓ may not have been right
  await page.reload();
  await hints(page);
  const face = (at) => page.locator(at).evaluate((n) => n.innerHTML);
  expect(await face(".note-done svg.culprit")).toBe(await face("#board .who.did svg"));
});

// Cozy Mystery beside files saved before it had pictures
Given("the drawings for Cozy Mystery don't arrive", ({ page }) => page.route("**/mystery-art.js", (route) => route.abort()));
Then("it can still be finished, and says who it was", async ({ page }) => {
  await hints(page);
  await expect(page.locator(".note-done strong")).toContainText("It was");
  await expect(page.locator(".note-done svg")).toBeVisible();
});

// The seal on a Secret Saying breaks once it's solved
{
  const seal = (page, half) => page.locator("#board").evaluate((b, h) => { const s = getComputedStyle(b, h); return [s.opacity, s.animationName]; }, half);
  Then("it is sealed, and says nothing of what it means", async ({ page }) => {
    expect(await seal(page, "::before")).toEqual(["1", "none"]);
    await expect(page.locator("#meaning")).toBeHidden();
  });
  When("hints solve the saying", async ({ page }) => {
    await hints(page);
  });
  Then("the two halves of the seal fall away", async ({ page }) => {
    expect((await seal(page, "::before"))[1]).toBe("break-left");
    expect((await seal(page, "::after"))[1]).toBe("break-right");
    await expect(page.locator("#meaning")).toBeVisible();
  });
  Then("what it means hangs from the bottom of the saying", async ({ page }) => {
    const [saying, meaning] = await Promise.all(["#board", "#meaning"].map((at) => page.locator(at).boundingBox()));
    expect(Math.abs(meaning.y - saying.y - saying.height)).toBeLessThan(2);
  });
  Then("coming back to the saying, it's open already", async ({ page }) => {
    await page.reload();
    expect(await seal(page, "::before")).toEqual(["0", "none"]);
  });
}

// Filling a row, a box or all of a number in Sudoku shows it
{
  const washed = (page) => page.evaluate(() => document.getAnimations().filter((a) => a.effect.target.matches?.("#board button") && a.effect.getKeyframes().some((k) => k.backgroundColor) && !a.transitionProperty).length);
  const enter = async (page, kept, i) => {
    if (await page.locator("#board button").nth(i).textContent()) return false;
    await page.locator("#board button").nth(i).click();
    await page.locator("#keys button").nth(kept.answer[i] - 1).click();
    return true;
  };
  When("they work out every number of the Sudoku", async ({ page, kept }) => {
    kept.answer = await page.locator("#board button").evaluateAll((all) => {
      const cells = all.map((b) => Number(b.textContent) || 0), fits = (i, n) => cells.every((v, j) => v !== n || i === j || (i % 9 !== j % 9 && Math.floor(i / 9) !== Math.floor(j / 9) && (Math.floor(i / 27) !== Math.floor(j / 27) || Math.floor(i % 9 / 3) !== Math.floor(j % 9 / 3))));
      const fill = () => { const i = cells.indexOf(0); if (i < 0) return true; for (let n = 1; n <= 9; n++) if (fits(i, n)) { cells[i] = n; if (fill()) return true; cells[i] = 0; } return false; };
      fill();
      return cells;
    });
  });
  Then("color washes over a row they have just filled", async ({ page, kept }) => {
    let seen = 0;
    for (let i = 0; i < 9; i++) if (await enter(page, kept, i)) seen = await washed(page);
    expect(seen).toBeGreaterThanOrEqual(9);
  });
  Then("the key of a number that's all in steps back with a check", async ({ page, kept }) => {
    for (let i = 0; i < 81; i++) if (kept.answer[i] === kept.answer[0]) await enter(page, kept, i);
    await expect(page.locator("#keys button").nth(kept.answer[0] - 1)).toHaveClass(/used/);
  });
  Then("a finished Sudoku is a patchwork", async ({ page, kept }) => {
    for (let i = 0; i < 81; i++) await enter(page, kept, i);
    await expect(page.locator(".note-done")).toBeVisible();
    await expect(page.locator("#board")).toHaveClass(/solved/);
    await expect.poll(() => page.locator("#board button").evaluateAll((all) => new Set([0, 3].map((i) => getComputedStyle(all[i]).backgroundColor)).size)).toBe(2);
  });
}

// Trivia's owl, its stars, and its pile of cards
{
  const answer = async (page, isRight) => {
    const lines = await page.evaluate(() => (window.TRIVIA + window.TRIVIA_MORE).trim().split("\n").map((l) => l.split("|")));
    const question = await page.locator("#question").textContent(), right = lines.find(([q]) => q === question)[1];
    const all = await page.locator("#answers button").allTextContents();
    await page.locator("#answers button").nth(all.findIndex((o) => (o === right) === isRight)).click();
  };
  Then("for a right answer, a star flies up to the row and the owl hops", async ({ page }) => {
    await answer(page, true);
    await expect(page.locator(".owl")).toHaveClass(/yes/);
    expect((await moved(page, "flying-star")).length).toBe(1);
    await expect(page.locator(".flying-star")).toHaveCount(0);
    await expect(page.locator("#stars .hit")).toHaveCount(1);
  });
  Then("the answered card slides off, and nothing of it is left behind", async ({ page }) => {
    await button(page, "Next question").click();
    await expect(page.locator(".owl").first()).not.toHaveClass(/yes/);
    await expect(page.locator(".leaving")).toHaveCount(0);
    await expect(page.locator("#answers button")).toHaveCount(4);
  });
  Then("at a wrong answer, the owl only tilts its head", async ({ page }) => {
    await forget(page);
    await answer(page, false);
    await expect(page.locator(".owl")).toHaveClass(/hmm/);
    expect((await moved(page, "flying-star")).length).toBe(0);
  });
  Then("the pile of cards is gone by the last question", async ({ page }) => {
    for (let n = 2; n < 7; n++) { await page.locator("#on").click(); await answer(page, true); }
    await expect(page.locator("#board")).toHaveAttribute("data-left", "0");
    await page.locator("#on").click();
    await expect(page.locator(".note-done")).toBeVisible();
  });
  Then("with animations off, no star flies", async ({ page }) => {
    await put(page, { animations: false });
    await page.reload();
    await button(page, "New questions").click();
    await answer(page, true);
    await expect(page.locator(".flying-star")).toHaveCount(0);
    await page.locator("#on").click();
    await expect(page.locator(".leaving")).toHaveCount(0);
  });
}

// The empty squares of a solved Little Crossword come into flower
{
  const buds = (page) => page.locator("#grid i svg").evaluateAll((all) => all.map((s) => [getComputedStyle(s).opacity, getComputedStyle(s).animationName, s.style.animationDelay]));
  Then("the empty squares have only faint buds", async ({ page }) => {
    expect((await buds(page)).length).toBeGreaterThan(3);
    expect((await buds(page)).every(([opacity]) => opacity === "0.3")).toBe(true);
    await expect(page.locator("#grid")).not.toHaveClass(/solved/);
  });
  Then("a new clue drops in", async ({ page }) => {
    await forget(page);
    await page.locator("#on").click();
    expect((await page.evaluate(() => window.moved.length))).toBe(1);
  });
  When("hints solve the crossword", async ({ page }) => {
    await hints(page);
  });
  Then("the buds open one after another", async ({ page }) => {
    const open = await buds(page);
    expect(open.every(([, name]) => name === "bloom")).toBe(true);
    expect(new Set(open.map(([, , delay]) => delay)).size).toBeGreaterThan(1);
  });
  Then("coming back to the crossword, they're simply in flower", async ({ page }) => {
    await page.reload();
    expect((await buds(page)).every(([opacity, name]) => opacity === "1" && name === "none")).toBe(true);
  });
}

// Words found in the word search have ribbons of their own
{
  const middle = (page, i) => page.locator("#letters button").nth(i).evaluate((b) => { const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  const draw = async (page, from, to) => { await page.mouse.move(...await middle(page, from)); await page.mouse.down(); await page.mouse.move(...await middle(page, to), { steps: 6 }); };
  When("they spot every word in the grid", async ({ page, kept }) => {
    const words = kept.words = await page.locator("#words li").allTextContents();
    kept.places = await page.evaluate((words) => {
      const letters = [...document.querySelectorAll("#letters button")].map((b) => b.textContent), found = {};
      for (let i = 0; i < 64; i++) for (const [r, c] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) for (const word of words) {
        const cells = [...word].map((_, n) => [Math.floor(i / 8) + r * n, i % 8 + c * n]);
        if (cells.every(([y, x], n) => y >= 0 && x >= 0 && y < 8 && x < 8 && letters[y * 8 + x] === word[n])) found[word] = [i, cells.at(-1)[0] * 8 + cells.at(-1)[1]];
      }
      return found;
    }, words);
  });
  Then("the letters stand up under a finger, and a line that's no word fades away", async ({ page }) => {
    await draw(page, 0, 2);
    await expect(page.locator("#letters .lit")).toHaveCount(3);
    await page.mouse.up();
    await expect(page.locator("#letters .lit")).toHaveCount(0);
    await expect(page.locator("#letters line")).toHaveCount(0);
  });
  Then("each word they find has its own color, on the letters and in the list", async ({ page, kept }) => {
    for (const word of kept.words) { await draw(page, ...kept.places[word]); await page.mouse.up(); }
    const color = (all) => all.map((n) => { const s = getComputedStyle(n); return n.tagName === "LI" ? s.textDecorationColor : s.stroke; }).sort();
    const list = await page.locator("#words .got").evaluateAll(color);
    expect(list).toHaveLength(kept.words.length);
    expect(await page.locator("#letters .found").evaluateAll(color)).toEqual(list);
    expect(new Set(list).size).toBe(kept.words.length);
  });
  Then("once all the words are found, the letters left over step back", async ({ page }) => {
    await expect(page.locator(".note-done")).toBeVisible();
    expect(await page.locator("#letters .spare").count()).toBeGreaterThan(5);
  });
}

// The sea in Pin the Place has a little life, away from every place
{
  const pin = async (page) => { await page.locator("#board").click({ position: { x: 60, y: 60 } }); await button(page, "Pin it here").click(); };
  const near = (page) => page.evaluate(() => {
    const world = document.getElementById("board").classList.contains("wide"), map = window.MAPS[world ? "world" : "us"], box = document.querySelector("#board > svg").getBoundingClientRect();
    const lists = world ? ["PLACES_WORLD", "PLACES_WORLD_MORE"] : ["PLACES", "PLACES_MORE", "PLACES_CHRISTMAS"];
    const all = lists.flatMap((n) => (window[n] || "").trim().split("\n").filter(Boolean)).map((l) => l.split("|")).map((p) => [p[0], map.to(Number(p[2]), Number(p[3]))]);
    const things = [...document.querySelectorAll(".sea .boat, .sea .whale, .sea .compass")].map((g) => g.getBoundingClientRect());
    return all.filter(([, at]) => { const x = box.x + at[0] / map.size[0] * box.width, y = box.y + at[1] / map.size[1] * box.height; return things.some((r) => x > r.left && x < r.right && y > r.top && y < r.bottom); }).map(([name]) => name);
  });
  Then("no boat or whale is in the way on the map of the United States", async ({ page }) => {
    await expect(page.locator(".sea > g")).toHaveCount(6);
    expect(await near(page)).toEqual([]);
  });
  Then("a ring opens where a pin goes in, and a thread runs to the place", async ({ page }) => {
    await page.locator("#board").click({ position: { x: 60, y: 60 } });
    expect((await moved(page, "ring")).length).toBe(1);
    await button(page, "Pin it here").click();
    const long = () => page.locator(".thread").evaluate((t) => t.getTotalLength());
    const first = await long();
    await expect.poll(long).toBeGreaterThan(first + 5);
    await expect(page.locator(".pin.truth")).toBeVisible();
    await expect(page.locator(".ring")).toHaveCount(0);
  });
  Then("no boat or whale is in the way on the map of the world", async ({ page }) => {
    await button(page, "Next place").click();
    for (let n = 0; n < 2; n++) { await pin(page); await button(page, "Next place").click(); }
    await expect(page.locator("#board")).toHaveClass(/wide/);
    expect(await near(page)).toEqual([]);
  });
}

// A found hidden picture is hung in a frame
{
  const frame = (page) => page.locator("#board").evaluate((b) => getComputedStyle(b, "::after").borderTopWidth);
  When("they fill in every square of the picture", async ({ page, kept }) => {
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
    for (const i of filled) await page.locator("#board button").nth(i).click();
    kept.last = filled.at(-1);
  });
  Then("it's in a frame that swings a little, and its colors spread from the last square", async ({ page, kept }) => {
    await expect(page.locator("#board")).toHaveClass(/won hung/);
    expect(await frame(page)).toBe("9px");
    expect(await page.locator("#board").evaluate((b) => getComputedStyle(b).animationName)).toBe("hang");
    const waits = await page.locator("#board button").evaluateAll((all) => all.map((b) => parseFloat(b.style.transitionDelay)));
    expect(waits[kept.last]).toBe(0);
    expect(Math.max(...waits)).toBeGreaterThan(300);
  });
  Then("the frame stays inside the page, and off the note", async ({ page }) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.waitForTimeout(1800);
    const [last, note] = await Promise.all(["#board button:last-child", ".note-done"].map((at) => page.locator(at).boundingBox()));
    if (note.x < last.x + last.width && last.x < note.x + note.width) expect(note.y - last.y - last.height).toBeGreaterThan(9);
  });
  Then("coming back to the picture, it hangs still", async ({ page }) => {
    await page.reload();
    expect(await frame(page)).toBe("9px");
    expect(await page.locator("#board").evaluate((b) => getComputedStyle(b).animationName)).toBe("none");
  });
}

// Planting in Flower Beds turns the earth, and a butterfly visits a finished garden
{
  const plant = async (page, i) => { for (let n = 0; n < 2; n++) await page.locator(`#garden [data-cell="${i}"]`).click(); };
  When("they work out where every flower goes", async ({ page, kept }) => {
    kept.plan = await page.locator("#garden button").evaluateAll((all) => {
      const beds = all.map((b) => Number(/bed-(\d)/.exec(b.className)[1])); let found = null;
      (function plant(r, cols) {
        if (found) return;
        if (r === 8) { found = cols.map((c, i) => i * 8 + c); return; }
        for (let c = 0; c < 8; c++) if (!cols.includes(c) && (!r || Math.abs(cols[r - 1] - c) > 1) && !cols.some((x, i) => beds[i * 8 + x] === beds[r * 8 + c])) plant(r + 1, [...cols, c]);
      })(0, []);
      return found;
    });
  });
  Then("a few crumbs of earth hop up where they plant one", async ({ page, kept }) => {
    await plant(page, kept.plan[0]);
    expect((await moved(page, "earth")).length).toBe(7);
    await expect(page.locator(".earth")).toHaveCount(0);
    await expect(page.locator(".visitor")).toHaveCount(0);
  });
  Then("a butterfly comes once it's all planted, and flies off again", async ({ page, kept }) => {
    for (const i of kept.plan.slice(1)) await plant(page, i);
    await expect(page.locator(".visitor")).toHaveCount(1);
    await expect(page.locator("#garden")).toHaveClass(/grown/);
    await expect(page.locator(".visitor")).toHaveCount(0, { timeout: 10000 });
  });
  Then("no butterfly comes to a garden finished before, or with animations off", async ({ page }) => {
    await page.reload();
    await expect(page.locator("#garden")).toHaveClass(/grown/);
    await expect(page.locator(".visitor")).toHaveCount(0);
    await put(page, { animations: false });
    await button(page, "New garden").click();
    await page.reload();
    await forget(page);
    await plant(page, await page.locator("#garden button").first().getAttribute("data-cell"));
    expect((await moved(page, "earth")).length).toBe(0);
  });
}

// A patch that fits is stitched in, and a needle hems a finished quilt
Then("stitches go in round a patch that has just found its place", async ({ page }) => {
  await button(page, "Hint").click();
  expect(await page.locator("#board .sewing").count()).toBeGreaterThan(0);
  await expect(page.locator(".hem")).toHaveCount(0);
});
Then("a needle goes once round the finished quilt, and leaves its thread", async ({ page }) => {
  await hints(page);
  await expect(page.locator(".hem > div")).toHaveCount(1);
  await expect(page.locator(".hem > div")).toHaveCount(0, { timeout: 8000 });
  await expect(page.locator(".hem")).toHaveCount(1);
});
Then("coming back to the quilt, the hem is there without the needle", async ({ page }) => {
  await page.reload();
  await expect(page.locator(".hem")).toHaveCount(1);
  await expect(page.locator(".hem > div")).toHaveCount(0);
});
Then("a new quilt has no hem yet", async ({ page }) => {
  await button(page, "New quilt").click();
  await expect(page.locator(".hem")).toHaveCount(0);
});

// Each word found opens a flower on the wreath, and its letters fly to the list
{
  const open = (page) => page.locator('.bud[opacity="1"]');
  const spell = async (page, word) => { await page.keyboard.type(word); await page.keyboard.press("Enter"); };
  When("they work out every word in the wreath", async ({ page, kept }) => {
    kept.six = (await page.locator(".letter").allTextContents()).sort().join("");
    kept.words = (await page.evaluate(() => window.WREATH)).trim().split("\n").map((l) => l.split("|")).find(([l]) => [...l].sort().join("") === kept.six)[1].split(" ");
  });
  Then("the first word opens one flower", async ({ page, kept }) => {
    await expect(open(page)).toHaveCount(0);
    await spell(page, kept.words[0]);
    await expect(page.locator("b.flying")).toHaveCount(kept.words[0].length);
    await expect(open(page)).toHaveCount(1);
    await expect(page.locator("b.flying")).toHaveCount(0);
  });
  Then("the same word again, or one that's too short, opens nothing", async ({ page, kept }) => {
    await spell(page, kept.words[0]);
    await spell(page, kept.six[0] + kept.six[1]);
    await expect(open(page)).toHaveCount(1);
  });
  Then("the flower is still open after coming back, and a finished wreath is full of them", async ({ page, kept }) => {
    await page.reload();
    await expect(open(page)).toHaveCount(1);
    for (const word of kept.words.slice(1)) await spell(page, word);
    await expect(open(page)).toHaveCount(kept.words.length);
    await expect(page.locator(".note-done")).toBeVisible();
  });
  Then("with animations off, no letters fly", async ({ page, kept }) => {
    await put(page, { animations: false, wreath: null });
    await page.reload();
    await page.keyboard.type(kept.words[0]);
    await page.keyboard.press("Enter");
    await expect(page.locator("b.flying")).toHaveCount(0);
  });
}

// An ornament swings when it's hung
{
  const turns = (page) => page.evaluate(() => document.querySelector("#board > button g").getAnimations().map((a) => a.effect.getKeyframes().some((k) => /rotate/.test(k.transform))));
  Then("on the tree, an ornament swings from its top", async ({ page }) => {
    await page.goto("decorate.html");
    await page.locator("#tray button").nth(1).click();
    expect(await turns(page)).toEqual([true]);
  });
  Then("on a snowman in January, a button only lands", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2027-01-12T12:00:00-05:00"));
    await page.goto("decorate.html");
    await page.locator("#tray button").nth(1).click();
    expect(await turns(page)).toEqual([false]);
  });
}

// Everything found in Hide and Seek waves at the end
Then("finding the last thing sets them all waving, from that one outward", async ({ page }) => {
  const hiding = page.locator("#board button"), many = await hiding.count();
  for (let i = 0; i < many; i++) {
    if (i === many - 1) await forget(page);
    await hiding.nth(i).dispatchEvent("click");
  }
  await expect(page.locator(".note-done")).toBeVisible();
  const waits = await page.evaluate(() => window.moved.map((m) => m.delay || 0));
  expect(waits.filter((w) => Math.round(w) === 480).length).toBeGreaterThan(0);
});

// A string that comes free in Untangle hums
Then("a string hums when it comes free, and no other string does", async ({ page }) => {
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
