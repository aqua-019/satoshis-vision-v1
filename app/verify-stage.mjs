#!/usr/bin/env node
/**
 * verify-stage.mjs: the pages in folders of src/v7, and the engine that draws their pictures.
 *
 * It walks over the folders by itself, so a new page is held without a line here:
 *
 *   §1  what stands in the files: no canvas, the stills with their size and weight, the rules of a sheet
 *   §2  each page with scripts blocked, and with reduced motion: the still, every word, the pins
 *   §3  each page's picture beside the mockup's, at the second of its still
 *   §4  each page while it moves, on a wide screen and on a phone: its console, its text over the picture
 *   §5  the engine, on the 404 page: when the still stays, when it rests, how many pixels, a lost context
 *   §6  the engine, on the probe (app/probe, which only this gate builds): from stage to stage, a long
 *       stage, a Photo whose data change, a page without a stage, a scene that fails
 *
 * Run from app/, after a build and against serve-dist on :4173:
 *   node verify-stage.mjs             everything
 *   node verify-stage.mjs node mine   these two pages alone
 *   node verify-stage.mjs engine      §5 and §6 alone; CI runs this and each page by itself
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BASE, covered, coveredAtAll, launchChromium, makeReporter } from './verify-lib.mjs';
import { FOLDERS } from './scripts/folders.mjs';
import { createDistServer } from './scripts/serve-dist.mjs';

const only = process.argv.slice(2), known = ['engine', ...FOLDERS.map((f) => f.id)], strange = only.filter((w) => !known.includes(w));
if (strange.length) { console.error(`❌ verify-stage knows ${known.join(', ')}, and not ${strange.join(', ')}`); process.exit(1); }
const asked = FOLDERS.filter((f) => !only.length || only.includes(f.id));

const APP = fileURLToPath(new URL('.', import.meta.url)), DIST = join(APP, 'dist'), MOCKUPS = join(APP, '../docs/v7-mockups/pages');
const R = makeReporter('verify-stage');
const read = (f) => readFileSync(f, 'utf8');
const url = (f) => BASE + (f.at === '*' ? '/no/such/page' : f.at);
/** The files that hold the stage, the engine or a scene, as this build named them. A scene is known by its shader, `scene` in a scene of points and `main` in one that draws itself: pages may share other files, too. */
const { chunks } = JSON.parse(read(join(APP, '.perf/bundle-graph.json')));
const holding = (re, text = /^/) => chunks.filter((c) => !c.isEntry && c.modules.some((m) => re.test(m)) && text.test(read(join(DIST, c.fileName)))).map((c) => `/${c.fileName}`);
const ENGINE = holding(/^src\/stage\/engine\.ts$/), OURS = holding(/^src\/(stage|v7\/\w+)\//), SCENES = holding(/^src\/v7\//, /\bvoid\s+(?:scene|main)\s*\(/);

const PHONE = { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true };

const { browser } = await launchChromium({ gl: true });
const tools = await browser.newPage();   // an empty page that decodes and measures pictures

/* ── one visit ─────────────────────────────────────────────────────────── */

/** Runs before the page: counts what is drawn, and notes what the stage's own files ask the browser for, and which of them. */
const watch = (ours) => {
  window.__drawn = 0; window.__asked = []; window.__shift = 0; window.__size = null;
  Error.stackTraceLimit = 40;
  const mine = () => { const s = new Error().stack; return ours.filter((f) => s.includes(f)); }, asks = (what, by) => { if (by.length) window.__asked.push({ what, by }); return by.length > 0; };
  for (const k of ['drawArrays', 'drawElements']) { const was = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...a) { window.__drawn++; window.__size ??= [this.canvas.width, this.canvas.height]; return was.apply(this, a); }; }
  // and what still stands of it: a timer that has not run out or been cleared, a worker that has not been ended
  const stands = (window.__stands = new Map());
  for (const k of ['setTimeout', 'setInterval', 'requestAnimationFrame']) {
    const was = window[k];
    window[k] = function (f, ...a) {
      const by = mine();
      asks(k, by);
      if (k === 'requestAnimationFrame' || !by.length) return was.call(this, f, ...a);
      const id = was.call(this, k === 'setInterval' || typeof f !== 'function' ? f : (...x) => { stands.delete(id); f.apply(window, x); }, ...a);
      stands.set(id, { what: k, by });
      return id;
    };
  }
  for (const k of ['clearTimeout', 'clearInterval']) { const was = window[k]; window[k] = function (id) { stands.delete(id); return was.call(this, id); }; }
  if (window.Worker) window.Worker = class extends window.Worker { constructor(...a) { super(...a); const by = mine(); if (by.length) stands.set(this, { what: 'Worker', by }); } terminate() { stands.delete(this); super.terminate(); } };
  const T = EventTarget.prototype, [on, off] = [T.addEventListener, T.removeEventListener], ears = (window.__ears = new Map());
  T.addEventListener = function (type, f, ...a) { const by = /scroll|wheel|touchmove/.test(type) ? mine() : []; if (asks(`listener on ${type}`, by)) ears.set(f, by); return on.call(this, type, f, ...a); };
  T.removeEventListener = function (type, f, ...a) { ears.delete(f); return off.call(this, type, f, ...a); };
  // what of the page changes its place. The header is the site's own: it finds other words when the feeds stay away.
  // hadRecentInput says nothing here: nobody has touched the page, and on an emulated phone it is true for half a second
  const ofPage = (n) => (n?.nodeType === 1 ? n : n?.parentElement)?.closest('[data-v7-page]');
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.sources.some((s) => ofPage(s.node))) window.__shift += e.value; }).observe({ type: 'layout-shift', buffered: true });
  // the reader goes to another tab, and comes back
  window.__hide = (yes) => { for (const [k, v] of [['visibilityState', yes ? 'hidden' : 'visible'], ['hidden', yes]]) Object.defineProperty(document, k, { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); };
  // what the engine holds on the graphics card, the pictures that it gave to a Photo, and the flat drawings
  const G = WebGL2RenderingContext.prototype, held = (window.__held = {});
  for (const k of ['Buffer', 'VertexArray', 'Program', 'Shader', 'Texture', 'Framebuffer']) {
    const [make, rid] = [G[`create${k}`], G[`delete${k}`]]; held[k] = 0;
    G[`create${k}`] = function (...a) { held[k]++; return make.apply(this, a); };
    G[`delete${k}`] = function (x) { if (x) held[k]--; return rid.call(this, x); };
  }
  window.__photos = 0; window.__drawings = 0;
  const [url, clear] = [HTMLCanvasElement.prototype.toDataURL, CanvasRenderingContext2D.prototype.clearRect];
  HTMLCanvasElement.prototype.toDataURL = function (...a) { window.__photos++; return url.apply(this, a); };
  CanvasRenderingContext2D.prototype.clearRect = function (...a) { window.__drawings++; return clear.apply(this, a); };
};

/**
 * A page of its own: `said` is what its console calls an error, `asked` what it fetched. /api/ fails, or
 * with `still` it never answers, and the page stays as the static file has it.
 */
async function visit(address, { width = 1440, height = 900, before = [], routes = [], ours = OURS, still = false, ...more } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, ...more }), page = await ctx.newPage();
  page.said = []; page.asked = [];
  page.on('console', (m) => { if (m.type() === 'error' && !(m.text().startsWith('Failed to load resource') && (m.location().url.includes('/api/') || m.location().url === address))) page.said.push(m.text()); });
  page.on('pageerror', (e) => page.said.push(String(e)));
  page.on('request', (r) => page.asked.push(new URL(r.url())));
  await page.route('**/api/**', (r) => (still ? undefined : r.fulfill({ status: 503, body: '' })));
  if (more.javaScriptEnabled !== false) await page.addInitScript(watch, ours);
  for (const [what, how] of routes) await page.route(what, how);
  for (const [fn, arg] of before) await page.addInitScript(fn, arg);
  await page.goto(address, { waitUntil: 'load' });
  await page.waitForSelector('[data-v7-page] h1').catch(() => { throw new Error(`no page of a folder stands at ${address}, or it failed: ${page.said.join(' | ') || 'the console is empty'}`); });
  return page;
}
/** As on a slow line: the fonts come only once the first text is painted. */
const LATE = [['**/fonts/*', async (r) => {
  await r.request().frame().waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0, null, { timeout: 60_000 }).catch(() => null);
  await r.continue().catch(() => null);
}]];
const close = (...pages) => Promise.all(pages.map((p) => p.context().close()));
const fetched = (page, files) => page.asked.filter((u) => files.includes(u.pathname)).map((u) => u.pathname);
/** The moving picture lies over the still. */
const live = (page) => page.waitForFunction(() => document.querySelector('[data-stage] canvas.on') && getComputedStyle(document.querySelector('[data-stage] canvas')).opacity === '1', null, { timeout: 60_000 });
/** The picture is drawn again, and is another one: some field of it gets lighter or darker. */
const moves = (page) => page.evaluate(async (fields) => {
  const f = new Function(`return ${fields}`)(), c = document.querySelector('[data-stage] canvas'), from = [window.__drawn, f(c).g];
  for (const end = performance.now() + 20_000; performance.now() < end;) {
    await new Promise((r) => setTimeout(r, 250));
    if (window.__drawn > from[0] && f(c).g.some((v, i) => Math.abs(v - from[1][i]) > 2)) return true;
  }
  return false;
}, String(fields));

/** Each pin of the still has its line. */
const posed = (page) => page.waitForFunction(() => document.querySelectorAll('[data-stage] .leads g').length >= document.querySelectorAll('[data-stage] [data-pin]').length, null, { timeout: 20_000 }).catch(() => null);
/** What stands on a stage: its still, its pins' ends, and whether a canvas is there. In the page. */
const stage = () => {
  const s = document.querySelector('[data-stage]'), img = s.querySelector('img'), a = img.getBoundingClientRect(), b = s.querySelector('.live').getBoundingClientRect();
  return {
    still: img.complete && img.naturalWidth > 0 && Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1 && getComputedStyle(img).visibility === 'visible',
    src: new URL(img.currentSrc || img.src).pathname, canvas: document.querySelectorAll('[data-stage] canvas').length, size: [b.width, b.height],
    ends: [...s.querySelectorAll('.leads g')].map((g) => (getComputedStyle(g).display === 'none' ? null : [...g.children].slice(1).map((c) => [+c.getAttribute('cx'), +c.getAttribute('cy')])[0])),
    pins: s.querySelectorAll('[data-pin]').length,
  };
};
const near = (a, b, by) => a.length === b.length && a.every((p, i) => (!p && !b[i]) || (p && b[i] && Math.hypot(p[0] - b[i][0], p[1] - b[i][1]) <= by));
const show = (ends) => ends.map((p) => (p ? p.map((v) => v.toFixed(1)).join(', ') : 'nowhere')).join(' · ');

/** Nothing is drawn in two seconds, nothing is asked for to draw it, and nobody listens to the scrolling. `of`: only what these files ask for counts, where another page is open by now, and no timer and no worker of theirs may still be there. */
const rests = async (p, of = null) => {
  await p.waitForFunction(() => { const [n, t] = [window.__drawn, performance.now()]; if (window.__was?.n !== n) window.__was = { n, t }; return t - window.__was.t > 300; }, null, { timeout: 20_000 }).catch(() => null);
  const look = () => p.evaluate((of) => { const counts = (by) => !of || by.some((f) => of.includes(f)), all = window.__asked.filter((a) => counts(a.by)); return [window.__drawn, all.length, all.slice(-3).map((a) => `${a.what} by ${a.by.join(' ')}`), [...window.__ears.values()].filter(counts).length, of ? [...window.__stands.values()].filter((a) => counts(a.by)).map((a) => `${a.what} by ${a.by.join(' ')}`) : []]; }, of);
  const from = await look();
  await p.waitForTimeout(2000);
  const now = await look();
  return { ok: now[0] === from[0] && now[1] === from[1] && !now[3] && !now[4].length, drawn: now[0] - from[0], asked: now[1] - from[1], last: now[2], ears: now[3], left: now[4] };
};

/** In the page: the cards of the stage that begin under the header's second row, even where its words leave them free. The page of an unknown address belongs to no section, so it has no such row. */
const tucked = () => {
  const row = document.querySelector('.n-row')?.getBoundingClientRect();
  if (!row) return document.querySelector('[data-v7-page="gap"]') ? [] : ['there is no second row'];
  return [...document.querySelectorAll('[data-stage] .over *')].filter((e) => { const r = e.getBoundingClientRect(); return e.checkVisibility() && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)' && r.width > 30 && r.width < 700 && r.top < row.bottom && r.bottom > row.top; }).map((e) => `${e.textContent.slice(0, 30)} by ${Math.round(row.bottom - e.getBoundingClientRect().top)} px`);
};

/* ── two measures of a picture ─────────────────────────────────────────── */

/**
 * 64 by 36 fields of a canvas with their mean brightness, and how much of 100 is lit: brighter than 96 of 255.
 * Of the mockup's 30 scenes at their stills between 3.6 and 52.4 are.
 */
const fields = (canvas) => {
  const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
  const x = c.getContext('2d'); x.drawImage(canvas, 0, 0);
  const px = x.getImageData(0, 0, c.width, c.height).data, g = new Array(64 * 36).fill(0), n = new Array(64 * 36).fill(0);
  let lit = 0;
  for (let j = 0, i = 0; j < c.height; j++) for (let k = 0; k < c.width; k++, i += 4) {
    const at = Math.floor((j * 36) / c.height) * 64 + Math.floor((k * 64) / c.width);
    g[at] += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]; n[at]++;
    if (Math.max(px[i], px[i + 1], px[i + 2]) > 96) lit++;
  }
  return { g: g.map((v, i) => v / n[i]), lit: (100 * lit) / (c.width * c.height), size: [c.width, c.height] };
};
/**
 * The share of the light above the ground that two pictures have at the same place. Measured on the 30
 * scenes: with the camera 3 % of the width further to the right it is at most .89, and without a part
 * that gives 12 % of the light at most .885.
 */
const SAME = 0.9;
function same(a, b) {
  const ground = [...a.g].sort((x, y) => x - y)[Math.floor(a.g.length / 10)];
  let lo = 0, hi = 0;
  a.g.forEach((v, i) => { const x = Math.max(0, v - ground), y = Math.max(0, b.g[i] - ground); lo += Math.min(x, y); hi += Math.max(x, y); });
  return hi ? lo / hi : 0;
}

/**
 * Every line of text that stands over a picture, and what is drawn behind it, read from the screen: the page
 * scrolls by once, its letters taken away, and the picture stands while each step is looked at in every theme.
 * The ground is the mean light of a field as high and as wide as the letters are. A line that comes and goes is
 * measured where it stands strongest. All other text is verify-contrast's, which sees the stills and not what
 * moves.
 */
async function legible(page, themes) {
  const found = themes.map(() => new Map()), wide = page.viewportSize().width;
  const css = await page.addStyleTag({ content: '[data-v7-page] * { -webkit-text-fill-color: transparent !important; transition: none !important; } [data-v7-page] svg text { fill: transparent !important; }' }).catch(() => null);
  if (!css) throw new Error('the page let no style in');
  await page.evaluate(reader, wide < 769);
  for (let y = 0; y !== null;) {
    y = await page.evaluate((to) => window.__text.go(to), y);
    for (const [i, theme] of themes.entries()) {
      const lines = (await page.evaluate((t) => window.__text.lines(t), theme)).filter((l) => l.shown > (found[i].get(l.key)?.shown ?? 0) + 0.01);
      if (!lines.length) break;
      const png = (await page.screenshot({ type: 'png' })).toString('base64');
      (await tools.evaluate(ratios, [png, wide, lines])).forEach((ratio, j) => found[i].set(lines[j].key, { ...lines[j], ratio }));
    }
  }
  await css.evaluate((e) => { e.remove(); window.__hide(false); });
  return found.map((all, i) => {
    const lines = [...all.values()];
    return {
      theme: themes[i], lines: lines.length, title: lines.some((l) => l.h1), worst: lines.reduce((a, b) => (b.ratio < a.ratio ? b : a), { ratio: 99, t: 'nothing' }),
      bad: lines.flatMap((l) => [...(l.ratio < 4.5 ? [`${l.t} (${l.ratio.toFixed(2)})`] : []), ...(l.size < 11.99 ? [`${l.t} (${l.size.toFixed(1)} px)`] : [])]),
    };
  });
}
/** In the page: `go` scrolls there, lets the picture stand and says where to go on; `lines` has the lines that are over a picture now. */
const reader = (phone) => {
  const box = phone ? document.scrollingElement : document.querySelector('main.main'), high = phone ? innerHeight - 80 : box.clientHeight, page = document.querySelector('[data-v7-page]');
  const frames = async (n) => { while (n--) await new Promise((r) => requestAnimationFrame(r)); };
  const strength = () => [...page.querySelectorAll('*')].map((e) => { const s = getComputedStyle(e); return (+s.opacity).toFixed(2) + s.visibility; }).join();
  // until nothing gets stronger or fainter within ten frames, 120 at most: some of it never stands still
  const calm = async () => { for (let n = 0, was = ''; n < 12; n++) { const now = strength(); if (now === was) return; was = now; await frames(10); } };
  window.__text = {
    async go(y) {
      window.__hide(false);
      box.scrollTo({ top: y, behavior: 'instant' });
      await frames(2);
      const max = box.scrollHeight - box.clientHeight, last = box.scrollTop >= max - 1;
      // on a long stage a line may follow the scroll late, a tenth of the way in each frame
      if (last && page.querySelector('.run')) await frames(40);
      if (!y || last) await calm();
      window.__hide(true);
      return last ? null : Math.min(max, y + high * 0.6);
    },
    lines(theme) {
      document.documentElement.dataset.theme = theme;
      const top = phone ? 0 : box.getBoundingClientRect().top, from = Math.max(top, 0), to = phone ? high : top + high, out = [];
      const pictures = [...document.querySelectorAll('[data-stage] .live, [data-photo]')].map((e) => e.getBoundingClientRect()), over = (r) => pictures.some((p) => r.right > p.left && r.left < p.right && r.bottom > p.top && r.top < p.bottom);
      const walk = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
      for (let n, i = 0; (n = walk.nextNode()); i++) {
        const el = n.parentElement;
        if (!n.nodeValue.trim() || el.closest('.sr-only, [aria-hidden="true"], :disabled, script, style, noscript') || !el.checkVisibility({ visibilityProperty: true })) continue;
        const cs = getComputedStyle(el), svg = el instanceof SVGElement;
        let shown = 1; for (let e = el; e; e = e.parentElement) shown *= +getComputedStyle(e).opacity;
        const size = parseFloat(cs.fontSize) * (svg ? Math.abs(el.getScreenCTM().a) : 1), range = document.createRange();
        range.selectNodeContents(n);
        [...range.getClientRects()].forEach((r, j) => {
          if (r.width > 1 && r.top >= from - 1 && r.bottom <= to + 1 && over(r)) out.push({ key: `${i}/${j}`, h1: !!el.closest('h1'), t: n.nodeValue.trim().slice(0, 32), x: r.x, y: r.y + (r.height - size) / 2, w: r.width, size, ink: svg ? cs.fill : cs.color, shown });
        });
      }
      return out;
    },
  };
};
/** For each line the lowest contrast of its letters, against the ground behind them. */
const ratios = async ([png, wide, lines]) => {
  const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob()), c = document.createElement('canvas'), z = img.width / wide;
  c.width = img.width; c.height = img.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), light = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lines.map((l) => {
    const [r, g, b, a = 1] = l.ink.match(/[\d.]+/g).map(Number), al = a * l.shown, n = Math.max(1, Math.round(l.w / l.size)), w = l.w / n;
    let ratio = 99;
    for (let i = 0; i < n; i++) {
      const px = x.getImageData(Math.floor((l.x + i * w) * z), Math.floor(l.y * z), Math.max(1, Math.round(w * z)), Math.max(1, Math.round(l.size * z))).data, ground = [0, 0, 0], ink = [0, 0, 0];
      // a faint ink is mixed with what is behind it as the browser does it: the values, and not their light
      for (let k = 0; k < px.length; k += 4) [r, g, b].forEach((v, j) => { ground[j] += lin(px[k + j]); ink[j] += lin(v * al + px[k + j] * (1 - al)); });
      const [A, B] = [ink, ground].map((m) => light(...m.map((v) => v / (px.length / 4))));
      ratio = Math.min(ratio, (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05));
    }
    return ratio;
  });
};

/* ── §1 ────────────────────────────────────────────────────────────────── */
R.group('§1 · the files');
R.ok(FOLDERS.some((f) => f.id === 'gap'), `pages in folders: ${FOLDERS.map((f) => f.id).join(', ')}`);
{
  // these three old pages have a canvas in their file, each its own; no page in a folder has, and no other
  const OLD = ['index.html', 'live/mempool/index.html', 'future/index.html'], files = new Set(FOLDERS.map((f) => f.file));
  const docs = readdirSync(DIST, { recursive: true }).map(String).filter((f) => f.endsWith('.html')), held = docs.filter((f) => read(join(DIST, f)).includes('<canvas'));
  R.ok(docs.length > 20 && held.every((f) => OLD.includes(f) && !files.has(f)), `of ${docs.length} static files none holds a canvas, but for the old pages' own (${held.join(', ')})`);
}
for (const f of asked) {
  const has = (name) => existsSync(join(f.dir, name)), css = has('page.css') ? read(join(f.dir, 'page.css')) : '', stills = readdirSync(f.dir, { recursive: true }).map(String).filter((n) => /(^|[\\/])stills[\\/][^\\/]+\.webp$/.test(n)); // in sim each simulator has its own
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').replace(/@layer frame, page;/, '');
  const foreign = [...rules.matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{/g)].flatMap((m) => m[1].split(/,(?![^(]*\))/)).map((s) => s.trim()).filter((s) => !new RegExp(`^(:root\\S* )?\\.p-${f.id}\\b`).test(s));
  R.ok(css.startsWith('@layer frame, page;') && /@layer page \{/.test(css) && !foreign.length, `${f.id}: page.css begins with the two layers, and each of its rules begins with .p-${f.id}`, foreign.slice(0, 5).join(' | '));
  const heavy = stills.map((n) => [n, readFileSync(join(f.dir, n)).length]).filter(([n, b]) => b > (/-wide\.webp$/.test(n) ? 90_000 : /-tall\.webp$/.test(n) ? 45_000 : 120_000));
  R.ok(stills.length > 0 && !heavy.length, `${f.id}: ${stills.length} stills, none heavier than 90 kB, 45 kB for a narrow screen`, heavy.join(' | '));
}

/* ── §2 to §4, page by page ────────────────────────────────────────────── */
const tmp = mkdtempSync(join(tmpdir(), 'v7-')), mockups = join(tmp, 'mockups.html');
if (asked.length) execFileSync(process.execPath, [join(MOCKUPS, 'build.mjs'), mockups]);

/** What has been redrawn since then has a mockup of its own, in one file, and its scene draws one exact picture by `at`. */
const NEWER = { peers: ['peers-galaxies/peers-galaxies.html', '__peers'] };
async function newer([file, name], [w, h], t) {
  const page = await browser.newPage({ viewport: { width: w, height: h + 90 }, deviceScaleFactor: 2 });
  await page.addInitScript(() => { window.__manual = true; });
  await page.goto(String(pathToFileURL(join(MOCKUPS, '..', file))));
  const got = await page.evaluate(async ([name, [w, h], t, fields]) => {
    const c = document.querySelector('canvas'); c.style.cssText = `width:${w}px;height:${h}px`;
    await document.fonts.ready;
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
    window[name].sky.at(t);
    return { ...new Function(`return ${fields}`)()(c), ends: [] };
  }, [name, [w, h], t, String(fields)]);
  await page.close();
  return got;
}
/** The mockup's page on a stage of w by h, at second t: its fields and the ends of its pins. */
async function mockup(id, [w, h], t) {
  if (NEWER[id]) return newer(NEWER[id], [w, h], t);
  const page = await browser.newPage({ viewport: { width: w, height: h + 90 } });
  await page.addInitScript(() => { window.__manual = true; window.__pr = 2; });
  await page.goto(`${pathToFileURL(mockups)}#${id}`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 60_000 });
  const got = await page.evaluate(([[w, h], t, fields]) => {
    App.cv.style.cssText = `width:${w}px;height:${h}px`; App.cur.stage.style.cssText = `width:${w}px;height:${h}px`;
    App.size(); __frame(t); __frame(t);
    return { ...new Function(`return ${fields}`)()(App.cv), ends: [...App.cur.leads.querySelectorAll('circle')].map((c) => (c.style.display === 'none' ? null : [+c.getAttribute('cx'), +c.getAttribute('cy')])) };
  }, [[w, h], t, String(fields)]);
  await page.close();
  return got;
}

/** What a reader has in front of them, block by block. The door at the end, too: far from the window it is not laid out, and has no words yet. */
const words = () => { document.querySelector('.n-door')?.style.setProperty('content-visibility', 'visible'); const t = document.querySelector('main').innerText; return t.split(/\n+/).map((s) => s.trim()).filter(Boolean); };

for (const f of asked) {
  R.group(`${f.id} · ${f.at === '*' ? 'every address that the site does not know' : f.at}`);
  const to = url(f);
  const [calm, one] = await Promise.all([
    visit(to, { reducedMotion: 'reduce', still: true }),
    // its camera stands otherwise on a stage of another shape, so it is looked at on one with the shape of its still
    visit(to, { ...(NEWER[f.id] ? { height: 864 } : {}), before: [[() => { window.__still = { pr: 2 }; }]] }),
  ]);

  // §2
  if (f.file) for (const width of [1440, 390]) {
    const [bare, run] = [await visit(to, { width, javaScriptEnabled: false }), width === 1440 ? calm : await visit(to, { width, reducedMotion: 'reduce', still: true })];
    const [s, a, b] = [await bare.evaluate(stage), await bare.evaluate(words), await run.evaluate(words)], lost = b.filter((t) => t.length > 24 && !/\d/.test(t) && !a.includes(t));
    R.ok(s.still && s.canvas === 0 && s.src.includes(width === 390 ? '-tall' : '-wide'), `§2 ${width} px, scripts blocked: the still stands (${s.src}), and no canvas`);
    // tabs stand open one below the other without a script, so there may be more lines than with one, and never fewer
    R.ok(a.length > 3 && a.length >= b.length && !lost.length, `§2 ${width} px, scripts blocked: the page has ${a.length} lines, no fewer than the ${b.length} that it has with a script, and every sentence of those`, JSON.stringify(lost.slice(0, 3)));
    await close(bare, ...(run === calm ? [] : [run]));
  }
  await one.waitForFunction((id) => window.__stills?.[id], f.id, { timeout: 60_000 }).catch(() => null);
  await posed(calm);
  const still = await calm.evaluate(stage), drawn = await one.evaluate(stage), pose = await one.evaluate((id) => window.__stills?.[id], f.id);
  R.ok(still.still && still.canvas === 0 && !fetched(calm, [...ENGINE, ...SCENES]).length, '§2 reduced motion: the still stands, and neither engine nor scene is fetched', JSON.stringify(still) + fetched(calm, [...ENGINE, ...SCENES]));
  // the stage is as high as the header leaves it, so it has another shape than the stills, and a still is cut to fit
  R.ok(still.pins === still.ends.length && near(still.ends, drawn.ends, 4), `§2 reduced motion: its ${still.pins} pins end where they do on the drawn picture, within 4 px (${show(still.ends)})`, show(drawn.ends));

  // §3
  if (!pose) R.ok(false, `§3 the engine drew nothing: ${one.said.join(' · ')}`);
  else {
    const has = (page) => page.evaluate((src) => new Function(`return ${src}`)()(document.querySelector('[data-stage] canvas')), String(fields));
    const mine = await has(one), file = await one.evaluate((src) => {
      const i = document.querySelector('[data-stage] img'), c = document.createElement('canvas'); c.width = i.clientWidth; c.height = i.clientHeight;
      const k = Math.max(c.width / i.naturalWidth, c.height / i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k;
      c.getContext('2d').drawImage(i, (c.width - w) / 2, (c.height - h) / 2, w, h);
      return new Function(`return ${src}`)()(c);
    }, String(fields));
    R.ok(mine.lit >= 2 && mine.lit <= 60, `§3 at second ${pose.t} between 2 and 60 of 100 points are lit: ${mine.lit.toFixed(1)}`);
    R.ok(same(mine, file) >= SAME, `§3 the still in the file is this picture: ${(100 * same(mine, file)).toFixed(1)} of 100 of its light, at least ${100 * SAME}. If not, take the stills again`);
    // a picture made of live data is held against the mockup with the mockup's: mockup.json has them, by the name of the stage
    const data = join(f.dir, 'mockup.json'), two = existsSync(data) ? await visit(to, { before: [[(d) => { window.__still = { pr: 2, data: d }; }, JSON.parse(read(data))]] }) : one;
    if (two !== one) await two.waitForFunction((id) => window.__stills?.[id], f.id, { timeout: 60_000 });
    const [here, ends, theirs] = [await has(two), (await two.evaluate(stage)).ends, await mockup(f.id, drawn.size.map(Math.round), pose.t)], like = same(theirs, here);
    R.ok(like >= SAME, `§3 ${(100 * like).toFixed(1)} of 100 of its light is where the mockup has it, at least ${100 * SAME} (${here.size.join(' by ')})`, `the mockup is ${theirs.size.join(' by ')}, ${theirs.lit.toFixed(1)} lit`);
    R.ok(ends.every((p) => !p || theirs.ends.some((q) => q && Math.hypot(p[0] - q[0], p[1] - q[1]) <= 3)), `§3 each pin ends where one of the mockup's does`, `${show(ends)}, the mockup's: ${show(theirs.ends)}`);
    if (two !== one) await close(two);
  }
  R.ok(!one.said.length && !calm.said.length, '§3 the console has no error, standing still', [...one.said, ...calm.said].slice(0, 3).join(' | '));
  const silent = await visit(to, { reducedMotion: 'reduce' }), wrongs = await coveredAtAll(silent);
  R.ok(!wrongs.length, "§4 from 820 to 1920 px wide, with the feeds silent: no word of the picture lies under the header's row, and its buttons stay in the window", wrongs.slice(0, 6).join(' | '));
  await close(calm, one, silent);

  // §4
  for (const [name, how] of [['1440 px', {}], ['a phone of 390 px', PHONE]]) {
    const page = await visit(to, { ...how, routes: LATE });
    const on = await live(page).then(() => true, () => false), go = on && await moves(page);
    await page.waitForFunction(() => document.fonts.status === 'loaded');
    R.ok(go && page.said.length === 0 && fetched(page, SCENES).length > 0, `§4 ${name}: the picture moves, a scene was fetched for it, and the console has no error`, page.said.slice(0, 3).join(' | '));
    const first = await page.evaluate(([engine]) => {
      const text = performance.getEntriesByName('first-contentful-paint')[0]?.startTime, files = performance.getEntriesByType('resource');
      return { text, engine: files.find((e) => e.name.endsWith(engine))?.startTime, late: files.filter((e) => e.name.includes('/fonts/') && e.responseEnd > text).length, shift: window.__shift };
    }, ENGINE);
    R.ok(first.text < first.engine, `§4 ${name}: its first text stands before the engine is asked for (${Math.round(first.text)} ms, ${Math.round(first.engine)} ms)`);
    R.ok(first.late > 1 && first.shift <= 0.005, `§4 ${name}: nothing moves its place while the page comes, though ${first.late} fonts come after the first text (${first.shift.toFixed(4)})`);
    const edges = await page.evaluate(() => ({ h1: document.querySelectorAll('h1#page-title').length, wide: Math.max(document.documentElement.scrollWidth - innerWidth, document.querySelector('main.main').scrollWidth - document.querySelector('main.main').clientWidth), over: [...document.querySelectorAll('[data-v7-page] *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) && !e.closest('.live, [data-wide]'); }).map((e) => `${e.tagName.toLowerCase()}.${e.className}`).slice(0, 4) }));
    R.ok(edges.h1 === 1 && edges.wide <= 1 && !edges.over.length, `§4 ${name}: one heading, and nothing reaches past the edge`, JSON.stringify(edges));
    // no feed answers here, and the picture stands where it does when they do
    const late = await page.waitForSelector('.n-late', { timeout: 20_000 }).then(() => true, () => false), under = await page.evaluate(covered), cards = await page.evaluate(tucked);
    R.ok(late && !under.length, `§4 ${name}: no word of the picture lies under the header's row, also when the feeds are silent${name === '1440 px' ? ', and its buttons stay in the window' : ''}`, under.join(' | ') || 'the header does not say that the numbers are late');
    R.ok(!cards.length, `§4 ${name}: and no card of the picture begins under the header's second row`, cards.join(' | '));
    for (const l of await legible(page, name === '1440 px' ? ['classic', 'indigo', 'phosphor'] : ['classic'])) {
      R.ok(l.title && !l.bad.length, `§4 ${name}, ${l.theme}: ${l.lines} lines of text, the headline among them, none under 12 px or under 4.5 to 1; the lowest has ${l.worst.ratio.toFixed(2)} (${l.worst.t})`, l.bad.slice(0, 5).join(' | '));
    }
    const foreign = page.asked.filter((u) => u.origin !== new URL(BASE).origin && u.protocol !== 'data:');
    R.ok(!foreign.length, `§4 ${name}: the browser speaks to the site alone (${page.asked.length} requests)`, foreign.slice(0, 3).join(' | '));
    await close(page);
  }
  for (const at of f.also) {
    const page = await visit(BASE + at, { before: [[() => { const all = (window.__stood = []); (function note() { const now = document.querySelector('[data-v7-page]')?.dataset.v7Page ?? 'none of them'; if (document.querySelector('main') && all.at(-1) !== now) all.push(now); requestAnimationFrame(note); })(); }]] });
    await live(page).catch(() => null);
    const stood = await page.evaluate(() => window.__stood);
    R.ok(stood.join() === f.id, `§4 at ${at} this page stands, too, and nothing else does while it comes`, stood.join(', then '));
    await close(page);
  }
}

/* ── §5 ────────────────────────────────────────────────────────────────── */
async function engine() {
  R.group('§5 · the engine, on the 404 page');
  const gap = url(FOLDERS.find((f) => f.id === 'gap'));

  // when the still stays
  const calm = await visit(gap, { reducedMotion: 'reduce' });
  await posed(calm);
  const at = await calm.evaluate(stage);
  let page;
  {
    const less = [() => { const was = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...a) { return kind === 'webgl2' ? null : was.call(this, kind, ...a); }; }];
    const save = [() => Object.defineProperty(Navigator.prototype, 'connection', { get: () => ({ saveData: true, addEventListener() {}, removeEventListener() {} }) })];
    const quiet = await Promise.all([less, save].map((b) => visit(gap, { before: [b] })));
    // they would have begun by now: a page that was opened after them has its picture
    await live(page = await visit(gap));
    for (const [i, name] of ['no WebGL2', 'saved data'].entries()) {
      await posed(quiet[i]);
      const s = await quiet[i].evaluate(stage), got = fetched(quiet[i], [...ENGINE, ...SCENES]);
      R.ok(s.still && s.canvas === 0 && !got.length && near(s.ends, at.ends, 0.1), `${name}: the still stands, neither engine nor scene is fetched, and the pin ends at ${show(s.ends)}`, JSON.stringify({ s, got }));
    }
    await close(calm, ...quiet);
  }

  // when it rests
  {
    await page.evaluate(() => window.__hide(true));
    const hidden = await rests(page);
    await page.evaluate(() => window.__hide(false));
    R.ok(hidden.ok && await moves(page), 'with the tab hidden nothing is drawn in two seconds, no timer is set and no frame asked for; afterwards it goes on', JSON.stringify(hidden));
    await page.evaluate(() => { const d = document.createElement('div'); d.id = 'below'; d.style.cssText = 'flex:none;height:3000px'; const m = document.querySelector('main.main'); m.append(d); m.scrollTo({ top: 2000, behavior: 'instant' }); });
    const past = await rests(page);
    await page.evaluate(() => document.querySelector('main.main').scrollTo({ top: 0, behavior: 'instant' }));
    R.ok(past.ok && await moves(page), 'with the stage scrolled out of view neither; afterwards it goes on', JSON.stringify(past));
    const heard = await page.evaluate(() => window.__asked.map((a) => a.what).filter((a) => a.startsWith('listener')));
    R.ok(!heard.length, 'the stage listens to no scrolling at all', heard.join(', '));
  }

  // a lost context
  {
    await page.evaluate(() => document.querySelector('[data-stage] canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await page.waitForFunction(() => !document.querySelector('[data-stage] canvas'), null, { timeout: 10_000 }).catch(() => null);
    const s = await page.evaluate(stage), idle = await rests(page);
    R.ok(s.still && s.canvas === 0 && near(s.ends, at.ends, 0.1) && idle.ok && !page.said.length, `after a lost context the page is whole: the still, the pin at ${show(s.ends)}, and nothing runs on`, JSON.stringify({ s, idle, said: page.said }));
    await close(page);
  }

  // how many pixels
  {
    // each of these screens has more points than its picture may have
    const wide = { width: 1760, height: 1000, deviceScaleFactor: 2 };
    const sizes = await Promise.all([['a wide screen', 3.2e6, wide, '?tier=high'], ['a phone', 1.4e6, PHONE, '?tier=mid'], ['a slow machine', 0.9e6, wide, '?tier=low']].map(async ([name, most, how, query]) => {
      const p = await visit(gap + query, how);
      await live(p);
      const [w, h] = await p.evaluate(() => window.__size);
      // frames that come late: every one takes 120 ms more
      const less = name !== 'a wide screen' || await p.evaluate(async (n) => {
        const c = document.querySelector('[data-stage] canvas');
        (function late() { for (const end = performance.now() + 120; performance.now() < end;); requestAnimationFrame(late); })();
        for (const end = performance.now() + 20_000; performance.now() < end;) { await new Promise((r) => setTimeout(r, 200)); if (c.width * c.height < n * 0.8) return c.width * c.height; }
        return 0;
      }, w * h);
      await close(p);
      return [name, most, w * h, less];
    }));
    for (const [name, most, n] of sizes) R.ok(Math.abs(n / most - 1) < 0.005, `${name} begins with ${(n / 1e6).toFixed(2)} million points of the ${most / 1e6} that it may have`);
    R.ok(sizes[0][3] > 0, `when frames come late the picture gets fewer: ${(sizes[0][3] / 1e6).toFixed(2)} million`);
  }
}

/* ── §6 ────────────────────────────────────────────────────────────────── */
async function probe() {
  R.group('§6 · the engine, on the probe');
  execFileSync(process.execPath, [join(APP, 'node_modules/vite/bin/vite.js'), 'build', '--config', 'probe/vite.config.mjs', '--logLevel', 'warn'], { cwd: APP, stdio: 'inherit' });
  const dir = join(APP, '.perf/probe'), server = createDistServer({ distDir: dir });
  await new Promise((r) => server.listen(0, r));
  const [LONG, PHOTO, FLAT] = ['/learn', '/operate/node', '/about/terms'], at = (path) => `http://localhost:${server.address().port}${path}`;
  const ours = readdirSync(join(dir, 'assets')).filter((n) => /^(?!index).*\.js$/.test(n)).map((n) => `/assets/${n}`);
  const open = (path, how) => visit(at(path), { ours, ...how });
  const go = (page, to) => page.evaluate((to) => document.querySelector(`main a[href="${to}"]`).click(), to);
  const press = (page, what) => page.click(`main [data-do="${what}"]`);
  const held = (page) => page.evaluate(() => Object.entries(window.__held).map(([k, n]) => `${n} ${k}`).join(', '));
  const pin = async (page) => (await page.evaluate(stage)).ends[0];
  /** The browser has shown the page twice, so whoever watches a size or what is in view has been told. */
  const shown = (page) => page.evaluate(() => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r))); }));
  /** The flat drawing is there, with its letters. The page asked for them first, so it has drawn again before this goes on. */
  const flat = async (page) => { await page.waitForFunction(() => window.__drawings > 0); await page.evaluate(() => document.fonts.ready.then(() => null)); await shown(page); };
  const scripts = (page) => [...new Set(page.asked.map((u) => u.pathname).filter((f) => f.endsWith('.js')))];
  /** What the page without a stage has by itself: these files may ask there for what they like. */
  const theirs = await (async () => { const page = await open(FLAT); await flat(page); const all = scripts(page); await close(page); return all; })();

  // from page to page
  {
    const page = await open(LONG);
    await live(page);
    const cv = await page.evaluateHandle(() => document.querySelector('[data-stage] canvas'));
    const same = () => page.evaluate((cv) => document.querySelector('[data-stage] canvas') === cv && document.querySelectorAll('canvas').length === 1, cv);
    /** Follows a link, and notes when the canvas moves, and then picture by picture, whose stage the canvas is on, whether it covers the still, and how much light stands above its ground, until `end`. */
    const way = (to, end) => page.evaluate(async ([to, end, src, cv]) => {
      const lit = new Function(`return ${src}`)(), over = new Function(`return ${end}`)(), out = [];
      const above = () => { const { g } = lit(cv), ground = [...g].sort((a, b) => a - b)[g.length >> 1]; return Math.round(g.reduce((a, v) => a + Math.max(0, v - ground), 0)); };
      const note = () => { const now = { stage: cv.closest('[data-stage]')?.dataset.stage, on: cv.classList.contains('on'), n: window.__drawn, g: above(), h1: document.querySelector('h1').textContent }; out.push(now); return now; };
      note();
      const moved = new MutationObserver(() => { if (cv.closest('[data-stage]')?.dataset.stage !== out.at(-1).stage) note(); });
      moved.observe(document.body, { childList: true, subtree: true });
      document.querySelector(`main a[href="${to}"]`).click();
      for (const stop = performance.now() + 60_000; performance.now() < stop;) { await new Promise((r) => requestAnimationFrame(r)); if (over(note(), out)) break; }
      moved.disconnect();
      return out;
    }, [to, String(end), String(fields), cv]);
    /** The canvas is on the stage `id`, the old picture is gone, and the new one has come to rest: four pictures, one drawn after the other, have the same light. */
    const came = (id) => `(now, all) => {
      const dark = all.findIndex((n) => n.stage === '${id}' && n.g < all[0].g * 0.2), last = dark < 0 ? [] : all.slice(dark).filter((n, i, rest) => n.n !== rest[i - 1]?.n).slice(-4);
      return now.on && last.length === 4 && last.every((n) => n.g > 1000 && Math.abs(n.g - now.g) < now.g * 0.04);
    }`;

    let send; const sent = new Promise((r) => { send = r; });
    await page.route('**/balls-*.js', async (r) => { await sent; await r.continue(); });
    const [from, ...out] = await way(PHOTO, `(now) => now.stage === 'balls' && !now.on`), there = out.filter((n) => n.stage === 'balls'), s = await page.evaluate(stage);
    R.ok(there.length > 0 && there[0].h1.startsWith('Balls') && there[0].on && there[0].g > from.g * 0.5 && there.at(-1).g < from.g * 0.2, 'to another stage: its text stands at once, and in it the old grains fly apart', JSON.stringify([from, ...there].slice(0, 9)));
    R.ok(s.still && await page.evaluate(() => getComputedStyle(document.querySelector('[data-stage] .leads')).opacity === '1') && s.ends[0], 'while its scene is on its way the new still stands, with its pin', JSON.stringify(s));
    send();
    await live(page);
    const canvas = [await same()], once = await held(page);

    // what is left there of the pages that had one: what the next page does itself is its own affair
    const own = scripts(page).filter((f) => !theirs.includes(f));
    await go(page, FLAT);
    await page.waitForFunction(() => !document.querySelector('[data-stage]') && window.__held.Buffer === 0, null, { timeout: 20_000 }).catch(() => null);
    const without = await held(page), idle = await rests(page, own);
    R.ok(/^0 Buffer, 0 VertexArray, 2 Program, 0 Shader/.test(without) && ['engine', 'balls', 'Stage'].every((k) => own.some((f) => f.includes(`/${k}-`))) && idle.ok, `on a page without a stage nothing of a scene is left, and none of the ${own.length} scripts of stage, engine and scene asks for anything or has a timer or a worker there (${without})`, JSON.stringify({ idle, own }));
    await go(page, PHOTO);
    await live(page);
    canvas.push(await same());
    const twice = await held(page);

    await way(LONG, came('long'));
    const back = await way(PHOTO, came('balls')), [dark, end] = [Math.min(...back.map((n) => n.g)), back.at(-1).g];
    R.ok(back.every((n) => n.on) && back[0].stage === 'long' && back[0].g > end * 0.5 && dark < end * 0.2, 'to a stage whose scene is there: the old grains fly apart, and out of the dark the new ones build its picture', back.map((n) => `${n.stage}${n.on ? '' : ' off'} ${n.g}`).join(' · '));
    canvas.push(await same());
    R.ok(canvas.every(Boolean), 'from one stage to another, over a page without one and back, the canvas is the same element, and there is one', canvas.join());
    R.ok(twice === once && await held(page) === once, `and the engine holds as much as the first time (${once})`, `${twice} | ${await held(page)}`);
    R.ok(!page.said.length, 'and the console has no error', page.said.slice(0, 3).join(' | '));
    await close(page);
  }

  // a long stage: its picture follows what is scrolled, and what stands beside its still does so, too
  const CALM = { reducedMotion: 'reduce' };
  for (const [name, how] of [['1440 px', {}], ['a phone of 390 px', PHONE], ['1440 px, reduced motion', CALM], ['a phone of 390 px, reduced motion', { ...PHONE, ...CALM }]]) {
    const page = await open(LONG, how);
    if (!how.reducedMotion) await live(page);
    const got = [], shares = [0, 0.25, 1, 0.25, 0];
    for (const share of shares) {
      const place = await page.evaluate((share) => {
        // it stays under the words of the header, which are in view at every width
        const box = innerWidth < 769 ? document.scrollingElement : document.querySelector('main.main'), run = document.querySelector('.run'), st = run.firstElementChild, edge = document.querySelector('.n-top').getBoundingClientRect().bottom;
        const top = run.getBoundingClientRect().top - edge + box.scrollTop, way = run.offsetHeight - st.offsetHeight;
        box.scrollTo({ top: Math.ceil(top + share * way), behavior: 'instant' });
        return { screens: way / st.offsetHeight, off: Math.round(st.getBoundingClientRect().top - edge) };
      }, share);
      await page.waitForFunction((share) => Math.abs(document.querySelector('[data-scroll]').dataset.scroll - share) < 0.002, share, { timeout: 15_000 }).catch(() => null);
      got.push({ ...place, scroll: Number(await page.evaluate(() => document.querySelector('[data-scroll]').dataset.scroll)) });
    }
    R.ok(got.every((g, i) => Math.abs(g.scroll - shares[i]) < 0.002 && Math.abs(g.off) <= 1 && Math.abs(g.screens - 11) < 0.01), `${name}: the stage stays for ${got[0].screens.toFixed(1)} screens, and \`scroll\` is ${got.map((g) => +g.scroll.toFixed(3)).join(', ')} there and back`, JSON.stringify(got));
    if (how.reducedMotion) {
      await page.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'flex:none;height:3000px'; document.querySelector('main.main').append(d); d.scrollIntoView({ block: 'end', behavior: 'instant' }); });
      const past = await rests(page);
      R.ok(past.ok && await page.evaluate(() => !document.querySelector('canvas')), `${name}: out of view it listens to the scrolling no more`, JSON.stringify(past));
    }
    await close(page);
  }

  // new data
  {
    const page = await open(PHOTO);
    await live(page);
    const photo = () => page.evaluate(() => ({ n: window.__photos, own: document.querySelector('[data-photo]').src.startsWith('data:') }));
    /** The page knows that the small picture is in view, or that it is not: it watches for that itself, and was there first. */
    const told = (yes) => page.evaluate((yes) => new Promise((r, fail) => { setTimeout(() => fail(new Error(`the photo did not come ${yes ? 'into' : 'out of'} sight`)), 15_000); new IntersectionObserver((l, o) => { if (l.at(-1).isIntersecting === yes) { o.disconnect(); setTimeout(r); } }).observe(document.querySelector('[data-photo]')); }), yes);
    const top = () => page.evaluate(() => document.querySelector('main.main').scrollTo({ top: 0, behavior: 'instant' }));
    const seen = async () => { await page.locator('[data-photo]').scrollIntoViewIfNeeded(); await told(true); return photo(); };
    /** It has a picture of its own, and the `n`th that was made. */
    const made = async (n) => { await page.waitForFunction((n) => window.__photos >= n && document.querySelector('[data-photo]').src.startsWith('data:'), n, { timeout: 20_000 }).catch(() => null); return photo(); };
    /** How much of 100 of the small picture is lit. */
    const lit = () => page.evaluate(async (src) => { const f = new Function(`return ${src}`)(), i = document.querySelector('[data-photo]'); await i.decode(); const c = Object.assign(document.createElement('canvas'), { width: i.naturalWidth, height: i.naturalHeight }); c.getContext('2d').drawImage(i, 0, 0); return f(c).lit; }, String(fields));
    const first = await seen(), three = await lit(), holds = await held(page);
    await press(page, 'more');
    const other = await made(1), five = await lit();
    await press(page, 'again'); const again = await seen();
    await top(); await told(false); const past = await seen();
    await press(page, 'back'); const old = await seen();
    // had one of these steps asked for a picture, it would have come before this one, because they come in their order
    await press(page, 'four'); const next = await made(2), four = await lit();
    R.ok(first.n === 0 && !first.own && other.n === 1 && other.own && Math.abs(five / three - 5 / 3) < 0.15, `a Photo with the data of its still is that still; with others it is drawn once more, with these (${three.toFixed(2)} and ${five.toFixed(2)} of 100 lit)`, JSON.stringify({ first, other }));
    R.ok([again, past].every((s) => s.n === 1 && s.own) && old.n === 1 && !old.own && next.n === 2 && Math.abs(four / three - 4 / 3) < 0.15, 'and not again: not when the page renders, not when it is seen again, and with the first data its still is back; the second picture is the one for the next new data', JSON.stringify({ again, past, old, next, four }));
    R.ok(await held(page) === holds, 'what it was drawn with is given back', `${holds} | ${await held(page)}`);

    await top();
    const runs = await moves(page), a = await pin(page);
    // the engine writes the lines of the pins and the size of its canvas, which gets fewer points where frames come late. All else in the page is React's
    await page.evaluate(() => { window.__dom = []; new MutationObserver((l) => { for (const m of l) if (!m.target.closest?.('.leads') && !(m.target.matches?.('[data-stage] canvas') && /^(width|height)$/.test(m.attributeName))) window.__dom.push(`${m.type} ${m.attributeName ?? ''} of ${m.target.nodeName}`); }).observe(document.querySelector('[data-v7-page]'), { subtree: true, childList: true, characterData: true, attributes: true }); });
    await press(page, 'lift');
    await page.waitForFunction((y) => Math.abs(document.querySelector('.leads circle').getAttribute('cy') - y) > 50, a[1], { timeout: 15_000 }).catch(() => null);
    const b = await pin(page), dom = await page.evaluate(() => window.__dom);
    R.ok(runs && a[1] - b[1] > 50 && !dom.length, `a value from useStage() is in the next picture (its point goes up from ${a[1].toFixed(0)} to ${b[1].toFixed(0)}), and nothing renders`, `the picture moved before: ${runs} · changes in the page: ${dom.join(', ')}`);
    await press(page, 'stage');
    await page.waitForFunction((x) => Math.abs(document.querySelector('.leads circle').getAttribute('cx') - x) > 50, b[0], { timeout: 15_000 }).catch(() => null);
    const c = await pin(page);
    R.ok(b[0] - c[0] > 50 && await held(page) === holds, `a stage with new data is built again with them (its first point goes from ${b[0].toFixed(0)} to ${c[0].toFixed(0)}), and the old points are given back`, await held(page));
    R.ok(!page.said.length, 'and the console has no error', page.said.slice(0, 3).join(' | '));
    await close(page);
  }

  /** The scene `balls` with something else in it. */
  const balls = (from, to) => ['**/balls-*.js', async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace(from, to) }); }];
  const says = async (page, start) => { for (const end = Date.now() + 20_000; Date.now() < end && !page.said.some((t) => t.startsWith(start));) await page.waitForTimeout(50); };

  // a scene that fails once its page has been left, while its grains fly apart in the next one
  {
    const page = await open(PHOTO, { routes: [balls(/\bstate\(([^)]*)\)\s*\{/, `state($1){if(!document.querySelector('[data-stage="balls"]'))throw new Error("my page is gone");`)] });
    await live(page);
    await go(page, LONG);
    await says(page, 'stage ');
    const on = await live(page).then(() => moves(page), () => false);
    R.ok(on && page.said.join() === 'stage balls: my page is gone', 'a scene that fails after its page was left has one line in the console, and the next page has its picture', JSON.stringify({ on, said: page.said }));
    await close(page);
  }

  // a scene that fails: in its shader, and when its points are made
  for (const [where, why, from, to] of [
    ['its shader', 'shader: ', 'void scene(', 'void scene(oops '],
    ['its build', 'no points', /\bbuild\((\w+),\s*(\w+)\)\s*\{/, 'build($1,$2){throw new Error("no points");'],
  ]) {
    const page = await open(PHOTO, { routes: [balls(from, to)] });
    const bad = () => page.said.filter((t) => !['stage balls: ', 'photo small: '].some((start) => t.startsWith(start + why)));
    await says(page, 'stage balls: ');
    await page.locator('[data-photo]').scrollIntoViewIfNeeded();
    await press(page, 'more');
    await says(page, 'photo small: ');
    const s = await page.evaluate(stage), own = await page.evaluate(() => document.querySelector('[data-photo]').src.startsWith('data:')), idle = await rests(page), left = await held(page);
    R.ok(s.still && s.canvas === 0 && s.ends[0] && !own && idle.ok && page.said.length === 2 && !bad().length && /^0 Buffer, 0 VertexArray, 2 Program, 0 Shader/.test(left),
      `a scene with an error in ${where} leaves the stills and nothing on the graphics card, with one line for each in the console (${page.said[0]})`, JSON.stringify({ s, own, left, said: page.said }));
    await go(page, LONG);
    R.ok(await live(page).then(() => true, () => false) && page.said.length === 2, 'and the next page has its picture', page.said.slice(2).join(' | '));
    await close(page);
  }

  // a page without a stage
  {
    const [page, small] = [await open(FLAT), await open(FLAT, PHONE)], drawn = () => page.evaluate(() => window.__drawings);
    // its letters may come after the first drawing, which is then made once more: it is counted from there
    await flat(page);
    const first = await drawn(), until = async (n) => { await page.waitForFunction((n) => window.__drawings >= n, first + n, { timeout: 10_000 }).catch(() => null); await shown(page); return (await drawn()) - first; };
    await press(page, 'again'); const got = [await until(0)];
    await press(page, 'more'); got.push(await until(1));
    await press(page, 'theme'); got.push(await until(2));
    await page.setViewportSize({ width: 1200, height: 900 }); got.push(await until(3));
    const idle = await rests(page), end = (await drawn()) - first;
    R.ok(first <= 2 && got.join() === '0,1,2,3' && end === 3 && idle.ok, 'a flat drawing is made once, and again for other data, another theme and another width; not when the page renders, and never in a loop', `${first}, then ${got.join()} and ${end} · ${JSON.stringify(idle)}`);
    R.ok(!page.asked.some((u) => /engine|scene|balls/.test(u.pathname)) && await page.evaluate(() => window.__held.Program === 0), 'and nothing of the engine is fetched for it');
    const css = await small.evaluate(() => { const g = (s) => getComputedStyle(document.querySelector(s)), m = document.scrollingElement; return { card: g('.card').padding, columns: g('.card .pad').gridTemplateColumns.split(' ').length, table: document.querySelector('.wide table').offsetWidth, past: m.scrollWidth - innerWidth }; });
    R.ok(css.card === '0px' && css.columns === 2 && css.table === 700 && css.past <= 0, 'on a phone a card, a grid and a table are as the page sets them, and nothing reaches past the edge', JSON.stringify(css));
    // the page goes from edge to edge and up to the words, so the row lies over it, and the door and the foot keep their distance by themselves
    const rooms = await Promise.all([page, small].map((p) => p.evaluate(() => {
      const main = document.querySelector('main.main'), [door, ...words] = ['.n-next', '.n-along', '.n-foot > :not(noscript)'].flatMap((s) => [...document.querySelectorAll(s)]).map((e) => { const b = e.getBoundingClientRect(); return Math.min(b.left, innerWidth - b.right); });
      return { begins: main.getBoundingClientRect().top - document.querySelector('.n-top').getBoundingClientRect().bottom, door, words: Math.min(...words), n: words.length, sideways: main.scrollWidth - main.clientWidth };
    })));
    R.ok(rooms.every((r, i) => Math.abs(r.begins) < 1 && Math.abs(r.door - [28, 16][i]) < 1 && r.words >= 14 && r.n > 5 && r.sideways === 0), `a page begins under the words of the header, the door stands ${rooms.map((r) => r.door).join(' and ')} px from the edge at 1200 and at 390 px, no word of it and of the foot nearer than ${rooms.map((r) => r.words).join(' and ')} px, and nothing can be pushed sideways`, JSON.stringify(rooms));
    R.ok(![...page.said, ...small.said].length, 'and the console has no error', [...page.said, ...small.said].slice(0, 3).join(' | '));
    await close(page, small);
  }
  server.close();
}

if (!only.length || only.includes('engine')) { await engine(); await probe(); }

rmSync(tmp, { recursive: true, force: true });
await browser.close();
process.exit(R.finish());
