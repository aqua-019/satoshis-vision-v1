// verify-p-mission.mjs — /about/site, the page in src/v7/mission: its numbers, its days and its clover.
//
//   §1  the static page: every word of the living one, the numbers of requests.json, and no other
//   §2  what is said to have happened has a day and a source
//   §3  a dot for each request, in the colour of its kind, and none in the empty field
//   §4  the clover of four leaves: found by pointer, by touch and by keyboard, and read out.
//       No other clover answers
//   §5  the same on the still, where nothing moves
//
// The promises, the ways to support and the operator's slot are in verify-site.mjs. That the numbers
// are true is checked by verify-origins.mjs, which counts them.
//
// Run: npm run build && (node scripts/serve-dist.mjs &) && npm run wait-preview && node verify-p-mission.mjs
// ci-seconds: 42
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { BASE, launchChromium } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';

const R = makeReporter('verify-p-mission');
const here = (path) => new URL(path, import.meta.url);
const AT = BASE + '/about/site';
const count = JSON.parse(readFileSync(here('src/v7/mission/requests.json'), 'utf8'));
const NAMES = { code: 'Code and styles', live: 'Live figures', letters: 'Letters', pages: 'Pages', pictures: 'Pictures' };
const COLOURS = { code: '#7CF2A6', live: '#8FD0FF', letters: '#FFD59A', pages: '#F5EFE6', pictures: '#D7A6FF' };
const all = Object.values(count.kinds).reduce((a, n) => a + n, 0);
const day = new Date(count.day).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** So many clovers stand in the scene: each has its leaves on one foot. */
registerHooks({ resolve: (what, from, next) => next(what.startsWith('@/') ? here(`src/${what.slice(2)}.ts`).href : what, from) });
const [{ default: make }, { Geo }] = await Promise.all([import('./src/v7/mission/scene.ts'), import('./src/stage/geo.ts')]);
const clovers = (() => {
  const s = make(), g = Geo(s.cap), feet = new Map();
  for (const _ of s.build(g)) ;
  for (let i = 0; i < g.n; i++) if (g.K[i * 4] === 0) feet.set(`${g.P[i * 3]} ${g.P[i * 3 + 1]} ${g.P[i * 3 + 2]}`, g.K[i * 4 + 2]);
  return { n: feet.size, lucky: [...feet.values()].filter((x) => x === 1).length };
})();

const { browser } = await launchChromium({ gl: true });
const open = async (w, h, { lost, ...more } = {}) => {
  const c = await browser.newContext({ viewport: { width: w, height: h }, ...more }), p = await c.newPage();
  p.said = []; p.on('pageerror', (e) => p.said.push(e.message));
  if (lost) await p.route(lost, (r) => r.abort());
  await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await p.goto(AT, { waitUntil: 'load' });
  if (more.javaScriptEnabled !== false) await p.waitForSelector('[data-site-section="operator"]');
  return p;
};
const moves = (p) => p.waitForSelector('.stage canvas.on', { state: 'attached', timeout: 30_000 });
const words = (p) => p.evaluate(() => document.querySelector('.p-mission').innerText.replace(/\s+/g, ' ').trim());

/* ── §1 ─────────────────────────────────────────────────────────────────── */
R.group('§1 · the static page has every word, and the numbers of requests.json');
let whole;
for (const w of [1440, 390]) {
  const [bare, full] = await Promise.all([open(w, 900, { javaScriptEnabled: false }), open(w, 900)]);
  const [a, b] = [await words(bare), await words(full)];
  R.ok(a.length > 1500 && a === b, `1 · ${w}: with scripts off the page says what it says with them (${a.length} chars)`);
  if (w === 1440) {
    whole = b;
    const has = (s) => a.toLowerCase().includes(s.toLowerCase());
    R.ok(has(`${all} requests, none to anyone else`) && has(`We opened all ${count.pages} pages`) && has(`Counted ${day}`), `1 · ${all} requests of ${count.pages} pages, counted ${day}`);
    R.ok(has(`To xmr.irish ${all}`) && has(`To anybody else ${count.elsewhere}`), '1 · …and the two fields say the same');
    const kinds = await bare.$$eval('.kd li', (ls) => ls.map((l) => l.textContent));
    R.ok(kinds.join() === Object.entries(NAMES).map(([k, name]) => `${name} ${count.kinds[k]}`).join(), `1 · …kind by kind (${kinds.join(' · ')})`);
    R.ok(clovers.lucky === 1 && has(`There are ${clovers.n.toLocaleString('en-US')} in front of you.`), `1 · the scene has ${clovers.n} clovers, one of them with four leaves, and the page says so`);
    // every figure on the page is one of these. A new one needs a source, and a line here
    const known = [clovers.n.toLocaleString('en-US'), all, count.pages, ...day.match(/\d+/g), all, count.elsewhere, ...Object.values(count.kinds), 14, 4, 22, 2, 2026, 5, 16, 2026, 6, 31, 2026, 7].map(String);
    const said = a.match(/(?<![A-Za-z])(\d[\d,.]*\d|\d)/g);
    R.ok(said.join() === known.join(), '1 · and there is no other figure on the page', `${said.join(' ')} — known: ${known.join(' ')}`);
  }
  await Promise.all([bare.context().close(), full.context().close()]);
}
{
  // the site tries again and then loads the page anew, once. After that it has to do without
  const p = await open(1440, 900, { lost: /mission-below/ });
  await p.waitForFunction(() => performance.getEntriesByType('navigation')[0].type === 'reload' && document.querySelector('.p-mission .wrap > div > section'), null, { timeout: 8000 }).catch(() => {});
  const left = await words(p).catch(() => '');
  R.ok(left === whole, `1 · if the script for all below the meadow never comes, every word stays (${left.length} chars)`);
  await p.context().close();
}

/* ── §2 ─────────────────────────────────────────────────────────────────── */
R.group('§2 · what is said to have happened has a day and a source');
{
  const p = await open(1440, 900, { javaScriptEnabled: false });
  const gens = await p.$$eval('.gens li', (ls) => ls.map((l) => ({ no: l.querySelector('b').textContent, fact: l.hasAttribute('data-fact'), link: l.querySelector('a')?.href ?? '', day: l.querySelector('a')?.textContent ?? '' })));
  const facts = gens.filter((g) => g.fact), good = facts.filter((g) => /^https:\/\/github\.com\/aqua-019\/satoshis-vision-v1\/(pull\/\d+|tree\/[0-9a-f]{40})$/.test(g.link) && /^\d{1,2} [A-Z][a-z]+ 20\d\d ↗$/.test(g.day));
  R.ok(gens.map((g) => g.no).join() === '4,5,6,7' && facts.map((g) => g.no).join() === '4,5,6' && good.length === 3, `2 · three generations that were, each with its day and its link (${good.length} of ${facts.length}). The seventh is this one`, JSON.stringify(gens));
  const test = await p.locator('[data-site-section="requests"] .src a').getAttribute('href');
  R.ok(/^https:\/\/github\.com\/aqua-019\/satoshis-vision-v1\/blob\/main\/app\/verify-origins\.mjs$/.test(test), `2 · the count leads to the test that takes it`, test);
  await p.context().close();
}

/* ── §3 ─────────────────────────────────────────────────────────────────── */
R.group('§3 · a dot for each request');
for (const [w, n] of [[1440, 39], [390, 26]]) {
  const p = await open(w, 900);
  for (let i = 0; i < 2; i++) { await p.locator('.dots').nth(i).scrollIntoViewIfNeeded(); await p.waitForFunction((i) => document.querySelectorAll('.dots')[i].querySelector('canvas'), i); }
  const got = await p.evaluate(([n, colours]) => [...document.querySelectorAll('.dots')].map((box, k) => {
    const cv = box.querySelector('canvas'), W = box.clientWidth, H = box.clientHeight, g = (k ? document.querySelector('.dots').clientWidth : W) / n, z = cv.width / W;
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, run = [];
    const hex = Object.entries(colours).map(([k, c]) => [k, [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))]);
    for (let y = g / 2; y < H; y += g) for (let x = g / 2; x < W; x += g) {
      // off the middle, where the grains of the empty field do not reach
      const i = (Math.floor((y + g * 0.16) * z) * cv.width + Math.floor((x + g * 0.16) * z)) * 4;
      if (d[i + 3] > 100) run.push(hex.map(([k, c]) => [k, Math.hypot(...c.map((v, j) => v - d[i + j]))]).sort((a, b) => a[1] - b[1])[0][0]);
    }
    return { run, name: box.getAttribute('aria-label') };
  }), [n, COLOURS]);
  const want = Object.entries(count.kinds).flatMap(([k, m]) => Array(m).fill(k));
  R.ok(got[0].run.join() === want.join(), `3 · ${w}: ${got[0].run.length} dots in ${new Set(got[0].run).size} colours, as many of each as counted`, JSON.stringify(got[0].run.reduce((a, k) => ({ ...a, [k]: (a[k] ?? 0) + 1 }), {})));
  R.ok(got[1].run.length === 0, `3 · ${w}: none beside them (${got[1].run.length})`);
  R.ok(got[0].name === `${all} dots, one for each request to xmr.irish` && got[1].name === 'An empty field: no request to any other address', `3 · ${w}: both fields are read out`, JSON.stringify(got.map((g) => g.name)));
  await p.context().close();
}

/* ── §4 ─────────────────────────────────────────────────────────────────── */
R.group('§4 · the clover of four leaves');
const LOST = 'One of them has four leaves. There are 1,602 in front of you.', FOUND = 'You found it. Lucky you. It stays here for the next one.';
const says = (p) => p.evaluate(() => document.querySelector('.dcard [role="status"]').innerText.replace(/\s+/g, ' ').trim());
/** Waits until the card says it. */
const reads = (p, what) => p.waitForFunction((s) => document.querySelector('.dcard [role="status"]').innerText.replace(/\s+/g, ' ').trim() === s, what, { timeout: 4000 }).then(() => true, () => false);
/** In the page: where the clover is now, on the screen, and how far its leaves reach. */
const WHERE = `(() => { const o = document.querySelector('.stage').getBoundingClientRect(), s = document.querySelector('.lucky').style, m = /translate\\(([-\\d.]+)px, ([-\\d.]+)px\\)/.exec(s.transform); return { x: o.x + +m[1], y: o.y + +m[2], r: parseFloat(s.getPropertyValue('--r')) }; })()`;
/** Clicks in one go on what lies at `at(where)`, so that the wind cannot come between. */
const clicks = (p, at) => p.evaluate(([where, at]) => {
  const w = eval(where), spots = eval(at)(w);
  for (const [x, y] of spots) document.elementFromPoint(x, y)?.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y }));
  return { w, n: spots.length };
}, [WHERE, String(at)]);
/** Everywhere on the stage but on the clover and on what is there to be pressed. */
const elsewhere = `(w) => { const b = document.querySelector('.stage').getBoundingClientRect(), out = []; for (let y = b.top + 6; y < Math.min(b.bottom, innerHeight) - 6; y += 13) for (let x = b.left + 5; x < b.right - 5; x += 13) if (Math.hypot(x - w.x, y - w.y) > w.r + 1 && document.elementFromPoint(x, y)?.closest('.stage') && !document.elementFromPoint(x, y).closest('a, button')) out.push([x, y]); return out; }`;

for (const [how, w, h, more] of [['pointer', 1440, 900, {}], ['touch', 390, 844, { hasTouch: true, isMobile: true }]]) {
  const p = await open(w, h, more); await moves(p);
  R.ok(await says(p) === LOST, `4 · ${w}: at first the card says that there is one`);
  const other = await clicks(p, elsewhere);
  R.ok(other.n > 1000 && await says(p) === LOST, `4 · ${w}: no other clover answers, in ${other.n} places`);
  for (let i = 0; i < 6 && await says(p) !== FOUND; i++) {
    const at = await p.evaluate(WHERE);
    if (how === 'touch') await p.touchscreen.tap(at.x, at.y);
    else { await p.mouse.move(at.x, at.y); await p.mouse.click(at.x, at.y); }
    await reads(p, FOUND);
  }
  R.ok(await says(p) === FOUND, `4 · ${w}: found by ${how}, and the card says so to those who listen`);
  if (how === 'pointer') R.ok(await p.evaluate(() => document.querySelector('.stage').parentElement.style.cursor) === 'pointer', '4 · 1440: over it the pointer is a hand');
  R.ok(await p.locator('.dcard .btn').innerText() === 'Hide it again', `4 · ${w}: the button knows`);
  // the light goes on where the page looks for the clover: golden points, in one and the same picture
  await p.waitForFunction(() => window.__gold = (() => {
    const cv = document.querySelector('.stage canvas'), b = cv.getBoundingClientRect(), c = document.createElement('canvas'); c.width = b.width; c.height = b.height;
    const k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(cv, 0, 0, c.width, c.height);
    const d = k.getImageData(0, 0, c.width, c.height).data, X = [], Y = [], s = document.querySelector('.lucky').style, m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(s.transform);
    for (let i = 0; i < d.length; i += 4) if (d[i] > 170 && d[i] > d[i + 2] * 1.7 && d[i] > d[i + 1] * 1.08) { X.push((i / 4) % c.width); Y.push(Math.floor(i / 4 / c.width)); }
    const mid = (a) => a.sort((p, q) => p - q)[a.length >> 1], r = parseFloat(s.getPropertyValue('--r'));
    return X.length > 300 ? { n: X.length, off: Math.hypot(mid(X) - m[1], mid(Y) - m[2]) / r } : null;
  })(), null, { timeout: 20_000, polling: 200 }).catch(() => {});
  const gold = await p.evaluate(() => window.__gold);
  R.ok(gold && gold.off < 0.4, `4 · ${w}: its light goes on where the page looks for it (${gold ? `${gold.n} golden points, off by ${gold.off.toFixed(2)} of its reach` : 'no golden point'})`);
  await p.locator('.dcard .btn').click();
  R.ok(await reads(p, LOST), `4 · ${w}: hidden again`);
  await clicks(p, '(w) => [[w.x - w.r * 1.15, w.y]]');
  const past = await says(p);
  await clicks(p, '(w) => [[w.x - w.r * 0.85, w.y]]');
  R.ok(past === LOST && await reads(p, FOUND), `4 · ${w}: it answers as far as its leaves reach and no farther`);
  R.ok(p.said.length === 0, `4 · ${w}: no error`, p.said.join(' · '));
  await p.context().close();
}
{
  const p = await open(1440, 900); await moves(p);
  const box = await p.$('.dcard [role="status"]');
  for (let i = 0; i < 60 && !await p.evaluate(() => document.activeElement?.closest('.dcard')); i++) await p.keyboard.press('Tab');
  await p.keyboard.press('Enter'); const on = await reads(p, FOUND);
  await p.keyboard.press('Space'); const off = await reads(p, LOST);
  R.ok(on && off, '4 · by keyboard: the button is reached with Tab, Enter finds it and Space hides it');
  R.ok(await box.evaluate((e) => e.isConnected && e === document.querySelector('.dcard [role="status"]')), '4 · what is read out stands in one box that stays, as it has to');
  await p.context().close();
}

/* ── §5 ─────────────────────────────────────────────────────────────────── */
R.group('§5 · on the still');
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const p = await open(w, h, { reducedMotion: 'reduce' });
  await p.waitForFunction(() => document.querySelector('.lucky').style.transform);
  const ring = () => p.evaluate(() => { const r = document.querySelector('.lucky').getBoundingClientRect(); return r.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2, r: r.width / 2 } : null; });
  R.ok(await ring() === null, `5 · ${w}: no ring gives it away`);
  await p.locator('.dcard .btn').click();
  const at = await ring(), now = await p.evaluate(WHERE);
  R.ok(await reads(p, FOUND) && at && Math.hypot(at.x - now.x, at.y - now.y) < 1.5 && Math.abs(at.r - now.r) < 1.5, `5 · ${w}: the button puts a ring round it`, JSON.stringify({ at, now }));
  await p.locator('.dcard .btn').click(); await reads(p, LOST);
  const other = await clicks(p, elsewhere), still = await says(p) === LOST;
  await p.mouse.click(now.x, now.y);
  R.ok(still && other.n > 1000 && await reads(p, FOUND), `5 · ${w}: it can be found here too, and no other answers`);
  await p.context().close();
}

await browser.close();
process.exit(R.finish());
