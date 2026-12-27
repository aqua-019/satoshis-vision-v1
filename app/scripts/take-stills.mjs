/**
 * Takes the stills of the pages in folders: two of each stage, and one of each Photo.
 *
 *   npm run build && node scripts/take-stills.mjs [id …] && npm run build
 *
 * It opens the built page and has the engine draw one picture, at the second that the scene names as
 * `still`. The pictures go into src/v7/<id>/stills/, and index.ts beside them says where the camera and
 * the places of the scene stood, so that the pins hang right while the still stands. Take them again
 * after a change of the scene, of its data, or of a Photo's height. A simulator is sim/<p>, and all of
 * them together are sim.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { launchChromium } from "../verify-lib.mjs";
import { FOLDERS, SIMULATORS } from "./folders.mjs";
import { createDistServer } from "./serve-dist.mjs";

/** The most that a file may weigh, in bytes. */
const MAX = { wide: 90_000, tall: 45_000, photo: 120_000 };
/** A narrow stage is taken from as far away as the camera ever steps back, so that a phone shows the same picture. */
const TALL_BACK = 2.1;

/** The canvas or the picture, w by h, in the best quality that fits. Runs in the page. */
async function encode([what, w, h, max]) {
  const el = document.querySelector(what), c = Object.assign(document.createElement("canvas"), { width: w, height: h }), x = c.getContext("2d");
  if (el instanceof HTMLImageElement) await el.decode();
  x.imageSmoothingQuality = "high";
  x.drawImage(el, 0, 0, w, h);
  for (let q = 0.92; ; q -= 0.03) {
    const b = await new Promise((r) => c.toBlob(r, "image/webp", q));
    if (b.size > max && q > 0.3) continue;
    const s = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
    return { q, bytes: b.size, s };
  }
}

/**
 * The stills of one page. `url` is where it stands, `dir` its folder.
 * Its data are those that the build has: every call to /api/ goes unanswered.
 */
export async function takeStills(browser, url, dir) {
  const all = {}, files = {};
  const visit = async (still, w, h, live) => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    page.said = [];
    page.on("console", (m) => { if (/^(stage|photo) /.test(m.text())) page.said.push(m.text()); });
    page.on("pageerror", (e) => page.said.push(e.message));
    await page.route("**/api/**", (r) => r.fulfill({ status: 503, body: "" }));
    await page.addInitScript(([still, live]) => {
      window.__still = still;
      if (!live) return;
      const s = new CSSStyleSheet();
      s.replaceSync(`.v7 .live { inset: 0 auto auto 0; width: ${live[0]}px; height: ${live[1]}px }`);
      document.adoptedStyleSheets = [s];
    }, [still, live]);
    await page.goto(url, { waitUntil: "load" });
    await page.waitForSelector("[data-v7-page] h1");
    return page;
  };
  /** What a stage or a Photo says of itself once it is drawn, or why it is not. */
  const drawn = async (page, id) => {
    const at = await page.waitForFunction((id) => window.__stills?.[id], id, { timeout: 60_000 }).catch(() => null);
    if (!at || page.said.length) throw new Error(`${id} at ${url}: ${page.said.join(" · ") || "no picture came"}`);
    return at.jsonValue();
  };
  const write = async (page, id, name, what, w, h, max) => {
    const got = await page.evaluate(encode, [what, w, h, max]);
    if (got.bytes > max) throw new Error(`${name}.webp: ${got.bytes} bytes, more than ${max}`);
    files[`${name}.webp`] = Buffer.from(got.s.split(",")[1], "base64");
    console.log(`  ${name}.webp  ${w} by ${h}  ${got.bytes} bytes  quality ${got.q.toFixed(2)}`);
  };

  for (const [kind, w, h, still] of [["wide", 1600, 900, { pr: 2 }], ["tall", 800, 1000, { pr: 2, back: TALL_BACK }]]) {
    const page = await visit(still, w, h, [w, h]);
    for (const id of await page.$$eval("[data-stage]", (e) => e.map((x) => x.dataset.stage))) {
      const { t, back, M, places } = await drawn(page, id);
      await write(page, id, `${id}-${kind}`, `[data-stage="${id}"] canvas`, w, h, MAX[kind]);
      (all[id] ??= { t })[kind] = { src: `${id}-${kind}.webp`, w, h, back, M, places };
    }
    await page.close();
  }

  const pr = 1.5, page = await visit({ pr }, 1440, 900, null);
  for (const id of await page.$$eval("[data-photo]", (e) => e.map((x) => x.dataset.photo))) {
    const what = `[data-photo="${id}"]`;
    await page.locator(what).scrollIntoViewIfNeeded();
    const { w, h, data } = await drawn(page, id);
    if (!w || !h) throw new Error(`photo ${id}: it has no height yet, give it an aspect-ratio in page.css`);
    const W = Math.round(w * pr), H = Math.round(h * pr);
    await page.waitForFunction((what) => document.querySelector(what).src.startsWith("data:"), what);
    await write(page, id, id, what, W, H, MAX.photo);
    all[id] = { pr, data, wide: { src: `${id}.webp`, w: W, h: H } };
  }
  await page.close();
  if (!Object.keys(all).length) throw new Error(`${url} has neither a stage nor a Photo`);

  const out = join(dir, "stills"), names = Object.keys(files), n = (x) => (typeof x === "number" ? Number(x.toPrecision(7)) : x);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const f of names) writeFileSync(join(out, f), files[f]);
  const text = JSON.stringify(all, (k, v) => (Array.isArray(v) ? v.map(n) : v)).replace(/"src":"([^"]+)"/g, (_, f) => `"src":s${names.indexOf(f)}`);
  writeFileSync(join(out, "index.ts"), [
    "/** Written by scripts/take-stills.mjs. Do not edit it: take the stills again. */",
    'import { addStills } from "@/stage/stills";',
    ...names.map((f, i) => `import s${i} from "./${f}";`),
    "",
    `addStills(${text});`,
    "",
  ].join("\n"));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const only = process.argv.slice(2), server = createDistServer();
  await new Promise((r) => server.listen(0, r));
  const { browser } = await launchChromium({ gl: true });
  try {
    for (const { id, at, dir } of [...FOLDERS.filter((f) => f.id !== "sim"), ...SIMULATORS].filter((f) => !only.length || only.some((o) => o === f.id || f.id.startsWith(`${o}/`)))) {
      console.log(`${id}  ${at}`);
      await takeStills(browser, `http://localhost:${server.address().port}${at === "*" ? "/no/such/page" : at}`, dir);
    }
  } finally { await browser.close(); server.close(); }
  console.log("Now build again: the static files take the stills in.");
}
