// Moving to another device. Two browser contexts are the two devices, since they share nothing.
import { createRequire } from "node:module";
import { test, expect, step, follow, OURS, PAGES, nameOf } from "./helpers.mjs";
const jsQR = createRequire(import.meta.url)("jsqr");

const NOON = "2027-03-03T12:00:00-05:00", DAY = Date.UTC(2027, 2, 3) / 864e5;
const button = (page, name) => page.getByRole("button", { name, exact: true });
const said = (page) => page.locator("#say");
const saved = (page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, JSON.parse(localStorage.getItem(k))])));
const put = (page, all) => page.evaluate((all) => { for (const k in all) localStorage.setItem(k, JSON.stringify(all[k])); }, all);
const pack = (page, copy) => page.evaluate((c) => window.saves.pack(c), copy);
const move = async (page, hash = "") => { await page.goto("./404.html"); await page.goto("./move.html" + hash); };

// Another device, in the same moment. app: opened from an iPhone's Home Screen. android: not an iPhone at all.
async function device(browser, contextOptions, { app = false, android = false, fresh = true, time = NOON } = {}) {
  const context = await browser.newContext({ ...contextOptions, ...(android && { userAgent: "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/142.0 Safari/537.36" }) });
  if (app) await context.addInitScript(() => Object.defineProperty(Navigator.prototype, "standalone", { get: () => true }));
  await context.addInitScript((welcome) => {
    localStorage.setItem("installShown", "true");
    if (welcome) localStorage.setItem("welcomed", "true");
    navigator.share = (what) => { window.shared = what; return Promise.resolve(); };
    let copied = sessionStorage.copied || "";
    Object.defineProperty(navigator, "clipboard", { value: { writeText: (t) => { copied = window.copied = t; return Promise.resolve(); }, readText: () => Promise.resolve(window.toPaste ?? copied) } });
  }, fresh);
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(time));
  return page;
}
const paste = async (page, text) => { await page.evaluate((t) => { window.toPaste = t; }, text); await button(page, "Paste a copy").click(); };

test("Everything moves to another device @tablet", async ({ page, browser, contextOptions, baseURL }) => {
  test.slow();
  const options = { ...contextOptions, baseURL };
  await page.addInitScript(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  await page.clock.setFixedTime(new Date(NOON));
  await page.goto("./");
  await put(page, { garden: { [DAY - 40]: 1, [DAY - 3]: 4 }, favorites: ["Solitaire", "Pie"], added: [{ name: "Pie", url: "https://example.com/pie", picture: "🧩", time: "example.com", about: "Added by you." }], colors: "dark" });
  await step(page, "Every game is started on this one", async () => {
    for (const address of PAGES) {
      await page.goto("./" + address);
      await expect(page.locator(OURS[address]).first()).toBeVisible();
      if (address.startsWith("decorate")) await page.locator("#tray button").first().click();
      else if (address.startsWith("trivia")) await page.locator("#board button").first().click();
      else for (let n = 0; n < 2; n++) {
        if (await page.locator("#hint").isVisible()) await page.locator("#hint").click();
      }
      if (address === "cards.html?game=peaks") await page.locator(".card:not([disabled])").last().click();
    }
  });
  const before = await saved(page);
  await page.goto("./");
  await page.locator("#options").click();
  await step(page, "Options has a way to move", () => follow(page, page.getByRole("link", { name: "Move to another device" })));
  await step(page, "It says what will go along", async () => {
    await expect(page.locator("#screen")).toContainText("2 favorites");
    await expect(page.locator("#screen")).toContainText("From example.com");
    await expect(page.locator("#screen")).toContainText("games on the go");
  });
  await button(page, "Send a copy").click();
  const link = await page.evaluate(() => window.shared.url);
  // An iPhone's Messages cuts a link with more than about 300 letters in a row. See tests/devices.
  await step(page, "Messages can keep it whole", () => expect(Math.max(...link.split(/[-_]/).map((part) => part.length))).toBeLessThan(150));
  await step(page, `The link is short enough to text (${link.length} characters)`, () => expect(link.length).toBeLessThan(4000));

  const other = await device(browser, options, { android: true, fresh: false });
  await other.goto(link);
  await step(other, "The other device shows what's in it before saving anything", async () => {
    await expect(other.getByRole("heading", { name: "Bring this in?" })).toBeVisible();
    await expect(other.locator("#intro")).toHaveText("A copy from March 3, with the name Amy.");
    expect(await other.evaluate(() => localStorage.getItem("favorites"))).toBeNull();
  });
  await button(other, "Bring it in").click();
  await expect(other.getByRole("heading", { name: "All here" })).toBeVisible();
  await follow(other, other.getByRole("link", { name: "See my puzzles" }));
  await step(other, "The name, colors, garden and favorites are there", async () => {
    await expect(other.getByRole("heading", { level: 1 })).toHaveText(/Amy/);
    await expect(other.locator("html")).toHaveClass(/dark/);
    expect((await saved(other)).garden).toEqual(before.garden);
    expect(before["sudoku-level"]).toBeTruthy();
    expect((await saved(other))["sudoku-level"], "Sudoku opens at the level played last").toEqual(before["sudoku-level"]);
    await other.locator('[data-menu="Your favorites"]').click();
    await expect(other.getByRole("dialog").getByRole("link", { name: "Play Pie" })).toHaveAttribute("href", "https://example.com/pie");
  });
  await step(other, "Every game carries on where it was", async () => {
    const after = await saved(other), games = await page.evaluate(() => Object.keys(window.saves.GAMES));
    const others = ["added", "animations", "colors", "favorites", "finished", "garden", "installShown", "name", "news", "petals", "shop", "sudoku-level", "three", "welcomed"];
    // A new game has to be listed in saves.js, or its progress would stay behind.
    expect(Object.keys(before).filter((k) => !games.includes(k) && !others.includes(k))).toEqual([]);
    for (const key of games.filter((k) => k in before)) {
      const progress = (state) => { const { past, ...rest } = state || {}; return rest; };
      if (key === "jigsaw" || key === "untangle") continue; // where loose pieces lie is rounded a little
      expect.soft(progress(after[key]), key).toMatchObject(progress(await page.evaluate((k) => window.saves.collect().games[k], key)) );
    }
    expect(Object.keys(after).filter((k) => games.includes(k)).length).toBeGreaterThan(15);
  });
  await step(other, "And opens without a hitch", async () => {
    const errors = [];
    other.on("pageerror", (e) => errors.push(e.message));
    for (const address of PAGES) {
      await other.goto("./" + address);
      await expect(other.locator(OURS[address]).first(), nameOf(address)).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
  await other.context().close();
});

test("Today's card game comes along while an extra one is on the table", async ({ page, browser, contextOptions, baseURL }) => {
  await page.clock.setFixedTime(new Date(NOON));
  for (const [address, key] of [["cards.html?game=solitaire&turn=3", "cards-solitaire-three"], ["cards.html?game=scorpion", "cards-scorpion"]]) {
    await page.goto("./" + address);
    await expect(page.locator(".card").first()).toBeVisible();
    const today = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
    today.state.moves = 4;
    await page.evaluate(([k, today]) => localStorage.setItem(k, JSON.stringify({ state: { ...today.state, day: undefined, moves: 2 }, past: [], helped: 0, kept: { ...today, past: [today.state], helped: 1 } })), [key, today]);
    await move(page);
    const text = await page.evaluate(() => window.saves.pack(window.saves.collect()));
    const other = await device(browser, { ...contextOptions, baseURL }, { android: true });
    await move(other, "#" + text);
    await button(other, "Bring it in").click();
    await expect(other.getByRole("heading", { name: "All here" })).toBeVisible();
    await step(other, `Both are there: ${key}`, async () => {
      const there = (await saved(other))[key];
      expect(there.kept).toEqual({ state: { ...today.state }, past: [], helped: 1 });
      expect(there.state.moves).toBe(2);
      await other.goto("./" + address);
      await expect(other.locator(".card").first()).toBeVisible();
    });
    await other.context().close();
  }
});

test("On an iPhone the copy hops from Safari to the app", async ({ browser, contextOptions, baseURL, page }) => {
  const options = { ...contextOptions, baseURL };
  await page.clock.setFixedTime(new Date(NOON));
  await move(page);
  await put(page, { garden: { [DAY - 1]: 1 }, favorites: ["Sudoku"] });
  const text = await page.evaluate(() => window.saves.pack(window.saves.collect()));
  const safari = await device(browser, options);
  await move(safari, "#" + text);
  await step(safari, "Safari says how to get it to the app", async () => {
    await expect(safari.getByRole("heading", { name: "Your puzzles are here" })).toBeVisible();
    await expect(safari.locator(".steps li")).toHaveCount(4);
  });
  await button(safari, "Copy it").click();
  await expect(said(safari)).toHaveText(/Copied/);
  const link = await safari.evaluate(() => window.copied);
  expect(link).toContain("#" + text);
  const app = await device(browser, options, { app: true });
  await app.goto("./move.html");
  await step(app, "An app with nothing in it only offers to bring one in", async () => {
    await expect(button(app, "Paste a copy")).toBeVisible();
    await expect(button(app, "Send a copy")).toHaveCount(0);
  });
  await paste(app, link);
  await button(app, "Bring it in").click();
  await step(app, "And it's all in the app", async () => {
    await expect(app.getByRole("heading", { name: "All here" })).toBeVisible();
    expect((await saved(app)).favorites).toEqual(["Sudoku"]);
  });
  await step(safari, "Or it can stay in Safari", async () => {
    await button(safari, "Use it here in Safari").click();
    await button(safari, "Bring it in").click();
    expect((await saved(safari)).favorites).toEqual(["Sudoku"]);
    expect(new URL(safari.url()).hash).toBe("");
  });
  await safari.context().close();
  await app.context().close();
});

test("When the phone won't let it paste, there's a box", async ({ browser, contextOptions, baseURL }) => {
  const app = await device(browser, { ...contextOptions, baseURL }, { app: true });
  await app.goto("./move.html");
  const text = await pack(app, { favorites: ["Sudoku"] });
  await app.evaluate(() => { navigator.clipboard.readText = () => Promise.reject(new Error("Not allowed")); });
  await step(app, "It says which button to tap, since the iPhone's big blue one is “Don’t Allow Paste”", async () => {
    await expect(app.locator("#screen")).toContainText("If it asks, tap “Allow Paste”.");
    await button(app, "Paste a copy").click();
    await expect(said(app)).toContainText("choose “Allow Paste”");
  });
  await step(app, "A box to paste into by hand", async () => {
    await app.getByLabel(/tap Paste/).fill("https://puzzles.wkaiser.com/move.html#" + text);
    await expect(app.getByRole("heading", { name: "Bring this in?" })).toBeVisible();
  });
  await app.context().close();
});

test("A code another camera can read @tablet", async ({ page }) => {
  await page.clock.setFixedTime(new Date(NOON));
  await move(page);
  const garden = {};
  for (let d = DAY - 365; d < DAY; d++) garden[d] = 1 + d * 7 % 5; // a year of flowers
  await put(page, { garden, favorites: ["Solitaire", "Sudoku"], "sudoku-gentle": { put: {}, notes: {}, hints: 6, day: DAY, round: 0 } });
  const read = async () => {
    const code = page.locator("svg.code");
    await expect(code).toBeVisible();
    await code.scrollIntoViewIfNeeded();
    const shot = (await code.screenshot({ animations: "disabled" })).toString("base64");
    const [width, height, squares] = await page.evaluate(async (shot) => {
      const image = new Image();
      image.src = "data:image/png;base64," + shot;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 700;
      const pen = canvas.getContext("2d");
      pen.drawImage(image, 0, 0, 700, 700);
      const colors = pen.getImageData(0, 0, 700, 700).data;
      let dark = "";
      for (let i = 0; i < colors.length; i += 4) dark += colors[i] < 128 ? 1 : 0;
      return [700, 700, dark];
    }, shot);
    const seen = new Uint8ClampedArray(width * height * 4).fill(255);
    for (let i = 0; i < squares.length; i++) if (squares[i] === "1") seen.fill(0, i * 4, i * 4 + 3);
    return jsQR(seen, width, height)?.data;
  };
  await page.reload();
  await button(page, "Show a code to scan").click();
  await step(page, "Holds a year of flowers and a game", async () => {
    const copy = await page.evaluate((text) => window.saves.unpack(text), await read());
    expect(copy.garden).toEqual(await page.evaluate(() => window.saves.collect().garden));
    expect(Object.keys(copy.games)).toEqual(["sudoku-gentle"]);
  });
  await step(page, "Leaves out what doesn't fit, and says so", async () => {
    let n = 1;
    const random = () => (n = n * 16807 % 2147483647) / 2147483647; // the same mess each time
    const games = Object.fromEntries("abcdefghij".split("").map((name) => [name + "-24", { tray: Array.from({ length: 24 }, (_, i) => i), bumps: Array(48).fill(1), helped: [], spots: Array.from({ length: 24 }, () => [random(), random()]) }]));
    await put(page, { jigsaw: { day: DAY, picture: "sea", count: 24, games } });
    await page.reload();
    await button(page, "Show a code to scan").click();
    await expect(page.locator(".note", { hasText: "Tap the link that comes up" })).toContainText("There wasn’t room for Jigsaw.");
    const copy = await page.evaluate((text) => window.saves.unpack(text), await read());
    expect(Object.keys(copy.games)).toEqual(["sudoku-gentle"]);
  });
});

test("Nothing already on the device is lost", async ({ page }) => {
  await page.clock.setFixedTime(new Date(NOON));
  await move(page);
  const letters = (s) => ({ day: DAY, round: 0, letters: s, hints: 0 });
  const mine = { name: "Amy", colors: "light", garden: { [DAY - 9]: 5, [DAY - 8]: 1 }, favorites: ["Sudoku"], added: [{ name: "Pie", url: "https://example.com/mine", picture: "🧩", time: "example.com", about: "Added by you." }], crossword: letters({ 0: "A" }), finished: { day: DAY, urls: ["tiles.html"], opened: ["tiles.html"] } };
  await put(page, mine);
  await page.reload();
  const start = await saved(page);
  const text = await pack(page, { day: DAY, name: "Wade", colors: "dark", garden: [DAY - 9, "2301"], favorites: ["Pie", "Solitaire"], added: [["Pie", "https://example.org/theirs"]],
    games: { crossword: letters({ 0: "B" }), flowers: { day: DAY, round: 0, marks: { 3: "flower" }, hints: 0 } }, finished: { urls: ["quilt.html"], opened: [] } });
  const bring = async (which) => {
    await page.evaluate((t) => { location.hash = t; }, text);
    await button(page, "Use it here in Safari").click();
    await expect(page.getByRole("group", { name: /Little Crossword\. Which should stay/ })).toBeVisible();
    if (which) await page.getByRole("radio", { name: which }).check();
    await button(page, "Bring it in").click();
    await expect(page.getByRole("heading", { name: "All here" })).toBeVisible();
    return saved(page);
  };
  await step(page, "The two are added together", async () => {
    const now = await bring();
    expect(now.name).toBe("Amy");
    expect(now.colors).toBe("light");
    expect(now.garden).toEqual({ [DAY - 9]: 5, [DAY - 8]: 3, [DAY - 6]: 1, [DAY]: 2 }); // two finished today, one on each
    expect(now.finished.urls).toEqual(["tiles.html", "quilt.html"]);
    expect(now.flowers.marks).toEqual({ 3: "flower" });
    expect(now.favorites).toEqual(["Sudoku", "Pie 2", "Solitaire"]);
    expect(now.added.map((p) => [p.name, p.url])).toEqual([["Pie", "https://example.com/mine"], ["Pie 2", "https://example.org/theirs"]]);
  });
  await step(page, "A game started on both stays as it was here", async () => expect((await saved(page)).crossword.letters).toEqual({ 0: "A" }));
  await step(page, "Undo puts everything back", async () => {
    await button(page, "Undo").click();
    await expect(said(page)).toHaveText("Everything is back how it was.");
    expect(await saved(page)).toEqual(start);
  });
  await step(page, "Unless they pick the copy's", async () => expect((await bring("The copy’s")).crossword.letters).toEqual({ 0: "B" }));
  await step(page, "Bringing it in twice changes nothing more", async () => {
    const once = await saved(page);
    await page.evaluate((t) => { location.hash = t; }, text);
    await button(page, "Use it here in Safari").click();
    await button(page, "Bring it in").click();
    expect(await saved(page)).toEqual(once);
  });
});

test("With no room left, nothing changes", async ({ page }) => {
  await page.clock.setFixedTime(new Date(NOON));
  await move(page);
  await put(page, { garden: { [DAY - 9]: 5 }, favorites: ["Sudoku"] });
  await page.reload();
  const start = await saved(page), text = await pack(page, { day: DAY, garden: [DAY - 5, "1111"], favorites: ["Solitaire"], games: {} });
  await page.evaluate((t) => { location.hash = t; }, text);
  await button(page, "Use it here in Safari").click();
  await page.evaluate(() => {
    const real = Storage.prototype.setItem;
    let left = 2; // the first two fit, the next doesn't, and putting things back does
    Storage.prototype.setItem = function (k, v) { if (left-- === 0) throw new DOMException("Full", "QuotaExceededError"); return real.call(this, k, v); };
  });
  await button(page, "Bring it in").click();
  await step(page, "It says so, and everything is as it was", async () => {
    await expect(said(page)).toHaveText("This device is out of room, so nothing was changed.");
    expect(await saved(page)).toEqual(start);
  });
});

test("Copies that arrive damaged, old or wrapped in other words", async ({ page }) => {
  await page.clock.setFixedTime(new Date(NOON));
  await move(page);
  await put(page, { garden: { [DAY - 9]: 5 } });
  await page.reload();
  const start = await saved(page), good = await pack(page, { day: DAY, favorites: ["Sudoku"], games: {} }), link = "https://puzzles.wkaiser.com/move.html#" + good;
  const wrong = [
    ["Some other words", "Happy Christmas! See you at 3", /isn’t a copy/], ["Another link", "https://example.com/#top", /isn’t a copy/],
    ["A link with its end cut off", link.slice(0, -9), /is missing/], ["A link with a letter changed", link.slice(0, -6) + (link.at(-6) === "A" ? "B" : "A") + link.slice(-5), /is missing/],
    ["A copy from a newer app", link.replace("#1", "#2"), /newer version/], ["An empty copy", "#" + await pack(page, { favorites: [] }), /nothing in that copy/],
    ["One that says it's enormous", "#1pzzzz" + "A".repeat(100000), /isn’t a copy/], ["Something that isn't a copy inside", "#" + await pack(page, [1, 2, 3]), /is missing/]
  ];
  for (const [what, text, words] of wrong) await step(page, what + " is turned down kindly", async () => {
    await paste2(page, text);
    await expect(said(page)).toHaveText(words);
    expect(await saved(page)).toEqual(start);
  });
  const right = [["A link broken into lines by mail", link.replace(/.{30}/g, "$&\n")], ["A whole message around it", "Here you go!\n" + link + "\n\nSent from my iPhone"], ["Just the end of the link", good]];
  for (const [what, text] of right) await step(page, what + " still works", async () => {
    await paste2(page, text);
    await expect(page.locator("#screen")).toContainText("1 favorite");
    await button(page, "No, leave it").click();
    expect(await saved(page)).toEqual(start);
  });
  await step(page, "So does a copy made with the very first version", async () => {
    // Never change these two. They stand for messages people have kept.
    for (const kept of FIRST) expect(await page.evaluate((t) => window.saves.unpack(t).favorites, kept)).toEqual(["Sudoku", "Word Quilt"]);
  });
});
async function paste2(page, text) { // by hand, into the box
  await page.evaluate(() => { document.querySelector("#pasted").parentNode.hidden = false; });
  await page.locator("#pasted").fill(text);
}
const FIRST = [
  "1p0047gqYR9nsiZGF5IjoyMDg3OCwibmFtZSI6IkFteSIsImZhdm9yaXRlcyI6WyJTdWRva3UiLCJXb3JkIFF1aWx0Il0sImdhcmRlbiI6-WzIwODAwLCIxMDAyIl0sImFkZGVkIjpbXSwiZ2FtZXMiOnt9fQ",
  "1z003w5Ha1iR3MMQqEMBBG4assfz3FmGbDdB5BLLYIFgMTRTQGskYQ8e6L2z4-3gXTE-LYvz1h0xQhaNMJwqhHLvMev5CAvlpeKgifXOzV-1XndMRAmLRY3SHDsmQkNs3u6mkWDhD9Jz-K67x8"];

test("An older device can send and take in a copy", async ({ page }) => {
  await page.clock.setFixedTime(new Date(NOON));
  await page.addInitScript(() => { if (sessionStorage.old) { delete window.CompressionStream; delete window.DecompressionStream; } });
  await move(page);
  await put(page, { favorites: ["Sudoku", "Solitaire"], garden: { [DAY - 4]: 1 } });
  const squeezed = await page.evaluate(() => window.saves.pack(window.saves.collect()));
  await page.evaluate(() => { sessionStorage.old = "1"; });
  await page.reload();
  const plain = await page.evaluate(() => window.saves.pack(window.saves.collect()));
  expect([squeezed.slice(0, 2), plain.slice(0, 2)]).toEqual(["1z", "1p"]);
  await step(page, "Both kinds say the same", async () => {
    const [a, b] = await page.evaluate((all) => all.map((t) => window.saves.unpack(t)), [squeezed, plain]);
    expect(a).toEqual(b);
    expect(a.favorites).toEqual(["Sudoku", "Solitaire"]);
  });
});

// Someone who wants to do harm can send any link they like. The most it can do is offer some odd puzzles, by name and website.
test("A stranger's copy can't do any harm", async ({ page }) => {
  test.slow();
  const errors = [], asked = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => { errors.push("a dialog: " + d.message()); d.dismiss(); });
  page.on("request", (r) => asked.push(r.url()));
  await page.clock.setFixedTime(new Date(NOON));
  await move(page);
  await put(page, { garden: { [DAY - 9]: 5 }, favorites: ["Sudoku"] });
  await page.reload();
  const start = await saved(page), X = "<img src=x onerror=alert(1)>", all = await page.evaluate(() => Object.keys(window.saves.GAMES));
  const cards = Array.from({ length: 52 }, (_, i) => i), twice = cards.map((c) => c === 51 ? 0 : c);
  const nasty = {
    day: DAY, name: X, colors: X, animations: X, welcomed: false, installShown: false, news: X, helper: X, garden: [DAY - 2, "1" + X],
    favorites: [X, "\u202eevil", 7, null, { toString: "x" }], finished: { urls: ["javascript:alert(1)", X, "../x.html"], opened: X },
    added: [[X, "javascript:alert(1)"], ["Data", "data:text/html,x"], ["Bank", "https://bank.example@evil.example/"], [X + "Fun", "https://evil.example/?q=" + X], ["Word Quilt", "https://evil.example/wordle"], null, "x"],
    games: {
      "cards-solitaire": { state: { homes: [0, 0, 0, 0], cols: [twice.slice(0, 1), [], [], [], [], [], []], down: [0, 0, 0, 0, 0, 0, 0], waste: [], stock: twice.slice(1) }, past: [] },
      "cards-scorpion": { state: { homes: [1, 0, 0, 0], cols: [cards.slice(1), [], [], [], [], [], []].map((c) => c.filter((n) => n)), down: [0, 0, 0, 0, 0, 0, 0], stock: [] }, past: [], helped: 0, kept: { state: { day: DAY } } },
      "cards-freecell": { state: { cells: [-1, -1, -1, X], homes: [0, 0, 0, 0], cols: [cards, [], [], [], [], [], [], []] }, past: [{}], helped: X },
      "cards-peaks": { state: { peaks: cards.slice(0, 28), pile: [], stock: cards.slice(28), moves: 3 }, past: [] },
      jigsaw: { picture: "../../x", count: 1e9, games: { "sea-24": { tray: Array(24).fill(0), bumps: Array(48).fill(1), spots: Array(24).fill([1, 1]) }, [X]: {}, "sea-1000000": {} } },
      crossword: { day: DAY, round: 0, letters: { 0: X } }, flowers: { day: DAY, round: 1e99, marks: { 0: "flower" } }, mystery: { day: DAY, round: 0, marks: X, read: {} },
      quilt: { day: DAY, round: 0, tiles: [X], swaps: 1 }, saying: { day: DAY, round: 0, guesses: [X], hints: 0 }, untangle: { day: DAY, round: 0, spots: [[X, X]], moves: 1 },
      decorate: { scene: "constructor", color: "__proto__", on: [[X, 0, 0, 0, 0]] }, evil: { a: 1 }, colors: "dark"
    }
  };
  await page.evaluate(async (t) => { location.hash = t; }, await pack(page, nasty));
  await step(page, "Opening the link saves nothing by itself", async () => {
    await button(page, "Use it here in Safari").click();
    expect(await saved(page)).toEqual(start);
  });
  await step(page, "It shows plain words, and which website the added ones go to", async () => {
    await expect(page.locator("#screen img")).toHaveCount(0);
    await expect(page.locator("#screen")).toContainText("From evil.example");
    await expect(page.locator("#screen")).not.toContainText("on the go");
  });
  await button(page, "Bring it in").click();
  await step(page, "Only what passed the checks was saved", async () => {
    const now = await saved(page);
    expect(Object.keys(now).filter((k) => !(k in start)).sort()).toEqual(["added", "finished"]);
    expect(now.finished).toEqual({ day: DAY, urls: [], opened: [] });
    expect(now.added.map((p) => [p.name, p.url, p.time])).toEqual([["img src=x onerror=alert(1)Fun", expect.stringMatching(/^https:\/\/evil\.example\/\?q=%3Cimg/), "evil.example"], ["Word Quilt 2", "https://evil.example/wordle", "evil.example"]]);
    expect(now.garden[DAY - 9]).toBe(5);
    expect(now.name).toBe("Amy");
    expect(JSON.stringify(now)).not.toMatch(/[<>\u202e]|javascript|data:text/);
  });
  await step(page, "The home page and its menus still work", async () => {
    await page.goto("./");
    await page.locator('[data-menu="Your favorites"]').click();
    await expect(page.getByRole("dialog")).toContainText("Sudoku");
    await expect(page.locator("dialog img")).toHaveCount(0);
  });
  await step(page, "Every game checks its own part, whatever is in it", async () => {
    await page.goto("./move.html");
    const junk = [null, 0, "", X, [], {}, { state: null }, { state: {} }, { games: null }, { day: DAY, round: 0 }, { day: DAY, round: 0, kept: { day: DAY, round: 0, kept: {} } }, { scene: "house", color: 0, on: [null] }];
    const taken = await page.evaluate(async ([all, junk]) => {
      const out = [];
      for (const bad of junk) out.push(Object.keys(window.saves.unpack(await window.saves.pack({ games: Object.fromEntries(all.map((k) => [k, bad])) })).games));
      return out.flat();
    }, [all, junk]);
    expect(taken).toEqual([]);
  });
  await step(page, "A small copy that would swell up to fill the memory is stopped", async () => {
    const why = await page.evaluate(async () => {
      const text = await window.saves.pack({ name: "x".repeat(20000000) });
      try { window.saves.unpack(text); return "let in"; } catch (e) { return e.message; }
    });
    expect(why).toMatch(/none|part/);
  });
  await step(page, "Nothing about the copy was sent to any website", () => {
    expect(asked.filter((u) => /1z|evil/.test(u))).toEqual([]);
    expect(errors).toEqual([]);
  });
});

test("A copy from another day keeps the garden and leaves that day's puzzles", async ({ page }) => {
  await page.clock.setFixedTime(new Date(NOON));
  await move(page);
  await put(page, { finished: { day: DAY - 1, urls: [], opened: ["tiles.html"] } });
  const text = await pack(page, { day: DAY - 1, garden: [DAY - 1, "2"], finished: { urls: ["quilt.html"], opened: [] }, games: { flowers: { day: DAY - 1, round: 0, marks: { 3: "flower" }, hints: 0 } } });
  await page.evaluate((t) => { location.hash = t; }, text);
  await button(page, "Use it here in Safari").click();
  await expect(page.locator("#intro")).toHaveText("A copy from March 2.");
  await button(page, "Bring it in").click();
  await page.goto("./");
  await step(page, "Yesterday's flower stays, and nothing counts as finished today", async () => {
    const now = await saved(page);
    expect(now.garden).toEqual({ [DAY - 1]: 2 });
    expect(now.finished.urls).toEqual([]);
    expect(now.flowers).toBeUndefined();
  });
});
