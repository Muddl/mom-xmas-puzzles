// Finds where things can hide in the pictures, and writes seek-places.js. Run it after changing a picture or a drawing:
//   node tests/find-hiding-places.mjs
// A good place is one where the drawing's edges stand out a little from what's behind it, and not a lot.
import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { serveFolder } from "./helpers.mjs";

// What each picture already shows, so nobody taps a painted butterfly while looking for the hidden one.
const EVERYDAY = {
  garden: "Butterfly Tulip Leaf", teatime: "Teapot Book Cupcake Cactus", sea: "Fish Anchor", balloons: "Balloon Bird Tulip", fox: "Mushroom Leaf Acorn Bird",
  lighthouse: "Bird Lamp", desert: "Cactus Lamp", cottage: "Apple Cherries Bird Tulip Leaf", owls: "Mushroom Leaf Bird Acorn", farm: "Bird Leaf",
  beach: "Umbrella Kite Bird Book", knitting: "Button Book Leaf Lamp", train: "Balloon Bird", pond: "Fish Bird Leaf Butterfly", bakery: "Cherries Teapot Cupcake Leaf Book Button",
  flowershop: "Tulip Leaf Bird Lamp",
  cabin: "Bird Lamp", rain: "Umbrella Book Teapot Leaf Bird Tulip Lamp", carousel: "Balloon Cupcake Bird", orchard: "Apple Leaf Mushroom Acorn Bird Cherries",
};
const CHRISTMAS = {
  gingerbread: "Gingerbread|Candy cane|Holly|Ornament|Candle", penguins: "Snowflake|Holly|Present|Mitten", reindeer: "Holly",
  village: "Snowman|Snowflake|Present", fireside: "Stocking|Present|Ornament|Candle|Candy cane|Bell|Holly", cardinals: "Holly|Snowflake",
};
const ALSO = ["Key", "Teapot", "Button", "Acorn", "Guitar"]; // everyday things that help fill the Christmas pictures
const HUNTS = ["heart", "shamrock", "egg", "bouquet", "tie", "star", "ghost", "pie", "clock", "hat", "basket"]; // the holidays' own, from holidays.js
const NOT_THERE = { heart: ["teatime", "bakery", "rain"], bouquet: ["flowershop"], star: ["owls", "desert"], pie: ["bakery"], shamrock: [], egg: ["bakery"], tie: [], ghost: [], hat: ["orchard"], basket: ["knitting", "bakery", "flowershop", "orchard"], clock: [] };

// Hunts at Christmas and New Year's: candy canes and clocks, in the pictures that don't already show one.
const CHRISTMAS_HUNTS = { cane: ["gingerbread", "fireside"], clock: ["fireside"] };

const site = await serveFolder(), browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage();
await page.goto(site.address + "pieces.html");
await page.addScriptTag({ url: site.address + "seek-things.js" });

const find = (picture, things, many) => page.evaluate(async ([picture, things, many]) => {
  const W = 800, H = 600, SIZE = 58, STEP = 7;
  const load = (src) => new Promise((done, no) => { const i = new Image(); i.onload = () => done(i); i.onerror = no; i.src = src; });
  const pixels = async (src, w, h) => {
    const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true });
    c.width = w; c.height = h;
    x.drawImage(await load(src), 0, 0, w, h);
    return x.getImageData(0, 0, w, h).data;
  };
  const line = (n) => (n /= 255) > .04045 ? Math.pow((n + .055) / 1.055, 2.4) : n / 12.92, f = (t) => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const lab = (d, i) => {
    const r = line(d[i]), g = line(d[i + 1]), b = line(d[i + 2]);
    const x = f((.4124 * r + .3576 * g + .1805 * b) / .9505), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.089);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };
  const back = await pixels(`jigsaw/${picture}.svg`, W, H), map = new Float32Array(W * H * 3);
  for (let i = 0; i < W * H; i++) map.set(lab(back, i * 4), i * 3);
  const found = {};
  for (const [name, drawing] of things) {
    const d = await pixels("data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 48 48">${drawing}</svg>`), SIZE, SIZE);
    const solid = (x, y) => x >= 0 && y >= 0 && x < SIZE && y < SIZE && d[(y * SIZE + x) * 4 + 3] > 200, edge = [];
    for (let y = 0; y < SIZE; y += 2) for (let x = 0; x < SIZE; x += 2)
      if (solid(x, y) && !(solid(x - 3, y) && solid(x + 3, y) && solid(x, y - 3) && solid(x, y + 3))) edge.push([x - SIZE / 2, y - SIZE / 2, lab(d, (y * SIZE + x) * 4)]);
    const spots = [];
    for (let cy = 36; cy <= H - 36; cy += STEP) for (let cx = 36; cx <= W - 36; cx += STEP) {
      let far = 0, clear = 0;
      for (const [x, y, c] of edge) {
        const i = ((cy + y | 0) * W + (cx + x | 0)) * 3, gap = Math.hypot(c[0] - map[i], c[1] - map[i + 1], c[2] - map[i + 2]);
        far += gap;
        if (gap > 18) clear++;
      }
      far /= edge.length;
      clear /= edge.length;
      let sum = 0, square = 0, n = 0; // how busy it is just around
      for (let y = -44; y <= 44; y += 8) for (let x = -44; x <= 44; x += 8) {
        const l = map[(Math.max(0, Math.min(H - 1, cy + y)) * W + Math.max(0, Math.min(W - 1, cx + x))) * 3];
        sum += l; square += l * l; n++;
      }
      const busy = Math.sqrt(Math.max(0, square / n - sum / n * (sum / n)));
      if (clear > .6 && far > 24) spots.push([cx, cy, Math.abs(far - 34) - Math.min(busy, 22) * 1.1]);
    }
    spots.sort((a, b) => a[2] - b[2]);
    const picked = [];
    for (const s of spots) if (picked.length < many && picked.every((p) => Math.hypot(p[0] - s[0], p[1] - s[1]) > (many > 8 ? 74 : 110))) picked.push(s);
    found[name] = picked.map((s) => s[0] + "," + s[1]).join(" ");
  }
  return found;
}, [picture, things, many]);

const all = await page.evaluate(([hunts]) => ({ things: Object.entries(window.SEEK_THINGS), festive: Object.entries(window.SEEK_FESTIVE), hunts: hunts.map((h) => [h, window.holidayArt(h)]), cane: window.holidayArt("cane") }), [HUNTS]);
const places = {};
for (const [picture, not] of Object.entries(EVERYDAY)) places[picture] = {
  ...await find(picture, all.things.filter(([name]) => !not.split(" ").includes(name)), 6),
  ...await find(picture, all.hunts.filter(([name]) => !NOT_THERE[name].includes(picture)), 18),
};
for (const [picture, not] of Object.entries(CHRISTMAS)) places[picture] = {
  ...await find(picture, [...all.festive, ...all.things.filter(([name]) => ALSO.includes(name))].filter(([name]) => !not.split("|").includes(name)), 6),
  ...await find(picture, [["cane", all.cane], all.hunts.find(([name]) => name === "clock")].filter(([name]) => !CHRISTMAS_HUNTS[name].includes(picture)), 18),
};
writeFileSync("seek-places.js", "// Where things can hide in each picture, as across,down in 800 by 600. Made by tests/find-hiding-places.mjs.\nwindow.SEEK_PLACES = {\n" +
  Object.entries(places).map(([picture, found]) => `  ${picture}: {\n` + Object.entries(found).map(([name, spots]) => `    ${JSON.stringify(name)}: "${spots}"`).join(",\n") + "\n  }").join(",\n") + "\n};\n");
await browser.close();
await site.stop();
