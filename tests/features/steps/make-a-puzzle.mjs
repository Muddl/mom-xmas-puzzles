import { Then, expect } from "./setup.mjs";
import { LETTER, letterTo, step, follow } from "../../helpers.mjs";
import { done, sheet, button, at, tile, settled, findWord } from "./tools.mjs";

// Finds every word that's left in a word search, by tapping its first and last letters.
async function findAll(page) {
  const letters = await page.locator("#letters button").allTextContents();
  for (const word of await page.locator("#words li:not(.got)").allTextContents()) {
    const cells = findWord(letters, word)[0];
    for (const cell of [cells[0], cells.at(-1)]) await page.locator(`#letters [data-cell="${cell}"]`).click();
  }
}

Then("the name on this device is already filled in", async ({ page, kept }) => {
  await follow(page, page.getByRole("link", { name: "Make a puzzle" }));
  kept.word = (n) => page.getByLabel(`Word ${n}`, { exact: true });
  kept.send = page.getByRole("button", { name: "Send it to someone" });
  kept.wrong = page.locator("#wrong");
  await expect(page.getByLabel("From")).toHaveValue("Amy");
});

Then("it says what's missing", async ({ kept }) => {
  await kept.send.click();
  await expect(kept.wrong).toHaveText("Put in at least 4 words.");
  await expect(kept.word(1)).toBeFocused();
});

Then("it says which word won't work, and why", async ({ page, kept }) => {
  await kept.word(1).fill("home");
  await kept.word(3).fill("table");
  await kept.word(4).fill("chair");
  for (const [bad, why] of [["grandmother", "too long"], ["ox", "too short"], ["route 66", "Only the letters A to Z"], ["Home", "there twice"], ["homes", "inside"], ["damn", "keep it friendly"], ["emoh", "inside"]]) {
    await kept.word(2).fill(bad);
    await kept.send.click();
    await expect(kept.wrong).toContainText(why);
    await expect(kept.word(2)).toBeFocused();
    await expect(kept.word(2)).toHaveAttribute("aria-invalid", "true");
  }
  expect(await page.evaluate(() => window.shared)).toBeUndefined();
});

Then("the Return key goes on to the next word", async ({ page, kept }) => {
  // Words with others inside them, the same both ways, with an accent, and with a space.
  kept.words = ["Mom", "Noël", "grape", "cookies", "ice pop", "sunshine", "quilt", "Hannah"];
  kept.note = "Merry Christmas!\nThere’s pie 🥧 & coffee.";
  await kept.word(2).fill("");
  await kept.word(1).fill(kept.words[0]);
  await page.keyboard.press("Enter");
  await expect(kept.word(2)).toBeFocused();
  for (const [i, w] of kept.words.entries()) await kept.word(i + 1).fill(w);
  await page.getByLabel("Your note").fill(kept.note);
});

Then("nothing they typed is lost", async ({ page, kept }) => {
  await expect(kept.word(8)).toHaveValue("Hannah");
  await expect(page.getByLabel("Your note")).toHaveValue(kept.note);
});

Then("the puzzle is sent as a link with everything inside", async ({ page, kept }) => {
  await kept.send.click();
  kept.shared = await page.evaluate(() => window.shared);
  expect(kept.shared.text).toBe("I made a puzzle. Find the words, and there’s a note inside.");
  expect(kept.shared.url).toMatch(/\/letter\.html#[\w-]+Z$/);
});

Then("it arrives in an envelope, with no welcome in the way", async ({ $testInfo, browser, kept }) => {
  ({ defaultBrowserType: kept.defaultBrowserType, ...kept.device } = $testInfo.project.use);
  kept.theirs = await (await browser.newContext({ ...kept.device, serviceWorkers: "block" })).newPage(); // someone who has never been here
  await kept.theirs.goto(kept.shared.url);
  await expect(kept.theirs.getByRole("heading", { level: 1 })).toHaveText("A puzzle from Amy");
  await expect(kept.theirs.locator("#day")).toHaveText("8 words to find, and a note inside. It came in a link someone sent.");
  await expect(kept.theirs.getByRole("dialog")).toBeHidden();
  await expect(kept.theirs.locator("#write")).toBeHidden();
});

Then("opening it shows the grid, with every word in it just once", async ({ kept }) => {
  await kept.theirs.getByRole("button", { name: "Open it" }).click();
  await expect(kept.theirs.locator("#letters button")).toHaveCount(64);
  const letters = await kept.theirs.locator("#letters button").allTextContents(), all = ["MOM", "NOEL", "GRAPE", "COOKIES", "ICEPOP", "SUNSHINE", "QUILT", "HANNAH"];
  expect((await kept.theirs.locator("#words li").allTextContents()).sort()).toEqual([...all].sort());
  for (const w of all) expect(findWord(letters, w), w).toHaveLength(w === [...w].reverse().join("") ? 2 : 1);
});

Then("a hint helps, and the puzzle keeps its place", async ({ kept }) => {
  await button(kept.theirs, "Hint").click();
  await expect(kept.theirs.locator("#letters .nudge")).toHaveCount(1);
  const letters = await kept.theirs.locator("#letters button").allTextContents(), cells = findWord(letters, "QUILT")[0];
  for (const cell of [cells[0], cells.at(-1)]) await kept.theirs.locator(`#letters [data-cell="${cell}"]`).click();
  await kept.theirs.reload();
  await expect(kept.theirs.locator("#words .got")).toHaveText(["QUILT"]);
});

Then("the note comes out at the end, just as it was written", async ({ kept }) => {
  await expect(kept.theirs.locator(".words-inside")).toHaveCount(0);
  await settled(kept.theirs);
  await findAll(kept.theirs);
  expect(await kept.theirs.locator(".words-inside").textContent()).toBe(kept.note);
  await expect(kept.theirs.locator(".who")).toHaveText("Amy");
});

Then("it grows a flower, and leaves the word search of the day alone", async ({ kept }) => {
  expect(await kept.theirs.evaluate(() => [JSON.parse(localStorage.getItem("finished")).urls, localStorage.getItem("wordSearch")])).toEqual([["letter.html"], null]);
});

Then("they can make one too, starting empty", async ({ kept }) => {
  await kept.theirs.getByRole("link", { name: "Make one of your own" }).click();
  await expect(kept.theirs.getByLabel("Word 1", { exact: true })).toHaveValue("");
  await kept.theirs.context().close();
});

Then("the computer can copy but not share", async ({ page }) => {
  await page.addInitScript(() => {
    delete Navigator.prototype.share;
    Object.defineProperty(navigator, "clipboard", { value: { writeText: (t) => { window.copied = t; return Promise.resolve(); } } });
  });
});

Then("the link is copied instead", async ({ page }) => {
  for (const [i, w] of ["tea", "cake", "plate", "spoon"].entries()) await page.getByLabel(`Word ${i + 1}`, { exact: true }).fill(w);
  await page.locator("#send").click();
  await expect(page.locator("#send")).toHaveText("Copied. Paste it in a message");
  expect(await page.evaluate(() => window.copied)).toMatch(/note inside\.\nhttps?:.*#[\w-]+Z$/);
});

Then("trying the puzzle opens it as the other person will see it, and coming back keeps the words", async ({ page }) => {
  await button(page, "Try it first").click();
  await expect(page.locator("#day")).toContainText("This is how it will look.");
  await expect(page.locator("#day")).not.toContainText("someone sent");
  await expect(button(page, "Open it")).toBeVisible();
  await follow(page, page.getByRole("link", { name: "Change it or send it" }));
  await expect(page.getByLabel("Word 1", { exact: true })).toHaveValue("tea");
});

Then("playing it to the end goes back to sending it as well", async ({ page }) => {
  await button(page, "Try it first").click();
  await expect(page.locator("#day")).toContainText("This is how it will look.");
  await button(page, "Open it").click();
  await expect(page.locator("#words li")).toHaveCount(4);
  await settled(page);
  await findAll(page);
  await follow(page, page.getByRole("link", { name: "Back to send it" }));
  await expect(page.getByLabel("Word 1", { exact: true })).toHaveValue("tea");
});

Then("on someone else's phone the same link says it was sent", async ({ page }) => {
  await page.goto(letterTo(["TEA", "CAKE", "PLATE", "SPOON"], "Hello.", "Sam"));
  await expect(page.locator("#day")).toContainText("It came in a link someone sent.");
});

Then("however long the note is, the link has no long stretch that Messages would cut", async ({ page, kept }) => {
  await page.addInitScript(() => { Navigator.prototype.share = (what) => { window.shared = what; return Promise.resolve(); }; });
  kept.longest = () => page.evaluate(() => Math.max(...window.shared.url.split("#")[1].split("-").map((part) => part.length)));
  for (const [name, note] of [["short", "Hi"], ["long", "I love you, and I’m so glad you’re here. ".repeat(8).slice(0, 300).trim()], ["plain", "Merry Christmas and see you at noon with pie. ".repeat(7).slice(0, 300).trim()]]) {
    await page.goto("letter.html");
    for (const [i, w] of ["tea", "cake", "plate", "spoon"].entries()) await page.getByLabel(`Word ${i + 1}`, { exact: true }).fill(w);
    await page.locator("#note").fill(note);
    await page.locator("#send").click();
    await step(page, `A ${name} note has no stretch that an iPhone's Messages would cut`, async () => expect(await kept.longest()).toBeLessThan(260));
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
});

Then("long links sent before this still open", async ({ page }) => {
  await page.goto("./");
  await page.goto(letterTo(["TEA", "CAKE", "PLATE", "SPOON"], "Merry Christmas and see you at noon with pie. ".repeat(6).trim(), "Sam"));
  await expect(page.locator("#day")).toContainText("It came in a link someone sent.");
});

Then("every damaged link says kindly that it got cut off", async ({ page, kept }) => {
  kept.pack = (what) => "letter.html#" + Buffer.from(JSON.stringify(what)).toString("base64url") + "Z";
  kept.bad = { "cut short": LETTER.slice(0, -9), "not one of ours": "letter.html#hello", "too few words": letterTo(["ONE"]), "words that aren't words": letterTo(["<b>", "TWO", "THREE", "FOUR"]), "enormous": letterTo(["TEA", "CAKE", "PLATE", "SPOON"], "long ".repeat(2000)), "something else inside": kept.pack({ a: 1 }), "no note": kept.pack([1, "Sam", null, ["TEA", "CAKE", "PLATE", "SPOON"]]) };
  for (const [name, address] of Object.entries(kept.bad)) await step(page, name, async () => {
    await page.goto("about:blank");
    await page.goto(address);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This link got cut short");
    await expect(page.locator("#closed")).toBeHidden();
  });
});

Then("a note is only ever words, whatever is in it", async ({ page }) => {
  await page.goto("about:blank");
  await page.goto(letterTo(["TEA", "CAKE", "PLATE", "SPOON"], "<img src=x onerror=alert(1)>", "<b>Sam</b>"));
  await button(page, "Open it").click();
  await expect(page.locator("#letters button")).toHaveCount(64);
  await settled(page);
  await findAll(page);
  await expect(page.locator(".words-inside")).toHaveText("<img src=x onerror=alert(1)>");
  await expect(page.locator("#done img, #done b, h1 b, h1 img")).toHaveCount(0);
});

Then("an old word search left from before an update says to try again", async ({ page }) => {
  await page.route("**/word-search.js", (route) => route.fulfill({ contentType: "text/javascript", body: "" }));
  await page.goto("about:blank");
  await page.goto(LETTER);
  await button(page, "Open it").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This didn’t load all the way");
});

Then("they open a link sent some time ago", async ({ page }) => {
  await page.goto("letter.html#WzEsIlNhbSIsIldlbGwgZG9uZSwgYWxsIG9mIHlvdS4iLFsiTU9NIiwiR1JBUEUiLCJTVU5TSElORSIsIlFVSUxUIiwiQ09PS0lFUyIsIk5PRUwiXV0Z");
});

Then("the grid is the same, letter for letter", async ({ page }) => {
  await expect(page.locator("#letters button")).toHaveCount(64);
  await expect((await page.locator("#letters button").allTextContents()).join("")).toBe("MSCUSCECREIKIPOKPIUQNTINUKQUILTGEOEOMEARAOLEONIASCOMMSMPSUNSHINE");
});

Then("ordinary words fit together quickly, and hard ones never leave it stuck", async ({ page }) => {
  await page.waitForFunction(() => window.letter && window.letter.build);
  const took = await page.evaluate(() => {
    const sets = ["MOM DAD SIS BRO", "HANNAH ANNA OTTO BOB EVE NOON LEVEL CIVIC", "SUNSHINE COOKIES GARDEN PUZZLE COFFEE QUILT HUGS HOME", "KNITTING BIRTHDAY SANDWICH TREASURE LAUGHTER FOOTBALL PANCAKES FESTIVAL"];
    return sets.map((s, i) => { const from = performance.now(), made = window.letter.build(i * 97, s.split(" ")); return [!!made, performance.now() - from]; });
  });
  expect(took.slice(0, 3).map((t) => t[0])).toEqual([true, true, true]);
  for (const [, ms] of took) expect(ms).toBeLessThan(3000);
});

Then("there is no pick", async ({ page, kept }) => {
  kept.show = (picks) => page.route("**/pick.js", (route) => route.fulfill({ contentType: "text/javascript", body: "window.PICKS = " + JSON.stringify(picks) }));
  kept.pick = page.locator("#pick");
  kept.link = "https://puzzles.wkaiser.com/" + LETTER;
  await kept.show([]);
});

Then("the home page leaves the pick out", async ({ kept }) => {
  await expect(kept.pick).toBeHidden();
});

Then("there are picks for different days, and some with mistakes in them", async ({ page, kept }) => {
  await page.unroute("**/pick.js");
  await kept.show([{ from: "2027-01-01", link: kept.link }, { from: "2027-01-05", days: 2, link: kept.link.replace("#", "?x#"), by: "Aunt Jo" }, { from: "oops", link: kept.link }, { from: "2027-01-04", link: "javascript:alert(1)" }, null]);
});

Then("a pick shows from its first day", async ({ kept }) => {
  await expect(kept.pick).toContainText("Wade’s pick");
  await expect(kept.pick).toContainText("A word search with a note inside");
});

Then("a newer pick takes its place, and goes away after its days", async ({ page, kept }) => {
  await at(page, "2027-01-06T23:00:00-05:00");
  await page.goto("./");
  await expect(kept.pick).toContainText("Aunt Jo’s pick");
  await at(page, "2027-01-07T08:00:00-05:00");
  await page.goto("./");
  await expect(kept.pick).toContainText("Wade’s pick"); // the week-long one still has a day to go
  await at(page, "2027-01-08T08:00:00-05:00");
  await page.goto("./");
  await expect(kept.pick).toBeHidden();
});

Then("the pick opens here, and the home page knows when it's finished", async ({ page, kept }) => {
  await at(page, "2027-01-04T08:00:00-05:00");
  await page.goto("./");
  await follow(page, kept.pick.getByRole("link"));
  await expect(page.locator("h1")).toHaveText("Wade’s pick");
  await expect(page.locator("#day")).not.toContainText("link");
  await button(page, "Open it").click();
  await expect(page.locator("#letters button")).toHaveCount(64);
  await settled(page);
  await findAll(page);
  await expect(page.locator(".words-inside")).toBeVisible();
  await follow(page, page.getByRole("link", { name: "More puzzles" }));
  await expect(kept.pick).toContainText("You finished it");
});

Then("nobody can pass off a link of their own as a pick", async ({ page }) => {
  for (const from of ["Wade", "Wade’s pick", "Wade's Picks"]) {
    await page.goto("about:blank");
    await page.goto(letterTo(["TEA", "CAKE", "PLATE", "SPOON"], "Hello", from));
    await expect(page.locator("#day")).toContainText("It came in a link someone sent.");
    await expect(page.locator("h1")).not.toContainText(/pick/i);
  }
});

Then("nobody can open one early as a pick", async ({ page }) => {
  await at(page, "2026-12-30T08:00:00-05:00");
  await page.goto("about:blank");
  await page.goto(LETTER);
  await expect(page.locator("h1")).toHaveText("A puzzle from Sam");
});

Then("a pick can be a game from the list instead", async ({ page, kept }) => {
  await page.unroute("**/pick.js");
  await kept.show([{ from: "2026-12-25", days: 1, game: "Krillion Christmas" }, { from: "2026-12-25", days: 1, game: "No such game" }]);
  await at(page, "2026-12-25T08:00:00-05:00");
  await page.goto("./");
  await expect(kept.pick).toContainText("Krillion Christmas");
  await expect(kept.pick).toContainText("Wade’s pick");
  expect((await kept.pick.boundingBox()).y).toBeLessThan((await page.locator("#today").boundingBox()).y);
});

Then("that game opens on what to know first, then the website", async ({ page, kept }) => {
  await kept.pick.getByRole("button").click();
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

Then("saying it's finished shows on the home page, and a flower grows", async ({ page, kept }) => {
  await sheet(page).getByRole("button", { name: "I finished it" }).click();
  await done(page);
  await expect(kept.pick).toContainText("Finished");
  await expect(page.locator("#garden svg")).toHaveCount(2); // one more than the made puzzle grew
});

Then("the day after, that game is gone from the top but still in its menu", async ({ page, kept }) => {
  await at(page, "2026-12-26T08:00:00-05:00");
  await page.goto("./");
  await expect(kept.pick).toBeHidden();
  await tile(page, "Other websites").click();
  await expect(sheet(page).getByRole("link", { name: "Play Krillion Christmas" })).toBeVisible();
});

Then("every pick in the real list can be opened", async ({ request, page }) => {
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

Then("the page for sending a puzzle never mentions picks", async ({ page, kept }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: (t) => { window.copied = t; return Promise.resolve(); } } }));
  kept.old = { from: "2026-12-20", days: 7, link: "https://puzzles.wkaiser.com/" + LETTER };
  kept.later = { ...kept.old, from: "2027-01-20" };
  kept.file = "window.PICKS = " + JSON.stringify([kept.old, kept.later]);
  await page.route("**/pick.js", (route) => route.fulfill({ contentType: "text/javascript", body: kept.file }));
  await page.goto("letter.html");
  await expect(page.getByLabel("First day")).toBeHidden();
});

Then("the page for making a pick asks for a sensible number of days", async ({ page }) => {
  await page.goto("letter.html?pick");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Make a pick");
  for (const [i, w] of ["tea", "cake", "plate", "spoon"].entries()) await page.getByLabel(`Word ${i + 1}`, { exact: true }).fill(w);
  await expect(page.getByLabel("First day")).toHaveValue("2027-01-04");
  await page.getByLabel("How many days").fill("0");
  await button(page, "Copy it for GitHub").click();
  await expect(page.locator("#wrong")).toHaveText("It can stay for 1 to 60 days.");
  await page.getByLabel("How many days").fill("1");
});

Then("it copies the whole file, and says what to do with it", async ({ page, kept }) => {
  await button(page, "Copy it for GitHub").click();
  await expect(page.getByRole("link", { name: "Open it on GitHub" })).toHaveAttribute("href", "https://github.com/Muddl/puzzle-nook/edit/main/pick.js");
  kept.file = await page.evaluate(() => window.copied);
  const window = {};
  new Function("window", kept.file)(window);
  expect(window.PICKS.map((p) => p.from)).toEqual(["2027-01-20", "2027-01-04"]); // the old one is gone, and the one still to come is kept
});

Then("once that's pasted in, the pick is on the home page that day only", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator("#pick")).toContainText("Wade’s pick");
  await at(page, "2027-01-05T08:00:00-05:00");
  await page.goto("./");
  await expect(page.locator("#pick")).toBeHidden();
});
