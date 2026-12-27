/* verify-p-tree.mjs — browser gate for the Tree, /future/tree (XMRIRISH-20261226-58).
   Run against a served build:  node scripts/serve-dist.mjs & npm run wait-preview && node verify-p-tree.mjs
   With numbers it runs those sections alone:  node verify-p-tree.mjs 1 9

   Sections:
     §1  the record — every entry of the mockup's, and what is changed, missing or misplaced in a list is found
     §2  a month more — a record that was read 31 days later moves the last day, the tables and the model's border
     §3  the picture — beside the mockup's, from five places on three days
     §4  the days — MODEL on each after the last recorded one and on none before, and what is counted until each
     §5  the making — no task over 50 ms on the slow phone
     §6  at rest — no frame while nobody looks or nothing moves, and the context is given back
     §7  the still — where the tree cannot live, nothing of it is asked for, and the day can be set all the same
     §8  without scripts — the still, the key and the four tables, at two widths
     §9  by keyboard alone, by touch alone, and with a mouse
     §10 the sources — of each limb, year, day, root and entry, and where the links lead
     §11 the address — in every list that has to know it
     §12 hygiene — whom it names, what is in the scripts, and the words on the tree
     and, of every load of this gate: whom the browser spoke to, and whether it had to complain

   The picture is held against docs/v7-mockups/tree.html, drawn beside it. That page's lists are read out of its source, and
   here they are written as a record of ours: so its picture and its entries are compared with what it holds itself, also when
   the site has a newer record. A newer record needs no change in this file.

   Without a graphics card drawing is what takes long, so nothing is drawn where no picture is looked at. All else goes on as
   it does for a reader: the loop runs, and each drawing that it asks for is counted.

   WHAT THIS GATE CANNOT SEE: how fast a graphics card draws the tree, and whether that holds the page up; a tab that is
   really hidden (`document.hidden` is played here); whether a source says what the record says of it; and whether the
   whole looks right, which is judged by looking. */
// ci-seconds: 113

import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

import { R as PATH, ROUTES } from './scripts/routes.mjs';
import { IA } from './src/nav/ia.ts';
import { openBoxes } from './src/tree/boxes.ts';
import { factsOf, grown } from './src/tree/facts.ts';
import { growTree } from './src/tree/geometry.ts';
import { keyRows } from './src/tree/key.ts';
import { logOf, logRows } from './src/tree/log.ts';
import { openThings } from './src/tree/pick.ts';
import { groups } from './src/tree/panels.ts';
import { handleOf, PARTS, readRecord } from './src/tree/record.ts';
import { mergesTable, wordsOf } from './src/tree/tables.ts';
import { dateText, dayOf, isoOf, monthOf, monthStart, parseTime, yearOf } from './src/tree/time.ts';
import { placesOf } from './src/tree/where.ts';
import { dayHead, esc, fmt, kindOf } from './src/tree/words.ts';
import { faint, measure, openContext, small, visit } from './verify-contrast-page.mjs';
import { BASE, CPU_PROBE, CPU_REF_MS, CPU_THROTTLE, launchChromium, makeReporter, PHONE, THEMES, throttle } from './verify-lib.mjs';

const R = makeReporter('verify-p-tree');
const file = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
const range = (n, f = (i) => i) => Array.from({ length: n }, (_, i) => f(i));
const count = (s, what) => s.match(what)?.length ?? 0;
const some = (list, n = 6) => `${list.length}: ${list.slice(0, n).join(' · ')}${list.length > n ? ' · …' : ''}`;
const number = (s = '') => +s.replace(/\D/g, ''), plain = (html) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

/* ── the sections ──────────────────────────────────────────────────────── */

const ONLY = new Set(process.argv.slice(2)), SECTIONS = [];
/** `alone`: nothing else runs beside it. Otherwise three parts run at a time, of whichever sections. */
const section = (title, parts, { alone = false } = {}) => {
  if (!ONLY.size || ONLY.has(/^§(\d+)/.exec(title)[1])) SECTIONS.push({ title, alone, parts: [parts].flat().map((part) => ({ part, said: [], s: 0 })) });
};

/* ── the record, and the mockup's ──────────────────────────────────────── */

const SITE = JSON.parse(file('public/tree/record.json'));
const [, , HOSTS] = createRequire(import.meta.url)('../api/_updates-core.js').TABLES;
const known = (url) => ['github.com', ...HOSTS].includes(new URL(url).hostname);

const MOCKUP = file('../docs/v7-mockups/tree.html');
/** The mockup's lists as a record of ours. */
const FIRST = (() => {
  const lines = MOCKUP.split('\n'), at = (start) => lines.findIndex((l) => l.startsWith(start));
  const code = lines.slice(at('const RAW='), at('/* ---------- geometry:')).filter((l) => !l.startsWith('const $=')).join('\n');
  const M = JSON.parse(JSON.stringify(vm.runInNewContext(`${code}\n;({ RAW, REPOS, UPG, NAMED, STORY, OUT, DAYNOTE, MEET, ROOTS, TASKS })`)));
  const limbs = Object.entries(M.REPOS).map(([id, { soft, ...x }]) => ({ id, ...x, ...(soft !== undefined && { from: soft, root: { gists: 2, ccs: 4 }[id] }) }));
  return {
    schema: 1, readAt: '2026-12-14T11:31:12Z', since: '2026-09-01', until: Object.fromEntries(PARTS.map((p) => [p, p.startsWith('mg') ? '2026-08-31' : '2026-12-14'])),
    repos: limbs.filter((x) => !('from' in x)), saplings: limbs.filter((x) => 'from' in x),
    ...M.RAW, upgrades: M.UPG, named: M.NAMED, story: M.STORY, notes: M.DAYNOTE, out: M.OUT, tagNotes: {}, meet: M.MEET, roots: M.ROOTS, tasks: M.TASKS, show: [],
  };
})();
const TRUNK = FIRST.repos[0].id;

/** Every entry of a record by its place in it, such as `tags.3` or `logs.monero-dev.4600`. */
function entries(r) {
  const all = new Map(), put = (x, at, depth) => {
    if (depth && typeof x === 'object') for (const k in x) put(x[k], `${at}.${k}`, depth - 1);
    else all.set(at, JSON.stringify(x));
  };
  for (const [part, depth] of Object.entries({ repos: 2, saplings: 2, hist: 3, tags: 1, otags: 2, rel: 2, season: 2, logs: 2, upgrades: 1, named: 1, story: 1, notes: 1, out: 1, meet: 1, roots: 4, tasks: 1 })) put(r[part], part, depth);
  for (const id in r.mgx) r.mgx[id].forEach((x, i) => put([...r.mg[id].slice(i * 3, i * 3 + 3), ...x], `merges.${id}.${i}`, 0));
  return all;
}
const MINE = entries(FIRST), DAY = Math.floor(parseTime(FIRST.readAt));
/** The mockup leads a few of its sources to places that this site does not link to. The record has other public pages for them. */
const elsewhere = ([at, x]) => /^roots\.\d+\.2\.\d+\.2$/.test(at) && x !== '""' && !known(JSON.parse(x));
/** What was over and done with on the mockup's day. */
const over = ([at, x]) => {
  const [part, , key] = at.split('.'), v = JSON.parse(x);
  return /^(tags|otags|merges|notes|out)$/.test(part) || (part === 'season' && v[1] < DAY) || (part === 'logs' && +key < DAY) || (part === 'hist' && key === 'm' && v[0] < monthOf(DAY));
};
/** What a record has not, or has otherwise, or too much of, held against the mockup's. A record of a later day has new counts and
    states: there it is what was over by then and is in its list no more. */
function apart(r) {
  const has = entries(r);
  if (Math.floor(parseTime(r.readAt)) > DAY) {
    const list = ([at, x]) => (at.startsWith('logs') ? at : at.replace(/\.\d+$/, '')) + x, all = new Set([...has].map(list));
    return [...MINE].filter((e) => over(e) && !all.has(list(e))).map(([at]) => at);
  }
  return [...[...MINE].filter((e) => has.get(e[0]) !== e[1] && !elsewhere(e)).map(([at]) => at), ...[...has.keys()].filter((at) => !MINE.has(at))];
}
const refusal = (r) => {
  try { readRecord(r); return ''; } catch (e) { return e.message; }
};

/* What the site's record lists, read from the file itself and not by the page's own code. Each entry: its time, the address it leads
   to, and words that have to stand beside that address. */
const SEA0 = parseTime(SITE.since), isMerge = (x) => x.length === 8, HOME = Object.fromEntries([...SITE.repos, ...SITE.saplings].map((x) => [x.id, x.url])), [{ id: STEM }] = SITE.repos;
const NAMED = new Map(SITE.named.map((x) => [`${x.r}:${x.n}`, x])), numbered = (id, n, what = 'pull') => (typeof n === 'number' ? `${HOME[id]}/${what}/${n}` : `${HOME[id]}/commit/${n}`);
/** A merge that is followed by name stands on the day on which it ended there. */
const MERGES = [...Object.entries(SITE.mgx).flatMap(([id, list]) => list.map(([n, title], i) => [id, SITE.mg[id][i * 3], n, title])), ...Object.entries(SITE.season).flatMap(([id, list]) => list.filter(isMerge).map((x) => [id, NAMED.get(`${id}:${x[0]}`)?.e[0] ?? x[1], x[0], x[2]]))]
  .map(([id, t, n, title]) => [t, numbered(id, n), typeof n === 'number' ? `#${n} ` : title]);
const TAGS = [[STEM, SITE.tags.filter(([tag]) => /^v0\.\d/.test(tag))], ...Object.entries(SITE.otags)].flatMap(([id, tags]) => tags.filter(([, t]) => t >= SITE.hist[id].first).map(([tag, t]) => [t, `${HOME[id]}/releases/tag/${encodeURIComponent(tag)}`, `Release tag ${tag}`]));
const LISTED = [
  ...Object.entries(SITE.season).flatMap(([id, list]) => list.map((x) => (isMerge(x) ? !NAMED.has(`${id}:${x[0]}`) && [x[1], numbered(id, x[0]), `Merged: #${x[0]} `] : [x[1], `${HOME[id]}/commit/${x[4]}`, x[2]])).filter(Boolean)),
  ...SITE.named.flatMap(({ r, k, n, t = n, url, o, e, ev = [] }) => {
    const to = url ?? (typeof n === 'number' ? numbered(r, n, k === 'pr' ? 'pull' : 'issues') : HOME[r]), name = typeof n === 'number' ? `#${n} ` : t;
    return [...(o === null ? [] : [[o, to, `Opened: ${name}`]]), ...(e ? [[e[0], to, `${e[1][0].toUpperCase()}${e[1].slice(1)}: ${name}`]] : []), ...ev.map(([day]) => [day, to, ` on ${name}`])];
  }),
  ...TAGS, ...SITE.out.map(([t, name, , url]) => [t, url, name]),
  ...Object.entries(SITE.logs).flatMap(([ch, days]) => Object.keys(days).map((d) => [+d, `https://libera.monerologs.net/${ch}/${isoOf(+d).replaceAll('-', '')}`, `#${ch}`])),
].filter(([t]) => t >= SEA0);
/** All that the log of a month before the season has to choose from. */
const inMonth = (m) => [
  ...[...MERGES, ...TAGS].filter(([t]) => monthOf(t) === m), ...SITE.upgrades.filter(([t]) => monthOf(Math.max(0, t)) === m).map(([t, name]) => [t, `${HOME[STEM]}#scheduled-software-upgrades`, `Network upgrade: ${name}`]),
  ...SITE.repos.flatMap(({ id, name, url }) => [...(monthOf(SITE.hist[id].first) === m ? [[0, url, `: ${name}`]] : []), ...SITE.hist[id].m.filter(([i]) => i === m).map(([, c, g]) => [0, url, `${fmt(c + g)} commit`])]),
];

/** The same record 31 days later, with merges, a commit, a tag and chat on the new days, and one day on which nothing was read. */
function longer(from) {
  const r = structuredClone(from), day = Math.floor(parseTime(r.readAt)), h = r.hist[r.repos[0].id], season = r.season[r.repos[0].id];
  const count = (t, commits, merges) => {
    if (h.m.at(-1)[0] < monthOf(t)) h.m.push([monthOf(t), 0, 0]);
    h.m.at(-1)[1] += commits; h.m.at(-1)[2] += merges;
    h.n += commits + merges;
    h.au[yearOf(t)] ??= 1;
  };
  for (const n of [3, 17, 20, 30]) {
    const t = day + n + 0.5, hash = 'c0ffee'.padEnd(40, n);
    if (n === 20) season.push([null, t, 'A commit of the new month', 'someone', hash]);
    else season.push([90_000 + n, t, `Merge ${n} of the new month`, 'someone', 2, [t - 0.2, t - 0.1], [], hash]);
    count(t, n === 20 ? 1 : 2, n === 20 ? 0 : 1);
  }
  r.tags.push([`${r.tags.at(-1)[0]}.1`, day + 17.6]);
  for (const n of range(31, (i) => i + 1)) if (n !== 9) r.logs[Object.keys(r.logs)[0]][day + n] = [24, 3, Array(24).fill(1)];
  for (const part in r.until) if (r.until[part] === isoOf(day)) r.until[part] = isoOf(day + 31);
  r.readAt = isoOf(day + 31) + r.readAt.slice(10);
  return r;
}

/** The facts of a record, and all that the page says from it. */
function told(record) {
  const { facts: F, merges: M } = factsOf(readRecord(record)), words = wordsOf(F, M), days = F.fut - 1;
  return { F, M, words, html: Object.fromEntries(Object.entries(words).map(([k, parts]) => [k, parts.join('')])), last: Math.floor(F.now), days };
}
const NOW = told(SITE), LATER = longer(SITE);
/** A day as it is shown when one goes to it. */
const shown = ({ F, last }, day) => (day === last ? F.now : day + 0.48);
/** The last day whose log leads to something on the tree. On the last recorded one nothing need have happened. */
const BUSY = range(NOW.last - SEA0 + 1, (i) => NOW.last - i).find((d) => logOf(NOW.F, NOW.M, shown(NOW, d)).rows.some((row) => row.go));

/* ── the pages ─────────────────────────────────────────────────────────── */

const { browser } = await launchChromium();
const LOADS = { n: 0, asked: new Set(), said: [] };

/** Nothing is drawn unless `__draws` says so, or somebody looks. Then the next picture is, and it is read from the canvas: the mean red,
    green and blue of each square of 8 px. The contexts, and the drawings asked for, are counted: the mockup's and the Tree's, and not
    those of the stage that the pages in folders share, whose canvas has neither a name nor a class. */
const BLIND = () => {
  const P = WebGL2RenderingContext.prototype, open = HTMLCanvasElement.prototype.getContext, trees = (canvas) => canvas.id || canvas.className;
  Object.assign(window, { __look: null, __draws: false, __drawn: 0, __contexts: [] });
  for (const k of ['drawArrays', 'drawElements']) {
    const draw = P[k];
    P[k] = function (...a) {
      if (!trees(this.canvas)) return;
      const look = window.__look;
      window.__drawn++;
      if (!look && !window.__draws) return;
      draw.apply(this, a);
      if (!look || this.getParameter(this.FRAMEBUFFER_BINDING)) return;
      const { width: w, height: h } = this.canvas, px = new Uint8Array(w * h * 4), W = Math.ceil(w / 8), sum = new Float64Array(W * Math.ceil(h / 8) * 3), n = new Uint8Array(sum.length);
      this.readPixels(0, 0, w, h, this.RGBA, this.UNSIGNED_BYTE, px);
      for (let i = 0; i < w * h; i++) for (let c = 0, at = ((((i / w) >> 3) * W) + ((i % w) >> 3)) * 3; c < 3; c++, at++) { sum[at] += px[i * 4 + c]; n[at]++; }
      window.__look = null;
      look({ w, h, squares: Array.from(sum, (x, at) => Math.round(x / n[at] * 100) / 100) });
    };
  }
  HTMLCanvasElement.prototype.getContext = function (...a) { const gl = open.apply(this, a); if (gl instanceof WebGL2RenderingContext && trees(this)) window.__contexts.push(gl); return gl; };
};
/** One frame follows the other at once, and each counts for `__ms`: a flight of a second takes a tenth of it. */
const FAST = () => {
  let t = performance.now(), n = 0, next = new Map(), now = next;
  window.__ms = 34;
  const frame = () => {
    [now, next, t] = [next, new Map(), t + window.__ms];
    for (const [id, f] of now) queueMicrotask(() => { if (now.delete(id)) f(t); });
  };
  window.requestAnimationFrame = (f) => { if (!next.size) setTimeout(frame); next.set(++n, f); return n; };
  window.cancelAnimationFrame = (id) => { next.delete(id); now.delete(id); };
};
/** The light stands still from the first frame on. While it moves there is a frame after every other. */
const STILL = () => { let its; Object.defineProperty(window.__XMR_TREE__, 'scene', { get: () => its, set: (scene) => { its = scene; scene.on.light = false; } }); };
/** The slow phone of verify-vitals, whatever the machine: the work that is timed there takes as long here as on the one it was set by.
    Gives back how many times this one is slowed down for that. */
async function slowPhone(ctx, page) {
  const cdp = await throttle(ctx, page), took = [];
  while (took.length < 3) took.push(await page.evaluate(CPU_PROBE));
  const rate = Math.max(1, CPU_THROTTLE * CPU_REF_MS / Math.min(...took));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  return rate;
}
/** `hook`: what the page finds at `window.__XMR_TREE__`, so that it draws without a graphics card, too. `hold` stops the dial at so many eighths
    of the filling and so many million picture points. */
async function open({ w = 1440, h = w < 700 ? PHONE.height : 900, hook = { hold: [2, 0.2] }, record, scripts = true, reduced = false, slow = false, before = [BLIND, FAST, STILL], at = PATH.FUTURE_TREE, within = browser } = {}) {
  const phone = w < 700, ctx = await within.newContext({ viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? PHONE.deviceScaleFactor : 1, javaScriptEnabled: scripts, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(), asked = [];
  LOADS.n++;
  ctx.on('request', (r) => { asked.push(r.url()); LOADS.asked.add(new URL(r.url()).origin); });
  page.on('pageerror', (e) => LOADS.said.push(e.message));
  const expected = typeof record === 'string' ? /^The Tree: Error: record\.json/ : /GPU stall|GL Driver/;
  page.on('console', (m) => { if (/error|warning/.test(m.type()) && !m.location().url.includes('/api/') && !expected.test(m.text())) LOADS.said.push(m.text()); });
  if (hook) await ctx.addInitScript((hook) => { window.__XMR_TREE__ = hook; }, hook);
  for (const script of before) await ctx.addInitScript(script);
  await ctx.route('**/api/**', () => {}); // no feed answers, and so none fails: the site's bar for that would come in the middle of a step, and make the tree smaller
  if (record) await ctx.route('**/tree/record.json', (r) => (typeof record === 'string' ? r.fulfill({ body: record }) : r.fulfill({ json: record })));
  const rate = slow && await slowPhone(ctx, page);
  await page.goto(BASE + at);
  return { ctx, page, asked, rate, tree: () => asked.filter((u) => /\/(life|geometry|parts)-/.test(u)) };
}
const waits = (page, f, arg, timeout = 30_000) => page.waitForFunction(f, arg, { timeout, polling: 25 });
/** The tree stands in the middle of what the bars and panels leave free. */
const fits = (page) => waits(page, () => {
  const { offsetLeft: l, offsetTop: t, offsetWidth: w, offsetHeight: h } = document.querySelector('.t-free'), [x, y] = window.__XMR_TREE__.scene.eye.middle;
  return Math.abs(x - l - w / 2) < 1 && Math.abs(y - t - h / 2) < 1;
});
/** It lives, and all can be done with it. */
const lives = async (page) => { await page.waitForSelector('#record[data-lives]', { state: 'attached' }); await fits(page); };
/** Nothing moves by itself any more, what was set going has arrived, and what went away has faded. */
const calm = (page) => waits(page, () => {
  const { on, stats, wake } = window.__XMR_TREE__.scene;
  if (on.light) { on.light = false; wake(); }
  return !stats().busy && !document.querySelector('.tree').getAnimations({ subtree: true }).some((a) => a instanceof CSSTransition);
});
/** What the page shows, read from its words, and from the scene where there is one. */
const now = (page) => page.evaluate(() => {
  const $ = (s) => document.querySelector(s), text = (s) => $(s)?.textContent.trim() ?? '', s = window.__XMR_TREE__?.scene;
  return {
    date: text('.t-now b'), chip: text('.t-chip'), log: text('#t-log h2'), rows: text('#t-log .t-log'), said: text('.t-sr'), slider: $('[data-rail="era"] .t-thumb')?.getAttribute('aria-valuetext'),
    marked: $('#rec-days [aria-current]')?.dataset.day ?? null, on: text('#rec-limbs [data-on]'), pin: [text('.t-pin .on .k'), text('.t-pin .on .t')], open: [...document.querySelectorAll('.t-panel:not([hidden])')].map((p) => p.id),
    scrolled: Math.round(Math.max(document.scrollingElement.scrollTop, $('main').scrollTop)),
    ...(s && { T: s.clock.T, day: s.clock.day, view: s.view, layers: { ...s.on }, eye: Object.fromEntries(Object.entries(s.eye.at).map(([k, v]) => [k, Math.round(v * 1000) / 1000])) }),
  };
});
/** Waits until the page says it, for as long as it may take, and gives back whether it did. */
const comes = (page, f, arg, ms = 5000) => waits(page, f, arg, ms).then(() => true, () => false);
/** The log, the tables and the words under the title are all at a day. */
const at = (page, T, { F }) => comes(page, ([date, day, log]) => {
  const $ = (s) => document.querySelector(s), marked = $('#rec-days [aria-current]')?.dataset.day ?? null;
  return $('.t-now b').textContent === date && $('#rec-limbs [data-on]').textContent.startsWith(date) && marked === day && ($('#t-log').hidden || $('#t-log h2').innerHTML === log);
}, [dateText(T), T >= F.sea0 && kindOf(F, T) !== 'model' ? String(Math.floor(T)) : null, logOf(F, NOW.M, T).head]);

/* ══ §1 · the record ══════════════════════════════════════════════════════ */

/** An entry that is almost the same. */
const other = (x) => (typeof x === 'number' ? x + 1 : typeof x === 'string' ? `${x}~` : Array.isArray(x) ? [...x.slice(0, -1), other(x.at(-1))] : { ...x, [Object.keys(x)[0]]: other(Object.values(x)[0]) });
const FAULTS = {
  changed: (list, k) => { list[k] = other(list[k]); },
  missing: (list, k) => { if (Array.isArray(list)) list.splice(k, 1); else delete list[k]; },
  misplaced: (list, k, next) => { [list[k], list[next]] = [list[next], list[k]]; },
};
const LISTS = {
  month: (r) => r.hist[TRUNK].m, tag: (r) => r.tags, 'tag of a limb': (r) => Object.values(r.otags).find((x) => x.length > 2), 'older merge': (r) => r.mgx[TRUNK], 'merge of the season': (r) => r.season[TRUNK],
  'commit of the season': (r) => Object.values(r.season).find((x) => x.length > 2 && !x.some(isMerge)),
  'day of chat': (r) => Object.values(r.logs)[0], upgrade: (r) => r.upgrades, 'twig by name': (r) => r.named, story: (r) => r.story, 'note of a day': (r) => r.notes, statement: (r) => r.out, source: (r) => r.roots[0][2], task: (r) => r.tasks,
};
section('§1 · the record — every entry of the mockup\'s, and a fault in any list is found', ({ ok, info }) => {
  const lost = apart(SITE), same = Math.floor(NOW.F.now) === DAY;
  if (same) ok(!lost.length, `the record holds the ${MINE.size} entries of the mockup, each at its place, and none more`, some(lost));
  else ok(lost.length <= [...MINE].filter(over).length / 100, 'a later record: what was over on the mockup\'s day is still in it, but for one in a hundred that was written anew since', some(lost));

  const copies = Object.entries(LISTS).flatMap(([name, list]) => Object.entries(FAULTS).map(([fault, make]) => {
    const r = structuredClone(FIRST), x = list(r), keys = Object.keys(x), k = keys.length >> 1;
    make(x, keys[k], keys[k + 1] ?? keys[k - 1]);
    return { name: `${name} ${fault}`, refused: refusal(r), found: apart(r).length };
  }));
  const missed = copies.filter((c) => !c.refused && !c.found);
  ok(!apart(FIRST).length && !missed.length, `one entry changed, missing or misplaced in each of ${Object.keys(LISTS).length} lists: all ${copies.length} copies are found out`, some(missed.map((c) => c.name)));

  // The page has nothing to hold a record against. It knows the order in time, the sums, and what belongs to what.
  const own = 'month changed|month missing|month misplaced|tag misplaced|tag of a limb misplaced|older merge missing|merge of the season changed|merge of the season missing|merge of the season misplaced|commit of the season changed|commit of the season missing|day of chat changed|upgrade misplaced|statement misplaced'.split('|');
  const more = Object.entries({
    'a part that nobody knows': ['top level: "more"', (r) => { r.more = 1; }], 'an entry from after its part ends': ['tags', (r) => { r.tags.push(['v9', DAY + 2]); }], 'a link that is none': ['out[0]', (r) => { r.out[0][3] = 'javascript:alert(1)'; }],
    'a day of reading that is none': ['readAt', (r) => { r.readAt = '2026-13-14T11:31:12Z'; }], 'no file of ours': ['top level: "schema"', (r) => { delete r.schema; }], 'a season from within a month': ['since', (r) => { r.since = '2026-08-30'; }],
    'a merge that is open by name': ['named', (r) => { r.named.find((x) => x.r === TRUNK && !x.e).n = r.season[TRUNK].find(isMerge)[0]; }],
  }).map(([name, [place, make]]) => { const r = structuredClone(FIRST); make(r); return { name, place, refused: refusal(r) }; });
  const passed = [...copies.filter((c) => own.includes(c.name)), ...more].filter((c) => !c.refused.startsWith(`record.json, ${c.place ?? ''}`));
  ok(!passed.length && !refusal(SITE), `the page's own check stops ${own.length + more.length} of such files and says where the fault is, and the site's record passes it`, some(passed.map((c) => c.name)) + refusal(SITE));
});

/* ══ §2 · a month more ════════════════════════════════════════════════════ */

/** The rows of a table, by what they are called. */
const bands = (html, name) => Object.fromEntries([...html.matchAll(new RegExp(`<(article|details|tr)[^>]* (?:id="${name}-|data-${name}=")([^"]+)".*?</\\1>`, 'gs'))].map(([row, , key]) => [key, row]));
section('§2 · a month more — the last day, the tables and the model\'s border move by themselves', [({ ok }) => {
  const L = told(LATER), to = NOW.last + 31, days = [bands(NOW.html.days, 'day'), bands(L.html.days, 'day')];
  const limb = ({ html }) => plain(bands(html.limbs, 'limb')[TRUNK]).split(' ');
  const more = Object.keys(days[1]).filter((d) => !days[0][d]);
  ok(L.last === to && more.length === 31 && more.includes(String(to)) && Object.keys(days[0]).every((d) => days[1][d]), `the days go on to ${dateText(to)}: 31 more, and each earlier one is still there`, some(more));
  const y = String(yearOf(to)), years = bands(L.html.twelve, 'year'), merges = [NOW, L].map(({ words }) => number(words.stats[2]));
  ok(years[y] && merges[1] === merges[0] + 3 && mergesTable(L.F, L.M, yearOf(to - 1)).map(([, html]) => html).join('').includes('Merge 30 of the new month'), `the years have the three new merges, ${merges.join(' and then ')} in all`, some(Object.keys(years)));
  const commits = ({ F }) => number(/([\d,]+) commits/.exec(plain(dayHead(F, F.now)))[1]);
  ok(L.html.limbs.includes(`<span data-on>${dateText(to)}</span>`) && limb(L).join() !== limb(NOW).join() && commits(L) === commits(NOW) + 10, `the limbs are measured on ${dateText(to)}, with ten commits more on the trunk`, limb(L).join(' '));
  ok(L.html.foot.includes(`datetime="${LATER.readAt}"`) && ['foot', 'real'].every((k) => L.html[k].includes(dateText(to)) && !L.html[k].includes(dateText(NOW.last))), 'the words under the tables and those of what is real name the new day, and nowhere the old one', plain(`${L.html.foot} ${L.html.real}`));
  const wrong = range(L.days).filter((d) => (kindOf(L.F, shown(L, d)) === 'model') !== d > to);
  ok(!wrong.length, 'the model begins the day after it, and not a day earlier or later', some(wrong.map((d) => dateText(d))));
}, async ({ ok }) => {
  const L = told(LATER), { page } = await open({ record: LATER });
  await lives(page);
  const wrong = await page.evaluate((words) => Object.entries(words).filter(([name, html]) => [...document.querySelectorAll(`[data-slot="${name}"]`)].some((slot) => {
    const said = document.createElement('div');
    said.innerHTML = html;
    return said.textContent !== slot.textContent;
  })).map(([name]) => name), L.html);
  const rails = await page.$$eval('.t-thumb', (es) => es.map((e) => e.getAttribute('aria-label') + e.getAttribute('aria-valuemax')));
  ok(!wrong.length && rails[0].endsWith(String(L.F.fut - 2)) && rails[1].includes(dateText(L.F.sea0 + L.F.seaDays - 1)), 'a page that reads it says all of that instead of what its own file has, and its rails go as far', some([...wrong, ...rails]));
  const chips = [];
  for (const d of [NOW.last + 1, L.last, L.last + 1]) chips.push(await page.evaluate((d) => { window.__XMR_TREE__.scene.clock.settle(d); return document.querySelector('.t-chip').textContent; }, d));
  ok(chips.join() === `Recorded day,Recorded day,MODEL · ${L.F.paceYear} pace`, `there ${dateText(NOW.last + 1)} is recorded, and MODEL begins on ${dateText(L.last + 1)}`, chips.join(' · '));
  await page.context().close();
}]);

/* ══ §3 · the picture ═════════════════════════════════════════════════════ */

/** In 255ths of red, green and blue: on average over the picture, and in the square that differs most. The two pages are never further apart
    than .054 and 9.8. The least that a missing limb or a camera turned by a tenth of a degree makes is .102. */
const CLOSE = { mean: 0.08, most: 15 }, POINTS = 0.6;
const unlike = (a, b) => {
  if (a.w !== b.w || a.h !== b.h) return { mean: 255, most: 255 };
  const d = a.squares.map((x, i) => Math.abs(x - b.squares[i]));
  return { mean: d.reduce((x, y) => x + y) / d.length, most: Math.max(...d) };
};
const close = ({ mean, most }) => mean <= CLOSE.mean && most <= CLOSE.most, far = ({ mean, most }) => `${mean.toFixed(4)} and ${most.toFixed(1)}`;

/** The mockup, with the light standing still, and how much of its stage the bar of the days covers. */
async function mockup(within) {
  const page = await (await within.newContext({ viewport: { width: 1440, height: 810 } })).newPage();
  await page.route('**/*', (r) => (r.request().url() === 'http://mockup.test/' ? r.fulfill({ contentType: 'text/html; charset=utf-8', body: MOCKUP }) : r.abort()));
  for (const script of [BLIND, FAST]) await page.addInitScript(script);
  await page.addInitScript((mp) => { window.__treeOpts = { mp, rho: 2 }; }, POINTS);
  await page.goto('http://mockup.test/');
  await page.waitForFunction(() => window.__tree);
  const below = await page.evaluate(() => { document.querySelector('#segMo [data-mo="0"]').click(); return innerHeight - document.querySelector('.time').getBoundingClientRect().top + 10; });
  return { page, below, look: (T, view) => page.evaluate(async ([T, view]) => {
    const { setT, view: go, state, NOW } = window.__tree;
    setT(T);
    go(view, 0);
    while (Math.abs(state().roomK - (view === 'room' || T > NOW ? 1 : 0.42)) > 0.002 || Math.abs(state().sway) > 1e-4) await new Promise((r) => setTimeout(r));
    return new Promise((r) => { window.__look = r; });
  }, [T, view]) };
}
/** Our page with a record, its bars and panels as far from the tree as the mockup's. `move` shifts the eye from where a place puts it. */
async function ours(within, record, below) {
  const { page } = await open({ within, record, hook: { hold: [8, POINTS] } });
  await lives(page);
  // the mockup's picture is 810 px high, and here the header takes its part of the window
  await page.setViewportSize({ width: 1440, height: 900 + 810 - await page.$eval('.t-stage', (e) => e.clientHeight) });
  await page.evaluate((below) => { document.querySelector('.t-free').style.inset = `60px 16px ${below}px`; }, below);
  await fits(page);
  await calm(page);
  return { page, look: (T, view, move = {}) => page.evaluate(async ([T, view, move]) => {
    const { scene } = window.__XMR_TREE__;
    scene.clock.set(T);
    scene.go(view, 0);
    for (const k in move) scene.eye.at[k] += move[k];
    scene.wake();
    while (scene.stats().busy) await new Promise((r) => setTimeout(r));
    return new Promise((r) => { window.__look = r; scene.wake(); });
  }, [T, view, move]) };
}
/** A record without one of its limbs. */
const without = (r, id) => {
  const c = structuredClone(r);
  for (const part of ['repos', 'saplings']) c[part] = c[part].filter((x) => x.id !== id);
  for (const part of ['hist', 'otags', 'season', 'mg', 'mgx']) delete c[part][id];
  c.named = c.named.filter((x) => x.r !== id);
  for (const at in c.story) if (at.startsWith(`${id}:`)) delete c.story[at];
  return c;
};

section('§3 · the picture — beside the mockup\'s, from five places on three days', async ({ ok, info }) => {
  // A browser draws one page after the other. Two of them draw both at once, and hold nobody else up.
  const [one, two] = (await Promise.all([launchChromium(), launchChromium()])).map(({ browser }) => browser);
  const theirs = await mockup(one), mine = await ours(two, FIRST, theirs.below), last = parseTime(FIRST.readAt), seen = {};
  for (const T of [dayOf(2016, 7, 1), dayOf(2019, 11, 30), last]) {
    const apart = {};
    for (const view of ['tree', 'room', 'crown', 'roots', 'top']) {
      const [a, b] = await Promise.all([theirs.look(T, view), mine.look(T, view)]);
      if (T === last && view === 'tree') seen.tree = a;
      apart[view] = unlike(a, b);
    }
    ok(Object.values(apart).every(close), `${dateText(T)}: the whole tree, the room ahead, the crown, the roots and from above`, Object.entries(apart).filter(([, x]) => !close(x)).map(([view, x]) => `${view}: ${far(x)}`).join(' · '));
    info(Object.entries(apart).map(([view, x]) => `${view} ${far(x)}`).join(' · '));
  }
  // The measure itself: a camera that is a tenth of a degree off, and a tree without its smallest limb.
  const shifted = unlike(seen.tree, await mine.look(last, 'tree', { yaw: 0.002 }));
  await mine.page.context().close();
  const cut = await ours(two, without(FIRST, 'ccs'), theirs.below), missing = unlike(seen.tree, await cut.look(last, 'tree'));
  ok(!close(shifted) && !close(missing), 'the measure tells a camera that is a tenth of a degree off, and a tree without its smallest limb', `${far(shifted)} · ${far(missing)}`);
  info(`a camera a tenth of a degree off ${far(shifted)} · without the smallest limb ${far(missing)}`);
  await Promise.all([one.close(), two.close()]);
});

/* ══ §4 · the days ════════════════════════════════════════════════════════ */

/** What is counted, in words such as "about 5,648 commits · 3,012 merges" or "5,648 commits by the day shown". */
const counts = (words) => { const [, about, commits, , merges] = /(about )?([\d,]+) commits? (· ([\d,]+) merges?|by )/.exec(words) ?? []; return { about: Boolean(about), commits: number(commits), merges: number(merges) }; };
const SHAPE = growTree(NOW.F, NOW.M, 0.5, 1), PLACES = placesOf(NOW.F, SHAPE), THINGS = openThings(NOW.F, SHAPE, PLACES, {}), BOXES = openBoxes(NOW.F, NOW.M, SHAPE);
section('§4 · the days — MODEL on each after the last recorded one and on none before, and what is counted until each', [({ ok }) => {
  const { F, M, last, days, words, html } = NOW, trunk = THINGS.of('l', 0);
  const wrong = range(days).filter((d) => {
    const T = shown(NOW, d), said = [dayHead(F, T), logOf(F, M, T).head, BOXES.html(BOXES.of(trunk, T, 2), 2), BOXES.words(BOXES.of(trunk, T, 2))];
    return said.some((s) => /MODEL/.test(s) !== d > last) || (d > last && logOf(F, M, T).rows.length);
  });
  ok(!wrong.length, `on each of ${days} days the words under the title, the log and a box on the tree say it after ${dateText(last)} and not before, and then the log has no entry`, some(wrong.map((d) => dateText(d))));
  ok(!/MODEL/.test(Object.values(html).join('')) && words.real[1].includes(`Past ${dateText(last)} nothing is recorded`), 'the static page, which stands on the last recorded day, says it nowhere, and says what a model is');

  // Counted here from the lists alone. The commits before the season are known only by month: within one the page says "about", and at its end it has the history's sum.
  const months = Object.values(SITE.hist).flatMap((h) => h.m), before = (m) => months.reduce((n, [i, c, g]) => n + (i < m ? c + g : 0), 0), until = (list, d) => list.filter((t) => t < d + 1).length;
  const merged = MERGES.map(([t]) => t), dated = Object.values(SITE.season).flat().flatMap((x) => (isMerge(x) ? [...x[5], x[1]] : [x[1]])).filter((t) => t >= SEA0), repos = F.limbs.flatMap((L, i) => (SITE.hist[L.id] ? [THINGS.of('l', i)] : []));
  const off = range(days).filter((d) => {
    const T = shown(NOW, d), e = Math.min(d, last), m = monthOf(e), all = counts(plain(dayHead(F, T))), each = repos.map((x) => counts(BOXES.words(BOXES.of(x, T, 1)))).filter((x) => x.commits);
    const right = e >= SEA0 ? all.commits === before(monthOf(SEA0)) + until(dated, e) : monthOf(e + 1) > m ? all.commits === before(m + 1) : all.commits >= before(m) && all.commits <= before(m + 1);
    return !right || all.merges !== until(merged, e) || each.reduce((n, x) => n + x.commits, 0) !== all.commits || [all, ...each].some((x) => x.about !== e < SEA0);
  });
  ok(!off.length, `on each day the words under the title have the merges that the record lists until its end, ${fmt(merged.length)} on the last, and its commits, and so have the boxes of the limbs together. Before the season, where commits are known only by month, they say "about"`, some(off.map((d) => `${dateText(d)}: ${plain(dayHead(F, shown(NOW, d)))}`), 3));
}, async ({ ok }) => {
  const { F, last, html } = NOW, { page } = await open(), limbs = Object.keys(bands(html.limbs, 'limb')).map((id) => F.limbs.find((L) => L.id === id)), long = (L, T) => Math.round(grown(L, Math.min(T, L.stop)));
  await lives(page);
  const goes = async (...times) => {
    for (const T of times) {
      await page.evaluate((T) => window.__XMR_TREE__.scene.clock.set(T), T);
      if (!await at(page, T, NOW)) return 'the page does not follow';
    }
    return page.evaluate(() => [document.querySelector('.t-tally').textContent, ...[...document.querySelectorAll('#rec-limbs [data-limb]')].map((row) => `${row.querySelector('td span').textContent}${row.matches('[data-yet]') ? ' not yet' : ''}`)].join(' | '));
  };
  // Days on which a length that followed the hour would be another one in the evening than in the morning.
  const turns = (d) => (limbs.some((L) => long(L, d + 0.02) !== long(L, d + 0.97)) ? d : turns(d + 1)), odd = [];
  for (const d of [turns(805), SEA0 - 1, SEA0, last]) {
    const T = shown(NOW, d), want = [/<p class="t-tally">(.*?)<\/p>/.exec(dayHead(F, T))[1].replace(/<[^>]*>/g, ''), ...limbs.map((L) => `${long(L, T)}${d < Math.floor(L.born) ? ' not yet' : ''}`)].join(' | ');
    for (const says of [await goes(d - 0.5, d + 0.02), await goes(d + 1.5, d + 0.97)]) if (says !== want) odd.push(`${dateText(d)}: ${says} and not ${want}`);
  }
  ok(!odd.length, 'the page says the same sums and lengths of a day whether one comes to it from the day before or from the day after', some(odd, 2));
  await page.context().close();
}, async ({ ok }) => {
  const { page } = await open(), { last, days } = NOW;
  await lives(page);
  await page.click('[data-open="log"]');
  const wrong = await page.evaluate(([last, days]) => {
    const { clock } = window.__XMR_TREE__.scene, said = () => [document.querySelector('.t-chip'), ...document.querySelectorAll('.t-thumb')].map((e) => e.getAttribute('aria-valuetext') ?? e.textContent), wrong = [];
    for (let d = 0; d < days; d++) {
      clock.settle(d);
      if (said().some((s) => /MODEL/.test(s) !== d > last)) wrong.push(d);
    }
    return wrong;
  }, [last, days]);
  ok(!wrong.length, `on the page, too: the words under the title and both rails, on each of ${days} days`, some(wrong.map((d) => dateText(d))));
  /** The parts of the page that a reader sees MODEL in on a day, once all of them are at it. */
  const where = async (d) => {
    const T = shown(NOW, d);
    await page.evaluate((d) => window.__XMR_TREE__.scene.clock.settle(d), d);
    if (!await at(page, T, NOW) || !await comes(page, (date) => document.querySelector('.t-sr').textContent.startsWith(date), dateText(T))) return 'the page does not follow';
    await calm(page);
    return page.evaluate(() => {
      const parts = { '.t-head': 'title', '#t-log': 'log', '.t-sr': 'read out', '.t-labels': 'boxes', '#rec-limbs': 'limbs' }, found = new Set(), texts = document.createTreeWalker(document.querySelector('.tree'), NodeFilter.SHOW_TEXT);
      while (texts.nextNode()) {
        const e = texts.currentNode.parentElement;
        if (/MODEL/.test(texts.currentNode.data) && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) found.add(parts[Object.keys(parts).find((s) => e.closest(s))] ?? e.className);
      }
      const boxes = [...document.querySelectorAll('.t-box.on')];
      if (found.has('boxes') && !boxes.every((e) => e.querySelector('.model'))) found.add('but not each box');
      return [...found].sort().join();
    });
  };
  const said = {};
  for (const d of [805, NOW.F.sea0 - 1, NOW.F.sea0, last, last + 1, days - 1]) said[d] = await where(d);
  const odd = Object.entries(said).filter(([d, s]) => s !== (d > last ? 'boxes,limbs,log,read out,title' : ''));
  ok(!odd.length, 'on the last recorded day and three before it no part of the page says it. On the first and the last day after it the title, the log, the read-out, each box and the lengths of the limbs do', odd.map(([d, s]) => `${dateText(+d)}: ${s || 'nowhere'}`).join(' · '));
  await page.context().close();
}]);

/* ══ §5 · the making ══════════════════════════════════════════════════════ */

/** Every task over 50 ms, with its start. */
const LONG = () => {
  window.__long = [];
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push([e.startTime, e.duration]))).observe({ type: 'longtask', buffered: true });
};
section('§5 · the making — no task over 50 ms on the slow phone', async ({ ok, info }) => {
  const run = async () => {
    const { page, rate } = await open({ w: PHONE.width, slow: true, before: [BLIND, LONG] });
    await lives(page);
    const got = await page.evaluate(async () => {
      const [{ startTime, duration }] = performance.getEntriesByName('tree'), nap = (ms) => new Promise((r) => setTimeout(r, ms)), end = performance.now();
      await new Promise((r) => { setTimeout(() => { for (const t = performance.now(); performance.now() - t < 80;); r(); }); });
      for (let i = 0; i < 100 && !window.__long.some(([t, ms]) => t >= end && ms >= 80); i++) await nap(20);
      const long = (from, to) => window.__long.filter(([t, ms]) => t + ms > from && t < to).map(([t, ms]) => `${Math.round(ms)} ms, ${Math.round(t - from)} ms after the start`);
      return { made: Math.round(duration), took: Math.round(end - startTime), own: long(startTime, end), probe: window.__long.some(([t, ms]) => t >= end && ms >= 80) };
    });
    await page.context().close();
    return { ...got, rate };
  };
  // The machine that runs this has other work too: the page's own is what the quietest of three loads takes.
  const runs = [];
  do runs.push(await run()); while (runs.at(-1).own.length && runs.length < 3);
  const { made, took, own, probe, rate } = runs.at(-1);
  ok(!own.length && probe, 'from the start of the tree until all can be done with it no task holds the page for more than 50 ms, and one of 80 ms, made on purpose, is seen', runs.map((r) => some(r.own)).join(' | '));
  info(`the tree was made in ${made} ms, and lived after ${took}. Drawing it is left out. To be the slow phone of verify-vitals this machine is slowed down ${rate.toFixed(1)} times`);
}, { alone: true });

/* ══ §6 · at rest ═════════════════════════════════════════════════════════ */

/** How many drawings are asked for in so many ms, from what is done first. */
const drawn = (page, ms = 2000, first = () => {}) => page.evaluate(`(async () => { const n = window.__drawn; (${first})(); await new Promise((r) => setTimeout(r, ${ms})); return window.__drawn - n; })()`);
/** Another address, without a new document. */
const goes = (page, to) => page.evaluate((to) => { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')); }, to);
section('§6 · at rest — no frame while nobody looks or nothing moves, and the context is given back', async ({ ok }) => {
  // From another page of the site. With a query it is made by the script alone, so the address may change at once.
  const { page } = await open({ at: `${PATH.ABOUT_TERMS}?a`, before: [BLIND, FAST] }), idle = (page) => comes(page, () => !window.__XMR_TREE__.scene.stats().busy), quiet = {}, again = {};
  await page.waitForSelector('h1#page-title');
  await goes(page, PATH.FUTURE_TREE);
  await lives(page);
  const moving = await drawn(page, 200);
  for (const [name, away, back] of [
    ['the tab is hidden', () => { for (const [k, v] of [['hidden', true], ['visibilityState', 'hidden']]) Object.defineProperty(document, k, { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); },
      () => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); }],
    ['the tree is out of view', () => { document.querySelector('main').scrollTop = 2000; }, () => { document.querySelector('main').scrollTop = 0; }],
    ['nothing moves', () => { window.__XMR_TREE__.scene.on.light = false; }, () => { window.__XMR_TREE__.scene.clock.settle(3000); }],
  ]) {
    await page.evaluate(away);
    await idle(page);
    quiet[name] = await drawn(page);
    again[name] = await drawn(page, 300, back);
  }
  ok(moving && Object.values(quiet).every((n) => !n), `no frame in two seconds while ${Object.keys(quiet).join(', or while ')}`, JSON.stringify({ moving, ...quiet }));
  ok(Object.values(again).every(Boolean), 'and it draws again when it is seen, or shows another day', JSON.stringify(again));

  await page.evaluate(() => { const { scene } = window.__XMR_TREE__; scene.on.light = true; scene.wake(); });
  await goes(page, PATH.ABOUT_TERMS);
  await page.waitForSelector('.t-stage', { state: 'detached' });
  const left = [await page.evaluate(() => window.__contexts.map((gl) => gl.isContextLost()).join()), await drawn(page, 300), await page.evaluate(() => document.querySelectorAll('.t-gl').length)];
  ok(left.join(' ') === 'true 0 0', 'when the reader goes to another page, its one context is lost, and nothing is drawn', left.join(' · '));
  await page.context().close();
});

/* ══ §7 · the still ═══════════════════════════════════════════════════════ */

const SAVES = () => Object.defineProperty(navigator, 'connection', { value: { saveData: true, addEventListener() {}, removeEventListener() {} } });
const OLD = () => { delete window.WebGL2RenderingContext; };
/** A browser that says so when only the processor could draw. Not every one does. */
const NO_CARD = () => { const open = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, how) { return how?.failIfMajorPerformanceCaveat ? null : open.call(this, kind, how); }; };
/** The still stands there, and nothing over it. */
const isStill = (page) => page.evaluate(() => {
  const e = document.querySelector('.t-still'), { width, height } = e.getBoundingClientRect(), stage = document.querySelector('.t-stage');
  return e.naturalWidth > 500 && e.checkVisibility({ opacityProperty: true }) && height >= stage.clientHeight * 0.5 && width >= innerWidth * 0.5 && !document.querySelector('.t-gl, .t-hit, .t-labels') ? '' : `${e.naturalWidth}, ${width} × ${height}`;
});
/** The day is set with a button and on the rail, and all that follows it does. */
async function setsDay(page) {
  const seen = [], follows = async () => {
    const day = await page.$eval('[data-rail="era"] .t-thumb', (e) => +e.getAttribute('aria-valuenow')), T = shown(NOW, day), length = Math.round(grown(NOW.F.limbs[0], T));
    seen.push(day);
    return await at(page, T, NOW) && await comes(page, (n) => document.querySelector('#rec-limbs [data-limb] td span').textContent === n, String(length));
  };
  await page.click('[data-open="log"]');
  await page.click('[data-step="-1"]');
  const button = await follows();
  await page.click('[data-rail="era"]', { position: { x: 90, y: 12 } });
  return button && await follows() && seen[0] === NOW.last - 1 && seen[1] < NOW.F.sea0 ? '' : `stops at ${seen.join(' and ')}`;
}
section('§7 · the still — where the tree cannot live nothing of it is asked for, and the day can be set', [async ({ ok }) => {
  const ways = { 'reduced motion': { reduced: true }, 'saved data': { before: [SAVES] }, 'a browser without WebGL2': { before: [OLD] }, 'no graphics card': { hook: null, before: [NO_CARD] } }, asked = {}, still = {}, day = {};
  await Promise.all(Object.entries(ways).map(async ([name, how]) => {
    const { page, tree } = await open(how);
    await page.waitForSelector('.t-stage[data-app="still"]');
    [still[name], day[name], asked[name]] = [await isStill(page), await setsDay(page), some(tree())];
    await page.context().close();
  }));
  const bad = (all, good = '') => Object.entries(all).filter(([, x]) => x !== good).map(([name, x]) => `${name}: ${x}`).join(' · ');
  ok(!bad(still), `with ${Object.keys(ways).join(', with ')}: the still stands there, and no canvas over it`, bad(still));
  ok(!bad(asked, '0: '), 'neither the scene nor its geometry is asked for', bad(asked, '0: '));
  ok(!bad(day), 'a button and the rail set the day all the same, and the log, the tables and the lengths of the limbs follow it', bad(day));

  // And where it lived, and lives no more.
  const { page, tree } = await open();
  await lives(page);
  const scripts = new Set(tree().map((u) => /(life|geometry|parts)-/.exec(u)[1]));
  await page.evaluate(() => window.__contexts[0].getExtension('WEBGL_lose_context').loseContext());
  await page.waitForSelector('.t-stage[data-app="still"]');
  const after = [await isStill(page), await setsDay(page)].filter(Boolean);
  ok(!after.length && scripts.has('life'), 'a tree whose context is lost gives way to the still, and the day can still be set. Only a living tree asks for its scripts', [...after, ...scripts].join(' · '));
  await page.context().close();
}, async ({ ok }) => {
  const { page } = await open({ hook: {}, before: [BLIND, FAST, () => { window.__ms = 16; }] }), frames = (ms) => page.evaluate((ms) => { window.__ms = ms; }, ms);
  const drawn = () => page.evaluate(() => { const { grains, w, h, dial } = window.__XMR_TREE__.scene.stats(); return [dial, grains, w * h]; }), dial = (to) => comes(page, (to) => window.__XMR_TREE__.scene.stats().dial === to, to);
  await lives(page);
  const full = await drawn();
  await frames(40);
  const slow = await dial(0.5), thin = await drawn(), lived = await page.$eval('.t-stage', (e) => e.dataset.app);
  await frames(16);
  const fast = await dial(1), again = await drawn();
  ok(full[0] === 1 && slow && lived === 'scene' && thin[1] < full[1] * 0.5 && thin[2] < full[2] * 0.5 && fast && again.join() === full.join(), 'where frames come slowly less than half the grains and picture points are drawn, and all of them when they come fast again', [full, thin, again].map((x) => x.join(' ')).join(' · '));
  await frames(250);
  const ends = await page.waitForSelector('.t-stage[data-app="still"]', { timeout: 5000 }).then(() => isStill(page), () => 'it goes on');
  ok(!ends, 'a tree at its thinnest that still takes a quarter of a second for each frame gives way to the still', ends);
  await page.context().close();
}, async ({ ok }) => {
  const { page, tree } = await open({ record: '{"schema":1}' });
  await page.waitForEvent('console', { predicate: (m) => m.text().startsWith('The Tree:') });
  const words = await page.evaluate(() => ({ days: document.querySelectorAll('#rec-days [data-day]').length, waits: document.querySelectorAll('.t-wait').length, still: document.querySelector('.t-still').checkVisibility(), app: document.querySelector('.t-stage').dataset.app ?? 'none' }));
  ok(words.days === Object.keys(bands(NOW.html.days, 'day')).length && !words.waits && words.still && words.app === 'none' && !tree().length, 'a record that breaks the check leaves the still and the words of the static page as they are', JSON.stringify(words));
  await page.context().close();
}]);

/* ══ §8 · without scripts ═════════════════════════════════════════════════ */

section('§8 · without scripts — the still, the key and the four tables, at two widths', [PHONE.width, 1440].map((w) => async ({ ok }) => {
  const { page } = await open({ w, scripts: false }), { html } = NOW;
  const has = await page.evaluate(() => {
    const seen = (s) => [...document.querySelectorAll(s)].filter((e) => { const { width, height } = e.getBoundingClientRect(); return width > 20 && height > 8 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); }).length;
    for (const fold of document.querySelectorAll('#record details')) fold.open = true;
    return { still: document.querySelector('.t-still').naturalWidth > 0 && seen('.t-still'), key: seen('#record .t-key > *'), days: seen('#rec-days [data-day]'), years: seen('#rec-years [data-year]'), limbs: seen('#rec-limbs [data-limb]'), roots: seen('#rec-roots article'), on: document.querySelector('#rec-days [aria-current]')?.dataset.day, wide: document.documentElement.scrollWidth - innerWidth };
  }), asked = await page.evaluate(() => performance.getEntriesByType('resource').map((e) => (e.name === document.querySelector('.t-still').currentSrc ? 'the still shown' : e.name === document.querySelector('.n-door img').currentSrc ? 'the door' : e.name.split('.').at(-1))).filter((s) => /css|webp|still|door/.test(s)).sort().join());
  const want = { still: 1, key: count(keyRows(''), /<li/g), days: count(html.days, /data-day=/g), years: count(html.twelve, /data-year=/g), limbs: count(html.limbs, /data-limb=/g), roots: count(html.roots, /<article/g), on: String(NOW.last), wide: 0 };
  ok(JSON.stringify(has) === JSON.stringify(want), `${w} px: the still, the key's ${want.key} rows, ${want.days} days, ${want.years} years, ${want.limbs} limbs and ${want.roots} roots are there to be seen, and the last recorded day is marked`, `${JSON.stringify(has)} and not ${JSON.stringify(want)}`);
  const others = readdirSync(new URL('dist', import.meta.url), { recursive: true }).filter((f) => f.endsWith('.html') && `/${f}` !== `${PATH.FUTURE_TREE}/index.html` && file(`dist/${f}`).includes('as="image"'));
  // the stylesheets first: the still shows once they are there, and a browser has six connections for all that a page needs
  const order = [...file(`dist${PATH.FUTURE_TREE}/index.html`).split('</head>')[0].matchAll(/<link rel="preload"[^>]* as="(\w+)"/g)].map(([, as]) => as).join();
  ok(asked === 'css,css,the door,the still shown' && order === 'style,style,image,image,font,font,font' && !others.length, `${w} px: the head of the page's file asks for the two stylesheets, then for the still that fits, before the fonts and each of them once. Further down only the door has a picture, and no other file asks for a still`, some([asked, order, ...others]));
  await page.context().close();
}));

/* ══ §9 · the use ═════════════════════════════════════════════════════════ */

/** Until nothing moves any more. With the light on something always does. */
const rests = (page) => waits(page, () => { const { on, stats } = window.__XMR_TREE__.scene; return on.light || !stats().busy; });
/** What of it is otherwise now. */
const changes = (is, was) => Object.keys(is).filter((k) => JSON.stringify(is[k]) !== JSON.stringify(was[k])).map((k) => `${k} from ${JSON.stringify(was[k])} to ${JSON.stringify(is[k])}`).join(', ') || 'nothing changes';
/** Does one thing after the other. What a step leads to is held against what was there before it. Gives back the steps that failed. */
async function does(page, steps) {
  const failed = [];
  for (const [name, act, holds] of steps) {
    const was = await now(page);
    await act();
    await rests(page);
    let is = await now(page);
    for (let i = 0; i < 40 && !holds(is, was); i++) { await page.waitForTimeout(25); is = await now(page); }
    if (!holds(is, was)) failed.push(`${name}: ${changes(is, was)}`);
  }
  return failed;
}
const moved = (...axes) => (is, was) => !is.view && Object.keys(is.eye).every((k) => (Math.abs(is.eye[k] - was.eye[k]) > 1e-3) === axes.includes(k));
/** It went on by so many days, or stands on this one. */
const by = (n) => (is, was) => is.day === was.day + n, on = (day) => (is) => is.day === day;
/** A thing of this kind is picked, and read out. */
const picks = (kind) => (is) => kind.test(is.pin[0]) && is.said.startsWith(is.pin[0].replace(/(merged|closed|open|draft|maintained|dormant)$/, '')) && is.said.includes(is.pin[1]);
const LIMB = /^(Trunk|Limb|Bough)/, TWIG = /^(Dotted twig|Twig)/, ROOT = /^Root/, MOTES = /^Motes/;
/** Where on the trunk nothing else is near enough to be picked instead: as far as can be from each ring and hoop. */
const BARE = (() => {
  const { F } = NOW, rings = [...F.tags.map((t) => ['t', t.id]), ...F.upgrades.map((u) => ['u', u.id])].map((x) => THINGS.at(THINGS.of(...x), F.now));
  const places = range(60, (i) => PLACES.along(0, 120 + i * 5)).map((p) => [p, Math.min(...rings.map((q) => Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z)))]);
  return places.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
})();

/** What the buttons do, however they are pressed. The places stand elsewhere on a phone. */
const buttons = (page, press, places) => {
  const layer = (name, to) => [`${name} ${to ? 'on' : 'off'}`, () => press(`[data-layer="${name}"][data-to="${to}"]`), (is) => is.layers[name] === Boolean(to)];
  const panels = (names) => names.flatMap((id) => [[id, () => press(`[data-open="${id}"]`), (is) => is.open.includes(`t-${id}`)]]);
  return {
    layers: [...panels(['view']), ...['light', 'room', 'talk', 'boxes'].map((x) => layer(x, 0)), ...['room', 'talk', 'boxes'].map((x) => layer(x, 1))],
    places: ['room', 'crown', 'lab', 'roots', 'top', 'tree'].map((view) => [view, () => press(`${places} [data-view="${view}"]`), (is, was) => is.view === view && JSON.stringify(is.eye) !== JSON.stringify(was.eye)]),
    zoom: [['nearer', () => press('[data-zoom="1.6"]'), (is, was) => is.eye.d < was.eye.d * 0.7], ['farther', () => press('[data-zoom="0.625"]'), (is, was) => is.eye.d > was.eye.d * 1.4]],
    days: [['a day back', () => press('[data-step="-1"]'), by(-1)], ['a day on', () => press('[data-step="1"]'), by(1)], ['the first day of the model', () => press('[data-step="1"]'), (is) => is.day === NOW.last + 1 && is.chip.startsWith('MODEL')], ['latest', () => press('[data-latest]'), (is) => is.T === NOW.F.now]],
    panels: [...panels(['key', 'log', 'src']), ['a root from the sources', () => press('#t-src [data-go]'), (is) => picks(ROOT)(is) && is.view === 'roots']],
  };
};
/** It grows from 2014 up to the last recorded day, a year each second, and rests there. It plays on and back, and stops when it is told to: a week each
    second there, for a press that comes when the end is reached would start it anew. Left alone it goes on to the end of the room ahead, and back to
    the first day. */
async function plays(page, press) {
  const T = () => page.evaluate(() => window.__XMR_TREE__.scene.clock.T), failed = [];
  const stands = (day, ms) => comes(page, (day) => (day === null || window.__XMR_TREE__.scene.clock.T === day) && !document.querySelector('[data-time][aria-pressed="true"]') && document.querySelector('[data-time="play"] span').textContent === 'Play', day, ms);
  const ends = async (way, day) => {
    const there = await stands(day, 20_000);
    await rests(page);
    if (!there || await T() !== day) failed.push(`${way} rests at ${await T()} and not at ${day}`);
  };
  await press('[data-time="grow"]');
  if (!await comes(page, () => window.__XMR_TREE__.scene.clock.T < 1500)) failed.push('it does not begin in 2014');
  await press('[data-speed="365.25"]');
  await ends('grow', NOW.F.now);
  await press('[data-speed="7"]');
  for (const [way, holds] of [['play', (a, b) => b > a + 1], ['back', (a, b) => b < a - 1]]) {
    const from = await T();
    await press(`[data-time="${way}"]`);
    if (!await comes(page, ([from, back]) => (window.__XMR_TREE__.scene.clock.T - from) * (back ? -1 : 1) > 5, [from, way === 'back'])) failed.push(`${way} does not run`);
    await press(`[data-time="${way}"]`);
    const still = await stands(null), stops = await T();
    if (still) await rests(page);
    if (!still || !holds(from, stops) || await T() !== stops) failed.push(`${way} does not stop`);
  }
  await press('[data-speed="365.25"]');
  await press('[data-latest]');
  for (const [way, day] of [['play', NOW.F.fut - 2], ['back', 0]]) {
    await press(`[data-time="${way}"]`);
    await ends(way, day);
  }
  await press('[data-latest]');
  return failed;
}

/** Goes there with Tab, and back with Shift and Tab. */
async function tabTo(page, selector) {
  for (let i = 0; i < 90; i++) {
    const way = await page.evaluate((selector) => {
      const el = [...document.querySelectorAll(selector)].find((e) => e.checkVisibility({ visibilityProperty: true })), has = document.activeElement;
      return el === has ? '' : el && has.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING ? 'Tab' : 'Shift+Tab';
    }, selector);
    if (!way) return;
    await page.keyboard.press(way);
  }
  throw new Error(`the keyboard does not get to ${selector}`);
}
/** How high a part of the stage is, such as the strip with the keys, and what it covers. */
const covers = (page, part) => page.evaluate((part) => {
  const own = document.querySelector(part), k = own.getBoundingClientRect(), meets = (b) => b.left < k.right && b.right > k.left && b.top < k.bottom && b.bottom > k.top;
  return { high: k.height, over: [...document.querySelectorAll('.t-box.on, .t-panel:not([hidden]), .t-rail, .t-time')].filter((e) => e !== own && meets(e.getBoundingClientRect())).map((e) => e.id || e.textContent.slice(0, 40)) };
}, part), strip = (page) => covers(page, '.t-keys');

section('§9 · by keyboard alone, by touch alone, and with a mouse', [async ({ ok }) => {
  const { page } = await open({ before: [BLIND, FAST] });
  await lives(page);
  const key = (k) => page.keyboard.press(k), keys = (list) => list.map(([k, holds]) => [k, () => key(k), holds]), to = (selector) => tabTo(page, selector);
  const press = async (selector) => { await to(selector); await key('Enter'); }, B = buttons(page, press, '.t-stops');
  let failed = await does(page, B.layers);
  ok(!failed.length, 'keyboard: the room ahead, the motes, the boxes and the light go off, and on again', failed.join(' · '));
  await key('Escape');
  await to('.t-hit');
  failed = await does(page, keys([['d', moved('yaw')], ['w', moved('pitch')], ['Shift+D', moved('x', 'z')], ['Shift+W', (is, was) => is.eye.y !== was.eye.y && is.eye.yaw === was.eye.yaw], ['+', (is, was) => is.eye.d < was.eye.d * 0.7], ['-', (is, was) => is.eye.d > was.eye.d * 1.4], ['0', (is) => is.view === 'tree']]));
  failed.push(...await does(page, [...B.zoom, ...B.places]));
  ok(!failed.length, 'keyboard: it turns, tilts, slides, comes nearer and goes, and the six places are reached', failed.join(' · '));

  await to('.t-hit');
  failed = await does(page, keys([['ArrowLeft', by(-1)], ['ArrowRight', by(1)], ['Shift+ArrowLeft', by(-7)], ['PageDown', by(-30)], ['PageUp', by(30)], ['Home', (is) => is.T === 0], ['End', (is) => is.T === NOW.F.now]]));
  failed.push(...await does(page, B.days));
  const { sea0, seaDays, fut } = NOW.F;
  for (const [rail, ends] of [['era', [0, fut - 2]], ['sea', [sea0, sea0 + seaDays]]]) {
    await to(`[data-rail="${rail}"] .t-thumb`);
    failed.push(...await does(page, keys([['Home', on(ends[0])], ['ArrowRight', by(1)], ['PageUp', by(30)], ['ArrowLeft', by(-1)], ['End', on(ends[1])]])));
  }
  failed.push(...await does(page, [B.days.at(-1)]), ...await plays(page, press));
  ok(!failed.length, 'keyboard: the day goes on and back by keys, by the buttons and on both rails, and the tree grows from 2014, plays on to its end and back to the first day', failed.join(' · '));

  await to('.t-hit');
  failed = await does(page, keys([['l', picks(LIMB)], ['l', (is, was) => picks(LIMB)(is) && is.pin[1] !== was.pin[1]], ['Shift+L', (is, was) => picks(LIMB)(is) && is.pin[1] !== was.pin[1]], ['t', picks(TWIG)], ['r', picks(ROOT)], ['m', picks(MOTES)], ['Escape', (is) => !is.pin[0]]]));
  for (const id of ['key', 'log']) await press(`[data-open="${id}"]`);
  await to('.t-hit');
  for (const k of ['0', 't']) { await key(k); await rests(page); }
  const { high, over } = await strip(page);
  ok(high > 20 && !over.length, 'keyboard: the strip with the keys is there, and covers neither what is picked nor a panel', `${high} px high, over ${over.join(', ') || 'nothing'}`);
  for (const id of ['key', 'log']) await press(`[data-open="${id}"]`);
  await to('.t-hit');
  await key('Tab');
  if (!await page.evaluate(() => document.activeElement.matches('.t-pin a[href^="https://"]'))) failed.push('the link of what is picked does not come next');
  failed.push(...await does(page, B.panels));
  await press('a[href="#record"]');
  failed.push(...await does(page, [['up from a table', () => press('#rec-days .rl .go'), (is) => is.pin[0] && is.scrolled === 0 && is.said.includes(is.pin[1])]]));
  if (!await page.evaluate(() => document.activeElement.matches('.t-hit'))) failed.push('the focus does not go up with it');
  ok(!failed.length, 'keyboard: a limb, a twig, a root and motes are picked and read out, from the tree, the sources and the tables, and let go', failed.join(' · '));
  await page.context().close();
}, async ({ ok }) => {
  const { page, ctx } = await open({ w: PHONE.width, before: [BLIND, FAST] }), cdp = await ctx.newCDPSession(page);
  await lives(page);
  const press = (selector) => page.tap(selector), touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
  /** Fingers from here to there, in twelve steps. */
  const drag = (from, to) => async () => {
    await touch('touchStart', from);
    for (let k = 1; k <= 12; k++) { await touch('touchMove', from.map(([x, y], i) => [x + (to[i][0] - x) * k / 12, y + (to[i][1] - y) * k / 12])); await page.waitForTimeout(16); }
    await touch('touchEnd', []);
  };
  const B = buttons(page, press, '.t-places'), top = () => page.evaluate(() => { document.scrollingElement.scrollTop = 0; });
  let failed = await does(page, [...B.layers, ...B.places]);
  ok(!failed.length, 'touch: the room ahead, the motes, the boxes and the light go off and on, and the six places are reached', failed.join(' · '));
  await press('[data-close="view"]');

  failed = await does(page, [
    ['a finger across', drag([[195, 420]], [[320, 430]]), (is, was) => moved('yaw', 'pitch')(is, was) && !is.scrolled],
    ['two fingers apart', drag([[170, 400], [220, 400]], [[110, 400], [280, 400]]), (is, was) => is.eye.d < was.eye.d * 0.7 && !is.scrolled],
    ['two fingers along', drag([[150, 400], [230, 400]], [[190, 360], [270, 360]]), (is, was) => is.eye.y < was.eye.y - 1 && Math.abs(is.eye.d / was.eye.d - 1) < 0.02 && !is.scrolled], ...B.zoom,
  ]);
  if (await page.evaluate(() => visualViewport.scale) !== 1) failed.push('the page itself was zoomed');
  ok(!failed.length, 'touch: one finger across turns, two slide and pinch, and the buttons come nearer and go', failed.join(' · '));

  const rail = async (name, f) => { const { x, y, width, height } = await page.locator(`[data-rail="${name}"]`).boundingBox(); return [x + width * f, y + height / 2]; }, near = (day) => (is) => Math.abs(is.T - day) < 60, { sea0, seaDays, fut } = NOW.F;
  const a = await rail('era', 0.3), b = await rail('era', 0.5), c = await rail('sea', 0.4);
  failed = await does(page, [...B.days, ['a tap on the long rail', () => page.touchscreen.tap(...a), near(0.3 * fut)], ['a finger along it', drag([a], [b]), near(0.5 * fut)], ['a tap on the short rail', () => page.touchscreen.tap(...c), (is) => Math.abs(is.T - sea0 - 0.4 * seaDays) < 2], B.days.at(-1)]);
  failed.push(...await plays(page, press));
  ok(!failed.length, 'touch: the day goes on and back by the buttons and on both rails, and the tree grows from 2014, plays on to its end and back to the first day', failed.join(' · '));

  // The eye goes near a thing, and a finger taps on it.
  const T = NOW.F.now, tap = ([kind, reads, high]) => [kind, async () => {
    const x = THINGS.all(kind, T)[kind === 'l' ? 0 : 1], spot = await page.evaluate(([p, high]) => {
      const { scene } = window.__XMR_TREE__, { left, top } = document.querySelector('.t-hit').getBoundingClientRect();
      scene.view = '';
      scene.eye.look(p, scene.eye.fit(high, high), 0);
      scene.wake();
      return [left + scene.eye.middle[0], top + scene.eye.middle[1]];
    }, [kind === 'l' ? BARE : THINGS.at(x, T), high]);
    await rests(page);
    await page.touchscreen.tap(...spot);
  }, (is) => picks(reads)(is)];
  failed = await does(page, [['l', LIMB, 300], ['b', TWIG, 40], ['g', ROOT, 200], ['k', MOTES, 60]].map(tap));
  failed.push(...await does(page, [['a tap beside it', () => page.touchscreen.tap(24, 330), (is) => !is.pin[0]], ...B.panels]));
  ok(!failed.length, 'touch: a limb, a twig, a root and motes are picked and read out, from the tree and the sources, and let go', failed.join(' · '));

  await top();
  failed = await does(page, [['up the tree', drag([[195, 420]], [[200, 180]]), (is, was) => is.scrolled > 150 && JSON.stringify(is.eye) === JSON.stringify(was.eye)]]);
  await top();
  const [x, y] = await rail('era', 0.5);
  failed.push(...await does(page, [['up the rail', drag([[x, y]], [[x + 4, y - 200]]), (is, was) => is.scrolled > 120 && is.T === was.T]]));
  ok(!failed.length, 'a finger that goes up the tree or a rail scrolls the page, and leaves the tree as it is', failed.join(' · '));

  // A keyboard on the phone: its keys are shown, and give way to what is picked.
  await tabTo(page, '[data-open="view"]');
  await tabTo(page, '.t-hit');
  for (const k of ['Escape', '0']) await page.keyboard.press(k);
  await rests(page);
  const before = await strip(page);
  await page.keyboard.press('t');
  await rests(page);
  const after = await strip(page);
  ok(before.high > 20 && !before.over.length && !after.over.length && await page.evaluate(() => !!document.querySelector('.t-pin .on')), 'the strip with the keys covers nothing on a phone either', JSON.stringify([before, after]));
  await page.context().close();
}, async ({ ok }) => {
  const { page } = await open(), { mouse } = page;
  await lives(page);
  const drag = (from, to, held) => async () => {
    if (held) await page.keyboard.down(held);
    await mouse.move(...from);
    await mouse.down();
    await mouse.move(...to, { steps: 8 });
    await page.waitForTimeout(100);
    await mouse.up();
    if (held) await page.keyboard.up(held);
  };
  const spot = () => page.evaluate((p) => { const { left, top } = document.querySelector('.t-hit').getBoundingClientRect(), [x, y] = window.__XMR_TREE__.scene.eye.see(p.x, p.y, p.z); return [left + x, top + y]; }, BARE);
  let at = [];
  const failed = await does(page, [
    ['a drag', drag([700, 400], [820, 440]), moved('yaw', 'pitch')], ['a drag with Shift', drag([700, 400], [760, 400], 'Shift'), moved('x', 'z')],
    ['the wheel', () => mouse.wheel(0, -300), (is, was) => is.eye.d < was.eye.d * 0.8 && !is.scrolled], ['the wheel back', () => mouse.wheel(0, 300), (is, was) => is.eye.d > was.eye.d * 1.2 && !is.scrolled],
    ['a click', async () => { at = await spot(); await mouse.click(...at); }, picks(LIMB)], ['a second one lets go', () => mouse.click(...at), (is) => !is.pin[0]],
  ]);
  await mouse.move(...at.map((v) => v - 200));
  await mouse.move(...at, { steps: 4 });
  if (!await comes(page, () => [...document.querySelectorAll('.t-box.on .k')].some((e) => e.textContent.startsWith('Trunk')))) failed.push('no box opens under the pointer');
  ok(!failed.length, 'mouse: a drag turns, with Shift it slides, the wheel comes nearer and goes, a click picks and lets go, and a box opens under the pointer', failed.join(' · '));

  // The window of a small laptop.
  await page.setViewportSize({ width: 1440, height: 760 });
  await page.click('[data-open="log"]');
  await page.evaluate((d) => window.__XMR_TREE__.scene.clock.settle(d), BUSY);
  await fits(page);
  await calm(page); // the boxes give way with the next picture
  const [shows, all, stage] = await page.evaluate(() => { const list = document.querySelector('#t-log .t-scroll'); return [list.clientHeight, list.scrollHeight, document.querySelector('.t-stage').clientHeight]; }), { over } = await covers(page, '#t-log');
  ok(shows >= Math.min(all, stage * 0.3) && !over.length, 'at 1440 × 760 px the log has room for its entries, and covers no box, nor the places, nor the bar of the days', `${shows} of ${all} px on a stage of ${stage}, over ${over.join(', ') || 'nothing'}`);
  const entries = page.locator('#t-log [data-go]'), under = [];
  for (const i of range(Math.min(3, await entries.count()))) {
    const was = (await now(page)).pin[1];
    await entries.nth(i).click();
    await mouse.move(5, 755);
    const opens = await comes(page, (was) => { const title = document.querySelector('.t-pin .on .t')?.textContent; return title && title !== was; }, was);
    await calm(page);
    const { over } = await covers(page, '.t-box.pin');
    if (!opens || over.length) under.push(`${i + 1}: ${opens ? `under ${over.join(', ')}` : 'no box opens'}`);
  }
  ok(await entries.count() && !under.length, 'and the box of what an entry leads to stands clear of the log, of the places, of the bar and of the other boxes', under.join(' · '));
  await page.context().close();
}]);

/* ══ §10 · the sources ════════════════════════════════════════════════════ */

const links = (html) => [...html.matchAll(/<a ([^>]*)>/g)].map(([, a]) => ({ to: /href="([^"]*)"/.exec(a)[1].replaceAll('&amp;', '&'), safe: a.includes('target="_blank" rel="noopener noreferrer"') }));
/** All that the page can say of its record: the tables with the merges of each year, the log of each day, and a box for all that one can go to. */
const SAID = (() => {
  const { F, M, html, last } = NOW, tables = [...Object.values(html), groups(F, true)], lost = [], astray = [], boxes = [], ahead = F.now + 400;
  for (let y = yearOf(0); y <= F.nowYear; y++) tables.push(...mergesTable(F, M, y).map(([, rows]) => rows));
  const logs = range(last + 1).filter((d) => d >= F.sea0 || dateText(d).startsWith('1 ')).flatMap((d) => { const { rows } = logOf(F, M, shown(NOW, d)); return [logRows(rows, true), logRows(rows, false)]; }), codes = new Set([...tables, ...logs].join('').match(/data-go="[^"]+/g).map((s) => s.slice(9)));
  for (const code of codes) {
    if (code[0] === 'D') { if (+code.slice(2) > last) lost.push(code); continue; }
    try {
      const [x, T] = THINGS.named(code, F.now);
      if (!THINGS.at(x, T)) lost.push(code);
      const from = THINGS.named(code, ahead)[1];
      if ('lgr'.includes(code[0]) ? from !== ahead : from > F.now) astray.push(code);
      boxes.push(BOXES.html(BOXES.of(x, T, 2), 2));
    } catch { lost.push(code); }
  }
  return { tables, logs, boxes, codes, lost, astray };
})();
/** The rows that the record does not list, and the entries of it that have no row: each by where it leads to and the words beside that. */
const held = (html, wanted) => {
  const rows = (html.match(/<li.*?<\/li>/gs) ?? []).map((row) => [links(row)[0]?.to ?? 'no link', plain(row)]);
  const lost = wanted.filter(([, to, words]) => {
    const i = rows.findIndex(([at, text]) => at === to && text.includes(plain(esc(words))));
    if (i >= 0) rows.splice(i, 1);
    return i < 0;
  });
  return { odd: rows.map((x) => x.join(' ')), lost: lost.map(([, ...x]) => x.join(' ')) };
};
section('§10 · the sources — of each limb, year, day, root and entry, and where the links lead', ({ ok, info }) => {
  const { F, html } = NOW, address = (id) => (SITE.repos.find((x) => x.id === id) ?? SITE.repos[0]).url, first = (row) => links(row)[0]?.to ?? 'no link';
  const limbs = Object.entries(bands(html.limbs, 'limb')).filter(([id, row]) => {
    const { release: S } = F.limbs.find((L) => L.id === id), to = first(row);
    return S ? ![S.branch, ...S.tags.map(([t]) => t)].some((name) => name && to.startsWith(address()) && to.endsWith(`/${name}`)) : to !== address(id);
  });
  ok(!limbs.length, `each of ${count(html.limbs, /data-limb=/g)} limbs leads to its repository, or to its branch or last tag there`, some(limbs.map(([id, row]) => `${id}: ${first(row)}`)));
  const years = Object.entries(bands(html.twelve, 'year')).filter(([y, row]) => { const [year, ...months] = links(row).map(({ to }) => to); return !year.includes(`since=${y}-01-01&until=${y}-12-31`) || !months.length || !months.every((to) => new RegExp(`since=${y}-\\d\\d-01&until=${y}-`).test(to)); });
  ok(!years.length, `each of ${count(html.twelve, /data-year=/g)} years leads to its commits, and so does each month in it`, some(years.map(([y]) => y)));
  const L = told(LATER), silent = NOW.last + 9, days = Object.entries(bands(L.html.days, 'day')).filter(([d, row]) => /^\d+$/.test(d) && !links(row).some(({ to }) => known(new URL(to, 'https://nowhere.invalid')))), day = isoOf(silent);
  ok(!days.length && bands(L.html.days, 'day')[silent].includes(`since=${day}&amp;until=${day}`), 'each recorded day leads to a source, and one without an entry to its commits', some(days.map(([d]) => dateText(+d))));
  const kids = SITE.roots.flatMap(([, , kids]) => kids), rows = html.roots.match(/<li class="rt">.*?<\/li>/gs), bare = kids.filter(([, , url], i) => (url ? first(rows[i]) !== url : !rows[i].includes('no public page'))), empty = Object.entries(bands(html.roots, 'roots')).filter(([, row]) => !links(row).length);
  ok(rows.length === kids.length && !bare.length && !empty.length, `each of ${SITE.roots.length} roots leads to a source. Of its ${kids.length} rootlets each leads to the address in the record, or says that there is no public page`, some([...bare.map(([name]) => name), ...empty.map(([id]) => id)]));

  // Entry by entry, held against the lists of the file.
  const { M } = NOW, on = (day) => LISTED.filter(([t]) => Math.floor(t) === day), table = bands(html.days, 'day'), season = range(NOW.last - SEA0 + 1, (i) => SEA0 + i), months = range(monthOf(SEA0));
  const wrong = (...all) => all.flatMap(({ odd, lost }) => [...odd.map((x) => `not in the record: ${x}`), ...lost.map((x) => `without a row: ${x}`)]);
  const entries = season.flatMap((d) => wrong(held(table[d], on(d))));
  ok(LISTED.length > 500 && !entries.length, `each of ${fmt(LISTED.length)} entries of the season stands on its day under its own address, and no other does`, some(entries, 3));
  const years_ = range(F.nowYear - yearOf(0) + 1, (i) => yearOf(0) + i).flatMap((y) => mergesTable(F, M, y)), merges = wrong(...years_.map(([m, rows]) => held(rows, MERGES.filter(([t]) => monthOf(t) === m))));
  ok(count(years_.map(([, rows]) => rows).join(''), /<li/g) === MERGES.length && !merges.length, `each of ${fmt(MERGES.length)} merges stands in its month under its own address, and no other does`, some(merges, 3));
  // A log leaves out what is too much for it, and says so in a row that leads nowhere.
  const logged = (d, wanted) => held(logRows(logOf(F, M, shown(NOW, d)).rows, false), wanted).odd.filter((x) => !/^no link (and .* more|Nothing recorded|No commits)/.test(x)), logs = [...season.flatMap((d) => logged(d, on(d))), ...months.flatMap((m) => logged(Math.max(0, monthStart(m)), inMonth(m)))];
  const own = Map.groupBy([
    ...LISTED, ...MERGES, ...TAGS, ...months.flatMap(inMonth), ...TAGS.map(([t, to, words]) => [t, to, `release-${/v0\.\d+/.exec(words)?.[0]}`]), ...Object.keys(SITE.rel).map((k) => [0, `${HOME[STEM]}/tree/release-${k}`, `release-${/v0\.\d+/.exec(k)[0]}`]),
    ...SITE.saplings.map(({ name, url }) => [0, url, name]), ...SITE.roots.flatMap(([, , kids]) => kids.map(([name, , url]) => [0, url, name])),
  ], ([, to]) => to), boxes = SAID.boxes.filter((box) => links(box).some(({ to }) => !own.get(to)?.some(([, , words]) => plain(box).includes(plain(esc(words.replace(/^((Opened|Merged|Closed|Network upgrade)?: | on |Release tag )/, '')))))));
  ok(!logs.length && !boxes.length, `so does each row of the logs, and the link of each of ${fmt(SAID.boxes.length)} boxes leads to what the box tells of`, some([...logs, ...boxes.map(plain)], 3));

  const all = links([...SAID.tables, ...SAID.logs, ...SAID.boxes].join('')), out = all.filter(({ to }) => !/^#day-|^\/tree\/record\.json$/.test(to)), hosts = {};
  for (const { to } of out) { const { hostname } = new URL(to); hosts[hostname] = (hosts[hostname] ?? 0) + 1; }
  const strange = out.filter(({ to, safe }) => !/^https:/.test(to) || !known(to) || !safe);
  ok(!strange.length && out.length > 10_000, `all ${fmt(out.length)} links of the tables, the logs and the boxes go to github.com or to a host of the facts file, in a page of their own that is told nothing`, some(strange.map(({ to }) => to)));
  info(Object.entries(hosts).sort((a, b) => b[1] - a[1]).map(([host, n]) => `${host} ${fmt(n)}`).join(' · '));
  ok(!SAID.lost.length, `each of ${fmt(SAID.codes.size)} arrows leads up to a thing that stands on the tree on its day`, some(SAID.lost));
  ok(!SAID.astray.length, 'and from a day in the model back to a recorded one, but for a limb\'s and a root\'s, which keep the day', some(SAID.astray));
});

/* ══ §11 · the address ════════════════════════════════════════════════════ */

section('§11 · the address — in every list that has to know it', ({ ok, info }) => {
  const at = PATH.FUTURE_TREE, items = IA.flatMap((s) => s.cols ?? []).find((col) => col.items.some((x) => x.p === at))?.items ?? [], menu = items.findIndex((x) => x.p === at);
  const has = { router: ROUTES.includes(at) && file('src/App.tsx').includes('path={R.FUTURE_TREE}'), 'static file': file(`dist${at}/index.html`).includes('<h1 id="page-title"'), sitemap: file('dist/sitemap.xml').includes(`${at}</loc>`), menu: menu > 0 && items[menu - 1].p === PATH.FUTURE };
  ok(Object.values(has).every(Boolean), 'the router, the static files, the sitemap and, after the next upgrade, the menu have it', JSON.stringify(has));
  // A list of addresses is a file that names most of them, by themselves or by their names in scripts/routes.mjs. The one of the
  // pages in folders is another thing: what stands in it takes the place of the router's page, and the Tree is the router's.
  const names = Object.entries(PATH).filter(([, p]) => ROUTES.includes(p)).map(([k, p]) => [k, new RegExp(`\\b[A-Z]\\w*\\.${k}\\b|\\b${k}:|['"\`>]${p}(?=['"\`?#<])`)]);
  const lists = readdirSync(new URL('.', import.meta.url), { recursive: true }).filter((f) => /^(?!node_modules|dist|public|\.|src.v7.ids).*\.(mjs|tsx?|html)$/.test(f)).map((f) => { const s = file(f); return [f, names.filter(([, is]) => is.test(s)).map(([k]) => k)]; }).filter(([, has]) => has.length >= ROUTES.length * 0.66);
  const without = lists.filter(([, has]) => !has.includes('FUTURE_TREE')).map(([f]) => f);
  ok(lists.length >= 10 && !without.length, `so does each of the ${lists.length} files that name two thirds of the ${ROUTES.length} addresses. All other gates walk over the router's list, or over one of these`, some(without));
  info(lists.map(([f, has]) => `${f} ${has.length}`).join(' · '));
});

/* ══ §12 · hygiene ════════════════════════════════════════════════════════ */

/** The kinds of words that stand over the tree, each of which has to have been looked at. */
const WORDS = { title: /t-head > h1/, day: /t-now/, tally: /t-tally/, name: /t-plate/, year: /t-year/, box: /t-box/, model: /i\.model/, button: /t-btn/, rail: /t-axis/ };

section('§12 · hygiene — whom it names, what is in the scripts, and the words on the tree', [({ ok, info }) => {
  const people = new Set([...SITE.named.map((x) => x.w), ...Object.values(SITE.season).flat().flatMap((x) => [x[3], ...(x[6] ?? [])]), ...Object.values(SITE.mgx).flat().map((x) => x[2])].filter((w) => w && !handleOf(w) && w.length > 3));
  // A title that somebody gave in git may name a person itself. It stands as it is, and all else has to do without.
  const names = (s, w) => { for (let i = s.indexOf(w); i >= 0; i = s.indexOf(w, i + 1)) if (!/[\p{L}\d]/u.test(`${s[i - 1] ?? ''}${s[i + w.length] ?? ''}`)) return true; return false; };
  const given = [...Object.values(SITE.season).flat().map((x) => x[2]), ...Object.values(SITE.mgx).flat().map((x) => x[1])].filter((title) => [...people].some((w) => names(title, w)));
  const said = given.reduce((s, title) => s.replaceAll(esc(title), ''), [...new Set([...SAID.tables, ...SAID.logs, ...SAID.boxes].flatMap((html) => html.split(/<[^>]*>/)))].join('\n')), named = [...people].filter((w) => names(said, esc(w)));
  ok(people.size > 100 && said.length > 100_000 && !named.length, `none of the ${people.size} people whom the record knows by a written name is named anywhere, but where a title in git does so itself`, some(named));
  info(`titles that do: ${some(given)}`);
  const scripts = readdirSync(new URL('dist/assets', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => file(`dist/assets/${f}`)).join('\n');
  const titles = [...Object.values(SITE.season).flat().map((x) => x[2]), ...Object.values(SITE.mgx).flat().map((x) => x[1]), ...SITE.out.map((x) => x[2])].filter((t) => t?.length > 40), inside = titles.filter((t) => scripts.includes(t) || scripts.includes(JSON.stringify(t).slice(1, -1)));
  ok(titles.length > 1000 && !inside.length && !scripts.includes(SITE.readAt), `none of ${fmt(titles.length)} long titles of the record is in a script`, some(inside));
}, ...[1440, PHONE.width].map((w) => async ({ ok, info }) => {
  const p = await openContext(browser, w), { page, ctx } = p, press = (selector) => page.locator(selector).first().evaluate((e) => e.click()), bad = [], faintest = {}, names = new Set();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await ctx.addInitScript(() => { window.__XMR_TREE__ = { hold: [2, 0.2] }; });
  for (const script of [BLIND, FAST, STILL]) await ctx.addInitScript(script);
  await visit(p, BASE, PATH.FUTURE_TREE);
  await lives(page);
  await calm(page);
  // The tree can be moved behind any word, and its brightest parts are nearly white. So its place is taken by pure white.
  await page.$eval('.t-gl', (e) => e.after(Object.assign(document.createElement('div'), { style: 'position: absolute; inset: 0; background: #fff' })));
  const look = async (theme) => {
    await page.evaluate((theme) => window.__text.theme(theme), theme);
    await calm(page);
    const { texts } = await measure(p, '.t-stage', true), seen = texts.filter((t) => t.ratio !== null);
    for (const t of texts) if (small(t) || faint(t)) bad.push(`${theme}, ${t.at}: ${t.text}, ${t.fs} px, ${t.ratio?.toFixed(2)}`);
    for (const t of seen) for (const [name, is] of Object.entries(WORDS)) if (is.test(t.at)) names.add(name);
    (faintest[theme] ??= []).push(seen.reduce((a, b) => (a.ratio < b.ratio ? a : b)));
  };
  // First as it comes, with the names on the tree. Then past the last recorded day, with a thing picked, the log, and where it does not cover all, the panel for the view.
  for (const theme of THEMES) await look(theme);
  await press('[data-open="log"]');
  await page.evaluate((d) => window.__XMR_TREE__.scene.clock.settle(d), BUSY);
  await press('#t-log [data-go]');
  if (w > 700) await press('[data-open="view"]');
  await page.evaluate((d) => window.__XMR_TREE__.scene.clock.settle(d), NOW.last + 800);
  for (const theme of THEMES) await look(theme);
  const without = Object.keys(WORDS).filter((name) => !names.has(name) && (w > 700 || !/tally|year/.test(name))); // a phone has no room for these two
  ok(!bad.length && !without.length, `${w} px: whatever stands behind it, no word on the living tree is under 12 px or too faint, in ${THEMES.length} themes`, some([...without.map((name) => `not seen: ${name}`), ...bad]));
  info(Object.entries(faintest).map(([theme, list]) => `${theme}: ${list.map((t) => `${t.ratio.toFixed(2)} “${t.text.slice(0, 20)}”`).join(', ')}`).join(' · '));
  await ctx.close();
})]);

/* ── run ───────────────────────────────────────────────────────────────── */

async function run(p) {
  const t = performance.now(), { part, said } = p;
  await Promise.resolve().then(() => part({ ok: (is, words, detail = '') => said.push([is, words, detail]), info: (words) => said.push([null, words]) })).catch((e) => said.push([false, 'ran to its end', e.stack]));
  p.s = (performance.now() - t) / 1000;
}
const next = SECTIONS.filter((s) => !s.alone).flatMap((s) => s.parts);
for (const p of SECTIONS.filter((s) => s.alone).flatMap((s) => s.parts)) await run(p);
await Promise.all(range(3, async () => { while (next.length) await run(next.shift()); }));
for (const { title, parts } of SECTIONS) {
  R.group(`${title} (${parts.map(({ s }) => s.toFixed(1)).join(' + ')} s)`);
  for (const [is, words, detail] of parts.flatMap(({ said }) => said)) if (is === null) R.info(words); else R.ok(is, words, detail);
}
if (LOADS.n) {
  R.group(`every load of this gate: ${LOADS.n}`);
  R.ok([...LOADS.asked].join() === new URL(BASE).origin, 'the browser spoke to the site alone', some([...LOADS.asked]));
  R.ok(!LOADS.said.length, 'and had nothing to say of an error', some(LOADS.said));
}
await browser.close();
process.exit(R.finish());
