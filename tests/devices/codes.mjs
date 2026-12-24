// Prints codes of a few sizes, up to the biggest, drawn by qr.js, for photos.py to take pretend photos of.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const window = {}, codes = {};
runInNewContext(readFileSync(new URL("../../qr.js", import.meta.url), "utf8"), { window, TextEncoder, Uint8Array });
for (const length of (process.argv[2] || "200,350,520").split(",")) {
  let text = "https://puzzles.wkaiser.com/move.html#1z", n = Number(length);
  while (text.length < length) text += "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"[(n = n * 16807 % 2147483647) % 64];
  codes[length] = { text, rows: window.qr(text).map((row) => Array.from(row, (dark) => dark ? 1 : 0).join("")) };
}
console.log(JSON.stringify(codes));
