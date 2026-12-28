/* verify-mm-cells.mjs — browser gate for what MM-5 (XMRIRISH-20261223-37) added to the
   MoneroMempool page: its grid, and the six cells around the pool.
   Run against a served build:  node scripts/serve-dist.mjs & npm run wait-preview && node verify-mm-cells.mjs

   Sections:
     §1  740 payouts — no task over 50 ms
     §2  the grid — at eight widths, with the inspector closed and open
     §3  the heights — no cell changes its own when data comes, fails or ages, and what is read stays
         where it is when something over it does
     §4  the fee strata — every minute's bytes, the gap, the median and the dot
     §5  the next block — ring, span and dial at their borders, and the heartbeat
     §6  the payouts — areas as the amounts, and none where they are not known
     §7  the cadence and the new coins — against a reckoning of this file's own
     §8  the hashrate — two targets, two forks, and the hairs
     §9  the nodes — `hidden`, and never 0
     §10 the read-outs — by mouse, by touch and by keyboard
     §11 every state in words, at two widths
     §12 confirmations that nobody knows — an em-dash in the lane and in the inspector
     §13 the reads — each at its pace, and none for a cell that is far from the screen
     §14 drawing — nothing off the screen, no animation frame, nothing that moves
     §16 the fee weather — against a reckoning of this file's own, on a phone too, and when it stands
     §17 the missing times — the record is read again, three times at most and never twice within a minute
     §18 `fast` — its colour in every place that has a tier's
     §19 what a frame of the weather takes, with the machine to itself
     §20 the storm behind the ribbon — how much, how fast, what makes it stand, and the words over it
     §15 hygiene over every load

   The world and the page helpers are shared (`verify-mm-page.mjs`). A shape is judged by where the
   browser says it is, and not by what the page says of it. All ids, hashes and pools are made up.

   WHAT THIS GATE CANNOT SEE: what the pure functions decide for inputs that no fixture here has
   (verify-mm-model does that); whether it looks right (done by rendering and looking); and whether
   the recorder's own figures are true. */

import {
  ORIGIN, H, T0, SP, id, hashOf, txsOf, wOf, blockOf, coinbaseOf, coinbaseIn, amountsOf, tiersAt, rowsOf, QROWS, HEAVY, minuteOf, newestAt, poolRow, MINUTES, targetOf, SEED, HOURS, DAILY, firstOf, weightsOf,
  world, fI, fKB, fAge, fClk, R, boot, LOGS, open, ready, settled, count, frames, setHidden, browser, promise, text, told, answers, again, at, row, slab, laneSays, press, calm, done, pause, faults, asking, shut, section, alone, moving, runAll, sect, say,
} from './verify-mm-page.mjs';

await boot('verify-mm-cells');

/* ── a world with everything in it ─────────────────────────────────────── */

/** What each block took, newest first, s: 40 to 199. But one took over five minutes, one just five, and one miner's clock is behind the one before. */
const TOOK = Array.from({ length: 99 }, (_, i) => ({ 20: 520, 40: -12, 50: 300 })[i] ?? 40 + ((i * 53) % 160));
/** When each came, newest first. */
const CAME = TOOK.reduce((t, s) => [...t, t.at(-1) - s], [T0 - 41]);
/** Two of them weigh more than the median of 300,000: 2.2 % more, and half as much again. */
const BIG = { [H - 3]: 306_670, [H - 7]: 450_000 };
/** What a block's miner gave up for its size: 0.6 XMR × (weight ÷ median − 1)². */
const lost = (h) => (BIG[h] ? Math.round(6e11 * (BIG[h] / 300_000 - 1) ** 2) : 0);
const over = Object.fromEntries(CAME.map((timestamp, i) => [H - i, { timestamp, reward: 6e11 + txsOf(H - i) * 3e8 - lost(H - i), ...(BIG[H - i] ? { block_weight: BIG[H - i] } : {}) }]));
/** A block that pays `n` outputs, and what its own transaction says of them. */
const paying = (h, n, coinbase_outputs = amountsOf(n)) => ({ paid: { [h]: n }, known: { [`tx/${coinbaseOf(h)}`]: { ...coinbaseIn(h, n), coinbase_outputs } } });
const PAID = H - 4;
const whole = (o = {}) => world({ long: 100, over, network: { version: '' }, ...paying(PAID, 38), ...o });

const near = (a, b, by) => Math.abs(a - b) <= by;
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const HM = (t) => new Date(t * 1000).toISOString().slice(11, 16);
const day = (t) => new Date(t * 1000).toISOString().slice(0, 10);
const TIERS = ['slow', 'normal', 'fast', 'fastest'];
const CELLS = ['tiers', 'strata', 'nx', 'pay', 'cad', 'hash-c', 'table', 'nodes'];
const OURS = '.mm-r3, .mm-r2';
const plot = (name) => `[data-mm-plot="${name}"]`;
const point = (name) => `[data-mm-point="${name}"]`;
const k = (cell, key) => `.mm-${cell} [data-mm-k="${key}"]`;
const seg = (name, n) => `[data-mm-seg="${name}"] button:nth-child(${n})`;

/** Until every picture of the whole world stands. */
const drawn = (page) => page.waitForFunction(() => document.querySelectorAll('.mm-plot svg').length === 6 && document.querySelector('.mm-bub[d*="M"]') && document.querySelector('[data-mm-needle]'), null, { timeout: 15_000 });
/** Until every picture is drawn for the box it has now. */
const fitted = (page) => page.waitForFunction(() => [...document.querySelectorAll('.mm-plot')].every((e) => { const g = e.querySelector('svg'); return g && g.width.baseVal.value === e.clientWidth && g.height.baseVal.value === e.clientHeight; }), null, { timeout: 6000 }).catch(() => {});
/** A page tall enough for all of it. */
const full = async (w, o = {}) => {
  const p = await open(w, { height: (o.width ?? 1440) < 1136 ? 7000 : 2700, ...o });
  p.page.setDefaultTimeout(9000);
  return p;
};
/** How big a picture is, px. */
const size = (page, name) => page.$eval(`${plot(name)} svg`, (e) => ({ w: e.width.baseVal.value, h: e.height.baseVal.value }));
/** Which of a picture's shapes hold each of these points, px from its top left corner: by what they fill, or by the line they are drawn with. */
const holds = (page, name, sel, pts, line = false) => page.$eval(`${plot(name)} svg`, (svg, [sel, pts, line]) => {
  const q = svg.createSVGPoint(), all = [...svg.querySelectorAll(sel)];
  return pts.map(([x, y]) => { q.x = x; q.y = y; return all.flatMap((e, i) => ((line ? e.isPointInStroke(q) : e.isPointInFill(q)) ? [i] : [])); });
}, [sel, pts, line]);
const path = (page, sel) => page.$eval(sel, (e) => e.getAttribute('d'));
/** `M x y L x y …` as its lines of points. */
const lines = (d) => d.split('M').slice(1).map((m) => m.split('L').map((p) => p.trim().split(' ').map(Number)));
const circle = (page, sel) => page.$eval(sel, (e) => ['cx', 'cy', 'r'].map((a) => Number(e.getAttribute(a))));
const bubbles = async (page) => (await page.$$eval('.mm-bub', (es) => es.map((e) => e.getAttribute('d')))).flatMap((d) => [...d.matchAll(/M(\S+) (\S+)a(\S+) /g)].map(([, x, y, r]) => ({ x: Number(x) + Number(r), y: Number(y), r: Number(r) }))).sort((a, b) => b.r - a.r);
/** Every request to this site's server so far, by its path. The price has a long one. */
const sent = (log) => log.reqs.map((u) => new URL(u)).filter((u) => u.pathname.startsWith('/api/')).map((u) => (u.pathname === '/api/coingecko' ? u.pathname : u.pathname + u.search));
const asks = (log, src) => sent(log).filter((p) => p === `/api/feeds?src=${src}`).length;

/* ══ §1 · 740 payouts ═════════════════════════════════════════════════════ */
section('§1 · 740 payouts — the page is not held up by them', async ({ ok }) => {
  const w = whole(paying(PAID, 740));
  /**
   * One load. The other pictures near the payouts stand before the answer with the amounts is let through, and what
   * follows is done from inside the page, because each call of this file would be a task there too. From then on at a
   * quarter of the speed, as on a phone: how long the tasks over 50 ms took, until the bubbles stand and four of them
   * were read out. And one of 80 ms that is made on purpose.
   */
  const run = async () => {
    const { ctx, page } = await open(w, { height: 600 });
    page.setDefaultTimeout(9000);
    let go;
    const held = new Promise((r) => { go = r; });
    await page.route('**/api/xmr/tx/*', (route) => held.then(() => route.fallback()));
    await ready(page); await settled(page);
    await show(page, '.mm-pay');
    await page.waitForFunction(() => document.querySelector('[data-mm-payouts-of]') && document.querySelectorAll('.mm-strata svg, .mm-nx .mm-plot svg').length === 2);
    await pause(page, 500);
    await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const work = page.evaluate(async ([pic, line]) => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms)), now = window.__now, long = [], from = now();
      new PerformanceObserver((l) => l.getEntries().forEach((e) => long.push(Math.round(e.duration)))).observe({ type: 'longtask' });
      while (!document.querySelector('.mm-bub[d*="M"]') && now() - from < 8000) await nap(50);
      const e = document.querySelector(pic);
      e?.focus();
      for (let i = 0; i < 4; i++) { e?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); await nap(60); }
      await nap(300);
      const own = long.splice(0), read = document.querySelector(line).textContent;
      await new Promise((r) => { setTimeout(() => { const t = now(); while (now() - t < 80); r(); }); });
      await nap(200);
      return { own, read, made: long };
    }, [plot('payouts'), point('payouts')]);
    go();
    const got = { ...(await work), n: (await bubbles(page)).length };
    await ctx.close();
    return got;
  };
  // the machine that runs this has other work too: the page's own is what the quietest of three loads takes
  const runs = [];
  do runs.push(await run()); while (runs.at(-1).own.length && runs.length < 3);
  const { own, n, read, made } = runs.at(-1);
  ok(n === 740 && /^payout \d\.\d+ XMR$/.test(read) && own.length === 0, '740 of them are laid, drawn and read out, and no task takes over 50 ms at a CPU four times slower', `${n} drawn, read out ${read}, tasks of ${runs.map((r) => r.own.join('+') || 'none').join(' | ')} ms`);
  ok(made.length > 0 && made[0] >= 70, 'and one of 80 ms, made on purpose, is seen', say(made));
});

/* ══ §2 · the grid ════════════════════════════════════════════════════════ */

/** Where the cells are in the page's own column: left, top, width, height. */
const places = (page) => page.evaluate((CELLS) => {
  const m = document.querySelector('.mm-main').getBoundingClientRect(), of = (e) => { const r = e.getBoundingClientRect(); return [r.left - m.left, r.top - m.top, r.width, r.height]; };
  return { w: m.width, first: [...document.querySelectorAll('.mm-row > *')].map(of), order: [...document.querySelectorAll('.mm-c')].map((e) => CELLS.find((c) => e.matches(`.mm-${c}`))), at: Object.fromEntries(CELLS.map((c) => [c, of(document.querySelector(`.mm-${c}`))])) };
}, CELLS);
/** What is not where section 3, A says. */
const misplaced = ({ w, first, order, at: a }) => {
  const bad = [], wide = w >= 1100;
  const is = (what, got, want) => { if (!near(got, want, 1.5)) bad.push(`${what} ${got.toFixed(1)}, not ${want.toFixed(1)}`); };
  if (order.join() !== CELLS.join()) bad.push(`order ${order}`);
  // left edge and width, as parts of the page
  const cols = wide ? { tiers: [0, 1 / 2], strata: [0, 1 / 2], nx: [1 / 2, 1 / 4], pay: [3 / 4, 1 / 4], cad: [0, 2 / 3], 'hash-c': [2 / 3, 1 / 3], table: [0, 2 / 3], nodes: [2 / 3, 1 / 3] } : Object.fromEntries(CELLS.map((c) => [c, [0, 1]]));
  for (const c of CELLS) { is(`${c} left`, a[c][0], cols[c][0] * w); is(`${c} width`, a[c][2], cols[c][1] * w); }
  const top = (c) => a[c][1], foot = (c) => a[c][1] + a[c][3];
  for (const [upper, under] of wide ? [['tiers', 'strata'], ['strata', 'cad'], ['cad', 'table']] : CELLS.slice(1).map((c, i) => [CELLS[i], c])) is(`${under} under ${upper}`, top(under), foot(upper));
  // side by side they begin and end together, so nothing is left empty
  if (wide) for (const [one, other, last = one] of [['tiers', 'nx', 'strata'], ['tiers', 'pay', 'strata'], ['cad', 'hash-c'], ['table', 'nodes']]) { is(`${other} beside ${one}`, top(other), top(one)); is(`${other} ends with ${last}`, foot(other), foot(last)); }
  if (wide) { is('the chain', first[0][2], (w * 1.96) / 2.96); is('the next to it', first[1][2], w / 2.96); } else is('the chain', first[0][2], w);
  return bad;
};
/** Words that run into each other, or out of their picture or their cell. */
const crowded = (page) => page.evaluate(() => {
  const bad = [];
  for (const c of document.querySelectorAll('.mm-c')) {
    const ws = [], texts = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const n = texts.currentNode, e = n.parentElement, t = n.textContent.trim(), g = document.createRange(), at = e.closest('.mm-plot, .mm-dials') ?? c, A = at.getBoundingClientRect(), where = at.dataset.mmPlot ?? at.className;
      if (!t || e.closest('.sr-only, svg') || (e.closest('details:not([open])') && !e.closest('summary')) || getComputedStyle(e).visibility === 'hidden') continue;
      g.selectNodeContents(n);
      for (const r of g.getClientRects()) if (r.width) {
        if (r.left < A.left - 0.5 || r.right > A.right + 0.5 || r.top < A.top - 0.5 || r.bottom > A.bottom + 0.5) bad.push(`"${t}" leaves ${where}`);
        for (const b of ws) if (r.left < b.r.right - 0.5 && b.r.left < r.right - 0.5 && r.top < b.r.bottom - 2 && b.r.top < r.bottom - 2) bad.push(`"${b.t}" on "${t}" in ${where}`);
        ws.push({ t, r });
      }
    }
  }
  return bad;
});
/** The table's and the tiers' form: how many lines a row has, whether each of its eight columns is whole, and how many cards stand side by side. */
const forms = (page) => page.evaluate(() => {
  const T = document.querySelector('.mm-table'), inner = T.clientWidth - 32, edge = T.getBoundingClientRect();
  const row = [...T.querySelector('.mm-tr').children].filter((e) => e.getBoundingClientRect().width).map((e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); });
  const mids = row.map((r) => (r.top + r.bottom) / 2).sort((a, b) => a - b), cards = [...document.querySelectorAll('[data-mm-tier]')].map((e) => e.getBoundingClientRect());
  return { inner, cols: row.filter((r) => r.left >= edge.left && r.right <= edge.right).length, high: mids.reduce((n, y, i) => n + (i === 0 || y - mids[i - 1] > 8 ? 1 : 0), 0), tiers: document.querySelector('.mm-tiers').clientWidth - 32, abreast: cards.filter((r) => Math.abs(r.top - cards[0].top) < 2).length };
});
const WIDTHS = [1920, 1760, 1440, 1136, 1100, 1000, 768, 390];
section('§2 · the grid — two thirds and a third, or one column, by the page\'s own width', ...[false, true].map((opened) => async ({ ok, same }) => {
  const words = opened ? 'with a block open in the inspector' : 'with the inspector closed';
  const w = whole({ tiers: tiersAt(null, 3, 1, 1) });
  const { ctx, page } = await full(w);
  await drawn(page);
  if (opened) { await page.click('[data-mm-payouts-of]'); await page.waitForSelector('[data-mm-close]'); }
  const wrong = [], ill = [], form = [], main = [];
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: width < 1136 ? 7000 : 2700 });
    await pause(page, 60);
    await fitted(page);
    const p = await places(page), f = await forms(page);
    main.push(p.w);
    wrong.push(...misplaced(p).map((x) => `${width}: ${x}`));
    for (const face of [1, 2]) {
      if (face === 2) { await press(page, seg('face', 2)); await press(page, seg('span', 2)); await pause(page); await fitted(page); }
      ill.push(...[...(await faults(page, OURS)).bad, ...(await crowded(page))].map((x) => `${width}/${face}: ${x}`));
    }
    await press(page, seg('face', 1)); await press(page, seg('span', 1));
    if (f.cols !== 8 || f.high !== (f.inner >= 668 ? 1 : 2) || f.abreast !== (f.tiers >= 512 ? 4 : 2)) form.push(`${width}: ${say(f)}`);
  }
  same(main, [1440, 1280, 1440, 1100, 1064, 964, 740, 366], `${words}: the page is as wide as before at each of ${WIDTHS.length} windows, and from 1,700 px on the inspector has its own 480 px beside it`);
  ok(wrong.length === 0, `${words}: from 1,100 px of page the tiers and the strata take a half, the next block and the payouts a quarter each, the cadence and the table two thirds, the hashrate and the nodes one; below that they stand in one column. The order is that of the document, and the first row is as it was`, wrong.slice(0, 4).join(' | '));
  ok(form.length === 0, `${words}: all eight columns of the table are whole at every width, in one line from 668 px of its own cell and in two below; the four fee cards stand side by side from 512 px of theirs, and two by two below`, form.join(' | '));
  ok(ill.length === 0, `${words}: in all of them, on both faces of the cadence and for one hour and six, every text is 12 px or larger, at least 4.5:1 and whole, no word lies on another or leaves its picture or its cell, controls are 24 px high, and nothing scrolls sideways`, ill.slice(0, 4).join(' | '));
  await ctx.close();
}));

/* ══ §3 · the heights ═════════════════════════════════════════════════════ */
/** Sixty transactions for five blocks: 22 rows of the table, where the usual twelve for two blocks are 12. */
const CROWD = Array.from({ length: 60 }, (_, i) => ({ n: 5_000 + i, block: 1 + Math.floor(i / 12), w: 24_000, rate: 900_000 - i * 1_000, tier: 'fast', seen: -300 + i }));
/** The same with four for a sixth block: the table gets higher at its end, and nothing over that changes. */
const NEXT = [...CROWD, ...Array.from({ length: 4 }, (_, i) => ({ n: 6_000 + i, block: 6, w: 24_000, rate: 100_000 - i, tier: 'normal', seen: -10 }))];
/** Something scrolls in the same frame as each change, as the ribbon can: by then a page that got too short has gone back, and no new size is reported yet. */
const early = () => { new MutationObserver(() => dispatchEvent(new Event('scroll'))).observe(document, { subtree: true, childList: true, characterData: true }); };
/** The page, or the window, whichever of the two scrolls. */
const scroll = async (page, by) => { await page.evaluate((by) => { document.querySelector('.mm').scrollBy(0, by); window.scrollBy(0, by); }, by); await pause(page, 60); };
const middle = async (page, cell) => scroll(page, await page.$eval(cell, (e) => { const r = e.getBoundingClientRect(); return (r.top + r.bottom - innerHeight) / 2; }));
const topOf = (page, sel) => page.$eval(sel, (e) => e.getBoundingClientRect().top);
const listed = async (page, n) => { await page.waitForFunction((n) => document.querySelectorAll('[data-mm-row]').length === n, n); await pause(page, 60); };
section('§3 · the heights — nothing under a cell moves when its data comes, fails or ages', ...[1440, 1000, 390, 320].map((width) => async ({ ok }) => {
  let go;
  const w = whole({ hold: new Promise((r) => { go = r; }) });
  const { ctx, page } = await full(w, { width });
  const tall = () => page.$$eval('.mm-c', (es) => es.map((e) => Math.round(e.getBoundingClientRect().height * 4) / 4));
  const seen = [];
  const look = async (name) => {
    for (const face of [2, 1]) { await press(page, seg('face', face)); await press(page, seg('span', face)); await pause(page); seen.push([`${name}, face ${face}`, await tall()]); }
  };
  await look('loading');
  go();
  await drawn(page);
  await look('here');
  const words = [await told(page, k('cad', 'median'), '2:09')];
  Object.assign(w, { rows: QROWS.map((r) => ({ ...r, w: r.w * 30 })), unlisted: 12_345, complete: null });
  words.push(await told(page, k('nodes', 'pool'), '12,357 tx · 12450.0 KB · may be in part', 6000));
  Object.assign(w, { queue: 'silent', chain: 'down', minutes: 'silent', past: 'silent', fees: 'out', record: 'out' });
  await again(page); await again(page, '/api/xmr/tip');
  await at(page, 125);
  words.push(await told(page, k('strata', 'own'), '12450.0 KB pending, by weight: the dot · pool list 2 m old, may be in part'));
  await look('a big pool, old and a part');
  await at(page, 151);
  words.push(await told(page, k('nx', 'pending'), '—'), await told(page, '[data-mm-nodes] .mm-note', 'the nodes last answered 2 m ago', 6000));
  await look('gone, 151 s old');
  await at(page, 15_000);
  words.push(await told(page, '[data-mm-none="strata"]', 'the record does not answer'));
  await look('four hours old');
  Object.assign(w, paying(H - 1, 740), { rows: undefined, unlisted: undefined, complete: undefined, queue: 'ok', chain: 'ok', t: T0 + 15_000, tiers: tiersAt(null, 3, 1, 1), minutes: [], past: { hours: [] }, fees: undefined, record: undefined });
  await at(page, 15_100); // a read that failed is made again a minute later
  words.push(await told(page, '[data-mm-payouts-of]', `740 payouts in ${fI(H - 1)}`, 9000), await told(page, '[data-mm-none="strata"]', 'nothing recorded in this time'));
  await look('back, and other figures');
  Object.assign(w, { rows: [], paid: { [H]: 38 }, known: {} });
  words.push(await told(page, '[data-mm-none="payouts"]', 'the amounts are not known here', 6000));
  await look('an empty pool');
  const moved = seen.flatMap(([name, h]) => h.flatMap((x, i) => (x === seen[0][1][i] ? [] : [`${CELLS[i]} ${x}, not ${seen[0][1][i]} (${name})`])));
  const went = words.join(' | ') === `2:09 | 12,357 tx · 12450.0 KB · may be in part | 12450.0 KB pending, by weight: the dot · pool list 2 m old, may be in part | — | the nodes last answered 2 m ago | the record does not answer | 740 payouts in ${fI(H - 1)} | nothing recorded in this time | the amounts are not known here`;
  ok(went && seen.length === 14 && moved.length === 0, `${width} px: while everything loads, once it is here, when it goes and ages, with a big pool that is old and a part, when it is back with other figures and when there is nothing, each cell is as high as at the first paint, on both faces`, went ? moved.slice(0, 5).join(' | ') : words.join(' | '));
  await ctx.close();
}), ...[[390, 844], [390, 844, early], [1000, 900], [1000, 900, early]].map(([width, height, init]) => async ({ ok }) => {
  // the table grows with the pool, and in one column the nodes are under it
  const w = world({ long: 100 }), { ctx, page } = await open(w, { width, height, init });
  page.setDefaultTimeout(9000);
  await ready(page); await listed(page, 12);
  const high = (sel) => page.$eval(sel, (e) => e.getBoundingClientRect().height), moved = [], grew = [];
  for (const end of [0, 1e5]) {
    if (end) {
      // the second time after the table was read and something was clicked: the page holds again once both are over, the click two frames and 0.4 s later
      await page.focus(`${row(4)} [data-mm-act]`);
      await page.evaluate(() => new Promise((over) => {
        document.activeElement.blur();
        document.querySelector('.mm-nodes').dispatchEvent(new MouseEvent('click', { bubbles: true }));
        requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(over, 450)));
      }));
    }
    await middle(page, '.mm-nodes'); await scroll(page, end);
    const from = await topOf(page, '.mm-nodes'), was = await high('.mm-table');
    for (const [rows, n] of [[CROWD, 22], [NEXT, 24], [QROWS, 12]]) { w.rows = rows; await listed(page, n); moved.push(await topOf(page, '.mm-nodes') - from); grew.push(await high('.mm-table') - was); }
  }
  if (width === 390) {
    // and the first row gets higher, because it has more to say than the line it keeps for that: the list is cut, and may be in part
    await middle(page, '.mm-strata');
    const from = await topOf(page, '.mm-strata'), was = await high('.mm-row');
    Object.assign(w, { unlisted: 4_010, complete: null });
    await page.waitForFunction(() => /first 12 of/.test(document.querySelector('.mm-row').textContent)); await pause(page, 60);
    moved.push(await topOf(page, '.mm-strata') - from); grew.push(await high('.mm-row') - was);
  }
  ok(moved.every((v) => Math.abs(v) < 1) && [0, 3].every((i) => grew[i] > 300 && grew[i + 1] > grew[i] + 90) && (width > 390 || grew[6] > 9), `${width} px${init ? ', and something scrolls in the same frame' : ''}: what is read stays where it is, also at the end of the page, and once the table was read and a click is over: the nodes while the table over them grows by ${Math.round(grew[0])} px with other rows, by ${Math.round(grew[1] - grew[0])} px at its end, and goes back${width > 390 ? '' : `, the strata while the first row gets ${Math.round(grew[6])} px higher`}`, say([moved, grew]));
  await ctx.close();
}), async ({ ok }) => {
  // while the table is read it holds itself, and the page is not to do the same once more
  const w = world({ long: 100 }), { ctx, page } = await open(w, { width: 390, height: 844 });
  page.setDefaultTimeout(9000);
  await ready(page); await listed(page, 12);
  const it = row(4), high = () => page.$eval('.mm-row', (e) => e.getBoundingClientRect().height);
  await middle(page, it);
  await page.focus(`${it} [data-mm-act]`); await pause(page, 60);
  const from = await topOf(page, it), was = await high();
  Object.assign(w, { unlisted: 4_010, complete: null });
  await page.waitForFunction(() => /first 12 of/.test(document.querySelector('.mm-row').textContent)); await pause(page, 60);
  const got = [await topOf(page, it) - from, await high() - was];
  ok(Math.abs(got[0]) < 1 && got[1] > 9, `390 px: and a row that is read in the table stays where it is while the first row gets ${Math.round(got[1])} px higher`, say(got));
  await ctx.close();
}, async ({ same }) => {
  const w = world({ long: 100, rows: CROWD }), { ctx, page } = await open(w, { width: 1440, height: 900 });
  await ready(page); await listed(page, 22);
  const high = [], look = async () => { await pause(page, 60); high.push(await page.$eval('.mm-table', (e) => Math.round(e.getBoundingClientRect().height))); };
  await look();
  w.queue = 'silent'; await again(page); await at(page, 151);
  const words = await told(page, '[data-mm-table-words]', 'no pool list for over 150 s');
  await look();
  for (const [i, width] of [390, 1440].entries()) { await page.setViewportSize({ width, height: 900 }); await at(page, 152 + i); await told(page, k('nx', 'elapsed'), `3:${13 + i}`); await look(); }
  same([words, high[0] > 900, high.slice(1)], ['no pool list for over 150 s', true, [high[0], 1177, high[0]]], 'a list that goes leaves the table as high as it was, and in another width as high as two groups are there');
  await ctx.close();
}, ...[[390, 844, 1], [390, 844, 45], [1000, 500, 1]].map(([width, height, rate]) => async ({ ok }) => {
  let got;
  do {
    const { ctx, page } = await open(world({ long: 100, rows: CROWD }), { width, height });
    await ready(page); await listed(page, 22);
    // in a page that scrolls itself, half of the button is the first thing in view
    await scroll(page, width === 390 ? await topOf(page, '.mm-nodes') - 260 : await page.evaluate(() => [...document.querySelectorAll('.mm-table [data-mm-open]')].at(-1).getBoundingClientRect().top - document.querySelector('.mm').getBoundingClientRect().top + 12));
    const cpu = await ctx.newCDPSession(page), slower = (rate) => cpu.send('Emulation.setCPUThrottlingRate', { rate });
    await slower(rate);
    // without a pointer and without the focus, as Safari sends a tap on a button. The frames are the browser's own, not the pinned clock's
    got = await page.evaluate(async () => {
      window.requestAnimationFrame = window.__nextFrame;
      const b = [...document.querySelectorAll('.mm-table [data-mm-open]')].at(-1), { top } = b.getBoundingClientRect(), at = window.__now();
      b.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
      await new Promise((drawn) => { new ResizeObserver(drawn).observe(b.closest('.mm-table')); });
      return [top, Math.round(window.__now() - at)];
    });
    await slower(1); await listed(page, 32);
    got.push(await page.$$eval('[data-mm-row]', (es) => es[22].getBoundingClientRect().top));
    await ctx.close();
  } while (rate > 1 && got[1] <= 500 && rate < 700 && (rate *= 2)); // a faster machine is slowed down more
  ok(got[0] > 0 && Math.abs(got[2] - got[0]) < 12 && (rate === 1 || got[1] > 500), `but what a reader asks for moves what is under it: the rows of \`+ 10 more\` come where the button was${width > 390 ? ', also when it is the first thing in view, which a browser would hold on to' : rate > 1 ? ', also with the CPU so slow that drawing them takes over 0.5 s' : ''}`, say([rate, ...got]));
}));

/* ══ §4 · the strata ══════════════════════════════════════════════════════ */
const GONE = [T0 - 1_280, T0 - 1_220];
/** The picture's scale: 22 px stand free over it and under it, and its right edge is at `end`: at the load the end of the newest minute, 40 s later. */
const strataAt = ({ w, h }, span, top, end = T0 + 40) => ({ x: (t) => w * (1 - (end - t) / span), y: (n) => h - 22 - (n / top) * (h - 44) });
/** Just inside and just outside of each tier's two edges, in the middle of every minute that was recorded: which tiers are there. */
const edges = async (page, span, top, end = T0 + 40) => {
  const { x, y } = strataAt(await size(page, 'strata'), span, top, end), pts = [], want = [];
  for (const t of MINUTES.filter((t) => t + 30 > end - span && !GONE.includes(t))) {
    const b = minuteOf(t).bytes;
    let n = 0;
    for (const i of [3, 2, 1, 0]) { pts.push([x(t + 30), y(n) - 0.3], [x(t + 30), y((n += b[i])) + 0.3]); want.push([i], [i]); }
    pts.push([x(t + 30), y(n) - 0.3], [x(t + 30), y(0) + 0.3]); want.push([], []);
  }
  const got = await holds(page, 'strata', '[data-mm-band]', pts);
  return { n: pts.length / 10, bad: got.flatMap((g, i) => (g.join() === want[i].join() ? [] : [`${pts[i].map((v) => v.toFixed(1))}: ${g} not ${want[i]}`])) };
};
/** Each gap: its left edge, its width, its top, its height, and whether it is hatched. */
const gapsIn = (page) => page.$$eval('.mm-strata [data-mm-gap]', (es) => es.map((e) => { const s = getComputedStyle(e); return [parseFloat(s.left), parseFloat(s.width), parseFloat(s.top), parseFloat(s.height), s.backgroundImage.startsWith('repeating-linear-gradient')]; }));
section('§4 · the fee strata — what was recorded, minute by minute', async ({ ok, same }) => {
  const w = whole({ minutes: MINUTES.filter((t) => !GONE.includes(t)).map((t) => poolRow(t)) });
  const { ctx, page } = await full(w);
  await drawn(page);
  const names = await page.$$eval('[data-mm-band]', (es) => es.map((e) => [e.dataset.mmBand, e.dataset.tier]));
  const hour = await edges(page, 3_600, 600_000);
  ok(say(names) === say(TIERS.map((t, i) => [t, String(3 - i)])) && hour.n === 58 && hour.bad.length === 0, 'in each of the 58 minutes of the hour every tier is as high as its bytes, to a third of a pixel: the fastest on the ground, then fast, normal and slow; the scale ends at twice the median', `${hour.n} minutes, ${hour.bad.slice(0, 3).join(' | ')} ${say(names)}`);

  // two minutes are missing, one after the other
  const { w: W, h } = await size(page, 'strata'), { x, y } = strataAt({ w: W, h }, 3_600, 600_000);
  const from = x(GONE[0]), to = x(GONE[1] + 60);
  const gaps = await gapsIn(page);
  ok(gaps.length === 1 && near(gaps[0][0], from, 0.05) && near(gaps[0][1], (W * 120) / 3_600, 0.05) && near(gaps[0][2], 22, 0.05) && near(gaps[0][3], h - 44, 0.05) && gaps[0][4], 'two minutes that are missing are one gap, two minutes wide, hatched from the top of the scale to its ground', say([gaps, from, to - from]));
  // a block came in it: its line is a px wide, so it is looked for where it would be
  const came = CAME.filter((t) => t >= GONE[0] && t < GONE[1] + 60).map(x);
  const inGap = [...came, ...Array.from({ length: 12 }, (_, i) => from + 0.6 + (i * (to - from - 1.2)) / 11)].flatMap((a) => Array.from({ length: 60 }, (_, j) => [a, 22.6 + (j * (h - 45.2)) / 59]));
  const crossed = [...(await holds(page, 'strata', 'path', inGap)), ...(await holds(page, 'strata', 'path', inGap, true))].filter((g) => g.length);
  const dash = lines((await path(page, '.mm-strata .mm-dash')).replace(/H(\S+?)(?=M|$)/g, (_, b) => `L${b} 0`));
  ok(came.length > 0 && crossed.length === 0 && dash.length === 2 && near(dash[0][1][0], from, 0.02) && near(dash[1][0][0], to, 0.02), 'nothing is drawn across it: no tier, no edge, no block, and not the line at the median either', `${came.length} came in it, ${crossed.length} of ${2 * inGap.length} points, ${say(dash)}`);
  ok(dash.every(([[, a]]) => near(a, y(300_000), 0.02)) && dash[0][0][0] === 0 && near(dash[1][1][0], W, 0.02) && (await text(page, plot('strata'))).includes('median 300.0 KB'), 'the dashed line stands at the median and says so', say([dash, y(300_000)]));
  same([await text(page, '.mm-strata .mm-note'), await page.$$eval(`${plot('strata')} .mm-w`, (es) => es.map((e) => e.textContent).filter((t) => / KB$/.test(t)))], ['2 minutes not recorded', ['600 KB', 'median 300.0 KB']], 'under its heading the cell says how much is missing');

  // the blocks of the hour
  const inHour = CAME.flatMap((t, i) => (t >= T0 + 40 - 3_600 ? [[H - i, t]] : [])).reverse();
  const hairs = (await path(page, '.mm-strata .mm-hair')).split('M').slice(1).map((m) => m.split(/[ V]/).map(Number));
  ok(hairs.length === inHour.length && hairs.every(([a, b, c], i) => near(a, x(inHour[i][1]), 0.02) && b === 18 && near(c, inHour[i][1] >= GONE[0] && inHour[i][1] < GONE[1] + 60 ? 22 : h - 22, 0.02)), `each of the ${inHour.length} blocks of that hour has a thin line at its miner's time; the line of one that came in the gap ends over it`, say([hairs.slice(0, 3), hairs.length]));
  let last = -99;
  const room = inHour.filter(([, t]) => x(t) - last >= 40 && x(t) <= W - 34 && (last = x(t))).map(([n]) => `·${String(n).slice(-3)}`);
  const labels = await page.$$eval(`${plot('strata')} .mm-w`, (es) => es.map((e) => e.textContent).filter((t) => t.startsWith('·')));
  ok(room.length > 5 && room.length < inHour.length && say(labels) === say(room), 'and the last three digits of its height, where there are 40 px for them', say([labels, room]));

  // the page's own newest answer
  const dot = async (words) => [await told(page, k('strata', 'own'), words), await circle(page, '.mm-strata .mm-own')];
  const one = await dot('415.0 KB pending now, by weight: the dot');
  w.rows = QROWS.slice(0, 6);
  const two = await dot('255.0 KB pending now, by weight: the dot');
  ok([[one, 415_000], [two, 255_000]].every(([[t, [cx, cy]], n]) => t === `${fKB(n)} KB pending now, by weight: the dot` && near(cx, W - 4, 0.01) && near(cy, y(n), 0.02)), "the dot at the right edge is the weight of this page's own newest answer, and moves with the next one", say([one, two]));
  same(await text(page, '.mm-strata .mm-gl'), "The record is in bytes, the median and the dot in weight. The fastest tier lies lowest, because it is mined first. Each thin line is a block, by its miner's clock. Times are UTC.", 'the caption tells the bytes of the record from the weight of the median and the dot, and whose clock the lines go by');

  // six hours
  await page.click(seg('span', 2));
  await page.waitForFunction((n) => document.querySelector('.mm-strata [data-mm-gap]').getBoundingClientRect().width < n, 6);
  const six = await edges(page, 21_600, 600_000), wide = await page.$eval('.mm-strata [data-mm-gap]', (e) => e.getBoundingClientRect().width);
  ok(six.n === 358 && six.bad.length === 0 && near(wide, (W * 120) / 21_600, 0.05), 'the switch shows six hours the same way: 358 minutes, and a gap of two', `${six.n}, ${wide}, ${six.bad.slice(0, 3).join(' | ')}`);
  await ctx.close();
}, async ({ ok }) => {
  // a minute is recorded once it is over, and reaches a reader another one later
  const { ctx, page } = await full(whole({ minutes: MINUTES.filter((t) => !GONE.includes(t)).map((t) => poolRow(t)) }));
  await drawn(page);
  await at(page, 100);
  await told(page, k('nx', 'elapsed'), '2:21');
  await pause(page);
  const s = await size(page, 'strata'), end = T0 + 120, { x } = strataAt(s, 3_600, 600_000, end), hour = await edges(page, 3_600, 600_000, end), [gap, ...more] = await gapsIn(page);
  const empty = await holds(page, 'strata', '[data-mm-band], .mm-edge', [T0 + 45, T0 + 80, T0 + 115].flatMap((t) => Array.from({ length: 30 }, (_, i) => [x(t), 23 + (i * (s.h - 46)) / 29])));
  const box = await page.$eval(plot('strata'), (e) => { const r = e.getBoundingClientRect(); return [r.x, r.y + r.height / 2]; });
  await page.mouse.move(box[0] + x(MIN + 30), box[1]); await done(page);
  const { words } = await heard(page, 'strata'), mark = await page.$eval('.mm-strata .mm-here', (e) => ['left', 'width'].map((a) => parseFloat(getComputedStyle(e)[a])));
  ok(hour.n === 57 && hour.bad.length === 0 && more.length === 0 && near(gap[0], x(GONE[0]), 0.05) && near(gap[1], (s.w * 120) / 3_600, 0.05) && empty.every((g) => !g.length) && words === minuteSays.head && near(mark[0], x(MIN), 0.05) && near(mark[1], s.w / 60, 0.05), 'a hundred seconds on, before the newest minutes are here: their place at the right is empty, each minute and the gap stand where their time is, and a pointer reads out and marks the minute it points at', say([hour.n, hour.bad.slice(0, 2), gap, x(GONE[0]), empty.filter((g) => g.length).length, words, mark, x(MIN)]));
  await ctx.close();
}, async ({ same }) => {
  const high = T0 - 1_820, big = { bytes: [500_000, 150_000, 100_000, 50_000], txs: [9, 9, 9, 9] };
  const w = whole({ minutes: MINUTES.map((t) => (t === high ? poolRow(t, big) : poolRow(t))) });
  const { ctx, page } = await full(w);
  await drawn(page);
  const s = await size(page, 'strata'), { x, y } = strataAt(s, 3_600, 800_000);
  const got = await holds(page, 'strata', '[data-mm-band]', [[x(high + 30), 22.3], [x(high + 30), 21.7], [x(high + 30), y(300_000) + 0.3], [x(high + 30), y(300_000) - 0.3]]);
  same([got, await page.$$eval(`${plot('strata')} .mm-w`, (es) => es.map((e) => e.textContent).filter((t) => / KB$/.test(t))), near(Number((await path(page, '.mm-strata .mm-dash')).match(/^M0 (\S+)H/)[1]), y(300_000), 0.02)], [[[0], [], [1], [0]], ['800 KB', 'median 300.0 KB'], true], 'a peak above twice the median sets the scale: it reaches just up to its top, and the line at the median lies lower');
  await ctx.close();
});

/* ══ §5 · the next block ══════════════════════════════════════════════════ */
section('§5 · the next block — the ring, the dial and the heartbeat', async ({ ok, same }) => {
  // the newest block came at the load, so the clock's seconds are its age
  const w = whole({ over: { ...over, [H]: { ...over[H], timestamp: T0 } }, rows: [] });
  const { ctx, page } = await full(w);
  await page.waitForSelector('[data-mm-needle]', { state: 'attached' });
  /** The hundredths of the ring's round, from the top clockwise, that the line of `sel` covers. */
  const round = Array.from({ length: 100 }, (_, i) => (i + 0.5) / 100);
  const covers = (sel) => page.$eval('.mm-ring svg', (svg, [sel, round]) => {
    const q = svg.createSVGPoint(), e = svg.querySelector(sel);
    return e ? round.map((p) => { q.x = 52 + 46 * Math.sin(2 * Math.PI * p); q.y = 52 - 46 * Math.cos(2 * Math.PI * p); return e.isPointInStroke(q); }) : round.map(() => false);
  }, [sel, round]);
  // a block comes every 2:03 on average: one of ten within −ln 0.9 of that, nine of ten within −ln 0.1
  const [lo, hi] = [0.9, 0.1].map((q) => (-Math.log(q) * SP) / 360);
  const along = (v, r) => [100 - r * Math.cos(Math.PI * v), 92 - r * Math.sin(Math.PI * v)];
  const bad = [];
  for (const [s, weight, words, late] of [[0, 0, '0%', false], [123, 300_000, '100%', false], [124, 300_000, '100%', true], [360, 600_000, '200%', true], [1_000, 930_000, '310%', true]]) {
    w.rows = rowsOf(weight / 30_000, 1, 1, 30_000, 900_000, 'fast');
    await at(page, s);
    const got = [await told(page, k('nx', 'elapsed'), fClk(s)), await told(page, k('nx', 'pending'), words)];
    await told(page, k('nx', 'mean'), '2:03 · over 44 blocks');
    const ring = await covers('.mm-ra'), span = await covers('.mm-rp');
    const [x0, y0, x1, y1] = (await path(page, '[data-mm-needle]')).match(/^M(\S+) (\S+)L(\S+) (\S+)$/).slice(1).map(Number);
    const [x, y] = along(Math.min(1, weight / 600_000), 50);
    if (say(got) !== say([fClk(s), words])) bad.push(`${s} s: says ${got}`);
    if (ring.some((on, i) => on !== (round[i] < s / 360))) bad.push(`${s} s: ring to ${ring.lastIndexOf(true)}`);
    if (Boolean(await page.$('.mm-ra[data-late]')) !== late) bad.push(`${s} s: late is not ${late}`);
    if (span.some((on, i) => on !== (round[i] > lo && round[i] < hi))) bad.push(`${s} s: span ${span.indexOf(true)} to ${span.lastIndexOf(true)}`);
    if (x0 !== 100 || y0 !== 92 || !near(x1, x, 0.01) || !near(y1, y, 0.01) || y1 > 92) bad.push(`${weight}: needle to ${x1} ${y1}, not ${x} ${y}`);
  }
  ok(bad.length === 0, 'at 0, at the mean of 2:03, at six minutes and beyond, with 0, 1, 2 and 3.1 medians pending: the ring goes as far as the time since the newest block, its span from 0:13 to 4:43, and the needle from the left end to the right one, where it stays', bad.slice(0, 4).join(' | '));
  const [m0, n0, m1, n1] = (await path(page, '[data-mm-mark]')).match(/^M(\S+) (\S+)L(\S+) (\S+)$/).slice(1).map(Number), [a, b] = [along(wOf(H) / 600_000, 77), along(wOf(H) / 600_000, 86)];
  ok(near(m0, a[0], 0.01) && near(n0, a[1], 0.01) && near(m1, b[0], 0.01) && near(n1, b[1], 0.01), "the pale mark stands at the last block's weight", say([m0, n0, m1, n1, a, b]));
  const rows = async () => Object.fromEntries(await page.$$eval('.mm-nx .mm-rows dd, .mm-nx .mm-dw [data-mm-k]', (es) => es.map((e) => [e.dataset.mmK, e.textContent])));
  same([await rows(), (await page.$$eval('.mm-nx .mm-gl', (es) => es.map((e) => e.textContent)))], [{ pending: '310%', weight: '3.0%', last: '1:21', mean: '2:03 · over 44 blocks', half: '1:25', most: '0:13–4:43' }, ['past the lip a miner pays to grow the block', 'The wait has no memory: five minutes without a block are ordinary.']], 'the last interval, the mean and from how many blocks it is, half of all, eight of ten; and what the lip is');
  same([await page.$$eval('.mm-nx .mm-dw', (es) => es.map((e) => e.textContent)), await page.$eval('.mm-nx .mm-dials', (e) => Math.round(e.nextElementSibling.getBoundingClientRect().top - e.getBoundingClientRect().bottom))], [['pending 310%', 'last block 3.0%', 'of the median'], 8], 'under the dial stands whose figures these are and of what, and right under it what the lip is, however high the cell');

  /** The heartbeat's spikes at a time, against the blocks of the twenty minutes before it. */
  const spikes = async (s) => {
    const { w: W } = await size(page, 'beats'), pts = lines(await path(page, '.mm-beat'))[0], base = pts[0][1];
    const foot = await page.$eval(plot('beats'), (e) => Math.min(...[...e.querySelectorAll('.mm-w')].map((x) => x.getBoundingClientRect().top)) - e.querySelector('svg').getBoundingClientRect().top);
    const came = [T0, ...CAME.slice(1)].map((t, i) => [txsOf(H - i), T0 + s - t]).filter(([, age]) => age <= 1_200).reverse();
    const wrong = came.filter(([txs, age], i) => !near(pts[3 + 5 * i]?.[0], (W - 4) * (1 - age / 1_200), 0.02) || !near(pts[3 + 5 * i][1], base - Math.sqrt(txs / 100) * (base - 6), 0.02));
    return { n: came.length, wrong: wrong.length + Math.abs(pts.length - 2 - 5 * came.length) + Number(Math.max(...pts.map(([, y]) => y)) >= foot), d: say(pts) };
  };
  const then = await spikes(1_000);
  await settled(page);
  await calm(page);
  await count(page);
  const beats = [then];
  for (const s of [1_001, 1_002, 1_003]) { await at(page, s); await told(page, k('nx', 'elapsed'), fClk(s)); beats.push(await spikes(s)); }
  const { raf } = await frames(page, 300);
  ok(beats.every((q) => q.n > 1 && q.wrong === 0) && new Set(beats.map((q) => q.d)).size === 4 && raf === 0, 'the heartbeat has a spike for each block of the last twenty minutes, at its time and as high as the square root of its number of transactions, and none runs into the words under it; it moves with each second and asks for no animation frame', say([beats.map((q) => [q.n, q.wrong]), raf]));

  // no pool list: no needle, and nothing that reads 0
  w.queue = 'unlisted';
  await again(page);
  await at(page, 1_160);
  const gone = [await told(page, k('nx', 'pending'), '—'), await page.$$eval('[data-mm-needle], .mm-gh', (es) => es.length), Boolean(await page.$('[data-mm-mark]'))];
  same([gone, await told(page, k('nx', 'elapsed'), '19:20'), (await covers('.mm-ra')).every(Boolean), (await spikes(1_160)).wrong], [['—', 0, true], '19:20', true, 0], 'without a pool list the dial has no needle and its figure is an em-dash, while the ring and the heartbeat go on');
  await ctx.close();
});

/* ══ §6 · the payouts ═════════════════════════════════════════════════════ */
section('§6 · the payouts — an area for each amount', async ({ ok, same }) => {
  const amounts = amountsOf(38).sort((a, b) => b - a), seen = [];
  for (let i = 0; i < 2; i++) {
    const { ctx, page } = await full(whole());
    await drawn(page);
    seen.push({ ...(await size(page, 'payouts')), all: await bubbles(page), d: await page.$$eval('.mm-bub', (es) => es.map((e) => e.getAttribute('d')).join()), words: [await text(page, '[data-mm-payouts-of]'), await text(page, k('pay', 'who')), await text(page, k('pay', 'sum')), await text(page, '.mm-pay .mm-gl')], mark: Boolean(await page.$('.mm-pay .mm-by .mm-pip')) });
    await ctx.close();
  }
  const [{ all, w: W, h, d, words, mark }, again_] = seen, per = sum(all.map((b) => b.r ** 2)) / sum(amounts);
  const off = all.filter((b, i) => !near(b.r, Math.sqrt(amounts[i] * per), 0.012)), clash = all.flatMap((a, i) => all.slice(i + 1).filter((b) => Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 0.02)), out = all.filter((b) => b.x - b.r < 7.98 || b.y - b.r < 7.98 || b.x + b.r > W - 7.98 || b.y + b.r > h - 7.98);
  ok(all.length === 38 && off.length + clash.length + out.length === 0, '38 bubbles for 38 payouts: their areas are to each other as the amounts, none lies on another, and all are inside, 8 px from the sides', say([all.length, off.length, clash.length, out.length]));
  ok(d === again_.d, 'another load of the same block draws the same picture');
  same([words, mark], [[`38 payouts in ${fI(PAID)}`, "Birch · claimed · the pool's own list", `${(sum(amounts) / 1e12).toFixed(4)} XMR in all`, 'Coinbase payouts are the only output amounts that Monero shows. Other pools pay later, out of their own wallet, in ordinary transactions with hidden amounts.'], true], 'how many and in which block, whose it is with its mark, the sum, and how other pools pay');
}, async ({ same }) => {
  const got = [];
  for (const amounts of ['missing', null, amountsOf(37), amountsOf(38).map((a, i) => (i ? a : -a))]) {
    const w = whole(paying(PAID, 38, amounts));
    if (amounts === 'missing') delete w.known[`tx/${coinbaseOf(PAID)}`].coinbase_outputs;
    const { ctx, page } = await full(w);
    got.push([await told(page, '[data-mm-none="payouts"]', 'the amounts are not known here', 12_000), await page.$$eval('.mm-bub', (es) => es.length), await text(page, '[data-mm-payouts-of]'), await text(page, k('pay', 'sum'))]);
    await ctx.close();
  }
  same(got, Array(4).fill(['the amounts are not known here', 0, `38 payouts in ${fI(PAID)}`, '— XMR in all']), 'without the amounts, with a list that is short and with one that is not of amounts there is the number of payouts, no bubble, and the words for it');
}, async ({ same }) => {
  const w = whole(), key = `tx/${coinbaseOf(PAID)}`, good = w.known[key];
  w.known[key] = 500;
  const { ctx, page, log } = await full(w);
  log.lookups = true;
  const ASK = '[data-mm-ask="payouts"]', button = `${ASK} button`;
  const said = [await told(page, ASK, 'read them againthe read of its payouts failed · again in 15 s', 12_000), await page.$$eval('.mm-bub', (es) => es.length)];
  w.known[key] = good;
  await press(page, button);
  await at(page, 14);
  await told(page, ASK, 'read them againthe read of its payouts failed · again in 1 s');
  await press(page, button);
  const early = w.asked.length;
  await at(page, 15);
  await told(page, ASK, 'read them againthe read of its payouts failed');
  await press(page, button);
  await drawn(page);
  same([said, early, w.asked, (await bubbles(page)).length], [['read them againthe read of its payouts failed · again in 15 s', 0], 2, [`block/${PAID}`, key, key], 38], 'a read that failed says so and has no bubble; its button works after 15 s and not before, and asks for no more than what is missing');
  await ctx.close();
});

/** What the cell says of its block, and how many bubbles it has. */
const PAYS = '[data-mm-payouts-of]', paidSays = async (page) => [await text(page, PAYS), await text(page, k('pay', 'who')), await text(page, k('pay', 'sum')), (await bubbles(page)).length];
const FIVE = `${(sum(amountsOf(5)) / 1e12).toFixed(4)} XMR in all`;
/** What was looked up so far. A block that has just come is read as well: for its audit, as ever. */
const asked = (w) => w.asked.filter((x) => ![H + 1, H + 2].some((h) => x === `block/${h}`));
/** The chain has another block at that height, which pays five outputs. The recorder keeps the row of the first one. */
const OTHER = 'cd'.repeat(32), replace = (w, head) => {
  w.known[`tx/${OTHER}`] = { ...coinbaseIn(PAID, 5), txid: OTHER, coinbase_outputs: amountsOf(5) };
  Object.assign(w, { head, over: { ...w.over, [PAID]: { ...w.over[PAID], hash: 'ab'.repeat(32), miner_tx_hash: OTHER } } });
};
section(null, async ({ same }) => {
  const w = whole({ blockDelay: 1_200 }), { ctx, page } = await full(w);
  await drawn(page);
  replace(w, H + 1);
  const got = [await told(page, PAYS, `— payouts in ${fI(PAID)}`, 9000), await text(page, '[data-mm-none="payouts"]'), await paidSays(page)];
  await told(page, PAYS, `5 payouts in ${fI(PAID)}`, 9000);
  await page.waitForSelector('.mm-bub[d*="M"]', { state: 'attached' });
  got.push(await paidSays(page), asked(w).slice(2));
  same(got, [`— payouts in ${fI(PAID)}`, 'reading the amounts', [`— payouts in ${fI(PAID)}`, 'unattributed', '— XMR in all', 0], [`5 payouts in ${fI(PAID)}`, 'unattributed', FIVE, 5], [`block/${PAID}`, `tx/${OTHER}`]], 'once the chain has another block at that height nothing of the one that is gone is left standing: an em-dash and no bubble while the new one is read, once, and then what that one paid');
  await ctx.close();
}, async ({ same }) => {
  const w = whole(), key = `tx/${coinbaseOf(PAID)}`, ASK = '[data-mm-ask="payouts"]', FAILED = 'read them againthe read of its payouts failed';
  w.known[key] = 500;
  const { ctx, page, log } = await full(w);
  log.lookups = true;
  await told(page, ASK, `${FAILED} · again in 15 s`, 12_000);
  // by now it could be asked again. One block more has come, and the same one is at that height
  await at(page, 20);
  const got = [await told(page, ASK, FAILED)];
  w.head = H + 1;
  await page.waitForRequest((r) => r.url().endsWith(`/block/${H + 1}`));
  await pause(page, 300);
  got.push(await text(page, ASK), asked(w));
  replace(w, H + 2);
  await told(page, PAYS, `5 payouts in ${fI(PAID)}`, 9000);
  await page.waitForSelector('.mm-bub[d*="M"]', { state: 'attached', timeout: 2000 }).catch(() => {});
  got.push(await paidSays(page), asked(w).slice(2));
  same(got, [FAILED, FAILED, [`block/${PAID}`, key], [`5 payouts in ${fI(PAID)}`, 'unattributed', FIVE, 5], [`block/${PAID}`, `tx/${OTHER}`]], 'a read that failed is not made again because a newer block has come, but it is once the chain has another block at that height');
  await ctx.close();
}, async ({ same }) => {
  const [chain, comes] = promise(), w = whole({ wait: { chain } }), ASK = '[data-mm-ask="payouts"]', FAILED = 'read them againthe read of its payouts failed · again in 15 s';
  w.known[`block/${PAID}`] = 500;
  const { ctx, page, log } = await full(w);
  log.lookups = true;
  const got = [await told(page, ASK, FAILED, 12_000), await page.$(`.mm-rib [data-key="${H}"]`)];
  comes();
  await page.waitForSelector(`.mm-rib [data-key="${H}"]`);
  await pause(page, 300);
  got.push(await text(page, ASK), asked(w));
  delete w.known[`block/${PAID}`];
  replace(w, H + 1);
  await told(page, PAYS, `5 payouts in ${fI(PAID)}`, 9000);
  await page.waitForSelector('.mm-bub[d*="M"]', { state: 'attached', timeout: 2000 }).catch(() => {});
  got.push(await paidSays(page), asked(w).slice(1));
  same(got, [FAILED, null, FAILED, [`block/${PAID}`], [`5 payouts in ${fI(PAID)}`, 'unattributed', FIVE, 5], [`block/${PAID}`, `tx/${OTHER}`]], 'nor is one that failed before anybody knew how far the chain is, when that comes; but it is once the chain has another block there');
  await ctx.close();
}, async ({ same }) => {
  const [chain, comes] = promise(), [block, send] = promise(), w = whole({ wait: { chain, [`block/${PAID}`]: block } }), { ctx, page } = await full(w);
  await page.waitForRequest((r) => r.url().endsWith(`/block/${PAID}`));
  comes();
  await page.waitForSelector(slab(PAID));
  await press(page, slab(PAID));
  await page.waitForSelector('[data-mm-insp="block"]');
  await answers(page, w, 1);
  const got = [asked(w)];
  send();
  got.push(await told(page, PAYS, `38 payouts in ${fI(PAID)}`, 9000), asked(w).filter((x) => x === `block/${PAID}`).length);
  same(got, [[`block/${PAID}`], `38 payouts in ${fI(PAID)}`, 1], 'and one that is on its way when that comes is not made a second time, for the payouts or for a reader who opens that block');
  await ctx.close();
}, async ({ same }) => {
  // the block is there, and a reader opens it once the answer has come and before React has drawn anything with it
  const [chain, comes] = promise(), w = whole({ wait: { chain } }), { ctx, page } = await full(w, { init: `(${((path, sel) => {
    const f = window.fetch;
    window.fetch = async (...a) => {
      const r = await f(...a);
      if (!String(a[0]).endsWith(path)) return r;
      const said = await r.json();
      while (!document.querySelector(sel)) await new Promise(window.__nextFrame);
      const open = async () => { for (let i = 0; i < 30; i++) await null; document.querySelector(sel).click(); };
      return { ok: true, status: 200, json: async () => { void open(); return said; } };
    };
  }).toString()})(${JSON.stringify(`/block/${PAID}`)}, ${JSON.stringify(slab(PAID))})` });
  await page.waitForFunction((x) => window.__rq.some(([u]) => u.endsWith(x)), `/block/${PAID}`);
  comes();
  await page.waitForSelector('[data-mm-insp="block"]');
  same([await told(page, PAYS, `38 payouts in ${fI(PAID)}`, 9000), await told(page, '[data-mm-insp] [data-mm-i="hash"]', hashOf(PAID)), asked(w).filter((x) => x === `block/${PAID}`).length], [`38 payouts in ${fI(PAID)}`, hashOf(PAID), 1], 'nor is one whose answer is here by then, when a reader opens that block before the page has drawn it');
  await ctx.close();
}, async ({ same }) => {
  // the record says 38, but the block that stands there now pays its miner alone
  const w = whole({ paid: { [PAID]: 38, [H - 9]: 12 }, known: { ...paying(PAID, 1, [6.02e11]).known, ...paying(H - 9, 12).known } }), { ctx, page } = await full(w);
  await page.waitForSelector('.mm-bub[d*="M"]', { state: 'attached' });
  same([await paidSays(page), w.asked], [[`12 payouts in ${fI(H - 9)}`, '— · miner not known here', `${(sum(amountsOf(12)) / 1e12).toFixed(4)} XMR in all`, 12], [`block/${PAID}`, `tx/${coinbaseOf(PAID)}`, `block/${H - 9}`, `tx/${coinbaseOf(H - 9)}`]], 'a recorded block whose place another one has taken that pays its miner alone is passed over for the next one with payouts');
  await ctx.close();
}, async ({ same }) => {
  // the node that is asked still knows the block, and says that it is not in the chain
  const w = whole(), { ctx, page, log } = await full(w);
  log.lookups = true;
  w.known[`block/${PAID}`] = { ...blockOf(PAID), ...over[PAID], orphan: true };
  same([await told(page, '[data-mm-ask="payouts"]', 'read them againthe read of its payouts failed · again in 15 s', 12_000), (await bubbles(page)).length, w.asked], ['read them againthe read of its payouts failed · again in 15 s', 0, [`block/${PAID}`]], 'and a block that the node has dropped gives no payouts: the read counts as failed');
  await ctx.close();
});

/* ══ §7 · the cadence and the new coins ═══════════════════════════════════ */
section('§7 · the cadence and the new coins — against a reckoning of this file\'s own', async ({ ok, same }) => {
  const { ctx, page } = await full(whole());
  await drawn(page);
  const s = await size(page, 'cadence'), ground = s.h - 22, Y = (v) => ground - (v / 520) * (ground - 10), each = (s.w - 44) / 99;
  const bars = (await page.$$eval('.mm-cad .mm-iv', (es) => es.map((e) => [e.dataset.long === '1', e.getAttribute('d')]))).flatMap(([long, d]) => [...d.matchAll(/M(\S+) (\S+)V(\S+)h(\S+)V(\S+)Z/g)].map(([, x, y0, y, w]) => ({ long, x: Number(x) + Number(w) / 2, y0: Number(y0), y: Number(y), w: Number(w) }))).sort((a, b) => a.x - b.x);
  const want = [...TOOK].reverse().flatMap((v, i) => (v > 0 ? [{ long: v > 300, x: 44 + (i + 0.5) * each, y: Y(v) }] : []));
  ok(bars.length === 98 && want.length === 98 && bars.every((b, i) => b.long === want[i].long && near(b.x, want[i].x, 0.02) && near(b.y, want[i].y, 0.02) && b.y0 === ground && b.w > 0 && b.w < each), "the last 99 intervals: each block's bar stands in its place, as high as its time after the one before; only the one over five minutes is bright, not the one of just five, and the one whose clock is behind has none", say([bars.length, bars.filter((b) => b.long).length, bars[0], want[0]]));
  const mean = sum(TOOK) / 99, last = TOOK.slice(0, 30), m30 = sum(last) / 30, se2 = (2 * Math.sqrt(sum(last.map((v) => (v - m30) ** 2)) / 29)) / Math.sqrt(30), clk = (v) => fClk(Math.round(v));
  const band = await page.$eval('.mm-std', (e) => ['x', 'width', 'y', 'height'].map((a) => Number(e.getAttribute(a)))), aim = (await path(page, '[data-mm-target]')).match(/^M44 (\S+)H(\S+)$/).slice(1).map(Number);
  ok(near(band[0], s.w - 30 * each, 0.02) && near(band[1], 30 * each, 0.02) && near(band[2], Y(m30 + se2), 0.02) && near(band[3], Y(m30 - se2) - Y(m30 + se2), 0.02) && near(aim[0], Y(120), 0.02) && aim[1] === s.w, 'the band is the mean of the last thirty with twice its standard error, over their thirty places, and the dashed line the target of 2:00', say([band, aim, m30, se2]));
  const sums = async () => Object.fromEntries(await page.$$eval('.mm-cad [data-mm-k]', (es) => es.map((e) => [e.dataset.mmK, e.textContent])));
  same(await sums(), { median: clk([...TOOK].sort((a, b) => a - b)[49]), mean: clk(mean), over: '1', longest: '8:40', caption: `Dashed: the target, 2:00. Band: the mean of the last 30, ${clk(m30)}, with twice its standard error, ±${clk(se2)}. Past five minutes a bar is brighter.` }, 'median, mean, how many over five minutes and the longest; and in words what is dashed and what the band is');

  // the one whose clock is behind has no bar, and can be read out all the same
  await page.hover(plot('cadence'), { position: { x: 44 + 58.5 * each, y: 40 } });
  same(await told(page, point('cadence'), `block ${fI(H - 40)} · −0:12 · its clock is behind that of the one before`), `block ${fI(H - 40)} · −0:12 · its clock is behind that of the one before`, 'where a clock is behind, the time reads `−0:12` and says why');

  // the new coins
  await page.click(seg('face', 2));
  await page.waitForSelector('.mm-stair');
  const e = await size(page, 'emission'), floor = e.h - 22, right = e.w - 6;
  const steps = TOOK.slice(0, 30).map((t, i) => ({ h: H - i, t, coins: H - i === H - 2 ? 0 : 6e11 - lost(H - i) })).reverse(), coins = sum(steps.map((q) => q.coins)), up = (floor - 10) / (coins + 6e11);
  let x = 44, y = floor;
  const at_ = steps.map((q) => { const from = x; x += (q.t / sum(TOOK.slice(0, 30))) * (right - 44); return { ...q, from, x, y: (y -= q.coins * up) }; });
  const line = (await path(page, '.mm-stair')).match(/[MHV][^MHV]+/g).slice(1).map((c) => [c[0], Number(c.slice(1))]), H_ = line.filter(([c]) => c === 'H').map(([, v]) => v), V_ = line.filter(([c]) => c === 'V').map(([, v]) => v), kept = at_.filter((q) => q.coins);
  ok(H_.length === 30 && V_.length === 29 && H_.every((v, i) => near(v, at_[i].x, 0.02)) && V_.every((v, i) => near(v, kept[i].y, 0.02)), 'the last thirty blocks are stairs: each tread as long as the wait, each riser as high as the new coins, a quarter lower for the block that gave up a quarter', say([H_.length, V_.length, H_[0], at_[0].x, V_[0], kept[0].y]));
  const none = at_.find((q) => !q.coins), [box, ...more] = await page.$$eval('.mm-cad .mm-gap', (es) => es.map((g) => { const c = getComputedStyle(g); return [Number(g.dataset.mmGap), ...['left', 'top', 'width', 'height'].map((a) => parseFloat(c[a])), c.backgroundImage.startsWith('repeating-linear-gradient')]; }));
  ok(more.length === 0 && box[0] === H - 2 && box[5] && near(box[1], none.from, 0.05) && near(box[2], none.y - 6e11 * up, 0.05) && near(box[3], none.x - none.from, 0.05) && near(box[4], floor - none.y + 6e11 * up, 0.05), 'the one without a fee row has no riser: its whole step is hatched, over its own wait, from the ground up to where 0.6 XMR would lead', say([box, none]));
  await page.hover(plot('emission'), { position: { x: (none.from + none.x) / 2, y: 60 } });
  same([await told(page, point('emission'), `block ${fI(H - 2)} · — XMR, its fees are not recorded · after ${clk(none.t)}`), await page.$$eval(`${plot('emission')} .mm-w`, (es) => es.filter((e) => e.offsetLeft < 44).map((e) => e.textContent))], [`block ${fI(H - 2)} · — XMR, its fees are not recorded · after ${clk(none.t)}`, ['17.2', 'XMR', '0']], 'a pointer on it reads out that block, and the scale says what it is in');
  const XMR = (p) => (p / 1e12).toFixed(12).replace(/0+$/, '');
  same(await sums(), { coins: `${XMR(coins)} XMR`, counted: '29 of 30', lost: `${XMR(lost(H - 3) + lost(H - 7))} XMR`, caption: 'A block makes 0.6 XMR, less what its miner forfeits when it weighs more than the median. A hatched step has no recorded fees and is in no sum.' }, 'the sum leaves it out and says that it is of 29 blocks of 30, and what was given up for size');
  await ctx.close();
});

/* ══ §8 · the hashrate ════════════════════════════════════════════════════ */
section('§8 · the hashrate — by the target of its time', async ({ ok, same }) => {
  // hour 20 was not measured, and hour 30 was not recorded
  const hours = HOURS.filter((_, i) => i !== 30).map((h) => (h === HOURS[20] ? [...h.slice(0, 3), 0, 0, 0] : h));
  const { ctx, page } = await full(whole({ past: { hours } }));
  await drawn(page);
  const s = await size(page, 'years'), ground = s.h - 22;
  // the first header has no time and no difficulty of its own, and under a megahash a second there is no scale
  const read = [...SEED.slice(1).map(([h, t, d]) => ({ h, t, rate: d / (h < 1_009_827 ? 60 : 120) })), ...DAILY.map(([t, n, d]) => ({ h: n - 1, t, rate: d / 120 })), { h: H, t: T0 - 41, rate: 7.7e11 / 120 }].filter((r) => r.rate >= 1e6);
  const X = (t) => 66 + ((t - read[0].t) / (T0 - 41 - read[0].t)) * (s.w - 70), Y = (r) => ground - ((Math.log10(r) - 6) / 4) * (ground - 28);
  const got = lines(await path(page, `${plot('years')} .mm-line`)), pts = got.flat(), off = read.filter((r, i) => !near(pts[i]?.[0], X(r.t), 0.02) || !near(pts[i][1], Y(r.rate), 0.02));
  const i60 = read.findIndex((r) => r.h === 1_005_000), half = Y(1e8) - Y(2e8);
  ok(read.length > 240 && pts.length === read.length && off.length === 0 && read[i60 + 1].h === 1_020_000 && half > 5, `${read.length} readings since 2014 on a log scale from 1 MH/s to 10 GH/s: the headers, then a sample a day, then the page's own newest. Block 1,005,000 goes by the target of 60 s and 1,020,000 by that of 120 s`, say([pts.length, off.slice(0, 2), half]));
  const breaks = got.slice(0, -1).reduce((n, l) => [...n, (n.at(-1) ?? 0) + l.length], []).map((n) => [read[n - 1].h, read[n].h]);
  const forks = await page.$$eval('[data-mm-fork]', (es) => es.map((e) => [Number(e.dataset.mmFork), Number(/^M(\S+) /.exec(e.getAttribute('d'))[1]), getComputedStyle(e).strokeDasharray !== 'none']));
  const names = await page.$$eval(`${plot('years')} .mm-w`, (es) => es.filter((e) => /[A-Z]{2}|X$/.test(e.textContent) && e.offsetTop < 10).map((e) => [e.textContent, e.offsetLeft, e.offsetLeft + e.offsetWidth]));
  const F = [Date.UTC(2018, 3, 6) / 1000, Date.UTC(2019, 10, 30) / 1000].map(X);
  ok(say(breaks) === say([[1_545_000, 1_560_000], [1_965_000, 1_980_000]]) && forks.length === 2 && forks[0][0] === 1_546_000 && forks[1][0] === 1_978_433 && forks.every((f, i) => near(f[1], F[i], 0.02) && f[2]) && names.map((n) => n[0]).join() === 'ASICs out,RandomX' && names[0][2] < F[0] && names[0][2] > F[0] - 8 && names[1][1] > F[1] && names[1][1] < F[1] + 8, 'the two changes of the proof of work stand at 6 April 2018 and 30 November 2019, dashed and named, and the line stops at each and begins anew behind it', say([breaks, forks, names, F]));
  same([await text(page, '.mm-hash-c .mm-gl'), await text(page, point('years'))], ['Hashes do not compare across the dashed lines, where the proof of work changed.', 'now 6.42 GH/s by difficulty · difficulty 770.00 G'], 'the words under it say that hashes do not compare across them, and what the newest reading is');

  const b = await size(page, 'hours'), foot = b.h - 22, top = Math.max(...hours.flatMap(([, , d, dt, , sd]) => [d / 120, dt ? sd / dt : 0]));
  const x = (t) => 66 + (1 - (T0 - t) / 172_800) * (b.w - 70), y = (r) => foot - (r / top) * (foot - 8);
  const line = lines(await path(page, `${plot('hours')} .mm-line`)), flat = line.flat(), hairs = [...(await path(page, '.mm-hairs')).matchAll(/M(\S+) (\S+)V(\S+?)(?=M|$)/g)].map((m) => m.slice(1).map(Number)), measured = hours.filter((h) => h[3]);
  ok(flat.length === 47 && hours.every(([t, , d], i) => near(flat[i][0], x(t), 0.02) && near(flat[i][1], y(d / 120), 0.02)) && line.length === 2 && line[0].length === 30, 'the last 48 hours: the line by difficulty, broken where an hour is missing', say([flat.length, line.map((l) => l.length)]));
  ok(hairs.length === 46 && hairs.every(([a, from, to], i) => near(a, x(measured[i][0]), 0.02) && near(from, y(measured[i][2] / 120), 0.02) && near(to, y(measured[i][5] / measured[i][3]), 0.02)), "for each hour a hair from the line to what that hour's blocks measured, their difficulty ÷ its seconds; the hour without a measurement has none", say([hairs.length, hairs[0]]));
  const scale = (name) => page.$$eval(`${plot(name)} .mm-w`, (es) => es.filter((e) => e.offsetLeft < 60).map((e) => e.textContent));
  same([await scale('years'), await scale('hours'), await page.$$eval('.mm-hash-c h3', (es) => es.map((e) => e.textContent))], [['1 MH/s', '10 MH/s', '100 MH/s', '1 GH/s', '10 GH/s'], ['4 GH/s', '8 GH/s', '0'], ['the last 48 hours · UTC']], 'each mark of the two scales has its unit, and the hours say whose they are');
  await ctx.close();
}, async ({ same }) => {
  // an hour in which no block came measured nothing found: that is 0, and no gap
  const { ctx, page } = await full(whole({ past: { hours: HOURS.map((h, i) => (i === 40 ? [h[0], h[1], h[2], 3_600, 0, 0] : h)) } }));
  await drawn(page);
  const { w: W } = await size(page, 'hours'), box = await page.$eval(plot('hours'), (e) => { const r = e.getBoundingClientRect(); return [r.x, r.y + r.height / 2]; });
  await page.mouse.move(box[0] + 66 + (1 - (T0 - HOUR[0]) / 172_800) * (W - 70), box[1]); await done(page);
  same([(await heard(page, 'hours')).words, (await path(page, '.mm-hairs')).match(/M/g).length], [`${day(HOUR[0])} ${HM(HOUR[0])} UTC · ${(HOUR[2] / 1.2e11).toFixed(2)} GH/s by difficulty · 0.0 MH/s measured · difficulty ${(HOUR[2] / 1e9).toFixed(2)} G`, 48], 'an hour in which no block came measured 0, and has its hair');
  await ctx.close();
}, async ({ same }) => {
  // on the narrowest phone the first of the two lines is so near the scale that its name reaches over it
  const { ctx, page } = await full(whole(), { width: 320 });
  await drawn(page);
  await fitted(page);
  same([await page.$$eval(`${plot('years')} .mm-w`, (es) => es.map((e) => e.textContent).filter((t) => !/H\/s$|^\d{4}$/.test(t))), await crowded(page)], [['ASICs out', 'RandomX'], []], 'at 320 px too both lines have their names, and in none of the cells a word lies on another or leaves its picture');
  await ctx.close();
});

/* ══ §9 · the nodes ═══════════════════════════════════════════════════════ */
const nodeSays = async (page) => Object.fromEntries(await page.$$eval('.mm-nodes [data-mm-k]', (es) => es.map((e) => [e.dataset.mmK, e.textContent.trim().replace(/\s+/g, ' ')])));
const NODE = {
  sync: 'yes', newest: `${fI(H)} · ${hashOf(H).slice(0, 10)}…`, database: '284.5 GB · rounded up', alternative: 'hidden', pool: '12 tx · 415.0 KB', floor: '20,000 pcn/wt', median: '300.0 KB, 600.0 KB', mean: '2:03 · over 44 blocks', protocol: 'v16', software: 'hidden', peers: 'hidden',
  'pace-pool': 'every 3 s · last 0 s ago', 'pace-tip': 'every 15 s · last 0 s ago', 'pace-records': 'every 60 s · last 0 s ago',
};
section('§9 · the nodes — what they keep to themselves is hidden, and never 0', async ({ same }) => {
  const w = whole(), { ctx, page } = await full(w);
  await drawn(page);
  await told(page, k('nodes', 'pace-tip'), NODE['pace-tip']);
  same([await nodeSays(page), await page.$$eval('.mm-nodes .mm-gl', (es) => es.map((e) => e.textContent)), await page.$$eval('.mm-nodes summary, .mm-nodes pre', (es) => es.map((e) => e.textContent))], [NODE, ['This site asks several public nodes, and does not say which one gave a figure.', "What a public node keeps to itself reads hidden. The site's own node will show it in V8."], ['reproduce this figure', `curl -s ${ORIGIN}/api/xmr/network`]], 'a public node: its software, its peers and the other blocks it knows read `hidden`, though it answers 0 or nothing; why, how often each is read, and the line that reads it again');
  await page.click(`${k('nodes', 'newest')} button`);
  const opened = await told(page, '[data-mm-insp] [data-mm-heading]', `Block ${fI(H)} hardening`);
  await page.keyboard.press('Escape');
  // both reads of the chain fail, and then the pool's
  w.chain = 'down';
  await again(page, '/api/xmr/tip'); await again(page, '/api/xmr/tip');
  await at(page, 250);
  const note = await told(page, '.mm-nodes .mm-note', 'the nodes last answered 4 m ago', 8000);
  await told(page, k('nodes', 'pace-pool'), NODE['pace-pool']);
  await told(page, k('nodes', 'mean'), NODE.mean);
  same([opened, note, { ...(await nodeSays(page)), 'pace-records': '' }], [`Block ${fI(H)} hardening`, 'the nodes last answered 4 m ago', { ...NODE, ...Object.fromEntries(['sync', 'database', 'alternative', 'median', 'protocol', 'software'].map((x) => [x, '—'])), 'pace-tip': 'every 15 s · last 4 m ago', 'pace-records': '' }], 'the newest block opens; once the nodes do not answer, what they said of themselves is an em-dash, and the cell says how old the last answer is');
  await ctx.close();
}, async ({ same }) => {
  const { ctx, page } = await full(whole({ network: { version: '0.18.4.3', alt_blocks_count: 2, synchronized: false } }));
  await drawn(page);
  const all = await nodeSays(page);
  same(['sync', 'database', 'alternative', 'software', 'peers'].map((x) => all[x]), ['no', '284.5 GB', '2', '0.18.4.3', 'hidden'], 'one that says its version hides neither that nor the other blocks it knows');
  await ctx.close();
});

/* ══ §10 · the read-outs ══════════════════════════════════════════════════ */
const five = (h) => { const [, t, d] = SEED.find((r) => r[0] === h), rate = d / targetOf(h); return `${day(t)} · block ${fI(h)} · ${(rate / 1e6).toFixed(1)} MH/s by difficulty · difficulty ${(d / 1e9).toFixed(2)} G`; };
/** A part of each picture, where it is, how many steps with the left arrow lead there from the newest one, and what is to be said of it. */
const MIN = T0 - 620, HOUR = HOURS[40], BIGGEST = Math.max(...amountsOf(38));
const minuteSays = (() => { const { bytes, txs } = minuteOf(MIN); return { head: `${HM(MIN)} · block ${fI(newestAt(MIN))} · ${fKB(sum(bytes))} KB · ${sum(txs)} tx`, tiers: TIERS.map((t, i) => `${t} ${fKB(bytes[i])} KB · ${txs[i]} tx`) }; })();
const READ = {
  strata: { x: (w) => w * (1 - (T0 + 40 - MIN - 30) / 3_600), steps: 10, words: minuteSays.head, value: [minuteSays.head, ...minuteSays.tiers].join(' · '), label: `Fee strata: pending bytes by fee tier over the last hour. Newest: ${HM(T0 - 20)} · block ${fI(newestAt(T0 - 20))} · ${fKB(sum(minuteOf(T0 - 20).bytes))} KB · ${sum(minuteOf(T0 - 20).txs)} tx` },
  beats: { x: (w) => (w - 4) * (1 - (T0 - CAME[4]) / 1_200), steps: 4, words: `block ${fI(H - 4)} · ${txsOf(H - 4)} tx · ${fAge(T0 - CAME[4])} ago`, opens: H - 4, label: `Block heartbeat: ${CAME.filter((t) => T0 - t <= 1_200).length} blocks in the last twenty minutes` },
  payouts: { biggest: true, steps: 0, words: `payout ${(BIGGEST / 1e12).toFixed(5)} XMR`, label: `38 payouts, ${(sum(amountsOf(38)) / 1e12).toFixed(4)} XMR in all. The biggest is ${(BIGGEST / 1e12).toFixed(5)} XMR` },
  cadence: { x: (w) => 44 + ((99 - 20 - 0.5) * (w - 44)) / 99, steps: 20, words: `block ${fI(H - 20)} · 8:40 after the one before`, opens: H - 20, label: `Block cadence: the last 99 intervals. Median 2:09, mean 2:13, longest 8:40` },
  emission: { x: (w) => 44 + ((sum(TOOK.slice(4, 30)) + TOOK[3] / 2) / sum(TOOK.slice(0, 30))) * (w - 50), steps: 3, words: `block ${fI(H - 3)} · +0.599703407333 XMR · forfeited 0.000296592667 XMR · after 3:19`, opens: H - 3, label: 'Emission: 17.249703407333 XMR of new coins in 29 of the last 30 blocks' },
  years: { t: SEED.find((r) => r[0] === 1_005_000)[1], steps: (3_690_000 - 1_005_000) / 15_000 + 4, words: five(1_005_000), label: 'Hashrate since 2014, by difficulty, on a log scale. Newest: now 6.42 GH/s by difficulty · difficulty 770.00 G' },
  hours: { x: (w) => 66 + (1 - (T0 - HOUR[0]) / 172_800) * (w - 70), steps: 7, words: `${day(HOUR[0])} ${HM(HOUR[0])} UTC · ${(HOUR[2] / 1.2e11).toFixed(2)} GH/s by difficulty · ${(HOUR[5] / HOUR[3] / 1e9).toFixed(2)} GH/s measured · difficulty ${(HOUR[2] / 1e9).toFixed(2)} G`,
    label: `Hashrate of the last 48 hours: ${day(HOURS[47][0])} ${HM(HOURS[47][0])} UTC · ${(HOURS[47][2] / 1.2e11).toFixed(2)} GH/s by difficulty · ${(HOURS[47][5] / 3.6e12).toFixed(2)} GH/s measured · difficulty ${(HOURS[47][2] / 1e9).toFixed(2)} G` },
};
const HINT = { beats: 'a spike is a block, as high as the square root of its tx count', payouts: 'a bubble is a payout, its area the amount', cadence: 'a bar is the time since the block before it', emission: "a step is a block's new coins, its tread the wait for it", years: 'now 6.42 GH/s by difficulty · difficulty 770.00 G', hours: "line: by difficulty · hair: what that hour's blocks measured", strata: `${HM(T0 - 20)} · block ${fI(newestAt(T0 - 20))} · ${fKB(sum(minuteOf(T0 - 20).bytes))} KB · ${sum(minuteOf(T0 - 20).txs)} tx` };
/** Where that part is on the screen. */
const spot = async (page, name) => {
  const r = READ[name], b = await page.$eval(plot(name), (e) => { e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, h: q.height }; });
  if (r.biggest) { const [c] = await bubbles(page); return [b.x + c.x, b.y + c.y]; }
  const t0 = SEED.find((q) => q[2] / targetOf(q[0]) >= 1e6 && q[0])[1];
  return [b.x + (r.t ? 66 + ((r.t - t0) / (T0 - 41 - t0)) * (b.w - 70) : r.x(b.w)), b.y + b.h / 2];
};
/** What the cell reads out, what is announced, and by what. */
const heard = (page, name) => page.evaluate((name) => {
  const say = (e) => e?.textContent.trim().replace(/\s+/g, ' ') ?? null, p = document.querySelector(`[data-mm-plot="${name}"]`), cell = p.closest('.mm-c');
  return { words: say(cell.querySelector(`[data-mm-point="${name}"]`)), tiers: name === 'strata' ? [...cell.querySelectorAll('.mm-ks li')].map(say) : null, value: p.getAttribute('aria-valuetext'), live: [...cell.querySelectorAll('[role="status"], [role="alert"], [aria-live]')].map(say).filter(Boolean), role: p.getAttribute('role') ?? p.tagName };
}, name);
/** The marks in a picture, each with whether it stands where the pointer is: a dot on what is drawn there (the tip of a spike, the line, the end of a hair), a band or a ring over the pointer itself. */
const TIPS = { beats: '.mm-beat', years: '.mm-line', hours: '.mm-hairs' };
const marks = async (page, name, [x, y]) => {
  const tips = TIPS[name] ? [...(await path(page, `${plot(name)} ${TIPS[name]}`)).matchAll(/[ML](\S+) ([\d.]+)(?:V([\d.]+))?/g)].map((m) => [Number(m[1]), Number(m[3] ?? m[2])]) : [];
  return page.$$eval(['here', 'spot', 'out'].map((c) => `${plot(name)} .mm-${c}`).join(), (es, [x, y, tips]) => es.map((e) => {
    const r = e.getBoundingClientRect(), s = e.closest('.mm-plot').querySelector('svg').getBoundingClientRect(), cx = (r.left + r.right) / 2 - s.left, cy = (r.top + r.bottom) / 2 - s.top;
    return r.left - 1.5 <= x && x <= r.right + 1.5 && (e.matches('.mm-spot') ? tips.some(([a, b]) => Math.abs(a - cx) < 0.6 && Math.abs(b - cy) < 0.6) : r.top < y && y < r.bottom);
  }), [x, y, tips]);
};
const face = async (page, name) => { if (name === 'emission' || name === 'cadence') { await press(page, seg('face', name === 'emission' ? 2 : 1)); await page.waitForSelector(plot(name)); } };
/** The cells that read something once they are near, and what stands in them then. */
const NEAR = [['strata', '[data-mm-band]'], ['pay', '.mm-bub[d*="M"]'], ['hash-c', '[data-mm-fork]']];
section('§10 · the read-outs — the same words by mouse, by touch and by keyboard', async ({ ok, same }) => {
  const { ctx, page } = await open(whole(), { height: 1000 });
  page.setDefaultTimeout(9000);
  await ready(page);
  for (const [c, there] of NEAR) { await show(page, `.mm-${c}`); await page.waitForSelector(there, { state: 'attached' }); }
  const mouse = [], keys = [], calls = [], rings = [], opens = [];
  for (const [name, r] of Object.entries(READ)) {
    await face(page, name);
    const p = await spot(page, name), before = (await heard(page, name)).words;
    await page.mouse.move(...p); await done(page);
    const on = await heard(page, name), lit = await marks(page, name, p);
    await page.mouse.move(2, 2); await done(page);
    const off = (await heard(page, name)).words;
    if (say([before, on.words, off, on.live]) !== say([HINT[name], r.words, HINT[name], []])) mouse.push(`${name}: ${say([before, on.words, off, on.live])}`);
    if (say([lit, await marks(page, name, p)]) !== '[[true],[]]') mouse.push(`${name}: marks ${say(lit)}`);
    if (name === 'strata' && on.tiers.join(' · ') !== minuteSays.tiers.join(' · ')) mouse.push(`${name}: ${on.tiers}`);
    // by keyboard: a stop, and as many steps back in time as the part is old
    await page.keyboard.press('Shift');
    await page.focus(plot(name));
    const ring = await page.$eval(plot(name), (e) => { const c = getComputedStyle(e), b = e.getBoundingClientRect(); return [c.outlineStyle, parseFloat(c.outlineWidth) >= 2, c.outlineColor, b.height >= 24, e.getAttribute('aria-label'), [...e.closest('.mm-plw').querySelectorAll('a, button, input, [tabindex]')].filter((q) => q.tabIndex >= 0).length]; });
    if (say(ring) !== say(['solid', true, 'rgb(91, 157, 255)', true, r.label, 1])) rings.push(`${name}: ${say(ring)}`);
    for (let i = 0; i < (r.biggest ? 0 : r.steps); i++) await page.keyboard.press('ArrowLeft');
    await done(page);
    const at_ = await heard(page, name);
    if (at_.words !== r.words) keys.push(`${name}: ${at_.words}`);
    // a slider says its value itself; a button has one line that does
    if (say(r.opens ? [at_.role, at_.value, at_.live] : [at_.role, at_.live, at_.value]) !== say(r.opens ? ['BUTTON', null, [r.words]] : ['slider', [], r.value ?? r.words])) calls.push(`${name}: ${say([at_.role, at_.value, at_.live])}`);
    await page.keyboard.press('Enter');
    const got = r.opens ? await page.waitForSelector('[data-mm-close]', { timeout: 3000 }).then(() => text(page, '[data-mm-insp] [data-mm-heading]'), () => null) : await done(page).then(() => page.$('[data-mm-close]'));
    if (r.opens ? !got?.startsWith(`Block ${fI(r.opens)}`) : got) opens.push(`${name}: Enter ${got}`);
    if (r.opens) {
      await page.keyboard.press('Escape');
      await page.waitForSelector('[data-mm-close]', { state: 'detached' });
      await page.mouse.click(...(await spot(page, name)));
      const by = await page.waitForSelector('[data-mm-close]', { timeout: 3000 }).then(() => text(page, '[data-mm-insp] [data-mm-heading]'), () => null);
      if (!by?.startsWith(`Block ${fI(r.opens)}`)) opens.push(`${name}: click ${by}`);
      await page.keyboard.press('Escape');
      await page.waitForSelector('[data-mm-close]', { state: 'detached' });
    }
    await page.evaluate(() => document.activeElement?.blur());
  }
  ok(mouse.length === 0, 'the mouse on a part of each of the seven pictures reads it out and marks it, and the line goes back to what it said once the mouse has left; nothing is announced', mouse.join(' | '));
  ok(keys.length === 0, 'the arrow keys, from the newest part back to that one, bring the same words', keys.join(' | '));
  ok(calls.length === 0, 'they are announced once: by the value of a slider, or by the one status line of a button', calls.join(' | '));
  ok(rings.length === 0, 'each picture is one stop for the Tab key, with a ring, and its label says its main figures', rings.join(' | '));
  ok(opens.length === 0, 'Enter and a click open the block of a spike, a bar or a step, and nothing at the other four', opens.join(' | '));
  // the rest of the keys, on one of each kind
  await press(page, seg('face', 1));
  await page.keyboard.press('Shift');
  const ends = [];
  for (const [name, all] of [['years', ['Home', 'End', 'ArrowUp', 'ArrowDown']], ['cadence', ['Home', 'End', 'ArrowDown']]]) {
    await page.focus(plot(name));
    for (const key of all) { await page.keyboard.press(key); await done(page); ends.push((await heard(page, name)).words.replace(/^.*block ([\d,]+) .*$/, '$1')); }
  }
  same(ends, [fI(SEED.find((r) => r[2] / targetOf(r[0]) >= 1e6)[0]), fI(H), fI(H), fI(DAILY[2][1] - 1), fI(H - 98), fI(H), fI(H)], 'Home and End lead to the oldest and the newest part, and on a slider Up leads on in time and Down back');
  await ctx.close();
}, async ({ ok }) => {
  const { ctx, page } = await open(whole(), { width: 390, height: 844, touch: true });
  page.setDefaultTimeout(9000);
  await ready(page);
  for (const [c, there] of NEAR) { await show(page, `.mm-${c}`); await page.waitForSelector(there, { state: 'attached' }); }
  const cdp = await ctx.newCDPSession(page), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] });
  const bad = [], opens = [];
  for (const [name, r] of Object.entries(READ)) {
    await face(page, name);
    const [x, y] = await spot(page, name);
    // a finger that comes from the side reads out what it slides over, and opens nothing
    await touch('touchStart', x - 40, y);
    for (const dx of [30, 20, 10, 4, 0]) await touch('touchMove', x - dx, y);
    await touch('touchEnd');
    await done(page);
    const { words, live } = await heard(page, name);
    if (words !== r.words || live.length || (await page.$('[data-mm-close]'))) bad.push(`${name}: ${words} ${live} ${Boolean(await page.$('[data-mm-close]'))}`);
    await page.touchscreen.tap(x, y);
    const by = r.opens ? await page.waitForSelector('[data-mm-close]', { timeout: 3000 }).then(() => text(page, '[data-mm-insp] [data-mm-heading]'), () => null) : await done(page).then(() => heard(page, name)).then((q) => q.words);
    if (r.opens ? !by?.startsWith(`Block ${fI(r.opens)}`) : by !== r.words) opens.push(`${name}: ${by}`);
    if (r.opens) { await page.tap('[data-mm-close]'); await page.waitForSelector('[data-mm-close]', { state: 'detached' }); }
  }
  ok(bad.length === 0, 'at 390 px a finger that slides to that part of each picture leaves the same words standing, and opens nothing', bad.join(' | '));
  ok(opens.length === 0, 'a tap opens the block, where there is one to open, and else reads the part out', opens.join(' | '));
  await ctx.close();
});

/* ══ §11 · every state in words ═══════════════════════════════════════════ */
/** All that a cell says: its note, the words in place of a picture, its read-outs and its figures. */
const shows = (page) => page.evaluate(() => Object.fromEntries(['strata', 'nx', 'pay', 'cad', 'hash-c', 'nodes'].map((c) => {
  const e = document.querySelector(`.mm-${c}`), o = {}, put = (key, x) => { o[key] = x.textContent.trim().replace(/\s+/g, ' '); };
  put('note', e.querySelector('.mm-hd + .mm-gs'));
  for (const x of e.querySelectorAll('[data-mm-none]')) put(`no ${x.dataset.mmNone}`, x);
  for (const x of e.querySelectorAll('[data-mm-point]')) put(x.dataset.mmPoint, x);
  for (const x of e.querySelectorAll('[data-mm-k]')) if (!/^(ring|gauge|caption)$/.test(x.dataset.mmK)) put(x.dataset.mmK, x);
  return [c, o];
})));
const lastMinute = minuteOf(T0 - 20);
/** With everything here. `cad` holds the cadence, `coins` the other face of that cell. */
const HERE = {
  strata: { note: 'pending bytes by fee tier, minute by minute', strata: HINT.strata, ...Object.fromEntries(TIERS.map((t, i) => [t, `${fKB(lastMinute.bytes[i])} KB · ${lastMinute.txs[i]} tx`])), own: '415.0 KB pending now, by weight: the dot' },
  nx: { note: 'when it comes, and how full', beats: HINT.beats, elapsed: '0:41', pending: '138%', weight: '3.0%', last: '0:40', mean: '2:03 · over 44 blocks', half: '1:25', most: '0:13–4:43' },
  pay: { note: 'paid out in the block itself', payouts: HINT.payouts, who: "Birch · claimed · the pool's own list", sum: '0.2243 XMR in all' },
  cad: { note: "the last 99 intervals, by the miners' clocks", cadence: HINT.cadence, median: '2:09', mean: '2:13', over: '1', longest: '8:40' },
  coins: { note: 'the new coins of the last 30 blocks', emission: HINT.emission, coins: '17.249703407333 XMR', counted: '29 of 30', lost: '0.150296592667 XMR' },
  'hash-c': { note: 'difficulty ÷ target, since 2014', years: HINT.years, hours: HINT.hours },
  nodes: { note: 'what they say of themselves', ...NODE },
};
const none = (name, words) => ({ [`no ${name}`]: words, [name]: '' });
const dashes = (...keys) => Object.fromEntries(keys.map((x) => [x, '—']));
/** The newest reading of the years where it is not of now: with its day and its block. */
const reading = (t, h, d) => `${day(t)} · block ${fI(h)} · ${(d / 1.2e11).toFixed(2)} GH/s by difficulty · difficulty ${(d / 1e9).toFixed(2)} G`, OWN = reading(T0 - 41, H, 7.7e11);
const RECORD = 'the record does not answer', NO_BAR = dashes('median', 'mean', 'over', 'longest'), NO_STEP = dashes('coins', 'counted', 'lost'), NO_NODE = dashes('sync', 'database', 'alternative', 'median', 'protocol', 'software');
const noStrata = (words) => ({ [`no strata`]: words, ...dashes('strata', ...TIERS) });
const noPay = (words) => ({ ...none('payouts', words), who: '—', sum: '— XMR in all' });
const NO_BLOCKS = (words, coins = words) => ({ cad: { note: "the last — intervals, by the miners' clocks", ...none('cadence', words), ...NO_BAR }, coins: { note: 'the new coins of the last — blocks', ...none('emission', coins), ...NO_STEP } });
/** Each state: what the page is given, how it goes on, its clock, and what is said other than with everything here. */
const STATES = {
  loading: [{ hold: new Promise(() => {}) }, null, 0, {
    strata: { ...noStrata('reading the record'), own: '— KB pending now, by weight · reading the pool' },
    nx: { note: 'reading the pool', ...none('beats', 'reading the blocks'), ...dashes('elapsed', 'pending', 'weight', 'last'), mean: '— · by the 2:00 target', half: '1:23', most: '0:13–4:36' },
    pay: noPay('reading the block record'), ...NO_BLOCKS('reading the blocks'),
    'hash-c': { ...none('years', 'reading the record'), ...none('hours', 'reading the record') },
    nodes: { ...NO_NODE, ...dashes('newest', 'floor', 'mean'), pool: '— · reading the pool', 'pace-pool': 'every 3 s · last —', 'pace-tip': 'every 15 s · last —', 'pace-records': 'every 60 s · last —' },
  }],
  'out from the start': [{ queue: 'malformed', chain: 'down', minutes: 'silent', past: 'silent', fees: 'out', record: 'out' }, null, 0, {
    strata: { ...noStrata(RECORD), own: '— KB pending now, by weight · the pool read failed' },
    nx: { note: 'the pool read failed', ...none('beats', 'no block list'), ...dashes('elapsed', 'pending', 'weight', 'last'), mean: '— · by the 2:00 target', half: '1:23', most: '0:13–4:36' },
    pay: noPay('the block record does not answer'), ...NO_BLOCKS('no block list'),
    'hash-c': { ...none('years', RECORD), ...none('hours', RECORD) },
    // the fee floor comes with the fees, which do answer
    nodes: { note: 'the nodes do not answer', ...NO_NODE, ...dashes('newest', 'mean'), pool: '— · the pool read failed', 'pace-pool': 'every 3 s · last —', 'pace-tip': 'every 15 s · last —' },
  }],
  // the mean is then the record's, and the newest reading of the years yesterday's
  'only the blocks and the network out': [{ chain: 'down' }, null, 0, {
    nx: { note: 'the median is not known', ...none('beats', 'no block list'), ...dashes('elapsed', 'pending', 'weight', 'last') },
    ...NO_BLOCKS('no block list'), 'hash-c': { years: reading(DAILY[2][0], newestAt(DAILY[2][0]), DAILY[2][2]) },
    nodes: { note: 'the nodes do not answer', ...NO_NODE, newest: '—', 'pace-tip': 'every 15 s · last —' },
  }],
  'the records out': [{ minutes: 'out', past: 'out', fees: 'out', record: 'out' }, null, 0, {
    strata: { ...noStrata(RECORD), own: '415.0 KB pending now, by weight' }, nx: { mean: '— · by the 2:00 target', half: '1:23', most: '0:13–4:36' }, pay: noPay('the block record does not answer'),
    coins: { ...none('emission', 'the fee record does not answer'), ...NO_STEP }, 'hash-c': { ...none('years', RECORD), ...none('hours', RECORD) }, nodes: { mean: '—' },
  }],
  'seven minutes old': [{}, { queue: 'silent', chain: 'down', minutes: 'silent', past: 'silent' }, 400, {
    strata: { note: `${RECORD} · ends 6 m ago`, own: '— KB pending now, by weight · no pool list for over 150 s' },
    nx: { note: 'block list 6 m old · no pool list for over 150 s', elapsed: '7:21', pending: '—' }, cad: { note: 'block list 6 m old' }, coins: { note: 'block list 6 m old' }, 'hash-c': { years: OWN },
    nodes: { note: 'the nodes last answered 6 m ago', ...NO_NODE, pool: '— · no pool list for over 150 s', 'pace-pool': 'every 3 s · last 6 m ago', 'pace-tip': 'every 15 s · last 6 m ago' },
  }],
  'four hours old': [{}, { queue: 'silent', chain: 'down', minutes: 'silent', past: 'silent' }, 15_000, {
    strata: { ...noStrata(RECORD), own: '— KB pending now, by weight · no pool list for over 150 s' },
    nx: { note: 'block list 4 h old · no pool list for over 150 s', ...none('beats', 'no block in twenty minutes'), elapsed: '250:41', pending: '—' }, cad: { note: 'block list 4 h old' }, coins: { note: 'block list 4 h old' },
    'hash-c': { note: `${RECORD} · ends 4 h ago`, years: OWN },
    nodes: { note: 'the nodes last answered 4 h ago', ...NO_NODE, pool: '— · no pool list for over 150 s', 'pace-pool': 'every 3 s · last 4 h ago', 'pace-tip': 'every 15 s · last 4 h ago' },
  }],
  empty: [{ rows: [], minutes: [], paid: {}, past: { hours: [], days: [], seed: [] }, long: 1 }, null, 0, {
    strata: { ...noStrata('nothing recorded in this time'), own: '0.0 KB pending now, by weight' }, nx: { pending: '0%', last: '—' }, pay: noPay('no recorded block pays more than two outputs'),
    ...NO_BLOCKS('a single block has no interval'), 'hash-c': none('hours', 'nothing recorded in this time'), nodes: { pool: '0 tx · 0.0 KB' },
  }],
  'in part': [{ unlisted: 4200, complete: false, minutes: MINUTES.filter((_, i) => i < 330 || i > 333).map((t) => poolRow(t)), past: { complete: false }, known: {} }, null, 0, {
    strata: { note: '4 minutes not recorded', own: '415.0 KB pending now, by weight: the dot · pool list: read in part' }, nx: { note: 'pool list: read in part' }, pay: { ...none('payouts', 'the amounts are not known here'), sum: '— XMR in all' }, 'hash-c': { years: `${HINT.years} · some headers are missing` }, nodes: { pool: '4,212 tx · 415.0 KB · read in part' },
  }],
  'without a pool list': [{ queue: 'unlisted' }, null, 0, { strata: { own: '— KB pending now, by weight · the node gave no pool list' }, nx: { note: 'the node gave no pool list', pending: '—' }, nodes: { pool: '— · the node gave no pool list', 'pace-pool': 'every 3 s · last —' } }],
  // `now` is for a list that is of now
  'a pool list forty seconds old, and a part': [{ complete: false }, { queue: 'silent' }, 40, {
    strata: { own: '415.0 KB pending, by weight: the dot · pool list 40 s old, read in part' }, nx: { note: 'pool list 40 s old, read in part', elapsed: '1:21' },
    nodes: { pool: '12 tx · 415.0 KB · read in part', 'pace-pool': 'every 3 s · last 40 s ago' },
  }],
};
/** What differs, by its name. */
const differs = (got, want) => Object.keys(want).flatMap((c) => [...new Set([...Object.keys(got[c]), ...Object.keys(want[c])])].filter((x) => got[c][x] !== want[c][x]).map((x) => `${c}.${x}: ${say(got[c][x])}, not ${say(want[c][x])}`));
section('§11 · every state in words, and no missing figure reads 0', ...Object.entries({ 'with everything here': [{}, null, 0, {}], ...STATES }).map(([name, [o, then, s, other]]) => async ({ ok }) => {
  const w = whole(o), { ctx, page } = await full(w);
  if (then) { await drawn(page); Object.assign(w, then); await again(page); await again(page, '/api/xmr/tip'); await again(page, '/api/xmr/tip'); await at(page, s); }
  const { coins, ...rest } = Object.fromEntries(Object.entries(HERE).map(([c, x]) => [c, { ...x, ...other[c] }]));
  // where a picture stands there are no words in its place
  let bad = [];
  for (let i = 0; i < 70; i++) { bad = differs(await shows(page), rest); if (!bad.length) break; await page.waitForTimeout(100); }
  await press(page, seg('face', 2));
  await pause(page);
  bad.push(...differs({ coins: (await shows(page)).cad }, { coins }));
  const ill = [];
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 7000 : 2700 });
    await pause(page, 60);
    await fitted(page);
    for (const n of [2, 1]) { await press(page, seg('face', n)); await pause(page); ill.push(...[...(await faults(page, OURS)).bad, ...(await crowded(page))].map((x) => `${width}: ${x}`)); }
  }
  ok(bad.length === 0 && ill.length === 0, `${name}: each of the six cells says so in its own words, a figure that is not known is an em-dash, and at 1,440 and 390 px all of it can be read`, [...bad, ...ill].slice(0, 6).join(' | '));
  await ctx.close();
}));

/* ══ §12 · confirmations that nobody knows ════════════════════════════════ */
const lane = (page) => page.$eval('[data-mm-tracked="1"]', (e) => [e.querySelector('[data-mm-k="state"]').textContent, e.querySelector('.mm-rn').textContent]);
/** What the inspector says of the same one, from the lane's own button. */
const inspected = async (page) => {
  await page.click('[data-mm-tracked="1"] [data-mm-lane-open]');
  await page.waitForSelector('[data-mm-close]');
  const got = (await text(page, '[data-mm-insp] [data-mm-i="line"]')).split(' · ')[0];
  await page.keyboard.press('Escape');
  await page.waitForSelector('[data-mm-close]', { state: 'detached' });
  return got;
};
section('§12 · confirmations that nobody knows — an em-dash in the lane and in the inspector', async ({ same }) => {
  const X = id(900), w = whole({ paid: {} }), { ctx, page, log } = await open(w);
  log.lookups = true;
  await ready(page);
  let go;
  w.hold = new Promise((r) => { go = r; });
  await page.fill('.mm-in input', X);
  await page.keyboard.press('Enter');
  go(); w.hold = null;
  await page.waitForSelector('[data-mm-find-track]');
  await page.click('[data-mm-find-track]');
  await laneSays(page, 1, "not in this node's pool");
  const none_ = [await lane(page)];
  // the next question fails
  w.known[`tx/${X}`] = 500;
  await at(page, 150);
  w.head = H + 1;
  await laneSays(page, 1, 'the read failed · asked again at the next block');
  none_.push(await lane(page), await inspected(page));
  same(none_, [["not in this node's pool", '0/10'], ['the read failed · asked again at the next block', '—/10'], '— of 10'], 'a read that failed: `—/10` in the lane and `— of 10` in the inspector. Where the node said that it has no such transaction, 0 is known');
  await ctx.close();
}, async ({ same }) => {
  const w = whole({ paid: {} }), { ctx, page } = await open(w);
  await ready(page);
  await page.click(`${row(1)} [data-mm-act]`);
  const known = [await lane(page), await inspected(page)];
  w.queue = 'unlisted';
  await again(page); await again(page);
  await at(page, 151);
  await laneSays(page, 1, 'last seen pending · no pool list for over 150 s');
  same([known, await lane(page), await inspected(page)], [[['pending · seat 1 · block +1', '0/10'], '0 of 10'], ['last seen pending · no pool list for over 150 s', '—/10'], '— of 10'], 'a pending one is at 0 of 10 while the list is there; once that has expired it may be in a block, and both say `—`');
  await ctx.close();
});

/* ══ §13 · the reads ══════════════════════════════════════════════════════ */
const MINUTES_READ = '/api/feeds?src=poolrecord&res=1m', PAGE_READS = ['/api/coingecko', '/api/feeds?src=blockattr', '/api/feeds?src=blockfees', '/api/feeds?src=blockrecord', MINUTES_READ, '/api/xmr/blocks?limit=100', '/api/xmr/fees', '/api/xmr/mempool', '/api/xmr/mempool/queue', '/api/xmr/network', '/api/xmr/tip'];
const HOURS_READ = '/api/feeds?src=chainrecord';
/** In the middle of the window, and not of what the header and the bar leave of it: how near the next cell is does not depend on them. */
const show = (page, cell) => middle(page, cell);
/** Back to the first row, far above the cells. */
const top = (page) => page.$eval('.mm-hd', (e) => e.scrollIntoView({ block: 'end' }));
/** Time enough for the page to look whether a read is due, which it does every half second here. */
const mid = (page) => page.waitForTimeout(900);
/** What `now` counts, once it has what is due (`want`) and has had the time for what is not. */
const counts = async (page, now, want) => { for (let i = 0; i < 90 && now().some((x, j) => x < want[j]); i++) await page.waitForTimeout(100); await mid(page); return now(); };
/**
 * What is done, and then the reads so far: of the minutes, of the hours, and of the payouts' block. The strata, the payouts and the hashrate are near one another at 1,440 px; at 390 the strata are far from the other two.
 * The minutes also say since when each transaction waits. So they are read at the opening, and wherever the clock jumps by more than 90 s here, as after sleep.
 */
const PACE = [
  ['at the top', null, 0, [1, 0, 0], [1, 0, 0]],
  ['the strata', '.mm-strata', 0, [1, 1, 2], [1, 0, 0]],
  ['59 s later', null, 59, [1, 1, 2], [1, 0, 0]],
  ['60 s later', null, 60, [2, 1, 2], [2, 0, 0]],
  ['back at the top', top, 200, [3, 1, 2], [3, 0, 0]],
  ['the strata again', '.mm-strata', 0, [3, 1, 2], [3, 0, 0]],
  ['the payouts', '.mm-pay', 0, [3, 1, 2], [3, 1, 2]],
  ['the hashrate', '.mm-hash-c', 0, [3, 1, 2], [3, 1, 2]],
  ['the payouts again', '.mm-pay', 0, [3, 1, 2], [3, 1, 2]],
  ['the hashrate, not yet an hour later', '.mm-hash-c', 3_599, [null, 1, 2], [4, 1, 2]],
  ['and an hour later', null, 3_800, [null, 2, 2], [5, 2, 2]],
];
section('§13 · the reads — each at its pace, and none for a cell that is far from the screen', ...[[1440, 600], [390, 844]].map(([width, height], v) => async ({ same }) => {
  const w = whole(), { ctx, page, log } = await open(w, { width, height });
  page.setDefaultTimeout(9000);
  await ready(page);
  const run = [];
  let first;
  for (const [, where, s, ...want] of PACE) {
    if (typeof where === 'string') await show(page, where); else if (where) await where(page);
    if (where && s) await pause(page, 100); // the browser tells of what has come near or gone, a frame later
    if (s) await at(page, s);
    const n = await counts(page, () => [asks(log, 'poolrecord&res=1m'), asks(log, 'chainrecord'), w.asked.length], want[v]);
    first ??= [...new Set(sent(log))].sort();
    run.push(n.map((x, i) => (want[v][i] === null ? null : x)));
  }
  same([first, run], [PAGE_READS, PACE.map((p) => p[3 + v])], `${width}×${height}: at the top of the page only the minutes are new, read once for the first-seen times. The strata take that read too, and then one every 60 s while they are near; the hours are read every 3,600 s, and not while their cell is away; the payouts' two reads are made once`);
  same([w.asked, [...new Set(sent(log))].filter((p) => !PAGE_READS.includes(p) && !/xmr\/(block|tx)\//.test(p)).sort()], [[`block/${PAID}`, `tx/${coinbaseOf(PAID)}`], [HOURS_READ]], `${width}×${height}: these two and the two series are all that the cells ask for, the minutes always with \`res=1m\``);
  await ctx.close();
}), async ({ same }) => {
  const w = whole(), { ctx, page, log } = await full(w);
  await drawn(page);
  const n = () => [asks(log, 'poolrecord&res=1m'), asks(log, 'chainrecord'), w.asked.length], run = [n()];
  await setHidden(page, true);
  await at(page, 4_000);
  await mid(page);
  run.push(n());
  await setHidden(page, false);
  run.push(await counts(page, n, [2, 2, 2]));
  // a newer block that pays more than two outputs: its own two reads, and the bubbles are its
  Object.assign(w, paying(H, 5), { t: T0 + 4_100 });
  await at(page, 4_100);
  run.push(await told(page, '[data-mm-payouts-of]', `5 payouts in ${fI(H)}`, 9000));
  await page.waitForFunction(() => [...document.querySelectorAll('.mm-bub')].reduce((s, e) => s + (e.getAttribute('d').match(/M/g) ?? []).length, 0) === 5);
  same([run, w.asked.slice(2)], [[[1, 1, 2], [1, 1, 2], [2, 2, 2], `5 payouts in ${fI(H)}`], [`block/${H}`, `tx/${coinbaseOf(H)}`]], 'a hidden tab asks for nothing; a newer block with payouts is read once, like the one before it');
  await ctx.close();
});

section(null, async ({ same }) => {
  const w = whole({ minutes: 'silent', past: 'silent' }), { ctx, page, log } = await full(w), run = [];
  await told(page, '[data-mm-none="years"]', 'the record does not answer', 9000);
  await told(page, '[data-mm-none="strata"]', 'the record does not answer', 9000);
  const STEPS = [[59, [1, 1]], [60, [2, 2], { minutes: undefined, past: undefined }], [119, [2, 2]], [3_659, [3, 2]], [3_660, [3, 3]]];
  for (const [s, want, o] of STEPS) { Object.assign(w, o); await at(page, s); run.push(await counts(page, () => [asks(log, 'poolrecord&res=1m'), asks(log, 'chainrecord')], want)); }
  same(run, STEPS.map((x) => x[1]), 'a read of either series that failed is made again after 60 s, and once it has answered at its own pace');
  await ctx.close();
}, async ({ same }) => {
  const w = whole({ blockDelay: 1_200 }), { ctx, page } = await open(w, { width: 390, height: 844 });
  page.setDefaultTimeout(9000);
  await ready(page);
  await show(page, '.mm-pay');
  for (let i = 0; i < 90 && !w.asked.length; i++) await page.waitForTimeout(50);
  await top(page);
  await page.waitForTimeout(2_400);
  const away = [...w.asked];
  w.blockDelay = 0;
  await show(page, '.mm-pay');
  await page.waitForSelector('.mm-bub[d*="M"]', { state: 'attached' });
  same([away, w.asked], [[`block/${PAID}`], [`block/${PAID}`, `tx/${coinbaseOf(PAID)}`]], "a reader who has scrolled on before the block answers sends nothing more: its amounts are asked for when the cell comes back, and the block is not read again");
  await ctx.close();
});

/* ══ §14 · drawing ════════════════════════════════════════════════════════ */
/** From now on: the cells in which a picture changes. Its label may follow the data all the time, being words. */
const watch = (page) => page.evaluate(() => {
  window.__drew = new Set();
  new MutationObserver((ms) => ms.forEach(({ target: t, type }) => { const e = t.nodeType === 1 ? t : t.parentElement, c = e?.closest('.mm-c'); if (c && (e.closest('svg') || (type === 'childList' && e.closest('.mm-plot')))) window.__drew.add([...c.classList].at(-1)); })).observe(document.querySelector('.mm-main'), { subtree: true, childList: true, attributes: true, characterData: true });
});
const drew = (page) => page.evaluate(() => { const all = [...window.__drew].sort(); window.__drew.clear(); return all; });
/** Every shape of the cells, with what is laid on it: once the page has all its answers and nothing changes any more. */
const art = async (page) => { let was, now = shapes(page); await told(page, k('nx', 'mean'), HERE.nx.mean); do { was = now; await page.waitForTimeout(250); now = shapes(page); } while (say(await was) !== say(await now)); return now; };
const shapes = (page) => page.$$eval('.mm-c svg [d], .mm-c .mm-std, .mm-c .mm-own, .mm-c [data-mm-gap]', (es) => es.map((e) => `${e.getAttribute('class')} ${e.getAttribute('d') ?? e.getAttribute('style') ?? ['x', 'y', 'width', 'height', 'cx', 'cy'].map((a) => e.getAttribute(a)).join()} ${getComputedStyle(e).opacity} ${getComputedStyle(e).transform}`));
section('§14 · drawing — when something has changed, and only on the screen', async ({ same }) => {
  const w = whole(), { ctx, page } = await full(w);
  await drawn(page);
  await at(page, 30);                                                                 // not on the full minute, at which the hour goes on
  await told(page, k('nx', 'elapsed'), '1:11');
  await art(page);
  await watch(page);
  const run = [];
  await page.waitForTimeout(1_200); run.push(await drew(page));                       // the same answers, over and over
  await at(page, 31); await told(page, k('nx', 'elapsed'), '1:12'); await pause(page); run.push(await drew(page)); // a second later
  w.rows = QROWS.slice(0, 6);
  await told(page, k('strata', 'own'), '255.0 KB pending now, by weight: the dot'); await pause(page); run.push(await drew(page));
  await setHidden(page, true);
  w.rows = QROWS.slice(0, 8);
  await at(page, 90); await page.waitForTimeout(700); run.push(await drew(page));     // a hidden tab
  same(run, [[], ['mm-nx'], ['mm-nx', 'mm-strata'], []], 'the same answers draw nothing. A second draws the next block and no other cell, a new pool answer its dial and the dot of the strata; a hidden tab draws nothing');
  await ctx.close();
}, async ({ same }) => {
  const w = whole(), { ctx, page } = await open(w, { height: 600 });
  page.setDefaultTimeout(9000);
  await ready(page);
  // each cell until its picture stands: one that a reader has scrolled past before its answer came is drawn when it comes back
  for (const [cell, ...its] of [['strata', 'strata'], ['nx', 'beats'], ['pay', 'payouts'], ['cad', 'cadence'], ['hash-c', 'years', 'hours']]) {
    await show(page, `.mm-${cell}`);
    for (const name of its) await page.waitForSelector(`${plot(name)} svg`, { state: 'attached' });
  }
  await drawn(page);
  await top(page);
  await pause(page, 200);
  await watch(page);
  // new blocks, another pool, and three seconds
  w.rows = QROWS.slice(0, 6); w.head = H + 1;
  for (const s of [100, 101, 102]) { await at(page, s); await page.waitForTimeout(500); }
  const away = await drew(page);
  await show(page, '.mm-nx');
  await told(page, k('nx', 'pending'), '85%');
  await pause(page, 60);
  const back = await drew(page);
  same([away, back.includes('mm-nx'), Number(await page.$eval('[data-mm-needle]', (e) => e.dataset.mmNeedle))], [[], true, 0.425], 'off the screen no picture is drawn, whatever comes; back on it the dial shows what is true then');
  await ctx.close();
}, async ({ ok, same }) => {
  const got = [];
  for (const reduce of [true, false]) {
    const { ctx, page } = await full(whole(), { reduce });
    await drawn(page);
    const all = await art(page), moves = await page.$$eval('.mm-r3, .mm-r2', (es) => es.flatMap((r) => [...r.querySelectorAll('*')]).filter((e) => { const c = getComputedStyle(e); return e.getAnimations().length || c.animationName !== 'none' || c.transform !== 'none' || c.transitionDuration.split(',').some((d) => parseFloat(d) > 0); }).map((e) => e.getAttribute('class') ?? e.tagName));
    got.push({ art: all, moves });
    await ctx.close();
  }
  const [quiet, usual] = got;
  ok(quiet.art.length === 40 && quiet.art.join('\n') === usual.art.join('\n'), 'under reduced motion every picture stands complete: its 40 shapes are those without it', say([quiet.art.length, usual.art.length, quiet.art.find((a, i) => a !== usual.art[i])]));
  same([quiet.moves, usual.moves], [[], []], 'and no part of the cells has an animation, a transition or a transform, with the setting or without');
});

/* ══ §16 · the fee weather ════════════════════════════════════════════════ */
/** The three cells that have it, by the number their canvas goes by. */
const SKY = { 1: '.mm-vit', 2: '.mm-tiers', 3: '.mm-nx' }, SKIES = Object.values(SKY).join(', ');
const ORANGE = 'rgba(255, 102, 0, 0.22)', BROWN = 'rgba(138, 90, 43, 0.28)', STOP = '[data-mm-sky-stop]';
const pending = (n) => `streaks: ${n} % of one block pending`;
/** Notes each drawing of the streaks, by cell: when its frame began, and each stroke with its number of streaks. Of these it keeps the first, as [x, y, x', y'], and while `__keep` is set all. */
const skies = () => {
  const P = CanvasRenderingContext2D.prototype, all = (window.__sky = { 1: [], 2: [], 3: [] }), of = new WeakMap();
  let cur;
  const tap = (name, note) => { const f = P[name]; P[name] = function (a, b) { if (!of.has(this)) of.set(this, all[this.canvas.dataset?.mmSky] ?? null); const l = of.get(this); if (l) note(l, a, b, this); return f.apply(this, arguments); }; };
  tap('clearRect', (l) => l.push({ t: Number(document.timeline.currentTime), strokes: [] }));
  tap('beginPath', () => { cur = { n: 0, pts: [] }; });
  tap('moveTo', (l, x, y) => { if (!cur.n++ || window.__keep) cur.pts.push([x, y]); });
  tap('lineTo', (l, x, y) => { if (cur.n === 1 || window.__keep) cur.pts.at(-1).push(x, y); });
  tap('stroke', (l, a, b, c) => l.at(-1).strokes.push({ ink: c.strokeStyle, wide: (c.lineWidth * c.getTransform().a * c.canvas.clientWidth) / c.canvas.width, ...cur }));
};
const keep = (page, on) => page.evaluate((on) => { window.__keep = on; }, on);
/** A page just high enough to have all three in view over the site's own bar, on a fast device unless `qs` says another. */
const sky = async (w, { width = 1440, ...o } = {}) => {
  const p = await open(w, { init: skies, qs: '?tier=high', width, height: 1500, ...o });
  p.page.setDefaultTimeout(9000);
  if (!o.height) await p.page.setViewportSize({ width, height: await p.page.$eval('.mm-nx', (e) => Math.ceil(e.getBoundingClientRect().bottom + 180)) });
  return p;
};
/** How wide each of the three is, and how many streaks it is due for a pool that is `p` full. The cell is measured, and not its canvas. */
const due = (page, p) => page.evaluate(([S, p]) => S.map((sel) => { const { scrollWidth: w, clientHeight: h } = document.querySelector(sel); return { w, h, n: ((9 + 36 * p) * w * h) / 10_000 }; }), [Object.values(SKY), p]);
const drawings = (page) => page.evaluate(() => Object.values(window.__sky).map((l) => l.length));
/** How many streaks each has now. */
const many = (page) => page.evaluate(() => Object.values(window.__sky).map((l) => (l.at(-1)?.strokes ?? []).reduce((n, s) => n + s.n, 0)));
/** Until each has as many as it is due, and they are as long from one drawing to the next. What there is then is for the assertion to say. */
const blown = async (page, p) => {
  const want = await due(page, p);
  await page.waitForFunction((want) => Object.values(window.__sky).every((l, i) => {
    const [a, , b] = l.slice(-3).map((d) => d.strokes[0]?.pts[0]).map((q) => q && Math.hypot(q[2] - q[0], q[3] - q[1]));
    return Math.abs(a - b) < 1e-9 && Math.abs(l.at(-1).strokes.reduce((n, s) => n + s.n, 0) - want[i].n) <= 1;
  }), want, { timeout: 6000 }).catch(() => {});
  return want;
};
/** Two drawings of each cell with five steps from the one to the other, and how much time went by for the streaks in them: one step takes them on by 0.12 s at the most. */
const later = async (page) => {
  await keep(page, true);
  const from = await drawings(page);
  await page.waitForFunction((from) => Object.values(window.__sky).every((l, i) => l.length > from[i] + 5), from, { timeout: 6000 }).catch(() => {});
  await keep(page, false);
  return page.evaluate((from) => Object.values(window.__sky).map((l, i) => { const d = l.slice(from[i], from[i] + 6); return { a: d[0]?.strokes ?? [], b: d.at(-1)?.strokes ?? [], went: d.slice(1).reduce((s, x, j) => s + Math.min(0.12, (x.t - d[j].t) / 1000), 0) }; }), from);
};
const WAVE = (2 * Math.PI) / 290;
/** What is wrong with two drawings of a cell for a pool that is `p` full: against section 3, A.2 of the handoff, reckoned here. */
const amiss = (p, { w, h, n }, { a, b, went }) => {
  const bad = [], is = (what, got, want, by) => { if (!near(got, want, by)) bad.push(`${what} ${got.toFixed(3)}, not ${want.toFixed(3)}`); };
  const A = a.flatMap((s) => s.pts), B = b.flatMap((s) => s.pts);
  if (say(a.map((s) => [s.ink, s.wide])) !== say([[ORANGE, 1], [BROWN, 1]]) || A.length !== B.length) return [`strokes ${say([a, b].map((d) => d.map((s) => [s.ink, s.wide, s.pts.length])))}`];
  is('number', A.length, n, 1);
  is('share of orange', a[0].pts.length / A.length, 0.25 + 0.45 * p, 0.02);
  is('share on the left', A.filter(([x]) => x < w / 2).length / A.length, 0.5, 0.12);
  is('share above', A.filter(([, y]) => y < h / 2).length / A.length, 0.5, 0.12);
  // each one's own size, by its length
  const size = A.map(([x, y, u, v]) => Math.hypot(u - x, v - y) / (5 + 15 * p));
  is('the shortest', Math.min(...size), 0.6, 0.03); is('the longest', Math.max(...size), 1.4, 0.03); is('all in the middle', sum(size) / size.length, 1, 0.06);
  // how far each has come, but for those that went out on the right and came in again on the left
  const on = A.map((q, i) => [q, B[i], size[i]]).filter(([q, r]) => r[0] >= q[0]), pace = 14 + 50 * p;
  is('gone out', 1 - on.length / A.length, (pace * went) / w, 0.08);
  is('off its way by', Math.max(...on.map(([q, r, s]) => Math.abs(r[0] - q[0] - pace * s * went))), 0, 0.01);
  // how high the wave is, and where in it they are, from the two heights of each: least squares, and nothing is left over
  const rows = on.map(([q, r]) => [Math.sin(WAVE * r[0] + 0.35 * went) - Math.sin(WAVE * q[0]), Math.cos(WAVE * r[0] + 0.35 * went) - Math.cos(WAVE * q[0]), r[1] - q[1]]);
  const [uu, uv, vv, uy, vy] = [[0, 0], [0, 1], [1, 1], [0, 2], [1, 2]].map(([i, j]) => sum(rows.map((x) => x[i] * x[j]))), det = uu * vv - uv * uv, f = (uy * vv - vy * uv) / det, g = (vy * uu - uy * uv) / det;
  is('the wave', Math.hypot(f, g), 3 + 8 * p, 0.02);
  is('off the wave by', Math.max(...rows.map(([u, v, y]) => Math.abs(f * u + g * v - y))), 0, 0.01);
  is('across the wave by', Math.max(...on.map(([[x, y, u, v]]) => Math.abs((v - y) / (u - x) - WAVE * (f * Math.cos(WAVE * x) - g * Math.sin(WAVE * x))))), 0, 0.01);
  return bad;
};
section('§16 · the fee weather — as many, as long and as fast as the pool is full', ...[1760, 1440, 768, 390].map((width) => moving(async ({ ok, same }) => {
  // 415.0 KB are pending. The last is more than one block, and counts as a full one
  const w = world({ median: 415e9 }), { ctx, page } = await sky(w, { width, qs: `?tier=${width === 768 ? 'mid' : 'high'}` }), bad = [], seen = [];
  for (const [p, median, words] of [[0, 415e9, 0], [0.2, 2_075_000, 20], [0.75, 553_333, 75], [1, 300_000, 138]]) {
    w.median = median;
    if (await told(page, '.mm-wx span', pending(words)) !== pending(words)) bad.push(`it says ${await text(page, '.mm-wx span')}`);
    const want = await blown(page, p), got = await later(page);
    got.forEach((d, i) => bad.push(...amiss(p, want[i], d).map((x) => `${p}, ${SKY[i + 1]}: ${x}`)));
    seen.push(sum(got.map((d) => sum(d.b.map((s) => s.pts.length)))));
  }
  const cells = await page.evaluate((S) => S.map((sel, i) => { const e = document.querySelector(sel), c = e.querySelector(`:scope > [data-mm-sky="${i + 1}"]`), r = c.getBoundingClientRect(), q = e.getBoundingClientRect(); return [r.left - q.left, r.top - q.top, c.clientWidth - e.scrollWidth, c.clientHeight - e.clientHeight, c.width / c.clientWidth]; }), Object.values(SKY));
  ok(bad.length === 0 && say(cells) === say(Array(3).fill([0, 0, 0, 0, 1])), `${width} px${width === 768 ? ', on a slower device' : ''}: ${seen.join(', ')} of them in the three cells for a pool of 0, 0.2, 0.75 and more than 1 block, all over each cell; how many are orange, how long each is, how far it comes in 5 drawings and the wave it is on are those reckoned here, and the words say how full it is`, [...bad.slice(0, 4), say(cells)].join(' | '));
  if (width === 768) same(await taken(page), [30], 'and that slower device draws them as often as a fast one: 30 times a second');
  await ctx.close();
})));

section(null, moving(async ({ ok }) => {
  const w = world({ median: 2_075_000 }), { ctx, page } = await sky(w);
  await told(page, '.mm-wx span', pending(20));
  await blown(page, 0.2);
  await page.evaluate(() => {
    window.__keep = true;
    new MutationObserver(() => { window.__told ??= Number(document.timeline.currentTime); }).observe(document.querySelector('.mm-wx span'), { subtree: true, characterData: true, childList: true });
  });
  w.median = 415_000;
  await told(page, '.mm-wx span', pending(100));
  await blown(page, 1);
  // each one is known by its size, which it keeps. The first orange one is always the same, so its length says how full the pool is in that drawing
  const got = await page.evaluate((WAVE) => Object.values(window.__sky).map((l) => {
    const long = (q) => Math.hypot(q[2] - q[0], q[3] - q[1]), run = l.slice(l.findIndex((d) => d.t >= window.__told) - 1), first = long(run[0].strokes[0].pts[0]) / 8;
    let was = null, met = 1, far = 0, back = 0, high = 0, leap = 0;
    const ps = run.map((d) => {
      const p = (long(d.strokes[0].pts[0]) / first - 5) / 15, now = new Map(d.strokes.flatMap((s) => s.pts).map((q) => [Math.round((long(q) / (5 + 15 * p)) * 1e9), q]));
      if (was) {
        const s = (d.t - was.t) / 1000;
        let n = 0;
        for (const [k, q] of was.now) {
          const r = now.get(k) ?? now.get(k - 1) ?? now.get(k + 1), by = r && r[0] - q[0];
          if (r) n++;
          if (!r || by < -200) continue; // out on the right, and in on the left
          far = Math.max(far, (by - 0.01) / (((14 + 50 * p) * k * s) / 1e9)); back = Math.min(back, by);
          high = Math.max(high, (Math.abs(r[1] - q[1]) - 0.01) / ((3 + 8 * p) * (WAVE * by + 0.35 * s) + 8 * (p - was.p)));
        }
        met = Math.min(met, n / was.now.size); leap = Math.max(leap, (p - was.p) / s);
      }
      was = { t: d.t, p, now };
      return p;
    });
    return { met, far, back, high, leap, up: ps.every((p, i) => !i || p >= ps[i - 1] - 1e-9), end: ps.at(-1), after: run[ps.findIndex((p) => p > 0.999)]?.t - window.__told };
  }), WAVE);
  ok(got.every((g) => g.met === 1 && g.far <= 1 && g.back > -0.01 && g.high <= 1), 'from a list of 0.2 blocks to one of a whole block no streak goes further between two drawings than its speed takes it, none goes back, and none is lost', say(got));
  ok(got.every((g) => g.up && near(g.end, 1, 1e-6) && g.leap <= 1 && g.after <= 2_000), `they get there by no more than one block in a second, and within two seconds of the words (${got.map((g) => g.after?.toFixed(0)).join(', ')} ms)`, say(got));
  await ctx.close();
}), moving(async ({ same }) => {
  const w = world({ queue: 'unlisted', network: { block_weight_median: null } }), { ctx, page } = await sky(w), run = [];
  /** How many of the three have anything painted, and what the tiers' last line says. */
  const look = async () => page.evaluate(() => [[...document.querySelectorAll('.mm-sky')].map((c) => (c.width && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v) => v) ? 1 : 0)).join(''), document.querySelector('.mm-wx')?.textContent ?? null]);
  for (const o of [{}, { queue: 'ok', rows: [] }, { queue: 'nomodel', rows: undefined }]) { Object.assign(w, o); await answers(page, w, 0); run.push(await look()); }
  same(run, Array(3).fill(['000', null]), 'no streak, no words and no button without a list, from an empty one, or where nobody says what a block weighs');
  const here = ['111', `${pending(138)}pause the streaks`], late = [];
  w.queue = 'ok';
  await told(page, '.mm-wx span', pending(138)); await pause(page); late.push(await look());
  // from now on no answer can be read, and the last list stays
  w.queue = 'malformed';
  await again(page);
  await at(page, 30);
  await told(page, '[data-mm-fig="next"] [data-mm-value]', '1:11'); await pause(page, 100); late.push(await look());
  await at(page, 31);
  await page.waitForSelector('.mm-wx', { state: 'detached', timeout: 4000 }).catch(() => {}); await pause(page, 100); late.push(await look());
  w.queue = 'ok';
  await told(page, '.mm-wx span', pending(138), 9000); await pause(page); late.push(await look());
  same(late, [here, here, ['000', null], here], 'there are some from a list that counts, also when it is 30 s old and later reads have failed; from an older one there are none, and with the next good one they are back');
  await ctx.close();
}));

/** For how many frames a second each of those asks that take the frames of the clock the site shares. */
const taken = (page) => page.evaluate(() => [...window.__seats.values()]);
const CONTROLS = Object.values(SKY).map((s) => `${s} :is(button, select, a, input, summary, [tabindex="0"])`).join(', ');
section(null, ...[1440, 390].map((width) => moving(async ({ ok, same }) => {
  const w = world({ rows: HEAVY, tiers: tiersAt(null, 3, 1, 1) }), { ctx, page } = await sky(w, { width });
  await told(page, '.mm-wx span', pending(230));
  await blown(page, 1);
  // the last of the controls comes with the block list
  await page.waitForSelector('[data-mm-plot="beats"]');
  // the colours in the order in which they are laid on one another
  const over = await page.evaluate(() => (window.__sky[1].at(-1)?.strokes ?? []).map((s) => s.ink)), ill = [], n = [];
  // on a phone the tiles of the strip are pushed aside, so there they may be past the edge
  const read = async (name) => { for (const c of ['.mm-vit', '.mm-tiers, .mm-nx']) { const f = await faults(page, c, '.sr-only', over); n.push([f.n, f.min]); ill.push(...f.bad.filter((x) => c !== '.mm-vit' || width > 700 || !/(past the edge|cut off)$/.test(x)).map((x) => `${name}: ${x}`)); } ill.push(...(await crowded(page)).map((x) => `${name}: ${x}`)); };
  await read('full');
  // what a click on each control hits
  await page.evaluate(() => { window.__hit = []; for (const type of ['pointerdown', 'click']) document.addEventListener(type, (e) => window.__hit.push([type, e.target]), true); document.addEventListener('mousedown', (e) => { if (e.target.tagName === 'SELECT') e.preventDefault(); }, true); });
  const got = [];
  for (const e of await page.$$(CONTROLS)) {
    const b = await e.boundingBox();
    if (b) { await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); got.push(await e.evaluate((e) => [e.dataset.mmPlot ?? Object.keys(e.dataset)[0] ?? e.tagName, window.__hit.splice(0).filter(([, t]) => e.contains(t)).map(([type]) => type).join()])); }
  }
  await shut(page);
  same([got.length >= 6, got.filter(([, x]) => x !== 'pointerdown,click'), await page.$$eval('.mm-sky', (es) => es.map((e) => [getComputedStyle(e).pointerEvents, e.getAttribute('aria-hidden')].join()))], [true, [], Array(3).fill('none,true')], `${width} px: a click on each control of the three cells arrives there (${got.map(([x]) => x).join(', ')}), and none of the streaks takes a pointer or is told to a screen reader`);
  Object.assign(w, { rows: QROWS.slice(0, 2), tiers: undefined, complete: false });
  await told(page, '.mm-wx span', pending(27)); await read('quiet, in part');
  w.queue = 'malformed';
  await again(page); await at(page, 29); await told(page, '[data-mm-fig="next"] [data-mm-value]', '1:10'); await read('29 s old');
  ok(ill.length === 0 && n.every(([k]) => k >= 24) && say(over) === say([ORANGE, BROWN]), `${width} px: full, quiet and 29 s old, every text of the three cells has 4.5:1 or more where an orange and a brown streak cross behind it (lowest ${Math.min(...n.map(([, c]) => c)).toFixed(2)}), is 12 px or larger and whole, and none lies on another`, `${ill.slice(0, 4).join(' | ')} ${say(n)}`);
  // what lies on what, from the top down, at points all over the cells: the streaks take the pointer for that moment
  await page.addStyleTag({ content: '.mm .mm-sky { pointer-events: auto !important }' });
  const lies = await page.evaluate((S) => S.map((sel) => {
    const e = document.querySelector(sel), r = e.getBoundingClientRect(), sky = e.querySelector('.mm-sky'), out = [0, 0];
    for (let x = 6; x < Math.min(r.width, innerWidth - r.left); x += 12) for (let y = 6; y < r.height - 2; y += 12) { const l = document.elementsFromPoint(r.left + x, r.top + y), i = l.indexOf(sky); const fine = i >= 0 && l[i + 1] === e && l.slice(0, i).every((o) => e.contains(o)); out[fine ? 0 : 1]++; if (!fine) out[2] ??= `${x} ${y} ${l.slice(0, 4).map((o) => o.className || o.tagName)}`; }
    return out;
  }), Object.values(SKY));
  ok(lies.every(([good, bad]) => good > 200 && bad === 0), `${width} px: at every one of ${sum(lies.map(([n]) => n))} points of the three cells the streaks lie on the cell's own ground and under everything else in it`, say(lies));
  const feet = [];
  for (const px of width === 390 ? [390, 320, 700] : [1440, 1136]) {
    await page.setViewportSize({ ...page.viewportSize(), width: px });
    await pause(page, 100);
    // with them and without at one go, so that nothing else can change in between
    feet.push(await page.evaluate((px) => {
      const boxes = () => [...document.querySelectorAll('.mm *')].filter((e) => !e.closest('.mm-sky, .mm-wx')).map((e) => { const r = e.getBoundingClientRect(); return [e.getAttribute('class') ?? e.tagName, r.left, r.top, r.width, r.height].join(' '); }), was = boxes();
      const line = document.createRange(), [says, stop, cell] = ['.mm-wx span', '.mm-wx button', '.mm-tiers'].map((s) => document.querySelector(s).getBoundingClientRect());
      line.selectNodeContents(document.querySelector('[data-mm-tiers-note]'));
      const note = [...line.getClientRects()].at(-1), beside = says.top < note.bottom - 4;
      const clear = (beside ? says.left - note.right >= 12 : says.top > note.bottom - 1 && says.bottom < cell.bottom - 1) && stop.left >= says.right && Math.abs(cell.right - stop.right - 9) < 0.5;
      const none = document.head.appendChild(document.createElement('style'));
      none.textContent = '.mm .mm-sky, .mm .mm-wx { display: none }';
      const now = boxes();
      none.remove();
      return { px, parts: now.length, moved: was.filter((x, i) => x !== now[i]), where: beside ? 'beside' : 'under', clear };
    }, px));
  }
  const wides = feet.map((f) => f.px).join(', ');
  ok(feet.every((f) => f.parts > 500 && f.moved.length === 0), `${wides} px: with them and without, each of the ${feet[0].parts} parts of the page is at the same place and as big`, say(feet));
  ok(feet.every((f) => f.clear) && say(feet.map((f) => f.where)) === say(width === 390 ? ['under', 'under', 'beside'] : ['beside', 'under']), `${wides} px: what they say stands at the right end of the tiers' last line, and where there is no room for both under it, clear of its letters`, say(feet.map((f) => [f.px, f.where, f.clear])));
  await ctx.close();
})));

/** In the next 20 frames of the browser: how often each of the three is drawn, and how many places ask for frames beside those in `usual`. */
const blows = async (page, usual = {}) => {
  await pause(page, 150);
  const from = await drawings(page);
  await asking(page, 0);
  await page.evaluate(() => new Promise((done) => { let n = 20; const next = () => (n-- ? window.__nextFrame(next) : done()); next(); }));
  const who = await page.evaluate(() => window.__raf), to = await drawings(page);
  return { who, more: Object.keys(who).filter((x) => !(x in usual)).length, n: to.map((x, i) => x - from[i]) };
};
/** Which of them are drawn, by number: five times or more in those frames. Fewer are written with a question mark. */
const which = ({ n }) => n.map((x, i) => (x > 4 ? `${i + 1}` : x ? `${i + 1}?` : '')).join('');
/** `n` frames of a screen that has 120 in a second, one after another as the page works them off. The clock of the gates sends one every 16 ms, and of those 30 and 60 a second take the same ones. */
const screened = (page, n) => page.evaluate(async (n) => {
  if (!window.__screen) {
    let due = new Map(), id = 0, t = Math.max(performance.now(), Number(document.timeline.currentTime)) + 1_000;
    window.requestAnimationFrame = (cb) => { due.set(++id, cb); return id; };
    window.cancelAnimationFrame = (i) => { due.delete(i); };
    Object.defineProperty(document.timeline, 'currentTime', { configurable: true, get: () => t });
    window.__screen = () => { t += 1_000 / 120; const now = due; due = new Map(); now.forEach((cb) => cb(t)); };
  }
  for (; n; n--) { window.__screen(); for (let i = 0; i < 5; i++) await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); }
}, n);
section(null, moving(async ({ ok, same }) => {
  const { ctx, page } = await sky(world());
  await blown(page, 1);
  const on = await taken(page);
  await calm(page);
  await pause(page);
  same([on, await taken(page)], [[30], []], 'all three have one subscription to the clock that the site shares, for 30 frames a second, and with them paused nobody has one');
  // from now on the frames are those above. The last one that was asked for before is waited for
  await screened(page, 0);
  await pause(page, 100);
  const from = await drawings(page);
  await press(page, STOP);
  await pause(page);
  await screened(page, 300);
  const ts = await page.evaluate((from) => Object.values(window.__sky).map((l, i) => l.slice(from[i]).map((d) => d.t)), from), took = ts.map((t) => Math.min(...t.slice(30).map((x, i) => x - t[i])));
  // 31 of them take a second, less the one frame of that screen by which each can come late or in time
  ok(took.every((x) => x > 991 && x < 1_010) && ts.every((t) => near(t.length, 75, 1) && t.join() === ts[0].join()), `on a screen of 120 frames a second they are drawn in 30 of them, from the first one on (31 drawings take ${took.map((x) => x.toFixed(0)).join(', ')} ms), and all three in the same ones`, say([took, ts.map((t) => [t.length, ...t.slice(0, 4).map((x) => x - t[0])])]));
  await ctx.close();
}), alone(async ({ same }) => {
  const w = world({ median: 415_000 }), { ctx, page } = await sky(w);
  await blown(page, 1);
  await calm(page);
  const { who: usual } = await blows(page);
  await press(page, STOP);
  const on = await blows(page, usual);
  await setHidden(page, true);
  const hidden = await blows(page, usual);
  await setHidden(page, false);
  const back = await blows(page, usual);
  same([on, hidden, back].map((x) => [which(x), x.more]), [['123', 1], ['', 0], ['123', 1]], 'one place asks for frames, and draws all three; in a hidden tab none is asked for and nothing is drawn, and after it they go on');
  // the pool's answer without its model: the network's own median takes its place
  w.queue = 'nomodel';
  same([await told(page, '.mm-wx span', pending(138)), which(await blows(page))], [pending(138), '123'], "where the pool's answer has no model the network's own median is the block's");
  w.queue = 'ok';
  // a reader who stops them, goes to another page of the site and comes back
  await page.waitForSelector(STOP);
  await calm(page);
  const go = (to) => page.evaluate((to) => { if (to) { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')); } else history.back(); }, to);
  await go('/learn');
  await page.waitForSelector('.mm', { state: 'detached' });
  await go();
  await page.waitForSelector('.mm-wx');
  same([await page.$eval('.mm-wx', (e) => e.dataset.mmWx), which(await blows(page))], ['stopped', ''], 'a reader who stopped them, went to another page of the site and came back finds them stopped');
  await ctx.close();
}), async ({ same }) => {
  // a window so low that one of them fits, and the strata, which are higher, leave room for none
  const { ctx, page } = await sky(world(), { width: 390, height: 300 }), run = [];
  await ready(page);
  await calm(page);
  const { who: usual } = await blows(page);
  await press(page, STOP);
  for (const cell of ['.mm-vit', '.mm-tiers', '.mm-strata', '.mm-nx', '.mm-pay']) { await show(page, cell); const x = await blows(page, usual); run.push([cell, which(x), x.more]); }
  same(run, [['.mm-vit', '1', 1], ['.mm-tiers', '2', 1], ['.mm-strata', '', 0], ['.mm-nx', '3', 1], ['.mm-pay', '', 0]], 'scrolled to each of them it is the only one that is drawn, and where none is in view no frame is asked for');
  await ctx.close();
}, async ({ same }) => {
  const got = [], shots = [];
  for (const o of [{ reduce: true }, { reduce: true, qs: '?tier=low' }]) {
    const w = world({ median: 2_075_000 }), { ctx, page } = await sky(w, o), like = async (p) => { const [a, b] = [await many(page), await due(page, p)]; return a.every((n, i) => near(n, b[i].n, 1)); };
    await told(page, '.mm-wx span', pending(20));
    const still = await blows(page), first = await like(0.2), from = await drawings(page);
    shots.push(await page.$$eval('.mm-sky', (es) => es.map((e) => e.toDataURL())));
    w.median = 415_000;
    const words = await told(page, '.mm-wx', pending(100));
    await answers(page, w, 1);
    got.push([which(still), Object.values(still.who).filter((n) => n > 4).length, first, (await drawings(page)).map((n, i) => n - from[i]), await like(1), words, Boolean(await page.$(STOP))]);
    await ctx.close();
  }
  same([got, shots[0].map((x, i) => x === shots[1][i])], [Array(2).fill(['', 0, true, [1, 1, 1], true, pending(100), false]), [true, true, true]], 'under reduced motion they stand, on a fast device and on one of the low tier, without a frame and without a button; another list is drawn once, and two loads give the same picture');
}, ...[[1440, ['by mouse', (page) => page.click(STOP)], ['with Enter', (page) => page.keyboard.press('Enter')]], [390, ['by touch', (page) => page.tap(STOP)], ['with the space bar', (page) => page.keyboard.press(' ')]]].map(([width, ...ways]) => moving(async ({ same }) => {
  const { ctx, page } = await sky(world({ median: 553_333 }), { width, touch: width === 390 });
  await blown(page, 0.75);
  await keep(page, true);
  await page.waitForFunction((from) => Object.values(window.__sky).every((l, i) => l.length > from[i]), await drawings(page), { timeout: 6000 }).catch(() => {});
  const names = async () => [...await Promise.all(['pause the streaks', 'play the streaks'].map((name) => page.getByRole('button', { name, exact: true }).count())), await text(page, STOP)].join();
  const kept = () => page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie, location.href]));
  /** Whether from drawing `a` to drawing `b` of each cell every streak went on, and no further than its speed takes it. */
  const gone = (a, b) => page.evaluate(([a, b]) => Object.values(window.__sky).every((l, i) => { const [p, q] = [l[a[i]], l[b[i]]], [P, Q] = [p, q].map((d) => d.strokes.flatMap((s) => s.pts)); return P.length > 50 && P.length === Q.length && P.every(([x], j) => { const by = Q[j][0] - x; return by < -200 || (by > -0.01 && by < (51.5 * 1.4 * (q.t - p.t)) / 1000 + 0.01); }); }), [a, b]);
  const last = async () => (await drawings(page)).map((n) => n - 1), before = await kept(), run = [];
  for (const [, push] of ways) {
    await page.focus(STOP);
    const was = await names(), a = await last();
    await push(page);
    await page.waitForSelector('[data-mm-wx="stopped"]', { timeout: 3000 }).catch(() => {});
    await pause(page, 50);
    const b = await last(), stopped = await names(), still = which(await blows(page)), c = await last();
    const there = await gone(a, b);
    await push(page);
    await page.waitForFunction((c) => Object.values(window.__sky).every((l, i) => l.length > c[i] + 3), c, { timeout: 6000 }).catch(() => {});
    // the first drawing after it is the last one before it
    const same3 = await page.evaluate((c) => Object.values(window.__sky).every((l, i) => JSON.stringify(l[c[i]].strokes) === JSON.stringify(l[c[i] + 1]?.strokes)), c);
    run.push([was, stopped, there, still, c.join() === b.join(), await names(), same3, await gone(c.map((n) => n + 1), c.map((n) => n + 3)), await kept() === before]);
  }
  same(run, ways.map(() => ['1,0,pause the streaks', '0,1,play the streaks', true, '', true, '1,0,pause the streaks', true, true, true]), `${width} px, ${ways.map(([how]) => how).join(' and ')}: \`pause\` stops all three where they are, without another drawing, \`play\` goes on from there, the button's name says which of the two it does, and nothing is written into the browser`);
  await ctx.close();
})), moving(async ({ same }) => {
  const w = world({ median: 2_075_000 }), { ctx, page } = await sky(w), few = await blown(page, 0.2), lots = await due(page, 1);
  // pressed in the page itself, at the first drawing in which there are neither as many as before nor as many as there will be
  const cut = page.evaluate(([few, lots, STOP]) => new Promise((pressed) => {
    const next = () => {
      const all = Object.values(window.__sky), n = all.map((l) => l.at(-1).strokes.reduce((n, s) => n + s.n, 0));
      if (n.some((x, i) => x < few[i].n + 1)) return window.__nextFrame(next);
      const was = [all.map((l) => l.length), n, n.every((x, i) => x < lots[i].n - 1)];
      document.querySelector(STOP).click();
      pressed(was);
    };
    next();
  }), [few, lots, STOP]);
  w.median = 415_000;
  await told(page, '.mm-wx span', pending(100));
  const [drawn3, n, between] = await cut;
  await pause(page, 100);
  const stand = [await drawings(page), await many(page)];
  await press(page, STOP);
  await blown(page, 1);
  const first = await page.evaluate((from) => Object.values(window.__sky).map((l, i) => l[from[i]].strokes.reduce((n, s) => n + s.n, 0)), drawn3);
  same([between, stand, first, (await many(page)).every((x, i) => near(x, lots[i].n, 1))], [true, [drawn3, n], n, true], 'pressed on the way from 0.2 blocks to a whole one, `pause` leaves them as they are at that moment, and `play` takes them on from there to the whole one');
  await ctx.close();
}), ...[360, 390, 430].map((width) => moving(async ({ same }) => {
  // a phone. All three are in view at once here, as they never are on one
  const w = world({ rows: HEAVY, tiers: tiersAt(null, 3, 1, 1) }), { ctx, page } = await sky(w, { width, touch: true, qs: '?tier=low' });
  await told(page, '.mm-wx span', pending(230));
  await blown(page, 1);
  // what lies where on the tiers' last line. Everywhere in each of them, but for the button's round corners, it is what a tap reaches
  const there = await page.evaluate((STOP) => {
    const [note, says, stop, cell] = ['[data-mm-tiers-note]', '.mm-wx span', STOP, '.mm-tiers'].map((s) => document.querySelector(s)), bad = [];
    const texts = (e) => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()]; };
    const all = [[note, texts(note)], [says, texts(says)], [stop, [stop.getBoundingClientRect()]]], box = cell.getBoundingClientRect(), foot = Math.max(...all[0][1].map((r) => r.bottom)), [S, B] = [all[1][1], all[2][1][0]];
    for (const [e, rs] of all) for (const r of rs) {
      if (r.left < box.left + 9 || r.right > box.right - 8 || r.right > innerWidth || r.bottom > box.bottom - 9) bad.push(`${e.textContent} leaves the cell`);
      for (let x = r.left + 2; x < r.right - 1; x += 3) for (let y = r.top + 2; y < r.bottom - 1; y += 3) { const t = document.elementFromPoint(x, y); if (!e.contains(t)) bad.push(`${t?.className} on ${e.textContent} at ${x.toFixed()} ${y.toFixed()}`); }
    }
    if (new Set(S.map((r) => r.top)).size !== 1 || S[0].top < foot || B.top < foot) bad.push(`not on one line under the note: ${[foot, ...S.map((r) => r.top), B.top]}`);
    if (B.left < S.at(-1).right || Math.abs(S[0].top + S[0].bottom - B.top - B.bottom) > 2 || B.height < 24) bad.push('no control of 24 px right after the words');
    window.__hit = [];
    document.addEventListener('pointerdown', (e) => window.__hit.push(e.target), true);
    return bad.slice(0, 4);
  }, STOP), taps = [], state = () => page.$eval('.mm-wx', (e) => e.dataset.mmWx), run = [];
  const tap = async (sel) => { const b = await (await page.$(sel)).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await pause(page, 50); taps.push(await page.$eval(sel, (e) => window.__hit.splice(0).map((t) => e.contains(t)).join())); };
  const look = async () => run.push([await state(), await taken(page), which(await blows(page))]);
  for (const sel of ['[data-mm-tiers-note]', '.mm-wx span']) await tap(sel);
  await look();
  for (let i = 0; i < 2; i++) { await tap(STOP); await look(); }
  same([there, taps], [[], Array(4).fill('true')], `${width} px, on a device of the low tier: the note of the tiers, and under it on a line of their own the streaks' words and the button of 24 px, lie clear of one another, and a tap on each arrives there`);
  same(run, [['on', [30], '123'], ['stopped', [], ''], ['on', [30], '123']], `${width} px there: all three move, 30 times a second as on any other. A tap on the button stops them, and the next one lets them go on`);
  // from now on a frame comes when it is sent, and the first ones after a leap of the clock. Half a second after another list has come, and before they are as few as that is due, motion is switched off
  await screened(page, 0);
  await pause(page, 100);
  await screened(page, 12);
  const lots = await many(page);
  w.median = 3_450_000;
  await told(page, '.mm-wx span', pending(20));
  await screened(page, 60);
  const on = await many(page), from = await drawings(page), few = await due(page, 0.2);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForSelector('[data-mm-wx="still"]', { timeout: 4000 }).catch(() => {});
  await pause(page);
  const still = await many(page), once = (await drawings(page)).map((n, i) => n - from[i]);
  await screened(page, 30);
  same([on.map((n, i) => n < lots[i] - 1 && n > few[i].n + 1), still.map((n, i) => near(n, few[i].n, 1)), once, (await drawings(page)).map((n, i) => n - from[i]), await text(page, '.mm-wx'), await page.$$eval(STOP, (es) => es.length)], [Array(3).fill(true), Array(3).fill(true), [1, 1, 1], [1, 1, 1], pending(20), 0], `${width} px there: motion that the reader's device switches off on the way from a full block to 0.2 leaves them as many as 0.2 are due, in one drawing, and without the button; none is drawn after it`);
  await ctx.close();
})));

/* ══ §17 · the missing times ══════════════════════════════════════════════ */
/** What the recorder knows: all but these. */
const knows = (...ns) => firstOf({ since: T0 - 7_200, rows: [...QROWS, { n: 7 }].filter((r) => !ns.includes(r.n)).map((r) => [id(r.n), T0 - 640]) });
/** The record as it comes over the site's edge, which gives an answer again for 60 s, and for 120 s more while it fetches the next one (`poolrecord` in api/feeds.js). `known`: what the recorder knows at so many seconds. `from`: when the edge has an answer from already, before the page opens. */
const edged = (w, known, from = null) => {
  let kept = from === null ? null : { at: from, first: known(from) };
  return Object.defineProperty(Object.assign(w, { now: 0 }), 'first', { get: () => {
    const was = kept, age = was ? w.now - was.at : Infinity;
    if (age >= 60) kept = { at: w.now, first: known(w.now) };
    return (age > 180 ? kept : was).first;
  } });
};
const unseen = (rows) => rows.map((r) => ({ ...r, seen: null }));
const readings = (log) => asks(log, 'poolrecord&res=1m');
/** What the row says once it says `words`, or once it is gone where that is null; or what it says instead. */
const aged = async (page, n, words) => {
  const age = `${row(n)} .mm-c-age`;
  if (words !== null) return told(page, age, words);
  await page.waitForSelector(row(n), { state: 'detached', timeout: 4000 }).catch(() => {});
  return text(page, age);
};
/**
 * Goes to `s` seconds. Waits for as many readings as are due by then, for a whole answer after them, with which the
 * page would ask for one more, and until the rows of `ns` say what they should by then. Gives what there is.
 */
const look17 = async (page, w, log, [s, due, ...says], ...ns) => {
  await at(page, s);
  for (let i = 0; i < 40 && readings(log) < due; i++) await page.waitForTimeout(100);
  await answers(page, w, 1);
  const said = [];
  for (const [i, n] of ns.entries()) said.push(await aged(page, n, says[i]));
  return [s, readings(log), ...said];
};
section('§17 · the missing times — the record is read again a minute after it was read, and three times at most', async ({ same }) => {
  // the strata are far. The recorder looks at 20 s, 80 s and so on: 1 has come just before the page opened, 7 comes after 240 s, and it never sees 2. The list is a part of the pool: of a whole one the page would know itself when a later one came
  const w = edged(world({ answer: { receive_time_source: 'first_seen' }, complete: false, rows: unseen(QROWS) }), (s) => knows(2, ...(s < 20 ? [1] : []), ...(s < 260 ? [7] : [])));
  const { ctx, page, log } = await open(w), run = [], late = { n: 7, block: 1, w: 9_000, rate: 990_000, tier: 'fastest' };
  await ready(page);
  await told(page, `${row(3)} .mm-c-age`, '10 m');
  const want = [[1, 1, '—', '—', null], [59, 1, '—', '—', null], [60, 2, '—', '—', null], [119, 2, '—', '—', null], [120, 3, '12 m', '—', null], [179, 3, '13 m', '—', null], [180, 4, '13 m', '—', null], [240, 4, '14 m', '—', null], [250, 5, '14 m', null, '—'], [310, 6, '15 m', null, '—'], [370, 7, '16 m', null, '16 m'], [431, 7, '17 m', '—', '17 m']];
  const lists = { 250: [...QROWS.filter((r) => r.n !== 2), late], 431: [...QROWS, late] };
  for (const x of want) {
    const s = (w.now = x[0]);
    if (lists[s]) { await at(page, s); w.rows = unseen(lists[s]); await answers(page, w, 1); }
    run.push(await look17(page, w, log, x, 1, 2, 7));
  }
  same(run, want, "over the site's edge, which gives an answer again, one that had just come when the page opened has its time from the third reading, two minutes after the first, and so has one that comes later. One that the record does not know is looked for three times, a minute apart, and not again, also when it left the list and is back");
  await ctx.close();
}, async ({ same }) => {
  const w = edged(world({ answer: { receive_time_source: 'first_seen' }, rows: unseen(QROWS) }), (s) => knows(...(s < 20 ? [1] : [])), -40);
  const { ctx, page, log } = await open(w), run = [];
  await ready(page);
  await told(page, `${row(3)} .mm-c-age`, '10 m');
  const want = [[1, 1, '—'], [59, 1, '—'], [60, 2, '11 m'], [121, 2, '12 m'], [182, 2, '13 m']];
  let theirs;
  for (const x of want) {
    // the edge had its answer before the page opened. Another reader asks at 35 s, and by that it has a newer one for this page
    if (x[0] === 59) { w.now = 35; theirs = w.first.rows.length; }
    w.now = x[0];
    run.push(await look17(page, w, log, x, 1));
  }
  same([run, theirs], [want, QROWS.length], 'where another reader has asked in the meantime it has its time from the second reading, a minute after the first, and there is no third');
  await ctx.close();
}, async ({ same }) => {
  const w = world({ answer: { receive_time_source: 'first_seen' }, rows: unseen(QROWS), first: knows() }), { ctx, page, log } = await open(w), run = [];
  await ready(page);
  for (const s of [1, 61, 122, 183]) { await at(page, s); await answers(page, w); run.push(readings(log)); }
  same([run, (await page.$$eval('[data-mm-row] .mm-c-age', (es) => es.map((e) => e.textContent.trim()))).filter((t) => t === '—').length], [[1, 1, 1, 1], 0], 'where every one has its time there is no second reading');
  await ctx.close();
}, async ({ same }) => {
  // the strata want the record too, once a minute while they are near: whoever asks, there are never two within one
  const w = world({ answer: { receive_time_source: 'first_seen' }, complete: false, rows: unseen(QROWS), first: knows(1, 2, 7) }), { ctx, page, log } = await open(w), run = [];
  await ready(page);
  await told(page, `${row(3)} .mm-c-age`, '10 m');
  const look = async (...x) => run.push(await look17(page, w, log, x));
  await look(60, 2);
  await show(page, '.mm-strata'); await pause(page, 100);
  await look(70, 2); await look(119, 2); await look(120, 3); await look(179, 3); await look(180, 4);
  await top(page); await pause(page, 100);
  w.rows = unseen([...QROWS, { n: 7, block: 1, w: 9_000, rate: 990_000, tier: 'fastest' }]);
  await look(200, 4); await look(239, 4); await look(240, 5); await look(299, 5);
  same(run, [[60, 2], [70, 2], [119, 2], [120, 3], [179, 3], [180, 4], [200, 4], [239, 4], [240, 5], [299, 5]], 'with the strata near they read it once a minute, and the missing times take those readings; when they are gone again the next one without a time waits until a minute is over');
  await ctx.close();
}, async ({ same }) => {
  // more than the 1,000 from which on the page forgets some: those that are listed no more, and here all are
  const w = world({ answer: { receive_time_source: 'first_seen' }, complete: false, rows: unseen(rowsOf(1_100, 1, 1_000, 2_000, 900_000, 'fast')), first: knows() }), { ctx, page, log } = await open(w), run = [], want = [[1, 1], [60, 2], [120, 3], [180, 4], [240, 4], [300, 4]];
  await ready(page);
  for (const x of want) run.push(await look17(page, w, log, x));
  same(run, want, 'and 1,100 that never get a time are looked for three times and not again, as one is');
  await ctx.close();
});

/* ══ §18 · `fast` ═════════════════════════════════════════════════════════ */
const FAST = 'rgb(255, 168, 102)', AMBER = 'rgb(255, 140, 59)';
/** Whether canvases have the one colour, and the other one at most where two inks meet, strong or faint. */
const dyed = async (page, sel) => {
  const [fast, amber] = await page.$$eval(sel, (es, two) => two.map((c) => es.reduce((n, e) => { const d = e.getContext('2d').getImageData(0, 0, e.width, e.height).data, rgb = c.match(/\d+/g); for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 40 && rgb.every((v, j) => Math.abs(d[i + j] - v) < 4)) n++; return n; }, 0)), [FAST, AMBER]);
  return fast >= 100 && amber * 100 < fast ? 'fast' : `${fast} px fast, ${amber} px amber`;
};
/** Every shape in `root` that wears one of the two, text left out: which of them, in what cell, and its class or else its tag. */
const worn = (page, root = '.mm') => page.$eval(root, (root, two) => {
  const out = new Set();
  for (const e of root.querySelectorAll('*')) for (const part of ['', '::before', '::after']) {
    const s = getComputedStyle(e, part || null), has = [s.backgroundColor, s.backgroundImage, s.fill, s.stroke].join();
    if (part && s.content === 'none') continue;
    two.forEach((c, i) => { if (has.includes(c)) out.add(`${['fast', 'amber'][i]} ${e.closest('.mm-proj, .mm-c, .mm-insp, .mm-it')?.classList[e.closest('.mm-insp, .mm-it') ? 0 : e.closest('.mm-c') ? 2 : 1]} ${e.getAttribute('class') || e.tagName.toLowerCase()}${part}`); });
  }
  return [...out].sort();
}, [FAST, AMBER]);
section('§18 · `fast` — one colour in every place, and what is no tier keeps the old one', async ({ same }) => {
  // the newest block holds twelve, in every tier, so that its mosaic has a `fast` one
  const ids = Array.from({ length: 12 }, (_, i) => id(700 + i)), list = ids.map((_, i) => [600, [4_100_000, 400_000, 90_000, 30_000][i % 4]]);
  const w = whole({ mined: { [H]: ids } }), { ctx, page } = await full(Object.assign(w, { known: { ...w.known, [`block/${H}/weights`]: weightsOf(H, list) } }));
  await ready(page); await drawn(page); await settled(page);
  const all = await worn(page);
  same([await dyed(page, '.mm-band canvas'), await dyed(page, '.mm-ves canvas'), all.filter((x) => x.startsWith('fast '))], ['fast', 'fast', ['fast mm-it mm-face::before', 'fast mm-proj i', 'fast mm-strata i', 'fast mm-strata path', 'fast mm-table i', 'fast mm-tiers i']], "it is #ffa866 in the strip's dots, the slabs, the field and its bar, the tiers, the strata and the table");
  same(all.filter((x) => x.startsWith('amber ')), ['amber mm-cad mm-iv', 'amber mm-hash-c mm-line', 'amber mm-nx mm-beat', 'amber mm-nx mm-g1', 'amber mm-pay mm-bub'], "what is no tier is #ff8c3b as before: the intervals, the hashrate, the heartbeat, the ring's second part and the payouts' second shade");
  const sheets = [];
  for (const [open1, pic, look] of [[slab(H), '[data-mm-pic="mosaic"]', () => worn(page, '[data-mm-pic="mosaic"]')], [slab(H + 1), '[data-mm-pic="tiles"]', () => worn(page, '[data-mm-pic="tiles"]')], [row(101), '[data-mm-p="fee"] canvas', () => dyed(page, '[data-mm-p="fee"] canvas')]]) {
    await press(page, open1);
    await page.waitForSelector(pic);
    await page.$eval(pic, (e) => e.scrollIntoView({ block: 'center' }));
    await pause(page, 400);
    sheets.push(await look());
  }
  same(sheets, [['fast mm-insp path'], ['fast mm-insp i'], 'fast'], "and in the inspector, in a block's mosaic, in the tiles of the next one and in the bars of a transaction's place by fee");
  await ctx.close();
});

/* ══ §19 · what a frame of the weather takes ══════════════════════════════ */
section('§19 · what a frame of the weather takes', alone(async ({ ok }) => {
  // from the first canvas that is wiped to the last line that is drawn, by the browser's own clock, and every task over 50 ms
  const watch = () => {
    const P = CanvasRenderingContext2D.prototype, now = performance.now.bind(performance), all = (window.__took = []), long = (window.__long = []);
    let id, n;
    const tap = (name, note) => { const f = P[name]; P[name] = function (...a) { const mine = this.canvas.dataset?.mmSky; if (mine && name === 'clearRect') note(); const r = f.apply(this, a); if (mine && name === 'stroke') note(); return r; }; };
    tap('clearRect', () => { const t = Number(document.timeline.currentTime); if (t !== id) { id = t; n = now(); all.push([0, 0]); } all.at(-1)[1]++; });
    tap('stroke', () => { all.at(-1)[0] = now() - n; });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => long.push(Math.round(e.duration)))).observe({ type: 'longtask' });
  };
  const { ctx, page } = await open(world(), { init: watch, qs: '?tier=high', width: 1760, height: 1800, dpr: 2 });
  await ready(page); await settled(page);
  await told(page, '.mm-wx span', pending(138));
  await pause(page, 1500);
  const runs = [];
  // the machine that runs this has other work too: the page's own is what the quietest of three tries takes
  do runs.push(await page.evaluate(async () => {
    window.__took.length = 0; window.__long.length = 0;
    while (window.__took.length < 61) await new Promise((r) => { window.__nextFrame(r); });
    const all = window.__took.slice(0, 60), took = all.map(([t]) => t).sort((a, b) => a - b);
    return { mid: took[30], most: took[59], cells: Math.min(...all.map(([, n]) => n)), long: [...window.__long] };
  })); while ((runs.at(-1).mid > 1 || runs.at(-1).long.length) && runs.length < 3);
  const { mid, most, cells, long } = runs.at(-1);
  ok(cells === 3 && mid <= 1 && long.length === 0, `1,760 px, two pixels for one and a full block: a frame of all three takes ${mid.toFixed(2)} ms in the middle of 60 (most ${most.toFixed(2)}), and no task of the page over 50 ms`, say(runs));
  await ctx.close();
}));

/* ══ §20 · the storm behind the ribbon ════════════════════════════════════ */
/** Notes each picture of the storm, when it is on the screen: how many streaks it has, how far they went on the whole, px, and how many lights: comets, and those of an arc.
 *  One that is only laid down once more, because words stand elsewhere, is no new picture and is counted by itself.
 *  `__blown`: how long the storm has blown by its own clock, ms. A picture takes it on by 50 ms at the most, so on a slow machine it goes slower than the one on the wall. */
const gale = () => {
  const P = WebGL2RenderingContext.prototype, { drawArrays, bufferData } = P, all = (window.__gale = []);
  let last, now = { n: 0, far: 0, lights: 0 }, made = false;
  window.__relaid = 0; window.__blown = 0;
  P.bufferData = function (to, list, ...a) { last = list; return bufferData.call(this, to, list, ...a); };
  P.drawArrays = function (mode, from, n) {
    window.__gl = this;
    if (mode === this.LINES) { let far = 0; for (let i = 0; i < n * 6; i += 12) far += last[i + 6] - last[i]; Object.assign(now, { n: n / 2, far: far / (n / 2) }); }
    if (mode === this.POINTS) now.lights = n;
    const r = window.__undrawn ? undefined : drawArrays.apply(this, arguments);
    if (mode === this.TRIANGLES && this.getParameter(this.FRAMEBUFFER_BINDING) !== null) made = true;
    else if (mode === this.TRIANGLES) { if (made) { const t = Number(document.timeline.currentTime); window.__blown += Math.min(50, t - (all.at(-1)?.t ?? t)); all.push({ ...now, t }); } else window.__relaid++; now = { n: 0, far: 0, lights: 0 }; made = false; }
    return r;
  };
};
const halfway = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const STORM = '[data-mm-storm="on"]', pictures = (page) => page.evaluate(() => window.__gale.length);
/** `gov=off`: on a slow machine the page would take away up to half of the streaks, and here they are counted. */
const storm = async (w, o = {}) => { const p = await open(w, { init: gale, qs: '?tier=high&gov=off', gl: true, ...o }); p.page.setDefaultTimeout(15_000); return p; };
/** A pool of `n` hundredths of a block, all at one rate. */
const poolOf = (n, rate, from = 1) => rowsOf(n, 1, from, 3_000, rate, 'fast').map((r) => ({ ...r, rate }));
/** The last `n` pictures from now on. */
const next = async (page, n) => { const from = await pictures(page); await page.waitForFunction(([from, n]) => window.__gale.length >= from + n, [from, n]); return page.evaluate(([from, n]) => window.__gale.slice(from, from + n), [from, n]); };
/** How many streaks a ribbon of `w` by `h` px is due while `n` % of a block are pending, reckoned here. */
const gust = (n, w, h) => { const full = Math.min(1, Math.max(0, (n - 3) / 597)) ** (1 / 2.2), k = Math.min(1, Math.max(0, (full - 0.04) / 0.91)), s = k * k * (3 - 2 * k); return Math.min(9_000, (67 * w * h) / 1_000) * (0.04 + 0.96 * s ** 1.15); };
/** How many streaks it is due, and how many it has once the wind has come up or gone down, which takes some seconds. The three lines of each comet are none:
 *  a list with many new payments sends 60 of them, and when the wind has gone down since they need a quarter of a minute and more to come by. */
const due20 = async (page, n) => {
  const [w, h] = await page.$eval('.mm-vit', (e) => [e.scrollWidth, e.clientHeight]), want = gust(n, w, h);
  await page.waitForFunction((want) => { const l = window.__gale.slice(-5); return l.length === 5 && l.every((p) => p.n - 3 * p.lights > want * 0.86 && p.n - 3 * p.lights < want * 1.02 + 9); }, want, { timeout: 45_000 }).catch(() => {});
  return [Math.round(want), halfway((await next(page, 5)).map((p) => p.n - 3 * p.lights))];
};
/** The words of the ribbon and what is behind them in `shots` pictures: how bright it gets beside them, the lowest contrast, and the words with less than 4.5:1. Their dark halo is taken away, which makes it better than this. */
const behind = async (page, dpr, shots) => {
  const ill = [], words = await page.evaluate(() => {
    const out = [], o = document.querySelector('.mm-vit').getBoundingClientRect(), walk = document.createTreeWalker(document.querySelector('.mm-vit'), NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) { const e = walk.currentNode.parentElement, r = document.createRange(); r.selectNodeContents(walk.currentNode); if (!e.closest('.sr-only')) for (const q of r.getClientRects()) if (q.width > 2 && q.right < innerWidth) out.push([walk.currentNode.textContent.trim(), getComputedStyle(e).color, q.left - o.left, q.top - o.top, q.width, q.height]); }
    return out;
  });
  const veil = await page.addStyleTag({ content: '.mm .mm-vit * { color: transparent !important; text-shadow: none !important } .mm .mm-vit .mm-pv i { visibility: hidden }' });
  let least = 99, bright = 0;
  for (let i = 0; i < shots; i++) {
    const shot = (await page.locator('.mm-vit').screenshot()).toString('base64');
    const got = await page.evaluate(async ([shot, words, dpr]) => {
      const img = new Image(); img.src = `data:image/png;base64,${shot}`; await img.decode();
      const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }), x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      const all = x.getImageData(0, 0, c.width, c.height).data; let most = 0; for (let i = 0; i < all.length; i += 4) most = Math.max(most, all[i]);
      return [most, words.map(([text, colour, l, t, w, h]) => {
        const d = x.getImageData(Math.floor(l * dpr), Math.floor(t * dpr), Math.ceil(w * dpr), Math.ceil(h * dpr)).data, own = lum(colour.match(/[\d.]+/g).map(Number)); let worst = 99;
        for (let i = 0; i < d.length; i += 4) worst = Math.min(worst, (own + 0.05) / (lum([d[i], d[i + 1], d[i + 2]]) + 0.05));
        return [text, worst];
      })];
    }, [shot, words, dpr]);
    bright = Math.max(bright, got[0]);
    for (const [text, worst] of got[1]) { least = Math.min(least, worst); if (worst < 4.5) ill.push(`${text}: ${worst.toFixed(2)}`); }
    if (i < shots - 1) await page.waitForTimeout(500);
  }
  await veil.evaluate((e) => e.remove());
  return { words, ill, least, bright };
};
section('§20 · the storm behind the ribbon, where the browser has WebGL', ...[1440, 1024, 390].map((width) => moving(async ({ ok, same }) => {
  const w = world({ rows: poolOf(43, 80_000) }), { ctx, page } = await storm(w, { width });
  await ready(page); await page.waitForSelector(STORM);
  const got = [await due20(page, 43)];
  // the words stand still from here on, so that what is behind them can be looked at
  const stands = await page.evaluate(() => { const e = document.querySelector('.mm-vit'), c = e.querySelector(':scope > .mm-storm > canvas'), [r, q] = [c, e].map((x) => x.getBoundingClientRect()); return [[r.left - q.left, r.top - q.top, c.clientWidth - e.scrollWidth, c.clientHeight - e.clientHeight].map(Math.round).join(), getComputedStyle(c.parentElement).pointerEvents, c.parentElement.getAttribute('aria-hidden'), document.querySelectorAll('.mm-vit [data-mm-sky]').length, document.querySelectorAll('[data-mm-sky]').length]; });
  same(stands, ['0,0,0,0', 'none', 'true', 0, 2], `${width} px: it is as large as the ribbon with all of its tiles, takes no pointer and is told to no screen reader, and the ribbon has no other streaks; the tiers and the next block keep theirs`);
  const lies = await page.evaluate(() => {
    document.head.append(Object.assign(document.createElement('style'), { textContent: '.mm .mm-storm { pointer-events: auto !important }' }));
    const e = document.querySelector('.mm-vit'), r = e.getBoundingClientRect(), c = e.querySelector('canvas'), out = [0, 0];
    for (let x = 6; x < Math.min(r.width, innerWidth - r.left); x += 12) for (let y = 6; y < r.height - 2; y += 12) { const l = document.elementsFromPoint(r.left + x, r.top + y), i = l.indexOf(c); out[i >= 0 && l[i + 1]?.matches('.mm-storm') && l[i + 2] === e && l.slice(0, i).every((o) => e.contains(o)) ? 0 : 1]++; }
    return out;
  });
  w.rows = poolOf(600, 80_000); got.push(await due20(page, 600));
  w.rows = poolOf(4, 80_000); got.push(await due20(page, 4));
  ok(lies[0] > 60 && lies[1] === 0 && got.every(([want, n]) => n > want * 0.86 && n < want * 1.02 + 9), `${width} px: it lies on the ribbon's ground and under everything else in it, and has as many streaks as 43, 600 and 4 % of a block are due (${got.map(([want, n]) => `${n} of ${want}`).join(', ')})`, `${say(lies)} ${say(got)}`);
  await ctx.close();
})), moving(async ({ ok, same }) => {
  const w = world({ rows: poolOf(43, 20_000) }), { ctx, page } = await storm(w);
  await ready(page); await page.waitForSelector(STORM);
  /** How far a streak goes in a second. One picture takes it on by 0.05 s at the most. */
  const pace = async () => { const l = await next(page, 41); return halfway(l.slice(1).map((p, i) => (p.far * 1000) / Math.min(50, p.t - l[i].t))); };
  await due20(page, 43); await page.waitForTimeout(1_500); const slow = await pace(), before = await page.evaluate(() => Math.max(...window.__gale.map((p) => p.lights)));
  w.rows = poolOf(43, 900_000); await page.waitForTimeout(4_000); const fast = await pace();
  ok(fast > 4 * slow && slow > 5, `a median fee of 900,000 blows more than four times as fast as one of 20,000 (${Math.round(fast)} and ${Math.round(slow)} px a second)`);
  // three payments more: three comets at the most at once, and one at the least
  w.rows = [...w.rows, ...poolOf(3, 900_000, 501)];
  await page.waitForFunction((until) => window.__blown > until || (window.__gale.some((p) => p.lights) && !window.__gale.at(-1).lights), (await page.evaluate(() => window.__blown)) + 15_000, { timeout: 150_000 }).catch(() => {});
  const came = await page.evaluate(() => window.__gale.map((p) => p.lights)), most = Math.max(...came);
  ok(before === 0 && most >= 1 && most <= 3 && came.at(-1) === 0, `the first list brings no comet, and one with three new payments one to three at a time, which are gone after that (${before}, ${most}, ${came.at(-1)})`);
  // a new block: the arc, and behind it the air clears
  const n = halfway((await next(page, 5)).map((p) => p.n)), from = await pictures(page);
  w.head = H + 1; await page.waitForFunction((from) => window.__gale.slice(from).some((p) => p.lights > 20), from); await page.waitForTimeout(1_600);
  const least = Math.min(...(await next(page, 20)).map((p) => p.n));
  ok(least < 0.75 * n, `a new block sends an arc through it, and clears the air: ${least} streaks after ${n}`);
  // and every way to make it stand
  const stands = async (ms = 700) => { await page.waitForTimeout(250); const a = await pictures(page); await page.waitForTimeout(ms); return (await pictures(page)) - a; }, run = [];
  await press(page, STOP); run.push(['stopped', await stands()]); await press(page, STOP); await next(page, 5);
  await setHidden(page, true); run.push(['in a hidden tab', await stands()]); await setHidden(page, false); await next(page, 5);
  await page.evaluate(() => document.querySelector('.mm-pay').scrollIntoView()); run.push(['out of view', await stands()]); await page.evaluate(() => document.querySelector('.mm-vit').scrollIntoView()); await next(page, 5);
  same(run, [['stopped', 0], ['in a hidden tab', 0], ['out of view', 0]], 'it stands while a reader has stopped it, in a hidden tab and out of view, and goes on after each');
  // a list that is too old has no weather
  w.queue = 'malformed'; await again(page); await at(page, 45); await page.waitForSelector('[data-mm-storm="still"]');
  const empty = async () => { const l = await page.evaluate(() => window.__gale.at(-1)); return [l.n, l.lights]; };
  await page.waitForTimeout(400); same([await empty(), await stands(500)], [[0, 0], 0], 'a list that is over 30 s old has no storm');
  const bare = await page.addStyleTag({ content: '.mm .mm-vit { box-shadow: none !important } .mm .mm-vit .mm-vt { visibility: hidden }' }), { bright } = await behind(page, 1, 1); await bare.evaluate((e) => e.remove());
  ok(bright <= 16, `and no trail of the one before stays: without the words the ribbon is nowhere brighter than its ground, which is 13 of 255 and has a grain of 1 (${bright})`);
  w.queue = undefined; await page.waitForSelector(STORM); await next(page, 5);
  // the context goes back when the page is left, here for one that asks for nothing
  await page.evaluate(() => { window.__was = window.__gl; }); await page.evaluate(() => { history.pushState(null, '', '/about/terms'); dispatchEvent(new PopStateEvent('popstate')); }); await page.waitForFunction(() => window.__was.isContextLost(), null, { timeout: 6_000 }).catch(() => {});
  const back = await page.evaluate(() => window.__was.isContextLost()); await page.goBack(); await page.waitForSelector(STORM); await next(page, 5);
  await page.evaluate(() => window.__gl.getExtension('WEBGL_lose_context').loseContext()); await page.waitForSelector('.mm-vit > [data-mm-sky="1"]').catch(() => {});
  same([back, await page.$$eval('.mm-vit > .mm-sky', (es) => es.map((e) => e.dataset.mmSky ?? 'storm'))], [true, ['1']], 'the page gives its context back when it is left, and when the browser takes it away the streaks of the fee weather stand there');
  await ctx.close();
}), async ({ ok, same }) => {
  const w = world({ rows: poolOf(43, 80_000) }), { ctx, page } = await storm(w, { reduce: true });
  await ready(page); await page.waitForSelector('[data-mm-storm="still"]'); await page.waitForFunction(() => window.__gale.length >= 90);
  const run = [], count = async (ms = 900) => { await page.waitForTimeout(ms); run.push((await pictures(page)) / 90); };
  await count(); w.rows = poolOf(45, 80_000); await told(page, '.mm-wx span', pending(45)); await count(); w.rows = poolOf(300, 80_000); await told(page, '.mm-wx span', pending(300)); await count();
  same(run, [1, 1, 2], 'under reduced motion one picture stands. It stays when the pool changes a little, and there is another one when it changes much');
  await ctx.close();
}, ...[[1440, 1], [390, 2]].map(([width, dpr]) => async ({ ok }) => {
  // the wildest storm there is, and what is behind the words of the ribbon at its brightest
  const w = world({ rows: poolOf(700, 1_000_000) }), { ctx, page } = await storm(w, { width, dpr });
  await ready(page); await page.waitForSelector(STORM); await due20(page, 600);
  const { words, ill, least, bright } = await behind(page, dpr, 6);
  ok(words.length >= (width === 390 ? 7 : 28) && bright > 200 && ill.length === 0, `${width} px: in the wildest storm, which is as bright as ${bright} of 255 beside them, each of ${words.length} words has 4.5:1 or more, at each of its points and in six pictures (lowest ${least.toFixed(2)})`, ill.slice(0, 4).join(' | '));
  await ctx.close();
}), async ({ ok }) => {
  // words that come while the picture stands: no block for a while, so the tip says how old it is, and the next block that it is late
  const w = world({ rows: poolOf(700, 1_000_000) }), { ctx, page } = await storm(w, { reduce: true });
  await ready(page); await page.waitForSelector('[data-mm-storm="still"]'); await page.waitForFunction(() => window.__gale.length >= 90); await page.waitForTimeout(400);
  const first = await behind(page, 1, 1), made = await pictures(page), had = new Set(first.words.map(([text]) => text));
  // half a minute at a time, so that the list is never too old
  w.chain = 'down'; for (let s = 25; s <= 200; s += 25) { await at(page, s); await again(page); await page.waitForTimeout(200); }
  await page.waitForFunction(() => /past the .* old/.test(document.querySelector('.mm-vit').textContent));
  // they change a few times, as one feed after the other is too old
  await page.waitForFunction(() => { const is = document.querySelector('.mm-vit').textContent, now = performance.now(); if (window.__is !== is) { window.__is = is; window.__since = now; } return now - window.__since > 1_500; });
  const then = await behind(page, 1, 1), came = then.words.filter(([text]) => !had.has(text)).map(([text]) => text);
  ok(came.length >= 2 && (await pictures(page)) === made && first.bright > 200 && then.bright > 200 && first.ill.length + then.ill.length === 0, `where the picture stands it gets dark behind words that come later too (${came.join(', ')}), and it stays the same picture (lowest ${first.least.toFixed(2)} and ${then.least.toFixed(2)} to 1)`, `${[...first.ill, ...then.ill].slice(0, 4).join(' | ')} · ${say([made, await pictures(page), first.bright, then.bright])}`);
  await ctx.close();
}, alone(async ({ ok }) => {
  const { ctx, page } = await storm(world({ rows: poolOf(700, 1_000_000) }), { width: 1760, dpr: 2 });
  await ready(page); await page.waitForSelector(STORM); await page.evaluate(() => { window.__undrawn = true; });
  await due20(page, 600);
  // from the first sum of a picture to its last call, by the browser's own clock. Drawing is left out: this machine has no graphics card, and with one it is not the page's work
  const runs = [];
  do runs.push(await page.evaluate(async () => {
    const F = Float32Array.prototype, P = WebGL2RenderingContext.prototype, { fill } = F, { drawArrays } = P, took = [];
    let from = 0;
    F.fill = function (...a) { from ||= window.__now(); return fill.apply(this, a); };
    P.drawArrays = function (mode, ...a) { drawArrays.call(this, mode, ...a); if (from && mode === this.TRIANGLES && this.getParameter(this.FRAMEBUFFER_BINDING) === null) { took.push(window.__now() - from); from = 0; } };
    while (took.length < 60) await new Promise((r) => { window.__nextFrame(r); });
    Object.assign(F, { fill }); Object.assign(P, { drawArrays });
    return took.sort((a, b) => a - b)[30];
  })); while (runs.at(-1) > 4 && runs.length < 3);
  ok(runs.at(-1) <= 4, `1,760 px and the most streaks: the page's own work on a picture takes ${runs.at(-1).toFixed(2)} ms in the median of 60`, say(runs));
  await ctx.close();
}));

await runAll(1);

/* ══ §15 · hygiene ════════════════════════════════════════════════════════ */
R.group('§15 · hygiene over every load');
{
  const urls = LOGS.flatMap((l) => l.reqs).filter((u) => !u.startsWith('data:') && !u.startsWith('blob:')).map((u) => new URL(u));
  const foreign = urls.filter((u) => u.origin !== ORIGIN);
  R.ok(LOGS.length >= 35 && foreign.length === 0, `no request to another host across ${LOGS.length} loads`, [...new Set(foreign.map(String))].slice(0, 3).join(' '));
  const paths = [...new Set(urls.filter((u) => u.pathname.startsWith('/api/')).map((u) => (u.pathname + u.search).replace(/\?path=simple.*$/, '').replace(/[0-9a-f]{64}$/, '<id>').replace(/\/\d+(?=\/weights$|$)/, '/<height>')))].sort();
  const want = [...PAGE_READS, HOURS_READ, '/api/xmr/block/<height>', '/api/xmr/block/<height>/weights', '/api/xmr/block/<id>', '/api/xmr/tx/<id>'].sort();
  const UPGRADE = '/api/feeds?src=upgrade&part=fork', on = LOGS.filter((l) => l.reqs.some((u) => u.endsWith(UPGRADE))).length;
  R.ok(say(paths.filter((p) => p !== UPGRADE)) === say(want) && on < 2, 'and to this one: what the page has always read, the two series, a block or a transaction that was asked for, and what the block weighs; where the next upgrade stands is asked by one load at most, the one that goes on to `/learn`', `${on} loads ask where the upgrade stands; more: ${paths.filter((p) => p !== UPGRADE && !want.includes(p)).join(' ')}; missing: ${want.filter((p) => !paths.includes(p)).join(' ')}`);
  // a lookup that the fixture answers with 404 or 500 is an entry of the browser's own, and so is what a block weighs, which is a 404 in this file; nothing else may be there
  const errs = LOGS.flatMap((l) => [...l.errors.map((e) => `pageerror ${e}`), ...l.console.filter((c) => c.type === 'error' && !(l.lookups && /^Failed to load resource: the server responded with a status of (404|500) /.test(c.text)) && !(c.url.endsWith('/weights') && / status of 404 /.test(c.text))).map((c) => `${c.text} ${c.url}`)]);
  R.ok(errs.length === 0, `no console error and no page error (${errs.length}) but the browser's own line for a lookup that got a 404 or a 500`, [...new Set(errs)].slice(0, 3).join(' | '));
  const hyd = LOGS.flatMap((l) => l.console).filter((c) => /hydrat|did not match|server rendered|Minified React error #4(18|19|2[0-5])/i.test(c.text)).map((c) => c.text);
  const boots = LOGS.filter((l) => !(l.boot?.mode === 'hydrate' && l.boot.recoverable.length === 0)).map((l) => String(say(l.boot)).slice(0, 160));
  R.ok(hyd.length === 0 && boots.length === 0, `no hydration warning and nothing recovered on any of ${LOGS.length} loads`, [...hyd, ...boots].slice(0, 2).join(' | '));
}

await browser.close();
process.exit(R.finish());
