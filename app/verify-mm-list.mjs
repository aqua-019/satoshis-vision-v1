/* verify-mm-list.mjs — browser gate for what MM-3 (XMRIRISH-20261222-32) added to the
   MoneroMempool page: the fee tiers, the pending table, find, the
   tracked lane, its marks in the field, and the grains that wait for their block.
   Run against a served build:  node scripts/serve-dist.mjs & npm run wait-preview && node verify-mm-list.mjs

   Sections:
     §1  the fee tiers — one card or four, each cost, three units, no price, the rate line
     §2  the pending table — every row in its own block's group, the model's figures, steps of 50
     §3  it holds still while it is read — pointer, focus, the button, the keys, and what grows above it
     §4  find — each entry gets its answer, and only what the brief names is sent
     §5  the lane — pending to unlocked, and nobody is told which one: one read of what its block weighs; an unknown id once, then once a block
     §6  privacy — no id in the address, the title, the history, storage or the console
     §7  the marks — lit in three faces, the slab ringed, five labels apart at three widths
     §8  the wait — no grain vanishes before the block; the mined ones fly from where they stand
     §9  every state in its own words at three widths; type, contrast, controls, focus
     §10 1,500 rows — opened by mouse and by keyboard, and what an answer costs then
     §11 hygiene over every load, and no animation frame of its own

   The world, its figures and the page helpers are verify-mm's (`verify-mm-page.mjs`).
   What a row, a lane row's id and find's `open` button open is `verify-mm-insp`'s
   (MM-4, XMRIRISH-20261222-36).
   All ids are made up, and so are the address and the word list of §4.

   WHAT THIS GATE CANNOT SEE: which words, seats and states the pure functions decide
   for inputs that no fixture here has (verify-mm-model does that); whether it looks
   right (done by rendering and looking); and the logs of the site's own server,
   which sees the id of a lookup in the address of that request. */

import {
  ORIGIN, H, SP, T0, id, hex, hashOf, blockOf, txIn, QROWS, tiersAt, mkQueue, world, fI, R, boot, LOGS, open, running, ready, sect,
  readField, pickFace, cellReady, says, settled, HEAVY, expectField, pixels, RGB, rec, tape,
  painted, rowsOf, tick, strokeOver, slabAt, flight, said, inTime, count, frames, setHidden, shut, browser, calm,
  same, text, told, reads, answers, again, at, row, laneSays, press, faults, weightsOf, alike, section, alone, moving, runAll,
} from './verify-mm-page.mjs';

await boot('verify-mm-list');

const readTable = (page) => page.evaluate(() => ({
  held: document.querySelector('.mm-tw')?.dataset.mmHeld, pill: document.querySelector('[data-mm-show]')?.textContent ?? null,
  range: document.querySelector('[data-mm-k="range"]')?.textContent ?? null,
  g: [...document.querySelectorAll('[data-mm-group]')].map((g) => ({
    head: g.querySelector('.mm-tg').textContent, rows: [...g.querySelectorAll('[data-mm-row]')].map((r) => parseInt(r.dataset.mmRow.slice(0, 8), 16)),
    more: g.querySelector('[data-mm-open]')?.textContent ?? null, fold: Boolean(g.querySelector('[data-mm-fold]')), rest: g.querySelector('.mm-tm span span')?.textContent ?? null,
  })),
}));
const rowsNow = async (page) => (await readTable(page)).g.flatMap((g) => g.rows);
const cells = (page, n) => page.$$eval(`${row(n)} [role="gridcell"]`, (es) => es.map((e) => e.textContent.trim()));
const lane = (page) => page.$$eval('[data-mm-tracked]', (es) => es.map((e) => `${e.dataset.mmTracked} ${e.querySelector('[data-mm-k="state"]').textContent}`));
/** Every pixel of the vessel's canvas. It comes as one string: a list of a million numbers keeps this process from answering the pages beside it for seconds. */
const canvas = async (page) => new Uint8Array(Buffer.from(await page.evaluate(() => {
  const c = document.querySelector('.mm-ves canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let s = '';
  for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode(...d.subarray(i, i + 8192));
  return btoa(s);
}), 'base64'));
/** Where an element stands in what is on show: whole, or not. */
const inView = (page, sel) => page.$eval(sel, (e) => { const r = e.getBoundingClientRect(), [from, to] = window.__clear(); return r.top >= from - 0.5 && r.bottom <= to + 0.5; });

/* ══ §1 · the fee tiers ═══════════════════════════════════════════════════ */
const SHAPES = [1530, 2220, 2910, 4970];
const TIER_RATES = [20_000, 80_000, 320_000, 4_000_000];
const xmr = (p) => `${(p / 1e12).toFixed(8)} XMR`;
const usd = (p) => `$${(p / 1e12 * 321.45).toFixed(4)}`;
const readTiers = (page) => page.evaluate(() => {
  const s = document.querySelector('[data-mm-tiers]');
  const k = (e, n) => e.querySelector(`[data-mm-k="${n}"]`)?.textContent.trim().replace(/\s+/g, ' ') ?? null;
  return { kind: s.dataset.mmTiers, over: s.querySelector('.mm-ov')?.textContent ?? null, rate: k(s, 'rate'), cost: k(s, 'cost'), note: s.querySelector('[data-mm-tiers-note]')?.textContent ?? null,
    cards: [...s.querySelectorAll('[data-mm-tier]')].map((e) => ({ t: e.textContent.trim().replace(/\s+/g, ' '), place: k(e, 'place'), rate: k(e, 'rate'), cost: k(e, 'cost'), bar: e.querySelector('.mm-share i') ? e.querySelector('.mm-share i').getBoundingClientRect().width / e.querySelector('.mm-share').getBoundingClientRect().width : null })) };
});
section('§1 · the fee tiers — one card or four',
  async () => {
    const w = world();
    const { ctx, page } = await open(w);
    await ready(page); await cellReady(page);
    const one = await readTiers(page);
    R.ok(one.kind === 'one' && one.over === `every tier · next block · #${fI(H + 1)}` && one.rate === '20,000 pcn/wt' && one.cost === `${xmr(20_000 * 2220)} · ${usd(20_000 * 2220)}` && one.cards.map((c) => c.t).join(' | ') === 'slow 20,000 | normal 80,000 | fast 320,000 | fastest 4,000,000' && one.note === 'Any rate from 20,000 pcn/wt up is in the next block.',
      `all four in block 1, with 415 KB pending of a 300 KB median: one card, "${one.over}"`, JSON.stringify(one));
    // positions null, 3, 1 and 1
    w.tiers = tiersAt(null, 3, 1, 1);
    await page.waitForFunction(() => document.querySelector('[data-mm-tiers]').dataset.mmTiers === 'four', null, { timeout: 4000 }).catch(() => {});
    const four = await readTiers(page);
    same([four.kind, four.cards.map((c) => c.place), four.note], ['four', ['past block +8', 'block +3 · ~6 min', 'next block', 'next block'], '160.0 KB of the pending weight is past the next block.'], 'positions null, 3, 1 and 1: four cards, cheapest first, each with its own words');
    const share = [40, 120, 174, 81].map((x) => x / 415);
    R.ok(four.cards.length === 4 && four.cards.every((c, i) => Math.abs(c.bar - share[i]) < 0.02), "each bar is its tier's share of the pending weight", JSON.stringify(four.cards.map((c) => c.bar)));
    // every cost, for the four transactions and in the three units
    const bad = [];
    let n = 0;
    for (const [i, wt] of SHAPES.entries()) {
      await page.selectOption('[data-mm-shape]', String(i));
      for (const unit of ['wt', 'xmr', 'usd']) {
        await press(page, `[data-mm-unit="${unit}"]`);
        const c = (await readTiers(page)).cards;
        TIER_RATES.forEach((r, k) => {
          n++;
          const rate = { wt: `${fI(r)} pcn/wt`, xmr: `${(r * 1000 / 1e12).toFixed(8)} XMR/1k wt`, usd: `${usd(r * wt)} your tx` }[unit];
          // in dollars the rate says them already
          if (c[k]?.rate !== rate || c[k]?.cost !== xmr(r * wt) + (unit === 'usd' ? '' : ` · ${usd(r * wt)}`)) bad.push(`${wt} ${unit} ${r}: ${c[k]?.rate} / ${c[k]?.cost}`);
        });
      }
    }
    R.ok(n === 48 && bad.length === 0, `cost = rate × weight for 1,530, 2,220, 2,910 and 4,970 wt, in all three units (${n} figures)`, bad.slice(0, 2).join(' · '));
    // the rate line: one dashed row where a transaction of that rate would join
    await page.evaluate(() => document.querySelector('.mm-tiers').scrollIntoView({ block: 'end' }));
    await settled(page);
    const f = await readField(page);
    const x = expectField(QROWS, f.w, f.h);
    const lines = [];
    const base = await canvas(page);
    for (const tier of ['slow', 'normal', 'fast']) {
      await page.hover(`[data-mm-tier="${tier}"]`);
      await page.waitForTimeout(60);
      const now = await canvas(page);
      const px = new Map();
      for (let i = 0; i < now.length; i += 4) if (now[i] !== base[i] || now[i + 1] !== base[i + 1] || now[i + 3] !== base[i + 3]) { const y = Math.floor(i / 4 / f.w); px.set(y, (px.get(y) ?? 0) + 1); }
      lines.push([...px].map(([y, n]) => [y, n / (f.w - 22)]));
    }
    await page.mouse.move(1, 1);
    await page.waitForTimeout(60);
    // before the first row that comes after it: nobody after `slow`, 201 after `normal`, 101 after `fast`
    const level = (seat) => Math.round(f.h - 8 - Math.floor(seat / x.cols) * x.pitch);
    const want = [4150, 3750, 2550].map(level);
    R.ok(lines.every((l, i) => l.length === 1 && l[0][0] === want[i] && l[0][1] > 0.3 && l[0][1] < 0.7) && String(await canvas(page)) === String(base), `pointing at a card draws one dashed line in the block, where a transaction of that rate would join (y ${want.join(', ')}), and it goes with the pointer`, JSON.stringify({ lines, want }));
    // the cards go while the pointer is on one, and come back when it has left
    const kind = async (k, ...at) => { w.tiers = tiersAt(...at); await page.waitForFunction((k) => document.querySelector('[data-mm-tiers]').dataset.mmTiers === k, k, { timeout: 4000 }).catch(() => {}); await page.waitForTimeout(60); return String(await canvas(page)) === String(base); };
    await page.hover('[data-mm-tier="normal"]');
    await page.waitForTimeout(60);
    const under = String(await canvas(page)) === String(base), gone = await kind('one', 1, 1, 1, 1);
    await page.mouse.move(1, 1);
    same([under, gone, await kind('four', null, 3, 1, 1)], [false, true, true], 'the four cards become one under the pointer, and it leaves: when they are back, no line is drawn');
    w.tiers = null;
    same([await told(page, '[data-mm-tiers-words]', 'the node gave no fee estimate'), (await readTiers(page)).cards.length], ['the node gave no fee estimate', 0], 'no estimate: the words, and no card');
    await ctx.close();
  },
  async () => {
    const w = world({ price: null, tiers: tiersAt(3, 1, 1, 1) });
    const { ctx, page } = await open(w);
    await ready(page);
    const a = await readTiers(page);
    await press(page, '[data-mm-unit="usd"]');
    const b = await readTiers(page);
    same([a.kind, a.cards.map((c) => c.cost), b.cards.map((c) => c.rate), await text(page, '[data-mm-price]')], ['four', TIER_RATES.map((r) => `${xmr(r * 2220)} · — USD`), Array(4).fill('— your tx'), null], 'without a price every dollar figure is an em-dash, and no price is named');
    await ctx.close();
  },
  async () => {
    const w = world();
    const { ctx, page } = await open(w, { init: () => { window.__XMR_TIER_MS__.market = 500; } });
    await ready(page);
    const live = await text(page, '[data-mm-price]');
    w.price = 'down';
    await again(page, '/api/coingecko');
    await at(page, 400);
    // the feed calls it stale after some failed reads, each of them twice as long after the last
    const old = await told(page, '[data-mm-price]', 'at $321.45 an XMR, CoinGecko · price 6 m old', 15_000);
    same([live, old], ['at $321.45 an XMR, CoinGecko', 'at $321.45 an XMR, CoinGecko · price 6 m old'], 'a price that is not renewed is given with its age');
    await ctx.close();
  },
  async () => {
    const w = world();
    const { ctx, page } = await open(w);
    await ready(page);
    const at = async (width, fn) => { await page.setViewportSize({ width, height: 900 }); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); return page.evaluate(fn); };
    const high = async () => {
      const out = [];
      for (const unit of ['wt', 'xmr', 'usd']) {
        await press(page, `[data-mm-unit="${unit}"]`);
        for (const width of [896, 905, 930, 950, 1000, 1136, 1440, 1920]) out.push(`${unit} ${width}: ${await at(width, () => Math.round(document.querySelector('.mm-tiers').getBoundingClientRect().height))}`);
      }
      await press(page, '[data-mm-unit="wt"]');
      return out;
    };
    const one = await high();
    w.tiers = tiersAt(null, 3, 1, 1);
    await page.waitForSelector('[data-mm-tiers="four"]', { timeout: 4000 });
    same(await high(), one, 'four cards in a row are as high as the one card, in all three units and from 896 to 1,920 px: the table under them stays where it is');
    await page.selectOption('[data-mm-shape]', '3');
    const torn = [];
    for (const width of [320, 390, 500, 560, 640, 728, 768, 800, 820, 840, 860, 880, 896, 930, 1000, 1136, 1440]) {
      const n = await at(width, () => [...document.querySelectorAll('.mm-four .mm-cost')].filter((e) => { const dot = e.querySelector('.mm-dot').getBoundingClientRect(); return dot.width > 0 && dot.left < e.getBoundingClientRect().left + 4; }).length);
      if (n) torn.push(`${width}: ${n}`);
    }
    R.ok(torn.length === 0, 'and at none of 17 widths does a cost go on, on a second line, with its dot', torn.join(' · '));
    await ctx.close();
  },
);

/* ══ §2 · the pending table ═══════════════════════════════════════════════ */
/** Number 2 pays more than number 3 and waits: the model found no room for it. Number 5 is what a node can leave out. */
const SKIP = [
  { n: 1, block: 1, w: 40_000, rate: 900_000, tier: 'fastest', seen: -300 }, { n: 2, block: 2, w: 90_000, rate: 800_000, tier: 'fast', seen: -200, io: [1, 11] },
  { n: 3, block: 1, w: 45_000, rate: 700_000, tier: 'fast', seen: -20 }, { n: 4, block: 2, w: 3_000, rate: 5_000, tier: 'slow', seen: -7000 },
  { n: 5, block: null, w: 2_000, rate: 1, tier: 'slow', seen: null, wire: { fee: null, fee_rate: null, fee_tier: null, inputs: null, outputs: null } },
];
section('§2 · the pending table — its groups, its figures, its steps',
  async () => {
    const w = world({ rows: SKIP });
    const { ctx, page } = await open(w);
    await ready(page);
    const t = await readTable(page);
    same(t.g.map((g) => [g.head, g.rows]), [['block +1 · 2 tx · 85.0 KB · next', [1, 3]], ['block +2 · 2 tx · 93.0 KB · ~4 min', [2, 4]], ['past block +8 · 1 tx · 2.0 KB', [5]]], 'every row is in the group of its own block, in seat order: the one the model skipped is in block +2');
    same([await cells(page, 2), await cells(page, 5)], [['0000000200 … 000002', '90,000', '0.07200000', '800,000', 'fast', '1/11', '3 m', 'track'], ['0000000500 … 000005', '2,000', '—', '—', '—', '—/—', '—', 'track']], 'a row gives id, weight, fee, rate, tier, in/out and when it came; what is missing is an em-dash');
    const bar = await page.$$eval('[data-mm-row] .mm-c-rate', (es) => es.map((e) => Number(e.style.getPropertyValue('--w'))));
    const log = (r) => Math.log(r / 10_000) / Math.log(500);
    R.ok([900_000, 700_000, 800_000].every((r, i) => Math.abs(bar[i] - log(r)) < 0.002) && bar[3] === 0 && bar[4] === 0, 'the rate has its bar, on a log scale', bar.join());
    const heads = (p) => p.$$eval('.mm-th [role="columnheader"]', (es) => es.map((e) => e.textContent.trim()).join(' '));
    const node = await heads(page), site = await open(world({ rows: SKIP, answer: { receive_time_source: 'first_seen' } }));
    await ready(site.page);
    same([node, await heads(site.page), await text(page, '.mm-table [data-mm-k="fees"]'), t.range], ['id weight fee XMR pcn/wt tier in/out received track', 'id weight fee XMR pcn/wt tier in/out seen here track', null, '5 of 5 shown · by fee'], "the last column is `received` for the node's times and `seen here` for this site's; one fee is missing, so no sum is given");
    await site.ctx.close();
    // the server's answers go over to its own clock, which has seen them all only just now
    w.rows = SKIP.map((r) => ({ ...r, seen: r.seen === null ? null : -5 }));
    w.answer = { receive_time_source: 'first_seen' };
    await answers(page, w, 1);
    same([await heads(page), ...await Promise.all([1, 2, 3, 4, 5].map(async (n) => (await cells(page, n))[6]))], [node, '5 m', '3 m', '20 s', '1 h', '—'], 'when the answers change over to the other clock, the column stays with the first: the two are never mixed');
    const links = await page.$eval('.mm-table', (e) => ({ a: e.querySelectorAll('a').length, cursor: getComputedStyle(e.querySelector('[data-mm-row]')).cursor }));
    R.ok(links.a === 0 && links.cursor === 'pointer', `a row is no link, and its cursor says that a click opens it (${links.cursor})`);
    await ctx.close();
  },
  async () => {
    const w = world({ rows: [...rowsOf(130, 1, 1, 2000, 900_000, 'fast'), ...rowsOf(20, 2, 1001, 2000, 400_000, 'normal'), ...rowsOf(20, 3, 2001, 2000, 300_000, 'normal'), ...rowsOf(20, null, 3001, 2000, 90_000, 'slow')] });
    const { ctx, page } = await open(w);
    await ready(page);
    const t = await readTable(page);
    same([t.g.map((g) => [g.rows.length, g.more]), t.range], [[[10, '+ 120 more in block +1'], [5, '+ 15 more in block +2'], [3, '+ 17 more in block +3'], [2, '+ 18 more past block +8']], '20 of 190 shown · by fee'], 'a group shows 10, 5, 3, then 2 rows, and says how many more it holds');
    const first = async () => { const g = (await readTable(page)).g[0]; return [g.rows.length, g.more, g.fold, g.rows.every((n, i) => n === i + 1)]; };
    const steps = [];
    for (let i = 0; i < 3; i++) { await page.click('[data-mm-open="1"]'); steps.push(await first()); }
    same(steps, [[60, '+ 70 more in block +1', true, true], [110, '+ 20 more in block +1', true, true], [130, null, true, true]], 'the button shows 50 more at a time');
    await page.click(`${row(125)} [data-mm-act]`);
    await page.click('[data-mm-fold="1"]');
    const g = (await readTable(page)).g[0];
    same([g.rows.length, g.rows[10], g.more, g.fold, (await cells(page, 125)).at(-1)], [11, 125, '+ 119 more in block +1', false, 'stop'], 'and one folds it again; the tracked row stays on show');
    same(await text(page, '[data-mm-k="sentence"]'), `190 transactions are pending and pay ${(w.rows.reduce((s, r) => s + r.rate * r.w, 0) / 1e12).toFixed(4)} XMR in fees; 130 of them fit the next block; tracked 1 is 125th in line.`, 'the sentence under it says the same in words, with the seat of the tracked one');
    // a cut list: the figures of a group are the model's
    const q = mkQueue(w);
    w.answer = { truncated: true, txs_total: 4200, blocks: q.blocks.map((b, i) => (i === 1 ? { ...b, tx_count: 900, weight: 299_000 } : b)), beyond: { tx_count: 3150, weight: 8_000_000 } };
    await page.waitForFunction(() => /900 tx/.test(document.querySelector('[data-mm-group="2"]')?.textContent ?? ''), null, { timeout: 4000 }).catch(() => {});
    await page.mouse.move(1, 1);
    await answers(page, w, 1);
    const c = await readTable(page);
    same([c.g[1].head, c.g[1].rows.length, c.g[1].rest, await text(page, '.mm-table [data-mm-note]'), c.range, await text(page, '.mm-table [data-mm-k="fees"]')], ['block +2 · 900 tx · 299.0 KB · ~4 min', 5, '880 not listed', 'first 190 of 4,200 listed', '21 of 4,200 shown · by fee', null], "on a cut list the group's figures are the model's, what is not listed is counted, and no sum of fees is given");
    w.answer = undefined;
    w.queue = 'nomodel';
    await page.waitForFunction(() => /no model/.test(document.querySelector('[data-mm-group="all"]')?.textContent ?? ''), null, { timeout: 4000 }).catch(() => {});
    const m = await readTable(page);
    same([m.g.map((g) => g.head), await text(page, '[data-mm-tiers-words]')], [['by fee · no model'], 'no model · the node reported no block weight limit'], 'without a model there is one group, `by fee · no model`');
    await ctx.close();
  },
);

/* ══ §3 · it holds still ══════════════════════════════════════════════════ */
/** The focus on the last stop before the table, whichever cell that is in. */
const toTable = (page) => page.evaluate(() => { const t = document.querySelector('.mm-table'); [...document.querySelectorAll('[data-mm-root] :is(button, select, input, summary, [tabindex])')].filter((e) => e.compareDocumentPosition(t) & 4 && e.tabIndex === 0 && !e.disabled && e.getClientRects().length).at(-1).focus(); });
section('§3 · the table holds still while it is read', async () => {
  const w = world();
  const { ctx, page, log } = await open(w);
  log.lookups = true; // the row that `t` tracks leaves the pool below, and is then asked about
  await ready(page); await cellReady(page);
  const spots = () => page.$$eval('[data-mm-row]', (es) => es.map((e) => `${parseInt(e.dataset.mmRow.slice(0, 8), 16)}@${e.getBoundingClientRect().top.toFixed(1)}`).join());
  const field = (n) => page.waitForFunction((n) => document.querySelector('[data-mm-f="foot"]').textContent.includes(` ${n} pending`), n, { timeout: 5000 }).catch(() => {});
  const NEW = [...rowsOf(3, 1, 301, 20_000, 950_000, 'fastest'), ...QROWS.filter((r) => ![5, 102].includes(r.n))];
  const LATER = NEW.map((r) => r.n).filter((n) => n < 7 || n > 300).concat(101, 103, 104, 201, 202);
  await page.hover(row(3));
  await page.waitForTimeout(150);
  await page.evaluate(() => { window.__said = []; const e = document.querySelector('[data-mm-changed][role="status"]'); new MutationObserver(() => { if (e.textContent) window.__said.push(e.textContent); }).observe(e, { subtree: true, childList: true, characterData: true }); });
  const before = await spots();
  w.rows = NEW;
  await field(13);
  await answers(page, w, 2);
  const under = await spots(), a = await readTable(page);
  R.ok(under === before && a.held === '1' && a.pill === '▲ 3 new · 2 gone · show', `the pointer is in it: after ${2} new answers no row has moved, and a button says "${a.pill}"`, `${before} / ${under}`);
  await page.mouse.move(1, 1);
  await page.waitForTimeout(150);
  const b = await readTable(page);
  same([b.g.flatMap((g) => g.rows), b.pill, b.held], [LATER, null, '0'], 'the pointer leaves: it is up to date');
  same([await page.evaluate(() => window.__said), await text(page, '[data-mm-changed]')], [['The list has changed. The button before it shows the new one.'], ''], 'that the list has changed was said out loud once, and not again with each answer');

  // by keyboard: from the control before it into the table, along its rows, and back out
  await toTable(page);
  await page.keyboard.press('Tab');
  const here = () => page.evaluate(() => { const e = document.activeElement; return e.dataset.mmRow ? parseInt(e.dataset.mmRow.slice(0, 8), 16) : e.dataset.mmOpen ? 'more' : 'mmShow' in e.dataset ? 'show' : e.closest('.mm-tw') ? 'inside' : 'outside'; });
  const walk = [await here()];
  for (const k of ['ArrowDown', 'ArrowDown', 'ArrowUp', 'End', 'Home']) { await page.keyboard.press(k); walk.push(await here()); }
  same(walk, [301, 302, 303, 302, 202, 301], 'Tab stops at one row; the arrow keys, Home and End go along them');
  await page.keyboard.press('ArrowDown');
  const still = await spots();
  w.rows = QROWS;
  await field(12);
  await answers(page, w, 2);
  const c = await readTable(page);
  R.ok(await spots() === still && c.pill === '▲ 2 new · 3 gone · show' && await here() === 302, `the focus is in it: no row has moved, "${c.pill}"`, `${still} / ${await spots()}`);
  await page.keyboard.press('t');
  await page.keyboard.press('t');
  same([await page.$$eval('[data-mm-tracked]', (es) => es.length), (await cells(page, 302))[0], await here()], [1, 'tracked 1 0000012e00 … 00012e', 302], '`t` tracks the row in focus, and pressed again it does not let go of it');
  await page.keyboard.press('Shift+Tab');
  const pill = await here();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(120);
  const d = await readTable(page);
  R.ok(pill === 'show' && d.g.flatMap((g) => g.rows).join() === QROWS.map((r) => r.n).join() && d.pill === null && typeof await here() === 'number', 'the button, by keyboard, brings it up to date, and the focus stays in the table', `${pill} ${await here()} ${JSON.stringify(d)}`);
  w.rows = NEW;
  await field(13);
  await answers(page, w, 1);
  const e = (await readTable(page)).pill;
  await page.focus('.mm-in input');
  await page.waitForTimeout(150);
  R.ok(e !== null && (await rowsNow(page)).join() === LATER.join(), 'the focus leaves: it is up to date', `${e} ${await rowsNow(page)}`);

  // drawn when an answer comes, not every second
  await page.evaluate(() => { window.__mut = 0; new MutationObserver((l) => { window.__mut += l.length; }).observe(document.querySelector('.mm-tw'), { subtree: true, childList: true, characterData: true, attributes: true }); });
  w.queue = 'silent';
  await again(page);
  await page.waitForTimeout(700);
  const n0 = await page.evaluate(() => window.__mut);
  const old = (await cells(page, 1))[6];
  await at(page, 20);
  await page.waitForTimeout(1300);
  await at(page, 25);
  await page.waitForTimeout(1300);
  R.ok(await page.evaluate(() => window.__mut) === n0 && (await cells(page, 1))[6] === old, `no answer comes and the clock goes on by 25 s: nothing in the table is redrawn (${old})`);

  await ctx.close();
});
section(null, async () => {
  // tall enough to show the row and the field at once: out of view, the field goes back to the newest answer
  const { ctx, page } = await open(world(), { height: 2600 });
  await ready(page); await cellReady(page); await settled(page);
  const f = await readField(page);
  const x = expectField(QROWS, f.w, f.h);
  const t = x.txs.find((q) => q.r.n === 3);
  const p0 = await canvas(page);
  await page.hover(row(3));
  await page.waitForTimeout(80);
  const p1 = await canvas(page);
  await page.mouse.move(1, 1);
  await page.waitForTimeout(80);
  const near = new Set();
  for (let i = 0; i < t.n; i++) { const [sx, sy] = x.seat(t.start + i); for (let y = Math.floor(sy - x.pitch / 2 - 1); y <= sy + x.pitch / 2 + 1; y++) for (let q = Math.floor(sx - x.pitch / 2 - 1); q <= sx + x.pitch / 2 + 1; q++) near.add(y * f.w + q); }
  let on = 0, off = 0;
  for (let i = 0; i < p0.length; i += 4) if (p0[i] !== p1[i] || p0[i + 1] !== p1[i + 1] || p0[i + 2] !== p1[i + 2]) { if (near.has(i / 4)) on++; else off++; }
  R.ok(on > t.n * 4 && off === 0 && String(await canvas(page)) === String(p0), `pointing at a row lights its ${t.n} grains in the field and nothing else`, `${on} px on, ${off} off`);
  await ctx.close();
});
section(null, ...[[1440, 900], [1000, 900], [800, 900], [390, 844]].map(([width, height]) => async () => {
  // what stands above the table grows and shrinks while a row is read: three rows are tracked, and some of it back. One fee card becomes four, which moves nothing
  const touch = width < 700, sel = row(2);
  const w = world({ rows: rowsOf(40, 1, 1, 7000, 900_000, 'fast') });
  const { ctx, page } = await open(w, { width, height, touch });
  await ready(page); await cellReady(page);
  /** Scrolls the page, and nothing around it, until `s` is `y` px from the top of the window. */
  const to = (s, y) => page.$eval(s, (e, y) => { const by = e.getBoundingClientRect().top - y; document.querySelector('.mm').scrollBy(0, by); scrollBy(0, by); }, y);
  /** Where it is in the window, and how far the page is scrolled. */
  const where = async (s) => { await page.waitForTimeout(150); return page.$eval(s, (e) => [e.getBoundingClientRect().top, document.querySelector('.mm').scrollTop + scrollY]); };
  const cards = async (kind) => { w.tiers = kind === 'four' ? tiersAt(null, 3, 1, 1) : tiersAt(1, 1, 1, 1); await page.waitForSelector(`[data-mm-tiers="${kind}"]`, { timeout: 4000 }); };
  const act = (n) => page[touch ? 'tap' : 'click'](`${row(n)} [data-mm-act]`);
  /** All three tracked, or none of them, without the pointer or the focus. */
  const track = (on) => page.$$eval([4, 5, 6].map((n) => `${row(n)} [data-mm-act]`).join(), (es, on) => { for (const e of es) if ((e.textContent.trim() === 'stop') !== on) e.click(); }, on);
  const rows = (await rowsNow(page)).join(), off = [], pushed = [];
  /** Does it, and notes how far the row has moved in the window, and how far on the page. */
  const step = async (from, fn) => { await fn(); const [top, y] = await where(sel); off.push(top - from[0]); pushed.push(Math.abs(top + y - from[0] - from[1])); };
  await to(sel, height / 2);
  /** Near the head of the table, so that the pointer is soon out of it once it moves. */
  const point = async () => { await page[touch ? 'tap' : 'hover'](`${sel} .mm-c-id`); if (touch) await shut(page, true); };   // a tap opens it as well
  await point();
  const a = await where(sel);
  for (const n of [4, 5, 6]) await step(a, () => act(n));
  await point();
  w.rows = w.rows.filter((r) => r.n !== 8 && r.n !== 9);
  await step(a, () => cards('four'));
  // at the end of the page, where a page that gets shorter goes back by itself. The door and the foot stand there, and in one column the nodes: the window is made so high that the row is in it then
  const under = await page.$eval(sel, (e) => { const mm = document.querySelector('.mm'), s = getComputedStyle(mm).overflowY === 'visible' ? document.scrollingElement : mm; return s.scrollHeight - mm.scrollTop - scrollY - e.getBoundingClientRect().top + (s === mm ? mm.getBoundingClientRect().top : 0); });
  await page.setViewportSize({ width, height: Math.ceil(under) + 500 });
  await page.evaluate(() => { document.querySelector('.mm').scrollTop = 1e6; scrollTo(0, 1e6); });
  const b = await where(sel);
  await step(b, () => act(6));
  await point();
  await step(b, () => cards('one'));
  await step(b, () => cards('four'));
  const t = await readTable(page), by = Math.max(...pushed);
  R.ok(by > 30 && off.every((d) => Math.abs(d) < 1.5), `${width} px: what stands above the table changes its height by up to ${by.toFixed(0)} px while a row is read, and the row stays under the ${touch ? 'finger' : 'pointer'}`, `moved ${off.map((d) => d.toFixed(1)).join(', ')} · pushed ${pushed.map((d) => d.toFixed(0)).join(', ')}`);
  R.ok(t.held === '1' && t.g.flatMap((g) => g.rows).join() === rows && t.pill === '2 gone · show', `${width} px: and the table has kept its rows all the while`, `${t.held} ${t.pill} ${t.g.flatMap((g) => g.rows).join()}`);
  await page.setViewportSize({ width, height });
  if (touch) {
    // the tap has left the focus in the table; the reader has gone up
    await to('.mm-tw', height * 0.7);
    const c = await where('.mm-tw');
    await track(false);
    const d = await where('.mm-tw');
    R.ok(c[0] - d[0] > 100 && c[1] === d[1], `${width} px: tapped, and then scrolled up: the lane gets shorter, and the page does not scroll by itself`, `${c} / ${d}`);
  }
  if (width === 800) {
    // by keyboard, with the pointer elsewhere: a row that is in view stays, and one that is not says nothing
    await page.mouse.move(1, 1);
    await toTable(page);
    await page.keyboard.press('Tab');
    const on = () => page.evaluate(() => document.activeElement.dataset.mmRow ?? null), was = await on();
    await page.hover(`${row(6)} .mm-c-id`);
    await page.mouse.move(1, 1);
    R.ok(was !== null && await on() === was, `${width} px: a row was clicked before, then the keys came in, and then the pointer passes over the table: the focus stays on its row`);
    await track(true);
    await to('.mm-tw', height * 0.7);
    const c = await where('.mm-tw');
    await track(false);
    const d = await where('.mm-tw');
    await to('.mm-tiers', 10_000);
    const e = await where('.mm-tw');
    await track(true);
    const f = await where('.mm-tw');
    R.ok(Math.abs(c[0] - d[0]) < 1.5 && c[1] - d[1] > 100 && e[1] === 0 && f[1] === 0 && f[0] - e[0] > 100 && (await readTable(page)).held === '1', `${width} px: the keys are on a row in view: it stays as well; and with the row out of view the page does not scroll by itself`, `${c} / ${d} / ${e} / ${f}`);
  }
  await ctx.close();
}));

/* ══ §4 · find ════════════════════════════════════════════════════════════ */
const BOX = '.mm-in input';
/** Presses find with `entry` in the box: what it says, once it says `words`, and what was asked for it. */
const find = async (page, w, entry, words) => {
  const n = w.asked.length;
  await page.fill(BOX, entry);
  await page.press(BOX, 'Enter');
  const got = await told(page, '[data-mm-said][role="status"]', words);
  return { got, sent: w.asked.slice(n) };
};
/** The start of an id leads to its row. A whole one opens, and is tracked by itself. */
const start = (x) => x.slice(0, 40);
/** What is open, by its heading; what stands beside find's answer; and what has the focus. */
const opened = (page) => page.evaluate(() => { const h = document.querySelector('[data-mm-close]') && document.querySelector('[data-mm-heading]'), at = document.activeElement; return [h ? h.textContent.replace(/\s+/g, ' ').trim() : 'shut', (document.querySelector('.mm-ans .mm-n') ?? document.querySelector('[data-mm-find-track]'))?.textContent ?? '', at.matches('[data-mm-heading]') ? 'its heading' : at.tagName]; });
/** The blocks of the ribbon that have the word over them, what it says, and whether the block stands in the ribbon's view. */
const holding = (page) => page.$$eval('.mm-rib [data-mm-held]', (es) => es.map((e) => { const s = e.parentElement, r = s.getBoundingClientRect(), b = s.parentElement.getBoundingClientRect(); return `${s.dataset.kind === 'mined' ? s.dataset.key : s.dataset.kind} ${e.textContent} ${r.left >= b.left - 0.5 && r.right <= b.right + 0.5}`; }));
const scrolled = (page) => page.evaluate(() => [scrollY, document.querySelector('.mm').scrollTop, document.getElementById('main')?.scrollTop].join());
const focused = (page) => page.evaluate(() => document.activeElement?.dataset.mmRow ?? document.activeElement?.tagName);
const ringed = (page) => page.$$eval('.mm-it[data-found]', (es) => es.map((e) => Number(e.dataset.key)));
const ADDRESS = `4${'Zz'.repeat(47)}`, PHRASE = Array(12).fill('word').join(' ');
const FAILED = 'the read failed, so this says nothing about whether it exists. try again in 15 s';
const [ON_CHAIN, NOWHERE, SICK_TX, IN_POOL] = [777, 778, 779, 780].map(id);
const [OLD_BLOCK, SICK_BLOCK] = [hex('d'), hex('c')];
const POOL_TX = (txid) => ({ txid, in_pool: true, confirmed: false, block_height: null, is_coinbase: false, receive_time: T0 - 7200, blob_size: 1_500, fee: 30_000_000, input_count: 1, output_count: 2 });
const KNOWN = { [`tx/${ON_CHAIN}`]: txIn(ON_CHAIN, H - 100), [`tx/${SICK_TX}`]: 500, [`tx/${IN_POOL}`]: POOL_TX(IN_POOL), [`block/${OLD_BLOCK}`]: { ...blockOf(H - 500), hash: OLD_BLOCK }, [`block/${SICK_BLOCK}`]: 500, 'block/3600000': 500, 'block/3600001': 404 };
const NONE = 'no transaction or block with this id at the node';
/** [entry, the answer, what is asked, the slab ringed, the row in focus]. */
const ENTRIES = [
  [fI(H - 3), `block ${fI(H - 3)} · 4 confirmations · 6 tx · 11.4 KB · 6 m ago`, [], H - 3],
  [`#${H}`, `block ${fI(H)} · 1 confirmation · 3 tx · 9.0 KB · 41 s ago`, [], H],
  [String(H - 23), `block ${fI(H - 23)} · 24 confirmations · 5 tx · 27.4 KB · 47 m ago`, [`block/${H - 23}`]],
  [String(H + 1), `not mined yet · the tip is ${fI(H)} · block +1`, []],
  [String(H + 8), `not mined yet · the tip is ${fI(H)} · block +8`, []],
  [String(H + 9), `not mined yet · the tip is ${fI(H)}`, []],
  [start(id(201)), 'pending · seat 11 · past block +8 · 30,000 pcn/wt · 20,000 wt', [], null, id(201)],
  [id(101).slice(0, 8).toUpperCase(), 'pending · seat 7 · block +2 · 200,000 pcn/wt · 30,000 wt', [], null, id(101)],
  [hashOf(H - 5), `block ${fI(H - 5)} · 6 confirmations · 8 tx · 13.0 KB · 10 m ago`, [], H - 5],
  [hashOf(H - 4).slice(0, 16), `block ${fI(H - 4)} · 5 confirmations · 7 tx · 12.2 KB · 8 m ago`, [], H - 4],
  ['0000', '12 start with 0000', []],
  ['b10c', '12 start with b10c', []],
  ['abcdef', 'nothing listed here starts with abcdef', []],
  [ON_CHAIN, `mined in ${fI(H - 100)} · 101 confirmations · 2 in · 2 out · 2,348 B · 20,000 pcn/B`, [`tx/${ON_CHAIN}`, `decoys/${ON_CHAIN}`]],
  [IN_POOL, "in the node's pool, but not in the list here · 1 in · 2 out · 1,500 B · 20,000 pcn/B", [`tx/${IN_POOL}`, `decoys/${IN_POOL}`]],
  [OLD_BLOCK, `block ${fI(H - 500)} · 501 confirmations · 5 tx · 409.0 KB · 17 h ago`, [`tx/${OLD_BLOCK}`, `block/${OLD_BLOCK}`]],
  [NOWHERE, NONE, [`tx/${NOWHERE}`, `block/${NOWHERE}`]],
  [SICK_TX, FAILED, [`tx/${SICK_TX}`]],
  [SICK_BLOCK, FAILED, [`tx/${SICK_BLOCK}`, `block/${SICK_BLOCK}`]],
  ['3600000', FAILED, ['block/3600000']],
  ['3600001', 'the node gave no block for this height', ['block/3600001']],
  [ADDRESS, 'addresses never appear on the chain, so there is nothing to look up', []],
  ['hello', 'a height, a block hash or a transaction id', []],
  [PHRASE.replaceAll(' ', '-'), 'this looks like a seed phrase. it was not sent. do not paste it anywhere', []],
  [PHRASE, 'this looks like a seed phrase. it was not sent. do not paste it anywhere', []],
];
const answerTo = (entry) => ENTRIES.find((e) => e[0] === entry)[1];
section('§4 · find — each entry gets its answer, and only what the brief names is sent',
  async () => {
    const w = world({ known: KNOWN });
    const { ctx, page, log } = await open(w);
    const bodies = [];
    page.on('request', (r) => bodies.push(`${r.method()} ${r.url()} ${r.postData() ?? ''}`));
    await ready(page);
    const bad = [];
    for (const [entry, words, sent, ring = null, focus = null] of ENTRIES) {
      const asked = w.asked.length, { got } = await find(page, w, entry, words);
      // the ages in the rings of what opens are asked for a moment later
      for (let i = 0; i < 40 && w.asked.length < asked + sent.length; i++) await page.waitForTimeout(25);
      const did = w.asked.slice(asked);
      if (focus) await page.waitForFunction((r) => document.activeElement?.dataset.mmRow === r, focus, { timeout: 2000 }).catch(() => {});
      const on = await ringed(page), at = await focused(page);
      if (words.includes('seed')) {
        await page.press(BOX, 'Enter');
        await page.waitForTimeout(60);
        const after = [await page.inputValue(BOX), await text(page, '[data-mm-said]')];
        if (after.join('|') !== `|${words}`) bad.push(`${entry.slice(0, 20)}, Enter again: ${after}`);
      }
      if (got !== words || did.join() !== sent.join() || on.join() !== String(ring ?? '') || (focus && (at !== focus || !(await inView(page, `[data-mm-row="${focus}"]`))))) bad.push(`${entry.slice(0, 20)}: ${got} · asked ${did.map((d) => d.slice(0, 20))} · ring ${on} · focus ${at?.slice(0, 10)}`);
    }
    R.ok(bad.length === 0, `${ENTRIES.length} entries: each has its answer in the status line, asks for exactly what it may, rings its slab, a row that is found has the focus and is in view, and a word list is out of the box at once, with a notice that a second Enter leaves standing`, bad.slice(0, 3).join(' | '));
    // twice within 15 s: the first answer, and nothing sent
    const again = await find(page, w, ON_CHAIN, answerTo(ON_CHAIN));
    await at(page, 14);
    const still = await find(page, w, ON_CHAIN, answerTo(ON_CHAIN));
    await at(page, 16);
    const later = await find(page, w, ON_CHAIN, answerTo(ON_CHAIN));
    same([again.got, again.sent, still.got, still.sent, later.sent], [answerTo(ON_CHAIN), [], answerTo(ON_CHAIN), [], [`tx/${ON_CHAIN}`]], 'the same id at once and after 14 s is answered without a second request; after 16 s it is asked for again');
    await at(page, 80);
    same(await told(page, '.mm-ans .mm-dim', 'answered 1 m ago'), 'answered 1 m ago', 'an answer that has stood for a minute says how old it is');
    // an answer that comes after the box has changed
    w.blockDelay = 600;
    await page.fill(BOX, id(790));
    await page.press(BOX, 'Enter');
    const asking = await told(page, '[data-mm-said]', 'asking the node');
    await page.fill(BOX, id(791).slice(0, 50));
    await page.waitForTimeout(1500);
    same([asking, await text(page, '[data-mm-said]'), w.asked.at(-1)], ['asking the node', '', `tx/${id(790)}`], 'an answer to an older entry is dropped, and it asks for nothing more');
    const leaks = [ADDRESS, 'word', 'hello', 'abcdef', id(791).slice(0, 50)].filter((x) => bodies.some((b) => b.includes(x)));
    R.ok(leaks.length === 0 && bodies.length > 20 && bodies.every((b) => /^GET \S+ $/.test(b)), `of ${bodies.length} requests none holds the start of an id, the address or the words, and none has a body`, leaks.concat(bodies.filter((b) => !/^GET \S+ $/.test(b))).slice(0, 2).join(' '));
    log.lookups = true;
    await ctx.close();
  },
  async () => {
    const w = world({ known: KNOWN });
    const { ctx, page, log } = await open(w);
    await ready(page);
    await page.keyboard.press('/');
    const slash = [await focused(page), await page.inputValue(BOX)];
    const warn = await page.$eval(BOX, (e) => { const d = document.getElementById(e.getAttribute('aria-describedby')), r = d.getBoundingClientRect(); return [d.textContent, r.height > 10 && r.width > 100 && r.top > 0 && r.bottom < innerHeight && getComputedStyle(d).visibility === 'visible']; });
    same([slash, warn], [['INPUT', ''], ['Ids and heights only. Never paste a key or a seed.', true]], '`/` puts the cursor in the box, and the warning stands beside it');
    const gauge = () => page.$eval('[data-mm-gauge]', (e) => [e.textContent, e.dataset.full]).catch(() => null);
    await page.keyboard.type(id(776).slice(0, 41));
    const g41 = await gauge();
    await page.keyboard.type(id(776).slice(41));
    const g64 = await gauge();
    await page.waitForTimeout(700);
    same([g41, g64, w.asked], [['41 / 64', '0'], ['64 / 64', '1'], []], 'an id typed to its last character shows `41 / 64`, then `64 / 64`, and nothing is sent');
    await page.fill(BOX, '');
    const LINES = PHRASE.replaceAll(' ', '\n'), drag = await ctx.newCDPSession(page);
    const over = await page.$eval(BOX, (e) => { const r = e.getBoundingClientRect(); return { x: r.left + 20, y: r.top + r.height / 2 }; });
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
    const by = {
      pasted: async () => { await page.evaluate((t) => navigator.clipboard.writeText(t), LINES); await page.focus(BOX); await page.keyboard.press('Control+V'); },
      dropped: async () => { for (const type of ['dragEnter', 'dragOver', 'drop']) await drag.send('Input.dispatchDragEvent', { type, ...over, data: { items: [{ mimeType: 'text/plain', data: LINES }], dragOperationsMask: 1 } }); },
    };
    const lines = [];
    for (const put of Object.values(by)) {
      await put();
      await page.waitForTimeout(300);
      const held = await page.inputValue(BOX);
      await page.press(BOX, 'Enter');
      lines.push([held, await told(page, '[data-mm-said]', answerTo(PHRASE)), await page.inputValue(BOX)]);
    }
    same([lines, w.asked], [Array(2).fill([PHRASE, answerTo(PHRASE), '']), []], 'twelve words on twelve lines, pasted or dragged in, are still twelve words: the notice, an empty box, and nothing is sent');
    await page.focus('[data-mm-shape]');
    await page.keyboard.press('/');
    const kept = await page.evaluate(() => 'mmShape' in document.activeElement.dataset);
    await page.fill(BOX, '37');
    await page.keyboard.press('/');
    same([kept, await page.inputValue(BOX)], [true, '37/'], '`/` is left alone while something else is being typed in');
    // the answer about a transaction can be tracked, and says so when it is
    await find(page, w, ON_CHAIN, answerTo(ON_CHAIN));
    const button = await text(page, '[data-mm-find-track]');
    await page.focus('[data-mm-find-track]');
    await page.keyboard.press('Enter');
    same([button, await laneSays(page, 1, `unlocked · in ${fI(H - 100)}`), await page.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e); return `${e.textContent} ${s.outlineStyle} ${s.outlineColor}`; }), w.asked], ['track', `unlocked · in ${fI(H - 100)}`, 'tracked · 1 solid rgb(91, 157, 255)', [`tx/${ON_CHAIN}`, `decoys/${ON_CHAIN}`]], 'the answer has a `track` button; pressed by keyboard it gives way to `tracked · 1`, which has the focus and its ring then, and the lane does not ask again');
    // an old block list: it is no word on what is mined now
    w.chain = 'down';
    await again(page, '/api/xmr/tip');
    await at(page, 900);
    await page.waitForFunction(() => /block list 15 m old/.test(document.querySelector('.mm-hd [data-mm-note]')?.textContent ?? ''), null, { timeout: 8000 }).catch(() => {});
    const old = await find(page, w, String(H + 1), `not mined 15 m ago, when the tip was ${fI(H)}`);
    // and the pool's answer, which one node gave, knows a newer block: it may be asked for, and nothing is counted from it
    w.tip = H + 2;
    await answers(page, w, 2);
    const B2 = `block ${fI(H + 2)} · — confirmations · 5 tx · 30.0 KB · 11 m ago`, THEN = `not mined 15 m ago, when the tip was ${fI(H)}`;
    const newer = [await find(page, w, String(H + 2), B2), await find(page, w, String(H + 3), THEN)];
    same([old.got, old.sent, newer[0].got, newer[0].sent, newer[1].got, newer[1].sent], [THEN, [], B2, [`block/${H + 2}`], THEN, []], 'the block list is 15 minutes old: a height above it was not mined then; when the pool\'s answer knows a newer block, that one is asked for and has an em-dash for its confirmations, and no line calls it the tip');
    const NEAR = id(776), of1 = `block ${fI(H - 1)} · 2 confirmations · 4 tx · 9.8 KB · 17 m ago`, far = `mined in ${fI(H - 1)} · 2 confirmations · 2 in · 2 out · 2,348 B · 20,000 pcn/B`;
    w.known = { ...w.known, [`tx/${NEAR}`]: txIn(NEAR, H - 1) };
    const two = [(await find(page, w, String(H - 1), of1)).got, (await find(page, w, NEAR, far)).got];
    const counted = `in ${fI(H - 1)} · 2 of 10 · ~16 min to go`;
    same([...two, await laneSays(page, 2, counted)], [of1, far, counted], 'and confirmations are counted from the block list all the same: of a block, of a transaction in one, and in the lane');
    log.lookups = true;
    await ctx.close();
  },
  async () => {
    // a row in a group that is folded, and a slab that is out of the ribbon's view on a phone
    const w = world({ rows: [...rowsOf(130, 1, 1, 2000, 900_000, 'fast'), ...rowsOf(20, 2, 1001, 2000, 400_000, 'normal')] });
    const { ctx, page } = await open(w, { width: 390, height: 844 });
    await ready(page);
    const a = await find(page, w, start(id(100)), 'pending · seat 100 · block +1 · 890,100 pcn/wt · 2,000 wt');
    await page.waitForTimeout(150);
    const g = (await readTable(page)).g[0];
    same([a.got, g.rows.length, await focused(page), await inView(page, row(100))], ['pending · seat 100 · block +1 · 890,100 pcn/wt · 2,000 wt', 110, id(100), true], 'at 390 px, a row in a folded group: the group opens, the row is in view and has the focus');
    await find(page, w, String(H - 9), `block ${fI(H - 9)} · 10 confirmations · 12 tx · 16.2 KB · 19 m ago`);
    await page.waitForTimeout(150);
    const slab = await page.evaluate((h) => { const r = document.querySelector('.mm-rib').getBoundingClientRect(), s = document.querySelector(`.mm-rib [data-key="${h}"] .mm-face`), b = s.getBoundingClientRect(), a = getComputedStyle(s, '::after'); return [b.left >= r.left && b.right <= r.right && b.top >= 0 && b.bottom <= innerHeight, a.borderTopStyle, a.borderTopWidth]; }, H - 9);
    same([slab, await ringed(page)], [[true, 'solid', '2px'], [H - 9]], 'and a block out of the ribbon\'s view: its slab is scrolled to and ringed');
    await find(page, w, start(id(100)), a.got);
    await page.waitForFunction((r) => document.activeElement?.dataset.mmRow === r, id(100), { timeout: 3000 });
    await page.focus(BOX);
    const all = w.rows;
    w.rows = [];
    const none = await told(page, '[data-mm-table-words]', 'nothing pending');
    w.rows = all;
    await page.waitForSelector(row(100), { timeout: 4000 });
    await answers(page, w, 1);
    same([none, await focused(page)], ['nothing pending', 'INPUT'], 'the rows go and come back: the group is still open, and the row that was found does not take the focus again');
    await ctx.close();
  },
);
section('§4 · a whole id — what it finds opens and is tracked without another press',
  async () => {
    const MINED = id(782), w = world({ known: { ...KNOWN, [`tx/${MINED}`]: txIn(MINED, H - 8) } });
    const { ctx, page } = await open(w);
    await ready(page);
    const got = [], held = [], from = await scrolled(page);
    for (const [x, words] of [[MINED, `mined in ${fI(H - 8)} · 9 confirmations · 2 in · 2 out · 2,348 B · 20,000 pcn/B`], [id(102), 'pending · seat 8 · block +2 · 499,900 pcn/wt · 3,000 wt'], [ON_CHAIN, answerTo(ON_CHAIN)]]) {
      await find(page, w, x, words);
      got.push([...await opened(page), (await lane(page)).length]);
      held.push(await holding(page));
      await page.keyboard.press('Escape');
      await page.waitForSelector('[data-mm-close]', { state: 'detached', timeout: 3000 });
      got.push([await focused(page), await page.inputValue(BOX) === x, await scrolled(page) === from]);
    }
    // pressed twice, by Enter and then by the button, as one does who thinks that nothing has happened
    await find(page, w, id(102), 'pending · seat 8 · block +2 · 499,900 pcn/wt · 3,000 wt');
    await page.$eval('.mm-find button[type="submit"]', (b) => b.click());
    await page.waitForTimeout(300);
    const twice = [...await opened(page), (await lane(page)).length];
    await page.keyboard.press('Escape');
    same(w.asked.filter((a) => a.includes(id(102))), [], 'a whole id that the pool\'s list has: nobody is asked about it, neither when it is found nor for being open and tracked');
    const back = ['INPUT', true, true];
    same(twice, ['Pending tracked 2', 'tracked · 2', 'its heading', 2], 'a second press on the same id leaves it open and tracked once');
    same(got, [['Mined tracked 1', 'tracked · 1', 'its heading', 1], back, ['Pending tracked 2', 'tracked · 2', 'its heading', 2], back, ['Unlocked', 'track', 'its heading', 2], back],
      'one in a block, one in the pool and an old one: each opens, with the focus on its heading, and Escape leads back to the box. The two that still get confirmations are tracked, the old one is not, and the page is scrolled by none');
    same(held, [[`${H - 8} tracked · 1 true`], ['queued tracked · 2 false', `${H - 8} tracked · 1 true`], ['queued tracked · 2 false', `${H - 8} tracked · 1 true`]],
      'the block that holds it has the word over it. One nine deep, which is out of view in the ribbon, is brought there; one that waits has it over the queue');
    const under = [];
    for (const width of [3440, 1718, 1440, 900, 760, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await settled(page);
      under.push(await page.evaluate(() => { const [a, b] = ['.mm-in', '[data-mm-said]'].map((x) => document.querySelector(x).getBoundingClientRect()); return [Math.round(b.left - a.left), b.top >= a.bottom && b.top < a.bottom + 16]; }));
    }
    same(under, Array(6).fill([0, true]), 'from 3,440 px down to 390 what find says begins under the box, at its left edge, where the entry stands');
    await ctx.close();
  },
  async () => {
    // sent a moment ago: the node does not know it yet, and then the pool's list has it
    const w = world({ known: KNOWN }), { ctx, page, log } = await open(w);
    log.lookups = true;
    await ready(page);
    const late = async (n, gone = null) => {
      await find(page, w, id(n), NONE);
      const first = [...await opened(page), (await lane(page)).length], asked = w.asked.length, waits = await text(page, '[data-mm-awaited]');
      if (gone) await page.focus(gone);
      w.rows = [...(w.rows ?? QROWS), ...rowsOf(1, 2, n, 2_000, 150_000, 'normal')];
      await page.waitForFunction(() => /^pending/.test(document.querySelector('[data-mm-said]').textContent), null, { timeout: 8000 }).catch(() => {});
      return [waits, first, (await text(page, '[data-mm-said]')).split(' · ')[0], ...await opened(page), (await lane(page)).length, w.asked.slice(asked).filter((a) => /^(tx|block)\//.test(a) && a.includes(id(n)))];
    };
    const WAITS = 'just sent? leave it here: it opens and is tracked as soon as it reaches the pool';
    same(await late(900), [WAITS, ['shut', 'track anyway', 'INPUT', 0], 'pending', 'Pending tracked 1', 'tracked · 1', 'its heading', 1, []], 'an id that the node does not know: nothing opens. It comes into the pool by the next list, and opens and is tracked by itself, without another lookup');
    // it is still open when the next one is asked for, which is not about it
    same(await late(901, '[data-mm-shape]'), [WAITS, ['shut', 'track anyway', 'INPUT', 1], 'pending', 'shut', 'tracked · 2', 'SELECT', 2, []], 'a reader who has gone on to something else by then keeps the focus: it is tracked, and does not open');
    same(await late(902, '[data-mm-agg="mean"]'), [WAITS, ['shut', 'track anyway', 'INPUT', 2], 'pending', 'shut', 'tracked · 3', 'BUTTON', 3, []], 'the switch beside the box is something else, too');
    same(await late(903, '#main'), [WAITS, ['shut', 'track anyway', 'INPUT', 3], 'pending', 'Pending tracked 4', 'tracked · 4', 'its heading', 4, []], 'and a press on the bare page, which puts the focus on the page itself, is not: it opens');
    // five are tracked, and a sixth is refused; what was said of that one is not said of the next
    const no = [], of = async () => no.push([...await opened(page), await text(page, '[data-mm-refused="find"]')]);
    await find(page, w, id(1), 'pending · seat 1 · block +1 · 900,000 pcn/wt · 40,000 wt'); await of();
    await find(page, w, id(2), 'pending · seat 2 · block +1 · 850,000 pcn/wt · 41,000 wt'); await of();
    await find(page, w, ON_CHAIN, answerTo(ON_CHAIN)); await of();
    same(no, [['Pending tracked 5', 'tracked · 5', 'its heading', null], ['Pending', 'track', 'its heading', full], ['Unlocked', 'track', 'its heading', null]], 'with five tracked a sixth opens, and the page says why it is not tracked. Beside an old one, found after it, it does not say so');
    await ctx.close();
  },
  async () => {
    // a node that is slow, and one that fails when it is asked again
    const MINED = id(783), LINE = `mined in ${fI(H - 3)} · 4 confirmations · 2 in · 2 out · 2,348 B · 20,000 pcn/B`;
    let give;
    const w = world({ known: { ...KNOWN, [`tx/${MINED}`]: txIn(MINED, H - 3) }, wait: { [`tx/${MINED}`]: new Promise((r) => { give = r; }) } });
    const { ctx, page, log } = await open(w);
    log.lookups = true;
    await ready(page);
    await page.fill(BOX, MINED);
    await page.press(BOX, 'Enter');
    await told(page, '[data-mm-said][role="status"]', 'asking the node');
    await page.focus(row(101));
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement?.matches('[data-mm-heading]'), null, { timeout: 3000 });
    give();
    const line = await told(page, '[data-mm-said][role="status"]', LINE);
    await laneSays(page, 1, `in ${fI(H - 3)} · 4 of 10 · ~12 min to go`);
    same([line, ...await opened(page), await page.$eval('[data-mm-insp]', (e, x) => e.textContent.includes(x), id(101)), (await lane(page)).length], [LINE, 'Pending', 'tracked · 1', 'its heading', true, 1], 'the answer comes when the reader has opened something else: that stays open and keeps the focus, and what was found is tracked, with `open` beside it');
    await page.press(BOX, 'Enter');
    await page.waitForFunction(() => /^Mined/.test(document.querySelector('[data-mm-heading]')?.textContent ?? ''), null, { timeout: 3000 }).catch(() => {});
    const first = await opened(page);
    w.known[`tx/${MINED}`] = 500;
    await at(page, 20);
    await page.press(BOX, 'Enter');
    const failed = await told(page, '[data-mm-said][role="status"]', FAILED);
    same([first, failed, await opened(page)], [['Mined tracked 1', 'tracked · 1', 'its heading'], FAILED, ['Mined tracked 1', '', 'INPUT']], 'pressed again on the id that is open, and the read fails this time: the line says so, and the panel keeps what it knows');
    await ctx.close();
  },
);
section(null, ...[[1440, 900], [800, 900], [390, 600]].map(([width, height]) => async () => {
  // the boxes around the page hide what they cut off, so whatever they are scrolled by is gone until a reload
  const w = world({ rows: [...rowsOf(60, 1, 1, 4000, 900_000, 'fast'), ...rowsOf(40, 2, 501, 4000, 100_000, 'normal')] });
  const { ctx, page } = await open(w, { width, height });
  await ready(page);
  const bad = [];
  let n = 0;
  const step = async (what, fn, sel, ms = 250) => {
    await fn();
    await page.waitForTimeout(ms);
    n++;
    const got = await page.evaluate((sel) => {
      const lost = [], r = document.querySelector(sel).getBoundingClientRect(), [from, to] = window.__clear();
      for (let e = document.querySelector('.mm').parentElement; e !== document.documentElement; e = e.parentElement) if (e.scrollTop || e.scrollLeft) lost.push(`${e.className || e.tagName} is scrolled by ${e.scrollLeft}, ${e.scrollTop}`);
      if (r.top < from - 1 || r.bottom > to + 1) lost.push(`it is at ${r.top.toFixed(0)} to ${r.bottom.toFixed(0)}`);
      return lost.join(' and ');
    }, sel);
    if (got) bad.push(`${what}: ${got}`);
  };
  const enter = (entry) => async () => { await page.fill(BOX, entry); await page.press(BOX, 'Enter'); };
  const keys = (...ks) => async () => { for (const k of ks) await page.keyboard.press(k); };
  const at = '.mm :focus';
  await step('a row', enter(start(id(45))), row(45));
  await step('Home', keys('Home'), at);
  await step('the last row', enter(start(id(540))), row(540));
  await step('End', keys('End'), at);
  await step('fold', async () => { await page.focus('[data-mm-fold]'); await page.keyboard.press('Enter'); }, at);
  await step('Home', keys('Home'), at);
  for (let i = 1; i <= 14; i++) await step(`ArrowDown ${i}`, keys('ArrowDown'), at, 40);
  // the box is at the top of the page, so that is where a reader is who asks for a block
  for (const h of [H - 9, H - 1]) await step(`block ${h}`, async () => { await page.evaluate(() => { document.querySelector('.mm').scrollTop = 0; scrollTo(0, 0); }); await enter(String(h))(); }, `[data-key="${h}"]`);
  for (let i = 1; i <= 14 && await page.evaluate(() => !document.activeElement.closest('.mm-tm')); i++) await step(`Tab ${i}`, keys('Tab'), at, 40);
  R.ok(bad.length === 0 && n > 30, `${width} × ${height}: what is found, and where the arrow keys and the Tab key go, ${n} times: it is in view, clear of the site's header and bar, and nothing around the page is scrolled`, bad.slice(0, 6).join(' · '));
  await ctx.close();
}));

/* ══ §5 · the lane ════════════════════════════════════════════════════════ */
const FIVE = [1, 2, 3, 101, 201], full = 'five tracked already · stop one first';
const asksOf = (w, x) => w.asked.filter((a) => a === `tx/${x}`).length;
section('§5 · the lane — from the pool to ten confirmations',
  async () => {
    const w = world({ mined: Object.fromEntries(Array.from({ length: 11 }, (_, i) => [H + 1 + i, i ? [] : [id(101), hex('a')]])), over: { [H + 1]: { block_weight: 40_000 } }, known: { [`block/${H + 1}/weights`]: weightsOf(H + 1, [[30_000, 200_000], [2_000, 20_000]], 1, 40_000) } });
    const { ctx, page } = await open(w);
    await ready(page); await cellReady(page);
    await page.evaluate(() => { window.__news = []; const e = document.querySelector('[data-mm-news][role="status"]'); new MutationObserver(() => { if (e.textContent) window.__news.push(e.textContent); }).observe(e, { subtree: true, childList: true, characterData: true }); });
    const k = (n) => text(page, `[data-mm-tracked="1"] [data-mm-k="${n}"]`);
    await page.click(`${row(101)} [data-mm-act]`);
    await page.mouse.move(1, 1);
    const seen = [await laneSays(page, 1, 'pending · seat 7 · block +2'), await k('rate'), await k('size'), await k('seen')];
    same(seen, ['pending · seat 7 · block +2', '200,000 pcn/wt', '30,000 wt', 'received 3 m ago'], 'a tracked row: where it stands, its rate, its weight and when it came');
    w.rows = QROWS.filter((r) => r.n !== 101);
    const gone = await laneSays(page, 1, 'left the pool · waiting for the block');
    const steps = [], rails = [];
    let ring = null;
    for (let c = 1; c <= 11; c++) {
      // within 60 s of leaving, then a block's time apart: a projection older than 150 s is not one any more, and without one the page reads no block
      await at(page, 50 + SP * (c - 1));
      w.head = H + c;
      steps.push(await laneSays(page, 1, c < 10 ? `in ${fI(H + 1)} · ${c} of 10 · ~${[18, 16, 14, 12, 10, 8, 6, 4, 2][c - 1]} min to go` : `unlocked · in ${fI(H + 1)}`));
      rails.push(await page.$eval('[data-mm-tracked="1"] .mm-rail', (e) => `${e.querySelectorAll('.mm-rk [data-on]').length} ${e.querySelector('.mm-rn').textContent}`));
      if (c === 1) ring = await page.$eval(`.mm-rib [data-key="${H + 1}"]`, (e) => { const s = getComputedStyle(e.querySelector('.mm-face'), '::after'); return [e.dataset.tracked, e.querySelector('button').getAttribute('aria-label').endsWith('; holds tracked 1'), s.borderTopStyle, s.borderTopWidth, s.borderTopColor]; });
      await answers(page, w, 1);
    }
    same([gone, ...steps], ['left the pool · waiting for the block', ...[18, 16, 14, 12, 10, 8, 6, 4, 2].map((m, i) => `in ${fI(H + 1)} · ${i + 1} of 10 · ~${m} min to go`), `unlocked · in ${fI(H + 1)}`, `unlocked · in ${fI(H + 1)}`], 'pending, left, in its block, then 1 of 10 to 9 of 10 as each block arrives, then unlocked');
    same(rails, [...Array.from({ length: 9 }, (_, i) => `${i + 1} ${i + 1}/10`), '10 unlocked', '10 unlocked'], 'its rail counts with it');
    same([await k('rate'), await k('size')], ['200,000 pcn/wt', '30,000 wt'], 'it keeps the weight and the rate it had in the pool');
    // the last block's own read comes after its slab
    for (let i = 0; i < 80 && w.asked.length < 12; i++) await page.waitForTimeout(50);
    same(w.asked, [`block/${H + 1}`, `block/${H + 1}/weights`, ...Array.from({ length: 10 }, (_, i) => `block/${H + 2 + i}`)], 'no request for it in all that time: one read for each of the 11 blocks, which the page makes anyway, and one for what the block that holds it weighs, which says whether it has a lock');
    same(ring, ['1', true, 'solid', '2px', 'rgb(255, 217, 184)'], 'the slab that holds it is ringed in the tracked colour and says so in its label');
    same(await page.evaluate(() => window.__news), [`tracked 1: pending · seat 7 · block +2`, 'tracked 1: left the pool · waiting for the block', `tracked 1: in ${fI(H + 1)} · 1 of 10 · ~18 min to go`, `tracked 1: unlocked · in ${fI(H + 1)}`], 'each change of its state is announced once, and nothing in between');
    await ctx.close();
  },
  async () => {
    const X = id(900);
    const w = world({ known: {} });
    const { ctx, page, log } = await open(w);
    await ready(page);
    await find(page, w, X, NONE);
    same(await text(page, '[data-mm-find-track]'), 'track anyway', 'one that is nowhere can be tracked all the same');
    await page.click('[data-mm-find-track]');
    const first = [await laneSays(page, 1, "not in this node's pool"), asksOf(w, X)];
    const block = async (s, c, known, words) => {
      w.known[`tx/${X}`] = known;
      await at(page, s);
      if (c) w.head = H + c;
      const got = await laneSays(page, 1, words);
      await answers(page, w, 2);
      return [got, asksOf(w, X)];
    };
    const POOL = 'pending · not in the list here', LATE = 'the read failed · asked again at the next block';
    const run = [
      await block(5, 1, POOL_TX(X), "not in this node's pool"),     // a block within 15 s of the last question: not yet
      await block(16, 0, 404, "not in this node's pool"),           // now, and once
      await block(60, 0, 404, "not in this node's pool"),           // time alone is no reason to ask
      await block(150, 2, 500, LATE),
      await block(280, 3, POOL_TX(X), POOL),
    ];
    const bytes = await page.$eval('[data-mm-tracked="1"]', (e) => ['rate', 'size', 'seen'].map((k) => e.querySelector(`[data-mm-k="${k}"]`).textContent));
    run.push(await block(410, 4, txIn(X, H + 4), `in ${fI(H + 4)} · 1 of 10 · ~18 min to go`), await block(540, 5, 404, `in ${fI(H + 4)} · 2 of 10 · ~16 min to go`));
    same([first, ...run], [["not in this node's pool", 1], ["not in this node's pool", 1], ["not in this node's pool", 2], ["not in this node's pool", 2], [LATE, 3], [POOL, 4], [`in ${fI(H + 4)} · 1 of 10 · ~18 min to go`, 5], [`in ${fI(H + 4)} · 2 of 10 · ~16 min to go`, 5]], 'an unknown id: asked for once, then once for each block that arrives, not within 15 s, not without a new block, and never again once its block is known');
    same(bytes, ['20,000 pcn/B', '1,500 B', 'received 2 h ago'], 'what only the chain knows of it is in bytes');
    log.lookups = true;
    await ctx.close();
  },
  async () => {
    const w = world();
    const { ctx, page } = await open(w);
    await ready(page);
    for (const n of FIVE) await page.click(`${row(n)} [data-mm-act]`);
    await page.mouse.move(1, 1);
    const five = await lane(page);
    await page.click(`${row(102)} [data-mm-act]`);
    const no = await told(page, '[data-mm-refused="row"]', full);
    w.queue = 'malformed';
    await again(page);
    await at(page, 40);
    same([await told(page, '.mm-lane [data-mm-note]', 'pool list 40 s old'), await lane(page)], ['pool list 40 s old', five], 'the lane gives the age of the pool list it speaks from, when that is an old one');
    await at(page, 155);
    await page.waitForSelector('[data-mm-table-words]');
    await page.mouse.move(1, 1);
    const LAST = 'last seen pending · no pool list for over 150 s';
    await laneSays(page, 5, LAST);
    const out = await lane(page);
    await answers(page, w, 1);
    w.head = H + 1;
    await page.waitForSelector(`.mm-rib [data-key="${H + 1}"]`);
    await answers(page, w, 2);
    same([out, w.asked], [[1, 2, 3, 4, 5].map((n) => `${n} ${LAST}`), []], 'no pool list for 150 s, and then a block: the five tracked ones are last seen pending, and nobody is asked about them');
    Object.assign(w, { queue: 'ok', rows: QROWS.filter((r) => r.n !== 1), known: { [`tx/${id(1)}`]: txIn(id(1), H + 1) } });
    // after so many bad answers the page asks again only after up to 12.5 s
    const words = `in ${fI(H + 1)} · 1 of 10 · ~18 min to go`;
    await told(page, '[data-mm-tracked="1"] [data-mm-k="state"]', words, 20_000);
    await answers(page, w, 1);
    same([(await lane(page)).slice(0, 2), w.asked], [[`1 ${words}`, '2 pending · seat 1 · block +1'], [`tx/${id(1)}`]], 'the list is back without one of them: that one is asked about, once, and no other');
    same([no, await page.$(row(102)) !== null, await text(page, '[data-mm-refused]')], [full, true, null], 'what a row was told goes with the list, and is not there when it comes back');
    await ctx.close();
  },
  async () => {
    const MINE = [1, 2];
    const w = world({ mined: { [H + 1]: MINE.map(id), [H + 2]: [] }, known: { ...Object.fromEntries(MINE.map((n) => [`tx/${id(n)}`, txIn(id(n), H + 1)])), [`block/${H + 1}/weights`]: alike(H + 1, 2) } });
    const { ctx, page } = await open(w);
    await ready(page); await cellReady(page);
    for (const n of FIVE) await page.click(`${row(n)} [data-mm-act]`);
    await page.mouse.move(1, 1);
    const five = await lane(page);
    /** The tab is left until `s`, and then looked at again. */
    const away = async (s, meanwhile = () => {}) => { await setHidden(page, true); await page.waitForTimeout(600); await at(page, s); meanwhile(); await setHidden(page, false); await answers(page, w, 2); };
    await away(180);
    same([await lane(page), w.asked], [five, []], 'the tab is left for three minutes and all five are still pending: nobody is asked about them');
    // two blocks come, and of all the reads the pool list is the last to answer
    await page.route('**/api/xmr/mempool/queue', async (r) => { await new Promise((q) => setTimeout(q, 500)); await r.fallback(); });
    await away(320, () => { w.head = H + 2; w.rows = QROWS.filter((r) => !MINE.includes(r.n)); });
    const words = `in ${fI(H + 1)} · 2 of 10 · ~16 min to go`;
    await laneSays(page, 2, words);
    await answers(page, w, 1);
    same([await lane(page), w.asked], [[`1 ${words}`, `2 ${words}`, '3 pending · seat 1 · block +1', '4 pending · seat 5 · block +2', '5 pending · seat 9 · past block +8'], [`block/${H + 1}`, `block/${H + 2}`, `block/${H + 1}/weights`]], 'it is left again while two blocks come: the list of each is read, and once what the one with both of them weighs, so nobody is asked about the two that are gone, and both are in the right block');
    await ctx.close();
  },
  async () => {
    const w = world({ mined: { [H + 1]: [id(1)] }, known: { [`block/${H + 1}/weights`]: alike(H + 1, 1) } });
    const { ctx, page } = await open(w);
    await ready(page); await cellReady(page);
    await page.hover(row(1));
    w.rows = QROWS.filter((r) => r.n !== 1);
    await page.waitForSelector('[data-mm-show]', { timeout: 6000 });
    await page.click(`${row(1)} [data-mm-act]`);
    const LEFT = 'left the pool · waiting for the block', got = [await laneSays(page, 1, LEFT)];
    await answers(page, w, 1);
    got.push(w.asked.join());
    await at(page, 50);
    w.head = H + 1;
    const words = `in ${fI(H + 1)} · 1 of 10 · ~18 min to go`;
    same([...got, await laneSays(page, 1, words), w.asked], [LEFT, '', words, [`block/${H + 1}`, `block/${H + 1}/weights`]], 'a row that the held table still shows is tracked after it has left: it waits for the block, whose own list has it, and whose weights say that it has no lock');
    await ctx.close();
  },
  async () => {
    // a miner's reward: the chain gives it a lock of 60 blocks
    const COIN = id(781), B = `in ${fI(H - 20)}`;
    const w = world({ known: { [`tx/${COIN}`]: txIn(COIN, H - 20, { is_coinbase: true, unlock_time: H + 40, input_count: 0, fee: 0, fee_rate: null }) } });
    const { ctx, page } = await open(w);
    await ready(page);
    const found = await find(page, w, COIN, `mined ${B} · 21 confirmations · 0 in · 2 out · 2,348 B · coinbase`);
    const steps = [];
    for (const [c, words] of [[0, `${B} · 21 of 60 · ~80 min to go`], [38, `${B} · 59 of 60 · ~2 min to go`], [39, `unlocked · ${B}`]]) {
      await at(page, c * SP);
      w.head = H + c;
      const got = await laneSays(page, 1, words);
      steps.push(got === words ? await page.$eval('[data-mm-tracked="1"] .mm-rail', (e) => `${e.querySelectorAll('.mm-rk [data-on]').length} ${e.querySelector('.mm-rn').textContent}`) : got);
    }
    same([found.got, ...steps], [`mined ${B} · 21 confirmations · 0 in · 2 out · 2,348 B · coinbase`, '3 21/60', '9 59/60', '10 unlocked'], 'a miner\'s reward is locked for 60 blocks: 21 of 60, 59 of 60, then unlocked, and its rail has a tick for every six');
    await ctx.close();
  },
  async () => {
    const w = world({ rows: [...rowsOf(1, 1, 1, 3000, 900_000, 'fast'), ...rowsOf(6, 2, 101, 3000, 500_000, 'normal')] });
    const { ctx, page, log } = await open(w);
    await ready(page);
    const empty = await text(page, '[data-mm-lane-empty]');
    R.ok(/this page's memory only: a reload forgets them\.$/.test(empty), 'the empty lane says that a reload forgets it', empty);
    const refused = async (from) => [await text(page, `[data-mm-refused="${from}"]`), (await lane(page)).length];
    await page.click('[data-mm-try]');
    await page.click('[data-mm-try]');
    same([await lane(page), await refused('lane')], [['1 pending · seat 1 · block +1'], ['nothing untracked in the next block', 1]], '`try one` takes the first of the next block, and says when there is no other');
    w.rows = [...rowsOf(6, 1, 1, 3000, 900_000, 'fast'), ...rowsOf(6, 2, 101, 3000, 500_000, 'normal')];
    await page.waitForSelector(row(6));
    for (let i = 0; i < 5; i++) await page.click('[data-mm-try]');
    const by = [await refused('lane')];
    await told(page, '[data-mm-news]', full);                                   // the lane's own refusal, said before the three
    await page.evaluate(() => { window.__no = []; const e = document.querySelector('[data-mm-news]'); new MutationObserver(() => { if (e.textContent) window.__no.push(e.textContent); }).observe(e, { subtree: true, childList: true, characterData: true }); });
    for (let i = 0; i < 3; i++) { await page.click(`${row(101)} [data-mm-act]`); await page.waitForTimeout(100); }
    by.push(await refused('row'));
    same([await page.$eval('[data-mm-refused="row"]', (e) => parseInt(e.closest('[data-mm-row]').dataset.mmRow.slice(0, 8), 16)), await inView(page, '[data-mm-refused="row"]'), await page.evaluate(() => window.__no)], [101, true, Array(3).fill(full)], 'a row says so in its own line, in view, and out loud at each of three tries');
    await page.mouse.move(1, 1);
    await page.waitForTimeout(150);
    const left = (await page.$$('[data-mm-refused]')).length;
    await find(page, w, id(102), 'pending · seat 8 · block +2 · 499,900 pcn/wt · 3,000 wt');
    by.push(await refused('find'));
    same([by, left], [[[full, 5], [full, 5], [full, 5]], 0], 'a sixth is refused in words, where it was asked for: by the lane, by a row until the pointer leaves the table, and by find, which would have tracked it by itself');
    await page.focus('[data-mm-stop="2"]');
    await page.keyboard.press('Enter');
    const four = await lane(page), next = await page.evaluate(() => document.activeElement.dataset.mmStop);
    await page.click(`${row(103)} [data-mm-act]`);
    same([four.map((x) => x[0]).join(''), next, (await lane(page))[1]], ['1345', '3', '2 pending · seat 9 · block +2'], 'stopping number 2 moves the focus to the next one, and the next to come is number 2');
    // it leaves, and nothing explains it
    w.rows = w.rows.filter((r) => r.n !== 103);
    const wait = await laneSays(page, 2, 'left the pool · waiting for the block');
    await at(page, 59);
    await answers(page, w, 1);
    const still = await laneSays(page, 2, 'left the pool · waiting for the block');
    await at(page, 62);
    const LOST = 'left the pool · in no block seen here';
    same([wait, still, await laneSays(page, 2, LOST)], ['left the pool · waiting for the block', 'left the pool · waiting for the block', LOST], 'one that left is waited for 60 s, and then it is in no block that was seen here');
    same(await told(page, '[data-mm-news]', '', 9000), '', 'what was said out loud does not stay in the page');
    await ctx.close();
  },
);

section(null, async () => {
  // the record's blocks are four minutes apart; then there is no record, and the network's own two minutes stand in
  const w = world({ sp: 240, tiers: tiersAt(null, 3, 1, 1), known: { [`tx/${ON_CHAIN}`]: txIn(ON_CHAIN, H - 2) } });
  const minutes = async (record, word, state) => {
    const { ctx, page } = await open(Object.assign(w, { record }));
    await page.waitForFunction((x) => document.querySelector('[data-kind="projected"] [data-mm-k="eta"]')?.textContent.includes(x) && document.querySelector('[data-mm-tier]'), word, { timeout: 15_000 });
    await find(page, w, ON_CHAIN, `mined in ${fI(H - 2)} · 3 confirmations · 2 in · 2 out · 2,348 B · 20,000 pcn/B`);
    const got = [(await readTiers(page)).cards[1]?.place, (await readTable(page)).g[1]?.head, await laneSays(page, 1, state)];
    await ctx.close();
    return got;
  };
  const want = (a, b, c) => [`block +3 · ~${a} min`, `block +2 · 4 tx · 120.0 KB · ~${b} min`, `in ${fI(H - 2)} · 3 of 10 · ~${c} min to go`];
  same([await minutes(undefined, 'mean', want(12, 8, 28)[2]), await minutes([], 'target', want(6, 4, 14)[2])], [want(12, 8, 28), want(6, 4, 14)], "the minutes in the tiers, the groups and the lane are blocks × the page's mean, here 4:00, and × the 2:00 target when there is no mean");
});

/* ══ §6 · privacy ═════════════════════════════════════════════════════════ */
section('§6 · privacy — what is tracked or looked up is in the page\'s memory and nowhere else', async () => {
  const w = world({ known: KNOWN });
  const { ctx, page, log } = await open(w);
  await ready(page);
  const holds = () => page.evaluate(async () => ({
    url: location.href, title: document.title, entries: history.length, state: JSON.stringify(history.state), name: window.name, cookie: document.cookie,
    local: JSON.stringify({ ...localStorage }), session: JSON.stringify({ ...sessionStorage }), dbs: (await indexedDB.databases()).map((d) => d.name).join(), caches: 'caches' in window ? (await caches.keys()).join() : '',
  }));
  const before = await holds();
  for (const n of [1, 2, 101, 201]) await page.click(`${row(n)} [data-mm-act]`);
  await find(page, w, ON_CHAIN, answerTo(ON_CHAIN));
  await page.click('[data-mm-find-track]');
  await find(page, w, NOWHERE, NONE);
  await find(page, w, OLD_BLOCK, answerTo(OLD_BLOCK));
  await answers(page, w, 1);
  const after = await holds();
  const ids = [...[1, 2, 101, 201].map(id), ON_CHAIN, NOWHERE, OLD_BLOCK];
  const shows = (t) => ids.some((x) => t.includes(x.slice(0, 16)));
  R.ok((await lane(page)).length === 5 && JSON.stringify(after) === JSON.stringify(before) && !shows(JSON.stringify(after)), 'five tracked and three looked up: the address, the title, the history, local and session storage, IndexedDB, the caches, the cookies and the window\'s name are what they were', JSON.stringify([before, after]).slice(0, 500));
  const named = log.console.filter((c) => shows(`${c.text} ${c.url}`));
  same([named.map((c) => c.url.replace(ORIGIN, '')), named.filter((c) => shows(c.text) || !c.text.startsWith('Failed to load resource')), log.errors.filter(shows)], [[`/api/xmr/tx/${NOWHERE}`, `/api/xmr/block/${NOWHERE}`, `/api/xmr/tx/${OLD_BLOCK}`], [], []], 'the page writes no id to the console; the browser itself does, in its own line for each of the three lookups that got a 404');
  same(log.reqs.filter(shows).map((u) => u.replace(ORIGIN, '')), [`/api/xmr/tx/${ON_CHAIN}`, `/api/xmr/decoys/${ON_CHAIN}`, `/api/xmr/tx/${NOWHERE}`, `/api/xmr/block/${NOWHERE}`, `/api/xmr/tx/${OLD_BLOCK}`, `/api/xmr/block/${OLD_BLOCK}`], 'the ids that were looked up are in the paths of their lookups, once each, and in no other request; the tracked rows are in none');
  const n = w.asked.length;
  await page.reload({ waitUntil: 'load' });
  await ready(page);
  await answers(page, w, 1);
  same([await page.$eval('[data-mm-lane]', (e) => e.dataset.mmLane), Boolean(await page.$('[data-mm-lane-empty]')), await page.inputValue(BOX), w.asked.length - n], ['0', true, '', 0], 'after a reload the lane and the box are empty, and nothing is asked for');
  log.lookups = true;
  await ctx.close();
});

/* ══ §7 · the marks ═══════════════════════════════════════════════════════ */
/** Finds each and presses `t` on its row; then the focus is nowhere. */
const follow = async (page, ...ns) => {
  for (const n of ns) {
    await page.fill(BOX, start(id(n)));
    await page.press(BOX, 'Enter');
    await page.waitForFunction((r) => document.activeElement?.dataset.mmRow === r, id(n), { timeout: 3000 });
    await page.keyboard.press('t');
  }
  await page.evaluate(() => { document.activeElement.blur(); document.querySelector('.mm-ves').scrollIntoView({ block: 'center' }); });
  // the state word says that the field is in view again, and moves the buttons beside it as it changes
  await page.waitForFunction(() => !/off-screen/.test(document.querySelector('[data-mm-f="state"]')?.textContent ?? ''), null, { timeout: 3000 }).catch(() => {});
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
};
/** Every label that is shown in the vessel: its number if it is a mark's, and its box in the vessel. */
const labels = (page) => page.evaluate(() => {
  const v = document.querySelector('.mm-ves'), V = v.getBoundingClientRect();
  return { w: v.clientWidth, h: v.clientHeight, all: [...v.querySelectorAll('.mm-vl')].filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => { const r = e.getBoundingClientRect(); return { n: Number(e.dataset.mmMark ?? 0), tag: Number(e.dataset.mmTag ?? 0), t: e.textContent.trim(), x: r.left - V.left, y: r.top - V.top, r: r.right - V.left, b: r.bottom - V.top }; }) };
});
/** What is wrong with them: out of the vessel, or on each other. */
const crowd = ({ w, h, all }) => [
  ...all.filter((a) => a.x < 0 || a.y < 0 || a.r > w || a.b > h).map((a) => `${a.t} is out`),
  ...all.flatMap((a, i) => all.slice(i + 1).filter((b) => (a.n || b.n || a.tag || b.tag) && a.x < b.r - 0.5 && b.x < a.r - 0.5 && a.y < b.b - 0.5 && b.y < a.b - 0.5).map((b) => `${a.t} on ${b.t}`)),
];
/** The painter's own dice (field.ts): where a cluster stands while nothing may move. */
const homeOf = (txid, w, h) => {
  let a = 0x811c9dc5;
  for (const c of txid) a = Math.imul(a ^ c.charCodeAt(0), 0x01000193) >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return [30 + r() * Math.max(20, w - 72 - 90), 36 + r() * (h - 62)];
};
const MARKED = [1, 2, 3, 60, 1010];   // three on one row, one further up, and one of block 2
const PAST = 2003;                    // past the collar
/** What is tracked has a colour of its own, #ffd9b8, here as it is or over the dark ground. The ink is paler, the tiers are far darker in blue. */
const peach = ([r, g, b]) => r > 110 && Math.abs(g / r - 0.85) < 0.06 && Math.abs(b / r - 0.73) < 0.08;
section('§7 · the marks — five tracked, at 1440, 1000 and 390 px, in three faces', ...[[1440, 900], [1000, 900], [390, 844]].map(([width, height]) => async () => {
  // reduced motion: everything stands where this gate can work out that it stands
  const { ctx, page } = await open(world({ rows: HEAVY }), { width, height, reduce: true, dpr: width < 700 ? 3 : 1 });
  await ready(page); await cellReady(page);
  await follow(page, ...MARKED);
  const f = await readField(page), x = expectField(HEAVY, f.w, f.h);
  const of = (n) => x.txs.find((t) => t.r.n === n);
  const px = await pixels(page, [...MARKED, 30].flatMap((n) => [0, 0.5, 0.999].map((q) => x.seat(of(n).start + Math.floor(of(n).n * q)))));
  const rows = MARKED.map((n) => x.seat(of(n).start)[1]);
  const caret = await pixels(page, rows.map((y) => [f.w - 14 + 3.5, y]));
  const b = await labels(page), num = b.all.filter((l) => l.n);
  R.ok(px.slice(0, 15).every(peach) && !px.slice(15).some(peach) && caret.every(peach), `${width} · block: the grains of the tracked ones are in the tracked colour and no others, with a caret level with each`, JSON.stringify([px, caret]));
  R.ok(num.map((l) => l.t).join() === '1,2,3,4,5' && num.every((l, i) => Math.abs((l.y + l.b) / 2 - rows[i]) < 30 && l.x >= f.w - 14) && crowd(b).length === 0, `${width} · block: each of the five has its number beside its row, off every other label, though three share a row`, JSON.stringify([crowd(b), num, rows]));

  // the word is at the grains: no further from them than two lines of it, and never over those of a tracked one
  const p = x.seat(1)[0] - x.seat(0)[0], runs = MARKED.map((n) => Array.from({ length: of(n).n }, (_, i) => x.seat(of(n).start + i))), at = b.all.filter((l) => l.tag);
  const off = (l, run) => Math.min(...run.map(([gx, gy]) => Math.hypot(Math.max(l.x - gx - p / 2, 0, gx - p / 2 - l.r), Math.max(l.y - gy - p / 2, 0, gy - p / 2 - l.b))));
  same([at.map((l) => l.t), at.filter((l) => off(l, runs[l.tag - 1]) > 44).map((l) => l.t), at.filter((l) => runs.some((run) => off(l, run) === 0)).map((l) => l.t)], [[1, 2, 3, 4, 5].map((n) => `tracked · ${n}`), [], []], `${width} · block: and the word beside each of the five, by its grains and over none of theirs`);
  same(await holding(page), ['queued tracked · 5 true', 'projected 4 tracked true'], `${width}: in the ribbon the word is over the next block, which is to take four of them, and over the queue`);

  await pickFace(page, 'storm');
  await page.waitForTimeout(150);
  const homes = MARKED.map((n) => homeOf(id(n), f.w, f.h));
  const rings = await pixels(page, homes.flatMap(([cx, cy]) => Array.from({ length: 24 }, (_, i) => [cx + 16 * Math.cos(i * Math.PI / 12), cy + 16 * Math.sin(i * Math.PI / 12)])));
  const share = MARKED.map((_, i) => rings.slice(i * 24, i * 24 + 24).filter(peach).length / 24);
  const s = await labels(page), names = s.all.filter((l) => l.n);
  R.ok(share.every((q) => q > 0.6) && names.map((l) => l.t).join() === [1, 2, 3, 4, 5].map((n) => `tracked · ${n}`).join() && crowd(s).length === 0, `${width} · storm: a ring round each cluster, and \`tracked · n\` near it, clear of every other label`, JSON.stringify([share, crowd(s), names]));

  await pickFace(page, 'tiles');
  await page.waitForTimeout(150);
  const cw = f.w / 40, deep = f.h - 52;
  const tile = (n) => { const at = HEAVY.slice(0, HEAVY.findIndex((r) => r.n === n)).reduce((a, r) => a + r.w, 0); return [Math.floor(at / 15_000) * cw, 46 + (at % 15_000) / 15_000 * deep, 3000 / 15_000 * deep]; };
  // the middle of the outline and of the dark line in it: 2 and 1 px wide, or 1 and 1 in a narrow column
  const [out, line] = cw > 9 ? [1, 2.5] : [0.5, 1.5];
  const edge = await pixels(page, [...MARKED, 30].flatMap((n) => { const [tx, ty, th] = tile(n); return [[tx + out, ty + th / 2], [tx + cw / 2, ty + out]]; }));
  R.ok(edge.slice(0, 10).every(peach) && !edge.slice(10).some(peach), `${width} · tiles: an outline round each, and round no other`, JSON.stringify(edge));
  const words = await labels(page), named = words.all.filter((l) => l.tag), far = named.filter((l) => { const [tx, ty, th] = tile(MARKED[l.tag - 1]); return Math.hypot(Math.max(l.x - tx - cw, 0, tx - l.r), Math.max(l.y - ty - th, 0, ty - l.b)) > 44; });
  same([named.map((l) => l.t), crowd(words), far.map((l) => l.t)], [[1, 2, 3, 4, 5].map((n) => `tracked · ${n}`), [], []], `${width} · tiles: the word beside each of the five, off every other label`);
  // the first three stand before the lip, so their colours are the tiers' own
  const inside = await pixels(page, MARKED.slice(0, 3).flatMap((n) => { const [tx, ty, th] = tile(n); return [line, line + 1, cw / 2].map((x) => [tx + x, ty + th / 2]); }));
  const own = (p, i) => RGB[Math.floor(i / 3)].every((v, k) => Math.abs(v - p[k]) < 12), dark = ([r, g, b]) => Math.max(r, g, b) < 40;
  R.ok(inside.every((p, i) => (i % 3 ? own(p, i) : dark(p))), `${width} · tiles: inside it a dark line${cw > 9 ? '' : ', the two together as wide as the outline is in a wider column'}, and then the tier's own colour`, JSON.stringify([cw, inside]));

  await press(page, '[data-mm-stop="5"]');
  await follow(page, PAST);
  await pickFace(page, 'block');
  await page.waitForTimeout(150);
  same([(await labels(page)).all.filter((l) => l.n).map((l) => l.t).join(), (await lane(page)).at(-1)], ['1,2,3,4', '5 pending · seat 203 · block +3'], `${width} · one that is past the collar has no mark, and the lane says where it is`);
  await ctx.close();
}));
section(null, ...[[1440, 900], [1000, 900], [390, 844]].map(([width, height]) => async () => {
  // and while the storm blows: the labels go with their clusters and never on to each other
  const { ctx, page } = await open(world({ rows: HEAVY }), { width, height });
  await ready(page); await cellReady(page);
  await follow(page, ...MARKED);
  await pickFace(page, 'storm');
  const bad = [], seen = [], where = [];
  for (let i = 0; i < 12; i++) { await page.waitForTimeout(110); const l = await labels(page); bad.push(...crowd(l)); seen.push(l.all.filter((q) => q.n).length); where.push(l.all.filter((q) => q.n).map((q) => `${q.x} ${q.y}`).join()); }
  R.ok(bad.length === 0 && Math.min(...seen) >= 3 && new Set(where).size > 6, `${width} · storm, blowing: in 12 looks the labels move with their clusters, inside the vessel and off each other`, JSON.stringify([bad.slice(0, 3), seen, new Set(where).size]));
  await ctx.close();
}));

/* ══ §8 · the wait ════════════════════════════════════════════════════════ */
/** 48 in the next block and ten behind it; 45 leave, and the ten move up. */
const FULL = [...rowsOf(48, 1, 1, 3000, 900_000, 'fast'), ...rowsOf(10, 2, 101, 3000, 300_000, 'normal')];
const REST = FULL.filter((r) => r.n > 45).map((r) => ({ ...r, block: 1 }));
const TOOK = [...Array.from({ length: 44 }, (_, i) => id(i + 1)), hex('a')];
const WAIT = '45 left · waiting for the block';
/** Of every drawing since `rec`, not every second one: how many of the seats are filled at full strength, and how many squares are elsewhere. */
const drawings = (page, seats) => page.evaluate((seats) => {
  const S = new Set(seats);
  return window.__tape.map((f) => { const on = new Set(); let off = 0; for (const [x, y, , a] of f.q) { const k = `${x},${y}`; if (S.has(k)) { if (a > 0.25) on.add(k); } else off++; } return { t: f.t, on: on.size, off, n: f.q.length }; });
}, seats);
const seatsOf = (x) => Array.from({ length: x.grains }, (_, i) => x.seat(i).map((v) => Math.round(v * 10) / 10).join());
/** The field waits by the browser's running clock, which `at` does not move: `skip` does. */
const skippable = (page) => page.evaluate(() => { const n = performance.now.bind(performance); window.__skip = 0; performance.now = () => n() + window.__skip; });
const skip = (page, s) => page.evaluate((ms) => { window.__skip = ms; }, s * 1000);
const hashNow = (page) => page.$eval('.mm-ves canvas', (e) => e.dataset.hash);
const hashIs = async (page, h) => { await page.waitForFunction((h) => document.querySelector('.mm-ves canvas').dataset.hash === h, h, { timeout: 4000 }).catch(() => {}); return hashNow(page); };
section('§8 · the wait — no grain vanishes before the block, and the mined ones fly from where they stand', alone(async () => {
  const w = world({ rows: FULL, mined: { [H + 1]: TOOK, [H + 2]: [id(46), id(47)] } });
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page);
  await rec(page);
  await tick(page, w);
  await settled(page);
  await skippable(page);
  const f = await readField(page), x = expectField(FULL, f.w, f.h), seats = seatsOf(x);
  await page.evaluate(() => { window.__tape.length = 0; });
  w.rows = REST;
  const word = await says(page, WAIT);
  const g = await readField(page);
  same([f.t.end !== undefined, word, g.t.foot, g.t.end ?? null, g.ds.hash], [true, WAIT, '39.0 KB of 300.0 KB median · 13% full · 13 pending', null, x.hash], 'transactions leave: the state word says how many wait, the foot has the newest answer\'s figures, `next block ends here` is gone, and the drawing is the same');
  await at(page, SP + 13);
  await skip(page, 13);
  await answers(page, w, 2);
  const came = await page.evaluate(() => window.__now());
  w.head = H + 1;
  await page.waitForFunction(() => document.querySelector('.mm-rib')?.dataset.strokes === '1', null, { timeout: 8000 });
  const slab = await slabAt(page);
  await strokeOver(page);
  await settled(page);
  const all = await drawings(page, seats), first = all.findIndex((d) => d.off > 0);
  R.ok(first > 3 && all[first].t > came && all.slice(0, first).every((d) => d.on === seats.length), `13 s without a block, then the block: no grain stirs before it, and in all ${first} drawings until the first one flies all ${fI(seats.length)} seats are filled`, `${(all[first]?.t - came).toFixed(0)} ms after the block · ${JSON.stringify(all.slice(0, first + 1).map((d) => [d.on, d.off]))}`);
  const o = flight(await tape(page), x, slab);
  const y = expectField(REST, f.w, f.h);
  const gone = o.air[0] && [...o.air[0].on.keys()].sort((a, b) => a - b).join();
  R.ok(o.air[0]?.loose.length <= 44 * 30 && o.from > 60 && o.to < o.from / 4 && inTime(o), `then the 1,320 grains of the 44 mined ones fly from those seats to the slab (${said(o)})`, `${said(o)} · first in flight ${o.air[0]?.loose.length} · on seats ${gone}`);
  same([await hashIs(page, y.hash), await painted(page, y), await page.evaluate(() => document.querySelector('[data-mm-f="state"]')?.textContent.includes('waiting') ?? false)], [y.hash, REST.map((r) => r.n).join(), false], 'the one that merely left is gone, and the rest has settled to the floor');
  // the block's list comes first and the pool's a moment later: nobody waits
  await page.evaluate(() => { window.__words = new Set(); new MutationObserver(() => window.__words.add(document.querySelector('[data-mm-f="state"]')?.textContent)).observe(document.querySelector('.mm-proj'), { subtree: true, childList: true, characterData: true }); });
  await at(page, 2 * SP);
  await answers(page, w, 1);
  w.head = H + 2;
  await page.waitForFunction(() => document.querySelector('.mm-rib')?.dataset.strokes === '2', null, { timeout: 8000 });
  await page.waitForTimeout(300);
  w.rows = REST.filter((r) => ![46, 47].includes(r.n));
  const z = expectField(w.rows, f.w, f.h);
  const end = await hashIs(page, z.hash);
  await answers(page, w, 1);
  same([end, (await page.evaluate(() => [...window.__words])).filter((t) => /wait/.test(t ?? ''))], [z.hash, []], 'a block whose list comes before the pool\'s: the state never says that anything waits');
  await ctx.close();
}));
section(null,
  moving(async () => {
    // the storm and the tiles: what waits is drawn as before, dot for dot and pixel for pixel
    const w = world({ rows: FULL });
    const { ctx, page } = await open(w);
    await ready(page); await cellReady(page);
    await pickFace(page, 'storm');
    await rec(page);
    await page.waitForTimeout(400);
    await page.evaluate(() => { window.__tape.length = 0; });
    await page.waitForTimeout(300);
    w.rows = REST;
    const word = await says(page, WAIT);
    await page.waitForTimeout(900);
    const dots = [...new Set((await drawings(page, [])).slice(0, -1).map((d) => d.n))];
    same([word, dots], [WAIT, [58 * 27]], 'storm: 45 of 58 left, and every drawing still has the 27 dots of each');
    w.rows = FULL;
    await says(page, 'blowing');
    await pickFace(page, 'tiles');
    await answers(page, w, 1);
    const p0 = String(await canvas(page));
    w.rows = REST;
    const tiles = await says(page, WAIT);
    await answers(page, w, 1);
    R.ok(tiles === WAIT && String(await canvas(page)) === p0, 'tiles: the word, and not one pixel of the drawing changes', tiles);
    w.tip = H + 1;
    same(await says(page, 'a block took 45 · waiting for it'), 'a block took 45 · waiting for it', 'when the node already has a block that the page has not, it says so');
    await ctx.close();
  }),
  moving(async () => {
    // no block comes: 55 s, then 61 s on the page's own clock
    const w = world({ rows: FULL });
    const { ctx, page } = await open(w);
    await ready(page); await cellReady(page);
    await skippable(page);
    const f = await readField(page), x = expectField(FULL, f.w, f.h), y = expectField(REST, f.w, f.h);
    w.rows = REST;
    await says(page, WAIT);
    await skip(page, 55);
    await answers(page, w, 2);
    const late = [await says(page, WAIT), await hashNow(page)];
    await skip(page, 61);
    const over = await hashIs(page, y.hash);
    await settled(page);
    same([late, over, await painted(page, y), /wait/.test((await readField(page)).t.state ?? '')], [[WAIT, x.hash], y.hash, REST.map((r) => r.n).join(), false], 'no block comes: all of them still wait after 55 s, and after 61 s the field is the newest answer');
    await ctx.close();
  }),
  moving(async () => {
    // where the field may not move, the newest answer is drawn
    const w = world({ rows: FULL });
    const { ctx, page } = await open(w);
    await ready(page); await cellReady(page);
    const f = await readField(page), x = expectField(FULL, f.w, f.h), y = expectField(REST, f.w, f.h);
    w.rows = REST;
    const got = [await says(page, WAIT), await hashIs(page, x.hash)];
    await setHidden(page, true);
    got.push(await hashIs(page, y.hash));
    await setHidden(page, false);
    got.push(await hashIs(page, x.hash));
    // held: a read without a list, 31 s after the last good one
    w.queue = 'unlisted';
    await again(page);
    await at(page, 31);
    got.push(await hashIs(page, y.hash));
    await ctx.close();
    const r = await open(world({ rows: FULL }), { reduce: true });
    await ready(r.page); await cellReady(r.page);
    await r.page.route('**/api/xmr/mempool/queue', (q) => q.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mkQueue(world({ rows: REST }))) }));
    got.push(await hashIs(r.page, y.hash), /wait/.test((await readField(r.page)).t.state ?? ''));
    await r.ctx.close();
    same(got, [WAIT, x.hash, y.hash, x.hash, y.hash, y.hash, false], 'hidden, held or under reduced motion: the newest answer; in view again, those that wait are back');
  }),
);

/* ══ §9 · every state ═════════════════════════════════════════════════════ */
const PARTS = '.mm-find, .mm-ans, .mm-lane, .mm-tiers, .mm-table';
/** The tiers' words, note and cards; the table's words, note and rows; and whether either prints a bare 0. */
const parts = (page) => page.evaluate(() => {
  const say = (e) => e?.textContent.trim().replace(/\s+/g, ' ') ?? null;
  const t = document.querySelector('.mm-tiers'), b = document.querySelector('.mm-table');
  return [say(t.querySelector('[data-mm-tiers-words]')), say(t.querySelector('.mm-note')), t.querySelectorAll('[data-mm-tier]').length, say(b.querySelector('[data-mm-table-words]')), say(b.querySelector('[data-mm-note]')), b.querySelectorAll('[data-mm-row]').length, /(^|[^\d.,])0(?![\d.,])/.test(`${say(t)} ${say(b)}`)];
});
const partsAre = async (page, want) => {
  let got;
  for (let i = 0; i < 90; i++) { got = await parts(page); if (JSON.stringify(got) === JSON.stringify(want)) break; await page.waitForTimeout(50); }
  return got;
};
section('§9 · every state in its own words at 1440, 1000 and 390 px; type, contrast, controls, focus', ...[[1440, 900], [1000, 900], [390, 844]].map(([width, height]) => async () => {
  const w = world({ queue: 'silent' });
  // on a fast device, so that the weather has its button at each width
  const { ctx, page, log } = await open(w, { qs: '?tier=high', width, height });
  log.lookups = true;
  const wrong = [], ill = [];
  let n = 0, min = 99, states = 0;
  const is = async (name, want) => {
    const got = await partsAre(page, want), f = await faults(page, PARTS);
    states++; n += f.n; min = Math.min(min, f.min);
    if (JSON.stringify(got) !== JSON.stringify(want)) wrong.push(`${name}: ${JSON.stringify(got)}`);
    if (f.bad.length) ill.push(`${name}: ${f.bad.slice(0, 3).join(' · ')}`);
  };
  /** No list: the words in both, no card, no row, no zero. */
  const none = (words) => [words, null, 0, words, null, 0, false];
  /** A list: 12 rows, one card with four rates, and the same note in both heads. */
  const list = (note) => [null, note, 4, null, note, 12, false];
  await is('loading', none('reading the pool'));
  w.queue = 'unlisted'; await page.reload({ waitUntil: 'load' }); await running(page);
  await is('unlisted', none('the node gave no pool list'));
  w.queue = 'malformed'; await page.reload({ waitUntil: 'load' }); await running(page);
  await is('failed', none('the pool read failed'));
  w.queue = 'ok';
  await is('listed', list(null));
  const laid = await page.evaluate(() => {
    const box = (e) => { const r = (typeof e === 'string' ? document.querySelector(e) : e).getBoundingClientRect(); return { t: r.top, b: r.bottom, l: Math.round(r.left), r: Math.round(r.right) }; };
    const row = box('.mm-row'), chain = box('.mm-row > .mm-cell'), lane = box('.mm-lane'), tiers = box('.mm-tiers'), table = box('.mm-table'), find = box('.mm-find'), chr = document.querySelector('.mm-chr');
    const forecast = Math.max(...[...document.querySelectorAll('[data-mm-fc]')].map((e) => box(e).b));
    return [lane.t >= forecast && lane.b <= chain.b && lane.l >= chain.l && lane.r <= chain.r, tiers.t >= row.b && table.t >= tiers.b, [tiers, table].map((x) => [x.l - row.l, Math.round((100 * (x.r - x.l)) / (row.r - row.l))]),
      [...chr.children].filter((e) => !e.matches('.mm-find') && box(e).t < find.b && box(e).b > find.t).length];
  });
  same(laid, [true, true, width === 1440 ? [[0, 50], [0, 67]] : [[0, 100], [0, 100]], width === 390 ? 0 : 1], `${width} px: the lane is under the forecast in the chain's cell, the tiers and then the table are under both cells, ${width === 1440 ? 'half and two thirds as wide as they are' : 'and as wide as they are'}, and find ${width === 390 ? 'has a row of its own' : 'shares the row of the switch'}`);
  w.unlisted = 40;
  await is('cut', list('first 12 of 52 listed'));
  w.unlisted = undefined; w.complete = false;
  await is('partial', list('pool list: read in part'));
  w.complete = null;
  await is('may be partial', list('pool list: may be in part'));
  w.complete = undefined; w.rows = [];
  await is('empty', [null, null, 4, 'nothing pending', null, 0, false]);
  w.rows = undefined; w.queue = 'nomodel';
  // one group, which starts with ten
  await is('no model', ['no model · the node reported no block weight limit', null, 0, null, null, 10, false]);
  w.queue = 'ok';
  await is('listed again', list(null));
  w.queue = 'malformed'; await again(page); await at(page, 40);
  await is('held', list('the pool read failed · pool list 40 s old'));
  await at(page, 151);
  await is('expired', none('no pool list for over 150 s'));
  R.ok(states === 12 && wrong.length === 0, `${width} px: loading, unlisted, failed, held and expired, a cut, a partial and an empty list, and no model: each in its words in the tiers and in the table, no zero for a list that is missing`, wrong.slice(0, 3).join(' | '));
  // and with everything in use at once
  Object.assign(w, { queue: 'ok', tiers: tiersAt(null, 3, 1, 1), known: { [`tx/${ON_CHAIN}`]: txIn(ON_CHAIN, H - 2) } });
  await page.waitForSelector(row(1));
  await page.click('[data-mm-try]');
  for (const k of [101, 103, 201]) await page.click(`${row(k)} [data-mm-act]`);
  for (const x of [ON_CHAIN, NOWHERE]) { await find(page, w, x, x === NOWHERE ? NONE : (await text(page, '[data-mm-said]')) ?? ''); if (x === NOWHERE) await page.click('[data-mm-find-track]'); }
  await page.hover(row(2));
  w.rows = QROWS.filter((r) => r.n !== 103);
  await page.waitForSelector('[data-mm-show]', { timeout: 6000 });
  await is('all in use', [null, null, 4, null, null, 12, false]);
  R.ok(n > 1000 && ill.length === 0, `${width} px: in all ${states} of them, ${fI(n)} texts are 12 px or larger, at least 4.5:1 (lowest ${min.toFixed(2)}) and whole, every control on the page is 24 px high or more, and nothing scrolls sideways`, ill.slice(0, 4).join(' | '));
  // the Tab key, from the box to the end of the table
  await page.mouse.move(1, 1);
  await page.focus(BOX);
  const stops = [];
  for (let i = 0; i < 80 && !(stops.length && stops.at(-1) === null && stops.some((s) => /mm-table/.test(s?.part))); i++) {
    stops.push(await page.evaluate((PARTS) => {
      const e = document.activeElement, part = e.closest(PARTS);
      if (!part) return null;
      const b = e.tagName === 'INPUT' ? e.parentElement : e, c = getComputedStyle(b), r = b.getBoundingClientRect();
      const ring = c.outlineStyle === 'solid' && parseFloat(c.outlineWidth) >= 2 ? c.outlineColor : c.boxShadow;
      return { part: part.className, what: Object.keys(e.dataset).find((k) => k !== 'n') ?? e.tagName, ok: r.height >= 24 && r.bottom > 0 && r.top < innerHeight && ring.includes('rgb(91, 157, 255)') };
    }, PARTS));
    await page.keyboard.press('Tab');
  }
  // the weather's button is looked at by itself, below
  const met = stops.filter((s) => s && s.what !== 'mmSkyStop');
  same([met.map((s) => s.what), met.filter((s) => !s.ok)], [['INPUT', 'BUTTON', 'mmFindTrack', 'mmTry', ...Array(5).fill(['mmLaneOpen', 'mmStop']).flat(), 'mmUnit', 'mmUnit', 'mmUnit', 'mmShape', 'mmRow', 'mmAct'], []], `${width} px: the Tab key goes from the box through the lane, where each row has its id and \`stop\`, and the tiers to one row and its button, each with a ring, in view and 24 px high or more`);
  same(stops.flatMap((s, i) => (s?.what === 'mmSkyStop' ? [[stops[i - 1]?.what, s.part.includes('mm-tiers'), s.ok]] : [])), [['mmShape', true, true]], `${width} px: and once to the weather's button, the last one of the tiers, with a ring, in view and 24 px high or more`);
  await ctx.close();
}));

section(null, ...[320, 360, 390, 728, 768, 1000].map((width) => async () => {
  // as wide as they come: 146 inputs, the heaviest there can be, the dearest tier, a day old
  const wide = rowsOf(13, 1, 1, 96_844, 4_938_745, 'fastest').map((r, i) => ({ ...r, ...[{ io: [146, 16] }, { w: 149_000 }, { w: 1_533, seen: -26 * 3600 }][i % 3] }));
  const w = world({ rows: wide, tiers: tiersAt(null, 3, 1, 1) });
  const { ctx, page } = await open(w, { width, height: 900 });
  await page.waitForSelector(row(1));
  await page.click(`${row(1)} [data-mm-act]`);
  w.rows = [...wide.slice(0, 10), ...rowsOf(12, 2, 101, 3000, 500_000, 'fast')];
  const words = await told(page, '[data-mm-show]', '▲ 12 new · 3 gone · show');
  const met = await page.evaluate(() => {
    document.querySelector('.mm-table').scrollIntoView({ block: 'start' });
    const box = (e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
    const meet = (a, b) => a.width > 0 && b.width > 0 && a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
    const cells = (sel) => [...document.querySelectorAll(sel)].filter((e) => !e.querySelector('.sr-only'));
    const bad = [];
    for (const r of document.querySelectorAll('.mm-th, .mm-tr')) {
      const c = [...r.children].filter((e) => !e.querySelector('.sr-only'));
      c.forEach((a, i) => c.slice(i + 1).forEach((b) => { if (meet(box(a), box(b))) bad.push(`${a.innerText} on ${b.innerText}`); }));
    }
    const show = document.querySelector('[data-mm-show]').getBoundingClientRect();
    for (const e of cells('.mm-table .mm-hd > *, .mm-th > *, .mm-tg > span, .mm-tr > *')) if (meet(show, box(e))) bad.push(`the button on ${e.innerText}`);
    return [...new Set(bad)].slice(0, 4);
  });
  same([words, met], ['▲ 12 new · 3 gone · show', []], `${width} px: with the widest figures there are, none in the table meets another, and the button that shows the new ones covers no word`);
  const under = await page.$$eval('[data-mm-tier]', (es) => es.map((e) => { const top = (s) => e.querySelector(s).getBoundingClientRect().top, g = document.createRange(); g.selectNodeContents(e.querySelector('.mm-big').firstChild); return [top('.mm-big small') >= g.getBoundingClientRect().bottom - 4, top('.mm-cost span') > top('.mm-cost') + 8].map(Number).join(''); }));
  R.ok(under.length === 4 && new Set(under).size === 1, `${width} px: the unit and the dollars stand ${under[0] === '11' ? 'under' : 'beside'} the figure in all four tiers alike`, under.join());
  await ctx.close();
}));

section(null,
  async () => {
    // the words of field.ts, whose own spelling verify-mm-model holds
    const WORDS = ['pouring', 'still · settled', 'tiles · fee order', 'paused · off-screen', 'still · reduced motion', '1,500 left · waiting for the block', 'a block took 1,500 · waiting for it'];
    const WIDTHS = [320, 345, 360, 375, 390, 430, 560, 690, 768, 830, 900, 960, 1024, 1040, 1100, 1136, 1160, 1300, 1400, 1440, 1920, 2560];
    const { ctx, page } = await open(world());
    await cellReady(page);
    const moved = [];
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const got = await page.evaluate(async (words) => {
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const e = document.querySelector('.mm-proj [data-mm-f="state"]'), hd = document.querySelector('.mm-proj .mm-hd'), was = e.textContent;
        const all = words.map((t) => { e.firstChild.data = t; const h = hd.getBoundingClientRect(), s = hd.querySelector('.mm-seg').getBoundingClientRect(); return [h.height, s.left - h.left, s.top - h.top].map((v) => v.toFixed(0)).join('/'); });
        e.firstChild.data = was;
        return [...new Set(all)];
      }, WORDS);
      if (got.length > 1) moved.push(`${width}: ${got.join(' ')}`);
    }
    R.ok(moved.length === 0, `the field's head at ${WIDTHS.length} widths from 320 to 2,560 px: none of its ${WORDS.length} words changes its height or moves the switch`, moved.slice(0, 5).join(' · '));
    await ctx.close();
  },
  async () => {
    // the word says whether the field is in view: were the head higher with one word than with the other, the field would be back in view, and out, and back
    const { ctx, page } = await open(world(), { width: 375, height: 700, touch: true });
    await cellReady(page); await settled(page);
    const got = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms)), hd = document.querySelector('.mm-proj .mm-hd');
      const end = document.querySelector('.mm-ves').getBoundingClientRect().bottom + scrollY, words = new Set();
      let n = 0, most = 0;
      new MutationObserver((l) => { n += l.length; }).observe(hd, { childList: true, characterData: true, subtree: true });
      for (let y = end - 36; y <= end + 12; y += 4) { scrollTo(0, y); await wait(80); n = 0; await wait(150); most = Math.max(most, n); words.add(hd.querySelector('[data-mm-f="state"]').textContent); }
      return { most, words: [...words].sort() };
    });
    R.ok(got.most <= 1 && got.words.join() === 'paused · off-screen,still · settled', 'a phone, scrolled past the field four pixels at a time: its word changes once and stands', JSON.stringify(got));
    await ctx.close();
  },
);

section(null, async () => {
  // from phone to desktop, with a sixth refused in its row: what the words stand over is out of sight as a whole
  const w = world({ rows: rowsOf(8, 1, 1, 149_400, 4_938_745, 'fastest').map((r, i) => ({ ...r, io: [146, 16], seen: i % 2 ? -26 * 3600 : -40 })) });
  const { ctx, page } = await open(w, { width: 320, height: 900 });
  await ready(page);
  await page.focus(row(1));
  for (let i = 0; i < 6; i++) { await page.keyboard.press('t'); await page.keyboard.press('ArrowDown'); }
  await page.waitForSelector('[data-mm-refused="row"]');
  const half = [], cut = [];
  let whole = 0, covered = 0;
  const WIDTHS = [320, 328, 336, 345, 356, 360, 375, 390, 430, 560, 690, 728, 732, 750, 768, 800, 830, 845, 872, 890, 900, 924, 940, 960, 990, 1024, 1090, 1120, 1130, 1175, 1240, 1440];
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const got = await page.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const no = document.querySelector('[data-mm-refused="row"]'), b = no.getBoundingClientRect(), g = document.createRange();
      const box = (e) => { g.selectNodeContents(e); return g.getBoundingClientRect(); };
      const inside = (t) => t.left >= b.left - 0.5 && t.right <= b.right + 0.5;
      const figures = [...no.closest('[data-mm-row]').querySelectorAll('[role="gridcell"]:not(.mm-c-act), button')].map((e) => {
        const t = box(e), meets = t.left < b.right - 0.5 && t.right > b.left + 0.5 && t.top < b.bottom - 1 && t.bottom > b.top + 1;
        return [e.textContent.trim(), !meets ? 'whole' : inside(t) && e.tagName !== 'BUTTON' ? 'covered' : 'half'];
      });
      const e = document.querySelector('.mm-in input'), s = getComputedStyle(e, '::placeholder'), c = document.createElement('canvas').getContext('2d');
      c.font = `${s.fontSize} ${s.fontFamily}`;
      const line = c.measureText(e.placeholder).width + (parseFloat(s.letterSpacing) || 0) * e.placeholder.length;
      return { figures, words: inside(box(no)), line: e.clientWidth - line };
    });
    for (const [t, how] of got.figures) if (how === 'half') half.push(`${width}: ${t}`); else if (how === 'whole') whole++; else covered++;
    if (!got.words) half.push(`${width}: the words`);
    if (got.line < 0) cut.push(`${width}: ${got.line.toFixed(1)}`);
  }
  R.ok(half.length === 0 && covered > WIDTHS.length * 2 && whole > WIDTHS.length * 2, `a sixth is refused in its row at ${WIDTHS.length} widths from 320 to 1,440 px: each figure of the row is whole or out of sight, and so is no part of one`, `${half.slice(0, 6).join(' · ')} · ${whole} whole, ${covered} covered`);
  R.ok(cut.length === 0, `and the line in the empty find box is whole at all of them`, cut.join(' · '));
  await ctx.close();
});

/* ══ §10 · 1,500 rows ═════════════════════════════════════════════════════ */
const MANY = rowsOf(1500, 1, 1, 150, 900_000, 'fast').map((r, i) => ({ ...r, seen: -2 * i }));
section('§10 · 1,500 rows — opened by mouse and by keyboard, and what an answer costs then', alone(async () => {
  const [mouse, keys] = await Promise.all([0, 1].map(async () => { const w = world({ rows: MANY }); const o = await open(w); await ready(o.page); await cellReady(o.page); return { ...o, w }; }));
  const all = MANY.map((r) => r.n).join();
  const done = async (page) => { const t = await readTable(page); return [t.g.length, t.g[0].rows.join() === all, t.g[0].more, t.g[0].fold]; };
  let presses = 0;
  for (; presses < 40 && (await mouse.page.$('[data-mm-open]')); presses++) await mouse.page.click('[data-mm-open]');
  same([presses, await done(mouse.page)], [30, [1, true, null, true]], '30 clicks open all 1,500, 50 at a time, in seat order');
  await keys.page.focus(row(1));
  const to = [];
  for (let i = 0; i < 40 && (await keys.page.$('[data-mm-open]')); i++) { await keys.page.keyboard.press('End'); await keys.page.keyboard.press('Enter'); to.push(await keys.page.evaluate(() => parseInt(document.activeElement.dataset.mmRow?.slice(0, 8), 16))); }
  same([to, await done(keys.page)], [Array.from({ length: 30 }, (_, i) => 11 + 50 * i), [1, true, null, true]], 'and so do End and Enter: each time the focus is on the first of the new rows');
  await keys.ctx.close();

  // an answer: two new at the top, one gone, every age 3 s on. Measured in the page, from the answer's body on
  const { page, ctx, w } = mouse;
  await page.mouse.move(1, 1);
  await page.evaluate(() => {
    document.activeElement.blur();
    const own = Response.prototype.json, now = window.__now;
    let drawn = 0;
    new MutationObserver(() => { drawn = now(); }).observe(document.querySelector('.mm-tw [role="grid"]'), { subtree: true, childList: true, characterData: true });
    window.__busy = [];
    Response.prototype.json = function () {
      if (/mempool\/queue/.test(this.url)) {
        const ch = new MessageChannel(), from = now();
        let last = from, sum = 0, max = 0;
        // one message after another: what lies between two of them is time in which the page did something else
        ch.port1.onmessage = () => { const t = now(), d = t - last; if (d > 1) { sum += d; max = Math.max(max, d); } last = now(); if (t - from < 250) ch.port2.postMessage(0); else window.__busy.push([max, sum, drawn > from ? drawn - from : null]); };
        ch.port2.postMessage(0);
      }
      return own.call(this);
    };
  });
  await answers(page, w, 1);
  await page.evaluate(() => { window.__busy.length = 0; });
  let t = 0;
  for (let i = 0; i < 9; i++) {
    t += 3;
    w.rows = [{ n: 90_000 + 2 * i, block: 1, w: 150, rate: 990_000, tier: 'fastest', seen: t - 1 }, { n: 90_001 + 2 * i, block: 1, w: 150, rate: 980_000, tier: 'fastest', seen: t - 2 }, ...(w.rows ?? MANY).slice(0, -2)];
    await at(page, t);
    await answers(page, w, 0);
  }
  await page.waitForSelector(row(90_016), { timeout: 4000 }).catch(() => {});   // the last answer may still be on its way
  const busy = await page.evaluate(() => window.__busy.filter((b) => b[2] !== null));
  const mid = (k) => busy.map((b) => b[k]).sort((a, b) => a - b)[busy.length >> 1];
  const rows = await rowsNow(page);
  R.ok(busy.length >= 6 && mid(0) < 50 && rows.length === 1500 && rows[0] === 90_016, `an answer with all 1,500 open holds the page up for ${mid(0)?.toFixed(0)} ms at a time (the longest stretch; the median of ${busy.length} answers, worst ${Math.max(...busy.map((b) => b[0])).toFixed(0)}), ${mid(1)?.toFixed(0)} ms in all, and the rows are up to date after ${mid(2)?.toFixed(0)} ms`, JSON.stringify([busy.map((b) => b.map((x) => Math.round(x))), rows.length, rows[0]]));
  await ctx.close();
}));

await runAll(0);

/* ══ §11 · hygiene ════════════════════════════════════════════════════════ */
R.group('§11 · hygiene over every load, and nothing of its own moves');
await sect(async () => {
  // settled, with five tracked, the line of a tier and the grains of a row on show
  const w = world({ tiers: tiersAt(null, 3, 1, 1) });
  const { ctx, page } = await open(w, { height: 1500 });
  await ready(page); await cellReady(page);
  for (const k of [1, 2, 101, 103, 201]) await page.click(`${row(k)} [data-mm-act]`);
  await page.focus(row(3));
  await page.hover('[data-mm-tier="fast"]');
  await settled(page);
  await calm(page);
  await count(page);
  const still = await frames(page, 1500);
  const css = await page.evaluate(() => {
    const names = [], moving = [];
    for (const sheet of document.styleSheets) if (/\/assets\/mm-/.test(sheet.href ?? '')) (function walk(rules) { for (const r of rules) { if (r.type === CSSRule.KEYFRAMES_RULE) names.push(r.name); else if (r.cssRules) walk(r.cssRules); } })(sheet.cssRules);
    for (const e of document.querySelectorAll('.mm *')) for (const p of [null, '::before', '::after']) { const s = getComputedStyle(e, p); if (s.animationName !== 'none') moving.push(`${e.className} ${s.animationName}`); }
    return [names, moving];
  });
  same([still.raf, css], [0, [['mm-settle'], []]], 'five tracked, a tier pointed at and a row in focus: no animation frame is asked for once it has settled, and the settle stroke is still the only CSS animation');
  await ctx.close();
  const r = await open(w, { reduce: true });
  await ready(r.page);
  await r.page.click(`${row(1)} [data-mm-act]`);
  await r.page.focus(BOX);
  const turned = await r.page.$$eval('.mm *', (es) => es.flatMap((e) => [null, '::before', '::after'].map((p) => getComputedStyle(e, p).transform)).filter((t) => t !== 'none' && t !== ''));
  R.ok(turned.length === 0, 'under reduced motion nothing on the page is transformed', turned.slice(0, 3).join(' '));
  await r.ctx.close();

  const urls = LOGS.flatMap((l) => l.reqs).filter((u) => !u.startsWith('data:') && !u.startsWith('blob:')).map((u) => new URL(u));
  const foreign = urls.filter((u) => u.origin !== ORIGIN);
  R.ok(LOGS.length >= 26 && foreign.length === 0, `no request to another host across ${LOGS.length} loads`, [...new Set(foreign.map(String))].slice(0, 3).join(' '));
  const paths = [...new Set(urls.filter((u) => u.pathname.startsWith('/api/')).map((u) => (u.pathname + u.search).replace(/[0-9a-f]{64}$/, '<id>').replace(/\/\d+(?=\/weights$|$)/, '/<height>')))].sort();
  same(paths, ['/api/coingecko?path=simple/price&ids=monero,bitcoin&vs_currencies=usd&include_24hr_change=true', '/api/feeds?src=blockattr', '/api/feeds?src=blockfees', '/api/feeds?src=blockrecord', '/api/feeds?src=chainrecord', '/api/feeds?src=poolrecord&res=1m', '/api/xmr/block/<height>', '/api/xmr/block/<height>/weights', '/api/xmr/block/<id>', '/api/xmr/blocks?limit=100', '/api/xmr/decoys/<id>', '/api/xmr/fees', '/api/xmr/mempool', '/api/xmr/mempool/queue', '/api/xmr/network', '/api/xmr/tip', '/api/xmr/tx/<id>'], 'and to this one the reads it always makes, one block or transaction by its id or height, the ages in the rings of one that is open, what a block weighs that holds a tracked one, and nothing else');
  // a lookup that the fixture answers with 404 or 500 is an entry of the browser's own; nothing else may be there
  const errs = LOGS.flatMap((l) => [...l.errors.map((e) => `pageerror ${e}`), ...l.console.filter((c) => c.type === 'error' && !(l.lookups && /^Failed to load resource: the server responded with a status of (404|500) /.test(c.text))).map((c) => `${c.text} ${c.url}`)]);
  R.ok(errs.length === 0, `no console error and no page error (${errs.length}) but the browser's own line for a lookup that got a 404 or a 500`, errs.slice(0, 3).join(' | '));
  const hyd = LOGS.flatMap((l) => l.console).filter((c) => /hydrat|did not match|server rendered|Minified React error #4(18|19|2[0-5])/i.test(c.text)).map((c) => c.text);
  const boots = LOGS.filter((l) => !(l.boot?.mode === 'hydrate' && l.boot.recoverable.length === 0)).map((l) => String(JSON.stringify(l.boot)).slice(0, 160));
  R.ok(hyd.length === 0 && boots.length === 0, `no hydration warning and nothing recovered on any of ${LOGS.length} loads`, [...hyd, ...boots].slice(0, 2).join(' | '));
});

await browser.close();
process.exit(R.finish());
