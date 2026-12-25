import { Then, expect } from "./setup.mjs";
import { step, follow } from "../../helpers.mjs";
import { button, one, at, anotherPicture, choosing, settled, slide, middle, usesFinger } from "./tools.mjs";

Then("the jigsaw is one of today's three on Christmas Day, with a Christmas picture", async ({ page, kept }) => {
  kept.pieces = page.locator(".piece");
  kept.home = page.locator(".piece.home");
  kept.guide = page.locator("#guide");
  await follow(page, one(page, "Jigsaw Puzzle"));
  await expect(kept.pieces).toHaveCount(24);
  await expect(kept.guide).toHaveAttribute("alt", /snow|Christmas/);
  await settled(page);
});

Then("a piece slid to its place stays there", async ({ page, kept }) => {
  // Where a piece belongs on the board, allowing for the piece floating above the finger.
  kept.target = async (n, sliding) => {
      const board = await page.locator("#board").boundingBox();
      const w = board.width / 6, h = board.height / 4;
      return { x: board.x + (n % 6 + .5) * w, y: board.y + (Math.floor(n / 6) + .5) * h + (sliding && usesFinger(page) ? h * .5 : 0) };
    };
  await slide(page, await middle(kept.pieces.nth(8)), await kept.target(8, true));
  await expect(kept.pieces.nth(8)).toHaveClass(/home/);
});

Then("in the wrong place it sits loose, and can be moved again", async ({ page, kept }) => {
  await slide(page, await middle(kept.pieces.nth(0)), await kept.target(16, true));
  await page.waitForTimeout(300);
  await expect(kept.pieces.nth(0)).not.toHaveClass(/home/);
  await slide(page, await middle(kept.pieces.nth(0)), await kept.target(0, true));
  await expect(kept.pieces.nth(0)).toHaveClass(/home/);
});

Then("tapping a piece and then its place works too", async ({ page, kept }) => {
  await kept.pieces.nth(15).click();
  const spot = await kept.target(15);
  await page.touchscreen.tap(spot.x, spot.y);
  await expect(kept.home).toHaveCount(3);
});

Then("“Place one for me” helps out", async ({ page, kept }) => {
  await button(page, "Place one for me").click();
  await expect(kept.home).toHaveCount(4);
});

Then("they can have another picture, and bigger pieces", async ({ page, kept }) => {
  const first = await kept.guide.getAttribute("src");
  await anotherPicture(page);
  await expect(kept.guide).not.toHaveAttribute("src", first);
  await expect(kept.home).toHaveCount(0);
  for (let now; (now = await kept.guide.getAttribute("src")) !== first;) { // round to the first one again
    await anotherPicture(page);
    await expect(kept.guide).not.toHaveAttribute("src", now);
  }
  await button(page, "Bigger pieces").click();
  await expect(kept.pieces).toHaveCount(12);
  await button(page, "Smaller pieces").click();
});

Then("the first picture is just as they left it", async ({ kept }) => {
  await expect(kept.home).toHaveCount(4);
});

Then("the first picture is still as they left it", async ({ kept }) => {
  await expect(kept.home).toHaveCount(4);
});

Then("finishing it shows the whole picture", async ({ page, kept }) => {
  await settled(page);
  for (let n = 0; n < 24; n++) {
    if (/home/.test(await kept.pieces.nth(n).getAttribute("class"))) continue;
    const from = await middle(kept.pieces.nth(n));
    await slide(page, from, await kept.target(n, true));
    await expect(kept.pieces.nth(n)).toHaveClass(/home/);
  }
  await expect(page.locator("#say strong")).toHaveText("You finished it! Merry Christmas, Amy.");
  await expect(kept.guide).toHaveCSS("opacity", "1");
});

Then("the Christmas pictures go away after the season", async ({ page, kept }) => {
  await expect(kept.guide).not.toHaveAttribute("alt", /snow|Christmas/);
  for (let i = 0; i < 7; i++) {
    const now = await kept.guide.getAttribute("src");
    await anotherPicture(page);
    await expect(kept.guide).not.toHaveAttribute("src", now);
    await expect(kept.guide).not.toHaveAttribute("alt", /snow|Christmas/);
  }
});

Then("the jigsaw is ready", async ({ page }) => {
  await expect(page.locator(".piece")).toHaveCount(24);
});

Then("every picture can be seen before choosing, with today's first", async ({ page, kept }) => {
  kept.pictures = page.locator(".pictures button");
  kept.home = page.locator(".piece.home");
  await choosing(page).click();
  await expect(page.getByRole("heading", { name: "Choose a picture" })).toBeVisible();
  await expect(kept.pictures).toHaveCount(26);
  await expect(kept.pictures.first()).toHaveAccessibleName("Santa flying over a snowy village, today’s, started");
  await expect.poll(() => kept.pictures.locator("img").evaluateAll((all) => all.every((i) => i.naturalWidth > 0))).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

Then("“Done” changes nothing", async ({ page, kept }) => {
  await button(page, "Done").click();
  await expect(kept.pictures.first()).toBeHidden();
  await expect(kept.home).toHaveCount(1);
});

Then("choosing the same picture changes nothing either", async ({ page, kept }) => {
  await choosing(page).click();
  await kept.pictures.first().click();
  await expect(kept.pictures.first()).toBeHidden();
  await expect(kept.home).toHaveCount(1);
});

Then("choosing another puts it on the table", async ({ page, kept }) => {
  await choosing(page).click();
  await page.getByRole("button", { name: "A gingerbread house for Christmas" }).click();
  await expect(page.locator("#guide")).toHaveAttribute("src", /gingerbread/);
  await expect(kept.home).toHaveCount(0);
});

Then("the first picture is still there, partly done", async ({ page, kept }) => {
  await choosing(page).click();
  await kept.pictures.first().click();
  await expect(kept.home).toHaveCount(1);
});

Then("until the new picture comes, nothing on the table can be moved", async ({ page, kept }) => {
  kept.asked = 0;
  kept.still = null;
  await expect(page.locator(".piece.home")).toHaveCount(1);
  await page.evaluate(() => { // asks afresh each time, as a phone does once its own copy is gone
    const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
    let n = 0;
    Object.defineProperty(HTMLImageElement.prototype, "src", { get: src.get, set(to) { src.set.call(this, to + (/gingerbread/.test(to) ? "?" + n++ : "")); } });
  });
  await page.route(/gingerbread\.svg/, (route) => { // the sheet's small one comes first, and then the one for the table
    if (++kept.asked === 1) return route.continue();
    if (kept.asked === 2) return route.abort();
    kept.still = route;
  });
  await choosing(page).click();
  await page.getByRole("button", { name: "A gingerbread house for Christmas" }).click();
  await expect.poll(() => !!kept.still).toBe(true); // it was lost once, and is asked for again
  await button(page, "Place one for me").click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("jigsaw")).games["gingerbread-24"].spots.filter(Boolean).length)).toBe(0);
});

Then("then it's there to play, and the first picture is as it was", async ({ page, kept }) => {
  await kept.still.continue();
  await expect(page.locator("#guide")).toHaveAttribute("src", /gingerbread/);
  await button(page, "Place one for me").click();
  await expect(page.locator(".piece.home")).toHaveCount(1);
  const games = await page.evaluate(() => JSON.parse(localStorage.getItem("jigsaw")).games);
  expect([games["village-24"], games["gingerbread-24"]].map((g) => g.spots.filter((s) => s === "home").length)).toEqual([1, 1]);
});

Then("the same jigsaw is there later that evening", async ({ page, kept }) => {
  kept.home = page.locator(".piece.home");
  kept.guide = page.locator("#guide");
  for (let i = 0; i < 3; i++) await button(page, "Place one for me").click();
  await expect(kept.home).toHaveCount(3);
  await at(page, "2026-12-24T22:00:00-05:00");
  await page.reload();
  await expect(kept.home).toHaveCount(3);
});

Then("Christmas morning starts with its own picture", async ({ page, kept }) => {
  kept.eve = await kept.guide.getAttribute("src");
  await at(page, "2026-12-25T08:00:00-05:00");
  await page.reload();
  await expect(page.locator("#day")).toContainText("Today’s picture");
  await expect(kept.guide).not.toHaveAttribute("src", kept.eve);
  await expect(kept.home).toHaveCount(0);
});

Then("last night's jigsaw is kept under Pictures, marked Started", async ({ page, kept }) => {
  await choosing(page).click();
  await page.locator(".pictures button").filter({ hasText: "Started" }).click();
  await expect(kept.guide).toHaveAttribute("src", kept.eve);
  await expect(kept.home).toHaveCount(3);
});

Then("the picture, the pieces and the buttons all fit without scrolling", async ({ page }) => {
  await expect(page.locator(".piece")).toHaveCount(24);
  await settled(page);
  const tops = await page.locator(".choices button").evaluateAll((all) => all.map((b) => b.getBoundingClientRect().top));
  expect(new Set(tops).size, "one line of buttons").toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
});

Then("every picture can be done, all through the year, and no two pieces look alike", async ({ page }) => {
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

Then("there's a new picture every day from December 24 to 29", async ({ page, kept }) => {
  kept.seen = [];
  for (const [day, about] of [["24", /Santa/], ["25", /by the fire/], ["26"], ["27"], ["28"], ["29"]]) {
    await at(page, `2026-12-${day}T10:00:00-05:00`);
    await page.goto("jigsaw.html");
    await step(page, `A new one on December ${day}`, async () => {
      if (about) await expect(page.locator("#guide")).toHaveAttribute("alt", about);
      const picture = await page.locator("#guide").getAttribute("src");
      expect(kept.seen).not.toContain(picture);
      kept.seen.push(picture);
    });
  }
});

Then("one piece is in its place on a tablet held upright", async ({ page, kept }) => {
  kept.pieces = page.locator(".piece");
  kept.board = page.locator("#board");
  kept.target = async (n) => {
    const b = await kept.board.boundingBox(), w = b.width / 6, h = b.height / 4;
    return { x: b.x + (n % 6 + .5) * w, y: b.y + (Math.floor(n / 6) + (usesFinger(page) ? 1 : .5)) * h };
  };
  await expect(kept.pieces).toHaveCount(24);
  await settled(page);
  await slide(page, await middle(kept.pieces.nth(8)), await kept.target(8));
  await expect(kept.pieces.nth(8)).toHaveClass(/home/);
});

Then("sideways, the loose pieces sit beside the picture", async ({ page, kept }) => {
  await expect(kept.pieces).toHaveCount(24);
  await settled(page);
  const b = await kept.board.boundingBox();
  await expect.poll(async () => (await kept.pieces.nth(0).boundingBox()).x).toBeGreaterThan(b.x + b.width - 20);
});

Then("nothing is lost, and pieces still slide into place", async ({ page, kept }) => {
  await expect(kept.pieces.nth(8)).toHaveClass(/home/);
  await settled(page);
  await slide(page, await middle(kept.pieces.nth(3)), await kept.target(3));
  await expect(kept.pieces.nth(3)).toHaveClass(/home/);
});

Then("they choose another picture", async ({ page, kept }) => {
  kept.choose = async (picture) => { await page.locator("#next").click(); await picture.click(); };
  await kept.choose(page.locator(".pictures button").nth(1));
});

Then("the first picture still has its bigger pieces, and the second its smaller ones", async ({ page, kept }) => {
  await expect(page.locator(".piece")).toHaveCount(24);
  await kept.choose(page.locator(".pictures button", { hasText: "Started" }));
  await expect(page.locator(".piece")).toHaveCount(12);
  await expect(button(page, "Smaller pieces")).toBeVisible();
  expect(await page.evaluate(() => { const j = JSON.parse(localStorage.getItem("jigsaw")); return j.games[j.picture + "-" + j.count].spots.filter((x) => x !== null).length; })).toBe(1);
});

// The clear edge around a piece used to reach past the side of the page
Then("the page never slides sideways while the pieces go in", async ({ page }) => {
  const help = page.locator("#help");
  while (await help.isVisible()) {
    await help.click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  }
  await expect(page.locator(".finished")).toBeVisible();
});
