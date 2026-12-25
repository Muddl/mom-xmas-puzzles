// What more than one file of steps uses: finding things on a page, playing the games, and working out their answers.
import { readFileSync } from "node:fs";
import { expect } from "./setup.mjs";

// Slides are made with a finger, not a mouse, where a test can.
export const usesFinger = (page) => page.context().browser().browserType().name() === "chromium";
export const today = (page) => page.locator("#today h3"); // the names of today's three
export const names = (page) => today(page).allTextContents();
export const one = (page, name) => page.locator("#today .one").filter({ has: page.getByRole("heading", { name, exact: true }) });
export const tile = (page, title) => page.locator(`[data-menu="${title}"]`);
export const sheet = (page) => page.getByRole("dialog");
export const done = (page) => sheet(page).getByRole("button", { name: "Done" }).click();
// Any game on another website, so that taking one off the list doesn't break a test.
export const outsideGame = (page) => page.evaluate(() => window.APP.puzzles.find((p) => p.url.startsWith("http") && !p.christmas && p.daily !== false));
export const at = (page, time) => page.clock.setFixedTime(new Date(time));
// Every place a word can be read in the grid, in all eight directions, as lists of cells.
export const findWord = (letters, word) => letters.flatMap((_, cell) => [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]].map(([down, right]) => {
  const row = Math.floor(cell / 8) + down * (word.length - 1), col = cell % 8 + right * (word.length - 1);
  if (row < 0 || row > 7 || col < 0 || col > 7) return null;
  const cells = [...word].map((_, i) => cell + i * (down * 8 + right));
  return cells.every((c, i) => letters[c] === word[i]) ? cells : null;
}).filter(Boolean));
// The pages arrive with a short animation, and only take touches once it has finished.
export const settled = (page) => page.evaluate(async () => {
  await document.fonts.ready;
  // Some things never stop moving, such as the blinking faces in Cozy Mystery, so those aren't waited for.
  await Promise.all(document.getAnimations().filter((a) => a.effect.getComputedTiming().endTime !== Infinity).map((a) => a.finished.catch(() => {})));
});
export const middle = async (thing) => {
  await thing.scrollIntoViewIfNeeded(); // a touch below the bottom of the screen would miss
  const box = await thing.boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, top: box.y };
};
// Slides with a real touch, as on a phone.
export async function slide(page, from, to) {
  if (!usesFinger(page)) { // only Chromium lets a test move a finger, so the others use a mouse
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
export const button = (page, name) => page.getByRole("button", { name, exact: true });
// The button that shows the jigsaw pictures. It says "Another picture" once one is finished.
export const choosing = (page) => page.getByRole("button", { name: /^(Pictures|Another picture)$/ });
// The next picture along in the jigsaw's choices.
export const anotherPicture = async (page) => {
  await choosing(page).click();
  const all = page.locator(".pictures button"), now = await all.evaluateAll((list) => list.findIndex((b) => b.getAttribute("aria-current")));
  await all.nth((now + 1) % await all.count()).click();
  await expect(all.first()).toBeHidden();
};
export const WORDS = readFileSync(new URL("../../../crossword-words.js", import.meta.url), "utf8");
export const cluesIn = (name) => new Map(WORDS.split(`window.${name} = \``)[1].split("`")[0].trim().split("\n").map((line) => line.split("|")));
export const corner = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor.match(/\d+/g).slice(0, 3).reduce((sum, n) => sum + Number(n), 0));
