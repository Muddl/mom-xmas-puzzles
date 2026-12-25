// Whether everyone can use it: people who use a screen reader, a keyboard, larger text, or have trouble seeing or tapping.
// axe checks the rules a computer can (WCAG 2.2, A and AA). The rest checks what axe can't see.
import { AxeBuilder } from "@axe-core/playwright";
import { test, expect, step, OURS, PAGES, LETTER, nameOf } from "./helpers.mjs";

const EVERY = ["./", ...PAGES, "letter.html", LETTER, "404.html", "pieces.html", "move.html", "shop.html"];
const LOOKS = [["Christmas", "2026-12-24T10:00:00-05:00"], ["everyday", "2027-03-03T10:00:00-05:00"]];
const HOLIDAYS = ["2026-12-25", "2027-01-01", "2027-01-18", "2027-02-14", "2027-03-17", "2027-03-28", "2027-05-09", "2027-05-31", "2027-06-19", "2027-06-20", "2027-07-04", "2027-09-06", "2027-10-31", "2027-11-11", "2027-11-25"];
const label = (address) => address === "./" ? "home" : address === LETTER ? "a puzzle that arrived" : nameOf(address);
const sheet = (page) => page.getByRole("dialog");

// Moving pictures and fading pages have half-mixed colors, so everything holds still for axe. The movements have tests of their own.
async function open(page, address, time, colors = "light") {
  await page.clock.setFixedTime(new Date(time));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((c) => localStorage.setItem("colors", JSON.stringify(c)), colors);
  // From a made puzzle's page to another's only the end of the address changes. That page then starts itself again, maybe while it's being measured.
  if (address.includes("#")) await page.goto("about:blank");
  await page.goto(address);
  await ready(page, address);
}
const ready = (page, address) => expect(page.locator(address === "./" ? "#today a" : OURS[address] || "h1").first()).toBeVisible();

async function check(page, where) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect.soft(violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length}, first ${v.nodes[0].target.join(" ")}) ${v.nodes[0].failureSummary}`), where).toEqual([]);
}

for (const [look, time] of LOOKS) for (const colors of ["light", "dark"]) {
  test(`Every page follows the rules, ${look} look, ${colors} colors`, async ({ page }) => {
    test.setTimeout(240000);
    for (const address of EVERY) await step(page, label(address), async () => {
      await open(page, address, time, colors);
      await check(page, `${label(address)}, ${look}, ${colors}`);
    });
  });

  test(`So does everything that slides up, ${look} look, ${colors} colors`, async ({ page }) => {
    test.setTimeout(240000);
    await page.addInitScript(() => localStorage.setItem("garden", '{"20800":1,"20811":3,"20880":2}'));
    await open(page, "./", time, colors);
    const menus = await page.locator("[data-menu]").evaluateAll((all) => all.map((b) => b.dataset.menu));
    const openers = [...menus.map((name) => `[data-menu="${name}"]`), "#garden", "#news", "#options", "#install"];
    for (const opener of openers) await step(page, opener, async () => {
      await page.locator(opener).click();
      await expect(sheet(page)).toBeVisible();
      await check(page, `${opener}, ${look}, ${colors}`);
      await page.reload();
      await ready(page, "./");
    });
  });

  test(`So does how to play, ${look} look, ${colors} colors`, async ({ page }) => {
    test.setTimeout(240000);
    for (const address of [...PAGES, LETTER]) await step(page, label(address), async () => {
      await open(page, address, time, colors);
      await page.getByRole("button", { name: "How to play" }).click();
      await expect(sheet(page).getByRole("listitem").first()).toBeVisible();
      await check(page, `how to play ${label(address)}, ${look}, ${colors}`);
    });
  });

  test(`So do games being played, and finished, ${look} look, ${colors} colors`, async ({ page }) => {
    test.setTimeout(240000);
    for (const address of PAGES) await step(page, label(address), async () => {
      await open(page, address, time, colors);
      const hint = page.locator("#hint");
      for (let n = 0; n < 2 && await hint.isVisible(); n++) await hint.click();
      await check(page, `${label(address)} with hints, ${look}, ${colors}`);
      for (let n = 0; n < 90 && await hint.isVisible() && !address.startsWith("cards"); n++) await hint.click();
      if (await page.locator(".note-done").isVisible()) await check(page, `${label(address)} finished, ${look}, ${colors}`);
    });
  });
}

test("The shop follows the rules, with things to get, too dear, and in use", async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => { localStorage.setItem("petals", '{"20800":8,"20801":8}'); localStorage.setItem("shop", '{"own":{"gnome":3,"berries":0,"daisies":0,"leaves":0},"use":["gnome","berries","daisies"]}'); });
  for (const [look, time] of LOOKS) for (const colors of ["light", "dark"]) await step(page, `${look}, ${colors}`, async () => {
    await open(page, "shop.html", time, colors);
    await check(page, "the shelves");
    for (const [shelf, id] of [["Garden", "birdbath"], ["Garden", "well"], ["Cards", "nightsky"], ["Confetti", "hearts"], ["Rainbow", "seaside"]]) {
      await page.getByRole("radio", { name: shelf }).check();
      await check(page, shelf);
      await page.locator(`[data-id="${id}"]`).click();
      await check(page, id);
      await page.locator("#sheet-close").click();
      await expect(sheet(page)).toBeHidden();
    }
    await open(page, "./", time, colors);
    await check(page, "the home page with things from the shop");
  });
});

test("Moving to another device follows the rules at every step", async ({ page }) => {
  test.setTimeout(120000);
  const saved = { garden: { 20800: 1, 20811: 3 }, favorites: ["Solitaire"], decorate: { scene: "tree", color: 0, on: [["Gold star", 304, 58, 104, 0]], done: false } };
  await page.addInitScript((all) => { if (!sessionStorage.seeded) for (const k in all) localStorage.setItem(k, JSON.stringify(all[k])); sessionStorage.seeded = 1; }, saved);
  for (const [look, time] of LOOKS) for (const colors of ["light", "dark"]) await step(page, `${look}, ${colors}`, async () => {
    await open(page, "./move.html", time, colors);
    await check(page, "sending");
    const text = await page.evaluate(() => { const c = saves.collect(); c.games.decorate.color = 1; return saves.pack(c); });
    await page.getByRole("button", { name: "Show a code to scan" }).click();
    await check(page, "the code");
    await page.getByRole("button", { name: "Back" }).click();
    await page.evaluate((t) => { location.hash = t; }, text);
    await expect(page.getByRole("button", { name: "Copy it" })).toBeVisible();
    await check(page, "in Safari");
    await page.getByRole("button", { name: "Use it here in Safari" }).click();
    await expect(page.getByRole("group", { name: /Which should stay/ })).toBeVisible();
    await check(page, "looking it over");
    await page.getByRole("button", { name: "Bring it in" }).click();
    await check(page, "done");
  });
});

test("So does the shop on every holiday and in every season", async ({ page }) => {
  test.setTimeout(240000);
  await page.addInitScript(() => localStorage.setItem("petals", '{"20800":8}'));
  for (const day of [...HOLIDAYS, "2027-02-20", "2027-04-20", "2027-08-10", "2027-09-20"]) for (const colors of ["light", "dark"]) await step(page, `${day}, ${colors}`, async () => {
    await open(page, "shop.html", day + "T10:00:00-05:00", colors);
    await check(page, `the shop on ${day}, ${colors}`);
  });
});

test("Every holiday's colors can be read", async ({ page }) => {
  test.setTimeout(240000);
  for (const day of HOLIDAYS) for (const colors of ["light", "dark"]) await step(page, `${day}, ${colors}`, async () => {
    await open(page, "./", day + "T10:00:00-05:00", colors);
    await check(page, `home on ${day}, ${colors}`);
  });
});

test("Buttons are big enough for a thumb", async ({ page }) => {
  test.setTimeout(120000);
  for (const address of EVERY) await step(page, label(address), async () => {
    await open(page, address, LOOKS[1][1]);
    // The squares of a puzzle and the letter keys are as big as the screen allows. Links in a sentence, and the clues of a mystery,
    // are lines of text.
    const small = await page.evaluate(() => [].filter.call(document.querySelectorAll("button,a,input"), (b) => {
      const box = b.getBoundingClientRect();
      return box.width && !b.closest('[role="group"],[role="grid"],#board,#table,.table,.keys,.clues,p') && (box.height < 43.5 || box.width < 43.5);
    }).map((b) => `${b.id || b.className || b.textContent.trim().slice(0, 30)} ${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}`));
    expect.soft(small, label(address)).toEqual([]);
  });
});

test("Everything can be reached and seen from a keyboard", async ({ page }) => {
  test.setTimeout(180000);
  for (const address of EVERY) await step(page, label(address), async () => {
    await open(page, address, LOOKS[1][1]);
    const missed = [], seen = new Set();
    const total = await page.locator("button:visible,a:visible,input:visible").count();
    for (let n = 0; n < total + 2; n++) {
      await page.keyboard.press("Tab");
      const here = await page.evaluate(() => {
        const at = document.activeElement;
        if (!at || at === document.body) return null;
        const look = getComputedStyle(at), box = at.getBoundingClientRect();
        at.dataset.tab = at.dataset.tab || String(Math.random());
        return { id: at.dataset.tab, name: at.id || at.className || at.tagName, ring: look.outlineStyle !== "none" && parseFloat(look.outlineWidth) >= 2, shown: box.bottom > 0 && box.top < innerHeight };
      });
      if (!here || seen.has(here.id)) continue;
      seen.add(here.id);
      if (!here.ring) missed.push(here.name + " has no ring");
      if (!here.shown) missed.push(here.name + " is off the screen");
    }
    expect.soft(missed, label(address)).toEqual([]);
    expect.soft(seen.size, label(address) + " can be reached").toBeGreaterThan(0);
  });
});

test("A sheet keeps the keyboard inside, and gives its place back", async ({ page }) => {
  await open(page, "./", LOOKS[1][1]);
  await page.locator("#options").focus();
  await page.keyboard.press("Enter");
  await step(page, "Tab stays in the sheet", async () => {
    for (let n = 0; n < 12; n++) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest("dialog"))).toBe(true);
    }
  });
  await step(page, "Escape closes it, and goes back to the button", async () => {
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toBeHidden();
    await expect(page.locator("#options")).toBeFocused();
  });
});

test("Nothing runs off the side on a narrow screen, or with more room between letters", async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 320, height: 640 });
  for (const address of EVERY) await step(page, label(address), async () => {
    await open(page, address, LOOKS[1][1]);
    const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect.soft(await over(), label(address)).toBeLessThanOrEqual(0);
    // The spacing WCAG asks a page to put up with (1.4.12).
    await page.evaluate(() => document.querySelectorAll("p,h1,h2,h3,button,a,span").forEach((n) => { n.style.letterSpacing = ".12em"; n.style.wordSpacing = ".16em"; n.style.lineHeight = "1.5"; }));
    expect.soft(await over(), label(address) + " with room between letters").toBeLessThanOrEqual(0);
  });
});

test("Nothing moves for people who asked their phone for less motion", async ({ page }) => {
  test.setTimeout(120000);
  for (const address of EVERY) await step(page, label(address), async () => {
    await open(page, address, LOOKS[0][1]);
    expect.soft(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect.getTiming().duration > 10).map((a) => a.animationName || a.transitionProperty)), label(address)).toEqual([]);
  });
});
