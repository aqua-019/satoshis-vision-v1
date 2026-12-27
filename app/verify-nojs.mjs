// verify-nojs.mjs — proves the no-JS / hardened-browser experience.
//
// Drives the BUILT app in a JavaScript-DISABLED context: Tor Browser at Safest,
// which is the configuration this all exists for. Served by
// scripts/serve-dist.mjs, NOT `vite preview` — preview falls back to
// dist/index.html for every path, which would serve the "/" prerender
// everywhere and make this gate pass even if prerendering were broken.
// serve-dist mirrors Vercel: real file, then directory index, then SPA
// catch-all.
//
// v6.0.9 changed what "correct" means here. Every static route is now
// prerendered, so a no-JS visitor gets the real page and the real nav rather
// than a shell — see the inverted #root assertion below, and the
// distinct-content check that is the actual headline guarantee.
//
// Run: npm run build && (node scripts/serve-dist.mjs &) && sleep 2 && node verify-nojs.mjs
import { chromium, webkit } from 'playwright';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// verify-lib.mjs:20 declares BASE once precisely so this is not restated.
// Hardcoding it made this the ONE gate that ignores VERIFY_BASE, which costs
// a rebuild the moment anyone runs the suite against a second port.
import { BASE as base } from './verify-lib.mjs';
import { ASKED, FOLDERS, SIMULATORS, oldPage, staticPages } from './scripts/folders.mjs';
import { IA, PAGES } from './src/nav/ia.ts';

function findChrome() {
  const root = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers';
  if (!existsSync(root)) return undefined;
  for (const d of readdirSync(root).filter((n) => n.startsWith('chromium-')).sort().reverse()) {
    const p = root + '/' + d + '/chrome-linux/chrome';
    if (existsSync(p)) return p;
  }
  return undefined;
}

// v6.1.8 cold boot: navigates to `/` at :48 and :138.
import { coldBootOffBrowser, assertColdBootBypassed } from './verify-lib.mjs';

let b, engine = 'chromium';
try {
  const executablePath = findChrome();
  b = await chromium.launch(executablePath ? { executablePath } : {});
} catch {
  engine = 'webkit';
  b = await webkit.launch();
}
console.log('engine:', engine);
await coldBootOffBrowser(b);

let fail = false;
const ok = (cond, msg) => { console.log((cond ? '✅ ' : '❌ ') + msg); if (!cond) fail = true; };

// JS-DISABLED context: scripting off → React cannot mount, <noscript> renders.
const ctx = await b.newContext({ javaScriptEnabled: false });
const p = await ctx.newPage();
await p.goto(base + '/', { waitUntil: 'load' });
// v6.1.8 — POSITIVE assertion, deliberately NOT an absence check.
//
// That the boot does not run here says little by itself: without a script it
// never can. What matters with JS off is stated positively: prerendered `/`
// serves the whole of Home. The substantial-content loop below walks /learn,
// /live/network, /about/sources, /monero and /future, so `/` is measured here.
// The boot's strip does lie in the file. So the file must keep it hidden, and
// must dim nothing for a boot that will never run.
const homePrerender = await p.evaluate(() => document.getElementById('root')?.innerText ?? '');
ok(homePrerender.trim().length > 500,
   `no-JS: / serves substantial prerendered Main Home (${homePrerender.trim().length} chars, need >500)`);
const bootInFile = await p.evaluate(() => ({
  runs: document.querySelectorAll('[data-coldboot]').length,
  dimmed: document.documentElement.className,
  strips: [...document.querySelectorAll('.h-boot')].map((el) => `${el.hidden} ${getComputedStyle(el).display}`).join(),
  shows: Math.min(...[...document.querySelectorAll('.n-head, .hm > *')].map((el) => +getComputedStyle(el).opacity)),
}));
ok(bootInFile.runs === 0 && bootInFile.dimmed === '' && bootInFile.strips === 'true none' && bootInFile.shows === 1,
   `no-JS: / has no boot: its strip lies in the file, hidden, and nothing is dimmed (${JSON.stringify(bootInFile)})`);

const body = await p.evaluate(() => document.body.innerText);

// v6.0.9 INVERTS this assertion, deliberately. It used to require #root to be
// EMPTY without JS — true when the shell was all a no-JS visitor got, and the
// reason Tor-at-Safest users saw a splash and nothing else. Every static route
// is now prerendered, so #root arrives already full of real markup and the SPA
// merely takes over. An empty #root here would mean prerendering had silently
// stopped emitting, which is exactly the regression worth catching.
const rootChildren = await p.evaluate(() => {
  const r = document.getElementById('root');
  return r ? r.childElementCount : -1;
});
ok(rootChildren > 0, `no-JS: #root carries prerendered markup (${rootChildren} children)`);

// v6.0.7: this gate proved the noscript TEXT rendered but asserted nothing
// about paint — so it would have passed happily while the page was white.
// Either floor is correct here: only SCRIPTING is off, so the CSS bundle still
// loads and styles-ambient.css paints html from --amb-floor. The pre-paint
// theme stamp never runs, so data-theme is unset and the classic branch
// (#050505) wins rather than indigo (#121218). What matters is that it is dark.
// v6.0.10 §6b moved classic's floor from #0b0b0c to v5's literal #050505.
const DARK_FLOORS = ['rgb(18, 18, 24)', 'rgb(5, 5, 5)'];
const bg = await p.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
ok(DARK_FLOORS.includes(bg), `no-JS: html paints a dark floor (got ${bg})`);

// The boot watchdog is the only thing that reveals #boot-fallback, and it
// cannot run here — so <noscript> is what shows, never both surfaces at once.
const fallbackHidden = await p.evaluate(() => {
  const f = document.getElementById('boot-fallback');
  return !f || f.hidden;
});
ok(fallbackHidden, 'no-JS: #boot-fallback stays hidden (noscript owns this case)');

ok(/xmr\.irish/i.test(body), 'no-JS: wordmark "xmr.irish" is present');
// v6.0.9: these two used to pin exact strings from the old full-screen splash
// ("Monero education + live mempool…", "private, untraceable digital cash").
// That splash is gone — a no-JS visitor now gets the REAL home page, which
// explains the site better than the placeholder ever did. Assert the substance
// a hardened visitor must still come away with, not the retired wording.
ok(/mempool|telemetry|privacy/i.test(body), 'no-JS: the page explains what the site is');
// Honest about WHY the live numbers are missing, without prescribing the
// wording — the copy must say the live figures need JS, not demand the user
// turn it on (asserted separately below).
ok(/need(s)? JavaScript|requires JavaScript/i.test(body), 'no-JS: honest note about live figures needing JS renders');
ok(/read-only and non-custodial/i.test(body), 'no-JS: read-only / non-custodial fact renders');
ok(/privacy/i.test(body) && /monero/i.test(body), 'no-JS: Monero and its privacy framing are present');

// A plain, JS-free way out: the getmonero.org link must be a real anchor.
const moneroHref = await p.evaluate(() => {
  const a = [...document.querySelectorAll('a')].find((x) => /getmonero\.org/i.test(x.href));
  return a ? a.href : '';
});
ok(/getmonero\.org/i.test(moneroHref), `no-JS: getmonero.org link is a real anchor (href: ${moneroHref || 'none'})`);

// Every page from every page. Each static file, the 404 page's too, ends with all pages by word, and `All pages` leads there.
// The names and addresses are the list's (`nav/ia.ts`), so a page that is added to it is asked for here.
// The Terms are more than a habit in it: kycnot.me's automated scorer reads that page every month, fetches HTML and runs no
// scripts, and its "Can't analyse ToS" penalty names client-side rendering as a cause.
{
  const DIST = fileURLToPath(new URL('./dist/', import.meta.url)), docs = readdirSync(DIST, { recursive: true }).map(String).filter((f) => f.endsWith('.html'));
  const want = IA.map((s) => [s.label, ...s.cols.flatMap((c) => c.items).map((x) => `${x.l} ${x.p}`)].join(', ')).join(' | ');
  const wrong = docs.filter((f) => {
    const list = readFileSync(DIST + f, 'utf8').split('<nav id="pages"');
    const has = list.length === 2 && [...list[1].split('</nav>')[0].matchAll(/<b>([^<]+)<\/b>(.*?)<\/div>/g)].map(([, word, links]) => [word, ...[...links.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)].map((x) => `${x[2]} ${x[1]}`)].join(', ')).join(' | ');
    return has !== want.replace(/&/g, '&amp;');
  });
  ok(docs.length === 29 + ASKED.length && PAGES.length > 25 && PAGES.some((x) => x.p === '/about/terms') && wrong.length === 0,
    `no-JS: each of the ${docs.length} static files ends with all ${PAGES.length} pages by word, and those are plain links${wrong.length ? ` (not ${wrong.slice(0, 4).join(', ')})` : ''}`);
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const small = await b.newContext({ viewport: { width, height }, javaScriptEnabled: false }), page = await small.newPage();
    // pressed in every file, because a page has its own stylesheet and its own box that scrolls
    const next = [...staticPages(DIST).map(({ at }) => at), '/nowhere'].values(), not = [];
    await Promise.all([0, 1, 2].map(async () => {
      const tab = await small.newPage();
      for (const at of next) {
        await tab.goto(base + at, { waitUntil: 'load' });
        await tab.click('.n-head a[href="#pages"]:visible');
        const [n, first] = await tab.evaluate(() => {
          const all = [...document.querySelectorAll('#pages a')].filter((a) => a.checkVisibility()), r = all[0]?.getBoundingClientRect();
          return [all.length, r && r.top >= document.querySelector('.n-head').getBoundingClientRect().bottom && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === all[0]];
        });
        if (n !== PAGES.length || !first) not.push(`${at}: ${n} shown${n && !first ? ', and the first is not in the window' : ''}`);
      }
    }));
    ok(not.length === 0, `no-JS at ${width} px: in each of the ${docs.length} files "All pages" leads to all ${PAGES.length}, on show and with the first in the window${not.length ? ` (not ${not.join('; ')})` : ''}`);
    await page.goto(base + '/about/terms', { waitUntil: 'load' });
    await page.click('.n-head a[href="#pages"]:visible');
    const top = await page.locator('.n-head').boundingBox(), seen = await page.locator('#pages a').first().boundingBox();
    await page.click('#pages a:text-is("Peers")');
    await page.waitForURL(base + '/operate/peers');
    ok(seen.y >= top.y + top.height && seen.y + seen.height < height, `no-JS at ${width} px: "All pages" brings the list into the window, and a name there opens its page (the first stands at ${Math.round(seen.y)} px of ${height}, under a header of ${Math.round(top.height)})`);
    await page.click('.n-mark');
    ok(new URL(page.url()).pathname === '/', `no-JS at ${width} px: and the mark leads Home`);
    await small.close();
  }
}

// THE headline guarantee, and the one the previous gates could not have caught:
// each route must serve DIFFERENT content. Before prerendering, vercel.json's
// SPA catch-all meant every URL returned the same shell, so with JS off the
// whole site collapsed to one page — the links navigated and changed nothing.
// Distinct, substantial bodies are the proof that is fixed.
const bodies = new Map();
for (const r of ['/learn', '/live/network', '/about/sources', '/monero', '/future', '/future/tree', '/operate/superstress']) {
  await p.goto(base + r, { waitUntil: 'load' });
  const snap = await p.evaluate(() => ({
    text: document.getElementById('root')?.innerText ?? '',
    hasOutlook: Boolean(document.getElementById('outlook')),
    hasExplorer: Boolean(document.getElementById('explorer')),
    hasExplorerLink: Boolean(document.querySelector('a[href="#explorer"]')),
  }));
  bodies.set(r, snap.text.replace(/\s+/g, ' ').trim());
  if (r === '/future') {
    ok(snap.hasOutlook, 'no-JS: /future prerenders the folded #outlook section');
  }
  if (r === '/operate/superstress' && oldPage(r, 'no-JS: the static page has the #explorer section and a link to it')) {
    ok(snap.hasExplorer && snap.hasExplorerLink,
      'no-JS: /operate/superstress prerenders the folded #explorer section and its in-page anchor');
  }
}
for (const [r, text] of bodies) {
  ok(text.length > 500, `no-JS: ${r} serves substantial prerendered content (${text.length} chars)`);
}
ok(new Set([...bodies.values()]).size === bodies.size,
   `no-JS: every route serves DISTINCT content (${new Set([...bodies.values()]).size}/${bodies.size} unique)`);
// And so does each address with a `?p=` of its own. The server chooses the file by the query, so without a rule for it an
// address would have the words of the page above it, or of another simulator.
{
  const said = new Map();
  for (const at of ['/learn/sim', '/future/protocol', ...ASKED]) {
    await p.goto(base + at, { waitUntil: 'load' });
    said.set(at, await p.evaluate(() => {
      document.querySelectorAll('main .n-door').forEach((el) => el.remove());
      return { h1: [...document.querySelectorAll('h1')].map((h) => h.textContent.trim()).join(' + '), words: document.querySelector('main').innerText.replace(/\s+/g, ' ').trim() };
    }));
  }
  const own = ASKED.map((at) => said.get(at)), thin = ASKED.filter((at) => said.get(at).words.length < 1500 || !said.get(at).h1);
  // the page of /learn/sim is that of its first simulator
  ok(ASKED.length === 26 && !thin.length && new Set(own.map((x) => x.h1)).size === 26 && new Set([...own, said.get('/future/protocol')].map((x) => x.words)).size === 27 && said.get('/learn/sim').h1 === said.get('/learn/sim?p=decoy').h1,
    `no-JS: each of the ${ASKED.length} addresses with a ?p= has a heading and words of its own (${new Set(own.map((x) => x.h1)).size} headings, the shortest page ${Math.min(...own.map((x) => x.words.length))} characters${thin.length ? `; too little at ${thin.join(', ')}` : ''})`);
}

// V7-02 · the mempool has ONE page, and the no-JS document says so.
// The prerendered /live/mempool used to carry the whole view switcher — its
// trigger, its list and ten `.mp-switcher__item` buttons naming every view —
// so a JS-off reader met nine views it could not open. V7-02 removed the nine
// views and the switcher. This is the no-JS half of "no per-view entry
// anywhere": the other half is the list's, `verify-ia` §7b.
// The control comes first, because every other line here is an absence and an
// absence is satisfied by a page that prerendered nothing.
{
  const REMOVED = ['reactor', 'ops bridge', 'bridge', 'sediment', 'constellation',
                   'orbital', 'abyss', 'pulse', 'circuit', 'terminal'];
  await p.goto(base + '/live/mempool', { waitUntil: 'load' });
  const m = await p.evaluate((removed) => {
    const vis = (sel) => document.querySelectorAll(sel).length;
    // A control's label is often one span among several (the switcher's items
    // were label + subtitle in one button), so a control matches if IT or ANY
    // element inside it has text exactly equal to a removed view's label. The
    // first draft compared the whole control's text and passed on the base
    // build, which carries ten such buttons — caught by running it there.
    const norm = (e) => (e.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const named = [...document.querySelectorAll('a, button, [role="button"], [role="option"], [role="menuitem"], li')]
      .flatMap((c) => [c, ...c.querySelectorAll('*')].map(norm).filter((t) => removed.includes(t)));
    const vLinks = [...document.querySelectorAll('a[href]')]
      .map((a) => a.getAttribute('href') || '')
      .filter((h) => { try { return new URL(h, location.href).searchParams.has('v'); } catch { return false; } });
    return {
      chrome: vis('.mm-chr'), page: vis('[data-mm-root]'),
      text: (document.getElementById('root')?.innerText || '').trim().length,
      chromeEls: [...document.querySelectorAll('.mp-switcher, .mp-switcher__trigger, .mp-switcher__list, .mp-switcher__item, #mp-view-list, .mp-zoom, .mp-zoom__btn, .mp-fit, .mp-view--fit')]
        .map((e) => e.tagName.toLowerCase() + '.' + String(e.className).split(/\s+/)[0]),
      named, vLinks,
    };
  }, REMOVED);
  ok(m.chrome === 1 && m.page === 1 && m.text > 500,
    `no-JS · V7-02 control: /live/mempool prerenders its chrome row and the page itself (chrome ${m.chrome}, page ${m.page}, ${m.text} chars)`);
  ok(m.chromeEls.length === 0,
    `no-JS · V7-02: /live/mempool prerenders no view switcher, zoom control or fit wrapper (${m.chromeEls.length}${m.chromeEls.length ? ': ' + [...new Set(m.chromeEls)].join(', ') : ''})`);
  ok(m.named.length === 0,
    `no-JS · V7-02: no link, button or list item names a removed view (${m.named.length}${m.named.length ? ': ' + m.named.join(', ') : ''})`);
  ok(m.vLinks.length === 0,
    `no-JS · V7-02: no anchor in the /live/mempool document carries a ?v= (${m.vLinks.length}${m.vLinks.length ? ': ' + m.vLinks.slice(0, 4).join(', ') : ''})`);
}

// MM-6b · the mempool page's own static file: what stands there before any script
// runs, or without one. `verify-redirects` §7c holds that a transaction link gets it too.
{
  const DIST = fileURLToPath(new URL('./dist/', import.meta.url)), OWN = 'live/mempool/index.html';
  const docs = readdirSync(DIST, { recursive: true }).map(String).filter((f) => f.endsWith('.html'));
  const sheets = new Map(docs.map((f) => [f, [...readFileSync(DIST + f, 'utf8').split('</head>')[0].matchAll(/<link rel="stylesheet"[^>]* href="([^"]+)"/g)].map((x) => x[1])]));
  // The Updates page, the Tree and Home have a style of their own too, and so has each page in a folder, and each simulator in the one of `sim`. Every other document has the site's,
  // which is the first in each, and nothing else
  const inFolder = new Map([...FOLDERS.map((f) => [f.file, f.id]), ...SIMULATORS.map((s) => [s.file, 'sim'])]), text = (f) => readFileSync(DIST + f, 'utf8');
  const STYLED = { [OWN]: /^\/assets\/mm-[^/]+\.css$/, 'future/index.html': /^\/assets\/FuturePage-[^/]+\.css$/, 'future/tree/index.html': /^\/assets\/TreePage-[^/]+\.css$/, 'index.html': /^\/assets\/LandingPage-[^/]+\.css$/ };
  const site = sheets.get('index.html')[0], own = Object.keys(STYLED).map((f) => [f, sheets.get(f)?.[1] ?? '']);
  ok(docs.length === 29 + ASKED.length && own.every(([f, css]) => sheets.get(f)?.join() === `${site},${css}` && STYLED[f].test(css) && existsSync(DIST + css))
    && docs.every((f) => (Object.hasOwn(STYLED, f) || inFolder.has(f) || sheets.get(f).join() === site) && own.every(([page, css]) => f === page || !readFileSync(DIST + f, 'utf8').includes(css))),
  `the four pages with a stylesheet of their own, the mempool's, the Updates, the Tree and Home, link it in the head of their file, after the site's, and no other of the ${docs.length} documents names it (${own.map(([, css]) => css).join(', ')})`);
  const foreign = new Set([...inFolder.keys()].flatMap((f) => sheets.get(f).slice(1)));
  const wrong = docs.filter((f) => (inFolder.has(f)
    ? !(sheets.get(f)[0] === site && foreign.size && ['.v7', `.p-${inFolder.get(f)}`].every((rule) => sheets.get(f).slice(1).some((css) => existsSync(DIST + css) && text(css).includes(rule))))
    : [...foreign].some((css) => text(f).includes(css))));
  ok(inFolder.size > 0 && wrong.length === 0, `each of the ${inFolder.size} pages in folders links the frame's rules and its own after the site's sheet, and no other document names one of theirs${wrong.length ? ` (not so: ${wrong.join(', ')})` : ` (${[...foreign].join(', ')})`}`);

  // Every number that stands in the page's own part of the file, before the door and the foot. Each is part of a sentence or
  // of a scale: a figure that was read, a time or a date would be one more
  const CONSTANT = ['= difficulty ÷ 120 s', '· 1 grain ≈ 100 B ·', 'XMR/1k wt', '1 h', '6 h', '0', '2×', '— · by the 2:00 target', '1:23', '10–90 %', '0:13–4:36', 'block heartbeat · 20 min', 'over 5 min',
    'Dashed: the target, 2:00. Band: the mean of the last 30, —, with twice its standard error, ±—. Past five minutes a bar is brighter.', 'difficulty ÷ target, since 2014', 'the last 48 hours · UTC',
    "What a public node keeps to itself reads hidden. The site's own node will show it in V8.", '3', '15', '60', '— since the newest block. Eight blocks of ten come between 0:13 and 4:36.'];
  const said = await p.goto(base + '/live/mempool', { waitUntil: 'load' }).then(() => p.evaluate(() => {
    const main = document.querySelector('main'), words = [], walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    const own = (n) => !(n.parentElement ?? n).closest('.n-door, .n-foot');
    for (let n; (n = walk.nextNode()); ) if (own(n)) words.push(n.nodeValue.trim());
    for (const e of [...main.querySelectorAll('[aria-label], [title], [datetime], [placeholder]')].filter(own)) for (const a of ['aria-label', 'title', 'datetime', 'placeholder']) if (e.hasAttribute(a)) words.push(e.getAttribute(a).trim());
    return {
      numbers: words.filter((w) => /\d/.test(w)),
      figures: [...main.querySelectorAll('[data-mm-fig] [data-mm-value]')].map((e) => e.textContent),
      heading: [...main.querySelectorAll('h1')].map((e) => e.textContent),
      cells: main.querySelectorAll('.mm-cell').length,
      empty: [...main.querySelectorAll('.mm-cell')].filter((e) => e.innerText.trim().length < 20).length,
    };
  }));
  ok(said.heading.join() === 'MoneroMempool' && said.cells === 10 && said.empty === 0 && said.figures.join() === Array(8).fill('—').join(),
    `the file has the page's heading, its ${said.cells} cells with their words, and an em-dash for each of the strip's ${said.figures.length} figures`);
  ok(said.numbers.join('|') === CONSTANT.join('|'), `and of numbers only the ${CONSTANT.length} that its sentences and scales have: no figure, no time, no date${said.numbers.join('|') === CONSTANT.join('|') ? '' : ` (${JSON.stringify(said.numbers.filter((x) => !CONSTANT.includes(x)))})`}`);

  // the same source on another day, in the hour of another time zone, gives the same file
  const Real = Date, ahead = (400 * 24 + 7) * 3_600_000 + 1_234_567, zone = process.env.TZ;
  globalThis.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [Real.now() + ahead])); } static now() { return Real.now() + ahead; } };
  process.env.TZ = 'Pacific/Auckland';
  const { render } = await import('./dist-ssr/entry-ssr.js');
  const log = console.error; console.error = () => {};
  const later = await render('/live/mempool');
  console.error = log; globalThis.Date = Real; if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone;
  ok(later.length > 10_000 && readFileSync(DIST + OWN, 'utf8').includes(`<div id="root" data-prerender="/live/mempool">${later}</div>`), `made again 400 days later and in another time zone it is the same to the byte (${later.length} characters)`);

  // Its style, and the room that its parts have: with scripts off, against the page that runs and has heard nothing yet
  const boxes = (page) => page.evaluate(() => {
    const o = document.querySelector('.mm').getBoundingClientRect(), shown = (e) => e.getClientRects().length > 0;
    return {
      at: [...document.querySelectorAll('main h1, .mm-main, .mm-vt, .mm-chr, .mm-cell, .mm-hd, .mm-it, .mm-rib, .mm-lane, .mm-asm, .mm-ves, .mm-ans, .mm-insp')].filter(shown).map((e) => { const r = e.getBoundingClientRect(); return `${e.classList[0] ?? e.tagName} ${[r.x - o.x, r.y - o.y, r.width].map((v) => Math.round(v)).join(' ')}`; }).join('|'),
      column: shown(document.querySelector('.mm-insp') ?? document.createElement('i')),
      ground: getComputedStyle(document.querySelector('.mm')).backgroundColor,
    };
  });
  for (const [width, height] of [[390, 844], [1440, 900], [1760, 990]]) {
    const off = await b.newContext({ viewport: { width, height }, javaScriptEnabled: false }), on = await b.newContext({ viewport: { width, height } });
    const [still, runs] = await Promise.all([off.newPage(), on.newPage()]);
    await runs.route('**/api/**', () => {});
    await Promise.all([still, runs].map((page) => page.goto(base + '/live/mempool', { waitUntil: 'load' })));
    await runs.waitForFunction(() => document.documentElement.dataset.boot === 'ok' && Object.keys(document.querySelector('.mm-vit') ?? {}).some((k) => k.startsWith('__reactFiber')));
    const [x, y] = await Promise.all([still, runs].map(boxes));
    ok(x.at === y.at && x.at.split('|').length > 30 && x.ground === y.ground && x.ground === 'rgb(13, 13, 15)' && x.column === y.column && x.column === (width >= 1700),
      `at ${width} px with scripts off the page has its own style, and each of its ${x.at.split('|').length} parts stands where it does once the page runs, ${x.column ? 'with the inspector in its column' : 'without a column for the inspector'}${x.at === y.at ? '' : ` (${x.at.split('|').filter((v, i) => v !== y.at.split('|')[i]).slice(0, 4).join(', ')})`}`);
    await Promise.all([off.close(), on.close()]);
  }
}

await p.goto(base + '/', { waitUntil: 'load' });

// And no nagging. The prior copy read "Please enable it, or use a
// JavaScript-capable browser", which is the apology tone this fallback is
// explicitly not supposed to take.
const noscriptText = await p.evaluate(() => document.body.innerText);
ok(!/please enable/i.test(noscriptText), 'no-JS: copy does not nag the user to enable JavaScript');

await ctx.close();
await b.close();
console.log(fail ? '\n❌ verify-nojs FAILED' : '\n✅ verify-nojs: all assertions passed');
process.exit(fail ? 1 : 0);
