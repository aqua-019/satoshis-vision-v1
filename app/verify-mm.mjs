/* verify-mm.mjs — browser gate for the MoneroMempool page behind `?mm=1`
   (MM-1, XMRIRISH-20261221-24, item 16).
   Run against a served build:  node scripts/serve-dist.mjs & npm run wait-preview && node verify-mm.mjs

   Sections:
     §1  the door — no key is Classic and never fetches the new chunk; only `?mm=1`
         opens the page, at both of its paths; nothing links to the key
     §2  the eight strip figures equal the fixture
     §3  the thirteen slabs equal the fixture, each mined one with who mined it and
         how that is known; each slab is one button, and the ribbon one Tab stop
     §4  the eight forecast cells equal the fixture
     §5  the MEAN|MEDIAN switch changes the rate the slabs print, and nothing else
     §6  an arrival runs ONE stroke, transforms only, and ends in the right order;
         the session audit is read once and wins over the recorded one
     §7  reduced motion: nothing is ever transformed, and the ribbon still moves
     §8  item 6 — unlisted, failed, stale with its age, expired
     §9  cost per tab — what the page adds to Classic's requests, its cadence,
         and nothing at all while the tab is hidden
     §10 no text under 12 px and no sideways overflow, at 390 and 1440
     §11 hygiene — no other host, no console error, no hydration warning (runs last)
   and, for the projected block (MM-2, XMRIRISH-20261221-31):
     §12 no left rail in anything React renders for `?mm=1`; one row or two
     §13 the cell at rest equals this gate's arithmetic, on the canvas as well
     §14 a pool past the limit, and a block 1 past the median
     §15 an arrival: exactly the mined ids the field knew fly
     §16 every state, in its own words
     §17 animation frames: none once settled, hidden, off screen or reduced
     §18 labels: 12 px, 4.5:1, in the vessel, off one another — 3 widths × 3 faces
   What a slab, a cell or a grain opens is `verify-mm-insp`'s (MM-4, XMRIRISH-20261222-36).

   Every /api/* answer is a fixture: serve-dist answers 501, and the figures
   this gate asserts are the fixture's, derived below from the same numbers it
   serves. `Date.now` is pinned with Playwright's clock so every age the page
   prints is a known number; timers keep running.

   WHAT THIS GATE CANNOT SEE: the first paint of the STATIC document. The server
   sends Classic's prerendered page for this address too, rail and all, and the
   bundle clears it before React renders; §12 starts at that moment. Also whether the composition looks right (that was done
   by rendering and looking); the live node's answers (the model gate,
   verify-mm-model, walks the wire shapes); and the one-second page clock
   while the tab is hidden — §9 proves no READ runs then, and the clock's own
   stop-on-hide is the same `onPageActiveChange` call the readers use. */

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PHONE } from './verify-lib.mjs';
import {
  ORIGIN, H, SP, T0, id, hex, txsOf, wOf, MISSING, MINED_IDS, QROWS, feeRowOf, txIn, weightsOf, world, fI, fKB, fAge, fClk, R, boot, LOGS, open,
  ready, readStrip, readRibbon, readForecast, chunkReqs, MM_TEXT, sect, FACES, readField, pickFace, cellReady, says,
  settled, ALL, GO, LEFT, HEAVY, expectField, pixels, lit, warm, RGB, across, hatched, some, pale, rec, tape, sortOut,
  ranFor, painted, rowsOf, tick, land, strokeOver, slabAt, grainsOf, flight, said, inTime, count, counted, frames,
  setHidden, labelCheck, shut, again, WHO, browser, calm, same, pause,
} from './verify-mm-page.mjs';

await boot('verify-mm');

const B1 = QROWS.filter((t) => t.block === 1);
const B1W = B1.reduce((s, t) => s + t.w, 0);
const B1F = B1.reduce((s, t) => s + t.rate * t.w, 0);
const PENDING_W = QROWS.reduce((s, t) => s + t.w, 0);
const RATES = QROWS.map((t) => t.rate).sort((x, y) => x - y);
const MED = RATES[Math.floor(RATES.length / 2)];

const EXPECT_STRIP = [
  ['height', 'node', fI(H), 'tip · 41 s ago'],
  ['mempool', 'node', String(QROWS.length), `${fKB(PENDING_W)} KB · old 5 m`],
  ['fee', 'node', fI(MED), `${(MED * 3000 / 1e12).toFixed(6)} XMR / 3,000 wt`],
  ['next', 'model', '0:41', `of a ${fClk(SP)} mean`],
  ['hashrate', 'derived', (7.7e11 / 120 / 1e9).toFixed(2), '= difficulty ÷ 120 s'],
  ['weight', 'network', '300.0', 'median · max 600.0 KB'],
  ['fill', 'model', String(Math.round(PENDING_W / 300_000 * 100)), 'of the 300.0 KB median'],
  ['peers', 'network', '—', 'restricted RPC'],
];
const expectMined = (i, agg = 'median') => {
  const h = H - i;
  const f = h === MISSING ? null : feeRowOf(h);
  return {
    key: String(h), height: fI(h), size: `${fKB(wOf(h))}KB`, txs: `${txsOf(h)} tx`,
    fees: f ? `${(f[2] / 1e12).toFixed(4)} XMR` : '—',
    rate: !f ? '—' : agg === 'median' ? `${fI(f[13])} med` : `${fI(Math.floor(f[2] / f[3]))} mean`,
    age: `${fAge(41 + i * SP)} ago`, conf: `${i + 1} conf${i + 1 >= 10 ? ' · unlocked' : ''}`, delta: fClk(SP),
    how: WHO[i][0], mark: WHO[i][1], who: WHO[i][2],
    audit: h === H - 1 ? 'recorded' : null, up: h === H - 1 ? '4' : undefined, down: h === H - 1 ? '2' : undefined,
    band: h === MISSING ? 'none' : `${1},${1},${1},${txsOf(h) - 3}/${txsOf(h)}`,
  };
};

/* ══ §1 · the door ════════════════════════════════════════════════════════ */
R.group('§1 · the door — `?mm=1` and only that value');
await sect(async () => {
  const { ctx, page, log } = await open(world(), { qs: '', mm: false });
  await page.waitForSelector('.mem-view[data-mem-view="classic"]', { timeout: 15_000 });
  await page.waitForTimeout(800);
  const boot = await page.evaluate(() => window.__XMR_BOOT__);
  R.ok(await page.$('[data-mm-root]') === null && chunkReqs(log).length === 0,
    'no key: Classic renders and the new chunk is never requested', chunkReqs(log).join(' '));
  R.ok(boot?.mode === 'hydrate' && boot.recoverable.length === 0, `no key: Classic still hydrates its prerendered markup (mode ${boot?.mode}, ${boot?.recoverable?.length} recoverable)`);
  await ctx.close();
});
for (const qs of ['?mm=0', '?mm=true', '?mm=', '?mm=1x', '?MM=1']) await sect(async () => {
  const { ctx, page, log } = await open(world(), { qs, mm: false });
  await page.waitForSelector('.mem-view[data-mem-view="classic"]', { timeout: 15_000 });
  await page.waitForTimeout(500);
  R.ok(await page.$('[data-mm-root]') === null && chunkReqs(log).length === 0, `${qs}: Classic, and no request for the new chunk`);
  await ctx.close();
});
await sect(async () => {
  const w = world();
  const { ctx, page, log } = await open(w);
  await ready(page);
  const boot = await page.evaluate(() => window.__XMR_BOOT__);
  const ch = chunkReqs(log);
  R.ok(ch.filter((u) => /\.js/.test(u)).length === 1 && ch.filter((u) => /\.css/.test(u)).length === 1,
    `?mm=1: the page comes from its own chunk and stylesheet (${ch.map((u) => u.split('/').pop()).join(', ')})`);
  R.ok(boot?.mode === 'render' && boot.recoverable.length === 0, `?mm=1: booted with createRoot, nothing to mismatch (mode ${boot?.mode}, ${boot?.recoverable?.length} recoverable)`);
  R.ok(await page.$('.mem-view') === null && await page.$('.mp-shell') === null, '?mm=1: no Classic markup is left on the page');
  const h1 = await page.$$eval('h1', (els) => els.map((e) => ({ t: e.textContent.trim(), sr: e.classList.contains('sr-only') })));
  R.ok(h1.length === 1 && h1[0].t === 'MoneroMempool' && h1[0].sr, `the one <h1> is sr-only and reads "MoneroMempool" (${JSON.stringify(h1)})`);
  const palette = await page.evaluate(() => getComputedStyle(document.querySelector('.mm')).getPropertyValue('--t1').trim());
  R.ok(palette !== '', `the palette is variables on the root (--t1 ${palette})`);
  await ctx.close();
});
const TX = hex('a'), NAMED = [['', ''], ['', `block=${H - 3}`], ['', `tx=${TX}`], [`/tx/${TX}`, '']];
/** What stands at `path` and with the page's own `keys`, with `mm=1` or without. */
const stands = async (path, keys, mm) => {
  const w = world({ over: { [H - 3]: { nonce: 7, major_version: 16, minor_version: 16 } }, known: { [`tx/${TX}`]: txIn(TX, H - 3), [`block/${H - 3}/weights`]: weightsOf(H - 3, MINED_IDS.map(() => [2_000, 20_000])) } }), qs = [mm && 'mm=1', keys].filter(Boolean).join('&');
  const { ctx, page, log } = await open(w, { path: `/live/mempool${path}`, qs: qs && `?${qs}`, mm });
  await page.waitForSelector(mm ? (keys || path ? '[data-mm-heading]' : '[data-mm-root]') : path ? 'h1:has-text("Transaction")' : '.mem-view[data-mem-view="classic"]', { state: 'attached', timeout: 15_000 }).catch(() => {});
  await pause(page, 300);
  const got = await page.evaluate(() => ({ at: location.pathname + location.search, v7: document.querySelectorAll('[data-mm-root]').length, classic: document.querySelectorAll('.mem-view, .mp-shell').length, rail: document.querySelectorAll('.rail').length, h1: [...document.querySelectorAll('h1')].map((e) => e.textContent.trim()).join(' and ') }));
  await ctx.close();
  return { ...got, chunk: chunkReqs(log).length, asked: w.asked };
};
await sect(async () => {
  const [bare, block, tx, path] = await Promise.all(NAMED.map(([path, keys]) => stands(path, keys, true)));
  const both = await stands('', `block=${H - 3}&tx=${TX}`, true);
  const [a, b] = [`tx/${TX}`, `decoys/${TX}`];
  same([bare, block, tx, path, both].map((x) => [x.v7, x.classic, x.rail, x.chunk, x.h1]), Array(5).fill([1, 0, 0, 2, 'MoneroMempool']), 'with the key the page stands at each of its addresses, without the rail, and nothing of Classic or of the old transaction page: at `/live/mempool`, with `?block=`, with `?tx=`, with both, and at `/live/mempool/tx/<id>`');
  same([both.asked, both.at], [[a, b], `/live/mempool?mm=1&block=${H - 3}&tx=${TX}`], 'with `?block=` and `?tx=` it opens the transaction, which is asked for once and then once for its rings, and the address is left as it came');
});
await sect(async () => {
  const [bare, block, tx, path] = await Promise.all(NAMED.map(([path, keys]) => stands(path, keys, false)));
  same([bare, block, tx].map((x) => [x.v7, x.classic > 0, x.rail, x.chunk]), Array(3).fill([0, true, 1, 0]), 'without the key `/live/mempool`, `?block=` and `?tx=` are Classic with its rail, and none asks for the new chunk');
  same([path.v7, path.classic, path.rail, path.chunk, path.h1.startsWith('Transaction ')], [0, 0, 0, 0, true], 'and `/live/mempool/tx/<id>` is the old transaction page, which does not either');
});
await sect(async () => {
  // Nothing links to the key: the source outside the door and the page, and every built document.
  const SRC = new URL('./src/', import.meta.url).pathname;
  const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
  const KEY_RX = /[?&]mm=|get\(\s*["']mm["']\s*\)|["']mm["']\s*[,:]/;
  const hits = walk(SRC).filter((p) => /\.(ts|tsx|mjs|js|json|html|css)$/.test(p))
    .filter((p) => !p.includes('/moneromempool/'))
    .filter((p) => KEY_RX.test(readFileSync(p, 'utf8')));
  const DOOR = readFileSync(join(SRC, 'routes/shell.ts'), 'utf8');
  R.ok(hits.map((p) => p.slice(SRC.length)).join() === 'routes/shell.ts' && DOOR.split('\n').filter((l) => KEY_RX.test(l)).length === 1 && /export const isV7 = [^;]*\.get\("mm"\) === "1" &&/.test(DOOR),
    'exactly one file names the key in src/, and on one line: the door, which the layout asks too before it drops the rail (no nav, no ⌘K entry, no route)', hits.join(' '));
  const DIST = new URL('./dist/', import.meta.url).pathname;
  const docs = existsSync(DIST) ? walk(DIST).filter((p) => /\.(html|xml|txt)$/.test(p)) : [];
  const linked = docs.filter((p) => /mm=1|[?&]mm=/.test(readFileSync(p, 'utf8')));
  const routes = readFileSync(new URL('./scripts/routes.mjs', import.meta.url), 'utf8');
  R.ok(docs.length > 20 && linked.length === 0 && !/mm=/.test(routes),
    `no prerendered page, no-JS list, sitemap or route table names the key (${docs.length} documents read)`, linked.join(' '));
});

/* ══ §2-§5 · the page at rest ═════════════════════════════════════════════ */
const w0 = world();
const S = await open(w0);
await ready(S.page);
await S.page.waitForTimeout(1200);

R.group('§2 · the strip — eight figures, mockup order, each with its source');
await sect(async () => {
  const st = await readStrip(S.page);
  R.ok(st.length === 8 && st.map((c) => c.key).join() === EXPECT_STRIP.map((e) => e[0]).join(), `eight figures in order: ${st.map((c) => c.key).join(' ')}`);
  for (const [key, src, value, sub] of EXPECT_STRIP) {
    const c = st.find((x) => x.key === key);
    R.ok(c && c.src === src && c.chip === src && c.value === value && c.sub === sub && c.note === null,
      `${key} · ${src}: "${c?.value}" / "${c?.sub}"`, `want "${value}" / "${sub}" · ${src}; got ${JSON.stringify(c)}`);
  }
});

R.group('§3 · the ribbon — 13 slabs equal the fixture');
await sect(async () => {
  const rb = await readRibbon(S.page);
  const keys = rb.map((x) => x.key);
  const wantKeys = [String(H + 2), String(H + 1), 'now', ...Array.from({ length: 9 }, (_, i) => String(H - i)), 'unlock', String(H - 9), String(H - 10)];
  R.ok(keys.join() === wantKeys.join(), `order: queued, projected, now, 11 mined, the unlock line before conf 10 (${keys.length} items)`, keys.join(','));
  R.ok(rb.filter((x) => x.kind !== 'divider').length === 13, `13 slabs (${rb.filter((x) => x.kind !== 'divider').length})`);
  const q = rb.find((x) => x.kind === 'queued');
  R.ok(q.height === fI(H + 2) && q.size === '160.0KB' && q.txs === '6 tx waiting' && q.words === 'past the lip' && q.sub === 'overflow' && q.dots === '6',
    `queued: ${q.height} · ${q.size} · ${q.txs} · ${q.words} · ${q.sub} · ${q.dots} dots`);
  const p = rb.find((x) => x.kind === 'projected');
  R.ok(p.height === fI(H + 1) && p.size === `${fKB(B1W)}KB` && p.fees === `${(B1F / 1e12).toFixed(4)} XMR` && p.rate === `${fI(800_000)} med`
    && p.txs === '6 tx' && p.eta === `~${fClk(SP)} mean` && p.dots === '6',
    `projected: ${p.height} · ${p.size} · ${p.fees} · ${p.rate} · ${p.txs} · ${p.eta}`);
  const asm = p.describedby ? await S.page.evaluate((i) => document.getElementById(i)?.textContent ?? '', p.describedby) : '';
  R.ok(/projected · model/.test(p.label + (await S.page.$eval('[data-kind="projected"] .mm-h', (e) => e.textContent))) && /every listed transaction is relayed/.test(p.title ?? '')
    && /no miner pays the penalty/.test(asm),
    'the projected slab says it is a model, and its assumptions are in its title and its described-by disclosure');
  for (let i = 0; i < 11; i++) {
    const want = expectMined(i);
    const got = rb.find((x) => x.key === want.key);
    const bad = Object.entries(want).filter(([k, v]) => (got?.[k] ?? undefined) !== v && !(v === null && got?.[k] == null));
    R.ok(got && bad.length === 0, `mined ${want.height}: ${got?.size} · ${got?.fees} · ${got?.rate} · ${got?.txs} · ${got?.age} · ${got?.conf} · Δ ${got?.delta} · ${got?.who} (${got?.how})${got?.audit ? ` · ▲${got.up} ▼${got.down} (${got.audit})` : ''}`,
      bad.map(([k, v]) => `${k}: want ${JSON.stringify(v)} got ${JSON.stringify(got?.[k])}`).join('; '));
  }
  const un = rb.find((x) => x.key === 'unlock');
  R.ok(un.caption === 'unlock · 10 conf' && rb.find((x) => x.key === 'now').caption === 'now', 'dividers: "now" and "unlock · 10 conf"');
  const ctl = await S.page.$$eval('.mm-rib .mm-it', (els) => els.map((e) => {
    const own = [...e.querySelectorAll('a,button,[tabindex]')];
    return { kind: e.dataset.kind, role: e.getAttribute('role'), own: own.map((b) => `${b.tagName}:${getComputedStyle(b).cursor}`).join(), tab: own[0]?.tabIndex ?? null, label: own[0]?.getAttribute('aria-label') ?? '' };
  }));
  const amiss = ctl.filter((c) => c.role !== 'listitem' || (c.kind === 'divider' ? c.own !== '' : c.own !== 'BUTTON:pointer' || c.label.length < 7));
  R.ok(amiss.length === 0 && ctl.filter((c) => c.tab === 0).length === 1, 'each slab is one button with a label of its own, the two dividers hold none, and one Tab stop is all the ribbon takes', JSON.stringify(amiss.slice(0, 2)));
  const rib = await S.page.$eval('.mm-rib', (e) => ({ tab: e.tabIndex, scrolls: e.scrollWidth > e.clientWidth, name: e.getAttribute('aria-label'), x: e.scrollLeft }));
  /** The slab that has the focus, and whether all of it is to be seen in the ribbon. */
  const onSlab = () => S.page.evaluate(() => { const it = document.activeElement.closest('.mm-it'), a = it?.getBoundingClientRect(), b = document.querySelector('.mm-rib').getBoundingClientRect(); return it && `${it.dataset.key}:${a.left >= b.left - 1 && a.right <= b.right + 1}`; });
  await S.page.focus('.mm-rib button[tabindex="0"]');
  const walk = [await onSlab()];
  for (const k of ['ArrowRight', 'ArrowRight', 'End', 'ArrowLeft', 'ArrowLeft', 'Home']) { await S.page.keyboard.press(k); await S.page.waitForTimeout(60); walk.push(await onSlab()); }
  R.ok(rib.tab === -1 && rib.scrolls && !!rib.name && walk.join() === [H + 2, H + 1, H, H - 10, H - 9, H - 8, H + 2].map((h) => `${h}:true`).join(), 'the arrow keys, Home and End go from slab to slab, past the dividers, and bring each into view: the oldest blocks are reachable without a pointer', walk.join(' '));
  await S.page.$eval('.mm-rib', (e) => { document.activeElement.blur(); e.scrollLeft = 0; });
  R.ok(rb.find((x) => x.key === String(H)).label.includes('by fee tier 1 fastest') && await S.page.$eval(`[data-key="${MISSING}"] .mm-slab`, (e) => e.dataset.heat) === 'none' && await S.page.$eval(`[data-key="${H}"] .mm-slab`, (e) => e.dataset.heat) === 'ok',
    'the band is in the label in words, and a slab with no fee row carries no heat');
  const chips = await S.page.$$eval('.mm-srcs .mm-pv', (els) => els.map((e) => e.textContent.trim()));
  R.ok(chips.join() === 'node,network,model,recorded,session', `the cell header names every source as a chip (${chips.join(' ')})`);
  const bases = await S.page.$eval('[data-mm-bases]', (e) => e.textContent);
  R.ok(/fee ÷ weight \(pcn\/wt\)/.test(bases) && /fee ÷ blob bytes \(pcn\/B\)/.test(bases), 'the cell says once, in words, which rate base each side uses');
  const text = await MM_TEXT(S.page);
  R.ok(!/P2Pool|solo/i.test(text) && !/P2Pool|solo/i.test(JSON.stringify(rb)), 'no pool name from /api/xmr/blocks reaches the page');
  R.ok(!/payout/i.test(await S.page.$eval('.mm-rib', (e) => e.innerText)), 'and no slab says how many payouts its block has');
});

R.group('§4 · the forecast — eight cells equal the fixture');
await sect(async () => {
  const fc = await readForecast(S.page);
  const want = [['650,000', '255 KB'], ['170,000', '120 KB'], ...Array.from({ length: 6 }, () => ['—', 'empty'])];
  R.ok(fc.length === 8 && fc.map((c) => c.n).join() === '1,2,3,4,5,6,7,8', `eight cells +1..+8 (${fc.length})`);
  R.ok(fc.every((c, i) => c.floor === want[i][0] && c.weight === want[i][1]), `cells: ${fc.map((c) => `+${c.n} ${c.floor}/${c.weight}`).join(' · ')}`);
});

R.group('§5 · MEAN | MEDIAN — session state that changes the rate the slabs print');
await sect(async () => {
  const reqBefore = S.log.reqs.length;
  await S.page.click('[data-mm-agg="mean"]');
  await S.page.waitForTimeout(150);
  const rb = await readRibbon(S.page);
  const pressed = await S.page.$$eval('[data-mm-agg]', (els) => els.map((e) => `${e.dataset.mmAgg}:${e.getAttribute('aria-pressed')}`).join());
  const p = rb.find((x) => x.kind === 'projected');
  const m0 = rb.find((x) => x.key === String(H));
  R.ok(pressed === 'mean:true,median:false' && p.rate === `${fI(Math.floor(B1F / B1W))} mean` && m0.rate === expectMined(0, 'mean').rate && rb.find((x) => x.key === String(MISSING)).rate === '—',
    `MEAN: projected ${p.rate} (fees ÷ weight), mined ${m0.rate} (fees ÷ bytes), a missing row stays "—"`);
  const st = await readStrip(S.page);
  R.ok(st.every((c, i) => c.value === EXPECT_STRIP[i][2]), 'the switch leaves the strip alone');
  await S.page.click('[data-mm-agg="median"]');
  await S.page.waitForTimeout(150);
  R.ok((await readRibbon(S.page)).find((x) => x.kind === 'projected').rate === `${fI(800_000)} med`, 'MEDIAN restores the median rates');
  R.ok(new URL(S.page.url()).search === '?mm=1' && S.log.reqs.slice(reqBefore).every((u) => u.includes('/api/')), 'the switch is session state: no URL change, no extra request kind');
});
await S.ctx.close();

/* ══ §6 · arrival ═════════════════════════════════════════════════════════ */
R.group('§6 · an arrival — one stroke, transforms only, the right order; the session audit');
await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page);
  await page.waitForTimeout(1500);   // several queue answers taken while H is newest: projections for H+1
  await page.evaluate(() => {
    window.__mmSeen = { sh: 0, anim: [] };
    const rb = document.querySelector('.mm-rib');
    new MutationObserver(() => {
      const on = rb.querySelectorAll('.mm-sh');
      if (on.length) {
        window.__mmSeen.sh = Math.max(window.__mmSeen.sh, on.length);
        for (const a of document.getAnimations()) {
          if (!a.effect?.target?.closest?.('.mm')) continue;   // the site shell animates; the claim is about this page
          const k = a.effect?.getKeyframes?.() ?? [];
          window.__mmSeen.anim.push({ name: a.animationName, dur: a.effect.getTiming().duration,
            props: [...new Set(k.flatMap((f) => Object.keys(f)))].filter((p) => !['offset', 'easing', 'composite', 'computedOffset'].includes(p)).join('|') });
        }
      }
    }).observe(rb, { subtree: true, attributes: true, attributeFilter: ['class'] });
  });
  await page.clock.setFixedTime((T0 + SP) * 1000);
  w.head = H + 1;
  await page.waitForFunction(() => document.querySelector('.mm-rib')?.dataset.strokes === '1', null, { timeout: 8000 });
  const t1 = Date.now();
  const mid = await page.evaluate(() => [...document.querySelectorAll('.mm-rib .mm-sh')].map((e) => new DOMMatrixReadOnly(getComputedStyle(e).transform === 'none' ? undefined : getComputedStyle(e).transform).m41));
  const seen = await page.evaluate(() => window.__mmSeen);
  const anims = [...new Map(seen.anim.map((a) => [JSON.stringify(a), a])).values()];
  R.ok(seen.sh > 10 && mid.some((x) => Math.abs(x) > 1), `the stroke moves every slab (${seen.sh} items) by a translation`);
  R.ok(anims.length > 0 && anims.every((a) => a.name === 'mm-settle' && a.dur === 1950 && a.props === 'transform'), `the only animation is mm-settle, 1,950 ms, transform only (${JSON.stringify(anims)})`);
  await page.waitForFunction(() => !document.querySelector('.mm-rib .mm-sh'), null, { timeout: 4000 });
  const took = Date.now() - t1;
  const after = await page.$$eval('.mm-rib > .mm-it', (els) => els.map((e) => ({ k: e.dataset.key, x: e.offsetLeft, tf: getComputedStyle(e).transform, dx: e.style.getPropertyValue('--dx') })));
  const wantKeys = [String(H + 3), String(H + 2), 'now', ...Array.from({ length: 9 }, (_, i) => String(H + 1 - i)), 'unlock', String(H - 8), String(H - 9)];
  R.ok(after.map((a) => a.k).join() === wantKeys.join() && after.every((a, i) => a.tf === 'none' && a.dx === '' && (i === 0 || a.x > after[i - 1].x)),
    `it ends in order with nothing left transformed (${took} ms after it was seen)`, after.map((a) => a.k).join(','));
  await page.waitForFunction((h) => document.querySelector(`.mm-rib [data-key="${h}"] [data-mm-audit="session"]`), H + 1, { timeout: 8000 });
  const s = (await readRibbon(page)).find((x) => x.key === String(H + 1));
  R.ok(s.audit === 'session' && s.up === '2' && s.down === '3' && /this session/.test(s.title) && /projected 6 · matched 3 · left out 3 · pulled 1 · unseen 1 · projection \d+ (s|m) old/.test(s.title),
    `the session audit wins over the recorded one for block ${fI(H + 1)}: ▲${s.up} ▼${s.down}`, s.title);
  const r1 = (await readRibbon(page)).find((x) => x.key === String(H - 1));
  R.ok(r1.audit === 'recorded' && r1.up === '4' && r1.down === '2' && /recorded/.test(r1.title) && /projected 12 · matched 10 · left out 2 · pulled 1 · unseen 3 · projection 40 s old/.test(r1.title),
    `a recorded audit shows where the session has none: ▲${r1.up} ▼${r1.down}`, r1.title);
  R.ok(w.blockReads.length === 1 && w.blockReads[0] === H + 1, `one block read for the arrival (${w.blockReads.join(',')})`);
  // two blocks at once: one stroke, and the list of each is read (MM-4, XMRIRISH-20261222-36, G)
  await page.clock.setFixedTime((T0 + 3 * SP) * 1000);
  w.head = H + 3;
  await page.waitForFunction(() => document.querySelector('.mm-rib')?.dataset.strokes === '2', null, { timeout: 8000 });
  await page.waitForTimeout(2400);
  const k2 = await page.$$eval('.mm-rib > .mm-it', (els) => els.map((e) => e.dataset.key));
  R.ok(k2[0] === String(H + 5) && k2[3] === String(H + 3) && k2[4] === String(H + 2) && await page.$eval('.mm-rib', (e) => e.dataset.strokes) === '2' && w.blockReads.join() === [H + 1, H + 2, H + 3].join(),
    `two blocks at once: one stroke, and the list of each is read once, the older first (${w.blockReads.slice(1).join(', ')})`, `${k2.slice(0, 5)} · reads ${w.blockReads}`);
  await ctx.close();
});

await sect(async () => {
  // the next block lands while this one's transaction list is still being read
  const w = world({ blockDelay: 2500 });
  const { ctx, page } = await open(w);
  await ready(page);
  await page.waitForTimeout(1200);
  await page.clock.setFixedTime((T0 + SP) * 1000);
  w.head = H + 1;
  await page.waitForFunction(() => document.querySelector('.mm-rib')?.dataset.strokes === '1', null, { timeout: 8000 });
  await page.waitForTimeout(900);
  w.head = H + 2;
  await page.waitForFunction(() => document.querySelector('.mm-rib')?.dataset.strokes === '2', null, { timeout: 8000 });
  await page.waitForTimeout(3500);
  const rb = await readRibbon(page);
  R.ok(w.blockReads.join() === `${H + 1},${H + 2}` && [H + 1, H + 2].every((h) => rb.find((x) => x.key === String(h))?.audit === 'session'),
    `two blocks in quick succession each keep their session audit (reads ${w.blockReads.join(', ')})`, rb.slice(3, 6).map((x) => `${x.key}:${x.audit}`).join(' '));
  await ctx.close();
});

/* ══ §7 · reduced motion ══════════════════════════════════════════════════ */
R.group('§7 · reduced motion — nothing is ever transformed');
await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w, { reduce: true });
  await ready(page);
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    window.__mmT = [];
    window.__mmRun = true;
    const tick = () => {
      for (const e of document.querySelectorAll('.mm, .mm *')) {
        const t = getComputedStyle(e).transform;
        if (t && t !== 'none') window.__mmT.push(`${e.className}:${t}`);
        if (e.classList.contains('mm-sh') || e.style?.getPropertyValue('--dx')) window.__mmT.push(`stroke:${e.dataset.key}`);
      }
      if (window.__mmRun) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.clock.setFixedTime((T0 + SP) * 1000);
  w.head = H + 1;
  await page.waitForFunction((h) => document.querySelector(`.mm-rib > .mm-it[data-key="${h}"][data-kind="mined"]`), H + 1, { timeout: 8000 });
  await page.waitForTimeout(2500);
  const out = await page.evaluate(() => { window.__mmRun = false; return { t: [...new Set(window.__mmT)], strokes: document.querySelector('.mm-rib').dataset.strokes, anims: document.getAnimations().filter((a) => a.effect?.target?.closest?.('.mm')).length }; });
  R.ok(out.t.length === 0 && out.strokes === '0' && out.anims === 0, `no transform, no stroke class, no animation over an arrival (${out.t.length} samples)`, out.t.slice(0, 3).join(' | '));
  R.ok((await readRibbon(page))[3].key === String(H + 1), 'and the ribbon still shows the new block: motion is removed, not content');
  await ctx.close();
});

/* ══ §8 · item 6 ══════════════════════════════════════════════════════════ */
R.group('§8 · item 6 — the queue unlisted, failed, stale, expired');
const unavailable = async (page, words, label) => {
  // the mined slabs and their fees come with two reads of their own
  await page.waitForFunction((h) => document.querySelectorAll('.mm-rib [data-kind="mined"]').length === 11 && (document.querySelector(`.mm-rib [data-key="${h}"] [data-mm-k="fees"]`)?.textContent ?? '—') !== '—', H, { timeout: 8000 }).catch(() => {});
  const st = await readStrip(page);
  const rb = await readRibbon(page);
  const by = (k) => st.find((c) => c.key === k);
  const q = rb.find((x) => x.kind === 'queued');
  const p = rb.find((x) => x.kind === 'projected');
  const fw = await page.$eval('[data-mm-fc-words]', (e) => e.textContent).catch(() => null);
  const mined = rb.filter((x) => x.kind === 'mined');
  R.ok(by('mempool').value === '—' && by('fee').value === '—' && by('fill').value === '—', `${label}: MEMPOOL, FEE and BLOCK FILL read "—"`);
  R.ok(q.words === words && p.words === words && q.state === 'unavailable' && p.state === 'unavailable' && !q.size && !p.size, `${label}: the queued and projected slabs say "${words}"`);
  R.ok(fw !== null && fw.includes(words) && (await page.$('[data-mm-fc]')) === null, `${label}: the forecast is words ("${fw}")`);
  R.ok(mined.length === 11 && mined[0].fees === expectMined(0).fees, `${label}: the 11 mined slabs continue`);
};
await sect(async () => {
  const w = world({ queue: 'unlisted' });
  const { ctx, page } = await open(w);
  await page.waitForFunction(() => document.querySelector('[data-mm-root]')?.dataset.queue === 'unavailable' && document.querySelector('[data-kind="queued"] [data-mm-k="words"]')?.textContent.includes('pool list'), null, { timeout: 15_000 });
  await page.waitForFunction((H) => document.querySelector(`.mm-rib [data-key="${H}"] [data-mm-k="fees"]`)?.textContent !== '—', H, { timeout: 10_000 });
  await unavailable(page, 'the node gave no pool list', 'unlisted');
  await ctx.close();
});
await sect(async () => {
  const w = world({ queue: 'malformed' });
  const { ctx, page } = await open(w);
  await page.waitForFunction(() => document.querySelector('[data-kind="queued"] [data-mm-k="words"]')?.textContent === 'the pool read failed', null, { timeout: 15_000 });
  await page.waitForFunction((H) => document.querySelector(`.mm-rib [data-key="${H}"] [data-mm-k="fees"]`)?.textContent !== '—', H, { timeout: 10_000 });
  await unavailable(page, 'the pool read failed', 'failed');
  await ctx.close();
});
await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page);
  w.queue = 'malformed';
  await page.waitForFunction(() => document.querySelector('.mm-hd [data-mm-note]')?.textContent === 'the pool read failed · pool list 0 s old', null, { timeout: 6000 }).catch(() => {});
  R.ok(await page.$eval('.mm-hd [data-mm-note]', (e) => e.textContent).catch(() => '') === 'the pool read failed · pool list 0 s old' && (await readStrip(page)).find((c) => c.key === 'mempool').value === '12' && (await readRibbon(page)).find((x) => x.kind === 'projected').state === 'ok',
    'one failed read keeps the last good answer, and says at once that the read failed and how old the list is');
  await page.clock.setFixedTime((T0 + 45) * 1000);
  await page.waitForFunction(() => document.querySelector('[data-mm-root]')?.dataset.queue === 'stale' && /45 s/.test(document.querySelector('[data-mm-fig="fill"] [data-mm-note]')?.textContent ?? ''), null, { timeout: 8000 });
  const st = await readStrip(page);
  const notes = Object.fromEntries(st.map((c) => [c.key, c.note]));
  const chain = await page.$eval('[data-mm-note]:not([data-mm-fig] *)', (e) => e.textContent).catch(() => '');
  R.ok(notes.mempool === ' · 45 s old' && notes.fee === ' · 45 s old' && notes.fill === ' · 45 s old' && notes.height === null && st.find((c) => c.key === 'mempool').value === '12',
    `stale: the last good answer stays, marked "45 s old" on the three figures it feeds (${JSON.stringify(notes)})`);
  R.ok(chain === 'the pool read failed · pool list 45 s old' && (await readRibbon(page)).find((x) => x.kind === 'projected').state === 'ok', `stale: the chain cell says so ("${chain}") and the projection still shows`);
  await page.clock.setFixedTime((T0 + 160) * 1000);
  await page.waitForFunction(() => document.querySelector('[data-mm-root]')?.dataset.queue === 'unavailable', null, { timeout: 8000 });
  await page.waitForTimeout(300);
  await unavailable(page, 'no pool list for over 150 s', 'expired');
  await ctx.close();
});

await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page);
  w.chain = 'down';
  await again(page, '/api/xmr/tip');
  await page.clock.setFixedTime((T0 + 70) * 1000);
  await page.waitForFunction(() => document.querySelector('[data-mm-fig="weight"] [data-mm-note]') && document.querySelector('[data-mm-fig="height"] [data-mm-note]'), null, { timeout: 8000 }).catch(() => {});
  const n = Object.fromEntries((await readStrip(page)).map((c) => [c.key, c.note]));
  R.ok(['height', 'next', 'hashrate', 'weight'].every((k) => n[k] === ' · 1 m old') && n.mempool === null && /block list 1 m old/.test(await page.$eval('.mm-hd [data-mm-note]', (e) => e.textContent).catch(() => '')),
    `a failing chain feed marks HEIGHT, NEXT BLOCK, HASHRATE and WEIGHT with their age (${JSON.stringify(n)})`);
  await ctx.close();
});

/* ══ §9 · cost per tab ════════════════════════════════════════════════════ */
R.group('§9 · cost per tab — the reads the page adds, their cadence, and none while hidden');
await sect(async () => {
  const wc = world();
  const C = await open(wc, { qs: '', mm: false });
  await C.page.waitForSelector('.mem-view[data-mem-view="classic"]', { timeout: 15_000 });
  await C.page.waitForTimeout(3000);
  const classic = new Set(wc.api);
  await C.ctx.close();
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page);
  await page.waitForTimeout(3000);
  const added = [...new Set(w.api)].filter((p) => !classic.has(p)).sort();
  R.ok(added.join() === ['/api/feeds?src=blockattr', '/api/feeds?src=blockfees', '/api/feeds?src=blockrecord', '/api/feeds?src=poolrecord', '/api/xmr/mempool/queue'].join() && w.api.filter((p) => p === '/api/feeds?src=poolrecord').length === 1,
    `against Classic the page adds exactly the queue and four feeds, and of these it reads the pool's record once (${added.join(', ')})`);
  const n0 = w.api.length;
  await page.waitForTimeout(4000);
  const win = w.api.slice(n0);
  const count = (p) => win.filter((x) => x === p).length;
  R.ok(count('/api/xmr/mempool/queue') <= count('/api/xmr/mempool') + 1 && count('/api/xmr/mempool/queue') >= 4,
    `the queue is read at the pool's own cadence, never faster (${count('/api/xmr/mempool/queue')} queue reads to ${count('/api/xmr/mempool')} pool reads in 4 s)`);
  R.ok(count('/api/feeds?src=blockrecord') === count('/api/feeds?src=blockfees') && count('/api/feeds?src=blockrecord') <= 5 && count('/api/feeds?src=blockrecord') >= 2,
    `the two feeds are read together at the record tier (${count('/api/feeds?src=blockrecord')} each in 4 s at a 1 s test tier)`);
  // the page's own clock stands still here: a minute of it is a minute of the names
  const names = () => w.api.filter((p) => p === '/api/feeds?src=blockattr').length, asked = [names()];
  await page.clock.setFixedTime((T0 + 60) * 1000);
  for (let i = 0; i < 100 && names() === asked[0]; i++) await page.waitForTimeout(50);
  await page.waitForTimeout(1500);
  R.ok(count('/api/feeds?src=blockattr') === 0 && names() - asked[0] === 1, `the names are read on their own, once a minute while the newest block has none (${asked[0]} before, ${count('/api/feeds?src=blockattr')} in those 4 s, ${names() - asked[0]} after a minute)`);
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(600);
  const n1 = w.api.length;
  await page.waitForTimeout(3000);
  const hiddenMM = w.api.slice(n1).filter((p) => p === '/api/xmr/mempool/queue' || p.startsWith('/api/feeds') || p.startsWith('/api/xmr/block/'));
  R.ok(hiddenMM.length === 0, `hidden: no queue, feed or block read in 3 s (${hiddenMM.length})`, hiddenMM.join(' '));
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const n2 = w.api.length;
  await page.waitForTimeout(1500);
  R.ok(w.api.slice(n2).includes('/api/xmr/mempool/queue'), 'visible again: the reads resume');
  await ctx.close();
});

/* ══ §10 · type floor and overflow ════════════════════════════════════════ */
R.group('§10 · no text under 12 px, no sideways overflow — 390 and 1440');
for (const vp of [{ width: 1440, height: 900, dpr: 1 }, { width: PHONE.width, height: PHONE.height, dpr: PHONE.deviceScaleFactor }]) await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w, vp);
  await ready(page);
  await page.waitForTimeout(1200);
  const m = await page.evaluate(() => {
    const root = document.querySelector('[data-mm-root]');
    const small = [];
    let texts = 0;
    for (const e of [root, ...root.querySelectorAll('*')]) {
      const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!own || e.closest('.sr-only')) continue;
      const r = e.getBoundingClientRect();
      if (r.width === 0 && r.height === 0 && !e.closest('details:not([open])')) continue;
      texts++;
      const fs = parseFloat(getComputedStyle(e).fontSize);
      if (fs < 12) small.push(`${e.className || e.tagName}:${fs}`);
    }
    const W = innerWidth;
    const scrollers = [...root.querySelectorAll('.mm-rib, .mm-vit')].filter((s) => /auto|scroll/.test(getComputedStyle(s).overflowX));
    const over = [];
    for (const e of [root, ...root.querySelectorAll('*')]) {
      if (scrollers.some((s) => s !== e && s.contains(e))) continue;
      const r = e.getBoundingClientRect();
      if (r.width && (r.right > W + 0.5 || r.left < -0.5)) over.push(`${e.className || e.tagName}:${Math.round(r.left)}..${Math.round(r.right)}`);
    }
    return { texts, small, over, page: document.documentElement.scrollWidth - W, scrollers: scrollers.map((s) => s.className) };
  });
  R.ok(m.texts > 80 && m.small.length === 0, `${vp.width}px: every one of ${m.texts} text boxes is ≥ 12 px`, m.small.slice(0, 5).join(' '));
  R.ok(m.over.length === 0 && m.page <= 0, `${vp.width}px: nothing past the edge (scrollers: ${m.scrollers.join(', ')})`, m.over.slice(0, 5).join(' '));
  // Legibility the font size cannot see: a label cut short, a line through a
  // figure, or one slab's caption printed over the next one's.
  const lg = await page.evaluate(() => {
    const root = document.querySelector('[data-mm-root]');
    const boxOf = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
    const cut = [];
    for (const [cell, inner] of [['.mm-vt', '.mm-l > *, .mm-v > *, .mm-s > *'], ['.mm-fc > div', 'b, :scope > span'], ['.mm-face', '.mm-txt > *']]) {
      for (const c of root.querySelectorAll(cell)) {
        const C = c.getBoundingClientRect();
        for (const e of c.querySelectorAll(inner)) {
          const r = boxOf(e);
          if (r.width && (r.right > C.right + 0.5 || r.bottom > C.bottom + 0.5 || r.left < C.left - 0.5 || r.top < C.top - 0.5)) cut.push(`${e.className || e.tagName}"${e.textContent}"`);
        }
      }
    }
    // a range's height is the font's whole ascent + descent; 3px of that is empty, so stacked lines may share it
    const hits = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 3 && b.top < a.bottom - 3;
    const rows = [...root.querySelectorAll('.mm-l > *, .mm-v > *, .mm-s > *, .mm-h > *, .mm-txt > *')].filter((e) => e.textContent.trim()).map((e) => ({ t: e.textContent.trim(), r: boxOf(e) }));
    const clash = [];
    for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) if (hits(rows[i].r, rows[j].r)) clash.push(`"${rows[i].t}" × "${rows[j].t}"`);
    const med = parseFloat(root.querySelector('.mm-rib').style.getPropertyValue('--med'));
    const struck = [];
    let lines = 0;
    for (const t of root.querySelectorAll('.mm-it:not([data-kind="queued"]) .mm-txt')) {
      const T = t.getBoundingClientRect();
      const y = T.top + (1 - med) * T.height;
      lines += /repeating-linear-gradient/.test(getComputedStyle(t).backgroundImage) ? 1 : 0;
      for (const e of t.children) { const r = boxOf(e); if (y > r.top + 2 && y < r.bottom - 2) struck.push(e.textContent); }
    }
    return { cut, clash, struck, med, lines, n: rows.length };
  });
  R.ok(lg.n > 80 && lg.cut.length === 0, `${vp.width}px: no figure is cut off by its cell`, lg.cut.slice(0, 5).join(' '));
  R.ok(lg.clash.length === 0, `${vp.width}px: no two of ${lg.n} text rows overlap`, lg.clash.slice(0, 5).join(' '));
  R.ok(lg.med === 0.5 && lg.lines === 12 && lg.struck.length === 0, `${vp.width}px: the dashed median line is at median ÷ limit (${lg.med}) on ${lg.lines} slabs and runs through no figure`, lg.struck.slice(0, 5).join(' '));
  if (process.env.MM_SHOT_DIR) await page.screenshot({ path: join(process.env.MM_SHOT_DIR, `mm-${vp.width}.png`), fullPage: true });
  // Contrast at the encodings' worst case: every slab full and at heat 1, every forecast cell at the median.
  const ct = await page.evaluate(() => {
    const root = document.querySelector('[data-mm-root]');
    for (const s of root.querySelectorAll('.mm-slab')) { s.style.setProperty('--fill', '1'); s.style.setProperty('--heat', '1'); }
    for (const c of root.querySelectorAll('.mm-fc > div')) c.style.setProperty('--w', '1');
    const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const paint = (layers) => { cv.clearRect(0, 0, 1, 1); for (const l of layers) { cv.fillStyle = l; cv.fillRect(0, 0, 1, 1); } return [...cv.getImageData(0, 0, 1, 1).data]; };
    const lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const bg = getComputedStyle(root).backgroundColor;
    const low = [];
    let n = 0, min = 99;
    const test = (e, ground) => {
      const a = lum(paint([...ground, getComputedStyle(e).color])), b = lum(paint(ground));
      const c = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      n++; min = Math.min(min, c);
      if (c < 4.5) low.push(`${e.className || e.tagName}"${e.textContent.trim().slice(0, 16)}" ${c.toFixed(2)}`);
    };
    const texts = (r) => [...r.querySelectorAll('*')].filter((e) => [...e.childNodes].some((k) => k.nodeType === 3 && k.textContent.trim()));
    for (const f of root.querySelectorAll('.mm-face')) {
      const s = f.closest('.mm-slab');
      const tint = getComputedStyle(f, s.classList.contains('mm-slab--proj') ? '::after' : '::before');
      const g = [bg, getComputedStyle(f).backgroundColor, ...(tint.display === 'none' || tint.content === 'none' ? [] : [tint.backgroundColor])];
      for (const e of texts(f)) test(e, g);
    }
    for (const c of root.querySelectorAll('.mm-fc > div')) for (const e of texts(c)) test(e, [bg, getComputedStyle(c).backgroundColor]);
    for (const e of [...root.querySelectorAll('.mm-vt, .mm-chr, .mm-hd, .mm-gl, .mm-h, .mm-asm')].flatMap((r) => [r, ...texts(r)]).filter((e) => [...e.childNodes].some((k) => k.nodeType === 3 && k.textContent.trim()) && e.tagName !== 'S')) test(e, [bg, e.closest('.mm-vt') ? getComputedStyle(root.querySelector('.mm-vit')).backgroundColor : 'transparent']);
    return { n, min: min.toFixed(2), low };
  });
  R.ok(ct.n > 100 && ct.low.length === 0, `${vp.width}px: ${ct.n} texts are at least 4.5:1 with every slab full and at its hottest (lowest ${ct.min})`, ct.low.slice(0, 6).join(' · '));
  await ctx.close();
});

/* ══ §12-§18 · the projected block (MM-2) ═════════════════════════════════ */
R.group('§12 · no rail and one row — `?mm=1` at 1440, 1000 and 390');
const RAIL_LOG = () => {
  // from the moment the bundle clears the static document: every state React commits
  window.__rail = { cleared: false, commits: 0, with: 0 };
  new MutationObserver(() => {
    const root = document.getElementById('root');
    if (!root) return;
    if (window.__XMR_BOOT__ && !window.__rail.cleared) window.__rail.cleared = true;
    if (!window.__rail.cleared || !root.childElementCount) return;
    window.__rail.commits++;
    if (document.querySelector('.rail')) window.__rail.with++;
  }).observe(document, { childList: true, subtree: true });
};
const shellOf = (page) => page.evaluate(() => {
  const s = document.querySelector('.shell');
  return { rail: document.querySelectorAll('.rail').length, w: Math.round(document.querySelector('.rail')?.getBoundingClientRect().width ?? 0), cols: getComputedStyle(s).gridTemplateColumns, log: window.__rail };
});
await sect(async () => {
  const got = {};
  for (const qs of ['', '?mm=2', '?mm=1']) {
    const { ctx, page } = await open(world(), { qs, mm: qs === '?mm=1', init: RAIL_LOG });
    await page.waitForSelector(qs === '?mm=1' ? '[data-mm-root]' : '.mem-view[data-mem-view="classic"]', { timeout: 15_000 });
    await page.waitForTimeout(400);
    got[qs] = await shellOf(page);
    if (qs === '?mm=1') got.x = await page.$eval('[data-mm-root]', (e) => [e.getBoundingClientRect().left, e.getBoundingClientRect().width]);
    await ctx.close();
  }
  // the other two routes with a rail: the key means nothing there
  const other = [];
  for (const path of ['/live/markets', '/live/network']) {
    const { ctx, page } = await open(world(), { path, mm: false });
    await page.waitForSelector('#main', { timeout: 15_000 });
    await page.waitForTimeout(800);
    other.push((await shellOf(page)).rail);
    await ctx.close();
  }
  R.ok(other.join() === '1,1', 'on /live/markets and /live/network `?mm=1` changes nothing: the rail stands', other.join());
  const m = got['?mm=1'];
  R.ok(m.log.commits > 0 && m.log.with === 0 && m.rail === 0, `\`?mm=1\`: no rail in any of ${m.log.commits} states from React's first commit on (the static document before it is Classic's)`, JSON.stringify(m));
  R.ok(got.x[0] === 0 && got.x[1] === 1440, `1440px: the page starts at the window's left edge and fills it (${got.x.join(' + ')})`);
  R.ok(got[''].rail === 1 && got[''].w > 200 && got['?mm=2'].rail === 1 && got['?mm=2'].w === got[''].w && got['?mm=2'].cols === got[''].cols && got['?mm=2'].log.with > 0,
    `with no key, and with \`mm=2\`, the rail stands as before (${got[''].w}px, columns ${got[''].cols})`, JSON.stringify(got['?mm=2']));
});
// 1136: the page is 36 px narrower than the window, and 1,100 is where it turns
await Promise.all([[1440, 520], [1136, 520], [1135, 400], [1000, 400], [390, 300]].map(([width, vessel]) => sect(async () => {
  const { ctx, page } = await open(world(), { width, height: 900 });
  await cellReady(page);
  await page.waitForTimeout(300);
  const g = await page.evaluate(() => {
    const [a, b] = [...document.querySelectorAll('.mm-row > .mm-cell')].map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, cut: e.scrollWidth - e.clientWidth }; });
    return { a, b, n: document.querySelectorAll('.mm-row > .mm-cell').length, v: document.querySelector('.mm-ves').getBoundingClientRect().height, page: document.documentElement.scrollWidth - innerWidth };
  });
  const side = Math.abs(g.a.t - g.b.t) < 1 && Math.abs(g.a.r - g.b.l) < 1;
  const under = g.b.t >= g.a.b - 1 && g.a.l === g.b.l && Math.abs(g.a.w - g.b.w) < 1;
  R.ok(g.n === 2 && (vessel === 520 ? side && Math.abs(g.a.w / g.b.w - 1.96) < 0.01 : under), `${width}px: ${vessel === 520 ? `side by side, ${(g.a.w / g.b.w).toFixed(2)} to 1` : 'the projected block under the chain, at its width'}`, JSON.stringify(g));
  R.ok(g.v === vessel && g.a.cut <= 0 && g.b.cut <= 0 && g.page <= 0 && g.b.r <= width, `${width}px: the vessel is ${vessel}px high, neither cell is cut, no sideways scroll`, JSON.stringify(g));
  await ctx.close();
})));

R.group('§13 · the projected block at rest — the drawn set, on the canvas and in words');
await sect(async () => {
  // a richer row of block 2 stands before the last of block 1 in the answer, and one row has no tier
  const rows = [...QROWS.slice(0, 5), QROWS[6], { ...QROWS[5], tier: null }, ...QROWS.slice(7)];
  const w = world({ rows });
  const { ctx, page, log } = await open(w);
  await ready(page);
  await cellReady(page);
  await page.waitForTimeout(500);
  await says(page, 'still · settled');
  const f = await readField(page);
  const x = expectField(rows, f.w, f.h);
  R.ok(f.t.height === fI(H + 1) && f.t.grains === fI(x.grains) && f.t.state === 'still · settled' && f.face === 'block', `header: ${f.t.height}, ${f.t.grains} grains, "${f.t.state}"; block is the default face`, JSON.stringify(f.t));
  R.ok(f.ds.hash === x.hash && f.t.hash === `draw ${x.hash}`, `the layout's hash is this gate's own (${x.hash}: pitch ${x.pitch}, ${x.cols} columns, ${x.txs.length} tx)`, f.ds.hash);
  await rec(page);
  await page.waitForTimeout(1200);
  const one = (await tape(page)).f.at(-1);
  const strengthAt = (i, t) => { const up = (Math.floor(i / x.cols) + 0.5) / Math.ceil(6000 / x.cols); return 0.96 - 0.11 * Math.min(4, Math.floor((1 - up) * 5) + (t.start % 2)); };
  const got = new Map(one.q.map((q) => [`${q[0]},${q[1]}`, q]));
  const amiss = x.txs.flatMap((t) => Array.from({ length: t.n }, (_, k) => { const q = got.get(x.seat(t.start + k).join()); return q && q[2] === (t.rank === '-' ? -1 : t.rank) && Math.abs(q[3] - strengthAt(t.start + k, t)) < 0.002 ? null : `${t.r.n}/${k}`; })).filter(Boolean);
  R.ok(one.q.length === x.grains && got.size === x.grains && amiss.length === 0, `one drawing is ${fI(x.grains)} squares, one on each of this gate's seats, in its tier's colour, faint at the floor and stronger upward in five steps`, `${one.q.length} drawn, ${amiss.length} amiss: ${amiss.slice(0, 4).join()}`);
  const ends = await pixels(page, x.txs.flatMap((t) => [x.seat(t.start), x.seat(t.start + t.n - 1)]));
  const above = await pixels(page, [x.seat(x.grains + 2 * x.cols), x.seat(x.grains + 3 * x.cols + 7)]);
  R.ok(ends.every(lit) && !above.some(lit), 'on the canvas: a grain at the first and last seat of every transaction, none above the last', JSON.stringify({ dark: ends.filter((p) => !lit(p)).length, above }));
  const none = x.txs.findIndex((t) => t.rank === '-');
  R.ok(!warm(ends[none * 2]) && !warm(ends[none * 2 + 1]) && ends.filter((p, i) => i >> 1 !== none).every(warm), 'the transaction with no tier is neutral ink, every other a warm tier colour', JSON.stringify(ends));
  const weak = x.txs.map((t, i) => (t.rank === '-' ? 0 : Math.max(...ends[i * 2].map((v, k) => Math.abs(v - RGB[t.rank][k] * strengthAt(t.start, t))))));
  R.ok(Math.max(...weak) <= 3, `and the pixels are those colours at those strengths (off by ${Math.max(...weak).toFixed(1)} of 255 at most)`, weak.map((v) => v.toFixed(0)).join());
  const top = x.rowY(x.grains);
  const level = await pixels(page, [-3, 0.5, 4].map((d) => [x.seat(x.grains + 6)[0], top + d]));
  R.ok(warm(level[1]) && !warm(level[0]) && !warm(level[2]), "the fill's level is one faint line at its top", JSON.stringify(level));
  R.ok(f.t.lip === 'lip · the median · 300.0 KB' && f.t.collar === 'collar · the limit · 600.0 KB' && f.t.end === 'next block ends here' && !('rest' in f.t) && !('mark' in f.t), 'the lip, the collar and the end of block 1 are labelled; nothing past the collar', JSON.stringify(f.t));
  const lines = [await across(page, f, x.rowY(2550), pale), await across(page, f, x.lipY, warm), await across(page, f, x.lipY, pale)];
  const dim = (p) => Math.min(...p) > 22;
  const top6 = [await across(page, f, x.rowY(6000), dim), await across(page, f, x.rowY(6000) + 5, dim), await hatched(page, 20, x.rowY(6000) + 4, 200, x.rowY(4150) - x.rowY(6000) - 10)];
  R.ok(top6[0] > 0.9 && top6[1] < 0.5 && some(top6[2]), `the collar is one line at the limit's row (${x.rowY(6000)}), hatched from there down to the fill`, top6.map((v) => v.toFixed(2)).join());
  R.ok(lines[0] > 0.98 && lines[1] > 0.45 && lines[1] < 0.75 && lines[2] < 0.02 && x.rowY(2550) > x.lipY && Math.abs(f.y.end[0] - x.rowY(2550)) < 24, `block 1's line is drawn whole at its last row (${x.rowY(2550)}), the lip dashed at the median's (${x.lipY})`, lines.map((v) => v.toFixed(2)).join());
  R.ok(f.t.foot === '415.0 KB of 300.0 KB median · 138% full · 12 pending · 6 in the next block' && f.t.queue === 'live', `the foot: "${f.t.foot}", ${f.t.queue}`);
  const want = [[0, 81 / 600], [1, 129 / 600], [2, 120 / 600], [3, 40 / 600], [4, 45 / 600]];
  R.ok(f.bar.length === 5 && f.bar.every(([k, v], i) => k === want[i][0] && Math.abs(v - want[i][1]) < 0.003) && Math.abs(f.tick - 0.5) < 0.005, 'the capacity bar: weight by tier over twice the median, the tick at the median', JSON.stringify([f.bar, f.tick]));
  R.ok(f.role === 'img' && f.label === `Projected block as grains, height ${fI(H + 1)}: 415.0 KB of the 300.0 KB median, 138% full, 12 pending, 6 in the next block. By fee tier: 2 fastest, 81.0 KB; 3 fast, 129.0 KB; 4 normal, 120.0 KB; 2 slow, 40.0 KB; 1 no tier, 45.0 KB.`,
    'the canvas is an image whose label says the figures by tier', f.label);

  // the pointer: one line, and a cursor that says what a click does
  const tipAt = async (px, py) => { const b = await page.locator('.mm-ves').boundingBox(); await page.mouse.move(b.x + px, b.y + py); await page.waitForTimeout(60); return page.$eval('.mm-tip', (e) => (e.hidden ? null : e.textContent)); };
  const t2 = x.txs.find((t) => t.id === id(2));
  const line = (t) => `${t.id.slice(0, 10)}… · ${fI(t.r.rate)} pcn/wt · ${fI(t.r.w)} wt · ${t.r.tier ?? 'no tier'} · ${t.r.block === 1 ? 'next block' : t.r.block === null ? 'past block +8' : `block +${t.r.block}`}`;
  R.ok(await tipAt(...x.seat(t2.start + 9)) === line(t2) && await tipAt(...x.seat(x.txs[none].start + 9)) === line(x.txs[none]) && await tipAt(f.w / 2, 60) === null, `pointing at a grain shows "${line(t2)}"`);
  const cursor = async (...p) => { await tipAt(...p); return page.evaluate(() => getComputedStyle([...document.querySelectorAll('.mm-ves :hover')].at(-1)).cursor); };
  const cur = [await cursor(...x.seat(t2.start + 9)), await cursor(f.w / 2, 60), await page.$$eval('.mm-ves canvas, .mm-ves button, .mm-ves a, .mm-ves [tabindex]', (els) => els.map((e) => `${e.tagName}:${e.tabIndex}`).join())];
  R.ok(cur.join() === 'pointer,default,CANVAS:-1,BUTTON:0', 'it can be opened there: a pointer cursor over a grain and none beside it, and one button for the keyboard', cur.join());

  // the switch, from the keyboard
  const n0 = log.reqs.length;
  const radios = () => page.$$eval('[data-mm-face]', (els) => els.map((e) => `${e.dataset.mmFace}:${e.getAttribute('role')}:${e.getAttribute('aria-checked')}:${e.tabIndex}:${e === document.activeElement}`).join(' '));
  await page.focus('[data-mm-face="block"]');
  const seq = [];
  for (const k of ['ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'ArrowUp']) { await page.keyboard.press(k); await page.waitForTimeout(80); seq.push(await page.$eval('.mm-ves canvas', (e) => e.dataset.face)); }
  const state = await radios();
  R.ok(seq.join() === 'storm,tiles,block,tiles,storm' && state === 'block:radio:false:-1:false storm:radio:true:0:true tiles:radio:false:-1:false' && await page.$eval('.mm-proj [role="radiogroup"]', (e) => Boolean(e.getAttribute('aria-label'))),
    `the switch is a radio group: the arrow keys walk it round, focus goes with the choice (${seq.join(' → ')})`, state);
  R.ok(new URL(page.url()).search === '?mm=1' && log.reqs.slice(n0).every((u) => u.includes('/api/')), 'the face is session state: no URL change, no extra request kind');

  await says(page, 'pouring');
  const s = await readField(page);
  await rec(page);
  await page.waitForTimeout(1200);
  const run = (await tape(page)).f;
  const dots = run.at(-1).q;
  // where each cluster's middle is: its dots are drawn one after the other
  const middles = ({ q }) => { let i = 0; return x.txs.map((t) => { const n = Math.min(420, Math.max(5, Math.round(t.r.w / 110))), d = q.slice(i, i += n); return [0, 1].map((k) => d.reduce((a, p) => a + p[k], 0) / d.length); }); };
  const [from, to] = [middles(run[0]), middles(run.at(-1))];
  const drift = from.map((p, i) => Math.hypot(p[0] - to[i][0], p[1] - to[i][1]));
  R.ok(run.length > 5 && drift.filter((v) => v > 2).length >= x.txs.length - 2, `storm: the clusters drift (${Math.min(...drift).toFixed(0)} to ${Math.max(...drift).toFixed(0)} px in ${((run.at(-1).t - run[0].t) / 1000).toFixed(1)} s)`, drift.map((v) => v.toFixed(1)).join());
  const share = [0, 1, 2, 3, -1].map((c) => [dots.filter((q) => q[2] === c).length / dots.length, x.txs.filter((t) => (t.rank === '-' ? -1 : t.rank) === c).reduce((a, t) => a + t.r.w, 0) / x.weight]);
  R.ok(dots.length > 1000 && share.every(([a, b]) => Math.abs(a - b) < 0.01) && dots.every((q) => q[0] < f.w - 72), `storm: every drawn transaction is there, a dot for each part of its weight, none in the bar (${fI(dots.length)} dots)`, share.map(([a, b]) => `${a.toFixed(3)}/${b.toFixed(3)}`).join());
  // the bar, up its middle: block 1 by tier over twice the median, bare above that, hatched past the lip
  const deep = f.h - 56, foot = f.h - 28;
  const ys = Array.from({ length: Math.floor(deep / 4) }, (_, i) => i * 4 + 2);
  const bar = await pixels(page, ys.map((y) => [f.w - 43, foot - y]));
  const steps = [];   // [from, to, tier] in weight, from the floor; no tier is on top, in neutral ink
  for (const c of [0, 1, 2, 3, '-']) { const w = x.txs.filter((t) => t.block === 1 && t.rank === c).reduce((a, t) => a + t.r.w, 0); if (w) steps.push([steps.at(-1)?.[1] ?? 0, (steps.at(-1)?.[1] ?? 0) + w, c]); }
  const high = (w) => w / 600_000 * deep;
  const off = ys.filter((y, i) => {
    if ([...steps.map((q) => q[1]), 300_000].some((w) => Math.abs(high(w) - y) <= 3)) return false;
    const q = steps.find(([a, b]) => y > high(a) && y < high(b)), p = bar[i];
    return !q ? Math.max(...p) > 70 : q[2] === '-' ? warm(p) || Math.max(...p) < 50 : p.some((v, c) => Math.abs(v - RGB[q[2]][c] * 0.77) > 26);
  });
  const past = await hatched(page, f.w - 65, 34, 44, 60);
  R.ok(off.length === 0 && some(past), `storm: the bar is block 1's weight by tier, ${(255 / 6).toFixed(1)} % of its height, and hatched past the lip`, `${off.join()} · hatch ${past.toFixed(2)} · ${JSON.stringify(steps)} ${JSON.stringify(off.slice(0, 3).map((y) => bar[ys.indexOf(y)]))}`);
  R.ok(s.t.state === 'pouring' && s.t.bar === '255/300 KB' && s.ds.hash === x.hash && /^Projected block as a fee storm/.test(s.label) && (await tipAt(f.w - 40, f.h / 2)) === null, `storm: "${s.t.state}", the bar says ${s.t.bar}, the same hash`, JSON.stringify(s.t));
  await pickFace(page, 'tiles');
  await settled(page);
  await says(page, 'tiles · fee order');
  const t = await readField(page);
  const cw = f.w / 40, tile = (tx) => { const cum = x.txs.slice(0, tx).reduce((a, q) => a + q.r.w, 0); const col = Math.floor(cum / 15_000); return [(col + 0.5) * cw, 46 + ((cum % 15_000) + 400) / 15_000 * (f.h - 46 - 4)]; };
  // along the whole weight, every 700 units: the colour of the transaction there, dimmed when it starts past the lip; bare after the last
  const at = [], due = [];
  let cum = 0;
  for (const q of x.txs) { for (let v = 350; v < q.r.w; v += 700) { const w = cum + v, c = w % 15_000; if (v > 250 && q.r.w - v > 250 && c > 250 && c < 14_750) { at.push([(Math.floor(w / 15_000) + 0.5) * f.w / 40, 46 + c / 15_000 * (f.h - 52)]); due.push([q, cum >= 300_000 ? 0.42 : 1]); } } cum += q.r.w; }
  const flat = await pixels(page, at);
  const wrong = due.filter(([q, k], i) => (q.rank === '-' ? warm(flat[i]) || !lit(flat[i]) : flat[i].some((v, c) => Math.abs(v - RGB[q.rank][c] * k) > 12)));
  const bare = await pixels(page, Array.from({ length: 100 }, (_, i) => [(28.5 + (i % 10)) * f.w / 40, 60 + i * 4]));
  R.ok(due.length > 400 && wrong.length === 0 && due.some(([, k]) => k < 1) && !bare.some(warm), `tiles: at ${due.length} points along the weight, each transaction has its own area in its tier's colour, dimmed past the lip, and nothing after the last`, `${wrong.length} wrong: ${wrong.slice(0, 4).map(([q]) => q.r.n).join()}`);
  const half = await hatched(page, f.w * 0.75, 100, 60, 60), mid = Math.round(f.w / 2) + 0.5;
  const dash = await Promise.all([0, -4, 4].map((d) => pixels(page, Array.from({ length: 22 }, (_, i) => [mid + d, 23.5 + i])).then((p) => p.filter(warm).length / p.length)));
  R.ok(some(half) && dash[0] > 0.25 && dash[0] < 0.8 && dash[1] === 0 && dash[2] === 0, 'tiles: the half past the lip is hatched, and a dashed line stands at the median', `${half.toFixed(2)} ${dash.map((v) => v.toFixed(2)).join()}`);
  const tips = [];
  for (const tx of [0, 3, none, x.txs.length - 1]) tips.push([await tipAt(...tile(tx)), line(x.txs[tx])]);
  R.ok(t.t.state === 'tiles · fee order' && t.ds.hash === x.hash && /^Projected block as tiles, area by weight/.test(t.label) && tips.every(([a, b]) => a === b), 'tiles: columns of 1/20 median, each transaction where this gate puts it', `"${t.t.state}" ${t.ds.hash} "${t.label.slice(0, 50)}" ${JSON.stringify(tips.filter(([a, b]) => a !== b))}`);
  await ctx.close();
  // a finger: the line stays when it lifts, and goes when it touches an empty place
  {
    const w = world({ rows });
    const { ctx, page } = await open(w, { touch: true });
    await cellReady(page);
    await page.waitForTimeout(300);
    const b = await page.locator('.mm-ves').boundingBox();
    // a tap opens what it finds as well, and here that lies over the right of the page
    const tap = async ([px, py]) => { await page.touchscreen.tap(b.x + px, b.y + py); await page.waitForTimeout(150); const said = await page.$eval('.mm-tip', (e) => (e.hidden ? null : e.textContent)); await shut(page, true); return said; };
    const got = [await tap(x.seat(t2.start + 9)), await tap([f.w / 2, 60])];
    R.ok(got[0] === line(t2) && got[1] === null, 'a tap shows the same line and keeps it; a tap beside the grains takes it away', JSON.stringify(got));
    // an empty place that fills later: nobody is pointing any more
    await pickFace(page, 'tiles');
    const at0 = await page.$eval('.mm-ves canvas', (e) => e.dataset.hash);
    const none0 = await tap([f.w * 0.9, 200]);
    w.rows = HEAVY;
    await page.waitForFunction((h) => document.querySelector('.mm-ves canvas').dataset.hash !== h, at0, { timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(600);
    const later = await page.$eval('.mm-tip', (e) => (e.hidden ? null : e.textContent));
    const now0 = await tap([f.w * 0.9, 200]);
    R.ok(none0 === null && later === null && now0 !== null, 'a tap that found nothing shows nothing later, when a transaction comes to lie there', JSON.stringify([none0, later, now0]));
    // the storm's clusters drift: the line stays with the transaction, not with the point
    await ctx.close();
    const C = await open(world({ rows: HEAVY }), { touch: true });
    await cellReady(C.page);
    await pickFace(C.page, 'storm');
    await rec(C.page);
    await C.page.waitForTimeout(400);
    const dots = (await tape(C.page)).f.at(-1).q;
    const c = await C.page.locator('.mm-ves').boundingBox();
    const says10 = () => C.page.$eval('.mm-tip', (e) => (e.hidden ? null : e.textContent.slice(0, 10)));
    const kept = [];   // [at the tap, while it stays, what the same point gives when it is tapped again]
    for (let i = 0; i < 8 && !kept.some(([a, , z]) => a && a !== z); i++) {
      const [px, py] = dots[Math.floor(dots.length * (i + 0.5) / 8)];
      await C.page.touchscreen.tap(c.x + px, c.y + py);
      await C.page.waitForTimeout(100);
      await shut(C.page, true);
      const first = await says10(), then = [];
      for (let k = 0; k < 8; k++) { await C.page.waitForTimeout(250); then.push(await says10()); }
      await C.page.touchscreen.tap(c.x + px, c.y + py);
      await C.page.waitForTimeout(100);
      await shut(C.page, true);
      kept.push([first, [...new Set(then)].join('|'), await says10()]);
    }
    const [one, , other] = kept.at(-1);
    R.ok(one !== null && one !== other && kept.every(([a, t]) => t === String(a)), `in the storm a tapped line stays with its transaction over four answers ("${one}…"), though its point is over ${other === null ? 'none' : `"${other}…"`} by then`, JSON.stringify(kept));
    // another face has something else at that point
    let faced = null;
    for (let i = 0; i < 8 && !(faced && faced[0] && faced[0] !== faced[2]); i++) {
      const [px, py] = dots[Math.floor(dots.length * (i + 0.5) / 8)];
      await pickFace(C.page, 'storm');
      await C.page.touchscreen.tap(c.x + px, c.y + py);
      await C.page.waitForTimeout(100);
      const was = await says10();
      await shut(C.page, true);
      await pickFace(C.page, 'block');
      await C.page.waitForTimeout(150);
      const is = await says10();
      await C.page.touchscreen.tap(c.x + px, c.y + py);
      await C.page.waitForTimeout(100);
      faced = [was, is, await says10()];
      await shut(C.page, true);
    }
    R.ok(faced[0] !== null && faced[0] !== faced[2] && faced[1] === faced[2], 'on another face the line is that of what lies there', JSON.stringify(faced));
    await C.ctx.close();
  }
  // a second load of the same answer
  const B = await open(world({ rows }));
  await cellReady(B.page);
  const again = await readField(B.page);
  R.ok(again.ds.hash === x.hash, `a second load has the same hash (${again.ds.hash})`);
  await B.ctx.close();
  // two device pixels to one
  const C = await open(world({ rows }), { dpr: 2 });
  await cellReady(C.page);
  await C.page.waitForTimeout(300);
  const fine = await pixels(C.page, x.txs.flatMap((t) => [x.seat(t.start), x.seat(t.start + t.n - 1)]));
  R.ok(await C.page.$eval('.mm-ves canvas', (e) => e.width / e.clientWidth) === 2 && fine.every(lit) && fine.filter((_, i) => i >> 1 !== none).every(warm), 'at two device pixels to one the same seats are painted', `${fine.filter((p) => !lit(p)).length} dark`);
  await C.ctx.close();
});

R.group('§14 · past the limit, and past the median');
await sect(async () => {
  const w = world({ rows: HEAVY });
  const { ctx, page } = await open(w);
  await cellReady(page);
  await page.waitForTimeout(400);
  const f = await readField(page);
  const x = expectField(HEAVY, f.w, f.h);
  R.ok(f.t.rest === '+90.0 KB past the collar · 10 tx' && f.t.grains === fI(6000) && f.ds.hash === x.hash, `690 KB pending: 6,000 grains are drawn and the rest is said ("${f.t.rest}")`, JSON.stringify(f.t));
  const [top, over] = [await pixels(page, [x.seat(5999), x.seat(5999 - (5999 % x.cols))]), await pixels(page, Array.from({ length: 40 }, (_, i) => [8 + (i + 0.5) * (f.w - 22) / 40, x.rowY(6000) - x.pitch / 2]))];
  R.ok(top.every(lit) && !over.some(warm), 'the last grain is under the collar and none is over it', JSON.stringify(over.filter(warm)));
  const lines = [await across(page, f, x.rowY(3300), pale), await across(page, f, x.lipY, warm), await across(page, f, x.lipY, pale)];
  R.ok(f.t.end === 'next block ends here' && lines[0] > 0.98 && lines[1] > 0.45 && lines[1] < 0.75 && lines[2] < 0.02 && x.rowY(3300) < x.lipY && f.y.end[1] <= x.rowY(3300) + 1 && f.y.lip[0] >= x.lipY, `block 1 at 330 KB: its line is drawn above the lip (${x.rowY(3300)} against ${x.lipY}), its label over it, the lip's under the lip`, `${lines.map((v) => v.toFixed(2))} ${JSON.stringify(f.y)}`);
  R.ok(!/clears next block/i.test(await MM_TEXT(page)), 'nothing calls the lip the cut');
  for (const face of ['storm', 'tiles']) { await pickFace(page, face); R.ok((await readField(page)).t.rest === '+90.0 KB past the collar · 10 tx', `${face} says it too`); }
  await ctx.close();
});

R.group('§15 · an arrival — exactly the mined ids that the field knew');
await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page);
  await page.waitForTimeout(900);
  const f = await readField(page);
  const x = expectField(QROWS, f.w, f.h);
  const t0 = await page.evaluate(() => window.__now());
  await rec(page);
  await page.waitForTimeout(600);
  await land(page, w);
  await strokeOver(page);
  await settled(page);
  // two more answers still list all twelve
  await page.waitForTimeout(1300);
  const o = flight(await tape(page), x, await slabAt(page));
  const M = grainsOf(x, GO);
  const stay = x.txs.filter((t) => !GO.includes(t.r.n));
  const mined = (d) => GO.reduce((a, n) => a + (d.on.get(n) ?? 0), 0);
  R.ok(o.fr.every((d) => stay.every((t) => d.on.get(t.r.n) === t.n)) && o.fr[0].loose.length === 0 && mined(o.fr[0]) === M && o.air.length > 5 && o.air.every((d) => d.loose.length + mined(d) === M),
    `block: the ${fI(M)} grains of the 4 mined transactions the field held leave their seats; every other grain stands still in all ${o.fr.length} drawings, and none is added`, `${said(o)} · ${[...new Set(o.air.map((d) => d.loose.length + mined(d)))].slice(0, 5)}`);
  R.ok(o.from > 150 && o.to < 40 && inTime(o), `they fly to the new slab, and land as the ribbon's stroke ends (${said(o)})`);
  R.ok(o.after.length > 1 && o.after.every((d) => mined(d) === 0 && d.loose.length === 0) && await painted(page, x) === LEFT, 'a late answer that still lists them does not put them back: their seats are bare, every other is filled', `${o.after.length} drawings, ${await painted(page, x)}`);
  await rec(page);
  w.rows = QROWS.filter((r) => !GO.includes(r.n)).map((r) => ({ ...r, block: r.block === 2 ? 1 : r.block }));
  const y = expectField(w.rows, f.w, f.h);
  await page.waitForFunction((h) => document.querySelector('.mm-ves canvas').dataset.hash === h && document.querySelector('.mm-ves canvas').dataset.moving === 'false', y.hash, { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(600);
  const g = (await tape(page)).f;
  const last = sortOut(g.at(-1), y);
  const glide = g.filter((d) => sortOut(d, x).loose.length && sortOut(d, y).loose.length);
  const took = glide.length ? glide.at(-1).t - glide[0].t : 0;
  R.ok(took > 200 && last.loose.length === 0 && y.txs.every((t) => last.on.get(t.r.n) === t.n) && g.every((d) => d.q.length === y.grains && d.q.every((q) => q[0] >= 8 && q[1] >= x.rowY(x.grains))), `the next answer closes the gaps: the grains glide down inside the block (${took.toFixed(0)} ms), none flies`, `${last.loose.length} loose of ${g.at(-1).q.length}`);
  R.ok(w.blockReads.join() === String(H + 1), `one block read, the audit's own (${w.blockReads.join()})`);
  // every request since before the arrival, by path and query: what a new tip asks for once, and the rest at its tier's own pace
  const by = {};
  for (const [p, t] of (await page.evaluate(() => window.__rq)).filter(([, t]) => t >= t0)) (by[p.replace(/\/\d{6,}$/, '/<h>')] ??= []).push(t);
  const once = ['/api/xmr/block/<h>', '/api/xmr/blocks?limit=100', '/api/xmr/network'], alone = ['/api/feeds?src=blockattr', '/api/feeds?src=poolrecord&res=1m'], slow = ['/api/feeds?src=blockfees', '/api/feeds?src=blockrecord'], quick = ['/api/xmr/fees', '/api/xmr/mempool', '/api/xmr/mempool/queue', '/api/xmr/tip'];
  const pace = Object.fromEntries(Object.entries(by).map(([p, t]) => [p, t.length > 1 ? Math.floor(Math.min(...t.slice(1).map((v, i) => v - t[i]))) : null]));
  R.ok(Object.keys(by).sort().join() === [...once, ...alone, ...slow, ...quick].sort().join() && [...once, ...alone].every((p) => by[p].length === 1) && slow.every((p) => pace[p] >= 960) && quick.every((p) => pace[p] >= 480), `and no other request is made for it: ${once.length} once, as the tip's own, the names once, as their minute is over, the pool's record once, as the clock went on by over 90 s, and ${slow.length + quick.length} at their tier's pace (never within ${Math.min(...quick.map((p) => pace[p]))} and ${Math.min(...slow.map((p) => pace[p]))} ms)`, JSON.stringify(Object.fromEntries(Object.entries(by).map(([p, t]) => [p, `${t.length}× ${pace[p]}`]))));
  await ctx.close();
});
await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page);
  await pickFace(page, 'storm');
  await page.waitForTimeout(900);
  const f = await readField(page);
  await rec(page);
  await page.waitForTimeout(600);
  await land(page, w);
  await strokeOver(page);
  await page.waitForTimeout(700);
  const tp = await tape(page);
  // the bar: 58 px wide, 14 from the right; its lower half is the next block
  const inBar = (q) => q[0] > f.w - 73 && q[0] < f.w - 13 && q[1] > f.h / 2 - 2;
  const by = (d, is) => [0, 1, 2, 3].map((c) => d.q.filter((q) => q[2] === c && is(q)).length);
  const rest = by(tp.f[0], () => true), gone = by(tp.f.at(-1), () => true).map((n, c) => rest[c] - n);
  const most = tp.f.map((d) => by(d, inBar)).reduce((a, b) => (b.reduce((s, v) => s + v, 0) > a.reduce((s, v) => s + v, 0) ? b : a));
  const share = [1, 42 / 174, 1 / 4, 0];   // of each tier's weight, what the block took
  const near = (a) => a.every((n, c) => Math.abs(n / rest[c] - share[c]) < 0.02);
  const home = Math.max(...tp.f[0].q.map((q) => q[0]));
  const air = tp.f.filter((d) => d.q.some((q) => q[0] > home + 12 && !inBar(q)));
  const ms = air.length ? air.at(-1).t - air[0].t : 0;
  R.ok(by(tp.f[0], inBar).join() === '0,0,0,0' && near(most) && near(gone), `storm: the dots of the 4 mined transactions fly into the bar, all of them and no others (${most.join(' + ')} of ${rest.join(' + ')})`, `gone ${gone.join()}`);
  const full = tp.f.filter((d) => by(d, inBar).reduce((a, v) => a + v, 0) > 0);
  R.ok(ms > 300 && full.length > 0 && full.at(-1).t - tp.end > -300 && full.at(-1).t - tp.end < 200, `they are seen on the way (${ms.toFixed(0)} ms), and are in as the stroke ends (${(full.at(-1)?.t - tp.end).toFixed(0)} ms after it)`);
  R.ok(w.blockReads.join() === String(H + 1), `one block read, the audit's own (${w.blockReads.join()})`);
  await ctx.close();
});
await sect(async () => {
  // the queue answer loses them before the feed knows of the block; one more leaves without being mined
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page);
  // the clock first: while they wait, a jump of it would only age the answer
  await tick(page, w);
  await page.waitForTimeout(900);
  const f = await readField(page);
  const x = expectField(QROWS, f.w, f.h);
  await rec(page);
  w.rows = QROWS.filter((r) => ![...GO, 4].includes(r.n));
  const y = expectField(w.rows, f.w, f.h);
  await page.waitForFunction(() => document.querySelector('[data-mm-f="foot"]').textContent.includes('7 pending'), null, { timeout: 4000 });
  await page.waitForTimeout(1500);
  const a = (await tape(page)).f;
  const rest = sortOut(a.at(-1), x);
  R.ok(a.length > 1 && a.every((d) => String(d.q) === String(a[0].q)) && rest.loose.length === 0 && a[0].q.length === x.grains && await says(page, '5 left · waiting for the block') === '5 left · waiting for the block',
    `transactions that leave the pool wait at their seats: ${a.length} drawings, all the same; nothing fades and nothing flies before a block says so`, `${a.length} drawings, ${rest.loose.length} loose, ${a.map((d) => d.q.length).join()}`);
  await rec(page);
  await land(page, w);
  await strokeOver(page);
  await settled(page);
  const tp = await tape(page);
  const o = flight(tp, y, await slabAt(page));
  const M = grainsOf(x, GO);
  const seats = (ns) => x.txs.filter((t) => ns.includes(t.r.n)).flatMap((t) => Array.from({ length: t.n }, (_, i) => x.seat(t.start + i)));
  const go = tp.f.find((d) => String(d.q) !== String(tp.f[0].q));
  const from = go ? seats(GO).filter((s) => go.q.some((q) => Math.hypot(q[0] - s[0], q[1] - s[1]) < 7)).length / M : 0;
  const out = Math.max(...tp.f.map((d) => d.q.filter((q) => q[0] < 8 || q[1] < x.rowY(x.grains)).length));
  const four = new Set(seats([4]).map(String));
  const thin = tp.f.filter((d) => d.q.some((q) => q[3] < 0.5 && four.has(`${q[0]},${q[1]}`)));
  const fade = thin.length ? thin.at(-1).t - thin[0].t : 0;
  const end = sortOut(tp.f.at(-1), y);
  R.ok(from > 0.95 && out === M && thin.length > 0 && fade < 250 && end.loose.length === 0 && y.txs.every((t) => end.on.get(t.r.n) === t.n), `then the ${fI(M)} grains of the 4 mined ones fly from those seats, the one that merely left fades where it is, within a third of a second, and the rest settles`, `${said(o)} · ${(from * 100).toFixed(0)} % of the old seats · ${out} out of the block · below half strength for ${fade.toFixed(0)} ms · ${end.loose.length} loose at the end`);
  R.ok(o.to < 40 && inTime(o), `and land on the slab as the stroke ends (${said(o)})`);
  await ctx.close();
});
await sect(async () => {
  const w = world({ noList: true });
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page);
  await page.waitForTimeout(900);
  const f = await readField(page);
  const x = expectField(QROWS, f.w, f.h);
  await rec(page);
  await land(page, w);
  await page.waitForTimeout(2600);
  const fr = (await tape(page)).f.map((d) => sortOut(d, x));
  R.ok(w.blockReads.length === 1 && fr.length > 3 && fr.every((d) => d.loose.length === 0 && x.txs.every((t) => d.on.get(t.r.n) === t.n)), `a block whose list does not come: in all ${fr.length} drawings every grain is on its seat`);
  await ctx.close();
});
await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page);
  await pickFace(page, 'tiles');
  await page.waitForTimeout(900);
  const tileOf = (f) => pixels(page, [[f.w / 80, 46 + 30], [f.w * 14.5 / 40, 46 + 30]]);
  const f = await readField(page);
  await rec(page);
  w.rows = QROWS.slice(0, -1);
  await page.waitForFunction(() => document.querySelector('[data-mm-f="foot"]').textContent.includes('11 pending'), null, { timeout: 4000 });
  await page.waitForTimeout(900);
  const one = ranFor((await tape(page)).ts);
  const a = await tileOf(f);
  await rec(page);
  await land(page, w);
  await page.waitForTimeout(2300);
  const four = ranFor((await tape(page)).ts);
  const b = await tileOf(f);
  R.ok(a.every(lit) && !lit(b[0]) && lit(b[1]) && (await readField(page)).ds.moving === 'false', 'tiles: the mined ones are gone after the arrival, the others stand', JSON.stringify({ a, b }));
  R.ok(one > 120 && one < 550 && four > one + 250 && four < 1000, `they cross-fade: 0.24 s when one leaves, 0.7 s when more than three do (${one.toFixed(0)} and ${four.toFixed(0)} ms)`);
  await ctx.close();
});

await sect(async () => {
  // what comes in pours from the mouth to its own seats
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page);
  await page.waitForTimeout(900);
  const f = await readField(page);
  await rec(page);
  w.rows = [...QROWS, ...rowsOf(3, null, 301, 20_000, 20_000, 'slow')];
  const y = expectField(w.rows, f.w, f.h);
  await page.waitForFunction((h) => document.querySelector('.mm-ves canvas').dataset.hash === h, y.hash, { timeout: 4000 }).catch(() => {});
  await settled(page);
  await page.waitForTimeout(600);
  const fr = (await tape(page)).f.map((d) => sortOut(d, y));
  const air = fr.filter((d) => d.loose.length), last = fr.at(-1);
  const old = QROWS.every((r) => fr.every((d) => d.on.get(r.n) === r.w / 100));
  R.ok(air.length > 5 && air[0].loose.length === 600 && air[0].loose.every((q) => q[1] < 34) && old && last.loose.length === 0 && last.on.get(303) === 200, `new transactions pour in from the mouth to their own seats (${(air.at(-1)?.t - air[0]?.t).toFixed(0)} ms), and nothing else stirs`, `${air[0]?.loose.length} from y ${Math.min(...(air[0]?.loose ?? []).map((q) => q[1]))} to ${Math.max(...(air[0]?.loose ?? []).map((q) => q[1]))}, ${last.loose.length} loose at the end`);
  await ctx.close();
});

R.group('§16 · every state of the pool, in the vessel');
const cellSays = async (page) => { const f = await readField(page); return { face: f.face, words: f.t.words ?? null, foot: f.t.foot, queue: f.t.queue, grains: f.t.grains, state: f.t.state ?? null, hash: f.t.hash, lines: ['lip', 'collar', 'end', 'rest', 'mark'].filter((k) => k in f.t).join(), bar: f.bar.length, tick: f.tick !== null, hatch: f.label.split(': ').slice(1).join(': ').slice(0, 60) }; };
const NO_POOL = '— of — median · — full · — pending';
for (const [name, over, words] of [['loading', { queue: 'silent' }, 'reading the pool'], ['unlisted', { queue: 'unlisted' }, 'the node gave no pool list'], ['failed', { queue: 'malformed' }, 'the pool read failed']]) await sect(async () => {
  const { ctx, page } = await open(world(over));
  await page.waitForFunction((w) => document.querySelector('[data-mm-f="words"]')?.textContent === w, words, { timeout: 8000 }).catch(() => {});
  const s = await cellSays(page);
  R.ok(s.face === 'none' && s.words === words && s.queue === words && s.foot === NO_POOL && s.grains === '—' && s.hash === 'draw —' && s.lines === '' && s.state === null && s.bar === 0 && !s.tick && s.hatch === words, `${name}: an empty vessel says "${words}", the foot is em-dashes, no bar`, JSON.stringify(s));
  await ctx.close();
});
await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page);
  await page.waitForTimeout(600);
  const hash = (await readField(page)).ds.hash;
  w.queue = 'malformed';
  await again(page);
  await page.clock.setFixedTime((T0 + 45) * 1000);
  await page.waitForFunction(() => document.querySelector('[data-mm-f="queue"]')?.textContent === 'the pool read failed · pool list 45 s old', null, { timeout: 8000 });
  const f = await readField(page);
  R.ok(f.held === '1' && f.t.mark === 'pool list 45 s old' && f.t.queue === 'the pool read failed · pool list 45 s old' && f.ds.hash === hash && await painted(page, expectField(QROWS, f.w, f.h)) === ALL && f.t.foot.startsWith('415.0 KB of 300.0 KB'), `held: the last good answer stays, marked "${f.t.mark}"`, JSON.stringify(f.t));
  await pickFace(page, 'storm');
  await page.waitForTimeout(300);
  const quiet = await says(page, 'still · settled');
  R.ok((await readField(page)).ds.moving === 'false' && quiet === 'still · settled', 'held: the storm stands still', quiet);
  await page.clock.setFixedTime((T0 + 160) * 1000);
  await page.waitForFunction(() => document.querySelector('[data-mm-f="words"]')?.textContent === 'no pool list for over 150 s', null, { timeout: 8000 }).catch(() => {});
  const s = await cellSays(page);
  R.ok(s.face === 'none' && s.foot === NO_POOL && s.lines === '' && s.bar === 0 && !s.tick, 'expired: an empty vessel says so, and no figure is left behind', JSON.stringify(s));
  await ctx.close();
});
await sect(async () => {
  const w = world({ queue: 'nomodel' });
  const { ctx, page } = await open(w);
  await page.waitForFunction(() => /no model/.test(document.querySelector('[data-mm-f="words"]')?.textContent ?? ''), null, { timeout: 15_000 });
  const s = await cellSays(page);
  R.ok(s.face === 'none' && s.words === 'no model · the node reported no block weight limit' && s.lines === '' && s.grains === '—' && s.foot === '415.0 KB of — median · — full · 12 pending' && s.bar === 0 && !s.tick, 'no model: the words, no lip, no collar, no grains; what is pending is still counted', JSON.stringify(s));
  w.queue = 'ok';
  w.rows = [];
  await page.waitForFunction(() => document.querySelector('[data-mm-f="words"]')?.textContent === 'nothing pending' && document.querySelector('[data-mm-f="state"]'), null, { timeout: 6000 }).catch(() => {});
  const e = await cellSays(page);
  R.ok(e.face === 'block' && e.words === 'nothing pending' && e.foot === '0.0 KB of 300.0 KB median · 0% full · 0 pending' && e.queue === 'live' && e.grains === '0' && e.lines === 'lip,collar' && e.bar === 0 && e.tick && e.state === 'still · settled', 'empty pool: "nothing pending", a measured 0 KB and 0 %, not a missing one', JSON.stringify(e));
  w.rows = QROWS;
  w.unlisted = 30;
  w.complete = false;
  await page.waitForFunction(() => /42 pending/.test(document.querySelector('[data-mm-f="foot"]')?.textContent ?? ''), null, { timeout: 6000 });
  await settled(page);
  const c = await cellSays(page);
  R.ok(c.face === 'block' && c.words === null && c.grains === '4,150' && c.queue === 'first 12 of 42 listed · pool list: read in part' && c.lines.includes('rest'), `cut and partial: the listed part is drawn, with the page's own note ("${c.queue}")`, JSON.stringify(c));
  await ctx.close();
});

R.group('§17 · animation frames — none once settled, hidden, off screen or reduced');
await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page);
  await calm(page);
  await count(page);
  await page.waitForTimeout(900);
  const block = await frames(page, 1500);
  // something to pour: the counter must be able to count
  w.rows = [...QROWS, ...rowsOf(3, null, 301, 20_000, 20_000, 'slow')];
  await page.waitForFunction(() => document.querySelector('.mm-ves canvas').dataset.moving === 'true', null, { timeout: 4000 }).catch(() => {});
  const word = await says(page, 'pouring');
  const pour = await frames(page, 700);
  await settled(page);
  const after = await frames(page, 1200);
  R.ok(block.raf === 0 && block.draw <= 4 && pour.raf > 5 && word === 'pouring' && after.raf === 0 && after.draw <= 4, `block: no frame once settled (${block.raf}), frames while grains pour (${pour.raf} in 0.7 s), none again after (${after.raf})`, JSON.stringify({ block, pour, word, after }));
  // hidden while grains still pour
  w.rows = [...w.rows, ...rowsOf(3, null, 311, 20_000, 19_000, 'slow')];
  await page.waitForFunction(() => document.querySelector('.mm-ves canvas').dataset.moving === 'true', null, { timeout: 4000 }).catch(() => {});
  await setHidden(page, true);
  await page.waitForTimeout(100);
  const mid = await frames(page, 700);
  const sz = await readField(page);
  const seats = await painted(page, expectField(w.rows, sz.w, sz.h));
  await setHidden(page, false);
  R.ok(mid.raf === 0 && seats === w.rows.map((r) => r.n).join(), `hidden while grains pour: no frame (${mid.raf}), and every grain is on its seat`, `${JSON.stringify(mid)} ${seats}`);
  await pickFace(page, 'tiles');
  await settled(page);
  const tiles = await frames(page, 1200);
  R.ok(tiles.raf === 0 && tiles.draw <= 4, `tiles: no frame once settled (${tiles.raf})`, JSON.stringify(tiles));
  await pickFace(page, 'storm');
  const storm = await frames(page, 2000);
  R.ok(storm.raf > 10 && storm.draw > 10 && storm.draw <= 62, `storm: it runs, at no more than 30 drawn frames a second (${storm.draw} in 2 s)`, JSON.stringify(storm));
  await setHidden(page, true);
  await page.waitForTimeout(200);
  const hid = await frames(page, 1500);
  R.ok(hid.raf === 0 && hid.draw <= 1, `hidden tab: the storm stops (${hid.raf})`, JSON.stringify(hid));
  await setHidden(page, false);
  await page.waitForTimeout(200);
  const back = await frames(page, 800);
  R.ok(back.draw > 4, `visible again: it goes on (${back.draw} in 0.8 s)`);
  await ctx.close();
});
await sect(async () => {
  // a phone, where the cell starts below the fold
  const w = world();
  const { ctx, page } = await open(w, { width: 390, height: 420 });
  await ready(page); await cellReady(page);
  await calm(page);
  await count(page);
  await page.evaluate(() => document.querySelector('[data-mm-face="storm"]').click());
  await page.waitForTimeout(500);
  const off = await frames(page, 1500);
  const word = await says(page, 'paused · off-screen');
  const top = await page.$eval('.mm-ves', (e) => e.getBoundingClientRect().top);
  R.ok(top > 420 && off.raf === 0 && off.draw <= 4 && word === 'paused · off-screen', `off screen: no frame (${off.raf}), and it says "${word}"`, JSON.stringify({ top, off }));
  // new transactions while nobody looks, in the two faces that would pour or fade
  const busy = [];
  for (const [i, face] of ['block', 'tiles'].entries()) {
    await page.evaluate((face) => document.querySelector(`[data-mm-face="${face}"]`).click(), face);
    const { raf: a } = await counted(page);
    w.rows = [...(w.rows ?? QROWS), ...rowsOf(3, null, 301 + i * 10, 20_000, 20_000 - i, 'slow')];
    await page.waitForFunction((n) => document.querySelector('[data-mm-f="foot"]').textContent.includes(` ${n} pending`), w.rows.length, { timeout: 4000 });
    await page.waitForTimeout(500);
    busy.push(await page.evaluate(() => window.__fr.raf) - a);
  }
  R.ok(busy.join() === '0,0', `off screen: new transactions cost no frame in block or tiles (${busy.join()})`);
  await page.evaluate(() => document.querySelector('[data-mm-face="storm"]').click());
  await page.$eval('.mm-ves', (e) => e.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(400);
  const on = await frames(page, 800);
  R.ok(on.draw > 4, `scrolled into view: it runs (${on.draw} in 0.8 s)`);
  await ctx.close();
});
await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w, { reduce: true });
  await ready(page); await cellReady(page);
  await count(page);
  const hash = (await readField(page)).ds.hash;
  const B = await open(world(), { reduce: true });
  await cellReady(B.page);
  const same = [];
  const shot = (p) => p.$eval('.mm-ves canvas', (e) => e.toDataURL());
  for (const f of FACES) {
    await pickFace(B.page, f);
    await pickFace(page, f);
    await page.waitForTimeout(200);
    const n = await frames(page, 700);
    await says(page, f === 'tiles' ? 'tiles · fee order' : 'still · reduced motion');
    const s = await readField(page);
    R.ok(n.raf === 0 && n.draw <= 3 && s.ds.moving === 'false' && s.t.state === (f === 'tiles' ? 'tiles · fee order' : 'still · reduced motion'), `reduced motion, ${f}: one still drawing ("${s.t.state}", ${n.raf} frames)`, JSON.stringify(n));
    same.push(await shot(page) === await shot(B.page));
  }
  await B.ctx.close();
  R.ok(same.join() === 'true,true,true', 'two loads of one answer give the same picture, pixel for pixel, in each face', same.join());
  await pickFace(page, 'block');
  const f = await readField(page);
  const x = expectField(QROWS, f.w, f.h);
  const { raf: a } = await counted(page);
  // no more answers: the arrival alone has to redraw it
  await tick(page, w);
  w.queue = 'malformed';
  w.head = H + 1;
  await page.waitForFunction((h) => document.querySelector(`.mm-rib > .mm-it[data-key="${h}"][data-kind="mined"]`), H + 1, { timeout: 8000 });
  await page.waitForTimeout(900);
  const seats = await painted(page, x);
  const b = await page.evaluate(() => window.__fr.raf);
  const d = (await readField(page)).ds;
  R.ok(seats === LEFT && b - a === 0 && d.hash === hash, `reduced motion: an arrival replaces the drawing, and nothing flies (${b - a} frames)`, `${seats} ${JSON.stringify(d)}`);
  w.queue = null;
  w.rows = [...QROWS.filter((r) => !GO.includes(r.n)), ...rowsOf(3, null, 301, 20_000, 20_000, 'slow')];
  const y = expectField(w.rows, f.w, f.h);
  await page.waitForFunction((h) => document.querySelector('.mm-ves canvas').dataset.hash === h, y.hash, { timeout: 4000 }).catch(() => {});
  const c = await page.evaluate(() => window.__fr.raf);
  R.ok(await painted(page, y) === w.rows.map((r) => r.n).join() && c - b === 0, `reduced motion: new transactions stand on their seats at once (${c - b} frames)`, await painted(page, y));
  await ctx.close();
});

R.group('§18 · the labels — 12 px, 4.5:1, in the vessel, off one another');
const SIZES = [[1440, 900, 1], [1280, 800, 1], [1136, 800, 1], [1000, 900, 1], [390, 844, 2], [320, 640, 2]];
// three at a time: nothing here is timed
for (const three of [SIZES.slice(0, 3), SIZES.slice(3)]) await Promise.all(three.map(([width, height, dpr]) => sect(async () => {
  const w = world({ rows: HEAVY });
  const { ctx, page } = await open(w, { width, height, dpr });
  await cellReady(page);
  const bad = [];
  let n = 0, min = 99, seen = 0, tips = 0;
  const walk = async (name) => {
    for (const f of FACES) {
      await pickFace(page, f);
      await page.waitForTimeout(120);
      // the pointer's line too, over the lowest grain or tile
      await page.locator('.mm-ves').evaluate((e) => e.scrollIntoView({ block: 'center' }));
      const V = await page.locator('.mm-ves').boundingBox();
      await page.mouse.move(V.x + 22, V.y + V.height - 14);
      await page.waitForTimeout(40);
      const c = await labelCheck(page);
      if (c.tip) tips++;
      await page.mouse.move(1, 1);
      n += c.n; min = Math.min(min, c.min); seen += c.labels.length;
      for (const k of ['small', 'low', 'out', 'clash']) if (c[k].length) bad.push(`${name}/${f} ${k}: ${c[k].slice(0, 2).join(' | ')}`);
      if (c.heads || c.page > 0) bad.push(`${name}/${f} past the edge`);
      if (process.env.MM_SHOT_DIR) await page.locator('.mm-proj').screenshot({ path: join(process.env.MM_SHOT_DIR, `field-${width}-${name}-${f}.png`) });
    }
  };
  await walk('over');
  const till = (t) => page.waitForFunction((t) => document.querySelector('[data-mm-f="foot"]').textContent.includes(t), t, { timeout: 6000 });
  w.rows = QROWS; await till(' 12 pending'); await walk('plain');
  w.rows = []; await till(' 0 pending'); await walk('empty');
  w.rows = [...HEAVY, ...rowsOf(420, null, 3001, 5000, 90_000, 'slow')]; w.median = 600_000; await till(' 630 pending'); await walk('deep');
  w.rows = HEAVY; w.median = undefined; w.unlisted = 40; w.complete = null; await till(' 250 pending'); await walk('cut');
  w.queue = 'malformed';
  await again(page);
  await page.clock.setFixedTime((T0 + 149) * 1000);
  await page.waitForSelector('[data-mm-f="mark"]', { timeout: 8000 });
  await walk('held');
  R.ok(seen > 40 && tips >= 10 && bad.length === 0, `${width}px: over six states and three faces, ${n} texts are ≥ 12 px and ≥ 4.5:1 (lowest ${min.toFixed(2)}), and ${seen} vessel labels and ${tips} pointer lines are whole and inside, the labels apart`, bad.slice(0, 6).join(' · '));
  await ctx.close();
})));

/* ══ §11 · hygiene ════════════════════════════════════════════════════════ */
R.group('§11 · hygiene over every `?mm=1` load');
await sect(async () => {
  const foreign = LOGS.flatMap((l) => l.reqs).filter((u) => !u.startsWith('data:') && !u.startsWith('blob:') && new URL(u).origin !== ORIGIN);
  R.ok(LOGS.length >= 9 && foreign.length === 0, `no request to another host across ${LOGS.length} loads`, [...new Set(foreign)].slice(0, 3).join(' '));
  const errs = LOGS.flatMap((l) => [...l.errors.map((e) => `pageerror ${l.qs}: ${e}`), ...l.console.filter((c) => c.type === 'error').map((c) => `${l.qs}: ${c.text}`)]);
  R.ok(errs.length === 0, `no console error and no page error (${errs.length})`, errs.slice(0, 3).join(' | '));
  // Production React words a mismatch as "Minified React error #418" (and its neighbours), so the text test
  // covers both forms, and the boot record each load kept is read as well.
  const hyd = LOGS.flatMap((l) => l.console).filter((c) => /hydrat|did not match|server rendered|Minified React error #4(18|19|2[0-5])/i.test(c.text)).map((c) => c.text);
  const boots = LOGS.filter((l) => !(l.boot?.mode === 'render' && l.boot.recoverable.length === 0)).map((l) => `${l.qs}: ${JSON.stringify(l.boot).slice(0, 160)}`);
  R.ok(hyd.length === 0 && boots.length === 0, `no hydration warning and nothing recovered on any of ${LOGS.length} loads`, [...hyd, ...boots].slice(0, 2).join(' | '));
});

await browser.close();
process.exit(R.finish());
