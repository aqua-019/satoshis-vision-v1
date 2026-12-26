/**
 * Takes the two pictures of "Where the coins were before". A stage on which nothing moves shows them
 * once the second button is pressed. They come about like the stills of every page, with that button
 * pressed before the scene is there. Take them again whenever those are taken again:
 *
 *   npm run build && node src/v7/bitcoin/before/take.mjs && npm run build
 */
import { copyFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createDistServer } from "../../../../scripts/serve-dist.mjs";
import { takeStills } from "../../../../scripts/take-stills.mjs";
import { launchChromium } from "../../../../verify-lib.mjs";

/** A browser whose pages press the second button, and get their scene only then. */
export const pressing = (browser) => ({
  async newPage(how) {
    const page = await browser.newPage(how), goto = page.goto.bind(page);
    let press;
    const pressed = new Promise((r) => { press = r; });
    await page.route("**/bitcoin-scene-*.js", (r) => pressed.then(() => r.continue()));
    page.goto = async (...a) => {
      const got = await goto(...a);
      await page.waitForFunction(() => { const b = document.querySelectorAll(".p-bitcoin .dock button")[1]; b?.click(); return b?.getAttribute("aria-pressed") === "true"; });
      press();
      return got;
    };
    return page;
  },
});

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const server = createDistServer(), to = mkdtempSync(join(tmpdir(), "before-"));
  await new Promise((r) => server.listen(0, r));
  const { browser } = await launchChromium({ gl: true });
  try {
    await takeStills(pressing(browser), `http://localhost:${server.address().port}/monero/comparison`, to);
    for (const k of ["wide", "tall"]) copyFileSync(join(to, "stills", `bitcoin-${k}.webp`), fileURLToPath(new URL(`${k}.webp`, import.meta.url)));
  } finally { await browser.close(); server.close(); }
}
