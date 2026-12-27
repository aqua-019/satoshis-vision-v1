// verify-home-page.mjs — what the gates of Home share: the mockup's own reading of the feeds, as the site's server would send it,
// and a page opened on it. Not a gate.
//
// The reading is taken out of docs/v7-mockups/boot-home.html (16 Dec 2026, 16:09:36 UTC), so the page and the mockup can be put
// side by side at the same second. A test changes the world between two readings: it adds a payment or a block, or makes a feed
// fall silent.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, coldBootOff } from './verify-lib.mjs';

export const APP = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

export const MOCKUP = join(APP, '../docs/v7-mockups/boot-home.html');
const lines = readFileSync(MOCKUP, 'utf8').split('\n');
const constant = (name) => {
  const line = lines.find((l) => l.includes(`${name}=`) && l.includes('{'));
  return JSON.parse(line.slice(line.indexOf('{'), line.lastIndexOf('}') + 1));
};
export const SNAP = constant('SNAP'), X4 = constant('X4');
/** The second at which the reading was taken. */
export const AT = Math.floor(Date.parse(SNAP.at) / 1000);
export const FACTS = JSON.parse(readFileSync(join(APP, 'src/updates/snapshot/updates.json'), 'utf8'));

export const idOf = (short) => { const [a, b] = short.split('…'); return a.padEnd(64 - b.length, '0') + b; };
const blockOf = ([height, timestamp, weight, txs, reward, hash]) => ({ height, timestamp, block_weight: weight, tx_count: txs, reward, hash: idOf(hash), difficulty: SNAP.difficulty });
const paymentOf = ([short, size, rate]) => ({ txid: idOf(short), blob_size: size, weight: size, fee_rate: rate, fee: Math.round(size * rate), first_seen_here: null });

/** The feeds as they stand. `down` names what does not answer; `seen` counts what was asked. */
export const world = (over = {}) => ({
  blocks: SNAP.blocks.map(blockOf),
  payments: X4.ptx.map(paymentOf),
  whole: true,
  facts: FACTS,
  official: SNAP.getmonero.map(([title, link, day]) => ({ day, title, link })),
  posts: [],
  code: CODE,
  down: new Set(),
  asked: [],
  ...over,
});
export const CODE = {
  source: 'codebase', status: 'live', polledAt: SNAP.at,
  releases: {
    mainnet: [{ tag: 'v0.18.5.5', name: "v0.18.5.5 'Fluorine Fermi'", publishedAt: '2026-12-07T12:00:00Z', url: 'https://github.com/monero-project/monero/releases/tag/v0.18.5.5', prerelease: false, channel: 'mainnet' }],
    stressnet: [{ tag: 'v0.19.0.0-beta.3.1', name: 'v0.19.0.0-beta.3.1', publishedAt: '2026-10-26T12:00:00Z', url: 'https://github.com/seraphis-migration/monero/releases/tag/v0.19.0.0-beta.3.1', prerelease: true, channel: 'stressnet' }],
  },
  milestone: { number: 1, title: 'fcmp++ hf', openItems: 8, closedItems: 34, updatedAt: SNAP.at, dueOn: null, url: 'https://github.com/monero-project/monero/milestone/1' },
  merged: [{ number: 11735, title: 'fcmp_pp: fix use-after-free of thread inputs in outputs_to_leaves', mergedAt: '2026-12-12T12:00:00Z', url: 'https://github.com/monero-project/monero/pull/11735', author: 'someone' }],
};

/** What /api/nodes sends, by the server's own code, with the mockup's figures of the census. */
export async function census() {
  const handler = require('../api/nodes.js');
  const fixture = JSON.parse(readFileSync(join(APP, '../api/_fixtures/monerofail-health.json'), 'utf8'));
  const real = globalThis.fetch;
  let sent = null;
  const res = { setHeader() {}, status() { return res; }, json(d) { sent = d; }, end(d) { sent = d && JSON.parse(d); } };
  try {
    globalThis.fetch = async () => ({ ok: true, status: 200, headers: new Headers(), json: async () => fixture, text: async () => JSON.stringify(fixture) });
    await handler({ method: 'GET', url: '/api/nodes', query: {}, headers: {} }, res);
  } finally {
    globalThis.fetch = real;
  }
  const { seen, reachable, clear, tor, i2p } = SNAP.nodes;
  return { ...sent, counts: { ...sent.counts, seen, reachable }, split: { ...sent.split, clear, tor, i2p, total: seen } };
}
const CENSUS = await census();

/** The rule of api/xmr.js for the tier that a rate reaches. */
export const tierOf = (rate, tiers = SNAP.fees) => (rate < tiers[1] ? 0 : rate < tiers[2] ? 1 : rate < tiers[3] ? 2 : 3);
const poolOf = (w) => {
  const bytes = w.payments.reduce((s, t) => s + t.blob_size, 0);
  const by = [0, 1, 2, 3].map((i) => w.payments.filter((t) => tierOf(t.fee_rate) === i));
  return {
    pool_list: 'ok', recent_txs: w.payments.slice(0, 100), tx_count: w.payments.length, bytes_total: bytes, ...(w.whole ? {} : { pool_complete: false }),
    fee_histogram: by.map((ts) => ({ tx_count: ts.length, bytes: ts.reduce((s, t) => s + t.blob_size, 0) })),
  };
};

/** What the site's server answers to an address, or undefined if it is silent. */
export function answer(w, url) {
  const u = new URL(url), src = u.searchParams.get('src'), what = u.pathname === '/api/feeds' ? src : u.pathname;
  w.asked.push(what);
  if (w.down.has(what) || w.down.has('all')) return undefined;
  const tip = w.blocks[0];
  switch (what) {
    case '/api/xmr/tip': return { height: tip.height };
    case '/api/xmr/network': return {
      height: tip.height + 1, difficulty: SNAP.difficulty, hashrate_ghs: SNAP.difficulty / 120 / 1e9, target_seconds: 120, top_block_hash: tip.hash, major_version: 16,
      version: '0.18.5.5', fee_tiers: SNAP.fees, block_weight_limit: 600_000, block_weight_median: 300_000, synchronized: true, nettype: 'mainnet',
    };
    case '/api/xmr/blocks': return w.blocks;
    case '/api/xmr/fees': return { tiers: SNAP.fees };
    case '/api/xmr/mempool': return poolOf(w);
    case '/api/nodes': return { ...CENSUS, ...w.census };
    case '/api/status': return { v: 1, at: SNAP.at, probed: false, note: 'n', cascade: { primaryConfigured: false, referenceCount: X4.hosts.length, referenceHosts: X4.hosts, networks: { mainnet: 6 } }, endpoints: [] };
    case '/api/coingecko': return { monero: { usd: 321.45, usd_24h_change: 1.23 }, bitcoin: { usd: 97_000, usd_24h_change: -0.4 } };
    case 'upgrade': return { source: 'upgrade', status: 'live', facts: w.facts, file: null, github: null, news: { official: w.official, officialReadAt: SNAP.at, observer: [], observerReadAt: SNAP.at } };
    case 'codebase': return w.code;
    case 'x': return w.posts.length ? { source: 'x', status: 'live', polledAt: SNAP.at, accounts: w.accounts ?? [], items: w.posts } : { source: 'x', status: 'unavailable', polledAt: null, items: [] };
    default: return {};
  }
}
export const serve = (target, w, latency = 0) => target.route('**/api/**', async (route) => {
  if (latency) await new Promise((later) => setTimeout(later, latency));
  const body = answer(w, route.request().url());
  return body === undefined ? route.abort().catch(() => {}) : route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }).catch(() => {});
});

export const WIDTHS = [[1440, 900], [1760, 990], [390, 844]];

/**
 * Home, opened on a world. The clock of the page stands at the second of the reading, and the timers run. `boot: false` keeps the
 * boot away, as in the other gates. `every` shortens the two tiers of the feeds, so that a second reading comes in good time. `first` is
 * given the page before it goes anywhere, for what has to be in place by then. Who sets that up on another page and goes on from there cuts
 * off what that page has asked for, and now and then the network never counts as idle after that.
 */
export async function open(browser, w, { width = 1440, height = 900, boot = false, every = null, context = {}, init = null, first = null, path = '/', clock = true, wait = 'load' } = {}) {
  const c = await browser.newContext({ viewport: { width, height }, ...context });
  await serve(c, w);
  if (!boot) await coldBootOff(c);
  if (every) await c.addInitScript((every) => { window.__XMR_TIER_MS__ = every; }, every);
  if (init) await c.addInitScript(init.fn, init.arg);
  const page = await c.newPage();
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.problems.push(m.text()); });
  if (clock) await page.clock.setFixedTime(AT * 1000);
  await first?.(page);
  await page.goto(BASE + path, { waitUntil: wait });
  return page;
}
/**
 * The page waits five seconds for its boot to begin and then stands without one. A machine that is slower than the device it plays, or
 * has two pages to draw at once, uses them up, and the boot that is to be measured does not come. So the page counts from later on.
 */
export const patient = (ctx, more = 10_000) => ctx.addInitScript((more) => {
  let from;
  Object.defineProperty(window, '__xmriCbT0', { get: () => from, set: (at) => { from = at === undefined ? at : at + more; } });
}, more);
/** The figures have come. */
export const answered = (page) => page.waitForFunction(() => /\d/.test(document.querySelector('[data-hm="height"]')?.textContent ?? '') && /\d/.test(document.querySelector('[data-hm="pool"]')?.textContent ?? ''), null, { timeout: 15_000 });

/** A part of a gate, which can be asked for by its name: `node verify-coldboot.mjs ways,rest`. */
export const part = (name, title, run) => ({ name, title, run });
/** Runs parts that have nothing to do with each other, two at a time. What each of them says is printed in one piece. */
export async function inParts(R, parts, only = process.argv[2]?.split(','), lanes = 2) {
  const queue = parts.filter((p) => !only || only.includes(p.name));
  await Promise.all(Array.from({ length: lanes }, async () => {
    for (let p = queue.shift(); p; p = queue.shift()) {
      const said = [];
      try { await p.run((...what) => (said.push(what), !!what[0])); } catch (e) { said.push([false, 'the part ran to its end', String(e?.message ?? e).split('\n')[0]]); }
      R.group(`── ${p.title}`);
      for (const what of said) R.ok(...what);
    }
  }));
}
