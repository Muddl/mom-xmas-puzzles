import { test as base, expect } from "@playwright/test";
import { spawn } from "node:child_process";

const recording = !!process.env.EVIDENCE;

// Our own games, each with something that shows once it's ready. A new game goes here, and all the general checks then include it.
// A game made with play.js keeps its puzzle in #board.
export const OURS = {
  "decorate.html": "#tray button", "decorate.html?scene=house": "#tray button", "word-search.html": "#letters button", "jigsaw.html": ".piece", "flower-beds.html": "#garden button", "hidden-pictures.html": "#board button",
  "tiles.html": "#table button:visible", "crossword.html": "#grid button", "quilt.html": "#board button", "wreath.html": "#board .letter", "saying.html": "#board button", "sudoku.html": "#board button", "mystery.html": "#board button", "pairs.html": "#board button", "untangle.html": "#board button", "calendar.html": "#board button", "sudoku.html?level=hard": "#board button", "seek.html": "#board button", "places.html": "#board .land", "trivia.html": "#board button", "trivia.html?set=christmas": "#board button",
  "cards.html?game=solitaire": ".card:visible", "cards.html?game=freecell": ".card:visible", "cards.html?game=peaks": ".card:visible", "cards.html?game=scorpion": ".card:visible", "cards.html?game=solitaire&turn=3": ".card:visible",
};
// DAILY: the ones that are the same for everyone each day.
export const PAGES = Object.keys(OURS), DAILY = PAGES.filter((address) => !address.startsWith("decorate")), TABLETOP = DAILY.filter((address) => !address.startsWith("cards"));
// A puzzle someone made: a link like the ones the "Make a puzzle" page gives.
export const letterTo = (words, note = "Well done, all of you.", from = "Sam") => "letter.html#" + Buffer.from(JSON.stringify([1, from, note, words])).toString("base64url") + "Z";
export const LETTER = letterTo(["MOM", "GRAPE", "SUNSHINE", "QUILT", "COOKIES", "NOEL"]);
export const nameOf = (address) => address.replace(".html", "").replace(/\?\w+=/, ", ");

// Puzzle sites are never really opened, so a run doesn't depend on them.
export const test = base.extend({
  firstVisit: [false, { option: true }],
  context: async ({ context, baseURL, firstVisit }, use) => {
    const home = new URL(baseURL).origin;
    await context.route((url) => url.origin !== home, (route) =>
      route.fulfill({ contentType: "text/html", body: "<h1>Puzzle site (stand-in)</h1>" }));
    // The Home Screen guide and the welcome open by themselves on a first visit. Only their own tests want that.
    if (!firstVisit) await context.addInitScript(() => {
      localStorage.setItem("installShown", "true");
      localStorage.setItem("welcomed", "true");
      localStorage.setItem("name", '"Amy"');
    });
    await use(context);
  },
});

// One named step. When recording, it is also captioned on the video.
export async function step(page, text, check) {
  await test.step(text, async () => {
    await caption(page, text);
    await check();
    await caption(page, "✓ " + text);
  });
}

export async function caption(page, text) {
  if (!recording) return;
  await page.evaluate(async (words) => {
    if (!document.body) await new Promise((ready) => document.addEventListener("DOMContentLoaded", ready, { once: true })); // a page still arriving
    let bar = document.getElementById("test-caption");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "test-caption";
      bar.setAttribute("aria-hidden", "true");
      bar.popover = "manual"; // so it stays in front of the sheet
      bar.style.cssText = "position:fixed;inset:auto 0 0;width:auto;margin:0;border:0;padding:12px 16px;" +
        "background:#1d1d1f;color:#fff;font:600 16px/1.35 sans-serif;pointer-events:none";
      document.body.append(bar);
    }
    bar.textContent = words;
    if (bar.matches(":popover-open")) bar.hidePopover();
    bar.showPopover();
    bar.style.background = words.startsWith("✓") ? "#23603a" : "#1d1d1f";
  }, text);
  await page.waitForTimeout(1100);
}

// Taps a link to another of our own pages, and waits for that page. Playwright's WebKit can lose a question asked halfway there.
export async function follow(page, link) {
  const address = await link.evaluate((a) => a.href);
  await link.click();
  await page.waitForURL(address);
}

// This folder on a server of its own, which can be stopped.
export async function serveFolder() {
  const server = spawn("python3", ["tests/server.py", "0"], { stdio: ["ignore", "pipe", "ignore"] });
  const port = await new Promise((resolve) => {
    let said = ""; // it can arrive in pieces
    server.stdout.on("data", (words) => {
      const found = /port (\d+)\n/.exec(said += words);
      if (found) resolve(found[1]);
    });
  });
  return {
    address: `http://localhost:${port}/`,
    stop: () => new Promise((resolve) => { server.on("exit", resolve); server.kill(); }),
  };
}

export { expect };
