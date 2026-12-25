// What every scenario starts from: the kind of device, by its @tag, and the lines that many scenarios share.
import { devices, mergeTests } from "@playwright/test";
import { test as bdd, createBdd } from "playwright-bdd";
import { test as ours, expect, caption } from "../../helpers.mjs";

// The addresses of the pages, by the names the scenarios use.
export const GAMES = {
  "the home page": "./", "the word search": "word-search.html", "the jigsaw": "jigsaw.html",
  Solitaire: "cards.html?game=solitaire", FreeCell: "cards.html?game=freecell", "Tri Peaks": "cards.html?game=peaks",
  Scorpion: "cards.html?game=scorpion", "Solitaire turning three": "cards.html?game=solitaire&turn=3",
  "Hidden Pictures": "hidden-pictures.html", "Flower Beds": "flower-beds.html", "Matching Tiles": "tiles.html", "Little Crossword": "crossword.html",
  "Word Quilt": "quilt.html", "Word Wreath": "wreath.html", "Secret Saying": "saying.html", "Cozy Mystery": "mystery.html",
  Sudoku: "sudoku.html", "Sudoku on Medium": "sudoku.html?level=medium", "Sudoku on Harder": "sudoku.html?level=hard",
  "Hide and Seek": "seek.html", "Picture Pairs": "pairs.html", Untangle: "untangle.html", "Calendar Blocks": "calendar.html", "Pin the Place": "places.html",
  Trivia: "trivia.html", "Christmas Trivia": "trivia.html?set=christmas", "Trim the Tree": "decorate.html", "Build a Snowman": "decorate.html", "the gingerbread house": "decorate.html?scene=house",
  "Make a puzzle": "letter.html", "the page of pieces": "pieces.html",
  "the Petal Shop": "shop.html", "Moving to another device": "move.html",
};

// Tags that say what kind of device a scenario is on. @tablet and @android say which of the projects in the Playwright config run it.
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0)";
const DEVICES = {
  "@first-visit": { firstVisit: true },
  "@computer": { viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1, userAgent: WINDOWS },
  "@windows": { userAgent: WINDOWS },
  "@android-tablet": { viewport: { width: 800, height: 1280 }, deviceScaleFactor: 1, userAgent: "Mozilla/5.0 (Linux; Android 15; SM-X210) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36" },
  "@sharp-android-tablet": { deviceScaleFactor: 2, userAgent: "Mozilla/5.0 (Linux; Android 14; Tablet) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36" },
  "@one-to-one": { deviceScaleFactor: 1, isMobile: true },
  "@can-go-offline": { serviceWorkers: "allow" },
};
const from = (tags, name, usual) => tags.map((tag) => DEVICES[tag]).reduce((value, device) => device && name in device ? device[name] : value, usual);

export const test = mergeTests(ours, bdd).extend({
  firstVisit: async ({ $tags, firstVisit }, use) => use(from($tags, "firstVisit", firstVisit)),
  viewport: async ({ $tags, viewport }, use) => use(from($tags, "viewport", viewport)),
  isMobile: async ({ $tags, isMobile }, use) => use(from($tags, "isMobile", isMobile)),
  hasTouch: async ({ $tags, hasTouch }, use) => use(from($tags, "hasTouch", hasTouch)),
  deviceScaleFactor: async ({ $tags, deviceScaleFactor }, use) => use(from($tags, "deviceScaleFactor", deviceScaleFactor)),
  userAgent: async ({ $tags, userAgent }, use) => use(from($tags, "userAgent", userAgent)),
  serviceWorkers: async ({ $tags, serviceWorkers }, use) => use(from($tags, "serviceWorkers", serviceWorkers)),
  // Someone whose device the scenario names. open() gives them one, and moving to another keeps what was saved.
  person: async ({ browser, baseURL }, use, info) => {
    const { defaultBrowserType, ...iPhone } = devices["iPhone 15"], recordVideo = { dir: info.outputPath("person"), size: iPhone.viewport };
    const usual = { ...iPhone, baseURL, timezoneId: "America/New_York", serviceWorkers: "block", ...(process.env.EVIDENCE && { recordVideo }) }, person = { baseURL };
    person.open = async (device, prepare, values) => {
      await person.context?.close();
      person.context = await browser.newContext({ ...usual, ...device });
      if (prepare) await person.context.addInitScript(prepare, values);
      person.page = await person.context.newPage();
    };
    await use(person);
    const video = person.page?.video();
    await person.context?.close();
    if (video) await info.attach("video", { path: await video.path(), contentType: "video/webm" });
    await person.server?.stop();
  },
  kept: async ({}, use) => use({}), // what one line of a scenario leaves for the next
});
export { expect };
export const { Given, When, Then, AfterStep } = createBdd(test);

// "10:30 AM" on "December 24, 2026", in New York, in winter time or summer time.
const inNewYork = (time, day) => ["EST", "EDT"].map((zone) => new Date(`${day} ${time.replace(/^(\d+) /, "$1:00 ")} ${zone}`))
  .find((date, i) => date.toLocaleString("en-US", { timeZone: "America/New_York", timeZoneName: "short" }).endsWith(["EST", "EDT"][i]));

Given(/^it is ([\d:]+ [AP]M) on (\w+ \d+, \d+)$/, ({ page }, time, day) => page.clock.setFixedTime(inNewYork(time, day)));
Given("the phone can share", ({ page }) => page.addInitScript(() => { navigator.share = (what) => { window.shared = what; return Promise.resolve(); }; }));
Given("the app is on the Home Screen", ({ page }) => page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true })));
Given("the phone asks for less motion", ({ page }) => page.emulateMedia({ reducedMotion: "reduce" }));
Given("the screen is {int} by {int}", ({ page }, width, height) => page.setViewportSize({ width, height }));
// With today's finished, every tap on "New" gives another one.
Given(/^(.+) is already finished for today$/, ({ page }, game) => page.addInitScript((address) => {
  const now = new Date();
  localStorage.setItem("finished", JSON.stringify({ day: Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000, urls: [address] }));
}, GAMES[game]));

When("they open the page again", ({ page }) => page.reload());
When(new RegExp(`^they open (${Object.keys(GAMES).join("|")})$`), ({ page }, name) => page.goto(GAMES[name]));
When("they open the {string} menu", ({ page }, menu) => page.locator(`[data-menu="${menu}"]`).click());
When(/^they open (.+) from the "(.+)" menu$/, async ({ page }, game, menu) => {
  await page.locator(`[data-menu="${menu}"]`).click();
  const link = page.getByRole("dialog").getByRole("link", { name: "Play " + game });
  const address = await link.evaluate((a) => a.href);
  await link.click();
  await page.waitForURL(address);
});
When("they tap {string}", ({ page }, name) => page.getByRole("button", { name, exact: true }).click());

// Captions, when recording, with a tick only on what worked. EVIDENCE=1 has to be there for bddgen too, or these scenarios have no person.
if (process.env.EVIDENCE) AfterStep(async ({ person, page: own, $step }) => {
  const page = person.page || own;
  if ($step.error || page.isClosed() || page.url() === "about:blank") return;
  await caption(page, "✓ " + $step.title).catch((error) => { if (!/context was destroyed/.test(error)) throw error; }); // the page moved on before its caption
});
