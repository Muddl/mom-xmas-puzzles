// Scenarios that name the device and the browser, or carry on in another one. person, in setup.mjs, is who holds it.
import { Given, When, Then, expect } from "./setup.mjs";
import { serveFolder } from "../../helpers.mjs";

const APPLE = "AppleWebKit/605.1.15 (KHTML, like Gecko)", IPHONE = `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${APPLE}`;
const MAC = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${APPLE} Version/18.6 Safari/605.1.15`;
const ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko)";
const phone = { viewport: { width: 390, height: 760 }, hasTouch: true }, tablet = { viewport: { width: 800, height: 1280 }, hasTouch: true };
const pretend = (values) => { for (const [name, value] of Object.entries(values)) Object.defineProperty(navigator, name, { get: () => value }); };

// How each browser introduces itself. Only Safari, and Edge, give a version of iOS.
const DEVICES = {
  "an iPhone": { ...phone, browsers: {
    "Safari 18": `${IPHONE} Version/18.6 Mobile/15E148 Safari/604.1`, "Safari 26": `${IPHONE} Version/26.4 Mobile/15E148 Safari/604.1`,
    "Safari 27": `${IPHONE} Version/27.0 Mobile/15E148 Safari/604.1`,
    Firefox: `${IPHONE.replace("18_7", "26_2")} FxiOS/152.0 Mobile/15E148 Safari/604.1`, Chrome: `${IPHONE.replace("18_7", "26_2")} CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1`,
    Edge: `${IPHONE} Version/18.0 EdgiOS/143.0.0.0 Mobile/15E148 Safari/604.1` } },
  "an iPad": { ...tablet, is: { platform: "MacIntel", maxTouchPoints: 5 }, browsers: { "Safari 18": MAC,
    Chrome: `Mozilla/5.0 (iPad; CPU OS 26_2 like Mac OS X) ${APPLE} CriOS/143.0.7499.92 Version/26.2 Safari/605.1.15` } }, // an iPad calls itself a Mac
  "a Mac": { viewport: { width: 1280, height: 800 }, is: { platform: "MacIntel", maxTouchPoints: 0 }, browsers: { "Safari 18": MAC } },
  "an Android phone": { ...phone, browsers: {
    Chrome: `${ANDROID} Chrome/143.0.0.0 Mobile Safari/537.36`, "Samsung's browser": `${ANDROID} SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36`,
    Firefox: "Mozilla/5.0 (Android 15; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0" } },
  "an Android tablet": { ...tablet, browsers: { Chrome: `${ANDROID} Chrome/143.0.0.0 Safari/537.36`, "Samsung's browser": `${ANDROID} SamsungBrowser/29.0 Chrome/136.0.0.0 Safari/537.36` } },
  // It then calls itself a computer running Linux, but it still has a touch screen.
  "a tablet asking for desktop sites": { ...tablet, browsers: { Chrome: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36" } },
};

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
  await expect(person.page.getByRole("dialog").getByRole("listitem").first()).toContainText(first);
});
const steps = (person) => person.page.getByRole("dialog").getByRole("listitem");
Then("the first step says Share is at the end of the web address", ({ person }) => expect(steps(person).first()).toHaveText("Tap the Share buttonIt’s at the end of the web address."));
Then("the next is Add to Home Screen, which can be under More", async ({ person }) => {
  await expect(steps(person).nth(1)).toContainText("Tap Add to Home Screen");
  await expect(steps(person).nth(1)).toContainText("tap More at the end of the bottom row");
  await expect(steps(person).last()).toContainText("Tap Add");
});
Then("the third step says the button may just say More", ({ person }) => expect(steps(person).nth(2)).toContainText("may just say More."));
const pointer = (person) => person.page.locator("#sheet .pointer");
Then(/^an arrow at the (top|bottom) says "(.+)"$/, async ({ person }, side, words) => {
  await expect(pointer(person)).toBeVisible();
  await expect(pointer(person)).toHaveText(words);
  await expect.poll(async () => { // once the sheet has slid up
    const it = await pointer(person).boundingBox(), sheet = await person.page.getByRole("dialog").boundingBox(), { height } = person.page.viewportSize();
    return side === "top" ? it.y === sheet.y && it.y < height * 0.1 : Math.round(it.y + it.height) === height;
  }).toBe(true);
});
Then("nothing points anywhere, since the button could be in either place", async ({ person }) => {
  await expect(heading(person, "Add to your Home Screen")).toBeVisible();
  await expect(pointer(person).filter({ visible: true })).toHaveCount(0);
});
When("they tap the picture beside the first step", ({ person }) => steps(person).first().locator("svg").click());
Then(/^it says these are just pictures, and the real button is (.+)$/, ({ person }, where) =>
  expect(person.page.getByRole("dialog").getByRole("status")).toHaveText(`These are just pictures. Start with the real button, ${where}.`));
Then("the first two steps are in the top half of the screen", async ({ person }) => {
  await expect.poll(async () => { const box = await steps(person).nth(1).boundingBox(); return (box.y + box.height) / person.page.viewportSize().height; }).toBeLessThan(0.5);
});
Then("every step and button fits without scrolling", ({ person }) =>
  expect.poll(() => person.page.locator("#sheet-body").evaluate((body) => body.scrollHeight - body.clientHeight)).toBeLessThanOrEqual(0));
When("they say they've added it", ({ person }) => person.page.getByRole("button", { name: "I’ve added it" }).click());
Then("it shows the icon to look for on the Home Screen", async ({ person }) => {
  await expect(heading(person, "All set")).toBeVisible();
  await expect(person.page.getByRole("dialog")).toContainText("Look for Puzzles on your Home Screen");
  await expect.poll(() => person.page.locator(".added img").evaluate((icon) => icon.naturalWidth)).toBe(180);
});
Then("the steps can be seen again", async ({ person }) => {
  await person.page.getByRole("button", { name: "Show the steps again" }).click();
  await expect(heading(person, "Add to your Home Screen")).toBeVisible();
  await expect(steps(person).last()).toContainText("Tap Add");
  await person.page.getByRole("button", { name: "I’ve added it" }).click();
});
Then("nobody is asked for a name in the browser, only in the app", async ({ person }) => {
  await person.page.getByRole("button", { name: "Done" }).click();
  await expect(person.page.getByRole("dialog")).toBeHidden();
  await person.page.waitForTimeout(1000);
  await expect(person.page.getByRole("dialog")).toBeHidden();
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
    play: (page) => page.getByRole("button", { name: "Hint" }).click(), // fills in a letter
    looks: (page) => page.locator("#grid button").allTextContents(),
  },
  jigsaw: {
    address: "jigsaw.html",
    play: (page) => page.getByRole("button", { name: "Place one for me" }).click(),
    looks: (page) => page.locator(".piece").evaluateAll((all) => all.map((b) => b.className)),
  },
};
async function sit(person, game, page = person.page, address = "./") {
  // Once for each device: every tab shares it, and WebKit can't set it while a new tab is still empty.
  if (person.timed !== person.context) await page.clock.setFixedTime(DAY);
  person.timed = person.context;
  await page.goto(address + GAMES[game].address);
  await expect(page.locator("#grid button, .piece").first()).toBeVisible();
}
const play = async (page, game, turns) => { for (let n = 0; n < turns; n++) await GAMES[game].play(page); };

Given("someone is halfway through the {word}", async ({ person }, game) => {
  person.server = await serveFolder(); // one of their own, so its signal can go
  await person.open({ serviceWorkers: "allow", baseURL: person.server.address }, settledIn);
  await person.page.goto("./"); // the home page saves a copy of everything, for when there's no signal
  await person.page.evaluate(() => navigator.serviceWorker.ready); // WebKit can give up on it if they leave in the same instant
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
Then(/^the (crossword|jigsaw) is just as they left it$/, async ({ person }, game) => {
  await expect.poll(() => GAMES[game].looks(person.page)).toEqual(person.left);
});
