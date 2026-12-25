// Prints a link like the ones "Send a copy" makes, for the tests on real phone software: node tests/devices/links.mjs 1700
// "note" or "short-note" instead of a number prints one to a puzzle someone made. The number is about how long to make it. saves.js itself makes the copy, so it's always in today's shape.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5, length = Number(process.argv[2]) || 300;
const site = process.env.SITE || "http://localhost:4173", window = { daily: { today }, CompressionStream };
runInNewContext(readFileSync(new URL("../../saves.js", import.meta.url), "utf8"), { window, TextEncoder, TextDecoder, URL, btoa, atob, Uint8Array, Blob, Response, CompressionStream, localStorage: { getItem: () => null } });
if (/note$/.test(process.argv[2])) { // a puzzle someone made, packed the way letter.js does
  const short = "Merry Christmas! I hope this one makes you smile.", note = process.argv[2] === "note" ? short + " Come by for pie when you have found them all, and bring the good spoons." : short;
  const text = Buffer.from(JSON.stringify([1, "A friend", note, ["COOKIES", "SLEIGH", "MITTENS", "CAROLS", "HOLLY"]])).toString("base64url");
  console.log(site + "/letter.html#" + (text.length > 250 ? text.replace(/.{1,100}/g, "-$&") : text) + "Z");
  process.exit();
}
const copy = { day: today, name: "", favorites: ["Sudoku", "Word Quilt"], garden: [today - 9, "123412341"], added: [], games: {} };
let link = "";
while (link.length < length) {
  const n = copy.added.length + 1;
  copy.added.push(["Puzzle " + n, "https://example.com/" + [48271, 16807, 69621, 39373].map((m) => (n * m * 65537 % 2147483647).toString(36)).join("")]); // mixed up, so it doesn't pack down to nothing
  link = site + "/move.html#" + await window.saves.pack(copy);
}
const back = window.saves.unpack(link);
if (back.added.length !== copy.added.length || !back.garden) throw new Error("That link can't be read back");
console.log(link);
