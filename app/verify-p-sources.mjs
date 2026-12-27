// verify-p-sources.mjs — /about/sources, the page in src/v7/sources: twelve numbers, their threads, and what a
// broken one says.
//
//   §1  the static page: every word, a dash for every number that only a feed can give, and no figure that is
//       not known here. What is typed on it about the server is what the server does
//   §2  other answers change every live number, and the words hold for one and for none
//   §3  each end outside, made silent, breaks its own threads and no other. A broken thread says what broke,
//       since when, and what the page shows meanwhile. An answer without the number counts as none, and one that
//       is drawn over counts once
//   §4  every number is reached by the button, by pointer, keyboard and touch, and is read out. The picture follows,
//       and no number lies on another
//   §5  a grain for each trip of the jobs in vercel.json
//   §6  the table has every address that the page asks and no other, and the time that the reader's browser measured
//
// `What changed lately` is in verify-releases-dom.mjs.
//
// Run: npm run build && (node scripts/serve-dist.mjs &) && npm run wait-preview && node verify-p-sources.mjs
// ci-seconds: 105
import { readFileSync } from 'node:fs';
import { BASE, launchChromium } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';
import { STATUS_FIXTURE } from './verify-fixtures.mjs';
import { giveWay } from './src/v7/sources/apart.ts';
import { RING } from './src/v7/sources/facts.ts';
import { ENDS, LOOK, PAYMENT, jobsOf, short, write } from './src/v7/sources/thread-data.ts';
import { TX_SHAPES } from './src/moneromempool/list.ts';

const R = makeReporter('verify-p-sources');
const file = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const copy = JSON.parse(file('src/updates/snapshot/updates.json')), { crons } = JSON.parse(file('../vercel.json'));

/* ── made-up answers, by a clock that stands ────────────────────────────── */

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR, iso = (t) => new Date(t).toISOString();
/** 14:05:30, a hundred days after the copy of the facts that is built into the site. */
const NOW = Math.floor(Date.parse(copy.checkedAt) / DAY) * DAY + 100 * DAY + 14 * HOUR + 5.5 * MIN;
const LABELS = ['price of one XMR', 'the same in bitcoin', 'blocks so far', 'payments waiting', 'of mining', 'public nodes listed', 'of them on Tor', 'blocks by SupportXMR', 'start of FCMP++', 'newest Monero', 'an ordinary fee', 'a lucky guess'];
const world = ({ usd, btc, head, waiting, ghs, seen, tor, ours, won, fork, tag, rate, asks }) => ({
  '/api/xmr/mempool': { recent_txs: Array.from({ length: waiting }, (_, i) => ({ txid: String(i).padStart(64, '0'), blob_size: 1500, fee: 3e7, fee_rate: 20_000 })), tx_count: waiting, bytes_total: 1500 * waiting, fee_histogram: [], pool_list: 'ok' },
  '/api/xmr/fees': { tiers: [rate, rate * 4, rate * 16, rate * 200] },
  '/api/xmr/tip': { height: head },
  '/api/xmr/network': { height: head + 1, difficulty: ghs * 120e9, hashrate_ghs: ghs, target_seconds: 120, major_version: 16, synchronized: true, nettype: 'mainnet' },
  '/api/xmr/blocks': Array.from({ length: 100 }, (_, i) => ({ height: head - i, hash: String(head - i).padStart(64, 'a'), tx_count: 9, block_weight: 9000, reward: 0.6e12, difficulty: 7.7e11, timestamp: Math.floor(NOW / 1000) - 41 - i * 120, pool_name: '' })),
  '/api/coingecko': { monero: { usd, usd_24h_change: 1.2 }, bitcoin: { usd: btc, usd_24h_change: -0.4 } },
  // before XMRIRISH-20261226-80 our server mostly hands out its own copy, as here in ONE. It calls that stale, and a part, because monero.fail says nothing of I2P
  '/api/nodes': { v: 1, at: iso(NOW), source: 'monero.fail', sampledAt: iso(NOW - 3 * MIN), status: ours ? 'stale' : 'live', quality: ours ? 'degraded' : 'full', reason: null, counts: { seen, reachable: seen, excluded: 0, unknownHeight: 0 }, split: { clear: seen - tor, tor, i2p: 0, total: seen }, availability: [], height: { mode: head, clusters: [], lagging: { count: 0, clusters: [] } }, partial: !!ours },
  // one of its blocks is on its own list alone, and a claim of another pool counts for nothing
  '/api/feeds?src=blockattr': { source: 'blockattr', status: 'live', updatedAt: iso(NOW - MIN), rows: Array.from({ length: 240 }, (_, i) => [head - i, i > 1 && i <= won ? 'supportxmr' : null]), claims: { status: 'live', updatedAt: iso(NOW - 4 * MIN), rows: [[head - 1, 'aa', won ? 'supportxmr' : 'p2pool'], [head - 239, 'bb', 'p2pool']] } },
  '/api/feeds?src=codebase': { source: 'codebase', status: 'live', polledAt: iso(NOW - 15 * MIN), releases: { mainnet: [{ tag }, { tag: 'v0.18.5.5' }] } },
  '/api/feeds?src=upgrade&part=fork': { source: 'upgrade', status: 'live', facts: { schema: 1, checkedAt: iso(NOW - 3 * HOUR), fork: { set: true, date: '2027-10-14', height: 3_900_000, label: fork, text: 'x', points: [], href: 'https://www.getmonero.org/' } } },
  '/api/releases': { rev: 1, source: 'ledger', repo: 'aqua-019/satoshis-vision-v1', fetchedAt: iso(NOW), polledAt: iso(NOW), store: 'empty', bodyCap: 2000, counts: { pulls: 0, commits: 0 }, pulls: [], commits: [] },
  '/api/status': { ...STATUS_FIXTURE, cascade: { ...STATUS_FIXTURE.cascade, referenceCount: asks, networks: { ...STATUS_FIXTURE.cascade.networks, mainnet: asks } } },
});
const ONE = world({ usd: 321.45, btc: 97_000, head: 3_700_123, waiting: 57, ghs: 6.42, seen: 431, tor: 178, ours: true, won: 61, fork: '14 Oct 2027', tag: 'v0.18.9.9', rate: 20_000, asks: 6 });
const ONE_SAYS = ['$321.45', '0.00331 BTC', '3,700,124', '57', '6.42 GH/s', '431', '178', '61 of 240', '14 Oct 2027', 'v0.18.9.9', '1.0 cents', '1 in 16'];
const TWO = world({ usd: 1234.5, btc: 61_725, head: 3_999_999, waiting: 1, ghs: 12.5, seen: 1, tor: 0, won: 0, fork: 'Block 3,900,000', tag: 'v0.19.0.0', rate: 100_000, asks: 1 });
const TWO_SAYS = ['$1,234.50', '0.02000 BTC', '4,000,000', '1', '12.50 GH/s', '1', '0', '0 of 240', 'Block 3,900,000', 'v0.19.0.0', '19 cents', '1 in 16'];

const { browser } = await launchChromium({ gl: true });
/** `page.gives` are the answers from now on; an address that is not in it answers 503. */
async function open(gives, { w = 1440, h = 900, moving = false, lost, slow, over, clock = true, ...more } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: moving ? 'no-preference' : 'reduce', ...more }), p = await ctx.newPage();
  p.gives = { ...gives }; p.asked = new Set(); p.said = [];
  p.on('pageerror', (e) => p.said.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) p.said.push(m.text().slice(0, 200)); });
  if (lost) await p.route(lost, (r) => r.abort());
  await p.route('**/api/**', async (r) => {
    const u = new URL(r.request().url()), a = u.pathname + u.search, key = Object.keys(p.gives).find((k) => a.startsWith(k));
    p.asked.add(a);
    if (slow && a.startsWith(slow)) await new Promise((done) => setTimeout(done, 600));
    await r.fulfill({ status: key ? 200 : 503, contentType: 'application/json', body: JSON.stringify(key ? p.gives[key] : {}) }).catch(() => {});
  });
  if (more.javaScriptEnabled !== false) {
    if (clock) await p.clock.setFixedTime(NOW);
    // what is asked again after seconds or minutes is asked again at once; the census has an interval of its own
    await p.addInitScript(() => { window.__XMR_TIER_MS__ = { fast: 300, chain: 400, market: 500, record: 500 }; const real = window.setInterval; window.setInterval = (f, ms, ...a) => real(f, ms === 300_000 ? 500 : ms, ...a); });
  }
  if (over) await p.addInitScript(OVER, over);
  await p.goto(BASE + '/about/sources', { waitUntil: 'load' });
  return p;
}
/** In the page: the first `left` times that the fee is read, React has to pause after that step, and the button is pressed. So it begins that drawing over, and each time the site's feed gives the answer a new time. */
function OVER(left) {
  const seen = window.__over = { waited: 0, old: false }, state = () => document.querySelector('.ntag[data-at="n10"]')?.dataset.state;
  const now = performance.now.bind(performance), time = Date.now, body = Response.prototype.json; let lost = 0, asked = 0;
  performance.now = () => now() + lost; Date.now = () => time() + ++asked;
  Response.prototype.json = async function () {
    const it = await body.call(this), fee = it?.tiers?.[0];
    if (fee) Object.defineProperty(it.tiers, 0, { get() { if (left-- > 0) { lost += 6; queueMicrotask(() => { if (state() === 'wait') seen.waited++; document.querySelector('.dock .btn').click(); }); } return fee; } });
    return it;
  };
  new MutationObserver(() => { if (state() === 'old') seen.old = true; }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-state'] });
}
const close = (p) => p.context().close();
const words = (p) => p.evaluate(() => document.querySelector('.p-sources').innerText.replace(/\s+/g, ' ').trim());
const read = (p) => p.evaluate(() => {
  const t = (e) => e?.textContent.replace(/\s+/g, ' ').trim() ?? '', all = (s) => [...document.querySelectorAll(s)];
  return {
    tags: all('.ntag').map((b) => ({ value: t(b.querySelector('b')), label: t(b.querySelector('span')), mark: t(b.querySelector('i')), state: b.dataset.state })),
    on: all('.ntag').flatMap((b, k) => (b.getAttribute('aria-pressed') === 'true' ? [k] : [])), card: t(document.querySelector('.pin')), said: t(document.querySelector('.dock [role="status"]')),
    ends: Object.fromEntries(all('.ends li').map((li) => [li.dataset.end, t(li.querySelector('.src'))])), names: all('.ends b').map(t), over: all('.stag2').map(t), three: all('.nx').map(t),
  };
});
/** Waits until the twelve threads stand like that, and says how they stand. With `on` the clock goes on meanwhile, because an answer is told from the last one by its time. */
const stand = async (p, want, on) => {
  const is = () => p.waitForFunction((s) => [...document.querySelectorAll('.ntag')].map((b) => b.dataset.state).join() === s, want.join(), { timeout: on ? 500 : 20_000 }).then(() => true, () => false);
  for (let s = 1; !(await is()) && on && s <= 25; s++) await p.clock.setFixedTime(NOW + s * 1000);
  return (await p.$$eval('.ntag', (bs) => bs.map((b) => b.dataset.state))).join();
};
const GOOD = LABELS.map(() => 'good');
/** So they stand when nobody answers any more: the site has the facts built in, and the model needs nobody. */
const OLD = GOOD.map((g, k) => ([8, 11].includes(k) ? g : 'old'));
/** Waits until `sel` says it. */
const says = (p, sel, what, timeout = 10_000) => p.waitForFunction(([s, x]) => (document.querySelector(s)?.textContent.replace(/\s+/g, ' ').trim() ?? '').includes(x), [sel, what], { timeout }).then(() => true, () => false);
/** A click that does not land is a red line further on, and no end of the gate. */
const press = (what, how = 'click') => what[how]({ timeout: 15_000 }).catch(() => {}), pull = (p, k) => press(p.locator('.ntag').nth(k));

/* ── §1 ─────────────────────────────────────────────────────────────────── */
R.group('§1 · the static page, and what is typed on it');
{
  const bare = await open({}, { javaScriptEnabled: false }), s = await read(bare), whole = await words(bare);
  R.ok(s.tags.map((t) => t.value).join('|') === [...Array(8).fill('—'), copy.fork.label, '—', '—', '1 in 16'].join('|'), `1 · ten dashes, what the daily checks last said of the upgrade ("${copy.fork.label}"), and the model`, s.tags.map((t) => t.value).join(' | '));
  R.ok(s.tags.map((t) => t.label).join() === LABELS.join() && s.tags[11].mark === 'MODEL', '1 · twelve numbers, each with its name, and the model says that it is one');
  // every figure on the page is one of these. A new one needs a feed or a source, and a line here
  const checked = iso(Date.parse(copy.checkedAt)), known = [
    '5 15', '1 16', whole.match(/([\d,]+) trips/)?.[1], '00 00 06 00 12 00 18 00 24 00', '5 10 15', // the card, the model, the day and its rhythms
    '3 15', '5 15', '5 30', '5', `${+checked.slice(8, 10)} ${checked.slice(0, 4)} ${checked.slice(11, 13)} ${checked.slice(14, 16)}`, '10', `${RING.size} ${RING.since.match(/\d+/g).join(' ')}`, // the ends
    '3', '3', '10', '15', '100 15', '5', '30', '240 1', '15', '5', '5', // the table
  ].join(' ');
  const said = whole.replace(copy.fork.label, '').match(/(?<![A-Za-z])(\d[\d,]*\d|\d)/g).join(' ');
  R.ok(said === known, '1 · and there is no other figure on the page', `\n      it has  ${said}\n      known  ${known}`);
  const links = await bare.$$eval(`.p-sources a[href="${RING.href}"]`, (as) => as.map((a) => a.textContent)), facts = await bare.$$eval('.p-sources a[href^="http"]', (as) => as.map((a) => a.href));
  R.ok(links.join() === RING.since && /\b20\d\d$/.test(RING.since) && facts.length === 2, `1 · the one fixed fact, a ring of ${RING.size}, has its day and its link (${links}). The other link leads to all changes`, facts.join(' '));
  R.ok(PAYMENT === TX_SHAPES[0].weight, `1 · an ordinary payment weighs here what it weighs on the mempool page (${PAYMENT})`);

  // how long the server keeps an answer: read off its own code, address by address
  const xmr = file('../api/xmr.js'), feeds = file('../api/feeds.js'), keeps = (src, at) => Number(/s-maxage=(?!30\b)(\d+)/.exec(src.slice(src.indexOf(at)))?.[1]);
  const node = (route) => Number(new RegExp(`^  '${route}': +'s-maxage=(\\d+)`, 'm').exec(xmr)?.[1]), feed = (src) => keeps(feeds, `if (src === "${src}") {\n`);
  const census = file('../api/nodes.js'), grace = /^const GRACE_MS = (\d+) \* 60 \* 1000;/m.exec(census)?.[1], fresh = /if \(quality === 'full'\) \{\s*return \{ sMaxAge: (\d+)/.exec(census)?.[1] / 60;
  const is = [node('mempool'), node('fees'), node('tip'), node('network'), node('blocks'), Number(/spot: *(?:Object\.freeze\()?\{ *edge: *(\d+)/.exec(file('../api/coingecko.js'))?.[1]), `up to ${grace} min`,
    feed('blockattr'), feed('upgrade'), feed('codebase'), Number(/^const CACHE_CONTROL = 's-maxage=(\d+)'/m.exec(file('../api/releases.js'))?.[1]), /res\.setHeader\('Cache-Control', 'no-store'\)/.test(file('../api/status.js')) ? 0 : NaN];
  const kept = is.map((n) => (typeof n === 'string' ? n : n ? (n < 60 ? `${n} s` : `${n / 60} min`) : n === 0 ? 'not kept' : '?'));
  R.ok(LOOK.map((l) => l[3]).join() === kept.join(), `1 · the table says how long the server keeps each answer (${kept.join(', ')})`, LOOK.map((l) => l[3]).join());

  R.ok(ENDS.census.pace === `Every ${fresh} to ${grace} minutes while somebody reads.`, `1 · monero.fail is asked as often as the server's code says ("${ENDS.census.pace}")`);

  // the words about the rhythm of the server are those of its jobs
  const perDay = Object.fromEntries(crons.map((c) => [c.path.split('/').pop(), trips(c.schedule)]));
  R.ok(perDay.record === 1440 && perDay.poolclaims === 288 && perDay.upgrade === 24 && perDay.releases === 144 && perDay.codebase === 24, '1 · "grows every minute", "every 5 minutes", "read every hour" and "every 10 minutes to an hour" are the rhythms of the jobs', JSON.stringify(perDay));

  // the site tries again and then loads the page anew, once. After that it has to do without
  const lost = await open({}, { lost: /sources-parts/, clock: false });
  await lost.waitForFunction(() => performance.getEntriesByType('navigation')[0].type === 'reload' && document.querySelectorAll('.p-sources .kept').length === 2, null, { timeout: 10_000 }).catch(() => {});
  const left = await words(lost).catch(() => '');
  R.ok(left === whole.replace(' Pull the next one →', ''), `1 · if the script for the numbers never comes, every word stays (${left.length} characters). Only the button goes, which could do nothing`);
  await close(bare); await close(lost);
}
/** On how many minutes of a day a schedule falls. Counted minute by minute, not as the page does it. */
function trips(schedule) {
  const [m, h] = schedule.split(' '), fits = (field, v, top) => field.split(',').some((f) => { const [range, step] = f.split('/'), [a, b] = range === '*' ? [0, top] : range.split('-').map(Number); return v >= a && v <= (b ?? (step ? top : a)) && (v - a) % (step ?? 1) === 0; });
  let n = 0; for (let t = 0; t < 1440; t++) if (fits(m, t % 60, 59) && fits(h, Math.floor(t / 60), 23)) n++;
  return n;
}

/* ── §2 ─────────────────────────────────────────────────────────────────── */
R.group('§2 · other answers, other numbers');
{
  const [a, b] = await Promise.all([ONE, TWO].map((x) => open(x)));
  const stood = [await stand(a, GOOD), await stand(b, GOOD)], [x, y] = [await read(a), await read(b)], of = (s) => s.tags.map((t) => t.value).join(' | ');
  R.ok(stood.every((s) => s === GOOD.join()) && of(x) === ONE_SAYS.join(' | '), `2 · twelve threads hold: ${of(x)}`, `${stood} — ${ONE_SAYS.join(' | ')}`);
  R.ok(of(y) === TWO_SAYS.join(' | '), `2 · other answers change all eleven: ${of(y)}`, TWO_SAYS.join(' | '));
  R.ok(ONE_SAYS.filter((v, k) => v === TWO_SAYS[k]).join() === '1 in 16', '2 · and the twelfth, the model, is the only one that no answer changes');
  R.ok(x.tags.map((t) => t.label).join() === LABELS.join() && y.tags[3].label === 'payment waiting' && y.tags[5].label === 'public node listed', '2 · one payment is waiting, and one public node is listed: the words hold for one', y.tags.map((t) => t.label).join(' | '));
  R.ok(x.over[0] === 'Six Monero nodes' && x.names[0] === 'Six Monero nodes' && y.over[0] === 'One Monero node' && y.names[0] === 'One Monero node', '2 · how many nodes are asked in turn comes from /api/status', `${x.over[0]}, ${x.names[0]}, ${y.over[0]}, ${y.names[0]}`);
  R.ok(x.three.join(' | ') === '$321.45 | $321.45 under a minute old | —' && y.three[0] === '$1,234.50', '2 · the three states of a thread are shown with the price of now', x.three.join(' | '));
  const cents = [[20_000, 321.45, '1.0 cents'], [2_000, 321.45, '0.1 cents'], [200, 321.45, 'under 0.1 cents'], [200_000, 321.45, '9.8 cents'], [204_000, 321.45, '10 cents'], [2_100_000, 321.45, '$1.03']].filter(([r, p, w]) => write.fee(r, p) !== w);
  R.ok(!cents.length, '2 · a fee reads well when it is small and when it is large', cents.map(([r, p, w]) => `${write.fee(r, p)} and not ${w}`).join(', '));
  R.ok(!a.said.length && !b.said.length, '2 · no error', [...a.said, ...b.said].join(' · '));
  await close(a); await close(b);
}

/* ── §3 ─────────────────────────────────────────────────────────────────── */
R.group('§3 · each end outside, made silent');
/** Which numbers hang on it, where it is asked, as whom a sentence names it, and from when its last answer is in ONE. */
const OUTSIDE = {
  node: { of: [2, 3, 4, 10], at: '/api/xmr/', who: 'the Monero nodes', last: 0 },
  market: { of: [0, 1, 10], at: '/api/coingecko', who: 'CoinGecko', last: 0 },
  census: { of: [5, 6], at: '/api/nodes', who: 'monero.fail', last: 3 },
  pools: { of: [7], at: '/api/feeds?src=blockattr', who: 'the pools', last: 4 },
  facts: { of: [8], at: '/api/feeds?src=upgrade', who: 'our daily checks', last: null },
  code: { of: [9], at: '/api/feeds?src=codebase', who: 'GitHub', last: 15 },
};
const without = (at) => Object.fromEntries(Object.entries(ONE).filter(([k]) => !k.startsWith(at)));
const hhmm = (t) => iso(t).slice(11, 16), MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), date = (t) => { const d = new Date(t); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
/** What our server says when no node answers it: 200 with nothing in it, except for the network. The site takes these for good answers. */
const NO_NODE = { '/api/xmr/mempool': { pool_list: 'unavailable', tx_count: null, bytes_total: null, fee_histogram: null, recent_txs: null }, '/api/xmr/fees': { tiers: null }, '/api/xmr/tip': { height: 0, target: null, difficulty: 0 }, '/api/xmr/blocks': [] };
/** What stands where, when the threads of `id` are broken with `sentence(from)`; `from` is " from CoinGecko", or "" under its own name. */
async function broken(p, id, mode, sentence, shown, mark, how = 'silent') {
  const { of, who } = OUTSIDE[id], want = GOOD.map((g, k) => (of.includes(k) ? mode : g)), stood = await stand(p, want), when = mode === 'old' ? 'after a good answer' : 'from the start';
  if (mark) await says(p, `.ntag[data-at="n${of[0]}"] i`, mark);
  const s = await read(p), hangs = of.map((k) => LABELS[k]).join(', ');
  R.ok(stood === want.join() && s.tags.every((t, k) => (of.includes(k) ? t.value === shown(k) && t.mark === mark : t.value === ONE_SAYS[k] && t.mark === (k === 11 ? 'MODEL' : ''))), `3 · ${who}, ${how} ${when}: ${hangs}, and no other. They show ${of.map(shown).join(', ')}`, `${stood}\n      ${s.tags.map((t) => `${t.value} ${t.mark}`).join(' | ')}`);
  const lines = Object.entries(s.ends).filter(([, l]) => /No good answer/.test(l)).map(([k, l]) => `${k}: ${l}`), due = [`${id}: ${sentence('')}`, ...(of.includes(10) ? [`you: ${sentence(` from ${who}`)}`] : [])];
  R.ok(lines.join('\n') === due.join('\n'), `3 · …its line in the list says it, and only its own: "${lines[0]?.split(': ')[1]}"`, `${lines.join(' ¦ ')} — not: ${due.join(' ¦ ')}`);
  const heard = [];
  for (const k of [of[0], ...(of.includes(10) ? [10] : [])]) {
    await pull(p, k);
    const own = k === 10 ? sentence(` from ${who}`) : sentence('');
    heard.push(await says(p, '.pin', own) && await says(p, '.dock [role="status"]', sentence(` from ${who}`)) && (await read(p)).card.includes('STALE · reconnecting') === (mode === 'old'));
  }
  R.ok(heard.every(Boolean), `3 · …pulled, the card says what broke, since when and what is shown, and it is read out${of.includes(10) ? '. So does the fee, which needs it too' : ''}`, (await read(p)).card);
}
const never = (from) => `No good answer${from} since you opened this page. A dash until one comes.`, dash = () => '—';
const since = (t, old) => (from) => `No good answer${from} since ${Math.floor(t / DAY) === Math.floor(NOW / DAY) ? '' : `${date(t)}, `}${hhmm(t)} UTC. You see the last good one, ${old} old.`;
async function silent(id, empty) {
  const { at, last, of } = OUTSIDE[id], gone = { ...without(at), ...empty }, how = empty && 'with an answer that has nothing in it,', p = await open(gone);
  // the site has the facts built in, so there is always one to show, with its age
  if (id === 'facts') { const t = Date.parse(copy.checkedAt), old = `${Math.floor((NOW - t) / DAY)} days`; await broken(p, id, 'old', since(t, old), () => copy.fork.label, `STALE, ${old} old`); return close(p); }
  await broken(p, id, 'none', never, dash, '', how);
  await close(p);
  const q = await open(ONE); await stand(q, GOOD);
  q.gives = gone; await stand(q, GOOD.map((g, k) => (of.includes(k) ? 'old' : g)), !!empty);
  const told = (await read(q)).said;
  await q.clock.setFixedTime(NOW + 4.5 * MIN);
  await broken(q, id, 'old', since(NOW - last * MIN, `${last + 4} min`), (k) => ONE_SAYS[k], `STALE, ${last + 4} min old`, how);
  R.ok(told.startsWith(`No good answer from ${OUTSIDE[id].who} since ${hhmm(NOW - last * MIN)} UTC.`), `3 · …and it was read out when it broke`, told);
  if (id === 'market') { q.gives = ONE; R.ok(await says(q, '.dock [role="status"]', 'Good answers again from CoinGecko.') && await stand(q, GOOD) === GOOD.join(), '3 · …as it is when good answers come again, and the marks go'); }
  R.ok(!p.said.length && !q.said.length, '3 · …without an error', [...p.said, ...q.said].join(' · '));
  await close(q);
}
/* An answer can come and be no good: the server has nothing, or what it has is old. Three feeds say so themselves, and a census without a node is none. */
async function useless() {
  const put = (over) => ({ ...ONE, ...Object.fromEntries(Object.entries(over).map(([k, v]) => [k, { ...ONE[k], ...v }])) }), P = '/api/feeds?src=blockattr', C = '/api/feeds?src=codebase', N = '/api/nodes';
  const at = (state) => GOOD.map((g, k) => ([5, 6, 7, 9].includes(k) ? state : g));
  const [none, half, late] = await Promise.all([open(put({ [P]: { status: 'unavailable' }, [C]: { status: 'unavailable' }, [N]: { status: 'unavailable', reason: 'upstream-timeout', upstreamStatus: null } })), open(put({ [P]: { claims: { status: 'unavailable', updatedAt: null, rows: [] } }, [C]: { source: 'getmonero' }, [N]: { partial: false, split: { clear: 0, tor: 0, i2p: 0, total: 0 }, sampledAt: null } })), open(put({ [P]: { updatedAt: iso(NOW - 31 * MIN) }, [C]: { polledAt: iso(NOW - 181 * MIN) }, [N]: { sampledAt: iso(NOW - 25 * HOUR) } }))]);
  const s = [await stand(none, at('none')), await stand(half, at('none')), await stand(late, at('old'))], l = await read(late);
  R.ok(s[0] === at('none').join() && s[1] === s[0], '3 · an answer that says itself that it has nothing breaks its thread like no answer, and so does one of another source, and a count of no node', s.slice(0, 2).join('\n      '));
  R.ok(s[2] === at('old').join() && l.tags[7].mark === 'STALE, 31 min old' && l.tags[9].mark === 'STALE, 3 h old' && l.tags[5].mark === 'STALE, 25 h old', '3 · one that is old says how old, and counts from the time of its data', l.tags.map((t) => t.mark).join(' | '));
  for (const p of [none, half, late]) await close(p);
}
/* On a whole list `stale` is our server's word that monero.fail gave it no answer. On a part, as in ONE, it can be the server's own copy. */
async function stale() {
  const p = await open({ ...ONE, '/api/nodes': { ...ONE['/api/nodes'], partial: false } });
  await broken(p, 'census', 'old', since(NOW - 3 * MIN, '3 min'), (k) => ONE_SAYS[k], 'STALE, 3 min old', 'silent for our server');
  await close(p);
}
/* A press while an answer is being drawn makes React begin over. With the third beginning the page once took one good answer for two misses. */
async function drawn() {
  const p = await open(ONE, { slow: '/api/xmr/fees', over: 4 }), stood = await stand(p, GOOD), { waited, old } = await p.evaluate(() => window.__over);
  R.ok(stood === GOOD.join() && waited > 2 && !old, '3 · an answer that is drawn over, because the reader presses meanwhile, stays one good answer', `${stood}, begun over ${waited} times${old ? ', and the fee called itself old' : ''}`);
  await close(p);
}
/* Or it brings one number and not the other: a price without bitcoin, payments that nobody could count, nodes without those on Tor. */
async function part() {
  const M = '/api/xmr/mempool', G = '/api/coingecko', N = '/api/nodes', coin = (usd) => ({ ...ONE, [G]: { monero: { usd, usd_24h_change: usd / 100 } } }), only = (ks, state) => GOOD.map((g, k) => (ks.includes(k) ? state : g));
  const p = await open({ ...coin(321.45), [M]: { ...ONE[M], tx_count: null, pool_complete: false }, [N]: { ...ONE[N], split: { clear: 253, tor: 0, i2p: 0, total: 253 } } });
  const stood = await stand(p, only([1, 3, 5, 6], 'none')), { tags, ends } = await read(p);
  R.ok(stood === only([1, 3, 5, 6], 'none').join() && tags[0].value === '$321.45' && [1, 3, 5, 6].every((k) => tags[k].value === '—') && ends.market === `the same in bitcoin: ${never('')}` && ends.node === `payments waiting: ${never('')}`, '3 · a price without bitcoin, payments that nobody could count and nodes without those on Tor break the thread of what is missing, and not that of the rest', `${stood}\n      ${ends.market} ¦ ${ends.node}`);
  // everything comes, and then bitcoin is missing again: its last price must not go on as one of now. The clock goes on until each price is there, as in stand
  p.gives = ONE; await stand(p, GOOD); let s = 0;
  for (const usd of [400, 401]) for (p.gives = coin(usd); !(await says(p, '.ntag[data-at="n0"] b', `$${usd}.00`, 500)) && s < 40; ) await p.clock.setFixedTime(NOW + ++s * 1000);
  const then = await stand(p, only([1], 'old')), t = (await read(p)).tags;
  R.ok(then === only([1], 'old').join() && t[0].value === '$401.00' && t[1].value === ONE_SAYS[1] && t[1].mark === 'STALE', '3 · …when bitcoin goes missing later, its last price says that it is old, while that of XMR goes on', `${then}\n      ${t[0].value} | ${t[1].value} ${t[1].mark}`);
  await close(p);
}
// four at a time: with all of them at once a click takes seconds
const jobs = [...Object.keys(OUTSIDE).map((id) => () => silent(id)), () => silent('node', NO_NODE), useless, stale, drawn, part];
await Promise.all([1, 2, 3, 4].map(async () => { for (let job = jobs.shift(); job; job = jobs.shift()) await job(); }));

/* ── §4 ─────────────────────────────────────────────────────────────────── */
R.group('§4 · pull a number');
const NAMES = ['CoinGecko', 'CoinGecko', 'Six Monero nodes', 'Six Monero nodes', 'Six Monero nodes', 'monero.fail', 'monero.fail', 'The pools themselves', 'Our daily checks', 'GitHub', 'Your own browser', 'A model'];
/** Number k is the one that is held: marked, on the card, read out, and its end is lit. */
const holds = async (p, k) => {
  await says(p, '.dock [role="status"]', `${ONE_SAYS[k]}, ${LABELS[k]}. ${k > 9 ? 'Made here' : 'From outside'}: ${NAMES[k]}.`);
  const s = await read(p), lit = await p.$$eval('.stag2.on', (es) => es.map((e) => e.textContent));
  return s.on.join() === String(k) && s.card.startsWith(`${k > 9 ? 'Made here' : 'From outside'}${NAMES[k]}`) && s.said.startsWith(`${ONE_SAYS[k]}, ${LABELS[k]}. `) && s.said.includes(NAMES[k]) && lit.join() === NAMES[k];
};
/** What of the stage lies on something else now, letters on letters, or is cut off by its edge. Line by line, because the box of a label is wider than what it says. */
const CROWD = () => {
  const ink = document.createRange(), stage = document.querySelector('.stage').getBoundingClientRect(), box = (r, up = 0, low = 0) => ({ l: r.left, r: r.right, t: r.top + r.height * up, b: r.bottom - r.height * low });
  const lines = (e) => [...e.childNodes].flatMap((n) => { ink.selectNodeContents(n); return [...ink.getClientRects()].filter((r) => r.width).map((r) => box(r, 0.18, 0.16)); });
  const all = [...['.pin', '.dock .btn'].map((s) => ({ name: s, of: [box(document.querySelector(s).getBoundingClientRect())] })), ...[...document.querySelectorAll('h1, .hang')].map((e) => ({ name: e.dataset.at ?? 'the title', of: lines(e) }))];
  const meet = (x, y) => Math.min(x.r, y.r) > Math.max(x.l, y.l) && Math.min(x.b, y.b) > Math.max(x.t, y.t);
  return [...all.flatMap((a, i) => all.slice(0, i).filter((b) => a.of.some((x) => b.of.some((y) => meet(x, y)))).map((b) => `${a.name} on ${b.name}`)), ...all.filter((a) => a.of.some((x) => x.b > stage.bottom || x.l < stage.left || x.r > stage.right)).map((a) => `${a.name} is cut`)];
};
/** The same over so many pictures, one after the other. */
const crowded = (p, n = 1) => p.evaluate(`(async () => { const see = ${CROWD}, bad = new Set(); for (let i = 0; i < ${n}; i++) { await new Promise(requestAnimationFrame); see().forEach((x) => bad.add(x)); } return [...bad]; })()`);
const tug = (p, k) => p.evaluate((k) => document.querySelectorAll('.ntag')[k].click(), k);
/** In each window, with each of the twelve pulled. */
async function crowds(p, sizes) {
  const bad = [];
  for (const [w, h] of sizes) { await p.setViewportSize({ width: w, height: h }); await crowded(p, 2); for (let k = 0; k < 12; k++) { await tug(p, k); bad.push(...(await crowded(p)).map((c) => `${w}x${h}, ${k} pulled: ${c}`)); } }
  return bad;
}
{
  const p = await open(ONE); await stand(p, GOOD);
  const went = []; for (let i = 1; i <= 12; i++) { await press(p.locator('.dock .btn')); went.push(await holds(p, i % 12)); }
  R.ok(went.every(Boolean), `4 · "Pull the next one" goes through all twelve and comes back to the first: each is marked, on the card and read out (${went.filter(Boolean).length} of 12)`);
  // in the mockup two of them lay on each other at 1024, and one went under the card and read as another number
  for (const [w, h] of [[1440, 900], [1760, 1000], [1280, 720], [1024, 768]]) {
    await p.setViewportSize({ width: w, height: h }); await crowded(p, 2); // the numbers find their places in the next picture
    const free = await p.$$eval('.ntag', (bs) => bs.map((b) => {
      b.scrollIntoView({ block: 'center' });
      return [...b.children].every((e) => { const r = e.getBoundingClientRect(), [l, t, x, y] = [r.x + 1, r.y + 1, r.right - 1, r.bottom - 1]; return [[l, t], [x, t], [l, y], [x, y]].every((at) => b.contains(document.elementFromPoint(...at))); });
    }));
    R.ok(free.every(Boolean), `4 · ${w}: no number and no name lies under anything else (${free.filter(Boolean).length} of 12)`, LABELS.filter((_, k) => !free[k]).join(', '));
  }
  // the card and the edges push the numbers together, most of all in a window that is almost square, or wide and low
  const tight = await crowds(p, [[1440, 900], [1760, 1000], [1760, 800], [1366, 768], [1366, 1024], [1280, 1024], [1180, 1124], [1179, 1124], [1024, 768]]);
  R.ok(!tight.length, '4 · in nine windows, also almost square ones and a low one, no line lies on another, whichever is pulled, and none is cut', tight.join(' · '));
  p.gives = {}; await p.clock.setFixedTime(NOW + 4.5 * MIN); await stand(p, OLD);
  const three = await crowds(p, [[1440, 900], [1760, 800]]), marks = (await read(p)).tags.filter((t) => t.mark).length;
  R.ok(!three.length && marks === 11, `4 · nor when ${marks} of them have a third line, with a mark`, three.join(' · '));
  p.gives = ONE; await p.clock.setFixedTime(NOW + 5 * MIN); await p.setViewportSize({ width: 1440, height: 900 }); await stand(p, GOOD);
  const plain = []; for (const [w, h] of [[1760, 800], [1280, 1024]]) { const bare = await open({}, { javaScriptEnabled: false, w, h }); plain.push(...(await bare.evaluate(CROWD)).map((c) => `${w}x${h}: ${c}`)); await close(bare); }
  R.ok(!plain.length, '4 · nor without a script, where the stylesheet alone keeps them off the edge', plain.join(' · '));
  await pull(p, 7); R.ok(await holds(p, 7), '4 · by pointer: a number itself can be pulled');
  await p.locator('#page-title').click(); // from here Tab goes on
  const path = []; for (let i = 0; i < 80 && path.length < 13; i++) { await p.keyboard.press('Tab'); const at = await p.evaluate(() => (document.activeElement.closest('.dock') ? 'button' : document.activeElement.dataset.at)); if (at) path.push(at); }
  await p.keyboard.press('Space'); const last = await holds(p, 11); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Enter');
  R.ok(path.join() === ['button', ...LABELS.map((_, k) => 'n' + k)].join() && last && await holds(p, 10), '4 · by keyboard: Tab goes to the button and then from number to number, Space and Enter pull', path.join());
  await close(p);
}
{
  const p = await open(ONE, { w: 390, h: 844, isMobile: true, hasTouch: true }); await stand(p, GOOD);
  await press(p.locator('.dock .btn'), 'tap'); const next = await holds(p, 1); await press(p.locator('.ntag').nth(5), 'tap');
  const low = await p.$$eval('.ntag', (bs) => Math.min(...bs.map((b) => b.getBoundingClientRect().height)));
  R.ok(next && await holds(p, 5) && low >= 44, `4 · by touch at 390: the button and the numbers, each at least ${Math.floor(low)} px high`);
  await close(p);
}
{
  // in the picture: the drop of a number that is pulled lights up, and the drop of a broken thread goes dark
  const p = await open(ONE, { moving: true }); await stand(p, GOOD); await p.waitForSelector('.stage canvas.on', { state: 'attached', timeout: 30_000 });
  const light = (k) => p.evaluate((k) => {
    const cv = document.querySelector('.stage canvas'), b = cv.getBoundingClientRect(), t = document.querySelector(`.ntag[data-at="n${k}"]`).getBoundingClientRect(), c = document.createElement('canvas'), n = 44; c.width = c.height = n;
    const g = c.getContext('2d', { willReadFrequently: true }), z = cv.width / b.width; g.drawImage(cv, (t.x + t.width / 2 - n / 2 - b.x) * z, (t.y - 19 - n / 2 - b.y) * z, n * z, n * z, 0, 0, n, n);
    const d = g.getImageData(0, 0, n, n).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2]; return sum / n / n / 3;
  }, k);
  const until = async (k, ok) => { let v = 0; for (let i = 0; i < 100 && !ok(v = await light(k)); i++) await p.waitForTimeout(150); return v; };
  await until(0, (v) => v > 5);
  const [was0, was5] = [await light(0), await light(5)], five = await p.locator('.ntag').nth(5).boundingBox();
  await p.mouse.click(five.x + five.width / 2, five.y + five.height / 2); // it moves with the picture, so nothing waits for it to stand
  const is5 = await until(5, (v) => v > was5 * 1.3), is0 = await until(0, (v) => v < was0 * 0.8);
  R.ok(is5 > was5 * 1.3 && is0 < was0 * 0.8, `4 · the picture follows: the drop that is pulled lights up (${was5.toFixed(0)} to ${is5.toFixed(0)}), the one before goes down (${was0.toFixed(0)} to ${is0.toFixed(0)})`);
  p.gives = without('/api/coingecko'); await stand(p, GOOD.map((g, k) => (OUTSIDE.market.of.includes(k) ? 'old' : g)));
  const dim = await until(0, (v) => v < is0 * 0.7), other = await light(6);
  R.ok(dim < is0 * 0.7 && other > 5, `4 · and a thread that breaks takes the light from its drop (${is0.toFixed(0)} to ${dim.toFixed(0)}, while another keeps ${other.toFixed(0)})`);
  R.ok(!p.said.length, '4 · no error', p.said.join(' · '));
  await close(p);
}

{
  // each number has a third line, and no answer comes any more: what gives way now does it with the picture. The lowest one has no room, so the one that comes down has to stay up
  // it needs a picture of 870 px, however high the site's header is
  const p = await open(ONE, { moving: true, w: 1220, h: 960 }), tall = await p.$eval('.stage', (e) => e.offsetHeight); await p.setViewportSize({ width: 1220, height: 960 + 870 - tall });
  await stand(p, GOOD); await p.waitForSelector('.stage canvas.on', { state: 'attached', timeout: 30_000 });
  p.gives = {}; await stand(p, OLD); await p.evaluate(() => { window.fetch = () => new Promise(() => {}); }); await p.waitForLoadState('networkidle');
  const way = () => p.$eval('.ntag[data-at="n4"]', (e) => parseFloat(e.style.getPropertyValue('--down')) || 0), was = await way();
  await tug(p, 4); const bad = await crowded(p, 60), now = await way(); // in each picture it sinks by a part of what is left
  R.ok(was - now > 8 && !bad.length, `4 · nor while the picture moves: a number that is pulled sinks, and the label stays ${(was - now).toFixed(0)} px higher, off the one below it`, `${was} to ${now} px, ${bad.join(' · ')}`);
  await close(p);
}
{
  // two lines of 100 by 16 px that come nearer from the side, half a pixel at a time, the second 6 px lower. Then the same without room below
  const line = (left, top) => [{ left, right: left + 100, top, bottom: top + 16 }], ways = [999, 22].map((end) => Array.from({ length: 80 }, (_, i) => giveWay([line(0, 0), line(120 - i / 2, 6)], end)));
  const step = Math.max(...ways.flatMap((w) => w.slice(1).flatMap((d, i) => d.map((v, k) => Math.abs(v - w[i][k]))))), ends = ways.flatMap((w) => [w[0], w.at(-1)]).map((d) => d.map((v) => v + 0).join()).join(' ');
  R.ok(ends === '0,0 0,8 0,0 -8,0' && step <= 1, `4 · and they give way little by little, the lower one down or, without room, the upper one up: never more than ${step.toFixed(1)} px at once`, ends);
}

/* ── §5 ─────────────────────────────────────────────────────────────────── */
R.group('§5 · a grain for each trip');
{
  const due = crons.map((c) => trips(c.schedule)).sort((a, b) => b - a), sum = due.reduce((a, b) => a + b, 0).toLocaleString('en-US');
  const PACE = { 1440: 'every minute', 288: 'every 5 minutes', 144: 'every 10 minutes', 96: 'every 15 minutes', 24: 'every hour' };
  const bare = await open({}, { javaScriptEnabled: false }), p = await open(ONE); await stand(p, GOOD);
  for (const [where, page] of [['in the static file', bare], ['on the running page', p]]) {
    const rows = await page.$$eval('.day li', (ls) => ls.map((l) => ({ name: l.querySelector('b').textContent, pace: l.querySelector('.num').textContent, says: l.querySelector('[role="img"]').getAttribute('aria-label') })));
    R.ok((await page.locator('.b h2').first().innerText()).trim() === `${sum} trips a day` && rows.map((r) => r.says).join('|') === due.map((n) => `${n.toLocaleString('en-US')} trips a day`).join('|'), `5 · ${where}: ${sum} trips a day, as many as vercel.json has (${due.join(' + ')})`, JSON.stringify(rows));
    R.ok(rows.length === due.length && rows.every((r, i) => r.pace === PACE[due[i]] && !r.name.startsWith('/')), `5 · ${where}: each job has a name and its rhythm in words (${rows.map((r) => r.pace).join(', ')})`, JSON.stringify(rows));
  }
  const more = jobsOf([...crons, { path: '/api/cron/new', schedule: '7 3 * * *' }, { path: '/api/cron/week', schedule: '0 0 * * 1' }, { path: '/api/cron/odd', schedule: '*/7 6-9 * * *' }]), extra = more.filter((j) => j.name === j.path).map((j) => `${j.name} ${j.trips} ${j.pace}`).join(', ');
  R.ok(more.length === crons.length + 2 && extra === '/api/cron/odd 36 36 times a day, /api/cron/new 1 once a day', '5 · a job more is a row more, with its address as long as it has no name. One that does not run every day has no place in a day', extra);
  // the grains are counted in the drawing, along the middle of each line: a peak, and a fall before the next one
  await p.locator('.day').scrollIntoViewIfNeeded(); await p.waitForFunction((n) => document.querySelectorAll('.day canvas').length === n, due.length);
  const grains = await p.$$eval('.day [role="img"]', (bs) => bs.map((b) => {
    const cv = b.querySelector('canvas'), z = cv.width / b.clientWidth, c = cv.getContext('2d'), lines = b.classList.contains('many') ? Math.round(b.clientHeight / ((b.clientWidth - 24) / 24 / 6.7)) : 1; let n = 0;
    for (let l = 0; l < lines; l++) {
      const d = c.getImageData(0, Math.floor(((l + 0.5) / lines) * b.clientHeight * z), cv.width, 1).data; let end = 0, up = false;
      for (let x = 0; x < cv.width; x++) { const v = d[x * 4 + 3]; if (up ? v < end - 20 : v > end + 20) { up = !up; if (up) n++; end = v; } else end = up ? Math.max(end, v) : Math.min(end, v); }
    }
    return n;
  }));
  const seen = grains.map((n, i) => [n, due[i]]).filter(([, d]) => d !== 288);
  R.ok(seen.length >= 4 && seen.every(([n, d]) => n === d), `5 · and as many grains are drawn (${seen.map(([n]) => n).join(', ')}; those of every 5 minutes touch each other)`, grains.join());
  await close(bare); await close(p);
}

/* ── §6 ─────────────────────────────────────────────────────────────────── */
R.group('§6 · look for yourself');
{
  const p = await open(without('/api/nodes'), { slow: '/api/feeds?src=codebase' }); await stand(p, GOOD.map((g, k) => ([5, 6].includes(k) ? 'none' : g)));
  const blank = await p.$$eval('.tb1 tbody tr', (rs) => rs.filter((r) => r.lastElementChild.textContent !== '—').map((r) => r.textContent));
  await p.$eval('.tb1', (t) => t.scrollIntoView());
  await p.waitForFunction(() => [...document.querySelectorAll('.tb1 tbody tr')].filter((r) => r.lastElementChild.textContent === '—').length === 1, null, { timeout: 10_000 }).catch(() => {});
  const rows = await p.$$eval('.tb1 tbody tr', (rs) => rs.map((r) => [...r.children].map((c) => c.textContent))), asked = [...new Set([...p.asked].map(short))].sort().join(' '), head = await p.locator('section:has(.tb1) .src').innerText();
  R.ok(rows.map((r) => r[0]).sort().join(' ') === asked, `6 · the table has the ${rows.length} addresses that the page asks, and no other`, `asked: ${asked}`);
  const took = Object.fromEntries(rows.map((r) => [r[0], r[4]]));
  R.ok(took['/api/nodes'] === '—' && Object.entries(took).every(([a, t]) => a === '/api/nodes' || /^[\d,]+ ms$/.test(t)), '6 · each with its time, and a dash for the one that failed', JSON.stringify(took));
  const ms = (a) => Number(took[a]?.replace(/\D/g, ''));
  R.ok(ms('/api/feeds?src=codebase') >= 600 && ms('/api/status') < 600, `6 · measured and not made up: an answer held back for 600 ms took ${ms('/api/feeds?src=codebase')}, another ${ms('/api/status')}`);
  R.ok(/^Measured in your browser, \d\d:\d\d UTC$/.test(head), `6 · "${head}"`);
  R.ok(!blank.length, '6 · they stand there as soon as the table can be seen, also of what was asked before, and nothing is written while nobody sees it', blank.join('\n     '));
  await close(p);
}

await browser.close();
process.exit(R.finish());
