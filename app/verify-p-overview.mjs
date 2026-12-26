/* verify-p-overview.mjs — /monero, the page folder `overview` (V7, XMRIRISH-20261226-64).

   §1 without scripts: every line of both states stands there, at 390 and 1,440 px, and no live figure does
   §2 the two states: by keyboard alone, by touch alone, read out, with a still picture and with a moving one,
      and readable in all three themes also where verify-contrast does not look
   §3 the live figures: two answers of the node, a tip that moves on, and a node that is silent
   §4 the fixed facts, counted: each with its day and its link
   §5 the coins against Monero's own formula
   §6 the old addresses with a hash
   §7 the chapters are those of nav/ia.ts, and each has its picture
   §8 the payment opens in the mempool, and no address holds its id
   §9 the layout at 390, 1,440 and 1,760 px

   Blind to: whether a source says what the page says of it, whether the picture is beautiful, and what
   the node really answers today. The emission's answer is made by the route's own code, the rest by
   verify-mm-page's made-up node.

   Run against the built site: npm run build, node scripts/serve-dist.mjs, node verify-p-overview.mjs */
// ci-seconds: 25
import { createRequire } from 'node:module';
import { BASE, launchChromium } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';
import { handler, txIn, world } from './verify-mm-page.mjs';
import * as P from './verify-contrast-page.mjs';
import { HASH_REDIRECTS, R as AT } from './scripts/routes.mjs';
import { IA } from './src/nav/ia.ts';
import { FACTS, TAIL_BLOCK } from './src/v7/overview/facts.ts';
import { YEARS } from './src/v7/overview/shared/years.ts';

const { handleEmission } = createRequire(import.meta.url)('../api/xmr.js');
const R = makeReporter('verify-p-overview');
const { browser } = await launchChromium({ gl: true });
const ID = '08cef678e63e81960cd7569314bf268792411fc3bf429af7a2c786ea50207a3e';
const LAST = YEARS.at(-1);
const whole = (n) => Math.round(n).toLocaleString('en-US');
const short = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(2)} M` : `${Math.round(n / 1e3)} k`);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** The page over a made-up node. `w.head` is its newest block, `w.coins` what the emission route says, or null. */
async function open(w = {}, { path = AT.MONERO, width = 1440, height = width < 700 ? 844 : 900, js = true, calm = true, touch = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, javaScriptEnabled: js, reducedMotion: calm ? 'reduce' : 'no-preference', hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage(), node = Object.assign(world({ known: { [`tx/${ID}`]: txIn(ID, 3_836_454) } }), { coins: null, asked2: 0 }, w), answer = handler(node);
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  if (js) await page.addInitScript(() => { window.__XMR_TIER_MS__ = { fast: 500, chain: 300, record: 1000 }; });
  await page.route('**/api/**', (r) => {
    if (!r.request().url().includes('/api/xmr/emission')) return node.silent ? r.fulfill({ status: 503, body: '' }) : answer(r);
    node.asked2++;
    return node.coins ? r.fulfill({ json: node.coins }) : r.fulfill({ status: 503, json: { error: 'Node unavailable' } });
  });
  await page.goto(BASE + path, { waitUntil: 'load' });
  // the page has been taken over by its script once the emission was asked for
  if (js && path.startsWith(AT.MONERO) && !HASH_REDIRECTS.some((h) => path.endsWith(`#${h.hash}`))) await page.waitForFunction(() => performance.getEntriesByType('resource').some((e) => e.name.includes('/api/xmr/emission')), null, { timeout: 15_000 });
  return { ctx, page, node };
}
/** Each line of text that a reader can see on the page. What is live or read out only is left out. */
const lines = (page) => page.evaluate(() => [...document.querySelectorAll('.p-overview *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && !e.closest('[data-live], [data-year^="since"], .prov, .sr-only') && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
  .map((e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(' ').replace(/about/, '').replace(/\s+/g, ' ').trim()).filter(Boolean));
const figures = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.p-overview [data-live]')].map((e) => [e.dataset.live, e.textContent]).concat([['since', document.querySelector('.p-overview [data-year^="since"]').textContent]])));
/** The figures, once they are what they should be, or as they stand after ten seconds. */
async function figuresLike(page, want) {
  await page.waitForFunction((want) => Object.entries(want).every(([k, v]) => (k === 'since' ? document.querySelector('.p-overview [data-year^="since"]') : document.querySelector(`.p-overview [data-live="${k}"]`))?.textContent === v), want, { timeout: 10_000 }).catch(() => {});
  return figures(page);
}
const states = ['What the world sees', 'What you see'];
const seg = (page, m) => page.locator('.p-overview .seg button').nth(m);
const pressed = (page) => page.$$eval('.p-overview .seg button', (e) => e.map((x) => x.getAttribute('aria-pressed')).join());
/** Where the lines of the pins end, once all three hang. They stand in the order in which the pins were hung, so they are sorted. */
async function leads(page) {
  await page.waitForFunction(() => document.querySelectorAll('.p-overview .leads circle').length === 3, null, { timeout: 4_000 }).catch(() => {});
  return page.$$eval('.p-overview .leads circle', (e) => e.map((c) => `${c.getAttribute('cx')} ${c.getAttribute('cy')}`).sort());
}

try {
  /* ── §1 ── */
  R.group('§1 · without scripts');
  for (const width of [390, 1440]) {
    const live = await open({}, { width }), a = await lines(live.page);
    await seg(live.page, 1).click();
    const all = [...new Set([...a, ...await lines(live.page)])];
    await live.ctx.close();
    const dead = await open({}, { width, js: false }), there = await lines(dead.page), gone = all.filter((l) => !there.some((t) => t.includes(l)));
    R.ok(all.length > 70 && !gone.length, `${width} px: all ${all.length} lines of both states can be read without a script`, gone.slice(0, 6).join(' · '));
    const rows = await dead.page.evaluate(() => ['h1', 'h1#page-title', '.p-overview .rec > div', '.p-overview .years li', '.p-overview .chapters li'].map((s) => document.querySelectorAll(s).length).join());
    R.ok(rows === `1,1,8,13,${chaptersOf().length}`, `${width} px: one title, the 8 lines of the payment, 13 years and every chapter are in the file (${rows})`);
    const f = Object.values(await figures(dead.page));
    R.ok(f.length === 4 && f.every((x) => x === '—'), `${width} px: the 4 live figures are em-dashes there (${f.join(' ')})`);
    await dead.ctx.close();
  }

  /* ── §2 ── */
  R.group('§2 · the two states of the picture');
  {
    const { ctx, page } = await open();
    const words = () => page.$$eval('.p-overview .pin', (e) => e.map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
    const before = await words(), ends = await leads(page);
    await seg(page, 0).focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelectorAll('.p-overview .seg button')[1].getAttribute('aria-pressed') === 'true', null, { timeout: 4_000 }).catch(() => {});
    const after = await words();
    R.ok(await pressed(page) === 'false,true' && after.length === 3 && after.every((x, i) => x !== before[i]), 'by keyboard alone: Tab and Enter show the other state, and each of the 3 pins says something else');
    const said = await page.locator('.p-overview [role="status"]').textContent();
    // a pin shows its question in capitals, and what it says is read out in the same words
    const missing = await page.$$eval('.p-overview .pin', (e, said) => e.flatMap((x) => [x.querySelector('b').firstChild.data, x.querySelector('p').textContent]).filter((t) => !said.includes(t)), said);
    R.ok(said.startsWith(states[1]) && !missing.length, 'what the button changed is read out: which state it is, and what each pin says now', missing.join(' · ') || said);
    const second = () => page.evaluate(() => { const i = document.querySelector('.p-overview .live img[data-photo]'); return i ? i.complete && i.naturalWidth > 500 && i.checkVisibility() && i.getBoundingClientRect().width >= document.querySelector('.p-overview .stage').clientWidth : false; });
    await page.waitForFunction(() => { const i = document.querySelector('.p-overview .live img[data-photo]'); return i?.complete && i.naturalWidth > 0; }, null, { timeout: 8_000 }).catch(() => {});
    const shown = await second(), moved = await leads(page);
    R.ok(shown && moved.length === 3 && moved.filter((p) => ends.includes(p)).length === 1, 'with reduced motion the other state has a still of its own, and the pins for who and to whom point elsewhere in it', JSON.stringify([shown, ends, moved]));
    await seg(page, 0).focus();
    await page.keyboard.press('Space');
    await page.waitForFunction(() => !document.querySelector('.p-overview .live img[data-photo]'), null, { timeout: 4_000 }).catch(() => {});
    R.ok(!(await second()) && same(await words(), before) && same(await leads(page), ends), 'and back: the first picture, its words and its pins stand there again');
    await ctx.close();
  }
  {
    const { ctx, page } = await open({}, { width: 390, touch: true });
    await seg(page, 1).tap();
    await page.waitForFunction(() => document.querySelectorAll('.p-overview .seg button')[1].getAttribute('aria-pressed') === 'true', null, { timeout: 4_000 }).catch(() => {});
    R.ok(await pressed(page) === 'false,true' && /2\.5 XMR/.test(await page.locator('.p-overview .much').innerText()), 'by touch alone, at 390 px: a tap shows the other state');
    await ctx.close();
  }
  {
    // the moving picture: how green it is where the door stands that only you can tell from the others
    const { ctx, page } = await open({}, { calm: false });
    await page.waitForSelector('.p-overview .live canvas.on', { timeout: 30_000 });
    const lit = () => page.evaluate(() => {
      const c = document.querySelector('.p-overview .live canvas'), k = c.width / c.clientWidth, g = Object.assign(document.createElement('canvas'), { width: 40, height: 40 }).getContext('2d');
      const [x, y] = window.__door ?? [0, 0];
      g.drawImage(c, (x - 20) * k, (y + 4) * k, 40 * k, 40 * k, 0, 0, 40, 40);
      const d = g.getImageData(0, 0, 40, 40).data; let s = 0;
      for (let i = 1; i < d.length; i += 4) s += d[i];
      return s / 1600;
    });
    await seg(page, 1).click();
    // the door is what stands farthest to the right of the three that the pins point to
    await leads(page);
    await page.evaluate(() => { window.__door = [...document.querySelectorAll('.p-overview .leads circle')].map((c) => [Number(c.getAttribute('cx')), Number(c.getAttribute('cy'))]).sort((a, b) => b[0] - a[0])[0]; });
    const until = async (f) => { let v = 0; for (let i = 0; i < 60; i++) { v = await lit(); if (f(v)) break; await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); } return v; };
    const yours = await until((v) => v > 90);
    await seg(page, 0).click();
    const worlds = await until((v) => v < 45);
    R.ok(yours > 90 && worlds < 45, `in the moving picture that door is lit for you alone (its green goes from ${yours.toFixed(0)} to ${worlds.toFixed(0)} of 255)`);
    await ctx.close();
  }
  for (const width of P.WIDTHS) {
    // verify-contrast measures the state in which the page opens. This is the other one
    const p = await P.openContext(browser, width), bad = [];
    let n = 0;
    await P.visit(p, BASE, AT.MONERO);
    await p.page.evaluate(() => document.querySelectorAll('.p-overview .seg button')[1].click());
    await P.rest(p);
    for (const theme of P.THEMES) {
      await p.page.evaluate((t) => window.__text.theme(t), theme);
      await P.rest(p);
      const m = await P.measure(p, '.p-overview .stage');
      n += m.texts.length;
      for (const t of m.texts) if (P.small(t) || P.faint(t)) bad.push(`${theme} “${t.text}” ${t.fs.toFixed(1)} px, ${t.ratio?.toFixed(2)} to 1`);
    }
    R.ok(n >= 40 && !bad.length, `${width} px: in what you see, no text on the stage is under 12 px or under 4.5 to 1 (${n} in three themes)`, bad.slice(0, 5).join(' · '));
    await p.ctx.close();
  }

  /* ── §3 ── */
  R.group('§3 · the live figures');
  const say = (e, count) => { const all = e.current_supply_xmr + (count - e.current_height) * e.block_reward_current; return { coins: `${(all / 1e6).toFixed(2)} million`, height: whole(count), year: whole(e.block_reward_current * 262_980), since: short((count - 1 - LAST[2]) * e.block_reward_current) }; };
  const one = handleEmission(3_836_622);
  {
    const { ctx, page, node } = await open({ head: 3_836_623, coins: one }), a = say(one, 3_836_624);
    const got = await figuresLike(page, a);
    R.ok(same(got, a), `an answer of the route's own code: ${got.coins} XMR at block ${got.height}, ${got.year} in a year, ${got.since} since ${LAST[0] + 1}`, JSON.stringify(a));
    node.head += 40_000;
    const b = say(one, node.head + 1), then = await figuresLike(page, b);
    R.ok(same(then, b) && b.coins !== a.coins && node.asked2 === 1, `40,000 blocks later the coins have gone on with the tip, and the emission was asked once (${then.coins} at ${then.height})`, JSON.stringify([b, node.asked2]));
    const two = { ...one, current_height: 4_400_100, current_supply_xmr: 21_512_345.6, block_reward_current: 0.7 };
    const other = await open({ head: 4_400_103, coins: two }), c = say(two, 4_400_104), otherwise = await figuresLike(other.page, c);
    R.ok(same(otherwise, c) && Object.keys(a).every((k) => a[k] !== otherwise[k]), `another answer changes all 4 figures (${Object.values(otherwise).join(' · ')})`, JSON.stringify(c));
    await other.ctx.close(); await ctx.close();
  }
  {
    const { ctx, page } = await open({ head: 3_836_623 }), want = { coins: '—', height: '3,836,624', year: '—', since: '—' }, got = await figuresLike(page, want);
    const note = await page.locator('.p-overview .sum').innerText();
    R.ok(same(got, want) && !/NaN|undefined|null|Infinity|about/.test(note) && !page.errors.length, `the emission is silent: em-dashes for what it says, and the block goes on (${note.replace(/\s+/g, ' ')})`, JSON.stringify(got));
    await ctx.close();
  }
  {
    const { ctx, page } = await open({ silent: true }), want = { coins: '—', height: '—', year: '—', since: '—' };
    await page.waitForFunction(() => /down|unavailable|error/i.test(document.querySelector('.p-overview .prov')?.textContent ?? ''), null, { timeout: 10_000 }).catch(() => {});
    const got = await figures(page), prov = await page.locator('.p-overview .prov').innerText();
    R.ok(same(got, want) && !/live/i.test(prov) && prov.trim() !== 'NODE', `a silent node leaves 4 em-dashes, and the source says so (${prov.trim()})`, JSON.stringify(got));
    await ctx.close();
  }

  /* ── §4 and §7, on one page ── */
  {
    const { ctx, page } = await open({ coins: one });
    R.group('§4 · the fixed facts');
    const shown = await page.$$eval('.p-overview [data-fact]', (e) => e.map((x) => ({ is: x.dataset.fact, days: [...x.querySelectorAll('time')].map((t) => t.dateTime), links: [...x.querySelectorAll('a')].map((a) => a.href) })));
    const known = Object.entries(FACTS), bad = known.filter(([, f]) => !/^20\d\d(-\d\d-\d\d)?$/.test(f.day) || !f.links.length || !f.links.every(([name, href]) => name && /^https:\/\/[^/]+\/./.test(href)));
    R.ok(known.length === 2 && !bad.length, `facts.ts holds ${known.length} facts, each with a day and a link`, bad.map(([k]) => k).join());
    const off = known.filter(([k, f]) => !shown.some((s) => s.is === k && s.days.includes(f.day) && f.links.every(([, href]) => s.links.includes(href)))).map(([k]) => k);
    R.ok(!off.length && shown.length === known.length + 1, `each of them stands on the page with that day and that link, beside the payment: ${shown.map((s) => s.is).join(', ')}`, off.join());
    const day = shown.find((s) => s.is === 'payment')?.days[0];
    R.ok(/^2026-12-26T14:18/.test(day ?? '') && await page.locator('.p-overview [data-opens="payment"]').count() === 1, 'the payment has its day, and it opens in the mempool instead of a link to elsewhere');

    R.group('§7 · the chapters');
    const cards = await page.$$eval('.p-overview .chapters a', (e) => e.map((a) => [a.querySelector('b').textContent, a.getAttribute('href'), a.querySelector('p')?.textContent ?? null])), want = chaptersOf();
    R.ok(want.length > 5 && same(cards, want), `the ${cards.length} chapters have the names, the order, the addresses and the lines of nav/ia.ts`, JSON.stringify(cards));
    const title = await page.locator('.p-overview section:has(.chapters) h2').textContent();
    R.ok(title.startsWith(['Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][want.length - 5]), `and the title counts them: "${title}"`);
    await page.locator('.p-overview .chapters').scrollIntoViewIfNeeded();
    for (const img of await page.locator('.p-overview .chapters img').all()) await img.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => [...document.querySelectorAll('.p-overview .chapters img')].every((i) => i.complete), null, { timeout: 8_000 }).catch(() => {});
    const pics = await page.$$eval('.p-overview .chapters a', (e) => e.map((a) => a.querySelector('img')).filter((i) => i?.naturalWidth > 300 && i.width > 100));
    R.ok(pics.length === want.length, `each of them has its picture (${pics.length} of ${want.length})`);
    await ctx.close();
  }

  /* ── §5 ── */
  R.group("§5 · the coins against Monero's own formula");
  {
    // cryptonote_basic_impl.cpp: what is still to come, halved 20 times for each minute of a block, and never under 0.3 XMR a minute
    const MOST = 2n ** 64n - 1n, TWO_MINUTES = 1_009_827, made = new Map(), want = new Set([...YEARS.map((y) => y[2]), TAIL_BLOCK, 3_836_623]);
    let sum = 0n, first = 0;
    for (let h = 0; h <= 3_836_623; h++) {
      const min = h < TWO_MINUTES ? 1n : 2n, by = (MOST - sum) >> (21n - min), least = 300_000_000_000n * min;
      if (by <= least && !first) first = h;
      sum += by > least ? by : least;
      if (want.has(h)) made.set(h, Number(sum / 1_000_000n) / 1e6);
    }
    // the formula alone pays every block in full. The chain paid less for each over the usual size, so it came to the 0.6 a little later
    R.ok(TAIL_BLOCK >= first && TAIL_BLOCK - first < 3_000, `0.6 XMR a block begins at block ${whole(TAIL_BLOCK)}, ${whole(TAIL_BLOCK - first)} after the block that the formula gives if each is paid in full`);
    let to = 0;
    const far = YEARS.map(([year, coins, last]) => { to += coins; return [year, Math.abs(to / made.get(last) - 1)]; }), worst = Math.max(...far.map((f) => f[1]));
    R.ok(YEARS.length === 12 && worst < 2e-4, `at the end of each of the ${YEARS.length} years the coins up to then agree with it, 2014 to 2025 (at most ${(worst * 100).toFixed(4)} % beside it)`, JSON.stringify(far));
    const { ctx, page } = await open({ head: 3_836_623, coins: handleEmission(3_836_624) }), got = await figuresLike(page, say(handleEmission(3_836_624), 3_836_624)), ours = Number.parseFloat(got.coins) * 1e6;
    R.ok(Math.abs(ours - made.get(3_836_623)) < 5_001 + 2e-4 * ours, `and in the tail, at block ${got.height}: ${got.coins} on the page, ${whole(made.get(3_836_623))} by the formula`);
    await ctx.close();
  }

  /* ── §6 ── */
  R.group('§6 · the old addresses with a hash');
  for (const { hash, to } of HASH_REDIRECTS) {
    const { ctx, page } = await open({}, { path: `${AT.MONERO}#${hash}` });
    await page.waitForFunction((to) => location.pathname + location.hash === to, to, { timeout: 10_000 }).catch(() => {});
    const at = await page.evaluate(() => location.pathname + location.hash);
    R.ok(at === to, `${AT.MONERO}#${hash} lands on ${at}`, `it should be ${to}`);
    await ctx.close();
  }
  {
    const { ctx, page } = await open({ head: 3_836_623 }, { path: `${AT.MONERO}#attacks` });
    // once the figures are there the page has long gone on, if it does. Where it has, they are not there at all
    await figuresLike(page, { height: '3,836,624' }).catch(() => {});
    const at = await page.evaluate(() => location.pathname + location.hash + document.querySelectorAll('.p-overview h1#page-title').length);
    R.ok(at === `${AT.MONERO}#attacks1`, `any other stays on this page (${at.slice(0, -1)})`);
    await ctx.close();
  }

  /* ── §8 ── */
  R.group('§8 · the payment in the mempool');
  for (const by of ['a click', 'the keyboard']) {
    const { ctx, page } = await open(), link = page.locator('.p-overview [data-opens="payment"]'), before = await page.evaluate(() => history.length);
    if (by === 'a click') await link.click(); else { await link.focus(); await page.keyboard.press('Enter'); }
    await page.waitForFunction((id) => location.pathname === '/live/mempool' && [...document.querySelectorAll('aside, [role="dialog"], section')].some((e) => e.checkVisibility() && e.textContent.replace(/\s/g, '').includes(id.slice(0, 8))), ID, { timeout: 15_000 }).catch(() => {});
    const seen = await page.evaluate((id) => ({ at: location.href.replace(location.origin, ''), shown: document.body.innerText.replace(/\s/g, '').includes(id.slice(0, 8)), kept: JSON.stringify([history.state, { ...localStorage }, { ...sessionStorage }, document.title]).includes(id.slice(0, 8)), steps: history.length }), ID);
    R.ok(seen.at === '/live/mempool' && seen.shown && !seen.kept && seen.steps === before + 1, `by ${by}: it is open in the mempool, and neither the address nor history, storage or title holds its id (${seen.at})`, JSON.stringify(seen));
    await ctx.close();
  }

  /* ── §9 ── */
  R.group('§9 · the layout');
  for (const width of [390, 1440, 1760]) {
    const { ctx, page } = await open({ coins: one }, { width, height: width === 1760 ? 990 : undefined });
    const look = () => page.evaluate(() => {
      const main = document.querySelector('main.main') ?? document.documentElement, box = (e) => e.getBoundingClientRect(), wide = innerWidth;
      const over = [...document.querySelectorAll('.p-overview .pin, .p-overview h1, .p-overview .lede, .p-overview .dock .seg, .p-overview .dock .say')], hit = [];
      over.forEach((a, i) => over.slice(i + 1).forEach((b) => { const p = box(a), q = box(b); if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) hit.push(`${a.className || a.tagName} on ${b.className || b.tagName}`); }));
      const out = [...document.querySelectorAll('.p-overview *')].filter((e) => !e.closest('.live, .leads, .sr-only') && e.checkVisibility() && (box(e).right > wide + 0.5 || box(e).left < -0.5)).map((e) => e.className || e.tagName);
      return { hit, out, high: main.scrollHeight };
    });
    // the drawings are made when they are seen, and none of them may make its box higher
    await page.evaluate(async () => { for (const e of document.querySelectorAll('.p-overview section')) { e.scrollIntoView(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); } });
    await page.waitForFunction(() => [...document.querySelectorAll('.p-overview .coins')].every((e) => e.querySelector('canvas')), null, { timeout: 8_000 }).catch(() => {});
    const a = await look();
    await page.evaluate(() => new Promise((r) => { let n = 30; const f = () => (n-- ? requestAnimationFrame(f) : r()); f(); }));
    // a click of the page's own: a page that grows would never hold still for one of the browser's
    await seg(page, 1).evaluate((b) => b.click());
    const b = await look();
    R.ok(!a.hit.length && !b.hit.length, `${width} px: in both states no pin lies on another, on the title or on the buttons`, [...a.hit, ...b.hit].join(' · '));
    R.ok(!a.out.length && !b.out.length, `${width} px: nothing goes past the edge of the window`, [...new Set([...a.out, ...b.out])].slice(0, 5).join(' · '));
    R.ok(Math.abs(a.high - b.high) < (width < 700 ? 60 : 1), `${width} px: 30 pictures later the page is as high as before (${a.high} px)`, String(b.high));
    await ctx.close();
  }
} catch (e) {
  R.ok(false, `the gate ran to its end`, e.stack?.split('\n').slice(0, 3).join(' · '));
} finally {
  await browser.close();
}
process.exit(R.finish());

function chaptersOf() {
  return IA.flatMap((s) => s.cols).find((c) => c.h === 'Chapters').items.filter((i) => i.p !== AT.MONERO).map((i) => [i.l, i.p, i.note ?? null]);
}
