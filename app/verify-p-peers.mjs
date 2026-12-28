// verify-p-peers.mjs: the galaxies, the addresses and the fixed facts of /operate/peers.
//
//   §1  every fixed fact has its link and its day
//   §2  each of the nine galaxies can be picked in the picture and in the list, by pointer, touch and keyboard
//   §3  each galaxy has an address, and the way back works
//   §4  each name stands beside its galaxy, with and without a script, and lies on no other words
//   §5  in the moving picture a hand flies to a galaxy, to the one beside it and to a planet and back, turns it and comes nearer
//   §6  every word is there without a script, and the names and the cards lead to each other
//
// What the page says, its links and its pictures are in verify-peers, how the picture looks is in verify-stage.
// All but §5 look at the page with reduced motion, where the still stands for the moving picture.
//
// The page has no live figure, and it asks for none.
//
// ci-seconds: 95
//
// Run from app/, with the built site served (scripts/serve-dist.mjs).

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { BASE, launch, launchChromium } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';
import { folderAt } from './scripts/folders.mjs';

const R = makeReporter('verify-p-peers');
const PEERS = '/operate/peers', PAGE = '[data-v7-page="peers"]', { dir } = folderAt(PEERS);
const IDS = ['xmrhub', 'kycrip', 'xmrclub', 'superbrain', 'monerica', 'privacygateway', 'kathie', 'cakewallet', 'mac'];
const day = (at) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(at)).replace('Sept', 'Sep');

const { browser } = await launch();
const mine = (p) => p.waitForFunction((s) => Object.keys(document.querySelector(s) ?? {}).some((k) => k.startsWith('__react')), `${PAGE} .htag`);
async function open({ width = 1440, height = 900, at = '', ...options } = {}) {
  const page = await (await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...options })).newPage();
  page.setDefaultTimeout(10_000); page.setDefaultNavigationTimeout(30_000);
  await page.goto(BASE + PEERS + at, { waitUntil: 'load' });
  if (options.javaScriptEnabled !== false) await mine(page);
  return page;
}
/** Which galaxy each part of the page shows, what the open panel says, and where the focus is. */
const shown = (page) => page.evaluate((s) => {
  const root = document.querySelector(s), panel = root.querySelector('[data-panel]'), at = document.activeElement, r = panel?.getBoundingClientRect();
  const on = (q, of) => [...root.querySelectorAll(q)].map((e) => e.closest(`[data-${of}]`).dataset[of]).join(), by = (a) => document.getElementById(panel?.getAttribute(a))?.textContent ?? '';
  return {
    panel: panel?.dataset.panel ?? '', picture: on('[data-light][aria-current="true"]', 'light'), list: on('li > [aria-current="true"]', 'peer'), card: on('li.on', 'peer'), address: new URLSearchParams(location.search).get('p') ?? '',
    name: by('aria-labelledby'), text: by('aria-describedby'), link: panel?.querySelector('a')?.getAttribute('href') ?? '', seen: !!r && r.top >= 0 && r.bottom <= innerHeight + 1,
    focus: at === panel ? 'panel' : at.dataset.light ? `light ${at.dataset.light}` : at.closest('[data-peer]') ? `card ${at.closest('[data-peer]').dataset.peer}` : at.tagName,
  };
}, PAGE);
const inView = (page) => page.waitForFunction((s) => { const r = document.querySelector(`${s} [data-panel]`)?.getBoundingClientRect(); return r && r.top >= 0 && r.bottom <= innerHeight + 1; }, PAGE, { timeout: 4000 }).catch(() => {});
/** Until nothing has scrolled for 12 frames: the site gives a page its place, too, and either may come last. */
const settled = (page) => page.evaluate(() => new Promise((done) => {
  let was = '', same = 0;
  (function look() {
    const now = `${scrollY} ${document.getElementById('main').scrollTop}`;
    same = now === was ? same + 1 : 0; was = now;
    if (same < 12) requestAnimationFrame(look); else done();
  })();
}));
const gone = (page) => page.waitForSelector(`${PAGE} [data-panel]`, { state: 'detached', timeout: 4000 }).catch(() => {});
/** The page has been told where everything stands on its picture. Until then only the names can be picked. */
const placed = (p) => p.waitForFunction((s) => document.querySelector(`${s} [data-light]`).style.transform, PAGE);
/** A point on the galaxy of a name, on the screen. The name keeps clear of its middle by less than its size. */
const onIt = (e) => { const b = e.getBoundingClientRect(), up = getComputedStyle(e).getPropertyValue('--a').trim() === '1'; return [b.x + b.width / 2, up ? b.bottom + 40 : b.top - 40]; };
/** What is wrong with the names in the picture: one that leaves it, that cannot be picked, or that lies on another or on the words of the stage. */
const crowd = (page) => page.evaluate((s) => {
  const out = [], stage = document.querySelector(`${s} .tags`).getBoundingClientRect(), lines = [], to = (x, y) => document.elementFromPoint(x, y)?.closest('[data-light]')?.dataset.light ?? 'nothing';
  const lies = (r, q) => Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 3, range = (e) => { const w = document.createRange(); w.selectNodeContents(e); return w; };
  for (const e of document.querySelectorAll(`${s} :is(h1, .lede, .hub, .hpanel > *, .dock > *)`)) if (e.checkVisibility({ opacityProperty: true })) for (const r of range(e).getClientRects()) lines.push(['', e.textContent, r]);
  const own = lines.length;
  for (const e of document.querySelectorAll(`${s} [data-light]`)) for (const c of e.children) {
    if (!c.checkVisibility({ visibilityProperty: true })) continue;
    const r = range(c).getBoundingClientRect(), id = e.dataset.light;
    if (r.left < stage.left || r.right > stage.right) out.push(`“${c.textContent}” leaves the picture`);
    for (const f of [0.05, 0.5, 0.95]) if (to(r.left + r.width * f, r.top + r.height / 2) !== id) out.push(`“${c.textContent}” cannot be picked at ${f}`);
    for (const [other, text, q] of lines) if (other !== id && lies(r, q)) out.push(`“${c.textContent}” lies on “${text}”`);
    lines.push([id, c.textContent, r]);
  }
  return own >= 7 && lines.length === own + 18 ? out : [`${own} lines on the stage and ${lines.length - own} of the names were found`];
}, PAGE);

try {
  R.group('§1 · every fixed fact has its link and its day');
  const page = await open(), source = readFileSync(join(dir, 'facts.ts'), 'utf8');
  const listed = [...source.matchAll(/\["[^"]+", "(https:[^"]+)", "\d{4}-\d{2}-\d{2}"\]/g)].map((m) => m[1]);
  const facts = await page.$$eval(`${PAGE} [data-fact]`, (els) => els.map((e) => { const a = e.querySelector('a'), t = e.querySelector('time'); return { id: e.dataset.fact, card: e.closest('[data-peer]').dataset.peer, href: a?.getAttribute('href') ?? '', seen: !!a?.checkVisibility() && !!t?.checkVisibility(), at: t?.dateTime ?? '', day: t?.textContent ?? '' }; }));
  const bare = facts.filter((f) => !f.seen || f.id !== f.card || !/^\d{4}-\d{2}-\d{2}$/.test(f.at) || new Date(f.at) > new Date() || f.day !== day(f.at));
  R.ok(listed.length === 8 && facts.map((f) => f.href).join() === listed.join() && facts.map((f) => f.id).join() === IDS.slice(0, 8).join() && !bare.length,
    `the words of all eight projects that can be read somewhere have a link and the day on which they were read there (${facts.map((f) => f.day).join(', ')})`, JSON.stringify(bare.length ? bare : facts));
  // the scene has no words, only the numbers of its geometry
  const rest = readdirSync(dir).filter((f) => /\.tsx?$/.test(f) && f !== 'facts.ts' && f !== 'scene.ts').map((f) => [f, readFileSync(join(dir, f), 'utf8')]);
  const dated = /\b(?:19|20)\d\d\b|\b\d{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/;
  const loose = rest.flatMap(([f, s]) => s.split('\n').filter((l) => dated.test(l)).map((l) => `${f}: ${l.trim().slice(0, 90)}`));
  R.ok(rest.length >= 2 && !loose.length && dated.test('by 1 Jun') && dated.test('since 2018'), `no other file of the page has a day or a year typed into it (${rest.map(([f]) => f).join(', ')})`, loose.join('\n'));
  const planets = source.match(/PLANETS_READ = "(\d{4}-\d{2}-\d{2})"/)?.[1], beside = await page.$$eval(`${PAGE} .pages`, (els) => els.map((e) => [e.querySelectorAll('a').length, e.querySelector('time')?.dateTime, e.querySelector('time')?.textContent].join(' ')));
  R.ok(new Date(planets) <= new Date() && beside.length === 8 && beside.every((b) => b.endsWith(` ${planets} ${day(planets)}`) && !b.startsWith('0 ')), `and so have the pages that are planets, on each of the eight cards (${beside.map((b) => parseInt(b, 10)).join(', ')}, read ${day(planets)})`, beside.join('\n'));
  const cards = Object.fromEntries(await page.$$eval(`${PAGE} li[data-peer]`, (els) => els.map((e) => [e.dataset.peer, { name: e.querySelector('h3').textContent, text: e.querySelector('h3 + b + p').textContent, link: e.querySelector('.src a')?.getAttribute('href') ?? '' }])));
  await page.context().close();

  R.group('§2 · each of the nine galaxies can be picked in the picture and in the list, by pointer, touch and keyboard');
  const light = (p, id) => p.locator(`${PAGE} [data-light="${id}"]`), card = (p, id) => p.locator(`${PAGE} li[data-peer="${id}"] > a`), shut = (p) => p.locator(`${PAGE} [data-panel] button`);
  const tablet = { width: 1180, height: 820, hasTouch: true }, hand = { width: 390, height: 844, hasTouch: true, isMobile: true };
  const ways = [
    ['pointer, on the galaxy itself', {}, 'light', async (p, id) => { await placed(p); await p.mouse.click(...await light(p, id).evaluate(onIt)); }, (p) => shut(p).click()],
    ['pointer, on its name in the picture', {}, 'light', (p, id) => light(p, id).click(), (p) => shut(p).click()],
    ['pointer, in the list', {}, 'card', (p, id) => card(p, id).click(), (p) => shut(p).click()],
    ['touch, in the picture on a tablet', tablet, 'light', (p, id) => light(p, id).tap(), (p) => shut(p).tap()],
    ['touch, under the picture on a phone', hand, 'light', (p, id) => light(p, id).tap(), (p) => shut(p).tap()],
    ['touch, in the list on a phone', hand, 'card', (p, id) => card(p, id).tap(), (p) => shut(p).tap()],
    ['keyboard, in the picture', {}, 'light', async (p, id) => { await light(p, id).focus(); await p.keyboard.press('Enter'); }, (p) => p.keyboard.press('Escape')],
    // from the panel, which has the focus, Tab goes to the link, if there is one, and then to the way back
    ['keyboard, in the list', {}, 'card', async (p, id) => { await card(p, id).focus(); await p.keyboard.press('Enter'); }, async (p, id) => { for (let k = cards[id].link ? 2 : 1; k > 0; k--) await p.keyboard.press('Tab'); await p.keyboard.press('Enter'); }],
  ];
  const done = (action) => action.then(() => '', (e) => e.message.split('\n')[0]);
  const tried = await Promise.all(ways.map(async ([by, options, from, pick, close]) => {
    const p = await open(options), wrong = [];
    for (const id of IDS) {
      const stuck = await done(pick(p, id));
      if (stuck) { wrong.push(`${id}: ${stuck}`); break; }
      await inView(p);
      const now = await shown(p), wants = { panel: id, picture: id, list: id, card: id, address: id, ...cards[id], seen: true, focus: 'panel' }, off = Object.keys(wants).filter((k) => now[k] !== wants[k]);
      if (off.length) { wrong.push(`${id}: ${off.map((k) => `${k} is “${now[k]}”, not “${wants[k]}”`).join(', ')}`); break; }
      const held = await done(close(p, id));
      if (held) { wrong.push(`${id}, closing: ${held}`); break; }
      await gone(p);
      const after = await shown(p), kept = ['picture', 'list', 'card', 'address'].filter((k) => after[k]);
      if (kept.length || after.focus !== `${from} ${id}`) { wrong.push(`${id}, closed: ${kept.join(', ') || 'nothing'} still there, focus on ${after.focus}`); break; }
    }
    await p.context().close();
    return [by, wrong];
  }));
  for (const [by, wrong] of tried) R.ok(!wrong.length, `${by}: each opens its panel in view and with the focus on it, where its name and its words are read out; picture, list and address show the same one; and closing it leads back`, wrong.join('\n'));
  const walk = await open(), stops = [];
  for (let k = 0; k < 140; k++) {
    await walk.keyboard.press('Tab');
    const at = await walk.evaluate((s) => { const e = document.activeElement, c = getComputedStyle(e); return { inside: !!e.closest(s), name: e.textContent.trim(), ring: c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 }; }, PAGE);
    if (at.inside) stops.push(at); else if (stops.length) break;
  }
  const controls = await walk.$$eval(`${PAGE} :is(a, button)`, (els) => els.map((e) => e.textContent.trim())), dull = stops.filter((s) => !s.ring);
  R.ok(controls.length >= 80 && stops.map((s) => s.name).join() === controls.join() && !dull.length, `Tab goes to all ${controls.length} links and controls of the page in their order, and each shows that it has the focus`, `${stops.length} stops, without a ring: ${dull.map((s) => s.name).join(' | ')}`);
  await walk.locator(`${PAGE} .dock a`).focus();
  await walk.keyboard.press('Enter');
  const there = await walk.waitForFunction(() => { const r = document.querySelector('#nine h2').getBoundingClientRect(); return r.top >= 0 && r.bottom < innerHeight; }, null, { timeout: 5000 }).then(() => true, () => false);
  // the shell round main cuts off what is too high, and a link can scroll it all the same: then the header is gone
  const shell = await walk.evaluate(() => { let moved = 0; for (let e = document.querySelector('main').parentElement; e !== document.documentElement; e = e.parentElement) moved += e.scrollTop; return moved; });
  R.ok(there && !shell && await walk.evaluate(() => location.hash) === '#nine', `“See all nine” leads to the cards, and the site round the page stays where it is (${shell})`);
  await walk.context().close();

  R.group('§3 · each galaxy has an address, and the way back works');
  const cold = await open(), phone = await open(hand), missed = [], over = [];
  await Promise.all([cold, phone].map(async (p) => {
    for (const id of IDS) {
      await p.goto(`${BASE}${PEERS}?p=${id}`, { waitUntil: 'load' });
      await inView(p);
      await settled(p);
      const now = await shown(p);
      if ([now.panel, now.picture, now.list, now.card].some((x) => x !== id) || now.name !== cards[id].name || now.focus !== 'BODY' || !now.seen) missed.push(`?p=${id}${p === phone ? ' on a phone' : ''}: ${JSON.stringify(now)}`);
      if (p === cold) for (const [width, height] of [[1200, 860], [1440, 900]]) { await p.setViewportSize({ width, height }); await settled(p); over.push(...(await crowd(p)).map((c) => `${id}, ${width}: ${c}`)); }
    }
  }));
  R.ok(!missed.length, `each of the nine addresses opens its own galaxy, at the desk and on a phone, with its panel in view and the focus where a page begins (${2 * IDS.length - missed.length} of ${2 * IDS.length})`, missed.join('\n'));
  R.ok(!over.length, 'and while the still stands no name lies on the words of any of the nine, at 1200 and at 1440 px', over.slice(0, 6).join('\n'));
  await phone.context().close();
  await cold.goto(`${BASE}${PEERS}?p=nobody`, { waitUntil: 'load' });
  await mine(cold);
  const nobody = await shown(cold), left = await cold.$$eval(`${PAGE} :is(li[data-peer], .tags [data-light]), h1`, (els) => els.filter((e) => e.checkVisibility()).length);
  R.ok(!nobody.panel && !nobody.picture && !nobody.list && left === 19, `an address that nobody has opens nothing, and the page stands there whole (${left} of 19)`);
  const step = async (go, id) => { await go; await cold.waitForFunction(([s, i]) => (document.querySelector(`${s} [data-panel]`)?.dataset.panel ?? '') === i, [PAGE, id], { timeout: 5000 }).catch(() => {}); return Object.values(await shown(cold)).slice(0, 5).join('/'); };
  const same = (id) => Array(5).fill(id).join('/');
  await cold.goto(BASE + PEERS, { waitUntil: 'load' });
  await mine(cold);
  const trail = [await step(light(cold, 'xmrhub').click(), 'xmrhub'), await step(light(cold, 'mac').click(), 'mac'), await step(cold.goBack(), 'xmrhub'), await step(cold.goBack(), ''), await step(cold.goForward(), 'xmrhub')];
  R.ok(trail.join() === ['xmrhub', 'mac', 'xmrhub', '', 'xmrhub'].map(same).join(), 'one galaxy after the other can be picked, and Back and Forward go the same way', trail.join('\n'));
  await cold.goto(`${BASE}${PEERS}?p=superbrain`, { waitUntil: 'load' });
  await mine(cold);
  const apps = cold.locator(`${PAGE} li[data-peer="superbrain"] .src a`).last();
  // in the first tenth of a second the site takes no scrolling for the reader's own. After that it keeps a place once a frame has shown it
  await settled(cold);
  await apps.scrollIntoViewIfNeeded();
  await settled(cold);
  await apps.click();
  const hub = await cold.waitForSelector('[data-v7-page="superstress"] h1', { timeout: 10000 }).then(() => new URL(cold.url()).pathname, () => 'nowhere');
  const again = await step(cold.goBack(), 'superbrain');
  await settled(cold);
  const lands = await apps.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight ? 'in view' : `at ${Math.round(r.top)} px`; });
  R.ok(hub === '/operate/superstress' && again === same('superbrain') && lands === 'in view', `the link from Superbrain’s card to the five apps arrives, and Back leads to the galaxy that was open and to that link (${hub}, ${again.split('/')[0]}, ${lands})`);
  const palette = () => cold.locator('[role="dialog"]').count(), layers = [];
  await cold.keyboard.press('Control+k');
  await cold.waitForSelector('[role="dialog"]', { timeout: 5000 }).catch(() => {});
  layers.push(await palette(), (await shown(cold)).panel);
  await cold.keyboard.press('Escape');
  await cold.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 5000 }).catch(() => {});
  layers.push(await palette(), (await shown(cold)).panel);
  await cold.keyboard.press('Escape');
  await gone(cold);
  layers.push((await shown(cold)).panel);
  R.ok(layers.join() === '1,superbrain,0,superbrain,', 'the command palette opens over a panel, the first Escape closes it alone, and the second one the panel', layers.join());
  await cold.context().close();

  R.group('§4 · each name stands beside its galaxy, with and without a script, and lies on no other words');
  const windows = await Promise.all([[1440, 900], [1760, 990], [1440, 1080], [1440, 1400], [1280, 1024], [1024, 768], [1000, 1300]].map(async ([width, height]) => {
    const p = await open({ width, height }), dry = await open({ width, height, javaScriptEnabled: false });
    const spots = (q) => q.$$eval(`${PAGE} [data-light]`, (els) => els.map((e) => { const s = e.closest('.tags').getBoundingClientRect(), m = new DOMMatrixReadOnly(getComputedStyle(e).transform); return [m.e, m.f, s.width, s.height]; }));
    const [on, off] = [await spots(p), await spots(dry)], apart = Math.max(...on.flatMap((a, k) => a.map((n, i) => Math.abs(n - off[k][i]))));
    const clash = await crowd(p);
    await p.context().close(); await dry.context().close();
    return [`${width} x ${height}: the script and the stylesheet put all nine at the same places (${apart.toFixed(1)} px apart), inside the picture, and none on another or on the words of the stage`, on.length === 9 && apart <= 1 && !clash.length, clash];
  }));
  for (const [says, ok, clash] of windows) R.ok(ok, says, clash.join('\n'));

  R.group('§5 · in the moving picture a hand flies to a galaxy and to a planet and back, turns it and comes nearer');
  const lit = await launchChromium({ gl: true });
  try {
    const p = await (await lit.browser.newContext({ viewport: { width: 1200, height: 860 }, reducedMotion: 'no-preference' })).newPage();
    p.setDefaultTimeout(60_000);
    /** Until it holds in the page: without a graphics card the pictures come slowly. */
    const until = (test, ...arg) => p.waitForFunction(test, [PAGE, ...arg], { timeout: 45_000 }).then(() => true, () => false);
    /** Until `n` more pictures have moved the names. */
    const drawn = (n) => p.evaluate(([s, n]) => new Promise((done) => { const e = document.querySelector(`${s} [data-light="xmrhub"]`); let last = e.style.transform, k = 0; (function look() { if (e.style.transform !== last) { last = e.style.transform; k++; } if (k < n) requestAnimationFrame(look); else done(); })(); }), [PAGE, n]);
    const heading = (says) => until(([s, says]) => document.querySelector(`${s} [data-panel] h2`)?.textContent === says, says), nine = () => until(([s]) => !document.querySelector(`${s} [data-panel]`) && document.querySelectorAll(`${s} [data-light]:not([data-off])`).length === 9);
    const spots = () => p.$$eval(`${PAGE} [data-light]`, (els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y]; }));
    await p.goto(BASE + PEERS, { waitUntil: 'load' });
    await p.waitForSelector(`${PAGE} .live canvas.on`);
    for (const [width, height] of [[1024, 768], [1440, 1080], [1366, 768], [1920, 1080], [1200, 860]]) {
      await p.setViewportSize({ width, height });
      await drawn(6);
      const clash = await crowd(p);
      R.ok(!clash.length, `${width} x ${height}: all nine names are inside the moving picture, and none lies on another or on the words of the stage`, clash.join('\n'));
    }
    const name = p.locator(`${PAGE} [data-light="kycrip"]`), moon = p.locator(`${PAGE} .ptag`, { hasText: 'Ripley wallet' });
    await p.mouse.click(...await name.evaluate(onIt));
    const near = await heading('kyc.rip') && await until(([s]) => document.querySelectorAll(`${s} .ptag:not([data-off])`).length >= 5), there = await p.evaluate((s) => ({ at: location.search, left: document.querySelectorAll(`${s} [data-light]:not([data-off])`).length, all: document.querySelectorAll(`${s} .ptag`).length }), PAGE);
    R.ok(near && there.at === '?p=kycrip' && there.left === 0 && there.all === 7, `a click on a galaxy flies there: its words, its address and its seven planets, and the nine names are gone (${JSON.stringify(there)})`);
    /** The names of the planets that lie on the words, of all that have been shown in 20 pictures. */
    const under = () => p.evaluate(([s]) => new Promise((done) => {
      const out = new Set(); let k = 0;
      (function look() {
        const lines = [...document.querySelectorAll(`${s} [data-panel] > *`)].flatMap((e) => { const w = document.createRange(); w.selectNodeContents(e); return [...w.getClientRects()]; });
        for (const e of document.querySelectorAll(`${s} .ptag:not([data-off])`)) { const r = e.getBoundingClientRect(); if (lines.some((q) => Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1)) out.add(e.textContent); }
        if (++k < 20) requestAnimationFrame(look); else done([...out]);
      })();
    }), [PAGE]);
    // a planet goes on round its galaxy, so it is clicked where it is now
    const spot = await moon.boundingBox();
    await p.mouse.click(spot.x + spot.width / 2, spot.y + spot.height / 2);
    const on = await heading('Ripley wallet'), page_ = await p.$eval(`${PAGE} [data-panel]`, (e) => [e.querySelector('a').getAttribute('href'), e.querySelector('button').textContent].join(' · '));
    R.ok(on && page_ === 'https://kyc.rip/wallet · Back to kyc.rip', `a click on a planet flies on to it, with its words, its page and the way back (${page_})`);
    await p.waitForTimeout(2500);   // until it is there
    const lies = await under();
    R.ok(!lies.length, 'and no name of a planet lies on the words of the one that is open', lies.join(', '));
    await p.keyboard.press('Escape');
    const back = await heading('kyc.rip'), at = () => p.evaluate(() => document.activeElement.dataset.light ?? document.activeElement.dataset.panel ?? document.activeElement.tagName);
    // a name that comes back cannot have the focus in its first picture or two, and without a graphics card those take a second
    const took = await until(([s]) => { const e = [...document.querySelectorAll(`${s} .ptag:not([data-off])`)].find((e) => e.textContent === 'Ripley wallet'); e?.focus(); return !!e && document.activeElement === e; });
    await p.keyboard.press('Enter');
    const again = await heading('Ripley wallet');
    await p.waitForTimeout(2500);   // until it is there, and its name is gone
    const read = await at();
    R.ok(took && again && read === 'kycrip', `a planet can be picked by keyboard, too, and the focus comes to its words (focus on ${read})`);
    // a press on the picture takes the focus away from the words, and the way back leads to the name nevertheless
    await p.mouse.move(760, 780); await p.mouse.down(); await p.mouse.move(790, 780, { steps: 4 }); await p.mouse.up();
    const away = await at();
    await p.keyboard.press('Escape');
    const out = await heading('kyc.rip');
    await p.keyboard.press('Escape');
    const home = await nine() && await until(() => !['BODY', 'MAIN'].includes(document.activeElement.tagName)), focus = await at();
    R.ok(back && out && away === 'MAIN' && home && focus === 'kycrip', `the first Escape leads back to the galaxy, and the second to all nine and to its name, after a drag, too (focus on ${away}, then on ${focus})`);
    await drawn(30);
    const before = await spots();
    await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
    await drawn(10);
    const turned = Math.max(...(await spots()).map(([x, y], i) => Math.hypot(x - before[i][0], y - before[i][1])));
    R.ok(turned > 100, `the arrows turn the picture as a hand does (a name goes ${turned.toFixed(0)} px)`);
    // and back, so that no name lies where the hand takes hold
    await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft');
    await drawn(30);
    const was = await spots(), grab = [760, 780];
    await p.mouse.move(...grab); await p.mouse.down(); await p.mouse.move(grab[0] - 60, grab[1], { steps: 4 }); await p.mouse.move(grab[0] - 90, grab[1]); await p.mouse.up();
    await drawn(10);
    const now = await spots(), far = Math.max(...now.map(([x, y], i) => Math.hypot(x - was[i][0], y - was[i][1])));
    R.ok(far > 40 && !await p.$(`${PAGE} [data-panel]`), `dragging turns the picture (a name goes ${far.toFixed(0)} px), and picks nothing`);
    const press = async (label) => { for (let k = 0; k < 2; k++) await p.getByRole('button', { name: label, exact: true }).click(); };
    await press('Nearer');
    const into = await until(([s]) => document.querySelector(`${s} [data-panel]`)), which = (await shown(p)).panel;
    await p.waitForTimeout(2000);   // while it flies there, no hand changes the way
    await press('Farther');
    R.ok(into && IDS.includes(which) && await nine(), `+ leads from all nine into the nearest galaxy (${which}), and − out of it again`);
    await p.goto(`${BASE}${PEERS}?p=superbrain`, { waitUntil: 'load' });
    await until(([s]) => document.querySelectorAll(`${s} .ptag:not([data-off])`).length >= 3);
    await p.mouse.click(180, 530);   // xmr.club, which stands there, large, on the left of Superbrain
    const beside = await heading('xmr.club'), told = `${await p.evaluate(() => location.search)}, focus on ${await at()}`;
    R.ok(beside && told === '?p=xmrclub, focus on xmrclub', `while one galaxy is open, a click on another one flies there (${told})`);
  } finally {
    await lit.browser.close();
  }

  R.group('§6 · without a script every word is there, and the names and the cards lead to each other');
  // ‹ and › step on from one to the next, which takes a script, so without one they are not there
  const each = (p) => p.$eval(PAGE, (root) => [...root.querySelectorAll('*')].filter((e) => !(e instanceof SVGElement) && !e.closest('.hands') && e.checkVisibility()).flatMap((e) => [...e.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()).map((n) => n.data.replace(/\s+/g, ' ').trim())));
  for (const width of [1440, 390]) {
    const p = await open({ width }), dry = await open({ width, javaScriptEnabled: false });
    const on = await each(p), without = await each(dry), lost = [...new Set(on.filter((w) => !without.includes(w)))];
    R.ok(on.length > 120 && !lost.length && !await dry.$(`${PAGE} [data-panel]`), `${width} px: all ${on.length} pieces of text, and no panel is open`, lost.join(' | '));
    const strayed = [];
    for (const id of IDS) for (const [from, to] of [[light(dry, id), `li[data-peer="${id}"]`], [card(dry, id), `[data-light="${id}"]`]]) {
      await from.click();
      const at = await dry.$eval(`${PAGE} ${to}`, (e) => { const r = e.getBoundingClientRect(), b = e.querySelector('b'); return { target: e.matches(':target'), top: Math.round(r.top), seen: r.top >= 0 && r.top < innerHeight / 2 + 100, marked: getComputedStyle(e).outlineStyle !== 'none' || getComputedStyle(b).color === getComputedStyle(b.nextElementSibling).color }; });
      if (!at.target || !at.seen || !at.marked) strayed.push(`to ${to}: ${JSON.stringify(at)}`);
    }
    R.ok(!strayed.length, `${width} px: each of the nine names leads to its card and the card back to the name, and each of them shows that it was picked`, strayed.join('\n'));
    await p.context().close(); await dry.context().close();
  }
} catch (error) {
  R.ok(false, `the gate stopped: ${error.message}`, error.stack);
} finally {
  await browser.close();
}
process.exit(R.finish());
