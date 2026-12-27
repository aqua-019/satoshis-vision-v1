#!/usr/bin/env node
/**
 * verify-p-journey.mjs: Journey, /learn. Ten stones by lantern light, a gate and the morning.
 *
 *   §1  what the page says and where it leads, against the tables below, and that it says nothing else
 *   §2  the static page with scripts blocked, at 390 and 1440 px: every word can be seen
 *   §3  what stands in the picture: ten stones with their numbers, the gate, the sun. Then the walk by arrow keys at
 *       both widths, there and back: each stone in its turn, its words whole while you stand there, and read out
 *   §4  the path can be left at any stone, by keys and by a finger, and walked with reduced motion
 *   §5  the start of FCMP++ is what the daily check says, whatever that is
 *
 * The tables are written out here once more, so that a change on the page alone turns this red.
 * WHAT IT CANNOT SEE: how the picture looks, and that it runs. That is verify-stage's.
 *
 * Run from app/, with the built site served by scripts/serve-dist.mjs: node verify-p-journey.mjs
 */
// ci-seconds: 75
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { folderAt } from './scripts/folders.mjs';
import { BASE, launchChromium, makeReporter } from './verify-lib.mjs';

// the page's own modules, as Node reads them
registerHooks({ resolve: (s, c, next) => next(s.startsWith('@/') ? new URL(`./src/${s.slice(2)}.ts`, import.meta.url).href : s, c) });
const { STONES, WALLETS } = await import('./src/v7/journey/facts.ts');
const { startOf } = await import('./src/v7/timeline/shared/when.ts');
const { default: scene, JZ, zAt } = await import('./src/v7/journey/scene.ts');
const COPY = JSON.parse(readFileSync(new URL('./src/updates/snapshot/updates.json', import.meta.url), 'utf8'));

const UPGRADES = 'https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades';
/** Day, title and words of each stone, then the day, the name and the link of what is said there, and the page of this site that has it as of today. */
const STONE = [
  ['31 October 2008', 'A paper nobody noticed', 'While banks are falling, somebody called Satoshi Nakamoto posts nine pages to a mailing list. They describe cash that needs no bank.',
    ['2008-10-31 The letter https://satoshi.nakamotoinstitute.org/emails/cryptography/1/', '2008-10-31 The nine pages https://bitcoin.org/bitcoin.pdf']],
  ['3 January 2009', 'The first block', 'Satoshi puts a headline of that day into it, about the second rescue of the banks. Nine days later Hal Finney receives the first ten bitcoins.',
    ['2009-01-03 The headline https://github.com/bitcoin/bitcoin/blob/master/src/kernel/chainparams.cpp', '2009-01-12 The first payment https://guinnessworldrecords.com/world-records/696243-first-bitcoin-transaction']],
  ['August 2010', 'The part that was missing', 'On the forum Satoshi thinks aloud: how could a payment be signed without showing by whom? No way is found to build it into Bitcoin.',
    ['2010-08-13 The forum, 13 August https://satoshi.nakamotoinstitute.org/posts/bitcointalk/356/']],
  ['12 December 2010', 'Silence', 'One last public post, a few emails, and then nothing. Of the coins that Satoshi is thought to have mined, almost none has ever moved.',
    ['2010-12-12 The post https://satoshi.nakamotoinstitute.org/posts/bitcointalk/543/', '2011-04-23 An email of April 2011 https://plan99.net/~mike/satoshi-emails/thread5.html', '2026-12-26 The coins https://bitquery.io/investigations/satoshi-nakamoto-net-worth']],
  ['17 October 2013', 'A second stranger', 'Someone who signs as Nicolas van Saberhagen publishes the missing part: rings of signers, and addresses that are used once.',
    ['2013-10-17 The paper, with notes https://www.getmonero.org/resources/research-lab/pubs/whitepaper_annotated.pdf']],
  ['18 April 2014', 'Monero', 'The first block of a coin that is private for everyone and that nobody mined in secret. Within days its users take it over from its founder.',
    ['2014-04-18 The start https://bitcointalk.org/index.php?topic=563821.0', '2014-04-23 The users take over https://bitcointalk.org/index.php?topic=563821.msg6362485#msg6362485']],
  ['2017', 'The amounts disappear', 'RingCT hides how much is paid. From September on it is the rule for every payment.',
    ['2017-01-05 RingCT https://www.getmonero.org/2016/12/14/monero-0.10.1-released.html', `2017-09 The rule since September ${UPGRADES}`]],
  ['2018 to 2022', 'Smaller, and closer to home', 'Bulletproofs shrink a payment by about 80%. RandomX brings the mining back to ordinary computers.',
    ['2018-10-18 The 80% https://www.getmonero.org/2017/12/07/Monero-Compatible-Bulletproofs.html', `2019-11 The upgrades, one by one ${UPGRADES}`]],
  ['Since 2018', 'The doors close', 'One exchange after another stops trading it. People go on using it.',
    ['2018-06-18 Japan, 2018 https://www.businessinsider.jp/article/167666/', '2024-02-20 Binance, 2024 https://www.binance.com/en/support/articles/f73b083ba6834771b07dbe5319917ae5'], 'The payments of today /live/mempool'],
  ['Next', 'The whole chain as a crowd', 'With FCMP++ a payment hides among all outputs there are.', [], 'Where it stands /future'],
];
/** And every other link, in their order. */
const ONWARD = [
  'The four wallets ↗ https://www.getmonero.org/downloads/', 'Markets /live/markets', 'Run a node /operate/node',
  'The river Every event since 2008 /learn/timeline', 'The letters What Satoshi wrote /learn/quotes',
  `The machines Try it with your own hands ${folderAt('/learn/simulators') ? '/learn/simulators' : '/learn/sim'}`,
];
/** The links under each stone, and what they say. */
const SOURCES = STONE.map(([, , , facts, ...today]) => [...facts.map((f) => f.replace(/^\S+ (.+) (\S+)$/, '$1 ↗ $2')), ...today]), said = (link) => link.replace(/ \S+$/, '');
/** The last sentence of the tenth, and the day on which all of this is read. */
const START = ` Its start: ${startOf(COPY.fork)}.`, NOW = '2026-12-26T12:00:00Z';
/** Every word of the page, from the first to the last. */
const ALL = [
  'Leave the path', 'Esc leaves the path', 'Take the lantern. Ten stones.',
  'From a paper that nobody noticed to a coin that refuses to know who you are. It takes about five minutes on foot.',
  'The arrow keys lead from stone to stone, and Escape leaves the path.', 'Scroll to walk ↓',
  ...STONE.flatMap(([when, title, words], i) => [when, title, words, i === 9 ? START : '', ...SOURCES[i].map(said)]),
  'Morning.',
  'Behind the gate it is your turn', 'Three small steps. None of them asks for your name.',
  'Get a wallet', 'Feather or the official Monero GUI on a computer, Cake Wallet or Monerujo on a phone. Write its secret words on paper and tell nobody.', said(ONWARD[0]),
  'Get a little', 'Earn some, swap some, or buy from a person. The Markets page lists the ways.', said(ONWARD[1]),
  'Ask your own node', 'Then nobody sees what you look up. The first sync can take several days, and it runs by itself.', said(ONWARD[2]),
  ...ONWARD.slice(3).map(said),
];

const R = makeReporter('verify-p-journey');
const { browser } = await launchChromium(), wrong = [];
/** The same for each of a list, all at the same time. What each one finds is told in the order of the list. */
const atOnce = async (list, look) => {
  const told = await Promise.all(list.map(async (x) => { const t = []; await look(x, (...a) => t.push(a)); return t; }));
  for (const a of told.flat()) R.ok(...a);
};
const tight = (s) => s.replace(/\s/g, '');
const differ = (got, want) => want.map((w, i) => (got[i] === w ? '' : `${i + 1}: ${JSON.stringify(got[i])} for ${JSON.stringify(w)}`)).filter(Boolean).slice(0, 3).join('\n     ');
/** The place where two texts part. */
const apart = (got, want) => { let k = 0; while (k < want.length && got[k] === want[k]) k++; return [got, want].map((s) => `“…${s.slice(Math.max(0, k - 24), k + 48)}…”`).join(' for '); };

/** The page at a width. `fork` is what the daily check answers; without it no feed does. */
async function open({ width = 1440, js = true, reduce = false, fork } = {}) {
  const phone = width < 700;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 844 : 900 }, isMobile: phone, hasTouch: phone, javaScriptEnabled: js, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(NOW);
  page.on('pageerror', (e) => wrong.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) wrong.push(m.text()); });
  // the rest is still on its way: where a feed has failed, the site lays a notice over the top of every page
  await page.route('**/api/**', (r) => (!r.request().url().includes('src=upgrade') ? undefined
    : fork === undefined ? r.fulfill({ status: 503, json: {} })
    : r.fulfill({ json: { source: 'upgrade', status: 'live', facts: { schema: 1, checkedAt: '2099-01-01T00:00:00Z', fork } } })));
  await page.goto(`${BASE}/learn`, { waitUntil: 'load' });
  // a key pressed before the page listens is lost: the last word is cut away in the same step in which it begins to
  if (js) await page.waitForSelector('[data-v7-page="journey"] .outro[style*="clip-path"]', { state: 'attached' });
  return page;
}

/** Text nodes under `sel` that a reader cannot see in full: outside the view, under something, or faded. Runs in the page. */
const hiddenWords = (sel) => {
  const out = [];
  for (const root of document.querySelectorAll(sel)) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement;
      if (!n.data.trim() || el.closest('.sr-only, [aria-hidden="true"]')) continue;
      let seen = 1, from = 0, to = innerWidth;
      for (let e = el; e; e = e.parentElement) {
        const s = getComputedStyle(e), b = e.getBoundingClientRect();
        seen *= s.visibility === 'hidden' ? 0 : +s.opacity;
        // what sticks out of such a box is cut off, with or without an ellipsis
        if (s.overflowX !== 'visible') [from, to] = [Math.max(from, b.left - 1), Math.min(to, b.right + 1)];
      }
      const range = document.createRange(); range.selectNodeContents(n);
      const free = (x, y) => { const hit = document.elementFromPoint(x, y); return hit && (el === hit || el.contains(hit) || (hit.contains(el) && getComputedStyle(el).pointerEvents === 'none')); };
      const rects = [...range.getClientRects()], bad = seen < 0.99 || !rects.length || rects.some((r) => {
        if (r.left < from || r.right > to || r.top < 0 || r.bottom > innerHeight) return true;
        // from end to end, no two points more than 16 px apart, high and low in the line
        const long = Math.max(0, r.width - 4), n = Math.ceil(long / 16) || 1;
        return Array.from({ length: n + 1 }, (_, k) => r.left + 2 + (k * long) / n).some((x) => [0.25, 0.75].some((at) => !free(x, r.top + at * r.height)));
      });
      if (bad) out.push(n.data.trim());
    }
  }
  return out;
};

R.group('§1 · what is said, and where it leads');
{
  const flat = (facts) => facts.map((f) => `${f.day} ${f.name} ${f.href}`), all = [...STONES.flatMap((s) => s.facts), WALLETS];
  const want = [...STONE.flatMap((s) => s[3]), '2026-12-26 The four wallets https://www.getmonero.org/downloads/'];
  R.ok(want.length === 18 && flat(all).join() === want.join(), `${want.length} fixed facts, each with its day, the name of its source and the link to it`, differ(flat(all), want));
  R.ok(all.every((f) => /^\d{4}(-\d\d){0,2}$/.test(f.day) && !Number.isNaN(Date.parse(f.day)) && f.href.startsWith('https://')), 'each day is one, or as much of it as its source names');

  const page = await open({ js: false });
  const got = await page.$$eval('[data-v7-page="journey"] article', (e) => e.map((a) => [a.querySelector('.m').textContent, a.querySelector('h2').textContent, a.querySelector('p').textContent, [...a.querySelectorAll('.src a')].map((l) => `${l.textContent} ${l.getAttribute('href')}`)]));
  const say = (s) => s.slice(0, 3).join(' | '), wanted = STONE.map((s, i) => say(s) + (i === 9 ? START : ''));
  R.ok(got.length === 10 && got.every((s, i) => say(s) === wanted[i]), 'the static page has the ten stones in their order, word for word', differ(got.map(say), wanted));
  const links = got.map((s) => s[3].join(' · ')), to = SOURCES.map((s) => s.join(' · '));
  R.ok(links.join('|') === to.join('|'), 'and under the words of each stone the links to its sources, by name', differ(links, to));
  const onward = await page.$$eval('.turn a, .next a', (a) => a.map((l) => [...[...l.querySelectorAll('b, b + span')].map((x) => x.textContent), ...(l.querySelector('b') ? [] : [l.textContent]), l.getAttribute('href')].join(' ')));
  R.ok(onward.join('|') === ONWARD.join('|'), 'behind the gate each step and each picture leads where it says', differ(onward, ONWARD));
  const text = tight(await page.$eval('[data-v7-page="journey"]', (e) => e.textContent)), every = tight(ALL.join(''));
  R.ok(text === every, 'and with the title, the gate and the three steps that is every word of the page', apart(text, every));
  R.ok((await page.$$eval('h1', (e) => e.map((h) => h.id))).join() === 'page-title', 'one h1, and it is #page-title');
  await page.context().close();
}

R.group('§2 · every word can be seen with scripts blocked');
await atOnce([390, 1440], async (width, ok) => {
  const page = await open({ width, js: false });
  const parts = await page.$$eval('[data-v7-page="journey"] :is(h1, .lede, .chip.on, article, .outro, .turn h2, .turn .mut, .turn li, .next li)', (e) => e.map((x, i) => { x.dataset.part = i; return i; }));
  const hidden = [];
  for (const i of parts) {
    const part = `[data-part="${i}"]`;
    let left;
    // what stands in a box that holds it comes only when the box lets it go
    for (let n = 0; n < 5 && left?.length !== 0; n++) { await page.$eval(part, (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })); left = await page.evaluate(hiddenWords, part); }
    hidden.push(...left);
  }
  ok(parts.length === 22 && !hidden.length, `${width} px: ${parts.length} parts, and each can be scrolled to and read whole`, hidden.slice(0, 5).join(' · '));
  await page.context().close();
});

/** How much of the way is gone, where the focus is, and what is read out there. With `want`, only once both are as they should be. Runs in the page. */
const place = (want) => {
  const run = document.querySelector('.v7 .run'), a = run.getBoundingClientRect(), b = run.firstElementChild.getBoundingClientRect(), now = document.activeElement;
  const P = (b.top - a.top) / (a.height - b.height), at = now.closest('article')?.id ?? (now.id || now.className);
  const read = ['labelledby', 'describedby'].map((by) => (now.getAttribute(`aria-${by}`) ?? '').split(' ').map((id) => document.getElementById(id)?.textContent).join(' ')).join(': ');
  return (!want || (at === want.at && Math.abs(P - want.P) < 0.0004)) && { P, at, read };
};
/** Presses a key and waits until the page stands where the key leads. */
async function press(page, key, at, P) {
  await page.keyboard.press(key);
  return page.waitForFunction(place, { at, P }, { timeout: 8000 }).then((h) => h.jsonValue(), () => page.evaluate(place));
}
/** The middle of the time that the mockup stands still at a stone. */
const STOP = (k) => 0.055 + (0.91 / 10.4) * (k + 0.81);
/** What the scene makes of a part of the way: where the lantern is, how brightly each stone is lit, and how far the morning has come. */
const drawn = (P) => { const a = new Float32Array(64); scene().state({ t: 7, w: 1440, h: 811, scroll: P, moving: false, project: () => null }, a, {}, undefined); return { z: a[2], lit: [...a.slice(4, 14)], dawn: a[3] }; };

R.group('§3 · the walk by arrow keys, there and back');
{
  // the points of the picture as they are built: what stands at each stone and at the gate. On the sheet that the numbers are read from
  // there is a white block here, as large as a digit, and which digit it was to be is what the scene has asked for
  const GATE = JZ(10) - 120, cut = [], built = {}, of = (what) => built[what] ?? [];
  const keep = (what, ...p) => (built[what] ??= []).push(p), at = (z) => [...Array.from({ length: 10 }, (_, k) => JZ(k)), GATE].findIndex((s) => Math.abs(z - s) < 20);
  let last;
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText: (n) => cut.push(`${n} in ${last + 1}`), getImageData: () => ({ data: Uint8Array.from({ length: 64 * 80 * 4 }, (_, i) => { const x = (i >> 2) % 64, y = i >> 8; return x > 17 && x < 47 && y > 19 && y < 65 ? 255 : 0; }) }) }) }) };
  const work = scene().build({ pt(x, y, z, c, size, kind, seed, k) {
    const s = at(z);
    if (kind < 2 && s >= 0) keep(`${kind ? 'path' : 'hill'} ${s}`, x, y);
    if (kind === 2) keep(z > GATE + 100 ? `stone ${last = k}` : 'gate', x, y, z);
    if (kind === 3 && size < 3 && c[0] > 1) keep(`number ${k}`, x, y, z);
    if (kind === 7 && z < GATE - 400 && size < 3 && c[0] > 0.7) keep('sun', x, y, z);
  } });
  while (!work.next().done);
  delete globalThis.document;
  const from = (list, i) => list.reduce((a, p) => Math.min(a, p[i]), Infinity), to = (list, i) => list.reduce((a, p) => Math.max(a, p[i]), -Infinity), mean = (list, i) => list.reduce((a, p) => a + p[i], 0) / list.length;
  const off = Array.from({ length: 10 }, (_, k) => {
    const s = of(`stone ${k}`), n = of(`number ${k}`), [left, right, foot, top] = [from(s, 0), to(s, 0), from(s, 1), to(s, 1)];
    const ground = mean(of(`hill ${k}`).filter(([x]) => x > left && x < right), 1), side = (left + right) / 2 - mean(of(`path ${k}`), 0);
    const bad = [
      !(s.length > 1000 && s.every((p) => at(p[2]) === k)) && `${s.length} points`,
      !(side * (k % 2 ? 1 : -1) > 50 && Math.abs(side) < 100) && `${side.toFixed()} from the path`,
      !(Math.abs(foot - ground) < 25 && top - foot > 100) && `from ${foot.toFixed()} to ${top.toFixed()} on ground at ${ground.toFixed()}`,
      !(n.length > 500 && from(n, 0) > left && to(n, 0) < right && from(n, 1) > foot && to(n, 1) < top && from(n, 2) > to(s, 2)) && `${n.length} lit points of its number on its front`,
    ].filter(Boolean);
    return bad.length ? `stone ${k + 1}: ${bad.join(', ')}` : '';
  }).filter(Boolean);
  R.ok(!off.length && cut.join() === '1 in 1,2 in 2,3 in 3,4 in 4,5 in 5,6 in 6,7 in 7,8 in 8,9 in 9,0 in 10', 'in the picture each of the ten stands on the ground beside the path, left and right by turns, with its number alight on it', [...off, cut.join()].join(' · '));
  // two stones with a lintel over them, the path between them, and the sun in the opening
  const gate = of('gate'), sun = of('sun'), [foot, top, mid] = [from(gate, 1), to(gate, 1), (from(gate, 0) + to(gate, 0)) / 2], part = (test) => gate.filter(([x, y]) => test(x - mid, y - foot)).length;
  const arch = [part((x, y) => x < -55 && y < 185), part((x, y) => x > 55 && y < 185), part((x, y) => y > 205), part((x, y) => Math.abs(x) < 55 && y < 185)], way = mean(of('path 10'), 0) - mid;
  R.ok(arch.slice(0, 3).every((n) => n > 3000) && !arch[3] && Math.abs(way) < 20 && Math.abs(foot - mean(of('path 10'), 1)) < 25, 'behind the last the gate: two stones and a lintel, and the path leads through', `${arch.join()} points left, right, above and in the opening, the path ${way.toFixed()} from its middle, its foot at ${foot.toFixed()}`);
  R.ok(sun.length > 3000 && sun.every(([x, y]) => Math.abs(x - mid) < 65 && y > foot && y < top), 'and in it the sun', `${sun.length} points, x ${(from(sun, 0) - mid).toFixed()} to ${(to(sun, 0) - mid).toFixed()}, y ${(from(sun, 1) - foot).toFixed()} to ${(to(sun, 1) - foot).toFixed()}`);
}
await atOnce([1440, 390], async (width, ok) => {
  const page = await open({ width }), there = [], back = [], cut = [], off = [], mute = [];
  const stand = async (k, list) => {
    const s = await press(page, list === there ? (k % 2 ? 'ArrowRight' : 'ArrowDown') : (k % 2 ? 'ArrowLeft' : 'ArrowUp'), `stone-${k + 1}`, STOP(k)), d = drawn(s.P);
    list.push(s.at);
    const hidden = await page.evaluate(hiddenWords, `#stone-${k + 1}`);
    if (hidden.length) cut.push(`${s.at}: ${hidden[0]}`);
    const [when, title, words] = STONE[k];
    if (s.read !== `${when} ${title}: ${words}${k === 9 ? START : ''}`) mute.push(`${s.at}: ${s.read}`);
    if (Math.abs(d.z - (JZ(k) + 74)) > 2 || d.lit.some((x, i) => x !== (i <= k ? 1 : 0))) off.push(`${s.at}: lantern at ${d.z.toFixed(0)}, stone at ${JZ(k)}, lit ${d.lit.filter(Boolean).length}`);
  };
  for (let k = 0; k < 10; k++) await stand(k, there);
  const morning = await press(page, 'ArrowDown', 't outro', 1), word = await page.evaluate(hiddenWords, '.outro');
  for (let k = 9; k >= 0; k--) await stand(k, back);
  const start = await press(page, 'ArrowUp', 'page-title', 0), title = await page.evaluate(hiddenWords, '.first');
  const order = STONE.map((_, i) => `stone-${i + 1}`);
  ok(there.join() === order.join() && back.join() === order.reverse().join(), `${width} px: the ten stones come in their order, forwards and backwards`, `${there.join()} | ${back.join()}`);
  ok(!off.length, `${width} px: at each one the lantern stands beside it, and it is the last that is lit`, off.slice(0, 3).join(' · '));
  ok(!cut.length, `${width} px: and its words are whole`, cut.slice(0, 3).join(' · '));
  ok(!mute.length, `${width} px: and its day, its title and its words are read out`, mute.slice(0, 2).join(' · '));
  const light = [drawn(STOP(9)).dawn, drawn(morning.P).dawn];
  ok(morning.at === 't outro' && morning.P > 0.998 && !word.length && start.at === 'page-title' && start.P < 0.002 && !title.length && light[0] === 0 && light[1] > 0.7, `${width} px: after the tenth comes the morning, which is dark until then, and before the first the title`, JSON.stringify({ morning, word, light, start, title }));
  await page.context().close();
});

R.group('§4 · leaving, touching, and less motion');
{
  const page = await open();
  for (let k = 0; k < 4; k++) await press(page, 'ArrowDown', `stone-${k + 1}`, STOP(k));
  await page.keyboard.press('Tab');
  R.ok(await page.evaluate(() => document.activeElement.matches('#stone-4 .src a')), 'from a stone, Tab goes on to its sources');
  await page.keyboard.press('Escape');
  const out = await page.waitForFunction(() => { const h = document.activeElement, y = h.getBoundingClientRect().top; return h.matches('#turn h2') && y > 0 && y < innerHeight / 2 && h.textContent; }, null, { timeout: 8000 }).then((h) => h.jsonValue(), () => '');
  R.ok(out === 'Behind the gate it is your turn', 'Escape leads from a stone to what comes after the path', out);
  R.ok(await page.evaluate(() => !['ArrowDown', 'ArrowUp'].some((key) => !document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })))), 'and there the arrow keys scroll as on any page');
  await page.context().close();

  const tab = await open();
  await tab.focus('.v7 .skip');
  const shown = await tab.evaluate(hiddenWords, '.v7 .skip');
  await tab.keyboard.press('Enter');
  const passed = await tab.waitForFunction(() => { const y = document.querySelector('#turn').getBoundingClientRect().top; return y > -5 && y < innerHeight / 2; }, null, { timeout: 8000 }).then(() => true, () => false);
  R.ok(!shown.length && passed, 'a link at its start leads past the path, and can be seen while it has the focus');
  await tab.context().close();

  const phone = await open({ width: 390 }), cdp = await phone.context().newCDPSession(phone), P = [], under = await phone.evaluate(hiddenWords, '.first :is(h1, .lede, .chip.on)');
  R.ok(!under.length, 'the first screen of a phone has the title, what it is about, and “Scroll to walk” clear of the bar at the foot', under.join(' · '));
  const finger = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 195, y }] : [] });
  for (let i = 0; i < 3; i++) {
    const before = (await phone.evaluate(place)).P;
    await finger('touchStart', 700);
    for (let y = 640; y >= 100; y -= 60) await finger('touchMove', y);
    await finger('touchEnd');
    P.push(await phone.waitForFunction((P) => { const r = document.querySelector('.v7 .run'), a = r.getBoundingClientRect(), b = r.firstElementChild.getBoundingClientRect(), now = (b.top - a.top) / (a.height - b.height); return now > P + 0.02 && now; }, before, { timeout: 8000 }).then((h) => h.jsonValue(), () => 0));
  }
  R.ok(P.every(Boolean), 'a finger walks it, too', P.join(' '));
  await phone.context().close();

  const calm = await open({ reduce: true }), at = [];
  for (let k = 0; k < 10; k++) {
    await calm.keyboard.press('ArrowDown');
    at.push(await calm.evaluate((k) => { const s = document.activeElement.id, r = document.activeElement.getBoundingClientRect(); return s === `stone-${k + 1}` && r.top > 0 && r.bottom < innerHeight; }, k));
  }
  R.ok(at.every(Boolean), 'with reduced motion each press stands at the next stone at once', at.join());
  await calm.context().close();
}

R.group('§5 · the start of FCMP++');
{
  const none = { set: false, date: null, label: 'No date set' }, set = (date) => ({ set: true, date, label: 'Block 3,900,000', href: 'https://example.org/', text: '', points: [], height: null });
  const words = [startOf(null), startOf(none), startOf(set('2031-06-05'))];
  R.ok(words.join(' | ') === '— | no date set | 5 June 2031', 'none known is a dash, none set is said so, and a day is a day', words.join(' | '));
  const says = (when, start) => `${when} | With FCMP++ a payment hides among all outputs there are. Its start: ${start}.`;
  await atOnce([
    ['a silent feed leaves what the build knew', undefined, 'Next', startOf(COPY.fork)],
    ['other words come through', { ...set(null), set: false, label: 'No date set, talks go on' }, 'Next', 'no date set, talks go on'],
    ['so does a day', set('2031-06-05'), 'Next', '5 June 2031'],
    ['and once it is past, it is no longer next', set('2026-12-01'), '1 December 2026', '1 December 2026'],
  ], async ([what, fork, when, start], ok) => {
    const page = await open({ fork });
    await page.waitForFunction((t) => document.querySelector('[data-start]').textContent === t, start, { timeout: 8000 }).catch(() => {});
    const got = await page.$eval('#stone-10', (e) => `${e.querySelector('.m').textContent} | ${e.querySelector('p').textContent}`);
    ok(got === says(when, start), what, got);
    await page.context().close();
  });
}

R.group('§6 · in all of this');
R.ok(!wrong.length, 'nothing went wrong on any of these pages', wrong.slice(0, 3).join(' · '));

await browser.close();
process.exit(R.finish());
