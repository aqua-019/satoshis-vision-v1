// verify-p-heads.mjs — every page has its own title, its own line for a search result, and its own picture for a shared
// link (XMRIRISH-20261226-78). The words are in scripts/heads.json, prerender.mjs writes them into the static files, and
// src/routes/heads.ts keeps the tab right after a move.
//
//   §1  the words: none twice, none too long, no version number
//   §2  the addresses: router, menu and simulators have words, and the words lead to a page
//   §3  the pictures: all there, of one kind and size, and none that nobody uses
//   §4  the static files: the words, the address and the picture of that page, once each, and escaped
//   §5  the sitemap: each address that has a file, once, and no other
//   §6  without scripts the tab says the page's title
//   §7  a page that is opened asks for no picture, and for no titles
//   §8  a walk, there and back: at every change of the heading or the tab, the tab says the page that stands
//   §9  a page, a heading, titles and their script that come late, titles that do not come, and a page that is left before it
//       is alive
//   §10 `?p=`: it leads to a page, and the title and the tags follow after the first load
//   §11 a payment and a block opened on the mempool page leave no trace
//
// CANNOT SEE: whether a title is a good one, and what a program that shows shared links makes of the tags. It reads the
// tags as they are written. A picture is looked at by its size, not by what is on it.
//
// Run against serve-dist: npm run build && npm run wait-preview && node verify-p-heads.mjs
// ci-seconds: 65

import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { BASE, coldBootOffBrowser, launchChromium, makeReporter } from './verify-lib.mjs';
import { R as AT, REDIRECTS, SITE_ORIGIN, absoluteUrl } from './scripts/routes.mjs';
import { fileOf, staticPages } from './scripts/folders.mjs';
import { ADDRESS } from './src/v7/ids.ts';
import { IA } from './src/nav/ia.ts';
import { PROTOCOL_FUTURE_META, PROTOCOL_METAPHORS_META, PROTOCOL_PRIMITIVES_META } from './src/views/protocol-meta.ts';

const R = makeReporter('verify-p-heads');
const here = (path) => new URL(path, import.meta.url);
const HEADS = JSON.parse(readFileSync(here('scripts/heads.json'), 'utf8'));
const all = Object.entries(HEADS);
const SITE = ' · XMR.IRISH';
const NO_PAGE = 'No page here' + SITE;
/** The addresses that the server answers with the file of another one. */
const lent = Object.fromEntries(JSON.parse(readFileSync(here('../vercel.json'), 'utf8')).rewrites
  .filter((r) => r.destination.endsWith('/index.html')).map((r) => [r.source, r.destination.replace(/\/index\.html$/, '')]));
/** The address whose words a page takes: that of its file, and /learn/sim has those of the page of all simulators. */
const wordsOf = (at) => (at === AT.LEARN_SIM ? `${AT.LEARN}/simulators` : lent[at] ?? at);
const twice = (list) => list.filter((x, i) => list.indexOf(x) !== i);
const none = (list, label) => R.ok(list.length === 0, label, list.slice(0, 6).join('\n     '));

// ═══ §1 ═════════════════════════════════════════════════════════════════════
R.group('§1 · the words');
const VERSION = /\bv\d+(?:\.\d+)*\b|#\d+/i;
R.ok(all.length > 50 && all.every(([, h]) => ['title', 'line', 'card', 'alt'].every((k) => typeof h[k] === 'string' && h[k].trim())),
  `each of ${all.length} addresses has a title, a line, a picture and what it shows`);
none([...twice(all.map(([, h]) => h.title)), ...twice(all.map(([, h]) => h.line))], 'no title and no line is there twice');
none(all.filter(([, h]) => h.title.length > 60 || h.line.length > 155).map(([at, h]) => `${at}: ${h.title.length}, ${h.line.length}`),
  `no title is longer than 60 characters and no line longer than 155 (longest: ${Math.max(...all.map(([, h]) => h.title.length))} and ${Math.max(...all.map(([, h]) => h.line.length))})`);
none(all.filter(([, h]) => VERSION.test(h.title + ' ' + h.line)).map(([at]) => at), 'no title and no line has a version number');

// ═══ §2 ═════════════════════════════════════════════════════════════════════
R.group('§2 · the addresses');
const router = [...readFileSync(here('src/App.tsx'), 'utf8').matchAll(/<Route path=(?:\{R\.(\w+)\}|"([^"]*)"|\{`[^`]*`\})/g)].map((m) => AT[m[1]] ?? m[2]).filter(Boolean);
const menu = IA.flatMap((s) => s.cols.flatMap((c) => c.items.map((i) => i.p.replace(/#.*/, ''))));
const simulators = [...PROTOCOL_PRIMITIVES_META, ...PROTOCOL_FUTURE_META, ...PROTOCOL_METAPHORS_META].map(({ id }) => `${AT.LEARN_SIM}?p=${id}`);
const known = new Set([...router, ...menu, ...simulators, ...Object.values(ADDRESS)]);
const lie = staticPages(fileURLToPath(here('dist'))), files = lie.map(({ at }) => at).sort();
none(lie.filter(({ at, file }) => file !== fileOf(at)).map(({ at, file }) => `${file} says it is of ${at || 'no address'}`), `each of ${files.length} static pages lies where the server looks for its address`);
R.ok(router.length > 15 && menu.length > 20 && simulators.length > 15 && files.length > 25 && Object.keys(lent).length > 2,
  `${known.size} addresses in the router, the menu and the simulators, ${files.length} static pages, and ${Object.keys(lent).length} addresses that get the file of another`, `router ${router.length}, menu ${menu.length}, simulators ${simulators.length}`);
none([...known, ...files].filter((at) => at !== '*' && !HEADS[wordsOf(at)]), 'every address of the router and of the menu, every simulator and every static page has words, but for the 404 page');
R.ok(!HEADS[AT.LEARN_SIM], '/learn/sim has none of its own');
none(all.map(([at]) => at).filter((at) => REDIRECTS.some(({ from }) => from === at)), 'no address with words is one that only leads to another');
none(all.map(([at]) => at).filter((at) => at.includes('?') && !(known.has(at) && files.includes(at))), 'every address with words and a `?p=` is one that the site names, and has a file of its own');
/** Not built yet: a path without a file, whoever names it. */
const unbuilt = all.map(([at]) => at).filter((at) => !files.includes(at));
R.info(`not built yet: ${unbuilt.join(' ') || 'none'}`);

// ═══ §3 ═════════════════════════════════════════════════════════════════════
R.group('§3 · the pictures');
/** Width and height of a JPEG, from its frame header, or null for anything else. */
function sizeOf(b) {
  if (b.readUInt16BE(0) !== 0xffd8) return null;
  for (let i = 2; i + 9 < b.length && b[i] === 0xff; i += 2 + b.readUInt16BE(i + 2)) {
    if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc3) return `${b.readUInt16BE(i + 7)}x${b.readUInt16BE(i + 5)}`;
  }
  return null;
}
const cards = readdirSync(here('dist/cards'));
const picture = Object.fromEntries(cards.map((f) => [f, readFileSync(here(`dist/cards/${f}`))]));
none(all.filter(([, h]) => !picture[`${h.card}.jpg`]).map(([at, h]) => `${at}: ${h.card}.jpg`), 'every address has its picture');
none(cards.filter((f) => sizeOf(picture[f]) !== '1200x630' || picture[f].length > 140_000).map((f) => `${f}: ${sizeOf(picture[f])}, ${picture[f].length} bytes`),
  `each of ${cards.length} is a JPEG of 1,200 by 630 and at most 140,000 bytes (largest: ${Math.max(...cards.map((f) => picture[f].length))})`);
none(cards.filter((f) => !all.some(([, h]) => `${h.card}.jpg` === f)), 'none lies there that no address uses');

// ═══ §4 ═════════════════════════════════════════════════════════════════════
R.group('§4 · the static files');
/** All that the head of an address has to say, as `key: words`. */
function headOf(at) {
  const { title, line, card, alt } = HEADS[at];
  const hash = createHash('sha256').update(picture[`${card}.jpg`] ?? '').digest('hex').slice(0, 8);
  return {
    title, canonical: absoluteUrl(at), description: line,
    'og:title': title, 'og:description': line, 'og:type': 'website', 'og:url': absoluteUrl(at), 'og:site_name': 'XMR.IRISH',
    'og:image': `${SITE_ORIGIN}/cards/${card}.jpg?v=${hash}`, 'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': alt,
    'twitter:card': 'summary_large_image',
  };
}
const OURS = /^(title|canonical|description|robots|og:.*|twitter:.*)$/;
const plain = (html) => html.replace(/&(amp|lt|gt|quot);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"' })[e]);
/** What a file says in its head, as a list of [key, words], so that a tag that stands there twice is seen. */
function saidIn(html) {
  const head = html.slice(0, html.indexOf('</head>')).replace(/<!--[\s\S]*?-->|<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
  return [
    ...[...head.matchAll(/<title>([^<]*)<\/title>/g)].map((m) => ['title', plain(m[1])]),
    ...[...head.matchAll(/<link rel="canonical" href="([^"]*)" \/>/g)].map((m) => ['canonical', plain(m[1])]),
    ...[...head.matchAll(/<meta (?:name|property)="([^"]*)" content="([^"]*)" \/>/g)].map((m) => [m[1], plain(m[2])]),
  ].filter(([key]) => OURS.test(key));
}
const sorted = (said) => JSON.stringify(said.map(([k, v]) => `${k}: ${v}`).sort());
const differs = (said, want) => (sorted(said) === sorted(Object.entries(want)) ? [] : [
  ...said.filter(([k, v]) => want[k] !== v).map(([k, v]) => `says ${k}: ${v}`),
  ...Object.keys(want).filter((k) => said.filter(([x]) => x === k).length !== 1).map((k) => `${k} is there ${said.filter(([x]) => x === k).length} times`),
]);
const textOf = (at) => readFileSync(here(`dist/${fileOf(at)}`), 'utf8');
none(files.filter((at) => HEADS[wordsOf(at)]).flatMap((at) => differs(saidIn(textOf(at)), headOf(wordsOf(at))).map((d) => `${at} ${d}`)),
  `each of ${files.length} says its own title, line, address and picture, once each`);
none(differs(saidIn(readFileSync(here('dist/404.html'), 'utf8')), { title: NO_PAGE, robots: 'noindex' }), 'the 404 page has its title, says noindex, and has no picture');
const served = async (at) => { const r = await fetch(BASE + at); return [r.status, saidIn(await r.text())]; };
for (const [at, of] of Object.entries(lent)) {
  const [status, said] = await served(at.replace(/:\w+/, 'ab'.repeat(32)));
  none([...(status === 200 ? [] : [`HTTP ${status}`]), ...differs(said, headOf(of))], `what ${at} gets names ${of}`);
}
// The words of today have no quote and no `&`, so what writes them is given some that do.
const source = readFileSync(here('scripts/prerender.mjs'), 'utf8').match(/const ENTITY = [\s\S]*?\.join\("\\n    "\);/)?.[0];
const HARD = `"Ring" & <b>key</b> &amp; 'coin' $& $1`;
const written = source ? new Function(`${source} return headOf;`)()(HARD, { description: HARD, 'og:url': HARD, 'og:title': HARD }) : '';
R.ok(sorted(saidIn(written + '</head>')) === sorted(Object.entries({ title: HARD, canonical: HARD, description: HARD, 'og:url': HARD, 'og:title': HARD })),
  'a quote, an `&` and a tag in a title are text in the file', written);
R.ok((source ?? '') !== '' && /\.replace\(WORDS_RE, \(\) => head\)/.test(readFileSync(here('scripts/prerender.mjs'), 'utf8')), 'and a `$` in one is no sign to the replacer');

// ═══ §5 ═════════════════════════════════════════════════════════════════════
R.group('§5 · the sitemap');
const locs = [...readFileSync(here('dist/sitemap.xml'), 'utf8').matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => plain(m[1]));
const listed = files.filter((at) => HEADS[at]).map(absoluteUrl);
none([...twice(locs).map((x) => `twice: ${x}`), ...listed.filter((x) => !locs.includes(x)).map((x) => `missing: ${x}`), ...locs.filter((x) => !listed.includes(x)).map((x) => `leads elsewhere: ${x}`)],
  `it holds each of ${listed.length} addresses that have a file, once, and no other`);

// ═══ in the browser ═════════════════════════════════════════════════════════
const { browser } = await launchChromium();
await coldBootOffBrowser(browser);
/** Does `job(page, x, wrong)` for each `x` of `list`, on four pages at once, and returns what was wrong. It ends early when a lot is. */
async function each(ctx, list, job) {
  const rest = [...list], wrong = [];
  await Promise.all([1, 2, 3, 4].map(async () => {
    const page = await ctx.newPage();
    while (rest.length && wrong.length < 9) { const x = rest.shift(); await job(page, x, wrong).catch((e) => wrong.push(`${x}: ${String(e).split('\n')[0]}`)); }
  }));
  return wrong;
}
/** Waits for a state of the page, 8 s at most, and says whether it came. */
const came = (page, state, arg) => page.waitForFunction(state, arg, { timeout: 8_000 }).then(() => true, () => false);
/** A page stands, and it is alive: React has its heading in hand, so that a click counts. */
const stands = () => {
  const h = document.getElementById('page-title');
  return !!h?.getClientRects().length && Object.keys(h).some((k) => k.startsWith('__reactFiber$')) && !document.querySelector('#main .route-loading');
};
const asksFor = (page) => { const asked = []; page.on('request', (r) => { const at = new URL(r.url()).pathname; if (/^\/(cards|heads)\/|^\/assets\/heads-/.test(at)) asked.push(at); }); return asked; };
const tagsOf = (page) => page.evaluate(() => [
  ['title', document.title],
  ...[...document.head.querySelectorAll('link[rel="canonical"], meta[name], meta[property]')].map((el) => [el.rel ?? el.getAttribute('name') ?? el.getAttribute('property'), el.href ?? el.content]),
]).then((said) => said.filter(([key]) => OURS.test(key)));

R.group('§6 · without scripts');
{
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const wrong = await each(ctx, [...files, '/nosuch'], async (page, at, wrong) => {
    await page.goto(BASE + at, { waitUntil: 'domcontentloaded' });
    const title = await page.title(), want = HEADS[wordsOf(at)]?.title ?? NO_PAGE;
    if (title !== want) wrong.push(`${at}: ${title}`);
  });
  none(wrong, `the tab says the page's title on ${files.length} static pages, and on the 404 page`);
  await ctx.close();
}

R.group('§7 · a page that is opened');
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const wrong = await each(ctx, files, async (page, at, wrong) => {
    const asked = asksFor(page);
    await page.goto(BASE + at, { waitUntil: 'networkidle' });
    if (!(await came(page, stands))) wrong.push(`${at} does not stand`);
    // with a `p` in the address the titles come at once (routes/heads.ts), and nothing else does
    const more = at.includes('?') ? asked.filter((a) => a !== '/heads/titles.json' && !a.startsWith('/assets/heads-')) : asked;
    if (more.length) wrong.push(`${at} asks for ${more.join(' ')}`);
    const d = differs(await tagsOf(page), headOf(wordsOf(at)));
    if (d.length) wrong.push(`${at} ${d.join(', ')}`);
    page.removeAllListeners('request');
  });
  none(wrong, `none of ${files.length} asks for a picture of cards/ or for the tags of an address, only one with a p for the titles, and the script leaves each head as it is`);
  await ctx.close();
}

/** Writes down the heading that stands and the tab, whenever one of them changes, once every script has had its turn and before
 *  the browser paints. */
const watch = () => {
  window.__seen = [];
  let n = 0;
  const look = () => {
    const h = document.getElementById('page-title');
    const now = { page: h?.getClientRects().length ? `${(h.__n ??= ++n)} ${h.textContent.trim().replace(/\s+/g, ' ')}` : '', title: document.title };
    const last = window.__seen.at(-1);
    if (now.page !== last?.page || now.title !== last.title) window.__seen.push(now);
  };
  new MutationObserver(() => queueMicrotask(look)).observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['style'] });
};
const go = (page, to) => page.evaluate((to) => { const a = Object.assign(document.createElement('a'), { href: to }); document.body.append(a); a.click(); a.remove(); }, to);
const titleIs = (page, title) => came(page, (t) => document.title === t, title);
const urlIs = (page, at) => came(page, (u) => document.querySelector('meta[property="og:url"]')?.content === u, absoluteUrl(at));
/** What was wrong between leaving `from` and standing at `to`: the old title until the new heading stands, and the new one from then on. */
function wrongIn(seen, from, to, headings) {
  const start = seen[0].page, at = seen.findIndex((s) => s.page && s.page !== start);
  if (at < 0) return [`no other page stood (${seen.length} changes)`];
  return seen.filter(({ page, title }, i) => (i < at ? title !== from : title !== to && !(headings && title === page.replace(/^\d+ /, '')))).map(({ page, title }) => `the tab said "${title}" over "${page || 'loading'}"`);
}
/** After a move the head names the page, and has no words of another one. */
const strange = (said, at) => { const want = headOf(at); return [...said.filter(([k, v]) => want[k] !== v).map(([k, v]) => `${k}: ${v}`), ...['title', 'canonical'].filter((k) => said.filter(([x]) => x === k).length !== 1)]; };

R.group('§8 · a walk');
{
  const STOPS = ['/', AT.MONERO, `${AT.MONERO}/legality`, `${AT.MONERO}/thesis`, `${AT.LEARN_SIM}?p=decoy`, `${AT.LEARN_SIM}?p=stealth`, AT.LIVE_MARKETS, AT.FUTURE, AT.FUTURE_TREE, `${AT.FUTURE_PROTOCOL}?p=fcmp`,
    `${AT.FUTURE_PROTOCOL}?p=carrot`, `${AT.LEARN}/quotes`, AT.LEARN, AT.LIVE_MEMPOOL, AT.OPERATE_MINE, AT.ABOUT_SITE];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(watch);
  const page = await ctx.newPage();
  const asked = asksFor(page);
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.waitForFunction(stands);
  const wrong = [], heads = [];
  let late = 0, atFirst; // how many pages were not there at once, and what the first move asked for
  const step = async (from, to, move) => {
    await page.evaluate(() => window.__seen.splice(0, window.__seen.length - 1));
    await move();
    const right = (await titleIs(page, HEADS[to].title)) && (await came(page, stands));
    // the tags of an address with `?p=` come by themselves
    if (to.includes('?')) await urlIs(page, to);
    const seen = await page.evaluate(() => window.__seen);
    late += seen.some((s) => !s.page);
    wrong.push(...[...(right ? [] : [`the title never came: "${await page.title()}"`]), ...wrongIn(seen, HEADS[from].title, HEADS[to].title, !atFirst)].map((w) => `${from} → ${to}: ${w}`));
    const said = await tagsOf(page);
    heads.push(...[...strange(said, to), ...(to.includes('?') ? differs(said, headOf(to)) : [])].map((w) => `${to} has ${w}`));
    atFirst ??= [...asked];
  };
  const few = () => wrong.length < 6;
  for (let i = 1; i < STOPS.length && few(); i++) await step(STOPS[i - 1], STOPS[i], () => go(page, STOPS[i]));
  const there = asked.length;
  for (let i = STOPS.length - 1; i > 0 && few(); i--) await step(STOPS[i], STOPS[i - 1], () => page.evaluate(() => history.back()));
  if (few()) await step(STOPS[0], STOPS[1], () => page.evaluate(() => history.forward()));
  if (late < 5) wrong.push(`only ${late} pages had to be waited for`);
  none(wrong, `${STOPS.length - 1} pages there, back and one forward: at every change the tab says the page that stands, and the one before while the next is on its way (${late} of them were)`);
  none(heads, 'after each move the head names that page, and has no words and no picture of another');
  const titles = readFileSync(here('dist/heads/titles.json'));
  R.ok(atFirst.length === 2 && atFirst.filter((a) => a === '/heads/titles.json').length === 1 && asked.filter((a) => a === '/heads/titles.json').length === 1,
    `the titles come with the first move, once for all (${there} requests for ${STOPS.length - 1} pages, 4 of them with a p)`, asked.join(' '));
  const script = readdirSync(here('dist/assets')).find((f) => /^heads-.*\.js$/.test(f));
  R.ok(gzipSync(titles).length <= 2000, `they are ${gzipSync(titles).length} bytes gzip, of 2,000 at most, and the script that reads them ${gzipSync(readFileSync(here(`dist/assets/${script}`))).length}`);
  await ctx.close();
}

R.group('§9 · late');
{
  /** A page at 1440. What `hold` matches is held back until `come()`. */
  const empty = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    let come;
    const held = new Promise((r) => { come = r; });
    return { ctx, page, come, hold: (what) => page.route(what, (r) => held.then(() => r.continue())) };
  };
  /** The page `at` stands, and from then on what matches `holds` is held back. */
  const opened = async (holds, at = AT.ABOUT_TERMS) => {
    const made = await empty();
    await made.page.goto(BASE + at, { waitUntil: 'networkidle' });
    await made.page.waitForFunction(stands);
    if (holds) await made.hold(holds);
    return made;
  };
  /** The page at `to` stands, and the tab says its heading. */
  const saysHeading = (page, to) => came(page, (to) => {
    const h = document.getElementById('page-title');
    return location.pathname + location.search === to && h?.getClientRects().length && document.title === h.textContent.trim().replace(/\s+/g, ' ');
  }, to);

  const TITLES = /\/heads\/titles\.json$/, SCRIPT = /\/assets\/heads-/;
  for (const [what, holds, from, to, back] of [
    ['titles', TITLES, AT.ABOUT_TERMS, AT.OPERATE_MINE],
    ['their script', SCRIPT, AT.ABOUT_TERMS, AT.OPERATE_MINE],
    ['titles, and only the p changes', TITLES, AT.FUTURE_PROTOCOL, `${AT.FUTURE_PROTOCOL}?p=fcmp`],
    ['their script, and the heading after its page', SCRIPT, AT.ABOUT_TERMS, `${AT.LEARN_SIM}?p=decoy`],
    ['their script, and Back to the first page', SCRIPT, AT.ABOUT_TERMS, AT.OPERATE_MINE, true],
  ]) {
    const { ctx, page, come } = await opened(holds, from);
    await go(page, to);
    let before = await saysHeading(page, to);
    if (back) {
      await page.evaluate(() => history.back());
      before &&= await saysHeading(page, from);
    }
    const said = await page.title();
    come();
    const after = await titleIs(page, HEADS[back ? from : to].title);
    R.ok(before && after, `late: ${what}. The tab says the heading of the page that stands, and then its title`, `"${said}", then "${await page.title()}"`);
    await ctx.close();
  }
  {
    const { ctx, page, hold, come } = await opened();
    await go(page, AT.ABOUT_SITE);
    const there = await titleIs(page, HEADS[AT.ABOUT_SITE].title);
    await hold(/\/assets\/[^/]*\.js$/);
    await go(page, AT.OPERATE_MINE);
    const gone = await came(page, () => !document.getElementById('page-title')?.getClientRects().length), during = await page.title();
    come();
    R.ok(there && gone && during === HEADS[AT.ABOUT_SITE].title && (await titleIs(page, HEADS[AT.OPERATE_MINE].title)), 'late: the page. The tab says the page before until it stands, though the titles are there', `"${during}", then "${await page.title()}"`);
    await ctx.close();
  }
  // A first page that is left while its own scripts are on their way: one that is on the screen, from its file, and one that
  // is still loading, because the simulator has not come. Where the page's own script is not there either, the site is not
  // alive, and the browser follows the link.
  const scriptsOf = async (at) => {
    const { ctx, page } = await empty(), asked = [];
    page.on('request', (r) => { if (/\/assets\/(?!heads-)[^/]*\.js$/.test(r.url())) asked.push(new URL(r.url()).pathname); });
    await page.goto(BASE + at, { waitUntil: 'networkidle' });
    await ctx.close();
    return asked;
  };
  const next = await scriptsOf(AT.OPERATE_MINE);
  for (const [first, late, alive] of [[AT.ABOUT_TERMS, /./, true], [`${AT.LEARN_SIM}?p=carrot`, /\/form-/, true], [`${AT.LEARN_SIM}?p=carrot`, /./, false]]) {
    const own = (await scriptsOf(first)).filter((f) => !next.includes(f) && late.test(f));
    const { ctx, page, hold, come } = await empty(), thrown = [];
    page.on('pageerror', (e) => thrown.push(String(e)));
    await hold((url) => own.includes(url.pathname));
    await page.goto(BASE + first, { waitUntil: 'commit' });
    // The link counts as soon as the site takes it. Until then nothing happens.
    if (!alive) { await came(page, () => document.documentElement.dataset.boot === 'ok'); await go(page, AT.OPERATE_MINE); }
    const taken = !alive || await came(page, (to) => {
      const a = Object.assign(document.createElement('a'), { href: to });
      let took = false;
      window.addEventListener('click', (e) => { took = e.defaultPrevented; e.preventDefault(); }, { once: true });
      document.body?.append(a);
      a.click();
      a.remove();
      return took;
    }, AT.OPERATE_MINE);
    const right = await titleIs(page, HEADS[AT.OPERATE_MINE].title), wrong = [...strange(await tagsOf(page), AT.OPERATE_MINE), ...thrown];
    R.ok(own.length && taken && right && !wrong.length, `${first}, left before ${alive ? late.test('/') ? 'it is alive' : 'its simulator has come' : 'the site is alive'}: the tab and the head name the page that stands`, `${own.length} scripts held, "${await page.title()}" ${wrong.join(', ')}`);
    come();
    await ctx.close();
  }
  {
    const { ctx, page, come } = await opened(TITLES, AT.OPERATE_PEERS);
    await page.evaluate(watch);
    // by its address, because each page has its own way to open one
    await go(page, `${AT.OPERATE_PEERS}?p=superbrain`);
    const open = await came(page, () => new URLSearchParams(location.search).has('p'));
    const titles = page.waitForResponse(TITLES, { timeout: 8_000 }).then((r) => r.finished(), () => 'never');
    come();
    const said = [open, await titles, ...new Set((await page.evaluate(() => window.__seen)).map((s) => s.title)), await page.title()];
    R.ok(said.join() === [true, null, HEADS[AT.OPERATE_PEERS].title, HEADS[AT.OPERATE_PEERS].title].join(), 'a brief that opens on the page is no move: the tab keeps its title, before the titles are there and after', said.join(' · '));
    await ctx.close();
  }
  {
    const { ctx, page } = await opened();
    const errors = [], said = [];
    let lost = true, tries = 0;
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(TITLES, (r) => { tries++; return lost ? r.abort() : r.continue(); });
    const move = async (to, state) => { const before = tries; await go(page, to); said.push((await state(to)) && tries > before); };
    // The address follows when a request for the titles has ended, so none is on its way when the next move begins.
    const ended = (to) => came(page, (u) => document.querySelector('link[rel="canonical"]')?.href === u, absoluteUrl(to));
    for (const to of [AT.OPERATE_MINE, AT.ABOUT_SITE]) await move(to, async () => (await saysHeading(page, to)) && ended(to));
    lost = false;
    await move(AT.ABOUT_SOURCES, (to) => titleIs(page, HEADS[to].title));
    R.ok(said.every(Boolean) && !errors.length, 'titles that do not come: the tab says the heading of each page, each move asks again, and nothing throws', `${said.join(' ')}, ${tries} tries ${errors.join(' ')}`);
    await ctx.close();
  }
}

R.group('§10 · an address with a p');
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const own = all.map(([at]) => at).filter((at) => at.includes('?p=') && !unbuilt.includes(at));
  /** The heading of the page at `at`, without the id, which a page that does not know it may say. */
  const headingAt = async (page, at) => ((await came(page, stands)) ? page.evaluate((id) => document.getElementById('page-title').textContent.replaceAll(id, ''), at.split('?p=')[1]) : '');
  const nowhere = {};
  none(await each(ctx, [...new Set([...own.map((at) => at.split('?')[0]), AT.OPERATE_PEERS])], async (page, path, wrong) => {
    const at = `${path}?p=nosuch`, of = wordsOf(path);
    const titles = page.waitForResponse(/\/heads\/titles\.json$/, { timeout: 8_000 }).then((r) => r.finished());
    await page.goto(BASE + at, { waitUntil: 'domcontentloaded' });
    await titles;
    nowhere[path] = await headingAt(page, at);
    if (!(await titleIs(page, HEADS[of].title))) wrong.push(`${at}: ${await page.title()}`);
    wrong.push(...strange(await tagsOf(page), of).map((d) => `${at} has ${d}`));
  }), 'a p that has no words says the page above it');
  const wrong = await each(ctx, own, async (page, at, wrong) => {
    await page.goto(BASE + at, { waitUntil: 'domcontentloaded' });
    await urlIs(page, at);
    const heading = await headingAt(page, at);
    if (!heading || heading === nowhere[at.split('?')[0]] || (await page.locator('[data-route-404]').count())) wrong.push(`${at} leads to no page`);
    wrong.push(...differs(await tagsOf(page), headOf(at)).map((d) => `${at} ${d}`));
  });
  if (own.length < 20) wrong.push(`only ${own.length} addresses with a p`);
  none(wrong, `each of ${own.length} leads to a page, and has its title and all of its tags after the first load`);
  await ctx.close();
}

R.group('§11 · the mempool page');
{
  const ID = '0123456789abcdef'.repeat(4), HEIGHT = 3_000_000, hex = (d) => d.repeat(64);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const asked = asksFor(page);
  await page.route(`**/api/xmr/block/${HEIGHT}`, (r) => r.fulfill({ json: { height: HEIGHT, hash: hex('3'), tx_count: 1, block_weight: 9_000, timestamp: 1_796_000_000, reward: 600_000_000_000, difficulty: 412_000_000_000, miner_tx_hash: hex('4'), tx_hashes: [hex('5')] } }));
  const trace = (said, what) => said.filter(([, words]) => String(words).includes(what));
  const looks = async (what) => { const said = await tagsOf(page); return [...trace(said, what), ...strange(said, AT.LIVE_MEMPOOL)].map((x) => `${what.slice(0, 10)}: ${x}`); };
  await page.goto(`${BASE}${AT.LIVE_MEMPOOL}/tx/${ID}`, { waitUntil: 'networkidle' });
  await page.waitForFunction(stands);
  const wrong = [...(await looks(ID))];
  const block = async () => {
    // with the keys, because what is open may lie over the box
    await page.locator('main form.mm-find input').fill(String(HEIGHT));
    await page.locator('main form.mm-find input').press('Enter');
    await page.locator('main [data-mm-find-open]').press('Enter');
    if (!(await came(page, (h) => new URLSearchParams(location.search).get('block') === h && document.querySelector('main [data-mm-insp="block"]')?.getClientRects().length, String(HEIGHT)))) wrong.push('the block was not opened');
  };
  await block();
  wrong.push(...(await looks(String(HEIGHT))));
  // the page opens it past the router, which hears of it when it is closed
  await page.keyboard.press('Escape');
  if (!(await came(page, () => !location.search && !document.querySelector('main [data-mm-insp="block"]')?.getClientRects().length))) wrong.push('the block was not closed');
  wrong.push(...(await looks(ID)));
  R.ok(!asked.length, 'opening and closing one is no move, so nothing asks for the titles', asked.join(' '));
  // and once more after a move, when the script is there
  await go(page, AT.ABOUT_TERMS);
  await titleIs(page, HEADS[AT.ABOUT_TERMS].title);
  await go(page, `${AT.LIVE_MEMPOOL}/tx/${ID}`);
  if (!(await titleIs(page, HEADS[AT.LIVE_MEMPOOL].title))) wrong.push(`the title after a move: ${await page.title()}`);
  wrong.push(...(await looks(ID)));
  await block();
  wrong.push(...(await looks(String(HEIGHT))));
  none(wrong, 'a payment and a block that are opened there show in no title and in no tag');
  await ctx.close();
}

await browser.close();
process.exit(R.finish());
