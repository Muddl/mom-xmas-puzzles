// What each line of the scenarios does. The tests here only read like people talking; underneath they're the same Playwright as the rest.
import { devices, mergeTests } from "@playwright/test";
import { test as bdd, createBdd } from "playwright-bdd";
import { test as ours, expect, step, serveFolder } from "../helpers.mjs";

const APPLE = "AppleWebKit/605.1.15 (KHTML, like Gecko)", IPHONE = `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${APPLE}`;
const MAC = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${APPLE} Version/18.6 Safari/605.1.15`;
const ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko)";
const phone = { viewport: { width: 390, height: 760 }, hasTouch: true }, tablet = { viewport: { width: 800, height: 1280 }, hasTouch: true };
const pretend = (values) => { for (const [name, value] of Object.entries(values)) Object.defineProperty(navigator, name, { get: () => value }); };

// How each browser introduces itself. Only Safari, and Edge, give a version of iOS.
const DEVICES = {
  "an iPhone": { ...phone, browsers: {
    "Safari 18": `${IPHONE} Version/18.6 Mobile/15E148 Safari/604.1`, "Safari 26": `${IPHONE} Version/26.4 Mobile/15E148 Safari/604.1`,
    Firefox: `${IPHONE} FxiOS/152.0 Mobile/15E148 Safari/604.1`, Chrome: `${IPHONE} CriOS/143.0.0.0 Mobile/15E148 Safari/604.1`,
    Edge: `${IPHONE} Version/18.0 EdgiOS/143.0.0.0 Mobile/15E148 Safari/604.1` } },
  "an iPad": { ...tablet, is: { platform: "MacIntel", maxTouchPoints: 5 }, browsers: { "Safari 18": MAC } }, // an iPad calls itself a Mac
  "a Mac": { viewport: { width: 1280, height: 800 }, is: { platform: "MacIntel", maxTouchPoints: 0 }, browsers: { "Safari 18": MAC } },
  "an Android phone": { ...phone, browsers: {
    Chrome: `${ANDROID} Chrome/143.0.0.0 Mobile Safari/537.36`, Samsung: `${ANDROID} SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36`,
    Firefox: "Mozilla/5.0 (Android 15; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0" } },
  "an Android tablet": { ...tablet, browsers: { Chrome: `${ANDROID} Chrome/143.0.0.0 Safari/537.36` } },
};

export const test = mergeTests(ours, bdd).extend({
  // The person in the scenario. open() gives them a device, and moving to another keeps what was saved.
  person: async ({ browser, baseURL }, use) => {
    const { defaultBrowserType, ...iPhone } = devices["iPhone 15"];
    const usual = { ...iPhone, baseURL, timezoneId: "America/New_York", serviceWorkers: "block" }, person = { baseURL };
    person.open = async (device, prepare, values) => {
      await person.context?.close();
      person.context = await browser.newContext({ ...usual, ...device, ...(process.env.EVIDENCE && { recordVideo: { dir: "test-results/situations", size: usual.viewport } }) });
      if (prepare) await person.context.addInitScript(prepare, values);
      person.page = await person.context.newPage();
    };
    await use(person);
    await person.context?.close();
    await person.server?.stop();
  },
});
const { Given, When, Then, AfterStep } = createBdd(test);
if (process.env.EVIDENCE) AfterStep(({ person, $step }) => person.page && step(person.page, $step.title, () => { if ($step.error) throw $step.error; })); // captions, when recording, with a tick only on what worked

// ---- The Home Screen ----
async function arrive(person, name, browser, more) {
  const { browsers, is, ...device } = DEVICES[name];
  await person.open({ ...device, userAgent: browsers[browser] }, pretend, { ...is, ...more });
  await person.page.goto("./");
}
const heading = (person, name) => person.page.getByRole("dialog").getByRole("heading", { name });

Given(/^someone new opens Puzzle Nook in (.+?) on (.+)$/, ({ person }, browser, device) => arrive(person, device, browser));
Given(/^someone new opens Puzzle Nook from the Home Screen of (.+)$/, ({ person }, device) => // iPhones and Android each say so in their own way
  arrive(person, device, Object.keys(DEVICES[device].browsers)[0], { standalone: true }));
Then("the steps for the Home Screen appear, starting with {string}", async ({ person }, first) => {
  await expect(heading(person, "Add to your Home Screen")).toBeVisible();
  await expect(person.page.getByRole("dialog").getByRole("listitem").first()).toHaveText(first);
});
Then("the welcome appears instead", ({ person }) => expect(heading(person, "Welcome")).toBeVisible());

When("an iPhone looks for the icon by itself", async ({ person, request }) => {
  for (const name of ["apple-touch-icon-precomposed.png", "apple-touch-icon.png"]) {
    const answer = await request.get(new URL("/" + name, person.baseURL).href);
    if (answer.ok()) person.icon = await answer.body();
  }
});
Then("it finds a square picture at least {int} wide", ({ person }, size) => {
  expect(person.icon, "a picture was found").toBeTruthy();
  const wide = person.icon.readUInt32BE(16), tall = person.icon.readUInt32BE(20);
  expect(wide).toBe(tall);
  expect(wide).toBeGreaterThanOrEqual(size);
});

// ---- Saved games ----
const DAY = new Date("2026-12-26T15:00:00-05:00"); // noon in California, so the same day there
const settledIn = () => { for (const [key, value] of [["installShown", "true"], ["welcomed", "true"]]) localStorage.setItem(key, value); };
const GAMES = {
  crossword: {
    address: "crossword.html",
    play: (page) => page.getByRole("button", { name: "Give me a hint" }).click(), // fills in a letter
    looks: (page) => page.locator("#grid button").allTextContents(),
  },
  jigsaw: {
    address: "jigsaw.html",
    play: (page) => page.getByRole("button", { name: "Place one for me" }).click(),
    looks: (page) => page.locator(".piece").evaluateAll((all) => all.map((b) => b.className)),
  },
};
async function sit(person, game, page = person.page, address = "./") {
  await page.clock.setFixedTime(DAY);
  await page.goto(address + GAMES[game].address);
  await expect(page.locator("#grid button, .piece").first()).toBeVisible();
}
const play = async (page, game, turns) => { for (let n = 0; n < turns; n++) await GAMES[game].play(page); };

Given("someone is halfway through the {word}", async ({ person }, game) => {
  person.server = await serveFolder(); // one of their own, so its signal can go
  await person.open({ serviceWorkers: "allow", baseURL: person.server.address }, settledIn);
  await person.page.goto("./"); // the home page saves a copy of everything, for when there's no signal
  await sit(person, game);
  const before = await GAMES[game].looks(person.page);
  await play(person.page, game, 5);
  await expect.poll(() => GAMES[game].looks(person.page)).not.toEqual(before);
  await person.page.waitForTimeout(800); // the last piece slides into place
  Object.assign(person, { game, left: await GAMES[game].looks(person.page) });
});
When("they close it and open it again", async ({ person }) => {
  await person.page.close();
  person.page = await person.context.newPage();
  await sit(person, person.game);
});
When("the signal goes", async ({ person }) => {
  await person.page.evaluate(() => navigator.serviceWorker.ready);
  await person.server.stop();
  person.server = null;
  await sit(person, person.game);
});
When("they fly to California", async ({ person }) => {
  const storageState = await person.context.storageState();
  await person.open({ storageState, timezoneId: "America/Los_Angeles", baseURL: person.server.address }, settledIn);
  await sit(person, person.game);
});
When("they switch to dark colors", async ({ person }) => {
  await person.page.goto("./");
  await person.page.locator("#options").click();
  await person.page.getByRole("dialog").getByRole("radio", { name: "Dark" }).check();
  await sit(person, person.game);
  await expect(person.page.locator("html")).toHaveClass(/\bdark\b/);
});
When("they turn the phone sideways", ({ person }) => person.page.setViewportSize({ width: 734, height: 343 }));
Then("the {word} is just as they left it", async ({ person }, game) => {
  await expect.poll(() => GAMES[game].looks(person.page)).toEqual(person.left);
});

Given("someone has the crossword open twice", async ({ person }) => {
  await person.open({}, settledIn);
  person.other = await person.context.newPage();
  for (const page of [person.page, person.other]) await sit(person, "crossword", page);
});
Given("they get further in one copy", async ({ person }) => {
  await play(person.page, "crossword", 5);
  person.left = await GAMES.crossword.looks(person.page);
});
When("they carry on in the other copy", async ({ person }) => {
  await person.other.bringToFront();
  await play(person.other, "crossword", 1);
});
Then("nothing from the first copy is lost", async ({ person }) => {
  await sit(person, "crossword");
  const now = await GAMES.crossword.looks(person.page);
  person.left.forEach((letter, i) => { if (/[A-Z]/.test(letter)) expect(now[i]).toBe(letter); });
});
