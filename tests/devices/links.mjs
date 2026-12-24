// Prints a link like the ones "Send a copy" makes, for the tests on real phone software: node tests/devices/links.mjs 1700
// The number is about how long to make it. saves.js itself makes the copy, so it's always in today's shape.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5, length = Number(process.argv[2]) || 300;
const window = { daily: { today } }; // without CompressionStream it packs the longer way, so the length is easy to steer
runInNewContext(readFileSync(new URL("../../saves.js", import.meta.url), "utf8"), { window, TextEncoder, TextDecoder, URL, btoa, atob, Uint8Array, localStorage: { getItem: () => null } });
const copy = { day: today, name: "", favorites: ["Sudoku", "Word Quilt"], garden: [today - 9, "123412341"], added: [], games: {} };
let link = "";
while (link.length < length) {
  copy.added.push(["Puzzle " + copy.added.length, "https://example.com/" + copy.added.length]);
  link = (process.env.SITE || "http://localhost:4173") + "/move.html#" + await window.saves.pack(copy);
}
const back = window.saves.unpack(link);
if (back.added.length !== copy.added.length || !back.garden) throw new Error("That link can't be read back");
console.log(link);
