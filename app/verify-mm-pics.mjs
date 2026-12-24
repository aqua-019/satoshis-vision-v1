/* verify-mm-pics.mjs — browser gate for what MM-5b (XMRIRISH-20261223-40) added to the
   MoneroMempool page behind `?mm=1`: the six pictures of a transaction, what the transactions
   of a block weigh and what it paid out, since when each pending one waits, and the strata's
   line for the one that was tracked last.
   Run against a served build:  node scripts/serve-dist.mjs & npm run wait-preview && node verify-mm-pics.mjs

   Sections:
     §1  the work — no task over 50 ms for 740 payouts and for 146 inputs
     §2  the clock — at most 30 drawings a second of what is in view, and none when nobody looks
     §3  both sheets at five widths — in their order, two across, nothing cut, and nothing that is read moves
     §4  status — the ten parts by what is known of the wait, and the receipt
     §5  the rings and their ages — against a reckoning of this file's own, every member like every other
     §6  what an observer sees, the outputs, and what there is no picture for
     §7  the place by fee — in the pool, and in its own block
     §8  the read of the ages — once, after the transaction's own record
     §9  since when it waits — the earlier of two times, everywhere the same
     §10 a block from before the page was opened — every transaction by weight, and the miner's own to the byte
     §11 the payouts — the same in the cell and in the sheet
     §12 the strata's line — from first seen to mined, or to now
     §13 everything the node gave — each field as the answer has it, and nothing before it is opened (MM-6a, XMRIRISH-20261224-43)
     §14 locks — out of what a block weighs, and the same in the lane and in the sheet
     §15 hygiene over every load

   The world and the page helpers are shared (`verify-mm-page.mjs`). A picture is judged by the
   rectangles that its canvas is given, and not by what the page says of it. All ids, hashes and
   keys are made up.

   WHAT THIS GATE CANNOT SEE: what the pure functions decide for inputs that no fixture here has
   (verify-mm-model does that); whether it looks right (done by rendering and looking); and
   whether the figures that the server gives are true. */

import {
  ORIGIN, H, SP, T0, MINED_IDS, id, hashOf, tsOf, QROWS, TIERS, coinbaseOf, coinbaseIn, amountsOf, txIn, poolTx, insOf, outsOf, keyOf, decoysOf, ringOf, weightsOf, alike, firstOf, world, fI, fKB, R, boot, LOGS,
  open, ready, settled, browser, text, told, answers, again, at, row, press, calm, pause, faults, setHidden, promise, section, runAll, say, slab, FOUND, facts, escape, pick, find, asking, laneSays,
} from './verify-mm-page.mjs';

await boot('verify-mm-pics');

const PICS = ['status', 'rings', 'ages', 'observer', 'outputs', 'fee'];
const HIGH = 84, MID = HIGH / 2, TURN = 2 * Math.PI;
/** The page's own colours, each with the strength that a picture gives it. */
const AMBER = '#ff8c3b 0.75', WHITE = '#ffd9b8 0.85', UNLIT = '#f5efe6 0.38', END = '#ffd9b8 0.75', OWN = '#ffd9b8 0.5';
const pic = (k) => `[data-mm-p="${k}"]`;
const ASK = '[data-mm-ask="tx"]';
const near = (a, b, by = 0.01) => Math.abs(a - b) <= by;
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

/**
 * Keeps what each picture was last drawn with, as [x, y, w, h, its colour and strength], and when each drawing was made.
 * The pictures are made of rectangles only, so this is all of it.
 */
const watch = () => {
  const P = CanvasRenderingContext2D.prototype, { clearRect, fillRect } = P, names = new WeakMap();
  window.__art = {};
  const name = (c) => { if (!names.has(c)) names.set(c, c.canvas.closest?.('[data-mm-p]')?.dataset.mmP ?? (c.canvas.closest?.('[data-mm-receipt]') ? 'receipt' : null)); return names.get(c); };
  P.clearRect = function (...a) { const k = name(this); if (k) { const o = (window.__art[k] ??= { at: [] }); o.at.push(window.__now()); o.last = []; } return clearRect.apply(this, a); };
  P.fillRect = function (...a) { const k = name(this); if (k) window.__art[k].last.push([...a, `${this.fillStyle} ${Math.round(this.globalAlpha * 1000) / 1000}`]); return fillRect.apply(this, a); };
};
/** Picture `k` as it was drawn last, once what has changed is drawn: how wide it is, and its rectangles. None where there are words in its place. */
const art = async (page, k) => { await pause(page); return page.evaluate((k) => { const e = document.querySelector(`[data-mm-p="${k}"]`); return { w: e.querySelector('.mm-pc').clientWidth, last: e.querySelector('canvas') ? window.__art[k].last : [] }; }, k); };
/** What picture `k` is said to show, or the words that stand in its place. */
const label = (page, k) => page.$eval(pic(k), (e) => e.querySelector('canvas')?.getAttribute('aria-label') ?? `(${e.querySelector('.mm-pc').textContent.trim()})`);
const labels = async (page, ks) => Promise.all(ks.map((k) => label(page, k)));
/** …once it is `words`. */
const labelled = async (page, k, words) => { await page.waitForFunction(([s, w]) => { const e = document.querySelector(s); return e && (e.querySelector('canvas')?.getAttribute('aria-label') ?? `(${e.querySelector('.mm-pc').textContent.trim()})`) === w; }, [pic(k), words], { timeout: 4000 }).catch(() => {}); return label(page, k); };
const names = (page) => page.$$eval('.mm-pics figcaption', (es) => es.map((e) => e.textContent));
/** The words that stand in the pictures `k`. */
const inside = (page, k) => page.$$eval(`${pic(k)} .mm-pl`, (es) => es.map((e) => [...e.children].map((c) => c.textContent).join(' ') || e.textContent));
/** What a reader hears of `sel`: its words without those that are only for the eye. */
const heard = (page, sel) => page.$eval(sel, (e) => { const c = e.cloneNode(true); c.querySelectorAll('[aria-hidden="true"]').forEach((x) => x.remove()); return c.textContent.trim().replace(/\s+/g, ' '); });
/** What stands in for the rings, for their ages, and for its keys, if anything does. */
const instead = async (page) => [...await labels(page, ['rings', 'ages']), (await inside(page, 'outputs')).filter((t) => !t.startsWith('tag ')).join() || await label(page, 'outputs')];
/** How often each look occurs among rectangles: size, colour and strength. */
const looks = (rs) => Object.values(rs.reduce((m, [, , ...r]) => { const l = r.join(' '); return { ...m, [l]: (m[l] ?? 0) + 1 }; }, {})).sort((a, b) => a - b);
/** The middle of a rectangle. */
const mid = ([x, y, w, h]) => [x + w / 2, y + h / 2];

/** Asks for `x` in the box over the table, and opens what is found. */
const show = async (page, x) => { await find(page, x); await press(page, FOUND); };
/** Reads what is open from the node, and waits for its ages. */
const readIt = async (page) => { await press(page, `${ASK} button`); await page.waitForFunction(() => /^\d+ ages/.test(document.querySelector('[data-mm-i="ages"]')?.textContent ?? '')); };
const go = async (w, o = {}) => { const p = await open(w, { init: watch, ...o }); p.page.setDefaultTimeout(8000); await ready(p.page); return p; };
/** A world with pending transaction `n`, which has so many inputs and outputs, in the pool's list and at the node. */
const having = (io, over = {}) => ({
  rows: QROWS.map((r) => (io[r.n] ? { ...r, io: io[r.n] } : r)), ...over,
  known: { ...Object.fromEntries(Object.entries(io).map(([n, [ins, outs]]) => [`tx/${id(Number(n))}`, poolTx(Number(n), { input_count: ins, inputs: insOf(ins), output_count: outs, outputs: outsOf(outs) })])), ...over.known },
});

/* ── a block that was mined before the page was opened ─────────────────── */

/** `n` of them in the block's own order, which is not by fee, no two at one rate: [weight, rate, inputs, outputs]. */
const listOf = (n, from = 0) => range(n, (i) => [1_500 + (((i + from) * 613) % 900), [20_000, 4_100_000, 80_000, 330_000][i % 4] + ((i * 37) % n) * 100 + (i % 4), 1 + (i % 3), 2 + (i % 2)]);
/** Block `h` with those of `list`, a miner's own transaction of `own` bytes and `outs` payouts. `locks`: as the weights have them. `said`: what the node says of the weights, if not that. */
const blockWith = (h, list, { own = 4_321, outs = 1, amounts = amountsOf(outs), from = 700, locks = [], said } = {}) => {
  const whole = sum(list.map((r) => r[0])) + own, ids = list.map((_, i) => id(from + i));
  return { h, list, ids, whole, own, world: {
    mined: { [h]: ids }, over: { [h]: { block_weight: whole, tx_count: ids.length } }, paid: { [h]: outs },
    known: { [`block/${h}/weights`]: said ?? weightsOf(h, list, outs, whole, locks), [`tx/${coinbaseOf(h)}`]: { ...coinbaseIn(h, outs), coinbase_outputs: amounts } },
  } };
};
/** One world of several blocks, and what else is to be in it. */
const worldOf = (blocks, over = {}) => world({ ...over, ...Object.fromEntries(['mined', 'over', 'paid', 'known'].map((k) => [k, Object.assign({}, ...blocks.map((b) => b.world[k]), over[k])])) });
const OLD = blockWith(H - 4, listOf(60), { outs: 38 });

/* ══ §1 · the work ════════════════════════════════════════════════════════ */
section('§1 · the work — 740 payouts and 146 inputs do not hold the page up', async ({ ok }) => {
  const A = blockWith(H - 2, listOf(158), { outs: 740, from: 2_000 });
  /**
   * One fresh page. A block with 740 payouts is opened and looked at, and then a transaction with 146 inputs, and all is read
   * that there is to read of them. It is done from inside the page, because each call of this file would be a task there too.
   * At the end one task of 80 ms, made on purpose.
   */
  const run = async () => {
    const { ctx, page } = await open(worldOf([A], having({ 1: [146, 2] })));
    await ready(page); await settled(page); await pause(page, 300);
    const got = await page.evaluate(async ([slab, tx]) => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms)), now = window.__now, long = [], q = (s) => document.querySelector(`[data-mm-insp] ${s}`);
      const until = async (f) => { for (const t = now(); !f() && now() - t < 6000;) await nap(30); };
      new PerformanceObserver((l) => l.getEntries().forEach((e) => long.push(Math.round(e.duration)))).observe({ type: 'longtask' });
      document.querySelector(slab).click();
      await until(() => q('[data-mm-pic="mosaic"] path') && /\d/.test(q('[data-mm-k="sum"]')?.textContent));
      q('[data-mm-body]').scrollTop += q('[data-mm-plot="paid"]').getBoundingClientRect().top - 300;
      await until(() => q('.mm-bub[d*="M"]'));
      const saw = [q('[data-mm-pic="mosaic"]').querySelectorAll('path').length, [...document.querySelectorAll('[data-mm-insp] .mm-bub')].reduce((s, e) => s + (e.getAttribute('d').match(/M/g) ?? []).length, 0)];
      document.querySelector(tx).click();
      await until(() => q('[data-mm-ask="tx"] button'));
      q('[data-mm-ask="tx"] button').click();
      await until(() => /ages/.test(q('[data-mm-i="ages"]').textContent));
      saw.push(q('[data-mm-i="ages"]').textContent.split(',')[0]);
      await nap(300);
      const own = long.splice(0);
      await new Promise((r) => { setTimeout(() => { const t = now(); while (now() - t < 80); r(); }); });
      await nap(150);
      return { own, saw: saw.join(' · '), made: long[0] ?? 0 };
    }, [slab(A.h), row(1)]);
    await ctx.close();
    return got;
  };
  // the machine that runs this has other work too: the page's own is what the quietest of three loads takes
  const runs = [];
  do runs.push(await run()); while (runs.at(-1).own.length && runs.length < 3);
  const last = runs.at(-1);
  ok(!last.own.length && last.saw === '158 · 740 · 512 ages of the first 32 inputs' && last.made >= 70, 'on a fresh page a block of 158 with 740 payouts, and a transaction with 146 inputs and the ages of its first 32, are opened, read and drawn with no task over 50 ms; one of 80 ms, made on purpose, is seen', say(runs));
});

/* ══ §2 · the clock ═══════════════════════════════════════════════════════ */
const SCROLL = '[data-mm-body]';
/** Scrolls the sheet until `sel` is `y` px under its upper edge. */
const to = (page, sel, y) => page.$eval(SCROLL, (b, [sel, y]) => { b.scrollTop += b.querySelector(sel).getBoundingClientRect().top - b.getBoundingClientRect().top - y; }, [sel, y]);
/** In the next `ms`: how many places ask for animation frames beside those in `usual`, and how many drawings there are of each picture. */
const busy = async (page, ms, usual) => {
  await pause(page, 120);
  await page.evaluate(() => Object.values(window.__art).forEach((o) => { o.at = []; }));
  const who = await asking(page, ms), at = await page.evaluate(() => Object.fromEntries(Object.entries(window.__art).filter(([, o]) => o.at.length).map(([k, o]) => [k, o.at])));
  return { who, more: usual && Object.keys(who).filter((s) => !(s in usual)).length, at };
};
/** Which were drawn again and again. The place by fee is drawn anew with each list of the pool, which here comes twice a second. */
const moving = ({ at }) => Object.keys(at).filter((k) => k !== 'fee' || at[k].length > 3).sort();
section('§2 · the clock — at most 30 drawings a second of what is in view, and none when nobody looks', async ({ ok, same }) => {
  // so low that there is a place in the sheet with neither the pictures nor the funnel, which runs on the same clock
  const w = world(having({ 1: [2, 2] })), { ctx, page } = await go(w, { height: 600 });
  await settled(page);
  await calm(page);
  const { who: usual } = await busy(page, 500);
  await press(page, row(1));
  await page.waitForSelector(ASK);
  await readIt(page);
  await to(page, '[data-mm-pics]', 20);
  const all = await busy(page, 1_000, usual);
  const pace = Object.values(all.at).map((t) => ((t.length - 1) * 1_000) / (t.at(-1) - t[0]));
  ok(say(Object.keys(all.at).sort()) === say([...PICS].sort()) && all.more === 1 && pace.every((p) => p > 4 && p < 31), 'in view all six are drawn, on one clock, at most 30 times a second', say([all.more, pace.map((p) => p.toFixed(1))]));
  // each of them moves, and what moves is the picture and not its measures: those are §5's
  const [a, b] = [await art(page, 'rings'), (await page.waitForTimeout(250), await art(page, 'rings'))].map((x) => x.last.filter((r) => r[2] < 4).map(mid));
  const off = ([x, y], cx) => Math.hypot(x - cx, y - MID), wide = (await art(page, 'rings')).w;
  ok(a.length === 32 && a.every(([x, y], i) => near(off([x, y], wide * (i < 16 ? 0.25 : 0.75)), off(b[i], wide * (i < 16 ? 0.25 : 0.75))) && Math.hypot(x - b[i][0], y - b[i][1]) > 0.1), 'each ring member goes round its input, and stays as far from it as it was', say([a[0], b[0]]));
  await to(page, pic('outputs'), 4);
  const low = await busy(page, 400, usual);
  same([Object.keys(low.at).sort(), low.more], [['fee', 'outputs'], 1], 'scrolled until only the last two are in view, only those are drawn');
  await page.$eval(SCROLL, (e) => { const top = e.getBoundingClientRect(); e.scrollTop += (e.querySelector('[data-mm-pics]').getBoundingClientRect().bottom + e.querySelector('[data-mm-funnel]').getBoundingClientRect().top - top.top - top.bottom) / 2; });
  const away = await busy(page, 500, usual);
  await to(page, '[data-mm-pics]', 20);
  await setHidden(page, true);
  const hidden = await busy(page, 500, usual);
  await setHidden(page, false);
  const back = await busy(page, 400, usual);
  await escape(page);
  const shut = await busy(page, 500, usual);
  same([away, hidden, back, shut].map((x) => [x.more, moving(x)]), [[0, []], [0, []], [1, [...PICS].sort()], [0, []]], 'nobody asks for a frame and nothing is drawn while they are scrolled out of view, in a hidden tab, or once the sheet is closed; when the tab is shown again they go on');
  await ctx.close();
}, async ({ ok, same }) => {
  const w = world(having({ 1: [2, 2] })), { ctx, page } = await go(w, { reduce: true });
  const look = async () => { await press(page, row(1)); await page.waitForSelector(ASK).catch(() => {}); if (await page.$(`${ASK} button`)) await readIt(page); await to(page, '[data-mm-pics]', 100); await art(page, 'ages'); };
  const last = () => page.evaluate(() => Object.fromEntries(Object.entries(window.__art).map(([k, o]) => [k, JSON.stringify(o.last)])));
  await look();
  const drawn = await page.evaluate(() => Object.fromEntries(Object.entries(window.__art).map(([k, o]) => [k, o.last.length > 1]))), still = await busy(page, 900);
  same([Object.keys(drawn).filter((k) => drawn[k]).sort(), moving(still), Object.values(still.who).every((n) => n < 3)], [[...PICS].sort(), [], true], 'under reduced motion each of the six stands, is not drawn again, and nobody asks for one frame after another');
  // and when it is switched off and on again while they are in view
  const stood = await last();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForFunction((was) => ['status', 'rings', 'ages', 'observer'].every((k) => JSON.stringify(window.__art[k].last) !== was[k]), stood, { timeout: 4000 }).catch(() => {});
  const went = await last();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await pause(page, 400);
  const again = await last(), five = PICS.filter((k) => k !== 'fee');
  ok(['status', 'rings', 'ages', 'observer'].every((k) => went[k] !== stood[k]) && five.every((k) => again[k] === stood[k]), 'switched off they move, and switched on again while they are open each stands as complete as before', say([five.filter((k) => went[k] === stood[k]), five.filter((k) => again[k] !== stood[k])]));
  await ctx.close();
});

/* ══ §3 · both sheets at five widths ══════════════════════════════════════ */
/** Where everything in the sheet stands that has a place of its own: its headings, pictures, rows and what can be opened. Its name, and its left, top, width and height in what is scrolled, px. */
const places = (page) => page.evaluate(() => {
  const b = document.querySelector('[data-mm-body]'), B = b.getBoundingClientRect(), seen = {};
  return [...b.querySelectorAll('h3, .mm-slots, .mm-k4, figure, [data-mm-i="ages"], .mm-ask, .mm-kv > div, .mm-mz, [data-mm-paid], details')].map((e) => {
    const r = e.getBoundingClientRect(), k = e.dataset.mmP ?? e.dataset.mmI ?? e.dataset.mmAsk ?? e.querySelector('dt')?.textContent ?? (e.className || e.tagName.toLowerCase());
    seen[k] = (seen[k] ?? 0) + 1;
    return [seen[k] > 1 ? `${k} ${seen[k]}` : k, ...[r.left - B.left, r.top - B.top + b.scrollTop, r.width, r.height].map((v) => Math.round(v * 10) / 10)];
  });
});
/** Those that stand somewhere else in `now` than they did in `was`, up to the one called `last`. */
const moved = (was, now, last) => { const upTo = (l) => l.slice(0, last ? l.findIndex(([k]) => k === last) + 1 : l.length), b = upTo(now); return [...upTo(was).filter(([k, , y]) => b.find((p) => p[0] === k)?.[2] !== y).map(([k, , y]) => `${k} from ${y} to ${b.find((p) => p[0] === k)?.[2]}`), ...(b.length === upTo(was).length ? [] : [`${upTo(was).length} and then ${b.length}`])]; };
/** What is wrong with the sheet that is open: a text that is too small, too faint or cut, two words of a picture on each other, a way to scroll it sideways. */
const wrong = async (page) => [
  ...(await faults(page, '[data-mm-insp]', '.sr-only, .mm-fog, .mm-funnel canvas')).bad,
  ...await page.evaluate(() => {
    const b = document.querySelector('[data-mm-body]'), out = b.scrollWidth > b.clientWidth ? [`the sheet scrolls sideways by ${b.scrollWidth - b.clientWidth}`] : [], g = document.createRange();
    for (const f of document.querySelectorAll('.mm-pics figure')) {
      const F = f.querySelector('.mm-pc').getBoundingClientRect();
      const ws = [...f.querySelectorAll('.mm-pl, .mm-pl *')].filter((e) => !e.children.length && e.textContent.trim()).map((e) => { g.selectNodeContents(e); return [e.textContent, g.getBoundingClientRect()]; });
      ws.forEach(([t, r], i) => {
        if (r.left < F.left - 0.5 || r.right > F.right + 0.5 || r.top < F.top - 0.5 || r.bottom > F.bottom + 0.5) out.push(`"${t}" is not whole in its picture`);
        ws.slice(i + 1).forEach(([u, q]) => { if (r.left < q.right && q.left < r.right && r.top < q.bottom - 2 && q.top < r.bottom - 2) out.push(`"${t}" on "${u}"`); });
      });
    }
    return out;
  }),
];
section('§3 · both sheets at five widths — in their order, two across, nothing cut, and nothing that is read moves', ...[[1760, 1000], [1440, 900], [768, 900], [390, 844], [320, 700]].map(([width, height]) => async ({ ok, same }) => {
  const LOW = blockWith(H - 1, listOf(12), { said: 503, from: 900 }), DEEP = blockWith(H - 10, listOf(12), { from: 2_000, locks: null });
  const over = having({ 1: [2, 2], 2: [9, 16], 3: [146, 5], 101: [2, 2] }, { known: { [`decoys/${id(101)}`]: 503, [`tx/${id(4)}`]: 503, [`tx/${DEEP.ids[2]}`]: txIn(DEEP.ids[2], DEEP.h) }, wait: {} });
  const w = worldOf([OLD, LOW, DEEP], over), { ctx, page, log } = await go(w, { width, height });
  log.lookups = true;
  const ill = [];
  let states = 0;
  const look = async (name) => { states++; await pause(page, 60); const bad = await wrong(page); if (bad.length) ill.push(`${name}: ${bad.slice(0, 3).join(' · ')}`); };

  // a transaction: opened, asked for, its record there, its ages there
  const [tx, sendTx] = promise(), [ages, sendAges] = promise();
  Object.assign(w.wait, { [`tx/${id(1)}`]: tx, [`decoys/${id(1)}`]: ages });
  await press(page, row(1));
  await page.waitForSelector(ASK);
  await pause(page);
  await look('one that was not read');
  const was = [await places(page)];
  await press(page, `${ASK} button`);
  await told(page, `${ASK} button`, 'asking the node'); was.push(await places(page));
  sendTx(); await page.waitForFunction(() => /tag a0/.test(document.querySelector('[data-mm-p="outputs"]').textContent)); was.push(await places(page));
  sendAges(); await page.waitForFunction(() => document.querySelector('[data-mm-i="ages"]').textContent); await pause(page); was.push(await places(page));
  await look('one that was read');
  const of = Object.fromEntries(was[0].map(([k, ...at]) => [k, at])), figs = PICS.map((k) => of[k]), across = width === 320 ? 1 : 2;
  const rows = range(6 / across, (r) => figs.slice(r * across, r * across + across)), low = ([, y, , h]) => y + h;
  ok(rows.every((r, i) => r.every((f, j) => f[1] === r[0][1] && f[2] === r[0][2] && f[3] === r[0][3] && near(f[0], r[0][0] + j * (f[2] + 8), 0.2)) && (!i || near(r[0][1], low(rows[i - 1][0]) + 8, 0.2))) && figs.every((f) => f[3] >= HIGH + 18)
    && [of['mm-slots'], of.needs, figs[0], figs[5], of['ages 2'], of.tx, of['fee rate']].every((p, i, l) => !i || (i === 3 ? p[1] >= l[2][1] : p[1] >= low(l[i - 1]))),
  `${width} px: after the confirmations stand the six pictures, ${across === 2 ? 'two across' : 'one under the other, for there is no room for two'}, 8 px apart, then the ages in words, what can be read from the node, and the rest`, say(was[0].slice(0, 14)));
  same(was.slice(1).map((p) => moved(was[0], p, 'amount')), [[], [], []], `${width} px: when it is asked for, when its record comes, and then its ages, everything down to its amount stays where it is`);
  for (const [n, name] of [[2, 'nine inputs and sixteen outputs'], [3, '146 inputs and five outputs']]) { await press(page, row(n)); await page.waitForFunction((x) => document.querySelector('[data-mm-i="id"]')?.textContent === x, id(n)); await readIt(page); await look(name); }
  const failing = [];
  for (const [n, words] of [[101, 'ring ages failed'], [4, 'the read failed'], [5, 'this node knows it neither in its pool nor in a block']]) {
    await press(page, row(n)); await page.waitForFunction((x) => document.querySelector('[data-mm-i="id"]')?.textContent === x, id(n)); await pause(page);
    const before = await places(page);
    await press(page, `${ASK} button`);
    await page.waitForFunction(([s, x]) => document.querySelector(s).textContent.includes(x), [ASK, words]); await pause(page);
    failing.push(moved(before, await places(page), 'amount'));
    await look(`one of which it says: ${words}`);
  }
  // from a sheet over the page the slabs under it cannot be reached; `mined in` leads to the block
  await escape(page);
  // out of its block's list, ten deep and more: whether it has a lock of its own its block could not say, so that is not known before its record is there
  await pick(page, DEEP.h, 2); await page.waitForFunction(() => /its lock could not be read/.test(document.querySelector('[data-mm-i="line"]')?.textContent)).catch(() => {}); await pause(page);
  const deep = await places(page);
  await look('one whose lock could not be read');
  await readIt(page); await page.waitForSelector('[data-mm-receipt]'); await pause(page);
  failing.push(moved(deep, await places(page), 'amount'));
  await look('an unlocked one');
  await escape(page);
  same(failing, [[], [], [], []], `${width} px: nor does it move when the read of its ages fails, when that of its record does, when the node does not know it, or when a deep one turns out to have no lock of its own`);

  // a block: opened, its own read there, its weights there, its amounts there
  const [block, sendBlock] = promise(), [weights, sendWeights] = promise(), [own, sendOwn] = promise();
  Object.assign(w.wait, { [`block/${OLD.h}`]: block, [`block/${OLD.h}/weights`]: weights, [`tx/${coinbaseOf(OLD.h)}`]: own });
  await press(page, slab(OLD.h));
  await page.waitForSelector('[data-mm-insp="block"] [data-mm-paid]');
  await pause(page);
  const held = [await places(page)];
  await look('a block that is being read');
  sendBlock(); await page.waitForSelector('[data-mm-i-tx]'); await pause(page); held.push(await places(page));
  await look('a block whose weights are being read');
  sendWeights(); await page.waitForSelector('[data-mm-pic="mosaic"]'); await pause(page); held.push(await places(page));
  sendOwn(); await page.waitForFunction(() => document.querySelector('[data-mm-paid="ok"]')); await pause(page); held.push(await places(page));
  await look('a block');
  same([held[0].length > 10 && ['payouts', 'reward', 'mm-mz'].every((k) => held[0].some((p) => p[0] === k)), held.slice(1).map((p) => moved(held[0], p))], [true, [[], [], []]], `${width} px: nor does anything in a block's sheet move when its own read comes, its weights, and what it paid`);
  await page.$$eval('[data-mm-i-tx]', (es) => es[1].click()); await page.waitForSelector('[data-mm-insp="tx"]'); await look('one from its list'); await escape(page);
  await press(page, slab(LOW.h)); await page.waitForSelector('[data-mm-ask="weights"]'); await look('a block whose weights could not be read');
  await show(page, coinbaseOf(OLD.h)); await page.waitForFunction(() => document.querySelectorAll('.mm-pics figure').length === 2); await look("a miner's own transaction");
  ok(ill.length === 0, `${width} px: in ${states} states of the two sheets no text is under 12 px, fainter than 4.5:1 or cut, no two words of a picture meet, and nothing scrolls sideways`, ill.join(' | '));
  await ctx.close();
}));

/* ══ §4 · status ══════════════════════════════════════════════════════════ */
/** The ring's ten parts, clockwise from the top: how each is drawn. And how many places the dust in the middle has. */
const statusOf = ({ w, last }) => {
  const parts = range(10, () => new Set()), dust = new Set();
  for (const r of last) {
    const [x, y] = mid(r), [dx, dy] = [x - w / 2, (y - MID) / 0.9];
    if (Math.hypot(dx, dy) < 29.5) dust.add(`${x.toFixed(1)} ${y.toFixed(1)}`);
    else parts[Math.floor((((Math.atan2(dy, dx) + 1.25 * TURN) % TURN) * 10) / TURN)].add(r[4]);
  }
  return { parts: parts.map((p) => (p.size === 1 ? { [AMBER]: 'a', [WHITE]: 'w', [UNLIT]: '.' }[[...p][0]] : null) ?? `(${[...p]})`).join(''), dust: dust.size, inks: parts.flatMap((p) => [...p]) };
};
/** How far `ink`, a colour and its strength, stands out from `ground`: 1 for not at all. */
const contrast = (ink, ground) => {
  const under = ground.match(/[\d.]+/g).slice(0, 3).map(Number), a = Number(ink.split(' ')[1]);
  const lum = (c) => sum(c.map((v) => v / 255).map((v, i) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i]));
  const [x, y] = [lum([1, 3, 5].map((i, k) => parseInt(ink.slice(i, i + 2), 16) * a + under[k] * (1 - a))), lum(under)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/** `n` of the ten lit, in amber or in white. */
const lit = (n, of = 'a') => of.repeat(n).padEnd(10, '.');
section('§4 · status — the ten parts by what is known of the wait, and the receipt', async ({ ok, same }) => {
  const [THREE, TEN, LOCKED, DATED, AHEAD] = [801, 802, 803, 804, 805].map(id), OWN18 = coinbaseOf(H - 17);
  const w = world({ known: {
    [`tx/${THREE}`]: txIn(THREE, H - 2), [`tx/${TEN}`]: txIn(TEN, H - 9), [`tx/${LOCKED}`]: txIn(LOCKED, H - 49, { unlock_time: H + 51 }), [`tx/${DATED}`]: txIn(DATED, H - 49, { unlock_time: T0 + 86_400 }), [`tx/${AHEAD}`]: txIn(AHEAD, H + 5),
  } });
  const { ctx, page } = await go(w, { reduce: true });
  const got = [], dust = [], receipts = [], drawn = new Set();
  const look = async (words) => {
    const said = await labelled(page, 'status', `Status: ${words}`), s = statusOf(await art(page, 'status'));
    got.push([said, s.parts]); dust.push(s.dust); s.inks.forEach((x) => drawn.add(x));
    receipts.push(await text(page, '[data-mm-receipt] span'));
  };
  await press(page, row(1));
  await look('0 of 10 confirmations');
  const cases = [[THREE, '3 of 10 confirmations', lit(3)], [TEN, 'unlocked, and complete', lit(10, 'w')], [OWN18, '18 of 60 confirmations', lit(3)], [LOCKED, '50 of 100 confirmations', lit(5)], [DATED, 'locked until a date', lit(0)], [AHEAD, 'nobody here knows how many confirmations it has', lit(0)]];
  for (const [x, words] of cases) { await show(page, x); await look(words); }
  same(got, [['Status: 0 of 10 confirmations', lit(0)], ...cases.map(([, words, parts]) => [`Status: ${words}`, parts])], 'at 0, 3 and 10 of 10 so many parts are lit, from the top and with the clock; 18 of 60 are three parts, and 50 of 100 are five; a lock until a date and a count that nobody knows light none');
  const ground = await page.$eval(pic('status'), (e) => getComputedStyle(e).backgroundColor), out = [...drawn].map((c) => contrast(c, ground));
  ok(out.length === 3 && Math.min(...out) >= 3, 'lit or not, each part stands out from its ground by 3:1 or more, so that they can be counted', say([ground, out.map((c) => c.toFixed(2))]));
  ok(dust[0] > 500 && dust[2] === 112 && dust[1] > 500, 'the dust lies loose while it waits, and once it is unlocked on a lattice of 14 × 8', say(dust));
  same(receipts, [null, null, `unlocked · spendable · mined in ${fI(H - 9)} · receipt art from the txid`, null, null, null, null], 'the unlocked one has its receipt, and no other one has');
  // the square on it
  const square = async (x) => { await show(page, x); await page.waitForSelector('[data-mm-receipt] canvas'); await pause(page); return page.evaluate(() => ({ size: ['clientWidth', 'clientHeight'].map((k) => document.querySelector('[data-mm-receipt] canvas')[k]), last: window.__art.receipt.last })); };
  const OTHER = id(812);
  w.known[`tx/${OTHER}`] = txIn(OTHER, H - 40);
  const [a, b, again] = [await square(TEN), await square(OTHER), await square(TEN)];
  ok(say(a.size) === '[48,48]' && a.last.length > 5 && a.last.length < 31 && [...a.last, ...b.last].every(([x, y, wide, high, ink]) => wide === 6 && high === 6 && (x - 3) % 7 === 0 && (y - 3) % 7 === 0 && x < 48 && y < 48 && /^#(ff6600 1|f5efe6 0\.6)$/.test(ink)) && say(a) === say(again) && say(a) !== say(b), 'its square is 48 px, of six by six cells, always the same for one transaction and another for another', say([a.size, a.last.length, b.last.length]));
  await ctx.close();
});

/* ══ §5 · the rings and their ages ════════════════════════════════════════ */
/** How many blocks ago the members of two rings were mined, by input: from 9 to 3,000,000, which was before 1,009,827. */
const AGES = [
  [9, 14, 31, 100, 316, 720, 2_300, 5_000, 8_000, 9_280, 40_000, 90_000, 262_800, 700_000, 1_500_000, 2_190_221],
  [11, 23, 60, 180, 500, 1_100, 3_300, 7_000, 9_500, 12_000, 30_000, 120_000, 400_000, 880_000, 1_200_000, 3_000_000],
];
const LG = (age) => Math.min(1, (2 * Math.log10(age)) / 14);
/** How old a member is that was mined `n` blocks ago, in blocks of two minutes: one from before block 1,009,827 took a minute. */
const oldAs = (n, tip = H) => n - Math.max(0, 1_009_827 - (tip - n)) / 2;
/** How far from its input each member is, in a picture `w` px wide with `n` inputs: the nearest first. */
const farOf = (ages, w, n) => ages.map((age) => 5 + (Math.min(w / n, HIGH) / 2 - 7.2) * LG(age)).sort((a, b) => a - b);
/** …as they are drawn, by input. */
const farDrawn = ({ w, last }, n) => { const out = range(n, () => []); for (const r of last.filter((r) => r[2] < 4)) { const [x, y] = mid(r), i = Math.min(n - 1, Math.floor((x * n) / w)); out[i].push(Math.hypot(x - (w * (i + 0.5)) / n, y - MID)); } return out.map((l) => l.sort((a, b) => a - b)); };
const sameRings = (a, b) => a.length === b.length && a.every((x, i) => x.length === b[i].length && x.every((v, j) => near(v, b[i][j])));
/** The piles: how many grains lie in each of the 14 bins, and how high they reach over the ground. */
const pilesOf = ({ w, last }) => { const out = range(14, () => ({ n: 0, high: 0 })); for (const r of last.filter((r) => near(r[2], 1.6))) { const [x, y] = mid(r), p = out[Math.floor(((x - 6) * 14) / (w - 12))]; p.n++; p.high = Math.max(p.high, HIGH - 18 - y); } return out; };
section('§5 · the rings and their ages — against a reckoning of this file, every member like every other', async ({ ok, same }) => {
  const heights = AGES.map((l) => l.map((a) => H - a));
  // the next block takes another one, so that this one is still pending then
  const w = world(having({ 1: [2, 2], 2: [7, 2] }, { mined: { [H + 1]: [id(101)] }, known: { [`decoys/${id(1)}`]: decoysOf(id(1), heights) } })), { ctx, page } = await go(w, { reduce: true });
  await press(page, row(1));
  await page.waitForSelector(ASK);
  await readIt(page);
  const rings = await art(page, 'rings'), members = rings.last.filter((r) => r[2] < 4), hubs = rings.last.filter((r) => r[2] === 4).map(mid);
  ok(sameRings(farDrawn(rings, 2), AGES.map((l) => farOf(l.map((n) => oldAs(n)), rings.w, 2))) && say(hubs) === say([[rings.w / 4, MID], [(rings.w * 3) / 4, MID]]), "each of the 32 members is as far from its input as the logarithm of its age says, from 9 blocks to 3,000,000, and of those before 1,009,827 two count as one", say([rings.w, farDrawn(rings, 2)[1].map((x) => x.toFixed(2)), farOf(AGES[1].map((n) => oldAs(n)), rings.w, 2).map((x) => x.toFixed(2))]));
  same([looks(members), looks(rings.last.filter((r) => r[2] === 4))], [[32], [2]], 'all of them have one size, one colour and one strength');
  const piles = await art(page, 'ages'), bins = pilesOf(piles), want = range(14, (j) => AGES.flat().filter((n) => Math.min(13, Math.floor(2 * Math.log10(oldAs(n)))) === j).length), most = Math.max(...want), each = sum(bins.map((b) => b.n)) / 32;
  // a pile of n of the most: its uppermost grain is the last of n × `each` that lie evenly up to 1 px under the highest place there is
  ok(bins.every((b, j) => b.n === want[j] * each && (want[j] ? near(b.high, 1 + ((want[j] * each - 1) / (most * each)) * (HIGH - 18 - 12)) : b.high === 0)), `the ages lie in half-decades of blocks, ${want.join(' ')}, each pile as high as it has members`, say([each, bins.map((b) => `${b.n}:${b.high.toFixed(1)}`)]));
  same([looks(piles.last.filter((r) => near(r[2], 1.6))).length, piles.last.filter((r) => r[2] === 1).map(([x]) => ((x - 6) / (piles.w - 12)).toFixed(4))], [1, [720, 262_800].map((a) => LG(a).toFixed(4))], 'every grain looks the same, also the young ones; two lines stand at a day and at a year');
  // the names stand where the lines and the ends are: each one's own edge beside its line, px
  const beside = await page.$eval(pic('ages'), (e, [d, y]) => { const F = e.querySelector('.mm-pc').getBoundingClientRect(); return [...e.querySelectorAll('.mm-pl')].map((s) => { const r = s.getBoundingClientRect(), t = s.textContent; return [t, Math.round(t === 'new' ? r.left - F.left : t === 'old' ? F.right - r.right : F.left + 6 + (F.width - 12) * (t === '1 d' ? d : y) - r.right)]; }); }, [720, 262_800].map(LG));
  same(beside, [['new', 3], ['1 d', 4], ['1 y', 4], ['old', 3]], '`new`, `1 d`, `1 y` and `old` stand at the two ends and beside those lines');
  // 2,990,296 blocks of two minutes and 309,704 of one
  const WORDS = `32 ages, from 18 min to ${(oldAs(3_000_000) / 262_800).toFixed(1)} y, half of them under 10 d`;
  same([await text(page, '[data-mm-i="ages"]'), await labels(page, ['rings', 'ages']), await text(page, '.mm-pics + .mm-why')], [WORDS, [`rings · 2 inputs × 16, every member drawn alike, the farther out the older: ${WORDS}`, `Ring ages on a log scale: ${WORDS}`], 'Every ring member is drawn alike: its distance is its age and nothing else. Nothing here marks the true spend.'], 'the words count them and name none, and under the pictures it says that nothing marks the true spend');
  // the members of a transaction count from the page's newest block, so they grow older by themselves
  const asked = [...w.asked];
  await at(page, SP); w.head = H + 1;
  same([await told(page, '[data-mm-i="ages"]', WORDS.replace('18 min', '20 min'), 8000), sameRings(farDrawn(await art(page, 'rings'), 2), AGES.map((l) => farOf(l.map((n) => oldAs(n) + 1), rings.w, 2))), w.asked.filter((x) => !asked.includes(x) && !x.startsWith('block/'))], [WORDS.replace('18 min', '20 min'), true, []], 'with a new block all of them are a block older, in the picture and in words, and nothing was asked for');
  await press(page, row(2));
  await readIt(page);
  const five = await art(page, 'rings');
  same([five.last.filter((r) => r[2] === 4).map((r) => ((mid(r)[0] * 5) / five.w).toFixed(2)), looks(five.last.filter((r) => r[2] < 4)), await inside(page, 'rings'), (await names(page))[1], sameRings(farDrawn(five, 5), range(5, (i) => farOf(ringOf(i).map((h) => H + 1 - h), five.w, 5)))], [['0.50', '1.50', '2.50', '3.50', '4.50'], [80], ['+2 more'], 'rings · 7 inputs × 16', true], 'of seven inputs five are drawn, and `+2 more`');
  await ctx.close();
});

/* ══ §6 · what an observer sees, and the outputs ══════════════════════════ */
section('§6 · what an observer sees, the outputs, and what there is no picture for', async ({ ok, same }) => {
  const OLDEN = id(821), OWN = coinbaseOf(H - 3), PAYS = [612_345_678_901, 1_000_000];
  const w = world(having({ 1: [2, 5] }, { known: { [`tx/${OLDEN}`]: txIn(OLDEN, H - 40, { rct_type: 0, version: 1 }), [`tx/${OWN}`]: { ...coinbaseIn(H - 3, 2), coinbase_outputs: PAYS } } })), { ctx, page } = await go(w, { reduce: true });
  await press(page, row(1));
  await page.waitForSelector(ASK);
  same([await labels(page, ['rings', 'ages', 'outputs']), await inside(page, 'outputs'), w.asked], [['(not read)', '(not read)', '5 one-time keys'], ['keys and tags not read', '+1 more'], []], 'one that is on the page but was not read: `not read` where its rings, its keys and its tags would stand, and nothing was asked for');
  const fog = await art(page, 'observer'), low = await page.$eval(`${pic('observer')} b`, (e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().bottom - e.closest('.mm-pc').getBoundingClientRect().top; });
  const lines = [32, 51, 70].map((y) => fog.last.filter((r) => Math.abs(mid(r)[1] - y) <= 7).length);
  ok(say(lines) === '[80,80,80]' && looks(fog.last).length === 1 && fog.last.every((r) => r[0] > 80 && r[1] >= low - 3), 'the fee is a figure; beside the amounts, the receivers and the real spend is fog, as much for each and all of it alike', say([lines, low, looks(fog.last)]));
  same([await inside(page, 'observer'), await label(page, 'observer')], [['fee 0.036 XMR', 'amounts', 'receivers', 'real spend'], 'What an observer sees: the fee, 0.036 XMR. The amounts, the receivers and the real spend are hidden'], 'and its words say the same');
  await readIt(page);
  const outs = await art(page, 'outputs'), keys = outs.last.filter((r) => near(r[2], 3.4));
  same([keys.map((r) => ((mid(r)[0] * 4) / outs.w).toFixed(2)), looks(keys), await inside(page, 'outputs'), (await names(page))[4], await label(page, 'outputs')], [['0.50', '1.50', '2.50', '3.50'], [4], [...range(4, (i) => `tag a${i} ${keyOf(256 + i).slice(0, 4)}…`), '+1 more'], 'outputs · 5 one-time keys', '5 one-time keys, view tags a0, a1, a2, a3'], 'of five outputs four keys are drawn, each with its view tag and the beginning of its key, and `+1 more`');
  await show(page, OLDEN);
  await labelled(page, 'observer', '(its amounts are public: it is from before RingCT)');
  await page.waitForFunction(() => /^32 ages/.test(document.querySelector('[data-mm-i="ages"]')?.textContent)).catch(() => {});
  const aged = await text(page, '[data-mm-i="ages"]');
  same([await labels(page, ['rings', 'ages', 'observer']), aged?.split(',')[0], w.asked.filter((x) => x.startsWith('decoys/')), (await facts(page)).amount], [[`rings · 2 inputs × 16, every member drawn alike, the farther out the older: ${aged}`, `Ring ages on a log scale: ${aged}`, '(its amounts are public: it is from before RingCT)'], '32 ages', [`decoys/${id(1)}`, `decoys/${OLDEN}`], 'not read · public, because it is from before RingCT'], 'one from before RingCT has no fog, and the ages in its rings are read and drawn like any other one\'s');
  await show(page, OWN);
  await page.waitForFunction(() => document.querySelectorAll('.mm-pics figure').length === 2);
  same([await names(page), (await facts(page)).amount, await page.$('[data-mm-i="ages"]'), w.asked.includes(`decoys/${OWN}`)], [['status', 'outputs · 2 one-time keys'], '0.612346678901 XMR in all · to 2 outputs', null, false], "a miner's own transaction has two pictures and no word of rings; its amount is what it paid in all, and to how many outputs");
  await ctx.close();
}, async ({ ok }) => {
  // what is given to a canvas is what is seen: on a screen with two pixels for one, at the place where one bar ends and the next begins
  const { ctx, page } = await go(world(), { dpr: 2, reduce: true });
  await press(page, row(3));
  await page.waitForSelector(pic('fee'));
  const { last } = await art(page, 'fee'), own = last.find((r) => r[4] === OWN);
  const seen = await page.$eval(`${pic('fee')} canvas`, (c, xs) => [c.width / c.clientWidth, ...xs.map((x) => Math.max(...Array.from({ length: 20 }, (_, i) => { const [r, , , a] = c.getContext('2d').getImageData(Math.round(x * 2), 60 + i * 4, 1, 1).data; return (r * a) / 255; })))], [own[0] - 1, own[0] + 1, own[0] + own[2] - 1, own[0] + own[2] + 1]);
  ok(seen[0] === 2 && Math.min(seen[2], seen[3]) > 100 && Math.min(...[seen[1], seen[4]].map((v) => Math.min(seen[2], seen[3]) - v)) > 30, 'on a screen with two pixels for one, a bar is seen where it was drawn, and ends there', say([own.slice(0, 4), seen]));
  await ctx.close();
});

/* ══ §7 · the place by fee ════════════════════════════════════════════════ */
/** The bars of `list`, each [weight, whether it is this one], as they must stand in a picture `w` px wide: from, width and look. */
const barsOf = (list, w) => { const all = sum(list.map((l) => l[0])); let x = 0; return list.map(([weight, own]) => { const b = [6 + (x / all) * (w - 12), (weight / all) * (w - 12), own]; x += weight; return b; }); };
const barsDrawn = ({ last }) => last.filter((r) => r[3] > 40);
const barred = (a, w, list) => { const got = barsDrawn(a), want = barsOf(list, w); return got.length === want.length && got.every((r, i) => near(r[0], want[i][0]) && near(r[2], want[i][1]) && (r[4] === OWN) === want[i][2]); };
section('§7 · the place by fee — in the pool, and in its own block', async ({ ok, same }) => {
  const w = worldOf([OLD], { long: 100, known: { [`tx/${OLD.ids[5]}`]: txIn(OLD.ids[5], OLD.h), [`tx/${id(801)}`]: txIn(id(801), H - 60) } }), { ctx, page } = await go(w, { reduce: true });
  await press(page, row(101));
  await page.waitForSelector(pic('fee'));
  const pool = await art(page, 'fee'), ends = pool.last.filter((r) => r[4] === END && r[2] === 1), line = 6 + ((pool.w - 12) * 255_000) / 415_000;
  ok(barred(pool, pool.w, QROWS.map((r) => [r.w, r.n === 101])), 'the pool by fee: a bar for each of the 12 listed, as wide as it weighs, and this one lit', say(barsDrawn(pool).map((r) => r.map((v) => +v || v))));
  const where = await page.$eval(`${pic('fee')} .mm-pl`, (e) => [e.textContent, Math.round(e.closest('.mm-pc').getBoundingClientRect().left + e.closest('.mm-pc').clientWidth - e.getBoundingClientRect().right)]);
  ok(ends.length > 8 && ends.every((r) => near(r[0], line) && r[3] === 3) && where[0] === 'block +1' && near(where[1], pool.w - line + 4, 1) && await label(page, 'fee') === 'Fee position: 7 of 12 pending' && (await names(page))[5] === 'fee position · pool', 'a dashed line where the six of the next block end, with its name; and in words, 7 of 12 pending, in the pool', say([line, ends.length, ends[0], where, await label(page, 'fee'), await names(page)]));
  // the same of a list that is cut: the count is of the whole pool
  w.unlisted = 5;
  same(await labelled(page, 'fee', 'Fee position: 7 of 17 pending'), 'Fee position: 7 of 17 pending', 'with a list that is cut the words count the whole pool');
  // a mined one: among those of its block, once the page holds what they weigh
  await pick(page, OLD.h, 5);
  const by = OLD.list.map((r, i) => [r[0], i === 5, r[1]]).sort((a, b) => b[2] - a[2]), n = by.findIndex((b) => b[1]) + 1;
  const said = await labelled(page, 'fee', `Fee position: ${n} of 60 in its block`), mined = await art(page, 'fee');
  ok(barred(mined, mined.w, by) && said === `Fee position: ${n} of 60 in its block` && (await names(page))[5] === 'fee position · block' && !mined.last.some((r) => r[4] === END) && !(await inside(page, 'fee')).length, `a mined one: the same of the 60 in its block, this one the ${n}th, and no line`, say([said, barsDrawn(mined).length]));
  // its row in the block says more of it than its own record would, before that is there
  await show(page, id(801));
  same([await labelled(page, 'fee', `(mined in ${fI(H - 60)})`), (await names(page))[5]], [`(mined in ${fI(H - 60)})`, 'fee position'], 'and where the page does not hold those, the words say in which block it was mined');
  await ctx.close();
});

/* ══ §8 · the read of the ages ════════════════════════════════════════════ */
section("§8 · the read of the ages — once, after the transaction's own record", async ({ same }) => {
  const [tx, sendTx] = promise(), [ages, sendAges] = promise(), [TX, AGES1] = [`tx/${id(1)}`, `decoys/${id(1)}`];
  const w = world(having({ 1: [2, 2] }, { wait: { [TX]: tx, [AGES1]: ages } })), { ctx, page } = await go(w), run = [];
  const step = async (n) => { for (let i = 0; i < 40 && w.asked.length < n; i++) await page.waitForTimeout(100); await page.waitForTimeout(350); run.push([[...w.asked], await instead(page)].flat()); };
  await press(page, row(1)); await page.waitForSelector(ASK); await step(0);
  await press(page, `${ASK} button`); await step(1);
  sendTx(); await page.waitForFunction(() => /tag a0/.test(document.querySelector('[data-mm-p="outputs"]').textContent)); await step(2);
  sendAges(); await page.waitForFunction(() => document.querySelector('[data-mm-i="ages"]').textContent); await step(2);
  await escape(page); await press(page, row(2)); await press(page, row(1)); await step(2);
  const said = await text(page, '[data-mm-i="ages"]'), words = [`rings · 2 inputs × 16, every member drawn alike, the farther out the older: ${said}`, `Ring ages on a log scale: ${said}`], KEYS = '2 one-time keys, view tags a0, a1', ASKED = '(asking the node)';
  same(run, [['(not read)', '(not read)', 'keys and tags not read'], [TX, ASKED, ASKED, 'asking the node'], [TX, AGES1, ASKED, ASKED, KEYS], [TX, AGES1, ...words, KEYS], [TX, AGES1, ...words, KEYS]], "one that is only opened sends nothing. Asked for, its record is read first, and the ages once that has come, and each picture says what it waits for; closed and opened again, neither is read a second time");
  await ctx.close();
}, async ({ same }) => {
  const [TX, AGES1, BAD, YOUNG, NONE] = [`tx/${id(1)}`, `decoys/${id(1)}`, `decoys/${id(2)}`, `decoys/${id(3)}`, `decoys/${id(4)}`];
  const w = world(having({ 1: [2, 2], 2: [2, 2], 3: [1, 2], 4: [2, 2] }, { known: { [AGES1]: 503, [BAD]: decoysOf(id(2), [ringOf(0), ringOf(1).slice(1)]), [YOUNG]: decoysOf(id(3), [[H, ...ringOf(0).slice(1)]]), [NONE]: 404 } })), { ctx, page, log } = await go(w);
  log.lookups = true;
  const state = async () => [...await labels(page, ['rings', 'ages']), await text(page, ASK), await page.$eval(ASK, (e) => e.querySelector('button')?.getAttribute('aria-disabled') ?? null)];
  await press(page, row(1)); await press(page, `${ASK} button`);
  await labelled(page, 'ages', '(could not be read)');
  const failed = await state();
  await press(page, `${ASK} button`);
  await at(page, 15);
  await told(page, ASK, 'read it again' + 'ring ages failed');
  const due = await state();
  w.known[AGES1] = undefined;
  await readIt(page);
  same([failed, due, w.asked, await text(page, ASK)], [['(could not be read)', '(could not be read)', 'read it againring ages failed · again in 15 s', 'true'], ['(could not be read)', '(could not be read)', 'read it againring ages failed', null], [TX, AGES1, AGES1], 'read from the node'], 'ages that could not be read say so in both pictures; after 15 s `read it again` asks for them alone, and then they are there');
  const odd = [];
  for (const n of [2, 4, 3]) { await press(page, row(n)); await press(page, `${ASK} button`); await labelled(page, 'ages', '(could not be read)'); odd.push(await state()); }
  same(odd, range(3, () => ['(could not be read)', '(could not be read)', 'read it againring ages failed · again in 15 s', 'true']), 'an answer with a member missing, one that knows nothing of it, and one with a member as young as the newest block are no picture either, and each can be asked for again');
  w.known[YOUNG] = undefined;
  await at(page, 30);
  await told(page, ASK, 'read it againring ages failed');
  await readIt(page).catch(() => {});
  same([w.asked.filter((x) => x.endsWith(id(3))), (await text(page, '[data-mm-i="ages"]'))?.split(',')[0]], [[`tx/${id(3)}`, YOUNG, YOUNG], '16 ages'], 'and then they are there');
  await press(page, row(2)); await told(page, ASK, 'read it againring ages failed'); await press(page, `${ASK} button`);
  await told(page, ASK, 'read it againring ages failed · again in 15 s');
  same([w.asked.filter((x) => x === BAD).length, await state()], [2, odd[0]], 'a second answer that has a member missing is refused like the first');
  await ctx.close();
}, async ({ same }) => {
  // its own record fails: a pending one, whose outputs are known, and one from before of which the page holds nothing
  const LOW = blockWith(H - 1, listOf(12), { said: 503, from: 900 }), X = LOW.ids[3], [TX, OWN] = [`tx/${id(1)}`, `tx/${X}`];
  const w = worldOf([LOW], having({ 1: [2, 2] }, { known: { [TX]: 503, [OWN]: 503 } })), { ctx, page, log } = await go(w), got = [];
  log.lookups = true;
  await press(page, row(1)); await press(page, `${ASK} button`);
  await labelled(page, 'ages', '(could not be read)'); got.push(await instead(page));
  await pick(page, LOW.h, 3);
  await labelled(page, 'ages', '(could not be read)'); got.push(await instead(page));
  const asked = [...w.asked];
  w.known[OWN] = txIn(X, LOW.h);
  await at(page, 15);
  await told(page, ASK, 'read it againthe read failed');
  await readIt(page);
  same([got, asked, w.asked.slice(asked.length)], [[['(could not be read)', '(could not be read)', 'could not be read'], Array(3).fill('(could not be read)')], [TX, `block/${LOW.h}`, `block/${LOW.h}/weights`, OWN], [OWN, `decoys/${X}`]], 'where its own record could not be read, the pictures of its rings, their ages and its outputs all say so, and `read it again` brings what they need');
  await ctx.close();
}, async ({ same }) => {
  // the block list is out: nobody can say how old a member is
  const w = world(having({ 1: [2, 2] }, { chain: 'down' })), { ctx, page } = await open(w, { init: watch });
  page.setDefaultTimeout(8000);
  await page.waitForSelector(row(1));
  await press(page, row(1)); await press(page, `${ASK} button`);
  await labelled(page, 'ages', '(no block list to count from)');
  const without = await instead(page), asked = [...w.asked];
  w.chain = 'ok';
  await page.waitForFunction(() => /^32 ages/.test(document.querySelector('[data-mm-i="ages"]').textContent)).catch(() => {});
  same([without.slice(0, 2), (await text(page, '[data-mm-i="ages"]')).split(',')[0], asked, w.asked], [Array(2).fill('(no block list to count from)'), '32 ages', [`tx/${id(1)}`, `decoys/${id(1)}`], [`tx/${id(1)}`, `decoys/${id(1)}`]], 'without a block list there is nothing to count from, and the pictures say that; once it comes they are there, and nothing is asked for again');
  await ctx.close();
}, async ({ same }) => {
  const { ctx, page } = await go(world(having({ 1: [40, 2] })), { reduce: true });
  await press(page, row(1)); await readIt(page);
  same([(await text(page, '[data-mm-i="ages"]')).split(',')[0], await inside(page, 'rings'), (await names(page))[1]], ['512 ages of the first 32 inputs', ['+35 more'], 'rings · 40 inputs × 16'], 'of forty inputs the words count the first 32, and say so');
  await ctx.close();
});

/* ══ §9 · since when it waits ═════════════════════════════════════════════ */
const cell = (page, n) => page.$eval(`${row(n)} .mm-c-age`, (e) => e.textContent.trim());
section('§9 · since when it waits — the earlier of two times, everywhere the same', ...[[1440, 900], [390, 844]].map(([width, height]) => async ({ same }) => {
  // a fresh server has seen three of them, and the recorder all: 1 since it began, 2 later than the server, 3 before it
  const mine = { 2: -300, 3: -100, 4: -30 }, OLDER = id(901), [record, send] = promise();
  const w = world({ answer: { receive_time_source: 'first_seen' }, wait: { poolrecord: record }, rows: QROWS.map((r) => ({ ...r, seen: mine[r.n] ?? null })), mined: { [H]: [OLDER] }, known: { [`tx/${OLDER}`]: txIn(OLDER, H) },
    first: firstOf({ since: T0 - 7_200, rows: [...QROWS.map((r) => [id(r.n), T0 + ({ 1: -7_200, 2: -100, 3: -300, 4: -90 }[r.n] ?? -640)]), [OLDER, T0 - 200]] }) });
  const { ctx, page, log } = await go(w, { width, height });
  log.lookups = true;
  const strip = async () => [await text(page, '[data-mm-fig="mempool"] [data-mm-sub]'), await page.$eval('.mm-vit', (e) => e.getBoundingClientRect().height)], before = await strip();
  send();
  await told(page, `${row(1)} .mm-c-age`, '2 h+ or longer');
  same([before[0], (await strip())[1] - before[1]], ['415.0 KB · first seen here —', 0], `${width} px: before the recorder's times have come the strip has none, and with them it is no higher`);
  for (const n of [1, 101]) await press(page, `${row(n)} [data-mm-act]`);
  await page.waitForSelector('[data-mm-tracked="2"]');
  const lane = (n) => text(page, `[data-mm-tracked="${n}"] [data-mm-k="seen"]`), all = () => page.$$eval('[data-mm-row] .mm-c-age', (es) => es.map((e) => e.textContent.trim()));
  const table = [await cell(page, 1), await cell(page, 2), await cell(page, 3), await cell(page, 4), await cell(page, 101)], none = (await all()).filter((t) => t === '—').length;
  const got = [await text(page, '[data-mm-fig="mempool"] [data-mm-sub]'), table, none, await lane(1), await lane(2)];
  const seen = async (n) => { await press(page, row(n)); await page.waitForFunction((x) => document.querySelector('[data-mm-i="id"]')?.textContent === x, id(n)); return (await facts(page)).seen; };
  got.push(await seen(1), await seen(3), await seen(4));
  const aloud = [await heard(page, '[data-mm-fig="mempool"] [data-mm-sub]'), await heard(page, `${row(1)} .mm-c-age`)];
  const bad = (await faults(page, '[data-mm-fig="mempool"], .mm-c-age, [data-mm-tracked]')).bad;
  await escape(page);
  await pick(page, H, 0);
  await page.waitForFunction((x) => document.querySelector('[data-mm-i="id"]')?.textContent === x, OLDER);
  got.push((await facts(page)).seen);
  same(got, ['415.0 KB · first seen here 2 h+ ago or longer', ['2 h+ or longer', '5 m', '5 m', '1 m', '10 m'], 0, 'seen here 2 h ago or longer', 'seen here 10 m ago', 'seen here 2 h ago or longer · 2027-01-15 06:00:00 UTC', 'seen here 5 m ago · 2027-01-15 07:55:00 UTC', 'seen here 1 m ago · 2027-01-15 07:58:30 UTC', 'seen here 3 m ago · 2027-01-15 07:56:40 UTC'],
    `${width} px: a fresh server knows three of the twelve; with the recorder every one has its time, the earlier of the two, in the strip, the table, the lane and the sheet alike. One that was there when the recorder began says \`or longer\`, and one that was just mined keeps its time`);
  same([bad, aloud], [[], ['415.0 KB · first seen here 2 h ago or longer', '2 h or longer']], `${width} px: and none of these words is cut; who hears them hears no plus, but what it stands for`);
  await ctx.close();
}), async ({ same }) => {
  // the strata stay out of view, so only the times want the record. It fails, then says that it is out, then answers
  const w = world({ answer: { receive_time_source: 'first_seen' }, rows: QROWS.map((r) => ({ ...r, seen: null })), minutes: 'silent' }), first = firstOf({ since: T0 - 7_200, rows: QROWS.map((r) => [id(r.n), T0 - 640]) });
  const { ctx, page } = await go(w), run = [], n = () => w.api.filter((p) => p === '/api/feeds?src=poolrecord').length;
  const look = async (due, words) => { for (let i = 0; i < 60 && n() < due; i++) await page.waitForTimeout(100); await page.waitForTimeout(900); run.push([await told(page, '[data-mm-fig="mempool"] [data-mm-sub]', words), n()].reverse()); };
  const NOT = '415.0 KB · first seen here —', KNOWN = (m) => `415.0 KB · first seen here ${m} m ago`;
  await look(1, NOT);
  for (const [s, more, due, words] of [[60, { minutes: 'out' }, 2, NOT], [120, { minutes: undefined, first }, 3, KNOWN(12)], [180, {}, 3, KNOWN(13)], [240, {}, 3, KNOWN(14)]]) { Object.assign(w, more); await at(page, s); await look(due, words); }
  same(run, [[1, NOT], [2, NOT], [3, KNOWN(12)], [3, KNOWN(13)], [3, KNOWN(14)]], 'with the strata out of view a record that fails, or that cannot be used, is asked for again a minute later, and once it has answered no more');
  await ctx.close();
}, async ({ same }) => {
  // a form that is not known, with a column that says something else: the times are the server's, and the strata stand
  const { ctx, page } = await go(world({ answer: { receive_time_source: 'first_seen' }, first: { since: T0 - 7_200, fields: ['id16', 'left'], rows: [[id(1).slice(0, 16), T0 - 7_000]] } }));
  await page.waitForSelector('[data-mm-strata="ok"]');
  same([await cell(page, 1), await text(page, '[data-mm-fig="mempool"] [data-mm-sub]')], ['5 m', '415.0 KB · first seen here 5 m ago'], "first times in a form that is not known count for nothing: the server's own stand, and so do the strata");
  await ctx.close();
});

/* ══ §10 · a block from before ════════════════════════════════════════════ */
/** The mosaic as it is drawn: each tile's transaction, its tier, and how many bytes its area is worth in a block of `whole`. */
const tiles = async (page, whole) => (await page.$$eval('[data-mm-pic="mosaic"] path[data-id]', (es) => es.map((e) => [e.dataset.id, e.dataset.tier, e.getAttribute('d')]))).map(([x, tier, d]) => {
  const p = d.slice(1, -1).split('L').map((q) => q.split(' ').map(Number));
  return [x, Number(tier), Math.abs(sum(p.map(([a, b], i) => { const [c, e] = p[(i + 1) % p.length]; return a * e - c * b; })) / 2) * (whole / 40)];
});
const tierAt = (rate) => 3 - Math.max(0, TIERS.findLastIndex((t) => rate >= t));
/** What a sheet says of the wait: its heading and state, the line under its slots, these, what it still needs, its lock, the picture, and how many receipts it has. */
const waitOf = async (page) => {
  const f = await facts(page), slots = await page.$$eval('.mm-slots span', (es) => [...new Set(es.map((e) => e.dataset.slot))].join());
  return [await text(page, '[data-mm-heading]'), f.state, f.line, slots, f.needs, f['unlocks at'], f.lock, await label(page, 'status'), statusOf(await art(page, 'status')).parts, (await page.$$('[data-mm-receipt]')).length];
};
/** Why there is no mosaic, in its first two sentences. */
const noMosaic = async (page) => (await text(page, '[data-mm-i="nomosaic"]'))?.split('. ').slice(0, 2).join('. ');
section('§10 · a block from before the page was opened — every transaction by weight, and the miner\'s own to the byte', async ({ ok, same }) => {
  // the server could read not every lock in the two blocks, and says so of the whole block
  const HERE = blockWith(OLD.h, OLD.list, { outs: 38, locks: null });
  const TX = OLD.ids[5], [w5, r5, in5, out5] = OLD.list[5], READ = [`block/${OLD.h}`, `tx/${coinbaseOf(OLD.h)}`, `block/${OLD.h}/weights`];
  const DEEP = blockWith(H - 10, listOf(12), { from: 2_000, locks: null }), [, , DX, LX] = DEEP.ids;
  const w = worldOf([HERE, DEEP], { known: { [`tx/${DX}`]: txIn(DX, DEEP.h), [`tx/${LX}`]: txIn(LX, DEEP.h, { unlock_time: DEEP.h + 130 }), [`tx/${TX}`]: txIn(TX, OLD.h, { input_count: in5, inputs: insOf(in5), output_count: out5, outputs: outsOf(out5) }) } }), { ctx, page } = await go(w);
  await press(page, slab(OLD.h));
  await page.waitForSelector('[data-mm-pic="mosaic"]');
  const got = await tiles(page, OLD.whole), want = OLD.list.map((r, i) => [OLD.ids[i], tierAt(r[1]), r[0], r[1]]).sort((a, b) => b[3] - a[3]);
  ok(got.length === 60 && got.every(([x, tier, b], i) => x === want[i][0] && tier === want[i][1] && Math.round(b) === want[i][2]) && Math.round(OLD.whole - sum(got.map((g) => g[2]))) === OLD.own, `all 60 are in the mosaic, the highest fee first, each in its tier and as large as it weighs, and what is left is the miner's own ${fI(OLD.own)} bytes`, say([got.slice(0, 3), want.slice(0, 3), OLD.whole - sum(got.map((g) => g[2]))]));
  same([await text(page, '[data-mm-i="rest"]'), await text(page, '[data-mm-point="mosaic"]'), await page.$eval('[data-mm-pic="mosaic"]', (e) => e.getAttribute('aria-label').split('.')[0] + '.')], [`${fKB(OLD.own)} KB: the miner's own transaction`, 'each transaction as large as it weighs', `Mosaic of block ${fI(OLD.h)}: its 60 transactions, and 4.`], 'and the words say what the hatched rest is');
  await press(page, '[data-mm-i-more]');
  same(await page.$$eval('[data-mm-i="list"] li > span', (es) => es.map((e) => e.textContent)), OLD.list.slice(0, 56).map((r) => `${fI(r[1])} pcn/wt`), 'each one in the list has its rate, in the order of the block');
  await page.$$eval('[data-mm-i-tx]', (es) => es[5].click());
  await page.waitForSelector('[data-mm-insp="tx"]');
  const f = await facts(page);
  same([f.rate, f.fee.split(' ')[0], f.size, await label(page, 'outputs')], [`${fI(r5)} pcn/wt ${['fastest', 'fast', 'normal', 'slow'][tierAt(r5)]}`, String((w5 * r5) / 1e12).slice(0, f.fee.split(' ')[0].length), `${fI(w5)} wt · ${in5} in → ${out5} out`, `${out5} one-time keys`], 'one that is opened from there has its rate, tier, fee, weight, inputs and outputs from its row');
  await page.waitForTimeout(350);
  const asked = [...w.asked], offer = await text(page, ASK), few = await waitOf(page);
  await readIt(page).catch(() => {});
  same([asked, offer, await instead(page).then((l) => l[2]), w.asked.slice(READ.length)], [READ, "read it from the nodeThis names the id to this site's server.", `${out5} one-time keys, view tags ${range(out5, (i) => `a${i}`).join(', ')}`, [`tx/${TX}`, `decoys/${TX}`]], 'the block, its own transaction and what it weighs were read once each, and the one that was opened is named to nobody until `read it from the node` is pressed');
  // and one that is ten deep and more
  await pick(page, DEEP.h, 2);
  await page.waitForFunction((r) => document.querySelector('[data-mm-i="rate"]')?.textContent.startsWith(r), fI(DEEP.list[2][1]));
  const deep = await waitOf(page);
  await readIt(page).catch(() => {});
  same([few, deep, await waitOf(page)], [
    ['Mined', '5 conf', '5 of 10 · its lock could not be read10 at the least', 'on,cur,none', '5 or more', `#${fI(OLD.h + 9)}`, 'could not be read', 'Status: 5 of 10 confirmations, its lock could not be read', lit(5), 0],
    ['Mined', '11 conf', '10 of 10 · its lock could not be read10 at the least', 'on', '—', '—', 'could not be read', 'Status: 10 of 10 confirmations, its lock could not be read', lit(10), 0],
    ['Unlocked', 'unlocked', `10 of 10 · spendable since #${fI(DEEP.h + 9)}spendable at 10`, 'done', 'done', `#${fI(DEEP.h + 9)}`, 'none', 'Status: unlocked, and complete', lit(10, 'w'), 1],
  ], 'while nobody could read whether it has a lock of its own it needs so many or more, and after ten confirmations it is not called unlocked and has no receipt; once its record is there it is and has');
  // one that has such a lock looks the same. Tracked, it is named to nobody for that
  await pick(page, DEEP.h, 3);
  await page.waitForFunction((r) => document.querySelector('[data-mm-i="rate"]')?.textContent.startsWith(r), fI(DEEP.list[3][1]));
  const sure = await waitOf(page), from = w.asked.length;
  await press(page, '[data-mm-i-track]');
  const NOBODY = `in ${fI(DEEP.h)} · 10 of 10 · its lock could not be read`, COUNTS = `in ${fI(DEEP.h)} · 11 of 130 · ~244 min to go`;
  const lane = [await laneSays(page, 1, NOBODY)];
  await page.waitForTimeout(350);
  const unasked = w.asked.length - from;
  await readIt(page).catch(() => {});
  lane.push(await laneSays(page, 1, COUNTS));
  same([sure, lane, unasked, (await waitOf(page)).filter((_, i) => i !== 3), w.asked.slice(from)], [deep, [NOBODY, COUNTS], 0,
    ['Mined tracked 1', '11 conf', `11 of 130 · mined in ${fI(DEEP.h)} · 119 morespendable at 130`, '119 blocks', `#${fI(DEEP.h + 129)}`, `until block ${fI(DEEP.h + 130)} · the first block that may spend it`, 'Status: 11 of 130 confirmations', '..........', 0], [`tx/${LX}`, `decoys/${LX}`]],
  'one that has such a lock looks the same until it is read. Tracked out of the list it is named to nobody, and the lane says what the sheet says; once the reader has asked for its record, both count to its lock');
  await ctx.close();
}, async ({ same }) => {
  // weights that cannot be the block's own: of another hash, one missing though they add up, one byte too many
  const list = listOf(12), cut = list.slice(1), whole = sum(list.map((r) => r[0])) + 4_321;
  const said = (h, o) => ({ ...weightsOf(h, list, 1, whole), ...o }), short = (h) => ({ ...weightsOf(h, cut, 1, whole) });
  const bad = [blockWith(H - 5, list, { from: 1_000, said: said(H - 5, { hash: hashOf(H - 6) }) }), blockWith(H - 6, list, { from: 1_100, said: short(H - 6) }), blockWith(H - 7, list, { from: 1_200, said: said(H - 7, { miner: { size: 4_322, outputs: 1 } }) }), blockWith(H - 8, list, { from: 1_300, said: 503 })];
  const w = worldOf(bad), { ctx, page, log } = await go(w), got = [];
  log.lookups = true;
  for (const b of bad) {
    await press(page, slab(b.h));
    await page.waitForFunction((x) => document.querySelector('[data-mm-heading]').textContent.includes(x) && document.querySelector('[data-mm-ask="weights"]'), fI(b.h), { timeout: 4000 }).catch(() => {});
    got.push([await page.$('[data-mm-pic="mosaic"]'), await noMosaic(page), (await page.$$('[data-mm-i="list"] li > span')).length, await text(page, '[data-mm-ask="weights"]')]);
  }
  same(got, range(4, () => [null, 'This page saw none of its 12 transactions pending. Without their weights there is no mosaic', 0, 'read it againwhat its transactions weigh could not be read · again in 15 s']), 'weights of another hash, with a row missing, or a byte too many are not used, and neither is an answer that failed: no mosaic, no rates, and it says so');
  // one of them is asked for again, and is good now
  w.known[`block/${H - 8}/weights`] = weightsOf(H - 8, list, 1, whole);
  await at(page, 15);
  await told(page, '[data-mm-ask="weights"]', 'read it againwhat its transactions weigh could not be read');
  await press(page, '[data-mm-ask="weights"] button');
  await page.waitForSelector('[data-mm-pic="mosaic"]', { timeout: 4000 }).catch(() => {});
  same([(await tiles(page, whole)).length, w.asked.filter((x) => x === `block/${H - 8}/weights`).length, w.asked.filter((x) => x === `block/${H - 8}`).length], [12, 2, 1], '`read it again` asks for the weights alone, and then the mosaic stands');
  await ctx.close();
}, async ({ same }) => {
  // the newest 720 have weights. One further back is asked for none, and neither is one whose list the node did not give
  const w = world(), { ctx, page, log } = await go(w), got = [];
  log.lookups = true;
  for (const h of [H - 719, H - 720]) { await show(page, String(h)); await page.waitForFunction((x) => document.querySelector('[data-mm-heading]')?.textContent.includes(x) && document.querySelector('[data-mm-i-tx]') && /so there is no mosaic/.test(document.querySelector('[data-mm-i="nomosaic"]')?.textContent), fI(h)).catch(() => {}); await pause(page, 250); got.push(await noMosaic(page)); }
  w.noList = true;
  await escape(page); await press(page, slab(H - 3)); await told(page, '[data-mm-i="list"]', 'the node gave no whole list of its transactions'); await pause(page, 250);
  same([w.asked, got], [[`block/${H - 719}`, `block/${H - 719}/weights`, `block/${H - 720}`, `block/${H - 3}`], range(2, () => 'This page saw 4 of its 5 transactions pending, less than half of its weight. A node does not say what a mined one weighs, so there is no mosaic')], 'of a block 719 back the weights are asked for, and of one 720 back they are not; nor of one whose list is not whole. Without them it stands as before');
  w.noList = false;
  const n = w.asked.length;
  await escape(page); await show(page, String(H - 720)); await page.waitForSelector('[data-mm-i-tx]');
  await page.$$eval('[data-mm-i-tx]', (es) => es.at(-1).click());
  await page.waitForFunction((s) => /knows it neither/.test(document.querySelector(s)?.textContent), ASK).catch(() => {});
  same([w.asked.slice(n), await text(page, '[data-mm-i="id"]')], [[`tx/${MINED_IDS.at(-1)}`], MINED_IDS.at(-1)], 'so one out of its list that nobody here saw pending is asked for at once');
  await ctx.close();
}, async ({ same }) => {
  const [weights, send] = promise(), w = worldOf([OLD], { wait: { [`block/${OLD.h}/weights`]: weights } }), { ctx, page } = await go(w);
  await press(page, slab(OLD.h));
  await page.waitForSelector('[data-mm-i-tx]');
  await pause(page, 100);
  const words = await noMosaic(page), bar = await page.$$eval('[data-mm-tierbar]', (es) => es.length);
  send();
  await page.waitForSelector('[data-mm-pic="mosaic"]');
  same([words, bar], ['The mosaic needs what its transactions weigh, which is being read. The bar is from the recorded fee row.', 1], 'while the weights are on their way it says so, over the bar of the tiers');
  await ctx.close();
}, async ({ same }) => {
  // opened from the list before the weights are there. They come, they fail, they fail after the sheet was closed, after the reader has asked for its record, and after something else was opened
  const B = [H - 5, H - 6, H - 7, H - 8, H - 9].map((h, i) => blockWith(h, listOf(12), { from: 1_000 + i * 100, ...(i ? { said: 503 } : null) })), W = B.map(() => promise());
  const w = worldOf(B, { wait: Object.fromEntries(B.map((b, i) => [`block/${b.h}/weights`, W[i][0]])), known: Object.fromEntries(B.map((b) => [`tx/${b.ids[2]}`, txIn(b.ids[2], b.h)])) }), { ctx, page, log } = await go(w), run = [];
  log.lookups = true;
  for (const [i, b] of B.entries()) {
    const from = w.asked.length;
    await pick(page, b.h, 2);
    await page.waitForFunction((x) => document.querySelector('[data-mm-i="id"]')?.textContent === x, b.ids[2]);
    if (i === 2) await escape(page);
    if (i === 3) { await readIt(page).catch(() => {}); await at(page, 16); }
    if (i === 4) await press(page, row(1));
    await page.waitForTimeout(350);
    const before = w.asked.slice(from + 2);
    W[i][1]();
    if (i === 0) await page.waitForFunction((r) => document.querySelector('[data-mm-i="rate"]').textContent.startsWith(r), fI(b.list[2][1])).catch(() => {});
    if (i === 1) await page.waitForFunction(() => /^32 ages/.test(document.querySelector('[data-mm-i="ages"]').textContent)).catch(() => {});
    await page.waitForTimeout(350);
    run.push([before, w.asked.slice(from + 2)]);
  }
  same(run, [[[], []], [[], [`tx/${B[1].ids[2]}`, `decoys/${B[1].ids[2]}`]], [[], []], range(2, () => [`tx/${B[3].ids[2]}`, `decoys/${B[3].ids[2]}`]), [[], []]], 'one that is opened before they are there waits for them: when they come nothing else is asked for, and when they fail its own record is, but not when the sheet was closed by then, the reader has asked for it already, or something else is open');
  await ctx.close();
}, async ({ same }) => {
  // the block's sheet asks for the weights a moment after it has shown the list. This is pressed in that moment, by the page itself
  const B = blockWith(H - 4, listOf(12)), w = worldOf([B]), { ctx, page } = await go(w);
  await page.evaluate(() => new MutationObserver((_, o) => { const e = document.querySelectorAll('[data-mm-i-tx]')[2]; if (e) { o.disconnect(); e.click(); } }).observe(document.body, { subtree: true, childList: true }));
  await press(page, slab(B.h));
  await page.waitForFunction((r) => document.querySelector('[data-mm-i="rate"]')?.textContent.startsWith(r), fI(B.list[2][1])).catch(() => {});
  await page.waitForTimeout(350);
  same([await text(page, '[data-mm-i="id"]'), w.asked], [B.ids[2], [`block/${B.h}`, `block/${B.h}/weights`]], 'one that is pressed in the very moment in which the list comes is named to nobody either');
  await ctx.close();
});

/* ══ §11 · the payouts ════════════════════════════════════════════════════ */
/** The bubbles of a picture: how many there are, and the radius of each against the biggest one's, the biggest first. */
const bubbles = async (page, name) => { const r = (await page.$$eval(`[data-mm-plot="${name}"] .mm-bub`, (es) => es.map((e) => e.getAttribute('d')))).flatMap((d) => [...d.matchAll(/M\S+ \S+a(\S+) /g)].map((m) => Number(m[1]))).sort((a, b) => b - a); return r.map((x) => x / r[0]); };
/** Scrolls until `sel` is in view, in the page or in the sheet. */
const see = async (page, sel) => { await page.waitForSelector(sel, { state: 'attached' }); await page.$eval(sel, (e) => e.scrollIntoView({ block: 'center' })); };
section('§11 · the payouts — the same in the cell and in the sheet', ...['cell', 'sheet'].map((from) => async ({ ok, same }) => {
  const OWN = `tx/${coinbaseOf(OLD.h)}`, w = worldOf([OLD], { attr: [[OLD.h, 'viewkey', 38]] }), { ctx, page } = await go(w);
  const cell = async () => { await see(page, '.mm-pay'); await page.waitForSelector('[data-mm-plot="payouts"] .mm-bub[d*="M"]'); return { b: await bubbles(page, 'payouts'), sum: await text(page, '.mm-pay [data-mm-k="sum"]') }; };
  const sheet = async () => { await press(page, slab(OLD.h)); await page.waitForSelector('[data-mm-paid="ok"]'); await see(page, '[data-mm-paid]'); await page.waitForSelector('[data-mm-plot="paid"] .mm-bub[d*="M"]'); return { b: await bubbles(page, 'paid'), sum: await text(page, '[data-mm-paid] [data-mm-k="sum"]') }; };
  const got = from === 'cell' ? [await cell(), await sheet()] : [await sheet(), await cell()], paid = amountsOf(38).sort((a, b) => b - a);
  ok(got.every(({ b, sum: s }) => b.length === 38 && b.every((r, i) => near(r ** 2, paid[i] / paid[0], 0.02)) && s === got[0].sum && s.startsWith((sum(paid) / 1e12).toFixed(3).slice(0, 5))), `opened from the ${from} first: 38 bubbles in both, each area as its amount, and the same sum`, say(got.map(({ b, sum: s }) => [b.length, s, b.slice(0, 3).map((r) => (r ** 2).toFixed(3))])));
  // the proof reads the same transaction
  await page.$eval('[data-mm-proof] summary', (e) => e.click());
  await page.waitForFunction(() => /key/.test(document.querySelector('[data-mm-i="proof-out"]').textContent));
  same([(await facts(page)).payouts, await page.$eval('[data-mm-i="payouts"]', (e) => e.parentElement.querySelector('.mm-pv').dataset.src), w.asked.filter((x) => x === OWN).length, w.asked.length], ['38 payouts', 'node', 1, 3], `opened from the ${from} first: the row counts the block's own outputs, and that transaction was read once for the cell, the sheet and the proof`);
  await ctx.close();
}), async ({ same }) => {
  // amounts that the node did not give, and a read that failed
  const BARE = blockWith(H - 1, listOf(5), { outs: 12, amounts: null, from: 1_400 }), GONE = blockWith(H - 2, listOf(5), { outs: 9, from: 1_500 });
  GONE.world.known[`tx/${coinbaseOf(H - 2)}`] = 500;
  const w = worldOf([BARE, GONE]), { ctx, page, log } = await go(w), got = [];
  log.lookups = true;
  for (const [h, words] of [[H - 1, 'the amounts are not known here'], [H - 2, 'read them againthe read of its payouts failed · again in 15 s']]) {
    await press(page, slab(h)); await page.waitForFunction((x) => document.querySelector('[data-mm-heading]').textContent.includes(x), fI(h)); await see(page, '[data-mm-paid]');
    await page.waitForFunction((x) => document.querySelector('[data-mm-none="paid"]')?.textContent === x, words).catch(() => {});
    got.push([await text(page, '[data-mm-none="paid"]'), await page.$('[data-mm-insp] .mm-bub'), await text(page, '[data-mm-paid] [data-mm-k="sum"]'), (await facts(page)).payouts]);
  }
  same(got, [['the amounts are not known here', null, '— XMR in all', '12 payouts'], ['read them againthe read of its payouts failed · again in 15 s', null, '— XMR in all', '9 payouts']], 'where the amounts are missing or could not be read there is no bubble and an em-dash for the sum, and it says why');
  await ctx.close();
}, async ({ same }) => {
  // the record knows how many payouts there were, and the block does not say which transaction made them. The cell in the page reads a newer one
  const [ILL, BARE] = [H - 3, H - 4], [block, send] = promise(), w = worldOf([H - 1, ILL, BARE].map((h, i) => blockWith(h, listOf(5), { outs: 9, from: 1_700 + i * 100 })), { wait: { [`block/${ILL}`]: block } }), got = [];
  w.known[`block/${ILL}`] = 500; w.over[BARE].miner_tx_hash = null;
  const { ctx, page, log } = await go(w);
  log.lookups = true;
  const words = async (want) => { await page.waitForFunction((x) => document.querySelector('[data-mm-none="paid"]')?.textContent === x, want, { timeout: 4000 }).catch(() => {}); got.push(await text(page, '[data-mm-none="paid"]')); };
  await press(page, slab(ILL)); await words('reading the block from the node');
  send(); await words('the block could not be read');
  await press(page, slab(BARE)); await words("the node did not name the block's own transaction");
  same([got, w.asked.filter((x) => [ILL, BARE].some((h) => x === `tx/${coinbaseOf(h)}`))], [['reading the block from the node', 'the block could not be read', "the node did not name the block's own transaction"], []], 'where the block could not be read, or names no transaction of its own, the payouts say that, and not that they are being read');
  await ctx.close();
}, async ({ same }) => {
  const TWO = blockWith(H - 1, listOf(5), { outs: 2, from: 1_600 }), w = worldOf([TWO]), { ctx, page } = await go(w);
  await press(page, slab(H - 1));
  await page.waitForSelector('[data-mm-pic="mosaic"]');
  same([await page.$('[data-mm-paid]'), (await facts(page)).payouts, w.asked.length], [null, '2 payouts', 2], 'a block with two outputs has no bubbles, and its own transaction is not read');
  await ctx.close();
});

/* ══ §12 · the strata's line ══════════════════════════════════════════════ */
const STAY = '[data-mm-stay]';
/** The strata: how high the picture is, and the line in it, if there is one: which number, from where to where, whether each end has a mark, and its words. */
const stay = (page) => page.$eval('[data-mm-plot="strata"]', (e) => { const p = e.querySelector('[data-mm-stay]'), m = p && /^M(\S+) (\S+)H(\S+?)(M.*)?$/.exec(p.getAttribute('d')); return { w: e.clientWidth, h: e.getBoundingClientRect().height, line: p ? [p.dataset.mmStay, Number(m[1]), Number(m[3]), (m[4]?.match(/M/g) ?? []).length] : [], words: [...e.querySelectorAll('.mm-w')].map((s) => s.textContent).find((t) => t.startsWith('tracked')) ?? null, label: e.getAttribute('aria-label').split('. ').at(-1) }; });
section("§12 · the strata's line — from first seen to mined, or to now", async ({ ok, same }) => {
  const w = world({ mined: { [H + 1]: [id(101), id(1)] }, known: { [`block/${H + 1}/weights`]: alike(H + 1, 2) }, first: firstOf({ since: T0 - 90_000, rows: [[id(101), T0 - 1_500], [id(2), T0 - 90_000]] }), answer: { receive_time_source: 'first_seen' } }), { ctx, page } = await go(w);
  await page.waitForSelector('[data-mm-strata="ok"]');
  await page.$eval('[data-mm-strata]', (e) => e.scrollIntoView({ block: 'center' }));
  await page.waitForSelector('[data-mm-plot="strata"] svg');
  const none = await stay(page), X = (t, end, wide) => (1 - (end - t) / 3_600) * wide;
  await press(page, `${row(101)} [data-mm-act]`);
  await page.waitForSelector(STAY, { state: 'attached', timeout: 4000 }).catch(() => {});
  // the window ends with the minute that the newest sample is of, 20 s before the clock
  const now = await stay(page), END0 = T0 + 40;
  ok(!none.line.length && say([now.line[0], now.line[3], now.words]) === '["1",1,"tracked 1 · seen → now"]' && near(now.line[1], X(T0 - 1_500, END0, now.w)) && near(now.line[2], now.w - 10) && now.h === none.h, 'one that is tracked has a line on the ground, from when it was first seen to now, and the picture is as high as it was', say([none, now]));
  // tracked later, and there before the hour began: the line is this one's, and comes in from the left without a mark
  await press(page, `${row(2)} [data-mm-act]`);
  await page.waitForSelector('[data-mm-stay="2"]', { state: 'attached', timeout: 4000 }).catch(() => {});
  const later = await stay(page);
  same([later.line, later.h, later.label], [['2', 0, later.w - 10, 0], none.h, `Tracked 2: first seen ${new Date((T0 - 90_000) * 1000).toISOString().slice(11, 16)} or before, pending now`], 'the one that was tracked last has it; seen before the picture begins, its line comes in from the edge');
  // the second is given up. Then the pool's list does not come any more
  await press(page, `${row(2)} [data-mm-act]`);
  await page.waitForSelector('[data-mm-stay="1"]', { state: 'attached', timeout: 4000 }).catch(() => {});
  w.queue = 'malformed'; await again(page); await at(page, 120);
  await page.waitForFunction((x) => /, in the last list /.test(document.querySelector('[data-mm-plot="strata"]').getAttribute('aria-label')) && !document.querySelector('[data-mm-stay]')?.getAttribute('d').startsWith(`M${x} `), now.line[1], { timeout: 9000 }).catch(() => {});
  const old = await stay(page), END2 = T0 + 120;
  ok(near(old.line[1], X(T0 - 1_500, END2, old.w)) && near(old.line[2], X(T0, END2, old.w)) && old.line[3] === 1 && old.words === 'tracked 1 · seen → last list' && /^Tracked 1: first seen 07:35, in the last list 08:00\.?$/.test(old.label), 'while the list is old, the line ends when that came, without a mark, and does not go on to now', say([old, X(T0, END2, old.w)]));
  w.queue = 'ok';
  // and it is mined
  await at(page, SP);
  w.rows = QROWS.filter((r) => r.n !== 101 && r.n !== 1); w.head = H + 1;
  // the block comes with the next list, and the end of the picture moves with the page's own clock, once a second
  await page.waitForFunction((x) => /, mined /.test(document.querySelector('[data-mm-plot="strata"]').getAttribute('aria-label')) && !document.querySelector('[data-mm-stay]')?.getAttribute('d').startsWith(`M${x} `), old.line[1], { timeout: 9000 }).catch(() => {});
  const mined = await stay(page), END1 = Math.ceil((T0 + SP) / 60) * 60;
  ok(near(mined.line[1], X(T0 - 1_500, END1, mined.w)) && near(mined.line[2], X(tsOf(H + 1), END1, mined.w)) && mined.line[3] === 2 && mined.words === 'tracked 1 · seen → mined' && mined.h === none.h, 'once it is mined, the line ends at the time of its block', say([mined, X(tsOf(H + 1), END1, mined.w)]));
  await press(page, '[data-mm-stop="1"], [data-mm-tracked="1"] .mm-lx');
  await page.waitForSelector(STAY, { state: 'detached' }).catch(() => {});
  same([(await stay(page)).line, (await stay(page)).h], [[], none.h], 'and with none that is tracked there is no line');
  await ctx.close();
});

/* ══ §13 · everything the node gave ═══════════════════════════════════════ */
const GIVEN = '[data-mm-given]', part = (k) => `${GIVEN} [data-mm-g="${k}"]`;
/** The same as the node writes a time, in blocks of two minutes. */
const agoOf = (n) => (n < 45 ? `${2 * n} min` : n < 1_440 ? `${fI(n / 30)} h` : n < 262_800 ? `${fI(n / 720)} d` : `${+(n / 262_800).toFixed(1)} y`);
/** What stands in the fold-out, by the names that its parts have. */
const given = (page) => page.$eval(GIVEN, (g) => {
  const q = (k) => g.querySelector(`[data-mm-g="${k}"]`), t = (e) => e?.textContent ?? null, each = (k, f) => [...(q(k)?.children ?? [])].map(f);
  return {
    rows: Object.fromEntries([...g.querySelectorAll('[data-mm-i]')].map((e) => [e.dataset.mmI, t(e)])),
    inputs: each('inputs', (_, i) => [t(q(`image-${i + 1}`)), t(q(`size-${i + 1}`)), q(`ring-${i + 1}`)?.closest('table').ariaLabel, each(`ring-${i + 1}`, (r) => [...r.children].map(t))]),
    outputs: each('outputs', (_, i) => [t(q(`key-${i + 1}`)), t(q(`tag-${i + 1}`))]),
    extra: [t(q('extra')), t(q('extra-bytes'))], members: t(q('members')), answer: t(q('answer')),
  };
});
const TYPES = { 0: ' · no RingCT signature', 6: ' · CLSAG · Bulletproofs+' };
/** …as it must stand there, from the answer itself and from the heights of its members. */
const givenAs = (raw, heights, from) => ({
  rows: { 'g-version': String(raw.version), 'g-type': `${raw.rct_type}${TYPES[raw.rct_type]}`, 'g-bytes': fI(raw.blob_size), 'g-fee': `${fI(raw.fee)} · piconero`, 'g-lock': fI(raw.unlock_time) },
  inputs: raw.inputs.map((x, i) => [x.key_image, `ring of ${x.ring_member_count}`, `ring of input ${i + 1}`, x.key_offsets.map((o, j) => [fI(o), ...(heights[i] ? [fI(heights[i][j]), agoOf(oldAs(H - heights[i][j]))] : ['—', '—'])])]),
  outputs: raw.outputs.map((x) => [x.stealth_key, x.view_tag || '—']),
  extra: [raw.extra_hex, `${raw.extra_hex.length / 2} bytes in hex`], members: raw.inputs.length ? `blocks and ages: ${from}` : null, answer: JSON.stringify(raw, null, 2),
});
/** Which of its parts are not as they must be, each with the first thing in it that differs. */
const unlike = (got, want) => Object.keys(want).flatMap((k) => { const [a, b] = [got[k], want[k]].map((x) => [x].flat(1)), i = range(Math.max(a.length, b.length), (i) => i).find((i) => JSON.stringify(a[i]) !== JSON.stringify(b[i])); return i === undefined ? [] : [[k, i, a[i] ?? null, b[i] ?? null]]; });
/** Inputs, each with a key image and offsets of its own. `sizes`: how many members each ring has. */
const inputsOf = (sizes) => sizes.map((size, i) => ({ key_image: keyOf(16 + i), ring_member_count: size, key_offsets: range(size, (k) => (k ? 1_000 * (i + 1) + k : 90_000_000 + i)) }));
/** Notes what is copied instead of copying it. */
const clip = () => { window.__clip = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => (window.__clip.push(t), Promise.resolve()) } }); };
const OLDEST = id(964), KINDS = (() => {
  const plain = txIn(id(961), H - 30, { version: 2, inputs: inputsOf([16, 16]) }), many = txIn(id(962), H - 40, { version: 2, unlock_time: H + 900, input_count: 139, inputs: inputsOf(Array(139).fill(16)), output_count: 16, outputs: outsOf(16) });
  // a ring of the time could be of any size
  const olden = txIn(OLDEST, 1_200_000, { version: 1, rct_type: 0, input_count: 2, inputs: inputsOf([20, 3]), output_count: 9, outputs: outsOf(9).map((o) => ({ ...o, view_tag: '' })) });
  return [
    ['an ordinary one', plain, range(2, ringOf), false],
    ["a miner's own with 750 outputs", { ...coinbaseIn(H - 7, 750), version: 2 }, null, false],
    ['one with 139 inputs', many, range(32, ringOf), true],
    ['one from before RingCT', olden, [[219_873, ...range(19, (i) => 1_000_000 + i * 10_000)], [1_009_826, 1_009_827, 1_199_988]], false],
  ].map(([name, raw, heights, cut]) => ({ name, raw, heights, known: { [`tx/${raw.txid}`]: raw, ...(heights && { [`decoys/${raw.txid}`]: decoysOf(raw.txid, heights, cut) }) } }));
})();
/** Opens the sheet of one by its address, and waits for its rings if it has any. */
const given1 = async ({ raw, heights, known }, o = {}) => {
  const w = world({ known: { ...known } }), p = await go(w, { qs: `?mm=1&tx=${raw.txid}`, reduce: true, init: () => {}, ...o });
  await p.page.waitForSelector(GIVEN);
  if (heights) await p.page.waitForFunction(() => /^\d+ ages/.test(document.querySelector('[data-mm-i="ages"]')?.textContent ?? ''));
  return { w, ...p };
};
const unfold = async (page) => { await page.click(`${GIVEN} > summary`); await page.waitForSelector(part('answer')); };
section('§13 · everything the node gave — each field as the answer has it, and nothing before it is opened', ...KINDS.map((kind) => async ({ same }) => {
  const { name, raw, heights } = kind, { w, ctx, page } = await given1(kind, { init: clip });
  const made = () => page.$eval(GIVEN, (e) => [e.open, [...e.children].map((c) => c.tagName)]), shut = [await made()], asked = [...w.asked];
  await unfold(page);
  // sixteen of each list, and a button for the rest. That goes with its press, and the first of the new ones has the focus
  const lists = [['input', 'inputs', raw.inputs.length], ['member', 'ring-1', raw.inputs[0]?.key_offsets.length ?? 0], ['output', 'outputs', raw.outputs.length]].filter(([, , n]) => n), steps = [];
  for (const [what, list, n] of lists) {
    const long = `${GIVEN} [data-mm-rest="${what}"]`, count = () => page.$eval(part(list), (e) => e.children.length), first = await count(), words = await page.$eval(long, (e) => e.textContent).catch(() => null);
    if (words) await page.$eval(long, (e) => { e.focus(); e.click(); });
    steps.push([what, first, words, await count(), words && await page.$eval(part(list), (e) => [...e.children].indexOf(document.activeElement)), Boolean(await page.$(long))]);
  }
  same(steps, lists.map(([what, , n]) => [what, Math.min(16, n), n > 16 ? `show the other ${n - 16} ${what}s` : null, n, n > 16 ? 16 : null, false]), `${name}: of each long list 16 stand there at first; the button shows the rest, and the first of those has the focus`);
  const got = await given(page), want = givenAs(raw, heights ?? [], raw.inputs.length > 32 ? 'of the first 32 inputs' : 'read from the node');
  same(unlike(got, want), [], `${name}: version, signature type, bytes, fee and unlock_time, every key image, ring and offset with the block and the age of its member, every one-time key and view tag, extra with its length, and the answer itself: each as the node gave it`);
  // each long value has a button of its own
  await page.evaluate(() => { document.querySelectorAll('[data-mm-given] [data-mm-copy]').forEach((e) => e.click()); });
  await page.waitForFunction((n) => window.__clip.length === n, want.inputs.length * 2 + want.outputs.length + 2).catch(() => {});
  same(await page.evaluate(() => window.__clip.map((t) => `${t.length} ${t.slice(0, 40)}`)), [...raw.inputs.flatMap((x) => [x.key_image, x.key_offsets.join()]), ...raw.outputs.map((x) => x.stealth_key), raw.extra_hex, want.answer].map((t) => `${t.length} ${t.slice(0, 40)}`), `${name}: each of the long values can be copied, whole`);
  await page.click(`${GIVEN} > summary`);
  await page.waitForFunction((s) => !document.querySelector(s).open, GIVEN);
  await pause(page);
  shut.push(await made());
  same([shut, w.asked], [[[false, ['SUMMARY']], [false, ['SUMMARY']]], asked], `${name}: it is closed at first and sends nothing, and closed, before and after, it has none of its content`);
  await unfold(page);
  // what its words say of a key image, a key and a member. The answer itself is the node's
  const said = await page.evaluate(() => { const s = document.querySelector('[data-mm-insp]').cloneNode(true), g = s.querySelector('[data-mm-given]'); g.querySelector('[data-mm-g="answer"]').remove(); return [g.textContent, s.textContent]; });
  const old = raw.rct_type === 0 && raw.version === 1, WRONG = /\b(sender|spender|recipient|receiver|payee|owner|address|decoys?|mixins?|real|true|actual|change)\b/i;
  same([WRONG.exec(said[0])?.[0] ?? null, old ? (/hidden|fog/i.exec(said[1])?.[0] ?? null) : null, /Their amounts are public, because it is from before RingCT\. This site's server does not give them\./.test(said[0])], [null, null, old], `${name}: no word in it makes a key image a sender, a key a recipient, or one member the real one${old ? ', and nothing in the whole sheet says that an amount is hidden: they are public, and this server does not give them' : ''}`);
  await ctx.close();
}), ...[[1440, 900], [390, 844]].map(([width, height]) => async ({ same }) => {
  // it is open while the read of the ages is under way
  const [ages, send] = promise(), kind = KINDS[3], w = world({ known: { ...kind.known }, wait: { [`decoys/${OLDEST}`]: ages } });
  const { ctx, page } = await go(w, { qs: `?mm=1&tx=${OLDEST}`, reduce: true, width, height, init: () => {} });
  await page.waitForSelector(GIVEN);
  await unfold(page);
  await pause(page);
  const stand = () => page.$eval('[data-mm-body]', (b) => [b.scrollHeight, ...[...b.querySelectorAll('[data-mm-given] :is(h4, li, tr, th, td, p, pre, button)')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top + b.scrollTop, r.width, r.height].map(Math.round).join(); })]);
  const cells = () => page.$$eval(`${part('ring-2')} tr`, (es) => es.map((e) => [...e.children].map((c) => c.textContent).join(' ')));
  const [was, before, why] = [await stand(), await cells(), await text(page, part('members'))];
  send();
  await told(page, part('members'), 'blocks and ages: read from the node');
  await pause(page);
  const now = await stand(), after = await cells(), bad = await wrong(page);
  same([why, before, after, was.length > 60, was.filter((x, i) => x !== now[i]), now.length - was.length], [
    'blocks and ages: asking the node', ['90,000,001 — —', '2,001 — —', '2,002 — —'],
    ['90,000,001 1,009,826 11.7 y'.replace('11.7 y', agoOf(oldAs(H - 1_009_826))), `2,001 1,009,827 ${agoOf(H - 1_009_827)}`, `2,002 1,199,988 ${agoOf(H - 1_199_988)}`], true, [], 0,
  ], `${width} px: while the ages are on their way an em-dash stands for each and it says why; they come into their places and move nothing`);
  same(bad, [], `${width} px: nothing in it is cut, under 12 px or fainter than 4.5:1, and nothing scrolls sideways`);
  // one of each kind, in a browser that refuses and in one that does not
  const FIVE = ['image-1', 'offsets-1', 'key-1', 'extra', 'answer'], told5 = [];
  for (const words of ['refused', 'copied']) {
    await page.evaluate((ok) => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => (ok ? Promise.resolve() : Promise.reject(new Error('no'))) } }), words === 'copied');
    await page.evaluate((names) => names.forEach((n) => document.querySelector(`[data-mm-given] [data-mm-copy="${n}"]`).click()), FIVE);
    for (const n of FIVE) await told(page, `${GIVEN} [data-mm-copied="${n}"]`, words);
    const off = await page.$$eval(`${GIVEN} [data-mm-copied]:not(:empty)`, (es) => es.filter((e) => { const g = document.createRange(); g.selectNodeContents(e); const [t, b] = [g, e.previousElementSibling].map((x) => x.getBoundingClientRect()); return t.left < b.left || t.right > b.right || t.top < b.top || t.bottom > b.bottom; }).map((e) => e.dataset.mmCopied));
    const then = await stand();
    told5.push([words, await page.$$eval(`${GIVEN} [data-mm-copied]:not(:empty)`, (es) => es.length), off, now.filter((x, i) => x !== then[i])]);
  }
  same(told5, ['refused', 'copied'].map((words) => [words, 5, [], []]), `${width} px: what is said of a copy, refused or done, stands on its button and moves nothing`);
  // the oldest member, in the picture and here. 3,480,250 blocks, of which 789,954 took a minute
  const first = await page.$eval(`${part('ring-1')} tr`, (e) => [...e.children].map((c) => c.textContent)), words = await text(page, '[data-mm-i="ages"]');
  same([first, words], [['90,000,000', '219,873', `${(3_085_273 / 262_800).toFixed(1)} y`], `23 ages, from ${agoOf(H - 1_199_988)} to ${(3_085_273 / 262_800).toFixed(1)} y, half of them under ${agoOf(oldAs(H - 1_080_000))}`], `${width} px: the member from block 219,873 is as old in the pictures' words as here, and its blocks before 1,009,827 count one minute`);
  await ctx.close();
}));

/* ══ §14 · locks ══════════════════════════════════════════════════════════ */
/** One that is tracked, as the lane has it: its words, what its rail counts, and whether that has the colour of one that is unlocked. */
const laneOf = (page, n) => page.$eval(`[data-mm-tracked="${n}"]`, (e) => [e.querySelector('[data-mm-k="state"]').textContent.trim(), e.querySelector('.mm-rn').textContent, getComputedStyle(e.querySelector('.mm-rk i')).backgroundColor === 'rgb(255, 217, 184)']);
/** The one that is open, as its sheet has it: its heading, its state, the line under its slots, its lock, the picture, and how many receipts it has. */
const sheetOf = async (page) => { const f = await facts(page); return [(await text(page, '[data-mm-heading]')).split(' tracked')[0], f.state ?? '', f.line, f.lock, await label(page, 'status'), (await page.$$('[data-mm-receipt]')).length]; };
/** What both must say of one in block `h`, by what is known of its lock: the lane's three and the sheet's six. */
const both = (h) => ({
  counts: (conf, need, min, lock) => [`in ${fI(h)} · ${conf} of ${need} · ~${min} min to go`, `${conf}/${need}`, false, 'Mined', `${conf} conf`, `${conf} of ${need} · mined in ${fI(h)} · ${need - conf} morespendable at ${need}`, lock ? `until block ${fI(lock)} · the first block that may spend it` : 'none', `Status: ${conf} of ${need} confirmations`, 0],
  dated: (conf) => [`in ${fI(h)} · ${conf} confirmation${conf > 1 ? 's' : ''} · locked for 30 d`, String(conf), false, 'Mined', `${conf} conf`, `${conf} · mined in ${fI(h)} · its lock is a datespendable at that date`, 'until 2027-02-14 08:00:00 UTC', 'Status: locked until a date', 0],
  free: [`unlocked · in ${fI(h)}`, 'unlocked', true, 'Unlocked', 'unlocked', `10 of 10 · spendable since #${fI(h + 9)}spendable at 10`, 'none', 'Status: unlocked, and complete', 1],
  // ten at the least: more than that is no more
  unsaid: (all, why) => { const conf = Math.min(10, all); return [`in ${fI(h)} · ${conf} of 10 · its lock ${why}`, `${conf}/10`, false, 'Mined', `${all} conf`, `${conf} of 10 · its lock ${why}10 at the least`, why, `Status: ${conf} of 10 confirmations, its lock ${why}`, 0]; },
});
const LOCK_TO = H + 61, FAILS = 'could not be read';
section('§14 · locks — out of what a block weighs, and the same in the lane and in the sheet', ...[
  ['one with a height, one with a date and two without', [[0, LOCK_TO], [1, T0 + 2_592_000]], (b, n) => (n < 10 ? [b.counts(1, 60, 118, LOCK_TO), b.dated(1), b.counts(1, 10, 18)] : [b.counts(11, 60, 98, LOCK_TO), b.dated(11), b.free])],
  ['a block of which the server could not read every lock', null, (b, n) => Array(3).fill(b.unsaid(n, FAILS))],
  ['a block whose weights could not be read', 503, (b, n) => Array(3).fill(b.unsaid(n, FAILS))],
].map(([words, locks, want]) => async ({ same }) => {
  // three are tracked and a fourth is only open. All leave the pool, are mined in one block, and are followed past ten confirmations
  const IN = H + 1, READ = `block/${IN}/weights`, [held, send] = promise(), b = both(IN), without = (...gone) => QROWS.filter((r) => !gone.includes(r.n));
  // the recorded blocks took two minutes each. So the time to go is the same while the page has no record, as in the second after its clock has moved so far
  const w = world({ sp: 120, mined: { [IN]: [1, 2, 3, 4].map(id), ...Object.fromEntries(range(10, (i) => [IN + 1 + i, [id(900 + i)]])) }, wait: { [READ]: held }, known: { [READ]: locks === 503 ? 503 : alike(IN, 4, locks) } });
  const { ctx, page, log } = await go(w, { reduce: true, init: () => {} });
  log.lookups = true;
  for (const n of [1, 2, 3]) await press(page, `${row(n)} [data-mm-act]`);
  // one more list that has them, now that the block list is there: of one that nobody saw since then the page would ask at once
  await answers(page, w, 1);
  /** What both say of the three, once the lane says that. */
  const look = async (want) => {
    const out = [];
    for (const [i, [lane]] of want.entries()) {
      await laneSays(page, i + 1, lane);
      await press(page, `[data-mm-tracked="${i + 1}"] [data-mm-lane-open]`);
      await page.waitForFunction((x) => document.querySelector('[data-mm-i="id"]')?.textContent === x, id(i + 1));
      await pause(page);
      out.push([...await laneOf(page, i + 1), ...await sheetOf(page)]);
    }
    return out;
  };
  w.rows = without(1, 2, 3);
  const LEFT = Array(3).fill(['left the pool · waiting for the block', '—/10', false, 'Left the pool · waiting for the block', '', '— of 10 · left the pool · waiting for the blockspendable at 10', 'not read', 'Status: nobody here knows how many confirmations it has', 0]);
  same(await look(LEFT), LEFT, `${words}: before anybody has found their block, an em-dash stands for the confirmations in both, and not a 0`);
  await press(page, row(4));
  await at(page, SP); Object.assign(w, { rows: without(1, 2, 3, 4), head: IN });
  await page.waitForFunction(() => /being read now/.test(document.querySelector('[data-mm-i="line"]')?.textContent)).catch(() => {});
  const guest = [await sheetOf(page)], ASKS = Array(3).fill(b.unsaid(1, 'is being read now')), asks = await look(ASKS);
  await press(page, slab(IN)); await page.waitForSelector('[data-mm-i-tx]'); await page.$$eval('[data-mm-i-tx]', (es) => es[3].click());
  await page.waitForFunction((x) => document.querySelector('[data-mm-i="id"]')?.textContent === x, id(4));
  send();
  await page.waitForFunction(() => !/being read now/.test(document.querySelector('[data-mm-i="line"]')?.textContent)).catch(() => {});
  guest.push(await sheetOf(page));
  const one = await look(want(b, 1));
  await at(page, 11 * SP); w.head = H + 11;
  const past = await look(want(b, 11));
  same(unlike({ asks, guest }, { asks: ASKS, guest: [ASKS[0].slice(3), want(b, 1)[2].slice(3)] }), [], `${words}: while that is read both say so, of a tracked one and of one that is only open`);
  same(unlike({ one, past }, { one: want(b, 1), past: want(b, 11) }), [], `${words}: ${locks === 503 || !locks ? 'both say of all three that their lock could not be read, and ten confirmations do not make them unlocked' : 'both count to the lock, name the date, or call it unlocked, each where it is right'}, after one confirmation and after eleven`);
  same([w.asked.filter((x) => !/^block\/\d+$/.test(x)), log.reqs.filter((u) => /[0-9a-f]{64}/.test(new URL(u).pathname))], [[READ], []], `${words}: that took one read of what their block weighs, for all four, and no id is in any request`);
  await ctx.close();
}), async ({ same }) => {
  // out of the list of a block five deep, and of one eleven deep: one that has a lock and one that has none
  const SOON = blockWith(H - 4, listOf(12), { locks: [[2, H + 50]] }), DEEP = blockWith(H - 10, listOf(12), { from: 2_000, locks: [[3, H + 120]] }), [s, d] = [SOON, DEEP].map((x) => both(x.h));
  const w = worldOf([SOON, DEEP]), { ctx, page } = await go(w, { reduce: true, init: () => {} }), got = [], WANT = [s.counts(5, 54, 100, H + 50), s.counts(5, 10, 10), d.counts(11, 130, 244, H + 120), d.free];
  for (const [i, [x, n]] of [[SOON, 2], [SOON, 1], [DEEP, 3], [DEEP, 2]].entries()) {
    await pick(page, x.h, n);
    await page.waitForFunction((x) => document.querySelector('[data-mm-i="id"]')?.textContent === x, x.ids[n]);
    await page.waitForFunction((l) => document.querySelector('[data-mm-i="line"]')?.textContent.replace(/\s+/g, ' ').trim() === l, WANT[i][5], { timeout: 4000 }).catch(() => {});
    const sheet = await sheetOf(page);
    await press(page, '[data-mm-i-track]');
    await laneSays(page, i + 1, WANT[i][0]);
    got.push([...await laneOf(page, i + 1), ...sheet]);
  }
  same([got, w.asked], [WANT, [SOON, DEEP].flatMap((x) => [`block/${x.h}`, `block/${x.h}/weights`])], 'one that is opened out of a block of before has its lock from the same weights: its sheet says so before anybody tracks it, the lane says the same then, and it is named to nobody');
  await ctx.close();
});

await runAll(2);

/* ══ §15 · hygiene ════════════════════════════════════════════════════════ */
R.group('§15 · hygiene over every load');
{
  const urls = LOGS.flatMap((l) => l.reqs).filter((u) => !u.startsWith('data:') && !u.startsWith('blob:')).map((u) => new URL(u)), foreign = urls.filter((u) => u.origin !== ORIGIN);
  R.ok(LOGS.length >= 20 && foreign.length === 0, `no request to another host across ${LOGS.length} loads`, [...new Set(foreign.map(String))].slice(0, 3).join(' '));
  const paths = [...new Set(urls.filter((u) => u.pathname.startsWith('/api/')).map((u) => (u.pathname + u.search).replace(/\?path=simple.*$/, '').replace(/[0-9a-f]{64}$/, '<id>').replace(/\/\d+(?=\/weights$|$)/, '/<height>')))].sort();
  const want = ['/api/coingecko', '/api/feeds?src=blockattr', '/api/feeds?src=blockfees', '/api/feeds?src=blockrecord', '/api/feeds?src=chainrecord', '/api/feeds?src=poolrecord&res=1m', '/api/xmr/block/<height>', '/api/xmr/block/<height>/weights', '/api/xmr/blocks?limit=100', '/api/xmr/decoys/<id>', '/api/xmr/fees', '/api/xmr/mempool', '/api/xmr/mempool/queue', '/api/xmr/network', '/api/xmr/tip', '/api/xmr/tx/<id>'];
  R.ok(say(paths) === say(want), 'and to this one: what the page always reads, a block and what it weighs, a transaction and the ages in its rings, and nothing else', paths.filter((p) => !want.includes(p)).join(' ') || `without ${want.filter((p) => !paths.includes(p))}`);
  // a lookup that the fixture answers with 404 or 5xx is an entry of the browser's own; nothing else may be there
  const errs = LOGS.flatMap((l) => [...l.errors.map((e) => `pageerror ${e}`), ...l.console.filter((c) => c.type === 'error' && !(l.lookups && /^Failed to load resource: the server responded with a status of (404|500|503) /.test(c.text))).map((c) => `${c.text} ${c.url}`)]);
  R.ok(errs.length === 0, `no console error and no page error (${errs.length}) but the browser's own line for a lookup that failed`, [...new Set(errs)].slice(0, 3).join(' | '));
}

await browser.close();
process.exit(R.finish());
