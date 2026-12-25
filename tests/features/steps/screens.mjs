import { Then, GAMES, expect } from "./setup.mjs";
import { step, OURS, PAGES, TABLETOP, nameOf } from "../../helpers.mjs";
import { done, button, at, tile, anotherPicture, choosing, settled } from "./tools.mjs";

// Words, buttons and boxes that stick out past the side of the screen.
const sticksOut = (page) => page.evaluate(() => {
  const wide = document.documentElement.clientWidth, top = document.querySelector("dialog[open]") || document.body;
  const all = [...top.querySelectorAll("h1, h2, h3, p, a, button, input, label, span:not(.aside)")].filter((e) => e.checkVisibility());
  return all.filter((e) => {
    const box = document.createRange();
    box.selectNodeContents(e);
    return [e.getBoundingClientRect(), box.getBoundingClientRect()].some((r) => r.width && (r.left < -1 || r.right > wide + 1));
  }).map((e) => e.tagName + " " + e.textContent.trim().slice(0, 30));
});

Then("in every game, holding a button selects nothing", async ({ page }) => {
  for (const address of PAGES) await step(page, nameOf(address), async () => {
    await page.goto(address);
    await settled(page);
    expect(await page.locator("button").evaluateAll((all) => all.filter((b) => getComputedStyle(b).userSelect !== "none" && getComputedStyle(b).webkitUserSelect !== "none").length)).toBe(0);
  });
});

Then("the last clue is in sight at the bottom of the page, and never covers what's being tapped", async ({ page }) => {
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect(page.locator("#clues button").last()).toBeInViewport({ ratio: 1 });
  await page.locator("#board button").last().click(); // the clues never cover what's being tapped
  await expect(page.locator("#board button").last()).toHaveAttribute("aria-label", /no|not|✕/i);
});

Then("the games that fit hold still under a finger, and the others scroll", async ({ page }) => {
  for (const [date, when, width, height] of [["2026-12-25T10:00:00-05:00", "Christmas", 390, 664], ["2027-02-02T10:00:00-05:00", "an ordinary day", 390, 664], ["2026-12-25T10:00:00-05:00", "a bigger iPhone", 402, 714]]) {
    await page.setViewportSize({ width, height }); // with Safari's bars showing
    await at(page, date);
    for (const game of ["jigsaw", "word-search", "crossword", "flower-beds", "hidden-pictures", "pairs", "quilt", "saying", "sudoku", "tiles", "untangle", "calendar", "wreath"]) await step(page, `${game}, ${when}`, async () => {
      await page.goto(game + ".html");
      await settled(page);
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), "nothing to scroll").toBeLessThanOrEqual(0);
    });
  }
});

Then("the phone's text is set to {}", async ({ kept }, value) => {
  const [size, named] = [[23, "large"], [33, "very large"], [53, "the largest"]].find(([size, named]) => String(named) === value);
  Object.assign(kept, { size, named });
});

Then("the bigger text reaches the app", async ({ page, kept }) => {
  await page.route("**/styles.css", async (route) => {
    const answer = await route.fetch();
    await route.fulfill({ response: answer, body: await answer.text() + `html{font-size:${kept.size}px}` });
  });
});

Then("the words really are bigger", async ({ page }) => {
  expect(await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize))).toBeGreaterThan(22);
});

Then("the home page fits", async ({ page }) => {
  await expect(await sticksOut(page)).toEqual([]);
});

Then("Options fits, and the switch is clear of its words", async ({ page }) => {
  await page.getByRole("button", { name: "Options" }).click();
  await settled(page);
  expect(await sticksOut(page)).toEqual([]);
  expect(await page.locator(".toggle").evaluate((toggle) => {
    const words = document.createRange(), knob = toggle.querySelector("i").getBoundingClientRect();
    words.selectNodeContents(toggle.querySelector("span"));
    const box = words.getBoundingClientRect();
    return box.right <= knob.left || box.bottom <= knob.top;
  })).toBe(true);
  await done(page);
});

Then("a menu of puzzles fits", async ({ page }) => {
  await page.locator("[data-menu]").first().click();
  await settled(page);
  expect(await sticksOut(page)).toEqual([]);
  await done(page);
});

Then("every game fits", async ({ page }) => {
  for (const address of PAGES) {
    await step(page, `${nameOf(address)} fits`, async () => {
      await page.goto(address);
      await settled(page);
      await expect.poll(() => sticksOut(page)).toEqual([]); // Safari's engine can still be drawing in its letters
    });
  }
});

Then("the jigsaw pictures to choose from fit, two across", async ({ page }) => {
  await page.goto("jigsaw.html");
  await choosing(page).click();
  await settled(page);
  expect(await sticksOut(page)).toEqual([]);
  const [one, two] = await page.locator(".pictures img").evaluateAll((all) => all.slice(0, 2).map((i) => i.getBoundingClientRect().width));
  expect(Math.abs(one - two)).toBeLessThan(2);
});

Then("tablets are showing the {}", async ({ page, kept }, value) => {
  const [look, day] = [["Christmas look", "2026-12-24T10:00:00-05:00"], ["everyday look", "2027-02-02T10:00:00-05:00"]].find(([look, day]) => String(look) === value);
  Object.assign(kept, { look, day });
  await at(page, kept.day);
});

Then("the home page and every game fit on small, medium and large tablets, held either way", async ({ page, kept }) => {
  for (const [size, width, height] of [["7 inch", 600, 960], ["8 inch", 800, 1280], ["12 inch", 900, 1440]]) {
    for (const [way, w, h] of [["upright", width, height], ["sideways", height, width]]) {
      await page.setViewportSize({ width: w, height: h });
      await step(page, `${size}, ${way}: the menus and both games fit (${kept.look})`, async () => {
        for (const address of ["./", ...TABLETOP]) {
          await page.goto(address);
          expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), address).toBeLessThanOrEqual(0);
          if (address === "./") continue;
          await settled(page);
          const buttons = await page.locator(".choices").boundingBox();
          expect(buttons.y + buttons.height, `${address} needs no scrolling`).toBeLessThanOrEqual(h);
        }
      });
    }
  }
});

Then("a hint scrolls to where it helped", async ({ page }) => {
  for (const [address, name, where] of [["crossword.html", "Hint", "#grid b:not(:empty)"], ["sudoku.html", "Hint", "#board .here"], ["jigsaw.html", "Place one for me", "#board"]]) await step(page, address, async () => {
    await page.goto(address);
    await expect(page.locator("html")).not.toHaveClass(/waiting/);
    await page.evaluate(() => scrollTo(0, 9999));
    await button(page, name).click();
    await expect(page.locator(where).first()).toBeInViewport({ ratio: address === "jigsaw.html" ? .5 : .9 });
  });
});

Then("the screen shows {}", async ({ kept }, value) => {
  const address = TABLETOP.find((address) => address === GAMES[value]);
  Object.assign(kept, { address });
});

Then("the button for a new one is down at the bottom", async ({ page, kept }) => {
  await page.goto(kept.address);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect(page.locator("h1")).not.toBeInViewport({ ratio: 1 });
});

Then("the new puzzle is in sight from its top", async ({ page, kept }) => {
  if (kept.address === "jigsaw.html") await anotherPicture(page); else await page.locator("#next").click();
  await expect(page.locator("h1")).toBeInViewport({ ratio: 1 });
});

Then("nothing runs off the side of the screen", async ({ page, kept }) => {
  await page.evaluate(() => { document.documentElement.style.font = "28px sans-serif"; });
  kept.spill = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(await kept.spill()).toBeLessThanOrEqual(0);
  const words = await page.evaluate(() => {
    const range = document.createRange();
    range.selectNodeContents(document.querySelector("h1"));
    const box = range.getBoundingClientRect();
    return { left: box.left, right: innerWidth - box.right };
  });
  expect(Math.min(words.left, words.right)).toBeGreaterThanOrEqual(0);
});

Then("the menus fit too", async ({ page, kept }) => {
  await tile(page, "Christmas").click();
  expect(await kept.spill()).toBeLessThanOrEqual(0);
  expect(await page.locator("#sheet-body").evaluate((b) => b.scrollWidth - b.clientWidth)).toBeLessThanOrEqual(0);
  const title = page.locator("#sheet-title");
  expect(await title.evaluate((t) => t.scrollWidth - t.clientWidth), "the title clears the Done button").toBeLessThanOrEqual(0);
});

Then("every game fits at that size", async ({ page, kept }) => {
  for (const address of PAGES) {
    await page.goto(address);
    await page.evaluate(() => { document.documentElement.style.font = "28px sans-serif"; });
    await step(page, `So does ${nameOf(address)}`, async () => expect(await kept.spill()).toBeLessThanOrEqual(0));
  }
});

Then("an older tablet is held {}", async ({ kept }, value) => {
  const [way, width, height] = [["sideways", 1138, 640], ["upright", 712, 1040]].find(([way, width, height]) => String(way) === value);
  Object.assign(kept, { way, width, height });
});

Then("every board shows, in a browser that skips newer styles", async ({ page, kept }) => {
  await page.route("**/*.css", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replaceAll("svh", "unknown") });
  });
  kept.boards = { ...Object.fromEntries(PAGES.map((address) => [address, "#board"])), "crossword.html": "#grid", "tiles.html": "#table", "flower-beds.html": "#garden",
  "word-search.html": "#letters", "jigsaw.html": ".table", ...Object.fromEntries(PAGES.filter((a) => a.startsWith("cards")).map((a) => [a, OURS[a]])) };
  await page.setViewportSize({ width: kept.width, height: kept.height });
  for (const [address, board] of Object.entries(kept.boards)) {
    await step(page, `${address.replace(/\.html.*/, "")}, ${kept.way}`, async () => {
      await page.goto("./" + address);
      const box = await page.locator(board).first().boundingBox();
      expect(box.width).toBeGreaterThan(board.startsWith(".card") ? 50 : 300);
      expect(box.y + box.height).toBeLessThanOrEqual(kept.height);
    });
  }
});

Then("the phone's text is large", async ({ page }) => {
  await page.route("**/styles.css", async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: await answer.text() + "html{font-size:26px}" }); });
});

Then("the board is still big in five of the games", async ({ page }) => {
  for (const [game, board, least] of [["word-search", "#letters", 250], ["flower-beds", ".garden", 250], ["hidden-pictures", ".board", 230], ["tiles", ".table", 230], ["places", "#board", 170]]) {
    await page.goto(game + ".html");
    await settled(page);
    const box = await page.locator(board).first().boundingBox(), words = await page.locator("h1").boundingBox();
    expect(box.height, game).toBeGreaterThan(least);
    expect(box.x + box.width, game).toBeLessThanOrEqual(words.x); // beside the words, not under them
    if (game === "word-search") { // its letters stay on their panel
      const last = await page.locator("#letters button").nth(7).boundingBox();
      expect(last.x + last.width).toBeLessThanOrEqual(box.x + box.width);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), game).toBeLessThanOrEqual(0);
  }
});

Then("the phone's text is very large, on a small phone", async ({ page }) => {
  await page.route("**/styles.css", async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: await answer.text() + "html{font-size:21px}" }); });
});

Then("several squares are in sight at once, clear of the clues", async ({ page, kept }) => {
  await settled(page);
  kept.inSight = await page.evaluate(async () => {
    document.documentElement.classList.add("still");
    let most = 0;
    for (let y = 0; y < document.documentElement.scrollHeight; y += 20) {
      scrollTo(0, y);
      const rows = new Set([...document.querySelectorAll(".grid button")].map((b) => b.getBoundingClientRect()).filter((r) => document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest(".grid button")).map((r) => Math.round(r.y)));
      most = Math.max(most, rows.size);
    }
    return most;
  });
  expect(kept.inSight).toBeGreaterThanOrEqual(5);
});

Then("four of the bigger boards fit without scrolling", async ({ page }) => {
  for (const address of ["flower-beds.html", "hidden-pictures.html", "untangle.html", "quilt.html"]) await step(page, address, async () => {
    await page.goto(address);
    await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
    await expect(button(page, "How to play")).toBeVisible(); // since the line about it steps aside
  });
});

Then("the buttons are to the right of the board", async ({ page }) => {
  for (const [address, board] of [["cards.html?game=solitaire", "#table"], ["cards.html?game=peaks", "#table"], ["mystery.html", "#board"], ["word-search.html", "#letters"], ["sudoku.html", "#board"], ["crossword.html", "#grid"], ["flower-beds.html", "#garden"]]) await step(page, address, async () => {
    await page.goto(address);
    await settled(page);
    const play = await page.locator(board).boundingBox(), hint = await button(page, "Hint").boundingBox();
    expect(hint.x).toBeGreaterThan(play.x + play.width);
    expect(play.x).toBeGreaterThanOrEqual(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});
