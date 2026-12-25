// What the app does, not how it looks, so design changes shouldn't break these.
import { readFileSync, readdirSync } from "node:fs";
import { LETTER, letterTo, test, expect, step, follow, serveFolder, OURS, PAGES, DAILY, TABLETOP, nameOf } from "./helpers.mjs";

const today = (page) => page.locator("#today h3"); // the names of today's three
const names = (page) => today(page).allTextContents();
const one = (page, name) => page.locator("#today .one").filter({ has: page.getByRole("heading", { name, exact: true }) });
const tile = (page, title) => page.locator(`[data-menu="${title}"]`);
const sheet = (page) => page.getByRole("dialog");
const done = (page) => sheet(page).getByRole("button", { name: "Done" }).click();
const heart = (area, name) => area.getByRole("button", { name: "Favorite " + name, exact: true });
// Any game on another website, so that taking one off the list doesn't break a test.
const outsideGame = (page) => page.evaluate(() => window.APP.puzzles.find((p) => p.url.startsWith("http") && !p.christmas && p.daily !== false));
let finger; // slides are made with a finger, not a mouse
test.beforeEach(({ browserName }) => { finger = browserName === "chromium"; });
const at = (page, time) => page.clock.setFixedTime(new Date(time));

test("Greeting", async ({ page }) => {
  await at(page, "2027-01-05T09:00:00-05:00");
  await page.goto("./");
  await step(page, "Says good morning at 9 AM", () =>
    expect(page.getByRole("heading", { level: 1 })).toHaveText(/Good\smorning, Amy/));
  await at(page, "2027-01-05T20:00:00-05:00");
  await page.reload();
  await step(page, "Says good evening at 8 PM", () =>
    expect(page.getByRole("heading", { level: 1 })).toHaveText(/Good\sevening, Amy/));
});

test("Christmas look", async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00");
  await page.goto("./");
  await step(page, "Says Merry Christmas on Christmas Eve", () =>
    expect(page.getByRole("heading", { level: 1 })).toHaveText(/Merry\sChristmas, Amy/));
  await step(page, "Has the Christmas decorations", async () => {
    await expect(page.locator(".arch .festive")).toBeVisible();
    await expect(page.locator(".arch .everyday")).toBeHidden();
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "icons/tab-christmas.png");
    await page.locator(".village").scrollIntoViewIfNeeded();
    await expect(page.locator(".village")).toBeVisible();
  });
  await step(page, "Has a menu of Christmas puzzles", () => expect(tile(page, "Christmas")).toBeVisible());
  await at(page, "2027-02-02T10:00:00-05:00");
  await page.evaluate(() => scrollTo(0, 0));
  await page.reload();
  await step(page, "Goes back to the everyday look by February", async () => {
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "icons/tab-everyday.png");
    await expect(page.locator(".arch .everyday")).toBeVisible();
    await expect(page.locator(".arch .festive")).toBeHidden();
    await expect(tile(page, "Christmas")).toHaveCount(0);
  });
});

test("Today's three", async ({ page }) => {
  await at(page, "2027-01-05T09:00:00-05:00");
  await page.goto("./");
  const first = await names(page);
  await step(page, "A warm-up, a thinker and a wind-down", async () => {
    await expect(page.locator("#today .meta")).toHaveText([/^A warm-up, \d+\smin$/, /^A thinker, \d+\smin$/, /^A wind-down, \d+\smin$/]);
  });
  await step(page, "They stay the same all day", async () => {
    await at(page, "2027-01-05T21:00:00-05:00");
    await page.reload();
    await expect(today(page)).toHaveText(first);
  });
  await step(page, "They're all new the next day", async () => {
    await at(page, "2027-01-06T09:00:00-05:00");
    await page.reload();
    await expect(today(page)).toHaveCount(3);
    expect((await names(page)).filter((name) => first.includes(name))).toEqual([]);
  });
});

test("Special days", async ({ page }) => {
  await page.goto("./");
  const days = Object.entries(await page.evaluate(() => window.APP.specialDays || {}));
  for (const [day, name] of days) {
    await at(page, `2026-${day}T10:00:00-05:00`);
    await page.reload();
    await step(page, `${day} has ${name}`, () => expect(one(page, day === "01-01" ? "Clock Hunt" : name)).toHaveCount(1)); // Hide and Seek, by its name for the day
  }
});

test("Every puzzle in sight @tablet", { tag: "@android" }, async ({ page }) => {
  await at(page, "2027-02-02T10:00:00-05:00");
  await page.goto("./");
  const shelf = page.locator("#shelf"), icon = (name) => shelf.getByRole("link", { name, exact: true });
  await step(page, "Each of our games is there once, under its kind, and no other website is", async () => {
    const wanted = await page.evaluate(() => window.APP.puzzles.filter((p) => !p.christmas && !/^http/.test(p.url)).map((p) => p.url).sort());
    expect((await shelf.getByRole("link").evaluateAll((all) => all.map((a) => a.getAttribute("href").replace("./", "")))).sort()).toEqual(wanted);
  });
  await step(page, "One tap opens a game", async () => {
    await follow(page, icon("Trivia"));
    await expect(page.locator("h1")).toHaveText("Trivia");
  });
  await step(page, "One that's finished today has a check mark, for the eye and the ear", async () => {
    await page.evaluate(() => window.daily.finish("trivia.html"));
    await page.goto("./");
    const trivia = shelf.getByRole("link", { name: "Trivia finished today" });
    await expect(trivia.locator(".picture svg").last()).toBeVisible();
    await expect(shelf.locator(".got")).toHaveCount(1);
  });
  await step(page, "And doesn't tomorrow", async () => {
    await at(page, "2027-02-03T10:00:00-05:00");
    await page.reload();
    await expect(shelf.locator(".icon").first()).toBeVisible();
    await expect(shelf.locator(".got")).toHaveCount(0);
  });
  await step(page, "The games on other websites are together in a menu of their own", async () => {
    await tile(page, "Other websites").click();
    const count = await page.evaluate(() => window.APP.puzzles.filter((p) => !p.christmas && /^http/.test(p.url)).length);
    await expect(sheet(page).locator(".site")).toHaveCount(count);
  });
});

test("A new home page beside files saved before it", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await step(page, "An older list of puzzles, that doesn't say which are warm-ups", async () => {
    await page.route("**/puzzles.js", async (route) => { const r = await route.fetch(); await route.fulfill({ response: r, body: (await r.text()).replace(/when: "[a-z-]+",/g, "") }); });
    await page.goto("./");
    await expect(today(page)).toHaveCount(3);
    await page.unroute("**/puzzles.js");
  });
  await step(page, "An older page, without the places for the new parts", async () => {
    await page.route("**/", async (route) => {
      const r = await route.fetch();
      await route.fulfill({ response: r, body: (await r.text()).replace(/<div id="shelf"[^>]*><\/div>/, "").replace(/<button id="garden"[^>]*><\/button>/, "").replace('<div id="tiles"', '<button id="garden" class="garden" type="button" hidden></button><div id="tiles"')
        .replace('<div id="pick" hidden></div>', "").replace('<section class="pick">', '<a id="pick" class="tile pick-tile" hidden></a><section class="pick">') });
    });
    await page.route("**/pick.js", (route) => route.fulfill({ contentType: "text/javascript", body: 'window.PICKS = [{ from: "2020-01-01", days: 9999, game: "Trivia" }]' }));
    await page.evaluate(() => localStorage.setItem("garden", '{"20800":1}'));
    await page.goto("./");
    await expect(today(page)).toHaveCount(3);
    const garden = await page.locator("#garden").boundingBox(), three = await page.locator("#today").boundingBox();
    expect(garden.y).toBeGreaterThan(three.y + three.height);
    await expect(page.locator("#pick").getByRole("button")).toContainText("Trivia");
    await expect(page.locator(".icon").first()).toBeVisible();
    await page.unroute("**/");
  });
  await step(page, "An older garden", async () => {
    await page.route("**/garden.js", async (route) => { const r = await route.fetch(); await route.fulfill({ response: r, body: (await r.text()).replace("fillMeadow: fillMeadow,", "") }); });
    await page.goto("./");
    await expect(today(page)).toHaveCount(3);
  });
  expect(errors).toEqual([]);
});

test("Surprise me", { tag: "@tablet" }, async ({ page }) => {
  await at(page, "2027-05-20T10:00:00-04:00");
  await page.goto("./");
  const surprise = button(page, "Surprise me"), here = () => page.evaluate(() => location.pathname.split("/").pop() + location.search);
  const ours = await page.evaluate(() => window.APP.puzzles.filter((p) => !p.christmas && !/^http/.test(p.url)).map((p) => p.url));
  const seen = [];
  await step(page, "The button opens one of our own games, never another website", async () => {
    await surprise.click();
    await page.waitForURL((url) => !url.pathname.endsWith("/"));
    seen.push(await here());
    expect(ours).toContain(seen[0]);
  });
  await step(page, "Each time it's one that hasn't been opened today", async () => {
    for (let i = 0; i < 4; i++) {
      await page.goto("./");
      await surprise.click();
      await page.waitForURL((url) => !url.pathname.endsWith("/"));
      seen.push(await here());
    }
    expect(new Set(seen).size).toBe(5);
    for (const url of seen) expect(ours).toContain(url);
  });
  const mark = (urls, opened) => page.evaluate(([urls, opened]) => {
    const all = JSON.parse(localStorage.getItem("finished"));
    localStorage.setItem("finished", JSON.stringify({ ...all, urls, opened }));
  }, [urls, opened]);
  await step(page, "With every one opened, it picks one that isn't finished", async () => {
    await page.goto("./");
    await mark(ours.filter((url) => url !== "trivia.html"), ours);
    await page.goto("./");
    await surprise.click();
    await page.waitForURL(/trivia\.html$/);
  });
  await step(page, "And with every one finished, it still opens one", async () => {
    await page.goto("./");
    await mark(ours, ours);
    await page.goto("./");
    await surprise.click();
    await page.waitForURL((url) => !url.pathname.endsWith("/"));
    expect(ours).toContain(await here());
  });
  await step(page, "It works again after going back", async () => {
    await page.goBack();
    await expect(surprise).toBeEnabled();
  });
});

test("Menus", { tag: "@tablet" }, async ({ page }) => {
  await page.goto("./");
  await tile(page, "Words").scrollIntoViewIfNeeded();
  await step(page, "Tapping a menu slides up its puzzles", async () => {
    await tile(page, "Words").click();
    await expect(sheet(page).getByRole("heading", { name: "Words" })).toBeVisible();
  });
  await step(page, "“Done” puts it away", async () => {
    await done(page);
    await expect(sheet(page)).toBeHidden();
  });
  await tile(page, "Pictures and places").click();
  await step(page, "So does pulling it down", async () => {
    await page.waitForTimeout(450); // let it finish sliding up
    const title = await sheet(page).getByRole("heading").first().boundingBox();
    await page.mouse.move(title.x + 20, title.y + 10);
    await page.mouse.down();
    await page.mouse.move(title.x + 20, title.y + 200, { steps: 10 });
    await page.mouse.up();
    await expect(sheet(page)).toBeHidden();
  });
  await tile(page, "Trivia and logic").click();
  await step(page, "So does tapping outside it", async () => {
    await page.waitForTimeout(450);
    await page.mouse.click(195, 20);
    await expect(sheet(page)).toBeHidden();
  });
});

test("Opening a puzzle", { tag: "@tablet" }, async ({ page }) => {
  await at(page, "2027-01-05T09:00:00-05:00");
  await page.goto("./");
  const puzzles = await page.evaluate(() => window.APP.puzzles.filter((p) => p.christmas !== false)); // January 5 is still Christmas here
  await step(page, "Each of today's three opens the puzzle it names", async () => {
    for (const name of await names(page))
      await expect(one(page, name)).toHaveJSProperty("href", new URL(puzzles.find((p) => p.name === name).url, page.url()).href);
  });
  await step(page, "One on another website opens in a new tab", async () => {
    const game = puzzles.find((p) => p.url.startsWith("http"));
    await tile(page, game.group).click();
    const play = sheet(page).getByRole("link", { name: "Play " + game.name, exact: true });
    // Open a stand-in page: a new tab can start loading before the test can intercept it.
    await play.evaluate((a) => { a.href = "about:blank"; });
    const newTab = page.waitForEvent("popup");
    await play.click();
    await (await newTab).close();
    await done(page);
  });
  for (const group of new Set(puzzles.map((p) => p.group))) {
    await step(page, `${group}: every puzzle has a picture and the right link`, async () => {
      await tile(page, group).click();
      for (const p of puzzles.filter((p) => p.group === group)) {
        const row = sheet(page).locator(".puzzle").filter({ hasText: p.short || p.about });
        const link = row.getByRole("link", { name: "Play " + p.name, exact: true });
        await link.scrollIntoViewIfNeeded();
        await expect(link).toHaveJSProperty("href", new URL(p.url, page.url()).href);
        if (p.url.startsWith("http")) await expect(link).toHaveAttribute("target", "_blank");
        expect(await row.locator(".picture").innerHTML()).not.toBe("");
      }
      await done(page);
    });
  }
});

test("A drawing that isn't there", async ({ page }) => {
  // A mistyped name, or a new puzzle that arrives before its drawing.
  await page.route("**/puzzles.js", async (route) => {
    const answer = await route.fetch();
    await route.fulfill({ response: answer, body: await answer.text() + '\nwindow.APP.puzzles.forEach(function (p, i) { p.picture = i % 2 ? "jigsww" : "🐢"; });' });
  });
  await page.goto("./");
  await tile(page, "Words").click();
  await step(page, "Shows a puzzle piece, never the name itself, and emoji still work", async () => {
    const pictures = await sheet(page).locator(".picture").allTextContents();
    expect(new Set(pictures)).toEqual(new Set(["🧩", "🐢"]));
  });
});

test("Favorites", { tag: "@tablet" }, async ({ page }) => {
  await page.goto("./");
  const { name, group } = await page.evaluate(() => window.APP.puzzles.at(-1));
  await tile(page, group).click();
  await step(page, "Tapping a heart saves the puzzle", async () => {
    await heart(sheet(page), name).click();
    await expect(heart(sheet(page), name)).toHaveAttribute("aria-pressed", "true");
  });
  await page.reload();
  await step(page, "It is waiting in favorites next time", async () => {
    await expect(tile(page, "Your favorites")).toContainText("1 puzzle");
    await tile(page, "Your favorites").click();
    await expect(heart(sheet(page), name)).toBeVisible();
  });
  await step(page, "Tapping again removes it", async () => {
    await heart(sheet(page), name).click();
    await done(page);
    await expect(tile(page, "Your favorites")).toContainText("None yet");
  });
});

test("Asking for a puzzle", async ({ page }) => {
  await page.goto("./");
  const ask = () => page.getByRole("button", { name: "Ask for a puzzle" }).click();
  const box = page.getByLabel("paste a link to a puzzle you found");
  await step(page, "Plain words become a text message to send", async () => {
    // Catch the message link instead of leaving for the Messages app.
    await page.evaluate(() => document.addEventListener("click", (e) => {
      const link = e.target.closest('a[href^="sms:"]');
      if (link) { e.preventDefault(); window.textMessage = link.href; }
    }, true));
    await ask();
    await box.fill("Something with birds & flowers");
    await page.getByRole("button", { name: /^Text it to/ }).click();
    expect(await page.evaluate(() => window.textMessage)).toBe(
      "sms:?&body=" + encodeURIComponent("Could you add this to my puzzles? Something with birds & flowers"));
  });
  await step(page, "A link offers to add it, with a name filled in", async () => {
    await box.fill("Try this one: https://www.birdpuzzles.example/daily.");
    await expect(page.getByLabel("What should we call it?")).toHaveValue("Birdpuzzles");
  });
  await step(page, "It goes straight into her favorites", async () => {
    await page.getByLabel("What should we call it?").fill("Daily Birds");
    await page.getByRole("button", { name: "Add it to my favorites" }).click();
    await page.getByRole("button", { name: "See my favorites" }).click();
    await expect(sheet(page).getByRole("link", { name: "Play Daily Birds" })).toHaveAttribute("href", "https://www.birdpuzzles.example/daily");
  });
  await page.reload();
  await step(page, "And is still there next time", async () => {
    await tile(page, "Your favorites").click();
    await expect(sheet(page).getByText("Daily Birds")).toBeVisible();
  });
  await done(page);
  await step(page, "A puzzle the app already has isn't added twice", async () => {
    const game = await outsideGame(page);
    await ask();
    await box.fill(game.url);
    await page.getByRole("button", { name: "Add it to my favorites" }).click();
    await expect(sheet(page).getByText(`${game.name} is in your favorites now.`)).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("added")).length)).toBe(1);
  });
});

test("Something not working? writes a text that says which phone it is", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "userAgent", { get: () => "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1" }));
  await page.goto("./");
  await page.evaluate(() => document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="sms:"]');
    if (link) { e.preventDefault(); window.textMessage = decodeURIComponent(link.href); }
  }, true));
  await button(page, "Options").click();
  await sheet(page).getByRole("button", { name: "Something not working?" }).click();
  const words = await page.evaluate(() => window.textMessage);
  expect(words).toMatch(/^sms:\?&body=Something isn’t working in my puzzles \(iPhone, Chrome\)\. What happened: $/);
});

test("Something not working? on an Android tablet lets them pick how to send it", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "userAgent", { get: () => "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36" });
    navigator.share = async (what) => { window.sent = what.text; };
  });
  await page.goto("./");
  await button(page, "Options").click();
  await sheet(page).getByRole("button", { name: "Something not working?" }).click();
  expect(await page.evaluate(() => window.sent)).toBe("Something isn’t working in my puzzles (Android, Chrome). What happened: ");
});

test("Holding a button doesn't select its words", async ({ page }) => {
  for (const address of PAGES) await step(page, nameOf(address), async () => {
    await page.goto(address);
    await settled(page);
    expect(await page.locator("button").evaluateAll((all) => all.filter((b) => getComputedStyle(b).userSelect !== "none" && getComputedStyle(b).webkitUserSelect !== "none").length)).toBe(0);
  });
});

test("Menus have our own games first, then the ones on other websites", async ({ page }) => {
  await page.goto("./");
  const menus = await page.evaluate(() => [...document.querySelectorAll("[data-menu]")].map((b) => b.dataset.menu).filter((name) => window.APP.puzzles.some((p) => p.group === name)));
  for (const name of menus) await step(page, name, async () => {
    await tile(page, name).click();
    const away = await sheet(page).locator(".puzzle").evaluateAll((all) => all.map((row) => !!row.querySelector(".site")));
    expect(away).toEqual([...away].sort((a, b) => a - b));
    await expect(sheet(page).getByRole("heading", { name: "On other websites" })).toHaveCount(away.includes(true) && away.includes(false) ? 1 : 0);
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toBeHidden();
  });
});

test("The clues stay in sight on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 560 });
  await page.goto("mystery.html");
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect(page.locator("#clues button").last()).toBeInViewport({ ratio: 1 });
  await page.locator("#board button").last().click(); // the clues never cover what's being tapped
  await expect(page.locator("#board button").last()).toHaveAttribute("aria-label", /no|not|✕/i);
});

test("A different three each day", async ({ page }) => {
  test.slow();
  await at(page, "2027-04-01T10:00:00-05:00"); // a stretch with no special days or holidays
  await page.goto("./");
  const daily = await page.evaluate(() => window.APP.puzzles.filter((p) => p.daily !== false && !p.christmas && !p.url.startsWith("http")).map((p) => p.name));
  const days = [];
  await step(page, "Three weeks of them", async () => {
    for (let day = 1; day <= 21; day++) {
      await at(page, Date.UTC(2027, 3, day, 17));
      await page.reload();
      await expect(today(page)).toHaveCount(3);
      days.push(await names(page));
    }
  });
  await step(page, "Every daily puzzle of ours gets its turn, and no other website does", () => expect([...new Set(days.flat())].sort()).toEqual(daily.sort()));
  await step(page, "None comes two days running", () => expect(days.filter((three, i) => i && three.some((name) => days[i - 1].includes(name)))).toEqual([]));
  await step(page, "The same three never meet twice", () => expect(new Set(days.map(String)).size).toBe(days.length));
});

test.describe("On a computer", () => {
  test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1, userAgent: "Mozilla/5.0 (Windows NT 10.0)" });

  test("Desktop layout", async ({ page }) => {
    await page.goto("./");
    await step(page, "Today's three and the puzzles sit side by side", async () => {
      const left = await page.locator(".today").boundingBox(), right = await page.locator(".pick").boundingBox();
      expect(right.x).toBeGreaterThan(left.x + left.width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
    await step(page, "Today's three stay in view while the list goes by", async () => {
      await page.evaluate(() => scrollTo(0, 400));
      await expect(page.locator("#today .one").first()).toBeInViewport({ ratio: 1 });
      await page.evaluate(() => scrollTo(0, 0));
    });
    await step(page, "Menus open in the middle of the screen", async () => {
      await tile(page, "Words").click();
      await page.waitForTimeout(450);
      const box = await sheet(page).boundingBox();
      expect(Math.abs(box.x + box.width / 2 - 640)).toBeLessThan(10);
      expect(box.y).toBeGreaterThan(20);
      expect(box.y + box.height).toBeLessThan(780);
    });
    await step(page, "The Escape key closes them", async () => {
      await page.keyboard.press("Escape");
      await expect(sheet(page)).toBeHidden();
    });
  });
});

// With today's finished, every tap on "New" gives another one.
const alreadyFinished = (page, address) => page.addInitScript((address) => {
  const now = new Date();
  localStorage.setItem("finished", JSON.stringify({ day: Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000, urls: [address] }));
}, address);

// Every place a word can be read in the grid, in all eight directions, as lists of cells.
const findWord = (letters, word) => letters.flatMap((_, cell) => [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]].map(([down, right]) => {
  const row = Math.floor(cell / 8) + down * (word.length - 1), col = cell % 8 + right * (word.length - 1);
  if (row < 0 || row > 7 || col < 0 || col > 7) return null;
  const cells = [...word].map((_, i) => cell + i * (down * 8 + right));
  return cells.every((c, i) => letters[c] === word[i]) ? cells : null;
}).filter(Boolean));

test("Christmas word search", { tag: "@tablet" }, async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00");
  await page.goto("./");
  await step(page, "Is one of today's three on Christmas Eve, and opens in the app", async () => {
    await follow(page, one(page, "Christmas Word Search"));
    await expect(page.getByRole("heading", { name: "Christmas Word Search" })).toBeVisible();
    await expect(page.locator("#letters button")).toHaveCount(64); // the letters arrive just after the page
    await settled(page);
  });
  const letter = (cell) => page.locator(`#letters [data-cell="${cell}"]`);
  const words = await page.locator("#words li").allTextContents();
  const letters = await page.locator("#letters button").allTextContents();
  const ends = (word) => {
    const cells = findWord(letters, word)[0];
    return [cells[0], cells.at(-1)];
  };
  await step(page, "Sliding across a word finds it", async () => {
    const [from, to] = ends(words[0]);
    const a = await letter(from).boundingBox(), b = await letter(to).boundingBox();
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 });
    await page.mouse.up();
    await expect(page.locator("#words .got")).toHaveText([words[0]]);
  });
  await step(page, "Tapping the first and last letters works too", async () => {
    for (const cell of ends(words[1])) await letter(cell).click();
    await expect(page.locator("#words .got")).toHaveCount(2);
  });
  await page.reload();
  await step(page, "Remembers what she has found", () => expect(page.locator("#words .got")).toHaveCount(2));
  await step(page, "The hint circles a first letter", async () => {
    await page.getByRole("button", { name: "Hint" }).click();
    await expect(page.locator("#letters .nudge")).toHaveCount(1);
  });
  await step(page, "Finding them all says Merry Christmas", async () => {
    for (const word of words.slice(2)) for (const cell of ends(word)) await letter(cell).click();
    await expect(page.locator("#done strong")).toHaveText("You found them all! Merry Christmas, Amy.");
  });
  await step(page, "The result to share shows which word needed the hint", async () => {
    await page.evaluate(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
    await page.getByRole("button", { name: "Share how it went" }).click();
    expect((await page.evaluate(() => window.shared)).text).toMatch(/^Christmas Word Search, Dec 24\n(?=.*💡)(🎄|💡){8}\nAll 8 words, 1 hint\nhttps?:/);
  });
  await step(page, "There is always another one", async () => {
    await page.getByRole("button", { name: "New word search" }).click();
    await expect(page.locator("#words .got")).toHaveCount(0);
    expect(await page.locator("#words li").allTextContents()).not.toEqual(words);
  });
  await step(page, "The link at the top goes back", async () => {
    await follow(page, page.getByRole("link", { name: "All puzzles" }));
    await expect(today(page).first()).toBeVisible();
  });
});

for (const [season, day] of [["at Christmas", "2026-12-24T10:00:00-05:00"], ["all year", "2027-02-02T10:00:00-05:00"]]) test(`The word search is a fair challenge ${season}`, async ({ page }) => {
  await at(page, day);
  await alreadyFinished(page, "word-search.html");
  await page.goto("./word-search.html");
  const boards = [];
  for (let i = 0; i < 60; i++) { // "New word search" makes them the same way as each day's own
    boards.push(await page.evaluate(() => [...document.querySelectorAll("#letters button, #words li")].map((x) => x.textContent)));
    await page.locator("#next").evaluate((b) => b.click());
  }
  expect(new Set(boards.map(String)).size).toBe(60);
  const used = { across: 0, backwards: 0, down: 0, up: 0, slanting: 0 };
  for (const board of boards) {
    const letters = board.slice(0, 64), words = board.slice(64), times = {};
    expect(words).toHaveLength(8);
    let slanting = 0;
    for (const word of words) {
      const places = findWord(letters, word);
      expect(places, `${word} can be found, in one place only`).toHaveLength(1);
      const way = { 1: "across", [-1]: "backwards", 8: "down", [-8]: "up" }[places[0][1] - places[0][0]] || "slanting";
      used[way]++;
      if (way === "slanting") slanting++;
      for (const cell of places[0]) times[cell] = (times[cell] || 0) + 1;
    }
    expect(slanting, "most words aren't on a slant").toBeLessThanOrEqual(3);
    expect(Object.values(times).filter((n) => n > 1).length, "words cross and share letters").toBeGreaterThanOrEqual(4);
  }
  for (const way in used) expect(used[way], way).toBeGreaterThan(20);
});

// Finds every word that's left in a word search, by tapping its first and last letters.
async function findAll(page) {
  const letters = await page.locator("#letters button").allTextContents();
  for (const word of await page.locator("#words li:not(.got)").allTextContents()) {
    const cells = findWord(letters, word)[0];
    for (const cell of [cells[0], cells.at(-1)]) await page.locator(`#letters [data-cell="${cell}"]`).click();
  }
}

test("Making a puzzle for someone @tablet", { tag: "@android" }, async ({ page, browser }, info) => {
  await page.addInitScript(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  await page.goto("./");
  await follow(page, page.getByRole("link", { name: "Make a puzzle" }));
  const word = (n) => page.getByLabel(`Word ${n}`, { exact: true }), send = page.getByRole("button", { name: "Send it to someone" }), wrong = page.locator("#wrong");
  await step(page, "The name on this device is already filled in", () => expect(page.getByLabel("From")).toHaveValue("Amy"));
  await step(page, "It says what's missing", async () => {
    await send.click();
    await expect(wrong).toHaveText("Put in at least 4 words.");
    await expect(word(1)).toBeFocused();
  });
  await step(page, "And which word won't work, and why", async () => {
    await word(1).fill("home");
    await word(3).fill("table");
    await word(4).fill("chair");
    for (const [bad, why] of [["grandmother", "too long"], ["ox", "too short"], ["route 66", "Only the letters A to Z"], ["Home", "there twice"], ["homes", "inside"], ["damn", "keep it friendly"], ["emoh", "inside"]]) {
      await word(2).fill(bad);
      await send.click();
      await expect(wrong).toContainText(why);
      await expect(word(2)).toBeFocused();
      await expect(word(2)).toHaveAttribute("aria-invalid", "true");
    }
    expect(await page.evaluate(() => window.shared)).toBeUndefined();
  });
  // Words with others inside them, the same both ways, with an accent, and with a space.
  const words = ["Mom", "Noël", "grape", "cookies", "ice pop", "sunshine", "quilt", "Hannah"], note = "Merry Christmas!\nThere’s pie 🥧 & coffee.";
  await step(page, "Return goes on to the next word", async () => {
    await word(2).fill("");
    await word(1).fill(words[0]);
    await page.keyboard.press("Enter");
    await expect(word(2)).toBeFocused();
    for (const [i, w] of words.entries()) await word(i + 1).fill(w);
    await page.getByLabel("Your note").fill(note);
  });
  await page.reload();
  await step(page, "Nothing is lost by leaving halfway", async () => {
    await expect(word(8)).toHaveValue("Hannah");
    await expect(page.getByLabel("Your note")).toHaveValue(note);
  });
  await send.click();
  const shared = await page.evaluate(() => window.shared);
  await step(page, "It's sent as a link with the whole puzzle inside", () => {
    expect(shared.text).toBe("I made a puzzle. Find the words, and there’s a note inside.");
    expect(shared.url).toMatch(/\/letter\.html#[\w-]+Z$/);
  });

  const { defaultBrowserType, ...device } = info.project.use;
  const theirs = await (await browser.newContext({ ...device, serviceWorkers: "block" })).newPage(); // someone who has never been here
  await theirs.goto(shared.url);
  await step(theirs, "It arrives in an envelope, with no welcome in the way", async () => {
    await expect(theirs.getByRole("heading", { level: 1 })).toHaveText("A puzzle from Amy");
    await expect(theirs.locator("#day")).toHaveText("8 words to find, and a note inside. It came in a link someone sent.");
    await expect(theirs.getByRole("dialog")).toBeHidden();
    await expect(theirs.locator("#write")).toBeHidden();
  });
  await step(theirs, "Opening it shows the grid, with every word in it just once", async () => {
    await theirs.getByRole("button", { name: "Open it" }).click();
    await expect(theirs.locator("#letters button")).toHaveCount(64);
    const letters = await theirs.locator("#letters button").allTextContents(), all = ["MOM", "NOEL", "GRAPE", "COOKIES", "ICEPOP", "SUNSHINE", "QUILT", "HANNAH"];
    expect((await theirs.locator("#words li").allTextContents()).sort()).toEqual([...all].sort());
    for (const w of all) expect(findWord(letters, w), w).toHaveLength(w === [...w].reverse().join("") ? 2 : 1);
  });
  await step(theirs, "A hint helps, and it keeps its place", async () => {
    await button(theirs, "Hint").click();
    await expect(theirs.locator("#letters .nudge")).toHaveCount(1);
    const letters = await theirs.locator("#letters button").allTextContents(), cells = findWord(letters, "QUILT")[0];
    for (const cell of [cells[0], cells.at(-1)]) await theirs.locator(`#letters [data-cell="${cell}"]`).click();
    await theirs.reload();
    await expect(theirs.locator("#words .got")).toHaveText(["QUILT"]);
  });
  await step(theirs, "The note comes out at the end, just as it was written", async () => {
    await expect(theirs.locator(".words-inside")).toHaveCount(0);
    await settled(theirs);
    await findAll(theirs);
    expect(await theirs.locator(".words-inside").textContent()).toBe(note);
    await expect(theirs.locator(".who")).toHaveText("Amy");
  });
  await step(theirs, "It grows a flower, and leaves the word search of the day alone", async () => {
    expect(await theirs.evaluate(() => [JSON.parse(localStorage.getItem("finished")).urls, localStorage.getItem("wordSearch")])).toEqual([["letter.html"], null]);
  });
  await step(theirs, "And they can make one too, starting empty", async () => {
    await theirs.getByRole("link", { name: "Make one of your own" }).click();
    await expect(theirs.getByLabel("Word 1", { exact: true })).toHaveValue("");
  });
  await theirs.context().close();
});

test("Sending a puzzle from a computer that can't share, and trying it first", async ({ page }) => {
  await page.addInitScript(() => {
    delete Navigator.prototype.share;
    Object.defineProperty(navigator, "clipboard", { value: { writeText: (t) => { window.copied = t; return Promise.resolve(); } } });
  });
  await page.goto("letter.html");
  for (const [i, w] of ["tea", "cake", "plate", "spoon"].entries()) await page.getByLabel(`Word ${i + 1}`, { exact: true }).fill(w);
  await step(page, "It's copied instead", async () => {
    await page.locator("#send").click();
    await expect(page.locator("#send")).toHaveText("Copied. Paste it in a message");
    expect(await page.evaluate(() => window.copied)).toMatch(/note inside\.\nhttps?:.*#[\w-]+Z$/);
  });
  await step(page, "Trying it opens it as they'll see it, and coming back keeps the words", async () => {
    await button(page, "Try it first").click();
    await expect(page.locator("#day")).toContainText("This is how it will look.");
    await expect(page.locator("#day")).not.toContainText("someone sent");
    await expect(button(page, "Open it")).toBeVisible();
    await follow(page, page.getByRole("link", { name: "Change it or send it" }));
    await expect(page.getByLabel("Word 1", { exact: true })).toHaveValue("tea");
  });
  await step(page, "Playing it to the end goes back to sending it too", async () => {
    await button(page, "Try it first").click();
    await expect(page.locator("#day")).toContainText("This is how it will look.");
    await button(page, "Open it").click();
    await expect(page.locator("#words li")).toHaveCount(4);
    await settled(page);
    await findAll(page);
    await follow(page, page.getByRole("link", { name: "Back to send it" }));
    await expect(page.getByLabel("Word 1", { exact: true })).toHaveValue("tea");
  });
  await step(page, "On someone else's phone the same link says it was sent", async () => {
    await page.goto(letterTo(["TEA", "CAKE", "PLATE", "SPOON"], "Hello.", "Sam"));
    await expect(page.locator("#day")).toContainText("It came in a link someone sent.");
  });
});

test("A long note keeps the link in one piece", async ({ page }) => {
  await page.addInitScript(() => { Navigator.prototype.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  const longest = () => page.evaluate(() => Math.max(...window.shared.url.split("#")[1].split("-").map((part) => part.length)));
  for (const [name, note] of [["short", "Hi"], ["long", "I love you, and I’m so glad you’re here. ".repeat(8).slice(0, 300).trim()], ["plain", "Merry Christmas and see you at noon with pie. ".repeat(7).slice(0, 300).trim()]]) {
    await page.goto("letter.html");
    for (const [i, w] of ["tea", "cake", "plate", "spoon"].entries()) await page.getByLabel(`Word ${i + 1}`, { exact: true }).fill(w);
    await page.locator("#note").fill(note);
    await page.locator("#send").click();
    await step(page, `A ${name} note has no stretch that an iPhone's Messages would cut`, async () => expect(await longest()).toBeLessThan(260));
    const link = await page.evaluate(() => window.shared.url);
    await follow(page, page.locator(".back"));
    await page.goto(link);
    await step(page, "And the puzzle opens, with the whole note inside", async () => {
      await button(page, "Open it").click();
      await expect(page.locator("#words li")).toHaveCount(4);
      await settled(page);
      await findAll(page);
      expect(await page.locator(".words-inside").textContent()).toBe(note);
    });
  }
  await step(page, "Long ones sent before this still open", async () => {
    await page.goto("./");
    await page.goto(letterTo(["TEA", "CAKE", "PLATE", "SPOON"], "Merry Christmas and see you at noon with pie. ".repeat(6).trim(), "Sam"));
    await expect(page.locator("#day")).toContainText("It came in a link someone sent.");
  });
});

test("A link that got damaged on the way", async ({ page }) => {
  const pack = (what) => "letter.html#" + Buffer.from(JSON.stringify(what)).toString("base64url") + "Z";
  const bad = { "cut short": LETTER.slice(0, -9), "not one of ours": "letter.html#hello", "too few words": letterTo(["ONE"]), "words that aren't words": letterTo(["<b>", "TWO", "THREE", "FOUR"]), "enormous": letterTo(["TEA", "CAKE", "PLATE", "SPOON"], "long ".repeat(2000)), "something else inside": pack({ a: 1 }), "no note": pack([1, "Sam", null, ["TEA", "CAKE", "PLATE", "SPOON"]]) };
  for (const [name, address] of Object.entries(bad)) await step(page, name, async () => {
    await page.goto("about:blank");
    await page.goto(address);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This link got cut short");
    await expect(page.locator("#closed")).toBeHidden();
  });
  await step(page, "A note is only ever words, whatever is in it", async () => {
    await page.goto("about:blank");
    await page.goto(letterTo(["TEA", "CAKE", "PLATE", "SPOON"], "<img src=x onerror=alert(1)>", "<b>Sam</b>"));
    await button(page, "Open it").click();
    await expect(page.locator("#letters button")).toHaveCount(64);
    await settled(page);
    await findAll(page);
    await expect(page.locator(".words-inside")).toHaveText("<img src=x onerror=alert(1)>");
    await expect(page.locator("#done img, #done b, h1 b, h1 img")).toHaveCount(0);
  });
  await step(page, "An old word search left from before an update says to try again", async () => {
    await page.route("**/word-search.js", (route) => route.fulfill({ contentType: "text/javascript", body: "" }));
    await page.goto("about:blank");
    await page.goto(LETTER);
    await button(page, "Open it").click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This didn’t load all the way");
  });
});

test("Links already sent keep opening the same grid", async ({ page }) => {
  await page.goto("letter.html#WzEsIlNhbSIsIldlbGwgZG9uZSwgYWxsIG9mIHlvdS4iLFsiTU9NIiwiR1JBUEUiLCJTVU5TSElORSIsIlFVSUxUIiwiQ09PS0lFUyIsIk5PRUwiXV0Z");
  await button(page, "Open it").click();
  await expect(page.locator("#letters button")).toHaveCount(64);
  await step(page, "Letter for letter", async () => expect((await page.locator("#letters button").allTextContents()).join("")).toBe("MSCUSCECREIKIPOKPIUQNTINUKQUILTGEOEOMEARAOLEONIASCOMMSMPSUNSHINE"));
});

test("Words of all kinds fit together", async ({ page }) => {
  await page.goto("letter.html");
  await page.waitForFunction(() => window.letter && window.letter.build);
  await step(page, "Quickly, for ordinary words, and it never gets stuck on hard ones", async () => {
    const took = await page.evaluate(() => {
      const sets = ["MOM DAD SIS BRO", "HANNAH ANNA OTTO BOB EVE NOON LEVEL CIVIC", "SUNSHINE COOKIES GARDEN PUZZLE COFFEE QUILT HUGS HOME", "KNITTING BIRTHDAY SANDWICH TREASURE LAUGHTER FOOTBALL PANCAKES FESTIVAL"];
      return sets.map((s, i) => { const from = performance.now(), made = window.letter.build(i * 97, s.split(" ")); return [!!made, performance.now() - from]; });
    });
    expect(took.slice(0, 3).map((t) => t[0])).toEqual([true, true, true]);
    for (const [, ms] of took) expect(ms).toBeLessThan(3000);
  });
});

test("Someone's pick on the home page", async ({ page, request }) => {
  const show = (picks) => page.route("**/pick.js", (route) => route.fulfill({ contentType: "text/javascript", body: "window.PICKS = " + JSON.stringify(picks) }));
  const pick = page.locator("#pick"), link = "https://puzzles.wkaiser.com/" + LETTER;
  await show([]);
  await at(page, "2027-01-04T08:00:00-05:00");
  await page.goto("./");
  await step(page, "With none, the page leaves it out", () => expect(pick).toBeHidden());
  await page.unroute("**/pick.js");
  await show([{ from: "2027-01-01", link }, { from: "2027-01-05", days: 2, link: link.replace("#", "?x#"), by: "Aunt Jo" }, { from: "oops", link }, { from: "2027-01-04", link: "javascript:alert(1)" }, null]);
  await page.goto("./");
  await step(page, "One shows from its first day", async () => {
    await expect(pick).toContainText("Wade’s pick");
    await expect(pick).toContainText("A word search with a note inside");
  });
  await step(page, "A newer one takes its place, and it all goes away after its days", async () => {
    await at(page, "2027-01-06T23:00:00-05:00");
    await page.goto("./");
    await expect(pick).toContainText("Aunt Jo’s pick");
    await at(page, "2027-01-07T08:00:00-05:00");
    await page.goto("./");
    await expect(pick).toContainText("Wade’s pick"); // the week-long one still has a day to go
    await at(page, "2027-01-08T08:00:00-05:00");
    await page.goto("./");
    await expect(pick).toBeHidden();
  });
  await step(page, "It opens here, and the home page knows when it's finished", async () => {
    await at(page, "2027-01-04T08:00:00-05:00");
    await page.goto("./");
    await follow(page, pick.getByRole("link"));
    await expect(page.locator("h1")).toHaveText("Wade’s pick");
    await expect(page.locator("#day")).not.toContainText("link");
    await button(page, "Open it").click();
    await expect(page.locator("#letters button")).toHaveCount(64);
    await settled(page);
    await findAll(page);
    await expect(page.locator(".words-inside")).toBeVisible();
    await follow(page, page.getByRole("link", { name: "More puzzles" }));
    await expect(pick).toContainText("You finished it");
  });
  await step(page, "Nobody can pass off a link of their own as a pick", async () => {
    for (const from of ["Wade", "Wade’s pick", "Wade's Picks"]) {
      await page.goto("about:blank");
      await page.goto(letterTo(["TEA", "CAKE", "PLATE", "SPOON"], "Hello", from));
      await expect(page.locator("#day")).toContainText("It came in a link someone sent.");
      await expect(page.locator("h1")).not.toContainText(/pick/i);
    }
  });
  await step(page, "Nor open one early as a pick", async () => {
    await at(page, "2026-12-30T08:00:00-05:00");
    await page.goto("about:blank");
    await page.goto(LETTER);
    await expect(page.locator("h1")).toHaveText("A puzzle from Sam");
  });
  await step(page, "A pick can be a game from the list instead", async () => {
    await page.unroute("**/pick.js");
    await show([{ from: "2026-12-25", days: 1, game: "Krillion Christmas" }, { from: "2026-12-25", days: 1, game: "No such game" }]);
    await at(page, "2026-12-25T08:00:00-05:00");
    await page.goto("./");
    await expect(pick).toContainText("Krillion Christmas");
    await expect(pick).toContainText("Wade’s pick");
    expect((await pick.boundingBox()).y).toBeLessThan((await page.locator("#today").boundingBox()).y);
  });
  await step(page, "It opens on what to know first, then the website", async () => {
    await pick.getByRole("button").click();
    await expect(sheet(page).getByRole("heading", { name: "Wade’s pick" })).toBeVisible();
    await expect(sheet(page)).toContainText("tap Daily Climb");
    await expect(sheet(page).locator(".site")).toContainText("krillionchristmas.com");
    const play = sheet(page).getByRole("link", { name: "Play Krillion Christmas" });
    await expect(play).toHaveAttribute("href", "https://krillionchristmas.com/");
    await play.evaluate((a) => { a.href = "about:blank"; }); // a stand-in page
    const opening = page.waitForEvent("popup");
    await play.click();
    await (await opening).close();
  });
  await step(page, "Saying it's finished shows on the home page, and a flower grows", async () => {
    await sheet(page).getByRole("button", { name: "I finished it" }).click();
    await done(page);
    await expect(pick).toContainText("Finished");
    await expect(page.locator("#garden svg")).toHaveCount(2); // one more than the made puzzle grew
  });
  await step(page, "The day after, it's gone from the top but still in its menu", async () => {
    await at(page, "2026-12-26T08:00:00-05:00");
    await page.goto("./");
    await expect(pick).toBeHidden();
    await tile(page, "Christmas").click();
    await expect(sheet(page).getByRole("link", { name: "Play Krillion Christmas" })).toBeVisible();
  });
  await step(page, "Every pick in the real list can be opened", async () => {
    const window = {};
    new Function("window", await (await request.get("pick.js")).text())(window);
    await page.goto("./");
    for (const p of window.PICKS) {
      expect(p.from).toMatch(/^20\d\d-\d\d-\d\d$/);
      if (p.game) {
        expect((await page.evaluate(() => window.APP.puzzles)).map((one) => one.name)).toContain(p.game);
        continue;
      }
      await page.goto("about:blank");
      await page.goto("letter.html#" + p.link.split("#")[1]);
      await expect(button(page, "Open it")).toBeVisible();
    }
  });
});

test("Putting a pick on the home page, from a phone", async ({ page }) => {
  await at(page, "2027-01-04T08:00:00-05:00");
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: (t) => { window.copied = t; return Promise.resolve(); } } }));
  const old = { from: "2026-12-20", days: 7, link: "https://puzzles.wkaiser.com/" + LETTER }, later = { ...old, from: "2027-01-20" };
  let file = "window.PICKS = " + JSON.stringify([old, later]);
  await page.route("**/pick.js", (route) => route.fulfill({ contentType: "text/javascript", body: file }));
  await step(page, "The page for sending one never mentions it", async () => {
    await page.goto("letter.html");
    await expect(page.getByLabel("First day")).toBeHidden();
  });
  await page.goto("letter.html?pick");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Make a pick");
  for (const [i, w] of ["tea", "cake", "plate", "spoon"].entries()) await page.getByLabel(`Word ${i + 1}`, { exact: true }).fill(w);
  await step(page, "It asks for a sensible number of days", async () => {
    await expect(page.getByLabel("First day")).toHaveValue("2027-01-04");
    await page.getByLabel("How many days").fill("0");
    await button(page, "Copy it for GitHub").click();
    await expect(page.locator("#wrong")).toHaveText("It can stay for 1 to 60 days.");
    await page.getByLabel("How many days").fill("1");
  });
  await step(page, "Then copies the whole file, and says what to do with it", async () => {
    await button(page, "Copy it for GitHub").click();
    await expect(page.getByRole("link", { name: "Open it on GitHub" })).toHaveAttribute("href", "https://github.com/Muddl/puzzle-nook/edit/main/pick.js");
    file = await page.evaluate(() => window.copied);
    const window = {};
    new Function("window", file)(window);
    expect(window.PICKS.map((p) => p.from)).toEqual(["2027-01-20", "2027-01-04"]); // the old one is gone, and the one still to come is kept
  });
  await step(page, "Pasted there, it's on the home page that day only", async () => {
    await page.goto("./");
    await expect(page.locator("#pick")).toContainText("Wade’s pick");
    await at(page, "2027-01-05T08:00:00-05:00");
    await page.goto("./");
    await expect(page.locator("#pick")).toBeHidden();
  });
});

test("No rude words by accident", async ({ page }) => {
  await step(page, "Not on days that once had one", async () => {
    // The words are backwards here, as in word-search.js. Any direction counts.
    for (const [day, word] of [["2027-05-05", "SUNA"], ["2027-05-13", "NMAD"], ["2027-08-25", "NOOC"], ["2028-04-19", "TAWT"]]) {
      await at(page, day + "T10:00:00-04:00");
      await page.goto("word-search.html");
      expect(findWord(await page.locator("#letters button").allTextContents(), word), day).toHaveLength(0);
    }
  });
  await step(page, "Nor inside a word on the list, which could then never be used", async () => {
    const script = await (await page.request.get("word-search.js")).text();
    const never = script.match(/NEVER = \[([^\]]+)/)[1].match(/[A-Z]+/g).flatMap((word) => [word, [...word].reverse().join("")]);
    const listed = script.slice(script.indexOf("CHRISTMAS ="), script.indexOf("SIZE =")).match(/\b[A-Z]{4,8}\b/g);
    expect(listed.length).toBeGreaterThan(200);
    expect(listed.filter((word) => never.some((n) => word.includes(n)))).toEqual([]);
  });
});

test("A finished puzzle says what fits the day", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("name", '"Amy"'));
  for (const [day, wish] of [["2026-12-30", "Merry Christmas"], ["2026-12-31", "Happy New Year’s Eve"], ["2027-01-01", "Happy New Year"], ["2027-01-04", "Happy New Year"],
    ["2027-01-18", "Well done"], ["2027-10-20", "Well done"], ["2027-10-31", "Happy Halloween"]]) await step(page, `${day}: ${wish}`, async () => {
    await at(page, day + "T10:00:00-05:00");
    await page.goto("pieces.html");
    expect(await page.evaluate(() => {
      const box = document.createElement("div");
      window.daily.note(box, { game: "Solitaire", url: "cards.html?game=solitaire", title: "You won!", today: true, result: ["Won"] });
      return box.querySelector("strong").textContent;
    })).toBe(`You won! ${wish}, Amy.`);
  });
});

test("Christmas words in the word search take turns", async ({ page }) => {
  const seen = new Map();
  for (let day = 1; day < 31; day++) { // New Year's Eve has its own words
    await at(page, new Date(Date.UTC(2027, 11, day, 15)).toISOString());
    await page.goto("word-search.html");
    for (const word of await page.locator("#words li").allTextContents()) {
      expect(day - (seen.get(word) ?? -99), `${word}, December ${day}`).toBeGreaterThan(3);
      seen.set(word, day);
    }
  }
});

test("The word search after Christmas", { tag: "@tablet" }, async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00");
  await page.goto("./");
  await step(page, "At Christmas there's only the Christmas one", async () => {
    await tile(page, "Words").click();
    await expect(sheet(page).getByRole("link", { name: "Play Word Search", exact: true })).toHaveCount(0);
  });
  await at(page, "2027-02-02T10:00:00-05:00");
  await page.reload();
  await step(page, "Afterwards there's one with a theme", async () => {
    await tile(page, "Words").click();
    await follow(page, sheet(page).getByRole("link", { name: "Play Word Search", exact: true }));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^(?!Christmas)[A-Z][a-z]+ Word Search$/);
    await expect(page.locator("html")).not.toHaveClass(/christmas/);
    await expect(page.locator("#words li")).toHaveCount(8);
  });
  const theme = await page.getByRole("heading", { level: 1 }).textContent();
  await step(page, "It can be finished and shared like the others", async () => {
    await page.evaluate(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
    const letters = await page.locator("#letters button").allTextContents();
    for (const word of await page.locator("#words li").allTextContents()) {
      const cells = findWord(letters, word)[0];
      for (const cell of [cells[0], cells.at(-1)]) await page.locator(`#letters [data-cell="${cell}"]`).click();
    }
    await expect(page.locator("#done strong")).toHaveText("You found them all! Well done, Amy.");
    await page.getByRole("button", { name: "Share how it went" }).click();
    expect((await page.evaluate(() => window.shared)).text).toMatch(new RegExp(`^${theme}, Feb 2\n🌼{8}\nAll 8 words, no hints\nhttps?:`, "u"));
  });
  await step(page, "Another day has another theme", async () => {
    await at(page, "2027-02-03T10:00:00-05:00");
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Word Search$/);
    await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(theme);
  });
});

test("A word search saved before they got harder", async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00");
  await page.addInitScript(() => localStorage.setItem("wordSearch",
    JSON.stringify({ day: Math.floor(Date.UTC(2026, 11, 24) / 864e5), round: 0, found: [["NUTMEG", 34, 39], ["STAR", 8, 32]], hinted: ["STAR"] })));
  await page.goto("./word-search.html");
  await step(page, "Starts the new puzzle fresh, with no stray marks", async () => {
    await expect(page.locator("#words li")).toHaveCount(8);
    await expect(page.locator("#words .got")).toHaveCount(0);
    await expect(page.locator("#letters .found")).toHaveCount(0);
  });
});

// The pages arrive with a short animation, and only take touches once it has finished.
const settled = (page) => page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all(document.getAnimations().filter((a) => a.effect.getComputedTiming().endTime !== Infinity).map((a) => a.finished.catch(() => {})));
});
const middle = async (thing) => {
  await thing.scrollIntoViewIfNeeded(); // a touch below the bottom of the screen would miss
  const box = await thing.boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, top: box.y };
};
// Slides with a real touch, as on her phone.
async function slide(page, from, to) {
  if (!finger) { // only Chromium lets a test move a finger, so the others use a mouse
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 6 });
    return page.mouse.up();
  }
  const phone = await page.context().newCDPSession(page);
  const touch = (type, p) => phone.send("Input.dispatchTouchEvent", { type, touchPoints: p ? [{ x: p.x, y: p.y }] : [] });
  await touch("touchStart", from);
  for (let i = 1; i <= 6; i++) await touch("touchMove", { x: from.x + (to.x - from.x) * i / 6, y: from.y + (to.y - from.y) * i / 6 });
  await touch("touchEnd");
  await phone.detach();
}
const button = (page, name) => page.getByRole("button", { name, exact: true });
// The button that shows the jigsaw pictures. It says "Another picture" once one is finished.
const choosing = (page) => page.getByRole("button", { name: /^(Pictures|Another picture)$/ });
// The next picture along in the jigsaw's choices.
const anotherPicture = async (page) => {
  await choosing(page).click();
  const all = page.locator(".pictures button"), now = await all.evaluateAll((list) => list.findIndex((b) => b.getAttribute("aria-current")));
  await all.nth((now + 1) % await all.count()).click();
  await expect(all.first()).toBeHidden();
};
const card = (page, number) => page.locator(`[data-card="${number}"]`);
const cardGame = (page, game) => page.evaluate((g) => JSON.parse(localStorage.getItem("cards-" + g)).state, game);
// After a move, cards nobody needs go home one by one, and touches wait until that's done.
const tidied = (page, game) => expect.poll(async () => page.evaluate(([g, s]) =>
  window.CARD_RULES[g.startsWith("solitaire") ? "klondike" : g].tidy(s), [game, await cardGame(page, game)]), { intervals: [20] }).toBeNull();

test("FreeCell", { tag: "@tablet" }, async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00");
  await page.goto("./");
  await step(page, "Opens in the app with all 52 cards", async () => {
    await tile(page, "Cards").click();
    await follow(page, sheet(page).getByRole("link", { name: "Play FreeCell" }));
    await expect(page.getByRole("heading", { name: "FreeCell" })).toBeVisible();
    await expect(page.locator(".card:visible")).toHaveCount(52);
    await settled(page);
  });
  const state = () => cardGame(page, "freecell");
  const solution = async () => page.evaluate((s) => window.CARD_RULES.freecell.solve(s, 40000), await state());
  // Slides the card a move is about to where the move says.
  const play = async (move) => {
    const s = await state(), { cell, col, at: row } = move.from;
    const from = await middle(card(page, cell !== undefined ? s.cells[cell] : s.cols[col][row]));
    const table = await page.locator("#table").boundingBox();
    const place = move.to.home ? 7 : move.to.cell ?? move.to.col;
    const to = { x: table.x + (place + .5) * table.width / 8, y: move.to.col === undefined ? table.y + 25 : table.y + 200 };
    const grab = { x: from.x, y: from.top + 9 }; // the part that shows when other cards lie on it
    await slide(page, grab, { x: grab.x + to.x - from.x, y: grab.y + to.y - from.y });
  };
  let before;
  await step(page, "Tapping a card moves it where it can go", async () => {
    before = await state();
    await card(page, before.cols[0].at(-1)).click();
    await expect.poll(state).not.toEqual(before);
  });
  await step(page, "Undo takes it back", async () => {
    await tidied(page, "freecell");
    await button(page, "Undo").click();
    await expect.poll(state).toEqual(before);
    await expect(button(page, "Undo")).toBeDisabled();
  });
  await step(page, "The hint points at a card", async () => {
    await button(page, "Hint").click();
    await expect(page.locator(".card.nudge")).toHaveCount(1);
    await expect(page.locator("#say")).toHaveText(/^Move the .+ of .+\.$/);
  });
  await step(page, "Sliding a card moves it too", async () => {
    await play((await solution())[0]);
    await expect.poll(state).not.toEqual(before);
  });
  await step(page, "Remembers the game next time", async () => {
    await tidied(page, "freecell");
    const left = await state();
    await page.emulateMedia({ reducedMotion: "reduce" }); // no need to wait for the cards to glide from here on
    await page.reload();
    expect(await state()).toEqual(left);
  });
  await step(page, "Can be played all the way to a win", async () => {
    for (const move of await solution()) {
      const now = JSON.stringify(await state());
      await play(move);
      await expect.poll(async () => JSON.stringify(await state()), { intervals: [20] }).not.toBe(now);
      await tidied(page, "freecell");
    }
    await expect(page.locator("#say strong")).toHaveText("You won! Merry Christmas, Amy.");
  });
  await step(page, "There is always another game", async () => {
    await button(page, "New game").click();
    expect((await state()).homes.reduce((a, b) => a + b)).toBeLessThan(10);
    expect(await solution(), "the new game can be won").toBeTruthy();
  });
});

for (const three of [false, true]) test(`Solitaire plays the ending itself, turning ${three ? "three" : "one"}`, { tag: "@tablet" }, async ({ page }) => {
  const game = three ? "solitaire-three" : "solitaire";
  await at(page, "2026-12-29T10:00:00-05:00");
  // Everything up to the tens is home. Two kings are on the table, and a third hides under the last one.
  // Jacks and queens are still in the pile.
  await page.addInitScript(([key, more]) => localStorage.getItem("cards-" + key) || localStorage.setItem("cards-" + key, JSON.stringify({
    state: { ...more, homes: [10, 10, 10, 10], cols: [[48], [49], [50, 51], [], [], [], []], down: [0, 0, 1, 0, 0, 0, 0], waste: [47, 40, 43], stock: [44, 42, 46, 41, 45], day: 20816, moves: 90 },
    past: [{}], helped: 0 })), [game, three ? { three } : {}]);
  await page.goto("cards.html?game=solitaire" + (three ? "&turn=3" : ""));
  await step(page, "It waits while a card is still face down", async () => {
    await page.waitForTimeout(600);
    expect((await cardGame(page, game)).homes).toEqual([10, 10, 10, 10]);
  });
  await step(page, "Once every card is face up, the rest go home one after another", async () => {
    await card(page, 51).click();
    await expect(page.locator("#say strong")).toHaveText(/^You won!/);
    expect((await cardGame(page, game)).homes).toEqual([13, 13, 13, 13]);
  });
});

test("Solitaire", { tag: "@tablet" }, async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00");
  await page.goto("./");
  await step(page, "Opens in the app with all 52 cards", async () => {
    await tile(page, "Cards").click();
    await follow(page, sheet(page).getByRole("link", { name: "Play Solitaire" }));
    await expect(page.getByRole("heading", { name: "Solitaire" })).toBeVisible();
    await expect(page.locator(".card:visible")).toHaveCount(52);
    await settled(page);
  });
  const state = () => cardGame(page, "solitaire");
  const count = (s) => s.stock.length + s.waste.length + s.cols.flat().length + s.homes.reduce((a, b) => a + b);
  const solution = async () => page.evaluate((s) => window.CARD_RULES.klondike.solve(s, 40000), await state());
  const changed = (before) => expect.poll(state, { intervals: [20] }).not.toEqual(before);
  const turn = async () => {
    const s = await state();
    if (s.stock.length) await card(page, s.stock.at(-1)).click();
    else await button(page, "Go through the cards again").click();
    await changed(s);
  };
  // Slides the card a move is about to where the move says, turning cards over until it shows.
  const play = async (move) => {
    const wanted = move.from.talon;
    while (wanted !== undefined && (await state()).waste.at(-1) !== wanted) await turn();
    const s = await state(), from = await middle(card(page, wanted ?? s.cols[move.from.col][move.from.at]));
    const table = await page.locator("#table").boundingBox();
    const to = { x: table.x + ((move.to.home ? 6 : move.to.col) + .5) * table.width / 7, y: table.y + (move.to.home ? 30 : 160) };
    const grab = { x: from.x, y: from.top + 9 };
    await slide(page, grab, { x: grab.x + to.x - from.x, y: grab.y + to.y - from.y });
    await changed(s);
  };
  await tidied(page, "solitaire");
  const start = await state();
  await step(page, "Tapping the pile turns over a card, and Undo puts it back", async () => {
    await turn();
    expect((await state()).waste).toEqual([start.stock.at(-1)]);
    await button(page, "Undo").click();
    expect(await state()).toEqual(start);
  });
  await step(page, "The hint points the way", async () => {
    await button(page, "Hint").click();
    await expect(page.locator(".nudge")).toHaveCount(1);
    await expect(page.locator("#say")).toHaveText(/^(Move the .+ of .+|Turn over the next card)\.$/);
  });
  await step(page, "Face-down cards stay a secret", async () => {
    const hidden = start.cols.flatMap((col, c) => col.slice(0, start.down[c]));
    expect(hidden.length).toBeGreaterThan(0);
    for (const c of hidden) {
      await expect(card(page, c)).toHaveAccessibleName("Face-down card");
      await expect(card(page, c)).toBeDisabled();
    }
  });
  await step(page, "The pile can be gone through again and again", async () => {
    for (let i = start.stock.length; i > 0; i--) await turn();
    expect((await state()).stock).toEqual([]);
    await button(page, "Hint").click();
    await expect(page.locator(".nudge")).toHaveCount(1);
    await turn();
    expect((await state()).stock).toEqual(start.stock);
  });
  await step(page, "Remembers the game next time", async () => {
    await play((await solution())[0]);
    await tidied(page, "solitaire");
    const left = await state();
    await page.emulateMedia({ reducedMotion: "reduce" }); // no need to wait for the cards to glide from here on
    await page.reload();
    expect(await state()).toEqual(left);
  });
  await step(page, "Can be played all the way to a win", async () => {
    for (const move of await solution()) {
      await play(move);
      await tidied(page, "solitaire");
      const now = await state();
      expect(count(now)).toBe(52);
      if (!now.down.some(Boolean)) break; // every card is face up, so it plays the rest itself
    }
    await expect(page.locator("#say strong")).toHaveText("You won! Merry Christmas, Amy.");
  });
  await step(page, "There is always another game", async () => {
    await button(page, "New game").click();
    expect((await state()).stock.length).toBeGreaterThan(20);
    expect(await solution(), "the new game can be won").toBeTruthy();
  });
});

test("Solitaire, turning three at a time", { tag: "@tablet" }, async ({ page }) => {
  await at(page, "2026-12-29T10:00:00-05:00");
  const state = () => cardGame(page, "solitaire-three");
  let one;
  await step(page, "Solitaire turns one card at a time until someone chooses three", async () => {
    await page.goto("cards.html?game=solitaire");
    await expect(page.getByRole("link", { name: "Turn one card" })).toHaveAttribute("aria-current", "page");
    await tidied(page, "solitaire");
    one = await cardGame(page, "solitaire");
    await card(page, one.stock.at(-1)).click();
    await expect.poll(async () => (await cardGame(page, "solitaire")).waste.length).toBe(1);
    one = await cardGame(page, "solitaire");
    await follow(page, page.getByRole("link", { name: "Turn three" }));
    await expect(page.getByRole("link", { name: "Turn three" })).toHaveAttribute("aria-current", "page");
    await settled(page);
    await tidied(page, "solitaire-three");
  });
  const start = await state(), solve = async () => page.evaluate((s) => window.CARD_RULES.klondike.solve(s, 40000), await state());
  const turn = async () => {
    const s = await state();
    if (s.stock.length) await card(page, s.stock.at(-1)).click();
    else await button(page, "Go through the cards again").click();
    await expect.poll(state, { intervals: [20] }).not.toEqual(s);
  };
  await step(page, "Three cards turn over, side by side, and only the top one can be played", async () => {
    await turn();
    const { waste } = await state();
    expect(waste).toEqual(start.stock.slice(-3).reverse());
    await settled(page);
    const across = [];
    for (const c of waste) across.push((await card(page, c).boundingBox()).x);
    expect(across[1]).toBeGreaterThan(across[0] + 8);
    expect(across[2]).toBeGreaterThan(across[1] + 8);
    await expect(card(page, waste[0])).toBeDisabled();
    await expect(card(page, waste[1])).toBeDisabled();
    await expect(card(page, waste[2])).toBeEnabled();
    await button(page, "Undo").click();
    expect(await state()).toEqual(start);
  });
  await step(page, "Going round again gives the same threes", async () => {
    for (let i = 0; i < Math.ceil(start.stock.length / 3); i++) await turn();
    expect((await state()).stock).toEqual([]);
    await turn();
    expect((await state()).stock).toEqual(start.stock);
  });
  await step(page, "The game that turns one card is just as it was left", async () => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await follow(page, page.getByRole("link", { name: "Turn one card" }));
    expect(await cardGame(page, "solitaire")).toEqual(one);
    await follow(page, page.getByRole("link", { name: "Turn three" }));
    expect((await state()).stock).toEqual(start.stock);
  });
  await step(page, "Following the hints wins it", async () => {
    expect(await solve(), "today's can be won").toBeTruthy();
    for (let i = 0; i < 400; i++) {
      const s = await state();
      if (s.homes.every((h) => h === 13)) break;
      await button(page, "Hint").click();
      const words = await page.locator("#say").textContent();
      if (/^Turn over the next three|^Tap the circle/.test(words)) { await turn(); continue; }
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
      await expect.poll(state, { intervals: [20] }).not.toEqual(s);
      await expect.poll(async () => (await state()).homes.every((h) => h === 13) || await page.evaluate((s) => !window.CARD_RULES.klondike.tidy(s) && s.down.some(Boolean), await state()), { intervals: [20] }).toBeTruthy();
    }
    await expect(page.locator("#say strong")).toHaveText(/^You won!/);
  });
});

test("Scorpion", { tag: "@tablet" }, async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00");
  await page.goto("./");
  await step(page, "Opens in the app with all 52 cards", async () => {
    await tile(page, "Cards").click();
    await follow(page, sheet(page).getByRole("link", { name: "Play Scorpion" }));
    await expect(page.getByRole("heading", { name: "Scorpion" })).toBeVisible();
    await expect(page.locator(".card:visible")).toHaveCount(52);
    await settled(page);
  });
  const state = () => cardGame(page, "scorpion");
  const count = (s) => s.stock.length + s.cols.flat().length + s.homes.reduce((a, b) => a + b);
  const solution = async () => page.evaluate((s) => window.CARD_RULES.scorpion.solve(s, 40000), await state());
  const touch = (number) => card(page, number).click({ position: { x: 14, y: 6 } }); // the part that shows when other cards lie on it
  const start = await state();
  await step(page, "Face-down cards stay a secret", async () => {
    const hidden = start.cols.flatMap((col, c) => col.slice(0, start.down[c]));
    expect(hidden.length).toBe(12);
    for (const c of hidden) {
      await expect(card(page, c)).toHaveAccessibleName("Face-down card");
      await expect(card(page, c)).toBeDisabled();
    }
  });
  await step(page, "A card that can't move says where it goes", async () => {
    const stuck = await page.evaluate((s) => s.cols.flatMap((col, c) => col.filter((card, at) => at >= s.down[c] && card < 48 && col[at - 1] !== card + 4 && !window.CARD_RULES.scorpion.best(s, { col: c, at })))[0], start);
    await touch(stuck);
    await expect(page.locator("#say")).toHaveText(/^The .+ of (\w+) goes on the .+ of \1, once nothing is on top of that one\.$/);
    expect(await state()).toEqual(start);
  });
  await step(page, "A card slides over with everything on top of it, and Undo puts them back", async () => {
    const move = await page.evaluate((s) => window.CARD_RULES.scorpion.moves(s).filter((m) => !m.from.stock).sort((a, b) => (s.cols[b.from.col].length - b.from.at) - (s.cols[a.from.col].length - a.from.at))[0], start);
    const { col, at } = move.from, pile = start.cols[col].slice(at);
    const from = await middle(card(page, pile[0])), table = await page.locator("#table").boundingBox();
    const grab = { x: from.x, y: from.top + 9 }, x = table.x + (move.to.col + .5) * table.width / 7;
    await slide(page, grab, { x: grab.x + x - from.x, y: grab.y + 20 });
    await expect.poll(async () => (await state()).cols[move.to.col]).toEqual([...start.cols[move.to.col], ...pile]);
    await button(page, "Undo").click();
    expect(await state()).toEqual(start);
  });
  await step(page, "The last three cards go on the first three columns", async () => {
    await page.getByRole("button", { name: "Deal the last three cards" }).click();
    await expect.poll(async () => (await state()).stock).toEqual([]);
    expect((await state()).cols.slice(0, 3).map((col) => col.at(-1))).toEqual(start.stock);
    await button(page, "Undo").click();
    expect(await state()).toEqual(start);
  });
  await step(page, "The hint points the way", async () => {
    await button(page, "Hint").click();
    await expect(page.locator(".nudge")).toHaveCount(1);
    await expect(page.locator("#say")).toHaveText(/^(Move the .+ of .+|Deal the last three cards)\.$/);
  });
  await step(page, "Remembers the game next time", async () => {
    const [first] = await solution();
    await touch(first.from.stock ? start.stock.at(-1) : start.cols[first.from.col][first.from.at]);
    await tidied(page, "scorpion");
    const left = await state();
    expect(left).not.toEqual(start);
    await page.emulateMedia({ reducedMotion: "reduce" }); // no need to wait for the cards to glide from here on
    await page.reload();
    expect(await state()).toEqual(left);
  });
  await step(page, "Can be played all the way to a win", async () => {
    for (const move of await solution()) {
      const s = await state();
      if (move.from.stock) await card(page, s.stock.at(-1)).click();
      else await touch(s.cols[move.from.col][move.from.at]);
      await expect.poll(state, { intervals: [20] }).not.toEqual(s);
      await tidied(page, "scorpion");
      expect(count(await state())).toBe(52);
    }
    await expect(page.locator("#say strong")).toHaveText("You won! Merry Christmas, Amy.");
  });
  await step(page, "There is always another game", async () => {
    await button(page, "New game").click();
    expect((await state()).stock.length).toBe(3);
    expect(await solution(), "the new game can be won").toBeTruthy();
  });
});

test("Scorpion is never one of today's three", async ({ page }) => {
  await at(page, "2026-12-25T10:00:00-05:00");
  await page.goto("./");
  await step(page, "Christmas Day has the crossword, Sudoku and a jigsaw", async () => expect(await names(page)).toEqual(["Little Crossword", "Sudoku", "Jigsaw Puzzle"]));
  await step(page, "It's a choice in the menu, and marked as a hard one", async () => {
    expect(await page.evaluate(() => window.APP.puzzles.filter((p) => p.name === "Scorpion").map((p) => [p.daily, p.level]))).toEqual([[false, "A challenge"]]);
  });
});

test("A day's card game stays the same when its rules are tidied up", async ({ page }) => {
  // The last column on four days: Solitaire, Scorpion, and Solitaire turning three. If these change, people who haven't updated yet get a different game.
  await page.goto("cards.html?game=scorpion");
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

test("Scorpion says when there are no more moves", async ({ page }) => {
  // Hearts and spades are home. Once the last three are dealt, no card can go anywhere.
  const run = (from, to, suit) => Array.from({ length: from - to + 1 }, (_, i) => (from - i) * 4 + suit);
  const state = { homes: [0, 0, 13, 13], down: [0, 0, 0, 0, 0, 0, 0], stock: [4, 13, 5], day: 20816, moves: 60,
    cols: [[...run(12, 2, 0), 0], [...run(12, 4, 1), 9], [1], [], [], [], []] };
  await at(page, "2026-12-29T10:00:00-05:00");
  await page.addInitScript((state) => localStorage.setItem("cards-scorpion", JSON.stringify({ state, past: [state], helped: 0 })), state);
  await page.goto("cards.html?game=scorpion");
  await step(page, "It says so, and Undo goes back", async () => {
    await page.getByRole("button", { name: "Deal the last three cards" }).click();
    await expect(page.locator("#say")).toHaveText("No more moves. Undo a few, or start a new game.");
    await button(page, "Undo").click();
    expect((await cardGame(page, "scorpion")).stock.length).toBe(3);
  });
});

test("Card games beside rules saved before Scorpion", async ({ page }) => {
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

test("Leaving today's card game for another, and coming back", async ({ page }) => {
  await at(page, "2026-12-29T10:00:00-05:00");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("cards.html?game=scorpion");
  const state = () => cardGame(page, "scorpion");
  const deal = async () => {
    const box = await page.getByRole("button", { name: "Deal the last three cards" }).boundingBox();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await expect.poll(async () => (await state()).stock).toEqual([]);
  };
  const start = await state();
  await button(page, "Hint").click();
  await deal();
  const left = await state();
  await step(page, "Undo brings a game back, with its own moves to undo", async () => {
    await button(page, "New game").click();
    expect((await state()).day).toBeUndefined();
    await button(page, "Undo").click();
    expect(await state()).toEqual(left);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("cards-scorpion")).helped)).toBe(1);
    await button(page, "Undo").click();
    expect(await state()).toEqual(start);
    await deal();
  });
  await step(page, "Today's game carries on where it was left, even after closing the app", async () => {
    await button(page, "New game").click();
    await deal();
    await page.reload();
    await button(page, "Today’s game").click();
    expect(await state()).toEqual(left);
    await expect(page.locator("#say")).toHaveText("Here’s today’s game, just as you left it.");
    await button(page, "Undo").click();
    expect(await state()).toEqual(start);
  });
});

test("A tap on the card a hint lights up makes the hint's move", async ({ page }) => {
  await at(page, "2026-12-29T10:00:00-05:00");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("cards.html?game=freecell");
  let moved = 0;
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
    moved++;
    await tidied(page, "freecell");
  }
  expect(moved).toBe(20);
});

test("A card slid somewhere it can't go says so", async ({ page }) => {
  await at(page, "2026-12-29T10:00:00-05:00");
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

test("Games that fit on a phone don't slide about", async ({ page }) => {
  for (const [date, when, width, height] of [["2026-12-25T10:00:00-05:00", "Christmas", 390, 664], ["2027-02-02T10:00:00-05:00", "an ordinary day", 390, 664], ["2026-12-25T10:00:00-05:00", "a bigger iPhone", 402, 714]]) {
    await page.setViewportSize({ width, height }); // with Safari's bars showing
    await at(page, date);
    for (const game of ["jigsaw", "word-search", "crossword", "flower-beds", "hidden-pictures", "pairs", "quilt", "saying", "sudoku", "tiles", "untangle", "wreath"]) await step(page, `${game}, ${when}`, async () => {
      await page.goto(game + ".html");
      await settled(page);
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), "nothing to scroll").toBeLessThanOrEqual(0);
    });
  }
});

test("Card games on a phone", async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00");
  const buttons = async () => { const box = await button(page, "Hint").boundingBox(); return box.y + box.height; };
  for (const [game, title] of [["solitaire", "Solitaire"], ["freecell", "FreeCell"], ["peaks", "Tri Peaks"], ["scorpion", "Scorpion"], ["solitaire&turn=3", "Solitaire, turning three"]]) {
    await page.goto("cards.html?game=" + game);
    await settled(page);
    await step(page, `${title}: Undo and Hint are on the screen from the start`, async () => {
      expect(await buttons()).toBeLessThanOrEqual(page.viewportSize().height);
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

for (const [name, width, height] of [["small", 600, 960], ["medium", 800, 1280], ["large", 900, 1440]]) {
  test.describe(() => {
    test.use({ viewport: { width, height }, deviceScaleFactor: 2, userAgent: "Mozilla/5.0 (Linux; Android 14; Tablet) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36" });
    test(`Card games on a ${name} Android tablet`, { tag: "@android" }, async ({ page }) => {
      for (const [game, title] of [["solitaire", "Solitaire"], ["freecell", "FreeCell"], ["peaks", "Tri Peaks"], ["scorpion", "Scorpion"]]) {
        await page.setViewportSize({ width, height });
        await page.goto("cards.html?game=" + game);
        await settled(page);
        for (const way of ["upright", "on its side"]) {
          await step(page, `${title} fits the screen ${way}, and a touch works`, async () => {
            if (way === "on its side") await page.setViewportSize({ width: height, height: width });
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
  });
}

test("Tri Peaks", { tag: "@tablet" }, async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00");
  await page.goto("cards.html?game=peaks");
  const state = () => cardGame(page, "peaks");
  const solution = async () => page.evaluate((s) => window.CARD_RULES.peaks.solve(s, 200000), await state());
  const play = async (s, move) => card(page, move === "draw" ? s.stock.at(-1) : s.peaks[move]).click();
  const start = await state();
  await step(page, "Starts with three mountains and a card to match", async () => {
    await settled(page);
    await expect(page.getByRole("heading", { name: "Tri Peaks" })).toBeVisible();
    expect(start.peaks.length).toBe(28);
    await expect(page.locator(".card:visible")).toHaveCount(52);
  });
  await step(page, "A card that doesn’t match stays put, and says what to look for", async () => {
    const wrong = await page.evaluate((s) => s.peaks.findIndex((c, i) => window.CARD_RULES.peaks.open(s, i) && !window.CARD_RULES.peaks.can(s, i)), start);
    await play(start, wrong);
    await expect(page.locator("#say")).toHaveText(/^Look for one higher or lower than/);
    expect(await state()).toEqual(start);
  });
  await step(page, "Turning over a card, and Undo", async () => {
    await play(start, "draw");
    expect((await state()).stock.length).toBe(start.stock.length - 1);
    await button(page, "Undo").click();
    expect(await state()).toEqual(start);
  });
  await step(page, "The hint points at a card", async () => {
    await button(page, "Hint").click();
    await expect(page.locator(".card.nudge")).toHaveCount(1);
  });
  await step(page, "Can be played all the way to a win", async () => {
    for (const move of await solution()) await play(await state(), move);
    await expect(page.locator("#say strong")).toHaveText("You won! Merry Christmas, Amy.");
  });
});

test("Jigsaw", { tag: "@tablet" }, async ({ page }) => {
  await at(page, "2026-12-25T10:00:00-05:00");
  await page.goto("./");
  const pieces = page.locator(".piece"), home = page.locator(".piece.home"), guide = page.locator("#guide");
  await step(page, "Is one of today's three on Christmas Day, with a Christmas picture", async () => {
    await follow(page, one(page, "Jigsaw Puzzle"));
    await expect(pieces).toHaveCount(24);
    await expect(guide).toHaveAttribute("alt", /snow|Christmas/);
    await settled(page);
  });
  // Where a piece belongs on the board, allowing for the piece floating above her finger.
  const target = async (n, sliding) => {
    const board = await page.locator("#board").boundingBox();
    const w = board.width / 6, h = board.height / 4;
    return { x: board.x + (n % 6 + .5) * w, y: board.y + (Math.floor(n / 6) + .5) * h + (sliding && finger ? h * .5 : 0) };
  };
  await step(page, "A piece slid to its place stays there", async () => {
    await slide(page, await middle(pieces.nth(8)), await target(8, true));
    await expect(pieces.nth(8)).toHaveClass(/home/);
  });
  await step(page, "In the wrong place it sits loose, and can be moved again", async () => {
    await slide(page, await middle(pieces.nth(0)), await target(16, true));
    await page.waitForTimeout(300);
    await expect(pieces.nth(0)).not.toHaveClass(/home/);
    await slide(page, await middle(pieces.nth(0)), await target(0, true));
    await expect(pieces.nth(0)).toHaveClass(/home/);
  });
  await step(page, "Tapping a piece and then its place works too", async () => {
    await pieces.nth(15).click();
    const spot = await target(15);
    await page.touchscreen.tap(spot.x, spot.y);
    await expect(home).toHaveCount(3);
  });
  await step(page, "“Place one for me” helps out", async () => {
    await button(page, "Place one for me").click();
    await expect(home).toHaveCount(4);
  });
  await step(page, "Another picture, and bigger pieces", async () => {
    const first = await guide.getAttribute("src");
    await anotherPicture(page);
    await expect(guide).not.toHaveAttribute("src", first);
    await expect(home).toHaveCount(0);
    for (let now; (now = await guide.getAttribute("src")) !== first;) { // round to the first one again
      await anotherPicture(page);
      await expect(guide).not.toHaveAttribute("src", now);
    }
    await button(page, "Bigger pieces").click();
    await expect(pieces).toHaveCount(12);
    await button(page, "Smaller pieces").click();
  });
  await step(page, "The first picture is just as she left it", () => expect(home).toHaveCount(4));
  await page.reload();
  await step(page, "And still is next time", () => expect(home).toHaveCount(4));
  await step(page, "Finishing it shows the whole picture", async () => {
    await settled(page);
    for (let n = 0; n < 24; n++) {
      if (/home/.test(await pieces.nth(n).getAttribute("class"))) continue;
      const from = await middle(pieces.nth(n));
      await slide(page, from, await target(n, true));
      await expect(pieces.nth(n)).toHaveClass(/home/);
    }
    await expect(page.locator("#say strong")).toHaveText("You finished it! Merry Christmas, Amy.");
    await expect(guide).toHaveCSS("opacity", "1");
  });
  await at(page, "2027-02-02T10:00:00-05:00");
  await page.reload();
  await step(page, "The Christmas pictures go away after the season", async () => {
    await expect(guide).not.toHaveAttribute("alt", /snow|Christmas/);
    for (let i = 0; i < 7; i++) {
      const now = await guide.getAttribute("src");
      await anotherPicture(page);
      await expect(guide).not.toHaveAttribute("src", now);
      await expect(guide).not.toHaveAttribute("alt", /snow|Christmas/);
    }
  });
});

// The welcome: a name for this device, then how it works. An iPhone keeps a Home Screen app's memory apart from
// Safari's, so Safari offers the Home Screen first and the installed app does the welcoming.
test.describe("First-time welcome", () => {
  test.use({ firstVisit: true });
  const heading = (page, name) => sheet(page).getByRole("heading", { name });
  const press = (page, name) => sheet(page).getByRole("button", { name, exact: true }).click();
  const nameBox = (page) => sheet(page).getByLabel("What should we call you?");
  const greeting = (page) => page.getByRole("heading", { level: 1, includeHidden: true });
  const fromHomeScreen = (page) => page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));

  for (const [look, day, hello, firstMenu] of [
    ["Christmas look", "2026-12-24T10:00:00-05:00", /Merry\sChristmas/, "Christmas"],
    ["everyday look", "2027-02-02T10:00:00-05:00", /Good\smorning/, "Words"]]) {
    test(`Welcome in the ${look}`, async ({ page }) => {
      await at(page, day);
      await fromHomeScreen(page);
      await page.goto("./");
      await step(page, `Opens by itself the first time (${look})`, async () => {
        await expect(heading(page, "Welcome")).toBeVisible();
        await expect(page.locator("html")).toHaveClass(look === "Christmas look" ? /christmas/ : /^$/);
      });
      await step(page, "Asks for a name without assuming one, and no keyboard pops up", async () => {
        await expect(nameBox(page)).toHaveValue("");
        await expect(greeting(page)).toHaveText(new RegExp("^" + hello.source + "$"));
        await expect(nameBox(page)).not.toBeFocused();
      });
      await step(page, "The greeting uses the name they type", async () => {
        await nameBox(page).fill("Grandma Jo");
        await press(page, "Continue");
        await expect(greeting(page)).toHaveText(new RegExp(hello.source + ", Grandma Jo"));
      });
      await step(page, "Then three short notes on how it works", async () => {
        await expect(heading(page, "How it works")).toBeVisible();
        await expect(sheet(page).getByRole("listitem")).toHaveCount(3);
        await expect(sheet(page).getByRole("button")).toHaveCount(1);
      });
      await step(page, "“Let’s play” shows the puzzles", async () => {
        await press(page, "Let’s play");
        await expect(sheet(page)).toBeHidden();
        await expect(tile(page, firstMenu)).toBeVisible();
      });
      await step(page, "Next time it remembers the name and goes straight in", async () => {
        await page.reload();
        await page.waitForTimeout(1300);
        await expect(sheet(page)).toBeHidden();
        await expect(greeting(page)).toHaveText(/Grandma Jo/);
        await expect(page).toHaveTitle("Grandma Jo’s Puzzles");
      });
    });
  }

  test("The first visit, in motion @tablet", { tag: "@android" }, async ({ page }) => {
    await fromHomeScreen(page);
    await page.addInitScript(() => { // notes everything that moves, however slow the computer
      window.moved = [];
      document.addEventListener("animationstart", (e) => window.moved.push(e.animationName));
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (...how) { window.moved.push(this.id || this.className); return animate.apply(this, how); };
    });
    await page.goto("./");
    const moved = () => page.evaluate(() => window.moved);
    await step(page, "The page puts itself together, then the welcome slides up", async () => {
      await expect(heading(page, "Welcome")).toBeVisible();
      expect(await moved()).toContain("grow-up");
      await expect(page.locator("html")).not.toHaveClass(/arriving/);
    });
    await step(page, "The page behind says hello while the name is typed", async () => {
      await nameBox(page).pressSequentially("Rosie");
      await expect(greeting(page)).toHaveText(/, Rosie$/);
    });
    await step(page, "The next step slides in", async () => {
      await press(page, "Continue");
      expect(await moved()).toContain("sheet-title");
      await expect(heading(page, "How it works")).toBeVisible();
    });
    await step(page, "A little confetti starts things off, and cleans up after itself", async () => {
      await press(page, "Let’s play");
      await expect.poll(moved).toContain("confetti");
      await expect(page.locator(".confetti")).toHaveCount(0, { timeout: 8000 });
    });
    await step(page, "The next visit opens without any of that", async () => {
      await page.reload();
      await expect(today(page).first()).toBeVisible();
      expect(await moved()).not.toContain("grow-up");
    });
  });

  test("The first visit with Reduce Motion on", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await fromHomeScreen(page);
    await page.goto("./");
    await step(page, "The same steps, with nothing moving", async () => {
      await press(page, "Continue");
      await press(page, "Let’s play");
      await page.waitForTimeout(400);
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    });
  });

  test("Skipping the welcome", async ({ page }) => {
    await fromHomeScreen(page);
    await page.goto("./");
    await step(page, "Tapping beside it goes straight to the puzzles, with a greeting that needs no name", async () => {
      await expect(heading(page, "Welcome")).toBeVisible();
      await expect(sheet(page).getByRole("button")).toHaveCount(1);
      await page.mouse.click(200, 20);
      await expect(sheet(page)).toBeHidden();
      await expect(greeting(page)).toHaveText(/^Good\s(morning|afternoon|evening)$|^Merry\sChristmas$/);
    });
    await step(page, "It doesn't come back by itself", async () => {
      await page.reload();
      await page.waitForTimeout(1300);
      await expect(sheet(page)).toBeHidden();
    });
    await step(page, "Continuing with no name is fine too", async () => {
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await press(page, "Continue");
      await expect(heading(page, "How it works")).toBeVisible();
      await expect(greeting(page)).not.toHaveText(/,/);
    });
  });

  test("Welcome in Safari", async ({ page }) => {
    await page.goto("./");
    await step(page, "In Safari, the Home Screen steps come first", () =>
      expect(heading(page, "Add to your Home Screen")).toBeVisible());
    await step(page, "“Not now” is the one way on, and leads to the welcome", async () => {
      await expect(sheet(page).getByRole("button")).toHaveCount(1);
      await press(page, "Not now");
      await expect(heading(page, "Welcome")).toBeVisible();
    });
  });

  test("Leaving Safari after installing", async ({ page }) => {
    await page.goto("./");
    await step(page, "Tapping beside the steps puts them away without asking for a name in Safari too", async () => {
      await expect(heading(page, "Add to your Home Screen")).toBeVisible();
      await page.mouse.click(200, 20);
      await page.waitForTimeout(1300);
      await expect(sheet(page)).toBeHidden();
    });
    await step(page, "Coming back in Safari brings the welcome there", async () => {
      await page.reload();
      await expect(heading(page, "Welcome")).toBeVisible();
    });
  });

  test("The name in the games", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("name", '"Grandma Jo"'));
    for (const address of ["word-search.html", "cards.html?game=freecell", "jigsaw.html"]) {
      await page.goto(address);
      await step(page, `${address.split(/[.]/)[0]} knows the chosen name`, async () =>
        expect(await page.evaluate(() => window.APP.name)).toBe("Grandma Jo"));
    }
  });

  test("Caught halfway through an update", async ({ page }) => {
    // Right after a release, a phone can briefly mix new files with ones it saved earlier.
    await page.route("**/look.js", (route) => route.fulfill({ contentType: "text/javascript", body:
      'window.monthDay = () => "02-02"; window.isChristmasSeason = window.dressPage = () => false;' }));
    await page.route((url) => url.pathname === "/", async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(/<div id="drift".*/, "").replace(/<button id="options".*/, "");
      await route.fulfill({ response, body });
    });
    await fromHomeScreen(page);
    await page.goto("./");
    await step(page, "The welcome still works and still closes", async () => {
      await nameBox(page).fill("Amy");
      await press(page, "Continue");
      await press(page, "Let’s play");
      await expect(sheet(page)).toBeHidden();
      await page.reload();
      await expect(greeting(page)).toHaveText(/, Amy/);
    });
  });

  test("Updating an app that is already in use", async ({ page }) => {
    const before = { installShown: "true", favorites: '["FreeCell"]', cardsTest: '{"deal":7}',
      added: '[{"name":"My find","url":"https://example.com/","picture":"🧩","time":"example.com","about":"Added by you."}]' };
    await page.goto("jigsaw.html"); // any page of the site, to fill its storage as the older version did
    await page.evaluate((all) => { localStorage.clear(); Object.entries(all).forEach(([k, v]) => localStorage.setItem(k, v)); }, before);
    await page.goto("./");
    await step(page, "The welcome shows once, even for someone who had the app before", async () => {
      await expect(heading(page, "Welcome")).toBeVisible();
      await nameBox(page).fill("Amy");
      await press(page, "Continue");
      await press(page, "Let’s play");
      await expect(sheet(page)).toBeHidden();
    });
    await step(page, "Favorites and everything else saved are still there", async () => {
      expect(await page.evaluate(() => ({ ...localStorage }))).toMatchObject(before);
      await tile(page, "Your favorites").click();
      await expect(sheet(page).getByRole("listitem").filter({ hasText: "FreeCell" })).toBeVisible();
    });
  });

  test("Welcome with large text and a long name", async ({ page }) => {
    await at(page, "2026-12-24T10:00:00-05:00");
    await fromHomeScreen(page);
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("./");
    await page.evaluate(() => { document.documentElement.style.font = "28px sans-serif"; });
    const fits = async () => {
      const over = () => page.evaluate(() => { const b = document.getElementById("sheet-body"); return Math.max(document.documentElement.scrollWidth - innerWidth, b.scrollWidth - b.clientWidth); });
      await expect.poll(over).toBeLessThanOrEqual(0); // once the step has slid in, however slow the machine is
    };
    await step(page, "The name step fits a small phone", async () => {
      await nameBox(page).fill("Wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww");
      expect((await nameBox(page).inputValue()).length).toBe(20);
      await fits();
    });
    await step(page, "So do the notes, and the longest name", async () => {
      await press(page, "Continue");
      await fits();
      await press(page, "Let’s play");
      await expect(sheet(page)).toBeHidden();
      const h1 = page.locator("h1");
      expect(await h1.evaluate((h) => h.scrollWidth - h.clientWidth)).toBeLessThanOrEqual(0);
    });
  });
});

test.describe("Options", () => {
  const options = (page) => page.getByRole("button", { name: "Options" }).click();
  const toggle = (page) => sheet(page).getByRole("switch", { name: "Little animations" });
  const moving = (page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);

  test("Changing the name", async ({ page }) => {
    await page.goto("./");
    await step(page, "The name can be changed in Options", async () => {
      await options(page);
      await sheet(page).getByLabel("Your name").fill("Rosie");
      await done(page);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(/, Rosie$/);
    });
    await step(page, "“How it works” is there to read again", async () => {
      await options(page);
      await sheet(page).getByRole("button", { name: "How it works" }).click();
      await expect(sheet(page).getByRole("listitem")).toHaveCount(3);
    });
  });

  for (const [look, day, drifting] of [
    ["Christmas look", "2026-12-24T10:00:00-05:00", ".flake"],
    ["everyday look", "2027-02-02T10:00:00-05:00", ".petal"]]) {
    test(`Animations in the ${look}`, async ({ page }) => {
      await at(page, day);
      await page.goto("./");
      await step(page, `${drifting === ".flake" ? "Snowflakes" : "Petals"} drift by (${look})`, async () => {
        await expect(page.locator(".drift " + drifting).first()).toBeVisible();
        await page.waitForTimeout(1500);
        expect(await moving(page)).toBeGreaterThan(0);
      });
      await step(page, "They never get in the way of a tap", async () => {
        await expect(page.locator(".drift")).toHaveCSS("pointer-events", "none");
      });
      await step(page, "One switch in Options stops everything", async () => {
        await options(page);
        await expect(toggle(page)).toHaveAttribute("aria-checked", "true");
        await toggle(page).click();
        await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
        await done(page);
        await expect(sheet(page)).toBeHidden();
        await expect(page.locator(".drift")).toBeHidden();
        expect(await moving(page)).toBe(0);
      });
      await step(page, "It stays off next time", async () => {
        await page.reload();
        await expect(today(page).first()).toBeVisible();
        expect(await moving(page)).toBe(0);
        await expect(page.locator(".drift")).toBeHidden();
      });
      await step(page, "And it can be turned back on", async () => {
        await options(page);
        await toggle(page).click();
        await done(page);
        await expect(sheet(page)).toBeHidden();
        await expect(page.locator(".drift " + drifting).first()).toBeVisible();
      });
    });
  }

  test("With the phone's Reduce Motion on", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("./");
    await step(page, "Animations start off", async () => {
      await expect(today(page).first()).toBeVisible();
      expect(await moving(page)).toBe(0);
    });
    await step(page, "They can still be switched on here", async () => {
      await options(page);
      await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
      await toggle(page).click();
      await done(page);
      await expect(sheet(page)).toBeHidden();
      expect(await moving(page)).toBeGreaterThan(0);
    });
  });
});

// Text sizes from an iPhone's settings: the largest on the normal slider, then two of the larger accessibility sizes.
test.describe("Large text in the phone's settings", () => {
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
  for (const [size, named] of [[23, "large"], [33, "very large"], [53, "the largest"]]) {
    test(`Text set to ${named}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.route("**/styles.css", async (route) => {
        const answer = await route.fetch();
        await route.fulfill({ response: answer, body: await answer.text() + `html{font-size:${size}px}` });
      });
      await page.goto("./");
      await step(page, "The words really are bigger", async () => {
        expect(await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize))).toBeGreaterThan(22);
      });
      await step(page, "The home page fits", async () => expect(await sticksOut(page)).toEqual([]));
      await step(page, "Options fits, and the switch is clear of its words", async () => {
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
      await step(page, "A menu of puzzles fits", async () => {
        await page.locator("[data-menu]").first().click();
        await settled(page);
        expect(await sticksOut(page)).toEqual([]);
        await done(page);
      });
      for (const address of PAGES) {
        await step(page, `${nameOf(address)} fits`, async () => {
          await page.goto(address);
          await settled(page);
          await expect.poll(() => sticksOut(page)).toEqual([]); // Safari's engine can still be drawing in its letters
        });
      }
      await step(page, "The jigsaw pictures to choose from fit, two across", async () => {
        await page.goto("jigsaw.html");
        await choosing(page).click();
        await settled(page);
        expect(await sticksOut(page)).toEqual([]);
        const [one, two] = await page.locator(".pictures img").evaluateAll((all) => all.slice(0, 2).map((i) => i.getBoundingClientRect().width));
        expect(Math.abs(one - two)).toBeLessThan(2);
      });
    });
  }
});

test.describe("Home Screen guide", () => {
  test.use({ firstVisit: true });
  const guide = (page) => sheet(page).getByRole("heading", { name: "Add to your Home Screen" });

  test("Adding it to an iPhone", async ({ page }) => {
    await page.goto("./");
    await step(page, "Slides up on her first visit", async () => {
      await expect(guide(page)).toBeVisible();
      await expect(sheet(page).getByRole("listitem").last()).toHaveText("Tap Add");
    });
    await step(page, "Once it's put away, it doesn't come back by itself", async () => {
      await page.evaluate(() => localStorage.setItem("welcomed", "true"));
      await button(page, "Not now").click();
      await expect(sheet(page)).toBeHidden();
      await page.reload();
      await page.waitForTimeout(1300);
      await expect(sheet(page)).toBeHidden();
    });
    await step(page, "It can be opened again from the bottom of the page", async () => {
      await page.getByRole("button", { name: "Add to your Home Screen" }).click();
      await expect(guide(page)).toBeVisible();
    });
  });

  for (const [version, first] of [[18, "Tap the Share button"], [26, "Tap the three dots"], [27, "Tap the three lines"]]) {
    test.describe(() => {
      test.use({ userAgent: `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${version}.0 Mobile/15E148 Safari/604.1` });
      test(`Steps for iOS ${version}`, async ({ page }) => {
        await page.goto("./");
        await step(page, `iOS ${version} starts with “${first}”`, () =>
          expect(sheet(page).getByRole("listitem").first()).toContainText(first));
        if (version === 26) await step(page, "The button in the list can say More or View More", () =>
          expect(sheet(page).getByRole("listitem").nth(2)).toContainText("It may just say More."));
      });
    });
  }

  // Chrome and Firefox keep Share beside the address on every iPhone, whatever Safari does. On an iPad they can ask for the computer version of a page.
  for (const [browser, userAgent] of [
    ["Chrome", "Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1"],
    ["Firefox", "Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/146.0 Mobile/15E148 Safari/604.1"],
    ["Chrome on an iPad", "Mozilla/5.0 (iPad; CPU OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.7499.92 Version/26.2 Safari/605.1.15"],
  ]) {
    test.describe(() => {
      test.use({ userAgent });
      test(`Steps for ${browser}`, async ({ page }) => {
        await page.goto("./");
        const steps = sheet(page).getByRole("listitem");
        await step(page, "Share is at the end of the web address", () => expect(steps.first()).toHaveText("Tap the Share buttonIt’s at the end of the web address."));
        await step(page, "Then Add to Home Screen, which can be under More", async () => {
          await expect(steps.nth(1)).toContainText("Tap Add to Home Screen");
          await expect(steps.nth(1)).toContainText("tap More first");
          await expect(steps.last()).toHaveText("Tap Add");
        });
      });
    });
  }

  // Safari follows the page's own link to the icon. Firefox on an iPhone passes on only the address, so the iPhone looks at the top of the site.
  test("The icon for the Home Screen", async ({ page, request }) => {
    const icon = async (address) => {
      const answer = await request.get(address);
      expect(answer.status(), address).toBe(200);
      return (await answer.body()).toString("base64");
    };
    await page.goto("./");
    await step(page, "The page says where its icon is, and how big", async () => {
      const link = page.locator('link[rel="apple-touch-icon"]');
      await expect(link).toHaveAttribute("sizes", "180x180");
      const size = await page.evaluate(async (png) => {
        const image = new Image(); image.src = "data:image/png;base64," + png; await image.decode();
        return [image.naturalWidth, image.naturalHeight];
      }, await icon(await link.evaluate((l) => l.href)));
      expect(size).toEqual([180, 180]);
    });
    await step(page, "The same icon is at the top of the site, for browsers that don't pass that on", async () =>
      expect(await icon("/apple-touch-icon.png")).toBe(await icon("/icons/apple-touch-icon.png")));
  });

  test("Opened from the Home Screen", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
    await page.goto("./");
    await page.waitForTimeout(1300);
    await step(page, "The guide doesn't appear", async () => {
      await expect(guide(page)).toHaveCount(0);
      await expect(page.locator("#install")).toBeHidden();
    });
  });

  test.describe(() => {
    test.use({ userAgent: "Mozilla/5.0 (Windows NT 10.0)" });
    test("Opened on a computer", async ({ page }) => {
      await page.goto("./");
      await page.waitForTimeout(1300);
      await step(page, "The guide doesn't appear", () => expect(guide(page)).toHaveCount(0));
    });
  });
});

// Her Android tablet. Chrome there can ask to install the app; other browsers get steps to follow.
// Playwright's own switch for this darkens every page, so this starts a browser with Chrome's real setting, on a device in dark mode.
test("Chrome's setting to darken websites leaves the colors alone", { tag: "@android" }, async ({ playwright, baseURL }) => {
  const browser = await playwright.chromium.launch({ executablePath: process.env.CHROMIUM, args: ["--blink-settings=forceDarkModeEnabled=true"] });
  const page = await browser.newPage({ baseURL, serviceWorkers: "block", colorScheme: "dark" });
  for (const address of ["./", "jigsaw.html", "hidden-pictures.html"]) {
    await page.goto(address);
    const picture = (await page.screenshot()).toString("base64");
    const [red, green, blue] = await page.evaluate(async (png) => {
      const image = new Image(); image.src = "data:image/png;base64," + png; await image.decode();
      const pen = document.createElement("canvas").getContext("2d"); pen.drawImage(image, 0, 0);
      return [...pen.getImageData(2, 2, 1, 1).data];
    }, picture);
    expect(red + green + blue, `${address} stays light in the corner`).toBeGreaterThan(500);
  }
  await browser.close();
});

test.describe("On an Android tablet", { tag: ["@tablet", "@android"] }, () => {
  const ANDROID = "Mozilla/5.0 (Linux; Android 15; SM-X210) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
  const DESKTOP_MODE = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
  test.use({ firstVisit: true, userAgent: ANDROID, viewport: { width: 800, height: 1280 }, deviceScaleFactor: 1 });
  const guide = (page) => sheet(page).getByRole("heading", { name: "Add to your Home Screen" });
  const offer = (page, answer) => page.evaluate((outcome) => { // what Chrome does when the app can be installed
    const event = new Event("beforeinstallprompt", { cancelable: true });
    event.prompt = () => { window.asked = true; return Promise.resolve({ outcome }); };
    event.userChoice = Promise.resolve({ outcome });
    window.dispatchEvent(event);
  }, answer);

  test("Installing with one tap in Chrome", async ({ page }) => {
    await page.goto("./");
    await offer(page, "accepted");
    await step(page, "Offers one button instead of steps", async () => {
      await expect(guide(page)).toBeVisible();
      await expect(sheet(page).getByRole("listitem")).toHaveCount(0);
    });
    await step(page, "Which asks Chrome to install it, then says where to find it", async () => {
      await button(page, "Add it now").click();
      expect(await page.evaluate(() => window.asked)).toBe(true);
      await expect(sheet(page).getByText("Look for Puzzles on your Home Screen")).toBeVisible();
      await done(page);
    });
  });

  test("Saying no to Chrome", async ({ page }) => {
    await page.goto("./");
    await offer(page, "dismissed");
    await step(page, "Changing your mind goes on to the welcome", async () => {
      await button(page, "Add it now").click();
      await expect(sheet(page).getByRole("heading", { name: "Welcome" })).toBeVisible();
    });
  });

  test("Chrome's offer arriving late", async ({ page }) => {
    await page.goto("./");
    await step(page, "Starts with the steps", async () => {
      await expect(guide(page)).toBeVisible();
      await expect(sheet(page).getByRole("listitem").first()).toContainText("three dots");
    });
    await offer(page, "accepted");
    await step(page, "Then swaps them for the button", async () => {
      await expect(button(page, "Add it now")).toBeVisible();
      await expect(sheet(page).getByRole("listitem")).toHaveCount(0);
    });
  });

  for (const [browser, userAgent, first] of [
    ["Samsung's browser", ANDROID.replace("Chrome/", "SamsungBrowser/29.0 Chrome/"), "three lines"],
    ["a tablet asking for desktop sites", DESKTOP_MODE, "three dots"]]) {
    test.describe(() => {
      test.use({ userAgent });
      test(`Steps for ${browser}`, async ({ page }) => {
        await page.goto("./");
        await step(page, `Steps for ${browser}`, () =>
          expect(sheet(page).getByRole("listitem").first()).toContainText(first));
      });
    });
  }

  test("Asking for a puzzle without Messages", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("installShown", "true");
      localStorage.setItem("welcomed", "true");
      navigator.share = (what) => { window.shared = what; return Promise.resolve(); };
    });
    await page.goto("./");
    await step(page, "Opens the tablet's own choice of apps, with the words filled in", async () => {
      await page.locator("#ask").click();
      await sheet(page).getByRole("textbox").first().fill("More crosswords");
      await sheet(page).getByRole("button", { name: "Send it to Wade" }).click();
      expect(await page.evaluate(() => window.shared)).toEqual({ text: "Could you add this to my puzzles? More crosswords" });
    });
  });
});

for (const [look, day] of [["Christmas look", "2026-12-24T10:00:00-05:00"], ["everyday look", "2027-02-02T10:00:00-05:00"]]) {
  test.describe(() => {
    test.use({ deviceScaleFactor: 1, isMobile: true });
    test(`Tablet sizes in the ${look}`, { tag: "@android" }, async ({ page }) => {
      test.slow(); // over a hundred pages, one after another
      await at(page, day);
      for (const [size, width, height] of [["7 inch", 600, 960], ["8 inch", 800, 1280], ["12 inch", 900, 1440]]) {
        for (const [way, w, h] of [["upright", width, height], ["sideways", height, width]]) {
          await page.setViewportSize({ width: w, height: h });
          await step(page, `${size}, ${way}: the menus and both games fit (${look})`, async () => {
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
  });
}

// ---- Holidays ----
// Every holiday in holidays.js, on the days it really falls (from the government's lists of federal holidays, and church calendars for Easter).
const HOLIDAYS = [
  ["New Year’s Day", "Happy New Year", "2027-01-01"], ["Martin Luther King Jr. Day", "", "2027-01-18", "2028-01-17"],
  ["Valentine", "Happy Valentine’s Day", "2027-02-14"], ["Presidents’ Day", "Happy Presidents’ Day", "2027-02-15", "2028-02-21"],
  ["St. Patrick’s Day", "Happy St. Patrick’s Day", "2027-03-17"], ["Easter", "Happy Easter", "2027-03-28", "2028-04-16", "2029-04-01", "2030-04-21"],
  ["Mother’s Day", "Happy Mother’s Day", "2027-05-09", "2028-05-14"], ["Memorial Day", "", "2027-05-31", "2028-05-29"],
  ["Juneteenth", "Happy Juneteenth", "2027-06-19"], ["Father’s Day", "Happy Father’s Day", "2027-06-20", "2028-06-18"],
  ["Fourth of July", "Happy Fourth of July", "2027-07-04"], ["Labor Day", "Happy Labor Day", "2027-09-06", "2028-09-04"],
  ["Halloween", "Happy Halloween", "2027-10-31"], ["Veterans Day", "", "2027-11-11"],
  ["Thanksgiving", "Happy Thanksgiving", "2027-11-25", "2028-11-23"], ["New Year’s Eve", "Happy New Year’s Eve", "2027-12-31"],
];

test("Every holiday has its greeting, its look and its own word search", async ({ page }) => {
  test.slow();
  await page.goto("./");
  expect(await page.evaluate(() => window.HOLIDAYS.length)).toBe(HOLIDAYS.length);
  for (const [name, greeting, ...days] of HOLIDAYS) for (const day of days) await step(page, `${name}, ${day}`, async () => {
    await at(page, day + "T10:00:00-05:00");
    await page.goto("./");
    expect((await page.locator("h1").textContent()).replace(/\s/g, " ")).toBe((greeting || "Good morning") + ", Amy");
    const quiet = page.locator("#occasion"); // the solemn ones are named more quietly
    if (greeting) await expect(quiet).toBeHidden(); else await expect(quiet).toHaveText("Today is " + name);
    const newYear = name.startsWith("New Year"); // within the Christmas look
    await expect(page.locator(".arch .emblem")).toHaveCount(newYear ? 0 : 1);
    await expect(page.locator(".arch .everyday")).toBeHidden();
    await expect(today(page)).toContainText([name === "New Year’s Day" ? "Clock Hunt" : await page.evaluate(() => !document.documentElement.classList.contains("christmas") && window.holiday.hunt?.[0]) || name + " Word Search"]);
    await page.goto("word-search.html");
    await expect(page.locator("h1")).toHaveText(name + " Word Search");
    await expect(page.locator("#words li")).toHaveCount(8);
  });
  await step(page, "An extra word search that day has an ordinary theme", async () => {
    await at(page, "2027-11-25T10:00:00-05:00");
    await page.reload();
    await button(page, "New word search").click();
    await expect(page.locator("h1")).not.toHaveText(/Thanksgiving/);
  });
  await step(page, "An ordinary day has none of it", async () => {
    for (const day of ["2027-05-02", "2027-11-26", "2027-08-10"]) {
      await at(page, day + "T10:00:00-05:00");
      await page.goto("./");
      expect((await page.locator("h1").textContent()).replace(/\s/g, " ")).toBe("Good morning, Amy");
      await expect(page.locator(".arch .emblem")).toHaveCount(0);
      await expect(page.locator(".arch .everyday")).toBeVisible();
    }
  });
});

test("Halloween in the games @tablet", { tag: "@android" }, async ({ page }) => {
  await at(page, "2027-10-20T10:00:00-05:00");
  await page.goto("./");
  await step(page, "The look comes on ahead of the day, with an ordinary greeting", async () => {
    await expect(page.locator("html")).toHaveClass(/on-halloween/);
    expect((await page.locator("h1").textContent()).replace(/\s/g, " ")).toBe("Good morning, Amy");
    await expect(page.locator(".drift svg").first()).toBeAttached();
  });
  await step(page, "Flower Beds grows pumpkins, and says so", async () => {
    await page.goto("flower-beds.html");
    await expect(page.locator("header p").first()).toHaveText("Plant one pumpkin in each row, column and colored bed. Pumpkins can’t touch, even at the corners.");
    const bed = page.locator("#garden button").nth(20);
    await bed.click();
    await bed.click();
    await expect(bed).toHaveAccessibleName(/, pumpkin$/);
  });
  await step(page, "Matching Tiles has a pumpkin, a bat, a ghost and candy corn, two of each", async () => {
    await page.goto("tiles.html");
    await expect(page.locator("#table button:visible").first()).toBeVisible();
    const taps = [];
    while (await button(page, "Hint").isVisible()) { // two at a time, until they've all been seen
      await button(page, "Hint").click();
      const two = await page.locator("#table .nudge").evaluateAll((all) => all.map((b) => [b.dataset.cell, b.getAttribute("aria-label").split(", ")[0]]));
      expect(two.length).toBe(2);
      for (const [cell, name] of two) { taps.push(name); await page.locator(`#table [data-cell="${cell}"]:not(.leaving)`).click(); }
    }
    for (const name of ["Jack-o’-lantern", "Bat", "Ghost", "Candy corn"]) expect(taps.filter((t) => t === name)).toHaveLength(2);
  });
  await step(page, "The jigsaw has a Halloween picture to choose before the day, and starts with it on the day", async () => {
    await page.goto("jigsaw.html");
    await choosing(page).click();
    await expect(page.locator(".pictures button")).toHaveCount(21);
    await expect(page.locator(".pictures button").first()).not.toHaveAccessibleName(/Halloween/);
    await expect(button(page, "A crooked old house on Halloween night")).toBeVisible();
    await at(page, "2027-10-31T10:00:00-05:00");
    await page.goto("jigsaw.html");
    await choosing(page).click();
    await expect(page.locator(".pictures button").first()).toHaveAccessibleName(/Halloween night, today’s/);
  });
  await step(page, "On the day, the hidden picture is a pumpkin", async () => {
    await page.goto("hidden-pictures.html");
    await expect(page.locator("#board button").first()).toBeVisible();
    while (await button(page, "Hint").isVisible()) {
      await button(page, "Hint").click();
      const squares = await page.locator("#board button").evaluateAll((all) => all.flatMap((b, i) => b.classList.contains("nudge") ? [i] : []));
      for (const i of squares) await page.locator("#board button").nth(i).click();
    }
    await expect(page.locator(".note-done strong")).toContainText("pumpkin");
  });
});

test("Holidays in dark colors", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("colors", '"dark"'));
  for (const [name, , day] of HOLIDAYS) await step(page, name, async () => {
    await at(page, day + "T19:00:00-05:00");
    await page.goto("./");
    expect(await corner(page)).toBeLessThan(150);
  });
});

test("Every holiday's drawings and pictures are there", async ({ page }) => {
  await page.goto("hidden-pictures.html");
  const hidden = readFileSync(new URL("../hidden-pictures.js", import.meta.url), "utf8");
  const all = await page.evaluate(() => window.HOLIDAYS.map((h) => ({ ...h, missing: h.art.concat(h.flower ? h.flower[1] : []).filter((a) => !window.holidayArt(a)) })));
  await step(page, "Each has its art, enough words, and a hidden picture that exists", async () => {
    for (const h of all) {
      expect(h.missing, h.name).toEqual([]);
      const words = h.words.split(" ");
      expect(new Set(words).size, h.name).toBeGreaterThanOrEqual(12);
      for (const word of words) expect(word, h.name).toMatch(/^[A-Z]{4,8}$/);
      if (h.picture) expect(hidden).toContain(`["${h.picture}"`);
    }
  });
});

test("Choosing a jigsaw picture", { tag: "@tablet" }, async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00");
  await page.goto("jigsaw.html");
  await expect(page.locator(".piece")).toHaveCount(24);
  await button(page, "Place one for me").click();
  const pictures = page.locator(".pictures button"), home = page.locator(".piece.home");
  await step(page, "Every picture can be seen before choosing, with today's first", async () => {
    await choosing(page).click();
    await expect(page.getByRole("heading", { name: "Choose a picture" })).toBeVisible();
    await expect(pictures).toHaveCount(26);
    await expect(pictures.first()).toHaveAccessibleName("Santa flying over a snowy village, today’s, started");
    await expect.poll(() => pictures.locator("img").evaluateAll((all) => all.every((i) => i.naturalWidth > 0))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
  await step(page, "Done changes nothing", async () => {
    await button(page, "Done").click();
    await expect(pictures.first()).toBeHidden();
    await expect(home).toHaveCount(1);
  });
  await step(page, "Neither does choosing the same one", async () => {
    await choosing(page).click();
    await pictures.first().click();
    await expect(pictures.first()).toBeHidden();
    await expect(home).toHaveCount(1);
  });
  await step(page, "Choosing another puts it on the table", async () => {
    await choosing(page).click();
    await page.getByRole("button", { name: "A gingerbread house for Christmas" }).click();
    await expect(page.locator("#guide")).toHaveAttribute("src", /gingerbread/);
    await expect(home).toHaveCount(0);
  });
  await step(page, "And the first is still there, partly done", async () => {
    await choosing(page).click();
    await pictures.first().click();
    await expect(home).toHaveCount(1);
  });
});

test("A jigsaw picture that's slow to come", async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00");
  let asked = 0, still = null;
  await page.goto("jigsaw.html");
  await button(page, "Place one for me").click();
  await expect(page.locator(".piece.home")).toHaveCount(1);
  await page.evaluate(() => { // asks afresh each time, as a phone does once its own copy is gone
    const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
    let n = 0;
    Object.defineProperty(HTMLImageElement.prototype, "src", { get: src.get, set(to) { src.set.call(this, to + (/gingerbread/.test(to) ? "?" + n++ : "")); } });
  });
  await page.route(/gingerbread\.svg/, (route) => { // the sheet's small one comes first, and then the one for the table
    if (++asked === 1) return route.continue();
    if (asked === 2) return route.abort();
    still = route;
  });
  await step(page, "Until it comes, nothing on the table can be moved", async () => {
    await choosing(page).click();
    await page.getByRole("button", { name: "A gingerbread house for Christmas" }).click();
    await expect.poll(() => !!still).toBe(true); // it was lost once, and is asked for again
    await button(page, "Place one for me").click();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("jigsaw")).games["gingerbread-24"].spots.filter(Boolean).length)).toBe(0);
  });
  await step(page, "Then it's there to play, and the first is as it was", async () => {
    await still.continue();
    await expect(page.locator("#guide")).toHaveAttribute("src", /gingerbread/);
    await button(page, "Place one for me").click();
    await expect(page.locator(".piece.home")).toHaveCount(1);
    const games = await page.evaluate(() => JSON.parse(localStorage.getItem("jigsaw")).games);
    expect([games["village-24"], games["gingerbread-24"]].map((g) => g.spots.filter((s) => s === "home").length)).toEqual([1, 1]);
  });
});

test("A jigsaw left overnight", async ({ page }) => {
  await at(page, "2026-12-24T20:00:00-05:00");
  await page.goto("jigsaw.html");
  const home = page.locator(".piece.home"), guide = page.locator("#guide");
  for (let i = 0; i < 3; i++) await button(page, "Place one for me").click();
  await expect(home).toHaveCount(3);
  await step(page, "It's still there later the same evening", async () => {
    await at(page, "2026-12-24T22:00:00-05:00");
    await page.reload();
    await expect(home).toHaveCount(3);
  });
  const eve = await guide.getAttribute("src");
  await step(page, "Christmas morning starts with its own picture", async () => {
    await at(page, "2026-12-25T08:00:00-05:00");
    await page.reload();
    await expect(page.locator("#day")).toContainText("Today’s picture");
    await expect(guide).not.toHaveAttribute("src", eve);
    await expect(home).toHaveCount(0);
  });
  await step(page, "And last night's is kept under Pictures, marked Started", async () => {
    await choosing(page).click();
    await page.locator(".pictures button").filter({ hasText: "Started" }).click();
    await expect(guide).toHaveAttribute("src", eve);
    await expect(home).toHaveCount(3);
  });
});

test("The jigsaw on a phone", async ({ page }) => {
  await at(page, "2026-12-25T10:00:00-05:00");
  await page.setViewportSize({ width: 393, height: 760 }); // what the installed app has between the clock and the bottom edge
  await page.goto("jigsaw.html");
  await expect(page.locator(".piece")).toHaveCount(24);
  await settled(page);
  await step(page, "The picture, the pieces and the buttons all fit without scrolling", async () => {
    const tops = await page.locator(".choices button").evaluateAll((all) => all.map((b) => b.getBoundingClientRect().top));
    expect(new Set(tops).size, "one line of buttons").toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  });
});

test("The jigsaw pictures", async ({ page }) => {
  for (const [season, date, fewest] of [["Christmas", "2026-12-24T10:00:00-05:00", 22], ["The rest of the year", "2027-03-03T10:00:00-05:00", 16],
    ...[["New Year’s Eve", "2026-12-31"], ["New Year’s Day", "2027-01-01"], ["Valentine’s Day", "2027-02-14"], ["St. Patrick’s Day", "2027-03-17"], ["Easter", "2027-03-28"], ["Mother’s Day", "2027-05-09"], ["The Fourth of July", "2027-07-04"], ["Halloween", "2027-10-31"], ["Thanksgiving", "2027-11-25"]].map(([name, day]) => [name, day + "T10:00:00-05:00", 1])]) {
    await at(page, date);
    await page.goto("jigsaw.html");
    const pictures = [];
    await step(page, `${season}: there are plenty to choose from`, async () => {
      for (;;) {
        await expect(page.locator(".piece")).toHaveCount(24);
        const now = await page.locator("#guide").getAttribute("src");
        if (pictures.includes(now)) break;
        pictures.push(now);
        if (fewest === 1) break; // a holiday's own picture comes first that day
        await anotherPicture(page);
        await expect(page.locator("#guide")).not.toHaveAttribute("src", now);
      }
      expect(pictures.length).toBeGreaterThanOrEqual(fewest);
      if (fewest === 1) expect(pictures[0]).toMatch(/newyear|shamrock|mother|valentine|easter|fireworks|halloween|thanksgiving/);
    });
    await step(page, "No two pieces of a picture look the same", async () => {
      for (const picture of pictures) {
        const closest = await page.evaluate(async (src) => { // how different the two most alike pieces are, from 0 to 255
          const image = new Image(); image.src = src; await image.decode();
          const canvas = document.createElement("canvas"); canvas.width = 240; canvas.height = 160;
          const pen = canvas.getContext("2d"); pen.drawImage(image, 0, 0, 240, 160);
          const pieces = Array.from({ length: 24 }, (_, n) => pen.getImageData((n % 6) * 40, Math.floor(n / 6) * 40, 40, 40).data);
          let least = 255;
          for (let a = 0; a < 24; a++) for (let b = a + 1; b < 24; b++)
            least = Math.min(least, pieces[a].reduce((sum, value, i) => sum + Math.abs(value - pieces[b][i]), 0) / 4800);
          return least;
        }, picture);
        expect(closest, picture).toBeGreaterThan(4);
      }
    });
  }
});

// ---- Hidden Pictures ----
const numbersBeside = async (page) => {
  await expect(page.locator("#board button")).toHaveCount(81);
  const read = (which) => page.locator(`#board .${which}`).evaluateAll((all) => all.map((clue) => [...clue.querySelectorAll("b")].map((b) => Number(b.textContent)).filter(Boolean)));
  return [...await read("across"), ...await read("down")]; // nine rows, then nine columns
};
// Works a picture out from its numbers alone, apart from the app, only ever filling in what has to be so.
const workedOut = (numbers) => {
  const lines = [...Array(18).keys()].map((n) => [...Array(9).keys()].map((i) => n < 9 ? n * 9 + i : i * 9 + n - 9));
  const every = [...Array(512).keys()].map((n) => n.toString(2).padStart(9, "0"));
  const fits = numbers.map((runs) => every.filter((way) => (way.match(/1+/g) || []).map((run) => run.length).join() === runs.join()));
  const known = Array(81).fill("");
  for (let before; before !== known.join();) {
    before = known.join();
    lines.forEach((squares, line) => {
      const left = fits[line].filter((way) => squares.every((square, i) => !known[square] || known[square] === way[i]));
      squares.forEach((square, i) => { if (left.every((way) => way[i] === left[0][i])) known[square] = left[0][i]; });
    });
  }
  return known; // "1" filled, "0" empty, "" if it would take a guess
};
const pixel = (page, i) => page.locator(`#board [data-cell="${i}"]`);

test("Hidden Pictures", { tag: "@tablet" }, async ({ page }) => {
  await page.addInitScript(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  await at(page, "2026-12-26T10:00:00-05:00");
  await page.goto("./");
  await tile(page, "Pictures and places").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Hidden Pictures" }));
  const answer = workedOut(await numbersBeside(page)), goes = answer.flatMap((a, i) => a === "1" ? [i] : []), empty = answer.indexOf("0");
  await settled(page);
  await step(page, "The whole game is on the screen", async () => {
    const box = await button(page, "Hint").boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height);
  });
  await step(page, "One tap fills a square, two makes a dot, three empties it", async () => {
    await pixel(page, goes[0]).click();
    await expect(pixel(page, goes[0])).toHaveAccessibleName(/, filled$/);
    await pixel(page, goes[0]).click();
    await expect(pixel(page, goes[0])).toHaveAccessibleName(/, dot$/);
    await pixel(page, goes[0]).click();
    await expect(page.locator("#board .fill, #board .dot")).toHaveCount(0);
  });
  await step(page, "Sliding fills squares, and back again empties them", async () => {
    await slide(page, await middle(pixel(page, 36)), await middle(pixel(page, 44)));
    await expect(page.locator("#board .fill")).toHaveCount(9);
    await slide(page, await middle(pixel(page, 36)), await middle(pixel(page, 44)));
    await expect(page.locator("#board .fill")).toHaveCount(0);
  });
  await step(page, "A hint points out a square that shouldn't be filled", async () => {
    await pixel(page, empty).click();
    await button(page, "Hint").click();
    await expect(page.locator("#board .nudge")).toHaveAttribute("data-cell", String(empty));
    await pixel(page, empty).click();
    await pixel(page, empty).click();
  });
  await step(page, "Otherwise it finds squares that have to be filled", async () => {
    await button(page, "Hint").click();
    await expect(page.locator("#say")).toContainText("Look at");
    const shown = await page.locator("#board .nudge").evaluateAll((all) => all.map((b) => Number(b.dataset.cell)));
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.filter((i) => answer[i] !== "1")).toEqual([]);
  });
  await pixel(page, goes[0]).click();
  await page.reload();
  await step(page, "The picture is just as she left it", () => expect(page.locator("#board .fill")).toHaveCount(1));
  await step(page, "The last square brings the picture up in color, and says what it is", async () => {
    for (const i of goes.slice(1)) await pixel(page, i).click();
    await expect(page.locator("#say strong")).toHaveText(/^It’s an? .+! Merry Christmas, Amy\.$/);
    await expect(page.locator("#board [class^=color-]")).toHaveCount(goes.length);
  });
  await step(page, "The picture and its name are on the screen together", async () => {
    await page.evaluate(() => scrollTo(0, 0));
    const box = await page.locator("#say strong").boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height);
  });
  await step(page, "Sharing doesn't give the picture away", async () => {
    await button(page, "Share how it went").click();
    expect((await page.evaluate(() => window.shared)).text).toMatch(/^Hidden Pictures, Dec 26\n🖼️ Found with 2 hints\nhttps?:.+hidden-pictures\.html$/u);
  });
  await step(page, "There is always another picture", async () => {
    await button(page, "New picture").click();
    await expect(page.locator("#board .fill")).toHaveCount(0);
    expect(workedOut(await numbersBeside(page))).not.toEqual(answer);
    await expect(page.locator("#day")).toHaveText(/^An extra one/);
  });
  await page.goto("./");
  await tile(page, "Pictures and places").click();
  await step(page, "The menu remembers she finished today's", () => expect(sheet(page).locator(".puzzle").filter({ hasText: "Hidden Pictures" })).toContainText("Finished today"));
});

test("Every hidden picture is fair", async ({ page }) => {
  for (const [season, date, many] of [["Christmas", "2026-12-24T10:00:00-05:00", 16], ["The rest of the year", "2027-03-03T10:00:00-05:00", 62]]) {
    await at(page, date);
    await alreadyFinished(page, "hidden-pictures.html");
    await page.goto("hidden-pictures.html");
    await step(page, `${season}: all ${many} pictures can be worked out without a guess`, async () => {
      const seen = new Set();
      for (let i = 0; i < many; i++) {
        const answer = workedOut(await numbersBeside(page));
        expect(answer).not.toContain("");
        seen.add(answer.join(""));
        await button(page, "New picture").click();
      }
      expect(seen.size).toBe(many);
    });
  }
  await page.addInitScript(() => localStorage.removeItem("finished"));
  await page.reload();
  await step(page, "Hints alone finish one", async () => {
    await expect(async () => {
      await button(page, "Hint").click();
      for (const i of await page.locator("#board .nudge:not(.dot)").evaluateAll((all) => all.map((b) => b.dataset.cell))) await pixel(page, i).click();
      await expect(page.locator("#say strong")).toBeVisible({ timeout: 50 });
    }).toPass();
  });
});

// ---- Flower Beds ----
const garden = async (page) => {
  await expect(page.locator("#garden button")).toHaveCount(64);
  return page.locator("#garden button").evaluateAll((all) => all.map((b) => Number(/bed-(\d)/.exec(b.className)[1])));
};
// Every way to plant a garden, worked out apart from the app: a square for each row.
const plantings = (beds) => {
  const found = [];
  (function plant(row, columns) {
    if (row === 8) return found.push(columns.map((c, r) => r * 8 + c));
    for (let c = 0; c < 8; c++) {
      if (columns.includes(c) || (row && Math.abs(columns[row - 1] - c) < 2)) continue;
      if (columns.some((other, r) => beds[r * 8 + other] === beds[row * 8 + c])) continue;
      plant(row + 1, [...columns, c]);
    }
  })(0, []);
  return found;
};
const square = (page, i) => page.locator(`#garden [data-cell="${i}"]`);

test("Flower Beds", { tag: "@tablet" }, async ({ page }) => {
  await page.addInitScript(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  await at(page, "2026-12-28T10:00:00-05:00");
  await page.goto("./");
  await tile(page, "Trivia and logic").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Flower Beds" }));
  const beds = await garden(page), [answer] = plantings(beds);
  await settled(page);
  await step(page, "The whole game is on the screen", async () => {
    const box = await button(page, "Hint").boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height);
  });
  await step(page, "One tap is a dot, two a flower, three takes it out", async () => {
    await square(page, answer[0]).click();
    await expect(square(page, answer[0])).toHaveClass(/dot/);
    await square(page, answer[0]).click();
    await expect(square(page, answer[0])).toHaveAccessibleName(/, flower$/);
    await expect(page.locator("#garden .shade").first()).toBeVisible();
    await square(page, answer[0]).click();
    await expect(page.locator("#garden .shade, #garden .flower, #garden .dot")).toHaveCount(0);
  });
  await step(page, "Sliding across squares dots them, and back again clears them", async () => {
    await slide(page, await middle(square(page, 56)), await middle(square(page, 63)));
    await expect(page.locator("#garden .dot")).toHaveCount(8);
    await slide(page, await middle(square(page, 56)), await middle(square(page, 63)));
    await expect(page.locator("#garden .dot")).toHaveCount(0);
  });
  await step(page, "A flower can't go beside another", async () => {
    for (let i = 0; i < 2; i++) await square(page, answer[0]).click();
    await square(page, answer[0] + 8).click();
    await expect(page.locator("#say")).toContainText("can’t go there");
    await expect(page.locator("#garden .flower")).toHaveCount(1);
  });
  await step(page, "A hint notices a dot where a flower belongs", async () => {
    await square(page, answer[7]).click();
    await button(page, "Hint").click();
    await expect(page.locator("#garden .nudge")).toHaveAttribute("data-cell", String(answer[7]));
    await square(page, answer[7]).click();
  });
  await page.reload();
  await step(page, "The garden is just as she left it", () => expect(page.locator("#garden .flower")).toHaveCount(2));
  await step(page, "The last flower finishes it", async () => {
    for (const i of answer.slice(1, 7)) for (let n = 0; n < 2; n++) await square(page, i).click();
    await expect(page.locator("#say strong")).toHaveText("Your garden is planted! Merry Christmas, Amy.");
    await button(page, "Share how it went").click();
    expect((await page.evaluate(() => window.shared)).text).toMatch(/^Flower Beds, Dec 28\n(🌺){8}\nAll 8 flowers, 1 hint\nhttps?:.+flower-beds\.html$/u);
  });
  await step(page, "There is always another garden", async () => {
    await button(page, "New garden").click();
    await expect(page.locator("#garden .flower")).toHaveCount(0);
    expect(await garden(page)).not.toEqual(beds);
    await expect(page.locator("#day")).toHaveText(/^An extra one/);
  });
  await page.goto("./");
  await tile(page, "Trivia and logic").click();
  await step(page, "The menu remembers she finished today's", () => expect(sheet(page).locator(".puzzle").filter({ hasText: "Flower Beds" })).toContainText("Finished today"));
});

test("Dots and flowers get along in Flower Beds", { tag: "@tablet" }, async ({ page }) => {
  await at(page, "2026-12-28T10:00:00-05:00");
  await page.goto("flower-beds.html");
  const [answer] = plantings(await garden(page));
  await settled(page);
  const near = answer[3] + 8, free = answer[4]; // the square under a flower, and one the next flower can go in
  const flowers = () => page.locator("#garden .flower").evaluateAll((all) => all.map((b) => Number(b.dataset.cell)));
  // Hold the flower at the first square over the second, without letting go.
  const carry = async (from, to) => {
    const a = await middle(square(page, from)), b = await middle(square(page, to));
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps: 10 });
  };
  await step(page, "A dot steps back when a flower rules its square out", async () => {
    await square(page, near).click();
    await expect(square(page, near)).toHaveClass(/dot/);
    for (let n = 0; n < 2; n++) await square(page, answer[3]).click();
    await expect(square(page, near)).toHaveClass(/shade/);
    await expect(square(page, near)).not.toHaveClass(/dot/);
    await expect(square(page, answer[3])).toHaveCSS("animation-name", "none"); // only the flower grows, not its square
    await expect(square(page, near)).toHaveAccessibleName(/, ruled out$/);
  });
  await step(page, "It's back when the flower comes out", async () => {
    await square(page, answer[3]).click();
    await expect(square(page, near)).toHaveClass(/dot/);
    await expect(page.locator("#garden .shade")).toHaveCount(0);
  });
  await step(page, "A flower slides to another square, and the squares it rules out go with it", async () => {
    await square(page, near).click(); // a flower on the wrong square
    await carry(near, answer[3]);
    await expect(square(page, answer[3])).toHaveClass(/target/);
    await page.mouse.up();
    expect(await flowers()).toEqual([answer[3]]);
    await expect(square(page, near)).toHaveClass(/shade/);
    await expect(page.locator("#garden .dot, #garden .target, #garden .lifted")).toHaveCount(0);
  });
  await step(page, "It goes home from a square another flower rules out, and says why", async () => {
    for (let n = 0; n < 2; n++) await square(page, free).click();
    await carry(free, near);
    await expect(page.locator("#garden .target")).toHaveCount(0);
    await page.mouse.up();
    await expect(page.locator("#say")).toContainText("can’t go there");
    expect(await flowers()).toEqual([answer[3], free]);
    await expect(async () => {
      const a = await middle(square(page, free)), b = await middle(square(page, free).locator("svg"));
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(2);
    }).toPass();
  });
  await step(page, "Let go outside the garden, it goes home too", async () => {
    await carry(free, free);
    await page.mouse.move(2, 2, { steps: 5 });
    await page.mouse.up();
    expect(await flowers()).toEqual([answer[3], free]);
  });
  await page.reload();
  await step(page, "Both are still there after closing it", async () => {
    await garden(page);
    expect(await flowers()).toEqual([answer[3], free]);
  });
  await step(page, "A tap that wobbles over a line is still one tap", async () => {
    for (const i of [answer[3], free]) await square(page, i).click();
    const box = await square(page, 0).boundingBox();
    await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width + 4, box.y + box.height / 2, { steps: 3 });
    await page.mouse.up();
    await expect(page.locator("#garden .dot")).toHaveCount(1);
    await expect(square(page, 0)).toHaveClass(/dot/);
  });
});

test("Every garden is fair", async ({ page }) => {
  await at(page, "2027-04-03T10:00:00-05:00");
  await alreadyFinished(page, "flower-beds.html");
  await page.goto("flower-beds.html");
  await step(page, "Thirty gardens each have exactly one answer, and beds in one piece", async () => {
    for (let i = 0; i < 30; i++) {
      const beds = await garden(page);
      expect(plantings(beds)).toHaveLength(1);
      for (let bed = 0; bed < 8; bed++) {
        const squares = beds.flatMap((b, i) => b === bed ? [i] : []), joined = squares.slice(0, 1);
        for (const s of joined) for (const n of [s - 8, s + 8, s % 8 ? s - 1 : -1, s % 8 < 7 ? s + 1 : -1]) if (squares.includes(n) && !joined.includes(n)) joined.push(n);
        expect(joined).toHaveLength(squares.length);
      }
      await button(page, "New garden").click();
    }
  });
  await step(page, "The hints alone lead to the end, giving a reason each time and never a guess", async () => {
    for (let i = 0; i < 100 && await button(page, "Hint").isVisible(); i++) {
      await button(page, "Hint").click();
      const flower = /only one square left/.test(await page.locator("#say").textContent());
      if (!flower) await expect(page.locator("#say")).toContainText("no room");
      const spot = square(page, await page.locator("#garden .nudge").getAttribute("data-cell"));
      for (let n = 0; n < (flower ? 2 : 1); n++) await spot.click();
    }
    await expect(page.locator("#say strong")).toHaveText("Your garden is planted! Well done, Amy.");
  });
});

// ---- Matching Tiles ----
// What can be seen on the table: { name, at, free }. Tiles on their way out have no data-cell.
const tiles = (page) => page.locator("#table [data-cell]:visible").evaluateAll((all) => all.map((b) => {
  const [name, ...rest] = b.getAttribute("aria-label").split(", ");
  return { name, at: b.dataset.cell, free: !rest.includes("held in") };
}));
const tileAt = (page, at) => page.locator(`#table [data-cell="${at}"]`);
const matching = (all) => {
  const free = all.filter((t) => t.free);
  for (const a of free) for (const b of free) if (a !== b && a.name === b.name) return [a, b];
};

test("Matching Tiles", { tag: "@tablet" }, async ({ page }) => {
  await page.addInitScript(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  await at(page, "2026-12-28T10:00:00-05:00");
  await page.goto("./");
  await tile(page, "Just for fun").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Matching Tiles" }));
  await settled(page);
  const pairs = Number(/^(\d+) pairs to go\.$/.exec(await page.locator("#say").textContent())[1]);
  await step(page, "The tiles are all on the screen", async () => {
    for (const box of await page.locator("#table button:visible").evaluateAll((all) => all.map((b) => b.getBoundingClientRect().toJSON()))) {
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(page.viewportSize().width);
      expect(box.bottom).toBeLessThanOrEqual(page.viewportSize().height);
      expect(box.width).toBeGreaterThanOrEqual(44);
    }
  });
  await step(page, "One with tiles on both sides says it's held in", async () => {
    await tileAt(page, (await tiles(page)).find((t) => !t.free).at).click();
    await expect(page.locator("#say")).toContainText("held in");
    await expect(page.locator("#table .chosen")).toHaveCount(0);
  });
  await step(page, "Two different ones don't go, and the second is the one picked", async () => {
    const free = (await tiles(page)).filter((t) => t.free), other = free.find((t) => t.name !== free[0].name);
    await tileAt(page, free[0].at).click();
    await tileAt(page, other.at).click();
    await expect(page.locator("#table .chosen")).toHaveAttribute("data-cell", other.at);
    await tileAt(page, other.at).click();
    await expect(page.locator("#table .chosen")).toHaveCount(0);
    await expect(page.locator("#say")).toHaveText(`${pairs} pairs to go.`);
  });
  await step(page, "Two the same are cleared", async () => {
    const two = matching(await tiles(page));
    for (const t of two) await tileAt(page, t.at).click();
    await expect(page.locator("#say")).toHaveText(`${pairs - 1} pairs to go.`);
    expect((await tiles(page)).some((t) => t.name === two[0].name)).toBe(false);
  });
  await step(page, "Safari doesn't focus what's tapped, and no other tile gets a ring for it", async () => {
    const two = matching(await tiles(page));
    await page.evaluate((two) => {
      document.activeElement.blur();
      two.forEach((t) => document.querySelector(`#table [data-cell="${t.at}"]`).click());
    }, two);
    await expect(page.locator("#table :focus")).toHaveCount(0);
  });
  await step(page, "With a keyboard, she carries on from the nearest tile", async () => {
    for (const t of matching(await tiles(page))) {
      await tileAt(page, t.at).focus();
      await page.keyboard.press("Enter");
    }
    await expect(page.locator("#table :focus")).toHaveCount(1);
  });
  await step(page, "A hint shows two that match", async () => {
    await button(page, "Hint").click();
    const two = page.locator("#table .nudge");
    await expect(two).toHaveCount(2);
    const names = await two.evaluateAll((all) => all.map((b) => b.getAttribute("aria-label").split(",")[0]));
    expect(names[0]).toBe(names[1]);
  });
  const before = await tiles(page);
  await page.reload();
  await step(page, "The tiles are just as she left them", async () => expect(await tiles(page)).toEqual(before));
  await step(page, "Clearing the rest finishes it", async () => {
    for (let n = pairs - 3; n > 0; n--) for (const t of matching(await tiles(page))) await tileAt(page, t.at).click();
    await expect(page.locator("#say strong")).toHaveText("You cleared every tile! Merry Christmas, Amy.");
    await button(page, "Share how it went").click();
    expect((await page.evaluate(() => window.shared)).text).toMatch(new RegExp(`^Matching Tiles, Dec 28\\n.+\\nAll ${pairs} pairs, 1 hint\\nhttps?:.+tiles\\.html$`, "u"));
  });
  await page.reload();
  await step(page, "The note is still there when she comes back", () => expect(page.locator("#say strong")).toContainText("You cleared every tile!"));
  await step(page, "There are always more tiles", async () => {
    await button(page, "New tiles").click();
    await expect(page.locator("#day")).toHaveText(/^An extra one/);
    await expect(page.locator("#table button:visible").first()).toBeVisible();
  });
  await page.goto("./");
  await tile(page, "Just for fun").click();
  await step(page, "The menu remembers she finished today's", () => expect(sheet(page).locator(".puzzle").filter({ hasText: "Matching Tiles" })).toContainText("Finished today"));
});

test("The same small movements in every game, and none with animations off", async ({ page }) => {
  await at(page, "2026-12-26T10:00:00-05:00");
  await page.addInitScript(() => {
    window.moved = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...how) { window.moved.push(this.className?.baseVal ?? this.className ?? ""); return animate.apply(this, how); };
  });
  const again = (name) => () => button(page, name).click();
  const games = {
    "word-search.html": [again("New word search")],
    "flower-beds.html": [again("New garden"), async () => { // a flower, and then one that's in its way
      const square = page.locator("#garden button");
      await square.nth(0).click();
      await square.nth(0).click();
      await square.nth(1).click();
    }],
    "hidden-pictures.html": [again("New picture"), async () => {
      while (!(await page.locator("#board .got").count())) {
        await button(page, "Hint").click();
        for (const cell of await page.locator("#board .nudge:not(.dot)").evaluateAll((all) => all.map((b) => b.dataset.cell))) await page.locator(`[data-cell="${cell}"]`).click();
      }
    }],
    "crossword.html": [again("New crossword"), () => page.locator("#keys button").first().click()],
    "tiles.html": [again("New tiles"), () => page.locator("#table button[aria-label$='held in']").first().click()],
    "jigsaw.html": [again("Place one for me")],
    "sudoku.html": [async () => { await page.locator("#board button:not(.given)").first().click(); await page.locator("#keys button").first().click(); }],
    "mystery.html": [() => page.locator("#board button").first().click()],
  };
  for (const [address, moves] of Object.entries(games)) {
    await page.goto(address);
    for (const [n, move] of moves.entries()) {
      await page.evaluate(() => { window.moved = []; });
      await move();
      expect(await page.evaluate(() => window.moved.length), `${address}, ${n}`).toBeGreaterThan(0);
    }
    await page.evaluate(() => { localStorage.clear(); localStorage.animations = "false"; });
    await page.goto(address);
    await page.evaluate(() => { window.moved = []; });
    for (const move of moves) await move();
    expect(await page.evaluate(() => window.moved.length), `${address}, with animations off`).toBe(0);
    await page.evaluate(() => localStorage.clear());
  }
});

test("Going back to today's tiles", async ({ page }) => {
  await at(page, "2026-12-26T10:00:00-05:00");
  await page.goto("tiles.html");
  for (const t of matching(await tiles(page))) await tileAt(page, t.at).click();
  const todays = await tiles(page);
  await step(page, "A new one is only one tap from today's again, even after leaving", async () => {
    await button(page, "New tiles").click();
    await expect(page.locator("#day")).toHaveText(/^An extra one/);
    await page.reload();
    await button(page, "Today’s tiles").click();
    await expect(page.locator("#day")).toHaveText(/^Today’s/);
    expect(await tiles(page)).toEqual(todays);
  });
});

for (const [season, day] of [["at Christmas", "2026-12-28"], ["in spring", "2027-04-03"]]) {
  test(`Nobody can get stuck in Matching Tiles ${season}`, async ({ page }) => {
    await at(page, `${day}T10:00:00-05:00`);
    await alreadyFinished(page, "tiles.html");
    await page.goto("tiles.html");
    await step(page, "Twenty tables, cleared in any old order", async () => {
      // Played inside the page, because it's more than a thousand taps.
      const played = await page.evaluate(() => {
        const results = [], see = () => [...document.querySelectorAll("#table [data-cell]:not([hidden])")];
        for (let i = 0; i < 20; i++) {
          const pairs = parseInt(document.getElementById("say").textContent, 10), cleared = [];
          for (;;) {
            const free = see().filter((b) => !b.classList.contains("held")), name = (b) => b.getAttribute("aria-label").split(",")[0];
            const twos = free.flatMap((a, i) => free.slice(i + 1).filter((b) => name(a) === name(b)).map((b) => [a, b]));
            if (!twos.length) break;
            const two = twos[Math.floor(Math.random() * twos.length)];
            cleared.push(name(two[0]));
            two.forEach((b) => b.click());
          }
          results.push({ pairs, cleared: new Set(cleared).size, left: see().length });
          document.getElementById("next").click();
        }
        return results;
      });
      for (const { pairs, cleared, left } of played) {
        expect(left).toBe(0);
        expect(cleared).toBe(pairs); // every picture was on exactly two tiles
      }
    });
  });
}

// ---- Little Crossword ----
const WORDS = readFileSync(new URL("../crossword-words.js", import.meta.url), "utf8");
const cluesIn = (name) => new Map(WORDS.split(`window.${name} = \``)[1].split("`")[0].trim().split("\n").map((line) => line.split("|")));
// The answers, worked out from the clues on the screen: [{ clue, word, cells }].
const answers = async (page, christmas) => {
  const known = [...(christmas ? [...cluesIn("CROSSWORD_CHRISTMAS"), ...cluesIn("CROSSWORD_CHRISTMAS_MORE")] : []), ...cluesIn("CROSSWORD"), ...cluesIn("CROSSWORD_MORE")], found = [], count = await page.locator("#grid [data-number]").count();
  for (let i = 0; i < 12; i++) {
    const clue = await page.locator("#clue").textContent();
    if (found.some((f) => f.clue === clue)) break;
    const cells = await page.locator("#grid .word, #grid .here").evaluateAll((all) => all.map((b) => b.dataset.cell));
    const says = clue.replace(/^\d+ (Across|Down)/, "");
    found.push({ clue, cells, words: known.filter(([word, c]) => c === says && word.length === cells.length).map(([word]) => word) });
    await button(page, "Next clue").click();
  }
  expect(found.length).toBeGreaterThanOrEqual(count - 2);
  return found;
};
const box = (page, i) => page.locator(`#grid [data-cell="${i}"]`);

test("Little Crossword", { tag: "@tablet" }, async ({ page }) => {
  await page.addInitScript(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  await at(page, "2026-12-28T10:00:00-05:00");
  await page.goto("./");
  await tile(page, "Words").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Little Crossword" }));
  await settled(page);
  const all = await answers(page, true), first = all[0], key = (letter) => page.locator("#keys").getByRole("button", { name: letter, exact: true });
  await step(page, "The whole game is on the screen", async () => {
    const hint = await button(page, "Hint").boundingBox();
    expect(hint.y + hint.height).toBeLessThanOrEqual(page.viewportSize().height);
  });
  await step(page, "Letters go in one after another", async () => {
    await box(page, first.cells[0]).click();
    if (await page.locator("#clue").textContent() !== first.clue) await box(page, first.cells[0]).click(); // a second tap turns the corner
    await expect(page.locator("#clue")).toHaveText(first.clue);
    await key("Q").click();
    await key(first.words[0][1]).click();
    await expect(box(page, first.cells[0])).toHaveText(/Q$/);
    await expect(box(page, first.cells[1])).toHaveText(first.words[0][1]);
    await expect(box(page, first.cells[2])).toHaveClass("here");
  });
  await step(page, "Each letter is big, and inside its square", async () => {
    const [square, letter] = await box(page, first.cells[0]).evaluate((b) => [b.getBoundingClientRect().height, parseFloat(getComputedStyle(b.querySelector("b")).fontSize)]);
    expect(letter / square).toBeGreaterThan(.45);
    expect(letter / square).toBeLessThan(.75);
  });
  await step(page, "A hint finds a wrong letter first", async () => {
    await button(page, "Hint").click();
    await expect(page.locator("#say")).toContainText("isn’t right");
    await expect(box(page, first.cells[0])).toHaveClass(/wrong/);
    await key(first.words[0][0]).click();
    await expect(page.locator("#grid .wrong")).toHaveCount(0);
  });
  await step(page, "Then it fills one in", async () => {
    const filled = await page.locator("#grid b:not(:empty)").count();
    await button(page, "Hint").click();
    await expect(page.locator("#grid b:not(:empty)")).toHaveCount(filled + 1);
  });
  await step(page, "Erase takes a letter out", async () => {
    await box(page, first.cells[1]).click();
    await key("Erase").click();
    await expect(box(page, first.cells[1])).toHaveText("");
    await key(first.words[0][1]).click();
  });
  const before = await page.locator("#grid").textContent();
  await page.reload();
  await step(page, "The letters are just as she left them", () => expect(page.locator("#grid")).toHaveText(before));
  await step(page, "Typing on a keyboard finishes it", async () => {
    for (const { cells, words } of all) for (const [n, cell] of cells.entries()) {
      if (await page.locator("#say strong").count()) break;
      await box(page, cell).click();
      await page.keyboard.press(words[0][n].toLowerCase());
    }
    await expect(page.locator("#say strong")).toHaveText("You solved it! Merry Christmas, Amy.");
    await button(page, "Share how it went").click();
    expect((await page.evaluate(() => window.shared)).text).toMatch(new RegExp(`^Little Crossword, Dec 28\\n(🎄){${all.length}}\\nAll ${all.length} words, 2 hints\\nhttps?:.+crossword\\.html$`, "u"));
  });
  await page.reload();
  await step(page, "The note is still there when she comes back", () => expect(page.locator("#say strong")).toContainText("You solved it!"));
  await step(page, "There is always another crossword", async () => {
    await button(page, "New crossword").click();
    await expect(page.locator("#day")).toHaveText(/^An extra one/);
    await expect(page.locator("#grid b:not(:empty)")).toHaveCount(0);
  });
});

// What a finished quilt says, from letting hints finish the same one somewhere else.
const sewnQuilt = async (browser, info, time) => {
  const context = await browser.newContext({ baseURL: info.project.use.baseURL, timezoneId: "America/New_York", serviceWorkers: "block" });
  const page = await context.newPage();
  await at(page, time);
  await page.goto("quilt.html");
  while (await button(page, "Hint").isVisible()) await button(page, "Hint").evaluate((b) => b.click());
  const letters = await page.locator("#board > *").allTextContents();
  await context.close();
  return letters;
};
const quiltWords = (letters) => [0, 2, 4].flatMap((n) => [[0, 1, 2, 3, 4].map((i) => letters[n * 5 + i]).join(""), [0, 1, 2, 3, 4].map((i) => letters[i * 5 + n]).join("")]);

test("Word Quilt", { tag: "@tablet" }, async ({ page, browser }, info) => {
  const day = "2026-12-26T10:00:00-05:00", answer = await sewnQuilt(browser, info, day);
  await at(page, day);
  await page.addInitScript(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  await page.goto("./");
  await tile(page, "Words").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Word Quilt" }));
  const patches = page.locator("#board > *"), letters = () => patches.allTextContents();
  // Two patches where a swap puts the first one right.
  const pair = async () => {
    const now = await letters(), to = now.findIndex((l, i) => l && l !== answer[i]);
    return [now.findIndex((l, i) => i !== to && l === answer[to] && l !== answer[i]), to];
  };
  await step(page, "A few letters are already in place, and it all fits on the screen", async () => {
    const set = await page.locator("#board .set").count();
    expect(set).toBeGreaterThan(3);
    expect(set).toBeLessThan(9);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  });
  await step(page, "Green and gold tell the truth", async () => {
    const now = await letters(), looks = await patches.evaluateAll((all) => all.map((b) => b.className));
    for (let i = 0; i < 25; i++) if (now[i]) {
      expect(looks[i] === "set", `patch ${i}`).toBe(now[i] === answer[i]);
      const lines = [];
      if (Math.floor(i / 5) % 2 === 0) lines.push([0, 1, 2, 3, 4].map((n) => i - i % 5 + n));
      if (i % 5 % 2 === 0) lines.push([0, 1, 2, 3, 4].map((n) => n * 5 + i % 5));
      if (looks[i] === "near") expect(lines.some((line) => line.some((c) => c !== i && answer[c] === now[i] && now[c] !== answer[c])), `patch ${i}`).toBe(true);
    }
  });
  await step(page, "Tapping two letters swaps them", async () => {
    const before = await letters(), [from, to] = await pair();
    await patches.nth(from).click();
    await expect(patches.nth(from)).toHaveAttribute("aria-pressed", "true");
    await patches.nth(to).click();
    await expect(patches.nth(to)).toHaveText(before[from]);
    await expect(patches.nth(from)).toHaveText(before[to]);
    await expect(patches.nth(to)).toHaveClass(/set/);
    await expect(page.locator("#count")).toHaveText("1 swap so far");
  });
  await step(page, "So does dragging one onto the other", async () => {
    await settled(page);
    const [from, to] = await pair(), a = await middle(patches.nth(from)), b = await middle(patches.nth(to));
    await slide(page, a, b);
    await expect(patches.nth(to)).toHaveClass(/set/);
    await expect(page.locator("#count")).toHaveText("2 swaps so far");
  });
  await step(page, "A letter in its place stays there", async () => {
    await settled(page);
    await page.locator("#board .set").first().click();
    await expect(page.locator("#say")).toHaveText("That one is already in its place.");
    await expect(page.locator("#count")).toHaveText("2 swaps so far");
  });
  await step(page, "It's as she left it after coming back", async () => {
    const before = await letters();
    await page.reload();
    expect(await letters()).toEqual(before);
  });
  await step(page, "The last swap finishes it", async () => {
    while (!(await page.locator(".note-done").count())) for (const patch of await pair()) await patches.nth(patch).evaluate((b) => b.click());
    await expect(page.locator(".note-done strong")).toHaveText("It all fits! Merry Christmas, Amy.");
    await button(page, "Share how it went").click();
    expect((await page.evaluate(() => window.shared)).text).toMatch(/^Word Quilt, Dec 26\n🧵 Six words in \d+ swaps\nNo hints\nhttps?:.+quilt\.html$/u);
  });
});

for (const [season, day] of [["at Christmas", "2026-12-24T10:00:00-05:00"], ["all year", "2027-02-02T10:00:00-05:00"]]) test(`Every quilt is made of real words ${season}`, async ({ page }) => {
  const script = await (await page.request.get("quilt.js")).text(), festive = [...cluesIn("CROSSWORD_CHRISTMAS").keys()];
  const known = new Set([...script.match(/\b[A-Z]{5}\b/g), ...cluesIn("CROSSWORD").keys(), ...festive]);
  await at(page, day);
  await alreadyFinished(page, "quilt.html");
  await page.goto("quilt.html");
  const seen = new Set();
  for (let i = 0; i < 25; i++) {
    const letters = await page.evaluate(() => {
      while (!document.getElementById("hint").hidden) document.getElementById("hint").click();
      const letters = [...document.querySelectorAll("#board > *")].map((b) => b.textContent);
      document.getElementById("next").click();
      return letters;
    });
    const words = quiltWords(letters);
    expect(words.filter((w) => !known.has(w))).toEqual([]);
    expect(new Set(words).size).toBe(6);
    if (season === "at Christmas") expect(words.some((w) => festive.includes(w)), words.join()).toBe(true);
    seen.add(words.join());
  }
  expect(seen.size).toBe(25);
});

// Each line of wreath-words.js is six letters and the words to find in them.
const WREATHS = readFileSync(new URL("../wreath-words.js", import.meta.url), "utf8");
const wreathsIn = (name) => WREATHS.split(`window.${name} = \``)[1].split("`")[0].trim().split("\n").map((line) => line.split("|"));

test("Word Wreath", { tag: "@tablet" }, async ({ page }) => {
  await at(page, "2026-12-26T10:00:00-05:00");
  await page.addInitScript(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  await page.goto("./");
  await tile(page, "Words").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Word Wreath" }));
  const letters = page.locator("#board .letter"), says = page.locator("#word"), found = page.locator("#words .found");
  const six = (await letters.allTextContents()).sort().join("");
  const words = wreathsIn("WREATH_CHRISTMAS").find(([base]) => [...base].sort().join("") === six)[1].split(" ");
  // The place of each letter of a word, never the same one twice.
  const places = async (word) => {
    const now = await letters.allTextContents();
    return [...word].map((l) => { const i = now.indexOf(l); now[i] = ""; return i; });
  };
  const tapOut = async (word) => { for (const i of await places(word)) await letters.nth(i).click(); };
  await step(page, "Six letters, and the words to find as empty boxes, all on one screen", async () => {
    await expect(letters).toHaveCount(6);
    expect(await page.locator("#words li").evaluateAll((all) => all.map((li) => li.children.length))).toEqual(words.map((w) => w.length));
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  });
  await step(page, "Tapping letters and Done finds a word", async () => {
    await tapOut(words[0]);
    await expect(says).toHaveText(words[0]);
    await button(page, "Done").click();
    await expect(found).toHaveText([words[0]]);
    await expect(says).toContainText(words[0]);
  });
  await step(page, "So does sliding from letter to letter", async () => {
    await settled(page);
    const word = words[words.length - 2], spots = [];
    for (const i of await places(word)) spots.push(await middle(letters.nth(i)));
    await page.mouse.move(spots[0].x, spots[0].y);
    await page.mouse.down();
    // Round by the center when the straight way would touch another letter.
    const center = await middle(page.locator("#board"));
    for (const spot of spots.slice(1)) {
      await page.mouse.move(center.x, center.y, { steps: 4 });
      await page.mouse.move(spot.x, spot.y, { steps: 4 });
    }
    await expect(says).toHaveText(word);
    await page.mouse.up();
    await expect(found).toHaveCount(2);
  });
  await step(page, "The same word again, and letters that aren't a word, are told apart kindly", async () => {
    await tapOut(words[0]);
    await button(page, "Done").click();
    await expect(says).toHaveText(`You have ${words[0]} already`);
    const nonsense = (await letters.allTextContents()).filter((l) => !"AEIOU".includes(l)).slice(0, 3).join("");
    await tapOut(nonsense);
    await button(page, "Done").click();
    await expect(says).toHaveText(`${nonsense} isn’t in our list`);
    await expect(found).toHaveCount(2);
  });
  await step(page, "Mix moves the letters, and keeps them all", async () => {
    const before = await letters.first().boundingBox();
    await button(page, "Mix").click();
    await settled(page);
    const spots = await page.locator("#board .letter").evaluateAll((all) => all.map((b) => b.style.left + b.style.top));
    expect(new Set(spots).size).toBe(6);
    expect(await letters.first().boundingBox()).not.toEqual(before);
  });
  await step(page, "It's as she left it after coming back", async () => {
    await page.reload();
    await expect(found).toHaveCount(2);
  });
  await step(page, "A hint gives the next letter, and the last word finishes it", async () => {
    await button(page, "Hint").click();
    await expect(page.locator("#words li:not(.found) b:not(:empty)")).toHaveCount(1);
    const have = await found.allTextContents();
    for (const word of words.filter((w) => !have.includes(w))) { await tapOut(word); await button(page, "Done").click(); }
    await expect(page.locator(".note-done strong")).toHaveText("Every word found! Merry Christmas, Amy.");
    await button(page, "Share how it went").click();
    expect((await page.evaluate(() => window.shared)).text).toMatch(/^Word Wreath, Dec 26\n🌿 \d+ words\n1 hint\nhttps?:.+wreath\.html$/u);
  });
});

test("Word Wreath takes a real word that isn't on the list as an extra, and works from a keyboard", async ({ page }) => {
  await at(page, "2027-02-02T10:00:00-05:00");
  await page.goto("wreath.html");
  const six = await page.locator("#board .letter").allTextContents();
  const fits = (word) => { const left = [...six]; return [...word].every((l) => { const i = left.indexOf(l); left[i] = ""; return i >= 0; }); };
  const words = wreathsIn("WREATH").find(([base]) => fits(base))[1].split(" ");
  const extra = WREATHS.split("window.WREATH_EXTRA = `")[1].split("`")[0].trim().split(/\s+/).find((w) => fits(w) && !words.includes(w));
  await page.keyboard.type(extra);
  await page.keyboard.press("Enter");
  await expect(page.locator("#word")).toHaveText(`${extra} is an extra word. That makes 1.`);
  await expect(page.locator("#words .found")).toHaveCount(0);
});

test("Word Quilt and Word Wreath have a holiday's own words", async ({ page }) => {
  await at(page, "2027-02-02T10:00:00-05:00");
  await page.goto("quilt.html");
  const own = await page.evaluate(() => window.CROSSWORD_HOLIDAYS), wreaths = wreathsIn("WREATH_HOLIDAYS"), names = Object.keys(own);
  expect(wreaths.map(([name]) => name).sort()).toEqual([...names].sort());
  for (const [day, name] of [["2026-12-31", "New Year’s Eve"], ["2027-01-18", "Martin Luther King Jr. Day"], ["2027-02-14", "Valentine’s Day"], ["2027-02-15", "Presidents’ Day"], ["2027-03-17", "St. Patrick’s Day"], ["2027-03-28", "Easter"], ["2027-05-09", "Mother’s Day"], ["2027-05-31", "Memorial Day"],
    ["2027-06-19", "Juneteenth"], ["2027-06-20", "Father’s Day"], ["2027-07-04", "Fourth of July"], ["2027-09-06", "Labor Day"], ["2027-10-31", "Halloween"], ["2027-11-11", "Veterans Day"], ["2027-11-25", "Thanksgiving"]]) await step(page, name, async () => {
    await at(page, day + "T10:00:00-05:00");
    await page.goto("quilt.html");
    const letters = await page.evaluate(() => {
      while (!document.getElementById("hint").hidden) document.getElementById("hint").click();
      return [...document.querySelectorAll("#board > *")].map((b) => b.textContent);
    });
    const known = own[name].trim().split("\n").map((line) => line.split("|")[0]);
    expect(quiltWords(letters).some((w) => known.includes(w)), quiltWords(letters).join()).toBe(true);
    await page.goto("wreath.html");
    const [, base, words] = wreaths.find(([n]) => n === name);
    expect((await page.locator("#board .letter").allTextContents()).sort()).toEqual([...base].sort());
    await expect(page.locator("#words li")).toHaveCount(words.split(" ").length);
  });
});

test("Every wreath can be made from its letters", () => {
  const lists = [wreathsIn("WREATH"), wreathsIn("WREATH_CHRISTMAS")];
  expect(lists.map((l) => l.length)).toEqual([154, 28]);
  for (const [base, line] of [...lists.flat(), ...wreathsIn("WREATH_HOLIDAYS").map((l) => l.slice(1))]) {
    const words = line.split(" ");
    expect(base).toMatch(/^[A-Z]{6}$/);
    expect(words).toContain(base);
    expect(new Set(words).size, base).toBe(words.length);
    expect(words.length, base).toBeGreaterThan(6);
    expect(words.length, base).toBeLessThan(10);
    for (const word of words) {
      const left = [...base];
      expect(word.length, word).toBeGreaterThan(2);
      for (const l of word) { expect(left, `${word} from ${base}`).toContain(l); left.splice(left.indexOf(l), 1); }
    }
  }
});

// Each line of sayings.js is a saying and what it means.
const SAYINGS = readFileSync(new URL("../sayings.js", import.meta.url), "utf8");
const sayingsIn = (name) => SAYINGS.split(`window.${name} = \``)[1].split("`")[0].trim().split("\n").map((line) => line.split("|"));

test("Secret Saying", { tag: "@tablet" }, async ({ page }) => {
  await at(page, "2026-12-26T10:00:00-05:00");
  await page.addInitScript(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  await page.goto("./");
  await tile(page, "Words").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Secret Saying" }));
  const boxes = page.locator("#board button"), key = (letter) => page.locator("#keys").getByRole("button", { name: letter, exact: true });
  const read = () => boxes.evaluateAll((all) => all.map((b) => ({ n: b.dataset.n, letter: b.querySelector("b").textContent, given: b.classList.contains("given") })));
  const start = await read(), shape = await page.locator("#board .word").evaluateAll((all) => all.map((w) => w.querySelectorAll("button").length).join());
  const [saying, meaning] = sayingsIn("SAYINGS_CHRISTMAS").find(([s]) => {
    const letters = s.toUpperCase().replace(/[^A-Z]/g, "");
    return s.split(" ").map((w) => w.replace(/[^a-z]/gi, "").length).join() === shape && start.every((b, i) => !b.given || b.letter === letters[i]);
  });
  const answer = saying.toUpperCase().replace(/[^A-Z]/g, "");
  await step(page, "Some letters are given, a number is the same letter all through, and it all fits", async () => {
    for (const [i, box] of start.entries()) for (const [j, other] of start.entries()) expect(box.n === other.n, `${i} and ${j}`).toBe(answer[i] === answer[j]);
    expect(start.some((b) => b.given)).toBe(true);
    expect(start.some((b) => !b.letter)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  });
  const open = start.findIndex((b) => !b.letter);
  await step(page, "A letter goes in every box with that number", async () => {
    await boxes.nth(open).click();
    await key(answer[open]).click();
    for (const [i, box] of (await read()).entries()) if (answer[i] === answer[open]) expect(box.letter).toBe(answer[open]);
  });
  await step(page, "Two letters the wrong way round are counted once every box is full", async () => {
    const left = [...new Set((await read()).map((b, i) => b.letter ? "" : answer[i]).filter(Boolean))];
    const put = async (place, letter) => { await boxes.nth(answer.indexOf(place)).click(); await key(letter).click(); };
    for (const letter of left.slice(2)) await put(letter, letter);
    await put(left[0], left[1]);
    await put(left[1], left[0]);
    await expect(page.locator("#say")).toHaveText("So close! Two letters aren’t right yet.");
  });
  await step(page, "It's as she left it after coming back", async () => {
    const before = await read();
    await page.reload();
    expect(await read()).toEqual(before);
  });
  await step(page, "Two hints put them right, and it says what the saying is from", async () => {
    await button(page, "Hint").click();
    await button(page, "Hint").click();
    await expect(page.locator(".note-done strong")).toHaveText("You cracked it! Merry Christmas, Amy.");
    await expect(page.locator("#meaning")).toHaveText(meaning);
    await button(page, "Share how it went").click();
    expect((await page.evaluate(() => window.shared)).text).toMatch(/^Secret Saying, Dec 26\n🗝️ Solved with 2 hints\nhttps?:.+saying\.html$/u);
  });
});

test("Erase takes back the letter just typed in Secret Saying", async ({ page }) => {
  await at(page, "2027-02-02T10:00:00-05:00");
  await page.goto("saying.html");
  const typed = page.locator("#board button:not(.given) > b:not(:empty)"), given = await page.locator("#board .given b").allTextContents();
  const [first, second] = [..."QZXJV"].filter((letter) => !given.includes(letter));
  const key = (name) => page.locator("#keys").getByRole("button", { name, exact: true });
  const box = await page.locator("#board .on").getAttribute("data-n");
  await key(first).click();
  await key(second).click();
  await key("Erase").click();
  expect([...new Set(await typed.allTextContents())]).toEqual([first]);
  await key("Erase").click();
  await expect(typed).toHaveCount(0);
  await expect(page.locator("#board .on")).toHaveAttribute("data-n", box);
  await key("Erase").click(); // nothing left to take back
  await expect(typed).toHaveCount(0);
});

test("On a small phone, Word Wreath and Secret Saying say how to start until the first move", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 553 });
  await at(page, "2027-02-02T10:00:00-05:00");
  await page.goto("wreath.html");
  await expect(page.locator("#word")).toHaveText("Slide or tap letters to spell a word.");
  await button(page, "Hint").click();
  await expect(page.locator("#word")).toHaveText("");
  await page.reload();
  await expect(page.locator("#word")).toHaveText("");
  await page.goto("saying.html");
  await expect(page.locator("#say")).toHaveText("Each number stands for one letter.");
  await button(page, "Hint").click();
  await expect(page.locator("#say")).toHaveText("");
  await page.setViewportSize({ width: 390, height: 797 }); // here it's under the name of the game
  await button(page, "Today’s saying").or(button(page, "New saying")).click();
  await expect(page.locator(".how")).toBeVisible();
  await expect(page.locator("#say")).toHaveText("");
});

test("Every secret saying fits on a phone and a small tablet, and can be solved", async ({ page }) => {
  test.slow();
  for (const [name, day, count] of [["SAYINGS", "2027-02-02T10:00:00-05:00", 185], ["SAYINGS_CHRISTMAS", "2026-12-24T10:00:00-05:00", 30]]) await step(page, `${name}: ${count} of them`, async () => {
    const all = sayingsIn(name);
    expect(new Set(all.map(([saying]) => saying)).size).toBe(count);
    for (const [saying, meaning] of all) {
      expect(saying).toMatch(/^[A-Za-z’,.!: -]+[.!]$/);
      expect(meaning, saying).toMatch(/^[A-Z“].*[.”]$/);
    }
    await at(page, day);
    for (const [width, height] of [[375, 553], [960, 600]]) {
      await page.setViewportSize({ width, height });
      await page.goto("saying.html");
      // The longest is given to the page in place of the day's own.
      const longest = all.map(([saying]) => saying).sort((a, b) => b.length - a.length).slice(0, 4);
      for (const saying of longest) {
        await page.route("**/sayings.js", (route) => route.fulfill({ contentType: "text/javascript", body: `window.${name} = ${JSON.stringify(saying + "|x")};` }));
        await page.reload();
        await expect(page.locator("#board .word")).toHaveCount(saying.split(" ").length);
        expect(await page.locator(width < 400 ? "#keys" : "#next").evaluate((b) => b.getBoundingClientRect().bottom - innerHeight), `${saying} at ${width}`).toBeLessThanOrEqual(0);
        await page.unroute("**/sayings.js");
      }
    }
  });
});

test("On a tall phone, the small letters and numbers use the room", async ({ page }) => {
  test.slow();
  for (const [width, height] of [[375, 812], [430, 932]]) for (let n = 0; n < 6; n++) {
    await page.setViewportSize({ width, height });
    await at(page, new Date(Date.UTC(2026, 11, 26 + n * 17, 15)).toISOString());
    for (const [address, what, size] of [["saying.html", "#board small", 14], ["crossword.html", "#grid b", 26], ["wreath.html", ".finds b", 19]]) {
      await page.goto(address);
      await settled(page);
      expect(parseFloat(await page.locator(what).first().evaluate((e) => getComputedStyle(e).fontSize)), address).toBeGreaterThanOrEqual(size);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), address).toBeLessThanOrEqual(0);
      const choices = await page.locator(".choices").boundingBox();
      expect(choices.y + choices.height, address).toBeLessThanOrEqual(height - 81); // what an iPhone keeps for itself at the top and bottom
    }
  }
});

// ---- Sudoku ----
const SUDOKU_GROUPS = [...Array(9).keys()].flatMap((g) => [[...Array(9).keys()].map((n) => g * 9 + n), [...Array(9).keys()].map((n) => n * 9 + g),
  [...Array(9).keys()].map((n) => Math.floor(g / 3) * 27 + g % 3 * 3 + Math.floor(n / 3) * 9 + n % 3)]);
// Every answer to a sudoku, up to two, worked out apart from the app.
const sudokuAnswers = (cells) => {
  const found = [], grid = [...cells], near = grid.map((_, i) => [...new Set(SUDOKU_GROUPS.filter((g) => g.includes(i)).flat())].filter((j) => j !== i));
  const go = () => {
    let best = -1, options = null;
    for (let i = 0; i < 81; i++) if (!grid[i]) {
      const can = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => !near[i].some((j) => grid[j] === v));
      if (!options || can.length < options.length) { best = i; options = can; }
      if (!can.length) return;
    }
    if (best < 0) return found.push([...grid]);
    for (const v of options) { grid[best] = v; go(); if (found.length > 1) return; }
    grid[best] = 0;
  };
  go();
  return found;
};
const numbersIn = (page) => page.locator("#board button").evaluateAll((all) => all.map((b) => Number(b.querySelector("b")?.textContent || 0)));

test("Every sudoku has one answer, and never needs a guess", async ({ page }) => {
  test.slow();
  for (const [level, address, fewest, most] of [["Gentle", "sudoku.html", 36, 40], ["Medium", "sudoku.html?level=medium", 28, 34], ["Harder", "sudoku.html?level=hard", 24, 32]]) {
    await step(page, `${level}: thirty days of them`, async () => {
      const seen = new Set();
      for (let n = 0; n < 30; n++) {
        await at(page, new Date(Date.UTC(2026, 11, 24 + n * 37, 15)).toISOString());
        await page.goto(address);
        const cells = await numbersIn(page), given = cells.filter(Boolean).length;
        expect(cells).toHaveLength(81);
        expect(given).toBeGreaterThanOrEqual(fewest);
        expect(given).toBeLessThanOrEqual(most);
        expect(sudokuAnswers(cells)).toHaveLength(1);
        seen.add(cells.join(""));
      }
      expect(seen.size).toBe(30);
    });
  }
});

test("Sudoku @tablet", { tag: "@android" }, async ({ page }) => {
  await at(page, "2026-12-26T10:00:00-05:00");
  await page.addInitScript(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  await page.goto("./");
  await tile(page, "Trivia and logic").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Sudoku" }));
  const square = (i) => page.locator("#board button").nth(i), key = (n) => page.locator("#keys button").nth(n - 1);
  const start = await numbersIn(page), [answer] = sudokuAnswers(start), empty = start.flatMap((v, i) => v ? [] : [i]);
  await step(page, "Tap a square, then a number", async () => {
    await key(5).click();
    await expect(page.locator("#say")).toHaveText("Tap a square first, then a number.");
    await square(empty[0]).click();
    await key(answer[empty[0]]).click();
    expect((await numbersIn(page))[empty[0]]).toBe(answer[empty[0]]);
  });
  await step(page, "The numbers it came with stay put", async () => {
    await square(start.findIndex(Boolean)).click();
    await key(1).click();
    await expect(page.locator("#say")).toHaveText("That one came with the puzzle, so it stays.");
  });
  await step(page, "Two of the same in a line show at once, and one can be erased", async () => {
    const i = empty[1], twin = start.find((v, j) => v && j !== i && Math.floor(j / 9) === Math.floor(i / 9));
    await square(i).click();
    await key(twin).click();
    await expect(square(i)).toHaveClass(/clash/);
    await button(page, "Erase").click();
    expect((await numbersIn(page))[i]).toBe(0);
  });
  await step(page, "Notes keep small numbers in a square, and tidy themselves", async () => {
    const i = empty[1], [a, b] = [answer[i], answer[i] % 9 + 1];
    await button(page, "Notes").click();
    await key(a).click();
    await key(b).click();
    await expect(square(i).locator("small").filter({ hasText: /\d/ })).toHaveText([a, b].sort().map(String));
    await button(page, "Notes").click();
    const other = empty.find((j) => j !== i && j !== empty[0] && answer[j] === a);
    await square(other).click();
    await key(a).click(); // somewhere else, so the note may stay
    await square(i).click();
    await key(a).click();
    expect((await numbersIn(page))[i]).toBe(a);
  });
  await step(page, "A hint points to a certain square and says why", async () => {
    await button(page, "Hint").click();
    await expect(page.locator("#say")).toHaveText(/^In this (box|row|column), an? \d can only go here\.$|^Only an? \d fits here/);
    await expect(page.locator("#board .here")).toHaveCount(1);
  });
  await step(page, "It's as they left it after coming back", async () => {
    const before = await numbersIn(page);
    await page.reload();
    expect(await numbersIn(page)).toEqual(before);
  });
  await step(page, "The last number finishes it", async () => {
    const now = await numbersIn(page);
    for (const i of empty.filter((j) => !now[j])) { await square(i).click(); await key(answer[i]).click(); }
    await expect(page.locator(".note-done strong")).toHaveText("Every number’s in place! Merry Christmas, Amy.");
    await button(page, "Share how it went").click();
    expect((await page.evaluate(() => window.shared)).text).toMatch(/^Sudoku, Dec 26\n🔢 Solved with 1 hint\nhttps?:.+sudoku\.html$/u);
  });
  await step(page, "The other levels have puzzles of their own, still to do", async () => {
    await follow(page, page.getByRole("link", { name: "Harder" }));
    await expect(page.locator("#day")).toHaveText("Today’s sudoku, the same for everyone");
    await expect(page.getByRole("link", { name: "Harder" })).toHaveAttribute("aria-current", "page");
    expect(await numbersIn(page)).not.toEqual(start);
  });
});

test("Hints alone can finish the hardest sudoku", async ({ page }) => {
  await at(page, "2027-03-03T10:00:00-05:00");
  await page.goto("sudoku.html?level=hard");
  await step(page, "Following them one at a time fills it in", async () => {
    while (await button(page, "Hint").isVisible()) {
      await button(page, "Hint").click();
      const n = Number(/\b(\d) (can|fits)/.exec(await page.locator("#say").textContent())[1]);
      await page.locator("#keys button").nth(n - 1).click();
    }
    await expect(page.locator(".note-done strong")).toContainText("Every number’s in place!");
  });
});

// ---- Cozy Mystery ----
// Works a mystery out from the words on the page alone, apart from the app: every way it could have been that fits the clues.
const mysteryAnswers = (page) => page.evaluate(() => {
  const text = (at) => [...document.querySelectorAll(at)].map((n) => n.textContent.toLowerCase());
  const people = text("#board .who"), items = text("#board .item"), orders = [];
  const add = (done) => done.length === 4 ? orders.push(done) : [0, 1, 2, 3].forEach((n) => done.includes(n) || add([...done, n]));
  add([]);
  // Whether each person is with an item (0 to 7) in one way it could have been
  const fits = (clue, way) => {
    const has = (p, i) => way[i > 3 ? 1 : 0][p] === i % 4;
    const named = people.map((name, p) => [clue.search(new RegExp(`\\b${name}\\b`)), p]).filter(([i]) => i >= 0).map(([, p]) => p);
    const about = items.map((item, i) => [clue.search(new RegExp(`\\b${item}\\b`)), i]).filter(([i]) => i >= 0).map(([, i]) => i);
    if (clue.startsWith("neither")) return named.every((p) => !has(p, about[0]));
    if (clue.startsWith("of ")) return named.some((p) => has(p, about[0]) && named.some((q) => q !== p && has(q, about[1])));
    if (clue.startsWith("whoever")) return [0, 1, 2, 3].some((p) => has(p, about[0]) && has(p, about[1])) === !clue.includes("wasn’t");
    return about.some((i) => has(named[0], i));
  };
  const clues = text("#clues button"), ways = orders.flatMap((a) => orders.map((b) => [a, b])).filter((way) => clues.every((clue) => fits(clue, way)));
  const evidence = document.getElementById("evidence").textContent.toLowerCase(), found = items.findIndex((item) => evidence.includes(` the ${item}.`));
  return { clues: clues.length, people, ways, who: ways.map((way) => people[way[found > 3 ? 1 : 0].indexOf(found % 4)]) };
});

test("Every mystery has one answer, and hints that reach it", async ({ page }) => {
  test.slow();
  for (let n = 0; n < 40; n++) {
    await at(page, new Date(Date.UTC(2026, 11, 24 + n * 23, 15)).toISOString());
    await page.goto("mystery.html");
    const { clues, ways, who } = await mysteryAnswers(page);
    expect(ways).toHaveLength(1);
    expect(clues).toBeGreaterThanOrEqual(4);
    expect(clues).toBeLessThanOrEqual(6);
    if (n % 8) continue;
    while (await button(page, "Hint").isVisible()) await button(page, "Hint").click();
    expect((await page.locator(".note-done strong").textContent()).toLowerCase()).toContain(`it was ${who[0]}!`);
  }
});

test("New Year's Eve asks its own trivia", async ({ page }) => {
  await at(page, "2026-12-31T10:00:00-05:00");
  await page.goto("./");
  await expect(today(page).first()).toHaveText("Trivia");
  await at(page, "2026-12-24T10:00:00-05:00");
  await page.goto("./");
  await expect(today(page).first()).toHaveText("Christmas Trivia");
});

test("The same mystery doesn't come round for weeks", async ({ page }) => {
  const asked = [];
  for (let n = 0; n < 45; n++) {
    await at(page, new Date(Date.UTC(2027, 5, 21 + n, 15)).toISOString()); // the summer, whose only holiday brings its own
    await page.goto("mystery.html");
    asked.push(await page.locator("#ask").textContent());
  }
  expect(new Set(asked).size).toBe(45);
});

test("A holiday has a mystery of its own", async ({ page }) => {
  for (const [day, asks] of [["2027-10-31", "Who ate all the candy corn?"], ["2027-11-25", "Who ate the last slice of pumpkin pie?"], ["2027-05-09", "Who made Mom breakfast in bed?"]]) {
    await at(page, day + "T10:00:00-05:00");
    await page.goto("mystery.html");
    await expect(page.locator("#ask")).toHaveText(asks);
    await button(page, "New mystery").click(); // an extra one is an ordinary one
    await expect(page.locator("#ask")).not.toHaveText(asks);
  }
});

test("Cozy Mystery @tablet", { tag: "@android" }, async ({ page }) => {
  await at(page, "2027-02-02T10:00:00-05:00");
  await page.addInitScript(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  await page.goto("./");
  await tile(page, "Trivia and logic").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Cozy Mystery" }));
  const { ways: [way], who: [who] } = await mysteryAnswers(page);
  const cell = (kind, person, item) => page.locator("#board button").nth(kind * 16 + item * 4 + person); // row by row
  await step(page, "One tap is a cross, two a check, and three clears it", async () => {
    await cell(0, 0, 0).click();
    await expect(cell(0, 0, 0)).toHaveAccessibleName(/: no$/);
    await cell(0, 0, 0).click();
    await expect(cell(0, 0, 0)).toHaveAccessibleName(/: yes$/);
    await expect(page.locator("#board .no")).toHaveCount(6); // the rest of its row and column cross themselves off
    await cell(0, 0, 0).click();
    await expect(page.locator("#board .no, #board .yes")).toHaveCount(0);
  });
  await step(page, "A clue can be crossed off, and it's all there after coming back", async () => {
    await cell(1, 2, 1).click();
    await page.locator("#clues button").first().click();
    await page.reload();
    await expect(page.locator("#clues button").first()).toHaveAttribute("aria-pressed", "true");
    await expect(cell(1, 2, 1)).toHaveClass(/no/);
    await cell(1, 2, 1).click();
    await cell(1, 2, 1).click();
  });
  const check = async (kind, person, item) => { while (!/yes/.test(await cell(kind, person, item).getAttribute("class"))) await cell(kind, person, item).click(); };
  await step(page, "All filled in but not quite right, it says which clue doesn't fit", async () => {
    for (let p = 0; p < 4; p++) await check(0, p, way[0][p]);
    for (let p = 0; p < 4; p++) await check(1, p, way[1][(p + 1) % 4]);
    await expect(page.locator("#say")).toHaveText(/^Almost\. That doesn’t fit clue [1-6]\.$/);
  });
  await step(page, "A hint finds the mark that's wrong", async () => {
    await button(page, "Hint").click();
    await expect(page.locator("#say")).toHaveText("This mark isn’t right. Tap it to change it.");
    await expect(page.locator("#board .look")).toHaveCount(1);
  });
  await step(page, "Put right, it says who did it", async () => {
    for (let p = 0; p < 4; p++) await check(1, p, way[1][p]);
    await expect(page.locator(".note-done strong")).toHaveText(new RegExp(`^It was ${who}! Well done, Amy\\.$`, "i"));
    await button(page, "Share how it went").click();
    expect((await page.evaluate(() => window.shared)).text).toMatch(/^Cozy Mystery, Feb 2\n🔎 Solved with 1 hint\nhttps?:.+mystery\.html$/u);
  });
});

test("Cozy Mystery's hints and its ending are in sight on a small phone", async ({ page }) => {
  // Whether something is on the screen with nothing in front of it, once the page has stopped moving
  const seen = (what) => expect.poll(() => what.evaluate((n) => {
    const box = n.getBoundingClientRect();
    return [box.top + 3, box.bottom - 3].every((y) => { const top = document.elementFromPoint(box.left + box.width / 2, y); return !!top && (n.contains(top) || top.contains(n)) && y > 0 && y < innerHeight; });
  })).toBe(true);
  for (const [width, height] of [[375, 553], [390, 664], [390, 797]]) await step(page, `On a screen of ${width} by ${height}`, async () => {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => localStorage.removeItem("mystery")).catch(() => {});
    await at(page, "2026-12-27T10:00:00-05:00");
    await page.goto("mystery.html");
    await seen(page.locator("#say")); // how to mark a square
    for (let n = 0; n < 3; n++) {
      await button(page, "Hint").click();
      await expect(page.locator("#say")).toContainText(/tells us|From the marks/);
      await seen(page.locator("#say"));
      await seen(page.locator("#board .look"));
    }
    while (await button(page, "Hint").isVisible()) await button(page, "Hint").click();
    await seen(page.locator(".note-done strong"));
  });
});

// ---- Hide and Seek ----
const spotted = (page) => page.locator("#board button");
test("Hide and Seek @tablet", { tag: "@android" }, async ({ page }) => {
  await page.addInitScript(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  await at(page, "2027-04-07T10:00:00-04:00");
  await page.goto("./");
  await tile(page, "Pictures and places").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Hide and Seek" }));
  await step(page, "Eight things are on the list, and hiding in the picture", async () => {
    await expect(page.locator("#list li")).toHaveCount(8);
    await expect(spotted(page)).toHaveCount(8);
    expect(await page.locator("#board img").evaluate(async (i) => { await i.decode(); return i.naturalWidth; })).toBeGreaterThan(0);
  });
  await step(page, "Tapping one circles it and crosses it off", async () => {
    await spotted(page).first().click();
    await expect(page.locator("#board .found")).toHaveCount(1);
    await expect(page.locator("#list .got")).toHaveCount(1);
    await expect(page.locator("#say")).toHaveText(/^You found the .+! 7 to go\.$/);
  });
  await step(page, "A tap on nothing does no harm", async () => {
    const empty = await page.locator("#board").evaluate((b) => {
      const box = b.getBoundingClientRect();
      for (let y = 20; y < box.height; y += 10) for (let x = 20; x < box.width; x += 10) if (document.elementFromPoint(box.left + x, box.top + y) === b) return { x, y };
    });
    await page.locator("#board").click({ position: empty });
    await expect(page.locator("#board .found")).toHaveCount(1);
  });
  await step(page, "A hint says what to look for, and circles where", async () => {
    await button(page, "Hint").click();
    const name = (await page.locator("#say").textContent()).match(/^Look for the (.+) inside the circle\.$/)[1];
    await expect(page.locator("#list li:not(.got)").filter({ hasText: new RegExp(`^${name}$`, "i") })).toHaveCount(1);
    await settled(page);
    const inside = () => page.evaluate(() => {
      const ring = document.querySelector(".around").getBoundingClientRect(), middle = [ring.x + ring.width / 2, ring.y + ring.height / 2];
      return [...document.querySelectorAll("#board button:not(.found)")].filter((b) => { const r = b.getBoundingClientRect(); return Math.hypot(r.x + r.width / 2 - middle[0], r.y + r.height / 2 - middle[1]) < ring.width / 2; }).length;
    });
    expect(await inside()).toBeGreaterThan(0);
    const wide = (await page.locator(".around").boundingBox()).width;
    await button(page, "Hint").click();
    await expect.poll(async () => (await page.locator(".around").boundingBox()).width).toBeLessThan(wide);
    expect(await inside()).toBeGreaterThan(0);
  });
  await step(page, "What's found is still found after leaving", async () => {
    await page.reload();
    await expect(page.locator("#board .found")).toHaveCount(1);
  });
  await step(page, "Finding them all finishes it", async () => {
    while (await page.locator("#board button:not(.found)").count()) await page.locator("#board button:not(.found)").first().click();
    await expect(page.locator(".note-done strong")).toHaveText("You found them all! Well done, Amy.");
    await button(page, "Share how it went").click();
    expect((await page.evaluate(() => window.shared)).text).toMatch(/^Hide and Seek, Apr 7\n🔍 Found all 8, 2 hints\nhttps?:.+\/seek\.html$/);
  });
});

test("Finding something else in Hide and Seek leaves it clear what the circle is for", async ({ page }) => {
  await at(page, "2027-04-07T10:00:00-04:00");
  await page.goto("seek.html");
  await button(page, "Hint").click();
  const wanted = (await page.locator("#say").textContent()).match(/^Look for the (.+) inside the circle\.$/)[1];
  await settled(page);
  // The buttons go from left to right, not in the order of the list, and the first isn't the one in the circle that day.
  await page.locator("#board button").first().click();
  await expect(page.locator(".around")).toBeVisible();
  await expect(page.locator("#say")).toHaveText(new RegExp(`^You found the .+! 7 to go\\. Look for the ${wanted} inside the circle\\.$`));
});

test("Holidays have hunts of their own", async ({ page }) => {
  const pictures = new Set();
  for (const [day, name, what] of [["2027-01-01", "Clock Hunt", "clocks"], ["2027-02-14", "Heart Hunt", "hearts"], ["2027-02-15", "Top Hat Hunt", "top hats"], ["2027-03-17", "Shamrock Hunt", "shamrocks"], ["2027-03-28", "Egg Hunt", "eggs"], ["2027-05-09", "Bouquet Hunt", "bouquets"],
    ["2027-06-20", "Necktie Hunt", "neckties"], ["2027-07-04", "Star Hunt", "stars"], ["2027-09-06", "Picnic Hunt", "picnic baskets"], ["2027-10-31", "Ghost Hunt", "ghosts"], ["2027-11-25", "Pie Hunt", "slices of pie"]]) {
    await step(page, `${name}, on ${day}`, async () => {
      await at(page, day + "T10:00:00-05:00");
      await page.goto("./");
      await expect(one(page, name)).toBeVisible();
      pictures.add(await one(page, name).locator(".picture").innerHTML()); // of what's hiding
      await follow(page, one(page, name));
      await expect(page.locator("h1")).toHaveText(name);
      await expect(spotted(page)).toHaveCount(10);
      await expect(page.locator("#list li")).toHaveCount(10);
    });
  }
  for (const [day, name, what] of [["2026-12-24", "Candy Cane Hunt", "candy canes"], ["2026-12-25", "Candy Cane Hunt", "candy canes"], ["2026-12-31", "Clock Hunt", "clocks"]]) await step(page, `${name}, on ${day}, in the menu`, async () => {
    await at(page, day + "T10:00:00-05:00");
    await page.goto("./");
    await tile(page, "Pictures and places").click();
    await follow(page, sheet(page).getByRole("link", { name: "Play " + name }));
    await expect(page.locator("#how")).toContainText(`Ten ${what} are hiding`);
    await expect(spotted(page)).toHaveCount(10);
  });
  expect(pictures.size).toBe(11);
  await step(page, "Finding all ten fills the row", async () => {
    for (let n = 1; n <= 10; n++) {
      await page.locator("#board button:not(.found)").first().click();
      await expect(page.locator("#list .got")).toHaveCount(n);
    }
    await expect(page.locator(".note-done")).toContainText("You found them all!");
  });
});

test("Everything in Hide and Seek can be seen and tapped, all year", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (let n = 0; n < 60; n++) {
    await at(page, new Date(Date.UTC(2026, 11, 24 + n * 7, 15)).toISOString());
    await page.goto("seek.html");
    await expect(spotted(page).first()).toBeVisible();
    const found = await page.evaluate(() => {
      const box = document.getElementById("board").getBoundingClientRect(), all = [...document.querySelectorAll("#board button")].map((b) => b.getBoundingClientRect());
      const middle = (r) => [r.x + r.width / 2, r.y + r.height / 2];
      return {
        many: all.length, wanted: document.querySelectorAll("#list li").length,
        out: all.filter((r) => r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1).length,
        closest: Math.min(...all.flatMap((a, i) => all.slice(i + 1).map((b) => Math.hypot(middle(a)[0] - middle(b)[0], middle(a)[1] - middle(b)[1])))) / box.width,
        hidden: all.filter((r) => !document.elementFromPoint(...middle(r)).closest("button")).length,
      };
    });
    expect(found.many, `week ${n}`).toBe(found.wanted);
    expect([8, 10]).toContain(found.many);
    expect(found.out).toBe(0);
    expect(found.closest).toBeGreaterThan(.11);
    expect(found.hidden).toBe(0);
  }
});

// ---- Trim the Tree, and other things to decorate ----
const hung = (page) => page.locator("#board > button"), tray = (page) => page.locator("#tray button");
const middleOf = async (thing) => { const b = await thing.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
test("Trim the Tree @tablet", { tag: "@android" }, async ({ page }) => {
  await page.addInitScript(() => {
    navigator.canShare = () => true;
    navigator.share = (what) => { window.shared = what; return Promise.resolve(); };
  });
  await at(page, "2026-12-24T10:00:00-05:00");
  await page.goto("./");
  await tile(page, "Christmas").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Trim the Tree" }));
  await step(page, "Tapping hangs things on the tree, each in its own place", async () => {
    await expect(tray(page)).toHaveCount(12);
    await expect(page.locator("#say")).toContainText("Tap something to hang it");
    for (const name of ["Gold star", "Red ball", "Bell"]) await button(page, "Add: " + name).click();
    await expect(hung(page)).toHaveCount(3);
    const [a, b, c] = await Promise.all([0, 1, 2].map((i) => middleOf(hung(page).nth(i))));
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(20);
    expect(Math.hypot(c[0] - b[0], c[1] - b[1])).toBeGreaterThan(20);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  });
  await step(page, "One can be bigger, turned, or taken off", async () => {
    const before = (await hung(page).nth(2).boundingBox()).width;
    await button(page, "Bigger").click();
    expect((await hung(page).nth(2).boundingBox()).width).toBeGreaterThan(before * 1.1);
    await button(page, "Turn").click();
    await expect(hung(page).nth(2).locator("svg")).toHaveCSS("transform", /matrix\(0\.9/);
    await button(page, "Take off").click();
    await expect(hung(page)).toHaveCount(2);
    await expect(button(page, "Bigger")).toBeHidden();
  });
  await step(page, "The color of the lights can change", async () => {
    const lights = () => page.locator("#picture").innerHTML(), before = await lights();
    await button(page, "Red lights").click();
    expect(await lights()).not.toBe(before);
    await expect(button(page, "Red lights")).toHaveAttribute("aria-pressed", "true");
  });
  await step(page, "It's just as she left it, even tomorrow", async () => {
    await at(page, "2026-12-25T09:00:00-05:00");
    await page.goto("decorate.html");
    await expect(hung(page)).toHaveCount(2);
    await expect(button(page, "Red lights")).toHaveAttribute("aria-pressed", "true");
  });
  await step(page, "All done lights it up, and the picture can be sent", async () => {
    await button(page, "All done").click();
    await expect(page.locator(".note-done strong")).toHaveText("What a beautiful tree! Merry Christmas, Amy.");
    await expect(page.locator("#board.lit .shine").first()).toBeAttached();
    const send = button(page, "Send the picture");
    await expect(async () => {
      await send.click();
      expect(await page.evaluate(() => !!window.shared)).toBe(true);
    }).toPass();
    const sent = await page.evaluate(async () => {
      const [file] = window.shared.files, picture = await createImageBitmap(file), c = document.createElement("canvas").getContext("2d");
      c.drawImage(picture, -540, -300); // the green near the top of the tree
      const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
      return { name: file.name, type: file.type, size: [picture.width, picture.height], green: g > r && g > b, text: window.shared.text };
    });
    expect(sent).toMatchObject({ name: "trim-the-tree.png", type: "image/png", size: [1200, 1200], green: true });
    expect(sent.text).toMatch(/^Look at my Christmas tree! 🎄\nhttps?:.+\/decorate\.html$/u);
  });
  await step(page, "She can change something, or start again and think better of it", async () => {
    await button(page, "Change something").click();
    await button(page, "Add: Candy cane").click();
    await expect(hung(page)).toHaveCount(3);
    await button(page, "Start again").click();
    await expect(hung(page)).toHaveCount(0);
    await button(page, "Put it all back").click();
    await expect(hung(page)).toHaveCount(3);
  });
});

test("Things to decorate can be slid into place, and off again @tablet", async ({ page }) => {
  await page.goto("decorate.html");
  const slide = async (from, to) => { await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 4 }); await page.mouse.move(...to, { steps: 4 }); await page.mouse.up(); };
  const [x, y] = await middleOf(page.locator("#board"));
  await step(page, "Straight from the tray to where it goes", async () => {
    await slide(await middleOf(tray(page).nth(1)), [x + 30, y + 20]);
    await expect(hung(page)).toHaveCount(1);
    await settled(page);
    const [a, b] = await middleOf(hung(page).first());
    expect(Math.hypot(a - x - 30, b - y - 20)).toBeLessThan(6);
  });
  await step(page, "From one place to another", async () => {
    await slide([x + 30, y + 20], [x - 40, y - 50]);
    const [a, b] = await middleOf(hung(page).first());
    expect(Math.hypot(a - x + 40, b - y + 50)).toBeLessThan(6);
  });
  await step(page, "With the arrow keys", async () => {
    const [a] = await middleOf(hung(page).first());
    await hung(page).first().focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
    expect((await middleOf(hung(page).first()))[0]).toBeGreaterThan(a + 10);
  });
  await step(page, "And off the side, to take it away", async () => {
    const box = await page.locator("#board").boundingBox();
    await slide(await middleOf(hung(page).first()), box.x + box.width + 40 < page.viewportSize().width ? [box.x + box.width + 40, y] : [x, box.y + box.height + 40]);
    await expect(hung(page)).toHaveCount(0);
  });
});

test("There's something to decorate for each time of year", async ({ page }) => {
  for (const [day, group, name, first] of [["2027-01-07", "Just for fun", "Build a Snowman", "Coal eyes"], ["2027-02-02", "Just for fun", "Decorate a Cake", "Icing swirl"], ["2027-03-27", "Just for fun", "Decorate an Egg", "Pink flower"], ["2027-07-04", "Just for fun", "Decorate a Cake", "Fireworks"],
    ["2027-10-31", "Just for fun", "Carve a Pumpkin", "Triangle eye"], ["2027-12-05", "Christmas", "Trim the Tree", "Gold star"]]) await step(page, `${name}, on ${day}`, async () => {
    await at(page, day + "T10:00:00-05:00");
    await page.goto("./");
    await tile(page, group).click();
    await follow(page, sheet(page).getByRole("link", { name: "Play " + name }));
    await expect(page.locator("h1")).toHaveText(name);
    await expect(tray(page).first()).toHaveAttribute("aria-label", "Add: " + first);
    for (let i = 0; i < 12; i++) await tray(page).nth(i).click(); // every one has a drawing, and lands on the picture
    await expect(hung(page)).toHaveCount(12);
    expect(await hung(page).evaluateAll((all) => all.filter((b) => !b.querySelector("svg > *")).length)).toBe(0);
    await button(page, "All done").click();
    await expect(page.locator(".note-done")).toBeVisible();
  });
});

test("The snowman's things go where they belong", async ({ page }) => {
  await at(page, "2027-01-12T10:00:00-05:00");
  await page.goto("decorate.html");
  const put = (name) => page.locator(`[data-name="${name}"]`).click();
  const middle = async (n) => { const box = await hung(page).nth(n).boundingBox(), all = await page.locator("#board").boundingBox(); return [(box.x + box.width / 2 - all.x) / all.width, (box.y + box.height / 2 - all.y) / all.height]; };
  await step(page, "A tap puts the hat on the head, and the buttons down the front", async () => {
    await put("Top hat");
    await put("Buttons");
    const [hat, buttons] = [await middle(0), await middle(1)];
    expect(hat[0]).toBeCloseTo(.5, 1);
    expect(hat[1]).toBeLessThan(.2);
    expect(buttons[1]).toBeGreaterThan(.45);
  });
  await step(page, "A second hat goes beside it, not on top", async () => {
    await put("Top hat");
    const [first, second] = [await middle(0), await middle(2)];
    expect(Math.hypot(first[0] - second[0], first[1] - second[1])).toBeGreaterThan(.1);
  });
  await step(page, "Its evening is lit once it's done", async () => {
    await button(page, "All done").click();
    await expect(page.locator(".note-done strong")).toContainText("What a fine snowman!");
    await expect(page.locator("#picture .shine")).toHaveCount(1);
  });
});

test("A gingerbread house to decorate, as well as the tree @tablet", async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00");
  await page.goto("decorate.html");
  await button(page, "Add: Gold star").click();
  await page.goto("./");
  await tile(page, "Christmas").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Gingerbread House" }));
  await expect(page.locator("h1")).toHaveText("Gingerbread House");
  await step(page, "Every candy has a drawing, and goes on the house", async () => {
    for (let i = 0; i < 12; i++) await tray(page).nth(i).click();
    await expect(hung(page)).toHaveCount(12);
    expect(await hung(page).evaluateAll((all) => all.filter((b) => !b.querySelector("svg > *")).length)).toBe(0);
    await button(page, "Pink icing").click();
  });
  await step(page, "All done lights the windows, and it counts for the day", async () => {
    await button(page, "All done").click();
    await expect(page.locator(".note-done strong")).toContainText("Too pretty to eat!");
    await expect(page.locator("#board.lit .shine").first()).toBeAttached();
    expect(await page.evaluate(() => localStorage.getItem("finished"))).toContain("decorate.html?scene=house");
  });
  await step(page, "The tree and the house are each kept", async () => {
    await page.goto("decorate.html");
    await expect(page.locator("h1")).toHaveText("Trim the Tree");
    await expect(hung(page)).toHaveCount(1);
    await page.goto("decorate.html?scene=house");
    await expect(hung(page)).toHaveCount(12);
    await expect(button(page, "Change something")).toBeVisible();
  });
});

// ---- Keeping what's saved ----
test("An installed copy asks the phone to keep what's saved", async ({ page }) => {
  await page.addInitScript(() => {
    window.asked = 0;
    Object.defineProperty(navigator, "standalone", { get: () => sessionStorage.getItem("home") === "yes" });
    Object.defineProperty(navigator, "storage", { get: () => sessionStorage.getItem("old") ? undefined : { persist: () => { window.asked++; return Promise.reject(new Error("no")); } } });
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const asked = async () => { await page.goto("tiles.html"); return page.evaluate(() => window.asked); };
  await step(page, "Not in a browser tab", async () => expect(await asked()).toBe(0));
  await page.evaluate(() => sessionStorage.setItem("home", "yes"));
  await step(page, "Once it's on the Home Screen", async () => expect(await asked()).toBe(1));
  await page.evaluate(() => sessionStorage.setItem("old", "yes"));
  await step(page, "A phone too old to be asked still opens the game", async () => {
    expect(await asked()).toBe(0);
    await expect(page.locator("h1")).toBeVisible();
    expect(errors).toEqual([]);
  });
});

// ---- Confetti for the day ----
test("The confetti suits the day", async ({ page }) => {
  await page.goto("trivia.html");
  for (const [day, art, fireworks] of [["2027-02-02", 0, 0], ["2026-12-24", 12, 0], ["2026-12-31", 12, 48], ["2027-02-14", 12, 0], ["2027-07-04", 12, 48], ["2027-10-31", 12, 0], ["2027-05-31", 0, 0]]) await step(page, day, async () => {
    await at(page, day + "T10:00:00-05:00");
    await page.goto("trivia.html");
    expect(await page.evaluate(() => {
      window.daily.celebrate();
      const all = [...document.querySelectorAll(".confetti")];
      return [all.filter((b) => b.querySelector("svg > *")).length, all.filter((b) => b.matches(".spark")).length, all.length > 30];
    })).toEqual([art, fireworks, true]);
    await expect(page.locator(".confetti")).toHaveCount(0, { timeout: 9000 }); // and it cleans up after itself
  });
});

// ---- On to another one ----
test("A finished puzzle leads on to another of ours", async ({ page }) => {
  await at(page, "2027-02-02T10:00:00-05:00");
  await page.goto("trivia.html");
  const seen = await page.evaluate(() => {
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
  await step(page, "Every one comes up once, and then there are no more", async () => {
    expect(new Set(seen.names.map((n) => n[0])).size).toBe(seen.count - 1);
    expect(seen.names).toHaveLength(seen.count - 1);
    for (const [name, words] of seen.names) expect(words).toBe("Next: " + name);
  });
  await step(page, "They're of different kinds, as long as there are any", async () => expect(seen.names.slice(0, 8).some((n) => n[2])).toBe(false));
});

// ---- Picture Pairs ----
// What's on each card, found the way a person would: turn over two, look, and remember.
async function lookAtAll(page) {
  const cards = page.locator("#board button"), names = [];
  for (let i = 0; i < 20; i++) {
    if (!/face down/.test(await cards.nth(i).getAttribute("aria-label"))) { names[i] = null; continue; }
    await cards.nth(i).click();
    names[i] = (await cards.nth(i).getAttribute("aria-label")).split(", ")[1];
  }
  return names;
}
test("Picture Pairs @tablet", { tag: "@android" }, async ({ page }) => {
  await at(page, "2027-02-02T10:00:00-05:00");
  await page.addInitScript(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  await page.goto("./");
  await tile(page, "Just for fun").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Picture Pairs" }));
  const cards = page.locator("#board button"), up = page.locator("#board .up");
  await step(page, "Twenty cards, all face down, and all on the screen", async () => {
    await expect(cards).toHaveCount(20);
    await expect(up).toHaveCount(0);
    const last = await cards.last().boundingBox();
    expect(last.y + last.height).toBeLessThan(page.viewportSize().height);
  });
  let names;
  await step(page, "A peek shows them all for a moment", async () => {
    await button(page, "Peek at them all").click();
    await expect(up).toHaveCount(20);
    names = await cards.evaluateAll((all) => all.map((b) => b.getAttribute("aria-label").split(", ")[1]));
    expect(new Set(names).size).toBe(10);
    for (const name of names) expect(names.filter((n) => n === name)).toHaveLength(2);
    await expect(up).toHaveCount(0);
  });
  const other = (i) => names.indexOf(names[i], i + 1), odd = names.findIndex((n, i) => i && n !== names[0]);
  await step(page, "Two that don't match turn back over", async () => {
    await cards.nth(0).click();
    await cards.nth(odd).click();
    await expect(page.locator("#say")).toContainText("Not a pair.");
    await expect(up).toHaveCount(2);
    await expect(up).toHaveCount(0);
  });
  await step(page, "Two that match stay, and are still there after coming back", async () => {
    await cards.nth(0).click();
    await cards.nth(other(0)).click();
    await expect(page.locator("#say")).toContainText("A pair! 9 to go.");
    await page.reload();
    await expect(page.locator("#board .found")).toHaveCount(2);
  });
  await step(page, "Finding them all finishes it", async () => {
    for (let i = 1; i < 20; i++) if (other(i) > 0) {
      await cards.nth(i).click();
      await cards.nth(other(i)).click();
    }
    await expect(page.locator(".note-done strong")).toHaveText("You found them all! Well done, Amy.");
    await button(page, "Share how it went").click();
    expect((await page.evaluate(() => window.shared)).text).toMatch(/^Picture Pairs, Feb 2\n🔎 10 pairs in 11 turns, 1 peek\nhttps?:.+pairs\.html$/u);
  });
  await step(page, "And another kind of puzzle is one tap away", async () => {
    const next = page.locator(".note-done").getByRole("link", { name: /^Next: / });
    const name = (await next.textContent()).replace("Next: ", "");
    await follow(page, next);
    await expect(page.locator("h1")).toHaveText(name);
  });
});

test("Picture Pairs has a holiday's own pictures", async ({ page }) => {
  for (const [day, some] of [["2026-12-24", ["Stocking", "Candy cane", "Snowflake", "Snowman", "Gingerbread", "Bell", "Holly", "Mitten", "Candle", "Ornament", "Present"]], ["2027-02-14", ["Heart", "Rose"]], ["2027-10-31", ["Bat", "Ghost"]]]) await step(page, day, async () => {
    await at(page, day + "T10:00:00-05:00");
    await page.goto("pairs.html");
    await button(page, "Peek at them all").click();
    const names = await page.locator("#board button").evaluateAll((all) => all.map((b) => b.getAttribute("aria-label").split(", ")[1]));
    expect(new Set(names).size).toBe(10);
    expect(new Set(names.filter((n) => some.includes(n))).size).toBeGreaterThanOrEqual(Math.min(8, some.length));
  });
});

test("Picture Pairs keeps up with quick taps", async ({ page }) => {
  await page.goto("pairs.html");
  const names = await lookAtAll(page); // never waits for the last two to turn back
  expect(names.filter(Boolean).length).toBeGreaterThan(17);
  await expect(page.locator("#board .up:not(.found)")).toHaveCount(0);
});

// ---- Untangle ----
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

test("Untangle @tablet", { tag: "@android" }, async ({ page }) => {
  await at(page, "2027-04-09T10:00:00-05:00");
  await page.addInitScript(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  await page.goto("./");
  await tile(page, "Just for fun").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Untangle" }));
  await settled(page);
  const board = page.locator("#board"), knob = (i) => board.locator("button").nth(i);
  const spot = async (i) => { const b = await knob(i).boundingBox(), a = await board.boundingBox(); return [(b.x + b.width / 2 - a.x) / a.width, (b.y + b.height / 2 - a.y) / a.height]; };
  await step(page, "It starts in a tangle, with nothing in bloom", async () => {
    expect(await crossings(page)).toBeGreaterThan(10);
    await expect(board.locator(".free")).toHaveCount(0);
  });
  await step(page, "A flower slides to where it's let go, with its strings", async () => {
    const box = await board.boundingBox(), from = await middle(knob(0));
    await slide(page, from, { x: box.x + box.width * .5, y: box.y + box.height * .5 });
    const [x, y] = await spot(0);
    expect(Math.abs(x - .5) + Math.abs(y - .5)).toBeLessThan(.03);
  });
  await step(page, "Or tap it, and then tap where it goes", async () => {
    await knob(1).click();
    await expect(knob(1)).toHaveClass(/chosen/);
    const box = await board.boundingBox();
    await board.click({ position: { x: box.width * .3, y: box.height * .62 } });
    const [x, y] = await spot(1);
    expect(Math.abs(x - .3) + Math.abs(y - .62)).toBeLessThan(.03);
  });
  await step(page, "It never leaves the board", async () => {
    const from = await middle(knob(0)), box = await board.boundingBox();
    await slide(page, from, { x: box.x + box.width * .5, y: box.y - 60 });
    expect((await spot(0))[1]).toBeCloseTo(.07, 1);
  });
  await step(page, "It's as they left it after coming back", async () => {
    const before = [await spot(0), await spot(1)];
    await page.reload();
    await settled(page);
    expect([await spot(0), await spot(1)]).toEqual(before);
  });
  await step(page, "Moved to their places, everything blooms", async () => {
    await untangleIt(page);
    await expect(board.locator(".free")).toHaveCount(11);
    await expect(page.locator(".note-done strong")).toHaveText("Everything’s in bloom! Well done, Amy.");
    await button(page, "Share how it went").click();
    expect((await page.evaluate(() => window.shared)).text).toMatch(/^Untangle, Apr 9\n🌸 Untangled in \d+ moves, \d+ hints\nhttps?:.+untangle\.html$/u);
  });
  await step(page, "Then it all glides into a drawing", async () => {
    await expect(board).toHaveClass(/drawn/);
    expect(await drawing(page)).toEqual([]);
    expect(await crossings(page)).toBe(0);
    await expect(board).toHaveAccessibleName(/^The tangle, now an? /);
  });
  await step(page, "The drawing is still there after coming back", async () => {
    const before = await board.getAttribute("aria-label");
    await page.reload();
    await settled(page);
    await expect(board).toHaveAccessibleName(before);
    expect(await drawing(page)).toEqual([]);
  });
  await step(page, "A new tangle puts it away", async () => {
    await button(page, "New tangle").click();
    await expect(board).not.toHaveClass(/drawn/);
    await expect(board.locator(".shape")).toHaveCount(0);
    await expect(board).toHaveAccessibleName("The tangle");
    expect(await crossings(page)).toBeGreaterThan(8);
  });
});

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

test("Every drawing in Untangle can be made from its flowers and strings", async ({ page }) => {
  await at(page, "2027-04-09T10:00:00-05:00");
  await page.goto("untangle.html");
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

for (const [name, when, what] of [["Christmas morning", "2026-12-25T10:00:00-05:00", "a Christmas tree"], ["Valentine’s Day", "2027-02-14T10:00:00-05:00", "a heart"], ["Halloween", "2027-10-31T10:00:00-04:00", "a jack-o’-lantern"]]) {
  test("Untangle ends with a drawing for " + name, async ({ page }) => {
    await at(page, when);
    await page.goto("untangle.html");
    await settled(page);
    // Nothing scrolls away before the drawing is done, so look at the moment it is.
    await page.evaluate(() => { const board = document.querySelector("#board"); new MutationObserver(() => {
      const box = board.getBoundingClientRect();
      if (board.classList.contains("drawn")) window.inSight ??= box.top >= -5 && box.bottom <= innerHeight + 5;
    }).observe(board, { attributes: true }); });
    await untangleIt(page);
    await expect(page.locator("#board")).toHaveAccessibleName("The tangle, now " + what);
    expect(await page.evaluate(() => window.inSight)).toBe(true);
    expect(await drawing(page)).toEqual([]);
    await expect(page.locator(".confetti").first()).toBeAttached();
    await expect(page.getByRole("link", { name: /^Next/ })).toBeInViewport({ ratio: .99 });
    await expect(page.locator("#board")).toBeInViewport({ ratio: .985 }); // and it’s still in sight above the note, with its line about petals
  });
}

test("Untangle joins in on a holiday", async ({ page }) => {
  await at(page, "2027-10-31T10:00:00-04:00");
  await page.goto("untangle.html");
  await expect(page.locator("#how")).toContainText("turns into a pumpkin");
  const pumpkin = await page.evaluate(() => { const g = document.createElement("div"); g.innerHTML = `<svg>${window.holidayArt("lantern")}</svg>`; return g.firstChild.innerHTML; });
  expect(await page.locator("#board .bloom").evaluateAll((all) => all.map((g) => g.innerHTML))).toEqual(Array(11).fill(pumpkin));
});

test("Every tangle can be untangled, all year", async ({ page }) => {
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

test("A hint in Untangle never hides one flower under another", async ({ page }) => {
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

// Each line of places-map.js is a place, its state or country, and where it is.
const PLACES = readFileSync(new URL("../places-map.js", import.meta.url), "utf8");
const placesIn = (name) => PLACES.split(`window.${name} = \``)[1].split("`")[0].trim().split("\n").map((line) => line.split("|"));

test("Pin the Place", { tag: "@tablet" }, async ({ page }) => {
  await at(page, "2026-12-26T10:00:00-05:00");
  await page.addInitScript(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  await page.goto("./");
  await tile(page, "Pictures and places").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Pin the Place" }));
  const board = page.locator("#board"), tells = page.locator("#tell"), all = ["PLACES", "PLACES_MORE", "PLACES_CHRISTMAS", "PLACES_WORLD", "PLACES_WORLD_MORE"].flatMap((name) => placesIn(name).map((p) => [...p, name.includes("WORLD") ? "world" : "us"]));
  // Taps where a place is on the map, as much of it as is showing.
  const tapPlace = async () => {
    await settled(page);
    const said = (await page.locator("#place").evaluate((h) => h.firstChild.textContent)).replace(/^Where is (.+)\?$/, "$1"), area = await page.locator("#place small").textContent();
    const [, , lat, lon, map] = all.find((p) => p[0] === said && p[1] === area);
    const spot = await page.evaluate(([map, lat, lon]) => {
      const to = window.MAPS[map].to(Number(lat), Number(lon)), size = window.MAPS[map].size, now = new DOMMatrix(getComputedStyle(document.querySelector("#board g")).transform);
      const seen = now.transformPoint(new DOMPoint(to[0], to[1])), box = document.getElementById("board").getBoundingClientRect();
      return { x: seen.x / size[0] * box.width, y: seen.y / size[1] * box.height };
    }, [map, lat, lon]);
    await board.click({ position: spot }); // waits until the page has faded in and takes taps
  };
  const wide = await board.evaluate((b) => b.offsetWidth > 560);
  await step(page, "The map and everything under it fits on the screen", async () => {
    await expect(tells).toHaveText("Tap the map where you think it is.");
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  });
  await step(page, "A tap drops a pin, and on a phone brings the map closer", async () => {
    await tapPlace();
    await expect(page.locator(".pin").first()).toBeVisible();
    if (!wide) await expect(button(page, "Whole map")).toBeVisible();
  });
  await step(page, "The pin can be moved before it's pinned, and then it says how near it was", async () => {
    await settled(page);
    const box = await board.boundingBox();
    await board.click({ position: { x: box.width * .3, y: box.height * .3 } });
    await tapPlace();
    await button(page, "Pin it here").click();
    await expect(tells).toHaveText(/^(Spot on|Right there|You found it)! Only (a mile|\d+ miles?) away\.$/);
    await expect(page.locator(".pin.truth")).toBeVisible();
    await expect(page.locator("#stars .hit")).toHaveCount(1);
  });
  await step(page, "Far off, it shows the way from the pin to the place", async () => {
    await button(page, "Next place").click();
    await settled(page);
    const box = await board.boundingBox();
    await board.click({ position: { x: 6, y: box.height - 20 } });
    await button(page, "Pin it here").click();
    await expect(tells).toHaveText(/^It’s over here, [\d,]+ miles from your pin\.$/);
    expect(await page.locator(".thread").getAttribute("d")).toMatch(/^M.+L.+/);
  });
  await step(page, "It carries on from the next place after coming back", async () => {
    await page.reload();
    await expect(page.locator("#stars .now")).toHaveCount(1);
    await expect(page.locator("#stars .hit, #stars .miss")).toHaveCount(2);
  });
  await step(page, "Four more, and it's done", async () => {
    for (let i = 0; i < 4; i++) {
      await tapPlace();
      if (!wide) await expect(button(page, "Whole map")).toBeVisible();
      await tapPlace();
      await button(page, "Pin it here").click();
      await expect(tells).toContainText("Only");
      await button(page, i === 3 ? "See how you did" : "Next place").click();
    }
    await expect(page.locator(".note-done strong")).toHaveText("You know your way around! 5 of 6 spot on. Merry Christmas, Amy.");
    await button(page, "Share how it went").click();
    expect((await page.evaluate(() => window.shared)).text).toMatch(/^Pin the Place, Dec 26\n📍▫️📍📍📍📍\n5 of 6 spot on, the best within .+\nhttps?:.+places\.html$/u);
  });
});

test("A double tap in Pin the Place doesn't skip the answer", async ({ page }) => {
  await at(page, "2027-02-02T10:00:00-05:00");
  await page.goto("places.html");
  await page.locator("#board").click();
  await settled(page);
  await page.locator("#on").dblclick();
  await expect(page.locator("#on")).toHaveText("Next place");
  await expect(page.locator(".pin.truth")).toBeVisible();
  await button(page, "Next place").click();
  await expect(page.locator("#on")).toHaveText("Pin it here");
});

test("The map in Pin the Place slides and zooms, and the page stays put", { tag: "@tablet" }, async ({ page, browserName }) => {
  await at(page, "2027-02-02T10:00:00-05:00");
  await page.goto("places.html");
  const board = page.locator("#board"), pin = page.locator(".pin").first(), out = page.locator("#out");
  const wide = await board.evaluate((b) => b.offsetWidth > 560), box = await board.boundingBox();
  const spot = (x, y) => ({ x: box.x + box.width * x, y: box.y + box.height * y });
  // How the map is showing: across, down, and how many times closer. And where the pin's point is.
  const now = async () => { await settled(page); return board.evaluate((b) => { const m = new DOMMatrix(getComputedStyle(b.querySelector("g")).transform); return { x: m.e, y: m.f, by: m.a }; }); };
  const point = () => pin.evaluate((p) => [parseFloat(p.style.left), parseFloat(p.style.top)]);
  const slide = async (a, b) => { await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 }); await page.mouse.move(b.x, b.y, { steps: 4 }); await page.waitForTimeout(100); await page.mouse.up(); };
  const pinch = (from, to) => board.evaluate((b, [from, to]) => {
    const r = b.getBoundingClientRect(), send = (type, id, apart) => b.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: id, pointerType: "touch", clientX: r.left + r.width / 2 + (id === 91 ? -apart : apart), clientY: r.top + r.height / 2 }));
    send("pointerdown", 91, from); send("pointerdown", 92, from);
    for (let i = 1; i <= 5; i++) for (const id of [91, 92]) send("pointermove", id, from + (to - from) * i / 5);
    send("pointerup", 91, to); send("pointerup", 92, to);
  }, [from, to]);

  await step(page, "Sliding across the whole map doesn't drop a pin", async () => {
    await slide(spot(.3, .5), spot(.6, .5));
    await expect(pin).toBeHidden();
    expect((await now()).by).toBe(1);
  });
  await step(page, wide ? "On a big map, Closer goes in where the pin is" : "The first tap goes in closer", async () => {
    await page.mouse.click(spot(.5, .5).x, spot(.5, .5).y);
    if (wide) await out.click();
    await expect(out).toHaveText("Whole map");
    expect((await now()).by).toBeCloseTo(2.2, 1);
  });
  await step(page, "Sliding moves the map with its pin, and leaves the pin on the same spot", async () => {
    const before = await now(), was = await point();
    await slide(spot(.6, .5), spot(.4, .4));
    const after = await now(), is = await point();
    expect(after.x - before.x).toBeLessThan(-100);
    expect(is[0] - was[0]).toBeCloseTo((after.x - before.x) / 970 * 100, 0);
    expect(is[1] - was[1]).toBeCloseTo((after.y - before.y) / 620 * 100, 0);
    await expect(page.locator("#on")).toHaveText("Pin it here");
  });
  await step(page, "It stops at the edge of the map", async () => {
    for (let i = 0; i < 6; i++) await slide(spot(.1, .5), spot(.9, .5));
    expect((await now()).x).toBeCloseTo(0, 1);
  });
  await step(page, "Two fingers zoom in and out, and the wheel does too", async () => {
    await pinch(30, 60);
    expect((await now()).by).toBeGreaterThan(4);
    await pinch(90, 10);
    expect((await now()).by).toBe(1);
    await expect(pin).toBeVisible();
    if (browserName === "webkit") return; // Playwright has no wheel for an iPhone's WebKit
    await page.mouse.move(spot(.5, .5).x, spot(.5, .5).y);
    for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -100 * (await page.evaluate(() => devicePixelRatio))); // a pretend phone shrinks it
    await expect.poll(async () => (await now()).by).toBeGreaterThan(1.5);
  });
  await step(page, "Whole map goes back out and keeps the pin", async () => {
    if (await out.textContent() === "Closer") await out.click();
    await out.click();
    expect((await now()).by).toBe(1);
    await expect(pin).toBeVisible();
    await expect(out).toHaveText("Closer");
    await expect(button(page, "Pin it here")).toBeVisible();
  });
  await step(page, "With a keyboard, the map follows the pin", async () => {
    await board.focus();
    await page.keyboard.press("+");
    await page.keyboard.press("+");
    for (let i = 0; i < 45; i++) await page.keyboard.press("ArrowRight");
    const [x, y] = await point();
    expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
    expect(Math.max(x, y)).toBeLessThanOrEqual(100);
  });
  await step(page, "The page never moved", async () => expect(await page.evaluate(() => scrollY)).toBe(0));
});

test("A finger on the map in Pin the Place never moves the page behind it", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "real touches need Chromium");
  await page.setViewportSize({ width: 375, height: 553 }); // a small iPhone, with Safari's bars showing
  await at(page, "2027-02-02T10:00:00-05:00");
  await page.goto("places.html");
  const phone = await page.context().newCDPSession(page), box = await page.locator("#board").boundingBox();
  const drag = async () => {
    const x = box.x + box.width / 2, y = (i) => box.y + box.height * .9 - i * 15;
    await phone.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: y(0) }] });
    for (let i = 1; i <= 10; i++) await phone.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y(i) }] });
    await phone.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await settled(page);
  };
  const map = () => page.locator("#board svg > g").evaluate((g) => new DOMMatrix(getComputedStyle(g).transform).f);
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * .4);
  await expect(button(page, "Whole map")).toBeVisible();
  await settled(page);
  const before = await map();
  await step(page, "Up close, the map moves and the page doesn't", async () => {
    await drag();
    expect(await map()).toBeLessThan(before - 50);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
  await step(page, "With the whole map showing, the rest of a taller page can still be reached", async () => {
    await button(page, "Whole map").click();
    await settled(page);
    await drag();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  });
});

test("Every place is on its map, on land, and asked before any comes round again", async ({ page }) => {
  await page.goto("places.html");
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

// The right answer comes first on each line of trivia-questions.js.
const TRIVIA = readFileSync(new URL("../trivia-questions.js", import.meta.url), "utf8");
const questionsIn = (name) => TRIVIA.split(`window.${name} = \``)[1].split("`")[0].trim().split("\n").map((line) => line.split("|"));

test("Trivia", { tag: "@tablet" }, async ({ page }) => {
  const all = new Map([...questionsIn("TRIVIA_CHRISTMAS"), ...questionsIn("TRIVIA_CHRISTMAS_MORE")].map(([question, ...answers]) => [question, answers]));
  const answers = page.locator("#answers button"), asked = () => page.locator("#question").textContent();
  const pick = async (isRight) => {
    const right = all.get(await asked())[0];
    const options = await answers.allTextContents();
    await answers.nth(options.findIndex((o) => (o === right) === isRight)).click();
    return right;
  };
  await at(page, "2026-12-26T10:00:00-05:00");
  await page.addInitScript(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  await page.goto("./");
  await tile(page, "Christmas").click();
  await follow(page, sheet(page).getByRole("link", { name: "Play Christmas Trivia" }));
  await step(page, "It opens on the first of seven questions, with four answers", async () => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Christmas Trivia");
    await expect(answers).toHaveCount(4);
    await expect(page.getByRole("img", { name: "Question 1 of 7, 0 right so far" })).toBeVisible();
  });
  await step(page, "A right answer turns green, and all of it fits on the screen", async () => {
    const right = await pick(true);
    await expect(page.locator("#answers .right")).toHaveText(right);
    await expect(page.locator("#stars .hit")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  });
  await step(page, "Changing her mind afterwards doesn't count", async () => {
    await answers.nth(0).click({ force: true });
    await answers.nth(1).click({ force: true });
    await expect(page.locator("#stars .hit, #stars .miss")).toHaveCount(1);
  });
  await step(page, "A wrong one says what it was", async () => {
    await button(page, "Next question").click();
    const right = await pick(false);
    await expect(page.locator("#answers .right")).toHaveText(right);
    await expect(page.locator("#tell")).toContainText("Not quite. It’s");
    await expect(page.locator("#stars .miss")).toHaveCount(1);
  });
  await step(page, "Coming back goes on with the next question", async () => {
    await page.reload();
    await expect(page.getByRole("img", { name: "Question 3 of 7, 1 right so far" })).toBeVisible();
  });
  await step(page, "The end says how many were right, and can be shared", async () => {
    for (let i = 2; i < 7; i++) {
      await pick(true);
      await page.locator("#on").click();
    }
    await expect(page.locator("#done, .note-done strong").first()).toHaveText("You got 6 of 7! Merry Christmas, Amy.");
    await button(page, "Share how it went").click();
    expect((await page.evaluate(() => window.shared)).text).toMatch(/^Christmas Trivia, Dec 26\n⭐▫️⭐⭐⭐⭐⭐\n6 of 7 right\nhttps?:.+trivia\.html\?set=christmas$/u);
  });
  await step(page, "The home page knows it's finished", async () => {
    await follow(page, page.getByRole("link", { name: "All puzzles" }));
    await tile(page, "Christmas").click();
    await expect(sheet(page).getByText("Finished today")).toHaveCount(1);
  });
});

test("The longest trivia questions fit on a small tablet held sideways", async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 600 });
  await page.goto("trivia.html");
  for (const [question, ...answers] of ["TRIVIA", "TRIVIA_MORE", "TRIVIA_CHRISTMAS", "TRIVIA_CHRISTMAS_MORE"].flatMap(questionsIn).concat(Object.values(ownOf("trivia-questions.js", "TRIVIA_HOLIDAYS")).flatMap((set) => set.trim().split("\n").map((line) => line.split("|")))).sort((a, b) => b[0].length - a[0].length).slice(0, 6)) {
    await page.evaluate(([question, answers]) => {
      document.getElementById("question").textContent = question;
      document.querySelectorAll("#answers button").forEach((b, i) => { b.textContent = answers[i]; });
    }, [question, answers]);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), question).toBeLessThanOrEqual(0);
  }
});

test("Every trivia question is asked before one comes round again", async ({ page }) => {
  test.slow();
  for (const name of ["TRIVIA", "TRIVIA_CHRISTMAS"]) await step(page, `${name}: a question and four different answers on every line`, () => {
    const all = [...questionsIn(name), ...questionsIn(name + "_MORE")];
    expect(all.filter((line) => line.length !== 5 || new Set(line).size !== 5 || line.some((part) => part !== part.trim() || !part))).toEqual([]);
    expect(new Set(all.map(([question]) => question)).size).toBe(all.length);
  });
  for (const [address, name, from] of [["trivia.html?set=christmas", "TRIVIA_CHRISTMAS", "2027-12-02"], ["trivia.html", "TRIVIA", "2027-02-01"]]) await step(page, `${address}: all different until every one has been asked`, async () => {
    const days = Math.floor((questionsIn(name).length + questionsIn(name + "_MORE").length) / 7), asked = [];
    const start = Math.ceil(Date.parse(from) / 864e5 / days) * days; // when a round of them starts
    for (let day = 0; day < days; day++) {
      await at(page, (start + day) * 864e5 + 17 * 36e5);
      await page.goto(address);
      for (let i = 0; i < 7; i++) {
        asked.push(await page.locator("#question").textContent());
        await page.locator("#answers button").first().evaluate((b) => b.click());
        await page.locator("#on").evaluate((b) => b.click());
      }
    }
    expect(new Set(asked).size).toBe(days * 7);
  });
});

test("The newer questions and places wait until after Christmas Day, so nobody's puzzle changes", async ({ page }) => {
  const newer = new Set([...questionsIn("TRIVIA_MORE"), ...questionsIn("TRIVIA_CHRISTMAS_MORE")].map(([question]) => question));
  for (const address of ["trivia.html", "trivia.html?set=christmas"]) for (const day of ["2026-12-24", "2026-12-25"]) {
    await at(page, day + "T23:00:00-05:00");
    await page.goto(address);
    expect(newer.has(await page.locator("#question").textContent()), `${address} on ${day}`).toBe(false);
  }
});

// Seven questions and a saying for every holiday, asked on the day only.
const ownOf = (file, name) => { const window = {}; new Function("window", readFileSync(new URL("../" + file, import.meta.url), "utf8"))(window); return window[name]; };
test("Every holiday has trivia and a secret saying of its own", async ({ page }) => {
  test.slow();
  const questions = ownOf("trivia-questions.js", "TRIVIA_HOLIDAYS"), sayings = ownOf("sayings.js", "SAYINGS_HOLIDAYS");
  await step(page, "Each has seven good questions, none of them asked anywhere else", () => {
    const all = Object.values(questions).flatMap((set) => set.trim().split("\n").map((line) => line.split("|")));
    for (const [name, set] of Object.entries(questions)) expect(set.trim().split("\n"), name).toHaveLength(7);
    expect(all.filter((line) => line.length !== 5 || new Set(line).size !== 5 || line.some((part) => part !== part.trim() || !part))).toEqual([]);
    const everything = [...all, ...["TRIVIA", "TRIVIA_MORE", "TRIVIA_CHRISTMAS", "TRIVIA_CHRISTMAS_MORE"].flatMap(questionsIn)].map(([question]) => question);
    expect(new Set(everything).size).toBe(everything.length);
  });
  await page.goto("trivia.html");
  const days = await page.evaluate(() => window.HOLIDAYS.map((h) => {
    for (let d = new Date(2026, 11, 26, 12); ; d.setDate(d.getDate() + 1)) {
      const on = window.holidayOn(d);
      if (on && on.today && on.name === h.name) return [h.name, h.title || h.name, d.getTime()];
    }
  }));
  expect(days.map(([name]) => name).sort()).toEqual(Object.keys(questions).sort());
  expect(Object.keys(sayings).sort()).toEqual(Object.keys(questions).sort());
  for (const [name, title, day] of days) await step(page, name, async () => {
    await at(page, day);
    await page.goto("trivia.html");
    await expect(page.locator("h1")).toHaveText(title + " Trivia");
    const mine = questions[name].trim().split("\n").map((line) => line.split("|")[0]), asked = [];
    for (let i = 0; i < 7; i++) {
      asked.push(await page.locator("#question").textContent());
      await page.locator("#answers button").first().evaluate((b) => b.click());
      await page.locator("#on").evaluate((b) => b.click());
    }
    expect(asked.sort()).toEqual(mine.sort());
    await page.goto("saying.html");
    await expect(page.locator("#meaning")).toHaveText(sayings[name].split("|")[1]);
    await expect(page.locator("#board .word")).toHaveCount(sayings[name].split("|")[0].split(" ").length);
    expect(sayings[name].split("|")[0]).toMatch(/^[A-Za-z’,.!;: -]+[.!]$/);
    expect(await page.locator("#keys").evaluate((b) => b.getBoundingClientRect().bottom - innerHeight)).toBeLessThanOrEqual(0);
  });
  await step(page, "An extra round, and the day before, are from the usual list", async () => {
    await page.goto("trivia.html");
    await button(page, "New questions").click();
    await expect(page.locator("h1")).toHaveText("Trivia");
    await at(page, days.find(([name]) => name === "Halloween")[2] - 864e5);
    await page.goto("trivia.html");
    await expect(page.locator("h1")).toHaveText("Trivia");
  });
});

test("No two movements in the styles share a name", () => { // the later one would quietly win
  const names = (file) => [...readFileSync(new URL("../" + file, import.meta.url), "utf8").matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]);
  const shared = names("styles.css");
  expect(shared.filter((name, i) => shared.indexOf(name) !== i)).toEqual([]);
  for (const file of readdirSync(new URL("..", import.meta.url)).filter((f) => f.endsWith(".css") && f !== "styles.css")) expect(names(file).filter((name) => shared.includes(name)), file).toEqual([]);
});

test("Every word in the crossword is ready to use", async ({ page }) => {
  await step(page, "Three to five capital letters, with a clue that doesn't give it away", () => {
    for (const name of ["CROSSWORD", "CROSSWORD_MORE", "CROSSWORD_CHRISTMAS", "CROSSWORD_CHRISTMAS_MORE"]) for (const [word, clue] of cluesIn(name)) {
      expect(word).toMatch(/^[A-Z]{3,5}$/);
      expect(clue, word).toBeTruthy();
      expect(clue, word).not.toMatch(new RegExp(`\\b${word}\\b`, "i"));
    }
  });
});

test("An answer in the crossword stays away for two weeks", async ({ page }) => {
  expect([...cluesIn("CROSSWORD_MORE").keys()].filter((word) => cluesIn("CROSSWORD").has(word))).toEqual([]);
  const seen = new Map();
  for (let day = 20; day < 40; day++) {
    await at(page, new Date(Date.UTC(2027, 1, day, 15)).toISOString()); // February 20 to March 11, with no holiday's words
    await page.goto("crossword.html");
    for (const { clue } of await answers(page, false)) {
      const says = clue.replace(/^\d+ (Across|Down)/, "");
      expect(day - (seen.get(says) ?? -99), `${says}, day ${day}`).toBeGreaterThan(13);
      seen.set(says, day);
    }
  }
});

test("A Christmas clue in the crossword stays away for days", async ({ page }) => {
  const seen = new Map();
  for (let day = 1; day <= 31; day++) {
    await at(page, new Date(Date.UTC(2027, 11, day, 15)).toISOString());
    await page.goto("crossword.html");
    for (const { clue } of await answers(page, true)) {
      const says = clue.replace(/^\d+ (Across|Down)/, "");
      expect(day - (seen.get(says) ?? -99), `${says}, December ${day}`).toBeGreaterThan(3);
      seen.set(says, day);
    }
  }
});

test("A holiday has its own words in the crossword", async ({ page }) => {
  await at(page, "2027-02-02T10:00:00-05:00");
  await page.goto("crossword.html");
  const [names, all] = await page.evaluate(() => [window.HOLIDAYS.map((h) => h.name), window.CROSSWORD_HOLIDAYS]);
  const lines = (text) => text.trim().split("\n").map((line) => line.split("|"));
  await step(page, "Every holiday has some, ready to use", () => {
    expect(Object.keys(all).sort()).toEqual([...names].sort());
    for (const name of names) {
      const words = lines(all[name]);
      expect(new Set(words.map(([word]) => word)).size, name).toBe(words.length);
      for (const n of [3, 4, 5]) expect(words.filter(([word]) => word.length === n).length, `${name}: ${n} letters`).toBeGreaterThan(1);
      for (const [word, clue] of words) {
        expect(word).toMatch(/^[A-Z]{3,5}$/);
        expect(clue, word).toBeTruthy();
        expect(clue, word).not.toMatch(new RegExp(`\\b${word}\\b`, "i"));
      }
    }
  });
  for (const [day, name] of [["2026-12-31", "New Year’s Eve"], ["2027-01-18", "Martin Luther King Jr. Day"], ["2027-02-14", "Valentine’s Day"], ["2027-02-15", "Presidents’ Day"], ["2027-03-17", "St. Patrick’s Day"], ["2027-03-28", "Easter"], ["2027-05-09", "Mother’s Day"], ["2027-05-31", "Memorial Day"],
    ["2027-06-19", "Juneteenth"], ["2027-06-20", "Father’s Day"], ["2027-07-04", "Fourth of July"], ["2027-09-06", "Labor Day"], ["2027-10-31", "Halloween"], ["2027-11-11", "Veterans Day"], ["2027-11-25", "Thanksgiving"]]) await step(page, `At least two on ${name}`, async () => {
    await at(page, day + "T10:00:00-05:00");
    await page.goto("crossword.html");
    const clues = [], own = new Map(lines(all[name]).map(([word, clue]) => [clue, word]));
    for (let i = 0; i < 12; i++) {
      const clue = (await page.locator("#clue").textContent()).replace(/^\d+ (Across|Down)/, "");
      if (!clues.includes(clue)) clues.push(clue);
      await button(page, "Next clue").click();
    }
    expect(clues.filter((clue) => own.has(clue)).length).toBeGreaterThanOrEqual(2);
  });
});

test("Typing over a wrong word in the crossword goes along it", async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00");
  await page.goto("crossword.html");
  const word = await page.locator("#grid .word").evaluateAll((all) => all.map((b) => b.dataset.cell));
  const read = () => Promise.all(word.map((cell) => page.locator(`#grid [data-cell="${cell}"] b`).textContent()));
  await page.keyboard.type("Q".repeat(word.length));
  await page.locator(`#grid [data-cell="${word[0]}"]`).click();
  if ((await page.locator("#grid .word").first().getAttribute("data-cell")) !== word[0] || (await page.locator("#grid .word").nth(1).getAttribute("data-cell")) !== word[1]) await page.locator(`#grid [data-cell="${word[0]}"]`).click();
  await step(page, "Each letter lands in the next square of the same word", async () => {
    const typed = "XYZXYZX".slice(0, word.length);
    await page.keyboard.type(typed);
    expect((await read()).join("")).toBe(typed);
  });
  await step(page, "The buttons stay where they are when a hint speaks, on a phone with the room", async () => {
    await page.setViewportSize({ width: 430, height: 932 });
    const top = () => page.locator("#hint").evaluate((b) => Math.round(b.getBoundingClientRect().top + scrollY));
    const before = await top();
    await button(page, "Hint").click();
    await expect(page.locator("#say")).toContainText("isn’t right");
    expect(await top()).toBe(before);
  });
});

test("A hint is brought into sight on a small screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 420 });
  await at(page, "2026-12-24T10:00:00-05:00");
  for (const [address, name, where] of [["crossword.html", "Hint", "#grid b:not(:empty)"], ["sudoku.html", "Hint", "#board .here"], ["jigsaw.html", "Place one for me", "#board"]]) await step(page, address, async () => {
    await page.goto(address);
    await expect(page.locator("html")).not.toHaveClass(/waiting/);
    await page.evaluate(() => scrollTo(0, 9999));
    await button(page, name).click();
    await expect(page.locator(where).first()).toBeInViewport({ ratio: address === "jigsaw.html" ? .5 : .9 });
  });
});

test("Tapping the chosen Sudoku square again keeps it chosen", async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00");
  await page.goto("sudoku.html");
  const square = page.locator("#board button:not(.given)").first();
  await square.click();
  await square.click();
  await page.locator("#keys button").first().click();
  await expect(square).not.toHaveText("");
});

test("A second hint in the word search shows where the word ends", async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00");
  await page.goto("word-search.html");
  await step(page, "The first circles where it starts, and marks it in the list", async () => {
    await button(page, "Hint").click();
    await expect(page.locator("#letters .nudge")).toHaveCount(1);
    await expect(page.locator("#words .asked")).toHaveCount(1);
  });
  const word = await page.locator("#words .asked").textContent();
  await step(page, "The second circles its last letter too, and tapping both finds it", async () => {
    await button(page, "Hint").click();
    await expect(page.locator("#letters .nudge")).toHaveCount(2);
    const ends = await page.locator("#letters .nudge").evaluateAll((all) => all.map((b) => b.dataset.cell));
    for (const cell of ends) await page.locator(`#letters [data-cell="${cell}"]`).click();
    await expect(page.locator("#words .got")).toHaveText(word);
    await expect(page.locator("#words .asked")).toHaveCount(0);
  });
});

test("Coming back from a game opens the home page where it was left", async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00");
  await page.goto("./");
  await page.evaluate(() => document.fonts.ready.then(() => {})); // the page gets shorter as its own letters arrive, which moves everything below
  const link = page.locator('a[href*="sudoku.html"]').last();
  await link.scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollBy(0, 150));
  const place = () => page.evaluate(() => Math.round(scrollY));
  // Where the game is on the screen, not how far down the page. Our letters are shorter than the ones shown until they arrive,
  // so the page above gets shorter, and the browser changes the number to keep the same games in sight.
  const seen = () => page.locator('a[href*="sudoku.html"]').last().evaluate((a) => Math.round(a.getBoundingClientRect().top));
  expect(await place()).toBeGreaterThan(100);
  const before = await seen();
  await follow(page, link);
  await step(page, "The same games are in sight", async () => {
    await follow(page, page.getByRole("link", { name: "All puzzles" }));
    await expect.poll(async () => Math.abs(await seen() - before)).toBeLessThan(110);
    await expect(page.locator('a[href*="sudoku.html"]').last()).toBeInViewport();
  });
  await step(page, "A new day starts at the top", async () => {
    await follow(page, page.locator('a[href*="sudoku.html"]').last());
    await at(page, "2026-12-25T10:00:00-05:00");
    await follow(page, page.getByRole("link", { name: "All puzzles" }));
    await expect(page.locator("#today a").first()).toBeInViewport();
    expect(await place()).toBe(0);
  });
});

for (const [season, day, christmas] of [["at Christmas", "2026-12-24", true], ["in spring", "2027-04-03", false]]) {
  test(`Every crossword can be solved from its clues ${season}`, async ({ page }) => {
    await at(page, `${day}T10:00:00-05:00`);
    await alreadyFinished(page, "crossword.html");
    await page.goto("crossword.html");
    await step(page, "Six of them, all of their words crossing and none twice", async () => {
      for (let i = 0; i < 6; i++) {
        const all = await answers(page, christmas), letters = {};
        expect(new Set(all.flatMap(({ words }) => words[0])).size).toBe(all.length);
        for (const { cells, words } of all) {
          expect(cells.filter((c) => all.filter((other) => other.cells.includes(c)).length === 2).length).toBeGreaterThanOrEqual(2);
          const word = words.find((w) => cells.every((c, n) => !letters[c] || letters[c] === w[n]));
          expect(word).toBeTruthy();
          cells.forEach((c, n) => { letters[c] = word[n]; });
        }
        if (christmas) expect(all.filter(({ words }) => cluesIn("CROSSWORD_CHRISTMAS").has(words[0])).length).toBeGreaterThanOrEqual(2);
        for (const [cell, letter] of Object.entries(letters)) {
          await box(page, cell).click();
          await page.keyboard.press(letter);
        }
        await expect(page.locator("#say strong")).toContainText("You solved it!");
        await button(page, "New crossword").click();
      }
    });
  });
}

test("The jigsaw picture changes every day at Christmas", async ({ page }) => {
  const seen = [];
  for (const [day, about] of [["24", /Santa/], ["25", /by the fire/], ["26"], ["27"], ["28"], ["29"]]) {
    await at(page, `2026-12-${day}T10:00:00-05:00`);
    await page.goto("jigsaw.html");
    await step(page, `A new one on December ${day}`, async () => {
      if (about) await expect(page.locator("#guide")).toHaveAttribute("alt", about);
      const picture = await page.locator("#guide").getAttribute("src");
      expect(seen).not.toContain(picture);
      seen.push(picture);
    });
  }
});

test("Turning a tablet mid-jigsaw", { tag: "@android" }, async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1280 });
  await page.goto("jigsaw.html");
  const pieces = page.locator(".piece"), board = page.locator("#board");
  const target = async (n) => {
    const b = await board.boundingBox(), w = b.width / 6, h = b.height / 4;
    return { x: b.x + (n % 6 + .5) * w, y: b.y + (Math.floor(n / 6) + (finger ? 1 : .5)) * h };
  };
  await expect(pieces).toHaveCount(24);
  await settled(page);
  await slide(page, await middle(pieces.nth(8)), await target(8));
  await expect(pieces.nth(8)).toHaveClass(/home/);
  await page.setViewportSize({ width: 1280, height: 800 });
  await step(page, "Sideways, the loose pieces sit beside the picture", async () => {
    await expect(pieces).toHaveCount(24);
    await settled(page);
    const b = await board.boundingBox();
    await expect.poll(async () => (await pieces.nth(0).boundingBox()).x).toBeGreaterThan(b.x + b.width - 20);
  });
  await step(page, "Nothing is lost, and pieces still slide into place", async () => {
    await expect(pieces.nth(8)).toHaveClass(/home/);
    await settled(page);
    await slide(page, await middle(pieces.nth(3)), await target(3));
    await expect(pieces.nth(3)).toHaveClass(/home/);
  });
});

test.describe("Games on other websites", { tag: "@tablet" }, () => {

  for (const [look, day] of [["Christmas look", "2026-12-24T10:00:00-05:00"], ["everyday look", "2027-02-02T10:00:00-05:00"]]) {
    test(`Which games open another website, in the ${look}`, async ({ page }) => {
      await at(page, day);
      await page.goto("./");
      await step(page, `Every outside game names its website, and our own don't (${look})`, async () => {
        const menus = await page.locator("[data-menu]").evaluateAll((t) => t.map((x) => x.dataset.menu));
        for (const menu of menus.filter((m) => m !== "Your favorites")) {
          await tile(page, menu).click();
          for (const row of await sheet(page).getByRole("listitem").all()) {
            const name = await row.locator(".name").textContent(), address = await row.getByRole("link").getAttribute("href");
            if (!address.startsWith("http")) await expect(row.locator(".site"), name).toHaveCount(0);
            else await expect(row.locator(".site"), name).toContainText(new URL(address).hostname.replace(/^www\./, ""));
          }
          await done(page);
          await expect(sheet(page)).toBeHidden();
        }
      });
      await step(page, "Today's three are all our own", async () => {
        for (const row of await page.locator("#today .one").all()) await expect(row).not.toHaveAttribute("href", /^http/);
      });
    });
  }

  test("Going to an outside game and back", async ({ page, context }) => {
    await page.goto("./");
    const game = await outsideGame(page);
    await tile(page, game.group).click();
    await step(page, "It opens on its own page, and the menu is still there afterwards", async () => {
      const opening = context.waitForEvent("page");
      await sheet(page).getByRole("link", { name: "Play " + game.name }).click();
      const outside = await opening;
      await outside.waitForLoadState();
      await outside.close();
      await expect(sheet(page).getByRole("heading", { name: game.group })).toBeVisible();
    });
  });

  test("Tapping an outside game with no signal", async ({ page, context }) => {
    await page.goto("./");
    const game = await outsideGame(page);
    await tile(page, game.group).click();
    await context.setOffline(true);
    await step(page, "Says so kindly, and offers the games that still work", async () => {
      await sheet(page).getByRole("link", { name: "Play " + game.name }).click();
      await expect(sheet(page).getByRole("heading", { name: "No internet right now" })).toBeVisible();
      await expect(sheet(page).getByRole("link", { name: "Play Solitaire" })).toBeVisible();
      await expect(sheet(page).locator(".site")).toHaveCount(0);
      expect(context.pages()).toHaveLength(1);
    });
  });
});

// ---- The same puzzle for everyone each day, and finishing it ----
test.describe("Today's puzzle for everyone", { tag: "@tablet" }, () => {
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

  test("Two people get the same puzzles", async ({ page, browser }, info) => {
    test.slow(); // every game, three times over
    const { baseURL } = info.project.use;
    const other = await browser.newContext({ baseURL, viewport: { width: 1280, height: 800 }, timezoneId: "America/Los_Angeles", serviceWorkers: "block" });
    const brother = await other.newPage();
    await at(page, "2026-12-26T21:00:00-05:00");
    await at(brother, "2026-12-26T09:00:00-08:00");
    const first = {};
    for (const address of DAILY) {
      await step(page, `${address}: the same on a phone and a computer, all day`, async () => {
        first[address] = await dealt(page, address);
        expect(await dealt(brother, address)).toBe(first[address]);
        await expect(page.locator("#day")).toHaveText(/^Today’s .+, the same for everyone$/);
      });
    }
    await step(page, "The three at the top are the same too", async () => {
      await page.goto("./");
      await brother.goto("./");
      expect(await names(page)).toEqual(await names(brother));
    });
    await other.close();
    await at(page, "2026-12-27T09:00:00-05:00");
    for (const address of DAILY) await step(page, `${address}: a different one tomorrow`, async () =>
      expect(await dealt(page, address)).not.toBe(first[address]));
  });

  for (const [look, day, wish] of [["Christmas look", "2026-12-25T10:00:00-05:00", "Merry Christmas"], ["everyday look", "2027-02-02T10:00:00-05:00", "Well done"]]) {
    test(`Finishing today's puzzle, in the ${look}`, async ({ page }) => {
      await share(page);
      await at(page, day);
      await page.goto("jigsaw.html");
      await finishJigsaw(page);
      await step(page, `A note says so, with a little confetti (${look})`, async () => {
        await expect(note(page).locator("strong")).toHaveText(`You finished it! ${wish}, Amy.`);
        await expect(note(page)).toContainText("the same one everyone gets");
        await expect(page.locator(".confetti").first()).toBeAttached();
      });
      await step(page, "Share sends the result, the date and the link, but no name", async () => {
        await button(page, "Share how it went").click();
        const { text } = await page.evaluate(() => window.shared);
        const lines = text.split("\n");
        expect(lines[0]).toBe("Jigsaw Puzzle, " + (look === "Christmas look" ? "Dec 25" : "Feb 2"));
        expect(lines.slice(1, 5)).toEqual(Array(4).fill("💡".repeat(6)));
        expect(lines[5]).toBe("24 pieces, 24 placed for me");
        expect(lines[6]).toMatch(/^https?:\/\/.+\/jigsaw\.html$/);
        expect(text).not.toContain("Amy");
      });
      await step(page, "The note is still there later that day, without the confetti", async () => {
        await page.reload();
        await expect(note(page)).toBeVisible();
        await expect(page.locator(".confetti")).toHaveCount(0);
      });
      await step(page, "And the menus say it's finished", async () => {
        await page.goto("./");
        await tile(page, "Pictures and places").click();
        await expect(sheet(page).locator(".puzzle").filter({ hasText: "Jigsaw" })).toContainText("Finished today");
        await expect(sheet(page).getByText("Finished today")).toHaveCount(1);
      });
      await step(page, "The next day starts fresh", async () => {
        await page.clock.setFixedTime(new Date(+new Date(day) + 864e5));
        await page.goto("jigsaw.html");
        await expect(page.locator(".piece")).toHaveCount(24);
        await expect(note(page)).toHaveCount(0);
        await expect(page.locator(".piece.home")).toHaveCount(0);
        await page.goto("./");
        await expect(page.getByText("Finished today").and(page.locator(":visible"))).toHaveCount(0);
      });
    });
  }

  test("Finishing today's three", async ({ page }) => {
    await at(page, "2026-12-25T10:00:00-05:00"); // with the jigsaw, on Christmas Day
    await page.goto("./");
    const three = await names(page), more = button(page, "Three more");
    const urls = await page.locator("#today .one").evaluateAll((all) => all.map((a) => a.getAttribute("href").replace("./", "")));
    await page.goto("jigsaw.html");
    await finishJigsaw(page);
    await step(page, "A finished puzzle offers the next of the three", async () => {
      const left = urls.filter((url) => url !== "jigsaw.html");
      await expect(note(page).locator(".onward")).toHaveAttribute("href", left[0]);
    });
    await step(page, "The home page shows which is finished, and keeps the others ready", async () => {
      await follow(page, page.getByRole("link", { name: "All puzzles" }));
      await expect(one(page, "Jigsaw Puzzle")).toContainText("Finished");
      await expect(one(page, "Jigsaw Puzzle")).toHaveAccessibleName(/^Jigsaw Puzzle\s*Finished$/);
      await expect(page.locator("#today .got")).toHaveCount(1);
      await expect(more).toBeHidden();
    });
    await step(page, "With all three finished, it says so and offers three more", async () => {
      await page.goto("trivia.html");
      await page.evaluate((urls) => urls.forEach((url) => window.daily.finish(url)), urls);
      await page.goto("./");
      await expect(page.locator("#today")).toContainText("That’s all three, Amy!");
      await expect(more).toBeVisible();
    });
    await step(page, "Which are different ones", async () => {
      await more.click();
      await expect(more).toBeHidden();
      await expect(page.locator("#today .got")).toHaveCount(0);
      expect((await names(page)).filter((name) => three.includes(name))).toEqual([]);
    });
    await step(page, "Until everything is finished, and it still opens", async () => {
      await page.goto("trivia.html");
      await page.evaluate(() => window.APP.puzzles.forEach((p) => window.daily.finish(p.url)));
      await page.goto("./");
      await more.click();
      await expect(today(page)).toHaveCount(3);
    });
  });

  test("Coming back to a game left halfway", async ({ page }) => {
    await at(page, "2026-12-24T10:00:00-05:00"); // with our own word search, on Christmas Eve
    await page.goto("./");
    const open = one(page, "Christmas Word Search");
    await expect(open).toContainText("Play");
    await follow(page, open);
    await button(page, "Hint").click();
    await step(page, "The button offers to carry on, and only on that one", async () => {
      await follow(page, page.getByRole("link", { name: "All puzzles" }));
      await expect(open).toContainText("Carry on");
      await expect(open).toHaveAccessibleName(/^Christmas Word Search\s*A thinker, 10\smin\s*Carry on$/);
      await expect(page.locator("#today .go").filter({ hasText: "Play" })).toHaveCount(2);
    });
    await step(page, "And the next time it comes, it's a new one", async () => {
      await at(page, "2027-12-24T10:00:00-05:00"); // the word search again
      await page.reload();
      await expect(open).toContainText("Play");
    });
  });

  test("A garden that grows with every day of puzzles @tablet", { tag: "@android" }, async ({ page, context }) => {
    const garden = button(page, /^Your garden/);
    const grown = () => sheet(page).getByRole("img");
    // Finish one on another website, since that takes a single tap.
    const finishOne = async (game) => {
      await tile(page, game.group).click();
      const row = sheet(page).locator(".puzzle").filter({ hasText: game.short || game.about });
      const opening = context.waitForEvent("page");
      await row.getByRole("link", { name: "Play " + game.name }).click();
      await (await opening).close();
      await row.getByRole("button", { name: "I finished it" }).click();
      return row;
    };
    await at(page, "2026-12-30T10:00:00-05:00");
    await page.goto("./");
    await step(page, "Bare grass before the first puzzle is finished", async () => {
      await expect(garden).toContainText("Finish a puzzle, and a flower grows");
      await expect(garden.locator("svg")).toHaveCount(0);
    });
    const game = await outsideGame(page), row = await finishOne(game);
    await step(page, "Finishing one grows a flower", async () => {
      await done(page);
      await expect(garden).toHaveText("Your garden 1 flower");
      await expect(garden.locator("svg")).toHaveCount(1);
    });
    await step(page, "Taking it back takes the flower away", async () => {
      await tile(page, game.group).click();
      await row.getByRole("button", { name: "Finished today" }).click();
      await expect(page.locator("#garden svg")).toHaveCount(0);
      await row.getByRole("button", { name: "I finished it" }).click();
      await done(page);
    });
    await step(page, "One of our own games grows one too, even when the home page isn't opened that day", async () => {
      await at(page, "2026-12-31T10:00:00-05:00");
      await page.goto("jigsaw.html");
      await finishJigsaw(page);
      await at(page, "2027-01-02T10:00:00-05:00");
      await page.goto("jigsaw.html");
      await finishJigsaw(page);
      await page.goto("./");
      await expect(garden).toHaveText("Your garden 3 flowers");
    });
    await step(page, "The garden shows this month, with a flower on the right day", async () => {
      await garden.click();
      await expect(sheet(page)).toContainText("January 2027");
      await expect(grown()).toHaveCount(1);
      await expect(grown()).toHaveAccessibleName("January 2: 1 puzzle finished");
      await expect(sheet(page)).toContainText("January grows snowdrops");
    });
    await step(page, "And the month before", async () => {
      await expect(button(page, "The month after")).toBeDisabled();
      await button(page, "The month before").click();
      await expect(sheet(page)).toContainText("December 2026");
      await expect(grown()).toHaveCount(2);
      await expect(sheet(page)).toContainText("December grows poinsettias");
      await expect(button(page, "The month before")).toBeDisabled();
    });
  });

  test("A puzzle on another website", async ({ page, context }) => {
    await at(page, "2026-12-24T10:00:00-05:00");
    await page.goto("./");
    const game = await outsideGame(page);
    await tile(page, game.group).click();
    const row = sheet(page).locator(".puzzle").filter({ hasText: game.short || game.about });
    const finished = row.getByRole("button", { name: "I finished it" });
    await step(page, "Nothing extra until it's been opened", () => expect(finished).toBeHidden());
    await step(page, "Then there's a button to say it's finished", async () => {
      const opening = context.waitForEvent("page");
      await row.getByRole("link", { name: "Play " + game.name }).click();
      await (await opening).close();
      await finished.click();
      await expect(row).toContainText("Finished today");
      expect(context.pages(), "the button doesn't open the website again").toHaveLength(1);
    });
    await step(page, "A tap by mistake can be taken back", async () => {
      await row.getByRole("button", { name: "Finished today" }).click();
      await expect(finished).toBeVisible();
      await finished.click();
    });
    await step(page, "It's remembered that day, and forgotten the next", async () => {
      await page.reload();
      await tile(page, game.group).click();
      await expect(row).toContainText("Finished today");
      await at(page, "2026-12-26T10:00:00-05:00");
      await page.reload();
      await tile(page, game.group).click();
      await expect(row).toBeVisible();
      await expect(row.locator(".finish")).toBeHidden();
    });
  });

  for (const [address, again, back, begin, left] of [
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
    ["mystery.html", "New mystery", "Today’s mystery", (page) => page.locator("#board button").first().click(), "#board .no"],
    ["trivia.html", "New questions", "Today’s questions", (page) => page.locator("#answers button").first().click(), "#stars .hit, #stars .miss"],
    ["hidden-pictures.html", "New picture", "Today’s picture", (page) => page.locator("#board button").first().click(), "#board .fill"],
  ]) test(`Going back to today's, in ${address.split(".")[0]}`, async ({ page }) => {
    await at(page, "2026-12-26T10:00:00-05:00");
    const first = await dealt(page, address);
    await begin(page);
    await expect(page.locator(left)).toHaveCount(1);
    await step(page, "A new one is only one tap from today's again", async () => {
      await button(page, again).click();
      await expect(page.locator("#day")).toHaveText(/^An extra one/);
      await expect(page.locator(left)).toHaveCount(0);
      await expect(button(page, back)).toBeVisible();
    });
    const second = await dealt(page, address); // also opens the page again
    expect(second).not.toBe(first);
    await step(page, "And today's is as she left it", async () => {
      await button(page, back).click();
      await expect(page.locator("#day")).toHaveText(/^Today’s/);
      await expect(page.locator(left)).toHaveCount(1);
    });
    await step(page, "The next new one isn't the same one again", async () => {
      await button(page, again).click();
      expect(await dealt(page, address)).not.toBe(second);
    });
  });

  test("A card game already under way", async ({ page }) => {
    await at(page, "2026-12-24T10:00:00-05:00");
    await page.goto("cards.html?game=peaks");
    const old = await page.evaluate(() => { // a game saved by the app before every day had its own
      const start = window.CARD_RULES.peaks.newDeal(Math.random), next = window.CARD_RULES.peaks.draw(start);
      const saved = JSON.stringify({ state: next, past: [start] });
      addEventListener("pagehide", () => localStorage.setItem("cards-peaks", saved));
      return next;
    });
    await page.reload();
    await step(page, "Is still there after the update", async () => {
      expect((await cardGame(page, "peaks")).peaks).toEqual(old.peaks);
      await expect(page.locator("#day")).toHaveText(/^An extra one/);
    });
    await step(page, "Today's game is one tap away, and Undo brings the old one back", async () => {
      await button(page, "Today’s game").click();
      await expect(page.locator("#day")).toHaveText(/^Today’s game/);
      await expect(button(page, "New game")).toBeVisible();
      await button(page, "Undo").click();
      expect((await cardGame(page, "peaks")).peaks).toEqual(old.peaks);
    });
  });

  test("Winning a card game", async ({ page }) => {
    await share(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await at(page, "2026-12-24T10:00:00-05:00");
    await page.goto("cards.html?game=peaks");
    const win = async () => {
      const steps = await page.evaluate(() => window.CARD_RULES.peaks.solve(JSON.parse(localStorage.getItem("cards-peaks")).state, 200000));
      for (const move of steps) {
        const s = await cardGame(page, "peaks");
        await card(page, move === "draw" ? s.stock.at(-1) : s.peaks[move]).click();
      }
      return steps.length;
    };
    await step(page, "The result counts the moves and hints", async () => {
      await button(page, "Hint").click();
      const moves = await win();
      await button(page, "Share how it went").click();
      const { text } = await page.evaluate(() => window.shared);
      expect(text).toMatch(new RegExp(`^Tri Peaks, Dec 24\n⛰️⛰️⛰️\nWon in ${moves} moves, 1 hint\nhttps?://.+/cards\\.html\\?game=peaks$`));
    });
    await step(page, "The space where the cards were closes up, and there's nothing left to undo", async () => {
      const pile = page.locator(".card.bigger").last(), top = (await page.locator("#table").boundingBox()).y;
      expect((await pile.boundingBox()).y - top).toBeLessThan(20);
      await expect(button(page, "Undo")).toBeHidden();
    });
    await step(page, "Animations are off, so there's no confetti", () => expect(page.locator(".confetti")).toHaveCount(0));
    await step(page, "The note waits there until a new game is wanted", async () => {
      await page.reload();
      await expect(note(page)).toBeVisible();
      await button(page, "New game").click();
      await expect(note(page)).toHaveCount(0);
      await expect(page.locator("#day")).toHaveText(/^An extra one/);
    });
    await step(page, "Winning an extra one says so, and shares no date", async () => {
      await win();
      await expect(note(page)).toContainText("That was an extra one.");
      await button(page, "Share how it went").click();
      expect((await page.evaluate(() => window.shared)).text).toMatch(/^Tri Peaks\n/);
    });
  });
});

test("Sharing a result from a computer that can't share", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
    Object.defineProperty(navigator, "clipboard", { value: { writeText: (words) => { window.copied = words; return Promise.resolve(); } } });
  });
  await at(page, "2026-12-24T10:00:00-05:00");
  await page.goto("jigsaw.html");
  await expect(page.locator(".piece")).toHaveCount(24);
  for (let i = 0; i < 24; i++) await button(page, "Place one for me").click();
  await step(page, "Copies it instead", async () => {
    await button(page, "Share how it went").click();
    await expect(button(page, "Copied")).toBeVisible();
    expect(await page.evaluate(() => window.copied)).toMatch(/^Jigsaw Puzzle, Dec 24\n/);
  });
});

test("Games caught halfway through an update", async ({ page }) => {
  await page.route("**/*.html*", async (route) => { // a page saved before daily.js existed, with newer scripts
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replace(/<script src="daily.js".*/, "").replace(/<p id="day".*/, "") });
  });
  for (const [address, thing] of [["word-search.html", "#letters button"], ["jigsaw.html", ".piece"], ["cards.html?game=freecell", ".card:visible"]])
    await step(page, `${address.split(".")[0]} still opens`, async () => {
      await page.goto(address);
      await expect(page.locator(thing).first()).toBeVisible();
    });
});

// With this little room every page scrolls, and the button for a new one is at the bottom.
for (const address of TABLETOP) {
  test(`A new one starts at the top of the page, in ${nameOf(address)}`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 380 });
    await page.goto(address);
    await step(page, "Down at the bottom, for the button", async () => {
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      await expect(page.locator("h1")).not.toBeInViewport({ ratio: 1 });
    });
    await step(page, "The new one is in sight from its top", async () => {
      if (address === "jigsaw.html") await anotherPicture(page); else await page.locator("#next").click();
      await expect(page.locator("h1")).toBeInViewport({ ratio: 1 });
    });
  });
}

test.describe("Sharing", () => {
  test("Link preview", async ({ request }) => {
    const html = await (await request.get("./")).text(); // Messages reads the page as it is, without running it
    const tag = (name) => (new RegExp(`property="og:${name}" content="([^"]+)"`).exec(html) || [])[1];
    expect(tag("title")).toBeTruthy();
    expect(tag("description")).toBeTruthy();
    expect(tag("title") + tag("description")).not.toContain("Amy");
    expect(tag("image")).toMatch(/^https:\/\/puzzles\.wkaiser\.com\//);
    const image = await request.get(new URL(tag("image")).pathname.slice(1));
    expect(image.ok()).toBe(true);
    const bytes = await image.body();
    expect(bytes.readUInt32BE(16), "at least 900 wide, as Apple asks").toBeGreaterThanOrEqual(900);
    expect(bytes.length).toBeLessThan(1e6);
  });

  test("Share with family", async ({ page }) => {
    await page.addInitScript(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
    await page.goto("./");
    await step(page, "Opens the phone's own share sheet with the link", async () => {
      await button(page, "Share with family").click();
      const shared = await page.evaluate(() => window.shared);
      expect(shared).toEqual({ title: "Puzzle Nook", url: new URL("./", page.url()).href });
    });
  });

  test("Sharing from a computer that can't share", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", { value: undefined });
      Object.defineProperty(navigator, "clipboard", { value: { writeText: (t) => { window.copied = t; return Promise.resolve(); } } });
    });
    await page.goto("./");
    await step(page, "Copies the link instead, and says so", async () => {
      await button(page, "Share with family").click();
      await expect(button(page, "Link copied")).toBeVisible();
      expect(await page.evaluate(() => window.copied)).toBe(new URL("./", page.url()).href);
    });
  });
});

test("Ready to install", async ({ page, request }) => {
  await page.goto("./");
  await step(page, "Has everything an installable app needs", async () => {
    const address = await page.locator('link[rel="manifest"]').evaluate((l) => l.href);
    const manifest = await (await request.get(address)).json();
    expect(JSON.stringify(manifest), "anyone in the family can add it").not.toContain("Amy");
    expect(manifest).toMatchObject({ short_name: "Puzzles", display: "standalone", start_url: "./" });
    expect(manifest.icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
    const icons = [...manifest.icons.map((i) => i.src), "icons/apple-touch-icon.png"];
    for (const icon of icons) expect((await request.get(new URL(icon, address).href)).ok()).toBe(true);
  });
});

test("Only this site's own files can run", async ({ page }) => {
  const blocked = [];
  page.on("console", (m) => { if (/Content.Security.Policy/i.test(m.text())) blocked.push(m.text()); });
  for (const address of ["./", ...PAGES, "404.html", "shop.html"]) {
    await step(page, `${address}: everything of ours loads, and a stranger's script doesn't`, async () => {
      await page.goto(address);
      await page.waitForTimeout(500);
      expect(blocked).toEqual([]);
      const ran = await page.evaluate(() => new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = "https://stranger.example/x.js";
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.head.append(script);
      }));
      expect(ran).toBe(false);
      blocked.length = 0;
    });
  }
});

test("A wrong address", async ({ page }) => {
  await page.goto("404.html");
  await step(page, "Says so kindly, and leads back to the puzzles", async () => {
    await expect(page.getByRole("heading", { name: "This piece is missing" })).toBeVisible();
    await follow(page, page.getByRole("link", { name: "See the puzzles" }));
    await expect(today(page).first()).toBeVisible();
  });
});

test("The small print", async ({ page, request }) => {
  await page.goto("./");
  await step(page, "The footer says nothing is tracked, and links to the code", async () => {
    await expect(page.locator("footer")).toContainText("No accounts and no tracking.");
    await expect(page.getByRole("link", { name: "See the code" })).toHaveAttribute("href", "https://github.com/Muddl/puzzle-nook");
  });
  await step(page, "robots.txt lets pages load", async () => expect(await (await request.get("robots.txt")).text()).toMatch(/^Allow: \/$/m));
});

test("Using the app sends nothing anywhere", async ({ page, baseURL }) => {
  const elsewhere = [];
  page.on("request", (r) => { if (!r.url().startsWith("data:") && new URL(r.url()).origin !== new URL(baseURL).origin || r.method() !== "GET") elsewhere.push(r.url()); });
  await step(page, "Every request is for one of the app's own files", async () => {
    for (const address of ["./", ...PAGES]) { await page.goto(address); await page.waitForTimeout(400); }
    expect(elsewhere).toEqual([]);
  });
});

test("A typo in puzzles.js", async ({ page }) => {
  await page.route("**/puzzles.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: "window.APP = { oops" }));
  await page.goto("./");
  await step(page, "Shows a friendly message, not a blank page", () =>
    expect(page.getByText("The puzzles are taking a little rest")).toBeVisible());
});

test("Large text and small phones", async ({ page }) => {
  await at(page, "2026-12-24T10:00:00-05:00"); // the longest greeting
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("./");
  await page.evaluate(() => { document.documentElement.style.font = "28px sans-serif"; });
  const spill = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await step(page, "Nothing runs off the side of the screen", async () => {
    expect(await spill()).toBeLessThanOrEqual(0);
    const words = await page.evaluate(() => {
      const range = document.createRange();
      range.selectNodeContents(document.querySelector("h1"));
      const box = range.getBoundingClientRect();
      return { left: box.left, right: innerWidth - box.right };
    });
    expect(Math.min(words.left, words.right)).toBeGreaterThanOrEqual(0);
  });
  await step(page, "Menus fit too", async () => {
    await tile(page, "Christmas").click();
    expect(await spill()).toBeLessThanOrEqual(0);
    expect(await page.locator("#sheet-body").evaluate((b) => b.scrollWidth - b.clientWidth)).toBeLessThanOrEqual(0);
    const title = page.locator("#sheet-title");
    expect(await title.evaluate((t) => t.scrollWidth - t.clientWidth), "the title clears the Done button").toBeLessThanOrEqual(0);
  });
  for (const address of PAGES) {
    await page.goto(address);
    await page.evaluate(() => { document.documentElement.style.font = "28px sans-serif"; });
    await step(page, `So does ${nameOf(address)}`, async () => expect(await spill()).toBeLessThanOrEqual(0));
  }
});

// Browsers from before 2022, such as on an Android 6 tablet, don't know "svh" and skip any line with it.
for (const [way, width, height] of [["sideways", 1138, 640], ["upright", 712, 1040]]) test(`The boards show on an older tablet, ${way}`, async ({ page }) => {
  await page.route("**/*.css", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replaceAll("svh", "unknown") });
  });
  const boards = { ...Object.fromEntries(PAGES.map((address) => [address, "#board"])), "crossword.html": "#grid", "tiles.html": "#table", "flower-beds.html": "#garden",
    "word-search.html": "#letters", "jigsaw.html": ".table", ...Object.fromEntries(PAGES.filter((a) => a.startsWith("cards")).map((a) => [a, OURS[a]])) };
  await page.setViewportSize({ width, height });
  for (const [address, board] of Object.entries(boards)) {
    await step(page, `${address.replace(/\.html.*/, "")}, ${way}`, async () => {
      await page.goto("./" + address);
      const box = await page.locator(board).first().boundingBox();
      expect(box.width).toBeGreaterThan(board.startsWith(".card") ? 50 : 300);
      expect(box.y + box.height).toBeLessThanOrEqual(height);
    });
  }
});

test("What's new", async ({ page }) => {
  await page.goto("./"); // someone who already had the app
  const open = button(page, "What’s new");
  const dotted = () => open.evaluate((b) => b.classList.contains("unseen"));
  await step(page, "A dot shows that something was added", async () => expect(await dotted()).toBe(true));
  await step(page, "It starts with the newest few, and a button shows them all", async () => {
    await open.click();
    const items = sheet(page).getByRole("listitem");
    await expect(items).toHaveCount(8);
    const newest = await items.allTextContents();
    await sheet(page).getByRole("button", { name: "Show all of it" }).click();
    await expect(sheet(page).getByRole("button", { name: "Show all of it" })).toHaveCount(0);
    expect(await items.count()).toBe(await page.evaluate(() => window.NEWS.reduce((sum, day) => sum + day.changes.length, 0)));
    expect((await items.allTextContents()).slice(0, 8)).toEqual(newest);
    await expect(items.nth(8)).toBeFocused(); // so reading carries on from there
  });
  await step(page, "The list says what, newest first, with a way to try it", async () => {
    const days = await sheet(page).getByRole("heading", { level: 3 }).allTextContents();
    expect(days.length).toBeGreaterThan(1);
    expect(days.map(Date.parse)).toEqual(days.map(Date.parse).sort((a, b) => b - a));
    expect(await sheet(page).locator(".news .picture:has(svg)").count()).toBe(await sheet(page).getByRole("listitem").count());
    const links = await sheet(page).getByRole("link").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
    for (const address of links) expect([...PAGES, "letter.html"]).toContain(address.replace("./", ""));
  });
  await step(page, "The dot goes away once it's been read, and stays away", async () => {
    await done(page);
    expect(await dotted()).toBe(false);
    await page.reload();
    expect(await dotted()).toBe(false);
  });
});

// ---- Dark colors ----
const corner = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor.match(/\d+/g).slice(0, 3).reduce((sum, n) => sum + Number(n), 0));
const colors = (page, name) => sheet(page).getByRole("radio", { name, exact: true });
test("Dark colors @tablet", { tag: "@android" }, async ({ page }) => {
  await at(page, "2027-02-02T19:00:00-05:00");
  await page.goto("./");
  await step(page, "The app is light until someone picks otherwise", async () => {
    expect(await corner(page)).toBeGreaterThan(500);
    await button(page, "Options").click();
    await expect(colors(page, "Light")).toBeChecked();
  });
  await step(page, "Picking Dark in Options changes the page at once", async () => {
    await colors(page, "Dark").check();
    await expect.poll(() => corner(page)).toBeLessThan(150);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#231813");
  });
  await done(page);
  for (const address of PAGES) await step(page, `${nameOf(address)} is dark too`, async () => {
    await page.goto(address);
    await expect(page.locator(OURS[address]).first()).toBeVisible();
    expect(await corner(page)).toBeLessThan(150);
  });
  await step(page, "Christmas has dark colors of its own", async () => {
    await at(page, "2026-12-24T19:00:00-05:00");
    await page.goto("./");
    expect(await corner(page)).toBeLessThan(150);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#15241C");
  });
  await step(page, "Picking Light changes it back", async () => {
    await button(page, "Options").click();
    await expect(colors(page, "Dark")).toBeChecked();
    await colors(page, "Light").check();
    await expect.poll(() => corner(page)).toBeGreaterThan(500);
  });
});

test("Colors that follow the phone", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("./");
  await step(page, "A dark phone doesn't change the app by itself", async () => expect(await corner(page)).toBeGreaterThan(500));
  await step(page, "“Same as phone” makes it dark on a dark phone", async () => {
    await button(page, "Options").click();
    await colors(page, "Same as phone").check();
    await expect.poll(() => corner(page)).toBeLessThan(150);
  });
  await step(page, "And light again when the phone turns light", async () => {
    await page.emulateMedia({ colorScheme: "light" });
    await expect.poll(() => corner(page)).toBeGreaterThan(500);
  });
});

test("A dark page never flashes light first", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("colors", '"dark"'));
  await page.route("**/look.js", (route) => route.abort()); // everything after dark.js could still be on its way
  await step(page, "It's dark before the rest of the page has loaded", async () => {
    for (const address of ["./", "quilt.html", "404.html"]) {
      await page.goto(address);
      expect(await corner(page)).toBeLessThan(150);
    }
  });
});

test("The page of pieces", async ({ page }) => {
  await page.goto("pieces.html");
  await step(page, "It shows the shared pieces, and can switch between the looks", async () => {
    await expect(button(page, "Q")).toBeVisible();
    await expect(page.locator(".note-done")).toBeVisible();
    await page.getByRole("radio", { name: "Dark", exact: true }).check();
    expect(await corner(page)).toBeLessThan(150);
  });
  await step(page, "It can put on any holiday, and take it off again", async () => {
    await expect(page.locator("#holidays button:has(svg *)")).toHaveCount(16);
    await button(page, "Halloween").click();
    await expect(page.locator("html")).toHaveClass(/on-halloween/);
    await button(page, "Easter").click();
    await expect(page.locator("html")).not.toHaveClass(/on-halloween/);
    await button(page, "Easter").click();
    await expect(page.locator("html")).not.toHaveClass(/on-/);
  });
  await step(page, "Without changing the app itself", async () => {
    await page.goto("./");
    expect(await corner(page)).toBeGreaterThan(500);
  });
});

// Whatever is saved on the device, a page has to open: nobody would know how to clear it.
test("Every page opens even when what it saved is damaged", async ({ page }) => {
  test.slow();
  const keys = ["three", "favorites", "added", "finished", "garden", "cards-solitaire", "cards-solitaire-three", "cards-freecell", "cards-peaks", "cards-scorpion", "jigsaw", "wordSearch", "flowers", "pictures", "tiles", "crossword", "trivia", "trivia-christmas", "quilt", "wreath", "saying", "places", "sudoku-gentle", "sudoku-medium", "sudoku-hard", "sudoku-level", "mystery", "untangle", "pairs", "seek", "decorate", "decorate-house"];
  const pages = { "": "#today a", ...OURS };
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./");
  const day = await page.evaluate(() => { const now = new Date(); return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000; });
  for (const damaged of ["{cut off", "null", "[]", "7", "{}", JSON.stringify({ day })]) {
    await step(page, `Everything opens with "${damaged}" saved`, async () => {
      for (const [address, shows] of Object.entries(pages)) {
        await page.evaluate(([keys, damaged]) => keys.forEach((k) => localStorage.setItem(k, damaged)), [keys, damaged]);
        await page.goto("./" + address);
        await expect(page.locator(shows).first()).toBeVisible();
      }
      expect(errors).toEqual([]);
    });
  }
});

test("A page asks for its files all at once", async ({ page }) => {
  let most = 0, now = 0;
  await page.route("**/*.js", async (route) => {
    most = Math.max(most, ++now);
    await new Promise((go) => setTimeout(go, 150));
    now--;
    await route.continue();
  });
  for (const address of PAGES) await step(page, nameOf(address), async () => {
    most = 0;
    await page.goto(address);
    await expect(page.locator(OURS[address]).first()).toBeVisible();
    expect(most).toBeGreaterThan(3); // one after another, it would be 1
  });
});

test("When a page's styles don't arrive, it says so and tries again", async ({ page }) => {
  await page.route("**/sudoku.css", (route) => route.abort());
  await page.goto("sudoku.html");
  await expect(page.getByRole("alert")).toContainText("Part of this page didn’t load.");
  await page.unroute("**/sudoku.css");
  await button(page, "Try again").click();
  await expect(page.locator("#board button")).toHaveCount(81);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("When part of a page doesn't arrive, it says so and tries again", async ({ page }) => {
  let lost = true;
  await page.route("**/play.js", (route) => lost ? route.abort() : route.continue());
  await page.goto("sudoku.html");
  await expect(page.getByRole("alert")).toContainText("Part of this page didn’t load.");
  lost = false;
  await button(page, "Try again").click();
  await expect(page.locator("#board button")).toHaveCount(81);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("Any level of Sudoku counts for today, and the level is remembered", async ({ page }) => {
  await at(page, "2027-02-02T10:00:00-05:00");
  await page.goto("sudoku.html");
  await expect(page.getByRole("link", { name: "Gentle" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "Medium" }).click();
  await expect(page.getByRole("link", { name: "Medium" })).toHaveAttribute("aria-current", "page");
  await step(page, "It opens on the level played last", async () => {
    await page.goto("sudoku.html");
    await expect(page.getByRole("link", { name: "Medium" })).toHaveAttribute("aria-current", "page");
  });
  await step(page, "Finishing it marks Sudoku finished on the home page", async () => {
    await page.evaluate(() => window.daily.finish("sudoku.html?level=medium"));
    await page.goto("./");
    await tile(page, "Trivia and logic").click();
    await expect(sheet(page).locator("li", { hasText: "Sudoku" }).first()).toContainText("Finished today");
    await done(page);
  });
  await step(page, "And Gentle can be picked again", async () => {
    await page.goto("sudoku.html");
    await page.getByRole("link", { name: "Gentle" }).click();
    await expect(page.getByRole("link", { name: "Gentle" })).toHaveAttribute("aria-current", "page");
    await page.goto("sudoku.html");
    await expect(page.getByRole("link", { name: "Gentle" })).toHaveAttribute("aria-current", "page");
  });
});

test("A sudoku hint is for a number, not a small note", async ({ page }) => {
  await page.goto("sudoku.html");
  await button(page, "Notes").click();
  await button(page, "Hint").click();
  await expect(button(page, "Notes")).toHaveAttribute("aria-pressed", "false");
  const right = (await page.locator("#say").textContent()).match(/\d/)[0];
  await page.locator("#keys").getByRole("button", { name: right, exact: true }).click();
  await expect(page.locator("#board .here")).toHaveText(right);
});

test("A jigsaw picture opens in the size it was started in", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("jigsaw.html");
  await button(page, "Bigger pieces").click();
  await button(page, "Place one for me").click();
  const choose = async (picture) => { await page.locator("#next").click(); await picture.click(); };
  await choose(page.locator(".pictures button").nth(1));
  await button(page, "Smaller pieces").click();
  await expect(page.locator(".piece")).toHaveCount(24);
  await choose(page.locator(".pictures button", { hasText: "Started" }));
  await expect(page.locator(".piece")).toHaveCount(12);
  await expect(button(page, "Smaller pieces")).toBeVisible();
  expect(await page.evaluate(() => { const j = JSON.parse(localStorage.getItem("jigsaw")); return j.games[j.picture + "-" + j.count].spots.filter((x) => x !== null).length; })).toBe(1);
});

test("Styles that come late don't upset how a game is laid out", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const size = async () => { await settled(page); return page.locator(".card:visible").first().evaluate((card) => card.offsetWidth); };
  await page.goto("cards.html?game=solitaire");
  const usual = await size();
  for (const file of ["styles.css", "cards.css"]) await step(page, file, async () => {
    await page.route("**/" + file, async (route) => { await new Promise((done) => setTimeout(done, 1000)); await route.continue(); });
    await page.reload();
    expect(await size()).toBe(usual);
    await page.unroute("**/" + file);
  });
  await step(page, "On every page, a plain script after the styles makes the others wait for them", async () => {
    for (const address of PAGES) {
      await page.goto(address);
      expect(await page.evaluate(() => {
        const head = [...document.head.querySelectorAll('link[rel="stylesheet"], script')], last = head.pop();
        return last.src.endsWith("dark.js") && !last.defer && !last.async && head.every((n) => n.tagName === "LINK");
      }), address).toBe(true);
    }
  });
});

test("A double tap on the last move doesn't skip the note", async ({ page }) => {
  await at(page, "2027-02-02T10:00:00-05:00");
  // Two quick touches on one spot. The second lands on whatever has come under the finger.
  const twice = (box) => page.evaluate(([x, y]) => {
    const touch = () => { const it = document.elementFromPoint(x, y); (it.closest("a, button") || it).dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1, clientX: x, clientY: y })); };
    touch();
    return new Promise((done) => setTimeout(() => { touch(); done(); }, 250));
  }, [box.x + box.width / 2, box.y + box.height / 2]);
  await step(page, "In trivia, the second touch doesn't start new questions or answer one", async () => {
    await page.goto("trivia.html");
    for (let n = 0; n < 7; n++) {
      await page.locator(".answers button").first().click();
      await page.waitForTimeout(550);
      await page.locator("#on").scrollIntoViewIfNeeded();
      await twice(await page.locator("#on").boundingBox());
      const saved = await page.evaluate(() => JSON.parse(localStorage.trivia));
      expect([saved.round || 0, saved.answers.length]).toEqual([0, n + 1]);
      await page.waitForTimeout(550);
    }
    await expect(page.locator(".note-done")).toBeVisible();
  });
  await step(page, "Nor press the note's button, wherever it lands", async () => {
    const button = page.locator(".note-done .play").first(), address = page.url();
    await button.scrollIntoViewIfNeeded();
    const box = await button.boundingBox();
    await page.evaluate(([x, y]) => {
      const cover = document.createElement("button"); // the last key of a game, which goes away as the note comes in
      cover.style.cssText = `position:fixed;z-index:999;left:${x - 20}px;top:${y - 20}px;width:40px;height:40px`;
      cover.addEventListener("click", () => cover.remove());
      document.body.append(cover);
    }, [box.x + box.width / 2, box.y + box.height / 2]);
    await twice(box);
    await page.waitForTimeout(400);
    expect(page.url()).toBe(address);
    await follow(page, button);
    expect(page.url()).not.toBe(address);
  });
});

test("The board stays big with large text and the phone sideways", async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 331 });
  await page.route("**/styles.css", async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: await answer.text() + "html{font-size:26px}" }); });
  await at(page, "2026-12-26T10:00:00-05:00");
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

test("Cozy Mystery's squares can be reached with large text on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 553 });
  await page.route("**/styles.css", async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: await answer.text() + "html{font-size:21px}" }); });
  await at(page, "2026-12-26T10:00:00-05:00");
  await page.goto("mystery.html");
  await settled(page);
  const inSight = await page.evaluate(async () => {
    document.documentElement.classList.add("still");
    let most = 0;
    for (let y = 0; y < document.documentElement.scrollHeight; y += 20) {
      scrollTo(0, y);
      const rows = new Set([...document.querySelectorAll(".grid button")].map((b) => b.getBoundingClientRect()).filter((r) => document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest(".grid button")).map((r) => Math.round(r.y)));
      most = Math.max(most, rows.size);
    }
    return most;
  });
  expect(inSight).toBeGreaterThanOrEqual(5);
});

test("Solitaire's hints work on Christmas Day, three cards at a time", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await at(page, "2026-12-25T10:00:00-05:00");
  await page.goto("cards.html?game=solitaire&turn=3");
  await settled(page);
  let words = "", same = 0;
  for (let n = 0; n < 300 && !await page.locator("#say strong").isVisible(); n++) {
    // The button goes once the game has started playing the ending itself, which can be between one line and the next.
    if (!await button(page, "Hint").click({ timeout: 5000 }).then(() => true, () => false)) break;
    const now = await page.locator("#say").textContent();
    same = now === words ? same + 1 : 0;
    if (!now || now.startsWith("You won!")) break; // it's playing the ending itself, or has just finished it
    words = now;
    expect(same, words).toBeLessThan(12); // turning the pile over can take a few of the same
    if (/^Turn over|^Tap the circle/.test(words)) {
      const table = await page.locator("#table").boundingBox();
      await page.touchscreen.tap(table.x + 20, table.y + 25);
    } else {
      await expect(page.locator(".nudge"), words).toBeVisible({ timeout: 3000 });
      const card = await page.locator(".nudge").boundingBox();
      await page.touchscreen.tap(card.x + card.width / 2, card.y + 7);
    }
    await page.waitForTimeout(20);
  }
  await expect(page.locator("#say strong")).toContainText("You won!", { timeout: 30000 });
});

test("How to play talks about the hunt on the day of one", async ({ page }) => {
  await at(page, "2026-12-25T10:00:00-05:00");
  await page.goto("seek.html");
  await button(page, "How to play").click();
  await expect(page.locator("dialog[open]")).toContainText("Ten candy canes are hiding");
  await at(page, "2026-12-26T10:00:00-05:00");
  await page.goto("seek.html");
  await button(page, "How to play").click();
  await expect(page.locator("dialog[open]")).toContainText("each thing on the list");
});

test("Sudoku's small notes grow with the text", async ({ page }) => {
  const size = async () => {
    await page.goto("sudoku.html");
    await page.locator("#board button:not(.given)").first().click();
    if (await page.locator("#board small").count() === 0) { await button(page, "Notes").click(); await page.locator("#keys button").first().click(); }
    return page.locator("#board small").first().evaluate((n) => parseFloat(getComputedStyle(n).fontSize));
  };
  const usual = await size();
  expect(usual).toBeGreaterThanOrEqual(10);
  await page.route("**/styles.css", async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: await answer.text() + "html{font-size:23px}" }); });
  expect(await size()).toBeGreaterThan(usual);
});

test("The last card of Solitaire's pile stays in sight after a touch", async ({ page }) => {
  await at(page, "2026-12-25T10:00:00-05:00");
  await page.goto("cards.html?game=solitaire");
  await settled(page);
  const pile = () => page.evaluate(() => { const { state } = JSON.parse(localStorage.getItem("cards-solitaire")); return [state.stock.length, state.waste.length]; });
  const at0 = await page.locator("#table").boundingBox(), touch = () => page.touchscreen.tap(at0.x + 20, at0.y + 25);
  for (let left = 23; left >= 0; left--) { await touch(); await expect.poll(pile).toEqual([left, 24 - left]); }
  await page.waitForTimeout(300);
  expect(await pile()).toEqual([0, 24]);
  await step(page, "And another touch goes round again", async () => { await touch(); await expect.poll(pile).toEqual([24, 0]); });
});

test("The same game open twice keeps what was done in both", async ({ page, context }) => {
  // The tests' browser never hides a page, so this says it has been, and dispatches what a phone would.
  const hide = (tab, hidden) => tab.evaluate((h) => { Object.defineProperty(document, "hidden", { value: h, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }, hidden);
  const other = await context.newPage();
  for (const tab of [page, other]) { await at(tab, "2027-02-02T10:00:00-05:00"); await tab.goto("crossword.html"); }
  const filled = (tab) => tab.locator("#grid b:not(:empty)"), hint = (tab) => button(tab, "Hint").click();
  await hide(page, true);
  for (let i = 0; i < 4; i++) await hint(other);
  const had = await filled(other).count();
  expect(had).toBeGreaterThan(1);
  await hide(other, true);
  await step(page, "Coming back to the first shows what was done in the other", async () => {
    await hide(page, false);
    await expect(filled(page)).toHaveCount(had);
    await hint(page);
    await expect.poll(() => filled(page).count()).toBeGreaterThan(had);
  });
  await step(page, "And it stays as it is when nothing else changed", async () => {
    await page.evaluate(() => { window.same = true; });
    await hide(page, true);
    await hide(page, false);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.same)).toBe(true);
  });
  await step(page, "So does a page Safari kept in memory, on swiping back to it", async () => {
    const now = await filled(page).count();
    await page.evaluate(() => { dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })); });
    await other.reload();
    await hint(other);
    await page.evaluate(() => { dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })); });
    await expect.poll(() => filled(page).count()).toBeGreaterThan(now);
  });
});

test.describe("Offline", () => {
  test.use({ serviceWorkers: "allow" });

  test("A phone with no room left", async ({ page, context, browserName }) => {
    test.skip(browserName === "webkit", "Playwright can't reach inside WebKit's service worker");
    await page.goto("./");
    test.skip(!(await page.evaluate(() => isSecureContext)), "Offline use needs HTTPS, which isn't on for this address yet");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    // Nothing new can be saved, and the crossword was never saved.
    await page.evaluate(async () => {
      const cache = await caches.open("mom-puzzles");
      for (const file of ["crossword.html", "crossword.css", "crossword.js", "crossword-words.js"]) await cache.delete(file);
    });
    await context.serviceWorkers()[0].evaluate(() => { Cache.prototype.put = () => Promise.reject(new DOMException("Full", "QuotaExceededError")); });
    await page.goto("./crossword.html");
    await step(page, "A new puzzle still opens from the internet", () => expect(page.locator("#clue")).toHaveText(/^1 Across.+/));
    await context.serviceWorkers()[0].evaluate(() => { caches.open = () => Promise.reject(new Error("Storage is broken")); });
    await page.goto("./flower-beds.html");
    await step(page, "And so does everything if the saved copies can't be reached at all", () => expect(page.locator("#garden button")).toHaveCount(64));
  });

  test("A weak signal is only waited for once", async ({ page, context, browserName }) => {
    test.skip(browserName === "webkit", "Playwright can't reach inside WebKit's service worker");
    await page.goto("./");
    test.skip(!(await page.evaluate(() => isSecureContext)), "Offline use needs HTTPS, which isn't on for this address yet");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    const worker = context.serviceWorkers()[0];
    await worker.evaluate(() => { self.quick = self.fetch; self.fetch = (...what) => new Promise((go) => setTimeout(go, 6000)).then(() => self.quick(...what)); });
    const opens = async (address, shows) => { const start = Date.now(); await page.goto(address); await expect(page.locator(shows).first()).toBeVisible(); return Date.now() - start; };
    await step(page, "The first page still opens, from the saved copy", async () => { expect(await opens("./crossword.html", "#grid button")).toBeLessThan(6000); });
    await step(page, "The next ones don't wait at all", async () => {
      expect(await opens("./quilt.html", "#board button")).toBeLessThan(1400);
      expect(await opens("./trivia.html", "#board button")).toBeLessThan(1400);
    });
    await step(page, "Nor does a page whose files each take a second", async () => {
      await worker.evaluate(() => { self.fetch = self.quick; });
      await page.goto("./sudoku.html"); // a good signal, for now
      await page.waitForTimeout(500);
      await worker.evaluate(() => { self.fetch = (...what) => new Promise((go) => setTimeout(go, 1000)).then(() => self.quick(...what)); });
      expect(await opens("./mystery.html", "#board button")).toBeLessThan(3000);
    });
    await step(page, "With a good signal again, a change shows once more", async () => {
      await worker.evaluate(() => { self.fetch = self.quick; });
      await page.waitForTimeout(1500); // the slow ones still on their way
      await page.goto("./quilt.html"); // finds the signal is back
      await page.waitForTimeout(500);
      await worker.evaluate(() => { self.fetch = async (...what) => { const page = await self.quick(...what); return String(what[0]).includes("quilt.html") ? new Response((await page.text()).replace("<h1>Word Quilt", "<h1>Newer Quilt"), { headers: page.headers }) : page; }; });
      await expect(async () => {
        await page.goto("./quilt.html");
        await expect(page.locator("h1")).toHaveText("Newer Quilt", { timeout: 500 });
      }).toPass();
    });
  });

  test("Opening with no signal", async ({ page, context, browserName }) => {
    // Playwright's WebKit can't open a page while it plays at being offline, so there a small server of our own goes away instead.
    const own = browserName === "webkit" && await serveFolder();
    test.skip(browserName === "webkit" && !!process.env.SITE, "Needs a server that can be switched off");
    if (own) await context.unrouteAll();
    const go = (address) => page.goto(own ? own.address + address : "./" + address);
    await go("");
    test.skip(!(await page.evaluate(() => isSecureContext)), "Offline use needs HTTPS, which isn't on for this address yet");
    await page.evaluate(() => navigator.serviceWorker.ready);
    const three = await names(page);
    await (own ? own.stop() : context.setOffline(true));
    await page.reload();
    await step(page, "Still opens and shows today's three", () => expect(today(page)).toHaveText(three));
    await go("word-search.html");
    await step(page, "The word search works offline too", () => expect(page.locator("#letters button")).toHaveCount(64));
    await go(LETTER);
    await step(page, "So does a puzzle someone made", async () => {
      await button(page, "Open it").click();
      await expect(page.locator("#letters button")).toHaveCount(64);
    });
    for (const [address, shows] of Object.entries(OURS)) await step(page, `So does ${nameOf(address)}`, async () => {
      await go(address);
      await expect(page.locator(shows).first()).toBeVisible();
    });
    await go("jigsaw.html");
    await step(page, "And every jigsaw picture", async () => {
      for (let i = 0; i < 13; i++) {
        await expect(page.locator(".piece")).toHaveCount(24);
        const now = await page.locator("#guide").getAttribute("src");
        await anotherPicture(page);
        await expect(page.locator("#guide")).not.toHaveAttribute("src", now);
      }
    });
  });
});

// ---- How to play ----
const howTo = (page) => button(page, "How to play");
test("Every game of ours says how to play @tablet", { tag: "@android" }, async ({ page }) => {
  test.setTimeout(240000); // it reads every guide
  const seen = [];
  for (const address of PAGES) {
    await page.goto(address);
    await expect(page.locator(OURS[address]).first()).toBeVisible();
    await step(page, `${nameOf(address)}: a few steps and a drawing, and it goes away again`, async () => {
      await howTo(page).click();
      const steps = await sheet(page).getByRole("listitem").allTextContents();
      expect(steps.length).toBeGreaterThan(1);
      expect(steps.length).toBeLessThanOrEqual(4);
      for (const words of steps) expect(words.length, words).toBeLessThan(150);
      expect(await sheet(page).locator("svg.example > *").count()).toBeGreaterThan(0);
      expect(await page.evaluate(() => { const b = document.querySelector(".guide .sheet-body"); return b.scrollWidth - b.clientWidth; }), "nothing off the side").toBeLessThanOrEqual(0);
      // Every button it names is one the game has.
      const named = await sheet(page).locator("li b").allTextContents();
      const there = await page.evaluate(() => [].map.call(document.querySelectorAll("main button, main a"), (b) => b.textContent.trim()));
      for (const name of named) if (name !== "Done" || !address.startsWith("wreath")) expect(there, `${name} in ${address}`).toContain(name); // the wreath's button says Mix until a word is begun
      seen.push(address.split("?level")[0].split("?set")[0].split("?scene")[0] + "|" + steps.join());
      await sheet(page).getByRole("button", { name: "Done" }).click();
      await expect(sheet(page)).toBeHidden();
      await expect(howTo(page)).toBeFocused();
    });
  }
  const games = new Set(seen.map((s) => s.split("|")[0]));
  expect(new Set(seen.map((s) => s.split("|")[1])).size, "each game has its own words").toBe(games.size);
});

test("Reading how to play leaves the game as it was", async ({ page }) => {
  await page.goto("crossword.html");
  await page.locator("#grid button").first().click();
  await page.keyboard.type("A");
  const letters = () => page.locator("#grid button b").allTextContents();
  const before = await letters();
  expect(before.join("")).toBe("A");
  await step(page, "Typing doesn't reach the crossword behind the sheet", async () => {
    await howTo(page).click();
    await expect(sheet(page)).toBeVisible();
    await page.keyboard.type("BC");
    expect(await letters()).toEqual(before);
  });
  await step(page, "Escape, or a tap beside it, puts it away", async () => {
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toBeHidden();
    await howTo(page).click();
    await expect(sheet(page)).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(sheet(page)).toBeHidden();
    expect(await letters()).toEqual(before);
  });
});

test("How to play on a small phone with large text", async ({ page }) => {
  test.setTimeout(240000);
  await page.setViewportSize({ width: 320, height: 568 });
  for (const address of PAGES) {
    await page.goto(address);
    await page.evaluate(() => { document.documentElement.style.font = "28px sans-serif"; });
    await step(page, `${nameOf(address)}: both buttons share a line, and the last step can be reached`, async () => {
      const tops = await page.locator(".top .back").evaluateAll((all) => all.map((b) => Math.round(b.getBoundingClientRect().top)));
      expect(tops.length).toBe(2);
      expect(tops[0]).toBe(tops[1]);
      await howTo(page).click();
      const last = sheet(page).getByRole("listitem").last();
      await last.scrollIntoViewIfNeeded();
      await expect(last).toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
  }
});

test("How to play in a puzzle someone sent", async ({ page }) => {
  await page.goto(LETTER);
  await step(page, "It says how a word search goes", async () => {
    await howTo(page).click();
    await expect(sheet(page).getByRole("listitem").first()).toContainText("Find each word");
  });
  await step(page, "There's none where there's nothing to play", async () => {
    await page.goto("about:blank");
    await page.goto("letter.html");
    await expect(page.locator("#write")).toBeVisible();
    await expect(howTo(page)).toHaveCount(0);
    await page.goto("about:blank");
    await page.goto(LETTER.slice(0, 40));
    await expect(page.getByRole("heading", { name: "This link got cut short" })).toBeVisible();
    await expect(howTo(page)).toBeHidden();
  });
});

test("Games fit a small phone without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await at(page, "2026-12-25T10:00:00-05:00");
  for (const address of ["flower-beds.html", "hidden-pictures.html", "untangle.html", "quilt.html"]) await step(page, address, async () => {
    await page.goto(address);
    await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
    await expect(button(page, "How to play")).toBeVisible(); // since the line about it steps aside
  });
});

test("On a tablet held sideways, every game's buttons are on the right", async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  await at(page, "2026-12-25T10:00:00-05:00");
  for (const [address, board] of [["cards.html?game=solitaire", "#table"], ["cards.html?game=peaks", "#table"], ["mystery.html", "#board"], ["word-search.html", "#letters"], ["sudoku.html", "#board"], ["crossword.html", "#grid"], ["flower-beds.html", "#garden"]]) await step(page, address, async () => {
    await page.goto(address);
    await settled(page);
    const play = await page.locator(board).boundingBox(), hint = await button(page, "Hint").boundingBox();
    expect(hint.x).toBeGreaterThan(play.x + play.width);
    expect(play.x).toBeGreaterThanOrEqual(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});

test("A card game's words are like the other games'", async ({ page }) => {
  await at(page, "2026-12-25T10:00:00-05:00");
  await page.goto("cards.html?game=peaks");
  await step(page, "A hint is in bold, with the card's name in small letters", async () => {
    for (let n = 0; n < 4; n++) {
      await button(page, "Hint").click();
      await expect(page.locator("#say")).toHaveText(/^(Turn|Play the (ace|\d+|jack|queen|king) of )/);
      await expect(page.locator("#say")).toHaveCSS("font-weight", "700");
      await page.locator("#table .nudge").first().click();
      await page.waitForTimeout(400);
    }
  });
  await step(page, "An extra game says today's is kept", async () => {
    await button(page, "New game").click();
    await expect(page.locator("#day")).toHaveText("An extra one. Today’s is saved");
  });
});

test("A word search hint says which word it is", async ({ page }) => {
  await at(page, "2026-12-26T10:00:00-05:00");
  await page.goto("word-search.html");
  const line = page.locator("#day");
  await expect(line).toHaveText("Today’s word search, the same for everyone");
  const before = await button(page, "Hint").boundingBox();
  await button(page, "Hint").click();
  const word = await page.locator("#words .asked").textContent();
  await expect(line).toHaveText(`${word} starts here`);
  await button(page, "Hint").click();
  await expect(line).toHaveText(`${word} starts and ends here`);
  expect((await button(page, "Hint").boundingBox()).y, "nothing moves").toBe(before.y);
  await step(page, "And the line goes back once it's found", async () => {
    for (const cell of await page.locator("#letters .nudge").evaluateAll((all) => all.map((b) => b.dataset.cell))) await page.locator(`#letters [data-cell="${cell}"]`).click();
    await expect(line).toHaveText("Today’s word search, the same for everyone");
  });
  await step(page, "A screen reader isn't told the same line again with every word", async () => {
    await page.evaluate(() => { window.said = 0; new MutationObserver(() => window.said++).observe(document.getElementById("day"), { childList: true, characterData: true, subtree: true }); });
    const letters = await page.locator("#letters button").allTextContents(), next = await page.locator("#words li:not(.got)").first().textContent(), cells = findWord(letters, next)[0];
    for (const cell of [cells[0], cells.at(-1)]) await page.locator(`#letters [data-cell="${cell}"]`).click();
    await expect(page.locator("#words .got")).toHaveCount(2);
    expect(await page.evaluate(() => window.said)).toBe(0);
  });
});

test("Trivia fits a tablet held sideways, whatever bars the browser shows", async ({ page }) => {
  await at(page, "2026-12-25T10:00:00-05:00");
  for (const height of [800, 767, 752, 740, 730, 680]) await step(page, `${height} tall`, async () => {
    await page.setViewportSize({ width: 1280, height });
    await page.goto("trivia.html");
    await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  });
});

test("With a phone on its side, a card game's buttons are in sight", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await at(page, "2026-12-25T10:00:00-05:00");
  for (const game of ["solitaire", "freecell", "peaks", "scorpion"]) await step(page, game, async () => {
    await page.goto(`cards.html?game=${game}`);
    await settled(page);
    await expect(button(page, "New game")).toBeInViewport({ ratio: 1 });
  });
});

test("Every letter key is in sight in the crossword on the smallest iPhones", async ({ page }) => {
  await at(page, "2026-12-25T10:00:00-05:00");
  for (const [width, height, where] of [[375, 548, "an iPhone SE in Safari"], [320, 568, "the first iPhone SE"]]) await step(page, where, async () => {
    await page.setViewportSize({ width, height });
    await page.goto("crossword.html");
    await settled(page);
    await expect(page.locator("#keys button").last()).toBeInViewport({ ratio: 1 });
    expect((await page.locator("#grid button").first().boundingBox()).width).toBeGreaterThanOrEqual(27);
  });
});
