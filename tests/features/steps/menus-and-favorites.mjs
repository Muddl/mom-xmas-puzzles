import { Then, expect } from "./setup.mjs";
import { step } from "../../helpers.mjs";
import { done, sheet, button, one, names, tile, outsideGame } from "./tools.mjs";

const heart = (area, name) => area.getByRole("button", { name: "Favorite " + name, exact: true });

Then("the button opens one of our own games, never another website", async ({ page, kept }) => {
  kept.surprise = button(page, "Surprise me");
  kept.here = () => page.evaluate(() => location.pathname.split("/").pop() + location.search);
  kept.ours = await page.evaluate(() => window.APP.puzzles.filter((p) => !p.christmas && !/^http/.test(p.url)).map((p) => p.url));
  kept.seen = [];
  await kept.surprise.click();
  await page.waitForURL((url) => !url.pathname.endsWith("/"));
  kept.seen.push(await kept.here());
  expect(kept.ours).toContain(kept.seen[0]);
});

Then("each time it's one that hasn't been opened today", async ({ page, kept }) => {
  for (let i = 0; i < 4; i++) {
    await page.goto("./");
    await kept.surprise.click();
    await page.waitForURL((url) => !url.pathname.endsWith("/"));
    kept.seen.push(await kept.here());
  }
  expect(new Set(kept.seen).size).toBe(5);
  for (const url of kept.seen) expect(kept.ours).toContain(url);
});

Then("with every one opened, it picks one that isn't finished", async ({ page, kept }) => {
  kept.mark = (urls, opened) => page.evaluate(([urls, opened]) => {
    const all = JSON.parse(localStorage.getItem("finished"));
    localStorage.setItem("finished", JSON.stringify({ ...all, urls, opened }));
  }, [urls, opened]);
  await page.goto("./");
  await kept.mark(kept.ours.filter((url) => url !== "trivia.html"), kept.ours);
  await page.goto("./");
  await kept.surprise.click();
  await page.waitForURL(/trivia\.html$/);
});

Then("with every one finished, it still opens one", async ({ page, kept }) => {
  await page.goto("./");
  await kept.mark(kept.ours, kept.ours);
  await page.goto("./");
  await kept.surprise.click();
  await page.waitForURL((url) => !url.pathname.endsWith("/"));
  expect(kept.ours).toContain(await kept.here());
});

Then("the button works again after going back", async ({ page, kept }) => {
  await page.goBack();
  await expect(kept.surprise).toBeEnabled();
});

Then("tapping a menu slides up its puzzles", async ({ page }) => {
  await tile(page, "Words").scrollIntoViewIfNeeded();
  await tile(page, "Words").click();
  await expect(sheet(page).getByRole("heading", { name: "Words" })).toBeVisible();
});

Then("“Done” puts it away", async ({ page }) => {
  await done(page);
  await expect(sheet(page)).toBeHidden();
});

Then("pulling the menu down puts it away", async ({ page }) => {
  await page.waitForTimeout(450); // let it finish sliding up
  const title = await sheet(page).getByRole("heading").first().boundingBox();
  await page.mouse.move(title.x + 20, title.y + 10);
  await page.mouse.down();
  await page.mouse.move(title.x + 20, title.y + 200, { steps: 10 });
  await page.mouse.up();
  await expect(sheet(page)).toBeHidden();
});

Then("tapping outside the menu puts it away", async ({ page }) => {
  await page.waitForTimeout(450);
  await page.mouse.click(195, 20);
  await expect(sheet(page)).toBeHidden();
});

Then("each of today's three opens the puzzle it names", async ({ page, kept }) => {
  kept.puzzles = await page.evaluate(() => window.APP.puzzles.filter((p) => p.christmas !== false)); // January 5 is still Christmas here
  for (const name of await names(page))
    await expect(one(page, name)).toHaveJSProperty("href", new URL(kept.puzzles.find((p) => p.name === name).url, page.url()).href);
});

Then("a puzzle on another website opens in a new tab", async ({ page, kept }) => {
  const game = kept.puzzles.find((p) => p.url.startsWith("http"));
  await tile(page, "Other websites").click();
  const play = sheet(page).getByRole("link", { name: "Play " + game.name, exact: true });
  // Open a stand-in page: a new tab can start loading before the test can intercept it.
  await play.evaluate((a) => { a.href = "about:blank"; });
  const newTab = page.waitForEvent("popup");
  await play.click();
  await (await newTab).close();
  await done(page);
});

Then("in every menu, each puzzle has a picture and the right link", async ({ page, kept }) => {
  const menuOf = (p) => p.url.startsWith("http") ? "Other websites" : p.group;
  for (const menu of new Set(kept.puzzles.map(menuOf))) {
    await step(page, `${menu}: every puzzle has a picture and the right link`, async () => {
      await tile(page, menu).click();
      await expect(sheet(page).locator(".puzzle")).toHaveCount(kept.puzzles.filter((p) => menuOf(p) === menu).length);
      for (const p of kept.puzzles.filter((p) => menuOf(p) === menu)) {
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

Then("some puzzles name a drawing that doesn't exist, and some use an emoji", async ({ page }) => {
  // A mistyped name, or a new puzzle that arrives before its drawing.
  await page.route("**/puzzles.js", async (route) => {
      const answer = await route.fetch();
      await route.fulfill({ response: answer, body: await answer.text() + '\nwindow.APP.puzzles.forEach(function (p, i) { p.picture = i % 2 ? "jigsww" : "🐢"; });' });
    });
});

Then("it shows a puzzle piece, never the name itself, and emoji still work", async ({ page }) => {
  const pictures = await sheet(page).locator(".picture").allTextContents();
  expect(new Set(pictures)).toEqual(new Set(["🧩", "🐢"]));
});

Then("tapping a heart saves the puzzle", async ({ page, kept }) => {
  ({ name: kept.name, group: kept.group, url: kept.url } = await page.evaluate(() => window.APP.puzzles.find((p) => p.url === "sudoku.html")));
  await expect(tile(page, "Your favorites"), "nothing to see before the first one").toBeHidden();
  await tile(page, kept.group).click();
  await heart(sheet(page), kept.name).click();
  await expect(heart(sheet(page), kept.name)).toHaveAttribute("aria-pressed", "true");
});

Then("the puzzle is waiting in favorites", async ({ page, kept }) => {
  const first = page.locator("#shelf section").first();
  await expect(first.getByRole("heading")).toHaveText("Your favorites");
  await expect(first.getByRole("link")).toHaveCount(1);
  await expect(first.getByRole("link", { name: kept.name })).toHaveAttribute("href", "./" + kept.url);
  await tile(page, "Your favorites").click();
  await expect(heart(sheet(page), kept.name)).toBeVisible();
});

Then("tapping the heart again removes it", async ({ page, kept }) => {
  await heart(sheet(page), kept.name).click();
  await done(page);
  await expect(tile(page, "Your favorites")).toBeHidden();
  await expect(tile(page, "Words"), "a keyboard or a screen reader carries on from the next row").toBeFocused();
});

Then("asking in plain words makes a text message to send", async ({ page, kept }) => {
  kept.ask = () => page.getByRole("button", { name: "Ask for a puzzle" }).click();
  kept.box = page.getByLabel("paste a link to a puzzle you found");
  // Catch the message link instead of leaving for the Messages app.
  await page.evaluate(() => document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="sms:"]');
    if (link) { e.preventDefault(); window.textMessage = link.href; }
  }, true));
  await kept.ask();
  await kept.box.fill("Something with birds & flowers");
  await page.getByRole("button", { name: /^Text it to/ }).click();
  expect(await page.evaluate(() => window.textMessage)).toBe(
    "sms:?&body=" + encodeURIComponent("Could you add this to my puzzles? Something with birds & flowers"));
});

Then("a link offers to add it, with a name filled in", async ({ page, kept }) => {
  await kept.box.fill("Try this one: https://www.birdpuzzles.example/daily.");
  await expect(page.getByLabel("What should we call it?")).toHaveValue("Birdpuzzles");
});

Then("the new puzzle goes straight into their favorites", async ({ page }) => {
  await page.getByLabel("What should we call it?").fill("Daily Birds");
  await page.getByRole("button", { name: "Add it to my favorites" }).click();
  await page.getByRole("button", { name: "See my favorites" }).click();
  await expect(sheet(page).getByRole("link", { name: "Play Daily Birds" })).toHaveAttribute("href", "https://www.birdpuzzles.example/daily");
});

Then("the new puzzle is still there", async ({ page }) => {
  await expect(page.locator("#shelf").getByRole("link", { name: "Daily Birds on another website" })).toBeVisible();
  await tile(page, "Your favorites").click();
  await expect(sheet(page).getByText("Daily Birds")).toBeVisible();
});

Then("a puzzle the app already has isn't added twice", async ({ page, kept }) => {
  await done(page);
  const game = await outsideGame(page);
  await kept.ask();
  await kept.box.fill(game.url);
  await page.getByRole("button", { name: "Add it to my favorites" }).click();
  await expect(sheet(page).getByText(`${game.name} is in your favorites now.`)).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("added")).length)).toBe(1);
});

Then("it's an iPhone, in Chrome", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "userAgent", { get: () => "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1" }));
});

Then("the text message is kept instead of sent", async ({ page }) => {
  await page.evaluate(() => document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="sms:"]');
    if (link) { e.preventDefault(); window.textMessage = decodeURIComponent(link.href); }
  }, true));
});

Then("the text says it's an iPhone in Chrome, and asks what happened", async ({ page, kept }) => {
  await sheet(page).getByRole("button", { name: "Something not working?" }).click();
  kept.words = await page.evaluate(() => window.textMessage);
  expect(kept.words).toMatch(/^sms:\?&body=Something isn’t working in my puzzles \(iPhone, Chrome\)\. What happened: $/);
});

Then("it's an Android tablet, in Chrome, that can share", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "userAgent", { get: () => "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36" });
    navigator.share = async (what) => { window.sent = what.text; };
  });
});

Then("the words say it's Android in Chrome, and go wherever they pick", async ({ page }) => {
  await sheet(page).getByRole("button", { name: "Something not working?" }).click();
  expect(await page.evaluate(() => window.sent)).toBe("Something isn’t working in my puzzles (Android, Chrome). What happened: ");
});

Then("the other websites are together, kind by kind, with a word about ads first", async ({ page }) => {
  await tile(page, "Other websites").click();
  await expect(sheet(page).locator(".sheet-body > *").first()).toContainText("may show ads");
  const [kinds, all] = await page.evaluate(() => {
    const away = window.APP.puzzles.filter((p) => /^http/.test(p.url) && p.christmas !== !document.documentElement.classList.contains("christmas"));
    return [[...new Set(window.APP.puzzles.map((p) => p.group))].filter((g) => away.some((p) => p.group === g)), away.length];
  });
  expect(await sheet(page).locator("h3").allTextContents()).toEqual(kinds);
  await expect(sheet(page).locator(".puzzle")).toHaveCount(all);
  await done(page);
});

Then("the page behind a menu stays where it was as favorites come and go", async ({ page }) => {
  const cards = tile(page, "Cards"), top = () => cards.evaluate((b) => b.getBoundingClientRect().top);
  await cards.scrollIntoViewIfNeeded();
  await cards.click();
  const before = await top(), hearts = await sheet(page).locator(".heart").all();
  for (const one of hearts) await one.click();
  await expect(page.locator("#shelf section").first().locator(".icon")).toHaveCount(hearts.length);
  await expect.poll(async () => Math.abs(await top() - before)).toBeLessThan(2);
  await done(page);
  await expect(cards).toBeFocused();
});

Then("favorites are in the order they were picked", async ({ page }) => {
  const names = () => page.locator("#shelf section").first().locator(".icon span:not(.picture):not(.elsewhere)").allTextContents();
  const cards = await names();
  await tile(page, "Words").click();
  await heart(sheet(page), "Word Quilt").click();
  await done(page);
  expect(await names()).toEqual([...cards, "Word Quilt"]);
});

Then("it's an Android tablet that knows them, and can share", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("installShown", "true");
    localStorage.setItem("welcomed", "true");
    navigator.share = (what) => { window.shared = what; return Promise.resolve(); };
  });
});

Then("it opens the tablet's own choice of apps, with the words filled in", async ({ page }) => {
  await page.locator("#ask").click();
  await sheet(page).getByRole("textbox").first().fill("More crosswords");
  await sheet(page).getByRole("button", { name: "Send it to Wade" }).click();
  expect(await page.evaluate(() => window.shared)).toEqual({ text: "Could you add this to my puzzles? More crosswords" });
});
