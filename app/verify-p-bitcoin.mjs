/**
 * verify-p-bitcoin.mjs: Bitcoin and Monero side by side, /monero/comparison.
 *
 *   §1  the two rules against a calculation by hand, what the page says of them on three days, and its drawings, counted
 *   §2  every fixed fact has a day and a link, the page shows that link, and has no other figures than were read there
 *   §3  live: each figure follows its feed, a silent feed leaves a dash, and a lost one what it said last
 *   §4  neither side of the comparison is longer than the other
 *   §5  the control: by keys, by touch, and with less motion
 *   §6  without a script every word is there, and on a phone nothing is wider than the screen
 *
 * What it does not see: whether the houses are well drawn, and whether a source still says what facts.ts
 * says it does. Of the picture it sees two things: that it follows the control, and that the still of the
 * second state is what the engine draws there.
 *
 * Run against serve-dist, after `npm run build`. It never opens `/`, so it needs no word to the cold boot.
 */
// ci-seconds: 45
import { BASE, launchChromium } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';
import { R as ROUTE } from './scripts/routes.mjs';
import { bitcoins, pace, payouts } from './src/v7/bitcoin/coins.ts';
import { pressing } from './src/v7/bitcoin/before/take.mjs';
import { FACTS } from './src/v7/bitcoin/facts.ts';

const PAGE = '[data-v7-page="bitcoin"]', URL_OF = BASE + ROUTE.MONERO + '/comparison', DAY = '2026-12-26T12:00:00Z', HALVING = '2028-02-01T12:00:00Z', LATER = '2029-04-17T12:00:00Z';
/** The parts run side by side, and each one's findings are told in one piece. */
const part = (title, check) => async () => {
  const found = [], ok = (...of) => { found.push(of); };
  await check(ok, (got, want, label) => ok(JSON.stringify(got) === JSON.stringify(want), label, `got ${JSON.stringify(got)}\n     not ${JSON.stringify(want)}`))
    .catch((e) => ok(false, 'the part ran to its end', e.message));
  return [title, found];
};

/* ── the feeds: what they say, or nothing ──────────────────────────────── */

const H = 3_573_456, NOW = Date.parse(DAY) / 1000;
/** `each` seconds from block to block, `paid` for the last one, `ghs` at work, `coins` in all. */
const says = ({ each, paid, ghs, coins }) => ({
  tip: { height: H, top_hash: 'a'.repeat(64) },
  network: { height: H, difficulty: Math.round(ghs * 1.2e11), hashrate_ghs: ghs, target_seconds: 120, major_version: 16 },
  blocks: Array.from({ length: 100 }, (_, i) => ({ height: H - 1 - i, hash: String(i).padStart(64, '0'), timestamp: NOW - 30 - i * each, reward: Math.round((paid + i / 1e4) * 1e12), difficulty: 6e11, block_weight: 90_000, tx_count: 40 })),
  emission: { current_height: H, current_supply_xmr: coins },
});
const ONE = says({ each: 117, paid: 0.6012, ghs: 0.87, coins: 18_852_345 }), OTHER = says({ each: 134, paid: 0.655, ghs: 7.4, coins: 19_254_321 });

/** What moves has a browser to itself. The processor draws it here, and every other page of that browser would wait for it. */
const [{ browser }, { browser: moving }] = await Promise.all([launchChromium(), launchChromium({ gl: true })]);

/** The page as somebody has it open. `tell` is asked at each request, so a feed can fall silent. */
async function open({ width = 1440, height = width < 700 ? 844 : 900, tell = () => null, at = DAY, quick = false, js = true, dead = false, ...more } = {}) {
  const ctx = await (more.reducedMotion ? moving : browser).newContext({ viewport: { width, height }, reducedMotion: 'reduce', javaScriptEnabled: js, ...more });
  await ctx.route('**/api/**', (r) => {
    const d = tell()?.[new URL(r.request().url()).pathname.replace('/api/xmr/', '')];
    return r.fulfill(d ? { json: d } : { status: 503, json: { error: 'no' } }).catch(() => {});
  });
  if (js) await ctx.clock.setFixedTime(new Date(at));
  if (quick) await ctx.addInitScript(() => { window.__XMR_TIER_MS__ = { fast: 300, chain: 300, record: 300, market: 300 }; });
  // the dots of every drawing, by its canvas, since it was last cleared
  if (js) await ctx.addInitScript(() => {
    const P = CanvasRenderingContext2D.prototype, { clearRect, arc } = P, all = (window.__dots = new WeakMap());
    P.clearRect = function (...a) { all.set(this.canvas, []); return clearRect.apply(this, a); };
    P.arc = function (...a) { all.get(this.canvas)?.push(a.slice(0, 3)); return arc.apply(this, a); };
  });
  if (dead) { await ctx.addInitScript(() => { window.__xmriBootTimeoutMs = 300; }); await ctx.route('**/assets/*.js', (r) => r.abort()); }
  const page = await ctx.newPage();
  await page.goto(URL_OF, { waitUntil: 'load' });
  await page.waitForSelector(`${PAGE} h1#page-title`);
  // the static page stands before React has taken it over, and a button pressed until then does nothing
  if (js && !dead) await page.waitForFunction((s) => Object.keys(document.querySelector(s)).some((k) => k.startsWith('__reactFiber$')), PAGE);
  return page;
}
const live = (page) => page.$$eval(`${PAGE} [data-live]`, (all) => Object.fromEntries(all.map((e) => [e.dataset.live, e.textContent])));
/** Until the page says so. What it says instead, if it never does. */
const until = async (page, id, text) => { await page.waitForFunction(([s, t]) => document.querySelector(s)?.textContent === t, [`${PAGE} [data-live="${id}"]`, text], { timeout: 20_000 }).catch(() => {}); return live(page); };
/** The small print of a row on one side, as it is read. */
const print = (page, row, side) => page.$eval(`${PAGE} .vs tbody`, (t, [r, s]) => [...t.rows].find((x) => x.cells[0].textContent === r)?.querySelector(`.${s} .src`)?.innerText.replace(/\s+/g, ' ').trim(), [row, side]);
/** The dots of each of these drawings, once they are all drawn. */
const dots = async (page, boxes) => {
  await page.locator(boxes).last().scrollIntoViewIfNeeded();
  await page.waitForFunction((s) => [...document.querySelectorAll(s)].every((e) => window.__dots.get(e.querySelector('canvas'))?.length), boxes, { timeout: 20_000 });
  return page.$$eval(boxes, (all) => all.map((e) => window.__dots.get(e.querySelector('canvas'))));
};
const years = (page) => page.$$eval(`${PAGE} [data-year]`, (all) => Object.fromEntries(all.map((e) => [e.dataset.year, e.textContent.slice(4)])));
/** Everything that can be read on the page, word by word, without the words for how fresh a figure is. */
const words = async (page) => (await page.locator(PAGE).innerText()).replace(/· (loading|unavailable|stale)/gi, '').split(/\s+/).filter(Boolean);

const rules = part('§1 · the two rules', async (ok, same) => {
  // By hand. A year is 365 days. Bitcoin: 144 blocks a day, that is 52,560 a year, times 3.125 today, and half as
  // much after every halving, of which the last one here, in 2060, is the ninth from now. Monero: 0.3 in each of 525,600 minutes.
  const btc = { 2026: 164_250, 2028: 82_125, 2032: 41_062.5, 2040: 10_265.625, 2060: 320.80078125 }, xmr = 157_680;
  const pay = payouts(Date.parse(DAY)), of = (y) => pay.find((p) => p.year === +y);
  same(Object.keys(btc).map((y) => [y, of(y)?.btc, of(y)?.xmr]), Object.entries(btc).map(([y, n]) => [y, n, xmr]), 'what miners are paid is right for both coins in 2026, 2028, 2032, 2040 and 2060');
  same([Date.UTC(2027, 11, 31), Date.UTC(2028, 1, 1), Date.UTC(2031, 5, 1), Date.UTC(2032, 0, 15)].map((t) => payouts(t).slice(0, 2).map((p) => [p.year, p.btc])), [[[2027, 164_250], [2028, 82_125]], [[2028, 82_125], [2032, 41_062.5]], [[2031, 82_125], [2032, 41_062.5]], [[2032, 41_062.5], [2036, 20_531.25]]], 'and in a year with a halving it is what is paid after that, also on a day before it');
  // By hand: 980 days since the halving. Then a year after the next one, which comes 210,000 blocks, or 1,458 days and 8 hours, after it.
  same(bitcoins(Date.UTC(2026, 11, 26)), { there: 20_128_500, aDay: 450 }, 'the bitcoins of 26 December 2026: 19,687,500 and 980 days of 450');
  same(bitcoins(Date.UTC(2029, 3, 17, 8)), { there: 20_425_875, aDay: 225 }, 'and after the next halving: 20,343,750 and 365 days of 225');
  const row = (n, each = 117) => Array.from({ length: n }, (_, i) => ({ height: 500 - i, timestamp: 1e9 - i * each }));
  same([pace(row(9)), pace(row(10)), pace(row(20, 0)), pace(row(12).map((b, i) => (i ? b : { ...b, timestamp: null })))], [null, { n: 9, each: '1:57' }, null, { n: 10, each: '1:57' }], 'the time from block to block needs ten blocks with a clock that moves');

  const [now, before, later] = await Promise.all([open(), open({ at: HALVING }), open({ at: LATER })]);
  const drawn = await years(now), hand = { 2026: '164,250', 2028: '82,125', 2032: '41,063', 2040: '10,266', 2060: '321' };
  same(Object.keys(hand).map((y) => drawn[y]), Object.values(hand).map((n) => `Bitcoin ${n}, Monero 157,680`), 'and the page writes those five years under their drawings');
  same(Object.keys(drawn).join(), '2026,2028,2032,2036,2040,2044,2048,2052,2056,2060', 'today, and the years of the halvings until 2060');
  // By hand, a grain for 5,000 coins. The left heap of a drawing is Bitcoin's, and the last grain is as large as what is left of it.
  const heaps = await dots(now, `${PAGE} .gr`), grains = (y, left) => heaps[Object.keys(drawn).indexOf(y)].filter(([x]) => (x < 58) === left).reduce((n, [, , r]) => n + (r / 4.4) ** 2, 0);
  const counted = Object.keys(hand).map((y) => [grains(y, true), grains(y, false)]), count = [32.85, 16.43, 8.21, 2.05, 0.06];
  ok(counted.every(([b, x], i) => Math.abs(b - count[i]) < 0.1 && Math.abs(x - 31.54) < 0.1), 'and draws them: 32.85, 16.43, 8.21, 2.05 and 0.06 grains for Bitcoin, and each time 31.54 for Monero', JSON.stringify(counted));
  const [[tree], [fog]] = [await dots(now, `${PAGE} .tree`), await dots(now, `${PAGE} .fog`)], steps = Object.entries(Object.groupBy(tree, ([x]) => Math.round(x))).sort(([a], [b]) => a - b).map(([, d]) => d.length);
  same([steps, fog.length > 2000], [[1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024], true], 'ten steps back from one bitcoin payment, each with twice as many as the last, and a cloud behind one of Monero');
  const said = async (page) => [(await page.innerText(`${PAGE} .sh .src`)), await page.$eval(`${PAGE} .vs tbody`, (t) => t.rows[2].cells[1].innerText.split('\n')[0]), await print(page, 'Coins today', 'a'), Object.keys(await years(page))[0], /nearly the same number/.test(await page.innerText(PAGE)), /Today Monero makes more of them/.test(await page.innerText(PAGE))];
  same(await said(now), ['Numbers of 26 December 2026', '20.1 million', 'worked out from its rule ↗ since 20 Apr 2024, now 450 a day MODEL', '2026', true, false], 'on 26 December 2026 the page has the numbers of that day');
  same([await said(before), (await years(before))[2028]], [['Numbers of 1 February 2028', '20.3 million', 'worked out from its rule ↗ since 20 Apr 2024, now 450 a day MODEL', '2028', true, false], 'Bitcoin 82,125, Monero 157,680'], 'ten weeks before a halving, what is paid today and what will be paid after it that year');
  same(await said(later), ['Numbers of 17 April 2029', '20.4 million', 'worked out from its rule ↗ since 20 Apr 2024, now 225 a day MODEL', '2029', false, true], 'and in 2029, after a halving, those of that one, and no sentence that is no longer true');
  ok(await now.locator(`${PAGE} section:has(.yrs) .chip.model, ${PAGE} section:has(.tree) .chip.model`).count() === 2, 'both drawings say that they are a model');
  for (const p of [now, before, later]) await p.context().close();
});

/* Both sides of each row and what stands under them, without the live figures. Typed by hand from the handoff of this page (XMRIRISH-20261226-66, section 2). */
const ROWS = [
  ['First block', '3 January 2009', 'Bitcoin’s code ↗', '18 April 2014', 'Bitcoin Talk ↗'],
  ['A new block', 'every 10 minutes', 'Bitcoin’s code ↗', 'every 2 minutes', 'Monero’s code ↗ · the last ones took'],
  ['Coins today', '20.1 million', 'worked out from its rule ↗ since 20 Apr 2024, now 450 a day MODEL', '', ''],
  ['Coins in the end', '21 million', 'half as many every 210,000 blocks ↗', 'no end, 0.6 a block', 'Monero’s code ↗ · the last one paid'],
  ['Room in a block', 'a fixed limit', 'Bitcoin’s code ↗', 'grows with demand', 'the first 300 kB cost the miner nothing ↗ · Moneropedia ↗'],
  ['Mining', 'special machines', '', 'any processor', 'RandomX ↗ · at work now'],
  ['Who can read a payment', 'everyone, for good', '', 'you and the receiver', ''],
  ['Changes', 'old versions keep working', 'as with Taproot, 14 Nov 2021 ↗', 'all move on one day', 'as on 13 Aug 2022 ↗'],
  ['Proof that no coin is false', 'add them all up', '', 'a proof in every payment', ''],
  ['Small, fast payments', 'Lightning, beside the chain', '', 'on the chain itself', ''],
];
/* And every other figure of the page, in its order: the day, the year asked for, a grain, Monero's year, the days of a year, ten steps back, the 73 and their year, the two payments. */
const FIGURES = ['26', '2026', '2060', '5,000', '157,680', '365', '1,024', '73', '2025', '73', '222', '1,533', '08cef678…', '3,836,454'];

const facts = part('§2 · the fixed facts', async (ok, same) => {
  const all = Object.entries(FACTS), page = await open();
  // one of them can be looked up on this site: a payment in a block
  const here = (id) => id === 'sizeXmr', bad = all.filter(([id, f]) => !/^20\d\d(-[01]\d-[0-3]\d)?$/.test(f.day) || !(here(id) ? f.href === '/live/mempool?block=3836454' : /^https:\/\/\S+$/.test(f.href)) || !f.name);
  ok(all.length === 16 && !bad.length, `each of the ${all.length} fixed facts has a day, a name and a link`, bad.map(([id]) => id).join() || 'there were 16');
  const links = await page.$$eval(`${PAGE} a`, (as) => as.map((a) => [a.dataset.fact ?? '', a.href, a.target, a.rel, a.checkVisibility(), a.innerText.trim().endsWith('↗')]));
  same([...new Set(links.map((l) => l[0]))].sort(), all.map(([id]) => id).sort(), 'the page shows the link of each of them, and no other link');
  const off = links.filter(([id, href, target, rel, seen, arrow]) => !seen || (here(id) ? href !== BASE + FACTS[id].href || target || arrow : href !== FACTS[id]?.href || target !== '_blank' || rel !== 'noopener noreferrer' || !arrow));
  ok(links.length > 0 && !off.length, 'each leads where facts.ts says, those to other sites into a new tab, and they tell that tab nothing', JSON.stringify(off));
  // a block with a number in it has a source in it: a link, a feed, or the word model
  const bare = await page.$$eval(`${PAGE} .vs td, ${PAGE} .agst li, ${PAGE} section:not(:has(.vs, .agst))`, (all) => all.filter((e) => /\d/.test(e.textContent) && !e.querySelector('a[data-fact], [data-live], .chip.model')).map((e) => e.textContent));
  same(bare, [], 'no number stands without a source');
  const cells = await page.$$eval(`${PAGE} .vs tbody tr`, (rows) => rows.map((row) => {
    const r = row.cloneNode(true), says = (e) => (e?.textContent ?? '').replace(/· (loading|unavailable|stale)|\s+/g, ' ').trim();
    r.querySelectorAll('[data-live], .prov--node').forEach((e) => e.remove());
    return [...r.cells].flatMap((c, i) => { const src = c.querySelector('.src'); src?.remove(); return i ? [says(c), says(src)] : [says(c)]; });
  }));
  same(cells, ROWS, 'the ten rows say on both sides what was read in the sources, typed here by hand');
  const figures = await page.$eval(PAGE, (p) => { for (const e of p.querySelectorAll('.vs, [data-year]')) e.hidden = true; return p.innerText.match(/\S*\d\S*/g); });
  same(figures.map((w) => w.replace(/[.,?]$/, '')), FIGURES, 'and the rest of the page has those figures and no others');
  const line = (name) => page.locator(`${PAGE} li`, { has: page.getByText(name, { exact: true }) }).locator('p').innerText();
  same([await line('It is lighter'), await page.innerText(`${PAGE} section:has(.tree) .sh p`)], ['A payment takes about a seventh of the space.', 'One grain is one earlier payment that anybody can walk back to, if each coin came from two others. After ten steps it is a thousand.'], 'two figures stand there as words: 222 is a seventh of 1,533, and two times itself ten times over is a thousand');
  await page.context().close();
});

const feeds = part('§3 · live', async (ok, same) => {
  let now = ONE;
  const [one, other, silent] = await Promise.all([open({ tell: () => now, quick: true }), open({ tell: () => OTHER }), open()]);
  const A = { pace: '1:57 min each', coins: '18.85 million', reward: '0.6012 with its fees', hashrate: '870.0 MH/s' }, B = { pace: '2:14 min each', coins: '19.25 million', reward: '0.6550 with its fees', hashrate: '7.40 GH/s' };
  for (const [id, text] of Object.entries(A)) await until(one, id, text);
  for (const [id, text] of Object.entries(B)) await until(other, id, text);
  same(await live(one), A, 'the four live figures are those of the feeds');
  same(await live(other), B, 'and with other answers each of them is another');
  same(await print(one, 'A new block', 'c'), 'Monero’s code ↗ · the last 99 took 1:57 min each NODE', 'a live figure says that it is from the node');

  const none = { pace: '—', coins: '—', reward: '—', hashrate: '—' };
  await silent.waitForFunction((s) => [...document.querySelectorAll(s)].every((e) => /unavailable/i.test(e.textContent)), `${PAGE} .vs .prov--node`, { timeout: 20_000 }).catch(() => {});
  same(await live(silent), none, 'when the feeds are silent there are four dashes');
  same([await print(silent, 'A new block', 'c'), await print(silent, 'Coins today', 'c'), await print(silent, 'Coins in the end', 'c'), await print(silent, 'Mining', 'c')],
    ['Monero’s code ↗ · the last ones took — NODE · UNAVAILABLE', 'NODE · UNAVAILABLE', 'Monero’s code ↗ · the last one paid — NODE · UNAVAILABLE', 'RandomX ↗ · at work now — NODE · UNAVAILABLE'], 'and what stands round them is not wrong');

  now = null;
  await one.waitForFunction((s) => [...document.querySelectorAll(s)].every((e) => /stale/i.test(e.textContent)), `${PAGE} .vs .prov--node`, { timeout: 20_000 }).catch(() => {});
  same([await live(one), await print(one, 'Coins today', 'c'), await print(one, 'Mining', 'c')], [A, 'NODE · STALE', 'RandomX ↗ · at work now 870.0 MH/s NODE · STALE'], 'feeds that fall silent leave what they said last, and it is called stale');
  for (const p of [one, other, silent]) await p.context().close();
});

const sides = part('§4 · the two sides', async (ok, same) => {
  const page = await open();
  const lines = await page.$$eval(`${PAGE} [data-side]`, (all) => all.map((s) => [s.dataset.side, [...s.querySelectorAll('li')].map((l) => !!l.querySelector('b')?.textContent && !!l.querySelector('p')?.textContent)]));
  same(lines, [['btc', [true, true, true]], ['xmr', [true, true, true]]], 'three lines for what Bitcoin does better, and three for Monero, each with its reason');
  const rows = await page.$$eval(`${PAGE} .vs tbody tr`, (all) => all.map((r) => r.cells.length === 3 && [...r.cells].every((c) => c.textContent.trim())));
  ok(rows.length === 10 && rows.every(Boolean), 'the ten rows of the table have both sides filled', JSON.stringify(rows));
  await page.context().close();
});

const control = part('§5 · the control', async (ok, same) => {
  const at = (page) => page.$eval(`${PAGE} .dock`, (d) => [[...d.querySelectorAll('button')].map((b) => b.getAttribute('aria-pressed')).join(), d.querySelector('[aria-live="polite"]')?.textContent]);
  const TONIGHT = ['true,false', 'One house shows all it has. Of the other you see that somebody is home.'], BEFORE = ['false,true', 'Every house that these coins were in before, and the way from each to the next.'];
  const [keys, touch] = await Promise.all([open({ width: 1000, height: 640, reducedMotion: 'no-preference' }), open({ width: 390, hasTouch: true, isMobile: true })]);
  /** The still of the second state: which one it is, and whether it covers the stage. Null where there is none. */
  const second = (page) => page.$eval(`${PAGE} .stage`, (s) => { const i = s.querySelector('.before img'); if (!i) return null; const a = i.getBoundingClientRect(), b = s.querySelector('.live').getBoundingClientRect(); return [new URL(i.currentSrc || 'http://none/').pathname.match(/(wide|tall)-/)?.[1] ?? null, i.naturalWidth > 0 && ['x', 'y', 'width', 'height'].every((k) => Math.abs(a[k] - b[k]) < 1)]; });

  // keys alone, from the top of the document, and the picture goes along: its house sinks when the camera climbs
  const dot = `${PAGE} .leads circle`;
  await keys.waitForFunction((s) => document.querySelector(s.split(' .leads')[0] + ' canvas') && +document.querySelector(s)?.getAttribute('cy') > 0, dot, { timeout: 60_000 }).catch(() => {});
  const cy = () => keys.$eval(dot, (c) => +c.getAttribute('cy')).catch(() => NaN), from = await cy();
  let steps = 0;
  const on = (n) => keys.evaluate(([s, n]) => document.activeElement === document.querySelectorAll(s)[n], [`${PAGE} .dock button`, n]);
  while (!(await on(1)) && steps++ < 90) await keys.keyboard.press('Tab');
  await keys.keyboard.press('Enter');
  same(await at(keys), BEFORE, `by keys: ${steps} steps to the second button, and Enter shows where the coins were before`);
  await keys.waitForFunction(([s, y]) => +document.querySelector(s).getAttribute('cy') > y + 40, [dot, from], { timeout: 60_000 }).catch(() => {});
  ok((await cy()) > from + 40, 'and the picture follows', `the roof stood at ${from}, and stands at ${await cy()}`);
  same(await second(keys), [null, false], 'where it moves, the still of that state is neither shown nor fetched');
  await keys.keyboard.press('Shift+Tab');
  await keys.keyboard.press('Space');
  same(await at(keys), TONIGHT, 'and Space on the first one leads back');

  // touch alone, on a phone, with less motion: a still for each of the two
  same([await at(touch), await second(touch)], [TONIGHT, null], 'the page begins with tonight');
  await touch.locator(`${PAGE} .dock button`).nth(1).tap();
  await touch.waitForFunction((s) => document.querySelector(s)?.naturalWidth > 0, `${PAGE} .before img`, { timeout: 20_000 }).catch(() => {});
  same([await at(touch), await second(touch)], [BEFORE, ['tall', true]], 'by touch, with less motion: a tap shows where the coins were before, in words and in a still of its own');
  same([await touch.locator(`${PAGE} canvas`).evaluateAll((all) => all.filter((c) => c.closest('.stage')).length), await touch.evaluate(() => performance.getEntriesByType('resource').filter((r) => /\/(engine|scene|bitcoin-scene)-/.test(r.name)).length)], [0, 0], 'with less motion there is no moving picture, and none was fetched');
  await keys.context().close(); await touch.context().close();

  // that still against the engine. The share of their light that two pictures have at the same place is verify-stage's measure, and so is nine tenths
  const page = await pressing(moving).newPage({ viewport: { width: 1600, height: 900 } });
  await page.route('**/api/**', (r) => r.fulfill({ status: 503, body: '' }));
  // the picture is as large as the still, whatever height the head of the site leaves to the stage: so it is when the still is taken
  await page.addInitScript(() => { window.__still = { pr: 2 }; const s = new CSSStyleSheet(); s.replaceSync('.v7 .live { inset: 0 auto auto 0; width: 1600px; height: 900px }'); document.adoptedStyleSheets = [s]; });
  await page.goto(URL_OF, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__stills?.bitcoin, null, { timeout: 60_000 });
  const alike = await page.evaluate(async (s) => {
    const q = (sel) => document.querySelector(`${s} .stage ${sel}`), load = async (src) => { const i = Object.assign(new Image(), { src }); await i.decode(); return i; };
    const light = (e) => {
      const x = Object.assign(document.createElement('canvas'), { width: 64, height: 36 }).getContext('2d');
      x.imageSmoothingQuality = 'high'; x.drawImage(e, 0, 0, 64, 36);
      const d = x.getImageData(0, 0, 64, 36).data, g = Array.from({ length: 64 * 36 }, (_, i) => 0.2126 * d[4 * i] + 0.7152 * d[4 * i + 1] + 0.0722 * d[4 * i + 2]), ground = [...g].sort((a, b) => a - b)[230];
      return g.map((v) => Math.max(0, v - ground));
    };
    const drawn = light(q('canvas')), share = (g) => drawn.reduce((n, v, i) => n + Math.min(v, g[i]), 0) / drawn.reduce((n, v, i) => n + Math.max(v, g[i]), 0);
    return [share(light(await load(q('.before img').src))), share(light(await load(q('.live img').src)))];
  }, PAGE);
  ok(alike[0] >= 0.9 && alike[1] < 0.9, `${(100 * alike[0]).toFixed(1)} of 100 of its light is where the engine has it in that state, and of the first still's ${(100 * alike[1]).toFixed(1)}`, 'at least 90, and less than 90. If not, take it again: before/take.mjs');
  await page.close();
});

const still = part('§6 · without a script, and on a phone', async (ok, same) => {
  const all = await Promise.all([1440, 390].map(async (width) => {
    const [plain, page] = await Promise.all([open({ width, js: false }), open({ width })]);
    await page.waitForFunction((s) => [...document.querySelectorAll(s)].every((e) => /unavailable/i.test(e.textContent)), `${PAGE} .vs .prov--node`, { timeout: 20_000 }).catch(() => {});
    const a = await words(plain), b = await words(page);
    const wide = await page.$$eval(`${PAGE} *`, (es, w) => es.filter((e) => !e.closest('.stage') && e.getBoundingClientRect().right > w + 0.5).map((e) => e.className || e.tagName), width);
    // words for a screen reader alone are placed freely: held by nothing, they make the frame of the site scroll
    const grown = await page.evaluate(() => { const main = document.querySelector('main'); return [...document.querySelectorAll('body *')].filter((e) => e !== main && e.contains(main) && e.scrollHeight > e.clientHeight + 1).map((e) => `${e.className} ${e.scrollHeight} > ${e.clientHeight}`); });
    const h1 = await plain.locator('h1').count();
    await plain.context().close(); await page.context().close();
    return { width, a, b, wide, grown, h1 };
  }));
  // the second button does nothing there, so what it says stands below the first
  const SECOND = 'Where the coins were before: Every house that these coins were in before, and the way from each to the next.'.split(' ');
  for (const { width, a, b, wide, h1 } of all) {
    const from = a.findIndex((w, k) => w !== b[k]), more = a.splice(from, SECOND.length), i = b.findIndex((w, k) => w !== a[k]);
    same(more, SECOND, `at ${width} px the page without a script says what its second button would`);
    ok(a.length > 300 && a.length === b.length && i < 0, `and beside that the same ${b.length} words`, `${a.length} words, the first other one: ${a.slice(i, i + 6).join(' ')} / ${b.slice(i, i + 6).join(' ')}`);
    same(wide, [], `at ${width} px nothing reaches past the screen`);
    ok(h1 === 1, 'and there is one title');
  }
  const lost = await open({ width: 390, dead: true });
  ok(await lost.locator(`${PAGE} .dock`, { hasText: SECOND.join(' ') }).locator('.noscript').waitFor({ timeout: 20_000 }).then(() => true, () => false), 'and so does the page whose script never comes');
  await lost.context().close();
  // on a phone the page flows with the window, and there is no frame that could grow
  same(all[0].grown, [], 'at 1440 px, where the page scrolls in a frame, nothing around it can be scrolled');
});

const R = makeReporter('verify-p-bitcoin');
for (const [title, found] of await Promise.all([rules, facts, feeds, sides, control, still].map((run) => run()))) { R.group(title); for (const of of found) R.ok(...of); }
await Promise.all([browser.close(), moving.close()]);
process.exit(R.finish());
