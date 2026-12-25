import { Then, GAMES, expect } from "./setup.mjs";
import { step, follow, OURS, DAILY } from "../../helpers.mjs";
import { done, sheet, button, one, today, at, names, tile, outsideGame, findWord } from "./tools.mjs";

// What is on the table, however the page keeps it.
const dealt = async (page, address) => {
  await page.goto(address);
  await expect(page.locator(OURS[address]).first()).toBeVisible();
  return page.evaluate(() => {
    const saved = (key) => JSON.parse(localStorage.getItem(key));
    const which = new URLSearchParams(location.search).get("game");
    if (which) { const { state } = saved("cards-" + which + (location.search.includes("turn=3") ? "-three" : "")); return JSON.stringify([state.cols, state.stock, state.peaks]); }
    if (document.querySelector(".piece")) { const j = saved("jigsaw"), g = j.games[j.picture + "-" + j.count]; return JSON.stringify([j.picture, g.tray, g.bumps]); }
    if (document.getElementById("garden")) return [...document.querySelectorAll("#garden button")].map((b) => b.className).join();
    if (document.getElementById("grid")) return [...document.querySelectorAll("#grid *")].map((b) => b.tagName).join() + document.getElementById("clue").textContent;
    if (document.getElementById("table")) return [...document.querySelectorAll("#table button")].map((b) => b.getAttribute("aria-label")).join();
    const place = document.getElementById("place"); // Pin the Place's board is a map
    if (place) return place.textContent;
    const hiding = document.querySelector("#board img"); // Hide and Seek
    if (hiding) return hiding.src + [...document.querySelectorAll("#board button")].map((b) => b.style.cssText).join();
    const strings = document.querySelectorAll("#board line"); // Untangle
    if (strings.length) return [...strings].map((l) => l.outerHTML).join();
    const goal = document.querySelectorAll("#board .goal"); // Calendar Blocks
    if (goal.length) return [...goal].map((b) => b.textContent).join();
    const faces = document.querySelectorAll("#board .face"); // Picture Pairs
    if (faces.length) return [...faces].map((f) => f.innerHTML).join();
    if (document.getElementById("board")) return document.getElementById("board").textContent;
    return document.getElementById("letters").textContent;
  });
};
const share = (page) => page.addInitScript(() => {
  navigator.share = (what) => { window.shared = what; return Promise.resolve(); };
});
const finishJigsaw = async (page) => {
  await expect(page.locator(".piece")).toHaveCount(24);
  for (let i = 0; i < 24; i++) await button(page, "Place one for me").click();
};
const note = (page) => page.locator(".note-done");

Then("each of our other games is offered once, and then there are no more", async ({ page, kept }) => {
  kept.seen = await page.evaluate(() => {
    const ours = window.APP.puzzles.filter((p) => !/^https/.test(p.url) && p.daily !== false && p.christmas !== true), names = [];
    const box = document.createElement("div"), group = (name) => ours.find((p) => p.name === name).group;
    for (let url = "trivia.html", n = 0; url && n < 50; n++) {
      window.daily.finish(url);
      window.daily.note(box, { game: "", url, title: "", today: true, result: [] });
      const link = box.querySelector(".onward"), was = ours.find((p) => p.url === url);
      if (!link) break;
      const next = ours.find((p) => p.url === link.getAttribute("href"));
      names.push([next.name, link.textContent, next.group === was.group]);
      url = next.url;
    }
    return { names, count: ours.length };
  });
  expect(new Set(kept.seen.names.map((n) => n[0])).size).toBe(kept.seen.count - 1);
  expect(kept.seen.names).toHaveLength(kept.seen.count - 1);
  for (const [name, words] of kept.seen.names) expect(words).toBe("Next: " + name);
});

Then("the ones offered are of different kinds, as long as there are any", async ({ kept }) => {
  await expect(kept.seen.names.slice(0, 8).some((n) => n[2])).toBe(false);
});

Then("a brother has a computer in Los Angeles", async ({ $testInfo, browser, kept }) => {
  ({ baseURL: kept.baseURL } = $testInfo.project.use);
  kept.other = await browser.newContext({ baseURL: kept.baseURL, viewport: { width: 1280, height: 800 }, timezoneId: "America/Los_Angeles", serviceWorkers: "block" });
  kept.brother = await kept.other.newPage();
});

Then("every daily puzzle is the same on both, all day", async ({ page, kept }) => {
  await at(kept.brother, "2026-12-26T09:00:00-08:00");
  kept.first = {};
  for (const address of DAILY) {
    await step(page, `${address}: the same on a phone and a computer, all day`, async () => {
      kept.first[address] = await dealt(page, address);
      expect(await dealt(kept.brother, address)).toBe(kept.first[address]);
      await expect(page.locator("#day")).toHaveText(/^Today’s .+, the same for everyone$/);
    });
  }
});

Then("the three at the top are the same too", async ({ page, kept }) => {
  await page.goto("./");
  await kept.brother.goto("./");
  expect(await names(page)).toEqual(await names(kept.brother));
});

Then("the brother puts his computer away", async ({ kept }) => {
  await kept.other.close();
});

Then("every daily puzzle is different from yesterday's", async ({ page, kept }) => {
  for (const address of DAILY) await step(page, `${address}: a different one tomorrow`, async () =>
  expect(await dealt(page, address)).not.toBe(kept.first[address]));
});

Then("the phone can share, on a day with the {}", async ({ page, kept }, value) => {
  const [look, day, wish] = [["Christmas look", "2026-12-25T10:00:00-05:00", "Merry Christmas"], ["everyday look", "2027-02-02T10:00:00-05:00", "Well done"]].find(([look, day, wish]) => String(look) === value);
  Object.assign(kept, { look, day, wish });
  await share(page);
  await at(page, kept.day);
});

Then("finishing the jigsaw shows a note, with a little confetti", async ({ page, kept }) => {
  await finishJigsaw(page);
  await expect(note(page).locator("strong")).toHaveText(`You finished it! ${kept.wish}, Amy.`);
  await expect(note(page)).toContainText("the same one everyone gets");
  await expect(page.locator(".confetti").first()).toBeAttached();
});

Then("sharing sends the result, the date and the link, but no name", async ({ page, kept }) => {
  await button(page, "Share how it went").click();
  const { text } = await page.evaluate(() => window.shared);
  const lines = text.split("\n");
  expect(lines[0]).toBe("Jigsaw Puzzle, " + (kept.look === "Christmas look" ? "Dec 25" : "Feb 2"));
  expect(lines.slice(1, 5)).toEqual(Array(4).fill("💡".repeat(6)));
  expect(lines[5]).toBe("24 pieces, 24 placed for me");
  expect(lines[6]).toMatch(/^https?:\/\/.+\/jigsaw\.html$/);
  expect(text).not.toContain("Amy");
});

Then("the note is still there later that day, without the confetti", async ({ page }) => {
  await page.reload();
  await expect(note(page)).toBeVisible();
  await expect(page.locator(".confetti")).toHaveCount(0);
});

Then("the menus say it's finished", async ({ page }) => {
  await page.goto("./");
  await tile(page, "Pictures and places").click();
  await expect(sheet(page).locator(".puzzle").filter({ hasText: "Jigsaw" })).toContainText("Finished today");
  await expect(sheet(page).getByText("Finished today")).toHaveCount(1);
});

Then("the next day starts fresh", async ({ page, kept }) => {
  await page.clock.setFixedTime(new Date(+new Date(kept.day) + 864e5));
  await page.goto("jigsaw.html");
  await expect(page.locator(".piece")).toHaveCount(24);
  await expect(note(page)).toHaveCount(0);
  await expect(page.locator(".piece.home")).toHaveCount(0);
  await page.goto("./");
  await expect(page.getByText("Finished today").and(page.locator(":visible"))).toHaveCount(0);
});

Then("they remember today's three", async ({ page, kept }) => {
  kept.three = await names(page);
  kept.more = button(page, "Three more");
  kept.urls = await page.locator("#today .one").evaluateAll((all) => all.map((a) => a.getAttribute("href").replace("./", "")));
});

Then("a finished puzzle offers the next of the three", async ({ page, kept }) => {
  await finishJigsaw(page);
  const left = kept.urls.filter((url) => url !== "jigsaw.html");
  await expect(note(page).locator(".onward")).toHaveAttribute("href", left[0]);
});

Then("the home page shows which is finished, and keeps the others ready", async ({ page, kept }) => {
  await follow(page, page.getByRole("link", { name: "All puzzles" }));
  await expect(one(page, "Jigsaw Puzzle")).toContainText("Finished");
  await expect(one(page, "Jigsaw Puzzle")).toHaveAccessibleName(/^Jigsaw Puzzle\s*Finished$/);
  await expect(page.locator("#today .got")).toHaveCount(1);
  await expect(kept.more).toBeHidden();
});

Then("with all three finished, it says so and offers three more", async ({ page, kept }) => {
  await page.goto("trivia.html");
  await page.evaluate((urls) => urls.forEach((url) => window.daily.finish(url)), kept.urls);
  await page.goto("./");
  await expect(page.locator("#today")).toContainText("That’s all three, Amy!");
  await expect(kept.more).toBeVisible();
});

Then("those three are different ones", async ({ page, kept }) => {
  await kept.more.click();
  await expect(kept.more).toBeHidden();
  await expect(page.locator("#today .got")).toHaveCount(0);
  expect((await names(page)).filter((name) => kept.three.includes(name))).toEqual([]);
});

Then("once everything is finished, the page still opens", async ({ page, kept }) => {
  await page.goto("trivia.html");
  await page.evaluate(() => window.APP.puzzles.forEach((p) => window.daily.finish(p.url)));
  await page.goto("./");
  await kept.more.click();
  await expect(today(page)).toHaveCount(3);
});

Then("they open Christmas Word Search from today's three", async ({ page, kept }) => {
  kept.open = one(page, "Christmas Word Search");
  await expect(kept.open).toContainText("Play");
  await follow(page, kept.open);
});

Then("the button offers to carry on, and only on that one", async ({ page, kept }) => {
  await follow(page, page.getByRole("link", { name: "All puzzles" }));
  await expect(kept.open).toContainText("Carry on");
  await expect(kept.open).toHaveAccessibleName(/^Christmas Word Search\s*A thinker, 10\smin\s*Carry on$/);
  await expect(page.locator("#today .go").filter({ hasText: "Play" })).toHaveCount(2);
});

Then("the next time that puzzle comes, it's a new one", async ({ page, kept }) => {
  await at(page, "2027-12-24T10:00:00-05:00"); // the word search again
  await page.reload();
  await expect(kept.open).toContainText("Play");
});

Then("they are looking at the garden", async ({ page, context, kept }) => {
  kept.garden = button(page, /^Your garden/);
  kept.grown = () => sheet(page).getByRole("img");
  // Finish one on another website, since that takes a single tap.
  kept.finishOne = async (game) => {
        await tile(page, game.group).click();
        const row = sheet(page).locator(".puzzle").filter({ hasText: game.short || game.about });
        const opening = context.waitForEvent("page");
        await row.getByRole("link", { name: "Play " + game.name }).click();
        await (await opening).close();
        await row.getByRole("button", { name: "I finished it" }).click();
        return row;
      };
});

Then("the garden is bare grass before the first puzzle is finished", async ({ kept }) => {
  await expect(kept.garden).toContainText("Finish a puzzle, and a flower grows");
  await expect(kept.garden.locator("svg")).toHaveCount(0);
});

Then("finishing one grows a flower", async ({ page, kept }) => {
  kept.game = await outsideGame(page);
  kept.row = await kept.finishOne(kept.game);
  await done(page);
  await expect(kept.garden).toHaveText("Your garden 1 flower");
  await expect(kept.garden.locator("svg")).toHaveCount(1);
});

Then("taking it back takes the flower away", async ({ page, kept }) => {
  await tile(page, kept.game.group).click();
  await kept.row.getByRole("button", { name: "Finished today" }).click();
  await expect(page.locator("#garden svg")).toHaveCount(0);
  await kept.row.getByRole("button", { name: "I finished it" }).click();
  await done(page);
});

Then("one of our own games grows one too, even when the home page isn't opened that day", async ({ page, kept }) => {
  await at(page, "2026-12-31T10:00:00-05:00");
  await page.goto("jigsaw.html");
  await finishJigsaw(page);
  await at(page, "2027-01-02T10:00:00-05:00");
  await page.goto("jigsaw.html");
  await finishJigsaw(page);
  await page.goto("./");
  await expect(kept.garden).toHaveText("Your garden 3 flowers");
});

Then("the garden shows this month, with a flower on the right day", async ({ page, kept }) => {
  await kept.garden.click();
  await expect(sheet(page)).toContainText("January 2027");
  await expect(kept.grown()).toHaveCount(1);
  await expect(kept.grown()).toHaveAccessibleName("January 2: 1 puzzle finished");
  await expect(sheet(page)).toContainText("January grows snowdrops");
});

Then("the garden shows the month before too", async ({ page, kept }) => {
  await expect(button(page, "The month after")).toBeDisabled();
  await button(page, "The month before").click();
  await expect(sheet(page)).toContainText("December 2026");
  await expect(kept.grown()).toHaveCount(2);
  await expect(sheet(page)).toContainText("December grows poinsettias");
  await expect(button(page, "The month before")).toBeDisabled();
});

Then("they are playing the {}", async ({ page, kept }, value) => {
  const [address, again, back, begin, left] = [
      ["word-search.html", "New word search", "Today’s word search", async (page) => {
        const letters = await page.locator("#letters button").allTextContents(), cells = findWord(letters, await page.locator("#words li").first().textContent())[0];
        for (const cell of [cells[0], cells.at(-1)]) await page.locator(`#letters [data-cell="${cell}"]`).click();
      }, "#words .got"],
      ["flower-beds.html", "New garden", "Today’s garden", (page) => page.locator("#garden button").first().click(), "#garden .dot"],
      ["crossword.html", "New crossword", "Today’s crossword", (page) => button(page, "Hint").click(), "#grid b:not(:empty)"],
      ["quilt.html", "New quilt", "Today’s quilt", async (page) => {
        for (const i of [0, 1]) await page.locator("#board button:not(.set)").nth(i).click();
      }, "#count:not(:empty)"],
      ["wreath.html", "New wreath", "Today’s wreath", (page) => button(page, "Hint").click(), "#words b:not(:empty)"],
      ["saying.html", "New saying", "Today’s saying", (page) => button(page, "Hint").click(), "#board :not(.given) > b:not(:empty)"],
      ["places.html", "New places", "Today’s places", async (page) => {
        await page.locator("#board").click();
        await button(page, "Pin it here").click();
      }, "#stars .hit, #stars .close, #stars .miss"],
      ["sudoku.html", "New sudoku", "Today’s sudoku", async (page) => {
        await page.locator("#board button:not(.given)").first().click();
        await page.locator("#keys button").first().click();
      }, "#board :not(.given) > b"],
      ["seek.html", "New picture", "Today’s picture", (page) => page.locator("#board button").first().click(), "#board .found"],
      ["pairs.html", "New set", "Today’s set", (page) => page.locator("#board button").first().click(), "#board .up"],
      ["untangle.html", "New tangle", "Today’s tangle", async (page) => {
        await page.locator("#board button").first().focus();
        for (let n = 0; n < 20; n++) await page.keyboard.press("ArrowLeft"); // all the way to the side, where none of them start
      }, "#board button[style*='left: 7%']"],
      ["calendar.html", "New date", "Today’s date", (page) => button(page, "Hint").click(), "#board .squares svg"],
      ["mystery.html", "New mystery", "Today’s mystery", (page) => page.locator("#board button").first().click(), "#board .no"],
      ["trivia.html", "New questions", "Today’s questions", (page) => page.locator("#answers button").first().click(), "#stars .hit, #stars .miss"],
      ["hidden-pictures.html", "New picture", "Today’s picture", (page) => page.locator("#board button").first().click(), "#board .fill"],
    ].find(([address, again, back, begin, left]) => address === GAMES[value]);
  Object.assign(kept, { address, again, back, begin, left });
  await at(page, "2026-12-26T10:00:00-05:00");
});

Then("today's puzzle is one tap away from an extra one", async ({ page, kept }) => {
  kept.first = await dealt(page, kept.address);
  await kept.begin(page);
  await expect(page.locator(kept.left)).toHaveCount(1);
  await button(page, kept.again).click();
  await expect(page.locator("#day")).toHaveText(/^An extra one/);
  await expect(page.locator(kept.left)).toHaveCount(0);
  await expect(button(page, kept.back)).toBeVisible();
});

Then("today's puzzle is as they left it", async ({ page, kept }) => {
  kept.second = await dealt(page, kept.address); // also opens the page again
  expect(kept.second).not.toBe(kept.first);
  await button(page, kept.back).click();
  await expect(page.locator("#day")).toHaveText(/^Today’s/);
  await expect(page.locator(kept.left)).toHaveCount(1);
});

Then("the next extra one is a different one", async ({ page, kept }) => {
  await button(page, kept.again).click();
  expect(await dealt(page, kept.address)).not.toBe(kept.second);
});

Then("in Trivia, the second touch doesn't start new questions or answer one", async ({ page, kept }) => {
  // Two quick touches on one spot. The second lands on whatever has come under the finger.
  kept.twice = (box) => page.evaluate(([x, y]) => {
      const touch = () => { const it = document.elementFromPoint(x, y); (it.closest("a, button") || it).dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1, clientX: x, clientY: y })); };
      touch();
      return new Promise((done) => setTimeout(() => { touch(); done(); }, 250));
    }, [box.x + box.width / 2, box.y + box.height / 2]);
  await page.goto("trivia.html");
  for (let n = 0; n < 7; n++) {
    await page.locator(".answers button").first().click();
    await page.waitForTimeout(550);
    await page.locator("#on").scrollIntoViewIfNeeded();
    await kept.twice(await page.locator("#on").boundingBox());
    const saved = await page.evaluate(() => JSON.parse(localStorage.trivia));
    expect([saved.round || 0, saved.answers.length]).toEqual([0, n + 1]);
    await page.waitForTimeout(550);
  }
  await expect(page.locator(".note-done")).toBeVisible();
});

Then("the second touch doesn't press the note's button either, wherever it lands", async ({ page, kept }) => {
  const button = page.locator(".note-done .play").first(), address = page.url();
  await button.scrollIntoViewIfNeeded();
  const box = await button.boundingBox();
  await page.evaluate(([x, y]) => {
    const cover = document.createElement("button"); // the last key of a game, which goes away as the note comes in
    cover.style.cssText = `position:fixed;z-index:999;left:${x - 20}px;top:${y - 20}px;width:40px;height:40px`;
    cover.addEventListener("click", () => cover.remove());
    document.body.append(cover);
  }, [box.x + box.width / 2, box.y + box.height / 2]);
  await kept.twice(box);
  await page.waitForTimeout(400);
  expect(page.url()).toBe(address);
  await follow(page, button);
  expect(page.url()).not.toBe(address);
});
