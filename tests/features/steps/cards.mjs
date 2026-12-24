import { Then, expect } from "./setup.mjs";
import { step, follow } from "../../helpers.mjs";
import { sheet, button, tile, settled, slide, middle } from "./tools.mjs";

const card = (page, number) => page.locator(`[data-card="${number}"]`);
const cardGame = (page, game) => page.evaluate((g) => JSON.parse(localStorage.getItem("cards-" + g)).state, game);
// After a move, cards nobody needs go home one by one, and touches wait until that's done.
const tidied = (page, game) => expect.poll(async () => page.evaluate(([g, s]) =>
window.CARD_RULES[g === "solitaire" ? "klondike" : g].tidy(s), [game, await cardGame(page, game)]), { intervals: [20] }).toBeNull();
const share = (page) => page.addInitScript(() => {
  navigator.share = (what) => { window.shared = what; return Promise.resolve(); };
});
const note = (page) => page.locator(".note-done");

Then("FreeCell opens in the app with all 52 cards", async ({ page }) => {
  await tile(page, "Cards and tiles").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play FreeCell" }));
  await expect(page.getByRole("heading", { name: "FreeCell" })).toBeVisible();
  await expect(page.locator(".card:visible")).toHaveCount(52);
  await settled(page);
});

Then("tapping a card moves it where it can go", async ({ page, kept }) => {
  kept.state = () => cardGame(page, "freecell");
  kept.solution = async () => page.evaluate((s) => window.CARD_RULES.freecell.solve(s, 40000), await kept.state());
  // Slides the card a move is about to where the move says.
  kept.play = async (move) => {
      const s = await kept.state(), { cell, col, at: row } = move.from;
      const from = await middle(card(page, cell !== undefined ? s.cells[cell] : s.cols[col][row]));
      const table = await page.locator("#table").boundingBox();
      const place = move.to.home ? 7 : move.to.cell ?? move.to.col;
      const to = { x: table.x + (place + .5) * table.width / 8, y: move.to.col === undefined ? table.y + 25 : table.y + 200 };
      const grab = { x: from.x, y: from.top + 9 }; // the part that shows when other cards lie on it
      await slide(page, grab, { x: grab.x + to.x - from.x, y: grab.y + to.y - from.y });
    };
  kept.before = await kept.state();
  await card(page, kept.before.cols[0].at(-1)).click();
  await expect.poll(kept.state).not.toEqual(kept.before);
});

Then("Undo takes the move back", async ({ page, kept }) => {
  await tidied(page, "freecell");
  await button(page, "Undo").click();
  await expect.poll(kept.state).toEqual(kept.before);
  await expect(button(page, "Undo")).toBeDisabled();
});

Then("the hint points at a card that can move", async ({ page }) => {
  await button(page, "Hint").click();
  await expect(page.locator(".card.nudge")).toHaveCount(1);
  await expect(page.locator("#say")).toHaveText(/^Move the .+ of .+\.$/);
});

Then("sliding a card moves it too", async ({ kept }) => {
  await kept.play((await kept.solution())[0]);
  await expect.poll(kept.state).not.toEqual(kept.before);
});

Then("FreeCell remembers the game next time", async ({ page, kept }) => {
  await tidied(page, "freecell");
  const left = await kept.state();
  await page.emulateMedia({ reducedMotion: "reduce" }); // no need to wait for the cards to glide from here on
  await page.reload();
  expect(await kept.state()).toEqual(left);
});

Then("FreeCell can be played all the way to a win", async ({ page, kept }) => {
  for (const move of await kept.solution()) {
    const now = JSON.stringify(await kept.state());
    await kept.play(move);
    await expect.poll(async () => JSON.stringify(await kept.state()), { intervals: [20] }).not.toBe(now);
    await tidied(page, "freecell");
  }
  await expect(page.locator("#say strong")).toHaveText("You won! Merry Christmas, Amy.");
});

Then("there is always another game of FreeCell", async ({ page, kept }) => {
  await button(page, "New game").click();
  expect((await kept.state()).homes.reduce((a, b) => a + b)).toBeLessThan(10);
  expect(await kept.solution(), "the new game can be won").toBeTruthy();
});

Then("a game of Solitaire is nearly over", async ({ page }) => {
  // Everything up to the tens is home. Two kings are on the table, and a third hides under the last one.
  // Jacks and queens are still in the pile.
  await page.addInitScript(() => localStorage.getItem("cards-solitaire") || localStorage.setItem("cards-solitaire", JSON.stringify({
      state: { homes: [10, 10, 10, 10], cols: [[48], [49], [50, 51], [], [], [], []], down: [0, 0, 1, 0, 0, 0, 0], waste: [47, 40, 43], stock: [44, 42, 46, 41, 45], day: 20816, moves: 90 },
      past: [{}], helped: 0 })));
});

Then("it waits while a card is still face down", async ({ page }) => {
  await page.waitForTimeout(600);
  expect((await cardGame(page, "solitaire")).homes).toEqual([10, 10, 10, 10]);
});

Then("once every card is face up, the rest go home one after another", async ({ page }) => {
  await card(page, 51).click();
  await expect(page.locator("#say strong")).toHaveText(/^You won!/);
  expect((await cardGame(page, "solitaire")).homes).toEqual([13, 13, 13, 13]);
});

Then("Solitaire opens in the app with all 52 cards", async ({ page }) => {
  await tile(page, "Cards and tiles").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Solitaire" }));
  await expect(page.getByRole("heading", { name: "Solitaire" })).toBeVisible();
  await expect(page.locator(".card:visible")).toHaveCount(52);
  await settled(page);
});

Then("tapping the pile turns over a card, and Undo puts it back", async ({ page, kept }) => {
  kept.state = () => cardGame(page, "solitaire");
  kept.count = (s) => s.stock.length + s.waste.length + s.cols.flat().length + s.homes.reduce((a, b) => a + b);
  kept.solution = async () => page.evaluate((s) => window.CARD_RULES.klondike.solve(s, 40000), await kept.state());
  kept.changed = (before) => expect.poll(kept.state, { intervals: [20] }).not.toEqual(before);
  kept.turn = async () => {
    const s = await kept.state();
    if (s.stock.length) await card(page, s.stock.at(-1)).click();
    else await button(page, "Go through the cards again").click();
    await kept.changed(s);
  };
  // Slides the card a move is about to where the move says, turning cards over until it shows.
  kept.play = async (move) => {
      const wanted = move.from.talon;
      while (wanted !== undefined && (await kept.state()).waste.at(-1) !== wanted) await kept.turn();
      const s = await kept.state(), from = await middle(card(page, wanted ?? s.cols[move.from.col][move.from.at]));
      const table = await page.locator("#table").boundingBox();
      const to = { x: table.x + ((move.to.home ? 6 : move.to.col) + .5) * table.width / 7, y: table.y + (move.to.home ? 30 : 160) };
      const grab = { x: from.x, y: from.top + 9 };
      await slide(page, grab, { x: grab.x + to.x - from.x, y: grab.y + to.y - from.y });
      await kept.changed(s);
    };
  await tidied(page, "solitaire");
  kept.start = await kept.state();
  await kept.turn();
  expect((await kept.state()).waste).toEqual([kept.start.stock.at(-1)]);
  await button(page, "Undo").click();
  expect(await kept.state()).toEqual(kept.start);
});

Then("the hint points the way", async ({ page }) => {
  await button(page, "Hint").click();
  await expect(page.locator(".nudge")).toHaveCount(1);
  await expect(page.locator("#say")).toHaveText(/^(Move the .+ of .+|Turn over the next card)\.$/);
});

Then("face-down cards stay a secret", async ({ page, kept }) => {
  const hidden = kept.start.cols.flatMap((col, c) => col.slice(0, kept.start.down[c]));
  expect(hidden.length).toBeGreaterThan(0);
  for (const c of hidden) {
    await expect(card(page, c)).toHaveAccessibleName("Face-down card");
    await expect(card(page, c)).toBeDisabled();
  }
});

Then("the pile can be gone through again and again", async ({ page, kept }) => {
  for (let i = kept.start.stock.length; i > 0; i--) await kept.turn();
  expect((await kept.state()).stock).toEqual([]);
  await button(page, "Hint").click();
  await expect(page.locator(".nudge")).toHaveCount(1);
  await kept.turn();
  expect((await kept.state()).stock).toEqual(kept.start.stock);
});

Then("Solitaire remembers the game next time", async ({ page, kept }) => {
  await kept.play((await kept.solution())[0]);
  await tidied(page, "solitaire");
  const left = await kept.state();
  await page.emulateMedia({ reducedMotion: "reduce" }); // no need to wait for the cards to glide from here on
  await page.reload();
  expect(await kept.state()).toEqual(left);
});

Then("Solitaire can be played all the way to a win", async ({ page, kept }) => {
  for (const move of await kept.solution()) {
    await kept.play(move);
    await tidied(page, "solitaire");
    const now = await kept.state();
    expect(kept.count(now)).toBe(52);
    if (!now.down.some(Boolean)) break; // every card is face up, so it plays the rest itself
  }
  await expect(page.locator("#say strong")).toHaveText("You won! Merry Christmas, Amy.");
});

Then("there is always another game of Solitaire", async ({ page, kept }) => {
  await button(page, "New game").click();
  expect((await kept.state()).stock.length).toBeGreaterThan(20);
  expect(await kept.solution(), "the new game can be won").toBeTruthy();
});

Then("in every card game, Undo and Hint are on the screen", async ({ page, kept }) => {
  kept.buttons = async () => { const box = await button(page, "Hint").boundingBox(); return box.y + box.height; };
  for (const [game, title] of [["solitaire", "Solitaire"], ["freecell", "FreeCell"], ["peaks", "Tri Peaks"]]) {
    await page.goto("cards.html?game=" + game);
    await settled(page);
    await step(page, `${title}: Undo and Hint are on the screen from the start`, async () => {
      expect(await kept.buttons()).toBeLessThanOrEqual(page.viewportSize().height);
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), "nothing to scroll").toBeLessThanOrEqual(0);
    });
    if (game === "peaks") continue;
    await step(page, `${title}: every card in a long column can still be read`, async () => {
      await page.evaluate((game) => { // a game with one long run of cards
        const run = [51, 46, 43, 38, 35, 30, 27, 22, 19, 14], rest = Array.from({ length: 52 }, (_, c) => c).filter((c) => !run.includes(c));
        const state = game === "freecell"
          ? { homes: [0, 0, 0, 0], cells: [-1, -1, -1, -1], cols: [run, ...Array.from({ length: 7 }, (_, i) => rest.filter((_, at) => at % 7 === i))] }
          : { homes: [0, 0, 0, 0], stock: rest.slice(7), waste: [], down: [0, 1, 0, 0, 0, 0, 0], cols: [run, rest.slice(0, 2), ...rest.slice(2, 7).map((c) => [c])] };
        const saved = JSON.stringify({ state, past: [state] });
        addEventListener("pagehide", () => localStorage.setItem("cards-" + game, saved));
      }, game);
      await page.reload();
      await settled(page);
      const tops = [];
      for (const c of [51, 46, 43, 38, 35, 30, 27, 22, 19, 14]) tops.push((await card(page, c).boundingBox()).y);
      const number = await card(page, 51).locator("b").evaluate((b) => b.getBoundingClientRect().height);
      for (let i = 1; i < tops.length; i++) expect(tops[i] - tops[i - 1]).toBeGreaterThan(number * .75);
    });
  }
});

Then("the Android tablet is a {} one", async ({ kept }, value) => {
  const [name, width, height] = [["small", 600, 960], ["medium", 800, 1280], ["large", 900, 1440]].find(([name, width, height]) => String(name) === value);
  Object.assign(kept, { name, width, height });
});

Then("every card game fits, held either way", async ({ page, kept }) => {
  for (const [game, title] of [["solitaire", "Solitaire"], ["freecell", "FreeCell"], ["peaks", "Tri Peaks"]]) {
    await page.setViewportSize({ width: kept.width, height: kept.height });
    await page.goto("cards.html?game=" + game);
    await settled(page);
    for (const way of ["upright", "on its side"]) {
      await step(page, `${title} fits the screen ${way}, and a touch works`, async () => {
        if (way === "on its side") await page.setViewportSize({ width: kept.height, height: kept.width });
        await page.waitForTimeout(400);
        if (game !== "peaks") await tidied(page, game);
        const over = await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight]);
        expect(Math.max(...over), "nothing to scroll").toBeLessThanOrEqual(0);
        const before = await cardGame(page, game);
        if (game === "freecell") { // slide a card into a free space
          const table = await page.locator("#table").boundingBox(), space = before.cells.indexOf(-1);
          await slide(page, await middle(card(page, before.cols[3].at(-1))), { x: table.x + (space + .5) * table.width / 8, y: table.y + 30 });
        } else {
          const spot = await middle(card(page, before.stock.at(-1)));
          await page.touchscreen.tap(spot.x, spot.y);
        }
        await expect.poll(() => cardGame(page, game)).not.toEqual(before);
      });
    }
  }
});

Then("it starts with three mountains and a card to match", async ({ page, kept }) => {
  kept.state = () => cardGame(page, "peaks");
  kept.solution = async () => page.evaluate((s) => window.CARD_RULES.peaks.solve(s, 200000), await kept.state());
  kept.play = async (s, move) => card(page, move === "draw" ? s.stock.at(-1) : s.peaks[move]).click();
  kept.start = await kept.state();
  await settled(page);
  await expect(page.getByRole("heading", { name: "Tri Peaks" })).toBeVisible();
  expect(kept.start.peaks.length).toBe(28);
  await expect(page.locator(".card:visible")).toHaveCount(52);
});

Then("a card that doesn’t match stays put, and says what to look for", async ({ page, kept }) => {
  const wrong = await page.evaluate((s) => s.peaks.findIndex((c, i) => window.CARD_RULES.peaks.open(s, i) && !window.CARD_RULES.peaks.can(s, i)), kept.start);
  await kept.play(kept.start, wrong);
  await expect(page.locator("#say")).toHaveText(/^Look for one higher or lower than/);
  expect(await kept.state()).toEqual(kept.start);
});

Then("a card can be turned over, and Undo turns it back", async ({ page, kept }) => {
  await kept.play(kept.start, "draw");
  expect((await kept.state()).stock.length).toBe(kept.start.stock.length - 1);
  await button(page, "Undo").click();
  expect(await kept.state()).toEqual(kept.start);
});

Then("the hint points at a card that matches", async ({ page }) => {
  await button(page, "Hint").click();
  await expect(page.locator(".card.nudge")).toHaveCount(1);
});

Then("Tri Peaks can be played all the way to a win", async ({ page, kept }) => {
  for (const move of await kept.solution()) await kept.play(await kept.state(), move);
  await expect(page.locator("#say strong")).toHaveText("You won! Merry Christmas, Amy.");
});

Then("a card game was left halfway before every day had its own", async ({ page, kept }) => {
  kept.old = await page.evaluate(() => { // a game saved by the app before every day had its own
    const start = window.CARD_RULES.peaks.newDeal(Math.random), next = window.CARD_RULES.peaks.draw(start);
    const saved = JSON.stringify({ state: next, past: [start] });
    addEventListener("pagehide", () => localStorage.setItem("cards-peaks", saved));
    return next;
  });
});

Then("it is still there after the update", async ({ page, kept }) => {
  expect((await cardGame(page, "peaks")).peaks).toEqual(kept.old.peaks);
  await expect(page.locator("#day")).toHaveText("An extra game");
});

Then("today's game is one tap away, and Undo brings the old one back", async ({ page, kept }) => {
  await button(page, "Today’s game").click();
  await expect(page.locator("#day")).toHaveText(/^Today’s game/);
  await expect(button(page, "New game")).toBeVisible();
  await button(page, "Undo").click();
  expect((await cardGame(page, "peaks")).peaks).toEqual(kept.old.peaks);
});

Then("the phone can share the result", async ({ page }) => {
  await share(page);
});

Then("the result counts the moves and hints", async ({ page, kept }) => {
  kept.win = async () => {
    const steps = await page.evaluate(() => window.CARD_RULES.peaks.solve(JSON.parse(localStorage.getItem("cards-peaks")).state, 200000));
    for (const move of steps) {
      const s = await cardGame(page, "peaks");
      await card(page, move === "draw" ? s.stock.at(-1) : s.peaks[move]).click();
    }
    return steps.length;
  };
  await button(page, "Hint").click();
  const moves = await kept.win();
  await button(page, "Share how it went").click();
  const { text } = await page.evaluate(() => window.shared);
  expect(text).toMatch(new RegExp(`^Tri Peaks, Dec 24\n⛰️⛰️⛰️\nWon in ${moves} moves, 1 hint\nhttps?://.+/cards\\.html\\?game=peaks$`));
});

Then("animations are off, so there's no confetti", async ({ page }) => {
  await expect(page.locator(".confetti")).toHaveCount(0);
});

Then("the note waits there until a new game is wanted", async ({ page }) => {
  await page.reload();
  await expect(note(page)).toBeVisible();
  await button(page, "New game").click();
  await expect(note(page)).toHaveCount(0);
  await expect(page.locator("#day")).toHaveText("An extra game");
});

Then("winning an extra one says so, and shares no date", async ({ page, kept }) => {
  await kept.win();
  await expect(note(page)).toContainText("That was an extra one.");
  await button(page, "Share how it went").click();
  expect((await page.evaluate(() => window.shared)).text).toMatch(/^Tri Peaks\n/);
});
