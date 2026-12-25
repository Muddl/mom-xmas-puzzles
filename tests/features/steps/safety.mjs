import { Then, expect } from "./setup.mjs";
import { step, PAGES } from "../../helpers.mjs";

Then("on every page, everything of ours loads and a stranger's script doesn't", async ({ page, kept }) => {
  kept.blocked = [];
  page.on("console", (m) => { if (/Content.Security.Policy/i.test(m.text())) kept.blocked.push(m.text()); });
  for (const address of ["./", ...PAGES, "404.html", "shop.html"]) {
    await step(page, `${address}: everything of ours loads, and a stranger's script doesn't`, async () => {
      await page.goto(address);
      await page.waitForTimeout(500);
      expect(kept.blocked).toEqual([]);
      const ran = await page.evaluate(() => new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = "https://stranger.example/x.js";
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.head.append(script);
      }));
      expect(ran).toBe(false);
      kept.blocked.length = 0;
    });
  }
});
