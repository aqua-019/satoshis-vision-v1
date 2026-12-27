// verify-p-attacks.mjs · /monero/attacks: ten cracks in a vessel, nine mended with gold and one still open.
//
// An attack that never was damages the word of the whole site. So this gate holds facts.ts, the page and the
// picture against each other: each attack has the day it was found, the day it was over and who said so, what
// the page says of it follows from those days, and the vessel has a seam for each of them and for nothing else.
//
//   §1  the facts themselves, and the vessel that is drawn from them
//   §2  the page without a script, at 390 and at 1,440 px, and what may not stand on it
//   §3  an attack picked in the list: the card, the picture and the rows below say the same, and its crack shines
//   §4  a grain for each day · §5 the keyboard alone · §6 reduced motion · §7 touch alone, on a phone
//   §8  no feed has a say
//
// What it cannot know is whether a link still says what it said when somebody read it. It has its own way to write
// a day and to count days, so that a mistake in those of the page shows.
//
// ci-seconds: 20

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { BASE, launchChromium, makeReporter } from './verify-lib.mjs';

const R = makeReporter('verify-p-attacks'), AT = `${BASE}/monero/attacks`;
const file = (p) => fileURLToPath(new URL(p, import.meta.url)), FOLDER = file('./src/v7/attacks');
const OUT = mkdtempSync(join(tmpdir(), 'attacks-'));
process.on('exit', () => rmSync(OUT, { recursive: true, force: true }));
const load = async (name) => {
  const out = await build({ stdin: { contents: readFileSync(`${FOLDER}/${name}`, 'utf8'), loader: 'ts', resolveDir: FOLDER }, bundle: true, format: 'esm', write: false, alias: { '@': file('./src') } });
  const at = join(OUT, `${name}.mjs`);
  writeFileSync(at, out.outputFiles[0].text);
  return import(pathToFileURL(at).href);
};
const { ATTACKS, AT_FIRST, CHECKED, DRAWN, GUESS, PAID, PERSON } = await load('facts.ts');

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const range = (n) => [...Array(n).keys()];
/** The names of those that are not as they should be. */
const wrong = (list, ok, name = (x) => x.name) => list.filter((x, i) => !ok(x, i)).map(name).join(' · ');

/** A year, a month or a day that the calendar has. */
const inCalendar = (s) => /^\d{4}(-\d\d){0,2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
const goesOut = (s) => { try { const u = new URL(s); return u.protocol === 'https:' && u.hostname.includes('.'); } catch { return false; } };
/** 19 February 2017, April 2017 or 2017. */
const written = (iso) => [iso.length > 7 && Number(iso.slice(8)), iso.length > 4 && new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' }).format(new Date(iso)), iso.slice(0, 4)].filter(Boolean).join(' ');
const short = (iso) => written(iso).replace(/[A-Z][a-z]+/, (m) => m.slice(0, 3));
const between = (a, b) => (Date.parse(b) - Date.parse(a)) / 864e5;
/** 19 to 22 February 2017, and never the same month or year twice. */
const span = (a, b) => { const [A, B] = [written(a).split(' '), written(b).split(' ')]; return `${A.slice(0, A[2] !== B[2] ? 3 : A[1] !== B[1] ? 2 : 1).join(' ')} to ${B.join(' ')}`; };

/** What the page has to show of a link, of an attack, and of a heading in the two lists at the end. */
const by = (l) => [l.what, l.url, l.day ?? null, l.day ? written(l.day) : ''];
const row = (a) => ({ day: [a.day, written(a.day)], name: a.name, words: a.words, end: a.end, open: !!a.open, on: [a.found, a.over].map(([what, d]) => [what, d, written(d)]), by: a.by.map(by) });
/** The card is narrow: a short day, and every link, but without the day on which it was said. */
const card = (a) => ({ ...row(a), day: [a.day, short(a.day)], by: a.by.map((l) => [l.what, l.url, null, '']) });
const note = (n) => [n.name, n.words, n.by.map(by)];
/** Of what the page sums up in a sentence: how many cracks there are, and how many of them are closed. */
const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], shut = WORDS[ATTACKS.filter((a) => !a.open).length];
const SUMS = `These are ${WORDS[ATTACKS.length]} of Monero’s cracks. ${shut[0].toUpperCase()}${shut.slice(1)} are closed.`;

/* ── §1 ────────────────────────────────────────────────────────────────── */
R.group('§1 · the facts, and the vessel that is drawn from them');
{
  const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10), was = (d) => inCalendar(d) && d < tomorrow;
  const loose = wrong(ATTACKS, (a) => [a.found, a.over].every(([what, d]) => what.length > 3 && was(d)) && a.by.length && a.by.every((l) => l.what.length > 3 && goesOut(l.url) && l.day && inCalendar(l.day)) && [a.found[1], a.over[1], ...a.by.map((l) => l.day)].some((d) => d.startsWith(a.day)));
  R.ok(ATTACKS.length === 10 && new Set(ATTACKS.map((a) => a.name)).size === 10 && !loose, `each of the ten attacks has the day it was found, the day it was over and who said so, in ${ATTACKS.flatMap((a) => a.by).length} links that lead out over https, and its day in the list is one of those, or the month of one`, loose || `${ATTACKS.length} attacks`);
  const says = (a) => {
    const [, n] = /^Fixed in (\d+) days$/.exec(a.end) ?? [], [, since] = /^Closed since (.+)$/.exec(a.end) ?? [], [, version] = /^Fixed in ([\d.]+)$/.exec(a.end) ?? [];
    if (a.open) return a.end === 'Still open' && same(a.over, ['Still open on', CHECKED]);
    return n ? Number(n) === between(a.found[1], a.over[1]) : since ? since === written(a.over[1]) : version ? a.by.some((l) => l.what === `Release ${version}` && l.day === a.over[1]) : !/\d|open/.test(a.end);
  };
  const off = wrong(ATTACKS, says, (a) => `${a.name}: “${a.end}”, ${a.found[1]} to ${a.over[1]}`);
  R.ok(!off && ATTACKS.filter((a) => a.open).length === 1 && ATTACKS[9].open, 'what has become of each follows from its days and its links, and the last one alone is open, on the day on which somebody last looked', off);
  const bare = wrong([...PAID, { name: 'how well somebody can guess', by: GUESS }], (n) => n.by.length && n.by.every((l) => goesOut(l.url) && l.day && inCalendar(l.day))) || wrong(PERSON, (n) => n.by.every((l) => goesOut(l.url)));
  R.ok(PAID.length === 3 && PERSON.length === 3 && !bare, 'whatever a company or an office did has a link and a day too, and so has the figure on how well a payment can be guessed', bare);
}
{
  const { default: scene } = await load('scene.ts'), vessel = scene(), points = [];
  for (const _ of vessel.build({ pt: (x, y, z, c, size, kind, seed, whose) => { if (kind === 1 || kind === 2) points.push([kind, whose, x, y, z, c[1] / c[0]]); } }));
  // gold has more than half as much green as red, and the red of the open one less than a quarter
  const seams = range(10).map((i) => points.filter((p) => p[1] === i)), odd = wrong(ATTACKS, (a, i) => seams[i].length > 1000 && seams[i].every((p) => (a.open ? p[0] === 2 && p[5] < 0.25 : p[0] === 1 && p[5] > 0.5)));
  R.ok(!odd && points.every((p) => ATTACKS[p[1]]), 'the vessel has ten seams, one for each attack: nine of gold, and a red one that is open', odd || seams.map((s) => s.length).join(' '));
  const lost = wrong(ATTACKS, (_, i) => {
    const a = new Float32Array(64);
    vessel.state({ t: 9, moving: false }, a, { sel: i });
    const [x, y, z] = vessel.places[`crack${i}`](9) ?? [0, 0, 0], turn = a[0];
    // how much of the seam lies round the place that the card's line leads to, once the vessel has turned
    const round = seams[i].filter(([, , X, Y, Z]) => Math.hypot(X * Math.cos(turn) - Z * Math.sin(turn) - x, Y - y, X * Math.sin(turn) + Z * Math.cos(turn) - z) < 12).length;
    return round > 60 && z > 100 && Math.abs(x) < 40 && same([...a.slice(4, 14)], range(10).map((k) => Number(k === i)));
  });
  R.ok(!lost, 'whichever is picked, the shader is told to light up that seam alone, the vessel turns it to the front, and the line leads to the middle of it', lost);
  // a single picture is there at once. The moving one goes a part of the way with each picture, so it is asked for all of them, sixty a second
  const moving = scene(), a = new Float32Array(64), slow = [];
  let n = 0;
  for (const i of [AT_FIRST.sel, ...range(10).reverse()]) {
    for (const end = n + 240; n < end; n += 1) moving.state({ t: n / 60, moving: true }, a, { sel: i });
    const light = [...a.slice(4, 14)].map((v) => Math.round(v * 100)), z = moving.places[`crack${i}`]()[2];
    if (!same(light, range(10).map((k) => (k === i ? 100 : 0))) || z < 100) slow.push(`${ATTACKS[i].name}: ${light.join(' ')}`);
  }
  R.ok(!slow.length, 'and in the moving picture the light has left the one before and shines on this one four seconds after it was picked, and the vessel has turned to it', slow.slice(0, 3).join(' · '));
}

/* ── the page ──────────────────────────────────────────────────────────── */

/** All that the page says, as somebody reads it: of what cannot be seen it gives back nothing. */
const READ = () => {
  const seen = (e) => !!e && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getBoundingClientRect().height > 8 && Number(getComputedStyle(e).opacity) > 0.95;
  const plain = (e) => e.textContent.replace(/[ \n]+/g, ' ').trim(), text = (e) => (seen(e) ? plain(e) : ''), time = (e) => [e?.getAttribute('datetime') ?? null, text(e)];
  const on = (e) => [...e.querySelectorAll('[data-on]')].filter(seen).map((s) => [s.firstChild.data.trim(), ...time(s.querySelector('time'))]);
  const by = (e) => [...e.querySelectorAll('a')].filter(seen).map((a) => [text(a).replace(/\s↗$/, ''), a.getAttribute('href'), ...time(a.parentElement.querySelector('time'))]);
  const red = (e) => { const [r, g] = getComputedStyle(e).color.match(/\d+/g).map(Number); return r > 200 && g < 160; };
  const one = (e) => ({ day: time(e.querySelector('time')), name: text(e.querySelector('b')), words: text(e.querySelector('p')), end: text(e.querySelector('.fx')), open: red(e.querySelector('.fx')), on: on(e), by: by(e) });
  const list = [...document.querySelectorAll('.alist button')];
  const notes = (id) => [...document.querySelector(id).closest('section').querySelectorAll('li')].filter(seen).map((li) => [text(li.querySelector('b')), text(li.querySelector('p')), by(li)]);
  return {
    card: seen(document.querySelector('.pin')) && one(document.querySelector('.pin')),
    list: list.map((e) => [...time(e.querySelector('time')), text(e.lastElementChild)]),
    pressed: list.flatMap((e, i) => (e.getAttribute('aria-pressed') === 'true' ? [i] : [])),
    red: list.flatMap((e, i) => (e.getAttribute('aria-pressed') !== 'true' && red(e) ? [i] : [])),
    rows: [...document.querySelectorAll('.ten li')].filter(seen).map(one),
    paid: notes('#a-paid'), person: notes('#a-person'),
    held: [...document.querySelectorAll('.held li')].filter(seen).map((li) => [text(li.querySelector('b')), text(li.querySelector('p')), li.querySelector('[role="img"]').getAttribute('aria-label')]),
    checked: time(document.querySelector('.checked time')),
    said: plain(document.querySelector('[data-v7-page] [role="status"]')),
    lede: text(document.querySelector('.stage .lede')),
    guess: by(document.querySelector('#a-paid').parentElement),
    note: text(document.querySelector('.dock .note')),
    off: document.querySelector('.pin').hasAttribute('data-off'),
    all: document.querySelector('[data-v7-page]').innerText,
  };
};
const read = (page) => page.evaluate(READ);
/** Keeps what each canvas has drawn since it was last wiped, so that its grains can be counted. */
const COUNT = () => {
  const own = CanvasRenderingContext2D.prototype, { arc, clearRect } = own;
  own.clearRect = function (...a) { this.canvas.grains = []; return clearRect.apply(this, a); };
  own.arc = function (...a) { this.canvas.grains?.push(a.slice(0, 3)); return arc.apply(this, a); };
};
const { browser } = await launchChromium({ gl: true });
const open = async (width, how = {}, answers = { status: 503, body: '' }, before = () => {}) => {
  const ctx = await browser.newContext({ viewport: { width, height: width < 700 ? 844 : 900 }, hasTouch: width < 700, isMobile: width < 700, ...how });
  await ctx.route('**/api/**', (r) => r.fulfill(answers));
  const page = await ctx.newPage();
  page.asked = [];
  page.on('request', (r) => { if (r.url().includes('/api/')) page.asked.push(r); });
  await page.addInitScript(COUNT);
  await before(page);
  await page.goto(AT, { waitUntil: 'load' });
  return page;
};
/** The still stands, and the page answers: React has taken over its buttons. */
const still = (page) => page.waitForFunction(() => document.querySelector('.stage img')?.naturalWidth > 0 && Object.keys(document.querySelector('.alist button')).some((k) => k.startsWith('__react')));
/** One attack, in the card and in the list on the stage. */
const shows = (now, i) => same(now.card, card(ATTACKS[i])) && same(now.pressed, [i]);
const pick = (page, i) => page.locator('.alist button').nth(i);

/* ── §2 ────────────────────────────────────────────────────────────────── */
R.group('§2 · without a script');

for (const width of [390, 1440]) {
  const page = await open(width, { javaScriptEnabled: false }), now = await read(page);
  const off = wrong(ATTACKS, (a, i) => same(now.rows[i], row(a)) && same(now.list[i], [a.day, short(a.day), a.name]));
  R.ok(now.rows.length === 10 && !off && shows(now, AT_FIRST.sel) && same(now.checked, [CHECKED, written(CHECKED)]), `at ${width} px all ten attacks can be read word for word, each with its days, who said so and what has become of it, and the page says when somebody last looked`, off || `${now.rows.length} rows, ${now.checked}`);
  const gone = [...PAID.filter((n, i) => !same(now.paid[i], note(n))), ...PERSON.filter((n, i) => !same(now.person[i], note(n)))].map((n) => n.name).join(' · ');
  R.ok(now.paid.length === 3 && now.person.length === 3 && !gone && same(now.guess, GUESS.map(by)), `at ${width} px so can those who are paid to look, with the source of how well they can guess, and what breaks first`, gone || JSON.stringify(now.guess));
  R.ok(now.lede.endsWith(SUMS) && now.note === 'The red one is still open' && ATTACKS.filter((a) => a.open).length === 1, `at ${width} px what the page sums up is what the rows say: “${SUMS}”`, `“${now.lede}” “${now.note}”`);
  if (width === 1440) {
    // these stood on the page before, and XMRIRISH-20261226-65 keeps them out
    const unproven = now.all.match(/europol|\bNCA\b|national crime|\bFBI\b|bureau of investigation|ddos|denial.of.service|supply.chain/gi) ?? [];
    R.ok(!unproven.length && now.all.includes('$625,000'), 'nothing stands there that has no source: no bounty of Europol, the NCA or the FBI, no “DDoS 2019”, no “Supply-chain attempts 2022”', unproven.join(' · '));
    const leaks = await page.evaluate(() => [...document.querySelectorAll('[data-v7-page] a')].filter((a) => a.target !== '_blank' || !/noopener/.test(a.rel) || !/noreferrer/.test(a.rel)).map((a) => a.href));
    R.ok(!leaks.length, 'no link tells the other side where its visitor came from', leaks.join(' · '));
  }
  await page.context().close();
}

/* ── §3 ────────────────────────────────────────────────────────────────── */
R.group('§3 · in the list and in the picture');
/** How far from the left the line of the card ends, or null where no line is drawn. With a place to compare it with:
    whether it ends near there. A function and not a string, because the page lets nobody evaluate those. */
const DOT = (near) => {
  const g = [...document.querySelectorAll('.leads g')].find((e) => e.style.display !== 'none'), x = g ? Number(g.querySelector('circle').getAttribute('cx')) : null;
  return near === undefined ? x : x !== null && Math.abs(x - near) < 80;
};
{
  const page = await open(1440);
  await page.waitForSelector('.live canvas.on', { timeout: 60000 });
  R.ok(shows(await read(page), AT_FIRST.sel), `it opens with “${ATTACKS[AT_FIRST.sel].name}”`);
  const front = await page.waitForFunction(DOT).then((h) => h.jsonValue()), lost = [], mute = [], away = [];
  for (const [i, a] of ATTACKS.entries()) {
    await pick(page, i).click();
    const now = await read(page);
    if (!shows(now, i) || !same(now.rows[i], row(a)) || !same(now.red, range(10).filter((k) => ATTACKS[k].open && k !== i))) lost.push(a.name);
    if (![a.name, written(a.day), a.words, a.end].every((x) => now.said.includes(x))) mute.push(a.name);
    // the next crack is 140 pixels away, and the vessel sways by 30 to either side. One that stays away is enough
    if (!away.length) await page.waitForFunction(DOT, front, { timeout: 15000 }).catch(() => away.push(a.name));
  }
  R.ok(!lost.length, 'each of the ten can be picked, the card says the same as its row below, and the open one alone is red', lost.join(' · '));
  R.ok(!mute.length, 'and each time its name, its day, its words and what has become of it are read out', mute.join(' · '));
  R.ok(!away.length, 'and each time the vessel turns until that crack is in front, and the line of the card leads to it', away.join(' · '));
  await page.context().close();
}
/** How much of what lies round each crack in `of` is as bright as a screen can be, in per cent, once `sel` was picked. With
    `__still` the ground draws one picture and no more, so the scene is held back until the page has been asked for that crack. */
const shine = async (sel, of) => {
  let go;
  const asked = new Promise((done) => { go = done; });
  const page = await open(1440, {}, undefined, async (p) => {
    await p.addInitScript(() => { window.__still = { pr: 1 }; });
    await p.route('**/attacks-scene-*.js', async (r) => { await asked; await r.continue(); });
  });
  await still(page);
  await pick(page, sel).click();
  go();
  await page.waitForFunction(() => window.__stills?.attacks, null, { timeout: 60000 });
  const got = await page.evaluate((of) => {
    const { M, places, w, h } = window.__stills.attacks, c = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d'), far = 40;
    c.drawImage(document.querySelector('.live canvas'), 0, 0, w, h);
    return of.map((i) => {
      const p = places[`crack${i}`], [across, up, , deep] = [0, 1, 2, 3].map((k) => M[k] * p[0] + M[k + 4] * p[1] + M[k + 8] * p[2] + M[k + 12]);
      const d = c.getImageData((0.5 + across / deep / 2) * w - far, (0.5 - up / deep / 2) * h - far, 2 * far, 2 * far).data;
      return (100 * d.filter((v, k) => k % 4 === 0 && v > 235).length) / (4 * far * far);
    });
  }, of);
  await page.context().close();
  return got;
};
{
  // two that are neighbours on the vessel, so that both can be seen whichever is picked: the open one, and one of gold
  const [a, b] = [9, 0], [[aa, ba], [ab, bb]] = [await shine(a, [a, b]), await shine(b, [a, b])], n = Math.round;
  R.ok(aa > 2 * ab && bb > 2 * ba, `and in the picture itself the crack that is picked shines: round “${ATTACKS[a].name}” ${n(aa)} % is bright, and ${n(ab)} % when its neighbour is picked, round “${ATTACKS[b].name}” ${n(bb)} % and ${n(ba)} %`);
}

/* What follows needs no moving picture, so it is asked of the page that stands still, which is also the one for
   everybody who has asked for less motion. */
const page = await open(1440, { reducedMotion: 'reduce' });
await still(page);

/* ── §4 ────────────────────────────────────────────────────────────────── */
R.group('§4 · a grain for each day');
const HELD = DRAWN.map(({ at, there }) => { const a = ATTACKS[at], n = between(a.found[1], a.over[1]), many = n.toLocaleString('en'); return { n, said: [a.name, `${span(a.found[1], a.over[1])}, ${there ? 'there for' : 'mended in'} ${many} days`, `${many} grains, one for each day`] }; });
/** The drawings, once all three are there: how many grains each has, and whether each can be seen for itself. */
const GRAINS = (n) => {
  const all = [...document.querySelectorAll('.held [role="img"]')].map((e) => [e, e.querySelector('canvas')]);
  if (all.length !== n || !all.every(([, c]) => c?.grains?.length)) return null;
  return all.map(([e, c]) => [c.grains.length, new Set(c.grains.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`)).size, c.grains.every(([x, y, r]) => x >= r && y >= r && x + r <= e.clientWidth && y + r <= e.clientHeight)]);
};
const grains = async (p) => { await p.locator('.held').scrollIntoViewIfNeeded(); for (const e of await p.locator('.held li').all()) await e.scrollIntoViewIfNeeded(); return p.waitForFunction(GRAINS, HELD.length).then((h) => h.jsonValue()); };
const each = HELD.map(({ n }) => [n, n, true]);
{
  const drawn = await grains(page), now = await read(page);
  R.ok(same(now.held, HELD.map((h) => h.said)), `beside each drawing stand its days, and how many they are: ${HELD.map((h) => h.n.toLocaleString('en')).join(', ')}`, JSON.stringify(now.held));
  R.ok(same(drawn, each), 'each drawing has exactly as many grains, none of them on top of another or over the edge', JSON.stringify(drawn));
}

/* ── §5 ────────────────────────────────────────────────────────────────── */
R.group('§5 · the keyboard alone');
{
  await page.locator('.pin a').last().focus();
  const met = { pick: 0, link: 0, other: 0 };
  for (let i = 0; i < 200; i += 1) {
    await page.keyboard.press('Tab');
    const at = await page.evaluate(() => { const e = document.activeElement; return !e.closest('[data-v7-page]') ? '' : e.matches('.alist button') ? 'pick' : e.matches('a[href^="https:"]') ? 'link' : 'other'; });
    if (!at) break;
    met[at] += 1;
  }
  const links = 1 + GUESS.length + [...ATTACKS, ...PAID, ...PERSON].flatMap((x) => x.by).length;
  R.ok(met.pick === 10 && met.link === links && !met.other, `from the link in the card the tab key goes to all ten attacks and to all ${links} links below, and nowhere else`, JSON.stringify(met));
  await pick(page, 4).focus();
  await page.keyboard.press('Space');
  const first = shows(await read(page), 4);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  R.ok(first && shows(await read(page), 5), 'the space bar picks one, and the enter key the next');
}

/* ── §6 ────────────────────────────────────────────────────────────────── */
R.group('§6 · reduced motion');
{
  const lost = [];
  for (const i of range(10).reverse()) {
    await pick(page, i).click();
    // the frame places the line with the next picture, so the page is read after it
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    const now = await read(page), other = i !== AT_FIRST.sel;
    if (!shows(now, i)) lost.push(ATTACKS[i].name);
    if (now.note.includes(`stands still and shows “${ATTACKS[AT_FIRST.sel].name}”`) !== other) lost.push(`“${now.note}” under “${ATTACKS[i].name}”`);
    if (now.off !== ((await page.evaluate(DOT)) === null)) lost.push(`a line that leads nowhere from “${ATTACKS[i].name}”`);
  }
  R.ok(!lost.length && !(await page.locator('.live canvas').count()), 'the picture stands still, all ten can still be read, and the page says so where the picture shows another one', lost.slice(0, 5).join(' · '));
}

/* ── §7 ────────────────────────────────────────────────────────────────── */
R.group('§7 · touch alone, at 390 px');
{
  const phone = await open(390, { reducedMotion: 'reduce' }), lost = [];
  await still(phone);
  for (const i of [0, 2, 3, 4, 5, 6, 7, 8, 9, 1]) { await pick(phone, i).tap(); if (!shows(await read(phone), i)) lost.push(ATTACKS[i].name); }
  R.ok(!lost.length, 'a finger picks each of the ten', lost.join(' · '));
  const drawn = await grains(phone), out = await phone.evaluate(() => [...document.querySelectorAll('[data-v7-page] *')].filter((e) => !e.closest('.live') && e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 0.5).slice(0, 4).map((e) => `${e.tagName}.${e.className}`));
  R.ok(!out.length && same(drawn, each), 'nothing runs past the edge of the screen, and each day still has a grain of its own', `${out.join(' ')} ${JSON.stringify(drawn)}`);
  await phone.context().close();
}

/* ── §8 ────────────────────────────────────────────────────────────────── */
R.group('§8 · no feed has a say');
{
  const texts = [], answered = [];
  for (const answers of [{ status: 503, body: '' }, { json: { height: 1, price: 1, checked: '2020-01-01', status: 'ok', data: [1, 2, 3] } }]) {
    const p = await open(1440, { reducedMotion: 'reduce' }, answers);
    await still(p);
    answered.push((await Promise.all(p.asked.map((r) => r.response()))).filter(Boolean).length);
    await p.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    texts.push((await read(p)).all);
    await p.context().close();
  }
  R.ok(texts[0] === texts[1] && texts[0].length > 3000 && Math.min(...answered) > 0, 'the page says the same whether the feeds are silent or say something else, because nothing on it is live', `${answered.join(' and ')} answers`);
}

await browser.close();
process.exit(R.finish());
