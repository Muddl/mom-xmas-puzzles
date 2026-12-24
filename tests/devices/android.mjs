// Moving to another device, on an Android emulator: a text message comes in, and its link is opened in the real Chrome.
// Run by .github/workflows/devices.yml, with the site at localhost:4173 and LONG_LINK set.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { _android } from "@playwright/test";

const site = "http://localhost:4173", link = process.env.LONG_LINK, pictures = "phone";
mkdirSync(pictures, { recursive: true });
const adb = (...args) => execFileSync("adb", args, { encoding: "utf8" });
const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));
const picture = (name) => writeFileSync(`${pictures}/${name}.png`, execFileSync("adb", ["exec-out", "screencap", "-p"], { maxBuffer: 5e7 }));
const layout = () => { adb("shell", "uiautomator", "dump", "/sdcard/screen.xml"); return adb("shell", "cat", "/sdcard/screen.xml"); };
const words = () => [...layout().matchAll(/(?:text|content-desc)="([^"]+)"/g)].map((m) => m[1]);
const step = (text) => console.log("STEP " + text);

adb("reverse", "tcp:4173", "tcp:4173"); // the phone's localhost:4173 is this computer's
const [phone] = await _android.devices();
try {
  const context = await phone.launchBrowser(), page = await context.newPage();
  const button = (name) => page.getByRole("button", { name, exact: true });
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
  await button("Show a code to scan").click();
  await page.locator("svg.code").waitFor();
  picture("code");
  const drawn = (await page.locator("svg.code").screenshot()).toString("base64");
  const read = await page.evaluate(async (drawn) => {
    if (!window.BarcodeDetector) return "no reader here";
    const image = new Image();
    image.src = "data:image/png;base64," + drawn;
    await image.decode();
    for (let tries = 0; tries < 12; tries++) { // a new phone fetches its reader the first time
      const found = await new BarcodeDetector({ formats: ["qr_code"] }).detect(image).catch((e) => [{ rawValue: String(e) }]);
      if (found.length) return found[0].rawValue;
      await new Promise((done) => setTimeout(done, 5000));
    }
    return "";
  }, drawn);
  console.log("READ Android's own reader: " + (read.startsWith(site + "/move.html#1") ? "read it, " + read.length + " letters" : read || "nothing"));
  await context.close();

  // A real incoming text. The emulator only takes short ones, so this asks one thing: is the link something to tap?
  const short = execFileSync("node", ["tests/devices/links.mjs", "300"], { encoding: "utf8" }).trim();
  adb("emu", "sms", "send", "5555550100", short);
  await wait(5);
  adb("shell", "am start -a android.intent.action.MAIN -c android.intent.category.APP_MESSAGING");
  await wait(10);
  if (words().includes("Use Messages without an account")) await phone.tap({ text: "Use Messages without an account" });
  await wait(5);
  console.log("SCREEN " + JSON.stringify(words()));
  await phone.tap({ text: /555.*0100/ });
  await wait(5);
  picture("messages");
  console.log("SCREEN " + layout().replace(/<node/g, "\nSCREEN <node"));
} catch (e) {
  picture("lost");
  try { console.log("SCREEN " + JSON.stringify(words())); } catch {}
  console.log("LOST " + e.message);
  process.exitCode = 1;
}
await phone.close();
