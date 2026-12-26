/**
 * verify-p-bitcoin.mjs: Bitcoin and Monero side by side, /monero/comparison.
 *
 *   §1  the two rules against a calculation by hand, and what the page says of them on two days
 *   §2  every fixed fact has a day and a link, the page shows that link, and no figure stands without a source
 *   §3  live: each figure follows its feed, a silent feed leaves a dash, and a lost one what it said last
 *   §4  neither side of the comparison is longer than the other
 *   §5  the control: by keys, by touch, and with less motion
 *   §6  without a script every word is there, and on a phone nothing is wider than the screen
 *
 * What it does not see: whether the houses are well drawn, and whether a source still says what facts.ts
 * says it does. Of the picture it sees one thing, that it follows the control.
 *
 * Run against serve-dist, after `npm run build`. It never opens `/`, so it needs no word to the cold boot.
 */
import { BASE, launchChromium } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';
import { R as ROUTE } from './scripts/routes.mjs';
import { bitcoins, pace, payouts } from './src/v7/bitcoin/coins.ts';
import { FACTS } from './src/v7/bitcoin/facts.ts';

const PAGE = '[data-v7-page="bitcoin"]', DAY = '2026-12-26T12:00:00Z', LATER = '2029-04-17T12:00:00Z';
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

const { browser } = await launchChromium({ gl: true });

/** The page as somebody has it open. `tell` is asked at each request, so a feed can fall silent. */
async function open({ width = 1440, height = width < 700 ? 844 : 900, tell = () => null, at = DAY, quick = false, js = true, ...more } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', javaScriptEnabled: js, ...more });
  await ctx.route('**/api/**', (r) => {
    const d = tell()?.[new URL(r.request().url()).pathname.replace('/api/xmr/', '')];
    return r.fulfill(d ? { json: d } : { status: 503, json: { error: 'no' } }).catch(() => {});
  });
  if (js) await ctx.clock.setFixedTime(new Date(at));
  if (quick) await ctx.addInitScript(() => { window.__XMR_TIER_MS__ = { fast: 300, chain: 300, record: 300, market: 300 }; });
  const page = await ctx.newPage();
  await page.goto(BASE + ROUTE.MONERO + '/comparison', { waitUntil: 'load' });
  await page.waitForSelector(`${PAGE} h1#page-title`);
  return page;
}
const live = (page) => page.$$eval(`${PAGE} [data-live]`, (all) => Object.fromEntries(all.map((e) => [e.dataset.live, e.textContent])));
/** Until the page says so. What it says instead, if it never does. */
const until = async (page, id, text) => { await page.waitForFunction(([s, t]) => document.querySelector(s)?.textContent === t, [`${PAGE} [data-live="${id}"]`, text], { timeout: 20_000 }).catch(() => {}); return live(page); };
/** The small print of a row on one side, as it is read. */
const print = (page, row, side) => page.$eval(`${PAGE} .vs tbody`, (t, [r, s]) => [...t.rows].find((x) => x.cells[0].textContent === r)?.querySelector(`.${s} .src`)?.innerText.replace(/\s+/g, ' ').trim(), [row, side]);
const years = (page) => page.$$eval(`${PAGE} [data-year]`, (all) => Object.fromEntries(all.map((e) => [e.dataset.year, e.textContent.slice(4)])));
/** Everything that can be read on the page, word by word, without the words for how fresh a figure is. */
const words = async (page) => (await page.locator(PAGE).innerText()).replace(/· (loading|unavailable|stale)/gi, '').split(/\s+/).filter(Boolean);

const rules = part('§1 · the two rules', async (ok, same) => {
  // By hand. A year is 365 days. Bitcoin: 144 blocks a day, that is 52,560 a year, times 3.125 today, and half as
  // much after every halving, of which the last one here, in 2060, is the ninth from now. Monero: 0.3 in each of 525,600 minutes.
  const btc = { 2026: 164_250, 2028: 82_125, 2032: 41_062.5, 2040: 10_265.625, 2060: 320.80078125 }, xmr = 157_680;
  const pay = payouts(Date.parse(DAY)), of = (y) => pay.find((p) => p.year === +y);
  same(Object.keys(btc).map((y) => [y, of(y)?.btc, of(y)?.xmr]), Object.entries(btc).map(([y, n]) => [y, n, xmr]), 'what miners are paid is right for both coins in 2026, 2028, 2032, 2040 and 2060');
  // By hand: 980 days since the halving. Then a year after the next one, which comes 210,000 blocks, or 1,458 days and 8 hours, after it.
  same(bitcoins(Date.UTC(2026, 11, 26)), { there: 20_128_500, aDay: 450 }, 'the bitcoins of 26 December 2026: 19,687,500 and 980 days of 450');
  same(bitcoins(Date.UTC(2029, 3, 17, 8)), { there: 20_425_875, aDay: 225 }, 'and after the next halving: 20,343,750 and 365 days of 225');
  const row = (n, each = 117) => Array.from({ length: n }, (_, i) => ({ height: 500 - i, timestamp: 1e9 - i * each }));
  same([pace(row(9)), pace(row(10)), pace(row(20, 0)), pace(row(12).map((b, i) => (i ? b : { ...b, timestamp: null })))], [null, { n: 9, each: '1:57' }, null, { n: 10, each: '1:57' }], 'the time from block to block needs ten blocks with a clock that moves');

  const [now, later] = await Promise.all([open(), open({ at: LATER })]);
  const drawn = await years(now), hand = { 2026: '164,250', 2028: '82,125', 2032: '41,063', 2040: '10,266', 2060: '321' };
  same(Object.keys(hand).map((y) => drawn[y]), Object.values(hand).map((n) => `Bitcoin ${n}, Monero 157,680`), 'and the page writes those five years under their drawings');
  same(Object.keys(drawn).join(), '2026,2028,2032,2036,2040,2044,2048,2052,2056,2060', 'today, and the years of the halvings until 2060');
  const said = async (page) => [(await page.innerText(`${PAGE} .sh .src`)), await page.$eval(`${PAGE} .vs tbody`, (t) => t.rows[2].cells[1].innerText.split('\n')[0]), await print(page, 'Coins today', 'a'), Object.keys(await years(page))[0], /nearly the same number/.test(await page.innerText(PAGE)), /Today Monero makes more of them/.test(await page.innerText(PAGE))];
  same(await said(now), ['Numbers of 26 December 2026', '20.1 million', 'worked out from its rule ↗ since 20 Apr 2024, now 450 a day MODEL', '2026', true, false], 'on 26 December 2026 the page has the numbers of that day');
  same(await said(later), ['Numbers of 17 April 2029', '20.4 million', 'worked out from its rule ↗ since 20 Apr 2024, now 225 a day MODEL', '2029', false, true], 'and in 2029, after a halving, those of that one, and no sentence that is no longer true');
  ok(await now.locator(`${PAGE} section:has(.yrs) .chip.model, ${PAGE} section:has(.tree) .chip.model`).count() === 2, 'both drawings say that they are a model');
  await now.context().close(); await later.context().close();
});

const facts = part('§2 · the fixed facts', async (ok, same) => {
  const all = Object.entries(FACTS), page = await open();
  const bad = all.filter(([, f]) => !/^20\d\d(-[01]\d-[0-3]\d)?$/.test(f.day) || !/^https:\/\/\S+$/.test(f.href) || !f.name);
  ok(all.length === 15 && !bad.length, `each of the ${all.length} fixed facts has a day, a name and a link`, bad.map(([id]) => id).join() || 'there were 15');
  const links = await page.$$eval(`${PAGE} a`, (as) => as.map((a) => [a.dataset.fact ?? '', a.href, a.target, a.rel, a.checkVisibility() && a.innerText.trim().endsWith('↗')]));
  same([...new Set(links.map((l) => l[0]))].sort(), all.map(([id]) => id).sort(), 'the page shows the link of each of them, and no other link');
  const off = links.filter(([id, href, target, rel, seen]) => href !== FACTS[id]?.href || target !== '_blank' || rel !== 'noopener noreferrer' || !seen);
  ok(links.length > 0 && !off.length, 'each leads where facts.ts says, into a new tab, and tells that tab nothing', JSON.stringify(off));
  // a block with a number in it has a source in it: a link, a feed, or the word model
  const bare = await page.$$eval(`${PAGE} .vs td, ${PAGE} .agst li, ${PAGE} section:not(:has(.vs, .agst))`, (all) => all.filter((e) => /\d/.test(e.textContent) && !e.querySelector('a[data-fact], [data-live], .chip.model')).map((e) => e.textContent));
  same(bare, [], 'no number stands without a source');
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
  await keys.keyboard.press('Shift+Tab');
  await keys.keyboard.press('Space');
  same(await at(keys), TONIGHT, 'and Space on the first one leads back');

  // touch alone, on a phone, with less motion: only the still stands there, and the words change
  same(await at(touch), TONIGHT, 'the page begins with tonight');
  await touch.locator(`${PAGE} .dock button`).nth(1).tap();
  same(await at(touch), BEFORE, 'by touch: a tap shows where the coins were before');
  same([await touch.locator(`${PAGE} canvas`).evaluateAll((all) => all.filter((c) => c.closest('.stage')).length), await touch.evaluate(() => performance.getEntriesByType('resource').filter((r) => /\/(engine|scene|bitcoin-scene)-/.test(r.name)).length)], [0, 0], 'with less motion there is no moving picture, and none was fetched');
  await keys.context().close(); await touch.context().close();
});

const still = part('§6 · without a script, and on a phone', async (ok, same) => {
  const all = await Promise.all([1440, 390].map(async (width) => {
    const [plain, page] = await Promise.all([open({ width, js: false }), open({ width })]);
    await page.waitForFunction((s) => [...document.querySelectorAll(s)].every((e) => /unavailable/i.test(e.textContent)), `${PAGE} .vs .prov--node`, { timeout: 20_000 }).catch(() => {});
    const a = await words(plain), b = await words(page);
    const wide = await page.$$eval(`${PAGE} *`, (es, w) => es.filter((e) => !e.closest('.stage') && e.getBoundingClientRect().right > w + 0.5).map((e) => e.className || e.tagName), width);
    const h1 = await plain.locator('h1').count();
    await plain.context().close(); await page.context().close();
    return { width, a, b, wide, h1 };
  }));
  for (const { width, a, b, wide, h1 } of all) {
    const i = b.findIndex((w, k) => w !== a[k]);
    ok(a.length > 300 && a.length === b.length && i < 0, `at ${width} px the page without a script says the same ${b.length} words`, `${a.length} words, the first other one: ${a.slice(i, i + 6).join(' ')} / ${b.slice(i, i + 6).join(' ')}`);
    same(wide, [], `at ${width} px nothing reaches past the screen`);
    ok(h1 === 1, 'and there is one title');
  }
});

const R = makeReporter('verify-p-bitcoin');
for (const [title, found] of await Promise.all([rules, facts, feeds, sides, control, still].map((run) => run()))) { R.group(title); for (const of of found) R.ok(...of); }
await browser.close();
process.exit(R.finish());
