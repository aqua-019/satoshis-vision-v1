/**
 * verify-markets-dom.mjs: the Markets page (/live/markets) says what its feeds say, and only that.
 *
 *   1  two answers with nothing in common: every live figure follows, the drawn ranges too, and no
 *      other number on the page is a live one in disguise
 *   2  no answer at all, one stretch without an answer, answers of an older visit
 *   3  the fixed facts: each has its link and its day
 *   4  the long line: the fixed points and the feed's year agree where they meet
 *   5  each control by keyboard, by touch and with reduced motion, and what it says
 *   6  the drawings: the lines begin where their history does, the words beside them do not collide
 *   7  what the page asks for
 *   8  /learn/timeline and data/timeline.ts, which had no other gate when the old page went
 *
 * Every answer below is made up. api/_tests/verify-markets.mjs checks how /api/markets ranks and leaves
 * out pegged coins; this gate checks that the page shows the list that it is handed.
 *
 * Run: npm run build, node scripts/serve-dist.mjs 4173 &, npm run wait-preview, node verify-markets-dom.mjs
 */
import { readFileSync } from 'node:fs';
import { BASE, launchChromium, makeReporter } from './verify-lib.mjs';
import { CLOSED, DOORS, PLACES, READ_ON } from './src/v7/markets/facts.ts';
import { READ, long, priceAt } from './src/v7/markets/price/line.ts';

const R = makeReporter('verify-markets-dom');
const HOUR = 36e5, DAY = 864e5;
const URL_ = BASE + '/live/markets';

/* ── the answers ─────────────────────────────────────────────────────── */

/** From `first` over the lowest and the highest price to `last`, straight from one to the next. */
const way = (n, [first, lo, hi, last]) => {
  const at = [0, Math.round(n * 0.3), Math.round(n * 0.9), n - 1], v = [first, lo, hi, last];
  return Array.from({ length: n }, (_, i) => { const k = Math.max(0, at.findIndex((a, j) => j && i <= a) - 1); return v[k] + ((v[k + 1] - v[k]) * (i - at[k])) / (at[k + 1] - at[k]); });
};
const SPAN = { 7: [169, HOUR], 30: [361, 2 * HOUR], 90: [393, 5.51 * HOUR], 365: [366, DAY] };
const upTo = (n, step, end) => Array.from({ length: n }, (_, i) => Math.round(end - (n - 1 - i) * step));

/** One answer of the feeds. In A the price ends close to its highest in each stretch, in B close to its lowest. */
const A = {
  now: Date.UTC(2027, 2, 3, 14, 41), at: Date.UTC(2027, 2, 3, 14, 15),
  spot: { usd: 344.4, chg: 3.21, btc: 55_000 }, cap: 6.87e9, rank: 26,
  xmr: { 7: [300.1, 290.2, 345.3, 344.4], 30: [280.5, 251.6, 346.7, 344.4], 90: [240.8, 221.9, 361.1, 344.4], 365: [180.2, 171.3, 371.4, 344.4] },
  btc: [0.004, 0.0031, 0.0066, 0.0062618],
  meta: { ath: 812.34, athDate: '2027-02-02T09:00:00.000Z', atl: 0.2137, atlDate: '2015-01-14T00:00:00.000Z' },
  candle: (i) => [201 + i, 207 + i, 199 + i, 204 + i],
  venues: [['Kraken', 'EUR', 9e6], ['Kraken', 'USD', 1.21e7], ['Kraken', 'BTC', 1e5], ['HTX', 'USDT', 8.3e6], ['Bitfinex', 'USD', 7.4e5, true], ['Tiny', 'BTC', 900]],
  // symbol, rank, price, first and last of thirty days, days of history
  peers: [['ZEC', 11, 486, 400, 520], ['BCN', 712, 0.0014, 0.001, 0.0008, 17], ['DCR', 178, 14.6, 20, 21], ['MWC', 244, null, 9, 12]],
  majors: [['BTC', 1, 55_000, 50_000, 54_000], ['ETH', 2, 3100, 3300, 3000]],
};
const B = {
  now: Date.UTC(2027, 5, 5, 8, 5), at: Date.UTC(2027, 5, 5, 8),
  spot: { usd: 102.4, chg: -4.56, btc: 97_000 }, cap: 1.234e9, rank: 41,
  xmr: { 7: [131.1, 101.2, 132.3, 102.4], 30: [150.3, 99.4, 152.5, 102.4], 90: [190.6, 98.7, 211.8, 102.4], 365: [410.9, 97.1, 433.2, 102.4] },
  btc: [0.004, 0.001054, 0.0044, 0.0010557],
  meta: { ath: 955.55, athDate: '2018-01-09T00:00:00.000Z', atl: 0.1987, atlDate: '2016-02-11T00:00:00.000Z' },
  candle: (i) => [500 - i, 506 - i, 493 - i, 495 - i],
  venues: [['Poloniex', 'USDT', 4e5], ['Poloniex', 'BTC', 6e4]],
  peers: [['ZEC', 14, 311, 500, 410], ['BCN', 690, 0.0021, 0.001, 0.0019, 12], ['DCR', 163, 19.8, 20, 18], ['MWC', 251, 7.7, 9, 6]],
  majors: [['BTC', 1, 97_000, 90_000, 99_000], ['ETH', 3, 2800, 3300, 3500]],
};
const NAMES = { ZEC: 'zcash', BCN: 'bytecoin', DCR: 'decred', MWC: 'mimblewimblecoin', BTC: 'bitcoin', ETH: 'ethereum' };
const thirty = ([, , , first, last, days = 31], end) => ({ t: upTo(days, DAY, end), p: Array.from({ length: days }, (_, i) => first + ((last - first) * i) / (days - 1)) });

/** The site's own API, over one of them. `silent` names the days, or the kinds, that get no answer. */
function api(F, silent = []) {
  const AT = F?.at;
  const member = (id, symbol, rank, price, marketCap, charted = true) => ({ id, symbol, name: symbol, rank, price, marketCap, change24h: 1, charted, pinned: id === 'monero' });
  const markets = (days) => {
    const xmr = { id: 'monero', symbol: 'XMR', status: 'live', at: AT, t: upTo(...SPAN[days], AT), p: way(SPAN[days][0], F.xmr[days]) };
    // a coin that the list names and that has no line of its own is in no drawing and in no row
    const group = (rows) => ({ status: 'live', at: AT, source: 'x', excluded: [{ id: 'tether', reason: 'pegged' }], members: [member('monero', 'XMR', F.rank, F.spot.usd, F.cap), ...rows.map(([s, rank, price]) => member(NAMES[s], s, rank, price, 1e8)), member('verge', 'XVG', 420, 0.0019, 3e7, false)] });
    const lines = (rows) => [xmr, ...rows.map((r) => ({ id: NAMES[r[0]], symbol: r[0], status: 'live', at: AT, ...thirty(r, AT) }))];
    return { v: 1, days, fetchedAt: new Date(AT).toISOString(), partial: false, meta: { status: 'live', ...F.meta }, rankings: { peers: group(F.peers), majors: group(F.majors) }, series: { peers: lines(F.peers), majors: lines(F.majors) } };
  };
  const chart = (days, btc) => {
    const [n, step] = days === 365 ? SPAN[365] : [days * 24 + 1, HOUR], p = way(n, btc ? F.btc : F.xmr[days] ?? F.xmr[90]), t = upTo(n, step, AT);
    return { prices: p.map((v, i) => [t[i], v]), total_volumes: p.map((_, i) => [t[i], 5e7]) };
  };
  return (route) => {
    const u = new URL(route.request().url()), q = u.searchParams, path = q.get('path') ?? '', days = Number(q.get('days')), kind = u.pathname === '/api/markets' ? 'markets' : path.split('/').pop();
    const say = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    if (!F || silent.includes(days) || silent.includes(kind) || (kind === 'markets' && !SPAN[days]) || !/^\/api\/(markets|coingecko)$/.test(u.pathname)) return route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
    if (kind === 'markets') return say(markets(days));
    if (kind === 'price') return say({ monero: { usd: F.spot.usd, usd_24h_change: F.spot.chg }, bitcoin: { usd: F.spot.btc, usd_24h_change: 0.7 } });
    if (kind === 'ohlc') return say(Array.from({ length: 180 }, (_, i) => [Math.floor(F.now / (4 * HOUR)) * 4 * HOUR - (179 - i) * 4 * HOUR, ...F.candle(i)]));
    if (kind === 'tickers') return say({ tickers: F.venues.map(([name, target, usd, odd]) => ({ base: 'XMR', target, market: { name, identifier: name.toLowerCase() }, converted_volume: { usd }, bid_ask_spread_percentage: 0.2, trust_score: 'green', is_anomaly: !!odd })) });
    return say(chart(days, q.get('vs_currency') === 'btc'));
  };
}

/* ── what the page has to say to them, worked out here and not with the page's own code ── */

const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const date = (t, long_) => { const d = new Date(t), m = MONTH[d.getUTCMonth()]; return `${d.getUTCDate()} ${long_ ? m : m.slice(0, 3)} ${d.getUTCFullYear()}`; };
const money = (v, digits = 2) => (v === null ? '—' : v >= 1000 ? '$' + Math.round(v).toLocaleString('en-US') : '$' + (v >= 1 ? v.toFixed(2) : v.toPrecision(digits)));
const percent = (v) => (v > 0 ? '+' : '−') + Math.abs(v * 100).toFixed(1) + '%';
const large = (v) => (v >= 1e9 ? `$${(v / 1e9).toFixed(2)} B` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)} M` : v >= 1e4 ? `$${(v / 1e6).toFixed(2)} M` : '$' + v);
const place = (n) => n + ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] && Math.floor((n % 100) / 10) !== 1 ? { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] : 'th');
const NAME = ['7 days', '30 days', '90 days', '1 year', 'Since 2014'];

function wanted(F) {
  const { spot, meta, xmr } = F, days = [7, 30, 90, 365], ath = Date.parse(meta.athDate), atl = Date.parse(meta.atlDate);
  const four = days.map((d) => { const [n, step] = SPAN[d], p = way(n, xmr[d]), t = upTo(n, step, F.at), at = (v) => t[p.indexOf(v)]; return { first: [p[0], t[0]], lo: [Math.min(...p), at(Math.min(...p))], hi: [Math.max(...p), at(Math.max(...p))], last: [p[n - 1], t[n - 1]] }; });
  const start = long().p[0], all = { first: [start, long().t[0]], lo: [meta.atl, atl], hi: [meta.ath, ath], last: [spot.usd, F.at] };
  const chg = [...four.map((r) => percent(r.last[0] / r.first[0] - 1)), '×' + Math.round(spot.usd / start)];
  const by = new Map();
  for (const [name, , usd, odd] of F.venues) { const v = by.get(name) ?? { usd: 0, pairs: 0, odd: 0 }; v.usd += usd; v.pairs++; v.odd += odd ? 1 : 0; by.set(name, v); }
  const venues = [...by].sort((a, b) => b[1].usd - a[1].usd), candle = F.candle(179), low = F.btc.indexOf(Math.min(...F.btc)), lowAt = upTo(366, DAY, F.at)[[0, 110, 329, 365][low]];
  const row = ([s, rank, price, first, last], k) => [s, k ? percent(k) : percent(last / first - 1), `${place(rank)}, ${money(price, 3)}`];
  const ranked = (rows) => [['XMR', F.rank, spot.usd, xmr[30][0], xmr[30][3]], ...rows].sort((a, b) => b[4] / b[3] - a[4] / a[3]).map((r) => row(r)).map(([s, c, w]) => s + w + c);
  return {
    'the price and its day': `${money(spot.usd)}${percent(spot.chg / 100)} in 24 hours`,
    'the five names in the picture': NAME.map((n, i) => n.toLowerCase() + chg[i]),
    'the highest summit': `The highest summit${money(meta.ath)}${date(ath, true)}. The lowest was ${money(meta.atl)}, in ${date(atl, true).replace(/^\d+ /, '')}.`,
    'the nearest ridge': `Nearest ridge, 7 days${money(four[0].lo[0])} to ${money(four[0].hi[0])}Lowest and highest of ${SPAN[7][0]} prices in this stretch, ${chg[0]} from its first price to today.`,
    'where the prices are from': F === A ? 'Prices from CoinGecko, 3 Mar, 14:41 UTC' : 'Prices from CoinGecko, 5 Jun, 08:05 UTC',
    'first, lowest, highest and last of each stretch': [...four, all].map((r, i) => [NAME[i], ...[r.first, r.lo, r.hi, r.last].map(([v, t]) => `${money(v)}, ${date(t)}`), chg[i]].join(' | ')),
    'the six figures': [
      `In dollars${money(spot.usd)}${percent(spot.chg / 100)} in 24 hours`, `In bitcoin${(spot.usd / spot.btc).toPrecision(3)}XMR / BTC`, `All coins together${large(F.cap)}${place(F.rank)} of all coins`,
      `Traded in 24 hours${large(F.venues.reduce((s, v) => s + v[2], 0))}on ${venues.length} ${venues.length === 1 ? 'exchange' : 'exchanges'}`, `Highest ever${money(meta.ath)}${date(ath)}`, `Lowest ever${money(meta.atl)}${date(atl)}`],
    'the last four hours': `four hours to ${F === A ? '3 Mar, 12:00' : '5 Jun, 08:00'} open ${candle[0]} high ${candle[1]} low ${candle[2]} close ${candle[3]}`,
    'the price in bitcoin': (spot.usd / spot.btc).toPrecision(3),
    'the year in bitcoin': F === A
      ? `A dollar price mixes two things, Monero and the dollar. Against bitcoin the year looks different: from the low in ${date(lowAt, true).replace(/^\d+ /, '')}, one XMR now buys ${Math.round((F.btc[3] / F.btc[1] - 1) * 100)}% more of it.`
      : 'A dollar price mixes two things, Monero and the dollar. Against bitcoin the year looks much the same: one XMR now stands within 1% of its low.',
    'the privacy coins': ranked(F.peers),
    'the largest coins': ranked(F.majors),
    'the exchanges': venues.slice(0, F === A ? 3 : 1).map(([n, v]) => `${n}${large(v.usd)}${v.pairs} ${v.pairs === 1 ? 'pair' : 'pairs'}${v.odd ? `, ${v.odd} flagged` : ''}`),
    'what a grain is': `One grain is $${F === A ? '200,000' : '5,000'} traded in the last 24 hours.`,
    'the exchanges with less': F === A ? 'And with less: Tiny' : '',
  };
}
/** The highest and the lowest price ever, in the picture's card and among the six figures, and then of the stretch since 2014, in its card and in the table. */
const records = ([hi, hiAt], [lo, loAt]) => [`The highest summit${money(hi)}${date(hiAt, true)}. The lowest was ${money(lo)}, in ${date(loAt, true).replace(/^\d+ /, '')}.`, `Highest ever${money(hi)}${date(hiAt)}`, `Lowest ever${money(lo)}${date(loAt)}`,
  `Since 2014${money(lo)} to ${money(hi)}Drawn so that each doubling is the same climb.`, `${money(lo)}, ${date(loAt)} to ${money(hi)}, ${date(hiAt)}`];

/* ── the browser ─────────────────────────────────────────────────────── */

/** What is drawn on a canvas, noted: the words with their boxes, and the lines with where they begin and end. */
const WATCH = () => {
  const P = CanvasRenderingContext2D.prototype, notes = new WeakMap();
  const of = (c) => notes.get(c) ?? notes.set(c, { texts: [], lines: [], path: [] }).get(c);
  const wrap = (name, note) => { const own = P[name]; P[name] = function (...a) { note(this, ...a); return own.apply(this, a); }; };
  wrap('beginPath', (c) => { of(c.canvas).path = []; });
  wrap('moveTo', (c, x, y) => of(c.canvas).path.push([x, y]));
  wrap('lineTo', (c, x, y) => of(c.canvas).path.push([x, y]));
  wrap('stroke', (c) => { const n = of(c.canvas); if (n.path.length > 8) n.lines.push({ col: c.strokeStyle, from: n.path[0][0], to: n.path.at(-1)[0], n: n.path.length }); });
  wrap('fillText', (c, s, x, y) => { const w = c.measureText(s).width, l = x - w * ({ center: 0.5, right: 1 }[c.textAlign] ?? 0); of(c.canvas).texts.push({ s, l, r: l + w, y }); });
  const { set, get } = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'width');
  Object.defineProperty(HTMLCanvasElement.prototype, 'width', { get, set(v) { notes.delete(this); set.call(this, v); } });
  window.__drawn = (sel) => { const cv = document.querySelector(`${sel} canvas`), n = cv && notes.get(cv); return n?.texts.length ? { ...n, w: cv.clientWidth } : null; };
};

const { browser } = await launchChromium({ gl: true });
const problems = [];
async function open(answer, { path = '', w = 1200, h = 860, calm = false, touch = false, js = true, before, base = URL_, now = A.now } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: calm ? 'reduce' : 'no-preference', javaScriptEnabled: js, ...(touch ? { hasTouch: true, isMobile: true } : {}) });
  const page = await ctx.newPage(), asked = [];
  page.on('pageerror', (e) => problems.push(`${path || '/'} ${e.message}`));
  page.on('request', (r) => { const u = new URL(r.url()); if (u.origin !== new URL(BASE).origin) asked.push(r.url()); else if (u.pathname.startsWith('/api/')) asked.push(u.pathname + u.search); });
  // the day is fixed and the timers are the browser's own: page.clock would swallow what fails in one of them
  await page.addInitScript((ms) => { globalThis.Date = class extends Date { constructor(...a) { super(...(a.length ? a : [ms])); } static now() { return ms; } }; }, now);
  await page.addInitScript(WATCH);
  if (before) await page.addInitScript(before.run, before.with);
  await page.route('**/api/**', answer);
  await page.goto(base + path, { waitUntil: 'load' });
  return { page, asked, shut: () => ctx.close() };
}
const text = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s)].map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()), `.p-markets ${sel}`);
const until = (page, what, arg) => page.waitForFunction(what, arg, { timeout: 45_000, polling: 100 }).then(() => true, () => false);
const card = async (page) => (await text(page, '.stretch'))[0];
const same = (got, want) => JSON.stringify(got) === JSON.stringify(want);

/* ── 1 · two answers ─────────────────────────────────────────────────── */

const read = async (page) => {
  await until(page, () => document.querySelectorAll('.p-markets .ktag i').length === 5);
  const seg = page.locator('.p-markets section .seg button'), coins = await text(page, '.rank li');
  await seg.nth(1).click();
  await until(page, () => [...document.querySelectorAll('.p-markets .rank b')].some((b) => b.textContent.startsWith('BTC')));
  const largest = await text(page, '.rank li');
  await seg.nth(0).click();
  return {
    'the price and its day': (await text(page, '.quote'))[0],
    'the five names in the picture': await text(page, '.ktag'),
    'the highest summit': (await text(page, '.ath'))[0],
    'the nearest ridge': await card(page),
    'where the prices are from': (await text(page, '.prov-from'))[0],
    'first, lowest, highest and last of each stretch': await page.evaluate(() => [...document.querySelectorAll('[data-stretches] tbody tr')].map((r) => [...r.children].map((c) => c.textContent).join(' | '))),
    'the six figures': await text(page, '.now li'),
    'the last four hours': (await text(page, '[data-read]'))[0],
    'the price in bitcoin': (await text(page, '.big'))[0],
    'the year in bitcoin': (await text(page, '.rev .lead'))[0],
    'the privacy coins': coins,
    'the largest coins': largest,
    'the exchanges': await text(page, '.jars li'),
    'what a grain is': (await text(page, '.jars, .jarless')).length ? await page.evaluate(() => document.querySelector('.p-markets .jars').closest('section').querySelector('.sh p').textContent) : '',
    'the exchanges with less': (await text(page, '.rest'))[0] ?? '',
  };
};
/** Every piece of text with a figure in it, but for the fixed facts and for the words that are the same on any day. */
const LASTING = /\b(7|30|90) days\b|\b1 year\b|\b[Ss]ince 2014\b|\bin 24 hours\b|\bin the last 24 hours\b|\bRead on 26 Dec 2026\b|\bXMR \/ BTC\b/g;
const figures = (page) => page.evaluate((src) => {
  const out = [], w = document.createTreeWalker(document.querySelector('.p-markets'), NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode()); ) {
    const e = n.parentElement;
    if (e.closest('[data-fact], script, style')) continue;
    // a date is made of one element, a sentence of several pieces: the smallest block has them all
    const s = (e.closest('td, p, li, b, span, th, h2, button, caption') ?? e).textContent.replace(/\s+/g, ' ').trim();
    if (/\d/.test(s.replace(new RegExp(src, 'g'), ''))) out.push(s);
  }
  return [...new Set(out)];
}, LASTING.source);
/** How high the end of each range stands in the window. */
const heights = (page) => page.evaluate(() => [...document.querySelectorAll('.p-markets .ktag')].map((e) => { const b = e.getBoundingClientRect(); return e.style.visibility === 'visible' ? Math.round(b.top) : null; }));

const [a, b] = await Promise.all([open(api(A)), open(api(B), { now: B.now })]);
const [gotA, gotB] = await Promise.all([read(a.page), read(b.page)]);
R.group('1 · two answers with nothing in common');
const wantA = wanted(A), wantB = wanted(B);
for (const k of Object.keys(wantA)) {
  const bad = [[gotA[k], wantA[k]], [gotB[k], wantB[k]]].filter(([g, w]) => !same(g, w));
  R.ok(!bad.length, `${k}: ${typeof wantA[k] === 'string' ? `"${wantA[k].slice(0, 60)}" and "${wantB[k].slice(0, 60)}"` : `${wantA[k].length} and ${wantB[k].length} entries`}`, bad.map(([g, w]) => `got  ${JSON.stringify(g)}\n     want ${JSON.stringify(w)}`).join('\n     '));
}
const [inA, inB, highA, highB] = await Promise.all([figures(a.page), figures(b.page), heights(a.page), heights(b.page)]);
// the first price of the long line is a fixed point, so it is the same whatever the feed says
const start = `${money(long().p[0])}, ${date(long().t[0])}`, stuck = inA.filter((s) => inB.includes(s) && s !== start);
R.ok(inA.length > 25 && !stuck.length, `no other figure stands still: ${inA.length} and ${inB.length} pieces of text have one, and none is the same in both`, stuck.join(' · '));
R.ok(highA.every((y, k) => y !== null && highB[k] !== null && highB[k] - y > 25), `the drawn ranges follow the feed: each ends lower when its last price is close to its lowest (${highA.join(', ')} px and ${highB.join(', ')} px from the top)`);

/* ── 7 · what it asks for ────────────────────────────────────────────── */

const hist = a.asked.filter((u) => /^\/api\/(markets|coingecko)/.test(u) && !u.includes('simple')), away = [...a.asked, ...b.asked].filter((u) => !u.startsWith('/api/'));
const days = hist.filter((u) => u.startsWith('/api/markets')).map((u) => u.replace(/\D+/g, '')).sort((x, y) => x - y);

/* ── 6 · the drawings ────────────────────────────────────────────────── */

const DRAWN = ['.cand', '.btc', '.race'];
/** Scrolls to a drawing, which is made only once it is seen, and tells what is on it. */
async function drawing(page, sel) {
  await page.locator(`.p-markets ${sel}`).evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await until(page, (s) => window.__drawn(`.p-markets ${s}`), sel);
  return page.evaluate((s) => window.__drawn(`.p-markets ${s}`), sel);
}
/** Two words on one line that touch, and words that leave the drawing. */
const clash = ({ texts, w }) => texts.flatMap((t, i) => [...(t.l < -0.5 || t.r > w + 0.5 ? [`"${t.s}" leaves it`] : []), ...texts.slice(i + 1).filter((o) => Math.abs(o.y - t.y) < 12 && o.l < t.r + 4 && t.l < o.r + 4).map((o) => `"${t.s}" and "${o.s}"`)]);
const colours = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.p-markets .rank li')].map((l) => [l.querySelector('b').firstChild.data, l.style.getPropertyValue('--c').toLowerCase()])));

/* ── the other visits ────────────────────────────────────────────────── */

// answers of yesterday, and of the day before for the week, kept in the browser. One of their coins had no line
const YESTERDAY = { run: (all) => { for (const [k, v] of all) localStorage.setItem(k, JSON.stringify({ at: v.at, data: v.data })); }, with: [
  ['mh:v1:ohlc|monero|usd|30', { at: A.now - DAY, data: Array.from({ length: 40 }, (_, i) => ({ t: A.now - DAY - (40 - i) * 4 * HOUR, o: 320 + i, h: 324 + i, l: 318 + i, c: 322 + i, v: 1 })) }],
  ['mh:v1:members|peers|usd|0', { at: A.now - DAY, data: [['monero', 'XMR', 26, 321], ['zcash', 'ZEC', 11, null], ['decred', 'DCR', 178, 14.6]].map(([id, symbol, rank, price]) => ({ id, symbol, name: symbol, rank, price, marketCap: 5e9, change24h: 1, charted: true, pinned: id === 'monero' })) }],
  ['mh:v1:chart|zcash|usd|30', { at: A.now - DAY, data: { t: Array.from({ length: 30 }, (_, i) => A.now - (30 - i) * DAY), data: Array.from({ length: 30 }, (_, i) => 400 - 2 * i) } }],
  ['mh:v1:chart|monero|usd|30', { at: A.now - DAY, data: { t: Array.from({ length: 30 }, (_, i) => A.now - (30 - i) * DAY), data: Array.from({ length: 30 }, (_, i) => 300 + i) } }],
  ['mh:v1:chart|monero|usd|7', { at: A.now - 2 * DAY, data: { t: upTo(40, HOUR, A.now - 2 * DAY), data: Array.from({ length: 40 }, (_, i) => 290 + i) } }],
  ['mh:v1:samples|monero|btc|365', { at: A.now - DAY, data: { t: upTo(366, DAY, A.now - DAY), p: way(366, A.btc), v: [], stepMs: DAY } }],
] };
const FIVE_DAYS_AGO = { run: YESTERDAY.run, with: [YESTERDAY.with[1], ['mh:v1:chart|monero|usd|90', { at: A.now - 5 * DAY, data: { t: upTo(90, DAY, A.now - 5 * DAY), data: Array.from({ length: 90 }, (_, i) => 240 + i) } }]] };
const JANUARY = Date.UTC(2027, 0, 5, 14, 41);
const [none, part, old, oldPhone, phone, calm, wide, bare, above, below, early] = await Promise.all([
  open(api(null), { calm: true }),
  // one of the coins has no line here
  open(api({ ...A, peers: [A.peers[0], ['DCR', 178, 14.6, 20, 21, 0]] }, [90, 'price']), { path: '?range=90D' }),
  // nothing new
  open(api(null), { calm: true, before: YESTERDAY }),
  // new are here the price of this minute and the exchanges
  open(api(A, [7, 30, 90, 365]), { calm: true, before: YESTERDAY, w: 390, h: 844, touch: true }),
  open(api(A), { w: 390, h: 844, touch: true, calm: true }),
  open(api(A), { calm: true, w: 1440, h: 900 }),
  open(api(A), { calm: true, w: 1760, h: 990 }),
  open(api(null), { js: false, w: 1440, h: 900 }),
  // CoinGecko's own two records are up to a day old. Beyond them are here the price of this minute and an hour of the week, there a candle that ends at midnight and a day of the year
  open(api({ ...A, spot: { ...A.spot, usd: 901.5 }, xmr: { ...A.xmr, 7: [300.1, 0.1512, 345.3, 344.4] } }, [90]), { before: FIVE_DAYS_AGO }),
  open(api({ ...B, candle: (i) => (i === 177 ? [323, 1200, 316, 318] : B.candle(i)), xmr: { ...B.xmr, 365: [410.9, 0.1111, 999.9, 102.4] } }), { now: B.now }),
  // no record at all, on a day when January 2026 is still in the year
  open(api({ ...A, now: JANUARY, at: JANUARY - 26 * 6e4, meta: { ath: null, athDate: null, atl: null, atlDate: null } }), { now: JANUARY }),
]);

{
  const day = (n, F, share) => upTo(...SPAN[n], F.at)[Math.round(SPAN[n][0] * share)], want = [records([901.5, A.now], [0.1512, day(7, A, 0.3)]), records([1200, Date.UTC(2027, 5, 4)], [0.1111, day(365, B, 0.3)])];
  // the one that stands fixed, with the price of its hour and not of its day
  want.push(['The highest summit—No answer from CoinGecko yet.', 'Highest ever——', 'Lowest ever——', ...records([797.73, Date.UTC(2026, 0, 14)], [0.216, Date.UTC(2015, 0, 13)]).slice(3)]);
  const got = await Promise.all([above, below, early].map(async ({ page }, i) => {
    await until(page, ([s, n]) => document.querySelector('.p-markets .ath').textContent.replace(/\s+/g, ' ').trim() === s && document.querySelectorAll('.p-markets .ktag i').length === n, [want[i][0], 5]);
    await page.locator('.p-markets .dock .seg button').nth(5).click();
    await until(page, () => /^Since 2014/.test(document.querySelector('.p-markets .stretch').textContent));
    return [(await text(page, '.ath'))[0], ...(await text(page, '.now li')).slice(-2), await card(page), (await text(page, '[data-stretches] tbody tr:last-child td')).slice(1, 3).join(' to ')];
  }));
  R.ok(same(got.slice(0, 2), want.slice(0, 2)), `a price beyond the highest and the lowest ever is the new one, wherever the page has it and wherever it is named, though CoinGecko's record is still the old: "${want.slice(0, 2).flatMap((w) => w.slice(1, 3)).join('", "')}"`, JSON.stringify(got, null, 1));
  R.ok(same(got[2], want[2]), `without that record nothing is called the highest or the lowest ever, and since 2014 the summit of January 2026 still counts: "${got[2][3]}"`, JSON.stringify(got[2], null, 1));
}

R.group('2 · no answer, one stretch without, an old one');
await until(none.page, () => /unavailable/.test(document.querySelector('.p-markets .cand').textContent) && /gives no answer/.test(document.querySelector('.p-markets .stretch').textContent));
const silent = await none.page.evaluate(() => document.querySelector('.p-markets').innerText.replace(/\s+/g, ' ')), left = await figures(none.page);
R.ok(same(left, ['A week in front, twelve years at the back. Every ridge ends on 26 Dec 2026.']), 'silent: the only figure left on the page is the day of the stored picture, and it says so', left.join(' · '));
R.ok(!/\btoday\b|\bnow\b|\$\d|[+−×]\d/.test(silent), 'silent: no sentence says "today" or "now", no price and no change is anywhere');
const dash = await none.page.evaluate(() => [...document.querySelectorAll('.p-markets :is(.quote b, .ath b, .stretch b, .now b, .big, [data-read])')].map((e) => e.textContent));
R.ok(dash.length === 11 && dash.every((s) => s === '—'), `silent: an em-dash stands for each of the ${dash.length} figures`, dash.join(' '));
R.ok((await text(none.page, '.quiet')).filter((s) => /unavailable/.test(s)).length === 3 && !(await text(none.page, '.rank li, .jars li')).length, 'silent: the drawings say that CoinGecko is unavailable, and no coin and no exchange is made up');
await until(none.page, () => document.querySelector('.degraded-banner'));
const under = await none.page.evaluate(() => {
  const foot = document.querySelector('.degraded-banner')?.getBoundingClientRect().bottom ?? 1e9;
  return [...document.querySelectorAll('.p-markets .stage :is(h1, p, b, .m, .ktag, button)')].filter((e) => !e.closest('.sr-only') && e.getClientRects().length && e.getBoundingClientRect().top < foot).map((e) => e.textContent);
});
R.ok(!under.length, 'silent: the notice of the site that its feeds are down lies over no word of the stage', under.join(' · '));
{
  await until(calm.page, () => /169 prices/.test(document.querySelector('.p-markets .stretch').textContent));
  const room = await Promise.all([bare, none, calm].map(({ page }) => page.evaluate(() => Math.round(document.querySelector('.p-markets .stretch').getBoundingClientRect().height))));
  R.ok(new Set(room).size === 1, `the card of a stretch is as high before an answer and without one as with one, so that nothing in it jumps (${room.join(', ')} px)`);
}

await until(part.page, () => document.querySelectorAll('.p-markets .ktag i').length === 4);
const rows = await part.page.evaluate(() => [...document.querySelectorAll('[data-stretches] tbody tr')].map((r) => r.textContent)), tags = await heights(part.page);
R.ok(/^90 days—CoinGecko gives no answer/.test(await card(part.page)), `one stretch without an answer says so: "${await card(part.page)}"`);
R.ok(rows.filter((s) => s.includes('No answer from CoinGecko')).length === 1 && rows[2].includes('No answer') && same(tags.map((y) => y !== null), [true, true, false, true, true]), 'and the other four keep their figures and their place in the picture', `${rows.join('\n     ')}\n     ${tags}`);
{
  const [quote] = await text(part.page, '.quote'), [from] = await text(part.page, '.prov-from');
  R.ok(quote.startsWith('—') && from === 'Prices from CoinGecko, 3 Mar, 14:15 UTC', `without the price of this minute the ridges still say whose prices they are: "${from}"`, `${quote} · ${from}`);
}

await until(old.page, () => /older answer/.test(document.querySelector('.p-markets .stretch')?.textContent ?? '') || document.querySelector('.p-markets [role=slider]'));
await old.page.locator('.p-markets .dock .seg button').nth(2).click();
await until(old.page, () => /30 days/.test(document.querySelector('.p-markets .stretch .m').textContent));
const kept = { card: await card(old.page), from: (await text(old.page, '.prov-from'))[0], note: await text(old.page, '.cand .old'), coins: await text(old.page, '.rank li'), list: (await text(old.page, '.now li'))[2], race: await text(old.page, '.race .old'), n: await old.page.locator('.p-markets [role=slider]').getAttribute('aria-valuemax') };
R.ok(/^30 days\$300\.00 to \$329\.00.*to 2 March 2027\. Kept from an older answer/.test(kept.card) && kept.n === '40' && [kept.note[0], kept.from].every((s) => s === 'CoinGecko · stale · reconnecting, last 2 Mar, 14:41 UTC'), `answers of the last visit are shown with their day, and as old ones, beside the buttons and above the drawings (${kept.n} candles, "${kept.note[0]}")`, JSON.stringify(kept));
R.ok(same(kept.coins, ['XMR26th, $321.00+9.7%', 'ZEC11th, —−14.5%', 'DCR178th, $14.60—']) && same(kept.race, kept.note) && kept.list === 'All coins together$5.00 B26th of all coins · stale', `so are its coins, and what one of them does not have is a dash (${kept.coins.join(' · ')})`, JSON.stringify(kept));
{
  const said = await Promise.all([above, oldPhone].map(async ({ page }) => { await until(page, () => /stale:/.test(document.querySelector('.p-markets .prov-from').textContent)); return (await text(page, '.prov-from'))[0]; }));
  R.ok(same(said, ['90 days (26 Feb)', 'every ridge (1 Mar to 2 Mar)'].map((s) => `Prices from CoinGecko, 3 Mar, 14:41 UTC · stale: ${s}`)), `beside a newer price the older answers are named, each with its day: "${said.join('" and "')}"`);
}

{
  const over = [];
  for (const [w, { page }] of [[1200, old], [390, oldPhone]]) {
    await until(page, () => document.querySelectorAll('.p-markets .cv > .old').length === 3);
    over.push(...await page.evaluate((w) => [...document.querySelectorAll('.p-markets .cv > .old')].flatMap((e) => {
      const b = e.getBoundingClientRect(), box = e.parentElement, hit = [box.querySelector('canvas') ?? box, ...box.closest('section').querySelectorAll('h2, p, [data-read], .seg')].filter((o) => { const r = o.getBoundingClientRect(); return o !== e && !o.closest('.sr-only') && r.bottom > b.top && r.top < b.bottom && r.right > b.left && r.left < b.right; });
      return hit.length || b.left < 0 || b.right > innerWidth || !e.checkVisibility() ? [`${box.className} at ${w}: ${hit.map((o) => o.textContent.slice(0, 30) || o.tagName).join(', ')}`] : [];
    }), w));
  }
  R.ok(!over.length, 'the note on an old answer stands above its drawing and hides neither it nor other words, at 1,200 and at 390 px', over.join(' · '));
}

/* ── 3 · the facts ───────────────────────────────────────────────────── */

R.group('3 · the fixed facts');
const facts = await calm.page.evaluate(() => [...document.querySelectorAll('.p-markets [data-fact]')].map((e) => ({ links: [...e.querySelectorAll('a')].map((x) => [x.href, x.rel, x.target]), day: (e.querySelector('time') ?? e.closest('section').querySelector('.sh time'))?.dateTime ?? '' })));
const hrefs = [CLOSED.href, ...DOORS.map((d) => d.href), ...PLACES.flatMap((p) => p.href ?? [])];
R.ok(facts.length === hrefs.length && same(PLACES.filter((p) => !p.href).map((p) => p.name), ['Instant swaps']) && facts.every((f, i) => f.links.length === 1 && new URL(hrefs[i]).href === f.links[0][0] && f.links[0][0].startsWith('https://')), `${facts.length} facts, each with the link of its source. Only the three companies that swap at once are named without one`, JSON.stringify(facts));
R.ok(same(facts.map((f) => f.day), [CLOSED.year, ...DOORS.map((d) => d.day), ...PLACES.flatMap((p) => (p.href ? READ_ON : []))]) && facts.every((f) => /^\d{4}(-\d\d-\d\d)?$/.test(f.day)), `each with its own day, or at least its year (${facts.map((f) => f.day).join(', ')})`);
R.ok(facts.every((f) => f.links[0]?.[1].includes('noopener') && f.links[0][2] === '_blank'), 'and each link opens beside the page, without a way back into it');
// every sentence with a word of this kind is in the list, so that a new one is red until somebody has read it
const said = await calm.page.evaluate(() => [...new Set([...document.querySelectorAll('.p-markets :is(h1, h2, p, li, th, td, button, caption, .m, .src, [aria-label])')].flatMap((e) => [e.getAttribute('aria-label') ?? '', ...e.textContent.split(/(?<=[.!?])\s+/)]))]), advice = said.filter((s) => /\b(buy|sell|invest|hold on|undervalued|overvalued|cheap(er)?|bullish|bearish|should|will|would|could|may|might|soon|again|from here|moment|expect\w*|likely|climbs?|rises?|rising|lifts?|falls?|drops?|target|forecast|predict\w*)\b/i.test(s.replace(/\bMay\b/g, '')));
R.ok(same(advice.map((s) => s.trim()), ['Nothing on this page is advice to buy or to sell.']), 'no sentence tells the reader to buy, to sell or what the price will do', advice.join(' · '));
// Kraken closed one door, in the EEA, and trades on elsewhere: what is said of all of them has to hold for it too
R.ok(said.includes('No price comes through a closed door any more.') && !said.some((s) => /from them/.test(s)), 'of the closed doors it says what is true of each, of Kraken too, which left the EEA alone: "No price comes through a closed door any more."', said.filter((s) => /from them|closed door/.test(s)).join(' · '));

/* ── 4 · the long line ───────────────────────────────────────────────── */

R.group('4 · the long line');
{
  // CoinGecko's own year, as it stands in the mockup, against the fixed points in the page's folder
  const { d } = JSON.parse(readFileSync(new URL('../docs/v7-mockups/pages/src/live/mk.json', import.meta.url), 'utf8')), feed = { t: d.p.map((_, i) => Math.min(d.t0 + i * DAY, READ)), p: d.p }, fixed = long(), line = long(feed);
  // the feed's first day moves on with the calendar, so each day of the fixed year is where the two will meet once.
  // The highest and the lowest hour of that year lie between two days of the feed, which has no such hour
  const meet = fixed.t.map((t, i) => [t, fixed.p[i]]).filter(([t]) => t >= feed.t[0] && (t % DAY === 0 || t === READ)), off = Math.max(...meet.map(([t, p]) => Math.abs(p / priceAt(feed, t) - 1)));
  R.ok(meet.length === 366 && off < 0.01, `fixed points and feed meet without a step, today and on each day until December 2027: the largest difference of ${meet.length} days is ${(off * 100).toFixed(2)}%`);
  R.ok(line.t.every((t, i) => !i || t > line.t[i - 1]) && line.t[0] === fixed.t[0] && line.p.at(-1) === feed.p.at(-1), `it runs from 2014 to the feed's last price without going back (${line.t.length} points)`);
}

/* ── 5 · the controls ────────────────────────────────────────────────── */

R.group('5 · each control, and what it says');
const LOW_HIGH = wantA['first, lowest, highest and last of each stretch'].map((r) => r.split(' | ')), cards = NAME.map((n, i) => `${n}${LOW_HIGH[i][2].split(',')[0]} to ${LOW_HIGH[i][3].split(',')[0]}${i === 4 ? 'Drawn so that each doubling is the same climb.' : `Lowest and highest of ${SPAN[[7, 30, 90, 365][i]][0]} prices in this stretch, ${LOW_HIGH[i][5]} from its first price to today.`}`);
await until(calm.page, () => document.querySelector('.p-markets [role=slider]'));
{
  const { page } = calm, heard = [], where = () => page.evaluate(() => [document.querySelector('main.main').scrollTop, history.length]);
  await page.locator('.p-markets .dock .seg button').first().focus();
  await page.evaluate(() => { document.querySelector('main.main').scrollTop = 200; });
  const was = await where();
  for (let i = 1; i < 6; i++) {
    await page.keyboard.press('Tab');
    await page.keyboard.press(i % 2 ? 'Enter' : 'Space');
    await until(page, (n) => document.querySelector('.p-markets .stretch .m').textContent === n, NAME[i - 1]);
    heard.push([await card(page), await page.evaluate(() => [document.activeElement.textContent, document.activeElement.getAttribute('aria-pressed'), new URL(location.href).searchParams.get('range'), document.querySelector('.p-markets .stretch').getAttribute('role')])]);
  }
  R.ok(heard.every(([c, [on, pressed, , role]], i) => c.startsWith(cards[i]) && on === NAME[i] && pressed === 'true' && role === 'status'), 'keyboard: Tab and Enter or Space reach the five stretches, each says its lowest and its highest price, and the focus stays', JSON.stringify(heard));
  for (let i = 0; i < 5; i++) await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await until(page, () => /^Nearest ridge/.test(document.querySelector('.p-markets .stretch .m').textContent));
  R.ok(same(heard.map(([, [, , r]]) => r), ['7D', '30D', '90D', '1Y', '2014']) && (await page.evaluate(() => location.search)) === '', 'each has its address, and "All five" has none');
  R.ok(was[0] === 200 && same(await where(), was), 'the page stays where it was scrolled to, and the way back does not lead through the stretches', JSON.stringify([was, await where()]));
  R.ok(await page.evaluate(() => document.querySelector('.p-markets .stretch').parentElement !== null && matchMedia('(prefers-reduced-motion: reduce)').matches && !document.querySelector('.p-markets .live canvas')), 'reduced motion: all five were reached with the picture standing still');

  const slider = page.locator('.p-markets [role=slider]'), say = () => slider.getAttribute('aria-valuetext'), at = (i) => { const [o, h, l, c] = A.candle(i); return `open ${o} high ${h} low ${l} close ${c}`; }, told = [];
  await slider.focus();
  for (const [keys, i] of [[['Home'], 0], [['ArrowRight', 'ArrowRight'], 2], [['PageUp'], 8], [['ArrowLeft'], 7], [['End'], 179], [['PageDown'], 173]]) {
    for (const k of keys) await page.keyboard.press(k);
    told.push([i, await say(), (await text(page, '[data-read]'))[0], await slider.getAttribute('aria-valuenow')]);
  }
  R.ok(told.every(([i, s, r, now]) => s.endsWith(at(i)) && r === s && now === String(i + 1)), 'keyboard: the arrows, Page, Home and End go from candle to candle, and each says its four prices', JSON.stringify(told));
  const seg = page.locator('.p-markets section .seg button');
  await seg.nth(1).focus(); await page.keyboard.press('Enter');
  await until(page, () => /largest/.test(document.querySelector('.p-markets section [role=status]').textContent));
  const second = await text(page, 'section [role=status]'), before = await colours(page);
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Space');
  await until(page, () => /privacy/.test(document.querySelector('.p-markets section [role=status]').textContent));
  const first = await text(page, 'section [role=status]'), after = await colours(page);
  R.ok(second[0] === '3 of the largest coins. First is XMR with +22.8%, last is ETH with −9.1%.' && first[0] === '5 privacy coins. First is MWC with +33.3%, last is BCN with −20.0%.', `keyboard: the two groups of coins, and what is said of them: "${first[0]}"`, `${second[0]} · ${first[0]}`);
  R.ok(before.XMR === after.XMR && new Set(Object.values(after)).size === 5 && new Set(Object.values(before)).size === 3, `Monero has the same colour in both, and no two coins share one (${after.XMR})`, JSON.stringify([before, after]));
}
{
  const { page } = phone, heard = [], seg = page.locator('.p-markets .dock .seg button');
  await until(page, () => document.querySelector('.p-markets [role=slider]') && /\$/.test(document.querySelector('.p-markets .stretch').textContent));
  for (let i = 1; i < 6; i++) { await seg.nth(i).tap(); await until(page, (n) => document.querySelector('.p-markets .stretch .m').textContent === n, NAME[i - 1]); heard.push(await card(page)); }
  R.ok(heard.every((c, i) => c.startsWith(cards[i])), 'touch: a tap reaches each of the five', heard.join('\n     '));
  await drawing(page, '.cand');
  const box = await page.locator('.p-markets .cand').boundingBox();
  await page.touchscreen.tap(box.x + box.width * 0.55, box.y + box.height / 2);
  await until(page, () => document.querySelector('.p-markets [role=slider]').getAttribute('aria-valuenow') !== '180');
  const n = Number(await page.locator('.p-markets [role=slider]').getAttribute('aria-valuenow'));
  R.ok(n > 60 && n < 110, `touch: a tap on the candles reads the one under the finger (${n} of 180), and it stays`);
  await page.locator('.p-markets section .seg button').nth(1).tap();
  R.ok(await until(page, () => [...document.querySelectorAll('.p-markets .rank b')].some((e) => e.textContent.startsWith('BTC'))), 'touch: the other group of coins');
  // what stands out of the window has to be inside a box that scrolls by itself, or nobody can reach it
  const over = await page.evaluate(() => {
    const all = [...document.querySelectorAll('.p-markets *')], boxes = all.filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth);
    return { page: document.documentElement.scrollWidth - innerWidth, boxes: boxes.map((e) => e.className), out: all.filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5 && !e.closest('.live, .leads, .sr-only') && !boxes.some((b) => b !== e && b.contains(e))).map((e) => e.className || e.tagName).slice(0, 4) };
  });
  R.ok(over.page <= 0 && !over.out.length && same(over.boxes, ['tw']), '390 px: the page does not scroll sideways, and only the table of places does so in its own box', JSON.stringify(over));
}

R.group('6 · the drawings');
{
  const sizes = [['390', phone.page], ['1440', calm.page], ['1760', wide.page]], bad = [], ns = [];
  await Promise.all(sizes.map(async ([w, page]) => { for (const sel of DRAWN) { const d = await drawing(page, sel); if (!d) { bad.push(`${sel} at ${w}: nothing drawn`); continue; } ns.push(d.texts.length); bad.push(...clash(d).map((s) => `${sel} at ${w}: ${s}`)); } }));
  R.ok(!bad.length && Math.min(...ns) >= 2, `the words on the three drawings do not touch and stay inside, at 390, 1,440 and 1,760 px (${ns.join(', ')} words)`, bad.join(' · '));
  const race = await drawing(calm.page, '.race'), col = await colours(calm.page), of = (s) => race.lines.findLast((l) => l.col === col[s]);
  const full = of('ZEC'), short = of('BCN');
  R.ok(full && short && short.n === 17 && full.n === 31 && short.from > full.from + (full.to - full.from) * 0.4 && Math.abs(short.to - full.to) < 1, `a coin with a shorter history begins later and is not filled up (${short?.n} points from ${short?.from.toFixed(0)} px, the others ${full?.n} from ${full?.from.toFixed(0)} px)`, JSON.stringify(race.lines));
}
{
  const names = (page) => page.evaluate(() => [...document.querySelectorAll('.p-markets .ktag')].filter((e) => e.checkVisibility({ visibilityProperty: true })).map((e) => { const a = e.getBoundingClientRect(), s = e.closest('.stage').getBoundingClientRect(); return [e.firstChild.data, a.left - s.left, a.top - s.top]; }));
  const [a, b] = [await names(bare.page), await names(calm.page)], off = a.map(([, x, y], i) => Math.hypot(x - b[i]?.[1], y - b[i]?.[2]));
  R.ok(same(a.map((n) => n[0]), NAME.map((n) => n.toLowerCase())) && Math.max(...off) < 2, `without a script the five names stand at their ridges, where the page puts them (${Math.max(...off).toFixed(1)} px apart)`, JSON.stringify([a, b]));
}

R.group('7 · what the page asks for');
R.ok(same(days, ['7', '30', '90', '365']) && hist.length <= 10, `one question for each stretch and ${hist.length} for all of the prices`, hist.join('\n     '));
R.ok(!away.length && hist.filter((u) => u.includes('coingecko')).every((u) => /monero/.test(decodeURIComponent(u))), 'only this site is asked, and by its own way only for Monero', away.join(' '));

/* ── 8 · the timeline ────────────────────────────────────────────────── */

R.group('8 · the timeline of /learn/timeline');
{
  const is = (c, m) => R.ok(c, m), base = BASE, a = (await open(api(null), { calm: true, base: BASE + '/learn/timeline', w: 1440, h: 900 })).page;
  const TL_SRC = readFileSync(new URL('./src/data/timeline.ts', import.meta.url), 'utf8');
  const EV_RE = /\{ d: "((?:[^"\\]|\\.)*)", t: "((?:[^"\\]|\\.)*)", c: "(\w+)", b: "((?:[^"\\]|\\.)*)",(?: iso: "([\d-]+)",)?(?: iso2: "([\d-]+)",)?( tent: true,)? slug: "([a-z0-9-]+)" \}/g;
  const EVENTS = [...TL_SRC.matchAll(EV_RE)].map((m) => ({
    d: m[1], t: m[2], c: m[3], b: m[4], iso: m[5], iso2: m[6], tent: !!m[7], slug: m[8],
  }));
  is(EVENTS.length === 49,
    `parsed ${EVENTS.length} timeline events from src/data/timeline.ts (expected 49) — a 0 here means the regex went blind, not that the timeline emptied`);
  is(new Set(EVENTS.map((e) => e.slug)).size === EVENTS.length,
    `every slug is unique (${new Set(EVENTS.map((e) => e.slug)).size}/${EVENTS.length}) — a slug is a URL, so a collision is a broken deep link`);

  /* EVERY `iso` IS RE-DERIVED FROM ITS OWN `d`. The leaf's header promises this
     and a promise in a comment is not a check: the ISO fields exist ONLY to
     position a flag, so a hand-edited one that contradicts its display string
     would move a marker to a date the site never claims — silently, because
     nothing else in the app reads them. Same shape as the volume upper-bound
     block above: derive the answer independently and compare, rather than
     asserting the stored value against itself.

     An event that says "No date set" derives to NO position, so one that is
     given an `iso` all the same is as wrong as a drifted one. */
  const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
    january: 1, february: 2, march: 3, april: 4, june: 6, july: 7, august: 8, september: 9, sept: 9, october: 10, november: 11, december: 12 };
  const pad2 = (n) => String(n).padStart(2, '0');
  const eom = (y, mo) => new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const D = (y, mo, dd) => `${y}-${pad2(mo)}-${pad2(dd)}`;
  function derive(raw) {
    const str = raw.replace(/[–—]/g, '-').trim();
    const tent = /tentative/i.test(str);
    const core = str.replace(/\s*\(tentative\)\s*/i, '').trim();
    let m;
    if (/^no date set$/i.test(core)) return { iso: undefined, iso2: undefined, tent };
    if ((m = core.match(/^mid-?\s*(\d{4})$/i))) return { iso: D(+m[1], 5, 1), iso2: D(+m[1], 9, 30), tent };
    if ((m = core.match(/^(\w+)\s+(\d{1,2})\s*-\s*(\d{1,2}),\s*(\d{4})$/)))
      return { iso: D(+m[4], MON[m[1].toLowerCase()], +m[2]), iso2: D(+m[4], MON[m[1].toLowerCase()], +m[3]), tent };
    if ((m = core.match(/^(\w+)\s+(\d{1,2}),\s*(\d{4})$/)))
      return { iso: D(+m[3], MON[m[1].toLowerCase()], +m[2]), iso2: undefined, tent };
    if ((m = core.match(/^(\w+)\s*-\s*(\w+)\s+(\d{4})$/)) && MON[m[1].toLowerCase()] && MON[m[2].toLowerCase()])
      return { iso: D(+m[3], MON[m[1].toLowerCase()], 1), iso2: D(+m[3], MON[m[2].toLowerCase()], eom(+m[3], MON[m[2].toLowerCase()])), tent };
    if ((m = core.match(/^(\w+)\s+(\d{4})$/)) && MON[m[1].toLowerCase()])
      return { iso: D(+m[2], MON[m[1].toLowerCase()], 1), iso2: D(+m[2], MON[m[1].toLowerCase()], eom(+m[2], MON[m[1].toLowerCase()])), tent };
    if ((m = core.match(/^(\d{4})\s*-\s*(\d{4})$/))) return { iso: D(+m[1], 1, 1), iso2: D(+m[2], 12, 31), tent };
    if ((m = core.match(/^(\d{4})\+?$/))) return { iso: D(+m[1], 1, 1), iso2: D(+m[1], 12, 31), tent };
    return null;
  }
  const wrong = EVENTS.filter((e) => {
    const g = derive(e.d);
    return !g || g.iso !== e.iso || (g.iso2 ?? undefined) !== (e.iso2 ?? undefined) || g.tent !== e.tent;
  });
  is(wrong.length === 0,
    `every iso/iso2/tent re-derives from its own display string (${EVENTS.length - wrong.length}/${EVENTS.length})`);
  if (wrong.length) console.log('   drifted:', JSON.stringify(wrong.slice(0, 4).map((e) => [e.d, e.iso, e.iso2])));
  await a.goto(base + '/learn/timeline', { waitUntil: 'load' });
  await a.waitForSelector('[data-tl-slug]', { timeout: 20000 });
  const nodes = await a.evaluate(() => [...document.querySelectorAll('[data-tl-slug]')].map((n) => ({
    slug: n.getAttribute('data-tl-slug'),
    id: n.id,
    text: (n.textContent || '').replace(/\s+/g, ' ').trim(),
  })));
  is(nodes.length === 49, `/learn/timeline renders all ${nodes.length} events (expected 49)`);
  is(nodes.every((n, i) => n.slug === EVENTS[i].slug),
    'in the source data’s own order, unchanged by the extraction');
  is(nodes.every((n) => n.id === n.slug), 'each event carries a stable id, so #slug works natively too');
  const mismatched = nodes.filter((n, i) => {
    const e = EVENTS[i];
    const want = (e.d + ' ' + e.t + ' ' + e.b).replace(/\s+/g, ' ').trim();
    return !n.text.includes(e.d) || !n.text.includes(e.t) || !n.text.includes(e.b.slice(0, 60)) || want.length === 0;
  });
  is(mismatched.length === 0,
    `every event's date, title and body render verbatim from the shared leaf (${nodes.length - mismatched.length}/${nodes.length})`);
  if (mismatched.length) console.log('   first mismatch:', JSON.stringify(mismatched[0]).slice(0, 200));

  await a.goto(base + `/learn/timeline?e=${EVENTS[20].slug}`, { waitUntil: 'load' });
  await a.waitForSelector('[data-tl-slug]', { timeout: 20000 });
  await a.waitForSelector('[data-tl-focus]', { timeout: 20000 }).catch(() => {});
  const focused = await a.evaluate(() => [...document.querySelectorAll('[data-tl-focus]')].map((n) => n.getAttribute('data-tl-slug')));
  is(focused.length === 1 && focused[0] === EVENTS[20].slug,
    `?e=<slug> marks exactly the linked entry (${JSON.stringify(focused)})`);
}

R.group('the page itself');
const room = await wide.page.evaluate(() => { const { left, width } = document.querySelector('.p-markets .stage').getBoundingClientRect(); return [left, width]; });
R.ok(same(room, [0, 1760]), `nothing stands beside it: the picture has the whole window (${room.join(' + ')} of 1,760 px)`);
R.ok(!problems.length, 'no script failed on any of the visits', problems.join(' · '));
await browser.close();
process.exit(R.finish());
