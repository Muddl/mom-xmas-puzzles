// Moving to another device, on an Android emulator: a text message comes in, and its link is opened in the real Chrome.
// Run by .github/workflows/devices.yml, by android.sh.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { _android } from "@playwright/test";

const site = "http://127.0.0.1:4173" /* Messages only makes a link of a real-looking address, and "localhost" isn't one */, link = process.env.LONG_LINK, pictures = "phone";
mkdirSync(pictures, { recursive: true });
const adb = (...args) => execFileSync("adb", args, { encoding: "utf8" });
const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));
const picture = (name) => writeFileSync(`${pictures}/${name}.png`, execFileSync("adb", ["exec-out", "screencap", "-p"], { maxBuffer: 5e7 }));
function layout() { // what's on the screen, as text. It can't always be had while something moves.
  try {
    adb("shell", "uiautomator", "dump", "/sdcard/screen.xml");
    return adb("shell", "cat", "/sdcard/screen.xml");
  } catch { return ""; }
}
const words = () => [...layout().matchAll(/(?:text|content-desc)="([^"]+)"/g)].map((m) => m[1]);
const openMessages = () => adb("shell", "am start -a android.intent.action.MAIN -c android.intent.category.APP_MESSAGING");
async function tap(pattern, seconds = 90) { // whatever on the screen says this, once it does
  const until = Date.now() + seconds * 1000;
  const find = (screen, wanted) => (screen.match(/<node[^>]*>/g) || []).find((node) => wanted.test(/ text="([^"]*)"/.exec(node)?.[1]) || wanted.test(/content-desc="([^"]*)"/.exec(node)?.[1]));
  const press = (node) => {
    const [left, top, right, bottom] = /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(node).slice(1).map(Number);
    adb("shell", "input", "tap", String((left + right) / 2 | 0), String((top + bottom) / 2 | 0));
  };
  while (Date.now() < until) {
    const screen = layout(), it = find(screen, pattern);
    if (it) return press(it);
    if (screen.includes("isn't responding")) { // GitHub's computers are slow, and Android asks whether to wait
      press(find(screen, /^Wait$/));
      openMessages();
    }
    await wait(2);
  }
  throw new Error("Nothing to tap for " + pattern);
}
const step = (text) => console.log("STEP " + text);

adb("reverse", "tcp:4173", "tcp:4173"); // the phone's own port 4173 is this computer's
const [phone] = await _android.devices();
try {
  const context = await phone.launchBrowser(), page = await context.newPage();
  step("Chrome " + await page.evaluate(() => navigator.userAgent.match(/Chrome\/[\d.]+/)[0]));

  // Opened as another app would, not by the test's own browser controls.
  const opened = context.waitForEvent("page", { timeout: 60000 }).catch(() => null);
  adb("shell", `am start -a android.intent.action.VIEW -d '${link}' com.android.chrome`);
  const there = await opened || context.pages().find((p) => p.url().includes("move.html"));
  if (!there) throw new Error("Chrome didn't open the link");
  await there.getByRole("heading", { name: "Bring this in?" }).waitFor();
  if (there.url() !== link) throw new Error("The link changed on the way");
  step("The link opened whole, " + link.length + " letters");
  picture("link");
  await there.getByRole("button", { name: "Bring it in" }).click();
  await there.getByRole("heading", { name: "All here" }).waitFor();
  picture("all-here");
  step("Brought in");
  await there.close();

  await page.goto(site + "/move.html");
  await page.getByText("2 favorites").waitFor();
  step("Still there on another page of the site");

  // A real incoming text, tapped in Messages.
  const text = execFileSync("node", ["tests/devices/links.mjs", "800"], { encoding: "utf8" }).trim();
  adb("emu", "sms", "send", "5555550100", text);
  openMessages();
  await tap(/^Use Messages without an account$/);
  for (let tries = 0; tries < 5 && !/Text message/.test(layout()); tries++) { // the box to write in shows once the conversation is open
    await tap(/555.*0100/);
    await wait(6);
  }
  picture("messages");
  let texted;
  for (let tries = 0; tries < 120 && !texted; tries++) {
    if (tries % 10 === 0) await tap(/^http:/); // the first can be lost while the screen settles
    await wait(1);
    texted = context.pages().find((p) => p.url().includes("move.html#"));
  }
  if (!texted) throw new Error("Tapping the link in the text didn't open it");
  if (texted.url() !== text) throw new Error("The text kept " + texted.url().length + " of " + text.length + " letters");
  await texted.getByRole("heading", { name: "Bring this in?" }).waitFor();
  picture("from-messages");
  step("A link in a text opened whole, " + text.length + " letters");
  await context.close();
} catch (e) {
  picture("lost");
  try { console.log("SCREEN " + JSON.stringify(words())); } catch {}
  console.log("LOST " + e.message);
  process.exitCode = 1;
}
await phone.close();
