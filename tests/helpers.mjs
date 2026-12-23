import { test as base, expect } from "@playwright/test";

const recording = !!process.env.EVIDENCE;

// Puzzle sites are never really opened, so a run doesn't depend on them.
export const test = base.extend({
  context: async ({ context, baseURL }, use) => {
    const home = new URL(baseURL).origin;
    await context.route((url) => url.origin !== home, (route) =>
      route.fulfill({ contentType: "text/html", body: "<h1>Puzzle site (stand-in)</h1>" }));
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

async function caption(page, text) {
  if (!recording) return;
  await page.evaluate((words) => {
    let bar = document.getElementById("test-caption");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "test-caption";
      bar.setAttribute("aria-hidden", "true");
      bar.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:9;padding:12px 16px;" +
        "background:#1d1d1f;color:#fff;font:600 16px/1.35 sans-serif;pointer-events:none";
      document.body.append(bar);
    }
    bar.textContent = words;
    bar.style.background = words.startsWith("✓") ? "#23603a" : "#1d1d1f";
  }, text);
  await page.waitForTimeout(1100);
}

export { expect };
