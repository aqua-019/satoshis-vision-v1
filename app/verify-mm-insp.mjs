/* verify-mm-insp.mjs — browser gate for what MM-4 (XMRIRISH-20261222-36) added to the
   MoneroMempool page: the inspector, who mined each block, and the three
   flaws it took out of the page's reads.
   Run against a served build:  node scripts/serve-dist.mjs & npm run wait-preview && node verify-mm-insp.mjs

   Sections:
     §1  what opens it — everything that does, by mouse, by touch and by keyboard, at four widths
     §2  it stays put — what comes in moves neither its scroll position nor the focus
     §3  the frame — a column, a panel over the edge, a sheet above the bar with the words; what it may hide, and what may not hide it
     §4  who mined it — a mark and words for each kind of evidence; a claim never looks like a proof
     §5  a proof to check — one read, once it is opened, and no key that is not public
     §6  a mined block — what nobody recorded is an em-dash; it is read once
     §7  the mosaic — what was seen pending, and the rest of the block's weight
     §8  a projected block — the model's own figures, for a cut list too
     §9  a transaction — opening one that is on the page sends nothing
     §10 privacy — no id in the title, storage or the console, whatever is opened
     §11 the funnel — drawn from what it is given, every strand alike, still when nobody looks
     §12 several blocks at once — every transaction flies to its own slab
     §13 one node's height, twelve too high — nothing is counted from it
     §14 first sightings — a time that was known stays known
     §15 every state in its own words, in each of the three views, at two widths
     §16 type, contrast, controls, the Tab key
     §17 the address and the history — what an address names is opened; an opened block is written there, a transaction never
     §18 hygiene over every load

   The world and the page helpers are shared (`verify-mm-page.mjs`). All ids, keys, addresses
   and pools are made up.

   WHAT THIS GATE CANNOT SEE: what the pure functions decide for inputs that no fixture here
   has, such as every pair of evidence (verify-mm-model does that); whether it looks right
   (done by rendering and looking); and what the site's own server logs of a lookup. */

import {
  ORIGIN, H, SP, T0, id, hex, hashOf, blockOf, txIn, coinbaseOf, coinbaseIn, keyOf, ADDRESS, sourceOf, claimRow, QROWS, world, fI, R, boot, LOGS, open, ready, sect, MM_TEXT,
  readRibbon, readField, cellReady, settled, setHidden, expectField, rec, tape, sortOut, painted, rowsOf, strokeOver, browser, same, text, told, reads, answers,
  again, at, row, laneSays, press, calm, shut, faults, slab, BOX, FOUND, facts, gone, escape, pick, find, asking, poolTx, weightsOf, alike, tiersAt, pause, done, promise, section, alone, moving, runAll,
} from './verify-mm-page.mjs';

await boot('verify-mm-insp');

const RIB = '.mm-rib [data-stop][tabindex="0"]', FIELD = '[data-mm-field-open]', TILES = '[data-mm-pic="tiles"]', ASK = '[data-mm-ask="tx"]';
const fig = (k) => `[data-mm-insp] [data-mm-i="${k}"]`;
/** What it shows: [kind, heading, the number of its id, whether the heading has the focus]. */
const shown = (page) => page.evaluate(() => {
  const e = document.querySelector('[data-mm-insp]'), h = e?.querySelector('[data-mm-heading]');
  return [e?.dataset.mmInsp ?? null, h?.textContent.trim().replace(/\s+/g, ' ') ?? null, parseInt(e?.querySelector('[data-mm-i="id"]')?.textContent.slice(0, 8), 16) || null, !!h && document.activeElement === h];
});
/** …once its heading is `title`, or what it shows instead. */
const shows = async (page, title, ms = 3000) => {
  await page.waitForFunction((t) => document.querySelector('[data-mm-insp]:not([data-mm-insp="rest"]) [data-mm-heading]')?.textContent.trim().replace(/\s+/g, ' ') === t, title, { timeout: ms }).catch(() => {});
  return shown(page);
};
/** What is scrolled around the page. Those boxes hide what they cut off, so nobody can scroll them back. */
const strayed = (page) => page.evaluate(() => {
  const out = [];
  for (let e = document.querySelector('.mm').parentElement; e !== document.documentElement; e = e.parentElement) if (e.scrollTop || e.scrollLeft) out.push(`${e.className || e.tagName} ${e.scrollLeft}, ${e.scrollTop}`);
  return out;
});
/** Scrolls the page, and nothing around it, until `sel` is `y` px from the top of the window. */
const to = (page, sel, y) => page.$eval(sel, (e, y) => { const by = e.getBoundingClientRect().top - y; document.querySelector('.mm').scrollBy(0, by); scrollBy(0, by); }, y);
/** Presses a button that may not be ready: a mouse of Playwright's waits until it is. */
const enter = async (page, sel) => { await page.focus(sel); await page.keyboard.press('Enter'); };
/** The audit marks under these slabs: whose they are, and what they say. */
const audits = (page, hs) => page.evaluate((hs) => hs.map((h) => { const e = document.querySelector(`.mm-rib [data-key="${h}"] [data-mm-audit]`); return e && `${e.dataset.mmAudit} ${e.textContent.trim().replace(/\s+/g, ' ')}`; }), hs);
/** Three transactions that only block H's own list names. */
const LISTED = [901, 902, 903].map(id);

/* ══ §1 · what opens it ═══════════════════════════════════════════════════ */
const NEXT = `Next block #${fI(H + 1)}`, SECOND = `Projected block +2 #${fI(H + 2)}`;
section('§1 · what opens it — each thing by mouse, by touch and by keyboard, at four widths', ...[[1760, 900], [1440, 900], [1000, 900], [390, 844]].map(([width, height]) => async () => {
  const w = world({ mined: { [H]: LISTED }, known: { [`tx/${LISTED[0]}`]: txIn(LISTED[0], H) } });
  const { ctx, page } = await open(w, { width, height, touch: true });
  await ready(page); await cellReady(page); await settled(page);
  await press(page, `${row(101)} [data-mm-act]`);
  let way = 'keys';
  /** Presses `sel`. By keyboard: from the Tab stop that leads to it, with `ks`. */
  const on = (sel, stop = sel, ...ks) => async () => {
    if (way !== 'keys') return page[way === 'mouse' ? 'click' : 'tap'](sel);
    if (await page.$eval(stop, (e) => e.tabIndex) !== 0) throw new Error(`${stop} is no stop for the Tab key`);
    await page.focus(stop);
    for (const k of [...ks, 'Enter']) await page.keyboard.press(k);
  };
  /** Presses a transaction in the field; what it must be is read off the line that the pointer or the arrow keys show. */
  const inField = (face) => async () => {
    await press(page, `[data-mm-face="${face}"]`);
    await page.waitForFunction((f) => document.querySelector('.mm-ves canvas').dataset.face === f, face, { timeout: 3000 });
    await to(page, '.mm-ves', 120);
    const said = () => page.$eval('.mm-tip', (e) => (e.hidden ? null : parseInt(e.textContent.slice(0, 8), 16)));
    if (way === 'keys') {
      await page.focus(FIELD);
      for (const k of ['Home', 'ArrowRight', 'ArrowRight']) await page.keyboard.press(k);
      const n = await said();
      await page.keyboard.press('Enter');
      return n;
    }
    const b = await page.locator('.mm-ves').boundingBox();
    for (let i = 0; i < 200; i++) {
      const x = b.x + b.width * (0.1 + 0.8 * ((i * 0.37) % 1)), y = b.y + b.height * (0.95 - 0.8 * ((i * 0.61) % 1));
      await page.mouse.move(x, y);
      const n = await said();
      if (n === null) continue;
      await (way === 'mouse' ? page.mouse.click(x, y) : page.touchscreen.tap(x, y));
      return n;
    }
    return null;
  };
  const find = async () => {
    await page.fill(BOX, id(102));
    await page.press(BOX, 'Enter');
    // it brings the row into view and gives it the focus; `open` is beside the answer
    await page.waitForFunction((r) => document.querySelector('[data-mm-find-open]') && document.activeElement === document.querySelector(r), row(102), { timeout: 3000 });
    await on('[data-mm-find-open]')();
  };
  const block = `Block ${fI(H - 1)} hardening`, newest = `Block ${fI(H)} hardening`;
  // [name, how it is opened, its heading, its number where it is a transaction, what has the focus after it is closed]
  const things = [
    ['a mined slab', on(slab(H - 1), RIB, 'Home', 'ArrowRight', 'ArrowRight', 'ArrowRight'), block, null, slab(H - 1)],
    ['the projected slab', on(slab(H + 1), RIB, 'Home', 'ArrowRight'), NEXT, null, slab(H + 1)],
    ['the queued slab', on(slab(H + 2), RIB, 'Home'), SECOND, null, slab(H + 2)],
    ['a cell of the forecast', on('[data-mm-fc="2"] [data-stop]', '[data-mm-fc] [data-stop][tabindex="0"]', 'Home', 'ArrowRight'), SECOND, null, '[data-mm-fc="2"] [data-stop]'],
    ['a grain', inField('block'), 'Pending', 'said', FIELD],
    ['a cluster', inField('storm'), 'Pending', 'said', FIELD],
    ['a tile of the field', inField('tiles'), 'Pending', 'said', FIELD],
    ['a row of the table', on(`${row(2)} .mm-c-id`, '[data-mm-row][tabindex="0"]', 'Home', 'ArrowDown'), 'Pending', 2, row(2)],
    ['an id in the lane', on('[data-mm-lane-open]'), 'Pending tracked 1', 101, '[data-mm-lane-open]'],
    ["find's answer", find, 'Pending', 102, '[data-mm-find-open]'],
    ['a listed transaction', async () => { await press(page, slab(H)); await page.waitForSelector('[data-mm-i-tx]'); await on('[data-mm-i-tx]')(); }, 'Mined', 901, slab(H)],
    ['its `mined in`', async () => { await press(page, slab(H)); await page.waitForSelector('[data-mm-i-tx]'); await press(page, '[data-mm-i-tx]'); await page.waitForSelector('[data-mm-i-block]'); await on('[data-mm-i-block]')(); }, newest, null, slab(H)],
    ['a tile of a projected block', async () => { await press(page, slab(H + 1)); await page.waitForSelector(`[data-mm-insp="next"] ${TILES}`); await on(`[data-mm-insp="next"] ${TILES} i[data-id="${id(3)}"]`, `[data-mm-insp="next"] ${TILES}`, 'Home', 'ArrowRight', 'ArrowRight')(); }, 'Pending', 3, slab(H + 1)],
    ...(width >= 1700 ? [['a tile of the column at rest', on(`${TILES} i[data-id="${id(3)}"]`, TILES, 'Home', 'ArrowRight', 'ArrowRight'), 'Pending', 3, `[data-mm-insp="rest"] ${TILES}`]] : []),
  ];
  for (way of ['keys', 'mouse', 'touch']) {
    const bad = [];
    for (const [name, go, title, n, back] of things) {
      try {
        const it = n === 'said' ? await go() : (await go(), n), head = it === 101 ? 'Pending tracked 1' : title;
        const want = [n !== null ? 'tx' : /^Block/.test(title) ? 'block' : 'next', head, it ?? (n && 'nothing under the pointer'), true];
        const got = await shows(page, head);
        if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${name}: ${JSON.stringify(got)} for ${JSON.stringify(want)}`);
        if (way === 'keys') await page.keyboard.press('Escape'); else await page[way === 'mouse' ? 'click' : 'tap']('[data-mm-close]');
        await gone(page);
        const now = await page.evaluate((s) => [document.activeElement.matches(s), document.activeElement.outerHTML.slice(0, 90)], back);
        if (!now[0]) bad.push(`${name}: closed, and the focus is on ${now[1]}`);
      } catch (e) { bad.push(`${name}: ${String(e.message).split('\n')[0]}`); await press(page, '[data-mm-close]').catch(() => {}); }
    }
    R.ok(bad.length === 0, `${width} px, by ${{ keys: 'keyboard', mouse: 'mouse', touch: 'touch' }[way]}: ${things.length} things open what they say; its heading gets the focus, and closing gives it back to what was pressed`, bad.slice(0, 5).join(' | '));
  }
  // a block that is left before its answer has come is asked what it weighs when it is opened the next time
  const each = [[`block/${H - 1}`, `block/${H - 1}/weights`], [`block/${H}`, `block/${H}/weights`], [`tx/${LISTED[0]}`, `decoys/${LISTED[0]}`]];
  same([[...w.asked].sort(), each.map((p) => p.map((x) => w.asked.indexOf(x)).every((n, i, a) => !i || a[i - 1] < n))], [each.flat().sort(), [true, true, true]], `${width} px: all of that together asked for the two blocks and then what they weigh, and for the listed transaction and then the ages in its rings, once each, and for nothing that is on the page`);
  await ctx.close();
}));
section(null, async () => {
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page);
  const stops = await page.$$eval('[data-mm-fc]', (es) => es.map((e) => e.querySelector('[data-stop]')?.tabIndex ?? null));
  same(stops, [0, -1, null, null, null, null, null, null], 'the forecast is one stop for the Tab key, and its empty cells are no controls');
  await press(page, `${row(101)} [data-mm-act]`);
  const marked = () => page.$$eval('.mm [data-stop][aria-current]', (es) => es.map((e) => [e.dataset.stop, getComputedStyle(e).boxShadow.includes('inset')]));
  await press(page, slab(H - 1));
  const a = await marked();
  await press(page, slab(H + 1));
  const b = await marked();
  await escape(page);
  same([a, b, await marked()], [[[String(H - 1), true]], [[String(H + 1), true], ['1', true]], []], 'the slab of what is open is outlined, and so is its cell of the forecast; closed, neither is');
  // a row that is open is being read: no pointer is on the table, and the focus is in the inspector
  const rows = () => page.$$eval('[data-mm-row]', (es) => es.map((e) => parseInt(e.dataset.mmRow.slice(0, 8), 16)).join());
  const all = await rows();
  await press(page, row(3));
  await shows(page, 'Pending');
  w.rows = QROWS.filter((r) => r.n !== 5);
  await answers(page, w, 2);
  const held = [await rows(), await page.$eval('.mm-tw', (e) => e.dataset.mmHeld)];
  await escape(page);
  await page.evaluate(() => document.activeElement.blur());
  await page.waitForFunction(() => document.querySelector('.mm-tw').dataset.mmHeld === '0', null, { timeout: 3000 }).catch(() => {});
  same([held, await rows()], [[all, '1'], all.split(',').filter((n) => n !== '5').join()], 'the table holds still while its row is open, and catches up once that is closed and left');
  await ctx.close();
});

/* ══ §2 · it stays put ════════════════════════════════════════════════════ */
section('§2 · it stays put — what comes in changes its figures, not where it is scrolled to or what has the focus', ...[[1760, 900], [1440, 900], [800, 700], [390, 700]].map(([width, height]) => async () => {
  const w = world({ rows: rowsOf(60, 1, 1, 4000, 900_000, 'fast'), mined: { [H + 1]: [id(60)] } });
  const { ctx, page } = await open(w, { width, height });
  await ready(page);
  await to(page, '.mm-rib', 200);
  const stand = () => page.evaluate(() => [document.querySelector('[data-mm-body]').scrollTop, document.querySelector('.mm').scrollTop, scrollY, document.activeElement === window.__on]);
  const bad = [], lost = [];
  let least = Infinity;
  for (const [sel, control, key, change] of [
    [row(9), '[data-mm-copy="id"]', 'position', () => { w.rows = w.rows.slice(1); }],
    [slab(H + 1), TILES, 'txs', () => { w.rows = w.rows.slice(1); }],
    [slab(H - 1), '[data-mm-copy="curl"]', 'conf', async () => { await at(page, SP); w.head = H + 1; await page.waitForSelector(`.mm-rib [data-key="${H + 1}"][data-kind="mined"]`); }],
  ]) {
    await press(page, sel);
    await page.waitForSelector(`[data-mm-insp] ${control}`, { state: 'attached' });
    await page.$eval(`[data-mm-insp] ${control}`, (e) => { const d = e.closest('details'); if (d) d.open = true; e.focus({ preventScroll: true }); window.__on = e; document.querySelector('[data-mm-body]').scrollTop = 90; });
    const a = await stand(), was = (await facts(page))[key];
    least = Math.min(least, a[0]);
    await change();
    await answers(page, w, 2);
    const b = await stand(), is = (await facts(page))[key];
    if (String(a) !== String(b) || was === is) bad.push(`${sel}: ${a} / ${b} · ${was} / ${is}`);
    lost.push(...await strayed(page));
    await escape(page);
    lost.push(...await strayed(page));
  }
  R.ok(bad.length === 0 && least === 90 && lost.length === 0, `${width} px: answers come and a block comes while each of the three views is open: its figures change, it stays scrolled where it was, the focus stays on the same control, and neither the page nor anything around it is scrolled`, `${bad.join(' | ')} ${least} ${lost.join(' · ')}`);
  await ctx.close();
}));
section(null, async () => {
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page);
  const focus = () => page.evaluate(() => document.activeElement.dataset.stop ?? document.activeElement.tagName);
  // the oldest slab goes out of the ribbon when a block comes
  await press(page, slab(H - 10));
  await at(page, SP);
  w.head = H + 1;
  await page.waitForSelector(slab(H - 10), { state: 'detached', timeout: 5000 });
  const still = await shown(page);
  await escape(page);
  const ribbon = await page.$eval(RIB, (e) => e === document.activeElement);
  same([still[1], ribbon], [`Block ${fI(H - 10)} engraved`, true], 'what opened it is gone by the time it is closed: the focus goes to the ribbon');
  await press(page, slab(H));
  await page.focus(BOX);
  await escape(page);
  const stays = await focus();
  await press(page, slab(H));
  await page.keyboard.press('Control+k');
  await page.waitForSelector('[role="dialog"]');
  await page.keyboard.press('Escape');
  await page.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 3000 });
  same([stays, (await shown(page))[1]], ['INPUT', `Block ${fI(H)} hardening`], "a reader who has gone on to the find box keeps the focus there; and Escape in the site's own search closes that and not the inspector");
  const reload = async () => { await page.reload({ waitUntil: 'load' }); await ready(page); };
  await reload();
  const again = await shows(page, `Block ${fI(H)} hardening`);
  await press(page, row(1));
  await shows(page, 'Pending');
  await reload();
  same([again, await page.$('[data-mm-insp]')], [['block', `Block ${fI(H)} hardening`, null, true], null], 'a reload opens the block again that was open, for the address names it, and closes a transaction, which the address never names');
  await ctx.close();
});

/* ══ §3 · the frame ═══════════════════════════════════════════════════════ */
section('§3 · the frame — a column from 1,700 px, a panel from 700, a sheet below', ...[900, 640].map((height) => async () => {
  const w = world();
  const { ctx, page } = await open(w, { width: 1760, height });
  await ready(page);
  const frame = async (width) => {
    await page.setViewportSize({ width, height });
    return page.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const box = (s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r?.width ? { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: r.height } : null; };
      const mm = document.querySelector('.mm'), body = document.querySelector('[data-mm-body]');
      return { insp: box('[data-mm-insp]'), mm: box('.mm'), main: box('.mm-main'), head: window.__clear()[0], bar: box('.n-bar'), x: box('[data-mm-close]'), kind: document.querySelector('[data-mm-insp]')?.dataset.mmInsp ?? null,
        side: Math.max(document.documentElement.scrollWidth - innerWidth, getComputedStyle(mm).overflowX === 'visible' ? 0 : mm.scrollWidth - mm.clientWidth, body ? body.scrollWidth - body.clientWidth : 0) };
    });
  };
  const bad = [];
  /** The panel's own edges are whole pixels, the page's are not. */
  const near = (a, b) => Math.abs(a - b) <= 1;
  const is = async (width, name, fits) => {
    let f = await frame(width);
    // the page is told of its new size a moment after it has it
    for (let i = 0; i < 30 && !(fits(f) && f.side <= 0); i++) { await page.waitForTimeout(50); f = await frame(width); }
    if (!fits(f) || f.side > 0) bad.push(`${width} ${name}: ${JSON.stringify(f)}`);
  };
  for (const width of [1700, 1760, 2560]) await is(width, 'at rest', (f) => f.kind === 'rest' && f.insp.w === 480 && f.insp.r === f.mm.r && near(f.insp.t, f.head) && near(f.insp.b, f.mm.b) && f.main.r <= f.insp.l && !f.x);
  const rest = await text(page, '[data-mm-insp] [data-mm-heading]');
  for (const width of [1699, 1000, 390]) await is(width, 'closed', (f) => f.kind === null);
  await frame(1760);
  await press(page, slab(H - 1));
  for (const width of [2560, 1760, 1700]) await is(width, 'open', (f) => f.kind === 'block' && f.insp.w === 480 && f.main.r <= f.insp.l && f.x.w >= 24 && f.x.h >= 24);
  for (const width of [1699, 1440, 1000, 769]) await is(width, 'open', (f) => f.insp.w === 460 && f.insp.r === f.mm.r && near(f.insp.t, f.head) && near(f.insp.b, f.mm.b) && f.insp.b <= (f.bar ? f.bar.t : height) && f.main.r === f.mm.r && f.x.h >= 24);
  for (const width of [768, 700]) await is(width, 'open', (f) => f.insp.w === 460 && f.insp.r === f.mm.r && near(f.insp.t, Math.max(f.head, f.mm.t)) && near(f.insp.b, f.bar.t));
  for (const width of [699, 390, 320]) await is(width, 'open', (f) => f.insp.l === 0 && f.insp.r === width && near(f.insp.b, f.bar.t) && f.insp.h <= height * 0.76 + 0.5 && f.x.w >= 44 && f.x.h >= 44);
  R.ok(bad.length === 0, `window ${height} px high: 480 px beside the page's cells from 1,700 px, at rest and open; 460 px over its right edge from 700, under the header, as high as the page shows and never over the bar with the words; below that as wide as the window, at most 76 % of its height, above that bar, with a × of 44 px. Nothing scrolls sideways`, bad.slice(0, 3).join(' | '));
  await frame(1760);
  await escape(page);
  same([rest, await told(page, '[data-mm-insp="rest"] [data-mm-heading]', NEXT)], [NEXT, NEXT], `window ${height} px high: the column shows the next block at rest, and again after closing something`);
  // on a phone the window scrolls under it, and it stays where it is
  await frame(390);
  await press(page, slab(H - 1));
  const spots = await page.evaluate(async () => {
    const sheet = document.querySelector('[data-mm-insp]'), at = new Set(), up = new Set();
    for (const y of [0, 300, 600, 900, 1e6]) {
      const was = scrollY;
      scrollTo(0, y);
      // on a busy machine the browser tells of it frames later, and of several steps in one: the header knows it when this does
      if (scrollY !== was) await new Promise((r) => document.addEventListener('scroll', (e) => { if (e.target === document) r(); }, { capture: true }));
      up.add(document.documentElement.hasAttribute('data-up'));
      await Promise.all(sheet.getAnimations().map((x) => x.finished));
      const r = sheet.getBoundingClientRect();
      at.add(`${Math.round(r.top)} to ${Math.round(r.bottom)}`);
    }
    return { at: [...at], up: up.size };
  });
  R.ok(spots.at.length === 1 && spots.up === 2, `window ${height} px high: the sheet stays where it is while the page is scrolled under it, with the row of the header there and rolled up`, JSON.stringify(spots));
  await ctx.close();
}));
section(null, ...[[1760, 900], [1440, 900], [390, 844], [360, 740], [320, 640]].map(([width, height]) => async () => {
  // the site's notice that a feed is down lies over the first lines of the page, and so over a sheet that is as high as that
  const w = world();
  const { ctx, page } = await open(w, { width, height, touch: true });
  await ready(page);
  /** The px between the notice and the panel, how much of the × can be pressed, and where the panel begins. */
  const look = async (clear = true) => {
    const see = () => page.evaluate(() => {
      const r = (s) => document.querySelector(s)?.getBoundingClientRect(), x = r('[data-mm-close]'), p = r('[data-mm-insp]'), n = r('.degraded-banner');
      let free = 0;
      for (let i = 0; i < 100; i++) if (document.elementFromPoint(x.left + x.width * ((i % 10) + 0.5) / 10, x.top + x.height * (Math.floor(i / 10) + 0.5) / 10)?.closest('[data-mm-close]')) free++;
      return { free, apart: n ? Math.round(p.top - n.bottom) : null, top: Math.round(p.top) };
    });
    let s = await see();
    for (let i = 0; i < 40 && clear && !(s.free === 100 && (s.apart ?? 0) >= 0); i++) { await page.waitForTimeout(50); s = await see(); }
    return s;
  };
  const opened = async () => { await press(page, slab(H - 1)); await shows(page, `Block ${fI(H - 1)} hardening`); return look(); };
  const free = [await opened()];
  w.chain = 'down';
  await again(page, '/api/xmr/tip');
  await at(page, 150);
  await page.waitForSelector('.degraded-banner', { timeout: 8000 });
  free.push(await look());
  await page.tap('[data-mm-close]', { timeout: 2000 }).catch(() => {});
  const closed = await gone(page).then(() => true, () => false);
  free.push(await opened());
  // it scrolls away with a phone's page, and gives its place back
  await page.evaluate(() => scrollTo(0, 700));
  let away = width < 700 ? null : 0;
  for (let i = 0; i < 60 && away !== 0; i++) { await page.waitForTimeout(50); away = (await look()).top - free[0].top; }
  same([free.map((f) => f.free), free.slice(1).every((f) => f.apart >= 0), closed, away], [[100, 100, 100], true, true, 0], `${width} × ${height}: the site's notice that a feed is down covers nothing of it, whether it comes first or second: all of the × can be pressed, and closes it${width < 700 ? '; with the notice scrolled away the sheet is as high as before' : ''}`);
  await ctx.close();
}));
section(null, async () => {
  const w = world();
  const { ctx, page } = await open(w, { width: 1760 });
  await ready(page); await cellReady(page);
  /** With a block open: from `from`, these keys, or a click on the first px of it. Then what has the focus, whether the middle of what is left of it can be seen, and whether the panel is still there: once that is as `want` has it, or how it is after three seconds. */
  const go = async (want, width, from, ...keys) => {
    await shut(page);
    await page.setViewportSize({ width, height: 844 });
    await press(page, slab(H - 1));
    await shows(page, `Block ${fI(H - 1)} hardening`);
    await page.keyboard.press('Shift');
    if (keys[0] === 'click') { const b = await page.locator(from).boundingBox(); await page.mouse.click(b.x + 4, b.y + b.height / 2); await page.waitForTimeout(120); } else {
      if (from) await page.focus(from);
      for (const k of keys) { await page.keyboard.press(k); await page.waitForTimeout(120); }
    }
    const see = () => page.evaluate(() => {
      const e = document.activeElement, r = e.getBoundingClientRect(), p = document.querySelector('[data-mm-insp]:not([data-mm-insp="rest"])')?.getBoundingClientRect();
      const right = p && p.left < r.right && !e.closest('[data-mm-insp]') ? p.left : r.right, hit = document.elementFromPoint((r.left + right) / 2, r.top + r.height / 2);
      return [e.tagName === 'INPUT' ? 'the field' : e.textContent.trim().replace(/\s+/g, ' ').slice(0, 14), e.contains(hit), p ? 'open' : 'closed'];
    });
    let is = await see();
    for (let i = 0; i < 60 && JSON.stringify(is) !== JSON.stringify(want); i++) { await page.waitForTimeout(50); is = await see(); }
    return is;
  };
  const MEDIAN = '[data-mm-agg="median"]', TRY = '[data-mm-try]', BLOCK = '[data-mm-face="block"]';
  const WANT = [['the field', true, 'open'], ['find', true, 'closed'], ['block', true, 'closed'], ['block', true, 'open'], ['block', true, 'open'], ['find', true, 'open']];
  const got = [await go(WANT[0], 1440, MEDIAN, 'Tab'), await go(WANT[1], 1440, MEDIAN, 'Tab', 'Tab'), await go(WANT[2], 1440, TRY, 'Tab'), await go(WANT[3], 1500, TRY, 'Tab'), await go(WANT[4], 1440, BLOCK, 'click'), await go(WANT[5], 1760, MEDIAN, 'Tab', 'Tab')];
  same(got, WANT,
    'the Tab key goes on to something behind it: where less than 24 px of that can be seen, the panel closes and the focus stays there; where more can, or a mouse was there, it stays open; and beside its own column nothing is hidden');
  // on a phone the × comes before the heading, and before that the last control of the page
  const PHONE = [['×', true, 'open'], ['reproduce this', true, 'closed']], phone = [await go(PHONE[0], 390, null, 'Shift+Tab'), await go(PHONE[1], 390, null, 'Shift+Tab', 'Shift+Tab')];
  same(phone, PHONE, "and on a phone the sheet closes for the page's own controls, and not for its own");
  await ctx.close();
});

/* ══ §4 · who mined it ════════════════════════════════════════════════════ */
const NOBODY = 'No pool has a claim to it. A name can come minutes or hours after the block, and some miners publish nothing.', MANY = 'More than one pool has a claim to this block, so none is named.';
const lists = (name) => `${name} lists this block as its own. Nothing on the block proves it.`, OWN = "claimed · the pool's own list";
/** [the row's evidence, its payouts, the claim, whose; the mark, under the slab, in its label; in the inspector: beside the name, the sentence]. */
const KINDS = [
  [[], null, '—', 'miner: not looked at yet', null, 'not looked at yet'],
  [['viewkey', 1], 'proof', 'Alder', 'mined by Alder, proven by view key', 'proven · view key', null],
  [['viewkey', 1, 'disputed'], 'proof', 'Alder', 'mined by Alder, proven by view key', 'proven · view key', null],
  [['viewkey', 1, 'list', 'birch'], 'proof', 'Alder', 'mined by Alder, proven by view key', 'proven · view key', null],
  [['shape', 740, 'sidechain'], 'proof', 'P2Pool', 'mined by P2Pool, proven by its side chain', 'proven · side chain · 740 payouts', 'The key and the root that P2Pool publishes for this block both fit it. p2pool.io'],
  [[null, 1, 'list', 'birch'], 'claim', 'Birch', 'claimed by Birch', OWN, lists('Birch')],
  [['shape', 3, 'list', 'cedar'], 'claim', 'Cedar', 'claimed by Cedar', OWN, lists('Cedar')],
  [['shape', 3], 'form', 'P2Pool', "P2Pool, inferred from the block's form", 'inferred · its form', 'It has the form P2Pool builds. The proof usually follows within ten minutes.'],
  [['shape', 3, 'disputed'], 'none', 'unattributed', 'unattributed, more than one pool has a claim to it', null, MANY],
  [[null, 1], 'none', 'unattributed', 'unattributed', null, NOBODY],
  [[], null, '—', 'miner: the recorded names do not go back that far', null, 'the recorded names do not go back that far'],
];
/** The row `mined by`: its mark, the name, the words beside it, the sentence. */
const minedBy = (page) => page.$eval(fig('who'), (e) => { const t = (s) => e.querySelector(s)?.textContent.trim().replace(/\s+/g, ' ') ?? null; return [e.querySelector('.mm-pip')?.dataset.mark ?? null, t('b'), t('[data-mm-how]'), t('[data-mm-say]')]; });
section('§4 · who mined it — a mark and words for each kind of evidence',
  async () => {
    const w = world({ attr: KINDS.map(([x], i) => [H - i, ...x]) });
    const { ctx, page } = await open(w);
    await ready(page);
    await page.waitForSelector('.mm-rib .mm-pip', { timeout: 5000 });
    const under = (await readRibbon(page)).filter((s) => s.kind === 'mined').map((s) => [s.mark, s.who, s.label.split('; ').at(-1)]);
    same(under, KINDS.map((k) => [k[1], k[2], k[3]]), 'under the slabs: the mark and the name for each kind of evidence, and the evidence in words in the slab\'s label; a proof by view key stays one when a list claims the block or its claims are disputed');
    const inside = [];
    let solo = 0;
    for (let i = 0; i < KINDS.length; i++) {
      await press(page, slab(H - i));
      await page.waitForFunction((h) => document.querySelector('[data-mm-insp] [data-mm-heading]')?.textContent.includes(h), fI(H - i), { timeout: 3000 });
      inside.push(await minedBy(page));
      await page.waitForSelector('[data-mm-i-tx]');
      solo += (await page.evaluate(() => /solo/i.test(document.querySelector('[data-mm-root]').outerHTML))) ? 1 : 0;
    }
    same(inside, KINDS.map((k) => [k[1], k[2], k[4], k[5]]), 'in the inspector: the same mark and name, how it is known, and a sentence');
    R.ok(solo === 0 && w.blockReads.length === 11, "all 11 were read from the node, and the `Solo/Unknown` it says of each is nowhere", `${solo} ${w.blockReads.length}`);
    const claimed = [...under, ...inside.map((x) => [x[0], x[1], x[2] ?? ''])].filter((x) => x[0] !== 'proof' && /prov|proof/i.test(x.join(' ')));
    same(claimed, [], 'no name that is not proven has the mark of a proof, or a word of it beside it');
    const shapes = await page.$$eval('[data-mm-marks] .mm-pip', (es) => es.map((e) => { const c = getComputedStyle(e.querySelector('circle')); return [e.dataset.mark, `${e.querySelectorAll('path').length} ${c.fill !== 'none'} ${c.strokeDasharray !== 'none'}`]; }));
    same([shapes.map((s) => s[0]), new Set(shapes.map((s) => s[1])).size, await text(page, '[data-mm-marks]')], [['proof', 'claim', 'form', 'none'], 4, "mined by: proven the pool's own claim inferred from its form no pool named"], "the ribbon's legend explains the four marks, and no two of them have the same shape");
    await press(page, slab(H - 4));
    same(await page.$$eval('[data-mm-insp] a', (es) => es.map((e) => [e.href, e.target, e.rel, e.referrerPolicy])), [['https://p2pool.io/', '_blank', 'noopener noreferrer', 'no-referrer']], "the side chain's proof links to p2pool.io, in a new tab that learns neither the opener nor the page");
    await ctx.close();
  },
  async () => {
    const w = world({ attr: 'out' });
    const { ctx, page } = await open(w);
    await ready(page);
    const OUT = 'miner: the recorded names are unavailable';
    await page.waitForFunction((t) => document.querySelector('.mm-rib [data-stop]:nth-of-type(1)') && [...document.querySelectorAll('.mm-rib [data-stop]')].some((e) => e.getAttribute('aria-label').endsWith(t)), OUT, { timeout: 5000 }).catch(() => {});
    const s = (await readRibbon(page)).filter((x) => x.kind === 'mined').map((x) => [x.mark, x.who, x.label.split('; ').at(-1)].join(' | '));
    await press(page, slab(H));
    same([[...new Set(s)], await minedBy(page)], [[` | — | ${OUT}`], [null, '—', null, 'the recorded names are unavailable']], 'the names are out: an em-dash without a mark under every slab, and the reason in words');
    await ctx.close();
  },
  async () => {
    const LONG = 'Ravenswood Cooperative Mining Pool of the North';
    const w = world({ attr: [[H, null, 1, 'list', 'raven'], [H - 1, 'viewkey', 1]], claims: { pools: [{ id: 'raven', name: LONG, site: 'raven.example' }] } });
    const next = `.mm-rib [data-key="${H - 1}"] .mm-pip`;
    const { ctx, page } = await open(w, { width: 390, height: 844 });
    await ready(page);
    await page.waitForSelector(`.mm-rib [data-key="${H}"] .mm-pip`, { timeout: 5000 });
    const under = await page.$eval(`.mm-rib [data-key="${H}"] .mm-by`, (e, next) => { const n = e.querySelector('[data-mm-k="who"]'); return [n.getBoundingClientRect().right <= document.querySelector(next).getBoundingClientRect().left - 8, n.scrollWidth > n.clientWidth, getComputedStyle(n).textOverflow, e.querySelector('.mm-pip').getBoundingClientRect().width]; }, next);
    const label = await page.$eval(slab(H), (e, t) => e.getAttribute('aria-label').includes(t), `claimed by ${LONG}`);
    await press(page, slab(H));
    await page.waitForSelector('[data-mm-i-tx]');
    const whole = await page.$eval(`${fig('who')} b`, (e) => [e.textContent, e.getBoundingClientRect().right <= e.closest('dd').getBoundingClientRect().right + 0.5, e.getClientRects().length > 1]);
    same([under, label, whole], [[true, true, 'ellipsis', 14], true, [LONG, true, true]], "a name longer than its place ends in three dots under the slab, 8 px or more before the mark of the next one, and is whole in the slab's label and in the inspector");
    await ctx.close();
  },
  async () => {
    // the newest block has no name yet: the names are read once a minute, and once it has one, only after five
    const w = world({ attr: [[H, null, 1], [H - 1, 'viewkey', 1]] });
    const { ctx, page } = await open(w);
    await ready(page);
    const n = () => w.api.filter((p) => p === '/api/feeds?src=blockattr').length;
    const BY = `.mm-rib [data-key="${H}"] .mm-by`;
    /** How often they are read at `s` seconds by the page's clock, in a tick of their tier and more. */
    const later = async (s, some) => { const was = n(); await at(page, s); for (let i = 0; i < 100 && some && n() === was; i++) await page.waitForTimeout(50); await page.waitForTimeout(1500); return n() - was; };
    const none = await told(page, BY, 'unattributed'), more = [await later(59), await later(60, true)];
    w.attr = [[H, null, 1, 'list', 'birch'], [H - 1, 'viewkey', 1]];
    more.push(await later(120, true));
    const name = await told(page, BY, 'Birch');
    more.push(await later(419), await later(420, true));
    same([none, name, more], ['unattributed', 'Birch', [0, 1, 1, 0, 1]], 'the names are read once a minute and not more often while the newest block has none, not at all once it has one, and once more after five minutes');
    await ctx.close();
  },
  async () => {
    // the names fail. A tab that is hidden and shown again does all of its reads at once
    const w = world({ attr: 'silent' });
    const { ctx, page } = await open(w);
    await ready(page);
    const n = () => w.api.filter((p) => p === '/api/feeds?src=blockattr').length;
    const turns = async (k) => { for (let i = 0; i < k; i++) { await setHidden(page, true); await page.waitForTimeout(50); await setHidden(page, false); await page.waitForTimeout(350); } return n(); };
    const all = [n(), await turns(4)];
    await at(page, 61);
    all.push(await turns(1), await turns(3));
    same(all, [1, 1, 2, 2], 'names that fail are asked for again after a minute and not before, however often the tab is hidden and shown');
    await ctx.close();
  },
  async () => {
    // the names never answer. What is recorded beside them does not wait for them
    const w = world({ attr: 'never' });
    const { ctx, page } = await open(w);
    const here = await ready(page).then(() => true, () => false);
    const s = (await readRibbon(page)).find((x) => x.key === String(H - 1));
    same([here, await audits(page, [H - 1]), s.fees !== '—', s.mark, s.who, s.label.split('; ').at(-1)], [true, ['recorded ▲4 ▼2'], true, null, '—', 'miner: not looked at yet'], 'names that do not come hold back no fee, rate or audit, and until they do nobody has looked');
    await ctx.close();
  },
  async () => {
    // a list names the block that stood at that height before this one
    const w = world({ attr: [[H, null, 1], [H - 1, null, 1]], claims: { rows: [claimRow(H, 'list', 'birch', hex('9')), claimRow(H - 1, 'list', 'birch')] } });
    const { ctx, page } = await open(w);
    await ready(page);
    await page.waitForSelector('.mm-rib .mm-pip', { timeout: 5000 });
    const under = (await readRibbon(page)).filter((s) => [H, H - 1].includes(Number(s.key))).map((s) => [s.mark, s.who]);
    await press(page, slab(H));
    same([under, await minedBy(page)], [[['none', 'unattributed'], ['claim', 'Birch']], ['none', 'unattributed', null, NOBODY]], 'a claim to another block at that height names nobody, under the slab or in the inspector');
    await ctx.close();
  },
);

/* ══ §5 · a proof to check ════════════════════════════════════════════════ */
const PLANT = keyOf(4095);
const alder = (over = {}) => ({ id: 'alder', name: 'Alder', site: 'alder.example', address: ADDRESS, coinbasePayouts: false, enabled: true, source: null, checked: null, version: 1, ...over });
const PROOF = '[data-mm-proof]';
section('§5 · a proof to check — one read, once it is opened, and no key that is not public', alone(async () => {
  const CB = (h) => `tx/${coinbaseOf(h)}`;
  const w = world({
    attr: [[H, 'viewkey', 1], [H - 1, 'viewkey', 2], [H - 2, null, 1, 'list', 'birch'], [H - 3, 'shape', 9, 'sidechain'], [H - 4, 'viewkey', 1], [H - 5, 'viewkey', 1], [H - 6, 'viewkey', 1], [H - 7, 'viewkey', 1]],
    names: { registry: [alder({ viewKey: PLANT, view_key: PLANT, key: PLANT })], viewKey: PLANT },
    claims: { sources: [{ ...sourceOf(`https://observer.example/api/found_blocks?key=${PLANT}`), privateKey: PLANT }] },
    known: { [CB(H)]: coinbaseIn(H), [CB(H - 1)]: coinbaseIn(H - 1, 2), [CB(H - 4)]: 500, [`block/${H - 6}`]: 500, [`block/${H - 7}`]: { ...blockOf(H - 7), hash: hex('9') } }, over: { [H - 5]: { miner_tx_hash: null } },
  });
  // so low that the payouts, which read a block themselves, stay far from the screen
  const { ctx, page, log } = await open(w, { height: 500, init: () => { window.__clip = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.__clip.push(t); return Promise.resolve(); } } }); } });
  await ready(page);
  await page.waitForSelector('.mm-rib .mm-pip');
  await press(page, slab(H));
  await page.waitForSelector(PROOF);
  await answers(page, w, 1);
  const before = [...w.asked];
  const toggle = () => page.click(`${PROOF} > summary`);
  await toggle();
  await told(page, fig('proof-pub'), keyOf(1));
  await at(page, 16);
  await toggle(); await toggle();
  await answers(page, w, 1);
  same([before, w.asked], [[`block/${H}`, `block/${H}/weights`], [`block/${H}`, `block/${H}/weights`, CB(H)]], "the block's own transaction is asked for once, when `check this proof yourself` is opened, and not again when it is opened again");
  // a planted key counts wherever it stands, so it is looked for while each proof is open
  const leaks = [];
  const sweep = async (when) => { for (const p of [PLANT, 'observer.example']) if (await page.evaluate((p) => document.documentElement.outerHTML.includes(p), p)) leaks.push(`${p} with ${when}`); };
  await sweep('a proof open');
  const f = await facts(page);
  same([f['proof-address'], f['proof-key'], f['proof-pub'], f['proof-out']], [`${ADDRESS.slice(0, 12)}…${ADDRESS.slice(-6)} copy`, 'published by the pool', keyOf(1), `1 · key ${keyOf(256)} · view tag a0`], "it shows the pool's address, that the pool publishes the view key, the transaction's public key, and the output with its key and view tag");
  same(await page.$$eval('[data-mm-insp] [data-mm-i="who"], [data-mm-insp] [data-mm-proof], [data-mm-insp] [data-mm-i="audit"]', (es) => es.map((e) => e.dataset.mmI ?? 'proof')), ['who', 'proof', 'audit'], 'it stands right below the row that it proves');
  await page.click(`${PROOF} [data-mm-copy="address"]`);
  await told(page, '[data-mm-copied="address"]', 'copied');
  const said = await text(page, `${PROOF} > p`);
  same([await page.evaluate(() => window.__clip), said.split('. ').length, /does not repeat it here\.$/.test(said), /it cannot spend/.test(said)], [[ADDRESS], 4, true, true], 'the whole address is copied; four sentences say what was worked out from what, and that this site does not repeat it here');
  const links = () => page.$$eval('[data-mm-insp] a', (es) => es.map((e) => [e.textContent, e.href, e.target, e.rel, e.referrerPolicy]));
  const site = await links();
  await press(page, slab(H - 1));
  await page.waitForFunction((h) => document.querySelector('[data-mm-heading]').textContent.includes(h), fI(H - 1));
  await toggle();
  await page.waitForFunction(() => /view tag a1/.test(document.querySelector('[data-mm-i="proof-out"]')?.textContent), null, { timeout: 3000 }).catch(() => {});
  const two = await text(page, fig('proof-out'));
  await sweep('a proof with two outputs open');
  same(two, `2 outputs: which of them is the pool's is not recorded1 · key ${keyOf(256)} · view tag a02 · key ${keyOf(257)} · view tag a1`, 'a block with two outputs: both are shown, and that nobody recorded which is the pool\'s');
  await press(page, slab(H - 4));
  await page.waitForFunction((h) => document.querySelector('[data-mm-heading]').textContent.includes(h), fI(H - 4));
  await toggle();
  const failed = await told(page, '[data-mm-ask="proof"]', "read it againthe block's own transaction could not be read · again in 15 s");
  await enter(page, '[data-mm-ask="proof"] button');
  const soon = w.asked.filter((a) => a === CB(H - 4)).length;
  w.known[CB(H - 4)] = coinbaseIn(H - 4);
  await at(page, 32);
  await told(page, '[data-mm-ask="proof"]', "read it againthe block's own transaction could not be read");
  await enter(page, '[data-mm-ask="proof"] button');
  same([failed, soon, await told(page, fig('proof-pub'), keyOf(1)), w.asked.filter((a) => a === CB(H - 4)).length], ["read it againthe block's own transaction could not be read · again in 15 s", 1, keyOf(1), 2], 'a read that fails says so and offers another, which is not sent within 15 s');
  await sweep('a proof open that was read late');
  const txs = () => w.asked.filter((a) => /^tx/.test(a)).length, n = txs(), UNNAMED = [[H - 5, "the node did not name the block's own transaction"], [H - 6, 'the block could not be read'], [H - 7, 'the node gave another block']], none = [];
  for (const [h, words] of UNNAMED) {
    await press(page, slab(h));
    await page.waitForFunction((h) => document.querySelector('[data-mm-heading]').textContent.includes(h), fI(h));
    await toggle();
    none.push(await told(page, '[data-mm-ask="proof"]', words));
  }
  same([none, txs() - n], [UNNAMED.map((x) => x[1]), 0], 'where the node did not name that transaction, gave another block, or could not be read, it says so and asks for nothing');
  const rest = [];
  for (const h of [H - 2, H - 3]) { await press(page, slab(h)); await page.waitForFunction((h) => document.querySelector('[data-mm-heading]').textContent.includes(h), fI(h)); rest.push(await page.$(PROOF)); await sweep(`${fI(h)} open`); }
  same(rest, [null, null], "a pool's claim and a proof by the side chain have no such disclosure");
  // back to the first, whose transaction was read long before some others
  await press(page, slab(H));
  await page.waitForFunction((h) => document.querySelector('[data-mm-heading]').textContent.includes(h), fI(H));
  await toggle();
  const again = await told(page, fig('proof-pub'), keyOf(1));
  await answers(page, w, 1);
  same([again, w.asked.filter((a) => a === CB(H)).length, w.asked.filter((a) => a === `block/${H}`).length], [keyOf(1), 1, 1], 'a proof that is opened again after other things were read has what was read for it, and asks for nothing');
  const sent = log.reqs.filter((u) => u.includes(PLANT) || u.includes('observer.example'));
  same([leaks, sent, site], [[], [], [['published by the pool', 'https://alder.example/', '_blank', 'noopener noreferrer', 'no-referrer']]], "a view key that was planted in the feed, and the address of the claims' source, are in no document, request or link: the one link goes to the pool's own site");
  log.lookups = true;
  await ctx.close();
  const b = await open(world({ attr: [[H, 'viewkey', 1]], names: { registry: [alder({ source: 'https://alder.example/keys' })] } }));
  await ready(b.page);
  await b.page.waitForSelector('.mm-rib .mm-pip');
  await press(b.page, slab(H));
  await b.page.waitForSelector(PROOF);
  same(await b.page.$$eval('[data-mm-insp] a', (es) => es.map((e) => e.href)), ['https://alder.example/keys'], "once the registry names the page with the key, the link goes there");
  await b.ctx.close();
}));

/* ══ §6 · a mined block ═══════════════════════════════════════════════════ */
const FOUR = [911, 912, 913, 914].map(id);
section('§6 · a mined block — its rows, what nobody recorded, and one read',
  async () => {
    const w = world({ mined: { [H - 1]: FOUR, [H - 10]: Array.from({ length: 73 }, (_, i) => id(2000 + i)) }, over: { [H - 10]: { tx_count: 73 } }, paid: { [H - 1]: 717 } });
    // so low that the payouts, which read a block themselves, stay far from the screen
    const { ctx, page } = await open(w, { height: 600 });
    await ready(page);
    await page.waitForSelector('.mm-rib .mm-pip');
    await press(page, slab(H - 1));
    await page.waitForSelector('[data-mm-i-tx]');
    const f = await facts(page);
    const want = {
      hash: hashOf(H - 1), state: '2 conf',
      time: '2027-01-15 07:57:16 UTC · 2 m ago · miner\'s clock', conf: '2 · unlocks in 8 · ~16 min', interval: `2:03 · after ${fI(H - 2)}`, weight: "9.8 KB · 3 % of today's 300.0 KB median",
      txs: "4 · and the miner's own", payouts: '717 payouts', median: '21,000 pcn/B', fees: '0.0012 XMR', reward: '0.6012 XMR · tail 0.6 + fees 0.0012', who: 'Alderproven · view key',
      audit: '▲4 added · ▼2 left outagainst the projection: projected 12 · matched 10 · left out 2 · pulled 1 · unseen 3 · projection 40 s old', difficulty: '770.00 G',
    };
    same(Object.keys(want).map((k) => f[k]), Object.values(want), 'a block that was recorded: its time, confirmations, interval, weight, transactions, payouts, median fee, fees, a reward that is the tail and the fees, its miner, audit and difficulty');
    same(await page.$$eval('[data-mm-i-tx]', (es) => es.map((e) => e.textContent.trim())), FOUR.map((x) => `${x.slice(0, 12)} … ${x.slice(-6)}`), "and its transactions, in the block's own order");
    await escape(page);
    await at(page, 16);
    await press(page, slab(H - 1));
    await page.waitForSelector('[data-mm-i-tx]');
    await answers(page, w, 1);
    const READ = [`block/${H - 1}`, `tx/${coinbaseOf(H - 1)}`, `block/${H - 1}/weights`];
    same(w.asked, READ, 'opened a second time, more than 15 s later, it is not read again, and neither is what it weighs or its own transaction with the 717 payouts');
    const cut = await page.$$eval('[data-mm-insp] .mm-asm[data-mm-repro] pre', (es) => es.map((e) => e.textContent));
    same(cut, [`curl -s ${ORIGIN}/api/xmr/block/${H - 1}`], "`reproduce this figure` gives the site's own address for this block");
    // a long list: six, then fifty more a press
    await press(page, slab(H - 10));
    await page.waitForFunction(() => document.querySelectorAll('[data-mm-i-tx]').length === 6, null, { timeout: 3000 }).catch(() => {});
    const n = () => page.$$eval('[data-mm-i-tx]', (es) => es.length), more = () => text(page, '[data-mm-i-more]');
    const steps = [await n(), await more()];
    await page.focus('[data-mm-i-more]');
    await page.keyboard.press('Enter');
    steps.push(await n(), await more(), await page.evaluate(() => document.activeElement.dataset.mmIMore !== undefined));
    await page.keyboard.press('Enter');
    steps.push(await n(), await more(), await page.evaluate(() => document.activeElement === document.querySelectorAll('[data-mm-i-tx]')[56]));
    same(steps, [6, '50 more of 73', 56, '17 more of 73', true, 73, null, true], 'a list of 73: six, then a button for 50 more; when the last are there the focus goes to the first of them');
    await at(page, 32);
    await press(page, slab(H - 1));
    await page.waitForFunction(() => document.querySelectorAll('[data-mm-i-tx]').length === 4, null, { timeout: 3000 }).catch(() => {});
    await answers(page, w, 1);
    same(w.asked, [...READ, `block/${H - 10}`, `block/${H - 10}/weights`], 'and what was read of the first block is still there after a second one was read');
    await ctx.close();
  },
  async () => {
    // nobody recorded these: no fee row, no record row, no name; one has a penalty, one is empty, and one is replaced by another block
    const EMPTY = H - 3, PEN = H - 4;
    const zero = [EMPTY, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, null, null, null, null, null, null, null];
    const w = world({
      attr: [], record: [], fees: [zero, [PEN, 7, 2_100_000_000, 10_500, 4, 1, 1, 1, 0, 0, 0, 0, 1, 24_000, 9e9, 0, 0, 0, 0]],
      mined: { [H - 2]: LISTED, [EMPTY]: [] },
      over: { [EMPTY]: { tx_count: 0, reward: 6e11, block_weight: 98 }, [PEN]: { tx_count: 5, reward: 6e11 + 2_100_000_000 - 90_000_000, block_weight: 310_000 } },
    });
    const { ctx, page } = await open(w);
    await page.waitForSelector(slab(H - 2), { timeout: 15_000 });
    await answers(page, w, 2);
    await press(page, slab(H - 2));
    await page.waitForSelector('[data-mm-i-tx]');
    const f = await facts(page);
    same(['payouts', 'median', 'fees', 'reward', 'audit', 'who'].map((k) => f[k]), ['—', '—', '—', '0.6009 XMR', '—', '—not looked at yet'], 'nobody recorded it: payouts, median fee, fees, audit and miner are em-dashes, and the reward is not split');
    await press(page, slab(EMPTY));
    await page.waitForFunction((h) => document.querySelector('[data-mm-heading]').textContent.includes(h), fI(EMPTY));
    await told(page, fig('list'), "empty block: only the miner's own transaction");
    const e = await facts(page);
    same([e.txs, e.median, e.fees, e.reward, e.list, await page.$('[data-mm-tierbar], [data-mm-pic]')], ["0 · empty block: only the miner's own transaction", '— · empty block', '0 XMR', '0.6 XMR · tail 0.6 + fees 0', "empty block: only the miner's own transaction", null], 'an empty block says so, its zeros are zeros, and it has no picture');
    await press(page, slab(PEN));
    await page.waitForFunction((h) => document.querySelector('[data-mm-heading]').textContent.includes(h), fI(PEN));
    same(await told(page, fig('reward'), '0.60201 XMR · tail 0.6 + fees 0.0021 − penalty 0.00009, for a weight past the median'), '0.60201 XMR · tail 0.6 + fees 0.0021 − penalty 0.00009, for a weight past the median', 'a block past the median: 0.6 + 0.0021 − 0.00009 is the 0.60201 it paid');
    // the block list has another block at that height now
    w.over[H - 2] = { hash: hex('9') };
    await at(page, SP);
    w.head = H + 1;
    await page.waitForSelector(slab(H + 1) + '[aria-label^="Block"]', { timeout: 8000 });
    await press(page, slab(H - 2));
    await told(page, fig('hash'), hex('9'));
    same([await text(page, fig('hash')), w.asked.filter((a) => a === `block/${H - 2}`).length], [hex('9'), 2], 'another block at that height: what was read about the old one is forgotten, and the new one is read');
    await ctx.close();
  },
  async () => {
    const w = world({ known: { [`block/${H - 1}`]: 500, [`block/${H - 5}`]: 404, [`block/${H - 3}`]: { ...blockOf(H - 3, LISTED), hash: hex('9') } }, noList: true });
    const { ctx, page, log } = await open(w);
    await ready(page);
    await press(page, slab(H - 1));
    const a = [await told(page, '[data-mm-ask="block"]', 'read it againthe read failed · again in 15 s'), await text(page, fig('list')), (await facts(page)).weight];
    await enter(page, '[data-mm-ask="block"] button');
    const soon = w.asked.length;
    delete w.known[`block/${H - 1}`];
    await at(page, 16);
    await told(page, '[data-mm-ask="block"]', 'read it againthe read failed');
    await enter(page, '[data-mm-ask="block"] button');
    const b = [await told(page, '[data-mm-ask="block"]', 'read from the node'), await text(page, fig('list')), await page.evaluate(() => document.activeElement.closest('[data-mm-ask]') !== null), w.asked.length];
    same([a, soon, b], [['read it againthe read failed · again in 15 s', 'its list could not be read', "9.8 KB · 3 % of today's 300.0 KB median"], 1, ['read from the node', 'the node gave no whole list of its transactions', true, 2]], 'a read that fails: the block list and the records fill what they can, and it is offered again after 15 s; an answer without a whole list says so');
    await press(page, slab(H - 5));
    same(await told(page, '[data-mm-ask="block"]', 'read it againthe node gave no block for this height · again in 15 s'), 'read it againthe node gave no block for this height · again in 15 s', 'and a node that does not have the block is quoted as such');
    // the node is ahead of the block list: it has another block there already
    await press(page, slab(H - 3));
    const OTHER = 'read it againthe node gave another block than the one that is listed at that height', c = [await told(page, '[data-mm-ask="block"]', `${OTHER} · again in 15 s`), await text(page, fig('hash')), await text(page, fig('list')), await text(page, fig('nomosaic'))];
    w.over = { [H - 3]: { hash: hex('9') } };
    await at(page, SP);
    w.head = H + 1;
    await told(page, fig('hash'), hex('9'));
    c.push(await told(page, '[data-mm-ask="block"]', OTHER));
    await press(page, '[data-mm-ask="block"] button').catch(() => {});
    c.push(await told(page, '[data-mm-ask="block"]', 'read from the node'), await page.$$eval('[data-mm-i-tx]', (es) => es.length));
    same(c, [`${OTHER} · again in 15 s`, hashOf(H - 3), 'not known: the node gave another block', "The mosaic needs the block's list, and the node gave another block. The bar is from the recorded fee row.", OTHER, 'read from the node', 3], 'a node that gives another block than the listed one: nothing of it is taken over, and that is what is said in each place; once the block list has that block too, a read brings its list');
    log.lookups = true;
    await ctx.close();
  },
  async () => {
    // more blocks are read than the page keeps, while one of them is open and find's line is about another one
    const OLD = H - 900, w = world({ mined: { [H - 1]: FOUR, [OLD]: LISTED } });
    const { ctx, page } = await open(w);
    await ready(page);
    await find(page, String(OLD));
    await press(page, slab(H - 1));
    await page.waitForSelector('[data-mm-i-tx]');
    await page.focus('[data-mm-i-tx]');
    for (let i = 1; i <= 5; i++) {
      await at(page, 5 * i * SP);
      w.head = H + 5 * i;
      for (let k = 0; k < 160 && !w.asked.includes(`block/${w.head}`); k++) await page.waitForTimeout(50);
    }
    await page.waitForSelector(slab(H + 25), { timeout: 5000 });
    await answers(page, w, 1);
    const on = await page.evaluate(() => document.activeElement?.matches('[data-mm-i-tx]') ?? false), more = w.asked.length;
    await press(page, FOUND);
    await told(page, fig('hash'), hashOf(OLD));
    await answers(page, w, 1);
    same([more, on, await page.$$eval('[data-mm-i-tx]', (es) => es.map((e) => parseInt(e.textContent, 16))), w.asked.length], [28, true, LISTED.map((x) => parseInt(x.slice(0, 12), 16)), 28], "while 25 more blocks are read, the one that is open and the one in find's line stay read: neither is asked for again, and the focus stays in the list");
    await ctx.close();
  },
  async () => {
    // asked for by its hash, a node gives a block too that the chain has dropped: here one next to the tip, and one far below the block list
    const [X, Y] = ['ab12', 'cd34'].map((s) => s.repeat(16)), FAR = H - 4000, gone = (h, hash) => ({ ...blockOf(h, LISTED), hash, orphan: true });
    const w = world({ known: { [`block/${X}`]: gone(H - 2, X), [`block/${Y}`]: gone(FAR, Y) } });
    const { ctx, page, log } = await open(w);
    await ready(page);
    const got = [], words = (h) => `the node knows this block, but the chain has another one at ${fI(h)}`;
    for (const [x, h] of [[X, H - 2], [Y, FAR]]) {
      await page.fill(BOX, x);
      await page.press(BOX, 'Enter');
      got.push(await told(page, '[data-mm-said]', words(h)), await page.$$eval(`${FOUND}, .mm-rib [data-found]`, (es) => es.length));
    }
    await find(page, String(FAR));
    await press(page, FOUND).catch(() => {});
    got.push(await told(page, fig('hash'), hashOf(FAR)), await text(page, '[data-mm-said]').then((s) => s.split(' · ').slice(0, 2).join()));
    same(got, [words(H - 2), 0, words(FAR), 0, hashOf(FAR), `block ${fI(FAR)},4,001 confirmations`], 'a block that the chain has dropped, looked up by its hash: no confirmations, no ring and nothing to open; the one at its height is read for itself');
    log.lookups = true;
    await ctx.close();
  },
);

/* ══ §7 · the mosaic ══════════════════════════════════════════════════════ */
/** The mosaic's shapes, by the corners that they are drawn from: the number of its id, and its share of the picture. */
const shapes = (page, sel) => page.$$eval(`${sel} path[data-id]`, (es) => es.map((e) => {
  const p = e.getAttribute('d').match(/-?[\d.]+/g).map(Number), at = p.flatMap((x, i) => (i % 2 ? [] : [[x, p[i + 1]]]));
  return [parseInt(e.dataset.id.slice(0, 8), 16), Math.abs(at.reduce((s, [x, y], i) => { const [u, v] = at[(i + 1) % at.length]; return s + x * v - u * y; }, 0)) / 80];
}));
section('§7 · the mosaic — what was seen pending, and the rest of the block', async () => {
  // a block of 740 payouts takes the four that are known here: 153 KB of 204, so the miner's own transaction is a quarter of it
  const GO = [1, 2, 3, 101], h = H + 1, READ = [`block/${h}`, `block/${h}/weights`, `tx/${coinbaseOf(h)}`];
  const w = world({ mined: { [h]: GO.map(id), [H]: LISTED }, over: { [h]: { tx_count: 4, block_weight: 204_000 }, [H - 3]: { block_weight: 0 } }, attr: [[h, 'shape', 740, 'sidechain'], [H, null, 1]], known: { [`tx/${id(101)}`]: txIn(id(101), h) } });
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page);
  await press(page, `${row(3)} [data-mm-act]`);
  await answers(page, w, 1);
  await at(page, SP);
  w.head = h; w.rows = QROWS.filter((r) => !GO.includes(r.n));
  await page.waitForSelector(`.mm-rib [data-key="${h}"][data-kind="mined"] .mm-pip`, { timeout: 8000 });
  await answers(page, w, 1);
  const read = [...w.asked];
  await at(page, SP + 16);
  await press(page, slab(h));
  await page.waitForSelector('[data-mm-pic="mosaic"]');
  const f = await facts(page), M = '[data-mm-pic="mosaic"]';
  const drawn = await shapes(page, M);
  same([read.sort(), [...w.asked].sort(), f.payouts, f.rest, drawn.map((s) => s[0]), Math.round(drawn.reduce((s, x) => s + x[1], 0) * 1000) / 1000], [READ, READ, '740 payouts', "51.0 KB: the miner's own transaction, and what this page did not see pending", GO, 0.75], 'a block that was read when it came, that the tracked one in it has asked for what its transactions weigh, which here nobody knows, and whose own transaction the payouts have read, is not read again when it is opened. All four of its transactions were seen: they fill three quarters of it, highest fee first, and the rest is the weight that they do not explain');
  const free = await page.$eval(M, (e) => {
    const b = document.querySelector('[data-mm-body]');
    b.scrollTop += e.getBoundingClientRect().top - b.getBoundingClientRect().top - 60;
    const r = e.getBoundingClientRect(), hits = {};
    let bare = 0, most = 0;
    // the middle of each of its 40 columns, at ten heights
    for (let i = 0; i < 400; i++) {
      const on = document.elementsFromPoint(r.left + r.width * ((i % 40) + 0.5) / 40, r.top + r.height * (Math.floor(i / 40) + 0.5) / 10).filter((x) => x.matches('path[data-id]')).map((x) => parseInt(x.dataset.id.slice(0, 8), 16));
      most = Math.max(most, on.length);
      if (!on.length) bare++;
      for (const n of on) hits[n] = (hits[n] ?? 0) + 1;
    }
    return { bare: Math.abs(bare / 400 - 0.25) < 0.01, hatched: /repeating-linear-gradient/.test(getComputedStyle(e).backgroundImage), most, hits };
  });
  same([free.bare, free.hatched, await page.$$eval(`${M} path[data-id][data-tracked]`, (es) => es.map((e) => parseInt(e.dataset.id.slice(0, 8), 16))), await page.$$eval(`${M} .mm-ol`, (es) => es.length)], [true, true, [3], 1], 'the rest is hatched, and a tracked one is marked');
  const part = (n) => QROWS.find((r) => r.n === n).w / 204_000;
  same([GO.map((n) => drawn.filter((s) => s[0] === n).length), drawn.filter(([n, share]) => Math.abs(share - part(n)) > 1e-3 || Math.abs(free.hits[n] / 400 - part(n)) > 0.01).map((s) => s[0]), free.most], [[1, 1, 1, 1], [], 1], 'each is one shape with the share of the picture that it has of the block, and none lies on another');
  const rates = await page.$$eval('.mm-txl li', (es) => es.map((e) => e.querySelector(':scope > span')?.textContent ?? null));
  same(rates, ['900,000 pcn/wt', '850,000 pcn/wt', '800,000 pcn/wt', '200,000 pcn/wt'], 'a rate, by weight, stands beside each that was seen pending');
  await page.focus(M);
  await page.keyboard.press('End');
  const point = await text(page, '[data-mm-point="mosaic"]');
  same(await page.$$eval(`${M} path`, (es) => es.filter((e) => e.matches('.mm-ol, [data-tracked], [data-on]')).map((e) => [parseInt(e.dataset.id?.slice(0, 8), 16) || null, getComputedStyle(e).strokeWidth, getComputedStyle(e).strokeDasharray])), [[3, '4px', 'none'], [101, '4px', 'none'], [null, '2px', 'none'], [null, '2px', '5px, 3px']], 'the one they stand on has a dark edge under its light outline, as the tracked one has, and its outline is dashed and the other one is not');
  await page.keyboard.press('Enter');
  same([point, await shows(page, 'Mined')], ['normal · 30,000 wt · 200,000 pcn/wt · 2 in → 2 out', ['tx', 'Mined', 101, true]], 'the arrow keys step through it, and Enter opens the one they stand on');
  await answers(page, w, 1);
  const t = await facts(page), offer = await text(page, ASK), before = [...w.asked].sort();
  await press(page, `${ASK} button`).catch(() => {});
  await told(page, fig('lock'), 'none');
  await answers(page, w, 1);
  same([before, t.rate, t.size, t.line, t.lock, t.ring, offer, w.asked.slice(3), (await facts(page)).line], [READ, '200,000 pcn/wt normal', '30,000 wt · 2 in → 2 out', '1 of 10 · its lock could not be read10 at the least', 'could not be read', 'not read', "read it from the nodeThis names the id to this site's server.", [`tx/${id(101)}`, `decoys/${id(101)}`], `1 of 10 · mined in ${fI(h)} · 9 morespendable at 10`], 'the page saw it pending, so it opens with what was known of it then and without a request: only its lock is not known, and it says so. One button offers the rest, its lock with it, and brings the ages in its rings too');
  await escape(page);
  // nobody here saw these pending: no weight is guessed
  await press(page, slab(H));
  const NONE = 'This page saw none of its 3 transactions pending. A node does not say what a mined one weighs, so there is no mosaic. The bar is from the recorded fee row.';
  await told(page, fig('nomosaic'), NONE);
  same([await page.$$eval(M, (es) => es.length), await page.$$eval('[data-mm-tierbar]', (es) => es.map((e) => e.dataset.mmTierbar)), await text(page, fig('nomosaic'))], [0, ['0,1,1,1'], NONE], 'a block whose transactions were not seen has no mosaic, but its fee tiers from the recorded row, and a sentence that says why');
  // two whose weights cannot be right, or are not there
  const ODD = [[H - 2, 'What this page saw of it pending weighs more than the whole block, so one of the figures is wrong and there is no mosaic. No fee row is recorded for it.'], [H - 3, "The mosaic needs the block's weight, which nobody gave. The bar is from the recorded fee row."]], odd = [];
  for (const [h, words] of ODD) { await press(page, slab(h)); odd.push(await told(page, fig('nomosaic'), words), (await facts(page)).weight); }
  same([odd, await page.$$eval(M, (es) => es.length)], [[ODD[0][1], "10.6 KB · 4 % of today's 300.0 KB median", ODD[1][1], '—'], 0], 'nor has one that weighs less than what was seen of it, or one without a weight: each says which');
  w.fees = 'out';
  const OUT = 'There are no recorded fee rows to go by.';
  await page.waitForFunction(([s, end]) => document.querySelector(s)?.textContent.trim().endsWith(end), [fig('nomosaic'), OUT], { timeout: 8000 }).catch(() => {});
  same([(await text(page, fig('nomosaic')))?.slice(-OUT.length), await page.$$eval('[data-mm-tierbar]', (es) => es.length)], [OUT, 0], 'and while the fee rows are out it says so, and never that the block has none');
  await ctx.close();
});

/* ══ §8 · a projected block ═══════════════════════════════════════════════ */
const mb = (index, tx_count, weight, fees, floor, median) => ({ index, tx_count, weight, fees, fee_rate_floor: floor, fee_rate_median: median, fill_pct: Math.round(weight / 3000), over_median: false, penalty: 0 });
section("§8 · a projected block — the model's own figures, for a cut list too",
  async () => {
    // the list holds 6 rows of the 130 that the model counts in the next block
    const w = world({ unlisted: 2700, answer: { blocks: [mb(1, 130, 299_400, 123_456_000_000, 80_123, 412_345), mb(2, 100, 299_900, 20_000_000_000, 60_000, 70_000), ...[3, 4, 5, 6, 7, 8].map((i) => mb(i, 90, 299_000, 9_000_000_000, 20_000, 30_000))], beyond: { tx_count: 1942, weight: 5_000_000 } } });
    const { ctx, page } = await open(w);
    await ready(page);
    await press(page, `${row(3)} [data-mm-act]`); await press(page, `${row(201)} [data-mm-act]`);
    await press(page, slab(H + 1));
    await page.waitForSelector(`[data-mm-insp="next"] ${TILES}`);
    const f = await facts(page);
    const pays = 412_345 * 2220;
    const want = {
      state: 'fee-sorted', line: '1st in line · about 2 min out8 projected blocks', note: 'first 12 of 2,712 listed',
      median: `412,345 pcn/wt · your 2 in · 2 out pays ${(pays / 1e12).toFixed(8)} XMR · $${(pays / 1e12 * 321.45).toFixed(4)}`, span: '80,123–900,000 pcn/wt', fees: '0.12345600 XMR · +20.58 % on the 0.6 XMR tail reward',
      txs: '130 of 2,712 pending', weight: '299.4 KB · 100 % of the 300.0 KB median', tracked: '1 · seat 3 of 1301 elsewhere', behind: `${fI(100 + 540 + 1942)} tx wait deeper · ${((299_900 + 6 * 299_000 + 5_000_000) / 1000).toFixed(1)} KB`,
    };
    same(Object.keys(want).map((k) => f[k]), Object.values(want), 'the list holds 6 rows of the 130 in the next block: its rate, span, fees, count, weight and what waits behind are the model\'s own, and none is a sum of rows');
    const part = [f.part, await text(page, '.mm-room')];
    await press(page, slab(H + 2));
    await shows(page, SECOND);
    part.push(await text(page, fig('part')));
    await page.focus('[data-mm-fc="3"] [data-stop]');
    await page.keyboard.press('Enter');
    await shows(page, `Projected block +3 #${fI(H + 3)}`);
    part.push(await text(page, fig('part')), await page.$('[data-mm-curve], [data-mm-pic]'));
    same(part, ['Drawn below: the 6 of its 130 transactions that are listed.', null, 'Drawn below: the 4 of its 100 transactions that are listed.', 'None of its 90 transactions is listed, so none can be drawn.', null], 'the pictures say how many of its transactions they hold, and the place of the others is not called room');
    await press(page, slab(H + 1));
    await shows(page, NEXT);
    // the field stands still while somebody is in it, and a tile opens its transaction
    const drawn = () => page.$$eval(`${TILES} > i`, (es) => es.map((e) => parseInt(e.dataset.id.slice(0, 8), 16)).join());
    const a = await drawn();
    await page.hover(`${TILES} > i[data-id="${id(2)}"]`);
    const point = await text(page, '[data-mm-point="tiles"]');
    w.rows = QROWS.filter((r) => r.n !== 1);
    await answers(page, w, 2);
    const still = [await drawn(), (await facts(page)).tracked];
    await page.mouse.move(1, 1);
    for (let i = 0; i < 60 && (await drawn()) !== '2,3,4,5,6'; i++) await page.waitForTimeout(50);
    same([a, point, still, await drawn()], ['1,2,3,4,5,6', 'seat 2 of 130 · fastest · 41,000 wt · 850,000 pcn/wt · 2 in → 2 out', ['1,2,3,4,5,6', '1 · seat 2 of 1301 elsewhere'], '2,3,4,5,6'], 'the tiles stand still while the pointer is on them, and the figures above go on; once it has left, they catch up');
    await ctx.close();
  },
  async () => {
    const w = world();
    const { ctx, page } = await open(w);
    await ready(page);
    await press(page, slab(H + 1));
    await page.waitForSelector('[data-mm-curve]');
    const f = await facts(page), sum = QROWS.filter((r) => r.block === 1).reduce((s, r) => s + r.w * r.rate, 0);
    same([f.fees, f.txs, f.weight, f.behind], [`${(sum / 1e12).toFixed(8)} XMR · +${(sum / 6e11 * 100).toFixed(2)} % on the 0.6 XMR tail reward`, '6 of 12 pending', '255.0 KB · 85 % of the 300.0 KB median', '6 tx wait deeper · 160.0 KB'], 'a whole list: the same figures');
    // each step of the curve is one transaction: as wide as its share of the median, as high as its rate on a log scale
    const steps = await page.$$eval('[data-mm-curve] i', (es) => es.map((e) => [e.style.left, e.style.getPropertyValue('--w'), e.style.height].map(parseFloat)));
    const rows = QROWS.filter((r) => r.block === 1), lo = 20_000 / 1.6, hi = 4_000_000 * 1.4;
    let x = 100;
    const off = rows.filter((r, i) => { const wide = r.w / 3000; x -= wide; const high = 100 * Math.log(r.rate / lo) / Math.log(hi / lo); return !steps[i] || Math.abs(steps[i][0] - x) > 0.01 || Math.abs(steps[i][1] - wide) > 0.01 || Math.abs(steps[i][2] - high) > 0.01; });
    // two that only touch leave a seam where their edges fall between two pixels
    const seams = await page.$$eval('[data-mm-curve] i', (es) => es.map((e) => e.getBoundingClientRect()).filter((r, i, all) => i && r.right < all[i - 1].left + 0.25).length);
    same([steps.length, off.length, seams, await page.$$eval('.mm-cy', (es) => es.map((e) => e.textContent)), await page.$$eval('.mm-cx', (es) => es.map((e) => e.textContent))], [6, 0, 0, ['20k', '80k', '320k', '4M'], ['0', '100', '200', '300 KB']], "the fee curve: a step for each transaction from the right, without a gap between two, and lines at the node's own four rates");
    // a side is a whole number of the field's 48 cells: is there one weight a cell that explains them all?
    const alike = async () => {
      const t = (await page.$$eval(`${TILES} > i`, (es) => es.map((e) => [parseInt(e.dataset.id.slice(0, 8), 16), parseFloat(e.style.width) * 0.48, parseFloat(e.style.height) * 0.48]))).map(([n, x, y]) => ({ x, y, w: QROWS.find((r) => r.n === n).w }));
      return [t.length, t.every((q) => q.x === q.y) && Math.max(...t.map((q) => q.w / (q.x + 0.51) ** 2)) <= Math.min(...t.map((q) => q.w / (q.x - 0.51) ** 2))];
    };
    const next = [await alike(), await text(page, '.mm-room')];
    await press(page, slab(H + 2));
    await shows(page, SECOND);
    const mid = await page.$eval(TILES, (e) => { const r = e.getBoundingClientRect(), b = e.closest('.mm-tfw').getBoundingClientRect(); return [Math.round(r.width), Math.abs((r.left - b.left) - (b.right - r.right)) <= 1]; });
    same([await text(page, '[data-mm-point="tiles"]'), mid], ['a tile opens its transaction · the arrow keys step through them', [344, true]], 'the field stands in the middle of the panel, and the line under it says what a tile does');
    same([next, await alike(), await text(page, '.mm-room')], [[[6, true], '45.0 KB of room left'], [4, true], '180.0 KB of room left'], 'each tile is a square with the area of its weight, all at one scale, and the field says how much room is left');
    await ctx.close();
  },
);

/* ══ §9 · a transaction ═══════════════════════════════════════════════════ */
const WHY = '[data-mm-insp] .mm-k4 + .mm-why', slots = (page) => page.$$eval('.mm-slots span', (es) => es.map((e) => `${e.dataset.slot}:${e.textContent}`).join(' '));
section('§9 · a transaction — opening one that is on the page sends nothing',
  async () => {
    const w = world({ known: { [`tx/${id(2)}`]: poolTx(2) }, rows: QROWS.map((r) => (r.n === 4 ? { ...r, seen: null } : r)) });
    const { ctx, page } = await open(w);
    await ready(page);
    await press(page, row(2));
    await shows(page, 'Pending');
    await answers(page, w, 2);
    const f = await facts(page), fee = 850_000 * 41_000;
    const want = {
      id: id(2), state: '0-conf · fastest', line: '0 of 10 · seat 2 of 12 · lands in block +1spendable at 10', needs: '10 blocks', 'unlocks at': `#${fI(H + 10)}`, 'about when': '~20 m 30 s', '10–90 % span': '13–29 min',
      rate: '850,000 pcn/wt fastest', fee: `0.03485 XMR · $${(fee / 1e12 * 321.45).toFixed(4)} · CoinGecko`, size: '41,000 wt · 2 in → 2 out', position: 'seat 2 of 12 · block +1', seen: 'received 4 m ago · 2027-01-15 07:55:01 UTC',
      amount: 'hidden by RingCT: fog means private, not missing', ring: "16 · the network's rule · signature type not read", image: 'not read · key images, never “sender”', outs: '2 · one-time keys, never “to:”', lock: 'not read',
    };
    same([Object.keys(want).map((k) => f[k]), await slots(page)], [Object.values(want), `cur:+1${' none:'.repeat(9)}`], 'a pending one: where it is, what it needs, when, its rate by weight, fee, place and first sighting; what the page does not hold is `not read`');
    same([w.asked, await text(page, ASK)], [[], "read it from the nodeThis names the id to this site's server."], 'nothing was sent by opening it; one button offers to read the rest, and says that this names the id to this site\'s server');
    await page.focus(`${ASK} button`);
    await page.keyboard.press('Enter');
    await told(page, fig('lock'), 'none');
    await answers(page, w, 2);
    const g = await facts(page), s = (x) => `${x.slice(0, 8)}…${x.slice(-4)}`;
    same([w.asked, g.ring, g.image, g.outs, g.lock, g.rate, await text(page, ASK), await page.evaluate(() => document.activeElement.dataset.mmAsk ?? null)], [[`tx/${id(2)}`, `decoys/${id(2)}`], '16 · CLSAG · Bulletproofs+', `${s(keyOf(16))}${s(keyOf(17))}key images, never “sender”`, `${s(keyOf(256))} · tag a0${s(keyOf(257))} · tag a1one-time keys, never “to:”`, 'none', '850,000 pcn/wt fastest', 'read from the node', 'tx'], 'pressed, it is asked for once, and then once for the ages in its rings: rings, key images, one-time keys and lock are there, the rate stays the one by weight, and the focus is on the words that took the button\'s place');
    const why = await text(page, WHY);
    await press(page, row(4));
    await told(page, fig('id'), id(4));
    same([why, (await facts(page)).seen], ['model 2:03 a block, the mean of the recorded blocks · each block is memoryless, so the span widens with every block still needed', '— · nobody here saw it arrive'], 'the time is the mean of the recorded blocks, and one whose arrival nobody here saw says so');
    await ctx.close();
  },
  async () => {
    const w = world({ mined: { [H]: LISTED, [H - 9]: [id(931), ...Array.from({ length: 11 }, (_, i) => id(940 + i))] }, known: { [`tx/${LISTED[0]}`]: txIn(LISTED[0], H), [`tx/${LISTED[1]}`]: 500, [`tx/${id(931)}`]: txIn(id(931), H - 9) } });
    const { ctx, page, log } = await open(w);
    await ready(page);
    await pick(page, H, 0);
    await told(page, fig('lock'), 'none');
    await answers(page, w, 1);
    const f = await facts(page);
    same([w.asked, f.state, f.line, f.needs, f['unlocks at'], f.rate, f.size, f.position, f.fee, f.seen, await slots(page)], [[`block/${H}`, `block/${H}/weights`, `tx/${LISTED[0]}`, `decoys/${LISTED[0]}`], '1 conf', `1 of 10 · mined in ${fI(H)} · 9 morespendable at 10`, '9 blocks', `#${fI(H + 9)}`, '20,000 pcn/B', '2,348 B · 2 in → 2 out', `mined in ${fI(H)}`, '0.00004696 XMR · $0.0151 · CoinGecko', '— · not seen pending here', `on:·123 cur:·124 none:·125 none:·126 none:·127 none:·128 none:·129 none:·130 none:·131 none:·132`], "one out of a mined block's list is read at once, and once, and then the ages in its rings: its rate is by bytes, and one slot of ten is filled");
    await pick(page, H, 1);
    const failed = await told(page, ASK, 'read it againthe read failed · again in 15 s');
    const g = await facts(page);
    same([failed, g.fee, g.rate, g.size, g.ring, g.lock], ['read it againthe read failed · again in 15 s', '—', '—', '—', 'not read', 'could not be read'], 'when that fails, it says so, and what it does not know is an em-dash, `not read` or, of its lock, which its block could not say either, `could not be read`');
    await pick(page, H - 9, 0);
    await told(page, fig('lock'), 'none');
    const u = await facts(page);
    same([await shown(page), u.state, u.needs, u['about when'], u.line, (await slots(page)).startsWith('done:·114 done:·115'), await text(page, WHY)], [['tx', 'Unlocked', 931, true], 'unlocked', 'done', 'now', `10 of 10 · spendable since #${fI(H)}spendable at 10`, true, 'model nothing is left to wait for'], 'ten confirmations: unlocked, and spendable since the block that was the tenth');
    log.lookups = true;
    await ctx.close();
  },
  async () => {
    // a transaction with a lock of its own, a miner's own, and one the node does not know
    const X = [951, 952, 953].map(id), WEIGH = 160_000;
    // 900,000 is above the node's fourth rate, as the pool's own answer has it
    const w = world({ over: { [H + 1]: { block_weight: WEIGH } }, tiers: tiersAt(1, 1, 1, 1).map((t) => ({ ...t, rate: Math.min(t.rate, 900_000) })), known: { [`tx/${X[0]}`]: txIn(X[0], H - 1, { unlock_time: H + 200 }), [`tx/${X[1]}`]: { ...coinbaseIn(H - 1), txid: X[1] }, [`tx/${X[2]}`]: txIn(X[2], H - 1, { unlock_time: T0 + 2_592_000 }), [`tx/${id(1)}`]: 404, [`block/${H + 1}/weights`]: weightsOf(H + 1, [...[1, 2, 3, 101].map((n) => QROWS.find((r) => r.n === n)).map((r) => [r.w, r.rate]), [2_000, 20_000]], 1, WEIGH) } });
    const { ctx, page, log } = await open(w);
    await ready(page);
    const look = async (x) => { await find(page, x); await page.click(FOUND); await page.waitForFunction((x) => document.querySelector('[data-mm-i="id"]')?.textContent.startsWith(x), x.slice(0, 16)); return facts(page); };
    const a = await look(X[0]);
    same([a.line, a.needs, a.lock, await slots(page), await text(page, '.mm-ib h3')], [`2 of 201 · mined in ${fI(H - 1)} · 199 morespendable at 201`, '199 blocks', `until block ${fI(H + 200)} · the first block that may spend it`, `cur:${' none:'.repeat(9)}`, 'confirmations · one slot per tenth of 201 blocks'], 'a longer lock: 201 confirmations, a slot per tenth of them');
    const b = await look(X[1]);
    same([b.rate, b.fee, b.amount, b.ring, b.image, await page.$('[data-mm-funnel]')], ["— · a miner's own transaction pays none", '—', '— in all · to 1 output', 'no ring: it spends nothing', 'none: its coins are new', null], "a miner's own transaction has no fee, no ring and no funnel, and where the node did not say what it paid, an em-dash stands for that");
    const c = await look(X[2]);
    same([c.line, c.needs, c['unlocks at'], c.lock, await text(page, WHY)], [`2 · mined in ${fI(H - 1)} · its lock is a datespendable at that date`, 'its date', '—', 'until 2027-02-14 08:00:00 UTC', 'model its lock is a date, so no block brings it closer'], 'one that is locked until a date: no number of blocks brings it closer');
    same(w.asked, [`tx/${X[0]}`, `decoys/${X[0]}`, `tx/${X[1]}`, `tx/${X[2]}`, `decoys/${X[2]}`], 'what find has just asked is not asked again by opening its answer. The ages in its rings are, once, but for a miner\'s own, which has none');
    await press(page, row(1));
    await shows(page, 'Pending');
    await page.click(`${ASK} button`);
    same(await told(page, ASK, 'read it againthis node knows it neither in its pool nor in a block · again in 15 s'), 'read it againthis node knows it neither in its pool nor in a block · again in 15 s', 'and one that the node does not know is quoted as such');
    // it leaves the pool a moment after that, and then the block it is in comes
    await at(page, 1);
    w.rows = QROWS.filter((r) => r.n !== 1);
    await shows(page, 'Left the pool · waiting for the block', 5000);
    const left = await shown(page);
    await at(page, 40);
    w.head = H + 1;
    const mined = await shows(page, 'Mined', 6000);
    // its block's weights, and its lock with them, come a read later
    const LINE = `1 of 10 · mined in ${fI(H + 1)} · 9 morespendable at 10`, line = await told(page, fig('line'), LINE);
    same([left[1], mined[1], line, (await facts(page)).rate], ['Left the pool · waiting for the block', 'Mined', LINE, '900,000 pcn/wt fastest'], 'an open one is followed out of the pool into its block, and keeps the rate it had by weight');
    log.lookups = true;
    await ctx.close();
  },
);

section(null, async () => {
  // find's line stands for as long as the reader leaves it there, and so does what it is about
  const X = id(954), w = world({ mined: { [H]: LISTED }, known: { [`tx/${X}`]: txIn(X, H - 1), [`tx/${LISTED[0]}`]: txIn(LISTED[0], H), [`tx/${LISTED[1]}`]: txIn(LISTED[1], H) } });
  const { ctx, page, log } = await open(w);
  await ready(page);
  await find(page, X);
  const line = await text(page, '[data-mm-said]');
  // two others are read meanwhile, each more than 15 s after the one before
  for (const i of [0, 1]) { await at(page, 16 * (i + 1)); await pick(page, H, i); await told(page, fig('lock'), 'none'); }
  await press(page, FOUND);
  const head = (await shows(page, 'Mined'))[1], f = await facts(page);
  await answers(page, w, 1);
  same([await text(page, '[data-mm-said]') === line, head, f.line, f.rate, f.lock, w.asked], [true, 'Mined', `2 of 10 · mined in ${fI(H - 1)} · 8 morespendable at 10`, '20,000 pcn/B', 'none', [`tx/${X}`, `block/${H}`, `block/${H}/weights`, `tx/${LISTED[0]}`, `decoys/${LISTED[0]}`, `tx/${LISTED[1]}`, `decoys/${LISTED[1]}`, `decoys/${X}`]], "what find found can be opened for as long as its line stands, however much was read since: it says what it was told, and only the ages in its rings are asked for, which nobody had asked before");
  // one that find saw in the pool leaves it, and nobody follows it: then nobody has asked, and nobody knows
  await find(page, id(102));
  w.rows = QROWS.filter((r) => r.n !== 102);
  await answers(page, w, 2);
  const n = w.asked.length;
  await press(page, FOUND);
  const idle = [(await shows(page, 'Not looked up yet'))[1], (await facts(page)).line, (await facts(page)).rate, await slots(page), await text(page, ASK), w.asked.length - n];
  w.known[`tx/${id(102)}`] = 500;
  await page.click(`${ASK} button`);
  same([idle, (await shows(page, 'The read failed'))[1], (await facts(page)).line], [['Not looked up yet', '— of 10 · not looked up yetspendable at 10', '190,000 pcn/wt normal', `none:—${' none:'.repeat(9)}`, "read it from the nodeThis names the id to this site's server.", 0], 'The read failed', '— of 10 · the read failedspendable at 10'], 'one that left while nobody followed it: no zero stands for what nobody asked, no slot is marked, and nothing is said to be under way; after a read that failed neither');
  log.lookups = true;
  await ctx.close();
});

/* ══ §10 · privacy ════════════════════════════════════════════════════════ */
section("§10 · privacy — what is opened is in this page's memory and nowhere else", async () => {
  const [L, X] = [LISTED[0], id(955)], w = world({ mined: { [H]: LISTED }, known: { [`tx/${L}`]: txIn(L, H), [`tx/${X}`]: txIn(X, H - 1) } });
  const { ctx, page, log } = await open(w, { init: () => { window.__clip = []; window.__no = false; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => (window.__no ? Promise.reject(new Error('no')) : (window.__clip.push(t), Promise.resolve())) } }); } });
  await ready(page);
  /** What stays as it was, whatever is opened: a new database or cache could hold anything, so none may come. */
  const where = async () => (await page.evaluate(async () => [location.href, document.title, history.length, window.name, document.cookie, (await (window.caches?.keys() ?? [])).join(), (await indexedDB.databases()).map((d) => d.name).join()])).map(String);
  const from = await where(), like = (k) => k.slice(0, from.length);
  /** The same, the rest of what outlives the page, what it wrote to the console and what it sent. */
  const kept = async () => [...(await where()), ...(await page.evaluate(() => [JSON.stringify(history.state), JSON.stringify({ ...localStorage }), JSON.stringify({ ...sessionStorage })])), ...log.console.map((c) => c.text), ...log.reqs];
  const naming = (list, ...ids) => list.filter((s) => ids.some((x) => s.includes(x) || s.includes(x.slice(0, 16))));
  const FIVE = [1, 2, 3, 101, 201], early = [], jumps = [], open5 = [];
  const spots = () => page.$$eval('[data-mm-insp] .mm-acts button', (es) => es.map((e) => { const r = e.getBoundingClientRect(); return `${e.textContent} ${Math.round(r.left)} ${Math.round(r.top)}`; }).join());
  for (const n of FIVE) {
    await page.click(`${row(n)} .mm-c-id`);
    await shows(page, 'Pending');
    early.push(await page.evaluate((x) => window.__clip.length + (document.documentElement.outerHTML.includes(`/tx/${x}"`) ? 100 : 0) + document.querySelectorAll(`[data-mm-insp] a[href*="${x}"]`).length * 100, id(n)));
    await page.click('[data-mm-i-track]');
    const stood = await spots();
    await page.click('[data-mm-copy="id"]');
    await page.click('[data-mm-copy="link"]');
    await told(page, '[data-mm-copied="link"]', 'link copied · share it only where naming this transaction is fine');
    if (await spots() !== stood) jumps.push(`${stood} → ${await spots()}`);
    const k = await kept();
    open5.push(...naming(k, id(n)), ...(like(k).join() === from.join() ? [] : like(k)));
    await page.keyboard.press('Escape');
    await gone(page);
  }
  const clip = await page.evaluate(() => window.__clip);
  same([early, clip], [FIVE.map((_, i) => 2 * i), FIVE.flatMap((n) => [id(n), `${ORIGIN}/live/mempool/tx/${id(n)}`])], "the clipboard is written when `copy` or `copy link` is pressed and not before; the link is the address of this site's page for the transaction, and is in no document before");
  same(jumps, [], 'what is said of a copy comes after the three buttons and moves none of them from under the pointer');
  const after = await kept();
  same([open5, like(after), naming(after, ...FIVE.map(id)), w.asked], [[], from, [], []], 'five are opened, tracked, copied and closed: no id is in the address, the title, the history, storage, a cookie, the console or a request, neither while it is open nor afterwards');
  // two that are asked for: one out of a block's list, one that find looks up
  await pick(page, H, 0);
  await told(page, fig('lock'), 'none');
  const listed = naming(await kept(), L);
  await find(page, X);
  await press(page, FOUND);
  await page.waitForFunction((x) => document.querySelector('[data-mm-i="id"]')?.textContent.startsWith(x), X);
  const found = naming(await kept(), X);
  await escape(page);
  // the block in whose list it was is a step of the history, and the only one
  const one = from.with(2, String(Number(from[2]) + 1));
  same([listed, found, naming(await kept(), L, X).length, like(await kept()), await page.evaluate(() => window.__rq.filter(([p]) => /\/api\/xmr\/(tx|block|decoys)\//.test(p)).map((r) => r[2]))], [...[L, X].map((x) => [`${ORIGIN}/api/xmr/tx/${x}`, `${ORIGIN}/api/xmr/decoys/${x}`]), 4, one, Array(6).fill('no-store')], "one out of a block's list and one that find looked up are named by two requests for each, its record and then the ages in its rings, which the browser does not keep, and by nothing else, open or closed. Only the block in whose list the first was has become a step of the history");
  await page.click(`${row(102)} .mm-c-id`);
  await shows(page, 'Pending');
  const full = [await page.click('[data-mm-i-track]').then(() => told(page, '[data-mm-refused="open"]', 'five tracked already · stop one first'))];
  await page.waitForFunction(() => /five tracked already/.test(document.querySelector('[data-mm-news]')?.textContent), null, { timeout: 2000 }).catch(() => {});
  same(await page.$$eval('[role="status"], [role="alert"], [aria-live]', (es) => es.filter((e) => /five tracked already/.test(e.textContent)).map((e) => Object.keys(e.dataset).join())), ['mmNews'], "that no sixth can be tracked is said out loud once, by the lane, and not a second time by the inspector's own words");
  await page.evaluate(() => { window.__no = true; });
  await page.click('[data-mm-copy="link"]');
  full.push(await told(page, '[data-mm-copied="link"]', 'the browser refused, so nothing was copied'));
  await page.click('[data-mm-copy="id"]');
  full.push(await told(page, '[data-mm-copied="id"]', 'the browser refused'));
  same(full, ['five tracked already · stop one first', 'the browser refused, so nothing was copied', 'the browser refused'], 'a sixth cannot be tracked from here either; and a browser that refuses the clipboard is quoted as refusing');
  // a timer takes such words away again. Here it is due in the very moment in which the next ones come: after the page
  // was told of the press, or of the copy, and before it has drawn that. One that the page takes back does not come
  await page.evaluate(() => {
    const { setTimeout: set, clearTimeout: clear } = window, write = navigator.clipboard.writeText, due = {};
    window.setTimeout = (f, ms, ...a) => (ms === 6000 || ms === 4000 ? ((due[ms] = f), -ms) : set(f, ms, ...a));
    window.clearTimeout = (n) => (n < 0 ? delete due[-n] : clear(n));
    const fire = (ms) => { const f = due[ms]; delete due[ms]; window.__fired.push(f ? ms : 0); f?.(); };
    window.__fired = [];
    window.__waits = () => due[6000] && due[4000];
    window.__fire = () => {
      addEventListener('click', () => fire(6000), { once: true });
      navigator.clipboard.writeText = async (t) => { await new Promise((r) => { set(r); }); try { return await write(t); } finally { void (async () => { for (let i = 0; i < 20; i++) await 0; fire(4000); })(); } };
    };
  });
  const both = async (until) => { await page.click('[data-mm-i-track]'); await page.click('[data-mm-copy="id"]'); await page.waitForFunction(until); await done(page); return [await text(page, '[data-mm-news]'), await text(page, '[data-mm-copied="id"]')]; };
  const words = [await both(() => window.__waits())];
  await page.evaluate(() => window.__fire());
  words.push(await both(() => window.__fired.length === 2));
  same([...words, await page.evaluate(() => window.__fired)], [...Array(2).fill(['five tracked already · stop one first', 'the browser refused']), [6000, 4000]], 'words that come in the moment in which the ones before them are taken away stay: what the lane says out loud, and what is said of a copy');
  await ctx.close();
});

/* ══ §11 · the funnel ═════════════════════════════════════════════════════ */
/** Notes what each drawing of the funnel does: its strokes and its dots, by how they look. And counts every animation frame that anything asks for. */
const watchFunnel = () => {
  window.__fun = { draws: 0, last: null };
  const P = CanvasRenderingContext2D.prototype, own = (c) => c.canvas.closest?.('.mm-fun'), { clearRect, stroke, fillRect } = P;
  P.clearRect = function (...a) { if (own(this)) { window.__fun.draws++; window.__fun.last = { strokes: [], dots: [] }; } return clearRect.apply(this, a); };
  P.stroke = function (...a) { if (own(this)) window.__fun.last?.strokes.push(`${this.strokeStyle} ${this.lineWidth} ${this.getLineDash().length} ${this.globalAlpha}`); return stroke.apply(this, a); };
  P.fillRect = function (x, y, w, h) { if (own(this) && w < 5) window.__fun.last?.dots.push([`${this.fillStyle} ${w} ${h} ${this.globalAlpha}`, Math.round(x * 10), Math.round(y * 10)]); return fillRect.call(this, x, y, w, h); };
};
/** In `ms` from now: who asks for animation frames, and how many drawings of the funnel are made. */
const busy = async (page, ms) => {
  const draws = () => page.evaluate(() => window.__fun.draws), a = await draws();
  return { who: await asking(page, ms), draws: (await draws()) - a };
};
const looks = (l) => Object.values(l.reduce((m, x) => ({ ...m, [x]: (m[x] ?? 0) + 1 }), {})).sort((a, b) => b - a);
const FUN = '[data-mm-funnel]';
section('§11 · the funnel — drawn from what it is given, every strand alike, and still when nobody looks',
  alone(async () => {
    const w = world({ rows: QROWS.map((r) => (r.n === 1 ? { ...r, io: [1, 1] } : r.n === 2 ? { ...r, io: [6, 5] } : r)), known: { [`tx/${id(3)}`]: poolTx(3, { inputs: [{ key_image: keyOf(16), ring_member_count: 11, key_offsets: [] }], input_count: 1 }) } });
    // so low that there is a place in the sheet with neither the funnel nor the six pictures, which run on the same clock
    const { ctx, page } = await open(w, { init: watchFunnel, height: 600 });
    await ready(page); await settled(page);
    await calm(page);
    const closed = await busy(page, 700), got = [];
    for (const n of [1, 101, 2]) {
      await press(page, row(n));
      await page.waitForFunction((x) => document.querySelector('[data-mm-i="id"]')?.textContent.startsWith(x), id(n).slice(0, 16));
      await page.$eval(FUN, (e) => e.scrollIntoView({ block: 'center' }));
      await page.waitForFunction(() => window.__fun.last?.dots.length > 0, null, { timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(120);
      const d = await page.evaluate(() => window.__fun.last);
      got.push([await page.$eval(FUN, (e) => e.dataset.mmFunnel), looks(d.strokes.slice(0, -1).filter((s) => s.split(' ').at(-3) === '1')), looks(d.dots.map((x) => x[0])), (await page.$$eval(`${FUN} .mm-fl`, (es) => es.map((e) => e.textContent.trim()))).filter((t) => /×|more|fee/.test(t))]);
    }
    same(got.map((g) => [g[0], g[1][0], g[2], g[3]]), [
      // one dot for each member of a ring, three for each key image and output, three for the fee
      ['16/1/1', 16, [16, 6, 3], ['1 input × 16 members', 'fee 0.036 XMR · public']],
      ['32/2/2', 32, [32, 12, 3], ['2 inputs × 16 members', 'fee 0.006 XMR · public']],
      ['64/4/4', 64, [64, 24, 3], ['6 inputs × 16 members · 4 drawn', '+1 more output', 'fee 0.03485 XMR · public']],
    ], 'one input, two, and six with five outputs: 16 strands for each ring, up to four of each drawn and the rest in words; all strands of all rings are drawn with the same stroke, and their dots with the same dot');
    const view = await busy(page, 1000);
    // every member's strand has the same x at the same part of its way, so that part can be read off the dot's own x
    const wide = await page.$eval(`${FUN} canvas`, (e) => e.clientWidth), ring = () => page.evaluate(() => window.__fun.last.dots.filter((d, _, l) => d[0] === l[0][0]).map((d) => d[1] / 10 + 1.2));
    const far = (x) => { let [lo, hi] = [0, 1]; for (let i = 0; i < 30; i++) { const u = (lo + hi) / 2, v = 1 - u; if ((v * v * v * 6 + 3 * v * v * u * 62 + 3 * v * u * u * 84 + u * u * u * 118) * wide / 303 < x) lo = u; else hi = u; } return lo; };
    const d0 = await ring();
    await page.waitForTimeout(500);
    const d1 = await ring(), went = d0.map((x, i) => (far(d1[i]) - far(x) + 1) % 1), odd = went.filter((v) => Math.abs(v - went[0]) > 0.01).length;
    same([went.length, went[0] > 0.02 && went[0] < 0.9, odd], [64, true, 0], 'the dots of all 64 members come equally far in the same time, so none of them stands out by its pace');
    const at0 = await page.evaluate(() => window.__fun.last.dots.map((d) => d[1]).join());
    await page.waitForTimeout(200);
    const moved = at0 !== await page.evaluate(() => window.__fun.last.dots.map((d) => d[1]).join());
    await page.$eval('[data-mm-body]', (e) => { e.scrollTop += (e.querySelector('[data-mm-pics]').getBoundingClientRect().bottom + e.querySelector('[data-mm-funnel]').getBoundingClientRect().top - e.getBoundingClientRect().top - e.getBoundingClientRect().bottom) / 2; });
    await page.waitForTimeout(250);
    const away = await busy(page, 700);
    await escape(page);
    await page.waitForTimeout(100);
    const after = await busy(page, 700);
    // the site's own background asks for frames all the time. Whoever asks beside it does so for the funnel
    const more = (b) => Object.keys(b.who).filter((s) => !(s in closed.who)).length;
    R.ok(more(view) === 1 && view.draws >= 5 && view.draws <= 33 && moved && more(away) + away.draws + more(after) + after.draws + closed.draws === 0, `in view its dots move, ${view.draws} drawings in a second, and one clock asks for frames; closed, or scrolled to where neither it nor a picture is in view, that clock stands and nothing is drawn`, JSON.stringify([closed, view, moved, away, after]));
    await press(page, row(3));
    await shows(page, 'Pending');
    await page.click(`${ASK} button`);
    await page.waitForFunction(() => document.querySelector('[data-mm-funnel]')?.dataset.mmFunnel === '11/1/2', null, { timeout: 3000 }).catch(() => {});
    same(await page.$eval(FUN, (e) => [e.dataset.mmFunnel, e.querySelector('.mm-fl').textContent]), ['11/1/2', '1 input × 11 members'], 'and a ring of another size, once it is read, has that many strands');
    await ctx.close();
  }),
  alone(async () => {
    const w = world();
    const { ctx, page } = await open(w, { init: watchFunnel, reduce: true });
    await ready(page);
    await press(page, row(2));
    await page.waitForSelector(FUN);
    await page.$eval(FUN, (e) => e.scrollIntoView({ block: 'center' }));
    await page.waitForFunction(() => window.__fun.last?.dots.length > 0, null, { timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(300);
    const dots = () => page.evaluate(() => window.__fun.last.dots.join(' '));
    const a = await dots(), b = await busy(page, 900);
    const turned = await page.$$eval('.mm-insp *', (es) => es.flatMap((e) => [null, '::before', '::after'].map((p) => getComputedStyle(e, p).transform)).filter((t) => t !== 'none' && t !== ''));
    R.ok(Object.values(b.who).every((n) => n < 3) && b.draws === 0 && a.length > 0 && a === await dots() && turned.length === 0, 'under reduced motion the dots stand, nothing asks for one frame after another, and nothing in the inspector is transformed', JSON.stringify([b, a.length, turned.slice(0, 2)]));
    await ctx.close();
  }),
);

/* ══ §12 · several blocks at once ═════════════════════════════════════════ */
/** The middles of these slabs, in the vessel's own coordinates. */
const middles = (page, hs) => page.evaluate((hs) => { const v = document.querySelector('.mm-ves').getBoundingClientRect(); return hs.map((h) => { const r = document.querySelector(`.mm-rib > [data-key="${h}"] .mm-face`).getBoundingClientRect(); return [r.left + r.width / 2 - v.left, r.top + r.height / 2 - v.top]; }); }, hs);
/** Every word beside the switch from now on. */
const listen = (page) => page.evaluate(() => { window.__words = []; const e = document.querySelector('.mm-proj .mm-hd'); new MutationObserver(() => { const t = document.querySelector('[data-mm-f="state"]')?.textContent; if (t && t !== window.__words.at(-1)) window.__words.push(t); }).observe(e, { subtree: true, childList: true, characterData: true }); });
const word = (page) => text(page, '[data-mm-f="state"]');
section('§12 · several blocks at once — every transaction flies to its own slab', ...[
  // [the blocks' own transactions, oldest first; each block's are of a tier of its own, so of a colour of its own]. The
  // node that answers for three blocks says how far the chain is, as on the live site; the one for two does not
  [[[1, 2], [3, 4, 5]], 'two', null],
  [[[1, 2], [3, 4, 5], [101, 102]], 'three', H + 3],
].map(([took, name, tip]) => moving(async () => {
  const hs = took.map((_, i) => H + 1 + i), GO = took.flat();
  const wait = tip ? `a block took ${GO.length + 1} · waiting for it` : `${GO.length + 1} left · waiting for the block`;
  const w = world({ mined: Object.fromEntries(took.map((ns, i) => [hs[i], ns.map(id)])) });
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page); await settled(page);
  const f = await readField(page), x = expectField(QROWS, f.w, f.h);
  // they are out of the pool first, as on the live site: the block list is up to 15 s behind. No list will name 201
  Object.assign(w, { rows: QROWS.filter((r) => ![...GO, 201].includes(r.n)), tip });
  const left = await told(page, '[data-mm-f="state"]', wait);
  await answers(page, w, 1);
  const seats = await painted(page, x);
  await listen(page);
  await rec(page);
  await at(page, 30);
  w.head = hs.at(-1);
  await page.waitForFunction(() => document.querySelector('.mm-rib')?.dataset.strokes === '1', null, { timeout: 8000 });
  await strokeOver(page);
  const mid = await middles(page, hs);
  await page.waitForTimeout(400);
  await settled(page);
  const tp = await tape(page), frames = tp.f.map((q) => sortOut(q, x));
  // each tier's squares that are on no seat, in the last drawings before the stroke ended: nearest to which slab?
  const RANKS = took.map((ns) => ({ 1: 0, 3: 1, 101: 2 })[ns[0]]);
  const near = RANKS.map((rank) => {
    const air = frames.filter((q) => q.t <= tp.end + 100 && q.loose.some((s) => s[2] === rank));
    const last = air.at(-1)?.loose.filter((s) => s[2] === rank) ?? [];
    if (last.length < 20) return `${last.length} squares in ${air.length} drawings`;
    const c = [0, 1].map((k) => last.reduce((s, q) => s + q[k], 0) / last.length);
    const d = mid.map((m) => Math.hypot(c[0] - m[0], c[1] - m[1]));
    return hs[d.indexOf(Math.min(...d))];
  });
  same([left, seats, near], [wait, QROWS.map((r) => r.n).join(), hs], `${name} blocks between two checks: what left stands at its seats until they come, and then the transactions of each fly to that block's own slab`);
  // each list ends the wait of its own: 6 of them, then the 3 of the later block and the one that no list names, then none
  const counts = (await page.evaluate(() => window.__words)).filter((t) => /waiting/.test(t)).map((t) => Number(/\d+/.exec(t)[0])), rest = took.map((_, i) => took.slice(i).flat().length + 1);
  same([w.asked, await word(page), counts.filter((n) => !rest.includes(n)), await painted(page, expectField(w.rows, f.w, f.h))], [hs.map((h) => `block/${h}`), 'still · settled', [], w.rows.map((r) => r.n).join()], `${name} blocks: each list is read once, the oldest first; then nothing is left \`waiting for the block\`, and the one that no list names is gone`);
  await ctx.close();
})));
section(null, moving(async () => {
  // both have left; the block list knows only the first of the two blocks yet, and the node already has the second
  const w = world({ mined: { [H + 1]: [id(1)], [H + 2]: [id(101)] } });
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page); await settled(page);
  const f = await readField(page), y = expectField(QROWS.filter((r) => r.n !== 1), f.w, f.h);
  Object.assign(w, { rows: QROWS.filter((r) => ![1, 101].includes(r.n)), tip: H + 2 });
  const said = [await told(page, '[data-mm-f="state"]', 'a block took 2 · waiting for it')];
  await at(page, 30);
  w.head = H + 1;
  await page.waitForFunction(() => document.querySelector('.mm-rib')?.dataset.strokes === '1', null, { timeout: 8000 });
  await strokeOver(page);
  await answers(page, w, 2);
  await settled(page);
  said.push(await told(page, '[data-mm-f="state"]', 'a block took 1 · waiting for it'));
  // the first one has flown. Were the second gone too, all behind it would have moved up, and the last seats were empty
  const stood = await painted(page, y);
  await rec(page);
  await at(page, 45);
  w.head = H + 2;
  await page.waitForFunction(() => document.querySelector('.mm-rib')?.dataset.strokes === '2', null, { timeout: 8000 });
  await strokeOver(page);
  await answers(page, w, 1);
  await settled(page);
  same([said, w.asked, await word(page)], [['a block took 2 · waiting for it', 'a block took 1 · waiting for it'], [`block/${H + 1}`, `block/${H + 2}`], 'still · settled'], "one of the two is in the block after the first: when the first list comes, only that list's own transaction goes, and the other waits for its own");
  const tp = await tape(page), { n } = y.txs.find((t) => t.r.n === 101);
  const flew = Math.max(...tp.f.map((q) => sortOut(q, y).loose.filter((s) => s[2] === 2).length));
  same([stood, flew >= n * 0.9], [y.txs.map((t) => t.r.n).join(), true], `and it has not faded in between: it stood at its seat, and all its ${n} grains fly when its own list comes`);
  await ctx.close();
}));

section(null,
  moving(async () => {
    // the reader looks away for a while and seven blocks come. The third of them cannot be read, and nothing is recorded yet
    const w = world({ record: [], mined: { [H + 1]: [1, 2, 3, 990].map(id), [H + 2]: [id(101)] }, known: { [`block/${H + 3}`]: 500 } });
    const { ctx, page, log } = await open(w);
    await cellReady(page); await settled(page);
    await answers(page, w, 1);
    const f = await readField(page), OUT = [1, 2, 3, 101, 201];
    w.rows = QROWS.filter((r) => !OUT.includes(r.n));
    const left = await told(page, '[data-mm-f="state"]', `${OUT.length} left · waiting for the block`);
    await at(page, 30);
    w.head = H + 7;
    await page.waitForFunction(() => document.querySelector('.mm-rib')?.dataset.strokes === '1', null, { timeout: 8000 });
    await strokeOver(page);
    await answers(page, w, 2);
    await settled(page);
    const rib = await readRibbon(page);
    same([left, w.asked, rib.filter((s) => s.kind === 'mined').slice(0, 7).map((s) => Number(s.key))], [`${OUT.length} left · waiting for the block`, [1, 2, 3, 4, 5].map((i) => `block/${H + i}`), [7, 6, 5, 4, 3, 2, 1].map((i) => H + i)], 'seven blocks between two checks: the lists of the first five are read, the oldest first, and no more');
    same([await word(page), await painted(page, expectField(w.rows, f.w, f.h))], ['still · settled', w.rows.map((r) => r.n).join()], 'one of those lists cannot be read, and the wait ends all the same: nothing is left `waiting for the block`');
    same(await audits(page, [1, 2, 3, 4, 5, 6, 7].map((i) => H + i)), ['session ▲1 ▼3', null, null, null, null, null, null], 'the first of them is compared with the projection that this page had for it: six were projected, three of them came, and one that nobody here saw; for the others there was none');
    log.lookups = true;
    await ctx.close();
  }),
  moving(async () => {
    // the node that gives the new block's list has another block at that height, one that holds what has left: nothing says that this one does
    const w = world({ record: [], known: { [`block/${H + 1}`]: { ...blockOf(H + 1, [1, 2, 3].map(id)), hash: hex('9') } } });
    const { ctx, page, log } = await open(w);
    await cellReady(page); await settled(page);
    await answers(page, w, 1);
    await press(page, `${row(1)} [data-mm-act]`);
    w.rows = QROWS.filter((r) => r.n > 3);
    await told(page, '[data-mm-f="state"]', '3 left · waiting for the block');
    const f = await readField(page);
    await at(page, 30);
    w.head = H + 1;
    await page.waitForFunction(() => document.querySelector('.mm-rib')?.dataset.strokes === '1', null, { timeout: 8000 });
    await strokeOver(page);
    await answers(page, w, 2);
    await settled(page);
    const NOWHERE = "not in this node's pool";
    same([await laneSays(page, 1, NOWHERE), await word(page), await painted(page, expectField(w.rows, f.w, f.h)), await audits(page, [H + 1]), w.asked], [NOWHERE, 'still · settled', w.rows.map((r) => r.n).join(), [null], [`block/${H + 1}`, `tx/${id(1)}`]], 'a list that comes from another block at that height is not the list of the one that came: nobody is said to be in it, it is compared with no projection, and the wait ends as after a read that failed');
    log.lookups = true;
    await ctx.close();
  }),
  moving(async () => {
    // it leaves the pool, and there is no block that could have it: the lane, the inspector and the field stop waiting together
    const w = world({ tip: H, mined: { [H + 1]: [id(201)] }, known: { [`block/${H + 1}/weights`]: weightsOf(H + 1, [[20_000, 30_000]]) } });
    const { ctx, page } = await open(w);
    await ready(page); await cellReady(page); await settled(page);
    // a list that came before the first block did would take that one for a new one
    await answers(page, w, 1);
    await press(page, `${row(201)} [data-mm-act]`);
    await press(page, row(201));
    await shows(page, 'Pending tracked 1');
    w.rows = QROWS.filter((r) => r.n !== 201);
    const WAITS = 'left the pool · waiting for the block', NONE = 'left the pool · in no block seen here', big = (t) => `L${t.slice(1)} tracked 1`;
    const all = async (words) => [await laneSays(page, 1, words), (await shows(page, big(words)))[1]];
    const a = await all(WAITS);
    await at(page, 3);
    const b = [...await all(NONE), await told(page, '[data-mm-f="state"]', 'still · settled'), [...w.asked]];
    // and it is no last word: a block comes after all, and its list names it
    await at(page, 30);
    w.head = w.tip = H + 1;
    const MINED = `in ${fI(H + 1)} · 1 of 10 · ~18 min to go`;
    same([a, b, await laneSays(page, 1, MINED), w.asked], [[WAITS, big(WAITS)], [NONE, big(NONE), 'still · settled', []], MINED, [`block/${H + 1}`, `block/${H + 1}/weights`]], 'one that left, with the list of every block in: the second answer without it ends the wait in the lane, the inspector and the field, and not a minute; a block that has it after all is still its block');
    await ctx.close();
  }),
);

/* ══ §13 · one node's height ══════════════════════════════════════════════ */
section("§13 · one node's height, twelve too high — nothing is counted from it, and nobody reads it", async () => {
  const X = id(961), TOP = H + 12;
  const w = world({ tip: TOP, mined: { [H]: [X, ...LISTED.slice(1)] }, known: { [`tx/${X}`]: txIn(X, H) } });
  const { ctx, page, log } = await open(w);
  await ready(page);
  await answers(page, w, 2);
  const find = async (entry) => { await page.fill(BOX, entry); await page.press(BOX, 'Enter'); };
  await find(X);
  const FOUND = `mined in ${fI(H)} · 1 confirmation · 2 in · 2 out · 2,348 B · 20,000 pcn/B`, LANE = `in ${fI(H)} · 1 of 10 · ~18 min to go`;
  const a = await told(page, '[data-mm-said][role="status"]', FOUND);
  await page.click('[data-mm-find-track]');
  const b = await laneSays(page, 1, LANE);
  await page.click('[data-mm-lane-open]');
  await shows(page, 'Mined tracked 1');
  const c = await facts(page);
  same([a, b, c.state, c.line, c.needs, c['unlocks at']], [FOUND, LANE, '1 conf', `1 of 10 · mined in ${fI(H)} · 9 morespendable at 10`, '9 blocks', `#${fI(H + 9)}`], "a transaction in the newest block is at 1 of 10 in find's answer, in the lane and in the inspector");
  // a height that only that node has may be asked for; what comes back is not counted
  w.over = { [H + 5]: { timestamp: T0 - 10 } };
  await find(String(H + 5));
  const AHEAD = `block ${fI(H + 5)} · — confirmations · 5 tx · 30.0 KB · 10 s ago`;
  const d = await told(page, '[data-mm-said][role="status"]', AHEAD);
  await page.click('[data-mm-find-open]');
  await shows(page, `Block ${fI(H + 5)}`);
  const e = await facts(page);
  same([d, e.state, e.conf, w.asked.slice(-2)], [AHEAD, '', '— · the block list has not reached it', [`block/${H + 5}`, `block/${H + 5}/weights`]], 'a block above the block list may be asked for, and has an em-dash for its confirmations in find and in the inspector');
  await escape(page);
  const none = [];
  for (const sel of ['.mm', 'title']) none.push(await page.$eval(sel, (el, t) => el.textContent.includes(t) || el.outerHTML.includes(t), fI(TOP)));
  same([none, (await MM_TEXT(page)).includes(fI(TOP))], [[false, false], false], 'no line and no label prints the higher number');
  log.lookups = true;
  await ctx.close();
});

/* ══ §14 · first sightings ════════════════════════════════════════════════ */
section('§14 · first sightings — a time that was known stays known',
  async () => {
    const w = world({ answer: { receive_time_source: 'first_seen' } });
    const { ctx, page } = await open(w);
    await ready(page);
    await press(page, `${row(1)} [data-mm-act]`);
    // from the lane: a table whose own row is open stands still, and would keep its times anyway
    await press(page, '[data-mm-lane-open]');
    await shows(page, 'Pending tracked 1');
    await answers(page, w, 1);
    const cell = (n) => page.$eval(`${row(n)} [role="gridcell"]:nth-child(7)`, (e) => e.textContent.trim());
    const all = async () => [await cell(1), await cell(101), await text(page, '[data-mm-tracked="1"] [data-mm-k="seen"]'), (await facts(page)).seen, await text(page, '[data-mm-fig="mempool"] [data-mm-sub]')];
    const first = await all();
    const KNOWN = ['5 m', '3 m', 'seen here 5 m ago', 'seen here 5 m ago · 2027-01-15 07:55:00 UTC', '415.0 KB · first seen here 5 m ago'];
    // a fresh server has seen none of them arrive, and the one after it has seen them all just now
    w.rows = QROWS.map((r) => ({ ...r, seen: null }));
    await answers(page, w, 2);
    const blank = await all();
    w.rows = QROWS.map((r) => ({ ...r, seen: -3 }));
    await answers(page, w, 2);
    same([first, blank, await all()], [KNOWN, KNOWN, KNOWN], 'a fresh server that saw none of them, or all of them just now: the table, the lane, the inspector and the strip keep the times they had');
    w.rows = QROWS.map((r) => ({ ...r, seen: r.n === 1 ? -900 : null }));
    await answers(page, w, 2);
    same([await cell(1), (await facts(page)).seen], ['15 m', 'seen here 15 m ago · 2027-01-15 07:45:00 UTC'], 'an earlier time does replace a later one');
    // one that comes without a time, though the answer before did not list it
    await escape(page);
    await page.evaluate(() => document.activeElement.blur());
    w.rows = [...QROWS.map((r) => ({ ...r, seen: null })), { n: 301, block: null, w: 2_000, rate: 21_000, tier: 'slow', seen: null }];
    await page.waitForSelector(row(301), { timeout: 5000 });
    await at(page, 40);
    await answers(page, w, 1);
    same(await cell(301), '40 s', "one that comes without a time, and that an earlier answer did not list, has the page's own");
    await ctx.close();
  },
  async () => {
    // the node's own times first. All of these leave, one of them into a block, and what comes after them has the site's times
    const w = world({ mined: { [H + 1]: [id(1), id(101)] } });
    const { ctx, page } = await open(w);
    await ready(page);
    await press(page, `${row(101)} [data-mm-act]`);
    const col = () => page.$eval('[data-mm-table] [role="columnheader"].mm-c-age', (e) => e.textContent.trim());
    const before = [await col()];
    // these answers have the site's times already, and the page still shows the node's for all of them
    w.answer = { receive_time_source: 'first_seen' };
    await answers(page, w, 2);
    before.push(await col());
    w.rows = [{ n: 301, block: 1, w: 2_000, rate: 21_000, tier: 'slow', seen: 20 }];
    await page.evaluate(() => document.activeElement.blur());
    await page.waitForSelector(row(301), { timeout: 5000 });
    await at(page, 30);
    w.head = H + 1;
    await page.waitForSelector(slab(H + 1), { timeout: 8000 });
    await at(page, 90);
    await answers(page, w, 2);
    const after = await told(page, '[data-mm-table] [role="columnheader"].mm-c-age', 'seen here');
    await pick(page, H + 1, 0);
    await shows(page, 'Mined');
    const own = (await facts(page)).seen;
    await press(page, '[data-mm-lane-open]');
    await shows(page, 'Mined tracked 1');
    same([before, after, own, (await facts(page)).seen], [['received', 'received'], 'seen here', 'received 6 m ago · 2027-01-15 07:55:00 UTC', 'received 4 m ago · 2027-01-15 07:56:40 UTC'], "the times change over from the node's to the site's: what was mined before that, tracked or not, keeps the word for the clock that its time is by");
    await ctx.close();
  },
);

/* ══ §15 · every state ════════════════════════════════════════════════════ */
section('§15 · every state in its own words, in each of the three views, at 1440 and 390 px', ...[[1440, 900], [390, 844]].map(([width, height]) => async () => {
  const w = world({ queue: 'silent', chain: 'ok', attr: 'silent' });
  const { ctx, page, log } = await open(w, { width, height });
  log.lookups = true;
  const bad = [];
  let n = 0;
  const is = async (name, sel, words, ms = 6000) => { n++; const got = await told(page, sel, words, ms); if (got !== words) bad.push(`${name}: ${got}`); };
  const words = fig('words'), note = fig('note'), title = '[data-mm-insp] [data-mm-heading]';
  /** The next block's view, open from its slab. */
  const next = async () => { await page.waitForSelector(slab(H + 1)); await press(page, slab(H + 1)); };
  await next();
  await is('next, loading', words, 'reading the pool');
  w.queue = 'unlisted'; await page.reload({ waitUntil: 'load' }); await next();
  await is('next, unlisted', words, 'the node gave no pool list');
  w.queue = 'malformed'; await page.reload({ waitUntil: 'load' }); await next();
  await is('next, failed', words, 'the pool read failed');
  w.queue = 'nomodel';
  await is('next, no model', words, 'no model · the node reported no block weight limit');
  w.queue = 'ok'; w.unlisted = 40;
  await is('next, cut', note, 'first 12 of 52 listed');
  w.unlisted = undefined; w.complete = false;
  await is('next, partial', note, 'pool list: read in part');
  w.complete = undefined; w.rows = [];
  await is('next, empty', fig('line'), 'nothing queued this deep · mined now it would carry only its coinbase0 projected blocks');
  n++; { const f = await facts(page), got = [f.median, f.span, f.fees, f.txs, f.weight, f.behind]; if (JSON.stringify(got) !== JSON.stringify(['— · no fee market right now', '—', '0.00000000 XMR · the reward is the 0.6 XMR tail alone', '0 of 0 pending', '0.0 KB · 0 % of the 300.0 KB median', 'nothing waits deeper'])) bad.push(`next, empty: ${JSON.stringify(got)}`); }
  w.rows = undefined;
  await page.waitForSelector(row(2));
  w.queue = 'malformed'; await again(page); await at(page, 40);
  await is('next, held', note, 'the pool read failed · pool list 40 s old');
  await press(page, row(2));
  await is('tx, held', note, 'the pool read failed · pool list 40 s old');
  await is('tx, held', title, 'Pending');
  await at(page, 151);
  await is('tx, expired', title, 'Last seen pending · no pool list for over 150 s');
  n++; { const f = await facts(page), got = [f.needs, f['unlocks at'], f['about when'], f.position]; if (got.join() !== '—,—,—,last known: seat 2 · block +1') bad.push(`tx, expired: ${got}`); }
  await next();
  await is('next, expired', words, 'no pool list for over 150 s');
  w.queue = 'ok'; w.unlisted = 40;
  await page.waitForSelector(row(2)); await press(page, row(2));
  await is('tx, cut', note, 'first 12 of 52 listed');
  w.unlisted = undefined; w.queue = 'nomodel';
  await is('tx, no model', fig('position'), 'seat 2 of 12 · no model');
  w.queue = 'ok'; w.rows = [];
  await is('tx, empty pool', title, 'Left the pool · waiting for the block');
  w.rows = undefined;
  await is('tx, back again', title, 'Pending');
  // loading and failing for a transaction that only the node has
  w.known[`tx/${LISTED[0]}`] = 500; w.mined = { [H]: LISTED, [H - 1]: [] }; w.over = { [H - 1]: { tx_count: 0 } };
  await press(page, slab(H));
  await page.waitForSelector('[data-mm-i-tx]');
  w.blockDelay = 900;
  await press(page, '[data-mm-i-tx]');
  await is('tx, loading', '[data-mm-ask="tx"] button', 'asking the node');
  await is('tx, failed', '[data-mm-ask="tx"] [role="status"]', 'the read failed');
  await press(page, slab(H - 4));
  await is('block, loading', '[data-mm-ask="block"]', 'reading the block from the node');
  await is('block, loading', fig('list'), 'reading the block from the node', 300);
  await is('block, loading', fig('nomosaic'), "The mosaic needs the block's list, which is being read. The bar is from the recorded fee row.", 300);
  w.blockDelay = 0; w.known[`block/${H - 5}`] = 500; w.noList = true;
  await press(page, slab(H - 5));
  await is('block, failed', '[data-mm-ask="block"] [role="status"]', 'the read failed');
  await is('block, failed', fig('nomosaic'), "The mosaic needs the block's list, which could not be read. The bar is from the recorded fee row.");
  await press(page, slab(H - 6));
  await is('block, no whole list', fig('list'), 'the node gave no whole list of its transactions');
  await is('block, no whole list', fig('nomosaic'), "The mosaic needs the block's list, which the node did not give whole. The bar is from the recorded fee row.");
  await press(page, slab(H - 1));
  w.noList = false;
  await is('block, empty', fig('list'), "empty block: only the miner's own transaction");
  await is('block, names never came', `${fig('who')} [data-mm-say]`, 'the recorded names are unavailable');
  // the records are too old, and the block list is an old one that is marked as such in the page's head
  w.record = null; w.chain = 'down';
  await page.route('**/api/feeds?*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: 'null' }));
  await Promise.all([again(page, '/api/xmr/tip'), again(page, 'src=blockfees')]);
  await at(page, 1500);
  await press(page, slab(H));
  await page.waitForFunction(() => document.querySelector('[data-mm-insp] [data-mm-i="median"]')?.textContent.trim() === '—', null, { timeout: 8000 }).catch(() => {});
  n++; { const f = await facts(page), got = [f.payouts, f.median, f.fees, f.audit, f.who]; if (got.join('|') !== '—|—|—|—|—the recorded names are unavailable') bad.push(`block, records expired: ${got.join('|')}`); }
  R.ok(bad.length === 0, `${width} px: loading, unlisted, failed, no model, cut, read in part, empty, held and expired: each in its words in the three views (${n} readings)`, bad.slice(0, 6).join(' | '));
  await ctx.close();
}));

/* ══ §16 · type, contrast, controls ═══════════════════════════════════════ */
section('§16 · type, contrast, controls, the Tab key', ...[[1760, 900], [1440, 900], [700, 900], [390, 844], [320, 700]].map(([width, height]) => async () => {
  const BIG = id(971);
  const w = world({
    rows: QROWS.map((r) => (r.n === 2 ? { ...r, io: [146, 16], w: 149_400, rate: 4_938_745 } : r.n === 5 ? { ...r, io: [1, 2] } : r)), mined: { [H + 1]: [1, 3, 4].map(id), [H]: [BIG, ...LISTED.slice(1)], [H - 1]: LISTED, [H - 2]: LISTED, [H - 3]: LISTED },
    over: { [H + 1]: { block_weight: 130_000, tx_count: 3 } },
    attr: [[H + 1, 'viewkey', 2], [H, 'shape', 740, 'sidechain'], [H - 1, null, 1, 'list', 'birch'], [H - 2, null, 1, 'disputed'], [H - 3, 'shape', 12]],
    known: { [`tx/${BIG}`]: txIn(BIG, H, { input_count: 7, inputs: Array.from({ length: 7 }, (_, i) => ({ key_image: keyOf(16 + i), ring_member_count: 16, key_offsets: [] })), output_count: 16, outputs: Array.from({ length: 16 }, (_, i) => ({ stealth_key: keyOf(256 + i), view_tag: 'af' })), unlock_time: H + 100_000 }), [`tx/${coinbaseOf(H + 1)}`]: coinbaseIn(H + 1, 6) },
  });
  const { ctx, page } = await open(w, { width, height });
  await ready(page); await cellReady(page);
  for (const n of [1, 101]) await press(page, `${row(n)} [data-mm-act]`);
  await answers(page, w, 1);
  await at(page, SP);
  w.head = H + 1; w.rows = w.rows.filter((r) => ![1, 3, 4].includes(r.n));
  await page.waitForSelector(`.mm-rib [data-key="${H + 1}"][data-kind="mined"] .mm-pip`, { timeout: 8000 });
  await answers(page, w, 1);
  const ill = [];
  let n = 0, min = 99, views = 0;
  const look = async (name, sel, wait) => {
    await press(page, sel);
    // a mined block is whole once its list is there
    if (/^a block|^a claim|^a disputed|^a form/.test(name)) await page.waitForSelector('[data-mm-i-tx]', { timeout: 5000 });
    await page.waitForSelector(`[data-mm-insp] ${wait}`, { timeout: 5000 });
    await page.$$eval('[data-mm-insp] details', (es) => es.forEach((e) => { e.open = true; }));
    await page.waitForTimeout(250);
    const f = await faults(page, '.mm-insp', '.sr-only, .mm-fog, .mm-funnel canvas');
    // and no two of its texts on top of each other, and no word cut in two at the end of a line but for a hash
    const met = await page.evaluate(() => {
      const box = (e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }, out = [];
      const es = [...document.querySelectorAll('.mm-insp *')].filter((e) => !e.closest('.sr-only, .mm-fog') && !e.closest('.mm-tf > i, .mm-mos > i') && [...e.childNodes].some((k) => k.nodeType === 3 && k.textContent.trim())).map((e) => [e, box(e)]).filter(([, r]) => r.width);
      es.forEach(([a, p], i) => es.slice(i + 1).forEach(([b, q]) => { if (!a.contains(b) && !b.contains(a) && p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 3 && q.top < p.bottom - 3 && (a.closest('dl, .mm-fun, .mm-cv, .mm-sl, .mm-ih, .mm-slots') ?? 1) === (b.closest('dl, .mm-fun, .mm-cv, .mm-sl, .mm-ih, .mm-slots') ?? 2)) { const [ra, rb] = [a, b].map((e) => [...e.getClientRects()]); if (ra.some((x) => rb.some((y) => x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 3 && y.top < x.bottom - 3))) out.push(`"${a.textContent.trim().slice(0, 20)}" on "${b.textContent.trim().slice(0, 20)}"`); } }));
      const g = document.createRange();
      for (const [e] of es) if (!e.closest('.mm-hash, pre')) for (const k of e.childNodes) if (k.nodeType === 3) for (const m of k.textContent.matchAll(/[^\s–-]+/g)) {
        g.setStart(k, m.index); g.setEnd(k, m.index + m[0].length);
        if (m[0].length < 60 && new Set([...g.getClientRects()].map((r) => Math.round(r.top))).size > 1) out.push(`"${m[0]}" is cut in two`);
      }
      // two texts of different parts on one line, with no more between them than between two letters, read as one word
      const words = document.createTreeWalker(document.querySelector('.mm-insp'), NodeFilter.SHOW_TEXT), ends = (k) => { g.selectNodeContents(k); return [...g.getClientRects()].filter((r) => r.width); };
      for (let a = null, b; (b = words.nextNode());) {
        if (!b.textContent.trim()) { a = null; continue; }
        if (b.parentElement.closest('.sr-only, .mm-hash')) continue;
        if (a && a.parentElement !== b.parentElement && !/\s$/.test(a.textContent) && !/^\s/.test(b.textContent)) {
          const p = ends(a).at(-1), q = ends(b)[0];
          if (p && q && Math.abs(p.bottom - q.bottom) < 8 && q.left > p.left && q.left - p.right < 4) out.push(`"${a.textContent.slice(-16)}" runs into "${b.textContent.slice(0, 16)}"`);
        }
        a = b;
      }
      // the head: each part has the room it needs, and the × keeps its size beside the longest state
      for (const e of document.querySelector('.mm-ih').children) if (box(e).right > e.getBoundingClientRect().right + 1) out.push(`"${e.textContent}" is wider than its place in the head`);
      const x = document.querySelector('[data-mm-close]').getBoundingClientRect(), least = innerWidth < 700 ? 44 : 24;
      if (Math.min(x.width, x.height) < least) out.push(`the × is ${x.width.toFixed(1)} × ${x.height.toFixed(1)}`);
      return out;
    });
    views++; n += f.n; min = Math.min(min, f.min);
    if (f.bad.length || met.length) ill.push(`${name}: ${[...f.bad, ...met].slice(0, 4).join(' · ')}`);
  };
  await look('next', slab(H + 2), TILES);
  await look('a pending one', row(2), FUN);
  await look('one with a single input', row(5), FUN);
  await look('a block with a proof', slab(H + 1), PROOF);
  await look('a block of the side chain', slab(H), '[data-mm-tierbar]');
  await look('one out of its list', '[data-mm-i-tx]', FUN);
  await look('a claim', slab(H - 1), '[data-mm-tierbar]');
  await look('a disputed one', slab(H - 2), '[data-mm-i="nomosaic"]');
  await look('a form', slab(H - 3), '[data-mm-tierbar]');
  R.ok(ill.length === 0 && n > 400, `${width} px: in ${views} views, ${fI(n)} texts are 12 px or larger, at least 4.5:1 (lowest ${min.toFixed(2)}), whole and apart, no word is cut in two and no two run together, every control is 24 px high or more${width < 700 ? ', the × 44 px both ways' : ''}, and nothing scrolls sideways`, ill.slice(0, 5).join(' | '));
  // the Tab key, from the heading to the end of it and out of it
  await press(page, row(2));
  await shows(page, 'Pending');
  await page.keyboard.press('Shift');
  const stops = [];
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab');
    const s = await page.evaluate(() => {
      const e = document.activeElement;
      if (!e.closest('.mm-insp')) return null;
      const c = getComputedStyle(e), r = e.getBoundingClientRect(), b = document.querySelector('[data-mm-body]').getBoundingClientRect();
      return { what: Object.keys(e.dataset).find((k) => /^mm/.test(k)) ?? e.closest('[data-mm-ask]')?.dataset.mmAsk ?? e.tagName, ok: r.height >= 24 && r.bottom <= b.bottom + 1 && r.top >= b.top - 1 && c.outlineStyle === 'solid' && parseFloat(c.outlineWidth) >= 2 };
    });
    if (!s) break;
    stops.push(s);
  }
  same([stops.map((s) => s.what), stops.filter((s) => !s.ok).length, await strayed(page)], [['mmCopy', 'mmITrack', 'mmCopy', 'tx', 'SUMMARY'], 0, []], `${width} px: the Tab key goes from the heading through its five controls, each with a ring and in view, and out of it again`);
  await ctx.close();
}));

/* ══ §17 · the address and the history ════════════════════════════════════ */
const AT = '/live/mempool', FIRM = (h) => `Block ${fI(h)} hardening`, OURS = id(955), STRANGER = id(999), HASH4 = hashOf(H - 4), FAR = H - 700, UNMINED = H + 5;
/** What the node knows here: one that was mined, one in its pool, a block by its hash. The block at `FAR` it does not give, nor the one at `UNMINED`, which is not mined yet. */
const KNOWN = { [`tx/${OURS}`]: txIn(OURS, H - 1), [`tx/${id(1)}`]: poolTx(1), [`block/${HASH4}`]: blockOf(H - 4), [`block/${FAR}`]: 404, [`block/${UNMINED}`]: 404, ...Object.fromEntries([-1, 1, 2, 3, 4].map((n) => [`block/${H - n}/weights`, alike(H - n, 5)])) };
/** Where the reader is in the history of the tab, null once they have left the site, and what each of its steps adds to the page's path. */
const steps = (page) => page.evaluate((n) => [navigation.currentEntry?.index ?? null, ...navigation.entries().map((e) => e.url.slice(n))], ORIGIN.length + AT.length);
/** …once the reader is at step `i`, or where they are instead. */
const stepped = async (page, i) => { await page.waitForFunction((i) => navigation.currentEntry?.index === i, i, { timeout: 3000 }).catch(() => {}); return steps(page); };
const go = (page, by) => page.evaluate((by) => history.go(by), by);
/** Until `n` of the page's lookups that match `rx` have been asked, or not in time: how many there are then is said by the checks. */
const askedFor = async (page, w, n, rx = /./) => { for (let i = 0; i < 80 && w.asked.filter((x) => rx.test(x)).length < n; i++) await page.waitForTimeout(50); };
/** An address at both widths. */
const both = (path, keys) => [1440, 390].map((width) => [width, path, keys]);
/** Everything that keeps or sends something, and names one of these. A document's own address is one of them. */
const naming = async (page, log, ...ids) => {
  const all = [...await page.evaluate(() => [JSON.stringify(history.state), document.title, window.name, document.cookie, JSON.stringify({ ...localStorage }), JSON.stringify({ ...sessionStorage })]), ...(await steps(page)).map(String), ...log.console.map((c) => c.text), ...log.reqs];
  return all.filter((s) => ids.some((x) => s.toLowerCase().includes(x.slice(0, 16)))).map((s) => s.replace(ORIGIN, ''));
};
/** What the map behind `⌘K` puts first in the line under its field for these words, which is then opened with the Enter key. The site listens for its keys once its clock goes, but not as long as the dialog of the time before fades out. */
const cmdk = async (page, words) => {
  await page.waitForFunction(() => /UTC \d/.test(document.querySelector('.n-foot')?.textContent) && !document.querySelector('[role="dialog"]'));
  await page.keyboard.press('Control+k');
  await page.waitForFunction(() => document.activeElement.matches('.ap-ask input'));
  await page.locator('.ap-ask input').fill(words);
  const row = await page.waitForFunction(() => { const e = document.querySelector('[role="dialog"] .ap-more .is-first'); return e && [e.localName, ...e.getAttributeNames().filter((k) => k !== 'class').map((k) => `${k}=${e.getAttribute(k)}`), e.textContent]; }, null, { timeout: 8000 }).then((r) => r.jsonValue(), () => null);
  await page.keyboard.press('Enter');
  return row;
};
const BLOCK_ROW = (h) => ['a', `href=${AT}?block=${h}`, `Block ${fI(h)} opens in the Mempool`], ID_ROW = (x) => ['button', 'type=button', `Payment or block ${x.slice(0, 8)}… opens in the Mempool, and stays out of the address`];
/** Where the reader is in the history, and the addresses in it. */
const walked = (page) => page.evaluate((n) => [navigation.currentEntry.index, ...navigation.entries().map((e) => e.url.slice(n))], ORIGIN.length);
const LOOKUP = /^\/api\/xmr\/(tx|decoys)\/[0-9a-f]{64}$/;
section('§17 · the address and the history — what an address names is opened, and only an opened block is written there',
  ...[
    ['a block by its height is opened, with the focus on its heading, and asked for', both('', `block=${H - 3}`), ['block', FIRM(H - 3), null, true], [`block/${H - 3}`, `block/${H - 3}/weights`]],
    ['a transaction by its id too: as a key, in capitals, in the path, and before a block', [[1440, '', `tx=${OURS}`], [390, '', `tx=${OURS.toUpperCase()}`], ...both(`/tx/${OURS}`, ''), ...both('', `block=${H - 3}&tx=${OURS}`)], ['tx', 'Mined', 955, true], [`tx/${OURS}`, `decoys/${OURS}`]],
    ['a malformed id counts as not there, as a key and in the path: the block beside it is opened', [[1440, '', `tx=${OURS.slice(1)}&block=${H - 3}`], [390, '/tx/abc', `block=${H - 3}`]], ['block', FIRM(H - 3), null, true], [`block/${H - 3}`, `block/${H - 3}/weights`]],
    ['with nothing else, or a height that is none, nothing is opened and nothing is asked for', [[1440, '', 'tx=abc'], [390, '/tx/abc', ''], [1440, '', 'block=12a']], [null, null, null, false], []],
    ['a height that is not mined yet: it says so, and asks for nothing', both('', `block=${UNMINED}`), ['block', `Block ${fI(UNMINED)}`, null, true], [], { say: ['ahead', `not mined yet · the tip is ${fI(H)} · block +5`], first: 'chain' }],
    ['…and where the page does not know yet how far the chain is it asks for it at once, like for any other, and says the same as soon as it does', both('', `block=${UNMINED}`), ['block', `Block ${fI(UNMINED)}`, null, true], [`block/${UNMINED}`], { say: ['ahead', `not mined yet · the tip is ${fI(H)} · block +5`], first: 'block' }],
    ['a height for which the node gives no block: it says so, and offers to ask again', both('', `block=${FAR}`), ['block', `Block ${fI(FAR)} engraved`, null, true], [`block/${FAR}`], { ask: ['block', 'read it againthe node gave no block for this height · again in 15 s'] }],
    ["an id that no node knows is asked for as find does it, as a transaction and as a block's hash, and answered in find's words", [[1440, '', `tx=${STRANGER}`], [390, `/tx/${STRANGER}`, '']], ['tx', "Not in this node's pool", 999, true], [`tx/${STRANGER}`, `block/${STRANGER}`], { ask: ['tx', 'read it againno transaction or block with this id at the node · again in 15 s'] }],
    ["a block's hash: the block is opened, and the address names its height from then on", [[390, '', `tx=${HASH4}`], [1440, `/tx/${HASH4}`, '']], ['block', FIRM(H - 4), null, true], [`tx/${HASH4}`, `block/${HASH4}`, `block/${H - 4}/weights`], { to: `?block=${H - 4}` }],
    ['one in the pool is asked for at once as well, because the address has named it already', both('', `tx=${id(1)}`), ['tx', 'Pending', 1, true], [`tx/${id(1)}`, `decoys/${id(1)}`]],
  ].map(([words, addresses, want, asks, { say, ask, to, first } = {}]) => async ({ same }) => {
    const each = [];
    for (const [width, path, keys] of addresses) {
      // `first`: which of two answers has come before the other, where that matters. The page's own script waits for the chain's, or the chain's for the block's
      const [held, send] = promise(), w = world({ known: { ...KNOWN }, wait: first === 'block' ? { chain: held } : undefined });
      const { ctx, page, log } = await open(w, { width, height: 844, reduce: true, path: AT + path, qs: keys && `?${keys}`, before: first && ((page) => {
        page.on('response', (r) => { if (new URL(r.url()).pathname === `/api/xmr/${first === 'chain' ? 'blocks' : asks[0]}`) send(); });
        return first === 'chain' ? page.route('**/assets/mm-*.js', (r) => held.then(() => r.continue())) : null;
      }) });
      log.lookups = true;
      const got = want[1] ? await shows(page, want[1], 8000) : (await ready(page), await shown(page));
      await askedFor(page, w, asks.length);
      const sel = say ? fig(say[0]) : ask && `[data-mm-ask="${ask[0]}"]`;
      each.push([got, sel ? await told(page, sel, (say ?? ask)[1]) : null, await pause(page, 100).then(() => w.asked), await steps(page)]);
      await ctx.close();
    }
    same(each, addresses.map(([, path, keys]) => [want, (say ?? ask)?.[1] ?? null, asks, [0, to ?? path + (keys && `?${keys}`)]]), `${words} (at 1440 and 390 px)`);
  }),
  ...[1440, 390].map((width) => async ({ same }) => {
    const KEYS = '?range=1d&a=%2F&b=1&b=2', w = world({ known: { ...KNOWN } });
    const { ctx, page, log } = await open(w, { width, height: 844, qs: `${KEYS}#here` });
    await ready(page);
    const by = width > 700 ? 60 : 200;
    await page.evaluate((by) => { document.querySelector('.mm').scrollBy(0, by); scrollBy(0, by); }, by);
    /** What is open, where the focus is, how far the page was scrolled, and what was said of a step. */
    const now = () => page.evaluate(() => [document.querySelector('[data-mm-insp]:not([data-mm-insp="rest"]) [data-mm-heading]')?.textContent ?? null, document.activeElement.dataset.stop ?? Object.keys(document.activeElement.dataset)[0], document.querySelector('.mm').scrollTop + scrollY, document.querySelector('.sr-only[role="status"][aria-atomic="true"]:not(.mm *)').textContent]);
    /** Until nothing is open, or not in time: what stands then is said by the checks. */
    const left = () => gone(page).catch(() => {});
    const B = `${KEYS}#here`, WITH = (h) => `${KEYS}&block=${h}#here`, one = [];
    await page.click(slab(H - 1));
    await shows(page, FIRM(H - 1));
    one.push([await steps(page), await now()]);
    for (const [to, i] of [[-1, 0], [1, 1], [-1, 0]]) { await go(page, to); await (i ? shows(page, FIRM(H - 1)) : left()); one.push([await stepped(page, i), await now()]); }
    const OPEN = [[1, B, WITH(H - 1)], [FIRM(H - 1), 'mmHeading', by, '']], SHUT = [[0, B, WITH(H - 1)], [null, String(H - 1), by, '']];
    same(one, [OPEN, SHUT, OPEN, SHUT], `${width} px: a block that is opened is written into the address, beside every key that was there, and is one step of the history. Back closes it, forward opens it again. The focus goes with that, the page stays where it was scrolled to, and nothing is said of another page`);
    // each is asked what it weighs once it is there. Left before that it would not be
    for (const n of [1, 2, 3]) { await press(page, slab(H - n)); await shows(page, FIRM(H - n)); await askedFor(page, w, 2 * n); }
    const three = await steps(page);
    await go(page, -1);
    await left();
    same([three, await stepped(page, 0), w.asked.length], [[1, B, WITH(H - 3)], [0, B, WITH(H - 3)], 6], `${width} px: from block to block no step is added, so back closes the third of three at once; and none was read twice`);
    const ways = [];
    for (const close of [() => page.click('[data-mm-close]').then(() => gone(page)), () => escape(page), async () => { await page.$eval(`${row(1)} .mm-c-id`, (e) => e.click()); await shows(page, 'Pending'); }, async () => { await press(page, slab(H + 1)); await page.waitForSelector('[data-mm-insp="next"]'); }]) {
      await press(page, slab(H - 2));
      await shows(page, FIRM(H - 2));
      const was = (await steps(page))[0];
      await close();
      ways.push([was, await stepped(page, 0)]);
    }
    same(ways, Array(4).fill([1, [0, B, WITH(H - 2)]]), `${width} px: closed with the button, with Escape, by opening a transaction or by opening the next block, it takes its step back, so none is left that does nothing. Neither of the two is written there`);
    log.boot = await page.evaluate(() => window.__XMR_BOOT__);
    await page.goBack().catch(() => {});
    same(page.url(), 'about:blank', `${width} px: and back leaves the page then`);
    await ctx.close();
  }),
  async ({ same }) => {
    const w = world({ mined: { [H]: LISTED }, known: { ...KNOWN, ...Object.fromEntries(LISTED.map((x) => [`tx/${x}`, txIn(x, H)])) } }), Q = '?k=v';
    const { ctx, page, log } = await open(w, { qs: Q });
    await ready(page);
    for (const n of [101, 201]) await press(page, `${row(n)} [data-mm-act]`);
    const opened = [], seen = [], TEN = [1, 2, 3, 101, 201, 102, 955, 901, 902, 903];
    const note = async (title) => { opened.push((await shows(page, title))[2]); await stepped(page, 0); seen.push(await steps(page)); };
    for (const n of [1, 2, 3]) { await press(page, row(n)); await note('Pending'); }
    for (const i of [0, 1]) { await page.$$eval('[data-mm-lane-open]', (es, i) => es[i].click(), i); await note(`Pending tracked ${i + 1}`); }
    for (const [x, title] of [[id(102), 'Pending'], [OURS, 'Mined']]) { await find(page, x); await press(page, FOUND); await note(title); }
    for (const i of [0, 1, 2]) { await pick(page, H, i); await note('Mined'); }
    // the first seven were opened with no block before them, and each of the others out of the list of block H
    const urls = [...new Set(seen.map((s) => s.join(' ')))];
    await askedFor(page, w, 8, /^(tx|decoys)\//);
    const ids = TEN.map(id), names = await naming(page, log, ...ids);
    same([opened, urls, names.filter((s) => !/^\/api\/xmr\/(tx|decoys)\/[0-9a-f]{64}$/.test(s)), new Set(names).size], [TEN, [`0 ${Q}`, `0 ${Q} ${Q}&block=${H}`], [], 8], 'ten transactions, opened from the table, the lane, find and the list of a block: no id is in the address, in any step of the history or its state, the title, storage, a cookie or the console. Four of them were asked for, each with two requests, and the other key is still there');
    await ctx.close();
  },
  async ({ same }) => {
    // one that came with the address stays in it, whatever comes in, until it is closed or something else is opened
    const w = world({ known: { ...KNOWN } }), path = `/tx/${OURS}`, Q = '?k=v', heads = [];
    const { ctx, page, log } = await open(w, { path: AT + path, qs: Q });
    await shows(page, 'Mined', 8000);
    page.on('request', (r) => heads.push(r.allHeaders().then((h) => JSON.stringify(h), () => '')));
    await at(page, SP);
    w.head = H + 1;
    await page.waitForSelector(slab(H + 1) + '[aria-label^="Block"]', { timeout: 8000 });
    await answers(page, w, 1);
    const was = await steps(page), sent = [...new Set(await naming(page, log, OURS))], told = (await Promise.all(heads)).filter((h) => h.includes(OURS.slice(0, 16)));
    await escape(page);
    same([was, sent.sort(), heads.length > 3, told, await steps(page), await page.evaluate(() => document.documentElement.outerHTML.includes(location.pathname + '/tx/'))], [[0, path + Q], [path + Q, AT + path + Q, `/api/xmr/decoys/${OURS}`, `/api/xmr/tx/${OURS}`].sort(), true, [], [0, Q], false], 'a transaction that came with the address stays there while blocks and answers come in, is in no other request than its own two, and in no store. Closed, it is gone from the address, which is the page\'s own again, and no step is added');
    await ctx.close();
  },
  async ({ same }) => {
    const w = world({ known: { ...KNOWN } }), Q = '?k=v';
    const a = await open(w, { path: `${AT}/tx/${OURS}`, qs: Q });
    await shows(a.page, 'Mined', 8000);
    await ready(a.page);
    await press(a.page, slab(H - 1));
    await shows(a.page, FIRM(H - 1));
    const got = [await steps(a.page)];
    await go(a.page, -1);
    await gone(a.page);
    got.push(await stepped(a.page, 0));
    await a.ctx.close();
    const b = await open(w, { qs: `${Q}&block=${H - 2}` });
    await shows(b.page, FIRM(H - 2), 8000);
    await ready(b.page);
    await press(b.page, slab(H - 1));
    await shows(b.page, FIRM(H - 1));
    got.push(await steps(b.page));
    await press(b.page, slab(H + 1));
    await b.page.waitForSelector('[data-mm-insp="next"]');
    got.push(await steps(b.page));
    await b.ctx.close();
    same(got, [[1, Q, `${Q}&block=${H - 1}`], [0, Q, `${Q}&block=${H - 1}`], [0, `${Q}&block=${H - 1}`], [0, Q]], 'a block that is opened after a transaction that came with the address takes that out and adds its own step. One that is opened after a block that came with it takes that one\'s place, and the next block leaves none');
  },
  async ({ same }) => {
    // links inside the site, which its router follows
    const w = world({ known: { ...KNOWN } });
    const { ctx, page } = await open(w);
    await ready(page);
    const link = (href) => page.evaluate((href) => { const a = Object.assign(document.createElement('a'), { href, textContent: 'go' }); document.querySelector('.mm').append(a); a.click(); a.remove(); }, href);
    const got = [], look = async (title) => got.push(title ? (await shows(page, title)).slice(1) : (await gone(page), null));
    await link(`${AT}?block=${H - 2}`); await look(FIRM(H - 2));
    await link(`${AT}/tx/${OURS}`); await look('Mined');
    await go(page, -1); await look(FIRM(H - 2));
    await go(page, -1); await look(null);
    const quiet = await page.evaluate(() => [document.querySelector('.sr-only[role="status"][aria-atomic="true"]:not(.mm *)').textContent, document.querySelectorAll('[data-mm-root]').length]);
    same([got, quiet, await page.$('[data-mm-insp]')], [[[FIRM(H - 2), null, true], ['Mined', 955, true], [FIRM(H - 2), null, true], null], ['', 1], null], 'a link inside the site opens what it names without another page being announced, and back goes the same way');
    await ctx.close();
  },
  async ({ same }) => {
    const w = world({ known: { ...KNOWN, [`tx/${OURS}`]: 500, [`block/${STRANGER}`]: 500 } }), FAILED = 'read it againthe read failed', NONE = 'read it againno transaction or block with this id at the node', got = [];
    const a = await open(w, { qs: `?tx=${OURS}` }), b = await open(w, { qs: `?tx=${STRANGER}` });
    for (const { page, log } of [a, b]) { log.lookups = true; got.push(await told(page, ASK, `${FAILED} · again in 15 s`, 8000)); }
    Object.assign(w.known, { [`tx/${OURS}`]: txIn(OURS, H - 1), [`block/${STRANGER}`]: 404 });
    for (const { page } of [a, b]) { await at(page, 16); got.push(await told(page, ASK, FAILED)); await enter(page, `${ASK} button`); }
    got.push((await shows(a.page, 'Mined'))[1], await told(b.page, ASK, `${NONE} · again in 15 s`));
    const n = (x) => w.asked.filter((s) => s === x).length;
    same([got, [`tx/${OURS}`, `tx/${STRANGER}`, `block/${STRANGER}`].map(n)], [[`${FAILED} · again in 15 s`, `${FAILED} · again in 15 s`, FAILED, FAILED, 'Mined', `${NONE} · again in 15 s`], [2, 2, 2]], 'a first read that fails says so, for an id as a transaction and as a block\'s hash, and nothing is said of what does not exist. After 15 s it can be asked for again, as both');
    await a.ctx.close();
    await b.ctx.close();
  },
  async ({ same }) => {
    // the pool's list has come before the node's word on the one that the address names
    const X = `tx/${id(1)}`, got = [], WHY = [[500, 'the read failed'], [404, 'this node knows it neither in its pool nor in a block']];
    for (const [word, why] of WHY) {
      const [held, send] = promise(), w = world({ known: { ...KNOWN, [X]: word }, wait: { [X]: held } });
      const { ctx, page, log } = await open(w, { qs: `?tx=${id(1)}` });
      log.lookups = true;
      const said = [(await shows(page, 'Pending', 8000))[1]];
      send();
      said.push(await told(page, ASK, `read it again${why} · again in 15 s`));
      w.known[X] = poolTx(1);
      await at(page, 16);
      said.push(await told(page, ASK, `read it again${why}`));
      await enter(page, `${ASK} button`);
      said.push(await told(page, ASK, 'read from the node'));
      await askedFor(page, w, 3);
      got.push([said, w.asked]);
      await ctx.close();
    }
    same(got, WHY.map(([, why]) => [['Pending', `read it again${why} · again in 15 s`, `read it again${why}`, 'read from the node'], [X, X, `decoys/${id(1)}`]]), 'one that the pool has, and for which the node fails or knows nothing: it says so, and is not asked for as a block. After 15 s the button asks for it again, once');
  },
  async ({ same }) => {
    const [held, send] = promise(), w = world({ known: { ...KNOWN }, wait: { [`block/${HASH4}`]: held } });
    const { ctx, page, log } = await open(w, { qs: `?tx=${HASH4}` });
    log.lookups = true;
    await ready(page);
    await askedFor(page, w, 2);
    await page.$eval('a[href="/learn"]', (e) => e.click());
    await page.waitForSelector('.mm', { state: 'detached' });
    const here = () => page.evaluate(() => [location.pathname + location.search, navigation.currentEntry.index, navigation.entries().length]), was = await here(), come = page.waitForResponse((r) => r.url().endsWith(`/block/${HASH4}`));
    send();
    await (await come).finished();
    await pause(page, 100);
    same([w.asked, was, await here()], [[`tx/${HASH4}`, `block/${HASH4}`], ['/learn', 1, 2], ['/learn', 1, 2]], 'an answer that comes once the reader has gone to another page of the site leaves the address of that one alone');
    await ctx.close();
  },
  async ({ same }) => {
    const [held, send] = promise(), [script, load] = promise(), w = world({ known: { ...KNOWN }, wait: { [`block/${HASH4}`]: held } });
    const { ctx, page, log } = await open(w, { qs: `?tx=${HASH4}` });
    log.lookups = true;
    await ready(page);
    await askedFor(page, w, 2);
    await page.route(/\/assets\/.*\.js$/, async (route) => { await script; await route.continue().catch(() => {}); });
    await page.$eval('a[href="/learn"]', (e) => e.click());
    await page.waitForSelector('.route-loading');
    const here = () => page.evaluate(() => [location.pathname + location.search, navigation.currentEntry.index, navigation.entries().length, !!document.querySelector('.mm')?.offsetParent]), come = page.waitForResponse((r) => r.url().endsWith(`/block/${HASH4}`));
    send();
    await (await come).finished();
    await pause(page, 100);
    const left = await here();
    await page.goBack();
    const back = [await shows(page, FIRM(H - 4)), await here()];
    load();
    same([left, back, w.asked], [['/learn', 1, 2, false], [['block', FIRM(H - 4), null, true], [`/live/mempool?block=${H - 4}`, 0, 2, true]], [`tx/${HASH4}`, `block/${HASH4}`, `block/${H - 4}/weights`]], 'the same while the script of that page is on its way and this one is still there, hidden: its address is left alone, and back opens the block that the id is of');
    await ctx.close();
  },
  async ({ same }) => {
    const [script, load] = promise(), w = world({ mined: { [H - 2]: [id(701), id(702)] }, known: { [`block/${H - 2}/weights`]: alike(H - 2, 2) } });
    const { ctx, page } = await open(w);
    await ready(page);
    await pick(page, H - 2, 1);
    const was = await shows(page, 'Mined');
    await askedFor(page, w, 2);
    await page.route(/\/assets\/.*\.js$/, async (route) => { await script; await route.continue().catch(() => {}); });
    await page.$eval('a[href="/learn"]', (e) => e.click());
    await page.waitForSelector('.route-loading');
    await page.goBack();
    await page.waitForFunction(() => document.querySelector('.mm')?.offsetParent);
    await pause(page, 100);
    const back = await shows(page, 'Mined');
    load();
    same([was[1], back, w.asked], ['Mined', was, [`block/${H - 2}`, `block/${H - 2}/weights`]], "one out of a block's list is still open when the reader comes back before the next page's script was there, and nobody was asked about it");
    await ctx.close();
  },
  ...[1440, 390].map((width) => async ({ same }) => {
    const w = world({ known: { ...KNOWN } }), CAPS = OURS.toUpperCase();
    const { ctx, page, log } = await open(w, { path: '/learn', mm: false, width, height: 844 });
    const got = [await cmdk(page, fI(H - 2)), await shows(page, FIRM(H - 2), 8000), await walked(page)];
    await page.goBack();
    await page.waitForSelector('.mm', { state: 'detached' });
    got.push(await cmdk(page, CAPS), await shows(page, 'Mined', 8000), await walked(page));
    await askedFor(page, w, 2, /^(tx|decoys)\//);
    const names = await naming(page, log, OURS);
    same([got, names.length, names.filter((s) => !LOOKUP.test(s))], [[BLOCK_ROW(H - 2), ['block', FIRM(H - 2), null, true], [1, '/learn', `${AT}?block=${H - 2}`], ID_ROW(CAPS), ['tx', 'Mined', 955, true], [1, '/learn', AT]], 2, []], `${width} px: \`⌘K\` on another page opens the block of a height, by a link that names it, and the transaction of an id, with the focus on its heading. That id is in no address, in no step of the history or its state, no attribute of the row, no store and no request but its own two`);
    await ctx.close();
  }),
  async ({ same }) => {
    const w = world({ known: { ...KNOWN } }), Q = '?k=v', got = [];
    const { ctx, page, log } = await open(w, { qs: Q });
    log.lookups = true;
    await ready(page);
    await cmdk(page, `#${H - 2}`);
    got.push(await shows(page, FIRM(H - 2)), await steps(page));
    await go(page, -1);
    await gone(page);
    got.push(await stepped(page, 0));
    await cmdk(page, HASH4);
    got.push(await shows(page, FIRM(H - 4)), await stepped(page, 1));
    await cmdk(page, OURS);
    got.push(await shows(page, 'Mined'), await stepped(page, 0));
    await askedFor(page, w, 2, /^(tx|decoys)\/0/);
    const names = await naming(page, log, OURS);
    same([got, names.length, names.filter((s) => !LOOKUP.test(s))], [[['block', FIRM(H - 2), null, true], [1, Q, `${Q}&block=${H - 2}`], [0, Q, `${Q}&block=${H - 2}`], ['block', FIRM(H - 4), null, true], [1, Q, `${Q}&block=${H - 4}`], ['tx', 'Mined', 955, true], [0, Q, `${Q}&block=${H - 4}`]], 2, []], 'and on the page itself it opens a height, the hash of a block and a transaction as a press on the page does: a block is one step that back takes away again, a transaction leaves none, and its id is in no address, history or store');
    await ctx.close();
  },
  async ({ same }) => {
    const w = world({ known: { ...KNOWN } }), [script, load] = promise(), [other, come] = promise(), got = [];
    const { ctx, page } = await open(w, { path: '/learn', mm: false, before: (page) => page.route('**/assets/mm-*.js', (r) => script.then(() => r.continue())) });
    await cmdk(page, OURS);
    await page.waitForSelector('.route-loading');
    got.push(await walked(page));
    await page.goBack();
    await page.waitForSelector('.route-loading', { state: 'detached' });
    load();
    await page.click(`nav a[href="${AT}"]`);
    await ready(page);
    got.push((await shown(page))[1], [...w.asked]);
    // the page is still there, hidden, while the script of the next one is on its way
    await page.route(/\/assets\/.*\.js$/, async (route) => { await other; await route.continue().catch(() => {}); });
    await page.$eval('a[href="/operate/node"]', (e) => e.click());
    await page.waitForSelector('.route-loading');
    await cmdk(page, OURS);
    got.push(await shows(page, 'Mined'), (await walked(page)).slice(-1));
    come();
    same(got, [[1, '/learn', AT], null, [], ['tx', 'Mined', 955, true], [AT]], 'an id that was given to `⌘K` is not opened later, when the reader went back before the page was there; and one that is given to it while the page is hidden, because another one is on its way, is opened as it shows again');
    await ctx.close();
  },
);
await runAll(0);

/* ══ §18 · hygiene ════════════════════════════════════════════════════════ */
R.group('§18 · hygiene over every load');
await sect(async () => {
  const urls = LOGS.flatMap((l) => l.reqs).filter((u) => !u.startsWith('data:') && !u.startsWith('blob:')).map((u) => new URL(u));
  const foreign = urls.filter((u) => u.origin !== ORIGIN);
  R.ok(LOGS.length >= 30 && foreign.length === 0, `no request to another host across ${LOGS.length} loads`, [...new Set(foreign.map(String))].slice(0, 3).join(' '));
  const paths = [...new Set(urls.filter((u) => u.pathname.startsWith('/api/')).map((u) => (u.pathname + u.search).replace(/[0-9a-f]{64}$/, '<id>').replace(/\/\d+(?=\/weights$|$)/, '/<height>')))].sort();
  const UPGRADE = '/api/feeds?src=upgrade&part=fork', on = LOGS.filter((l) => l.reqs.some((u) => u.endsWith(UPGRADE))).length;
  same([paths.filter((p) => p !== UPGRADE), on < 2], [['/api/coingecko?path=simple/price&ids=monero,bitcoin&vs_currencies=usd&include_24hr_change=true', '/api/feeds?src=blockattr', '/api/feeds?src=blockfees', '/api/feeds?src=blockrecord', '/api/feeds?src=chainrecord', '/api/feeds?src=poolrecord&res=1m', '/api/xmr/block/<height>', '/api/xmr/block/<height>/weights', '/api/xmr/block/<id>', '/api/xmr/blocks?limit=100', '/api/xmr/decoys/<id>', '/api/xmr/fees', '/api/xmr/mempool', '/api/xmr/mempool/queue', '/api/xmr/network', '/api/xmr/tip', '/api/xmr/tx/<id>'], true], 'and to this one: the reads the page always makes, a block by its height or its hash, what it weighs, a transaction by its id and the ages in its rings, and nothing else; where the next upgrade stands is asked by one load at most, the one that gets to `/learn`');
  // a lookup that the fixture answers with 404 or 500 is an entry of the browser's own, and so is what a block weighs, which is a 404 in this file; nothing else may be there
  const errs = LOGS.flatMap((l) => [...l.errors.map((e) => `pageerror ${e}`), ...l.console.filter((c) => c.type === 'error' && !(l.lookups && /^Failed to load resource: the server responded with a status of (404|500) /.test(c.text)) && !(c.url.endsWith('/weights') && / status of 404 /.test(c.text))).map((c) => `${c.text} ${c.url}`)]);
  R.ok(errs.length === 0, `no console error and no page error (${errs.length}) but the browser's own line for a lookup that got a 404 or a 500`, errs.slice(0, 3).join(' | '));
  const hyd = LOGS.flatMap((l) => l.console).filter((c) => /hydrat|did not match|server rendered|Minified React error #4(18|19|2[0-5])/i.test(c.text)).map((c) => c.text);
  const boots = LOGS.filter((l) => !(l.boot?.mode === 'hydrate' && l.boot.recoverable.length === 0)).map((l) => String(JSON.stringify(l.boot)).slice(0, 160));
  R.ok(hyd.length === 0 && boots.length === 0, `no hydration warning and nothing recovered on any of ${LOGS.length} loads`, [...hyd, ...boots].slice(0, 2).join(' | '));
});

await browser.close();
process.exit(R.finish());
