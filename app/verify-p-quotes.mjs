#!/usr/bin/env node
/**
 * verify-p-quotes.mjs: Quotes, /learn/quotes. An empty chair, and 28 letters.
 *
 *   §1  every line, its day and its link, against the tables below, and that the page says nothing else
 *   §2  the static page with scripts blocked, at 390 and 1440 px: every word can be seen
 *   §3  the years without a public word, and the drawing of the months: grain by grain, and each word in it at its place
 *   §4  the two buttons and the drawers: by keys, by touch, and in a still
 *   §5  the letter that is lit is the one that was chosen
 *
 * The tables are written out here once more, so that a change on the page alone turns this red.
 * WHAT IT CANNOT SEE: how the picture looks, and that it runs. That is verify-stage's.
 *
 * Run from app/, with the built site served by scripts/serve-dist.mjs: node verify-p-quotes.mjs
 */
// ci-seconds: 25
import { registerHooks } from 'node:module';
import { BASE, launchChromium, makeReporter } from './verify-lib.mjs';

// the page's own modules, as Node reads them
registerHooks({ resolve: (s, c, next) => next(s.startsWith('@/') ? new URL(`./src/${s.slice(2)}.ts`, import.meta.url).href : s, c) });
const { DRAWERS, MONTHS, QUOTES } = await import('./src/v7/quotes/facts.ts');
const { default: scene } = await import('./src/v7/quotes/scene.ts');

/** Its day, its drawer, its words, where it stands, the link to it, and what the page adds to it. */
const LINE = [
  ['2008-10-31', 'Money', 'a system for electronic transactions without relying on trust', 'The paper', 'https://bitcoin.org/bitcoin.pdf'],
  ['2008-10-31', 'Technique', 'they’ll generate the longest chain and outpace attackers', 'The paper', 'https://bitcoin.org/bitcoin.pdf'],
  ['2008-11-03', 'Technique', 'diverting zombie farms to generating bitcoins instead', 'Cryptography mailing list', 'https://satoshi.nakamotoinstitute.org/emails/cryptography/3/'],
  ['2008-11-14', 'Farewell and people', 'I’m better with code than with words though.', 'Cryptography mailing list', 'https://satoshi.nakamotoinstitute.org/emails/cryptography/12/'],
  ['2009-01-03', 'Money', 'Chancellor on brink of second bailout for banks', 'The first block', 'https://github.com/bitcoin/bitcoin/blob/master/src/kernel/chainparams.cpp', 'A headline of The Times, not Satoshi’s own words.'],
  ['2009-01-16', 'Money', 'It might make sense just to get some in case it catches on.', 'Cryptography mailing list', 'https://satoshi.nakamotoinstitute.org/emails/cryptography/17/'],
  ['2009-02-11', 'Money', 'The root problem with conventional currency is all the trust that’s required', 'P2P Foundation', 'https://satoshi.nakamotoinstitute.org/posts/p2pfoundation/1/'],
  ['2009-02-11', 'Money', 'but they lend it out in waves of credit bubbles', 'P2P Foundation', 'https://satoshi.nakamotoinstitute.org/posts/p2pfoundation/1/'],
  ['2009-02-11', 'Money', 'money can be secure and transactions effortless', 'P2P Foundation', 'https://satoshi.nakamotoinstitute.org/posts/p2pfoundation/1/'],
  ['2009-02-15', 'Money', 'only the centrally controlled nature of those systems that doomed them', 'P2P Foundation', 'https://satoshi.nakamotoinstitute.org/posts/p2pfoundation/2/'],
  ['2010-02-14', 'Money', 'there will either be very large transaction volume or no volume', 'Bitcoin forum', 'https://satoshi.nakamotoinstitute.org/posts/bitcointalk/57/'],
  ['2010-02-14', 'Money', 'the transaction fee will become the main compensation for nodes', 'Bitcoin forum', 'https://satoshi.nakamotoinstitute.org/posts/bitcointalk/57/'],
  ['2010-02-21', 'Money', 'The price of any commodity tends to gravitate toward the production cost.', 'Bitcoin forum', 'https://satoshi.nakamotoinstitute.org/posts/bitcointalk/65/'],
  ['2010-06-14', 'Technique', 'It can last several decades unless there’s some massive breakthrough attack.', 'Bitcoin forum', 'https://satoshi.nakamotoinstitute.org/posts/bitcointalk/119/'],
  ['2010-06-17', 'Technique', 'the core design was set in stone for the rest of its lifetime', 'Bitcoin forum', 'https://satoshi.nakamotoinstitute.org/posts/bitcointalk/126/'],
  ['2010-06-21', 'Money', 'Think of it as a donation to everyone.', 'Bitcoin forum', 'https://satoshi.nakamotoinstitute.org/posts/bitcointalk/131/', 'On coins that are lost for good.'],
  ['2010-07-29', 'Farewell and people', 'I don’t have time to try to convince you, sorry.', 'Bitcoin forum', 'https://satoshi.nakamotoinstitute.org/posts/bitcointalk/287/'],
  ['2010-08-11', 'Privacy', 'It doesn’t know what transactions or amounts they belong to.', 'Bitcoin forum, “Not a suggestion”', 'https://satoshi.nakamotoinstitute.org/posts/bitcointalk/342/', 'On what the network would see.'],
  ['2010-08-11', 'Privacy', 'We’re trying to prove the absence of something', 'Bitcoin forum, “Not a suggestion”', 'https://satoshi.nakamotoinstitute.org/posts/bitcointalk/339/', 'On why zero knowledge seemed out of reach.'],
  ['2010-08-11', 'Technique', 'if it had a kill switch that could be remote triggered, would you do it?', 'Bitcoin forum, “Escrow”', 'https://satoshi.nakamotoinstitute.org/posts/bitcointalk/340/'],
  ['2010-08-13', 'Privacy', 'a way to generate additional blinded variations of a public key', 'Bitcoin forum, “Not a suggestion”', 'https://satoshi.nakamotoinstitute.org/posts/bitcointalk/356/', 'Monero’s one-time addresses do this.'],
  ['2010-08-13', 'Privacy', 'something to be signed but not know who signed it', 'Bitcoin forum, “Not a suggestion”', 'https://satoshi.nakamotoinstitute.org/posts/bitcointalk/356/', 'Monero’s ring signatures do this.'],
  ['2010-12-05', 'Farewell and people', 'the heat you would bring would likely destroy us at this stage', 'Bitcoin forum', 'https://satoshi.nakamotoinstitute.org/posts/bitcointalk/523/', 'To WikiLeaks.'],
  ['2010-12-11', 'Farewell and people', 'the swarm is headed towards us', 'Bitcoin forum', 'https://satoshi.nakamotoinstitute.org/posts/bitcointalk/542/'],
  ['2010-12-11', 'Farewell and people', 'It would have been nice to get this attention in any other context.', 'Bitcoin forum', 'https://satoshi.nakamotoinstitute.org/posts/bitcointalk/542/'],
  ['2010-12-12', 'Technique', 'there are still more ways to attack than I can count', 'Bitcoin forum, the last post', 'https://satoshi.nakamotoinstitute.org/posts/bitcointalk/543/'],
  ['2011-04-23', 'Farewell and people', 'I’ve moved on to other things.', 'An email', 'https://plan99.net/~mike/satoshi-emails/thread5.html'],
  ['2014-03-07', 'Farewell and people', 'I am not Dorian Nakamoto.', 'P2P Foundation', 'https://satoshi.nakamotoinstitute.org/posts/p2pfoundation/4/', 'From the old account, after five years. Nobody knows who wrote it.'],
];
/** These are in no archive. */
const OUT = ['If we have to hide transaction amounts', 'For privacy, it’s best to use new addresses', 'The possibility of a pseudo-anonymous currency'];
/** The posts on a forum and the emails of each month that has one. */
const MONTH = [
  '2008-10 0 1', '2008-11 0 14', '2008-12 0 1', '2009-01 0 8', '2009-02 3 7', '2009-03 0 1', '2009-10 0 1', '2009-11 10 0', '2009-12 13 1',
  '2010-01 11 0', '2010-02 48 0', '2010-03 11 0', '2010-05 16 0', '2010-06 47 0', '2010-07 144 2', '2010-08 128 1', '2010-09 38 0', '2010-10 29 0',
  '2010-11 22 0', '2010-12 22 2', '2014-03 1 0',
];
/** The drawing in words. They stand in the text only where no script draws it, and in its label always. */
const DRAWN = 'By month from October 2008 to December 2010: 542 posts on a forum and 39 emails. The most are 146 in July 2010 and 129 in August.';
/** Every word of the page, from the first to the last, as long as nobody knows the day and no script draws. */
const ALL = () => [
  'The chair is empty. The letters stayed.', '… something to be signed but not know who signed it …',
  '13 Aug 2010 Bitcoin forum, “Not a suggestion” ↗ Monero’s ring signatures do this.', '22 of 28 ← Earlier Later → 22 of 28',
  '581 messages, and then silence', `One grain is one post or email that the archive has from Satoshi. ${DRAWN} A single line from the old account came in 2014, and nobody knows who wrote it.`, 'Counted in the archive ↗', '— years without a public word',
  'Twenty-eight letters, four drawers', 'Each was compared with the archive of Satoshi’s posts. Three that could not be found there are gone.', 'The archive ↗',
  ...['Privacy 4', 'Money 11', 'Technique 6', 'Farewell and people 7'].flatMap((d) => [d, ...LINE.filter((l) => d.startsWith(l[1])).flatMap(([day, , words, where, , note = '']) => [words, `${written(day)} · ${where} ↗`, note])]),
];
const ARCHIVE = ['Counted in the archive ↗ https://satoshi.nakamotoinstitute.org/', 'The archive ↗ https://satoshi.nakamotoinstitute.org/posts/'];

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const written = (day) => { const [y, m, d] = day.split('-'); return `${+d} ${MON[m - 1]} ${y}`; };

const R = makeReporter('verify-p-quotes');
const { browser } = await launchChromium(), said = [];
/** The same for each of a list, all at the same time. What each one finds is told in the order of the list. */
const atOnce = async (list, look) => {
  const told = await Promise.all(list.map(async (x) => { const t = []; await look(x, (...a) => t.push(a)); return t; }));
  for (const a of told.flat()) R.ok(...a);
};
const tight = (s) => s.replace(/\s/g, '');
const differ = (got, want) => want.map((w, i) => (got[i] === w ? '' : `${i + 1}: ${JSON.stringify(got[i])} for ${JSON.stringify(w)}`)).filter(Boolean).slice(0, 3).join('\n     ');
/** The place where two texts part. */
const apart = (got, want) => { let k = 0; while (k < want.length && got[k] === want[k]) k++; return [got, want].map((s) => `“…${s.slice(Math.max(0, k - 24), k + 48)}…”`).join(' for '); };

/** Keeps the numbers that the picture was told last. Runs in the page before anything else. */
const told = () => { const P = WebGL2RenderingContext.prototype, { uniform1fv } = P; P.uniform1fv = function (at, v) { if (v.length === 64) window.__told = [...v]; return uniform1fv.call(this, at, v); }; };

/** The page at a width. `now`: what the clock says. */
async function open({ width = 1440, js = true, reduce = false, now, zone = 'UTC', before } = {}) {
  const phone = width < 700;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 844 : 900 }, isMobile: phone, hasTouch: phone, javaScriptEnabled: js, reducedMotion: reduce ? 'reduce' : 'no-preference', timezoneId: zone });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => said.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) said.push(m.text()); });
  if (now) await page.clock.setFixedTime(now);
  if (before) await page.addInitScript(before);
  // still on their way: where a feed has failed, the site lays a notice over the top of every page
  await page.route('**/api/**', () => {});
  await page.goto(`${BASE}/learn/quotes`, { waitUntil: 'load' });
  // the years come with the day, which the static page does not know
  if (js) await page.waitForSelector('[data-v7-page="quotes"] .months > p:not(:text("—"))');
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

/** The drawers as the page has them. Runs in the page. */
const drawers = () => [...document.querySelectorAll('.drawers section')].flatMap((s) => [...s.querySelectorAll('li')].map((l) => [
  s.querySelector('h3').firstChild.data, l.querySelector('button q').textContent, l.querySelector('.by').textContent, l.querySelector('.by a').getAttribute('href'), l.querySelector('.nt')?.textContent ?? '',
].join(' | ')));
const IN_DRAWERS = ['Privacy', 'Money', 'Technique', 'Farewell and people'].flatMap((d) => LINE.filter((l) => l[1] === d).map(([day, , words, where, href, note = '']) => [d, words, `${written(day)} · ${where} ↗`, href, note].join(' | ')));
/** What the card says, and the count beside the buttons. With `want`, only once it says it. Runs in the page. */
const card = (want) => {
  const c = document.querySelector('.qcard'), by = c.querySelector('.by');
  const now = [c.querySelector('blockquote').textContent, by.querySelector('b').textContent, by.querySelector('a').textContent, by.querySelector('a').getAttribute('href'), c.querySelector('.nt')?.textContent ?? '', c.querySelector('.sr-only').textContent, document.querySelector('.dock .num').textContent].join(' | ');
  return (!want || now === want) && now;
};
const CARDS = LINE.map(([day, , words, where, href, note = ''], i) => [`${/^[A-Z]/.test(words) ? '' : '… '}${words}${/[.?]$/.test(words) ? '' : ' …'}`, written(day), `${where} ↗`, href, note, `${i + 1} of 28`, `${i + 1} of 28`].join(' | '));
/** Nothing if the card comes to say it, and what it says if not. */
const says = (page, i) => page.waitForFunction(card, CARDS[i], { timeout: 8000 }).then(() => '', () => page.evaluate(card));
const NOW = '2026-12-26T12:00:00Z';

R.group('§1 · word for word');
{
  const flat = QUOTES.map((q) => [q.day, DRAWERS[q.drawer][0], q.words, q.where, q.href, q.note ?? ''].join(' | ')), want = LINE.map(([day, d, words, where, href, note = '']) => [day, d, words, where, href, note].join(' | '));
  R.ok(want.length === 28 && flat.join('\n') === want.join('\n'), '28 lines, each letter by letter with its day, its place and its link', differ(flat, want));
  R.ok(QUOTES.every((q) => /^\d{4}-\d\d-\d\d$/.test(q.day) && q.where && q.href.startsWith('https://')), 'each has a day, a place and a link');
  const months = MONTHS.map((m) => m.join(' ')), n = MONTH.slice(0, -1).reduce((s, m) => s + +m.split(' ')[1] + +m.split(' ')[2], 0);
  R.ok(n === 581 && months.join() === MONTH.join(), '581 messages from October 2008 to December 2010, month by month, and one line in March 2014', `${n} · ${differ(months, MONTH)}`);

  const page = await open({ js: false }), got = await page.evaluate(drawers);
  R.ok(got.join('\n') === IN_DRAWERS.join('\n'), 'the static page has all of them in their drawers, each with its day, its link and what is said about it', differ(got, IN_DRAWERS));
  R.ok(await page.evaluate(card) === CARDS[21], 'and the 22nd on the card', await page.evaluate(card));
  const text = await page.$eval('[data-v7-page="quotes"]', (e) => e.textContent), whole = tight(text), every = tight(ALL().join(''));
  const links = await page.$$eval('.sh .src a', (a) => a.map((x) => `${x.textContent} ${x.getAttribute('href')}`));
  const label = await page.$eval('.months > div', (e) => `${e.getAttribute('role')}: ${e.getAttribute('aria-label')}`);
  R.ok(whole === every, 'and with the title, the card and the words of the drawing that is every word of the page', apart(whole, every));
  R.ok(links.join() === ARCHIVE.join() && label === `img: ${DRAWN} After that there is one line, in March 2014.`, 'both links to the archive lead there, and the drawing says the same to who does not see it', [...links.filter((l) => !ARCHIVE.includes(l)), label].join(' · '));
  const same = (s) => s.toLowerCase().replace(/[’']/g, ''), back = OUT.filter((o) => same(text).includes(same(o)));
  R.ok(!back.length, 'the three that are in no archive are not there', back.join(' · '));
  R.ok((await page.$$eval('h1', (e) => e.map((h) => h.id))).join() === 'page-title', 'one h1, and it is #page-title');
  await page.context().close();
}

R.group('§2 · every word can be seen with scripts blocked');
await atOnce([390, 1440], async (width, ok) => {
  const page = await open({ width, js: false });
  const parts = await page.$$eval('[data-v7-page="quotes"] :is(h1, .qcard, .sh > *, .months > p, .drawers h3, .drawers li)', (e) => e.map((x, i) => { x.dataset.part = i; return i; }));
  const hidden = [];
  for (const i of parts) {
    const part = `[data-part="${i}"]`;
    await page.$eval(part, (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    hidden.push(...await page.evaluate(hiddenWords, part));
  }
  const empty = await page.$eval('.months > div', (e) => e.offsetHeight);
  ok(parts.length === 39 && !hidden.length && !empty, `${width} px: ${parts.length} parts, and each can be scrolled to and read whole, with no empty box between them`, [...hidden.slice(0, 5), `${parts.length} parts, and an empty box of ${empty} px`].join(' · '));
  await page.context().close();
});

R.group('§3 · the silence');
/** Keeps what is drawn: the grains with their colour and place, and each word with the room that it takes. Runs in the page before anything else. */
const record = () => {
  const P = CanvasRenderingContext2D.prototype, { clearRect, fillText, arc } = P, mine = (c) => c.canvas.parentElement?.closest('.months');
  P.clearRect = function (...a) { if (mine(this)) window.__months = { dots: [], words: [] }; return clearRect.apply(this, a); };
  P.fillText = function (s, x, y, ...a) {
    if (mine(this)) { const w = this.measureText(s).width, l = this.textAlign === 'right' ? x - w : x; window.__months.words.push([s, l, y - 11, l + w, y + 4]); }
    return fillText.call(this, s, x, y, ...a);
  };
  P.arc = function (...a) { if (mine(this)) window.__months.dots.push([this.fillStyle, a[0], a[1]]); return arc.apply(this, a); };
};
await atOnce([
  ['2026-12-12T23:59:50Z', 'Pacific/Kiritimati', 15, 219, 1440],
  ['2026-12-13T00:00:10Z', 'Pacific/Honolulu', 16, 219, 390],
  ['2026-12-26T12:00:00Z', 'UTC', 16, 219, 1440],
  ['2027-01-01T00:00:10Z', 'Pacific/Honolulu', 16, 220, 1440],
  ['2028-02-29T23:59:50Z', 'Pacific/Kiritimati', 17, 233, 1440],
  ['2030-12-12T23:59:50Z', 'Pacific/Kiritimati', 19, 267, 390],
], async ([now, zone, years, months, width], ok) => {
  const page = await open({ width, now, zone, before: record, reduce: true });
  await page.$eval('.months', (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const { dots, words } = await page.waitForFunction(() => document.fonts.status === 'loaded' && window.__months?.words.length && window.__months, null, { timeout: 8000 }).then((h) => h.jsonValue(), () => ({ dots: [], words: [] }));
  const said = await page.$eval('.months > p', (e) => e.textContent);
  ok(said === `${years} years without a public word`, `${now.slice(0, 19)} UTC, read at ${width} px in ${zone}: ${years} years`, said);
  // one grain more of each colour says what it is
  const grains = ['#ffc98a', '#9fd0ff', '#f5efe6', '#8a8378'].map((c) => dots.filter((d) => d[0] === c).length).join();
  ok(grains === [543, 40, 1, months - 27].join(), `542 posts, 39 emails, the one line of 2014, and ${months - 27} months of silence`, grains);
  // July and August have their number beside them, and that tells where each month stands
  const beside = (s) => words.find((w) => w[0] === s) ?? [], big = (beside('129 in August')[1] - beside('146 in July')[3] - 12) / 2, first = beside('146 in July')[3] + 8 - 21 * big;
  const stand = Array.from({ length: 27 }, (_, i) => ['#ffc98a', '#9fd0ff'].map((c) => dots.filter((d) => d[0] === c && d[2] > 20 && Math.floor((d[1] - first) / big) === i).length).join(' '));
  const month = Array.from({ length: 27 }, (_, i) => MONTH.find((m) => m.startsWith(new Date(Date.UTC(2008, 9 + i)).toISOString().slice(0, 7)))?.slice(8) ?? '0 0');
  ok(Math.abs(first) < 1 && stand.join() === month.join(), 'each message at its month', `the first at ${first} · ${differ(stand, month)}`);
  // the sentence stands over the drawing, so it takes room there, too
  const { box, lines } = await page.$eval('.months', (e) => { const b = e.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(e.querySelector('p')); return { box: b.width, lines: [...r.getClientRects()].map((l) => ['the sentence', l.left - b.left, l.top - b.top, l.right - b.left, l.bottom - b.top]) }; });
  // after December 2010 the months share the room that is left, and each has a grain of its own. The names under the line stand where their months begin
  const gap = (box - first - 27 * big) / (months - 27), at = (i) => first + (i < 27 ? i * big : 27 * big + (i - 27) * gap), place = (c) => dots.filter((d) => d[0] === c).map((d) => d[1]);
  const sign = (s) => dots.filter((d) => d[1] < beside(s)[1] && beside(s)[1] - d[1] < 14 && d[2] > beside(s)[2] && d[2] < beside(s)[4]).map((d) => d[0]).join();
  const lost = [
    ...(sign('post on a forum') === '#ffc98a' && sign('email') === '#9fd0ff' ? [] : [`a post is ${sign('post on a forum')}, an email ${sign('email')}`]),
    ...(Math.abs(place('#f5efe6')[0] - at(65)) < 0.3 ? [] : [`the line of 2014 at ${place('#f5efe6')}, for ${at(65)}`]),
    ...place('#8a8378').flatMap((x, i) => (Math.abs(x - at(27.5 + i)) < 0.3 ? [] : [`silence ${i + 1} at ${x}`])),
    ...[['Oct 2008', 0], ['2010', 15], ['Mar 2014', 65], ['2020', 135]].flatMap(([s, i]) => (!beside(s).length || Math.abs(beside(s)[1] - at(i)) < 0.3 ? [] : [`${s} at ${beside(s)[1]}, for ${at(i)}`])),
    ...(Math.abs(beside('today')[3] - box) < 0.3 ? [] : [`today at ${beside('today')[3]}`]),
  ];
  ok(!lost.length, 'the grains at the top say which colour is which, and the line of 2014, the months of silence and the names stand at their months', lost.slice(0, 3).join(' · '));
  const all = [...words, ...lines], bad = all.flatMap((a, i) => [...(a[1] < -0.5 || a[3] > box + 0.5 ? [`${a[0]} sticks out`] : []), ...all.slice(i + 1).filter((b) => a[1] < b[3] && b[1] < a[3] && a[2] < b[4] && b[2] < a[4] && a[0] !== b[0]).map((b) => `${a[0]} over ${b[0]}`)]);
  const names = ['post on a forum', 'email', '146 in July', '129 in August', 'Oct 2008', '2010', 'Mar 2014', ...(width > 700 ? ['2020'] : []), 'today'].filter((w) => !words.some((x) => x[0] === w));
  ok(!bad.length && !names.length, 'and the words in it are whole, none over another', [...bad, ...names].join(' · '));
  await page.context().close();
});
{
  const page = await browser.newPage();
  await page.route('**/api/**', () => {});
  await page.clock.install({ time: '2027-12-12T23:59:30Z' });
  await page.goto(`${BASE}/learn/quotes`, { waitUntil: 'load' });
  const count = (n) => page.waitForFunction((n) => document.querySelector('.months > p').textContent.startsWith(`${n} years`), n, { timeout: 8000, polling: 100 }).then(() => true, () => page.$eval('.months > p', (e) => e.textContent));
  const before = await count(16);
  await page.clock.fastForward(60_000);
  const after = await count(17);
  R.ok(before === true && after === true, 'a page that is open at midnight counts on', `${before} · ${after}`);
  await page.context().close();
}

R.group('§4 · what can be pressed');
const [EARLIER, LATER] = ['Earlier', 'Later'].map((n) => `.dock button:has-text("${n}")`);
const drawer = (i) => `.drawers button:has(q:text-is("${LINE[i][2]}"))`;
/** Where it comes to rest. Runs in the page. */
const still = () => new Promise((rest) => { let y = -1, n = 0; const look = () => { n = scrollY === y ? n + 1 : 0; y = scrollY; if (n > 12) rest(); else requestAnimationFrame(look); }; look(); });
await atOnce([[1440, 'by keys'], [390, 'by touch']], async ([width, how], ok) => {
  const keys = width > 700, page = await open({ now: NOW, width, reduce: keys, before: told }), bad = [];
  let turn = 0;
  const press = async (sel, i) => {
    const lost = keys ? await page.focus(sel).then(() => page.keyboard.press(turn++ % 2 ? 'Space' : 'Enter')).then(() => '', String) : await page.locator(sel).tap({ timeout: 8000 }).then(() => '', () => 'cannot be touched');
    const now = lost || await says(page, i);
    if (now) bad.push(`${sel}: ${now}`);
  };
  for (let k = 1; k <= 28 && !bad.length; k++) await press(LATER, (21 + k) % 28);
  ok(!bad.length, `${width} px: Later goes through all 28 ${how}, from the last on to the first, and the card tells each with its link`, bad.splice(0)[0]);
  for (let k = 1; k <= 28 && !bad.length; k++) await press(EARLIER, (21 - k + 28) % 28);
  ok(!bad.length, 'and Earlier goes back the same way', bad.splice(0)[0]);
  for (const i of [17, 0, 27]) {
    await press(drawer(i), i);
    if (!keys) await page.evaluate(still);
    const now = await page.evaluate(() => { const at = (sel) => Math.round(document.querySelector(sel).getBoundingClientRect().top); return { focus: document.activeElement.textContent, stage: at('.stage') - at('main'), header: at('.n-head') }; });
    if (now.focus !== 'Later →' || (keys && (now.stage || now.header))) bad.push(JSON.stringify(now));
    const cut = await page.evaluate(hiddenWords, '.qcard');
    if (cut.length) bad.push(`${i + 1}: ${cut.join(' · ')}`);
  }
  ok(!bad.length, 'a letter from a drawer lies in the light at once, whole on the screen, and it goes on from there', bad.slice(0, 2).join('\n     '));
  // here the picture moves, and the one before goes back into the dark first
  if (!keys) ok(await page.waitForFunction(() => window.__told?.[0] === 27 && window.__told[4] > 0.9, null, { timeout: 15000 }).then(() => true, () => false), 'and it is lit in the picture', String(await page.evaluate(() => window.__told?.[0])));
  if (keys) ok(await page.evaluate(() => { const c = document.querySelector('.qcard'); return c.getAttribute('aria-live') === 'polite' && c.getAttribute('aria-atomic') === 'true'; }), 'what the card says is read out');
  await page.context().close();
});

R.group('§5 · the letter in the light');
{
  const DATA = { hues: LINE.map(() => '#ffffff'), start: 21 }, off = [];
  for (const fps of [30, 60, 144]) {
    const s = scene(), a = new Float32Array(64);
    let t = 8;
    const run = (i, seconds) => { const seen = []; for (let k = 0; k < seconds * fps; k++) { t += 1 / fps; s.state({ t, moving: true }, a, { i }, DATA); seen.push([a[0], a[4]]); } return seen; };
    s.state({ t, moving: true }, a, { i: 5 }, DATA);
    if (a[0] !== 21 || a[4] !== 1) off.push(`${fps}: it opens with ${a[0]} at ${a[4]}`);
    const seen = run(5, 3), back = seen.filter(([k]) => k === 21).map((x) => x[1]), out = seen.filter(([k]) => k === 5).map((x) => x[1]);
    if (back.length + out.length !== seen.length || back.some((x, i) => i && x > back[i - 1]) || back.at(-1) > 0.2 || !(out[0] < 0.1) || !(out.at(-1) > 0.97) || back.length > fps) off.push(`${fps}: back in ${back.length} pictures to ${back.at(-1)}, out to ${out.at(-1)}`);
  }
  const s = scene(), a = new Float32Array(64);
  s.state({ t: 8, moving: false }, a, { i: 9 }, DATA);
  if (a[0] !== 9 || a[4] !== 1) off.push(`a single picture has ${a[0]} at ${a[4]}`);
  R.ok(!off.length, 'the one before goes back into the dark, then the chosen one comes, as fast at 30 pictures a second as at 144, and in a single picture it is there', off.slice(0, 2).join(' · '));
}

R.group('§6 · in all of this');
R.ok(!said.length, 'nothing went wrong on any of these pages', said.slice(0, 3).join(' · '));

await browser.close();
process.exit(R.finish());
