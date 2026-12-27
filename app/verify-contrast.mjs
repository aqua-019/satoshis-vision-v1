/* verify-contrast.mjs — every text of the site can be read: none is under 12 px, and none is fainter
   than 4.5 to 1, or 3 to 1 where it is large (24 px, or 18.7 px and bold) or stands on a control that
   cannot be used right now.

   v6.0.10 asked that of the inks on their ground. An ink that is bright enough still says nothing of the
   text: it may be faded, scaled down, drawn on a canvas, or stand on another ground. Since
   XMRIRISH-20261225-51 the texts themselves are measured, as they stand on the screen; how, is written
   in verify-contrast-page.mjs.

     §1 the list     every page that the router knows is opened, and so is all that can be opened
     §2 the pages    each address at 1,440 and at 390 px, in the three themes
     §3 what opens   the row of another word, the map, dialogs, notes, one after the other. What a page in a
                     folder opens, its opens.mjs says
     §4 no data      feeds that never answered, that stopped, that are still asked; a part that fails
     §5 in motion    the simulators, at moments that a held clock goes to
     §6 is gone      Home's boot has no word of its own: verify-coldboot holds that
     §7 the measure  texts of a known size and contrast, good and bad, have to come out as they are
     §8 the inks     on their ground, and the steps between them
     §9 the flip     another theme on a phone, without a frame that is not dressed

   A new address is in §2 by itself. A new page in the router that no list names, a new theme, and one more
   place in the code that opens something without being known to §3, turn §1 red. Where a page in a folder
   (src/v7) has taken the place of an old one, a line says what is no longer asked of the old one.

   WHAT IT DOES NOT SEE: a text that lies over another one, runs out of its box, or has a bar over it
   wherever the page stands; one that a circle, a polygon, a path or a formula in a clip-path takes away; a
   veil that a text shows through; letters that are part of a picture;
   a simulator between its moments; what a script fades
   outside of the simulators; what only comes when a control inside a page is used, and the ink of one that
   has the pointer or the focus; an answer of a feed that its fixture does not give; a page without its
   script; any other width. Where such a text is styled in px, verify-legibility holds its size, rule by
   rule. Nothing holds its contrast. */

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BASE, launchChromium, makeReporter, newThemedPage } from './verify-lib.mjs';
import * as P from './verify-contrast-page.mjs';
import { FOLDERS, folderAt, oldPage } from './scripts/folders.mjs';
import { R as PATH } from './scripts/routes.mjs';

const R = makeReporter('verify-contrast');
const T0 = Date.now(), ALL = P.addresses(), rows = [], broken = [], kept = {};
const add = (part, width, theme, at, m) => rows.push({ part, width, theme, at, ...m });

/* ── the exceptions ────────────────────────────────────────────────────── */

/** What may be fainter, and why. Nothing may be smaller. The measure knows two more: a control that cannot be used
    right now has to reach 3 to 1, and a mark that blinks 4.5 to 1 only in between. */
const EXCUSED = [
  { name: 'STALE, written large across a chart', why: 'a watermark: the head of the same panel says it in an ink that can be read',
    is: (r, t) => t.decor && t.again && t.text === 'STALE' && t.fs >= 24 },
];
const used = new Map(EXCUSED.map((e) => [e, []]));
/** What has its place on a page and is not to be seen there, and why. The first two are opened in §3. */
const UNSEEN = [
  { name: 'a link past the menu, or past a list', why: 'it shows itself when it has the focus', is: (u) => /\.(skip-link|u-skip)$/.test(u.at) },
  { name: 'a label of the wheel on the Updates page', why: 'it belongs to another stage', is: (u) => u.by === 'div.u-labels > span[data-label]' },
  { name: 'a word about the living tree, in the record under it', why: 'without a tree that lives it would not be true', is: (u) => /\.on-tree$/.test(u.by) },
  { name: 'a text of a panel over the Tree', why: 'here all of them are open at once, and the stage has no room for that. §3 has measured it in the panel by itself', is: (u, r) => r.at === PATH.FUTURE_TREE && u.why === 'cut away' && rows.some((o) => o.width === r.width && o.at.startsWith(`${r.at} · panel`) && o.texts.some((t) => t.text.slice(0, 60) === u.text)) },
  { name: "the line beside Home's ring that is not said now", why: 'it keeps the room of the longer one, so that nothing below moves', is: (u) => u.by === 'span > i.h-off' && /^(members checked|one signed · which, hidden)$/.test(u.text) },
  { name: "a row above the upper edge of Home's live tail", why: 'the newest stand at its foot, as many as its box holds', is: (u) => u.by === 'div.h-pane.h-mid > ul.h-tail' },
  { name: "the name of a light on Home's river that has no room for it", why: 'it is for screen readers. Whoever points at the light gets a card, and §3 has measured that', is: (u) => u.by === 'a > span.h-word' },
  { name: 'the body of a panel', why: 'its data is awaited, and a skeleton stands in its place', is: (u, r) => u.by === 'a skeleton' && r.part === 'no data' },
];

/* ── what opens ────────────────────────────────────────────────────────── */

const WIDE = (w) => w > 720, PHONE = (w) => w <= 720;
const DIALOG = '.v6-modal-veil.is-open .v6-modal', DRAWING = 'main svg[style*="pan-y"]', DOT = '.mk-anns:not(.mk-anns-compact) .mk-ann-dot';
/** The place on the i-th of these that is so far from its left and its upper edge, in the middle of the window. */
const spot = ({ page }, sel, i = 0, fx = 0.5, fy = 0.5) => page.locator(sel).nth(i).evaluate((e, [fx, fy]) => {
  e.scrollIntoView({ block: 'center', behavior: 'instant' });
  const b = e.getBoundingClientRect();
  return [b.x + b.width * fx, b.y + b.height * fy];
}, [fx, fy]);
const off = (p) => P.point(p, 2, 2);
const leave = ({ page }) => page.evaluate(() => document.activeElement.blur());
const escape = async ({ page }) => { await page.keyboard.press('Escape'); await page.waitForSelector(DIALOG, { state: 'detached' }); };
const press = (sel) => async (p, i) => P.press(p, ...await spot(p, sel, i));
const over = (sel, fx, fy) => async (p, i) => P.point(p, ...await spot(p, sel, i, fx, fy));
const unfold = ({ page }) => page.locator('[data-mm-insp] details').evaluateAll((all) => all.forEach((d) => { d.open = true; }));
/** A light on Home's river that has a name. */
const LIGHT = '.h-river li:not(.h-ahead, .h-dim) > a > i';
/** Another word of the header than the one that the page is under. */
const OTHER = '.n-words a:not([aria-current])';
/** What is typed in the map, and what comes of it: all pages, some of them, more simulators than there is room for, nothing, a block and an id. */
const ASKED = [['', '.ap-colours'], ['pro', '.ap .is-top'], ['s', '.ap-more > span:text("more simulators")'], ['zzqx', '.ap-more > span:text("Nothing here")'], ['3700123', '.ap-more > a.is-first'], ['ab'.repeat(32), '.ap-more > button.is-first']];

/** The feeds as they were in April 2011: only there do events stand so close that one mark holds several. */
const aged = async (p) => {
  const answer = P.feeds(), now = await p.page.evaluate(() => Date.now()), ago = Date.UTC(2011, 3, 30) - now;
  const back = (s) => s.replace(/\b1\d{12}\b/g, (x) => String(+x + ago));
  await p.ctx.route('**/api/**', (route) => answer({
    request: () => route.request(), abort: (x) => route.abort(x), fallback: () => route.fallback(),
    fulfill: (r) => route.fulfill(r.json ? { ...r, json: JSON.parse(back(JSON.stringify(r.json))) } : { ...r, body: typeof r.body === 'string' ? back(r.body) : r.body }),
  }));
};

/** All that opens, by the address it is opened on. `n`: how many of it there are, or what they are: each is opened, and
    of those that only differ in what they say and where they stand, one is measured. `from`: the files that open it, and
    in how many places of the code they do so: one more may be another thing. What belongs to the site, and not to a page,
    is opened on a page that no folder takes. */
const OPENS = [
  { at: PATH.HOME, list: [
    // the river's own script comes once the reader is near
    { name: 'card of a light on the river', n: LIGHT, open: async (p, i) => { await spot(p, LIGHT, i); await P.rest(p); await over(LIGHT)(p, i); }, box: '.h-told', close: async (p) => { await off(p); await p.page.waitForSelector('.h-told', { state: 'detached' }); } },
  ] },
  { at: PATH.FUTURE, list: [
    { name: 'row of another word', w: WIDE, n: OTHER, box: '.n-head',
      open: async (p, i) => {
        const label = await p.page.locator(OTHER).nth(i).textContent();
        await over(OTHER)(p, i);
        await p.page.waitForSelector(`.n-row[aria-label="${label}"]`);
        await over('.n-row a')(p, -1);
      },
      // the page's own row is back then, rolled up where the page was read further down before
      close: async (p) => { await P.point(p, 700, 880); await p.page.waitForSelector('.n-row:has([aria-current])', { state: 'attached' }); } },
    { name: 'map', from: { 'layout/NavTop.tsx': 1, 'nav/AllPages.tsx': 1 }, n: ASKED.length, box: DIALOG, close: escape,
      open: async (p, i) => { await press('button.n-all')(p); await p.page.locator('.ap-ask input').fill(ASKED[i][0]); await p.page.waitForSelector(ASKED[i][1]); } },
    { name: 'skip link', open: ({ page }) => page.locator('.skip-link').focus(), box: '.skip-link:focus', close: leave },
    { name: 'stage of the wheel', n: '.u-brief button', open: async (p, i) => { await press('.u-brief button')(p, i); await p.page.waitForSelector(`.u-field[data-stage="${i + 1}"]`); }, box: '.u-field' },
    { name: 'link past the wire', open: async ({ page }) => { await page.keyboard.press('Tab'); await page.locator('.u-skip').focus(); }, box: '.u-skip:focus-visible', close: leave },
  ] },
  // the map has the themes, and nobody can fetch it once this is so
  { at: PATH.LIVE_MEMPOOL, list: [{ name: 'offline', open: async (p) => { await press('button.n-all')(p); await p.page.waitForSelector(DIALOG); await escape(p); await p.ctx.setOffline(true); }, box: '.n-late' }] },
  { at: PATH.MARKETS_THESIS, list: [
    { name: 'note on the cycles', from: { 'pages/monero/MarketsThesisTab.tsx': 1 }, n: DRAWING, open: over(DRAWING, 0.4, 0.5), box: '[data-charttip]', close: off },
  ] },
  { at: PATH.LIVE_MARKETS, list: [
    { name: 'note on a candle', from: { 'pages/markets/CandleCanvas.tsx': 1 }, open: over('.cc-stage', 0.45, 0.45), box: '.cc-tip:not([hidden])', close: off },
    { name: 'note on a line', from: { 'pages/markets/charts.tsx': 4 }, n: '.mk-syncbox svg', open: over('.mk-syncbox svg', 0.62, 0.4), box: '.mk-syncbox:has(svg:hover) .mk-tip:not([hidden])', close: off },
  ] },
  { at: `${PATH.LIVE_MARKETS}?range=1Y`, before: aged, list: [
    { name: 'note on an event', from: { 'pages/markets/annotations.tsx': 2 }, w: WIDE, n: DOT, open: over(DOT), box: '.mk-ann-tip', also: '.mk-anns:not(.mk-anns-compact) .mk-ann-badge', close: off },
  ] },
  { at: PATH.LIVE_NETWORK, list: [
    { name: 'note on a chart', from: { 'design/primitives.tsx': 2 }, n: DRAWING, open: over(DRAWING, 0.4, 0.5), box: '[data-charttip]', close: off },
  ] },
  { at: PATH.LIVE_MEMPOOL, list: [
    { name: 'note on the field', from: { 'moneromempool/Field.tsx': 1 }, open: async ({ page }) => { await page.locator('[data-mm-field-open]').focus(); await page.keyboard.press('ArrowRight'); }, box: '.mm-tip:not([hidden])', close: leave },
    { name: 'block, with what is folded in it', box: '[data-mm-insp="block"]', close: press('[data-mm-insp] [data-mm-close]'),
      open: async (p) => { await press('.mm-it[data-kind="mined"] button')(p); await p.page.waitForSelector('[data-mm-insp="block"] details'); await unfold(p); } },
    { name: 'next block', open: press('[data-mm-fc="1"] button'), box: '[data-mm-insp="next"]', close: press('[data-mm-insp] [data-mm-close]') },
  ] },
  ...P.TXS.slice(1).map((at, i) => ({ at, list: [{ name: ['a transaction in a block', 'what a block pays', 'a transaction that nobody knows'][i], open: unfold, box: '[data-mm-insp]' }] })),
  { at: `${PATH.MONERO}/tech`, list: [{ name: 'note on the emission', from: { 'pages/monero/TechTab.tsx': 1 }, n: DRAWING, open: over(DRAWING, 0.4, 0.5), box: '[data-charttip]', close: off }] },
  { at: `${PATH.MONERO}/thesis`, list: [{ name: 'brief', from: { 'pages/monero/ThesisTab.tsx': 1 }, n: '.th-panel', open: press('.th-panel'), box: DIALOG, close: escape }] },
  { at: `${PATH.MONERO}/legality`, list: [
    { name: 'note on a country', from: { 'pages/monero/legality/JurisdictionRow.tsx': 2 }, w: WIDE, n: '.lg-row', open: over('.lg-row'), box: '.lg-row:hover .lg-pop', close: off },
    { name: 'country', n: '.lg-row', open: press('.lg-row'), box: '.lg-item:has(> .lg-row[aria-expanded="true"])', close: press('.lg-row') },
  ] },
  { at: PATH.FUTURE_TREE, list: [
    // The stage is as high as the window, and §2 looks at a page in one that is as high as the page: there the still lies otherwise behind its words.
    { name: 'stage, as a window shows it', open: () => {}, box: '.t-stage' },
    ...['key', 'log', 'src'].map((id) => ({ name: `panel “${id}”`, open: press(`[data-open="${id}"]`), box: `#t-${id}`, close: press(`[data-close="${id}"]`) })),
  ] },
  { at: PATH.OPERATE_PEERS, list: [{ name: 'brief', from: { 'pages/future/EcoPopup.tsx': 1 }, n: 'button[aria-label^="Read our brief on"]', open: press('button[aria-label^="Read our brief on"]'), box: DIALOG, close: escape }] },
];
/** Laid open where they stand, so §2 has them. */
const UNFOLDED = { 'design/Disclosure.tsx': 1 };
/** What opens on a page in a folder. Its opens.mjs is handed what is made above, and gives back groups like those of OPENS:
    `at` is what follows the page's own address, `from` names the folder's own files, and what has no `open` is laid open
    where it stands. */
const OWN = [];
for (const f of FOLDERS.filter((f) => existsSync(join(f.dir, 'opens.mjs')))) {
  const { default: groups } = await import(pathToFileURL(join(f.dir, 'opens.mjs')).href);
  for (const { at = '', before, list } of groups({ WIDE, PHONE, DIALOG, spot, off, leave, escape, press, over, aged })) OWN.push({
    at: (f.at === '*' ? P.NOWHERE : f.at) + at, before,
    list: list.map((o) => ({ ...o, from: Object.fromEntries(Object.entries(o.from ?? {}).map(([file, n]) => [`v7/${f.id}/${file}`, n])) })),
  });
}
/** What is opened: an old page's own things only as long as that page stands. */
const DUE = [...OPENS.filter(({ at, list }) => oldPage(at.replace('?range=1Y', ''), `§3: ${list.map((o) => o.name).join(', ')}`, R)), ...OWN].map((o) => ({ ...o, list: o.list.filter((x) => x.open) }));
const SIMS = oldPage(PATH.LEARN_SIM, '§5: the simulators in motion, each at four moments, and what they write on a canvas', R);
const PANELS = oldPage(PATH.LIVE_NETWORK, '§4: panels that fail', R);
const OPENER = /<V6Modal\b|<ChartTip\b|<dialog\b|\spopover[\s=>]|role="(?:tooltip|menu|listbox)"|aria-haspopup=|aria-expanded=|className="[\w-]+-(?:tip|pop)"/g;
const src = fileURLToPath(new URL('./src/', import.meta.url));
const code = readdirSync(src, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => /\.(tsx?|css)$/.test(f)).map((f) => [f, readFileSync(src + f, 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '')]);

/* ── the work ──────────────────────────────────────────────────────────── */

const jobs = [], waiting = [];
let running = 0;
const job = (cost, what, run) => jobs.push({ cost, what, run });

/** Look at the open page in each theme, the one that it has first. */
const inEach = async (p, look, rest = P.rest) => {
  const now = await p.page.evaluate(() => document.documentElement.dataset.theme ?? 'classic');
  for (const theme of [now, ...P.THEMES.filter((t) => t !== now)]) {
    await p.page.evaluate((t) => window.__text.theme(t), theme);
    await rest(p);
    await look(theme);
  }
};
/** A page of its own for `f`, and gone afterwards. */
const alone = async (browser, width, how, f) => {
  const p = await P.openContext(browser, width, how);
  try { return await f(p); } finally { await p.ctx.close(); }
};
/** An address with a query shows the page at its path, unless a folder is there for it alone. */
const isSim = (a) => a.startsWith(`${PATH.LEARN_SIM}?`), pageOf = (a) => folderAt(a)?.id ?? a.split('?')[0];
/** What the page itself says, each text with the class it has. The foot is the site's: it has the time, and how the feeds are.
    A text is what one element says, as it is for the measure: React writes “{n} blocks” as two pieces, and they are one text. */
const said = (p) => p.page.evaluate(() => {
  const all = new Map(), walk = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) { const e = n.parentElement; if (/\S/.test(n.data) && !e.closest('.n-foot') && e.getClientRects().length) all.set(e, (all.get(e) ?? '') + n.data); }
  return [...new Set([...all].map(([e, text]) => `${e.getAttribute('class')} ${text.trim()}`))];
});

// §2, and from what it finds the rest: a page that names the node, the market or the network as its source is also
// looked at when they stop, a page that says something else without them also so, and a simulator also in motion. A page
// in a folder may name its source in its own way, so it is looked at when they stop as soon as it says something else without them
const live = new Map(), left = new Map(), unnamed = new Set();
for (const a of ALL) if (!isSim(a)) left.set(pageOf(a), [...(left.get(pageOf(a)) ?? []), a]);
const kinds = new Map(), kindOf = (t) => `${t.at} ${t.fs.toFixed(1)} ${t.ink.map((v) => v.toFixed(2))}`;
for (const width of P.WIDTHS) for (const at of ALL) job(at === PATH.FUTURE ? 20 : 3, `${width} ${at}`, async (browser, pages) => {
  const p = (pages[width] ??= await P.openContext(browser, width));
  try {
    await P.visit(p, BASE, at);
    const words = await said(p), fed = await p.page.evaluate(() => [...document.querySelectorAll('main [class*="prov"], main .mm-pv')].some((e) => /node|coingecko|network/i.test(e.textContent)));
    await inEach(p, async (theme) => add('pages', width, theme, at, { ...await P.measure(p), said: words.length }));
    if (fed) job(4, `${width} ${at}, the feeds stop`, stopped(width, at));
    if (isSim(at)) { if (!SIMS) return; kinds.set(`${width} ${at}`, new Set(rows.filter((r) => r.width === width && r.at === at).flatMap((r) => r.texts.map((t) => `${r.theme} ${kindOf(t)}`)))); job(3, `${width} ${at}, in motion`, moving(width, at)); }
    else if (width === P.WIDTHS[0]) {
      live.set(at, new Set(words));
      if (!fed && folderAt(at)) unnamed.add(at);
      const path = left.get(pageOf(at));
      if (path.every((a) => live.has(a))) job(4, `${pageOf(at)}, no feed answers`, never(path));
    }
  } catch (e) { delete pages[width]; await p.ctx.close(); throw e; }
});

// §3
for (const width of P.WIDTHS) for (const { at, before, list } of DUE) {
  const here = list.filter((o) => !o.w || o.w(width));
  if (here.length) job(9 + here.length, `${width} ${at}, what opens`, (browser) => alone(browser, width, {}, async (p) => {
    await before?.(p);
    await P.visit(p, BASE, at);
    // without the glyphs, and without a transition to wait for
    await p.page.evaluate(() => window.__text.lay(true));
    const pass = new Set(), stirred = new Set();
    await inEach(p, async (theme) => {
      for (const o of here) {
        if (typeof o.n === 'string') await p.page.waitForSelector(o.n, { state: 'attached' });
        const n = typeof o.n === 'string' ? await p.page.locator(o.n).count() : o.n ?? 1, seen = new Set();
        for (let i = 0; i < n; i++) {
          const name = `${at} · ${o.name}${o.n ? ` ${i + 1}` : ''}`;
          if (pass.has(name)) continue;
          await o.open(p, i);
          await p.page.waitForSelector(o.box, { state: 'visible' });
          await P.rest(p);
          if (!i && !stirred.has(o)) { await P.stir(p); stirred.add(o); }
          const looks = await p.page.$eval(o.box, (box) => [box, ...box.querySelectorAll('*')].map((e) => {
            const cs = getComputedStyle(e);
            return [e.tagName, e.getAttribute('class'), Object.keys(e.dataset), cs.color, cs.fill, cs.opacity, cs.fontSize, cs.fontWeight, cs.backgroundColor, cs.backgroundImage, cs.filter].join(' ');
          }));
          if (i && looks.every((l) => seen.has(l))) pass.add(name);
          else { for (const l of looks) seen.add(l); add('opened', width, theme, name, await P.measure(p, o.also ? `${o.box}, ${o.also}` : o.box, true)); }
          await o.close?.(p, i);
        }
      }
    });
  }));
}

// §4
/** Of a transaction's page what it adds: the rest is the mempool's, which has an address of its own. */
const partOf = (at) => (P.TXS.includes(at) ? '[data-mm-insp]' : null);
/** The feeds have answered, and then they do so no more. */
const stopped = (width, at) => (browser) => alone(browser, width, { held: true }, async (p) => {
  await P.visit(p, BASE, at);
  await P.fail(p);
  await inEach(p, async (theme) => add('no data', width, theme, `${at}, the feeds stopped`, await P.measure(p, partOf(at))));
});
/** Of the addresses of one page the first that says something else when no feed has ever answered. */
const never = (path, width = P.WIDTHS[0]) => async (browser) => {
  const first = width === P.WIDTHS[0];
  for (const at of path) if (await alone(browser, width, { failed: true, held: true }, async (p) => {
    await P.visit(p, BASE, at);
    if (first && (await said(p)).every((s) => live.get(at).has(s))) return false;
    await P.fail(p);
    await inEach(p, async (theme) => add('no data', width, theme, `${at}, no feed answered`, await P.measure(p, partOf(at))));
    return true;
  })) {
    if (first) for (const w of P.WIDTHS.slice(1)) job(4, `${w} ${at}, no feed answered`, never([at], w));
    if (first && unnamed.has(at)) for (const w of P.WIDTHS) job(4, `${w} ${at}, the feeds stop`, stopped(w, at));
    return;
  }
};
for (const width of P.WIDTHS) {
  job(3, `${width} feeds still asked`, (browser) => alone(browser, width, {}, async (p) => {
    await p.ctx.route('**/api/**', () => {});
    const still = () => p.page.evaluate(() => window.__text.still());
    await p.page.goto(BASE + PATH.LIVE_NETWORK, { waitUntil: 'domcontentloaded' });
    await p.page.evaluate(P.IN_PAGE);
    await still();
    await P.stir(p);
    await inEach(p, async (theme) => add('no data', width, theme, `${PATH.LIVE_NETWORK}, the feeds are still asked`, await P.measure(p)), still);
  }));
  // an address with a query is drawn anew. Where React takes over what the file has, a part that throws can stop it for good
  const anew = (at) => `${at}?failed`;
  if (PANELS) job(3, `${width} panels that fail`, (browser) => alone(browser, width, {}, async (p) => {
    await p.ctx.addInitScript(() => { window.__XMR_PANEL_THROW__ = Object.assign([], { includes: () => true }); });
    await P.visit(p, BASE, anew(PATH.LIVE_NETWORK));
    await p.page.waitForSelector('main [role="alert"]');
    await inEach(p, async (theme) => add('no data', width, theme, `${PATH.LIVE_NETWORK}, its panels failed`, await P.measure(p)));
  }));
  // the page's own part never comes. What is said then has one look, whatever the theme
  job(1, `${width} a page that fails`, (browser) => alone(browser, width, {}, async (p) => {
    await p.ctx.route('**/assets/FuturePage*.js', (route) => route.abort());
    await p.page.goto(BASE + anew(PATH.FUTURE), { waitUntil: 'domcontentloaded' });
    await p.page.waitForSelector('#root > [role="alert"]');
    await p.page.evaluate(P.IN_PAGE);
    add('no data', width, 'classic', `${PATH.FUTURE}, it did not load`, await P.measure(p, '#root > [role="alert"]', true));
  }));
  // or it is on its way
  job(1, `${width} a page that is still loading`, (browser) => alone(browser, width, {}, async (p) => {
    await P.visit(p, BASE, PATH.HOME);
    await p.ctx.route('**/assets/FuturePage*.js', () => {});
    await p.page.evaluate((to) => { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')); }, PATH.FUTURE);
    await p.page.waitForSelector('main .route-loading');
    for (const theme of P.THEMES) {
      await p.page.evaluate((t) => window.__text.theme(t), theme);
      add('no data', width, theme, `${PATH.FUTURE}, it is still loading`, await P.measure(p, 'main .route-loading', true));
    }
  }));
}

// §5
const MOMENTS = 4, APART = 2_500;
/** The moments of one simulator in one theme, by turns, and one that shows a text as none has been seen yet in all three. */
const moving = (width, at) => (browser) => alone(browser, width, { motion: true }, async (p) => {
  const have = kinds.get(`${width} ${at}`), turn = ALL.indexOf(at) + P.WIDTHS.indexOf(width);
  await P.visit(p, BASE, at);
  await p.page.evaluate(() => (document.querySelector('.sim-frame canvas') ?? document.querySelector('.sim-frame')).scrollIntoView({ block: 'center' }));
  await P.rest(p);
  for (let k = 0; k < MOMENTS; k++) {
    await p.page.clock.runFor(APART);
    for (let i = 0, fresh = true; i < 3 && fresh; i++) {
      const theme = P.THEMES[(turn + i) % 3];
      await p.page.evaluate((t) => window.__text.theme(t), theme);
      await P.rest(p);
      const m = await P.measure(p, '.sim-frame'), looks = m.texts.map((t) => `${theme} ${kindOf(t)}`);
      add('in motion', width, theme, `${at}, moment ${k + 1}`, m);
      fresh = i > 0 || looks.some((l) => !have.has(l));
      for (const l of looks) have.add(l);
    }
  }
});

// §7 · a text, what is done to it, and what has to come out: its size, its contrast, and what is wrong with it. `true`: a
// reader has opened it, and it is measured as such
const ON = 'position: relative; width: 640px; padding: 8px; background: #fff; color: #000; font: 12px/1.5 sans-serif';
const PLANTED = [
  ['where no reader has got to yet', '<p class="planted-late" style="height: 20px; margin: 4000px 0 0; color: #777">', 12, 4.48, 'faint'],
  ['as faint as may be', '<p style="color: #767676">', 12, 4.54],
  ['too faint', '<p style="color: #777">', 12, 4.48, 'faint'],
  ['too small', '<p style="font-size: 11.9px">', 11.9, 21, 'small'],
  ['scaled down', '<p style="font-size: 13px; transform: scale(.9)">', 11.7, 21, 'small'],
  ['in something scaled down', '<div style="transform: scale(.5)"><p style="font-size: 22px">', 11, 21, 'small'],
  ['in a drawing', '<svg viewBox="0 0 400 60" width="200" height="30"><text y="40" font-size="23">', 11.5, 21, 'small'],
  ['on a canvas', { font: '22px sans-serif', half: true }, 11, 21, 'small'],
  ['on a canvas, faded', { font: '24px sans-serif', half: true, alpha: 0.5 }, 12, 3.95, 'faint'],
  ['faded', '<p style="opacity: .5">', 12, 3.95, 'faint'],
  ['faded twice', '<div style="opacity: .8"><p style="opacity: .8">', 12, 6.7],
  ['in another colour space', '<p style="color: oklch(.5 0 0)">', 12, 6],
  ['where its ground turns dark', '<p style="color: #666; background: linear-gradient(90deg, #fff 20px, #888 20px)">', 12, 1.62, 'faint'],
  ['crossed by a thin line', '<p style="background: linear-gradient(#000, #000) 0 50% / 100% 1px no-repeat">', 12, 21],
  ['on a picture', '<p style="background: url(&quot;data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\'%3E%3Crect width=\'999\' height=\'99\' fill=\'%23767676\'/%3E%3C/svg%3E&quot;); color: #fff">', 12, 4.54],
  ['with a shadow', '<p style="color: #777; text-shadow: 0 0 6px #000">', 12, 4.48, 'faint'],
  ['put there by a sheet', '<p class="planted-mark">', 11, 21, 'small'],
  ['a hint in a field', '<input style="all: revert; font: 12px sans-serif; background: #fff" class="planted-hint" placeholder="TEXT">', 12, 2.85, 'faint'],
  ['at the end of a box that scrolls', '<div style="width: 200px; overflow: auto; white-space: nowrap"><span style="margin-left: 900px; color: #777">', 12, 4.48, 'faint'],
  ['under a bar', '<div style="position: fixed; inset: 0 0 auto; height: 9999px; z-index: 9; background: #000"></div><p style="color: #777">', 12, 4.48, 'faint'],
  ['under a bar, in what a reader has opened', '<div style="position: fixed; inset: 0; z-index: 9; background: #000"></div><p style="color: #777">', 12, 4.48, 'faint', true],
  ['before a layer that is fixed behind it', '<div style="contain: paint"><div style="position: fixed; inset: 0; z-index: -1; background: #000"></div><p style="color: #777">', 12, 4.69],
  ['folded away, on a ground of its own', '<details><p style="color: #777; background: #000">', 12, 4.69],
  ['in a panel that a button opens', '<button aria-expanded="false" aria-controls="planted-panel"></button><div id="planted-panel" hidden><p style="color: #777">', 12, 4.48, 'faint'],
  ['made smaller by `scale`', '<p style="font-size: 13px; scale: .9">', 11.7, 21, 'small'],
  ['zoomed out', '<p style="font-size: 13px; zoom: .9">', 11.7, 21, 'small'],
  ['blurred', '<p style="filter: blur(1px)">', 12, 21, 'filtered'],
  ['faded by a filter', '<div style="filter: opacity(.5)"><p>', 12, 21, 'filtered'],
  ['under a mask', '<p style="mask-image: linear-gradient(90deg, #000, transparent)">', 12, 21, 'masked'],
  ['blended with its ground', '<p style="mix-blend-mode: overlay">', 12, 21, 'blended'],
  ['large', '<p style="font-size: 24px; color: #949494">', 24, 3.03],
  ['large, and too faint', '<p style="font-size: 24px; color: #999">', 24, 2.85, 'faint'],
  ['bold', '<p style="font: 700 18.7px sans-serif; color: #949494">', 18.7, 3.03],
  ['not bold enough to be large', '<p style="font: 600 18.7px sans-serif; color: #949494">', 18.7, 3.03, 'faint'],
  ['not to be used now', '<button disabled style="all: unset; color: #949494">', 12, 3.03],
  ['not to be used now, and too faint', '<button disabled style="all: unset; color: #999">', 12, 2.85, 'faint'],
  ['in a part of a page that says so of itself', '<section aria-disabled="true"><p style="color: #949494">', 12, 3.03, 'faint'],
  ['a word that blinks', '<p class="planted-blink">', 12, 3.95, 'faint'],
  ['a mark that blinks', '<p class="planted-blink">●', 12, 21],
  ['at the head of a list', '<ul style="list-style: inside"><li class="planted-item">own', 11, 21, 'small'],
  ['in a box that scrolls, and that one in another', '<div style="width: 200px; overflow: auto"><div style="width: 200px; margin-left: 900px; overflow: auto; white-space: nowrap"><span style="margin-left: 900px; color: #777">', 12, 4.48, 'faint'],
  ['at the end of a box that scrolls and is as wide as the page', '<div style="position: fixed; inset: auto 0 0; z-index: 10; overflow: auto; white-space: nowrap; background: #fff"><span style="margin-left: 200vw; color: #777">', 12, 4.48, 'faint'],
  ['far down in a box that scrolls, on the ground of the one around it', '<div style="padding-bottom: 200px"><div style="height: 40px; background: #000"><div style="height: 40px; overflow: auto"><p style="margin-top: 99px; color: #777">', 12, 4.69],
  ['under what sticks to the window, in its place', '<div style="position: sticky; top: 0; z-index: 9; height: 60px; margin-bottom: -60px; background: #000"></div><p style="color: #777">', 12, 4.48, 'faint'],
  ['far down in a box that scrolls and ends where the window does', '<div style="position: fixed; inset: 200px 0 0; overflow: auto; background: #fff"><p style="margin-top: 999px; color: #777">', 12, 4.48, 'faint', true],
  ['beside what is folded away, in what a reader has opened', '<details><summary>TEXT</summary><p>FOLDED', 12, 21, '', true],
];
const wrong = (t) => [P.small(t) && 'small', P.faint(t) && 'faint', t.odd, t.ratio === null && 'not measured'].filter(Boolean).join(' and ');

// §8
const INKS = [['--ink-100', 7], ['--ink-80', 7], ['--ink-60', 7], ['--ink-40', 4.5], ['--g-50', 4.5], ['--y-50', 4.5], ['--r-50', 4.5], ['--p-50', 4.5], ['--tk-accent', 4.5], ['--ui-accent-text', 4.5]];
job(4, 'the measure and the inks', (browser) => alone(browser, 1440, {}, async (p) => {
  await P.visit(p, BASE, P.NOWHERE);
  kept.inks = {};
  await inEach(p, async (theme) => {
    // painted on a probe: a custom property itself comes back as it was written
    kept.inks[theme] = await p.page.evaluate((names) => {
      const probe = document.body.appendChild(document.createElement('span'));
      const of = (name) => { probe.style.color = `var(${name})`; return window.__text.rgba(getComputedStyle(probe).color); };
      const got = Object.fromEntries(names.map((n) => [n, of(n)]));
      probe.remove();
      const chosen = getComputedStyle(document.querySelector('main h1'), '::selection');
      return { ...got, chosen: [chosen.color, chosen.backgroundColor].map(window.__text.rgba) };
    }, ['--surface-ground', ...INKS.map(([n]) => n)]);
  });
  kept.themes = await p.page.evaluate(() => window.__text.themes);
  await p.page.evaluate(([list, on]) => {
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent = '.planted-mark::before { content: "TEXT"; font-size: 11px } .planted-hint::placeholder { color: #999; opacity: 1 } .planted-item::marker { content: "TEXT"; font-size: 11px } .planted-gone::before { content: "HIDDEN"; display: none } @media (prefers-reduced-motion: no-preference) { .planted-blink { animation: planted 1s infinite } } @keyframes planted { 50% { opacity: .5 } }';
    const all = document.querySelector('main').appendChild(document.createElement('div'));
    all.id = 'planted';
    all.style.position = 'relative'; // what is planted for screen readers hangs from here, and not from the box around the page, which could then be scrolled
    for (const [name, html] of list) {
      const own = all.appendChild(document.createElement('div'));
      own.style.cssText = on;
      own.dataset.name = name;
      if (typeof html === 'string') {
        own.innerHTML = html;
        // the text goes to the innermost of it
        let at = own.lastElementChild;
        while (at.lastElementChild) at = at.lastElementChild;
        if (at.matches('.planted-late')) new IntersectionObserver((list) => { if (list.some((e) => e.isIntersecting)) at.textContent = 'TEXT'; }).observe(at);
        else if (!at.textContent && !at.matches('input, .planted-mark')) at.textContent = 'TEXT';
      } else {
        const c = own.appendChild(document.createElement('canvas')), k = html.half ? 2 : 1;
        c.width = 200 * k; c.height = 40 * k; c.style.width = '200px';
        const x = c.getContext('2d');
        x.font = html.font; x.globalAlpha = html.alpha ?? 1; x.fillStyle = '#000';
        x.fillText('TEXT', 20, 60);
      }
    }
    // what nobody sees must not be found, but told by name
    all.insertAdjacentHTML('beforeend', '<p class="planted-gone"></p>' + ['class="sr-only"', ...['display: none', 'visibility: hidden', 'opacity: 0', 'color: transparent', 'height: 0; overflow: hidden', 'clip-path: inset(0 100% 0 0)', 'scale: 0', 'font-size: 0'].map((x) => `style="${x}"`)].map((x) => `<p ${x}>HIDDEN</p>`).join(''));
  }, [PLANTED, ON]);
  await P.stir(p);
  kept.planted = [];
  const shut = () => p.page.evaluate(() => window.__text.shut());
  for (const [name, , , , , open] of PLANTED) {
    const own = `[data-name="${name}"] > :last-child`;
    await shut();
    if (open) await p.page.locator(own).evaluate((e) => e.scrollIntoView({ block: 'center' }));
    kept.planted.push((await P.measure(p, own, open)).texts);
  }
  await shut();
  kept.hidden = await P.measure(p, '#planted');
}));

// §9 · index.html dresses a page before its first frame when it is loaded. On the open page `data-theme` changes and every
// token is read anew at once: a dangling one, or a panel that is see-through for a frame, would let the ground flash up.
// It begins with the theme that the site has by itself: a click on the one that is on changes nothing, and proves nothing
job(3, 'the flip on a phone', async (browser) => {
  const page = await newThemedPage(browser, { width: 390, height: 844 }, 'classic');
  await page.goto(BASE + PATH.FUTURE, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.panel');
  const sample = () => page.evaluate(() => {
    const cx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
    const de = document.documentElement, token = (n) => getComputedStyle(de).getPropertyValue(n).trim();
    cx.fillStyle = getComputedStyle(document.querySelector('.panel')).backgroundColor;
    cx.fillRect(0, 0, 1, 1);
    return { theme: de.dataset.theme, ground: token('--surface-ground'), ink: token('--ink-60'), solid: cx.getImageData(0, 0, 1, 1).data[3] === 255 };
  });
  const before = await sample();
  await page.click('button.n-all');
  await page.locator('.ap-colours label', { hasText: 'Indigo' }).click();
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  kept.flip = { before, after: await sample() };
  await page.context().close();
});

let engine;
await Promise.all(Array.from({ length: Math.min(4, Math.max(2, availableParallelism())) }, async () => {
  const { browser, ...of } = await launchChromium(), pages = {};
  engine ??= of.engine;
  for (;;) {
    // the longest first, so that all of them end together
    const next = jobs.sort((a, b) => b.cost - a.cost).shift();
    if (!next && !running) break;
    if (!next) { await new Promise((go) => waiting.push(go)); continue; }
    running++;
    try { await next.run(browser, pages); } catch (e) { broken.push(`${next.what}: ${String(e?.message ?? e).split('\n').slice(0, 2).join(' ')}`); }
    running--;
    for (const go of waiting.splice(0)) go();
  }
  await browser.close();
}));

/* ── what came of it ───────────────────────────────────────────────────── */

const some = (list, n = 25) => list.slice(0, n).join('\n     ') + (list.length > n ? `\n     … and ${list.length - n} more` : '');
/** One line for each kind of text, with how often it is there. */
const lines = (list) => {
  const by = new Map();
  for (const [r, t] of list) {
    const k = `${r.at} · ${t.at} · ${t.fs.toFixed(2)} px · ${t.ratio === null ? 'not measured' : `${t.ratio.toFixed(2)} to 1, needs ${P.needs(t)}`}${t.odd && `, ${t.odd}`}${t.blinks === 'word' ? ', at the faintest that it gets' : ''}`;
    by.set(k, [...(by.get(k) ?? []), t.text]);
  }
  return some([...by].map(([k, texts]) => `${k} · “${texts[0].slice(0, 50)}”${texts.length > 1 ? ` and ${texts.length - 1} more` : ''}`));
};
const share = (n, all) => `${n} (${((100 * n) / all).toFixed(1)}%)`;
/** Of one part, for each width and theme: its texts, and which of them cannot be read. `least`: as many there have to be. */
const judge = (part, ...least) => {
  for (const [i, width] of P.WIDTHS.entries()) for (const theme of P.THEMES) {
    const here = rows.filter((r) => r.part === part && r.width === width && r.theme === theme), all = here.flatMap((r) => r.texts.map((t) => [r, t]));
    const tiny = all.filter(([, t]) => P.small(t)), dim = all.filter(([, t]) => P.faint(t) || t.ratio === null || t.odd);
    const open = dim.filter(([r, t]) => { const e = t.ratio !== null && !t.odd && EXCUSED.find((x) => x.is(r, t)); if (e) used.get(e).push(t.ratio); return !e; });
    const name = `${String(width).padStart(4)} px ${theme.padEnd(8)}`;
    const due = least[i] ?? least[0];
    R.ok(all.length >= due && !tiny.length, `${name} · ${here.length} looks, ${all.length} texts · none is under 12 px`, [all.length < due && `there should be ${due} texts: what is gone?`, lines(tiny)].filter(Boolean).join('\n     '));
    R.ok(!open.length, `${name} · none is too faint, and of none the ink is unknown${dim.length > open.length ? ` (${dim.length - open.length} excused)` : ''}`, lines(open));
  }
};

console.log('engine:', engine);
R.group('── §1 · nothing is left out ──────────────────────────────────');
const none = P.unopened(), named = Object.assign({}, UNFOLDED, ...[...OPENS, ...OWN].flatMap((o) => o.list.map((x) => x.from)));
const places = Object.fromEntries(code.map(([f, text]) => [f, text.match(OPENER)?.length ?? 0]).filter(([f, n]) => n && f.endsWith('.tsx')));
const other = [...new Set([...Object.keys(places), ...Object.keys(named)])].filter((f) => places[f] !== named[f]).map((f) => `${f}: ${places[f] ?? 0} places, and ${named[f] ?? 0} are known${f.startsWith('v7/') ? ` (they are named in ${f.split('/', 2).join('/')}/opens.mjs)` : ''}`);
R.ok(!none.length, `every page that App.tsx knows is opened, by ${ALL.length} addresses`, some(none));
R.ok(P.unopened(ALL.filter((a) => a !== PATH.ABOUT_TERMS)).join() === PATH.ABOUT_TERMS, 'and one that is on no list would be named here');
R.ok(Object.keys(places).length >= 10 && !other.length, `each of the ${Object.values(places).reduce((a, b) => a + b)} places in ${Object.keys(places).length} files that open something is known to §3`, some(other));
R.ok(kept.themes?.toSorted().join() === P.THEMES.toSorted().join(), `the map offers the themes that are looked at: ${P.THEMES.join(', ')}`, `it offers ${kept.themes?.join(', ')}`);
R.ok(!P.UNANSWERED.size, 'every feed that a page asks has an answer made for it', some([...P.UNANSWERED]));
const filled = code.filter(([, text]) => /text-fill-color|textFillColor/i.test(text)).map(([f]) => f);
R.ok(!filled.length, 'no text has a fill of its own: its ink is read from `color`', some(filled));
R.ok(!broken.length, 'all of it could be looked at', some(broken));

R.group('── §2 · the pages, at rest ───────────────────────────────────');
for (const width of P.WIDTHS) for (const theme of P.THEMES) {
  const t = rows.filter((r) => r.part === 'pages' && r.width === width && r.theme === theme).flatMap((r) => r.texts);
  R.info(`${String(width).padStart(4)} px ${theme.padEnd(8)} · ${t.length} texts · under 12 px ${share(t.filter(P.small).length, t.length)} · too faint ${share(t.filter(P.faint).length, t.length)}`);
}
// on all pages together, or, as soon as a folder has taken the place of one, on those that none will take
judge('pages', ...(ALL.some((at) => folderAt(at)) ? [3_900, 3_800] : [13_000, 12_400]));
// a page that has gone empty still has the header and the foot, as the one that is not there. And what a page itself says, the measure has to have found:
// it has measured it, or it says why nobody can see it, and that reason is one of UNSEEN
const pages = rows.filter((r) => r.part === 'pages'), bare = (r) => pages.find((b) => b.at === P.NOWHERE && b.width === r.width && b.theme === r.theme)?.texts.length ?? Infinity;
const thin = pages.filter((r) => r.at !== P.NOWHERE && r.texts.length < bare(r) + 10).map((r) => `${r.width} ${r.theme} ${r.at}: ${r.texts.length} texts, and there ${bare(r)}`);
const known = (r) => r.unseen.filter((u) => UNSEEN.some((e) => e.is(u, r))).length;
const missed = pages.filter((r) => !(r.said > 5) || r.texts.length + known(r) < r.said).map((r) => `${r.width} ${r.theme} ${r.at}: ${r.texts.length} texts and ${known(r)} that are not to be seen, and it says ${r.said}`);
const less = ALL.map((at) => [at, pages.filter((r) => r.at === at).length]).filter(([, n]) => n !== 6).map(([at, n]) => `${at}: ${n} looks`);
R.ok(!less.length && !thin.length, `each of the ${ALL.length} addresses was looked at six times, and has more to show than the one that leads nowhere`, some([...less, ...thin]));
R.ok(!missed.length, 'and each time at least as many texts were measured, or left out for a known reason, as the page itself says', some(missed));

R.group('── §3 · what opens ───────────────────────────────────────────');
judge('opened', 300);
for (const width of P.WIDTHS) {
  const due = DUE.flatMap(({ at, list }) => list.filter((o) => !o.w || o.w(width)).map((o) => `${at} · ${o.name}`)), got = P.THEMES.map((th) => rows.filter((r) => r.part === 'opened' && r.width === width && r.theme === th && r.texts.length).map((r) => r.at));
  const missing = due.filter((d) => !got.every((g) => g.some((x) => x.startsWith(d))));
  R.ok(due.length > 9 && !missing.length, `${width} px · each of the ${due.length} was open in all three themes, with something to read`, some(missing));
}

R.group('── §4 · no data ──────────────────────────────────────────────');
judge('no data', 1_000);
const dead = (say) => new Set(rows.filter((r) => r.at.endsWith(`, ${say}`)).map((r) => r.at.slice(0, -say.length - 2)));
/** The pages of today that live on a feed. The first seven name it as their source. */
const FED = [PATH.HOME, PATH.LIVE_MEMPOOL, P.TXS[0], PATH.LIVE_MARKETS, PATH.LIVE_NETWORK, PATH.OPERATE_MINE, PATH.ABOUT_SOURCES, PATH.OPERATE_NODE, PATH.OPERATE_SUPERSTRESS, PATH.OPERATE_PEERS, `${PATH.FUTURE_PROTOCOL}?p=fcmp`];
const silent = FED.filter((at) => !folderAt(at)).flatMap((at) => [FED.indexOf(at) < 7 && 'the feeds stopped', 'no feed answered'].filter((say) => say && !dead(say).has(at)).map((say) => `${at}, ${say}`));
R.ok(!silent.length, `${dead('the feeds stopped').size} addresses whose feeds stopped, ${dead('no feed answered').size} that never had an answer, and among them each old page that lives on one`, some(silent));

R.group('── §5 · the simulators in motion ─────────────────────────────');
if (SIMS) judge('in motion', 500);
const sims = SIMS ? ALL.filter(isSim) : [], moved = rows.filter((r) => r.part === 'in motion' && r.texts.length);
const mute = P.WIDTHS.flatMap((w) => sims.filter((a) => new Set(moved.filter((r) => r.width === w && r.at.startsWith(`${a},`)).map((r) => r.at)).size < MOMENTS).map((a) => `${w} ${a}`));
if (SIMS) R.ok(sims.length >= 20 && !mute.length, `each of the ${sims.length} was seen at ${MOMENTS} moments`, some(mute));
const drawn = rows.flatMap((r) => r.texts.filter((t) => t.kind === 'canvas'));
R.ok((!SIMS || drawn.length >= 500) && !drawn.some(P.small), `${drawn.length} times a text on a canvas, the smallest ${Math.min(...drawn.map((t) => t.fs)).toFixed(2)} px as it stands on the screen`);

R.group('── what is left out, and what is excused ─────────────────────');
const hidden = new Map(UNSEEN.map((e) => [e, 0])), lost = new Set();
for (const r of rows) for (const u of r.unseen) {
  if (/^(not shown|for screen readers)$/.test(u.why)) continue;
  const e = UNSEEN.find((x) => x.is(u, r));
  if (e) hidden.set(e, hidden.get(e) + 1); else lost.add(`${r.at} · ${u.at} · “${u.text}” · ${u.why}${u.by ? ` by ${u.by}` : ''}`);
}
R.ok(!lost.size, 'what has its place and cannot be seen is for screen readers, or one of these', some([...lost]));
for (const [e, n] of hidden) R.info(n ? `${n} times: ${e.name}. ${e.why}` : `no longer needed: ${e.name}`);
R.ok(EXCUSED.length + 2 <= 10, `${EXCUSED.length + 2} kinds of exception, each with its reason`);
for (const [e, list] of used) R.info(list.length ? `${list.length} times: ${e.name} (at least ${Math.min(...list).toFixed(2)} to 1). ${e.why}` : `no longer needed: ${e.name}`);
const every = rows.flatMap((r) => r.texts);
R.info(`${every.filter((t) => t.off).length} times: a control that cannot be used right now. It needs 3 to 1`);
R.info(`${every.filter((t) => t.blinks === 'mark').length} times: a mark that blinks (${[...new Set(every.filter((t) => t.blinks === 'mark').map((t) => t.text))].join(' ')}). It is no text, and the word beside it says the same`);

R.group('── §7 · the measure itself ───────────────────────────────────');
PLANTED.forEach(([name, , fs, ratio, bad = ''], i) => {
  const all = kept.planted?.[i], t = all?.find((x) => /^(TEXT|●)$/.test(x.text));
  R.ok(t && !all.some((x) => x.text === 'FOLDED') && Math.abs(t.fs - fs) < 0.05 && Math.abs(t.ratio - ratio) < 0.04 && wrong(t) === bad, `${name}: ${fs} px, ${ratio} to 1${bad ? `, ${bad}` : ', good'}`, t ? `it says ${t.fs.toFixed(2)} px, ${t.ratio?.toFixed(2)} to 1, ${wrong(t) || 'good'}` : 'it is not found');
});
const told = kept.hidden?.unseen.filter((u) => u.text === 'HIDDEN').map((u) => u.why).join(', ');
R.ok(kept.hidden?.texts.length >= PLANTED.length && !kept.hidden.texts.some((t) => /HIDDEN/.test(t.text)) && told === 'for screen readers, not shown, invisible, invisible, no ink, cut away, cut away, without a size, without a size', `what nobody can see is not counted, but told: ${told}`);

R.group('── §8 · the inks on --surface-ground ─────────────────────────');
// classic is held to what it is: --ink-80 was 5.79, --ink-60 3.00 and --ink-40 1.74 until XMRIRISH-20261225-51
const CLASSIC = { '--ink-100': 7.7, '--ink-80': 6.75, '--ink-60': 5.89, '--ink-40': 4.8, '--g-50': 11.42, '--y-50': 13.9, '--r-50': 6.19, '--p-50': 6.89, '--tk-accent': 7.63, '--ui-accent-text': 7.63 };
const mix = ([r, g, b, a], under) => [r, g, b].map((v, i) => v * a + under[i] * (1 - a)), against = (ink, under) => P.ratio(P.lum(...mix(ink, under)), P.lum(...under.slice(0, 3)));
for (const theme of P.THEMES) {
  const inks = kept.inks?.[theme], ground = inks?.['--surface-ground'];
  const on = (name) => against(inks[name], ground);
  if (!R.ok(inks, `${theme} · the inks were read`)) continue;
  for (const [name, aa] of INKS) {
    const least = theme === 'classic' ? CLASSIC[name] - 0.05 : aa;
    R.ok(on(name) >= least, `${theme.padEnd(8)} ${name.padEnd(17)} ${on(name).toFixed(2).padStart(5)} to 1 (at least ${least.toFixed(2)})`);
  }
  const steps = INKS.slice(0, 4).map(([name]) => on(name)), apart = steps.slice(1).map((v, i) => steps[i] / v);
  R.ok(Math.min(...apart) >= 1.12, `${theme.padEnd(8)} the four steps can be told apart: ${apart.map((v) => v.toFixed(2)).join(', ')} (at least 1.12)`);
  // classic leaves it to the browser
  const [text, mark] = inks.chosen;
  const chosen = against(text, mix(mark, ground));
  if (mark[3]) R.ok(chosen >= 4.5, `${theme.padEnd(8)} a text that has been selected: ${chosen.toFixed(2)} to 1 (at least 4.5)`);
}

R.group('── §9 · 390 px, another theme on the open page ────────────────');
const { before, after } = kept.flip ?? {};
R.ok(before?.theme === 'classic' && after?.theme === 'indigo', `from ${before?.theme} to ${after?.theme}`);
R.ok(after?.ground && after.ground !== before.ground, `--surface-ground is another one (“${before?.ground}” → “${after?.ground}”)`);
R.ok(after?.ink, 'the inks are there: no token dangles');
R.ok(before?.solid && after?.solid, 'the panels let nothing through, before and after');

const took = Math.round((Date.now() - T0) / 1000);
if (process.env.CI) R.ok(took <= 240, `it took ${took} s, of 240 at most`); else R.info(`it took ${took} s`);
process.exit(R.finish());
