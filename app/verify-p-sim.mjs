/**
 * verify-p-sim.mjs — one simulator, /learn/sim?p=<id>, and the frame that it stands in.
 *
 * It walks over every folder of src/v7/sim by itself, and holds each to the same things:
 *   it opens at its address with the title, the chip and the picture that the mockup has;
 *   it has the mockup's parts and controls, and as many labels, drawings and sources;
 *   what is written over the picture can be read while it moves, in all three themes;
 *   each control works with the keyboard alone, with motion and without, and by touch alone: what follows
 *   from one in the dock is read out, and one in the parts below changes something there or on the card;
 *   each fixed fact has a link and a day, and the link stands on the page;
 *   nothing of it goes on once it is left for a page with a picture of its own.
 * So a new simulator needs no line here. What only that one has to hold stands in a check.mjs in its
 * folder (decoy/ has one). Its default export is handed { R, open, load, mock, until, ready }. One with live
 * data exports `feeds` as well: (url) => the answer of that address of /api/. If its scene has live data,
 * a mockup.json beside it holds the mockup's, by the name of the stage, as verify-stage has it. One that
 * differs from the mockup on purpose exports `has` with what it has instead, and the reason beside it:
 * { parts: [titles], controls: [names], labels: n, drawings: n, sources: n }, or only some of them. Its
 * line then says what differs.
 *
 * WHAT IT DOES NOT SEE: a part of the picture that gives less than a tenth of its light may be missing, as
 * Time tide's boat may (the measure is verify-stage's); whether a text below the picture is faint
 * (verify-contrast looks at every ?p=, where nothing moves); whether a figure in a text is true; and a fact
 * that a sentence states without a link. The simulators that have no folder yet are held by verify-sims, and
 * nobody looks whether their text gets faint while they move.
 *
 *   npm run build, serve dist, VERIFY_BASE=http://localhost:4173 node verify-p-sim.mjs [id … | frame]
 */
// What one call takes. A simulator that takes much longer says so in the same words, in its check.mjs.
// ci-seconds: 45
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import * as P from './verify-contrast-page.mjs';
import { BASE, launchChromium, makeReporter, coveredAtAll } from './verify-lib.mjs';
import { SIMULATORS } from './scripts/folders.mjs';

const R = makeReporter('verify-p-sim'), APP = fileURLToPath(new URL('.', import.meta.url)), SIM = '/learn/sim';
const only = process.argv.slice(2), known = ['frame', ...SIMULATORS.map((s) => s.p)], strange = only.filter((w) => !known.includes(w));
if (strange.length) { console.error(`❌ verify-p-sim knows ${known.join(', ')}, and not ${strange.join(', ')}`); process.exit(1); }
const mine = SIMULATORS.filter((s) => !only.length || only.includes(s.p));
const until = (p) => p.then(() => true, () => false);
/** Where a page is so broken that a step cannot be done at all, that is one more line in red, and the rest is asked. */
const whole = (ok, f) => f().catch((e) => ok(false, 'every step of this gate can be done', e.message.split('\n').slice(0, 3).join(' ')));

const { browser } = await launchChromium({ gl: true });

/* ── the mockup ──────────────────────────────────────────────────────── */

const tmp = mkdtempSync(join(tmpdir(), 'sims-')), html = join(tmp, 'mockup.html');
/** What a file of the page says, without a browser. */
const load = async (file) => {
  const outfile = join(mkdtempSync(join(tmp, 'file-')), 'file.mjs');
  await build({ entryPoints: [file], bundle: true, outfile, format: 'esm', logLevel: 'error' });
  return import(pathToFileURL(outfile).href);
};
execFileSync(process.execPath, [join(APP, '../docs/v7-mockups/pages/build.mjs'), html]);
const mock = await browser.newPage({ viewport: { width: 1440, height: 900 } });
/** 64 by 36 fields of a picture with their mean light, and how much of 100 is lit, as verify-stage has it. */
const FIELDS = () => {
  window.__fields = (from, w = from.width, h = from.height) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d'), g = new Array(64 * 36).fill(0), n = new Array(64 * 36).fill(0);
    const [W, H] = [from.naturalWidth ?? w, from.naturalHeight ?? h], k = Math.max(w / W, h / H);
    c.drawImage(from, (w - W * k) / 2, (h - H * k) / 2, W * k, H * k);
    const px = c.getImageData(0, 0, w, h).data;
    let lit = 0;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const at = Math.floor((y * 36) / h) * 64 + Math.floor((x * 64) / w);
      g[at] += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
      n[at]++;
      if (Math.max(px[i], px[i + 1], px[i + 2]) > 96) lit++;
    }
    return { g: g.map((v, i) => v / n[i]), lit: (100 * lit) / (w * h) };
  };
};
/** What answers a hand: in the dock, and in the parts below it, where links and the list of the 21 are none of it. */
const CONTROLS = '.dock :is(button, input, select, a[href], [tabindex="0"]), .wrap :is(button, input, select, [tabindex="0"]):not(.more21 *)';
/** Each with its name: of a slider its label, of a row its first cell. */
const NAMED = (sel) => {
  window.__named = (root) => [...root.querySelectorAll(sel)].map((e) => [e, {
    says: (e.closest('label')?.querySelector('span') ?? e.cells?.[0] ?? e).textContent.replace(/\s+/g, ' ').trim() || '(no name)', slider: e.matches('[type="range"]'), below: !e.closest('.dock'),
  }]);
};
await mock.addInitScript(() => { window.__manual = true; window.__pr = 2; });
await mock.addInitScript(FIELDS);
await mock.addInitScript(NAMED, CONTROLS);
await mock.goto(`${pathToFileURL(html)}#simulators`);
await mock.waitForFunction(() => window.__ready, null, { timeout: 60_000 });
// each group of its pages has its names to itself, so the frame of the simulators is read once more, for the names that are asked for here
await mock.evaluate((text) => { window.__sims = (0, eval)(text); }, `(()=>{${['02-draw', '05-frame'].map((f) => readFileSync(join(APP, `../docs/v7-mockups/pages/src/sims/${f}.js`), 'utf8')).join('\n')}
  return { SIM, SID, GX, rng, lcg, onb, inb, dsc, nrm, VI, GO, WH, BL, GN, AM, RD, CY, stars, seg, cage, to }})()`);
/** The name of its stage. Time tide is the page's own, as in the mockup. */
const stageOf = (p) => (p === 'decoy' ? 'sim' : `sim-${p}`);
/** The page of a simulator in the mockup: its picture at the second of its still, its title and its chip, and what it has. */
const model = (name) => mock.evaluate((name) => {
  App.go(__sims.SID[__sims.SIM.findIndex((s) => s[0] === name)]);
  __frame(App.cur.still || 4);
  const r = App.cur.root, text = (e) => e.textContent.replace(/\s+/g, ' ').trim(), one = (q) => text(r.querySelector(q)), all = (q) => [...r.querySelectorAll(q)];
  return {
    pic: __fields(App.cv), w: App.cv.clientWidth, h: App.cv.clientHeight, title: one('h1'), chips: one('.chips'),
    has: {
      parts: all('.wrap h2').map(text), controls: __named(r).map(([, c]) => c.says),
      labels: all('.stage :is(.lab, .dmk)').filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).length, drawings: all('.wrap canvas').length, sources: all('.src a').length,
    },
  };
}, name);
/** How much of the light above the ground two pictures have at the same place, in parts of 100. verify-stage has measured what 90 lets through. */
const SAME = 90, alike = (a, b) => {
  const ground = [...a.g].sort((x, y) => x - y)[Math.floor(a.g.length / 10)];
  let lo = 0, hi = 0;
  a.g.forEach((v, i) => { const x = Math.max(0, v - ground), y = Math.max(0, b.g[i] - ground); lo += Math.min(x, y); hi += Math.max(x, y); });
  return hi ? (100 * lo) / hi : 0;
};

/* ── the page ────────────────────────────────────────────────────────── */

const errors = {};
/**
 * Here no graphics card draws, so a picture that moves needs the machine to itself: such a window opens once the one
 * before it is closed, and one simulator is looked at after the other. `most` is how many of each were ever there at once.
 */
const most = { simulators: 0, windows: 0 }, there = { simulators: 0, windows: 0 }, comes = (what) => { most[what] = Math.max(most[what], ++there[what]); }, goes = (what) => { there[what]--; };
let turn = Promise.resolve();
const myTurn = async () => {
  const before = turn;
  let done, late;
  turn = new Promise((r) => { done = r; });
  const came = await Promise.race([before.then(() => true), new Promise((r) => { late = setTimeout(r, 180_000, false); })]);
  clearTimeout(late);
  if (!came) { done(); throw new Error('a window that moves waits for one before it, and nobody has closed that'); }
  comes('windows');
  return () => { goes('windows'); done(); };
};
const stand = new Set();
/** Closes what is still open. A step that could not be done leaves its window behind, and the next one would wait for it. */
const shut = () => Promise.all([...stand].map((c) => c.close()));

/** `still`: the engine draws one picture and stops, with so many pixels for one, and of `data` if there are some. `size`: of the stage, as the mockup has it. `pace`: so many milliseconds more between two of its frames, so that it answers sooner here, where no graphics card draws. `before`: what is done to the page before it opens. */
const open = async (at, { width = 1440, height = 900, still = false, data, size, pace = 0, feeds, before, ...ctx } = {}) => {
  const done = still || ctx.reducedMotion === 'reduce' || ctx.javaScriptEnabled === false ? null : await myTurn();
  const own = await browser.newContext({ viewport: { width, height }, ...ctx });
  stand.add(own);
  own.once('close', () => { stand.delete(own); done?.(); });
  const page = await own.newPage(), said = (errors[at] ??= []);
  page.setDefaultTimeout(15_000);
  page.on('pageerror', (e) => said.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) said.push(m.text()); });
  page.scripts = new Set();
  page.on('request', (r) => {
    if (!/^(data|blob):/.test(r.url()) && new URL(r.url()).origin !== new URL(BASE).origin) said.push(`it asks another site: ${r.url()}`);
    const [, script] = /\/assets\/([\w.-]+)\.js$/.exec(r.url()) ?? [];
    if (script) page.scripts.add(script);
  });
  await page.route('**/api/**', (r) => { const a = feeds?.(new URL(r.request().url())); return a ? r.fulfill({ json: a }) : r.fulfill({ status: 503, body: '' }); });
  if (ctx.javaScriptEnabled !== false) await page.addInitScript(([still, data, size, pace]) => {
    if (still) window.__still = { pr: +still, data };
    if (size) { const s = new CSSStyleSheet(); s.replaceSync(`.v7 .live { inset: 0 auto auto 0; width: ${size[0]}px; height: ${size[1]}px }`); document.adoptedStyleSheets = [s]; }
    // what the card said each time that it was read out
    let was = '';
    window.__heard = [];
    new MutationObserver(() => {
      const card = document.querySelector('.dcard');
      if (!card) return;
      const says = [...card.children].filter((e) => e.getAttribute('aria-live') !== 'off').map((e) => e.textContent).join(' · ');
      if (says === was) return;
      was = says;
      if (card.getAttribute('aria-live') === 'polite') window.__heard.push(says);
    }).observe(document, { childList: true, characterData: true, subtree: true });
    // which script asked for a frame or for time, and when; and what of it still stands
    const w = window.__asked = { last: {}, standing: new Map(), workers: new Map() };
    Error.stackTraceLimit = 40;
    const by = () => { const names = [...new Set([...new Error().stack.matchAll(/\/assets\/([\w.-]+)\.js/g)].map((m) => m[1]))]; for (const n of names) w.last[n] = performance.now(); return names; };
    const { requestAnimationFrame: frame, cancelAnimationFrame: off, setTimeout: later, clearTimeout: never, setInterval: every, clearInterval: stop, Worker: Own } = window, due = new Map();
    window.setTimeout = (f, ...a) => { const id = later((...x) => { w.standing.delete(id); f.apply(window, x); }, ...a); w.standing.set(id, by()); return id; };
    window.clearTimeout = (id) => { w.standing.delete(id); never(id); };
    window.requestAnimationFrame = (f) => { by(); if (!pace) return frame(f); const id = later(() => due.set(id, frame((t) => { due.delete(id); f(t); })), pace); return id; };
    window.cancelAnimationFrame = (id) => { if (!pace) return off(id); never(id); off(due.get(id)); };
    window.setInterval = (...a) => { const id = every(...a); w.standing.set(id, by()); return id; };
    window.clearInterval = (id) => { w.standing.delete(id); stop(id); };
    if (Own) window.Worker = class extends Own { constructor(...a) { super(...a); w.workers.set(this, by()); } terminate() { w.workers.delete(this); super.terminate(); } };
    // of these scripts: which have a timer standing, which asked for a frame or for time in the last 1.2 seconds, and how many workers are theirs
    window.__runs = (own) => {
      const of = (names) => names.filter((n) => own.includes(n));
      return { timers: [...w.standing.values()].flatMap(of), frames: of(Object.keys(w.last)).filter((n) => performance.now() - w.last[n] < 1200), workers: [...w.workers.values()].filter((names) => of(names).length).length };
    };
  }, [still, data, size, pace]);
  if (still) await page.addInitScript(FIELDS);
  await page.addInitScript(NAMED, CONTROLS);
  await before?.(page);
  await page.goto(BASE + at, { waitUntil: 'load' });
  return page;
};
/** The page itself. The static one that stands before it has a headline as well, and between the two there is none: this one is React's. */
const inView = (page) => until(page.waitForFunction(() => Object.keys(document.querySelector('.v7 h1#page-title') ?? {}).some((k) => k.startsWith('__react')), null, { timeout: 15_000 }));
/** Its controls answer: the picture stands or moves, and what hangs on it has its place. */
const ready = (page) => until(page.waitForFunction(() => document.querySelector('.play[data-still], .stage canvas.on') || window.__stills, null, { timeout: 60_000 }));
/** To another address without loading the page anew, as a link does it. */
const go = (page, at) => page.evaluate((at) => { history.pushState(null, '', at); dispatchEvent(new PopStateEvent('popstate')); }, at);

/** Texts under 12 px, and what stands out to the side. */
const badly = (page) => page.evaluate(() => {
  const out = [], all = [...document.querySelectorAll('.v7, .v7 *')].filter((e) => !e.closest('.sr-only, .sim-frame') && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
  for (const e of all) {
    const r = e.getBoundingClientRect(), own = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
    if (own && parseFloat(getComputedStyle(e).fontSize) < 12) out.push(`${getComputedStyle(e).fontSize}: ${e.outerHTML.slice(0, 90)}`);
    if (!e.closest('.live, .lab, .dmk, svg') && r.width && (r.right > innerWidth + 0.5 || r.left < -0.5)) out.push(`out to the side: ${e.outerHTML.slice(0, 90)}`);
  }
  return out;
});

/** What the shared gates asked of the old page (verify-future 17 and 18), for as long as the old one stands: words, or where a link leads. */
const TOLD = { ...Object.fromEntries(['fcmp', 'carrot', 'seraphis', 'jamtis'].map((id) => [id, ['no date set|BETA']])), stressnet: [null, '/operate/superstress'] };

/** Does what is done now make the card say something else, and is that read out? A slider may say its new value itself. */
const speaks = async (page, act, slider) => {
  const [n, says] = await page.evaluate((i) => [window.__heard.length, i === undefined ? null : window.__c[i].getAttribute('aria-valuetext')], slider);
  await act();
  return until(page.waitForFunction(([n, says, i]) => window.__heard.length > n || (says !== null && window.__c[i].getAttribute('aria-valuetext') !== says), [n, says, slider], { timeout: 5000 }));
};
/** And one below the stage: does it change something there, a word, a drawing or which one is picked, or what the card says? */
const changes = async (page, act, timeout) => {
  await page.evaluate(async () => {
    window.__look = () => [...document.querySelectorAll('.wrap')].map((w) => w.innerHTML + [...w.querySelectorAll('canvas')].map((c) => c.toDataURL())).join();
    // a drawing comes when it is seen, and that is no answer to the hand
    for (let i = 0, was; i < 40 && was !== (window.__was = __look()); i++) { was = window.__was; await new Promise((r) => { setTimeout(r, 150); }); }
    window.__n = window.__heard.length;
  });
  await act();
  return until(page.waitForFunction(() => window.__heard.length > window.__n || __look() !== window.__was, null, { timeout, polling: 100 }));
};
/** The controls, in their order. */
const controls = (page) => page.evaluate(() => { const all = __named(document); window.__c = all.map(([e]) => e); return all.map(([, c]) => c); });
const holds = (page, i) => page.evaluate((i) => window.__c[i].getAttribute('aria-pressed') === 'true' || window.__c[i].disabled, i);

/** Works every control with the keys alone. What did not go well, and how many things of the picture can be picked. */
async function byKeys(page) {
  const list = await controls(page), wrong = [], met = new Set(), later = [];
  let picks = 0, been = false;
  const use = async (i, again) => {
    const { slider, says, below } = list[i], act = async () => {
      if (!slider) return page.keyboard.press(i % 2 ? 'Space' : 'Enter');
      // one step may be too small for other words
      const end = await page.evaluate((i) => window.__c[i].value === window.__c[i].max, i);
      for (let j = 0; j < 5; j++) await page.keyboard.press(end ? 'ArrowLeft' : 'ArrowRight');
    };
    if (!below) { if (!await speaks(page, act, slider ? i : undefined)) wrong.push(`“${says}” says nothing`); }
    else if (!await changes(page, act, again ? 5000 : 2000)) { if (again) wrong.push(`“${says}” changes nothing`); else later.push(i); } // the row that is picked already
    if (!await page.evaluate((i) => document.activeElement === window.__c[i], i)) wrong.push(`“${says}” loses the focus`);
  };
  await page.locator('#main').focus();
  for (let k = 0; k < 120; k++) {
    await page.keyboard.press('Tab');
    const at = await page.evaluate(() => { const e = document.activeElement; return { i: window.__c.indexOf(e), spot: !!e.closest('.spots'), stage: !!e.closest('.stage') }; });
    if (been && !at.stage && !list.some((c, i) => c.below && !met.has(i))) break;
    been ||= at.stage;
    if (at.spot && !picks) {
      const names = await page.$$eval('.spots button', (all) => all.map((e) => e.getAttribute('aria-label')));
      picks = names.length;
      for (let j = 1; j <= names.length; j++) {
        await page.keyboard.press('ArrowRight');
        const now = await page.evaluate(() => document.activeElement.getAttribute('aria-label'));
        if (!now || now !== names[j % names.length]) { wrong.push(`an arrow key in the picture leads to “${now}” and not to “${names[j % names.length]}”`); break; }
      }
      if (!await speaks(page, () => page.keyboard.press('Enter'))) wrong.push('picking in the picture says nothing');
    }
    if (at.i < 0 || met.has(at.i)) continue;
    met.add(at.i);
    if (await holds(page, at.i)) later.push(at.i); else await use(at.i);
  }
  for (const i of [...later]) if (!await holds(page, i)) { await page.evaluate((i) => window.__c[i].focus(), i); await use(i, true); }
  list.forEach((c, i) => { if (!met.has(i)) wrong.push(`“${c.says}” cannot be reached`); });
  return { n: list.length, picks, wrong };
}

/** Where a thing of the picture can be pointed at that is not picked already, and that no other part of the page lies over. */
const inPicture = (page) => page.$$eval('.spots button', (all) => {
  window.scrollTo(0, 0);
  document.getElementById('main').scrollTo(0, 0);
  const free = all.map((e) => { if (e.matches('[data-off], [data-on]')) return null; const b = e.getBoundingClientRect(), p = [b.x + b.width / 2, b.y + b.height / 2]; return document.elementFromPoint(...p)?.closest('.play') && !document.elementFromPoint(...p).closest('.dock, .dcard, .pin, a, button') ? p : null; });
  return free.length ? free.findLast(Boolean) ?? 'none' : null;
});

/** Works every control with a finger. */
async function byTouch(page) {
  const list = await controls(page), wrong = [], later = [];
  const use = async (i, again) => {
    const { slider, says, below } = list[i], e = page.locator(CONTROLS).nth(i), b = slider && await e.boundingBox();
    const act = () => e.tap({ timeout: 5000, ...(b ? { position: { x: b.width * 0.8, y: b.height / 2 } } : {}) }).catch((x) => wrong.push(`“${says}” cannot be tapped: ${x.message.split('\n')[0]}`));
    if (!below) { if (!await speaks(page, act, b ? i : undefined)) wrong.push(`“${says}” says nothing`); return; }
    await e.scrollIntoViewIfNeeded();
    if (!await changes(page, act, again ? 5000 : 2000)) { if (again) wrong.push(`“${says}” changes nothing`); else later.push(i); }
  };
  for (let i = 0; i < list.length; i++) if (await holds(page, i)) later.push(i); else await use(i);
  for (const i of [...later]) if (!await holds(page, i)) await use(i, true);
  const at = await inPicture(page);
  if (at === 'none') wrong.push('nothing of the picture can be tapped');
  else if (at && !await speaks(page, () => page.touchscreen.tap(...at))) wrong.push('a tap on the picture says nothing');
  return wrong;
}

/** The words over the picture, at two moments in each theme: those that are too faint or too small there. */
async function overPicture(at) {
  const bad = new Set();
  let least = Infinity;
  for (const width of P.WIDTHS) {
    const p = await P.openContext(browser, width, { motion: true });
    const jump = () => p.page.clock.fastForward(400); // one picture, and the scene is as much further as it can be in one
    await P.visit(p, BASE, at);
    await p.page.clock.runFor(1600); // the stage waits for the first text, or for 90 frames
    for (const end = Date.now() + 60_000; Date.now() < end && !await p.page.$('.stage canvas.on');) await jump();
    const runs = await p.page.$('.stage canvas.on');
    let n = 0;
    if (!runs) bad.add(`${width} px: no picture has come`);
    for (const theme of runs ? P.THEMES : []) for (let k = 0; k < 2; k++) {
      await jump();
      await jump();
      await p.page.evaluate((t) => window.__text.theme(t), theme);
      await P.rest(p);
      const { texts } = await P.measure(p, '.play');
      n += texts.length;
      for (const t of texts) if (P.faint(t) || P.small(t)) bad.add(`${width} px ${theme} “${t.text.slice(0, 40)}” ${t.fs.toFixed(1)} px, ${t.ratio?.toFixed(2)} to 1`);
    }
    least = Math.min(least, n);
    await p.ctx.close();
  }
  return { n: least, bad: [...bad] };
}

/** The page that a simulator is left for. It has a stage of its own, and that moves. */
const NEXT = '/about/sources';
/** The scripts that it has. Asked for once, and before another window that moves is open. */
let theirs;
const meet = async () => {
  if (theirs) return;
  const next = await open(NEXT), moves = await until(next.waitForSelector('.stage canvas.on', { timeout: 60_000 }));
  await next.context().close();
  if (!moves) throw new Error(`no picture moves at ${NEXT}, so nobody can tell whose frames are asked for there`);
  theirs = next.scripts;
};
/** The scripts of a page that the next one does not have. What one of them asks for there belongs to the page that was left. */
const ownOf = (page) => [...page.scripts].filter((n) => !theirs.has(n));
/** Nothing of a simulator is left on the next page: not its stage, no timer, no worker, and no script of it asks for a frame or for time. What the next page itself does there is its own affair. */
const stops = async (page, stage) => {
  const own = ownOf(page);
  if (!own.some((n) => /^(form|sim-old)-/.test(n))) return `its scripts cannot be told from those of ${NEXT}: ${own.join(', ')}`;
  await go(page, NEXT);
  const left = await until(page.waitForFunction(([own, stage]) => {
    const is = window.__left = { ...window.__runs(own), stage: document.querySelectorAll(`[data-stage="${stage}"], .art.proto`).length, next: document.querySelectorAll('[data-stage]').length };
    return is.next > 0 && !is.stage && !is.timers.length && !is.frames.length && !is.workers;
  }, [own, stage], { timeout: 12_000 }));
  return left ? '' : page.evaluate(() => JSON.stringify(window.__left));
};

/* ── every simulator that has a folder ───────────────────────────────── */

if (!only.includes('frame')) R.ok(mine.length > 0, `${mine.length} in folders: ${mine.map((s) => s.p).join(', ')}`);
const { SIMS } = await load(join(APP, 'src/v7/sim/list.ts'));
const ask = async ({ p, at, dir }, ok) => {
  const check = existsSync(join(dir, 'check.mjs')) ? await import(pathToFileURL(join(dir, 'check.mjs')).href) : {}, { feeds } = check;
  const { name } = SIMS.find((s) => s.id === p), m = await model(name), facts = existsSync(join(dir, 'facts.ts')) ? Object.entries(await load(join(dir, 'facts.ts'))) : [];

  await meet();
  for (const look of [
    async () => {
      const page = await open(at, { still: 2, size: [m.w, m.h], feeds });
      await inView(page);
      const is = await page.evaluate(() => {
        const one = (q) => (document.querySelector(q)?.textContent ?? '').replace(/\s+/g, ' ').trim(), t = document.querySelector('h1#page-title').cloneNode(true), ear = t.querySelector('.sr-only');
        ear?.remove();
        const here = [...document.querySelectorAll('.more21 a')];
        return { h1: document.querySelectorAll('h1').length, name: ear?.textContent, title: t.textContent.replace(/\s+/g, ' ').trim(), chips: [...document.querySelectorAll('.chips > *')].filter((e) => e.checkVisibility()).map((e) => e.textContent).join(' '), list: here.length, on: here.filter((a) => a.getAttribute('aria-current') === 'page').map((a) => a.getAttribute('href')) };
      });
      ok(is.h1 === 1 && is.name === `${name}: ` && is.title === m.title && is.list === 21 && is.on.join() === at, 'it opens at its address with the title of the mockup, and in the list of the 21 it is the one that is open', JSON.stringify(is));
      ok(is.chips === m.chips && is.chips.length > 0, `its chip says “${m.chips}”`, is.chips);
      const mockup = join(dir, 'mockup.json'), drawn = async (page) => (await until(page.waitForFunction((id) => window.__stills?.[id], stageOf(p), { timeout: 60_000 }))
        ? page.evaluate(() => { const c = document.querySelector('[data-stage] canvas'); return [__fields(c), __fields(document.querySelector('[data-stage] img'), c.width, c.height)]; }) : null);
      // the still was taken while no feed answered, and a picture of live data is held against the mockup's with the mockup's
      const mute = feeds ? await open(at, { still: 2, size: [m.w, m.h] }) : page, two = existsSync(mockup) ? await open(at, { still: 2, data: JSON.parse(readFileSync(mockup, 'utf8')), size: [m.w, m.h], feeds }) : mute;
      const own = await drawn(mute), [pic] = (two === mute ? own : await drawn(two)) ?? [];
      ok(pic?.lit >= 2 && pic.lit <= 60 && alike(m.pic, pic) >= SAME, `its picture is the mockup's: ${pic ? alike(m.pic, pic).toFixed(1) : 0} of 100 of the light is at the same place, at least ${SAME}, and ${pic?.lit.toFixed(1)} of 100 points are lit`);
      ok(own && alike(...own) >= SAME, `its still is this picture${feeds ? ', as it is while no feed answers' : ''}: ${own ? alike(...own).toFixed(1) : 0} of 100. If not, take the stills again`);
      for (const extra of new Set([mute, two])) if (extra !== page) await extra.context().close();

      const other = Object.keys(check.has ?? {}), due = { ...m.has, ...check.has }, here = { controls: (await controls(page)).map((c) => c.says), ...await page.evaluate(() => {
        const all = (q) => [...document.querySelectorAll(q)];
        return { parts: all('.wrap h2').map((e) => e.textContent.replace(/\s+/g, ' ').trim()), labels: all('.stage :is(.lab, .dmk)').filter((e) => e.checkVisibility({ visibilityProperty: true })).length, drawings: all('.wrap .cv').length, sources: all('.src a').length };
      }) }, less = Object.keys(due).filter((k) => (Array.isArray(here[k]) ? !Array.isArray(due[k]) || due[k].join('|') !== here[k].join('|') : !(here[k] >= due[k])));
      ok(!less.length, `it has the mockup's ${m.has.parts.length} parts and ${m.has.controls.length} controls, by name, and at least its ${m.has.labels} labels, ${m.has.drawings} drawings and ${m.has.sources} sources${other.length ? `, but on purpose ${other.map((k) => `${k} ${JSON.stringify(due[k])} and not ${JSON.stringify(m.has[k])}`).join(', ')}` : ''}`, less.map((k) => `${k}: ${JSON.stringify(here[k])}, and there ${JSON.stringify(due[k])}`).join('\n     '));

      const sources = await page.$$eval('.src a', (all) => all.map((a) => a.href)), strange = sources.filter((s) => !facts.some(([, f]) => URL.canParse(f?.href) && new URL(f.href).href === s));
      const links = await page.$$eval('main a[href]', (all) => all.map((a) => a.href)), bare = facts.filter(([, f]) => !/^https:\/\//.test(f?.href) || !/^\d{4}(-\d\d){0,2}$/.test(f?.day) || !links.includes(new URL(f.href).href));
      ok(!bare.length && !strange.length, `${facts.length} fixed facts, each with a link that stands on the page and with its day, and no source that is none of them`, [...bare.map(([k, f]) => `${k}: ${JSON.stringify(f)}`), ...strange.map((s) => `not in facts.ts: ${s}`)].join(', '));

      // what is drawn below comes when it is seen, and nothing makes room for it then
      const boxes = page.locator('.wrap .cv'), n = await boxes.count(), high = () => page.$$eval('.wrap .cv', (all) => all.map((e) => Math.round(e.getBoundingClientRect().height)).join()), before = await high(), empty = [];
      for (let i = 0; i < n; i++) {
        await boxes.nth(i).evaluate((e) => e.scrollIntoView({ block: 'center' }));
        if (!await until(page.waitForFunction((i) => { const c = document.querySelectorAll('.wrap .cv')[i].querySelector('canvas'); return c?.width && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, k) => k % 4 === 3 && v); }, i, { timeout: 8000 }))) empty.push(await boxes.nth(i).getAttribute('aria-label') ?? i);
      }
      const after = await high();
      ok(!empty.length && before === after, `${n} drawings below, each where its place was kept`, `empty: ${empty.join(', ')} · heights ${before} → ${after}`);
      const bad = await badly(page);
      ok(!bad.length, '1440 px: no text is under 12 px, and nothing stands out to the side', bad.slice(0, 5).join('\n     '));
      await page.context().close();
    },
    async () => {
      const page = await open(at, { pace: 250, feeds });
      await page.waitForSelector(`[data-stage="${stageOf(p)}"] canvas.on`, { timeout: 60_000 }).catch(() => {});
      const { n, picks, wrong } = await byKeys(page), runs = await page.locator('.stage canvas.on').count();
      ok(runs === 1 && n > 0 && !wrong.length, `with motion, its ${n} controls${picks ? ` and the ${picks} things in its picture` : ''} work with the keyboard alone, and what follows is read out, or seen in the parts below`, wrong.join(' · ') || `${runs} pictures, ${n} controls`);
      const on = await stops(page, stageOf(p));
      ok(!on, 'left for a page whose own picture moves it stops: its stage is gone, and no frame, no timer and no worker of it is left', on);
      await page.context().close();
    },
    async () => {
      const page = await open(at, { reducedMotion: 'reduce', feeds });
      await inView(page);
      await until(page.waitForSelector('.play[data-still]', { timeout: 15_000 }));
      // nothing of it waits any more once it has found out that the picture stands, and the pointer has to find what is there now
      await until(page.waitForFunction((own) => !window.__runs(own).timers.length, ownOf(page), { timeout: 5000 }));
      const thing = await inPicture(page), hit = !thing || (thing !== 'none' && await speaks(page, () => page.mouse.click(...thing)));
      const { n, picks, wrong } = await byKeys(page), runs = await page.locator('.stage canvas').count() + await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
      if (!hit) wrong.push('a click on the picture says nothing');
      ok(runs === 0 && n > 0 && !wrong.length && /still picture/i.test(await page.locator('.chips').innerText()), `with reduced motion the picture stands and says so, and all ${n} controls${picks ? ` and the ${picks} things` : ''} work as well`, wrong.join(' · ') || `${runs} pictures or animations run`);
      await page.context().close();
    },
    async () => {
      const page = await open(at, { width: 390, height: 844, hasTouch: true, isMobile: true, pace: 250, feeds });
      await page.waitForSelector(`[data-stage="${stageOf(p)}"] canvas.on`, { timeout: 60_000 }).catch(() => {});
      const wrong = await byTouch(page), bad = await badly(page), runs = await page.locator('.stage canvas.on').count();
      ok(runs === 1 && !wrong.length, '390 px, with motion: every control works by touch alone, and what follows is read out, or seen in the parts below', wrong.join(' · ') || `${runs} pictures`);
      ok(!bad.length, '390 px: no text is under 12 px, and nothing stands out to the side', bad.slice(0, 5).join('\n     '));
      await page.context().close();
    },
    async () => {
      const page = await open(at, { reducedMotion: 'reduce' }), 
        // the name of the great light begins below the letters of the row there, in the free part of a link's 44 px, and can be read whole
        wrong = (await coveredAtAll(page)).filter((w) => !(p === 'lighthouse' && w === '1024 by 768: all miners'));
      ok(!wrong.length, 'from 820 to 1920 px wide, with the feeds silent, no word of the picture lies under the header\'s row, and its buttons stay in the window', wrong.slice(0, 6).join(' | '));
      await page.context().close();
    },
  ]) { await whole(ok, look); await shut(); }
  const { n, bad } = await overPicture(at);
  ok(n >= 24 && !bad.length, `while it moves, what is written over the picture can be read (at least ${n} looks at each of 390 and 1440 px, in three themes)`, bad.slice(0, 5).join('\n     '));
  await whole(ok, async () => check.default?.({ R: { ok }, open: (o) => open(at, { feeds, ...o }), load: (f) => load(join(dir, f)), mock, until, ready }));
  const said = errors[at] ?? [];
  ok(!said.length, 'no error on the way', said.slice(0, 5).join('\n     '));
};
for (const s of mine) {
  R.group(`${SIMS.find((x) => x.id === s.p).name} · ?p=${s.p}`);
  const ok = (is, what, more) => R.ok(is, `${s.p}: ${what}`, more);
  comes('simulators');
  await whole(ok, () => ask(s, ok));
  await shut();
  goes('simulators');
}
if (mine.length) R.ok(most.simulators === 1 && most.windows === 1, 'one simulator was open at a time, and of its windows one that moves', JSON.stringify(most));

/* ── what they share ─────────────────────────────────────────────────── */

const frame = async () => {
  R.group('the frame');
  const near = (a, b) => (typeof a === 'number' ? Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a)) : typeof a === 'string' ? a === b : Array.isArray(a) && a.length === b?.length && a.every((x, i) => near(x, b[i])));
  /** Draws with everything that the scenes share, and gives all the numbers back. */
  const draw = (g) => {
    const out = [], r = g.rng(5), q = g.lcg(47), G = { pt: (...a) => out.push(a.flat()) }, c = (f) => [f, 1 - f, 0.5];
    out.push(Array.from({ length: 40 }, () => q()), g.onb(r, 9), g.inb(r, 9), g.dsc(r, 9), g.nrm([3, 4, 12]), [g.VI, g.GO, g.WH, g.BL, g.GN, g.AM, g.RD, g.CY].flat());
    g.stars(G, r, 6, 30); g.stars(G, r, 6, 30, { z: 2000, w: 900, y: -40, h: 700 });
    g.seg(G, r, [1, 2, 3], [40, 50, 60], 20, c, 1.5, 3, 7, 4); g.cage(G, r, 1, 2, 3, 40, 50, 60, 5, [1, 0.5, 0.2], 1.4, 2, 8);
    return out;
  };
  const theirs = await mock.evaluate((draw) => ({ GX: __sims.GX, all: (0, eval)(`(${draw})`)(__sims) }), String(draw));
  const gx = await load(join(APP, 'src/v7/sim/gx.ts')), random = await load(join(APP, 'src/v7/sim/random.ts')), ours = draw({ ...gx, ...random });
  R.ok(gx.GX === theirs.GX && ours.length > 140 && near(ours, theirs.all), `the seeds, the shapes and the shader's helpers give the numbers of the mockup (${ours.flat(9).length} of them)`, `GX the same: ${gx.GX === theirs.GX} · draws ${ours.length} and ${theirs.all.length}, the first that differs: ${ours.findIndex((o, i) => !near(o, theirs.all[i]))}`);
  const eased = await mock.evaluate(() => { window.__film = true; const A = { k: 0 }; for (let i = 0; i < 30; i++) __sims.to(A, 'k', 1, 0.05); window.__film = false; return A.k; });
  const glides = (fps) => { const g = gx.glide(); let k = 0; for (let i = 0; i <= fps / 2; i++) { g.begin({ t: i / fps, moving: true }); k = g.to('k', i ? 1 : 0, 0.05); } return k; };
  R.ok([60, 120, 20].every((fps) => Math.abs(glides(fps) - eased) < 1e-6), `a value that eases has come as far after half a second as in the mockup (${eased.toFixed(3)}), on a slow screen and on a fast one`, [60, 120, 20].map(glides).join(', '));

  const wall = await open(`${SIM}?p=${encodeURIComponent('<img src=x onerror=alert(1)>')}`, { still: true });
  await inView(wall);
  const none = await wall.evaluate(() => ({ h1: document.querySelector('h1#page-title').innerText.replace(/\s+/g, ' '), says: document.querySelector('.over').innerText, list: document.querySelectorAll('.simlist a').length, sim: document.querySelectorAll('.art.proto, .play').length, img: document.querySelectorAll('.over img[src="x"]').length }));
  R.ok(/no machine by that name/i.test(none.h1) && none.says.includes('%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E') && none.list === 21 && !none.sim && !none.img, 'a name that there is no simulator of is named as it was asked for, over the wall of the 21, and opens no other', JSON.stringify(none));
  // names that every object has are none either
  const taken = [];
  for (const p of ['constructor', 'toString', '__proto__']) {
    await go(wall, `${SIM}?p=${p}`);
    if (!await until(wall.waitForFunction((p) => /no machine by that name/i.test(document.querySelector('h1#page-title')?.textContent) && document.querySelector('.over .lede')?.textContent.includes(`“${p}”`) && document.querySelectorAll('.simlist a').length === 21, p, { timeout: 5000 }))) taken.push(p);
  }
  R.ok(!taken.length, 'nor is one that every object in JavaScript knows', taken.join(', '));
  await wall.context().close();

  // the script of a simulator is late, or does not come at all
  let come, hits = 0;
  const held = new Promise((r) => { come = r; }), late = await open(SIM, { before: (p) => p.route('**/assets/form-*.js', async (r) => { hits++; await held; await r.continue(); }) });
  // React has gone over what stands round it by then, and has left the static page alone
  await until(late.waitForFunction(() => { const e = document.querySelector('[data-v7-page] > div'); return !e || Object.keys(e).some((k) => k.startsWith('__react')); }, null, { timeout: 15_000 }));
  const meanwhile = await late.evaluate(() => /^Time tide: /.test(document.querySelector('h1#page-title')?.textContent) && /No guess yet/.test(document.querySelector('.dcard')?.textContent) && document.querySelector('.live img')?.naturalWidth > 0 && !document.querySelector('.stage canvas'));
  come();
  const then = await until(late.waitForSelector('.stage canvas.on', { timeout: 60_000 })) && await speaks(late, () => late.getByRole('button', { name: 'Cast again' }).click());
  R.ok(hits > 0 && meanwhile && then, 'while its script is on the way the static page stands, and then it works', `asked for ${hits} times · stood ${meanwhile} · works ${then}`);
  await late.context().close();
  const before = errors[SIM].length, off = await open(SIM, { before: (p) => p.route('**/assets/form-*.js', (r) => r.abort()) });
  const told = await until(off.waitForFunction(() => document.querySelector('h1#page-title')?.textContent === 'Time tide did not come.' && document.querySelector('.v7 a[href="/learn/simulators"]') && [...document.querySelectorAll('nav')].some((n) => !n.closest('main') && n.checkVisibility()), null, { timeout: 15_000 }));
  await off.unroute('**/assets/form-*.js');
  R.ok(told && await until(off.getByRole('button', { name: 'Load it again' }).click()) && await until(off.waitForFunction(() => /^Time tide: /.test(document.querySelector('h1#page-title')?.textContent), null, { timeout: 15_000 })), 'one whose script does not come says so, with the site round it, and can be loaded again', `said so: ${told}`);
  await off.context().close();
  errors[SIM].length = before; // what React says of the script that did not come

  const still = [], six = [];
  const cut = (script) => (p) => p.route(script, (r) => r.abort());
  const bare = (p) => p.addInitScript(() => { const { getContext } = HTMLCanvasElement.prototype; HTMLCanvasElement.prototype.getContext = function (kind, ...a) { return kind === 'webgl2' ? null : getContext.call(this, kind, ...a); }; });
  await Promise.all([['1440 px, no scene', cut('**/assets/scene-*.js'), {}], ['390 px, no engine', cut('**/assets/engine-*.js'), { width: 390, height: 844, hasTouch: true, isMobile: true }], ['1440 px, no WebGL2', bare, {}]].map(async ([what, before, o]) => {
    const at = `${SIM}?p=decoy`, page = await open(at, { ...o, before });
    const says = await until(page.waitForFunction(() => document.querySelector('.play[data-still]') && document.querySelector('.chip.stands').checkVisibility(), null, { timeout: 15_000 }));
    await page.getByRole('button', { name: 'Show me' }).click();
    const ring = await until(page.waitForFunction(() => { const e = document.querySelector('.spots [data-on]'); return e && getComputedStyle(e).boxShadow !== 'none'; }, null, { timeout: 5000 }));
    if (!says || !ring) still.push(`${what}: says so ${says}, ring ${ring}`);
    // no simulator with that many places has a folder yet, so this one is given those of Assembly line
    if (o.width) six.push(...await page.evaluate(() => {
      const seg = document.querySelector('.dock .seg'), all = ['Whole line', '1 Amount', '2 Ring', '3 Two boxes', '4 Range', '5 Seal'].map((t) => Object.assign(seg.firstElementChild.cloneNode(), { textContent: t }));
      seg.replaceChildren(...all);
      return all.filter((b) => b.getBoundingClientRect().right > innerWidth - 16 || b.scrollHeight > b.clientHeight + 1).map((b) => b.textContent);
    }), ...await badly(page));
    errors[at] = (errors[at] ?? []).filter((e) => !/^stage sim: /.test(e)); // what the ground says of it
    await page.context().close();
  }));
  R.ok(!still.length, 'where the scene or the engine does not come, or there is no WebGL2, the picture stands and says so, and a ring shows what the light would have shown', still.join(' · '));
  R.ok(!six.length, '390 px: six places to choose from, as Assembly line will have them, go on in a second line and not out to the side', six.join(' · '));

  const old = SIMS.filter((s) => !SIMULATORS.some((m) => m.p === s.id)), page = await open(SIM);
  await inView(page);
  R.ok(/^Time tide: /.test(await page.locator('h1').textContent()), 'without a name it is Time tide');
  const load0 = await page.evaluate(() => (window.__same = Math.random()));
  const there = (s) => until(page.waitForFunction(([name, href]) => document.querySelector('h1#page-title')?.textContent.startsWith(name) && document.querySelector('.more21 a[aria-current="page"]')?.getAttribute('href') === href, [s.name, s.href], { timeout: 15_000 }));
  const top = () => until(page.waitForFunction(() => document.getElementById('main').scrollTop < 2 && window.scrollY < 2, null, { timeout: 4000 }));
  const next = old[0] ?? SIMS[1];
  await page.locator(`.more21 a[href="${next.href}"]`).click();
  const came = await there(next) && await top() && await page.evaluate(() => document.activeElement.id === 'main');
  await page.locator('.more21 a[aria-current="page"]').scrollIntoViewIfNeeded();
  await page.locator('.more21 a[aria-current="page"]').click();
  const up = await top();
  await page.goBack();
  R.ok(came && up && await there(SIMS[0]) && await page.evaluate((n) => window.__same === n, load0), 'the list leads from one to the next, to its top, and back again, and the page is not loaded anew', `came ${came}, to its top ${up}`);
  await page.context().close();

  if (old.length) await meet();
  for (const width of old.length ? [1440, 390] : []) {
    const page = await open(old[0].href, { width, ...(width < 700 ? { height: 844, hasTouch: true, isMobile: true } : {}) }), wrong = [], lost = [];
    for (const s of old) {
      if (s !== old[0]) await go(page, s.href);
      if (!await until(page.waitForFunction(({ name, what, href }) => {
        const h = document.querySelector('h1#page-title'), art = document.querySelector('.sim-frame .art.proto');
        return h?.textContent === `${name} ${what}` && /model, not live data/i.test(document.querySelector('.old .chips').textContent) && art?.getBoundingClientRect().height > 400 && document.querySelector('.more21 a[aria-current="page"]')?.getAttribute('href') === href && document.querySelectorAll('.art.proto').length === 1;
      }, s, { timeout: wrong.length ? 3000 : 15_000 }))) wrong.push(s.id);
      const bad = await badly(page);
      if (bad.length) wrong.push(`${s.id}: ${bad[0]}`);
      if (TOLD[s.id] && !await page.evaluate(([words, link]) => { const e = document.querySelector('.sim-frame'); return link ? !!e.querySelector(`a[href="${link}"]`) : new RegExp(words, 'i').test(e.textContent); }, TOLD[s.id])) lost.push(s.id);
    }
    R.ok(!wrong.length, `${width} px: the ${old.length} that have no folder yet stand in the frame as they were, one after the other`, wrong.join('\n     '));
    if (old.some((s) => TOLD[s.id])) R.ok(!lost.length, `${width} px: of these, what belongs to the upgrade says that it has no date yet, and the stress test leads to the Superstress hub`, lost.join(', '));
    const on = await stops(page);
    R.ok(!on, `${width} px: and none of them goes on when it is left`, on);
    await page.context().close();
  }

  // of the old twenty this one has a live figure
  if (old.some((s) => s.id === 'auction')) {
    const at = `${SIM}?p=auction`, rows = [1, 2, 3].map((i) => ({ txid: `${i}`.repeat(64), blob_size: 1500, fee: 3e7, fee_rate: 20_000, receive_time: Math.floor(Date.now() / 1000) - 60, first_seen_here: null, ring_size: 16, input_count: 1, output_count: 2 }));
    const of = (a) => ({ pool_list: 'ok', recent_txs: rows, bytes_total: null, fee_histogram: null, median_fee_rate: null, oldest_tx_age_seconds: null, projected_block: null, ...a });
    const depth = async (page, want) => await until(page.waitForFunction((w) => [...document.querySelectorAll('.sim-frame .stat')].find((e) => /^mempool depth/i.test(e.textContent))?.querySelector('.val').textContent === w, want, { timeout: 15_000 })) || off.push(want);
    const off = [];
    let pool = of({ tx_count: 2500, pool_complete: false });
    const [page, none] = await Promise.all([open(at, { feeds: (u) => (u.pathname === '/api/xmr/mempool' ? pool : undefined) }), open(at, { feeds: (u) => (u.pathname === '/api/xmr/mempool' ? of({ tx_count: null, pool_list: 'unavailable', recent_txs: null }) : undefined), still: true })]);
    await depth(page, '2500 tx');
    pool = of({ tx_count: null, pool_complete: false });
    await depth(page, '— tx');
    pool = of({ tx_count: 3 });
    await depth(page, '3 tx');
    for (let i = 0; i < 2; i++) await until(none.waitForResponse('**/api/xmr/mempool')); // before the first of them it is a dash anyhow
    await depth(none, '— tx');
    R.ok(!off.length, 'the depth in the fee auction is what the route knows of the pool: a part, a number in doubt, all of it, or nothing', `not seen: ${off.join(', ')}`);
    await Promise.all([page, none].map((p) => p.context().close()));
  }

  const marks = (page) => page.$$eval('.stage :is(.lab, .dmk)', (all) => all.filter((e) => e.checkVisibility()).map((e) => { const b = e.getBoundingClientRect(), s = e.closest('.stage').getBoundingClientRect(); return [e.textContent, Math.round(b.x - s.x), Math.round(b.y - s.y)]; }));
  // the still is as high as the stage at 1440 px, and as wide at 1760
  for (const [width, height] of [[390, 844], [1440, 1000], [1760, 900]]) {
    const [page, calm] = await Promise.all([open(SIM, { width, height, javaScriptEnabled: false }), open(SIM, { width, height, reducedMotion: 'reduce' })]);
    await ready(calm);
    const [a, b] = [await marks(page), await marks(calm)];
    if (width > 900) R.ok(a.length === 4 && b.length === 4 && a.every(([t, x, y], i) => t === b[i][0] && Math.hypot(x - b[i][1], y - b[i][2]) < 2), `${width} px, without a script: the words on the picture stand where a script has them`, `${a.join(' · ')} | ${b.join(' · ')}`);
    await calm.context().close();
    const is = await page.evaluate(() => ({ text: document.querySelector('.v7').innerText.replace(/\s+/g, ' '), chips: document.querySelector('.chips').innerText, drawings: [...document.querySelectorAll('.cv')].map((e) => getComputedStyle(e, '::before').content.length > 20 && getComputedStyle(e, '::before').content.includes(e.getAttribute('aria-label').slice(0, 20))), img: document.querySelector('.live img')?.naturalWidth, list: document.querySelectorAll('.more21 a').length, hidden: [...document.querySelectorAll('.v7 :is(h1, h2, p, b, span, a, button)')].filter((e) => e.textContent.trim() && !e.closest('.sr-only, .lab, .dmk, .spots') && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map((e) => e.outerHTML.slice(0, 80)) }));
    R.ok(is.img > 700 && is.list === 21 && !is.hidden.length && /still picture/i.test(is.chips) && is.drawings.join() === 'true,true,true' && ['One of these 16 is yours.', 'No guess yet', 'Cast again', 'Why the choice matters', 'The curve in the wallet'].every((t) => is.text.includes(t)), `${width} px, without a script: the still and its chip, the card, the parts below with a description for each drawing, and the 21 are there`, `${is.img} · ${is.chips} · ${is.drawings} · ${is.list} · ${is.hidden.slice(0, 3).join(' ')}`);
    const added = await page.evaluate(() => ['.dock', '.d-say', '.chip.here'].map((q) => getComputedStyle(document.querySelector(q), '::after').content));
    R.ok(/need JavaScript/.test(added[0]) && /nothing here answers/.test(added[1]) && /when this page was built/.test(added[2]), `${width} px, without a script: the dock and the card say that nothing answers, and the chip where the figures come from`, added.join(' · '));
    const bad = await badly(page);
    R.ok(!bad.length, `${width} px, without a script: no text is under 12 px, and nothing stands out to the side`, bad.slice(0, 5).join('\n     '));
    await page.context().close();
  }
  const said = Object.entries(errors).filter(([at]) => !mine.some((s) => s.at === at)).flatMap(([at, e]) => e.map((x) => `${at}: ${x}`));
  R.ok(!said.length, 'no error on the way', said.slice(0, 5).join('\n     '));
};
if (!only.length || only.includes('frame')) await whole(R.ok, frame);

await browser.close();
rmSync(tmp, { recursive: true, force: true });
process.exit(R.finish());
