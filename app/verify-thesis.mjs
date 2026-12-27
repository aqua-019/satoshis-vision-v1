/**
 * verify-thesis.mjs: Demand, seven pressures on one stone, /monero/thesis.
 *
 *   §1  the sentences say what was read in the sources on 26 Dec 2026, and no other number
 *   §2  every fixed fact has a day and a link, and the page shows that link
 *   §3  each drawing counts out its figure: every grain that the page draws is counted
 *   §4  one of the seven is picked by keys, in the picture and in the row, and by touch, and the card says it
 *   §5  the seventh is from the daily check
 *   §6  the names in the picture lie on nothing, with less motion nothing runs
 *   §7  without a script every word is there, and on a phone nothing is too small or too wide
 *
 * What it does not see: whether the picture is well drawn, and whether a source still says what it said.
 *
 * Run against serve-dist, after `npm run build`. It never opens `/`, so it needs no word to the cold boot.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { BASE, launchChromium } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';
import { R as ROUTE } from './scripts/routes.mjs';
import { FACTS } from './src/v7/thesis7/facts.ts';

const PAGE = '[data-v7-page="thesis7"]', DAY = '2026-12-26T12:00:00Z', NO = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
/** The parts run side by side, and each one's findings are told in one piece. */
const part = (title, check) => async () => {
  const found = [], ok = (...of) => { found.push(of); };
  await check(ok, (got, want, label) => ok(JSON.stringify(got) === JSON.stringify(want), label, `got ${JSON.stringify(got)}\n     not ${JSON.stringify(want)}`))
    .catch((e) => ok(false, 'the part ran to its end', e.message));
  return [title, found];
};

/** The daily facts: the copy that is built into the site, and what the site's own server says if it has checked them again a day later. */
const COPY = JSON.parse(readFileSync(new URL('./src/updates/snapshot/updates.json', import.meta.url), 'utf8')), FCMP = COPY.protocols.find((p) => p.id === 'fcmp');
const LATER = new Date(Date.parse(COPY.checkedAt) + 864e5).toISOString();
const answer = (url, facts, part = new URL(url).searchParams.get('part')) => (facts?.[part] ? { json: { status: 'live', facts: { schema: 1, checkedAt: LATER, [part]: facts[part] } } } : { status: 503, json: { error: 'no' } });
/** The figures of FCMP++ with other values. */
const other = (by) => [{ ...FCMP, figures: FCMP.figures.map((f) => ({ ...f, ...by[f.id] })) }];

/** What moves has a browser to itself. The processor draws it here, and every other page of that browser would wait for it. */
const [{ browser }, { browser: moving }] = await Promise.all([launchChromium(), launchChromium({ gl: true })]);

/** The page as somebody has it open. Every grain set on a canvas is noted, and forgotten when the canvas is wiped. */
async function open({ width = 1440, height = { 390: 844, 1024: 768, 1536: 864, 1760: 990 }[width] ?? 900, at = DAY, js = true, dead = false, facts, ...more } = {}) {
  const ctx = await (more.reducedMotion ? moving : browser).newContext({ viewport: { width, height }, reducedMotion: 'reduce', javaScriptEnabled: js, ...more });
  await ctx.route('**/api/**', (r) => r.fulfill(answer(r.request().url(), facts)).catch(() => {}));
  if (js) await ctx.clock.setFixedTime(new Date(at));
  if (js) await ctx.addInitScript(() => {
    const P = CanvasRenderingContext2D.prototype, all = (window.__grains = new WeakMap());
    const note = (name, grain) => { const was = P[name]; P[name] = function (...a) { grain(this, a); return was.apply(this, a); }; };
    note('clearRect', (c) => all.set(c.canvas, []));
    note('arc', (c, [x, y, r]) => all.get(c.canvas)?.push({ x, y, r, a: c.globalAlpha }));
    note('fillRect', (c, [, , w]) => all.get(c.canvas)?.push({ w, a: c.globalAlpha }));
  });
  if (dead) { await ctx.addInitScript(() => { window.__xmriBootTimeoutMs = 300; }); await ctx.route('**/assets/*.js', (r) => r.abort()); }
  const page = await ctx.newPage();
  await page.goto(`${BASE}${ROUTE.MONERO}/thesis`, { waitUntil: 'load' });
  await page.waitForSelector(`${PAGE} h1#page-title`);
  // the static page stands before React has taken it over, and a button pressed until then does nothing
  if (js && !dead) await page.waitForFunction((s) => Object.keys(document.querySelector(s)).some((k) => k.startsWith('__reactFiber$')), PAGE);
  return page;
}
const row = (no) => `${PAGE} li[data-force="${no}"]`;
const sentence = (page, no) => page.locator(`${row(no)} p`).innerText();
/** The card, and which buttons are pressed: those in the picture, and those in the row. */
const at = (page) => page.evaluate((s) => {
  const p = document.querySelector(s), card = p.querySelector('.pin'), on = (q) => [...p.querySelectorAll(q)].findIndex((b) => b.getAttribute('aria-pressed') === 'true');
  return { live: card.getAttribute('aria-live'), no: card.querySelector('.m').textContent, name: card.querySelector('b').textContent, says: card.querySelector('p').innerText, picture: on('.names button'), row: on('.dock button') - 1 };
}, PAGE);
/** Which of the names lie on another word or reach out of the picture, with each of the eight buttons pressed. */
const astray = async (page) => {
  const on = [];
  for (let i = 0; i < 8; i++) {
    await page.locator(`${PAGE} .dock button`).nth(i).dispatchEvent('click');
    on.push(...await page.evaluate((s) => {
      const p = document.querySelector(s), stage = p.querySelector('.stage').getBoundingClientRect(), box = (e) => ({ is: e.innerText.replace(/\s+/g, ' ').slice(0, 24), r: e.getBoundingClientRect() });
      const names = [...p.querySelectorAll('.names button')].filter((e) => getComputedStyle(e).visibility === 'visible').map(box), rest = [...p.querySelectorAll('.pin, .seg, h1, .lede')].map(box);
      const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      return names.length !== 7 ? [`${names.length} names`] : names.flatMap((a, n) => [...names.slice(n + 1), ...rest].filter((b) => hit(a.r, b.r)).map((b) => `${a.is} on ${b.is}`).concat(a.r.left < stage.left || a.r.right > stage.right || a.r.top < stage.top || a.r.bottom > stage.bottom ? [`${a.is} outside`] : []));
    }, PAGE));
  }
  return [...new Set(on)];
};
const words = async (page) => (await page.locator(PAGE).innerText()).split(/\s+/).filter(Boolean);

/* What was read in the sources, typed by hand from the handoff of this page (XMRIRISH-20261226-66, section 2). */
const READ = {
  I: ['since 1 January 2026 companies in the EU collect', 'due in 2027', 'takes hold in January 2027', 'is no law: the Senate’s vote to take it up failed 49 to 50 on 15 September 2026'],
  II: ['In the United States, who issues a stablecoin must be able to freeze it: the law takes hold in January 2027', 'In November 2025 the two founders of Samourai Wallet were sentenced to five and to four years'],
  III: ['76,000 cameras', 'One maker alone has contracts with more than 5,000 police agencies', 'At least 56 towns turned them off or turned them down in 2026'],
  IV: ['In October 2025 Discord said', 'about 70,000 people may have leaked', 'of a million Ledger customers are out since 2020, and 272,000 home addresses with them'],
  V: ['48% of the darknet markets that opened in 2025', '73 exchanges dropped it in the same year, by reports TRM Labs cites'],
  VI: ['104 billion dollars in 2025', 'two thirds of all the illegal flows Chainalysis counted'],
  VII: ['A ring of 3 in 2016, of 16 since 2022'],
};
const LINKS = {
  I: ['IRS, 2026', 'EU, DAC8, 1 Jan 2026', 'GENIUS, 18 Jan 2027', 'EU, no accounts without a name, 10 Jul 2027', 'The Block, 15 Sep 2026'],
  II: ['GENIUS, 18 Jul 2025', 'US Department of Justice, 19 Nov 2025'],
  III: ['NPR, 17 Feb 2026', 'Newsweek, Aug 2026'],
  IV: ['Discord, Oct 2025', 'Ledger, 2020'],
  V: ['TRM Labs, 13 Feb 2026'],
  VI: ['Decrypt, Mar 2026', 'The Block, 8 Jan 2026'],
  VII: ['Monero’s table of upgrades, 13 Aug 2022'],
};
/* Which source gives which figure, and of which day. */
const GIVEN = {
  five: [5, 'www.justice.gov', '2025-11-06'], four: [4, 'www.justice.gov', '2025-11-19'],
  cameras: [76_000, 'www.npr.org', '2026-02-17'], agencies: [5_000, 'www.npr.org', '2026-02-17'], towns: [56, 'www.newsweek.com', '2026-08'],
  papers: [70_000, 'discord.com', '2025-10'], mail: [1_000_000, 'www.ledger.com', '2020'], homes: [272_000, 'www.ledger.com', '2020'],
  markets: [48, 'www.trmlabs.com', '2026-02-13'], dropped: [73, 'www.trmlabs.com', '2026-02-13'],
  sanctions: [104, 'decrypt.co', '2026-03'], illegal: [154, 'www.theblock.co', '2026-01-08'], rings: [16, 'github.com', '2022-08-13'],
};

const sentences = part('§1 · the seven sentences', async (ok, same) => {
  const page = await open();
  same(await page.$$eval(`${PAGE} li[data-force]`, (all) => all.map((li) => li.dataset.force)), NO, 'there are seven, from I to VII');
  for (const no of NO) {
    const text = await sentence(page, no), lacks = READ[no].filter((s) => !text.includes(s));
    const rest = READ[no].reduce((t, s) => t.replace(s, ''), text).match(/\S*\d\S*/g) ?? [];
    ok(!lacks.length && !rest.length, `${no} says what its sources say, and no other number`, `lacks ${JSON.stringify(lacks)}, and has ${JSON.stringify(rest)} beside it`);
  }
  // 104 of 154 is 0.675, and the page calls that two thirds
  ok(Math.abs(FACTS.sanctions.n / FACTS.illegal.n - 2 / 3) < 0.01, 'the two thirds of VI are right', `${FACTS.sanctions.n} of ${FACTS.illegal.n}`);
  await page.context().close();
});

const facts = part('§2 · the fixed facts', async (ok, same) => {
  const all = Object.entries(FACTS), page = await open();
  const bad = all.filter(([, f]) => !/^20\d\d(-\d\d){0,2}$/.test(f.day) || Number.isNaN(Date.parse(f.day)) || !/^https:\/\/\S+\/\S+$/.test(f.href) || !f.name);
  ok(all.length === 20 && !bad.length, `each of the ${all.length} fixed facts has a day, a month or a year, a name and a link`, bad.map(([id]) => id).join() || 'there were 20');
  same(Object.fromEntries(all.filter(([, f]) => f.n).map(([id, f]) => [id, [f.n, new URL(f.href).host, f.day]])), GIVEN, 'each figure has the source that gives it, and the day of that');
  const links = await page.$$eval(`${PAGE} .sevens a[target], ${PAGE} a[data-fact]`, (as) => as.map((a) => ({ no: a.closest('li').dataset.force, ids: (a.dataset.fact ?? '').split(' '), href: a.href, tab: `${a.target} ${a.rel}`, says: a.checkVisibility() ? a.innerText.replace(/\s+/g, ' ') : '' })));
  same(links.flatMap((l) => l.ids).sort(), all.map(([id]) => id).sort(), 'the page shows the link of each of them once, and no other link');
  const off = links.filter((l) => l.ids.some((id) => FACTS[id]?.href !== l.href) || l.tab !== '_blank noopener noreferrer');
  ok(links.length > 0 && !off.length, 'each leads where facts.ts says, into a new tab, and tells that tab nothing', JSON.stringify(off));
  same(Object.fromEntries(NO.map((no) => [no, links.filter((l) => l.no === no).map((l) => l.says)])), Object.fromEntries(NO.map((no) => [no, LINKS[no].map((s) => `${s} ↗`)])), 'and each says who it is and of which day');
  const dir = new URL('./src/v7/thesis7/', import.meta.url), code = readdirSync(dir).filter((f) => /\.tsx?$/.test(f)).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');
  ok(code.length > 9000 && !/dangerouslySetInnerHTML|innerHTML|insertAdjacentHTML/.test(code), 'nothing on this page is written as raw HTML');
  await page.context().close();
});

const drawings = part('§3 · the drawings', async (ok, same) => {
  const [now, january, july] = await Promise.all([DAY, '2027-01-18T12:00:00Z', '2027-07-10T12:00:00Z'].map((at) => open({ at })));
  const grains = async (page, no) => {
    await page.locator(`${row(no)} .cv`).scrollIntoViewIfNeeded();
    await page.waitForSelector(`${row(no)} .cv canvas`, { state: 'attached' });
    return page.$eval(`${row(no)} .cv canvas`, (cv) => window.__grains.get(cv));
  };
  // four clouds of ninety, one for each date, and lit once the day is there
  const lit = async (page) => { const g = await grains(page, 'I'); return [0, 1, 2, 3].map((k) => g.slice(k * 90, k * 90 + 90).filter((d) => d.a >= 0.4).length).concat(g.length); };
  same([await lit(now), await lit(january), await lit(july)], [[90, 90, 0, 0, 360], [90, 90, 90, 0, 360], [90, 90, 90, 90, 360]], 'I: of the four dates two are lit in December 2026, three on 18 January 2027, and all on 10 July 2027');
  // by hand: from 6 Nov 2025 to 6 Nov 2030, and from 19 Nov 2025 to 19 Nov 2029, each with the 29th of February 2028
  const two = await grains(now, 'II');
  same([two.filter((d) => d.y < 98).length, two.filter((d) => d.y > 98).length], [5 * 365 + 1, 4 * 365 + 1], 'II: one grain for each day, 1,826 and 1,461');
  same((await now.locator(`${row('II')} .draw span`).allInnerTexts()), ['1,826 days', '1,461 days'], 'and beside them stands how many');
  same((await grains(now, 'III')).filter((d) => d.r).length * 100, 76_000, 'III: 760 grains of a hundred cameras');
  same((await grains(now, 'IV')).filter((d) => d.w).length * 100, 70_000, 'IV: 700 papers of a hundred people');
  const share = async (no) => { const g = await grains(now, no), big = Math.max(...g.map((d) => d.r)); return [g.filter((d) => d.r === big).length, g.length]; };
  same(await share('V'), [48, 100], 'V: 48 of a hundred are lit');
  same(await share('VI'), [104, 154], 'VI: 104 of 154 are lit');
  const seven = await grains(now, 'VII'), dots = seven.filter((d) => d.r === 3.6), rings = [...new Set(dots.map((d) => Math.floor(d.x / 70)))].map((k) => dots.filter((d) => Math.floor(d.x / 70) === k).length);
  same([rings, await now.locator(`${row('VII')} .draw span`).allInnerTexts()], [[3, 5, 7, 11, 16], ['3', '5', '7', '11', '16']], 'VII: the five rings have 3, 5, 7, 11 and 16 dots, and say so');
  ok(seven.length - dots.length > 2000, 'and beside them stands a crowd', String(seven.length - dots.length));
  for (const p of [now, january, july]) await p.context().close();
});

const picked = part('§4 · one of the seven', async (ok, same) => {
  const [keys, touch] = await Promise.all([open({ reducedMotion: 'no-preference' }), open({ width: 390, hasTouch: true, isMobile: true })]);
  const names = await touch.locator(`${PAGE} li h3`).allInnerTexts(), says = await Promise.all(NO.map((no) => sentence(touch, no)));
  const card = (i) => (i < 0 ? { live: 'polite', no: 'The stone in the middle', name: 'Money that nobody can read', says: 'Pick a stream to see what it presses with.', picture: -1, row: -1 } : { live: 'polite', no: NO[i], name: names[i], says: says[i], picture: i, row: i });

  // touch alone, on a phone, with less motion: the numbers in the row
  same(await at(touch), card(1), 'the page begins with II');
  const got = [];
  for (const i of [-1, 0, 1, 2, 3, 4, 5, 6]) { await touch.locator(`${PAGE} .dock button`).nth(i + 1).tap(); got.push(await at(touch)); }
  same(got, [-1, 0, 1, 2, 3, 4, 5, 6].map(card), 'by touch: a tap on All and on each number, and the card says what the row below says, word for word');

  // keys alone, from the top of the document: a name in the picture, and then a number in the row
  await keys.waitForSelector(`${PAGE} .stage canvas`, { timeout: 60_000 });
  const step = async (sel, n) => { for (let i = 0; i < 90; i++) { await keys.keyboard.press('Tab'); if (await keys.evaluate(([s, n]) => document.activeElement === document.querySelectorAll(s)[n], [sel, n])) return i + 1; } return 0; };
  // how bright the stream is beside its name: that of II ends right of it, that of VI begins left of it
  const glow = () => keys.evaluate((s) => {
    const cv = document.querySelector(`${s} .stage canvas`), of = cv.getBoundingClientRect(), k = cv.width / of.width;
    return [[1, 1], [5, -1]].map(([n, side]) => {
      const b = document.querySelectorAll(`${s} .names button`)[n].getBoundingClientRect(), x = side > 0 ? b.right + 4 : b.left - 64, c = Object.assign(document.createElement('canvas'), { width: 60, height: 60 }).getContext('2d');
      c.drawImage(cv, (x - of.left) * k, (b.top - 30 - of.top) * k, 60 * k, 60 * k, 0, 0, 60, 60);
      const px = c.getImageData(0, 0, 60, 60).data; let sum = 0; for (let i = 0; i < px.length; i += 4) sum += Math.max(px[i], px[i + 1], px[i + 2]); return sum / 3600;
    });
  }, PAGE);
  const rest = async (is) => { let now; for (let i = 0; i < 40; i++) { now = await glow(); if (is(now)) break; await keys.waitForTimeout(400); } return now; };
  const first = await rest(([a, b]) => a > 1.4 * b);
  const far = await step(`${PAGE} .names button`, 5);
  await keys.keyboard.press('Enter');
  ok(far > 0 && JSON.stringify(await at(keys)) === JSON.stringify(card(5)), `by keys: ${far} steps to the name of VI in the picture, and Enter picks it`, JSON.stringify(await at(keys)));
  const then = await rest(([a, b]) => b > 1.4 * first[1] && a < 0.8 * first[0]);
  ok(then[1] > 1.4 * first[1] && then[0] < 0.8 * first[0], 'and the picture follows: VI lights up, and II goes dim', `II and VI were ${first.map(Math.round)}, and are ${then.map(Math.round)}`);
  const on = await step(`${PAGE} .dock button`, 7);
  await keys.keyboard.press('Space');
  ok(on > 0 && JSON.stringify(await at(keys)) === JSON.stringify(card(6)), 'and Space on a number in the row picks that one', JSON.stringify(await at(keys)));

  // the picture that moves here already, now in a window higher than wide: it has to be drawn in the new size once, then the names are there
  await keys.setViewportSize({ width: 944, height: 949 });
  await keys.waitForFunction((s) => { const cv = document.querySelector(`${s} .stage canvas`); return Math.abs(cv.width / cv.height - cv.clientWidth / cv.clientHeight) < 0.01; }, PAGE);
  same(await astray(keys), [], 'and in a window higher than wide the moving picture carries no name onto another word, whichever is picked');
  await keys.context().close(); await touch.context().close();
});

const seventh = part('§5 · the seventh', async (ok) => {
  const { fork } = COPY, crowd = FCMP.figures.find((f) => f.id === 'set').value, page = await open(), text = await sentence(page, 'VII');
  const start = fork.set ? fork.label : fork.label[0].toLowerCase() + fork.label.slice(1);
  ok(text.endsWith(`with FCMP++ ${crowd}. Its start: ${start}.`), 'it ends with what the facts file says of FCMP++ and of its day', text);
  ok(await page.locator(`${row('VII')} .src a[href="${ROUTE.FUTURE}"]`).count() === 1, 'and leads to the page that checks it each day');
  await page.context().close();

  // the site's server says something else a day later, and then it no longer has it
  for (const [facts, end, label] of [
    [{ fork: { ...fork, set: true, label: '7 May 2027' }, protocols: other({ set: { value: 'every second output' } }) }, 'with FCMP++ every second output. Its start: 7 May 2027.', 'when the daily check says something else, the sentence does too, and so does the card'],
    [{ fork: { ...fork, set: false, label: '' }, protocols: [] }, 'with FCMP++ —. Its start: —.', 'and when it has no such figure, a dash stands in its place'],
  ]) {
    const page = await open({ facts });
    await page.waitForFunction(([s, end]) => document.querySelector(s).innerText.endsWith(end), [`${row('VII')} p`, end], { timeout: 20_000 }).catch(() => {});
    await page.locator(`${PAGE} .dock button`).nth(7).click();
    const said = [await sentence(page, 'VII'), await page.locator(`${PAGE} .pin p`).innerText()];
    ok(said.every((s) => s.endsWith(end)), label, said.join(' | '));
    await page.context().close();
  }
});

const picture = part('§6 · the picture', async (ok, same) => {
  const all = await Promise.all([1440, 1760, 1536, 1024].map((width) => open({ width })));
  for (const page of all) same(await astray(page), [], `at ${page.viewportSize().width} px the seven names stand in the picture, on no other word, whichever is picked`);
  const calm = await all[0].evaluate((s) => ({ runs: document.getAnimations().filter((a) => a.playState === 'running').length, moving: document.querySelectorAll(`${s} .stage canvas, ${s} animate`).length, fetched: performance.getEntriesByType('resource').filter((r) => /\/(engine|scene|thesis7-scene)-/.test(r.name)).length }), PAGE);
  same(calm, { runs: 0, moving: 0, fetched: 0 }, 'with less motion nothing runs, and neither engine nor scene is fetched');
  for (const page of all) await page.context().close();
});

const still = part('§7 · without a script, and on a phone', async (ok, same) => {
  const all = await Promise.all([1440, 390].map(async (width) => {
    const [plain, page] = await Promise.all([open({ width, js: false }), open({ width })]);
    const [a, b] = await Promise.all([plain, page].map(words));
    const [wide, small] = await page.$$eval(`${PAGE} *`, (es, w) => [
      es.filter((e) => !e.closest('.stage') && e.getBoundingClientRect().right > w + 0.5).map((e) => e.className || e.tagName),
      es.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).map((e) => e.className || e.tagName),
    ], width);
    const h1 = await plain.locator('h1').count();
    await plain.context().close(); await page.context().close();
    return { width, a, b, wide, small, h1 };
  }));
  // nobody can press All there, so what its card says of the stone stands beside the row
  const STONE = 'The stone in the middle: money that nobody can read.'.split(' ');
  for (const { width, a, b, wide, small, h1 } of all) {
    const from = a.findIndex((w, k) => w !== b[k]), more = a.splice(from, STONE.length), i = b.findIndex((w, k) => w !== a[k]);
    same(more, STONE, `at ${width} px the page without a script says what the stone in the middle is`);
    ok(a.length > 300 && a.length === b.length && i < 0, `and beside that the same ${b.length} words`, `${a.length} words, the first other one: ${a.slice(i, i + 6).join(' ')} / ${b.slice(i, i + 6).join(' ')}`);
    same(wide, [], `at ${width} px nothing reaches past the screen`);
    same(small, [], `at ${width} px no text is smaller than 12 px`);
    ok(h1 === 1, 'and there is one title');
  }
  const lost = await open({ width: 390, dead: true });
  ok(await lost.locator(`${PAGE} .dock`, { hasText: STONE.join(' ') }).locator('.noscript').waitFor({ timeout: 20_000 }).then(() => true, () => false), 'and so does the page whose script never comes');
  await lost.context().close();
  // the static page places the seven names by the still that the window gets, the wide one or the tall one, and the page then by the picture
  for (const [width, height] of [[1440, 900], [1024, 1366]]) {
    const [plain, page] = await Promise.all([open({ width, height, js: false }), open({ width, height })]);
    await page.waitForFunction((s) => document.querySelectorAll(`${s}[style*="transform"]`).length === 7, `${PAGE} .names button`);
    const [a, b] = await Promise.all([plain, page].map((p) => p.$$eval(`${PAGE} .names button`, (es) => es.filter((e) => e.checkVisibility()).map((e) => { const r = e.getBoundingClientRect(), s = e.closest('.stage').getBoundingClientRect(); return [r.x - s.x, r.y - s.y, s.right - r.right]; }))));
    const far = a.length === 7 ? Math.max(...a.map(([x, y], i) => Math.hypot(x - b[i][0], y - b[i][1]))) : Infinity;
    ok(far <= 1.5, `at ${width} by ${height} px the names stand in the page without a script where the picture has them (${far.toFixed(1)} px off at most)`, JSON.stringify({ a, b }));
    ok([...a, ...b].every(([left, , right]) => left >= 0 && right >= 0), 'and none is cut off at an edge', JSON.stringify({ a, b }));
    await plain.context().close(); await page.context().close();
  }
});

const R = makeReporter('verify-thesis');
for (const [title, found] of await Promise.all([sentences, facts, drawings, picked, seventh, picture, still].map((run) => run()))) { R.group(title); for (const of of found) R.ok(...of); }
await Promise.all([browser.close(), moving.close()]);
process.exit(R.finish());
