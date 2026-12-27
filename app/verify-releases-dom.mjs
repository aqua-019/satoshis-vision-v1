// verify-releases-dom.mjs — `What changed lately` on /about/sources, in a browser.
//
// verify-releases.mjs proves the pure functions and api/_tests/verify-releases-pipe.mjs the server. Neither
// sees what once shipped wrong: a line over the list that contradicts the list. With a good answer that had
// nothing in it, the page said "0 releases" above five of them. So the subject here is what the line says
// and what stands below it, in every state of the feed.
//
//   §1 live      the six newest in the order of the answer, each with its number, its title, its link and its day
//   §2 empty     a good answer without a list does not mean that nothing changed
//   §3 failed    is said in other words, with the address. What the browser has kept stays
//   §4 foreign   an answer of another source is refused, and not shown with a warning over it
//   §5 the time  is that of the data, not that of the answer
//   §6 header    its version leads to the list
//   §7 390 px, reduced motion, nothing moves when the list comes, and a line without a list stands at its heading
//
// Every answer is made up: neither GitHub nor the store can be reached from CI. There is no bypass of the
// cold boot, because the home page is never opened here; verify-coldboot-live.mjs reads that off this file.
//
// Run: npm run build && (node scripts/serve-dist.mjs &) && npm run wait-preview && node verify-releases-dom.mjs
import { BASE, launch } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';
import { STATUS_FIXTURE } from './verify-fixtures.mjs';

const R = makeReporter('verify-releases-dom');
const LIST = '/about/sources#release-notes';

/* Eight in the shape of api/releases.js, two more than the page shows. The order is the server's and not one
   by day or by number: the third is older than the fourth, and its number is higher than the second's. The first
   two titles are as GitHub has them, with a step before and the number of an order after. */
const pull = (n, note, date) => ({ v: `#${n}`, note, date, url: `https://github.com/aqua-019/satoshis-vision-v1/pull/${n}`, body: '', bodyTruncated: false });
const PULLS = [
  pull(186, 'U-2 · the Updates page, second half (XMRIRISH-20261225-48)', '2026-08-16'), pull(184, 'Bring main (#183) into v7 · XMRIRISH-20261221-28', '2026-08-15'),
  pull(185, 'A fourth trusted peer, and a title so long that it has to break into a second line at any width at which somebody may read this list on a screen', '2026-08-02'),
  pull(183, 'Six', '2026-08-13'), pull(182, 'Five', '2026-07-31'), pull(181, 'Four', '2026-07-30'), pull(180, 'Three', '2026-07-29'), pull(179, 'Two', '2026-07-28'),
];
const TITLES = ['The Updates page, second half', 'Bring main (#183) into v7', ...PULLS.slice(2).map((p) => p.note)];
/* A week lies between the day of the data and that of the answer, so that a line made from the wrong one is seen. */
const ledger = (over) => ({
  rev: 1, source: 'ledger', repo: 'aqua-019/satoshis-vision-v1', fetchedAt: '2026-08-17T09:30:00Z', polledAt: '2026-08-10T06:05:00Z', store: 'live', bodyCap: 2000,
  counts: { pulls: PULLS.length, commits: 1 }, pulls: PULLS, commits: [{ sha: 'a'.repeat(40), short: 'aaaaaaa', note: 'a line of the work log', date: '2026-08-17', url: 'https://github.com/aqua-019/satoshis-vision-v1/commit/aaaaaaa' }], ...over,
});
const EMPTY = { pulls: [], commits: [], counts: { pulls: 0, commits: 0 }, store: 'empty' };

const { browser, engine } = await launch();
R.info(`engine: ${engine}`);
/** `page.gives` is the answer to the next request; null is a server that fails. Every other feed is silent. */
async function open(path, gives, { w = 1440, h = 900, hold, ...more } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...more }), page = await ctx.newPage();
  page.gives = gives;
  await page.route('**/api/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/api/status*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(STATUS_FIXTURE) }));
  await page.route('**/api/releases*', async (r) => { await hold; await r.fulfill({ status: page.gives ? 200 : 500, contentType: 'application/json', body: JSON.stringify(page.gives ? ledger(page.gives) : { error: 'upstream' }) }); });
  await page.goto(BASE + path, { waitUntil: 'load' });
  return page;
}
/** What the section says once it has come to `state`. */
async function read(page, state) {
  await page.waitForFunction((s) => document.querySelector('#release-notes .rel')?.dataset.state === s, state, { timeout: 15_000 }).catch(() => {});
  return page.evaluate(() => {
    const s = document.querySelector('#release-notes'), box = s.querySelector('.rel'), t = (e) => e?.textContent.replace(/\s+/g, ' ').trim() ?? '';
    const rows = [...box.querySelectorAll('li')].map((li) => { const a = li.querySelector('a'); return { no: t(a), url: a?.href, safe: a?.target === '_blank' && /noopener/.test(a.rel) && /noreferrer/.test(a.rel), note: t(li.querySelector('b')), day: t(li.querySelector('.low')) }; });
    const all = [...s.querySelectorAll('*')], text = all.filter((e) => !e.children.length && t(e)), [head, at] = [s.firstElementChild, box.querySelector('.src')].map((e) => e.getBoundingClientRect());
    return {
      state: box.dataset.state, title: t(s.querySelector('h2')), line: t(box.querySelector('.src')), rows, nos: rows.map((r) => r.no).join(), words: t(s),
      wide: all.filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).length, small: text.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 12).map(t),
      beside: at.left > head.right && at.top > head.top && at.bottom < head.bottom, under: Math.round(at.top - head.bottom),
      moving: document.getAnimations().filter((a) => a.playState === 'running').length,
    };
  });
}
const close = (page) => page.context().close();
const SIX = PULLS.slice(0, 6).map((p) => p.v).join(), KEPT = 'This is the last list that your browser has kept.';

/* ── §1 and §5 ──────────────────────────────────────────────────────────── */
R.group('§1 · a good answer');
const live = await open(LIST, {}), a = await read(live, 'live');
R.ok(a.title === 'What changed lately' && a.state === 'live', `1 · the section is there under its anchor, and it is ${a.state}`);
R.ok(a.nos === SIX, `1 · the six newest of ${PULLS.length}, in the order of the answer (${a.nos})`);
R.ok(a.rows.every((r, i) => r.note === TITLES[i]), '1 · each with its title, without the step before it and the number of its order after it', JSON.stringify(a.rows.map((r) => r.note)));
R.ok(a.rows.every((r, i) => r.url === PULLS[i].url && r.safe), '1 · the number of each leads to its page on GitHub', JSON.stringify(a.rows));
R.ok(a.rows.map((r) => r.day).join() === '16 Aug,15 Aug,2 Aug,13 Aug,31 Jul,30 Jul', `1 · each with its day (${a.rows.map((r) => r.day).join(', ')})`);
R.ok(!/work log/.test(a.words), '1 · the commits of the answer are no changes to read, and are not among them');
R.group('§5 · the time over it');
R.ok(a.line === 'Read from GitHub 10 Aug, 06:05 UTC', `5 · is that of the data and not that of the answer, a week later ("${a.line}")`);

/* ── §2 ─────────────────────────────────────────────────────────────────── */
R.group('§2 · a good answer without a list');
const empty = await open(LIST, EMPTY), b = await read(empty, 'empty');
R.ok(b.state === 'empty' && b.rows.length === 0 && b.line === 'The server has no list yet. That is not the same as no changes.', `2 · is said as such ("${b.line}")`);
R.ok(!/\b0\b|Read from GitHub/.test(b.words), '2 · it counts no changes, and claims no reading of any');

/* ── §3 ─────────────────────────────────────────────────────────────────── */
R.group('§3 · no answer');
const failed = await open(LIST, null), c = await read(failed, 'fail');
R.ok(c.state === 'fail' && c.line === 'No answer from /api/releases.' && c.rows.length === 0, `3 · is said as such, with the address ("${c.line}")`);
live.gives = null; await live.reload({ waitUntil: 'load' });
const d = await read(live, 'fail');
R.ok(d.line === `No answer from /api/releases. ${KEPT}` && d.nos === SIX, `3 · a reader who was here before sees the last list, and that it is the last ("${d.line}", ${d.nos})`);

/* ── §4 ─────────────────────────────────────────────────────────────────── */
R.group('§4 · an answer of another source');
/* 200, well formed and full: only `source` is another. A deployment that does not run this code answers so, and
   for two weeks in 2026 the page took such an answer for an empty list. */
const foreign = await open(LIST, { source: 'getmonero' }), e = await read(foreign, 'mismatch');
R.ok(e.state === 'mismatch' && e.line === 'Something else answered in place of the list, so it is not shown.', `4 · is said as such ("${e.line}")`);
R.ok(e.rows.length === 0 && !PULLS.some((p) => e.words.includes(p.v)), '4 · and nothing of it is shown. The same list is, when its source is named, in §1');
live.gives = { source: 'getmonero', pulls: PULLS.slice(5) }; await live.reload({ waitUntil: 'load' });
const f = await read(live, 'mismatch');
R.ok(f.line.endsWith(KEPT) && f.nos === SIX, `4 · it does not take the place of the last good list either (${f.nos})`);
R.ok(new Set([a.line, b.line, c.line, e.line]).size === 4, '4 · the four states have four lines');

/* ── §6 ─────────────────────────────────────────────────────────────────── */
R.group('§6 · the version in the header');
{
  // by its address and not by its place, because the label moves from the header into the foot with XMRIRISH-20261226-55
  const page = await open('/about/terms', {}), link = page.locator(`a[href="${LIST}"]`).filter({ hasText: /^\s*v\d/i }), label = (await link.allInnerTexts()).map((t) => t.trim()).join(' and ');
  R.ok(/^v\d+ · r\d+$/i.test(label), `6 · names a release and not a number of a change ("${label}")`);
  await link.first().click({ timeout: 10_000 }).catch(() => {});
  /** The whole section is in the window, and stays there once the site's letters are there and no feed is awaited any more. */
  const seen = () => page.evaluate(() => { const r = document.querySelector('#release-notes')?.getBoundingClientRect(); return { main: document.querySelector('main.main').scrollTop, top: Math.round(r?.top), end: Math.round(r?.bottom), h: innerHeight }; });
  await page.waitForFunction(() => { const r = document.querySelector('#release-notes')?.getBoundingClientRect(); return r && r.top >= 0 && r.bottom < innerHeight + 90; }, null, { timeout: 15_000 }).catch(() => {});
  await page.waitForFunction(() => document.querySelector('#release-notes .rel')?.dataset.state === 'live', null, { timeout: 15_000 }).catch(() => {});
  await page.waitForFunction(() => document.fonts.status === 'loaded' && document.querySelector('.ntag') && !document.querySelector('.ntag[data-state="wait"]'), null, { timeout: 30_000 }).catch(() => {});
  const at = await seen();
  R.ok(at.main > 0 && at.top >= 0 && at.end < at.h + 90, '6 · it leads from another page to the list, and nothing takes the reader back', JSON.stringify(at));
  await close(page);
}

/* ── §7 ─────────────────────────────────────────────────────────────────── */
R.group('§7 · 390 px, reduced motion, and the moment when the list comes');
const phone = { w: 390, h: 844, isMobile: true, hasTouch: true };
const [small, bare] = [await open(LIST, {}, phone), await open(LIST, EMPTY, phone)], [full, none] = [await read(small, 'live'), await read(bare, 'empty')];
for (const [name, s] of [['with the list', full], ['without one', none]]) R.ok(!s.wide && !s.small.length, `7 · 390, ${name}: nothing past the edge, nothing under 12 px`, `${s.wide} too wide, small: ${s.small.join(' | ')}`);
R.ok([b, c, e].every((s) => s.beside) && none.under > 0 && none.under <= 40, `7 · without a list the line stands beside the heading, and at 390 right below it (${none.under} px)`, [b, c, e].map((s) => `${s.state}: ${s.under} px below`).join(', '));
const still = await open(LIST, {}, { reducedMotion: 'reduce' }), g = await read(still, 'live');
R.ok(g.nos === SIX && g.moving === 0, `7 · with reduced motion all six are there and nothing moves (${g.moving})`);
for (const how of [{}, phone]) {
  let come; const page = await open(LIST, {}, { ...how, hold: new Promise((done) => { come = done; }) });
  await page.waitForFunction(() => document.fonts.status === 'loaded' && document.querySelector('.ntag') && !document.querySelector('.ntag[data-state="wait"]:not([data-at="n8"])'));
  await page.evaluate(() => { document.querySelector('#release-notes').scrollIntoView(); window.__moved = 0; new PerformanceObserver((l) => { for (const x of l.getEntries()) window.__moved += x.value; }).observe({ type: 'layout-shift' }); });
  const was = await read(page, 'load'); come(); const now = await read(page, 'live');
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const moved = await page.evaluate(() => window.__moved);
  R.ok(was.rows.length === 0 && now.nos === SIX && moved <= 0.005, `7 · ${how.w ?? 1440}: nothing on the screen moves when the list comes (${moved.toFixed(4)})`);
  await close(page);
}

await browser.close();
process.exit(R.finish());
