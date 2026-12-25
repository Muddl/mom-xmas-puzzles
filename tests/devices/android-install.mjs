// Adding the app to the Home Screen on an Android emulator, with the real Chrome and the buttons a person would tap,
// then looking at the icon that comes out and opening the app from it. Run by .github/workflows/devices.yml.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { _android, chromium } from "@playwright/test";

const site = "http://localhost:4173/", pictures = "phone";
mkdirSync(pictures, { recursive: true });
const adb = (...args) => execFileSync("adb", args, { encoding: "utf8", timeout: 40000 }); // the emulator can stop answering
const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));
const step = (text) => console.log("STEP " + text);
const screen = () => execFileSync("adb", ["exec-out", "screencap", "-p"], { maxBuffer: 5e7, timeout: 40000 });
const picture = (name) => writeFileSync(`${pictures}/${name}.png`, screen());
function nodes() { // everything on the screen with words on it. It can't always be had while something moves.
  let layout = "";
  try {
    adb("shell", "uiautomator", "dump", "/sdcard/screen.xml");
    layout = adb("shell", "cat", "/sdcard/screen.xml");
  } catch {}
  return (layout.match(/<node[^>]*>/g) || []).map((node) => {
    const [left, top, right, bottom] = /bounds="\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]"/.exec(node).slice(1).map(Number);
    return { words: [/ text="([^"]*)"/, /content-desc="([^"]*)"/].map((part) => part.exec(node)?.[1]).filter(Boolean), left, top, right, bottom };
  }).filter((node) => node.words.length && node.right > node.left && node.bottom > node.top);
}
let tips = 0;
async function find(pattern, seconds = 60) {
  const until = Date.now() + seconds * 1000;
  do {
    const there = nodes(), it = there.find((node) => node.words.some((words) => pattern.test(words)));
    if (it) return it;
    // Chrome asks about notifications the first time, and Android asks whether to wait, because GitHub's computers are slow.
    const inTheWay = there.find((node) => node.words.some((words) => /^(No thanks|Wait)$/.test(words)));
    if (inTheWay) press(inTheWay);
    // A new tablet explains its taskbar on top of the first app opened. A tap beside the tip puts it away, or else doing what it says.
    if (there.some((node) => node.words.some((words) => /show the Taskbar/.test(words)))) {
      const [wide, tall] = adb("shell", "wm size").match(/\d+/g).map(Number).sort((a, b) => b - a); // a tablet starts on its side
      if (tips++ % 2) adb("shell", "input", "swipe", String(wide / 2), String(tall - 5), String(wide / 2), String(tall - 250), "1500");
      else adb("shell", "input", "tap", String(wide * 0.1 | 0), String(tall * 0.12 | 0));
    }
    await wait(2);
  } while (Date.now() < until);
}
const press = (node) => adb("shell", "input", "tap", String((node.left + node.right) / 2 | 0), String((node.top + node.bottom) / 2 | 0));
async function tap(pattern, seconds) {
  const it = await find(pattern, seconds);
  if (!it) throw new Error("Nothing to tap for " + pattern);
  press(it);
  step("Tapped " + it.words[0]);
}
// How far the nearest thing in this part of the screen is from our icon: 0 is the same, 1 is as different as can be.
const difference = (table, shot, part) => table.evaluate(async ([shot, ours, part]) => {
  const load = async (png) => { const image = new Image(); image.src = "data:image/png;base64," + png; await image.decode(); return image; };
  const dots = 12, canvas = document.createElement("canvas"), pen = canvas.getContext("2d", { willReadFrequently: true });
  canvas.width = canvas.height = dots;
  pen.imageSmoothingQuality = "high";
  const colors = (image, x, y, side) => { // the middle, because Android rounds the corners
    pen.drawImage(image, x + side * 0.22, y + side * 0.22, side * 0.56, side * 0.56, 0, 0, dots, dots);
    return pen.getImageData(0, 0, dots, dots).data;
  };
  const there = await load(shot), icon = await load(ours), wide = part.right - part.left, tall = part.bottom - part.top;
  let nearest = 1;
  const zooms = [1, 0.9, 0.8, 0.7].map((zoom) => colors(icon, icon.width * (1 - zoom) / 2, icon.height * (1 - zoom) / 2, icon.width * zoom)); // some launchers zoom in
  for (let side = Math.min(wide, tall) * 0.4; side <= Math.min(wide, tall); side += 6)
    for (let y = part.top; y + side <= part.bottom; y += 6) {
      const here = colors(there, part.left + (wide - side) / 2, y, side);
      for (const zoom of zooms) {
        let apart = 0;
        for (let i = 0; i < here.length; i++) if (i % 4 !== 3) apart += Math.abs(here[i] - zoom[i]) / 255;
        nearest = Math.min(nearest, apart / (dots * dots * 3));
      }
    }
  return nearest;
}, [shot.toString("base64"), readFileSync("icons/icon-512.png").toString("base64"), part]);

function lost(why) {
  console.log("LOST " + why);
  try { picture("lost"); console.log("SCREEN " + JSON.stringify(nodes().map((node) => node.words[0]))); } catch {}
  process.exit(1);
}
setTimeout(() => lost("It took more than 12 minutes"), 12 * 60000);

adb("reverse", "tcp:4173", "tcp:4173"); // the phone's own port 4173 is this computer's
const [phone] = await _android.devices();
try {
  // Chrome only asks once, as it starts, if the Home Screen takes new icons, and leaves out "Add to Home screen" if not. So that has to be up first.
  adb("shell", "input", "keyevent", "KEYCODE_HOME");
  if (!await find(/^(Chrome|Messages|Phone|Photos|Gmail|Camera)$/, 180)) throw new Error("The Home Screen didn't come up");
  await wait(5);
  step("The Home Screen is up, " + adb("shell", "cmd shortcut get-default-launcher").trim().replace(/\s+/g, " "));
  adb("shell", "am", "force-stop", "com.android.chrome");
  const context = await phone.launchBrowser(), page = await context.newPage();
  step("Chrome " + await page.evaluate(() => navigator.userAgent.match(/Chrome\/[\d.]+/)[0]));
  await page.goto(site);
  await page.getByRole("heading", { name: "Add to your Home Screen" }).waitFor();
  const offered = await page.getByRole("button", { name: "Add it now" }).waitFor({ timeout: 30000 }).then(() => true, () => false);
  picture("our-steps");
  if (offered) await tap(/^Add it now$/);
  else { // the steps our page gives when Chrome doesn't offer
    step("Chrome made no offer, so following the steps");
    await tap(/^(Customize and control|More options)/);
    await tap(/^(Add to home screen|Install app)$/i);
  }
  await wait(3);
  picture("chrome-asks");
  await tap(/^(Install|Add)$/i);
  if (await find(/^(Add to home screen|Add automatically)$/i, 10)) { // the launcher may ask too
    picture("launcher-asks");
    await tap(/^(Add to home screen|Add automatically)$/i);
  }
  await wait(15);
  adb("shell", "input", "keyevent", "KEYCODE_HOME");
  await wait(3);
  const computer = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: "chrome" }); // the phone's Chrome is in the background, where it may not draw
  const table = await computer.newPage();
  // The Home Screen can still be fading in, or have Android's own question over it, so this looks for up to a minute. A wrong icon stays wrong.
  let icon, shot, apart = 1;
  for (const until = Date.now() + 60000; apart > 0.12 && Date.now() < until; await wait(3)) {
    icon = await find(/^Puzzles$/);
    if (!icon) break;
    shot = screen();
    apart = await difference(table, shot, icon);
    step(`Puzzles is ${apart.toFixed(3)} away from our icon`);
    const asking = nodes().find((node) => node.words.includes("Wait"));
    if (asking) press(asking);
  }
  picture("home");
  if (!icon) throw new Error("Puzzles isn't on the Home Screen");
  if (apart > 0.12) throw new Error("That isn't our icon");
  const other = await find(/^(Chrome|Messages|Phone|Photos|Gmail|Camera)$/);
  if (!other) throw new Error("No other app to compare with");
  const control = await difference(table, shot, other);
  step(`${other.words[0]} is ${control.toFixed(3)} away from our icon`);
  if (control < 0.15) throw new Error("This can't tell another icon from ours");

  press(icon);
  await wait(8);
  picture("opened");
  if (!await find(/today|welcome/i)) throw new Error("The app didn't open");
  if (nodes().some((node) => node.words.some((words) => /localhost:4173/.test(words)))) throw new Error("It opened as a web page, with an address bar");
  step("Opened from the icon, as an app");
} catch (e) {
  lost(e.message);
}
process.exit(0); // closing Chrome from here can hang, and the emulator is thrown away anyway
