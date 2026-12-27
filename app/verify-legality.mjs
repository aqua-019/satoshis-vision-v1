// verify-legality.mjs · /monero/legality: thirty-one places, five things to do, eleven doors.
//
// Somebody may act on what stands beside their country, so this gate holds three things against each other:
// what facts.ts says, what the page shows, and what the picture shows when somebody points at it. Every row and
// every door has to name who says so and since when, and the page has to say on which day somebody looked.
//
//   §1  the facts themselves, the globe that is drawn from them, and whose land lies under a city
//   §2  the page without a script, at 390 and at 1,440 px
//   §3  a place picked in the picture and in the list: both show the same row. The light of a mast comes before
//       the land below it, and a city never gives the row of its neighbour
//   §4  the five things to do: the sums are those of the list, and what changes is read out
//   §5  the keyboard alone · §6 reduced motion, where the still answers like the globe · §7 touch alone, on a
//       phone · §8 no feed has a say
//
// What it cannot know is whether a rule still holds, or whether a link still says what it said. It can only see to
// it that the page says when somebody last looked. The gate of the page before this one is in the history of git;
// what it tested and this one does not stands in section 7 of XMRIRISH-20261226-65.

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { BASE, launchChromium, makeReporter } from './verify-lib.mjs';

const R = makeReporter('verify-legality'), AT = `${BASE}/monero/legality`;
const file = (p) => fileURLToPath(new URL(p, import.meta.url)), FOLDER = file('./src/v7/legality');
const OUT = mkdtempSync(join(tmpdir(), 'legality-'));
process.on('exit', () => rmSync(OUT, { recursive: true, force: true }));
let loaded = 0;
/** A module of the page, as it is or with something changed in it first. */
const load = async (name, change = (s) => s) => {
  const out = await build({ stdin: { contents: change(readFileSync(`${FOLDER}/${name}`, 'utf8')), loader: 'ts', resolveDir: FOLDER }, bundle: true, format: 'esm', write: false, alias: { '@': file('./src') } });
  const at = join(OUT, `${loaded++}.mjs`);
  writeFileSync(at, out.outputFiles[0].text);
  return import(pathToFileURL(at).href);
};
const { ACTS, ANSWERS, AT_FIRST, CHECKED, DOORS, PLACES, STATUS, answer, sphere } = await load('facts.ts');

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const range = (n) => [...Array(n).keys()];
/** 26 December 2026, June 2026 or 2026. The gate writes a day in its own way, so that a mistake in the page's shows. */
const day = (iso) => [iso.length > 7 && Number(iso.slice(8)), iso.length > 4 && new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' }).format(new Date(iso)), iso.slice(0, 4)].filter(Boolean).join(' ');
/** The names of those that are not as they should be. */
const wrong = (list, name, ok) => list.filter((x, i) => !ok(x, i)).map(name).join(' · ');
/** What the page has to show of a rule and of a row. */
const rule = (r) => [r.what, r.url, r.day, day(r.day)];
/** An answer as somebody sees it: its word, its shape and its colour. */
const mark = (k) => [STATUS[k].word, `st s${k}`, STATUS[k].color];
const row = (p) => ({ id: String(p.id), name: p.name, answers: ACTS.map((_, i) => mark(answer(p, i))), words: p.words, rules: p.rules.map(rule), checked: [p.checked, day(p.checked)] });

/* ── §1 ────────────────────────────────────────────────────────────────── */
R.group('§1 · the facts, and the globe that is drawn from them');

R.ok(PLACES.length === 31 && ACTS.length === 5 && new Set(PLACES.map((p) => p.id)).size === 31 && PLACES.every((p) => p.answers.length === 5 && [...p.answers].every((k) => ANSWERS.includes(k))),
  '31 places answer to five things to do, which makes 155 answers, and each is one of the four');
/** A year, a month or a day that the calendar has. */
const inCalendar = (s) => /^\d{4}(-\d\d){0,2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
const goesOut = (s) => { try { const u = new URL(s); return u.protocol === 'https:' && u.hostname.includes('.'); } catch { return false; } };
const facts = [...PLACES.flatMap((p) => (p.rules.length ? p.rules : [{}]).map((r) => [p.name, r])), ...DOORS.map((d) => [`the door ${d.who} ${d.day}`, d])];
const loose = wrong(facts, ([who, f]) => `${who}: ${f.day} ${f.url}`, ([, f]) => f.url && f.day && goesOut(f.url) && inCalendar(f.day) && (f.what ?? '').length > 2);
R.ok(!loose && DOORS.length === 11, `each of the ${facts.length - DOORS.length} rules of the 31 rows, and each of the 11 doors, has a link that leads out over https and a day that the calendar has`, loose || `${DOORS.length} doors`);
const today = new Date(Date.now() + 864e5).toISOString().slice(0, 10), unseen = wrong(PLACES, (p) => `${p.name} ${p.checked}`, (p) => p.checked.length === 10 && inCalendar(p.checked) && p.checked < today);
R.ok(!unseen, 'each row says on which day somebody read its sources, and no such day is still to come', unseen);
const later = (await load('facts.ts', (s) => s.replace(/checked: "2026-12-26"/, 'checked: "2027-02-03"'))).CHECKED;
R.ok(later === `between ${day(PLACES.map((p) => p.checked).sort()[0])} and 3 February 2027`, `a row that was read again on another day changes the sentence over the list, which says “${later}” then`);

const { default: scene, whose } = await load('scene.ts'), globe = scene();
{
  const raw = JSON.parse(readFileSync(file('../docs/v7-mockups/pages/src/monero/globe.json'), 'utf8'));
  const approved = Buffer.from(typeof raw === 'string' ? raw : Object.values(raw)[0], 'base64'), drawn = Buffer.alloc(approved.length);
  for (const _ of globe.build({ pt: (x, y, z, c, size, kind, seed, whose, qx, qy) => { if (!kind) drawn[Math.round(((1 - qy) / 2) * drawn.length - 0.5)] = whose + 1; } }));
  R.ok(drawn.equals(approved), `each of the ${approved.filter(Boolean).length.toLocaleString('en')} lights on land lies where the approved globe has it, and belongs to the same place`);
}
{
  const dark = [];
  for (const act of range(5)) for (const p of PLACES) {
    const a = new Float32Array(64);
    globe.state({ t: 0, moving: false }, a, { act, sel: p.id });
    dark.push(...wrong(PLACES, (q) => `${q.name}, ${ACTS[act]}`, (q) => a[16 + q.id] === STATUS[answer(q, act)].n).split(' · ').filter(Boolean));
    if (a[60] !== p.id) dark.push(`${p.name} is not the one that is lit up`);
  }
  R.ok(!dark.length, 'the globe gives each place the light of its answer, for all 155, and lights up the one that is picked', [...new Set(dark)].slice(0, 6).join(' · '));
}

/** Cities, how far east and north they lie, and in whose row somebody looks for them. '' is land without a row of its own, '~' the sea. */
const CITIES = [
  ['New York', -74, 40.7, 'United States'], ['Los Angeles', -118.2, 34.1, 'United States'], ['Vancouver', -123.1, 49.3, 'Canada'], ['Berlin', 13.4, 52.5, 'Germany'], ['London', -0.1, 51.5, 'United Kingdom'],
  ['Zurich', 8.5, 47.4, 'Switzerland'], ['Paris', 2.35, 48.9, 'European Union'], ['Dublin', -6.3, 53.3, 'European Union'], ['Madrid', -3.7, 40.4, 'European Union'], ['Amsterdam', 4.9, 52.4, 'European Union'],
  ['Brussels', 4.35, 50.85, 'European Union'], ['Rome', 12.5, 41.9, 'European Union'], ['Athens', 23.7, 38, 'European Union'], ['Warsaw', 21, 52.2, 'European Union'], ['Stockholm', 18.1, 59.3, 'European Union'],
  ['Tokyo', 139.7, 35.7, 'Japan'], ['Seoul', 127, 37.6, 'South Korea'], ['Sydney', 151.2, -33.9, 'Australia'], ['Moscow', 37.6, 55.8, 'Russia'], ['Beijing', 116.4, 39.9, 'China'],
  ['Dubai', 55.3, 25.2, 'Dubai'], ['Abu Dhabi', 54.4, 24.45, 'Abu Dhabi'], ['Delhi', 77.2, 28.6, 'India'], ['Singapore', 103.8, 1.35, 'Singapore'], ['Jakarta', 106.8, -6.2, 'Indonesia'],
  ['Ankara', 32.9, 39.9, 'Turkey'], ['Brasília', -47.9, -15.8, 'Brazil'], ['Mexico City', -99.1, 19.4, 'Mexico'], ['Buenos Aires', -58.4, -34.6, 'Argentina'], ['Pretoria', 28.2, -25.75, 'South Africa'],
  ['Manila', 121, 14.6, 'Philippines'], ['Bangkok', 100.5, 13.8, 'Thailand'], ['Astana', 71.4, 51.1, 'Kazakhstan'], ['Hong Kong', 114.2, 22.3, 'Hong Kong'], ['Taipei', 121.6, 25, 'Taiwan'],
  ['Hanoi', 105.8, 21, 'Vietnam'], ['Abuja', 7.5, 9.1, 'Nigeria'], ['Kyiv', 30.5, 50.45, 'Ukraine'], ['Algiers', 3.1, 36.75, 'Algeria'],
  ['Oslo', 10.75, 59.9, ''], ['Cairo', 31.2, 30, ''], ['Minsk', 27.6, 53.9, ''], ['Belgrade', 20.5, 44.8, ''], ['Riyadh', 46.7, 24.7, ''], ['Tunis', 10.2, 36.8, ''], ['Accra', -0.2, 5.6, ''], ['Nairobi', 36.8, -1.3, ''],
  ['Tehran', 51.4, 35.7, ''], ['Lima', -77, -12, ''], ['Auckland', 174.8, -36.9, ''], ['the middle of the Atlantic', -30, 30, '~'], ['the middle of the Pacific', -150, 0, '~'],
];
{
  const says = ([, lon, lat]) => { const id = whose(sphere(lon, lat)); return id === null ? '~' : id ? PLACES.find((p) => p.id === id).name : ''; };
  const astray = wrong(CITIES, (c) => `${c[0]}: ${says(c) || 'nobody'}`, (c) => says(c) === c[3]);
  // New York State is the one that the approved globe has no light for
  R.ok(!astray && new Set(CITIES.map((c) => c[3])).size === 32, `of ${CITIES.length} cities each lies on the land of its own row, those of 9 other countries on nobody's, and the open sea is nobody's either`, astray);
}

/* ── the page ──────────────────────────────────────────────────────────── */

/** All that the page says, as somebody reads it. */
const READ = () => {
  const text = (e) => e?.textContent.trim() ?? '', time = (e) => [e?.getAttribute('datetime'), text(e)];
  const mark = (e) => { const i = e.querySelector('i.st'); return [text(e), i?.className, i?.style.getPropertyValue('--c')]; };
  const rules = (e) => [...e.querySelectorAll('.src a')].map((a) => [text(a).replace(/\s↗$/, ''), a.getAttribute('href'), ...time(a.parentElement.querySelector('time'))]);
  const card = document.querySelector('.lcard'), pick = card.querySelector('select');
  return {
    card: { id: card.dataset.row, name: text(pick.selectedOptions[0]), answers: [...card.querySelectorAll('li span:last-child')].map(mark), words: text(card.querySelector('p:not(.src)')), rules: rules(card), checked: time(card.querySelector('[data-checked] time')) },
    marked: [...card.querySelectorAll('li')].findIndex((e) => e.matches('.on')),
    pressed: [...document.querySelectorAll('.seg button')].map((e) => e.getAttribute('aria-pressed') === 'true'),
    heads: ['.lcard li span:first-child', '.seg button', '.ltab thead th:not(:first-child, :last-child)'].map((all) => [...document.querySelectorAll(all)].map(text)),
    sums: [...document.querySelectorAll('.lsum span')].map(text),
    said: text(document.querySelector('[data-v7-page] [role="status"]')),
    rows: [...document.querySelectorAll('.ltab tbody tr')].map((tr) => ({
      id: tr.dataset.row, name: text(tr.querySelector('th')), answers: [...tr.querySelectorAll('td:not(:last-child)')].map(mark), words: tr.lastElementChild.firstChild.data, rules: rules(tr), checked: time(tr.querySelector('[data-checked] time')),
    })),
    on: [...document.querySelectorAll('.ltab tr.on')].map((tr) => tr.dataset.row + tr.querySelector('button').getAttribute('aria-pressed')),
    key: [...document.querySelectorAll('.lkey li')].map((li) => [text(li.querySelector('b')), ...mark(li).slice(1), text(li.querySelector('p'))]),
    doors: [...document.querySelectorAll('.ltl li')].map((li) => [...time(li.querySelector('time')), text(li.querySelector('b')), text(li.querySelector('p')), text(li.querySelector('a')).replace(/\s↗$/, ''), li.querySelector('a')?.getAttribute('href'), li.matches('.nx')]),
    note: text(document.querySelector('.dock .note')),
    names: [...document.querySelectorAll('.gtag')].map((e) => e.style.getPropertyValue('--c')),
    over: text(document.querySelector('#l-places')?.parentElement),
    all: document.querySelector('[data-v7-page]').innerText,
  };
};
/** The names that lie over one another on the globe. */
const CROWD = () => {
  const names = [...document.querySelectorAll('.gtag:not([hidden])')].map((e) => [e.textContent, e.getBoundingClientRect()]).filter(([, r]) => r.width);
  return names.flatMap(([a, r], i) => names.slice(i + 1).filter(([, q]) => Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1).map(([b]) => `${a} and ${b}`));
};
const read = (page) => page.evaluate(READ);
const { browser } = await launchChromium({ gl: true });
/** The page, and with `one` its scene draws a single picture and stands still, so that a point of it stays where it is. */
const open = async (width, { one, ...how } = {}, answers = { status: 503, body: '' }) => {
  const ctx = await browser.newContext({ viewport: { width, height: width < 700 ? 844 : 900 }, hasTouch: width < 700, isMobile: width < 700, ...how });
  await ctx.route('**/api/**', (r) => r.fulfill(answers));
  if (one) await ctx.addInitScript(() => { window.__still = { pr: 1 }; });
  const page = await ctx.newPage();
  page.asked = [];
  page.on('request', (r) => { if (r.url().includes('/api/')) page.asked.push(r); });
  await page.goto(AT, { waitUntil: 'load' });
  // on a desk the picture gives way to the site's notice that its feeds are silent, so nobody measures it before that has come
  if (answers.status === 503 && how.javaScriptEnabled !== false) await page.waitForSelector('.degraded-banner', { timeout: 20000 });
  return page;
};
/** The page is on its feet: it answers, and the scene is on the canvas. */
const awake = (page) => page.waitForSelector('.live canvas.on', { timeout: 60000 });
/** The same for a page whose picture stands still: its list can be used, and its still has come. */
const up = (page) => page.waitForFunction(() => !document.querySelector('.lcard select').disabled && document.querySelector('.stage img')?.naturalWidth > 0);
const place = (page, p) => page.locator('.lcard select').selectOption(String(p.id));
/** The colours of the names on the globe, for one thing to do. */
const tints = (act) => PLACES.map((p) => STATUS[answer(p, act)].color);
const named = (n) => PLACES.find((p) => p.name === n);
/** One row, in the card and in the list. */
const shows = (now, p) => same(now.card, row(p)) && same(now.on, [`${p.id}true`]) && same(now.rows.find((r) => r.id === String(p.id)), row(p));

/* ── §2 ────────────────────────────────────────────────────────────────── */
R.group('§2 · without a script');

for (const width of [390, 1440]) {
  const page = await open(width, { javaScriptEnabled: false }), now = await read(page);
  const off = wrong(PLACES, (p) => p.name, (p, i) => same(now.rows[i], row(p)));
  R.ok(now.rows.length === 31 && !off, `at ${width} px the list has all 31 rows word for word, each with who says so, since when, and when somebody looked`, off || `${now.rows.length} rows`);
  const shut = wrong(DOORS, (d) => `${d.who} ${d.day}`, (d, i) => same(now.doors[i], [d.day, day(d.day), d.who, d.what, d.by, d.url, d.day > PLACES[0].checked]));
  R.ok(now.doors.length === 11 && !shut, `at ${width} px all eleven doors stand there with their day, what happened and who says so, and the one that is still open looks different`, shut || `${now.doors.length} doors`);
  const advice = await page.evaluate(() => [...document.querySelectorAll('[data-v7-page] p')].filter((e) => /This is no legal advice/.test(e.textContent) && e.checkVisibility() && e.getBoundingClientRect().height > 10).length);
  R.ok(advice === 2, `at ${width} px “This is no legal advice” can be seen in the card and over the list`, `${advice} times`);
  if (width === 1440) {
    // a source that says nothing is not one that allows, so the word stands nowhere in what the page says
    const claims = [...now.all.replaceAll('This is no legal advice', '').matchAll(/.{0,50}(\b(il)?legal|lawful).{0,50}/gi)].map((m) => m[0]);
    R.ok(!claims.length && now.all.length > 5000, 'beside “This is no legal advice” the word “legal” stands nowhere on the page', claims.join(' · '));
    R.ok(now.heads.every((h) => same(h, ACTS)), 'the five things to do stand in one order: in the card, on the buttons and over the columns of the list', JSON.stringify(now.heads));
    R.ok(same(now.key, ['L', 'R', 'X', 'U'].map((k) => [...mark(k), STATUS[k].means])), 'the key shows the mark of each of the four answers, with its word and what it means', JSON.stringify(now.key));
    // the picture stands still here and nothing answers, so nobody may be told otherwise, or left with one country's answers under another's name
    const idle = { list: await page.locator('.lcard select').isDisabled(), note: now.note, over: now.over };
    R.ok(idle.list && now.note && !/\bmov|\bturn|\bpick/i.test(now.note + now.over), 'the list in the card can’t be changed, and no sentence speaks of something that moves or answers', JSON.stringify(idle));
    const crowd = await page.evaluate(CROWD), named = await page.locator('.gtag:not([hidden])').count();
    R.ok(named > 3 && !crowd.length, `the ${named} names on the still lie clear of one another`, crowd.join(' · '));
    const leaks = await page.evaluate(() => [...document.querySelectorAll('[data-v7-page] a')].filter((a) => a.target !== '_blank' || !/noopener/.test(a.rel) || !/noreferrer/.test(a.rel)).map((a) => a.href));
    R.ok(!leaks.length, 'no link tells the other side where its visitor came from', leaks.join(' · '));
    // told apart without colour: a word of its own, and a shape of its own
    const marks = await page.evaluate(() => [...document.querySelectorAll('.lkey li')].map((li) => {
      const i = li.querySelector('i'), s = getComputedStyle(i);
      return [li.querySelector('b').textContent, i.className, [s.backgroundImage !== 'none' && 'half', s.backgroundColor !== 'rgba(0, 0, 0, 0)' && 'full', s.boxShadow.includes('inset') && 'ring', getComputedStyle(i, '::before').content !== 'none' && 'cross'].filter(Boolean).join('+')];
    }));
    R.ok([0, 1, 2].every((k) => new Set(marks.map((m) => m[k])).size === 4), 'the four answers have a word and a shape each, so that nobody has to see the colour', JSON.stringify(marks));
  }
  await page.context().close();
}

/* ── §3 ────────────────────────────────────────────────────────────────── */
R.group('§3 · in the picture and in the list');

const far = (a, b) => { const A = sphere(a.lon, a.lat), B = sphere(b.lon, b.lat); return 1 - A[0] * B[0] - A[1] * B[1] - A[2] * B[2]; };
const nearest = (p, of) => of.filter((q) => q !== p).reduce((a, b) => (far(p, a) <= far(p, b) ? a : b));
/** Where the top of a place's mast is, as soon as its name stands there and nothing lies over it. */
const SPOT = (id) => {
  const tag = document.querySelector(`.gtag[data-place="${id}"]`), m = new DOMMatrix(tag.style.transform), o = document.querySelector('.live').getBoundingClientRect();
  const x = m.e - 7 + o.left, y = m.f + o.top;
  return tag.style.opacity > 0.8 && document.elementFromPoint(x, y)?.closest('.live, .gtag') ? [x, y] : null;
};
const spot = (page, p) => page.waitForFunction(SPOT, p.id, { timeout: 20000 }).then((h) => h.jsonValue());
/** Each place in turn, as somebody finds it with a mouse. The globe is sent to one close by. When it has come to rest, the
    mouse goes to the end of the light on its mast, or if somebody's name lies there, to its own. There it presses, and once
    more if the globe has moved on meanwhile. On the way no two names may lie over one another, in any picture that is drawn. */
const TOUR = async (way, READ, CROWD) => {
  const frame = () => new Promise(requestAnimationFrame), soon = () => new Promise((done) => { const c = new MessageChannel(); c.port1.onmessage = done; c.port2.postMessage(0); }), out = [];
  const mouse = (type, [x, y]) => document.elementFromPoint(x, y)?.closest('.live, .gtag')?.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'mouse', clientX: x, clientY: y }));
  const hot = () => document.querySelector('[data-hot]')?.dataset.hot, on = () => document.querySelector('.lcard').dataset.row;
  const tag = (n) => document.querySelector(`.gtag[data-place="${n}"]`), top = (n) => { const m = new DOMMatrix(tag(n).style.transform), o = document.querySelector('.live').getBoundingClientRect(); return [m.e - 7 + o.left, m.f + o.top]; };
  for (const [id, from] of way) {
    const crowd = new Set();
    let was = [0, 0], found = false;
    for (const end = performance.now() + 15000; !found && performance.now() < end;) {
      if (on() !== String(from)) document.querySelector(`.ltab tr[data-row="${from}"] button`).click();
      await frame();
      CROWD().forEach((c) => crowd.add(c));
      const now = top(from), rests = tag(from).style.opacity > 0.95 && Math.hypot(now[0] - was[0], now[1] - was[1]) < 3;
      was = now;
      if (!rests) continue;
      const [x, y] = top(id);
      for (const p of [[x, y], [x + 20, y]]) {
        if (!mouse('pointermove', p)) continue;
        await soon();
        if (hot() !== String(id)) continue;
        mouse('click', p);
        await soon();
        found = on() === String(id);
        break;
      }
    }
    const now = READ();
    out.push({ card: now.card, on: now.on, said: now.said, rows: now.rows.filter((r) => r.id === String(id)), crowd: [...crowd] });
  }
  return out;
};
/** The camera of the still, and how the globe is turned in it. */
const STILL = JSON.parse(readFileSync(`${FOLDER}/stills/index.ts`, 'utf8').match(/addStills\((.*)\);/s)[1].replace(/"src":\w+/g, '"src":0')).legality;
/** Where points over the globe are on the screen, in the one picture that stands there: drawn for a test, or the still, which
    is cut so that it fills the stage. Each has its way out from the middle of the globe, and how far from there it is. */
const where = (page, points) => page.evaluate(([points, still]) => {
  const box = document.querySelector('.live').getBoundingClientRect(), pose = window.__stills?.legality ?? still[document.querySelector('.live img').currentSrc.includes('-tall') ? 'tall' : 'wide'];
  const { M, places: { x, y, z }, w, h } = pose, fit = Math.max(box.width / w, box.height / h) / 2;
  return points.map(([n, r]) => {
    const v = [0, 1, 2].map((k) => r * (n[0] * x[k] + n[1] * y[k] + n[2] * z[k])), [X, Y, , W] = [0, 1, 2, 3].map((k) => M[k] * v[0] + M[k + 4] * v[1] + M[k + 8] * v[2] + M[k + 12]);
    return { x: box.left + box.width / 2 + (X / W) * w * fit, y: box.top + box.height / 2 - (Y / W) * h * fit, front: v[2] > 0.4 * r };
  });
}, [points, STILL]);
/** How far over the globe the light of a mast goes, for each answer: the lengths in the shader of scene.ts. */
const LONG = { L: 64, R: 34, U: 16, X: 9 };
/** Every city, and the middle and nearly the end of the light on every mast, are pressed, those that are well in front. Before
    each of them a place at the back of the globe is picked, so that either the right row shows or still that one. A name that
    lies over such a point is what is pressed there. A city that lies under a light, and a light that crosses another, is left out. */
const presses = async (page, press) => {
  const back = named('Argentina'), out = { cities: [[], []], lights: [[], []] };
  const ends = await where(page, PLACES.flatMap((p) => [302, 302 + LONG[answer(p, AT_FIRST.act)]].map((r) => [sphere(p.lon, p.lat), r]))), masts = PLACES.map((p, i) => ({ of: p.name, a: ends[2 * i], b: ends[2 * i + 1] })).filter((m) => m.a.front);
  const off = (q, { a, b }) => { const [dx, dy] = [b.x - a.x, b.y - a.y], f = Math.min(1, Math.max(0, ((q.x - a.x) * dx + (q.y - a.y) * dy) / (dx * dx + dy * dy))); return Math.hypot(q.x - a.x - f * dx, q.y - a.y - f * dy); };
  const cities = (await where(page, CITIES.map(([, lon, lat]) => [sphere(lon, lat), 300]))).map((q, i) => ({ ...q, kind: 'cities', name: CITIES[i][0], of: CITIES[i][3] })).filter((q) => q.front && masts.every((m) => off(q, m) > 6));
  const lights = masts.flatMap((m) => [[0.5, 'middle'], [0.9, 'end']].map(([f, part]) => ({ x: m.a.x + f * (m.b.x - m.a.x), y: m.a.y + f * (m.b.y - m.a.y), kind: 'lights', name: `${m.of}, ${part}`, of: m.of }))).filter((q) => masts.every((m) => m.of === q.of || off(q, m) > 6));
  for (const q of [...cities, ...lights]) {
    await place(page, back);
    await page.evaluate(() => scrollTo(0, 0));
    const over = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e?.closest('.gtag')?.textContent ?? (e?.closest('.live') ? '' : null); }, [q.x, q.y]);
    if (over === null) continue;
    await press(q.x, q.y);
    const now = await read(page);
    out[q.kind][0].push(q.name);
    if (!shows(now, named(over || q.of) ?? back)) out[q.kind][1].push(`${q.name}: ${now.card.name}`);
  }
  return out;
};
/** The first press on a still: only then the page fetches whose land is whose, and gives its answer when that is there. */
const firstPress = async (what, page, press) => {
  await page.evaluate(() => scrollTo(0, 0));
  const [algiers] = await where(page, [[sphere(3.1, 36.75), 300]]), asked = [];
  page.on('request', (r) => { if (r.url().includes('legality-scene-')) asked.push(r.url()); });
  await press(algiers.x, algiers.y);
  const there = await page.waitForFunction((id) => document.querySelector('.lcard').dataset.row === id, String(named('Algeria').id), { timeout: 15000 }).then(() => true, () => false);
  R.ok(there && asked.length === 1, `${what} on land in the still is answered the first time, once the page has fetched whose land it is`, `${asked.length} fetched, ${there ? 'answered' : 'no answer'}`);
};
/** What those presses showed, in two lines of the report. */
const tell = (what, { cities: [met, off], lights: [lit, past] }) => {
  R.ok(met.length > 18 && !off.length, `${what} on each of ${met.length} cities picks the row of its own country, and nothing where that has none`, off.join(' · ') || met.join(' · '));
  R.ok(lit.length > 18 && !past.length, `${what} on the light of a mast picks its place and not the land below: ${lit.length} points, in the middle and near the end`, past.join(' · ') || lit.join(' · '));
};
const EU = PLACES.find((p) => p.id === AT_FIRST.sel), TURKEY = named('Turkey');
/** From one to the next that is nearest, so that the globe never has to turn far. */
const tour = [EU];
while (tour.length < 31) tour.push(nearest(tour[tour.length - 1], PLACES.filter((p) => !tour.includes(p))));
/** From where each is looked for: from the one before it, or if that is too far away, from its nearest neighbour. */
const way = tour.map((p, i) => [p.id, (i && far(p, tour[i - 1]) < 0.3 ? tour[i - 1] : nearest(p, PLACES)).id]);
{
  const page = await open(1440);
  await awake(page);
  const first = await read(page);
  R.ok(shows(first, EU) && first.pressed[AT_FIRST.act] && first.marked === AT_FIRST.act, `it opens with ${EU.name} and “${ACTS[AT_FIRST.act]}”`);
  // a real mouse on a name, which is what most people will try
  const [x, y] = await spot(page, TURKEY);
  await page.mouse.click(x + 32, y);
  R.ok(shows(await read(page), TURKEY), 'a click on a name picks its place');
  const seen = await page.evaluate(`(${TOUR})(${JSON.stringify(way)}, ${READ}, ${CROWD})`);
  const lost = wrong(tour, (p) => p.name, (p, i) => shows(seen[i], p));
  R.ok(seen.length === 31 && !lost, 'each of the 31 places can be picked in the picture, at the light of its mast or by its name, and the card and the list show the same row', lost);
  const mute = wrong(tour, (p) => p.name, (p, i) => [p.name, p.words, ...ACTS.map((a, k) => `${a}: ${STATUS[answer(p, k)].word}`)].every((s) => seen[i].said.includes(s)));
  R.ok(!mute, 'and each time the place, its five answers and its words are read out', mute);
  const crowd = [...new Set(seen.flatMap((s) => s.crowd))];
  R.ok(!crowd.length, 'on the whole way no name lay over another', crowd.slice(0, 6).join(' · '));
  const after = await read(page);
  R.ok(/\bmoving\b/.test(after.note) && /the globe turns to it/.test(after.over), 'and the page says that its lights move and its globe turns', `${after.note} · ${after.over}`);
  await page.context().close();
}
{
  const page = await open(1440, { one: true });
  await awake(page);
  tell('a click', await presses(page, (x, y) => page.mouse.click(x, y)));
  const names = await page.evaluate(() => [...document.querySelectorAll('.gtag:not([hidden])')].map((e) => { const r = e.getBoundingClientRect(); return [e.textContent, r.right - 3, r.top + r.height / 2]; })), past = [];
  for (const [name, x, y] of names) {
    await place(page, named('Argentina'));
    await page.mouse.click(x, y);
    if (!shows(await read(page), named(name))) past.push(name);
  }
  R.ok(names.length > 3 && !past.length, `a click on the last letter of each of the ${names.length} names picks its place`, past.join(' · '));
  await page.context().close();
}

/* What follows needs no moving picture, so it is asked of the page that stands still, which is also the one for
   everybody who has asked for less motion. */
const page = await open(1440, { reducedMotion: 'reduce' });
await up(page);
{
  const lost = [];
  for (const p of [...PLACES].reverse()) {
    await page.locator(`.ltab tr[data-row="${p.id}"] button`).click();
    if (!shows(await read(page), p)) lost.push(p.name);
  }
  R.ok(!lost.length, 'each of the 31 can be picked in the list, and the card and the list show the same row', lost.join(' · '));
  const stands = await page.evaluate(() => {
    const top = (s) => Math.round(document.querySelector(s).getBoundingClientRect().top);
    // the picture stands as far under its edge as the notice moves it
    return { picture: top('.stage') - top('main') - (parseFloat(getComputedStyle(document.querySelector('.stage')).translate.split(' ')[1]) || 0), frame: top('.art'), pushed: [...document.querySelectorAll('html, body, body *')].filter((e) => e.scrollTop && !e.closest('main')).map((e) => e.className) };
  });
  R.ok(!stands.picture && !stands.frame && !stands.pushed.length, 'and the picture is in sight again, while the head and the foot of the site stay where they are', JSON.stringify(stands));
}

/* ── §4 ────────────────────────────────────────────────────────────────── */
R.group('§4 · five things to do');
{
  await place(page, TURKEY);
  const off = [], mute = [];
  for (const act of [0, 2, 3, 4, 1]) {
    await page.locator('.seg button').nth(act).click();
    const now = await read(page), column = now.rows.map((r) => r.answers[act][0]);
    const sums = ANSWERS.map((k) => [column.filter((w) => w === STATUS[k].word).length, STATUS[k].many]).filter(([n]) => n).map(([n, many]) => `${n} ${many}`);
    if (!same(now.sums, sums) || now.marked !== act || !same(now.pressed, range(5).map((i) => i === act))) off.push(`${ACTS[act]}: ${now.sums} and not ${sums}`);
    if (![ACTS[act], ...sums, `${TURKEY.name}: ${STATUS[answer(TURKEY, act)].word}`].every((s) => now.said.includes(s))) mute.push(`${ACTS[act]}: “${now.said}”`);
  }
  R.ok(!off.length, 'each of the five changes the sums on the stage to those of its column in the list, and marks its line in the card', off.join(' · '));
  R.ok(!mute.length, 'and each time the sums, and the answer for the place that is picked, are read out', mute.join(' · '));
  const now = await read(page), days = now.rows.map((r) => r.checked[0]).sort(), since = days[0] === days[30] ? `on ${day(days[0])}` : `between ${day(days[0])} and ${day(days[30])}`;
  R.ok(since === CHECKED && now.over.includes(`Every row was checked ${since}.`), `the sentence over the list says what its rows say: checked ${since}`, now.over);
}

/* ── §5 ────────────────────────────────────────────────────────────────── */
R.group('§5 · the keyboard alone');
{
  await page.locator('.lcard select').focus();
  await page.keyboard.type('Jap');
  R.ok(shows(await read(page), named('Japan')), 'a place can be typed into the card');
  const met = { act: 0, row: 0, link: 0, other: 0 };
  for (let i = 0; i < 400; i += 1) {
    await page.keyboard.press('Tab');
    const at = await page.evaluate(() => { const e = document.activeElement; return !e.closest('[data-v7-page]') ? '' : e.matches('.seg button') ? 'act' : e.matches('.ltab th button') ? 'row' : e.matches('a[href^="https:"]') ? 'link' : 'other'; });
    if (!at) break;
    met[at] += 1;
  }
  const links = facts.length + named('Japan').rules.length;
  R.ok(met.act === 5 && met.row === 31 && met.link === links && !met.other, `from there the tab key goes to all five buttons, all 31 names and all ${links} links, and nowhere else`, JSON.stringify(met));
  await page.locator('.seg button').nth(3).focus();
  await page.keyboard.press('Space');
  await page.locator(`.ltab tr[data-row="${named('China').id}"] button`).focus();
  await page.keyboard.press('Enter');
  const now = await read(page);
  R.ok(now.marked === 3 && shows(now, named('China')), 'the space bar presses a button, and the enter key picks a row');
}

/* ── §6 ────────────────────────────────────────────────────────────────── */
R.group('§6 · reduced motion');
{
  const lost = [];
  for (const [i, p] of tour.entries()) {
    await page.locator('.seg button').nth(i % 5).click();
    await place(page, p);
    const now = await read(page);
    if (!shows(now, p) || now.marked !== i % 5) lost.push(p.name);
    if (!now.note.includes(`stands still. It shows Europe and “${ACTS[AT_FIRST.act]}”`) || /\bmoving|\bturn/.test(now.note + now.over)) lost.push(`“${now.note}” under “${ACTS[i % 5]}”`);
    if (!same(now.names, tints(AT_FIRST.act))) lost.push(`names in the colours of “${ACTS[i % 5]}” on a picture of “${ACTS[AT_FIRST.act]}”`);
  }
  R.ok(!lost.length && !(await page.locator('.live canvas').count()), 'the picture stands still, all 31 places and all five things to do can still be reached, and the page says what the picture shows meanwhile', [...new Set(lost)].slice(0, 5).join(' · '));
  const click = (x, y) => page.mouse.click(x, y);
  await firstPress('a click', page, click);
  tell('on the still a click', await presses(page, click));
}

/* ── §7 ────────────────────────────────────────────────────────────────── */
R.group('§7 · touch alone, at 390 px');
{
  const phone = await open(390);
  await awake(phone);
  await phone.touchscreen.tap(...await spot(phone, TURKEY));
  R.ok(shows(await read(phone), TURKEY), 'a finger on the globe picks the place that is under it');
  await phone.locator('.seg button').nth(4).tap();
  await phone.locator(`.ltab tr[data-row="${named('South Korea').id}"] button`).tap();
  const now = await read(phone);
  R.ok(now.marked === 4 && shows(now, named('South Korea')) && same(now.names, tints(4)), 'a finger presses a button and picks a row, and the names on the moving globe take the colours of what was asked');
  const wide = await phone.evaluate(() => {
    const box = document.querySelector('.tw'), out = [...document.querySelectorAll('[data-v7-page] *')].filter((e) => !box.contains(e) && !e.closest('.live') && e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 0.5);
    box.scrollLeft = 1e4;
    return { out: out.slice(0, 4).map((e) => `${e.tagName}.${e.className}`), end: Math.round(box.querySelector('td:last-child').getBoundingClientRect().right), box: Math.round(box.getBoundingClientRect().right) };
  });
  R.ok(!wide.out.length && wide.end <= wide.box + 1, 'nothing runs past the edge of the screen, and the list can be pushed until its last column is there', JSON.stringify(wide));
  await phone.context().close();
}
{
  const phone = await open(390, { one: true });
  await awake(phone);
  tell('a finger', await presses(phone, (x, y) => phone.touchscreen.tap(x, y)));
  await phone.context().close();
}
{
  const phone = await open(390, { reducedMotion: 'reduce' }), tap = (x, y) => phone.touchscreen.tap(x, y);
  await up(phone);
  await firstPress('a finger', phone, tap);
  tell('on the still a finger', await presses(phone, tap));
  await phone.context().close();
}

/* ── §8 ────────────────────────────────────────────────────────────────── */
R.group('§8 · no feed has a say');
{
  const texts = [], answered = [];
  for (const answers of [{ status: 503, body: '' }, { json: { height: 1, price: 1, checked: '2020-01-01', status: 'ok', data: [1, 2, 3] } }]) {
    const p = await open(1440, { reducedMotion: 'reduce' }, answers);
    // the page answers, each feed that was asked has answered, and what came of it is on the page
    await up(p);
    answered.push((await Promise.all(p.asked.map((r) => r.response()))).filter(Boolean).length);
    await p.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    texts.push((await read(p)).all);
    await p.context().close();
  }
  R.ok(texts[0] === texts[1] && texts[0].length > 5000 && Math.min(...answered) > 0, 'the page says the same whether the feeds are silent or say something else, because nothing on it is live', `${answered.join(' and ')} answers`);
}

await browser.close();
process.exit(R.finish());
