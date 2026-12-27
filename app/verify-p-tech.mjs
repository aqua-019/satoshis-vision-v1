/* verify-p-tech.mjs — /monero/tech, the page folder `tech` (V7, XMRIRISH-20261226-64).

   §1 without scripts: every line and every table stands there, at 390 and 1,440 px, and no live figure does
   §2 the picture: its two states and its four parts, by keyboard alone, by touch alone, read out, with a still
      picture and with a moving one, and readable in all three themes also where verify-contrast does not look
   §3 the bytes, put together once more from the fields of the payment: each with its value and its part, by
      keyboard, pointer and touch, in the map as it is painted and in the scene that ships
   §4 the live figures: two answers of the node, a tip that moves on, falls silent or never comes, a node that is
      silent; the daily facts with other values, with none, and with the script for them not coming; the drawings
      without theirs
   §5 the fixed facts, counted: each with its day, also in words, and its link; what is random says MODEL
   §6 the new coins of each year against Monero's own formula, and each column against the lines beside it
   §7 the payment opens in the mempool, and no address holds its id
   §8 the layout at 390, 1,440 and 1,760 px, on a sharp screen, and the headline while its fonts are on the way

   Blind to: whether a source says what the page says of it, whether the picture is beautiful, and what the node
   and the daily facts really answer today. The emission's answer is made by the route's own code, the rest by
   verify-mm-page's made-up node.

   Run against the built site: npm run build, node scripts/serve-dist.mjs, node verify-p-tech.mjs */
// ci-seconds: 97
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BASE, launchChromium } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';
import { handler, txIn, world } from './verify-mm-page.mjs';
import * as P from './verify-contrast-page.mjs';
import { R as AT } from './scripts/routes.mjs';
import { rng } from './src/stage/geo.ts';
import { YEARS } from './src/v7/overview/shared/years.ts';
import { runs, towers } from './src/v7/tech/bytes.ts';
import { A_YEAR, FACTS } from './src/v7/tech/facts.ts';

const { handleEmission } = createRequire(import.meta.url)('../api/xmr.js');
const COPY = JSON.parse(readFileSync(new URL('./src/updates/snapshot/updates.json', import.meta.url), 'utf8'));
const R = makeReporter('verify-p-tech');
const { browser } = await launchChromium({ gl: true });
const PATH = `${AT.MONERO}/tech`, ID = '08cef678e63e81960cd7569314bf268792411fc3bf429af7a2c786ea50207a3e', BLOCK = 3_836_454;
const whole = (n) => Math.round(n).toLocaleString('en-US');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** The words in which a day may stand on the page: as exactly as its attribute has it, or by its month. */
const words = (day) => {
  const [y, m, d] = day.slice(0, 10).split('-'), M = MONTH[m - 1], short = `${Number(d)} ${M?.slice(0, 3)} ${y}`;
  return !m ? [y] : !d ? [`${M} ${y}`] : [`${Number(d)} ${M} ${y}`, `${M} ${y}`, short, `${short}, ${day.slice(11, 16)} UTC`];
};

/* The payment as the chain has it, read on 26 Dec 2026, in the order in which Monero sends one (cryptonote_basic.h, rctTypes.h).
   A number stands for that many bytes which nobody can read: the page draws random ones. */
const varint = (n) => { const out = []; for (; n > 127; n = Math.floor(n / 128)) out.push((n % 128) + 128); return [...out, n]; };
const hex = (h) => h.match(/../g).map((x) => Number.parseInt(x, 16));
const OFFSETS = [151432824, 15696217, 127065, 1801922, 992506, 385378, 456711, 14285, 45534, 8989, 5573, 954, 4674, 344, 1487, 1155];
const OUTS = [['55f6c53164c417a5cdf3dd350e16d1bda64d58e0ab49aad0c8f51260bf1d5fb7', 'a1'], ['58f2c9ea03f0940b6ae90f5006c70f00ea630e4bd30258d7905c71de6c280aa4', 'd2']];
const EXTRA = hex('017299324d114e2bb1fee399f4e29421086ec7a1c26e7855c1335212a3f5582a50020901769fb4fd07ed61ed');
const FORM = [
  ['open', [2, 0, 1, 2, 0, OFFSETS.length]], ['refs', OFFSETS.flatMap(varint)], ['image', hex('17488b4f01bb6b57b971e342f4746897e4a71caa3a50b95fe6de700d47bba65b')],
  ['open', [OUTS.length]], ...OUTS.flatMap(([key, tag]) => [['open', [0, 3]], ['keys', hex(key)], ['tags', hex(tag)]]),
  ['open', [EXTRA.length]], ['extra', EXTRA], ['open', [6, ...varint(490_560_000)]], ['amounts', 2 * 8], ['sealed', 2 * 32],
  ['open', [1]], ['range', 6 * 32], ['open', [7]], ['range', 7 * 32], ['open', [7]], ['range', 7 * 32], ['ring', 16 * 32 + 32 + 32], ['total', 32],
];
const IS = {
  open: ['Counters, types and the fee', 'In the open'], refs: ['16 references to earlier outputs', 'Who paid'], image: ['Key image, so nothing is spent twice', 'Who paid'],
  keys: ['Two one-time keys', 'To whom'], tags: ['Two view tags', 'To whom'], extra: ['Transaction key and payment ID', 'To whom'], amounts: ['Two amounts, encrypted', 'How much'],
  sealed: ['Two commitments to the amounts', 'How much'], range: ['Range proof, Bulletproofs+', 'How much'], ring: ['Ring signature, CLSAG', 'Who paid'], total: ['Commitment of the ring', 'Who paid'],
};
/** Byte after byte: what it is, and its value or null. */
const WANT = FORM.flatMap(([is, b]) => (typeof b === 'number' ? Array.from({ length: b }, () => [is, null]) : b.map((v) => [is, v])));
const RUNS = WANT.flatMap(([is], i) => (is === WANT[i - 1]?.[0] ? [] : [i]));
const HUE = { 'Who paid': [185, 155, 255], 'How much': [255, 196, 107], 'To whom': [111, 232, 196], 'In the open': [245, 239, 230] };
const PARTS = Object.keys(HUE), count = (f) => WANT.filter(f).length;
/** What the page says of a byte: true if it is the right one, with the right value. */
const right = (text, i) => {
  const [is, v] = WANT[i], [name, part] = IS[is], m = /^Byte ([\d,]+) of 1,533\. Its value is (\d+)(, a random number in place of the real one)?\. (.+)\. (.+)\.$/.exec(text ?? '');
  return !!m && m[1] === whole(i + 1) && (v === null ? m[2] < 256 && !!m[3] : Number(m[2]) === v && !m[3]) && m[4] === name && m[5] === part;
};

/** The page over a made-up node. `head` is its newest block, `coins` what the emission route says, `facts` what the daily facts say; null is silence. `mute`: the feed that brings the height never answers. */
async function open(w = {}, { width = 1440, height = width < 700 ? 844 : 900, js = true, calm = true, touch = false, without = null, sharp = 1 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: sharp, javaScriptEnabled: js, reducedMotion: calm ? 'reduce' : 'no-preference', hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage(), node = Object.assign(world({ known: { [`tx/${ID}`]: txIn(ID, BLOCK) } }), { coins: null, facts: null }, w), answer = handler(node), none = { status: 503, body: '' };
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  if (js) await page.addInitScript(() => { window.__XMR_TIER_MS__ = { fast: 500, chain: 300, record: 1000 }; });
  if (without) await page.route(without, (r) => r.abort());
  await page.route('**/api/**', (r) => {
    const u = new URL(r.request().url()), part = u.searchParams.get('src') === 'upgrade' && u.searchParams.get('part');
    if (part) return r.fulfill(node.facts ? { json: { source: 'upgrade', status: 'live', facts: { schema: 1, checkedAt: '2031-01-01T00:00:00Z', [part]: node.facts[part] } } } : none);
    if (u.pathname.endsWith('/xmr/emission')) return r.fulfill(node.coins ? { json: node.coins } : none);
    return node.silent || (node.mute && u.pathname.endsWith('/xmr/network')) ? r.fulfill(none) : answer(r);
  });
  await page.goto(BASE + PATH, { waitUntil: 'load' });
  // the page has been taken over by its script once the pins hang on their lines
  if (js) await page.waitForFunction(() => document.querySelectorAll('.p-tech .leads circle').length === 4, null, { timeout: 15_000 });
  return { ctx, page, node };
}
/** Each line of text that a reader can see on the page. What is live, or tells of a byte that is pointed at, is left out. */
const lines = (page) => page.evaluate(() => [...document.querySelectorAll('.p-tech *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && !e.closest('.read, .mark:has([data-live]), .tail ~ *, .prov, [data-live="height"], [data-live="reward"], [data-live="more"]') && (e.closest('.plot li') || !e.closest('.sr-only')) && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
  .map((e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(' ').replace(/\s+/g, ' ').trim()).filter(Boolean));
const seg = (page, m) => page.locator('.p-tech .seg button').nth(m);
/**
 * How many of these boxes hold a drawing on which something is painted; with a number, whether there are that many.
 * A canvas that is there and blank is no drawing.
 */
const painted = ([boxes, all]) => {
  const n = [...document.querySelectorAll(boxes)].filter((e) => {
    const c = e.querySelector('canvas'), d = c?.width && c.height ? c.getContext('2d').getImageData(0, 0, c.width, c.height).data : [];
    for (let i = 3; i < d.length; i += 4) if (d[i]) return true;
    return false;
  }).length;
  return all ? n === all : n;
};
/** What is told in the place of the buttons without a script. */
const told = (page) => page.evaluate(() => [...document.querySelectorAll('.p-tech .dock .told')].filter((e) => e.checkVisibility()).map((e) => e.textContent).join());
/** The pins as they stand in the file: in the open, to whom, how much, who paid. */
const pin = (page, n) => page.locator('.p-tech .pin button').nth(n), PIN = ['In the open', 'To whom', 'How much', 'Who paid'];
const bytesIn = (part) => count(([is]) => IS[is][1] === part);
/** Which button is on, how many pins have stepped back, how many lines hang, which part is lit, whether the still has a veil, and what is read out. */
const look = (page) => page.evaluate(() => ({
  on: [...document.querySelectorAll('.p-tech .seg button')].map((x) => x.getAttribute('aria-pressed')).join(), off: document.querySelectorAll('.p-tech .pin[data-off]').length,
  hang: [...document.querySelectorAll('.p-tech .leads g')].filter((g) => g.style.display !== 'none').length, lit: [...document.querySelectorAll('.p-tech .pin')].flatMap((p, i) => (p.hasAttribute('data-lit') && p.querySelector('button').getAttribute('aria-pressed') === 'true' ? [i] : [])).join(),
  veil: document.querySelectorAll('.p-tech .live .veil path').length, said: document.querySelector('.p-tech [role="status"]').textContent,
}));
/** The same, once it is like that, or as it is after five seconds. */
async function lookFor(page, want) {
  let is = await look(page);
  for (let i = 0; i < 100 && !Object.entries(want).every(([k, v]) => is[k] === v); i++) { await page.waitForTimeout(50); is = await look(page); }
  return is;
}
const like = (is, want) => Object.entries(want).every(([k, v]) => is[k] === v);
/** The six drawings of the tools, as pictures or as canvases: how many can be seen, and with something in them. */
const drawings = (page) => page.evaluate(async () => {
  for (const e of document.querySelectorAll('.p-tech .draw')) { e.scrollIntoView({ block: 'center' }); await Promise.all([...e.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))); }
  return [...document.querySelectorAll('.p-tech .draw')].filter((e) => { const i = e.querySelector('img'), b = i?.getBoundingClientRect(), d = e.getBoundingClientRect(); return i?.checkVisibility() && i.naturalWidth > 500 && Math.abs(b.width - d.width) < 1 && Math.abs(b.height - d.height) < 1; }).length;
});
const APART = { on: 'false,true', off: 0, hang: 4 }, SENT = { on: 'true,false', off: 4, hang: 0, lit: '', veil: 0 };
const stands = (n) => `${PIN[n]}: these ${bytesIn(PIN[n])} bytes stand out in the picture.`;

/** Walks through the page with the Tab key: how many controls there are, and those that were not reached or whose foot cannot be seen. */
async function walk(page) {
  const all = await page.evaluate(() => { window.__all = [...document.querySelectorAll('.p-tech :is(a[href], button, [tabindex="0"])')].filter((e) => e.checkVisibility()); window.__all[0].focus(); return window.__all.length; }), lost = [];
  for (let i = 0; i < all; i++) {
    if (i) await page.keyboard.press('Tab');
    const how = await page.evaluate(async (i) => {
      const e = window.__all[i], name = (e.textContent.trim() || e.getAttribute('aria-label') || e.tagName).slice(0, 24);
      if (document.activeElement !== e) return `${name}: not reached`;
      const seen = () => { const r = [...e.getClientRects()].pop(); return e.contains(document.elementFromPoint((r.left + r.right) / 2, r.bottom - 3)); };
      for (let n = 0; n < 30 && !seen(); n++) await new Promise(requestAnimationFrame);
      return seen() ? '' : `${name}: covered`;
    }, i);
    if (how) lost.push(how);
  }
  return { all, lost };
}

/** Where the headline breaks at the three widths with both of its font files, with one of them, and with none: for a moment a reader has only one. */
async function breaks(path) {
  const seen = [];
  for (const gone of ['none', '500', '600', '[56]00']) {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' }), page = await ctx.newPage();
    await page.route('**/api/**', (r) => r.abort());
    await page.route(new RegExp(`newsreader-italic-${gone}\\.`), (r) => r.abort());
    await page.goto(BASE + path);
    for (const width of [390, 1440, 1760]) {
      await page.setViewportSize({ width, height: 900 });
      seen.push(await page.evaluate(async () => {
        const faces = [...document.fonts].filter((f) => f.family.replace(/\W/g, '') === 'Newsreader' && f.style === 'italic' && /^[56]00$/.test(f.weight)), words = [];
        await Promise.allSettled(faces.map((f) => f.load()));
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const walk = document.createTreeWalker(document.querySelector('h1#page-title'), NodeFilter.SHOW_TEXT);
        for (let n; (n = walk.nextNode());) for (const m of n.nodeValue.matchAll(/\S+/g)) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); words.push([m[0], r.getBoundingClientRect().left]); }
        return [faces.map((f) => f.status).join(), words.map(([t, x], i) => (!i ? t : x > words[i - 1][1] ? ` ${t}` : ` / ${t}`)).join('')];
      }));
    }
    await ctx.close();
  }
  return { seen, had: seen.filter((_, i) => i % 3 === 0).map(([f]) => f).join(' · ') };
}

/** The reader goes on to another page, by a link as any page may have one. What was thrown until then stands in page.errors. */
async function leave(page) {
  await page.evaluate(() => { window.__stays = true; const a = document.createElement('a'); a.href = '/monero/attacks'; document.querySelector('main').append(a); a.click(); });
  await page.waitForFunction(() => window.__stays && location.pathname === '/monero/attacks' && !document.querySelector('.p-tech'));
  await page.evaluate(() => new Promise((r) => { let n = 20; const f = () => (n-- ? requestAnimationFrame(f) : r()); f(); }));
}

try {
  /* ── §1 ── */
  R.group('§1 · without scripts');
  for (const width of [390, 1440]) {
    const live = await open({ head: 3_836_622, coins: handleEmission(3_836_623) }, { width });
    await live.page.locator('.p-tech [data-live="share"]').waitFor({ state: 'attached', timeout: 10_000 });
    const all = [...new Set(await lines(live.page))];
    await seg(live.page, 0).click();
    const { said } = await lookFor(live.page, SENT);
    await live.ctx.close();
    const dead = await open({}, { width, js: false }), there = await lines(dead.page), gone = all.filter((l) => !there.some((t) => t.includes(l)));
    R.ok(all.length > 110 && !gone.length, `${width} px: all ${all.length} lines can be read without a script`, gone.slice(0, 6).join(' · '));
    const got = await dead.page.evaluate(() => ({
      rows: ['h1', 'h1#page-title', '.p-tech .pin', '.p-tech .leg > li', '.p-tech .five > li', '.p-tech .plot li', '.p-tech canvas'].map((s) => document.querySelectorAll(s).length).join(),
      cells: [...document.querySelectorAll('.p-tech .bytes path')].reduce((n, p) => n + [...p.getAttribute('d').matchAll(/h(\d+)/g)].reduce((k, m) => k + Number(m[1]), 0), 0),
      live: ['height', 'reward', 'more', 'share'].map((k) => document.querySelector(`.p-tech [data-live="${k}"]`)?.textContent ?? 'none').join(' '), start: document.querySelector('.p-tech [data-live="start"]').textContent, sizes: [...document.querySelectorAll('.p-tech [data-live="size"]')].map((e) => e.textContent),
    }));
    R.ok(got.rows === '1,1,4,11,6,37,0' && got.cells === 1533, `${width} px: one title, 4 pins, 11 kinds of bytes, 6 tools, 37 years and a plain map of ${whole(got.cells)} bytes are in the file, and no canvas (${got.rows})`);
    const sizes = COPY.protocols.find((p) => p.id === 'fcmp').figures.filter((f) => f.id.startsWith('size')).map((f) => f.value);
    R.ok(got.live === '— — — none' && got.start === COPY.fork.label && sizes.length > 0 && same(got.sizes, sizes), `${width} px: what the node says is a dash, and the start and the sizes after the upgrade are those of the daily facts at the time of the build (${got.start}, ${got.sizes.join(', ')})`, JSON.stringify(got));
    const tells = await told(dead.page);
    R.ok(said.length > 40 && tells === said, `${width} px: the state that is not shown is told there, in the words that are read out for it`, `${tells} · ${said}`);
    const pay = await dead.page.evaluate((id) => ({ whole: document.querySelector('.p-tech').innerText.includes(id), link: [...document.querySelectorAll('.p-tech [data-opens]')].some((e) => e.checkVisibility()) }), ID), seen = await drawings(dead.page);
    R.ok(pay.whole && !pay.link && seen === 6, `${width} px: the payment's id stands there whole, no link promises to open it, and each of the ${seen} tools has its picture`, JSON.stringify(pay));
    await dead.ctx.close();
  }

  /* ── §2 ── */
  R.group('§2 · the picture: two states and four parts');
  const second = (page) => page.evaluate(() => { const i = document.querySelector('.p-tech .live img[data-photo]'); return i ? i.complete && i.naturalWidth > 500 && i.checkVisibility() && i.getBoundingClientRect().width >= document.querySelector('.p-tech .stage').clientWidth : false; });
  /** Of the four places that the pins point to, those that the veil leaves out. */
  const clear = (page) => page.evaluate(() => {
    const hole = document.querySelector('.p-tech .veil path').getAttribute('d').split('ZM')[1], c = document.createElement('canvas').getContext('2d'), p = new Path2D(`M${hole}`);
    return [...document.querySelectorAll('.p-tech .leads circle')].filter((e) => c.isPointInPath(p, Number(e.getAttribute('cx')), Number(e.getAttribute('cy')))).length;
  });
  {
    const { ctx, page } = await open(), first = await look(page);
    R.ok(like(first, { ...APART, lit: '', veil: 0, said: '' }), 'the page opens on the payment taken apart, with all 4 pins on their lines', JSON.stringify(first));
    await seg(page, 1).focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Enter');
    const then = await lookFor(page, SENT);
    R.ok(like(then, SENT) && then.said.startsWith('As it is sent. '), `by keyboard alone: Tab and Enter show it as it is sent, the pins step back, and that is read out (${then.said})`, JSON.stringify(then));
    await page.waitForFunction(() => { const i = document.querySelector('.p-tech .live img[data-photo]'); return i?.complete && i.naturalWidth > 0; }, null, { timeout: 8_000 }).catch(() => {});
    R.ok(await second(page), 'with reduced motion that state has a still of its own');
    await seg(page, 1).focus();
    await page.keyboard.press('Space');
    const back = await lookFor(page, APART);
    await page.waitForFunction(() => !document.querySelector('.p-tech .live img[data-photo]'), null, { timeout: 4_000 }).catch(() => {});
    R.ok(like(back, APART) && back.said.startsWith('Taken apart. ') && !(await second(page)), `and back: the first picture and all 4 pins, read out as well (${back.said})`, JSON.stringify(back));
    const lit = [];
    for (let n = 0; n < 4; n++) {
      await pin(page, n).focus();
      await page.keyboard.press('Enter');
      const is = await lookFor(page, { ...APART, lit: String(n), veil: 1, said: stands(n) });
      lit.push(like(is, { ...APART, lit: String(n), veil: 1, said: stands(n) }) && await clear(page) === 1 ? '' : JSON.stringify(is));
    }
    R.ok(lit.every((x) => !x), 'by keyboard alone each of the 4 parts can be lit: the still goes darker round it, only its own pin points into the light, and it is read out', lit.filter(Boolean).join(' · '));
    await page.keyboard.press('Enter');
    const dark = await lookFor(page, { lit: '', veil: 0 });
    R.ok(like(dark, { ...APART, lit: '', veil: 0, said: 'All four parts are equally bright again.' }), 'and pressed once more it goes back, read out as well', JSON.stringify(dark));
    await ctx.close();
  }
  {
    const { ctx, page } = await open({}, { width: 390, touch: true });
    await seg(page, 0).tap();
    const then = await lookFor(page, SENT);
    // the card is the button: the tap lands on its last line, not on its name
    const says = page.locator('.p-tech .pin.much p');
    await says.scrollIntoViewIfNeeded();
    const b = await says.boundingBox();
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    const lit = await lookFor(page, { on: 'false,true', off: 0, lit: '2' });
    R.ok(like(then, { on: 'true,false', off: 4 }) && like(lit, { on: 'false,true', off: 0, lit: '2', said: stands(2) }), 'by touch alone, at 390 px: a tap shows it as it is sent, and a tap on a part takes it apart and lights that part', JSON.stringify([then, lit]));
    await ctx.close();
  }
  {
    // the moving picture: how bright it is round the four places that the pins point to
    const { ctx, page } = await open({}, { calm: false });
    await page.waitForSelector('.p-tech .live canvas.on', { timeout: 30_000 });
    await page.evaluate(() => {
      const spots = () => [...document.querySelectorAll('.p-tech .leads circle')].map((c) => [Number(c.getAttribute('cx')), Number(c.getAttribute('cy'))]).sort((a, b) => a[1] - b[1]);
      // from the top down: in the open, to whom, how much, who paid
      window.__spots = spots();
      window.__light = (keep) => {
        const at = keep ? window.__spots : spots(), c = document.querySelector('.p-tech .live canvas'), k = c.width / c.clientWidth, g = Object.assign(document.createElement('canvas'), { width: 40, height: 20 }).getContext('2d');
        if (at.length < 4) return [0, 0, 0, 0];
        // towards the middle of each layer
        return at.map(([x, y], i) => {
          g.clearRect(0, 0, 40, 20);
          g.drawImage(c, (i === 0 ? x - 60 : i === 3 ? x : x - 120) * k, (y - 30) * k, 120 * k, 60 * k, 0, 0, 40, 20);
          const d = g.getImageData(0, 0, 40, 20).data; let s = 0;
          for (let j = 0; j < d.length; j += 4) s += Math.max(d[j], d[j + 1], d[j + 2]);
          return Math.round(s / 800);
        });
      };
    });
    const until = async (f, keep = false) => { let v = []; for (let i = 0; i < 90; i++) { v = await page.evaluate((keep) => window.__light(keep), keep); if (f(v)) break; await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); } return v; };
    const was = await until((v) => v.every((x) => x > 12)), bad = [];
    for (const n of [3, 2, 1, 0]) {
      await pin(page, n).click();
      // against the other three, a part that is lit gains
      const f = (v) => v.every((x, i) => i === n || v[n] / was[n] > (1.5 * x) / was[i]), v = await until(f);
      if (!f(v)) bad.push(`${PIN[n]}: ${was} to ${v}`);
    }
    R.ok(was.every((x) => x > 12) && !bad.length, `in the moving picture each part that is lit stands out from the other three (all alike: ${was.join(', ')} of 255)`, bad.join(' · '));
    await pin(page, 0).click();
    await seg(page, 0).click();
    const gone = await until((v) => v[1] < was[1] / 2 && v[3] < was[3] / 2, true);
    R.ok(gone[1] < was[1] / 2 && gone[3] < was[3] / 2, `and as it is sent it is dark where the layers lay (to whom ${was[1]} to ${gone[1]}, who paid ${was[3]} to ${gone[3]})`);
    await ctx.close();
  }
  /** What is under 12 px or too faint on the stage, in each of the three themes. */
  const weak = async (p) => {
    const bad = [];
    let n = 0;
    for (const theme of P.THEMES) {
      await p.page.evaluate((t) => window.__text.theme(t), theme);
      await P.rest(p);
      const m = await P.measure(p, '.p-tech .stage');
      n += m.texts.length;
      for (const t of m.texts) if (P.small(t) || P.faint(t)) bad.push(`${theme} “${t.text}” ${t.fs.toFixed(1)} px, ${t.ratio?.toFixed(2)} to 1`);
    }
    return { n, bad };
  };
  for (const width of P.WIDTHS) {
    // verify-contrast measures the state in which the page opens. This is the other one
    const p = await P.openContext(browser, width);
    await P.visit(p, BASE, PATH);
    await p.page.evaluate(() => document.querySelector('.p-tech .seg button').click());
    await P.rest(p);
    const { n, bad } = await weak(p);
    R.ok(n >= 45 && !bad.length, `${width} px: as it is sent, no text on the stage is under 12 px or under 4.5 to 1, the pins that stepped back among them (${n} in three themes)`, bad.slice(0, 5).join(' · '));
    await p.ctx.close();
  }
  for (const [width, height] of [[2560, 1080]]) {
    // verify-contrast opens one window that is wider than high, 1,440 by 900. In a very wide one a lit layer lies behind the line at the foot
    const p = await P.openContext(browser, width, { height });
    await P.visit(p, BASE, PATH);
    // for a picture of more than the window shows, the browser makes the window longer for a moment: it must not take the still for a phone then
    await p.page.evaluate(() => document.querySelectorAll('picture source').forEach((e) => e.remove()));
    const { n, bad } = await weak(p);
    R.ok(n >= 45 && !bad.length, `${width} by ${height} px: as the page opens, no text on the stage is under 12 px or under 4.5 to 1 (${n} in three themes)`, bad.slice(0, 5).join(' · '));
    await p.ctx.close();
  }

  /* ── §3 ── */
  R.group('§3 · the bytes');
  {
    const { ctx, page } = await open(), map = page.locator('.p-tech .bytes'), told = () => map.getAttribute('aria-valuetext');
    const pins = await page.$$eval('.p-tech .pin button', (e) => e.map((b) => [b.querySelector('.m').textContent, b.querySelector('b').textContent]));
    const sums = PARTS.map(bytesIn), sum = pins.reduce((n, [, bytes]) => n + Number.parseInt(bytes, 10), 0);
    R.ok(sum === 1533 && WANT.length === 1533 && same(sums, [682, 720, 110, 21]), `the 4 parts add up to ${whole(sum)} bytes, as many as the fields of the payment put together: ${PARTS.map((p, i) => `${sums[i]} ${p.toLowerCase()}`).join(', ')}`, pins.join(' · '));
    const kinds = await page.$$eval('.p-tech .leg button', (e) => e.map((b) => [b.querySelector('b').textContent, b.querySelector('span').textContent]));
    R.ok(same(pins, PIN.map((p) => [p, `${bytesIn(p)} bytes`])) && same(kinds.map((k) => k.join()).sort(), Object.entries(IS).map(([is, [name, part]]) => `${count((b) => b[0] === is)},${name}. ${part}`).sort()), 'the 4 pins and the 11 entries of the list say the same numbers', JSON.stringify([pins, kinds]));

    await map.scrollIntoViewIfNeeded();
    await map.focus();
    await page.keyboard.press('Home');
    const walk = await page.evaluate(async () => {
      const m = document.querySelector('.p-tech .bytes'), out = [m.getAttribute('aria-valuetext')];
      // React answers a key in the microtask after it
      for (let i = 1; i < 1540; i++) { m.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })); await null; await null; out.push(m.getAttribute('aria-valuetext')); }
      return out;
    });
    const wrong = WANT.flatMap((_, i) => (right(walk[i], i) ? [] : [walk[i]]));
    R.ok(!wrong.length && walk[1539] === walk[1532], `walked through by keyboard, each of the ${whole(WANT.length)} says its number, its value, what it is and to which part it belongs, and the walk ends at the last`, `${wrong.length} wrong, the first: ${wrong[0]}`);
    const values = walk.slice(0, 1533).map((t) => Number(/value is (\d+)/.exec(t)?.[1]));

    // the other keys, really pressed
    const keys = [];
    for (const [key, i] of [['Home', 0], ['ArrowDown', 88], ['ArrowRight', 89], ['ArrowUp', 1], ['ArrowLeft', 0], ['ArrowLeft', 0], ['PageDown', RUNS[1]], ['PageDown', RUNS[2]], ['PageUp', RUNS[1]], ['End', 1532], ['PageUp', RUNS.at(-1)]]) {
      await page.keyboard.press(key);
      if (!right(await told(), i)) keys.push(`${key}: ${await told()}`);
    }
    R.ok(!keys.length, 'the arrows go one on and one row down, Home and End to the ends, and the page keys to the next kind', keys.join(' · '));
    await page.evaluate(() => document.activeElement.blur());

    // the map as it is painted: the colour is the part, and how much there is of it the value
    const paint = () => page.evaluate(() => {
      const c = document.querySelector('.p-tech .bytes canvas'), k = c.width / c.clientWidth, g = c.getContext('2d'), s = c.clientWidth / 88;
      return Array.from({ length: 1533 }, (_, i) => [...g.getImageData(Math.round(((i % 88) + 0.5) * s * k), Math.round((Math.floor(i / 88) * 1.437 + 0.5) * s * k), 1, 1).data]);
    });
    await page.waitForFunction(() => /^Point at a byte/.test(document.querySelector('.p-tech .read').textContent), null, { timeout: 4_000 }).catch(() => {});
    const hued = (p, i) => HUE[IS[WANT[i][0]][1]].every((v, j) => Math.abs(v - p[j]) < 5);
    const shown = await paint(), off = shown.flatMap((p, i) => (hued(p, i) && Math.abs(p[3] / 255 - (0.3 + (0.7 * values[i]) / 255)) < 0.02 ? [] : [`${i + 1}: ${p}`]));
    R.ok(!off.length, 'the map paints each in the colour of its part, and the brighter the higher its value', `${off.length} not, the first ${off[0]}`);

    const box = await map.boundingBox(), s = box.width / 88, at = (i, per = 88, b = box) => { const u = b.width / per; return [b.x + ((i % per) + 0.5) * u, b.y + (Math.floor(i / per) * 1.437 + 0.5) * u]; };
    const pointed = [], ends = RUNS.flatMap((r, i) => [r, (RUNS[i + 1] ?? 1533) - 1]);
    for (const i of ends) {
      await page.mouse.move(...at(i));
      await page.waitForFunction((n) => document.querySelector('.p-tech .bytes').getAttribute('aria-valuenow') === n, String(i + 1), { timeout: 2_000 }).catch(() => {});
      const [name, part] = IS[WANT[i][0]], line = await page.locator('.p-tech .read').textContent();
      if (!right(await told(), i) || !line.startsWith(`Byte ${whole(i + 1)} value ${values[i]}`) || !line.endsWith(`${name} ${part}`) || line.includes('Model') !== (WANT[i][1] === null)) pointed.push(line);
    }
    R.ok(!pointed.length, `by pointer the line above the map says the same of the first and the last byte of all ${RUNS.length} stretches, and MODEL where the number is random`, pointed.slice(0, 3).join(' · '));
    await page.mouse.move(box.x + s, box.y - 60);
    const rest = await page.waitForFunction(() => /^Point at a byte/.test(document.querySelector('.p-tech .read').textContent), null, { timeout: 2_000 }).then(() => true, () => false);
    R.ok(rest, 'and once the pointer has left, the map is as it was');

    const list = [];
    for (const [n, [, name]] of kinds.entries()) {
      const b = page.locator('.p-tech .leg button').nth(n), is = Object.keys(IS).find((k) => name === IS[k].join('. '));
      if (!is) { list.push(name); continue; }
      await b.focus();
      await page.keyboard.press(n % 2 ? 'Space' : 'Enter');
      const random = WANT.find((x) => x[0] === is)[1] === null, said = `${IS[is][0]}: these ${count((x) => x[0] === is)} bytes stand out${random ? ', random ones in place of the real' : ''}. ${IS[is][1]}.`;
      await page.waitForFunction((t) => document.querySelector('.p-tech [role="status"]').textContent === t, said, { timeout: 2_000 }).catch(() => {});
      const px = await paint(), line = await page.locator('.p-tech .read').textContent(), ok = px.every((p, i) => (WANT[i][0] === is ? p[3] >= 70 : p[3] <= 40)) && line === `${count((x) => x[0] === is)} bytes${random ? 'Model' : ''}${IS[is].join(' ')}`;
      if (!ok || await page.locator('.p-tech [role="status"]').textContent() !== said || await page.$$eval('.p-tech .leg button[aria-pressed="true"]', (e) => e.length) !== 1) list.push(name);
    }
    await page.keyboard.press('Enter');
    const all = await page.waitForFunction(() => document.querySelector('.p-tech [role="status"]').textContent === 'All bytes are equally bright again.' && !document.querySelector('.p-tech .leg button[aria-pressed="true"]'), null, { timeout: 2_000 }).then(() => true, () => false);
    R.ok(kinds.length === 11 && !list.length && all, 'by keyboard alone each of the 11 entries lights its own bytes in the map and no others, one at a time, read out, with MODEL where they are random, and off again', list.join(' · '));
    // whoever clicked a byte and goes on to the list
    await page.mouse.click(...at(700));
    const held = await page.locator('.p-tech .read').textContent();
    await page.locator('.p-tech .leg button').nth(3).hover();
    const gave = await page.waitForFunction(() => /^64 bytes\s*Two one-time keys/.test(document.querySelector('.p-tech .read').textContent), null, { timeout: 2_000 }).then(() => true, () => false);
    R.ok(held.startsWith('Byte 701 ') && gave, 'a byte that was clicked stays, until the pointer rests on an entry of the list', `${held} · ${await page.locator('.p-tech .read').textContent()}`);
    await ctx.close();

    const phone = await open({}, { width: 390, touch: true }), tapped = [];
    await phone.page.locator('.p-tech .read').scrollIntoViewIfNeeded();
    await phone.page.evaluate(() => document.querySelector('.p-tech .read').scrollIntoView({ block: 'start' }));
    for (const is of Object.keys(IS)) {
      const i = WANT.findIndex(([k]) => k === is), b = await phone.page.locator('.p-tech .bytes').boundingBox();
      await phone.page.touchscreen.tap(...at(i, 64, b));
      await phone.page.waitForFunction((n) => document.querySelector('.p-tech .bytes').getAttribute('aria-valuenow') === n, String(i + 1), { timeout: 2_000 }).catch(() => {});
      const line = await phone.page.locator('.p-tech .read').textContent(), [name, part] = IS[is];
      if (!line.startsWith(`Byte ${whole(i + 1)} `) || !line.endsWith(`${name} ${part}`)) tapped.push(`${name}: ${line}`);
    }
    R.ok(!tapped.length, 'by touch, at 390 px: a tap on a byte of each of the 11 kinds says what it is and to which part it belongs', tapped.slice(0, 3).join(' · '));
    {
      // a finger that only scrolls the page, and begins on the map
      const { page } = phone, cdp = await phone.ctx.newCDPSession(page), line = () => page.locator('.p-tech .read').textContent(), now = () => page.evaluate(() => scrollY);
      const still = async () => { for (let was = NaN, n = 0; n < 6; ) { await page.evaluate(() => new Promise((r) => requestAnimationFrame(r))); const y = await now(); n = y === was ? n + 1 : 0; was = y; } };
      await page.evaluate(() => { document.activeElement.blur(); document.querySelector('.p-tech .bytes').scrollIntoView({ block: 'end' }); scrollBy(0, 80); });
      await still();
      const from = await now(), b = await page.locator('.p-tech .bytes').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2, touch = (type, dy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y - dy }] });
      await touch('touchStart', 0);
      for (let dy = 12; dy <= 240; dy += 12) { await touch('touchMove', dy); await page.evaluate(() => new Promise((r) => requestAnimationFrame(r))); }
      await touch('touchEnd');
      await still();
      const far = await now() - from, after = await line();
      // the map and its list fit between the top of the screen and the bar at its foot, so that what is lit can be seen
      const high = await page.evaluate(() => document.querySelector('.p-tech .leg').getBoundingClientRect().bottom - document.querySelector('.p-tech .bytes').getBoundingClientRect().top), bar = await page.evaluate(() => { const at = (y) => document.elementFromPoint(innerWidth / 2, y)?.closest('nav'), nav = at(innerHeight - 8); return nav ? nav.getBoundingClientRect().top : innerHeight; });
      await page.locator('.p-tech .leg button').nth(9).tap();
      const lit = await page.waitForFunction(() => /^576 bytes/.test(document.querySelector('.p-tech .read').textContent), null, { timeout: 2_000 }).then(() => true, () => false);
      R.ok(far > 100 && after.startsWith('Point at a byte') && lit, `a finger that scrolls the page from there (${far.toFixed()} px) chooses no byte, and a tap on the list lights its own`, `${after} · ${await line()}`);
      R.ok(high < bar && bar < 800, `the map and its list are ${high.toFixed()} px high there, and fit on the ${bar.toFixed()} px over the bar at the foot`);
    }
    await phone.ctx.close();

    const assets = fileURLToPath(new URL('./dist/assets/', import.meta.url)), file = readdirSync(assets).filter((f) => /^tech-scene-.*\.js$/.test(f));
    const scene = (await import(pathToFileURL(assets + file[0]).href)).default(), built = [];
    let top = -Infinity, feet = 0;
    const G = { ln() {}, tri() {}, pt(x, y, z, c, size, kind, seed, part) {
      if (kind === 0) top = Math.max(top, y);
      // the light on the floor under a tower comes last: nine points
      else if (kind === 1 && ++feet % 9 === 0) { built.push([['Who paid', 'How much', 'To whom', 'In the open'][part], Math.round(((top - y - 4) / 40) * 255)]); top = -Infinity; }
    } };
    const steps = scene.build(G, { runs: towers(runs(rng(153))) });
    while (!steps.next().done);
    const fall = WANT.flatMap(([is], i) => (built[i]?.[0] === IS[is][1] && built[i][1] === values[i] ? [] : [`${i + 1}: ${built[i]}`]));
    R.ok(file.length === 1 && built.length === 1533 && !fall.length, `the scene that ships builds ${whole(built.length)} towers, each in the layer of its part and as high as its value`, `${fall.length} not, the first ${fall[0]}`);
  }

  /* ── §4 ── */
  R.group('§4 · the live figures');
  {
    const figures = (page) => page.evaluate(() => {
      const mark = document.querySelector('.p-tech .mark:has([data-live="share"])'), x = (e) => { const b = e.getBoundingClientRect(); return b.left + b.width / 2; };
      return { ...Object.fromEntries(['height', 'reward', 'more', 'share'].map((k) => [k, document.querySelector(`.p-tech [data-live="${k}"]`)?.textContent ?? null])), year: mark ? [...document.querySelectorAll('.p-tech .plot li')].sort((a, b) => Math.abs(x(a) - x(mark)) - Math.abs(x(b) - x(mark)))[0].querySelector('[role="img"]').ariaLabel.slice(0, 4) : null };
    });
    const say = (c, at) => { const s = `${(((c.block_reward_current * 262_980) / (c.current_supply_xmr + (at - c.current_height) * c.block_reward_current)) * 100).toFixed(2)}%`; return { height: whole(at), reward: String(c.block_reward_current), more: s, share: s, year: String(2026 + Math.floor((at - 1 - (YEARS.at(-1)[2] + 1)) / 262_980)) }; };
    const like = async (page, want) => { let is = await figures(page); for (let i = 0; i < 200 && !same(is, want); i++) { await page.waitForTimeout(50); is = await figures(page); } return is; };
    const one = handleEmission(3_836_623), two = { ...one, current_height: 4_200_000, current_supply_xmr: 19_500_000, block_reward_current: 0.7 };
    const a = await open({ head: 3_836_622, coins: one }), first = await like(a.page, say(one, 3_836_623));
    R.ok(same(first, say(one, 3_836_623)) && first.year === '2026', `one answer of the node: ${Object.values(first).join(', ')}`, JSON.stringify(say(one, 3_836_623)));
    a.node.head += 2;
    const on = await like(a.page, say(one, 3_836_625));
    R.ok(same(on, say(one, 3_836_625)), `the tip moves on by 2 blocks, and the height goes with it (${on.height})`, JSON.stringify(on));
    // the coins go on with the tip. Where that stands still they do too, and the page has to say it
    const source = async (page, what) => { await page.waitForFunction((what) => new RegExp(what, 'i').test(document.querySelector('.p-tech .two2 .prov')?.textContent ?? ''), what, { timeout: 10_000 }).catch(() => {}); return page.locator('.p-tech .two2 .prov').first().textContent(); };
    const fresh = await source(a.page, '^NODE$');
    a.node.silent = true;
    const later = await source(a.page, 'stale'), still = await figures(a.page);
    R.ok(fresh === 'NODE' && /stale/i.test(later) && same(still, on), `the tip falls silent: the figures stay, and the source says so (${fresh}, then ${later})`, JSON.stringify(still));
    await a.ctx.close();
    const never = await open({ head: 3_836_900, coins: one, mute: true }), old = await like(never.page, say(one, one.current_height));
    // it is asked for again with the next block
    never.node.head++;
    const said = await source(never.page, 'stale');
    R.ok(same(old, say(one, one.current_height)) && /stale/i.test(said), `the tip never came, but the emission did: its own block, ${old.height}, and the source says that it is old (${said})`, JSON.stringify(old));
    await never.ctx.close();
    const b = await open({ head: 4_200_008, coins: two }), other = await like(b.page, say(two, 4_200_009));
    R.ok(same(other, say(two, 4_200_009)) && Object.keys(first).every((k) => first[k] !== other[k]), `another answer changes every one of them: ${Object.values(other).join(', ')}`, JSON.stringify(say(two, 4_200_009)));
    await b.ctx.close();
    const c = await open({ silent: true });
    await c.page.waitForFunction(() => /ERROR/i.test(document.querySelector('.p-tech .two2 .prov')?.textContent ?? ''), null, { timeout: 8_000 }).catch(() => {});
    const quiet = await figures(c.page), badge = await c.page.locator('.p-tech .two2 .prov').first().textContent();
    R.ok(same(quiet, { height: '—', reward: '—', more: '—', share: null, year: null }) && !/live/i.test(badge), `a node that is silent leaves dashes, and no year is marked as today (${badge})`, JSON.stringify(quiet));

    // the daily facts
    const rows = (page) => page.$$eval('.p-tech .then > div', (e) => e.map((x) => [x.querySelector('dt').firstChild.data, x.querySelector('small')?.textContent ?? '', x.querySelector('dd').textContent, x.querySelector('a')?.href ?? '']));
    const rowsLike = async (page, want) => { let is = await rows(page); for (let i = 0; i < 160 && !same(is, want); i++) { await page.waitForTimeout(50); is = await rows(page); } return is; };
    const mine = ['The payment above', '', '1,533 bytes', ''], fcmp = COPY.protocols.find((p) => p.id === 'fcmp');
    const from = (fork, sizes) => [['Start', '', fork.label, fork.href], mine, ...(sizes.length ? sizes.map((f) => [f.name, f.note, f.value, f.links[0] ?? '']) : [['Size of such a payment then', '', '—', '']])];
    const built = from(COPY.fork, fcmp.figures.filter((f) => f.id.startsWith('size'))), quietRows = await rowsLike(c.page, built);
    R.ok(same(quietRows, built), `with the daily facts silent the card keeps those of the build (${quietRows.map((r) => r[2]).join(', ')})`, JSON.stringify(quietRows));
    await c.ctx.close();
    const fork = { ...COPY.fork, set: true, label: 'Block 4,100,000', href: 'https://example.org/when' }, size = { id: 'size', name: 'One of <b>these</b>', value: '9.1 kB', note: 'measured', links: ['https://example.org/size'] };
    for (const [name, sizes] of [['other facts', [size]], ['facts without a size', []]]) {
      const d = await open({ facts: { fork, protocols: [{ ...fcmp, figures: [{ ...size, id: 'ring' }, ...sizes] }] } }), want = from(fork, sizes), is = await rowsLike(d.page, want);
      R.ok(same(is, want), `${name} change the card: ${is.map((r) => r[2]).join(', ')}`, JSON.stringify(is));
      await d.ctx.close();
    }
    const e = await open({ head: 3_836_622, coins: one }, { without: '**/assets/tech-Next-*.js' });
    await like(e.page, say(one, 3_836_623));
    e.node.head += 1;
    await like(e.page, say(one, 3_836_624));
    const kept = await rows(e.page), upset = await e.page.evaluate(() => window.__XMR_BOOT__?.recoverable?.map((x) => x.message) ?? ['no boot']);
    R.ok(same(kept, built) && !upset.length, 'if the script for the card never comes, the rows of the static file stay, also while the page goes on changing', JSON.stringify([kept, upset]));
    await e.ctx.close();
    const f = await open({}, { without: '**/assets/drawings-*.js' });
    await f.page.waitForFunction(() => document.querySelectorAll('.p-tech .draw img').length === 6, null, { timeout: 8_000 }).catch(() => {});
    const seen = await drawings(f.page);
    R.ok(seen === 6, `if the script for the drawings never comes, each of the 6 tools has its picture instead (${seen})`);
    await f.ctx.close();
  }

  /* ── §5 and §6, on one page ── */
  R.group('§5 · the fixed facts');
  {
    const { ctx, page } = await open({ head: 3_836_622, coins: handleEmission(3_836_623) });
    const shown = await page.$$eval('.p-tech [data-fact]', (e) => e.map((x) => ({ is: x.dataset.fact, days: [...x.querySelectorAll('time')].map((t) => t.dateTime), links: [...x.querySelectorAll('a')].map((a) => [a.href, a.rel]), opens: !!x.querySelector('[data-opens="payment"]') })));
    const known = Object.entries(FACTS), bad = known.filter(([, f]) => !/^20\d\d(-\d\d(-\d\d)?)?$/.test(f.day) || !f.links.length || !f.links.every(([name, href]) => name && /^https:\/\/[^/]+\/./.test(href)));
    R.ok(known.length === 7 && !bad.length, `facts.ts holds ${known.length} facts, each with a day or a month and a link`, bad.map(([k]) => k).join());
    const off = known.filter(([k, f]) => !shown.some((s) => s.is === k && f.links.every(([, href]) => s.links.some(([h, rel]) => h === href && rel === 'noopener noreferrer')))).map(([k]) => k), pay = shown.find((s) => s.is === 'payment');
    R.ok(!off.length && shown.length === known.length + 1 && pay?.opens && same(pay.days, ['2026-12-26T14:18:36Z']), `each of them stands on the page with its link, and the payment with its day and the way to it: ${shown.map((s) => s.is).join(', ')}`, off.join() || JSON.stringify(pay));
    // how a one-time address works has no day of its own: that is the day on which its page was read
    const dated = known.filter(([k]) => k !== 'address'), late = dated.filter(([k, f]) => !shown.find((s) => s.is === k)?.days.includes(f.day)).map(([k]) => k);
    R.ok(dated.length === 6 && !late.length, `and the ${dated.length} that happened on a day or in a month show it`, late.join());
    const days = await page.$$eval('.p-tech time', (e) => e.map((t) => [t.dateTime, t.textContent])), wrote = days.filter(([day, text]) => !words(day).includes(text));
    R.ok(days.length === dated.length + 2 && !wrote.length, `the ${days.length} days on the page say in words what stands in their attribute: ${days.map((d) => d[1]).join(', ')}`, wrote.join(' · '));
    const told = await page.evaluate(() => ['.lede', '.dock .say', '.which .src', '.then'].map((s) => document.querySelector(`.p-tech ${s}`).textContent));
    R.ok(told[0].startsWith('1,533 bytes. ') && told[1].startsWith(`A payment from block ${whole(BLOCK)}, `) && told[2].includes(`Block ${whole(BLOCK)}, `) && told[3].includes('The payment above1,533 bytes'), `its size and its block are those on the chain, wherever they stand (1,533 bytes, block ${whole(BLOCK)})`, told.join(' · '));
    // where something is random or worked out: the picture, the map, the years to come
    const model = await page.$$eval('.p-tech .chip', (e) => e.filter((x) => x.checkVisibility() && x.textContent === 'Model').map((x) => x.nextSibling?.data.trim()));
    R.ok(same(model, ['Sealed amounts and proofs are drawn as random bytes, which is nearly how they look.', 'Sealed amounts and proofs are random bytes here too.', 'The dim years are worked out from the rule.']), `what is random or worked out says MODEL, and what it is: ${model.join(' ')}`);
    const lead = await page.locator('.p-tech .two2 .lead').textContent();
    R.ok(A_YEAR === 0.3 * 60 * 24 * 365.25 && lead.includes(`about ${whole(A_YEAR)} a year`), `${whole(A_YEAR)} a year are 0.3 a minute for a year of 365.25 days`);

    /* ── §6 ── */
    R.group("§6 · the new coins of each year against Monero's own formula");
    // cryptonote_basic_impl.cpp: what is still to come, halved 20 times for each minute of a block, and never under 0.3 XMR a minute
    const MOST = 2n ** 64n - 1n, TWO_MINUTES = 1_009_827, ends = YEARS.map((y) => y[2]), made = [];
    let sum = 0n, y = 0;
    for (let h = 0; h <= ends.at(-1); h++) {
      const min = h < TWO_MINUTES ? 1n : 2n, by = (MOST - sum) >> (21n - min), least = 300_000_000_000n * min;
      sum += by > least ? by : least;
      if (h === ends[y]) { made.push(Number(sum / 1_000_000n) / 1e6); y++; }
    }
    while (made.length < 37) made.push(made.at(-1) + 0.6 * 262_980);
    const want = made.map((n, i) => (i ? ((n - made[i - 1]) / ((n + made[i - 1]) / 2)) * 100 : null));
    const says = await page.$$eval('.p-tech .plot li', (e) => e.map((x) => x.querySelector('[role="img"]')?.ariaLabel)), wrong = [];
    want.forEach((v, i) => {
      const m = /^(\d{4}): (?:the first year|([\d.]+)%(, worked out)?)$/.exec(says[i] ?? '');
      if (!m || Number(m[1]) !== 2014 + i || (v === null ? m[2] !== undefined : Math.abs(Number(m[2]) - v) > (v < 10 ? 0.0051 + v * 1e-3 : 0.051 + v * 1e-3) || !!m[3] !== i > 11)) wrong.push(`${says[i]}, by the formula ${v?.toFixed(3)}`);
    });
    R.ok(says.length === 37 && !wrong.length, `from 2014 to 2050 each year says the share that the formula gives, and from 2026 on that it is worked out (${says[1]} … ${says[36]})`, wrong.slice(0, 4).join(' · '));

    await page.locator('.p-tech .plot').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('.p-tech .grains canvas'), null, { timeout: 8_000 });
    const tops = await page.evaluate(() => {
      const plot = document.querySelector('.p-tech .plot').getBoundingClientRect(), c = document.querySelector('.p-tech .grains canvas'), k = c.width / c.clientWidth, g = c.getContext('2d');
      const lines = [...document.querySelectorAll('.p-tech .y')].map((e) => [Number.parseFloat(e.textContent), e.getBoundingClientRect().top - plot.top]);
      const tops = [...document.querySelectorAll('.p-tech .plot li')].map((e) => {
        const b = e.getBoundingClientRect(), d = g.getImageData(Math.round((b.left - plot.left) * k), 0, Math.round(b.width * k), c.height), w = d.width;
        for (let y = 0; y < c.height; y++) for (let x = 0; x < w; x++) if (d.data[(y * w + x) * 4 + 3] > 60) return y / k;
        return null;
      });
      return { lines, tops, row: (7.4 / 860) * plot.width };
    });
    const { lines: grid, row } = tops, stray = [];
    want.forEach((v, i) => {
      if (v === null) { if (tops.tops[i] !== null) stray.push(`${2014 + i} has a column`); return; }
      for (const [p, y] of grid) if (tops.tops[i] === null || (v > p ? tops.tops[i] > y + row : tops.tops[i] < y - row)) stray.push(`${2014 + i}: ${v.toFixed(2)}% ends at ${tops.tops[i]?.toFixed(0)}, the line of ${p}% lies at ${y.toFixed(0)}`);
    });
    R.ok(grid.length === 5 && !stray.length, 'each column that is drawn ends between the two lines that its share lies between, and 2014 has none', stray.slice(0, 4).join(' · '));
    await ctx.close();
  }

  /* ── §7 ── */
  R.group('§7 · the payment in the mempool');
  {
    const file = await (await fetch(BASE + PATH)).text(), { ctx, page } = await open(), link = page.locator('.p-tech [data-opens="payment"]'), there = file.includes(ID), inFile = file.match(new RegExp(`(?:href|src|srcset|action)="[^"]*(?:${ID.slice(0, 8)}|${ID.slice(-10)})[^"]*"`, 'g')) ?? [];
    const inPage = await page.evaluate((id) => [...document.querySelectorAll('*')].flatMap((e) => ['href', 'src', 'srcset', 'action', 'formaction'].map((a) => e.getAttribute(a) ?? '')).filter((v) => v.includes(id.slice(0, 8)) || v.includes(id.slice(-10))), ID);
    const [tab] = await Promise.all([ctx.waitForEvent('page', { timeout: 10_000 }), link.click({ button: 'middle' })]);
    await tab.waitForURL((u) => u.protocol !== 'about:', { waitUntil: 'commit', timeout: 10_000 });
    const at = tab.url().replace(BASE, '');
    R.ok(there && !inFile.length && !inPage.length && at === '/live/mempool', `no address in the static file or on the page holds its id, and a new tab opens at ${at}`, [...inFile, ...inPage].join(' · '));
    await ctx.close();
  }
  for (const by of ['a click', 'the keyboard']) {
    const { ctx, page } = await open(), link = page.locator('.p-tech [data-opens="payment"]'), before = await page.evaluate(() => history.length);
    if (by === 'a click') await link.click(); else { await link.focus(); await page.keyboard.press('Enter'); }
    await page.waitForFunction((id) => location.pathname === '/live/mempool' && [...document.querySelectorAll('aside, [role="dialog"], section')].some((e) => e.checkVisibility() && e.textContent.replace(/\s/g, '').includes(id.slice(0, 8))), ID, { timeout: 15_000 }).catch(() => {});
    const seen = await page.evaluate((id) => ({ at: location.href.replace(location.origin, ''), shown: document.body.innerText.replace(/\s/g, '').includes(id.slice(0, 8)), kept: JSON.stringify([history.state, { ...localStorage }, { ...sessionStorage }, document.title]).includes(id.slice(0, 8)), steps: history.length }), ID);
    R.ok(seen.at === '/live/mempool' && seen.shown && !seen.kept && seen.steps === before + 1, `by ${by}: it is open in the mempool, and neither the address nor history, storage or title holds its id (${seen.at})`, JSON.stringify(seen));
    await ctx.close();
  }

  /* ── §8 ── */
  R.group('§8 · the layout');
  {
    const { seen, had } = await breaks(PATH), want = 'What a / payment / is made of.', other = seen.map(([f, l], i) => [[390, 1440, 1760][i % 3], f, l]).filter(([, , l]) => l !== want);
    R.ok(had === 'loaded,loaded · error,loaded · loaded,error · error,error' && !other.length, `at the three widths the headline breaks in the same places with both of its fonts, with either one and with none (${want})`, `${had} · ${JSON.stringify(other.slice(0, 3))}`);
  }
  for (const width of [390, 1440, 1760]) {
    const { ctx, page } = await open({ head: 3_836_622, coins: handleEmission(3_836_623) }, { width, height: width === 1760 ? 990 : undefined, sharp: 2 });
    if (width === 390) {
      const free = await page.evaluate(() => [...document.querySelectorAll('.p-tech .seg button')].filter((b) => { const r = b.getBoundingClientRect(); return [r.top + 1, (r.top + r.bottom) / 2, r.bottom - 1].every((y) => document.elementFromPoint((r.left + r.right) / 2, y)?.closest('button') === b); }).length);
      R.ok(free === 2, `on a phone of 390 by 844 px both buttons stand on the first screen, above the bar at its foot (${free} of 2)`);
    }
    await page.locator('.p-tech [data-live="share"]').waitFor({ state: 'attached', timeout: 10_000 });
    const look = () => page.evaluate(() => {
      const main = document.querySelector('main.main') ?? document.documentElement, box = (e) => e.getBoundingClientRect(), wide = innerWidth, hit = [];
      for (const over of ['.pin, h1, .lede, .dock > *', '.which, .bytes, .read, .leg, .sh > div:first-child', '.plot .x', '.plot .y i, .plot .mark']) {
        const all = [...document.querySelectorAll(over.split(', ').map((s) => `.p-tech ${s}`).join())];
        all.forEach((a, i) => all.slice(i + 1).forEach((b) => { const p = box(a), q = box(b); if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) hit.push(`${a.className || a.tagName} ${a.textContent.slice(0, 12)} on ${b.className || b.tagName} ${b.textContent.slice(0, 12)}`); }));
      }
      const out = [...document.querySelectorAll('.p-tech *')].filter((e) => !e.closest('.live, .leads, .sr-only') && e.checkVisibility() && (box(e).right > wide + 0.5 || box(e).left < -0.5)).map((e) => e.className || e.tagName);
      // a canvas lies on its box, on all four sides and however sharp the screen
      for (const c of document.querySelectorAll('.p-tech canvas')) if (!c.closest('.live')) {
        const p = box(c), q = box(c.parentElement), off = ['left', 'top', 'right', 'bottom'].filter((s) => Math.abs(p[s] - q[s]) > 1);
        if (off.length) out.push(`the drawing in ${c.parentElement.className || c.parentElement.parentElement.className} is ${off.map((s) => `${(p[s] - q[s]).toFixed()} px off at the ${s}`).join(', ')}`);
      }
      return { hit, out, high: main.scrollHeight };
    });
    // the drawings are made when they are seen, and none of them may make its box higher
    await page.evaluate(async () => { for (const e of document.querySelectorAll('.p-tech section, .p-tech .five > li')) { e.scrollIntoView(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); } });
    await page.waitForFunction(painted, ['.p-tech :is(.draw, .bytes, .grains)', 8], { polling: 100, timeout: 8_000 }).catch(() => {});
    const drawn = await page.evaluate(painted, ['.p-tech :is(.draw, .bytes, .grains)']), a = await look();
    // whatever a byte says, the map stays where it is
    const jumps = await page.evaluate(async (runs) => {
      const m = document.querySelector('.p-tech .bytes'), y = () => Math.round(m.getBoundingClientRect().top - document.querySelector('.p-tech').getBoundingClientRect().top), was = y(), out = [];
      m.focus({ preventScroll: true });
      const press = async (key) => { m.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); await null; await null; };
      await press('Home');
      const seen = new Set();
      for (let i = 0; i < runs; i++) { seen.add(m.getAttribute('aria-valuenow')); if (y() !== was) out.push(`${m.getAttribute('aria-valuetext')} ${y() - was} px`); await press('PageDown'); }
      m.blur();
      return seen.size === runs ? out : [`only ${seen.size} of ${runs} bytes were seen`];
    }, RUNS.length);
    await page.evaluate(() => new Promise((r) => { let n = 30; const f = () => (n-- ? requestAnimationFrame(f) : r()); f(); }));
    // a click of the page's own: a page that grows would never hold still for one of the browser's
    await seg(page, 0).evaluate((b) => b.click());
    const b = await look();
    R.ok(!a.hit.length && !b.hit.length, `${width} px: in both states nothing lies on anything else, on the stage, round the map and along the axes`, [...new Set([...a.hit, ...b.hit])].join(' · '));
    R.ok(!a.out.length && !b.out.length, `${width} px: nothing goes past the edge of the window, and no drawing past its box on a sharp screen`, [...new Set([...a.out, ...b.out])].slice(0, 5).join(' · '));
    R.ok(drawn === 8 && a.high === b.high && !jumps.length, `${width} px: the map, the 6 tools and the years are drawn, the map stays where it is whatever a byte says, and 30 pictures later the page is as high as before (${a.high} px)`, `${drawn} drawn, ${b.high} px · ${jumps.slice(0, 2).join(' · ')}`);
    if (width === 390) { const { all, lost } = await walk(page); R.ok(all > 25 && !lost.length, `on a phone the Tab key reaches all ${all} controls of the page, and none of them hides behind the bar at the foot`, lost.join(' · ')); }
    await leave(page);
    R.ok(!page.errors.length, `${width} px: nothing was thrown, also not when the reader went on to another page`, [...new Set(page.errors)].join(' · '));
    await ctx.close();
  }
} catch (e) {
  R.ok(false, `the gate ran to its end`, e.stack?.split('\n').slice(0, 3).join(' · '));
} finally {
  await browser.close();
}
process.exit(R.finish());
