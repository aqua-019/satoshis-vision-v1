/**
 * verify-p-thesis.mjs: Market (/live/markets/thesis) says what its facts and its feed say, and each step
 * of its walk stands at its own day.
 *
 *   1  two answers with nothing in common: every live word and figure follows, the wall too, and no
 *      other number on the page is a live one in disguise
 *   2  no answer, one of an older visit, half of one, and prices that would make a sentence wrong
 *   3  the fixed facts: each has its link and its day, and the story has the prices of the wall
 *   4  the walk: forwards by keyboard, backwards, by mouse, by touch, without motion, without a script
 *   5  what the page asks for
 *
 * Every answer below is made up. /monero/thesis is another page, and verify-thesis.mjs is its gate.
 *
 * Run: npm run build, node scripts/serve-dist.mjs 4173 &, npm run wait-preview, node verify-p-thesis.mjs
 */
// ci-seconds: 42
import { BASE, launchChromium, makeReporter } from './verify-lib.mjs';
import { AGAINST, COINGECKO, STEPS, WHY } from './src/v7/thesis/more/facts.ts';
import { BINANCE, FALLS, long, priceAt } from './src/v7/markets/price/line.ts';

const R = makeReporter('verify-p-thesis');
const HOUR = 36e5, DAY = 864e5, UTC = Date.UTC;

/* ── the answers ─────────────────────────────────────────────────────── */

/** `n` prices from the first over two others, at three and at nine tenths of the way, to the last. */
const way = (n, v) => {
  const at = [0, Math.round(n * 0.3), Math.round(n * 0.9), n - 1];
  return Array.from({ length: n }, (_, i) => { const k = Math.max(0, at.findIndex((a, j) => j && i <= a) - 1); return v[k] + ((v[k + 1] - v[k]) * (i - at[k])) / (at[k + 1] - at[k]); });
};
/** The year day by day, ninety days hour by hour, and the highest and the lowest price ever. */
const A = {
  at: UTC(2027, 2, 3, 14, 15), year: [180.2, 171.3, 371.4, 344.4], hours: [240.8, 221.9, 361.1, 344.4],
  meta: { ath: 812.34, athDate: '2027-02-02T09:00:00.000Z', atl: 0.2137, atlDate: '2015-01-14T00:00:00.000Z' },
};
const B = {
  at: UTC(2027, 5, 5, 8), year: [410.9, 97.1, 433.2, 102.4], hours: [190.6, 98.7, 211.8, 102.4],
  meta: { ath: 955.55, athDate: '2018-01-09T00:00:00.000Z', atl: 0.1987, atlDate: '2016-02-11T00:00:00.000Z' },
};
const points = (F, days) => { const [n, step] = days === 365 ? [366, DAY] : [90 * 24 + 1, HOUR]; return way(n, days === 365 ? F.year : F.hours).map((p, i) => [F.at - (n - 1 - i) * step, p]); };
const XMR = (price) => ({ id: 'monero', symbol: 'XMR', name: 'Monero', rank: 26, price, marketCap: 6e9, change24h: 1, charted: true, pinned: true });
/** The site's own API, over one of them. `silent`: the year, or the hours. */
const api = (F, silent) => (route) => {
  const u = new URL(route.request().url()), days = Number(u.searchParams.get('days')), kind = u.pathname === '/api/markets' ? 'year' : 'hours';
  const say = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  if (!F || silent === kind || !/^\/api\/(markets|coingecko)$/.test(u.pathname) || (kind === 'year' && days !== 365)) return route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
  const P = points(F, days === 365 ? 365 : 90), path = u.searchParams.get('path') ?? '';
  if (path === 'simple/price') return say({ monero: { usd: 7, usd_24h_change: 1 }, bitcoin: { usd: 7e4, usd_24h_change: 1 } });
  // the page has no use for the candles and for the pair with bitcoin, but the hook that it shares asks for them
  if (kind === 'hours') return say(/ohlc$/.test(path) ? Array.from({ length: 180 }, (_, i) => [F.at - (179 - i) * 4 * HOUR, 7, 7, 7, 7]) : { prices: u.searchParams.get('vs_currency') === 'usd' ? P : P.map(([t]) => [t, 0.007]), total_volumes: P.map(([t]) => [t, 5e7]) });
  const group = { status: 'live', at: F.at, source: 'x', excluded: [], members: [XMR(P.at(-1)[1])] };
  const series = [{ id: 'monero', symbol: 'XMR', status: 'live', at: F.at, t: P.map((a) => a[0]), p: P.map((a) => a[1]) }];
  return say({ v: 1, days, fetchedAt: new Date(F.at).toISOString(), partial: false, meta: { status: 'live', ...F.meta }, rankings: { peers: group, majors: group }, series: { peers: series, majors: series } });
};

/* ── what the page has to say to them, worked out here and not with the page's own code ── */

const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const date = (t) => new Date(t).toUTCString().slice(5, 16).replace(/^0/, '');
const day = (t, end) => { const d = new Date(t), y = d.getUTCFullYear(); return `on ${d.getUTCDate()} ${MONTH[d.getUTCMonth()]}${y === new Date(end).getUTCFullYear() ? '' : ' ' + y}`; };
const whole = (p) => '$' + Math.round(p), price = (p) => (p < 100 ? '$' + p.toFixed(2) : whole(p)), lowest = (P) => P.reduce((a, b) => (b[1] < a[1] ? b : a)), highest = (P) => P.reduce((a, b) => (b[1] > a[1] ? b : a));
function wanted(F) {
  const hours = points(F, 90), last = hours.at(-1), low = lowest(hours), ends = new Date(F.at), over = low[1] > FALLS[2][1][1], [step1, , , , , step6] = STEPS;
  const card = (when, title, text) => `${when} | ${title} | ${text}`;
  return {
    'the opening': `${F === A ? 'Twelve' : 'Thirteen'} years of price as a wall of fire. Four times it nearly went out. ${over ? 'Each time' : 'The first three times'} it stopped higher than the time before.`,
    'the first step': card(step1.when, step1.title.join(' '), F.meta.atl < 0.21 ? step1.text.replace(' It has never been cheaper.', '') : step1.text),
    'the summit of January 2026': card(step6.when, Date.parse(F.meta.athDate) > UTC(2026, 1) ? 'The highest it had been' : 'The highest it has been', step6.text),
    'this month': card(`${MONTH[ends.getUTCMonth()]} ${ends.getUTCFullYear()}`, 'And this month', [low, highest(hours)].sort((x, y) => x[0] - y[0]).map(([t, p]) => `${price(p)} ${day(t, F.at)}`).join(', ') + `, ${price(last[1])} today.`),
    'the four lows': card(`Four lows, 2015 to ${new Date(low[0]).getUTCFullYear()}`, over ? 'Each one higher' : 'The last one is lower', `22 cents, $33, $104, ${price(low[1])}.${over ? ' A line through all four goes up.' : ''}`),
    'the fourth jar': `${new Date(low[0]).getUTCFullYear() === 2026 ? 'Jan to Dec 2026' : '2026 to 2027'} | $798 → ${whole(low[1])} | ${Math.round((100 * low[1]) / FALLS[3][0][1])} of 100 left`,
  };
}

/* ── the browser ─────────────────────────────────────────────────────── */

/** The day and the price where the wall burns, if the picture shows them. */
const HEAD = () => { window.__head = () => { const e = document.querySelector('.p-thesis .thead'); return !e.hidden ? `${e.children[0].textContent} ${e.children[1].textContent}` : ''; }; };
const { browser } = await launchChromium({ gl: true });
const problems = [], away = [];
async function open(answer, { w = 1200, h = 800, calm = true, touch = false, js = true, now, before } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: calm ? 'reduce' : 'no-preference', javaScriptEnabled: js, ...(touch ? { hasTouch: true, isMobile: true } : {}) });
  const page = await ctx.newPage(), asked = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('request', (r) => { const u = new URL(r.url()); if (u.origin !== new URL(BASE).origin) away.push(r.url()); else if (/^\/api\/(markets|coingecko)/.test(u.pathname)) asked.push(decodeURIComponent(u.pathname + u.search)); });
  // the day is fixed and the timers are the browser's own: page.clock would swallow what fails in one of them
  await page.addInitScript((ms) => { globalThis.Date = class extends Date { constructor(...a) { super(...(a.length ? a : [ms])); } static now() { return ms; } }; }, now ?? A.at + 26 * 6e4);
  // each grain that a drawing lights, counted by its colour
  await page.addInitScript(() => { const P = CanvasRenderingContext2D.prototype, own = P.fill; P.fill = function (...a) { if (/^#ff(9a4a|d08a)$/i.test(this.fillStyle)) this.canvas.dataset.lit = +(this.canvas.dataset.lit ?? 0) + 1; return own.apply(this, a); }; });
  await page.addInitScript(HEAD);
  if (before) await page.addInitScript((all) => { for (const [k, v] of all) localStorage.setItem(k, JSON.stringify(v)); }, before);
  await page.route('**/api/**', answer);
  await page.goto(BASE + '/live/markets/thesis', { waitUntil: 'load' });
  return { page, asked };
}
const until = (page, what, arg) => page.waitForFunction(what, arg, { timeout: 45_000, polling: 50 }).then(() => true, () => false);
const same = (got, want) => JSON.stringify(got) === JSON.stringify(want);
const cards = (page) => page.evaluate(() => [...document.querySelectorAll('.p-thesis .chp')].map((c) => ['.m', 'h2', 'p'].map((s) => c.querySelector(s).textContent.trim()).join(' | ')));
const jars = (page) => page.evaluate(() => [...document.querySelectorAll('.p-thesis .jars li')].map((l) => [...l.querySelectorAll('.num, b')].map((e) => e.textContent.trim()).join(' | ')));
const opening = (page) => page.evaluate(() => document.querySelector('.p-thesis .lede').textContent);
const month = async (page) => (await cards(page))[6];
const at = (page, words) => until(page, (w) => window.__head() === w, words), head = (page) => page.evaluate(() => window.__head());
/** A step is on: the reader stands at its place, its card is the one, and nothing covers it, neither the window's edge nor the buttons nor the site's notice that a feed is down. On a wide window no card covers the note on the scale. */
const ON = (go) => {
  const c = document.querySelector(`.p-thesis .chp[data-fact="${go}"]`), b = c.getBoundingClientRect(), on = document.querySelectorAll('.p-thesis .chp[data-on]');
  const off = c.querySelector('.stop').getBoundingClientRect().top - document.querySelector('.p-thesis .stage').getBoundingClientRect().top, note = document.querySelector('.p-thesis .dock .low').getBoundingClientRect();
  return Math.abs(off) < 2 && on.length === 1 && on[0] === c && getComputedStyle(c).opacity === '1' && document.querySelector('.p-thesis .seg [aria-current=step]')?.textContent === go
    && (innerWidth <= 900 || [...document.querySelectorAll('.p-thesis .chp')].every((e) => { const r = e.getBoundingClientRect(); return r.bottom <= note.top || r.top >= note.bottom; }))
    && [[0.5, 0.5], [0.06, 0.06], [0.94, 0.06], [0.06, 0.94], [0.94, 0.94]].every(([x, y]) => c.contains(document.elementFromPoint(b.left + b.width * x, b.top + b.height * y)));
};
/** Every piece of text with a figure in it, but for the labels in the picture. */
const figures = (page) => page.evaluate(() => {
  const out = new Set(), w = document.createTreeWalker(document.querySelector('.p-thesis'), NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode()); ) { const e = n.parentElement; if (e.closest('.tags, script, style')) continue; const s = (e.closest('p, li > b, li > .num, h2, .m, .src, a') ?? e).textContent.replace(/\s+/g, ' ').trim(); if (/\d/.test(s)) out.add(s); }
  return [...out];
});

/* ── 1 · two answers ─────────────────────────────────────────────────── */

R.group('1 · two answers with nothing in common');
// in the first the picture moves, so that the wall is the feed's; in the second the stored picture stands
const [a, b] = await Promise.all([open(api(A), { calm: false }), open(api(B), { now: B.at + 5 * 6e4, w: 1440, h: 900 })]);
await Promise.all([a, b].map(({ page }) => until(page, () => /today/.test(document.querySelector('.p-thesis [data-fact=Now] p').textContent))));
await a.page.mouse.move(600, 300);
await until(a.page, () => /2027$/.test(document.querySelector('.p-thesis .dock .m').textContent));
const read = async (page) => { const c = await cards(page); return { 'the opening': await opening(page), 'the first step': c[0], 'the summit of January 2026': c[5], 'this month': c[6], 'the four lows': c[7], 'the fourth jar': (await jars(page))[3] }; };
const [gotA, gotB, wantA, wantB] = [await read(a.page), await read(b.page), wanted(A), wanted(B)];
for (const k of Object.keys(wantA)) {
  const bad = [[gotA[k], wantA[k]], [gotB[k], wantB[k]]].filter(([g, w]) => g !== w);
  const i = [...wantA[k]].findIndex((c, j) => c !== wantB[k][j]), from = wantA[k].lastIndexOf(' ', Math.max(0, i - 12)) + 1, tell = (s) => `"${s.slice(from, from + 56)}"`;
  R.ok(!bad.length && i >= 0, `${k}: ${tell(wantA[k])} and ${tell(wantB[k])}`, bad.map(([g, w]) => `got  ${g}\n     want ${w}`).join('\n     '));
}
const flat = (s) => s.replace(/[{}]/g, ''), JARS = FALLS.slice(0, 3).map(([[t, p], [u, q]]) => [`${new Date(t).getUTCFullYear()} to ${new Date(u).getUTCFullYear()}`, `$${p.toFixed(p < 10 ? 2 : 0)} → $${q.toFixed(q < 10 ? 2 : 0)}`, `${Math.round((100 * q) / p)} of 100 left`]);
const fixed = new Set([
  ...STEPS.slice(0, 6).flatMap((s) => [s.go, s.when, s.title.join(' '), s.text]), ...WHY.flatMap((y) => [y.big, y.text, `${y.src[0][0]} ↗, ${y.on}`]), ...AGAINST.flatMap((y) => [y.text, `${y.src[0][0]} ↗`]), ...WHY.flatMap((y) => [...y.src.map((s) => `${s[0]} ↗`), y.src.map((s) => `${s[0]} ↗`).join(' · ')]), ...JARS.flat(),
  '16 → all', 'Each jar held 100 grains at the top of the price, and the first one at the first price that is kept. The lit ones are what remained at the low.',
].map(flat));
const [inA, inB] = await Promise.all([figures(a.page), figures(b.page)]), both = inA.filter((s) => inB.includes(s)), stuck = both.filter((s) => !fixed.has(s) && !/^FCMP\+\+ hides a payment .* not among 16\. Its start: |^From the daily check, /.test(s));
R.ok(both.length > 25 && inA.length - both.length >= 7 && !stuck.length, `no other figure stands still: of ${inA.length} pieces of text with one, ${both.length} are the same in both answers, and all of these are fixed facts`, stuck.join(' · '));

/* ── 4a · the walk, with the picture moving ──────────────────────────── */

// where the wall burns at each step: the days of the story, then the feed's last one. At the end the whole wall is there
const STOPS = [FALLS[0][1], FALLS[1][0], FALLS[1][1], FALLS[2][0], BINANCE, FALLS[3][0], points(A, 90).at(-1)].map(([t, p]) => `$${p.toFixed(p < 100 ? 2 : 0)} ${date(t)}`).concat('');
const walked = [], back = [];
{
  const { page } = a, link = (i) => page.locator('.p-thesis .seg a').nth(i), top = () => page.evaluate(() => document.querySelector('main.main').scrollTop);
  await link(0).focus();
  await until(page, () => document.querySelector('.p-thesis .stage canvas.on'));
  for (const [i, s] of STEPS.entries()) {
    if (i) await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    const there = (await at(page, STOPS[i])) && (await until(page, ON, s.go));
    walked.push({ go: s.go, there, head: await head(page), focus: await page.evaluate(() => document.activeElement.textContent), said: await page.evaluate(() => document.querySelector('.p-thesis [role=status]').textContent), y: await top() });
  }
}
const labels = await a.page.evaluate(() => { const of = (s) => [...document.querySelectorAll(`.p-thesis ${s}`)].filter((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true })).map((e) => e.textContent); return { years: of('.ytag'), prices: of('.mtag'), from: document.querySelector('.p-thesis .dock .m').textContent }; });
{
  const { page } = a, low = lowest(points(A, 90)), go = (y) => page.evaluate((y) => document.querySelector('main.main').scrollTo({ top: y, behavior: 'instant' }), y);
  // between the summit of 2026 and the last day the wall burns at the fourth low, which is the feed's
  await go(walked[5].y + (walked[6].y - walked[5].y) * 0.68);
  const words = `$${low[1].toFixed(0)} ${date(low[0])}`, there = await at(page, words);
  R.ok(there && walked[6].head === STOPS[6], `the wall is the feed's: it ends at "${STOPS[6]}", and its fourth low is "${words}"`, `${walked[6].head} · ${await head(page)}`);
  for (let i = 7; i >= 0; i--) { await go(walked[i].y); back.push([STEPS[i].go, (await at(page, STOPS[i])) && (await until(page, ON, STEPS[i].go)), await head(page)]); }
}
R.ok(same(labels.years, Array.from({ length: 13 }, (_, i) => String(2015 + i))) && same(labels.prices, ['$0.22', '$542', '$33', '$456', '$104', '$798', whole(lowest(points(A, 90))[1])]), `the labels in the picture: thirteen years, and the last price is the feed's fourth low (${labels.prices.join(', ')})`, JSON.stringify(labels));
R.ok(/^Height is the price, and each step up is ten times more\. CoinGecko, 3 Mar 2027$/.test(labels.from), `whose prices the wall has: "${labels.from}"`);

/* ── the other visits ────────────────────────────────────────────────── */

const kept = (F) => { const [y, h] = [365, 90].map((d) => points(F, d)), [t, p] = [0, 1].map((k) => [y, h].map((P) => P.map((a) => a[k]))); return [['mh:v1:members|peers|usd|0', { at: F.at, data: [XMR(p[0].at(-1))] }], ['mh:v1:chart|monero|usd|365', { at: F.at, data: { t: t[0], data: p[0] } }], ['mh:v1:samples|monero|usd|90', { at: F.at, data: { t: t[1], p: p[1], v: [], stepMs: HOUR } }]]; };
const turned = { ...A, hours: [240.8, 361.1, 221.9, 344.4] }, level = { ...A, year: [300, 300, 300, 300], hours: [300, 300, 300, 300] }, summit = { ...A, hours: [240.8, 221.9, 300, 344.4] };
const [none, old, order, equal, up, noYear, noHours, phone, bare, small] = await Promise.all([
  open(api(null), { w: 1440, h: 900 }), open(api(null), { now: A.at + DAY, before: kept(A), calm: false, w: 920, h: 640 }), open(api(turned)), open(api(level)), open(api(summit)), open(api(A, 'year')), open(api(A, 'hours')),
  open(api(A), { w: 390, h: 844, touch: true }), open(api(null), { js: false, w: 1440, h: 900 }), open(api(null), { js: false, w: 390, h: 844, touch: true }),
]);

R.group('2 · no answer, an old one, half of one, and odd prices');
await until(none.page, () => /gives no answer/.test(document.querySelector('.p-thesis [data-fact=Now] p').textContent));
{
  const c = await cards(none.page), top = await none.page.evaluate(() => [...document.querySelectorAll('.p-thesis :is(.lede, .dock)')].map((e) => e.textContent).join(' '));
  R.ok(c[6] === '— | And this month | CoinGecko gives no answer. The site keeps asking.', `silent: this month has an em-dash and says why: "${c[6]}"`);
  R.ok(same([...c.slice(0, 6), c[7]], [...STEPS.slice(0, 6), STEPS[7]].map((s) => `${s.when} | ${s.title.join(' ')} | ${s.text}`)) && /^Twelve years .* CoinGecko, 26 Dec 2026/.test(top) && !/\btoday\b|\bnow\b/.test([...c, top].join(' ')), 'silent: everything else has the words and the prices of 26 December 2026, and none says "today" or "now"', [...c, top].join('\n     '));
}
await until(old.page, () => /older answer/.test(document.querySelector('.p-thesis [data-fact=Now] p').textContent));
R.ok((await month(old.page)) === 'March 2027 | And this month | $222 on 30 December 2026, $361 on 22 February, $344 on 3 March. Kept from an older answer, there is no new one.', `an answer of yesterday has its day, and says that it is old: "${await month(old.page)}"`);
await old.page.mouse.move(400, 300);
await until(old.page, () => /stale/.test(document.querySelector('.p-thesis .dock .m').textContent));
{
  const from = await old.page.evaluate(() => document.querySelector('.p-thesis .dock .m').textContent);
  R.ok(from.endsWith('CoinGecko · stale · reconnecting, last 3 Mar, 14:15 UTC'), `and so does the wall that is made of it: "${from.slice(57)}"`, from);
}
await Promise.all([order, equal, up, noYear, noHours].map(({ page }) => until(page, () => /today/.test(document.querySelector('.p-thesis [data-fact=Now] p').textContent))));
{
  const text = async (v) => (await month(v.page)).split(' | ')[2], [o, e, u, y, h] = await Promise.all([order, equal, up, noYear, noHours].map(text)), day_ = points(A, 365);
  R.ok(o === '$361 on 30 December 2026, $222 on 22 February, $344 today.', `the days stand in their order, also when the highest comes first: "${o}"`);
  R.ok(e === '$300 today.' && u === '$222 on 30 December 2026, $344 today.', `a price that never moved is said once ("${e}"), and so is one that is the highest today ("${u}")`);
  const lo = lowest(day_.filter(([t]) => t >= A.at - 90 * DAY)), hi = highest(day_.filter(([t]) => t >= A.at - 90 * DAY));
  R.ok(y === wantA['this month'].split(' | ')[2] && h === `${[lo, hi].sort((p, q) => p[0] - q[0]).map(([t, p]) => `${whole(p)} ${day(t, A.at)}`).join(', ')}, $344 today.`, `without the year the hours say it, and without the hours the year does: "${h}"`, `${y}\n     ${h}`);
}

/* ── 3 · the facts ───────────────────────────────────────────────────── */

R.group('3 · the fixed facts');
{
  const facts = await b.page.evaluate(() => [...document.querySelectorAll('.p-thesis [data-fact]')].map((e) => ({
    links: [...(e.closest('.jars') ? e.closest('section').querySelector('.sh') : e).querySelectorAll('a')].map((x) => [x.href, x.rel, x.target]), days: [...e.querySelectorAll('time')].map((t) => [t.dateTime, t.textContent]),
  })));
  const hrefs = [...STEPS.map((s) => s.src), ...FALLS.map(() => [COINGECKO]), ...WHY.map((y) => y.src), [['', BASE + '/future']], ...AGAINST.map((y) => y.src)].map((l) => l.map((s) => new URL(s[1]).href)), out = facts.flatMap((f) => f.links).filter(([h]) => !h.startsWith(BASE));
  R.ok(facts.length === 21 && same(facts.map((f) => f.links.map((l) => l[0])), hrefs) && out.every(([h]) => h.startsWith('https://')), `${facts.length} facts, each with the link of its source, and what is said of the upgrade with the page that has it`, facts.map((f, i) => (same(f.links.map((l) => l[0]), hrefs[i]) ? '' : `${i}: ${f.links.map((l) => l[0])} for ${hrefs[i]}`)).filter(Boolean).join('\n     '));
  const undated = facts.map((f, i) => [i, f.days]).filter(([i, d]) => i !== 7 && !(d.length && d.every(([iso, words]) => /^\d{4}(-\d\d){0,2}$/.test(iso) && (words.includes(iso.slice(0, 4)) || i > 7 && i < 12))));
  R.ok(!undated.length && (await cards(b.page))[7].startsWith('Four lows, 2015 to 20'), `each with its day, its month or at least its year (${facts.filter((f) => f.days[0]?.[0].length === 10).length} have a day)`, JSON.stringify(undated));
  R.ok(out.length === 23 && out.every(([, rel, target]) => rel.includes('noopener') && target === '_blank'), 'and each link opens beside the page, without a way back into it');

  const line = long(), on = (y, m, d, h = 0) => priceAt(line, UTC(y, m - 1, d, h)), lost = (hi, lo) => 1 - lo / hi, all = STEPS.map((s) => `${s.title.join(' ')}. ${s.text}`);
  const falls = [lost(on(2018, 1, 9), on(2020, 3, 13)), lost(on(2021, 5, 8), on(2022, 6, 19)), lost(FALLS[3][0][1], on(2026, 2, 6))];
  const story = [
    [0, `keeps is $${line.p[0].toFixed(2)}. Eight months later one coin costs ${Math.round(on(2015, 1, 13, 16) * 100)} cents`], [1, `reaches ${whole(on(2018, 1, 9))} on 9 January`], [2, `Down to ${whole(on(2020, 3, 13))}. Two years and two months later ${Math.round(falls[0] * 100)}% of that is gone`],
    [3, `Back to ${whole(on(2021, 5, 8))}`], [3, `by June 2022 the price is ${whole(on(2022, 6, 19))}`], [4, `A day later one coin costs $${on(2024, 2, 7).toFixed(2)}`], [5, `gains ${Math.round((on(2026, 1, 1) / on(2025, 1, 1) - 1) * 100)}% in 2025 and reaches $${FALLS[3][0][1].toFixed(2)} on 14 January. Three weeks later it is ${whole(on(2026, 2, 6))}`],
    [7, `22 cents, ${FALLS.slice(1).map((f) => whole(f[1][1])).join(', ')}.`],
  ].filter(([i, words]) => !all[i].includes(words));
  const doubled = Math.max(...line.p.filter((_, i) => line.t[i] > BINANCE[0] && line.t[i] < BINANCE[0] + 365 * DAY)) / BINANCE[1];
  R.ok(!story.length && doubled > 2 && AGAINST[2].text.includes(`${Math.floor(Math.min(...falls) * 100)}% or more`), `the prices of the story are those of the wall, day by day (after Binance ×${doubled.toFixed(2)} within a year, the smallest fall ${(Math.min(...falls) * 100).toFixed(1)}%)`, story.map(([i, w]) => `${STEPS[i].go}: "${w}" is not in "${all[i]}"`).join('\n     '));

  const drawn = async (sel) => { await b.page.locator(`.p-thesis ${sel}`).evaluate((e) => e.scrollIntoView({ block: 'center' })); await until(b.page, (s) => [...document.querySelectorAll(`.p-thesis ${s} li`)].every((l) => l.querySelector('canvas')?.dataset.lit), sel); return b.page.evaluate((s) => [...document.querySelectorAll(`.p-thesis ${s} li canvas`)].map((c) => +c.dataset.lit), sel); };
  const lit = [await drawn('.jars'), await drawn('.why')], said = await jars(b.page);
  R.ok(same(said.slice(0, 3), JARS.map((j) => j.join(' | '))) && same(lit[0], said.map((s) => +s.match(/(\d+) of 100 left/)[1])) && same([0, 1, 2, 4].map((i) => lit[1][i]), [48, 82, 43, 49]), `as many grains are lit as the words say: ${lit[0].join(', ')} in the jars, and ${lit[1].filter((_, i) => i < 5 && i !== 3).join(', ')} above the reasons`, JSON.stringify([said, lit]));

  const pages = [a, b, none, old, equal], lines = new Set((await Promise.all(pages.map(({ page }) => page.evaluate(() => [...document.querySelectorAll('.p-thesis :is(h1, h2, p, b, .num, .m, .src, .chip, [aria-label])')].flatMap((e) => [e.getAttribute('aria-label') ?? '', ...e.textContent.split(/(?<=[.!?])\s+/)]))))).flat().map((s) => s.trim()));
  // every sentence with a word of this kind is in the list, so that a new one is red until somebody has read it
  const advice = [...lines].filter((s) => /\b(buy|sell|invest|hold on|undervalued|overvalued|cheap(er)?|bullish|bearish|should|will|would|could|may|might|soon|again|from here|moment|expect\w*|likely|climbs?|rises?|rising|lifts?|falls?|drops?|target|forecast|predict\w*)\b/i.test(s.replace(/\bMay\b/g, ''))).sort();
  R.ok(same(advice, [
    'Deep falls', 'Every exchange that leaves makes it harder to buy and easier to move the price.', 'From 10 July 2027 companies in the EU may not offer accounts for coins that hide their users.', 'It has never been cheaper.', 'Not advice to buy or to sell',
    'On 6 February Binance says that it will stop trading Monero.', 'Others may follow.', 'The Senate would not take up the American market law, CLARITY, on 15 September 2026.', 'The crowd leaves again, and by June 2022 the price is $104.',
  ]), 'no sentence tells the reader to buy, to sell or what the price will do', advice.join(' · '));
}

/* ── 4 · the walk ────────────────────────────────────────────────────── */

R.group('4 · the walk');
R.ok(walked.every((s) => s.there && s.focus === s.go), `keyboard: Tab and Enter lead to all eight. Each has its day in the picture and its card free in the window, and the focus stays (${STOPS.slice(0, 7).join(', ')}, the whole wall)`, JSON.stringify(walked.map((s) => [s.go, s.there, s.head, s.focus])));
{
  const want = STEPS.map((s, i) => { const [when, title, text] = ({ 0: gotA['the first step'], 5: gotA['the summit of January 2026'], 6: gotA['this month'], 7: gotA['the four lows'] }[i] ?? `${s.when} | ${s.title.join(' ')} | ${s.text}`).split(' | '); return `${when}. ${title}. ${text}`; });
  R.ok(same(walked.map((s) => s.said), want), `each is read out: "${walked[3].said.slice(0, 60)}…"`, walked.map((s) => s.said).join('\n     '));
}
const apart = walked.slice(1).map((s, i) => Math.round(s.y - walked[i].y));
R.ok(back.every(([, there]) => there) && Math.min(...apart) > 200, `backwards each step has the same day and the same card, and each stands at its own place (${apart.join(', ')} px between them)`, JSON.stringify(back));

{
  // with reduced motion the stored picture stays, and a step lights its own mark in it
  const { page } = none, lit = [];
  for (const [i, s] of STEPS.entries()) {
    await page.locator('.p-thesis .seg a').nth(i).click();
    const there = await until(page, ON, s.go);
    lit.push([there, ...(await page.evaluate(() => [...document.querySelectorAll('.p-thesis .mtag[data-on]')].filter((e) => { const b = e.getBoundingClientRect(); return e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && b.left >= 0 && b.right <= innerWidth; }).map((e) => e.textContent)))]);
  }
  R.ok(same(lit, [['$0.22'], ['$542'], ['$33'], ['$456'], ['$105'], ['$798'], ['$241'], ['$0.22', '$33', '$104', '$241']].map((l) => [true, ...l])) && !(await page.evaluate(() => document.querySelector('.p-thesis .stage canvas'))), 'reduced motion: a click leads to each step, and the stored picture lights the price of its day', JSON.stringify(lit));
}
{
  const { page } = phone, got = [];
  for (const [i, s] of STEPS.entries()) { await page.locator('.p-thesis .seg a').nth(i).tap(); got.push([s.go, await until(page, ON, s.go), await page.evaluate(() => { const c = document.querySelector('.p-thesis .chp[data-on]')?.getBoundingClientRect(), n = document.querySelector('.p-thesis .seg').getBoundingClientRect(); return c ? Math.round(n.top - c.bottom) : null; })]); }
  R.ok(got.every(([, there, room]) => there && room >= 0), `touch, 390 px: a tap leads to each step, and its card stands free above the buttons (${got.map((g) => g[2]).join(', ')} px)`, JSON.stringify(got));
}
{
  const got = [];
  for (const { page } of [bare, small]) for (const [i, s] of STEPS.entries()) { const link = page.locator('.p-thesis .seg a').nth(i), { width } = await link.boundingBox(); await link.click(); got.push(width >= 40 && await page.evaluate((go) => { const c = document.querySelector(`.p-thesis .chp[data-fact="${go}"]`), b = c.getBoundingClientRect(); return b.top > -1 && b.bottom <= innerHeight && c.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)); }, s.go)); }
  R.ok(got.length === 16 && got.every(Boolean), 'without a script, at 1,440 and at 390 px: each button is wide enough for a finger and leads to its card', got.join(' '));
}

/* ── 5 · what it asks for ────────────────────────────────────────────── */

R.group('5 · what the page asks for');
const hist = a.asked.filter((u) => !u.includes('simple/price'));
R.ok(hist.filter((u) => u === '/api/markets?days=365').length === 1 && hist.length <= 4 && hist.every((u) => /days=365|coins\/monero\//.test(u)), `the year once, and ${hist.length} questions for all of the prices`, hist.join('\n     '));
R.ok(!away.length && !problems.length, 'only this site is asked, and no script failed on any of the visits', [...away, ...problems].join(' · '));
await browser.close();
process.exit(R.finish());
