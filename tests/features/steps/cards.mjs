import { Then, expect } from "./setup.mjs";
import { step, follow } from "../../helpers.mjs";
import { sheet, button, names, tile, settled, slide, middle } from "./tools.mjs";

const card = (page, number) => page.locator(`[data-card="${number}"]`);
const cardGame = (page, game) => page.evaluate((g) => JSON.parse(localStorage.getItem("cards-" + g)).state, game);
// After a move, cards nobody needs go home one by one, and touches wait until that's done.
const tidied = (page, game) => expect.poll(async () => page.evaluate(([g, s]) =>
window.CARD_RULES[g.startsWith("solitaire") ? "klondike" : g].tidy(s), [game, await cardGame(page, game)]), { intervals: [20] }).toBeNull();
const share = (page) => page.addInitScript(() => {
  navigator.share = (what) => { window.shared = what; return Promise.resolve(); };
});
const note = (page) => page.locator(".note-done");

Then("FreeCell opens in the app with all 52 cards", async ({ page }) => {
  await tile(page, "Cards").click();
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

Then("today's Solitaire turns {}", async ({ kept }, value) => {
  const three = [false, true].find((three) => (three ? "three" : "one") === value);
  Object.assign(kept, { three });
});

Then("a game of Solitaire is nearly over", async ({ kept }) => {
  kept.game = kept.three ? "solitaire-three" : "solitaire";
});

Then("it waits while a card is still face down", async ({ page, kept }) => {
  // Everything up to the tens is home. Two kings are on the table, and a third hides under the last one.
  // Jacks and queens are still in the pile.
  await page.addInitScript(([key, more]) => localStorage.getItem("cards-" + key) || localStorage.setItem("cards-" + key, JSON.stringify({
      state: { ...more, homes: [10, 10, 10, 10], cols: [[48], [49], [50, 51], [], [], [], []], down: [0, 0, 1, 0, 0, 0, 0], waste: [47, 40, 43], stock: [44, 42, 46, 41, 45], day: 20816, moves: 90 },
      past: [{}], helped: 0 })), [kept.game, kept.three ? { three: kept.three } : {}]);
  await page.goto("cards.html?game=solitaire" + (kept.three ? "&turn=3" : ""));
  await page.waitForTimeout(600);
  expect((await cardGame(page, kept.game)).homes).toEqual([10, 10, 10, 10]);
});

Then("once every card is face up, the rest go home one after another", async ({ page, kept }) => {
  await card(page, 51).click();
  await expect(page.locator("#say strong")).toHaveText(/^You won!/);
  expect((await cardGame(page, kept.game)).homes).toEqual([13, 13, 13, 13]);
});

Then("Solitaire opens in the app with all 52 cards", async ({ page }) => {
  await tile(page, "Cards").click();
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

Then("Solitaire turns one card at a time until someone chooses three", async ({ page, kept }) => {
  kept.state = () => cardGame(page, "solitaire-three");
  await page.goto("cards.html?game=solitaire");
  await expect(page.getByRole("link", { name: "Turn one card" })).toHaveAttribute("aria-current", "page");
  await tidied(page, "solitaire");
  kept.one = await cardGame(page, "solitaire");
  await card(page, kept.one.stock.at(-1)).click();
  await expect.poll(async () => (await cardGame(page, "solitaire")).waste.length).toBe(1);
  kept.one = await cardGame(page, "solitaire");
  await follow(page, page.getByRole("link", { name: "Turn three" }));
  await expect(page.getByRole("link", { name: "Turn three" })).toHaveAttribute("aria-current", "page");
  await settled(page);
  await tidied(page, "solitaire-three");
});

Then("three cards turn over, side by side, and only the top one can be played", async ({ page, kept }) => {
  kept.start = await kept.state();
  kept.solve = async () => page.evaluate((s) => window.CARD_RULES.klondike.solve(s, 40000), await kept.state());
  kept.turn = async () => {
    const s = await kept.state();
    if (s.stock.length) await card(page, s.stock.at(-1)).click();
    else await button(page, "Go through the cards again").click();
    await expect.poll(kept.state, { intervals: [20] }).not.toEqual(s);
  };
  await kept.turn();
  const { waste } = await kept.state();
  expect(waste).toEqual(kept.start.stock.slice(-3).reverse());
  await settled(page);
  const across = [];
  for (const c of waste) across.push((await card(page, c).boundingBox()).x);
  expect(across[1]).toBeGreaterThan(across[0] + 8);
  expect(across[2]).toBeGreaterThan(across[1] + 8);
  await expect(card(page, waste[0])).toBeDisabled();
  await expect(card(page, waste[1])).toBeDisabled();
  await expect(card(page, waste[2])).toBeEnabled();
  await button(page, "Undo").click();
  expect(await kept.state()).toEqual(kept.start);
});

Then("going round the pile again gives the same threes", async ({ kept }) => {
  for (let i = 0; i < Math.ceil(kept.start.stock.length / 3); i++) await kept.turn();
  expect((await kept.state()).stock).toEqual([]);
  await kept.turn();
  expect((await kept.state()).stock).toEqual(kept.start.stock);
});

Then("the game that turns one card is just as it was left", async ({ page, kept }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await follow(page, page.getByRole("link", { name: "Turn one card" }));
  expect(await cardGame(page, "solitaire")).toEqual(kept.one);
  await follow(page, page.getByRole("link", { name: "Turn three" }));
  expect((await kept.state()).stock).toEqual(kept.start.stock);
});

Then("following the hints wins the game", async ({ page, kept }) => {
  expect(await kept.solve(), "today's can be won").toBeTruthy();
  for (let i = 0; i < 400; i++) {
    const s = await kept.state();
    if (s.homes.every((h) => h === 13)) break;
    await button(page, "Hint").click();
    const words = await page.locator("#say").textContent();
    if (/^Turn over the next three|^Tap the circle/.test(words)) { await kept.turn(); continue; }
    const found = /^Move the (\w+) of (\w+) (home|to|onto)/.exec(words);
    expect(found, words).toBeTruthy();
    const at = ["ace", "2", "3", "4", "5", "6", "7", "8", "9", "10", "jack", "queen", "king"].indexOf(found[1]) * 4 + ["clubs", "diamonds", "hearts", "spades"].indexOf(found[2]);
    const table = await page.locator("#table").boundingBox(), from = await middle(card(page, at));
    const m = (await page.evaluate(([s, card]) => { // where that card can go, the way the hint says
      const K = window.CARD_RULES.klondike, c = s.cols.findIndex((col) => col.includes(card));
      const place = c < 0 ? { talon: card } : { col: c, at: s.cols[c].indexOf(card) };
      return { home: K.can(s, place, { home: true }), cols: s.cols.map((col, i) => K.can(s, place, { col: i }) ? i : -1).filter((i) => i >= 0), ends: s.cols.map((col) => col.at(-1) ?? -1) };
    }, [s, at]));
    let col = m.cols[0];
    if (found[3] === "onto") {
      const [, rank, suit] = /onto the (\w+) of (\w+)/.exec(words);
      col = m.ends.indexOf(["ace", "2", "3", "4", "5", "6", "7", "8", "9", "10", "jack", "queen", "king"].indexOf(rank) * 4 + ["clubs", "diamonds", "hearts", "spades"].indexOf(suit));
    }
    const grab = { x: from.x, y: from.top + 9 };
    const to = { x: table.x + ((found[3] === "home" ? 6 : col) + .5) * table.width / 7, y: table.y + (found[3] === "home" ? 30 : 160) };
    await slide(page, grab, { x: grab.x + to.x - from.x, y: grab.y + to.y - from.y });
    await expect.poll(kept.state, { intervals: [20] }).not.toEqual(s);
    await expect.poll(async () => (await kept.state()).homes.every((h) => h === 13) || await page.evaluate((s) => !window.CARD_RULES.klondike.tidy(s) && s.down.some(Boolean), await kept.state()), { intervals: [20] }).toBeTruthy();
  }
  await expect(page.locator("#say strong")).toHaveText(/^You won!/);
});

Then("it opens in the app with all 52 cards", async ({ page }) => {
  await tile(page, "Cards").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Scorpion" }));
  await expect(page.getByRole("heading", { name: "Scorpion" })).toBeVisible();
  await expect(page.locator(".card:visible")).toHaveCount(52);
  await settled(page);
});

Then("cards that are face down in Scorpion stay a secret", async ({ page, kept }) => {
  kept.state = () => cardGame(page, "scorpion");
  kept.count = (s) => s.stock.length + s.cols.flat().length + s.homes.reduce((a, b) => a + b);
  kept.solution = async () => page.evaluate((s) => window.CARD_RULES.scorpion.solve(s, 40000), await kept.state());
  kept.touch = (number) => card(page, number).click({ position: { x: 14, y: 6 } }); // the part that shows when other cards lie on it
  kept.start = await kept.state();
  const hidden = kept.start.cols.flatMap((col, c) => col.slice(0, kept.start.down[c]));
  expect(hidden.length).toBe(12);
  for (const c of hidden) {
    await expect(card(page, c)).toHaveAccessibleName("Face-down card");
    await expect(card(page, c)).toBeDisabled();
  }
});

Then("a card that can't move says where it goes", async ({ page, kept }) => {
  const stuck = await page.evaluate((s) => s.cols.flatMap((col, c) => col.filter((card, at) => at >= s.down[c] && card < 48 && col[at - 1] !== card + 4 && !window.CARD_RULES.scorpion.best(s, { col: c, at })))[0], kept.start);
  await kept.touch(stuck);
  await expect(page.locator("#say")).toHaveText(/^The .+ of (\w+) goes on the .+ of \1, once nothing is on top of that one\.$/);
  expect(await kept.state()).toEqual(kept.start);
});

Then("a card slides over with everything on top of it, and Undo puts them back", async ({ page, kept }) => {
  const move = await page.evaluate((s) => window.CARD_RULES.scorpion.moves(s).filter((m) => !m.from.stock).sort((a, b) => (s.cols[b.from.col].length - b.from.at) - (s.cols[a.from.col].length - a.from.at))[0], kept.start);
  const { col, at } = move.from, pile = kept.start.cols[col].slice(at);
  const from = await middle(card(page, pile[0])), table = await page.locator("#table").boundingBox();
  const grab = { x: from.x, y: from.top + 9 }, x = table.x + (move.to.col + .5) * table.width / 7;
  await slide(page, grab, { x: grab.x + x - from.x, y: grab.y + 20 });
  await expect.poll(async () => (await kept.state()).cols[move.to.col]).toEqual([...kept.start.cols[move.to.col], ...pile]);
  await button(page, "Undo").click();
  expect(await kept.state()).toEqual(kept.start);
});

Then("the last three cards go on the first three columns", async ({ page, kept }) => {
  await page.getByRole("button", { name: "Deal the last three cards" }).click();
  await expect.poll(async () => (await kept.state()).stock).toEqual([]);
  expect((await kept.state()).cols.slice(0, 3).map((col) => col.at(-1))).toEqual(kept.start.stock);
  await button(page, "Undo").click();
  expect(await kept.state()).toEqual(kept.start);
});

Then("a hint in Scorpion points the way", async ({ page }) => {
  await button(page, "Hint").click();
  await expect(page.locator(".nudge")).toHaveCount(1);
  await expect(page.locator("#say")).toHaveText(/^(Move the .+ of .+|Deal the last three cards)\.$/);
});

Then("it remembers the game next time", async ({ page, kept }) => {
  const [first] = await kept.solution();
  await kept.touch(first.from.stock ? kept.start.stock.at(-1) : kept.start.cols[first.from.col][first.from.at]);
  await tidied(page, "scorpion");
  const left = await kept.state();
  expect(left).not.toEqual(kept.start);
  await page.emulateMedia({ reducedMotion: "reduce" }); // no need to wait for the cards to glide from here on
  await page.reload();
  expect(await kept.state()).toEqual(left);
});

Then("it can be played all the way to a win", async ({ page, kept }) => {
  for (const move of await kept.solution()) {
    const s = await kept.state();
    if (move.from.stock) await card(page, s.stock.at(-1)).click();
    else await kept.touch(s.cols[move.from.col][move.from.at]);
    await expect.poll(kept.state, { intervals: [20] }).not.toEqual(s);
    await tidied(page, "scorpion");
    expect(kept.count(await kept.state())).toBe(52);
  }
  await expect(page.locator("#say strong")).toHaveText("You won! Merry Christmas, Amy.");
});

Then("there is always another game", async ({ page, kept }) => {
  await button(page, "New game").click();
  expect((await kept.state()).stock.length).toBe(3);
  expect(await kept.solution(), "the new game can be won").toBeTruthy();
});

Then("Christmas Day has the crossword, Sudoku and a jigsaw", async ({ page }) => {
  await expect(await names(page)).toEqual(["Little Crossword", "Sudoku", "Jigsaw Puzzle"]);
});

Then("it's a choice in the menu, and marked as a hard one", async ({ page }) => {
  expect(await page.evaluate(() => window.APP.puzzles.filter((p) => p.name === "Scorpion").map((p) => [p.daily, p.level]))).toEqual([[false, "A challenge"]]);
});

Then("the games of days gone by are still dealt just the same", async ({ page }) => {
  for (const [day, ...columns] of [
    [20812, "34 14 43 2 17 50 6", "36 12 20 30 23 0 50", "3 47 20 14 38 51 28"],
    [20813, "41 18 27 38 39 29 4", "28 18 10 0 13 24 27", "11 10 14 13 49 27 30"],
    [20900, "33 48 30 25 41 35 9", "27 45 2 41 8 13 24", "39 40 44 34 42 25 26"],
    [21177, "0 24 15 4 40 18", "42 20 32 11 33 9 7", "40 46 13 35 30 36 49"]
  ]) expect(await page.evaluate((day) => {
    const { klondike, scorpion } = window.CARD_RULES, from = (n) => window.daily.from(day * 1000 + n);
    return [klondike.newDeal(from(600)), scorpion.newDeal(from(603)), klondike.newDeal(from(610), true)].map((s) => s.cols[6].join(" "));
  }, day), `day ${day}`).toEqual(columns);
});

Then("a game of Scorpion has almost run out of moves", async ({ page, kept }) => {
  // Hearts and spades are home. Once the last three are dealt, no card can go anywhere.
  kept.run = (from, to, suit) => Array.from({ length: from - to + 1 }, (_, i) => (from - i) * 4 + suit);
  kept.state = { homes: [0, 0, 13, 13], down: [0, 0, 0, 0, 0, 0, 0], stock: [4, 13, 5], day: 20816, moves: 60,
  cols: [[...kept.run(12, 2, 0), 0], [...kept.run(12, 4, 1), 9], [1], [], [], [], []] };
  await page.addInitScript((state) => localStorage.setItem("cards-scorpion", JSON.stringify({ state, past: [state], helped: 0 })), kept.state);
});

Then("it says so, and Undo goes back", async ({ page }) => {
  await page.getByRole("button", { name: "Deal the last three cards" }).click();
  await expect(page.locator("#say")).toHaveText("No more moves. Undo a few, or start a new game.");
  await button(page, "Undo").click();
  expect((await cardGame(page, "scorpion")).stock.length).toBe(3);
});

Then("Solitaire opens for now in place of the new ones", async ({ page }) => {
  await page.route("**/card-rules.js", async (route) => {
    const now = await (await route.fetch()).text();
    await route.fulfill({ contentType: "text/javascript", body: now.replace(", scorpion: scorpion }", " }") });
  });
  for (const address of ["cards.html?game=scorpion", "cards.html?game=solitaire&turn=3"]) await step(page, `${address}: Solitaire opens for now`, async () => {
    await page.goto(address);
    await expect(page.locator(".card:visible")).toHaveCount(52);
    await expect(page.getByRole("heading", { name: "Solitaire" })).toBeVisible();
    await expect(page.locator("#turns")).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem("cards-solitaire-three"))).toBeNull();
  });
});

Then("they are in the middle of today's Scorpion", async ({ page, kept }) => {
  kept.state = () => cardGame(page, "scorpion");
  kept.deal = async () => {
    const box = await page.getByRole("button", { name: "Deal the last three cards" }).boundingBox();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await expect.poll(async () => (await kept.state()).stock).toEqual([]);
  };
  kept.start = await kept.state();
});

Then("Undo brings a game back, with its own moves to undo", async ({ page, kept }) => {
  await kept.deal();
  kept.left = await kept.state();
  await button(page, "New game").click();
  expect((await kept.state()).day).toBeUndefined();
  await button(page, "Undo").click();
  expect(await kept.state()).toEqual(kept.left);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("cards-scorpion")).helped)).toBe(1);
  await button(page, "Undo").click();
  expect(await kept.state()).toEqual(kept.start);
  await kept.deal();
});

Then("today's game carries on where it was left, even after closing the app", async ({ page, kept }) => {
  await button(page, "New game").click();
  await kept.deal();
  await page.reload();
  await button(page, "Today’s game").click();
  expect(await kept.state()).toEqual(kept.left);
  await expect(page.locator("#say")).toHaveText("Here’s today’s game, just as you left it.");
  await button(page, "Undo").click();
  expect(await kept.state()).toEqual(kept.start);
});

Then("twenty hints in a row can be taken with one tap each", async ({ page, kept }) => {
  kept.moved = 0;
  for (let i = 0; i < 20; i++) {
    const s = await cardGame(page, "freecell");
    await button(page, "Hint").click();
    const words = await page.locator("#say").textContent(), lit = Number(await page.locator(".card.nudge").getAttribute("data-card"));
    const box = await card(page, lit).boundingBox();
    await page.touchscreen.tap(box.x + 12, box.y + 6);
    await expect.poll(() => cardGame(page, "freecell"), { intervals: [20] }).not.toEqual(s);
    const now = await cardGame(page, "freecell"), col = now.cols.findIndex((c) => c.includes(lit));
    if (/free space/.test(words)) expect(now.cells.includes(lit) || now.homes[lit % 4] > lit >> 2, words).toBe(true);
    else if (/onto|empty column/.test(words)) expect(col >= 0 || now.homes[lit % 4] > lit >> 2, words).toBe(true);
    else expect(col, words).toBe(-1);
    kept.moved++;
    await tidied(page, "freecell");
  }
  expect(kept.moved).toBe(20);
});

Then("in three of the card games, a card that can't go there goes back, and the words say why", async ({ page }) => {
  for (const game of ["freecell", "solitaire", "scorpion"]) await step(page, `In ${game}`, async () => {
    await page.goto("cards.html?game=" + game);
    await settled(page);
    await tidied(page, game);
    const before = await cardGame(page, game);
    const [from, to] = await page.evaluate(([game, s]) => { // the end of a column, and another column where it doesn't fit
      const rules = window.CARD_RULES[game === "solitaire" ? "klondike" : game];
      for (let a = 0; a < s.cols.length; a++) for (let b = 0; b < s.cols.length; b++) if (a !== b && s.cols[a].length && !rules.can(s, { col: a, at: s.cols[a].length - 1 }, { col: b })) return [a, b];
    }, [game, before]);
    const spot = await middle(card(page, before.cols[from].at(-1))), end = await middle(card(page, before.cols[to].at(-1)));
    await slide(page, spot, end);
    await expect(page.locator("#say")).toHaveText("That card can’t go there.");
    expect(await cardGame(page, game)).toEqual(before);
    await button(page, "Hint").click();
    const said = await page.locator("#say").textContent();
    await slide(page, spot, { x: spot.x + 6, y: spot.y + 12 }); // back on its own pile
    await expect(page.locator("#say")).toHaveText(said);
  });
});

Then("in every card game, Undo and Hint are on the screen", async ({ page, kept }) => {
  kept.buttons = async () => { const box = await button(page, "Hint").boundingBox(); return box.y + box.height; };
  for (const [game, title] of [["solitaire", "Solitaire"], ["freecell", "FreeCell"], ["peaks", "Tri Peaks"], ["scorpion", "Scorpion"], ["solitaire&turn=3", "Solitaire, turning three"]]) {
    await page.goto("cards.html?game=" + game);
    await settled(page);
    await step(page, `${title}: Undo and Hint are on the screen from the start`, async () => {
      expect(await kept.buttons()).toBeLessThanOrEqual(page.viewportSize().height);
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), "nothing to scroll").toBeLessThanOrEqual(0);
    });
    if (game === "peaks" || game.endsWith("3")) continue;
    await step(page, `${title}: every card in a long column can still be read`, async () => {
      await page.evaluate((game) => { // a game with one long run of cards
        const run = [51, 46, 43, 38, 35, 30, 27, 22, 19, 14], rest = Array.from({ length: 52 }, (_, c) => c).filter((c) => !run.includes(c));
        const state = game === "freecell"
          ? { homes: [0, 0, 0, 0], cells: [-1, -1, -1, -1], cols: [run, ...Array.from({ length: 7 }, (_, i) => rest.filter((_, at) => at % 7 === i))] }
          : game === "scorpion" ? { homes: [0, 0, 0, 0], stock: rest.slice(39), down: [0, 1, 1, 1, 1, 1, 1], cols: [[...run, ...rest.slice(0, 25)], ...Array.from({ length: 6 }, (_, i) => rest.slice(25, 39).filter((_, at) => at % 6 === i))] }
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
  for (const [game, title] of [["solitaire", "Solitaire"], ["freecell", "FreeCell"], ["peaks", "Tri Peaks"], ["scorpion", "Scorpion"]]) {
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
        } else if (game === "scorpion") {
          const { from } = await page.evaluate((s) => window.CARD_RULES.scorpion.moves(s)[0], before);
          const spot = await middle(card(page, from.stock ? before.stock.at(-1) : before.cols[from.col][from.at]));
          await page.touchscreen.tap(spot.x, spot.top + 9);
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
  await expect(page.locator("#day")).toHaveText(/^An extra one/);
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

Then("the space where the cards were closes up, and there's nothing to undo", async ({ page }) => {
  const pile = page.locator(".card.bigger").last(), top = (await page.locator("#table").boundingBox()).y;
  expect((await pile.boundingBox()).y - top).toBeLessThan(20);
  await expect(button(page, "Undo")).toBeHidden();
});

Then("animations are off, so there's no confetti", async ({ page }) => {
  await expect(page.locator(".confetti")).toHaveCount(0);
});

Then("the note waits there until a new game is wanted", async ({ page }) => {
  await page.reload();
  await expect(note(page)).toBeVisible();
  await button(page, "New game").click();
  await expect(note(page)).toHaveCount(0);
  await expect(page.locator("#day")).toHaveText(/^An extra one/);
});

Then("winning an extra one says so, and shares no date", async ({ page, kept }) => {
  await kept.win();
  await expect(note(page)).toContainText("That was an extra one.");
  await button(page, "Share how it went").click();
  expect((await page.evaluate(() => window.shared)).text).toMatch(/^Tri Peaks\n/);
});

Then("following the hints finishes it, and they never go round in circles", async ({ page, kept }) => {
  await settled(page);
  kept.words = "";
  kept.same = 0;
  for (let n = 0; n < 300 && !await page.locator("#say strong").isVisible(); n++) {
    // The button goes once the game has started playing the ending itself, which can be between one line and the next.
    if (!await button(page, "Hint").click({ timeout: 5000 }).then(() => true, () => false)) break;
    const now = await page.locator("#say").textContent();
    kept.same = now === kept.words ? kept.same + 1 : 0;
    if (!now || now.startsWith("You won!")) break; // it's playing the ending itself, or has just finished it
    kept.words = now;
    expect(kept.same, kept.words).toBeLessThan(12); // turning the pile over can take a few of the same
    if (/^Turn over|^Tap the circle/.test(kept.words)) {
      const table = await page.locator("#table").boundingBox();
      await page.touchscreen.tap(table.x + 20, table.y + 25);
    } else {
      await expect(page.locator(".nudge"), kept.words).toBeVisible({ timeout: 3000 });
      const card = await page.locator(".nudge").boundingBox();
      await page.touchscreen.tap(card.x + card.width / 2, card.y + 7);
    }
    await page.waitForTimeout(20);
  }
  await expect(page.locator("#say strong")).toContainText("You won!", { timeout: 30000 });
});

Then("the last card is in sight, and another touch goes round again", async ({ page, kept }) => {
  await settled(page);
  kept.pile = () => page.evaluate(() => { const { state } = JSON.parse(localStorage.getItem("cards-solitaire")); return [state.stock.length, state.waste.length]; });
  kept.at0 = await page.locator("#table").boundingBox();
  kept.touch = () => page.touchscreen.tap(kept.at0.x + 20, kept.at0.y + 25);
  for (let left = 23; left >= 0; left--) { await kept.touch(); await expect.poll(kept.pile).toEqual([left, 24 - left]); }
  await page.waitForTimeout(300);
  expect(await kept.pile()).toEqual([0, 24]);
  await kept.touch(); await expect.poll(kept.pile).toEqual([24, 0]);
});

Then("the hint is in bold, with the card's name in small letters", async ({ page }) => {
  for (let n = 0; n < 4; n++) {
    await button(page, "Hint").click();
    await expect(page.locator("#say")).toHaveText(/^(Turn|Play the (ace|\d+|jack|queen|king) of )/);
    await expect(page.locator("#say")).toHaveCSS("font-weight", "700");
    await page.locator("#table .nudge").first().click();
    await page.waitForTimeout(400);
  }
});

Then("an extra game says today's is kept", async ({ page }) => {
  await button(page, "New game").click();
  await expect(page.locator("#day")).toHaveText("An extra one. Today’s is saved");
});

Then("the buttons are in sight in each card game", async ({ page }) => {
  for (const game of ["solitaire", "freecell", "peaks", "scorpion"]) await step(page, game, async () => {
    await page.goto(`cards.html?game=${game}`);
    await settled(page);
    await expect(button(page, "New game")).toBeInViewport({ ratio: 1 });
  });
});
