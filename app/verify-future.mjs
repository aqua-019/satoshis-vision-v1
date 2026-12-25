// verify-future.mjs — the gate of the Updates page (/future).
//
// The page tells the facts of a file that a daily check rewrites (src/updates/facts.ts). Its static HTML is made of the state
// that lies in the repo, the snapshot, and once it stands it takes a newer one from /api/feeds?src=upgrade. So the gate reads
// that file too, and compares: all of it has to be on the page, word for word, and with a newer state all of it is replaced.
//
//   §1  the static page, without a script          §10 the moving model
//   §2  what only this page loads                  §11 the dates, the poll and the guesses
//   §3  a newer answer                             §12 the drawings of the cards
//   §4  any other answer                           §13 from a number to its source and back
//   §5  when it asks                               §14 words that may not come back
//   §6  the late mark                              §15 MoneroSpace: named and linked, no lineage claimed
//   §7  what the facts say does no harm            §16 type, width, and whom the page asks
//   §8  how still the page stands                  §17 what stands under the facts
//   §9  the strip and the stages                   §18 no month for the fork, on any page
//
// §15 walks the whole repo, `.md` and `.html` included. Its number is cited elsewhere, so it stays.
//
// Every answer comes from here, so the gate needs no network. NO waiting for the network to fall quiet anywhere in this file:
// the site polls, so that is no state of the page. Each wait is for the thing that is checked next.
//
// Run against serve-dist, NOT `vite preview`. Preview is an SPA server that falls back to dist/index.html for every path, so a
// broken prerender would pass unnoticed; serve-dist mirrors Vercel's real-file → directory-index → SPA-shell order.
//   npm run build && (node scripts/serve-dist.mjs &) && npm run wait-preview && node verify-future.mjs
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, coldBootOff, launchChromium, makeReporter, mockStatus } from './verify-lib.mjs';

const APP = dirname(fileURLToPath(import.meta.url));
const R = makeReporter('verify-future');

/* ── the facts ─────────────────────────────────────────────────────────────────────────────────────────────────────────── */

const SNAPSHOT = JSON.parse(readFileSync(join(APP, 'src/updates/snapshot/updates.json'), 'utf8'));
const HOUR = 3_600_000;
const CHECKED = Date.parse(SNAPSHOT.checkedAt);
const AT = CHECKED + HOUR;
const iso = (ms) => new Date(ms).toISOString().replace('.000Z', 'Z');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const changed = (change) => { const f = structuredClone(SNAPSHOT); change(f); return f; };
const live = (facts) => ({ source: 'upgrade', status: 'live', facts, file: null, github: null, news: null });

/** A newer state in which every text is another one. What the page shows of it can only come from it. */
const NEWER = changed((f) => {
  const other = (v, key, of) => {
    if (Array.isArray(v)) return v.map((x) => other(x, key, of));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, other(x, k, of)]));
    const keep = typeof v !== 'string' || /^(id|on|at|kind|tone|to|href|links|checkedAt)$/.test(key) || (of === 'decisions' && key === 'state');
    return keep ? v : `New ${v}`;
  };
  for (const key of Object.keys(f)) f[key] = other(f[key], key, key);
  f.checkedAt = iso(CHECKED + 5 * HOUR);
});

const TONES = ['done', 'lean', 'open'];
const by = (f, tone) => f.decisions.filter((d) => d.state === tone);
/** The strengths the page shows. */
const BARS = ['known', 'rumoured'];

/** What the page has to say of a state of the facts, in the shape `said` reads it in. */
const told = (f) => ({
  top: { headline: f.head.title.join(''), label: f.fork.label, text: f.fork.text, at: [f.fork.href], brief: f.brief.map((b) => `${b.title} ${b.text}`) },
  stages: f.stages.map((s) => ({ name: s.name, state: s.state, tone: s.tone, text: s.text, at: s.links })),
  points: f.fork.points.map((p) => ({ text: p.text, at: p.links })),
  targets: f.targets.map((t) => ({ label: t.label, text: t.text, kind: t.kind, href: t.links[0], at: t.links })),
  poll: { columns: f.poll.columns, rows: f.poll.rows.map((r) => `${r.id} ${r.text}`), text: f.story.find((s) => s.on === f.poll.on).text },
  guesses: f.activation.map((g) => ({ who: g.who, text: g.text })),
  story: f.story.map((s) => ({ label: s.label, title: s.title, text: s.text, href: s.links[0], at: s.links })),
  decisions: TONES.map((tone) => by(f, tone).map((d) => ({ title: d.title, text: d.text, by: d.by, href: d.links[0], at: d.links }))),
  changes: f.changes.map((c) => ({ name: c.name, href: c.href, state: c.state, tone: c.tone, text: c.text,
    points: c.points.map((p) => ({ text: p.text, at: p.links })), who: c.who.join(', '), at: [c.href] })),
  strength: f.strength.filter((s) => BARS.includes(s.id)).map((s) => ({ name: s.name, at: s.links })),
  /** The addresses of all of that, each once, in the order the page comes to them. */
  sources: [...new Set([f.fork.href, ...f.strength.filter((s) => BARS.includes(s.id)).flatMap((s) => s.links), ...f.stages.flatMap((s) => s.links),
    ...f.fork.points.flatMap((p) => p.links), ...f.targets.flatMap((t) => t.links), f.poll.href, ...f.story.flatMap((s) => s.links),
    ...TONES.flatMap((tone) => by(f, tone).flatMap((d) => d.links)), ...f.changes.flatMap((c) => [...c.points.flatMap((p) => p.links), c.href])])],
});

/** What the page says of the facts. Without the numbers of the sources, whose addresses are `at`, and what is only read out. */
const said = (page) => page.evaluate(() => {
  const text = (el) => { const c = el.cloneNode(true); c.querySelectorAll('.u-chip, .u-sr, summary').forEach((x) => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
  const all = (sel, read, root = document) => [...root.querySelectorAll(sel)].map(read);
  const at = (el) => all('.u-chip', (a) => document.querySelector(a.getAttribute('href'))?.querySelector('span a')?.getAttribute('href') ?? `${a.textContent} leads nowhere`, el);
  const one = (sel, root = document) => root.querySelector(sel);
  const href = (sel, root) => one(sel, root).getAttribute('href');
  return {
    top: { headline: one('#page-title').textContent, label: text(one('.u-verdict > b')), text: text(one('.u-verdict > span:last-child')), at: at(one('.u-verdict')), brief: all('.u-brief li', text) },
    stages: all('.u-stages li', (li) => ({ name: text(one('.u-mono', li)), state: text(one('a:not(.u-chip), b', li)), tone: li.dataset.tone, text: text(one('p', li)), at: at(li) })),
    points: all('.u-points li', (li) => ({ text: text(li), at: at(li) })),
    targets: all('.u-targets li', (li) => ({ label: text(one('a', li)).replace(/ ↗$/, ''), text: text(one(':scope > span:not(.u-sr)', li)).replace(/^· /, ''), kind: li.dataset.kind, href: href('a', li), at: at(li) })),
    poll: { columns: all('.u-votes li', text), rows: all('.u-poll li p', text), text: text(one('.u-two .u-card > p')).replace(/ Meeting log ↗$/, '') },
    guesses: all('.u-guesses li', (li) => ({ who: text(one('b', li)), text: text(one(':scope > span', li)) })),
    story: all('.u-story li', (li) => ({ label: text(one('.u-mono', li)), title: text(one('b', li)), text: text(one('p', li)), href: href('b a', li), at: at(li) })),
    decisions: all('.u-board > div', (col) => all('li', (li) => ({ title: text(one('b', li)), text: text(one('p', li)), by: text(one('small', li)), href: href('b a', li), at: at(li) }), col)),
    changes: all('.u-changes > li', (li) => ({ name: text(one('h3', li)), href: href('h3 a', li), state: text(one('.u-state', li)), tone: one('.u-state', li).dataset.tone, text: text(one('.u-lead p', li)),
      points: all('ul li', (p) => ({ text: text(p), at: at(p) }), li), who: text(one('small', li)), at: at(one('small', li)) })),
    strength: all('.u-gauge dl > div:has(.u-chip) dt', (dt) => ({ name: text(dt), at: at(dt) })),
    sources: all('.u-sources li', (li) => href('span a', li)),
  };
});
/** The parts in which what is said is not what is told. */
const differs = (a, b) => Object.keys(b).filter((key) => !same(a[key], b[key]));

/* ── the pages ─────────────────────────────────────────────────────────────────────────────────────────────────────────── */

const { browser } = await launchChromium();
const json = (body, status = 200) => (r) => r.fulfill({ status, contentType: 'application/json', body: typeof body === 'string' ? body : JSON.stringify(body) });
/** What the site's server says as long as it does not know the question. */
const none = json({ error: 'unknown src' }, 400);

/** A few pages are open at a time. */
let free = 8;
const waiting = [];

/**
 * Opens a page of the site and closes it again. `answer` answers what the page asks for the facts, and `seen` has each such
 * question, how many of them are over, each error and every address asked. With `time` the page has that time and a clock that only moves when it is
 * told to; with `date` it has that date and a clock that goes on by itself.
 */
async function visit({ answer = none, path = '/future', width = 1440, script = true, time, date, before }, use) {
  if (free > 0) free--;
  else await new Promise((go) => waiting.push(go));
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, javaScriptEnabled: script });
  try {
    const seen = { asked: [], done: 0, errors: [], addresses: [] };
    await ctx.route('**/api/**', json({ error: 'off' }, 503));
    await mockStatus(ctx);
    await coldBootOff(ctx);
    await ctx.route('**/api/feeds?src=upgrade', async (r) => { seen.asked.push(r.request().url()); await answer(r, seen.asked.length); });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => seen.errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) seen.errors.push(m.text()); });
    page.on('request', (r) => seen.addresses.push(r.url()));
    for (const end of ['requestfinished', 'requestfailed']) page.on(end, (r) => { if (r.url().includes('src=upgrade')) seen.done++; });
    if (time !== undefined) { await page.clock.install({ time: time - 1000 }); await page.clock.pauseAt(time); } // it goes on by itself until it is paused
    if (date !== undefined) await page.addInitScript((to) => {
      const Real = Date, off = to - Real.now();
      window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } };
    }, date);
    await before?.(page);
    await page.goto(BASE + path, { waitUntil: script ? 'domcontentloaded' : 'load' }); // without a script nothing else waits for the sheets
    // The model writes its hop when the script has taken the page over, and no static page can say it.
    if (script) await page.waitForFunction((own) => window.__XMR_BOOT__?.mode && (!own || (document.querySelector('.u-asof span') && / hop /.test(document.querySelector('.u-hud').textContent))), path === '/future', { polling: 50 });
    return await use(page, seen);
  } finally {
    await ctx.close();
    const next = waiting.shift();
    if (next) next();
    else free++;
  }
}
const until = (page, test, arg) => page.waitForFunction(test, arg, { timeout: 8000, polling: 50 }).catch(() => {});
const newer = (page) => until(page, () => document.querySelector('#page-title').textContent.startsWith('New '));
/** Lets a page with a clock of its own finish what it has begun. */
const settle = async (page) => { await page.clock.runFor(50); await page.evaluate(() => fetch('/favicon.svg').catch(() => {})); };
/** Puts the page's tab behind another, or in front again. */
const see = (page, state) => page.evaluate((s) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => s }); document.dispatchEvent(new Event('visibilitychange')); }, state);
/** Once the browser has told whoever watches it whether the model is on the screen, which it does with a frame of its own. */
const watched = (page) => page.evaluate(() => new Promise((go) => { const io = new IntersectionObserver(() => { io.disconnect(); go(); }); io.observe(document.querySelector('.u-canvas')); }));
/** Clicks something once it lies still in the middle of the window. Without a script Playwright's own click can hang on what still moves: from its third try on it waits by a timer of the page. */
const press = async (el) => {
  let was;
  for (let i = 0; i < 100; i++) {
    const y = await el.evaluate((e, first) => { if (first) e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) ? r.top : null; }, !i);
    if (y !== null && y === was) break;
    was = y;
    await new Promise((go) => setTimeout(go, 30));
  }
  await el.click({ timeout: 5000 });
};
const count = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((el) => el.checkVisibility()).length, sel);

/** The parts run side by side and are told in their order. One that breaks off says so, and the others go on. */
const parts = [];
const part = (title, run) => {
  const lines = [];
  const ok = (cond, label) => lines.push([!!cond, label]);
  parts.push({ title, lines, done: run(ok).catch((e) => ok(false, `it broke off: ${String(e.message ?? e).split('\n')[0]}`)) });
};

const files = (dir, ends) => readdirSync(dir).flatMap((name) => {
  if (['node_modules', '.git', 'dist', 'dist-ssr', '.vercel'].includes(name)) return [];
  const path = join(dir, name);
  return statSync(path).isDirectory() ? files(path, ends) : ends.some((e) => path.endsWith(e)) ? [path] : [];
});
const read = (path) => readFileSync(path, 'utf8');
const SRC = files(join(APP, 'src'), ['.ts', '.tsx', '.css']).map((path) => ({ path: relative(APP, path), text: read(path) }));
const DIST = readdirSync(join(APP, 'dist'), { recursive: true }).map((f) => f.split('\\').join('/'));

/* ── the page ──────────────────────────────────────────────────────────────────────────────────────────────────────────── */

const want = told(SNAPSHOT);
const points = SNAPSHOT.changes.reduce((n, c) => n + c.points.length, 0);

for (const width of [390, 1440]) part(`§1 · the static page at ${width} px, without a script`, (ok) => visit({ script: false, width }, async (page) => {
  const got = await said(page);
  ok(same(got.top, want.top), `headline, "${got.top.label}" with its line, and ${got.top.brief.length} captions`);
  const check = await page.evaluate(() => [...document.querySelectorAll('.u-asof, .u-fresh')].map((el) => el.textContent).sort().join(' | '));
  ok(check === 'Checked 25 Dec | Last check 25 Dec 2026, 14:20 UTC' && !(await count(page, '.upd [data-late]')), `when the facts were checked, and not how long ago or that this is late (${check})`);
  ok(same(got.stages, want.stages), `${want.stages.length} stages`);
  ok(same(got.points, want.points) && same(got.targets, want.targets), `${want.points.length} points about the fork and ${want.targets.length} targets`);
  ok(same(got.poll, want.poll) && same(got.guesses, want.guesses), `the poll with what the story says of it, and ${want.guesses.length} guesses in the words they were made in`);
  ok(same(got.story, want.story), `${want.story.length} steps`);
  ok(same(got.decisions, want.decisions), `${SNAPSHOT.decisions.length} decisions, each in its column`);
  ok(same(got.changes, want.changes), `${want.changes.length} cards with their ${points} facts`);
  ok(same(got.strength, want.strength), 'the strengths that are known and rumoured');
  ok(same(got.sources, want.sources), `${want.sources.length} sources in the order of the page, and each number leads to one of what it stands at`);

  const folds = await page.evaluate(() => ({
    columns: [...document.querySelectorAll('.u-board > div')].map((c) => ({ n: +c.querySelector('h3 span').textContent, shown: c.querySelectorAll(':scope > ul > li').length, all: c.querySelectorAll('li').length, fold: c.querySelector('summary span')?.textContent ?? '' })),
    cards: [...document.querySelectorAll('.u-changes > li')].map((c) => ({ shown: c.querySelectorAll(':scope > ul > li').length, all: c.querySelectorAll('ul li').length, fold: c.querySelector('summary span')?.textContent ?? '' })),
    bars: [...document.querySelectorAll('.u-changes summary')].map((s) => { const r = s.getBoundingClientRect(), f = getComputedStyle(s); return [r.height, r.width - s.closest('.u-card').getBoundingClientRect().width, parseFloat(f.fontSize), /mono/i.test(f.fontFamily)].join(); }),
  }));
  ok(folds.columns.every((c) => c.shown === 4 && c.n === c.all && c.fold === `Show all ${c.n}`), `each column shows four and folds the rest (${folds.columns.map((c) => `${c.shown} of ${c.n}`)})`);
  ok(folds.cards.every((c) => c.shown === Math.min(3, c.all) && c.fold === (c.all > 3 ? `Show all ${c.all}` : '')), `each card shows up to three and folds the rest (${folds.cards.map((c) => c.fold.slice(9) || '–').join(' ')})`);
  ok(same([...new Set(folds.bars)], ['44,0,12,true']), `the bar of such a fold is 44 px high, 12 px mono and as wide as the card (${[...new Set(folds.bars)].join(' | ')})`);
  const LISTS = '.u-board li, .u-changes ul li, .u-what li', shut = await count(page, LISTS);
  for (const s of await page.locator('.u-page summary').all()) await press(s);
  const all = await page.locator(LISTS).count(), open = await count(page, LISTS);
  ok(shut < open && open === all && !(await page.locator('.u-page details:not([open])').count()), `every fold opens (${shut} → ${open} of ${all})`);
}));

part('§2 · what only this page loads', async (ok) => {
  const own = (ends) => DIST.filter((f) => /^assets\/(FuturePage|updates-facts)-/.test(f) && f.endsWith(ends));
  const [sheet] = own('.css'), scripts = own('.js');
  ok(own('.css').length === 1 && scripts.length === 2, `one stylesheet, one script and the snapshot (${[sheet, ...scripts].join(', ')})`);
  const html = DIST.filter((f) => f.endsWith('.html')).map((f) => ({ f, text: read(join(APP, 'dist', f)) }));
  const linked = html.filter(({ text }) => text.includes(sheet)).map(({ f }) => f), named = html.filter(({ text }) => scripts.some((s) => text.includes(s))).map(({ f }) => f);
  const head = html.find(({ f }) => f === 'future/index.html').text.split('</head>')[0];
  ok(same(linked, ['future/index.html']) && head.split(`<link rel="stylesheet"`).filter((l) => l.includes(sheet)).length === 1, `of ${html.length} static files only its own links the sheet, once and in its head (${linked})`);
  ok(named.every((f) => f === 'future/index.html'), `and no other names its script or the snapshot (${named})`);
  await visit({}, async (page) => {
    const rules = await page.evaluate((name) => {
      const loose = [], frames = [];
      let n = 0;
      const apart = (s) => { const out = ['']; let deep = 0; for (const c of s) { if (c === '(') deep++; if (c === ')') deep--; if (c === ',' && !deep) out.push(''); else out[out.length - 1] += c; } return out.map((x) => x.trim()); };
      const walk = (list) => { for (const r of list) { if (r instanceof CSSKeyframesRule) frames.push(r.name); else if (r.selectorText) apart(r.selectorText).forEach((s) => { n++; if (!/^\.upd(?![\w-])/.test(s)) loose.push(s); }); else if (r.cssRules) walk(r.cssRules); } };
      for (const s of document.styleSheets) if (s.href?.includes(name)) walk(s.cssRules);
      return { n, loose, frames: frames.filter((f) => !f.startsWith('u-')) };
    }, sheet);
    ok(rules.n > 200 && !rules.loose.length && !rules.frames.length, `each of the sheet's ${rules.n} selectors begins with the page's root (${[...rules.loose, ...rules.frames].slice(0, 3)})`);
  });
  for (const path of ['/', '/future/protocol?p=fcmp', '/operate/superstress']) await visit({ path }, async (page, seen) => {
    await page.waitForLoadState('load');
    const got = seen.addresses.filter((a) => [sheet, ...scripts].some((f) => a.includes(f)) || a.includes('src=upgrade'));
    ok(seen.addresses.length > 5 && !got.length, `${path} loads none of it and does not ask for the facts (${got})`);
  });
});

part('§3 · a newer answer takes the place of all of it at once', (ok) => {
  let release;
  const held = new Promise((go) => { release = go; });
  return visit({ answer: async (r) => { await held; await json(live(NEWER))(r); }, time: CHECKED + 6 * HOUR }, async (page, seen) => {
    await page.locator('.u-board [data-tone="open"] summary').click();
    await page.locator('.u-changes > li:nth-child(5) summary').click();
    await page.evaluate(() => {
      const places = ['#page-title', '.u-verdict > b', '.u-stages li', '.u-targets li', '.u-story li', '.u-board [data-tone="open"] li', '.u-changes h3', '.u-changes ul li'];
      window.__mixed = [];
      new MutationObserver(() => {
        const now = [...places.map((s) => document.querySelector(s).textContent.includes('New ')), document.querySelector('.u-asof b').textContent.includes('19:20')];
        if (new Set(now).size > 1) window.__mixed.push(now.join());
      }).observe(document.querySelector('.upd'), { subtree: true, childList: true, characterData: true });
    });
    release();
    await newer(page);
    const got = await said(page), check = await page.locator('.u-asof b').textContent();
    ok(!differs(got, told(NEWER)).length, `every text of the page is the newer one (not: ${differs(got, told(NEWER)).join(', ') || 'none'})`);
    ok(check === '25 Dec 2026, 19:20 UTC', `and so is the time of the check (${check})`);
    ok(!(await page.evaluate(() => window.__mixed.length)), 'never two versions at once');
    const opened = await page.evaluate(() => [...document.querySelectorAll('.u-page details[open]')].map((d) => d.closest('[data-tone]')?.dataset.tone ?? d.closest('.u-card').querySelector('h3').textContent));
    ok(same(opened, ['open', NEWER.changes[4].name]), `the folds the reader opened stay open, and no other opens (${opened.join(', ')})`);
    ok(!seen.errors.length, `no error (${seen.errors})`);
  });
});

part('§4 · any other answer changes nothing and shows no error', (ok) => {
  const broken = (change) => json(live(changed((f) => { Object.assign(f, structuredClone(NEWER)); change(f); })));
  const answers = Object.entries({
    'an older check': broken((f) => { f.checkedAt = iso(CHECKED - HOUR); }),
    'the same check': broken((f) => { f.checkedAt = SNAPSHOT.checkedAt; }),
    unavailable: json({ ...live(NEWER), status: 'unavailable' }),
    'unavailable, without facts': json({ ...live(null), status: 'unavailable' }),
    'a 400': none,
    'a 500': json({ error: 'upstream' }, 500),
    'broken JSON': json('{"status":"live","facts":{"checkedAt":'),
    'a page instead of JSON': (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>x</title>' }),
    'no connection': (r) => r.abort(),
    'no answer at all': () => new Promise(() => {}),
    'facts without decisions': broken((f) => { delete f.decisions; }),
    'facts with an unknown tone': broken((f) => { f.stages[0].tone = 'constructor'; }),
    'facts with a number as text': broken((f) => { f.fork.text = 5; }),
    'facts with a check at no time': broken((f) => { f.checkedAt = 'soon'; }),
  });
  // One after another on one page, which asks again 15 minutes after each. The last answer is one that it has to take.
  return visit({ answer: (r, n) => (answers[n - 1]?.[1] ?? json(live(NEWER)))(r), time: CHECKED + 6 * HOUR }, async (page, seen) => {
    for (const [i, [name]] of answers.entries()) {
      if (name === 'no answer at all') await page.clock.fastForward(5 * 60_000);
      for (let k = 0; k < 100 && seen.done <= i; k++) await new Promise((go) => setTimeout(go, 50));
      await settle(page);
      const words = await page.locator('.u-page').innerText(), check = await page.locator('.u-asof b').textContent(), not = differs(await said(page), want);
      ok(seen.asked.length === i + 1 && seen.done === i + 1 && !not.length && check === '25 Dec 2026, 14:20 UTC' && !seen.errors.length && !/error|unavailable|failed/i.test(words), `${name}${not.length ? ` (changed: ${not})` : ''}`);
      await page.clock.fastForward(16 * 60_000);
    }
    await newer(page);
    ok(!differs(await said(page), told(NEWER)).length, 'and after all of them it still takes a newer one');
  });
});

part('§5 · it asks once, and again every 15 minutes while its tab is in front', (ok) =>
  visit({ answer: (r, n) => (n < 3 ? new Promise(() => {}) : json(live(NEWER))(r)), time: CHECKED + 6 * HOUR }, async (page, seen) => {
    const asked = async () => { await settle(page); return seen.asked.length; };
    ok((await asked()) === 1, `once when it stands (${seen.asked.length})`);
    await page.clock.fastForward(15 * 60_000 - 2000);
    ok((await asked()) === 1, `not again before the 15 minutes are over, though the first question had no answer (${seen.asked.length})`);
    await page.clock.fastForward(4000);
    ok((await asked()) === 2, `again after them (${seen.asked.length})`);
    await page.clock.fastForward(30_000);
    await see(page, 'hidden');
    await page.clock.fastForward(60 * 60_000);
    ok((await asked()) === 2, `not from a tab behind another (${seen.asked.length})`);
    await see(page, 'visible');
    await page.clock.runFor(100);
    await newer(page);
    ok(seen.asked.length === 3 && !differs(await said(page), told(NEWER)).length, `at once when the tab comes back, and it takes what it gets then (${seen.asked.length})`);
  }));

part('§6 · the late mark', (ok) => visit({ time: CHECKED + 36 * HOUR - 60_000 }, async (page) => {
  const marks = () => page.evaluate(() => [document.querySelector('.u-asof').textContent, document.querySelector('.u-fresh').textContent]);
  const early = await marks();
  ok(!/late/i.test(early.join()), `a minute before 36 hours it is not there (${early.join(' | ')})`);
  await page.clock.fastForward(100_000);
  await until(page, () => /late/.test(document.querySelector('.u-asof').textContent));
  const late = await marks();
  ok(late[0].endsWith('36 h ago · the daily check is late') && late[1] === 'Check late · 36 h ago', `just after them it is (${late.join(' | ')})`);
}));

part('§7 · what the facts say does no harm', (ok) => {
  const HIT = 'javascript:window.__hit=1', IMG = '<img src=x onerror="window.__hit = 1">';
  const nasty = changed((f) => {
    f.checkedAt = NEWER.checkedAt;
    f.head.title = ['New <b id="nasty">bold</b> headline'];
    Object.assign(f.stages[0], { text: IMG, to: 'constructor' });
    f.stages[1].links = [HIT, 'http://example.org/', 'https://example.org/fine', 'constructor'];
    f.strength[0].id = 'constructor';
    f.strength[1].id = '__proto__';
    f.fork.href = HIT;
    Object.assign(f.changes[0], { id: 'constructor', name: 'A <i>name</i>', href: HIT, who: ['<b>who</b>'] });
    Object.assign(f.changes[1], { id: '__proto__', href: 'http://example.org/' });
    f.changes[2].points[0] = { text: IMG, links: [HIT, 'https://example.org/fine'] };
    f.changes[3].points = f.changes[3].points.slice(0, 2);
  });
  return visit({ answer: json(live(nasty)), time: CHECKED + 6 * HOUR }, async (page, seen) => {
    await newer(page);
    const got = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.u-changes > li')], flat = (el) => el.textContent.replace(/\s+/g, ' ');
      return {
        texts: [flat(document.querySelector('#page-title')), flat(cards[0].querySelector('h3')), flat(cards[2].querySelector('ul li'))],
        made: document.querySelectorAll('#nasty, .u-page img, .u-changes i, .u-changes small b').length, hit: window.__hit,
        bad: [...document.querySelectorAll('.u-page a')].map((a) => a.getAttribute('href')).filter((h) => !/^(#|https:\/\/|\/)/.test(h)),
        chips: [document.querySelector('.u-stages li:nth-child(2)'), ...cards.slice(0, 2).map((c) => c.querySelector('small'))].map((el) => el.querySelectorAll('.u-chip').length),
        names: cards.slice(0, 2).map((c) => c.querySelectorAll('h3 a').length), drawn: cards.slice(0, 2).map((c) => c.querySelector('svg').childElementCount), folds: cards[3].querySelectorAll('details').length,
      };
    });
    ok(got.texts[0] === 'New <b id="nasty">bold</b> headline' && got.texts[1] === 'A <i>name</i>' && /^<img src=x onerror="window.__hit = 1"> \d+$/.test(got.texts[2]) && !got.made && got.hit === undefined, `text stays text (${got.texts.join(' · ')})`);
    ok(!got.bad.length && same(got.chips, [1, 0, 0]) && same(got.names, [0, 0]), `what does not begin with https:// is no link and has no number (${got.bad}; ${got.chips})`);
    ok(same(got.drawn, [0, 0]) && !got.folds, 'a card with a name the page does not know has no drawing, and one with few facts no fold');
    ok(!seen.errors.length, `no error (${seen.errors})`);
  });
});

part('§8 · how still the page stands, from the start until 8 s after a newer answer', async (ok) => {
  /** What stands there is another text in every place that the first screen has, and the names are no longer. */
  const answer = async (r) => { await new Promise((go) => setTimeout(go, 700)); await json(live(changed((f) => {
    f.checkedAt = NEWER.checkedAt;
    f.head.title = ['The next upgrade is being ', 'planned anew', ' around larger curves, and it has no date yet.'];
    f.fork.text = 'Another line of about the same length stands here, and it says what holds the date up as of this newer check.';
    f.brief.forEach((b) => { b.title = b.title.split('').reverse().join(''); });
    f.decisions[0].text += ' And more.';
    f.changes[0].points[0].text += ' And more.';
  })))(r); };
  const runs = [768, 1440, 1760].flatMap((width) => [[width, 'with a newer answer', { answer, date: CHECKED + 6 * HOUR }], [width, 'with a check that is late', { date: CHECKED + 100 * HOUR }]]);
  const got = await Promise.all(runs.map(([width, name, how]) => visit({ ...how, width, before: (page) => page.addInitScript(() => {
    window.__moved = [];
    const of = (n) => { const e = n?.nodeType === 1 ? n : n?.parentElement; return e ? `${e.tagName.toLowerCase()}.${(e.className?.baseVal ?? e.className ?? '').toString().split(' ')[0]}` : '?'; };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__moved.push([e.value, e.sources.map((s) => of(s.node)).join('+')]); }).observe({ type: 'layout-shift', buffered: true });
  }) }, async (page) => {
    await until(page, how.answer ? () => document.querySelector('#page-title').textContent.includes('planned anew') : () => /late/.test(document.querySelector('.u-asof').textContent));
    const there = await page.locator('.u-top').textContent();
    await page.waitForTimeout(8000);
    const moved = await page.evaluate(() => window.__moved);
    return [width, name, moved.reduce((n, [v]) => n + v, 0), moved.filter(([v]) => v > 0.002).map(([v, of]) => `${v.toFixed(4)} ${of}`), there.includes(how.answer ? 'planned anew' : 'the daily check is late')];
  })));
  for (const [width, name, sum, of, there] of got) ok(there && sum <= 0.01, `${width} px, ${name}: ${sum.toFixed(4)} of 0.01 ${of.join(' | ')}`);
});

part('§9 · the strip and the stages', (ok) => visit({ time: AT }, async (page) => {
  const got = await page.evaluate(() => {
    const strip = [...document.querySelectorAll('.u-strip nav a')].map((a) => [a.textContent, a.getAttribute('href').slice(1)]);
    const tops = strip.map(([, id]) => document.getElementById(id)?.getBoundingClientRect().top ?? NaN);
    return { strip, sorted: tops.every((y, i) => (i ? y > tops[i - 1] : !Number.isNaN(y))), sections: [...document.querySelectorAll('.u-page section[id]')].map((s) => s.id),
      to: [...document.querySelectorAll('.u-stages li')].map((li) => li.querySelector('a:not(.u-chip)')?.getAttribute('href') ?? null) };
  });
  ok(got.strip.length === 6 && got.sorted, `the strip names sections that are there, in their order (${got.strip.map(([name]) => name).join(', ')})`);
  ok(SNAPSHOT.stages.every((s, i) => got.to[i] === (got.sections.includes(s.to) ? `#${s.to}` : null)), `a stage links to its section where that is there, and only there (${got.to.map((t) => t ?? '–').join(' ')})`);
}));

/** Once a place of the page has come to rest: how far below the strip it stands. */
const rest = async (page, sel) => {
  const at = () => page.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().top - document.querySelector('.u-strip').getBoundingClientRect().bottom), sel);
  let was, same = 0;
  for (let i = 0; i < 80 && same < 5; i++) { const now = await at(); same = now === was ? same + 1 : 0; was = now; await new Promise((go) => setTimeout(go, 50)); }
  return was;
};
// A part that is not near the screen has no layout, so each link starts from a page that was only just opened.
for (const [width, script] of [[390, true], [768, true], [1440, true], [390, false], [1440, false]]) part(`§9 · where the links of the strip lead, at ${width} px${script ? '' : ' without a script'}`, async (ok) => {
  const got = await Promise.all([1, 2, 3, 4, 5, 6].map((n) => visit({ width, script, ...(script && { date: AT }) }, async (page) => {
    await page.waitForLoadState('load');
    const link = page.locator(`.u-strip nav a:nth-child(${n})`), to = await link.getAttribute('href');
    await link.click();
    return [to, await rest(page, to), await page.locator(`${to}:target`).count()];
  })));
  ok(got.every(([, y, target], i) => Math.abs(y - (i ? 16 : 0)) <= 2 && target), `the first to the top of the page, each other to its section, 16 px below the strip (${got.map(([to, y]) => `${to} ${y}`).join(', ')})`);
});

part('§9 · an address that names something around the page, or nothing', async (ok) => {
  const stands = async (page, seen) => {
    await until(page, () => window.__XMR_NAV_DEBUG__?.decision === 'hash' || !document.querySelector('.upd'));
    return [await page.evaluate((title) => document.querySelector('#page-title')?.textContent === title, SNAPSHOT.head.title.join('')), ...seen.errors];
  };
  const got = await Promise.all([visit({ date: AT }, async (page, seen) => {
    await page.locator('.skip-link').focus();
    await page.keyboard.press('Enter');
    return stands(page, seen);
  }), ...['main', 'root', 'nowhere', 'constructor'].map((id) => visit({ path: `/future#${id}`, date: AT }, stands))]);
  ok(got.every((s) => same(s, [true])), `the page stands with no error, after "Skip to content" and at #main, #root, #nowhere and #constructor (${got.map((s) => s.join(' ').slice(0, 60)).join(', ')})`);
});

// The whole list, because a line of it is about as high as the strip and a few steps can miss it by chance. The page's time stands
// still: after a few seconds the site would say that it has no data, and its bar for that keeps the strip clear by itself.
for (const width of [390, 1440]) part(`§9 · what the Tab key reaches among the sources, at ${width} px`, (ok) => visit({ width, time: AT }, async (page) => {
  const links = page.locator('.u-sources a'), all = await links.count();
  const covered = async (from, key) => {
    await links.nth(from).focus();
    for (let i = 1; i < all; i++) {
      await page.keyboard.press(key);
      const free = () => page.evaluate(() => { const el = document.activeElement, r = el.getClientRects()[0]; return !!el.closest('.u-sources') && el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); });
      for (let n = 0; !(await free()); n++) { if (n === 10) return i; await new Promise((go) => setTimeout(go, 30)); }
    }
    return 0;
  };
  const down = await covered(0, 'Tab'), up = await covered(all - 1, 'Shift+Tab');
  ok(all === 2 * want.sources.length && !down && !up, `neither the strip nor the bar at the foot of a phone covers one of the ${all} links on the way down (${down || 'none'}) or up (${up || 'none'})`);
}));

const hop = (page) => page.evaluate(() => document.querySelector('.u-hud span:last-child').textContent);
const stage = (page) => page.evaluate(() => [document.querySelector('.u-field').dataset.stage, [...document.querySelectorAll('.u-brief button')].findIndex((b) => b.getAttribute('aria-pressed') === 'true') + 1].join());
/** What the model says it is at, before and after two seconds of the page's own time. */
const moves = async (page, ms = 2000) => { const was = await hop(page); await page.clock.runFor(ms); return [was, await hop(page)]; };
const pressed = (page, n) => page.locator('.u-brief button').nth(n - 1);

part('§10 · the moving model', (ok) => visit({ time: AT }, async (page, seen) => {
  const button = page.locator('.u-ctl > button');
  await watched(page);
  const free = await moves(page);
  ok(free[0] !== free[1], `it moves by itself (${free.join(' → ')})`);
  await page.clock.runFor(7500);
  ok((await stage(page)) === '2,2', `and goes on to its next stage by itself (${await stage(page)})`);
  await button.click();
  const paused = await moves(page), says = await button.textContent();
  await button.click();
  const again = await moves(page);
  ok(paused[0] === paused[1] && says === 'Play' && again[0] !== again[1], `Pause stops it, and Play lets it go on (${paused[1]}, ${again[1]})`);
  await see(page, 'hidden');
  await page.clock.runFor(50);
  const hidden = await moves(page);
  await see(page, 'visible');
  const back = await moves(page);
  ok(hidden[0] === hidden[1] && back[0] !== back[1], `it stands in a tab behind another, and goes on when that comes back (${hidden[1]}, ${back[1]})`);
  await page.evaluate(() => { document.querySelector('main.main').scrollTop = 1e6; });
  await until(page, () => document.querySelector('.u-canvas').getBoundingClientRect().bottom < 0);
  await watched(page);
  await page.clock.runFor(50);
  const away = await moves(page);
  ok(away[0] === away[1], `and out of view (${away[1]})`);
  ok(!seen.errors.length, `no error (${seen.errors})`);
}));

part('§10 · the model for a reader who asks for less motion, or has no mouse', (ok) => visit({ time: AT, before: (page) => page.emulateMedia({ reducedMotion: 'reduce' }) }, async (page) => {
  await watched(page);
  await page.clock.runFor(50);
  const still = await moves(page, 10_000);
  ok(still[0] === still[1] && / hop /i.test(still[1]) && (await stage(page)) === '1,1', `it is drawn and stands (${still[1]})`);
  const picked = [];
  for (const n of [2, 3, 4, 1]) {
    await pressed(page, n).focus();
    await page.keyboard.press(n % 2 ? 'Enter' : 'Space');
    await page.clock.runFor(100);
    picked.push(await page.evaluate(() => [document.querySelector('.u-field').dataset.stage, document.querySelector('.u-hud span:last-child').textContent.slice(0, 12), document.querySelector('.u-field [role="status"]').textContent.slice(0, 8)].join(' ')));
  }
  ok(same(picked, [2, 3, 4, 1].map((n) => `${n} Stage ${n} of 4 Stage ${n}.`)), `each of its four stages can be picked with the keyboard, and is read out (${picked.join(' | ')})`);
  const labels = await page.evaluate(() => [...document.querySelectorAll('.u-labels span')].filter((l) => getComputedStyle(l).visibility === 'visible').map((l) => { getSelection().selectAllChildren(l); return [l.textContent, getSelection().toString()]; }));
  ok(labels.length >= 2 && labels.every(([a, b]) => a && a === b), `its labels are text that can be selected (${labels.map((l) => l[1]).join(' | ')})`);
  const words = await page.locator('.u-field').innerText();
  ok(/^MODEL\b/m.test(words) && /not a transaction and not live network data/.test(words) && !/audited/i.test(words), 'it says MODEL, that this is no live data, and nothing about an audit');
  const drawn = SRC.filter((f) => f.path.startsWith('src/updates/') && /\b(fill|stroke)Text\b/.test(f.text.replace(/\/\*[\s\S]*?\*\//g, '')));
  ok(!drawn.length, `and no word is drawn on its canvas (${drawn.map((f) => f.path)})`);
}));

part('§10 · the strengths beside it are of the facts', (ok) => {
  const other = changed((f) => { f.checkedAt = iso(CHECKED + HOUR / 2); Object.assign(f.strength[0], { today: 120, next: 180 }); Object.assign(f.strength[1], { today: 60, next: 100 }); });
  return visit({ answer: json(live(other)), time: AT }, async (page) => {
    await until(page, () => /120/.test(document.querySelector('.u-gauge').textContent));
    const at = async (n) => { await pressed(page, n).click(); await page.clock.runFor(1200); return page.evaluate(() => ({ said: (document.querySelector('.u-gauge').innerText + ' ' + document.querySelector('.u-cap').textContent + ' ' + document.querySelector('.u-labels').textContent).replace(/\s+/g, ' '), bars: [...document.querySelectorAll('.u-bar i')].map((i) => i.style.width).join() })); };
    const two = await at(2), three = await at(3);
    ok(/about 120 bits/.test(two.said) && /about 60 bits, under the line/.test(two.said) && two.bars === '60%,30%', `today's (${two.bars})`);
    ok(/about 180 bits/.test(three.said) && /about 100 bits, under the line/.test(three.said) && three.bars === '90%,50%', `and the larger curves' (${three.bars})`);
    ok(!/\b85\b|128 bits|\b191\b/.test(two.said + three.said), "and none of the snapshot's stays");
  });
});

/** The line of the targets as it is drawn: the names of its months, and the place of each mark and of its number. */
const line = (page) => page.evaluate(() => {
  const svg = document.querySelector('.u-line'), mid = (el) => { const b = el.getBBox(); return b.x + b.width / 2; };
  const months = [...svg.querySelectorAll('g:not(.u-today)')], today = svg.querySelector('.u-today');
  return {
    months: months.map((m) => m.querySelector('text').textContent), ticks: months.map((m) => m.querySelector('path').getBBox().x), today: today && { x: mid(today.querySelector('circle')), said: today.textContent },
    marks: [...svg.querySelectorAll('a')].map((a) => { const m = a.querySelector('circle, rect, a > path'), t = a.querySelector('text'), n = t.getBBox(); return { x: mid(m), y: m.getBBox().y, shape: m.tagName, kind: a.dataset.kind, from: n.x, to: n.x + n.width, n: t.textContent }; }),
  };
});
part('§11 · the line of the targets', async (ok) => {
  await visit({ time: AT }, async (page) => {
    const now = await line(page);
    ok(now.months[0] === 'Dec 2026' && now.months.at(-1) === 'Dec' && now.months.length === 13, `from the month of its first target to a month after its last (${now.months.join(' ')})`);
    ok(same(now.marks.map((m) => [m.n, m.kind]), SNAPSHOT.targets.map((t, i) => [`${i + 1}`, t.kind])) && now.marks.every((m) => m.shape === { target: 'circle', outside: 'path', meeting: 'rect', due: 'rect' }[m.kind]), 'a mark for each, in the shape of its kind');
    const i = SNAPSHOT.targets.findIndex((t) => t.at === '2027-03-15'), march = now.months.indexOf('Mar'), at = (now.marks[i].x - now.ticks[march]) / (now.ticks[march + 1] - now.ticks[march]);
    ok(Math.abs(at - 14.5 / 31) < 0.02, `at its place in time (15 March at ${at.toFixed(3)} of its month)`);
    ok(now.today?.said === 'today, 25 Dec' && now.today.x > now.ticks[0] && now.today.x < now.marks[0].x, `and today (${now.today?.said})`);
    const cross = now.marks.filter((m, k) => k && m.from < now.marks[k - 1].to), hidden = now.marks.filter((m, k) => now.marks.some((o, j) => j > k && Math.hypot(o.x - m.x, o.y - m.y) < 4));
    ok(!cross.length && !hidden.length, `no number lies on another, and no mark hides another (${cross.length}, ${hidden.length})`);
  });
  await visit({ time: Date.UTC(2026, 9, 3) }, async (page) => {
    const early = (await line(page)).months;
    ok(early[0] === 'Oct 2026' && early.length === 15, `it begins with today's month when that is the earlier one (${early.slice(0, 4).join(' ')})`);
  });
  const exact = changed((f) => { f.checkedAt = iso(CHECKED + HOUR); Object.assign(f.targets[2], { kind: 'target', approx: false }); });
  await visit({ answer: json(live(exact)), time: Date.UTC(2027, 0, 20) }, async (page) => {
    await until(page, () => document.querySelector('.u-targets li:nth-child(3)').dataset.kind === 'target');
    const notes = await page.evaluate(() => [...document.querySelectorAll('.u-targets li')].map((li) => li.querySelector('small')?.textContent.replace(/^ · /, '') ?? ''));
    ok(notes[0] === 'date passed' && notes[1] === 'date passed' && notes[2] === 'passed', `a day that is over says so, and a target is not called a date (${notes.slice(0, 3).join(', ')})`);
    ok(exact.targets.every((t, i) => !t.approx || notes[i] === ''), 'one that is placed only roughly has no such day');
  });
});
part('§11 · the poll and the guesses', (ok) => visit({ time: AT }, async (page) => {
  const got = await page.evaluate(() => {
    const [box] = document.querySelectorAll('.u-guesses > div'), w = box.getBoundingClientRect();
    return { poll: [...document.querySelectorAll('.u-poll [role="img"]')].map((b) => ({ said: b.getAttribute('aria-label'), votes: [...b.querySelectorAll('[data-vote]')].map((v) => [+v.dataset.vote, +v.textContent, v.getBoundingClientRect().width]) })),
      dots: [...document.querySelectorAll('.u-guesses li > span > span')].map((s) => ((s.getBoundingClientRect().right - w.left) / w.width) * 12), title: document.querySelector('.u-two h3').textContent };
  });
  const wrong = SNAPSHOT.poll.rows.filter((r, i) => {
    const { votes, said } = got.poll[i], sum = r.votes.reduce((a, b) => a + b, 0), wide = votes.reduce((a, v) => a + v[2], 0);
    return !same(votes.map((v) => [v[0], v[1]]), r.votes.map((n, c) => [c, n]).filter(([, n]) => n)) || votes.some(([, n, w]) => Math.abs(w / wide - n / sum) > 0.01) || said !== r.votes.map((n, c) => `${SNAPSHOT.poll.columns[c]} ${n}`).join(', ');
  });
  ok(got.title === 'The 9 Dec straw poll' && !wrong.length, `each bar is as long as its votes, and says them (${got.poll.map((r) => r.votes.map((v) => v[1]).join('/')).join(' ')})`);
  ok(got.dots.length === want.guesses.length && SNAPSHOT.activation.every((g, i) => Math.abs(got.dots[i] - g.month) < 0.1), `each guess stands at its place in the year (${got.dots.map((d) => d.toFixed(1)).join(' ')})`);
}));

/** Words of a drawing that say how what is drawn stands to the rest, and are no facts. */
const PLAIN = ['today', 'next', 'done', 'needed', '1', '2', '3', 'the fork', 'fully post-quantum'];
part('§12 · the drawings of the cards', (ok) => visit({ time: AT }, async (page) => {
  const got = await page.evaluate(() => [...document.querySelectorAll('.u-changes > li')].map((li) => { const s = li.querySelector('.u-drawing svg'), r = s.getBoundingClientRect(); return { words: [...s.querySelectorAll('text')].map((t) => t.textContent), box: [r.width, r.height, s.getAttribute('aria-hidden')].join() }; }));
  const strange = got.flatMap(({ words }, i) => {
    const c = SNAPSHOT.changes[i], text = [c.name, c.text, ...c.points.map((p) => p.text)].join('\n').toLowerCase();
    return words.filter((w) => !PLAIN.includes(w) && !text.includes(w.toLowerCase()) && !(c.id === 'curves' && SNAPSHOT.strength.some((s) => [s.today, s.next].includes(+w))));
  });
  ok(got.length === 11 && got.every((d) => d.words.length) && !strange.length, `each card has one, with no word that its facts do not have (${strange})`);
  ok(same([...new Set(got.map((d) => d.box))], ['300,112,true']), `each as large as it was drawn, and not read out (${[...new Set(got.map((d) => d.box))].join(' | ')})`);
  // A narrower card shows less of the sides of its drawing.
  const cut = [];
  for (let width = 320; width <= 1440; width += 20) {
    await page.setViewportSize({ width, height: 900 });
    cut.push(...(await page.evaluate(() => [...document.querySelectorAll('.u-drawing')].flatMap((d) => { const r = d.getBoundingClientRect(); return [...d.querySelectorAll('text')].filter((t) => { const b = t.getBoundingClientRect(); return b.left < r.left || b.right > r.right; }).map((t) => `${t.textContent} at ${innerWidth}`); }))));
  }
  ok(!cut.length, `and no word of one is cut off, from 320 to 1440 px (${cut.length}: ${cut.slice(0, 4).join(', ')})`);
}));

part('§13 · the list of the sources', (ok) => visit({ script: false }, async (page) => {
  const lost = await page.evaluate(() => [...document.querySelectorAll('.u-sources li')].flatMap((li, i) => {
    const out = li.querySelector('span a'), named = [...document.querySelectorAll(`.u-chip[href="#${li.id}"]`)], back = document.querySelector(li.querySelector(':scope > a').getAttribute('href')), used = +/used (\d+) time/.exec(li.textContent)?.[1];
    const fine = +li.querySelector('b').textContent === i + 1 && li.id === `s-${i + 1}` && out.textContent.trim() && out.target === '_blank' && out.rel === 'noopener noreferrer' && used === named.length && back === named[0];
    return fine ? [] : [`${li.id}: used ${used}, ${named.length} numbers, back to ${back?.id}`];
  }));
  ok(!lost.length, `each is numbered, opens in a new tab without a way back into this one, says how often it is used and leads to where it is used first (${lost.slice(0, 3).join(' · ')})`);
}));
for (const [width, script] of [[1440, true], [390, true], [1440, false]]) part(`§13 · from a number to its source and back, at ${width} px${script ? '' : ' without a script'}`, (ok) => visit({ width, script, ...(script && { time: AT }) }, async (page, seen) => {
  /** Where a place of the page is: whether it stands on the screen below the strip, and whether it is marked. */
  const at = (sel) => page.evaluate((s) => {
    const el = document.querySelector(s), r = el.getBoundingClientRect(), strip = document.querySelector('.u-strip').getBoundingClientRect();
    return el.checkVisibility() && r.top >= strip.bottom - 1 && r.bottom <= innerHeight + 1 && el.matches(':target') && getComputedStyle(el).backgroundColor !== 'rgba(0, 0, 0, 0)';
  }, sel);
  const chip = page.locator('.u-changes > li:nth-child(2) > ul .u-chip').first(), n = +(await chip.textContent());
  await chip.click();
  ok(await at(`#s-${n}`), `number ${n} leads to its line, which is marked`);
  if (script) {
    await until(page, () => document.querySelector('.u-strip [aria-current]')?.textContent === 'Sources');
    const marked = await page.evaluate(() => { const a = document.querySelector('.u-strip [aria-current]'), r = a?.getBoundingClientRect(), nav = document.querySelector('.u-strip nav').getBoundingClientRect(); return `${a?.textContent}${r && r.left >= nav.left - 1 && r.right <= nav.right + 1 ? '' : ', out of view'}`; });
    ok(marked === 'Sources', `the strip marks where that is (${marked})`);
  }
  const first = await page.evaluate((k) => document.querySelector(`.u-chip[href="#s-${k}"]`).id, n);
  await page.locator(`#s-${n} > a`).click();
  ok(first === `c-${n}` && (await at(`#c-${n}`)), 'and the arrow back to where it is used first');
  const shut = await page.evaluate(() => { const a = [...document.querySelectorAll('.u-changes .u-rest .u-chip[id]')].at(-1); return a.closest('details').open ? 0 : +a.textContent; });
  await page.locator(`#s-${shut} > a`).click();
  ok(shut && (await at(`#c-${shut}`)), `also into a fold that was shut (${shut})`);
  ok(!seen.errors.length, `no error (${seen.errors})`);
}));

/* ── words ─────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

part('§14 · words that may not come back', async (ok) => {
  const banned = SRC.filter((f) => /friend's|paid-tier|x_bearer/i.test(f.text)).map((f) => f.path);
  ok(SRC.length > 100 && !banned.length, `no "friend's", "paid-tier" or "X_BEARER" in ${SRC.length} files of app/src (${banned})`);
});

part('§15 · MoneroSpace is named and its repo is linked, and no lineage is claimed', async (ok) => {
  /* Where MoneroSpace comes from is not settled: its repo points at one origin, an earlier text of this site named another, and
     its maintainer has not answered. Until then to name and to link it is as much as can be said. The patterns are narrow on
     purpose: "v4 mempool" by itself is not banned, because this site had one. */
  const LINEAGE = /fork of (this site|xmr\.irish)|xmr\.irish v4'?s? mempool|this site'?s? v4 mempool|pipes its txpool|mempool\.space|first fcmp\+\+ chain/i;
  const tree = files(join(APP, '..'), ['.ts', '.tsx', '.js', '.mjs', '.css', '.json', '.md', '.html']).filter((f) => !f.endsWith('verify-future.mjs'));
  const claims = tree.filter((f) => LINEAGE.test(read(f))).map((f) => relative(join(APP, '..'), f));
  ok(tree.length > 300 && !claims.length, `no claim of its lineage in ${tree.length} files of the repo (${claims})`);
  const named = SRC.filter((f) => /MoneroSpace/.test(f.text)).length, linked = SRC.filter((f) => /github\.com\/brainchainz\/Monero-Superbrain/.test(f.text)).length;
  ok(named && linked, `it is named, and its repo linked (${named} and ${linked} files)`);
});

/* ── the whole page ────────────────────────────────────────────────────────────────────────────────────────────────────── */

for (const width of [390, 768, 1180, 1440, 1760]) part(`§16 · the page at ${width} px`, (ok) => visit({ width, date: AT }, async (page, seen) => {
  await page.locator('#outlook .kicker').first().waitFor();
  await page.evaluate(() => { for (const d of document.querySelectorAll('.u-page details')) d.open = true; });
  await page.waitForLoadState('load');
  const got = await page.evaluate(() => {
    const main = document.querySelector('main.main'), sizes = [];
    for (const el of main.querySelectorAll('*')) {
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())) continue;
      if (el.matches('svg title')) continue; // the browser's own small window
      const drawn = el instanceof SVGElement ? el.getScreenCTM().a : 1; // a drawing's type is as large as the drawing is shown
      sizes.push([Math.round(parseFloat(getComputedStyle(el).fontSize) * drawn * 100) / 100, `${el.tagName.toLowerCase()} "${el.textContent.trim().slice(0, 24)}"`]);
    }
    const past = [...main.querySelectorAll('*')].filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && r.right > innerWidth + 0.5 && !el.closest('.u-scroll, .u-stages, .u-strip nav, .u-drawing'); });
    return { boot: window.__XMR_BOOT__, n: sizes.length, small: sizes.filter(([px]) => px < 11.99), over: Math.max(main.scrollWidth - main.clientWidth, document.documentElement.scrollWidth - innerWidth), past: past.map((el) => el.className?.baseVal ?? el.className) };
  });
  ok(got.boot.mode === 'hydrate' && !got.boot.recoverable.length && !seen.errors.length, `the script takes the static page over with no error (${got.boot.mode}, ${got.boot.recoverable.length}, ${seen.errors.slice(0, 2)})`);
  ok(got.n > 500 && !got.small.length, `no text is under 12 px (${got.n} read; ${got.small.slice(0, 3).map((s) => s.join(' ')).join(', ')})`);
  ok(got.over <= 0 && !got.past.length, `nothing scrolls sideways or runs off the page (over by ${got.over}; ${got.past.slice(0, 3)})`);
  const strangers = seen.addresses.filter((a) => !a.startsWith(BASE) && !/^(data|blob):/.test(a));
  ok(seen.addresses.length > 10 && !strangers.length, `the browser asks only this site (${seen.addresses.length} addresses; ${strangers.slice(0, 3)})`);
}));

part('§17 · what stands under the facts', async (ok) => {
  await visit({ time: AT }, async (page) => {
    await page.locator('#outlook .kicker').first().waitFor();
    const got = await page.evaluate(() => ({
      links: [...document.querySelectorAll('.u-pages a')].map((a) => `${a.textContent} ${a.getAttribute('href')}`),
      rail: [...document.querySelectorAll('.u-rail li')].map((li) => [...li.children].map((c) => c.textContent).join(' | ')),
      order: ['.u-page', '.u-pages', '.u-rail', '#outlook'].map((s) => document.querySelector(s).getBoundingClientRect().top),
      outlook: document.querySelector('#outlook').textContent, titles: document.querySelectorAll('#page-title').length,
    }));
    ok(same(got.links, ['FCMP++ /future/protocol?p=fcmp', 'Seraphis /future/protocol?p=seraphis', 'Jamtis /future/protocol?p=jamtis', 'Carrot /future/protocol?p=carrot', 'Cuprate /future/protocol?p=cuprate', 'Superstress hub /operate/superstress']), `links to the five protocol pages and the Superstress hub (${got.links.join(', ')})`);
    ok(same(got.rail, ['v16 | Ring 16 · CLSAG | 2022 · live', 'v17 ● NEXT | FCMP++ on larger curves, new addresses | no date set', 'v18 | Only the new transactions | no date set', 'Later | Post-quantum Monero | research']), `the rail (${got.rail.join(' · ')})`);
    ok(/Privacy demand is structural/.test(got.outlook) && /The final accounting/.test(got.outlook) && got.titles === 1, 'and the Outlook, whole and without a title of its own');
    ok(got.order.every((y, i) => !i || y > got.order[i - 1]), 'in that order, below the facts');
  });
  for (const [path, to] of [['/future#outlook', '/future#outlook'], ['/future/outlook', '/future#outlook'], ['/monero/future', '/future']]) await visit({ path, date: AT }, async (page) => {
    await until(page, (want) => location.pathname + location.hash === want && document.querySelector('.u-asof span') && document.querySelector('#outlook .kicker'), to);
    if (to.includes('#')) await until(page, () => { const y = document.querySelector('#outlook').getBoundingClientRect().top; return y >= 0 && y < 200; });
    const at = await page.evaluate(() => [location.pathname + location.hash, Math.round(document.querySelector('#outlook')?.getBoundingClientRect().top ?? -1)]);
    ok(at[0] === to && (!to.includes('#') || (at[1] >= 0 && at[1] < 200)), `${path} leads to ${at[0]}${to.includes('#') ? `, ${at[1]} px below the top` : ''}`);
  });
  await visit({ path: '/learn/sim?p=stressnet', date: AT }, async (page) => {
    const hub = page.locator('main a', { hasText: 'See the Superstress hub' });
    await hub.waitFor({ timeout: 8000 }).catch(() => {});
    ok((await hub.count()) === 1 && (await hub.getAttribute('href')) === '/operate/superstress', 'the stress test\'s own page leads to the hub, and no longer to a card here');
  });
  const OLD = ['ProtocolCard', 'ProtocolBand', 'ProtoPopup', 'DevLabPulse', 'MoneroNewsCard', 'AUTOMATION_ROWS', 'roadmapStatus', 'useMrlIssues', 'useMoneroBlog', 'data-future-section', 'v6-future-card', 'v6-proto-grid', 'v6-rail', 'proto-title', 'open-cue',
    'Landing next', 'Live to try', 'Further out', 'Fork status · ETAs', 'how this tab stays current', 'open window'];
  const built = DIST.filter((f) => /\.(js|css|html)$/.test(f)).map((f) => ({ path: `dist/${f}`, text: read(join(APP, 'dist', f)) }));
  const left = [...SRC, ...built].flatMap((f) => OLD.filter((name) => f.text.includes(name)).map((name) => `${name} in ${f.path}`));
  ok(built.length > 60 && !left.length, `nothing is left of the old cards in ${SRC.length} files of app/src and ${built.length} of the build (${left.slice(0, 4).join(', ')})`);
  const tabs = new Set(read(join(APP, 'dist/monero/index.html')).match(/href="\/monero\/[a-z]+"/g)), future = built.filter((f) => f.path.endsWith('.html') && f.text.includes('href="/monero/future"')).map((f) => f.path);
  ok(tabs.size > 5 && !future.length, `the Monero page has ${tabs.size} tabs with an address of their own, and none is the Future tab of old (${future})`);
});

/* ── the whole site ────────────────────────────────────────────────────────────────────────────────────────────────────── */

const FOUR = 'fcmp|carrot|seraphis|jamtis';
const NAMED = new RegExp(`${FOUR}|full-chain membership|\\b(?:hard|mainnet|next|the) fork\\b|\\bfork v?\\d|\\bv1[789]\\b`, 'i');
const TIME = /(?:\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(?:\d{1,2},?\s+)?|\bq\s*([1-4])\s*)?(?<!\d)(20[2-9]\d)(?!\d)(?:\s*[-–/]\s*(\d\d)(?!\d))?/gi;
/**
 * The times in a text that say when FCMP++, Carrot, Seraphis or Jamtis will come. A time is one to come when it begins after `now`, or
 * when a word beside it makes it one. A text says it of one of the four when it names it, or when it stands in a place that is about
 * it alone (`own`). What has happened, a law and the halving are none of that.
 */
const toCome = (text, own = false, now = CHECKED) => !own && !NAMED.test(text) ? [] : [...text.matchAll(TIME)].filter(([, month, quarter, year, end]) => {
  const at = month ? 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(month.toLowerCase()) / 3 : quarter ? (quarter - 1) * 3 : 0;
  return Date.UTC(+year, at) > now || (end && Date.UTC(2000 + +end) > now) || (+year >= new Date(now).getUTCFullYear() && /tentative|expected|\btarget|\beta\b|scheduled|planned/i.test(text));
}).map((m) => m[0].trim());

/** The lines of a source file, each with whether it is about one of the four: in its simulator, and in a record of its own. */
const linesOf = ({ path, text }) => text.split(/^\s*\{\s*$/m).flatMap((record) => {
  const own = new RegExp(`protocols/(?:${FOUR})\\.tsx$`).test(path) || new RegExp(`^\\s*id: "(?:${FOUR})\\b`, 'm').test(record);
  return record.split('\n').map((line) => ({ path, line: line.trim(), own }));
});
const monthsIn = (sources, now) => sources.flatMap(linesOf).flatMap(({ path, line, own }) => toCome(line, own, now).map((time) => `${path}: ${time} in "${line.slice(0, 90)}"`));

/** What a page, or each of some documents, says with a year in it, but for the facts of the Updates page. A short label is told with what it stands at. */
const sayings = (page, documents) => page.evaluate((docs) => {
  const of = (doc) => {
    const texts = (el) => { const out = [], walk = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT); while (walk.nextNode()) if (!walk.currentNode.parentElement.closest('script, style, .u-page')) out.push(walk.currentNode); return out; };
    const say = (el) => texts(el).map((t) => t.data).join(' ').replace(/\s+/g, ' ').trim();
    return [...[...doc.querySelectorAll('title, meta[content]')].map((el) => el.content ?? el.textContent), ...texts(doc.body).filter((t) => /20[2-9]\d/.test(t.data)).map((t) => {
      let el = t.parentElement;
      const label = say(el).length;
      while (label < 40 && say(el).length < label + 12 && el !== doc.body) el = el.parentElement;
      return say(el);
    })];
  };
  return docs ? docs.map((html) => of(new DOMParser().parseFromString(html, 'text/html'))) : of(document);
}, documents);

part('§18 · no month for the fork, on any page', async (ok) => {
  /* The old text of each place, as it was on 25 Dec 2026. The first 17 are the ones that were ruled out by name. */
  const THEN = Date.UTC(2026, 11, 25), data = (id, line) => ['src/pages/future/data.ts', `  {\n    id: "${id}",\n    ${line}\n  },`];
  const OLD = [
    ['src/protocols/fcmp.tsx', 'kicker="MONERO PROTOCOL · 06 · FULL-CHAIN MEMBERSHIP PROOFS · MAR 2027"'],
    ['src/protocols/fcmp.tsx', '{ label: "Eligible ETA Mar 2027", tone: "acc" },'],
    ['src/protocols/fcmp.tsx', 'The working plan for the fork targets activation in March 2027, and says of itself that it guarantees nothing.'],
    ['src/protocols/carrot.tsx', '{ label: "Spec draft · 2027+", tone: "" },'],
    ['src/protocols/carrot.tsx', '<span className="k">Timeline</span><span className="v">2027+ · wallet-side</span>'],
    ['src/protocols/seraphis.tsx', 'kicker="MONERO PROTOCOL · FUTURE · SERAPHIS · FORK V18 TARGET 2027"'],
    ['src/protocols/seraphis.tsx', '{ label: "Fork v18 · 2027", tone: "" },'],
    ['src/protocols/seraphis.tsx', 'It targets hard fork v18 (2027) and ships after FCMP++ lands'],
    ['src/pages/monero/MarketsThesisTab.tsx', 'b: "FCMP++ (March 2027 per the working plan for the fork, non-binding) replaces 16-decoy rings'],
    ['src/pages/monero/AttacksTab.tsx', 'FCMP++ will close most remaining theoretical attack surface when it activates — targeted for March 2027 by the working plan for the fork.'],
    ['src/pages/monero/TechTab.tsx', '{ k: "FCMP++ (Mar 2027)",  q: "How big is the crowd?",   c: "var(--g-50)",'],
    ['src/pages/_education/Journey.tsx', 'Beta stressnet in May 2026; the working plan for the mainnet hard fork targets March 2027.'],
    data('fcmp', 'status: "BETA · stressnet live", eta: "Mar 2027 · fork v17", sim: "fcmp",'),
    data('fcmp', '"Carrot rides the same fork. jeffro256\'s working plan for the release … that plan targets March 2027, and says of itself that it is a non-binding draft",'),
    data('seraphis', 'status: "BETA · audit in progress", eta: "2027 · fork v18", sim: "seraphis",'),
    data('seraphis', 'metrics: [["Wallets", "simpler"], ["Fork", "v18 · 2027"], ["Pairs with", "Jamtis"]],'),
    data('carrot', 'status: "BETA · merging for the FCMP++ fork", eta: "Mar 2027 · with FCMP++", sim: "carrot",'),
    ['src/pages/_education/Journey.tsx', '<EduMilestone date="2025 – 2027" title="FCMP++ & Cuprate" tone="var(--p-50)">'],
    ['src/pages/monero/OutlookTab.tsx', '{ d: "Mid-2026 (tentative)", t: "FCMP++ Mainnet Deployment", c: "var(--tk-accent)",'],
    ['src/pages/monero/OutlookTab.tsx', '{ d: "2026 – 2028", t: "Seraphis & Jamtis", c: "var(--p-50)",'],
    ['src/data/timeline.ts', '{ d: "Mid-2026 (tentative)", t: "FCMP++ Mainnet Hard Fork", c: "monero",'],
    ['src/pages/home/passages.ts', '  {\n    id: "fcmp-outlook",\n    meta: "Mid-2026 (tentative)",\n  },'],
  ].map(([path, text]) => ({ path, text }));
  const missed = OLD.filter((old) => !monthsIn([old], THEN).length).map((old) => `${old.path}: ${old.text}`);
  ok(!missed.length, `each of the ${OLD.length} old texts is found (${missed})`);
  const FINE = [
    ['src/pages/monero/OutlookTab.tsx', '{ d: "July 2027 (expected)", t: "EU AMLR Full Enforcement",'], ['src/pages/monero/OutlookTab.tsx', '{ d: "April 2028 (expected)", t: "Fifth Bitcoin Halving",'],
    ['src/data/timeline.ts', '{ d: "May 6, 2026", t: "FCMP++ Beta Stressnet Launches", b: "… exercised before the mainnet hard fork.",'], ['src/data/timeline.ts', '{ d: "2026", t: "Seraphis & Jamtis in Beta",'],
    data('fcmp', '["Trail of Bits · cryptography implementation review · Jul 2026", "…", "audit"],'), data('cuprate', 'status: "BETA · 0.1.0-preview released", eta: "0.1.0-preview · Aug 2026", etaLabel: "RELEASED",'),
  ].map(([path, text]) => ({ path, text }));
  const wrong = monthsIn(FINE, THEN), found = monthsIn(SRC);
  ok(!wrong.length, `and a law, the halving and what has happened are not (${wrong})`);
  ok(!found.length, `none stands in the ${SRC.length} files of app/src (${found.slice(0, 3).join(' · ')})`);

  const html = DIST.filter((f) => f.endsWith('.html')), GONE = /without changing addresses|rides the same fork|merging for the FCMP\+\+ fork|ships with (?:seraphis · )?(?:fork )?v18|fork v18|working plan for the/i;
  const row = (date, title, text) => `<div><div><div>${date}</div><div>${title}</div></div><div>${text}</div></div>`;
  await visit({ path: '/about/sources' }, async (page) => {
    const [facts, list] = await sayings(page, ['<div class="u-page"><p>Activation of the fork in March 2027, says somebody.</p></div>',
      row('July 2027 (expected)', 'EU AMLR Full Enforcement', 'It bans privacy coins.') + row('Mid-2026 (tentative)', 'FCMP++ Mainnet Deployment', 'Every output.') + row('April 2028 (expected)', 'Fifth Bitcoin Halving', 'The reward drops.') + row('2026 – 2028', 'Seraphis & Jamtis', 'The most ambitious.')]);
    const control = [facts, list].map((of) => of.flatMap((text) => toCome(text, false, THEN)).join());
    ok(same(control, ['', '2026,2028']), `on a page a date is read with what it stands at, and the facts of the Updates page may say what somebody said (${control.join(' | ')})`);
    const told = await sayings(page, html.map((f) => read(join(APP, 'dist', f))));
    const months = told.flatMap((of, i) => of.flatMap((text) => toCome(text).map((time) => `${html[i]}: ${time} in "${text.slice(0, 90)}"`)));
    ok(html.length > 25 && told.flat().length > 100 && !months.length, `none stands in the ${html.length} static pages (${months.slice(0, 3).join(' · ')})`);
  });
  const script = [...FOUR.split('|').map((id) => `/learn/sim?p=${id}`), ...FOUR.split('|').map((id) => `/future/protocol?p=${id}`)], pages = {};
  await Promise.all(script.map((path) => visit({ path, date: AT }, async (page) => {
    await page.locator(path.startsWith('/learn') ? '.proto-head .kicker' : '[data-protocol-switcher]').first().waitFor({ timeout: 8000 });
    pages[path] = { text: await page.locator('main').textContent(), months: (await sayings(page)).flatMap((text) => toCome(text, true)) };
  })));
  const say = script.filter((path) => pages[path].months.length || !/no date set|BETA/i.test(pages[path].text));
  ok(!say.length, `nor on the ${script.length} pages about the four that need a script (${say.map((path) => `${path}: ${pages[path].months}`)})`);

  const WORDS = { fcmp: ["It needs new addresses: the curves it is moving to don't fit today's.", "Carrot was to ride the same fork. On the new curves its subaddresses don't work, and the developers lean to Jamtis in its place."],
    carrot: ['BETA · unlikely on the new curves', "Carrot was to ride the same fork. On the new curves its subaddresses don't work, and the developers lean to Jamtis in its place."] };
  const untold = Object.entries(WORDS).flatMap(([id, words]) => words.filter((w) => !pages[`/future/protocol?p=${id}`].text.includes(w)));
  const index = read(join(APP, 'dist/future/protocol/index.html')).replace(/<[^>]+>/g, '');
  ok(!untold.length && index.includes('no date set · leaning for the next fork'), `their pages say what the facts say of the addresses, of Carrot and of Jamtis (${untold})`);
  const back = [...SRC, ...DIST.filter((f) => /\.(js|html)$/.test(f)).map((f) => ({ path: `dist/${f}`, text: read(join(APP, 'dist', f)) }))].filter((f) => GONE.test(f.text)).map((f) => `${f.path}: ${f.text.match(GONE)[0]}`);
  ok(!back.length, `and what they contradict is gone (${back.slice(0, 3).join(' · ')})`);
});

for (const { title, lines, done } of parts) {
  await done;
  R.group(title);
  for (const [cond, label] of lines) R.ok(cond, label);
}
await browser.close();
process.exit(R.finish());
