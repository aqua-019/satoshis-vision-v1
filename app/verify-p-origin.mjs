/* verify-p-origin.mjs — /monero/origin, the page folder `origin` (V7, XMRIRISH-20261226-64).

   §1 without scripts: every line and every list stands there, at 390 and 1,440 px
   §2 the two states: by keyboard alone, by touch alone, read out, with a still picture and with a moving one,
      and readable in all three themes also where verify-contrast does not look
   §3 the grains of the ice, counted in the scene that ships: 18 above the water to 82 below
   §4 the fixed facts, counted: each with its day, also in words, and its link; the upgrades against Monero's own table
   §5 the seven who took over, and nobody else
   §6 the layout at 390, 1,440 and 1,760 px, on a sharp screen, and the headline while its fonts are on the way

   Blind to: whether a source says what the page says of it, and whether the picture is beautiful. Origin
   has no live figure, so no answer of a feed is tried here.

   Run against the built site: npm run build, node scripts/serve-dist.mjs, node verify-p-origin.mjs */
// ci-seconds: 33
import { readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BASE, launchChromium } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';
import * as P from './verify-contrast-page.mjs';
import { R as AT } from './scripts/routes.mjs';
import { FACTS, UPGRADES } from './src/v7/origin/facts.ts';

const R = makeReporter('verify-p-origin');
const { browser } = await launchChromium({ gl: true });
const PATH = `${AT.MONERO}/origin`, STATES = ['As it was announced', 'As it was'];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** The words in which a day may stand on the page: as exactly as its attribute has it, or by its month. */
const words = (day) => {
  const [y, m, d] = day.slice(0, 10).split('-'), M = MONTH[m - 1], short = `${Number(d)} ${M?.slice(0, 3)} ${y}`;
  return !m ? [y] : !d ? [`${M} ${y}`] : [`${Number(d)} ${M} ${y}`, `${M} ${y}`, short, `${short}, ${day.slice(11, 16)} UTC`];
};

async function open({ width = 1440, height = width < 700 ? 844 : 900, js = true, calm = true, touch = false, sharp = 1 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: sharp, javaScriptEnabled: js, reducedMotion: calm ? 'reduce' : 'no-preference', hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.route('**/api/**', P.feeds());
  await page.goto(BASE + PATH, { waitUntil: 'load' });
  // the page has been taken over by its script once the pins hang on their lines
  if (js) await page.waitForFunction(() => document.querySelectorAll('.p-origin .leads circle').length === 3, null, { timeout: 15_000 });
  return { ctx, page };
}
/** Each line of text that a reader can see on the page. */
const lines = (page) => page.evaluate(() => [...document.querySelectorAll('.p-origin *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && !e.closest('.sr-only') && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
  .map((e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(' ').replace(/\s+/g, ' ').trim()).filter(Boolean));
const seg = (page, m) => page.locator('.p-origin .seg button').nth(m);
/**
 * How many of these boxes hold a drawing on which something is painted; with a number, whether there are that many.
 * A canvas that is there and blank is no drawing.
 */
const painted = ([boxes, all]) => {
  const n = [...document.querySelectorAll(boxes)].filter((e) => {
    const c = e.querySelector('canvas'), d = c?.width && c.height ? c.getContext('2d').getImageData(0, 0, c.width, c.height).data : [];
    for (let i = 3; i < d.length; i += 4) if (d[i]) return true;
    return false;
  }).length;
  return all ? n === all : n;
};
/** What is told in the place of the buttons without a script. */
const told = (page) => page.evaluate(() => [...document.querySelectorAll('.p-origin .dock .told')].filter((e) => e.checkVisibility()).map((e) => e.textContent).join());
/** Which button is on, whether the pin for what lies below has stepped back, how many lines hang, and what is read out. */
const look = (page) => page.evaluate(() => ({
  on: [...document.querySelectorAll('.p-origin .seg button')].map((x) => x.getAttribute('aria-pressed')).join(), off: document.querySelector('.p-origin .below').hasAttribute('data-off'),
  hang: [...document.querySelectorAll('.p-origin .leads g')].filter((g) => g.style.display !== 'none').length, said: document.querySelector('.p-origin [role="status"]').textContent,
}));
/** The same, once the state is that one, or as it is after four seconds. */
async function lookFor(page, m) {
  await page.waitForFunction((m) => document.querySelectorAll('.p-origin .seg button')[m].getAttribute('aria-pressed') === 'true' && document.querySelector('.p-origin .below').hasAttribute('data-off') === !m, m, { timeout: 4_000 }).catch(() => {});
  return look(page);
}

/** Walks through the page with the Tab key: how many controls there are, and those that were not reached or whose foot cannot be seen. */
async function walk(page) {
  const all = await page.evaluate(() => { window.__all = [...document.querySelectorAll('.p-origin :is(a[href], button, [tabindex="0"])')].filter((e) => e.checkVisibility()); window.__all[0].focus(); return window.__all.length; }), lost = [];
  for (let i = 0; i < all; i++) {
    if (i) await page.keyboard.press('Tab');
    const how = await page.evaluate(async (i) => {
      const e = window.__all[i], name = (e.textContent.trim() || e.getAttribute('aria-label') || e.tagName).slice(0, 24);
      if (document.activeElement !== e) return `${name}: not reached`;
      const seen = () => { const r = [...e.getClientRects()].pop(); return e.contains(document.elementFromPoint((r.left + r.right) / 2, r.bottom - 3)); };
      for (let n = 0; n < 30 && !seen(); n++) await new Promise(requestAnimationFrame);
      return seen() ? '' : `${name}: covered`;
    }, i);
    if (how) lost.push(how);
  }
  return { all, lost };
}

/** Where the headline breaks at the three widths with both of its font files, with one of them, and with none: for a moment a reader has only one. */
async function breaks(path) {
  const seen = [];
  for (const gone of ['none', '500', '600', '[56]00']) {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' }), page = await ctx.newPage();
    await page.route('**/api/**', (r) => r.abort());
    await page.route(new RegExp(`newsreader-italic-${gone}\\.`), (r) => r.abort());
    await page.goto(BASE + path);
    for (const width of [390, 1440, 1760]) {
      await page.setViewportSize({ width, height: 900 });
      seen.push(await page.evaluate(async () => {
        const faces = [...document.fonts].filter((f) => f.family.replace(/\W/g, '') === 'Newsreader' && f.style === 'italic' && /^[56]00$/.test(f.weight)), words = [];
        await Promise.allSettled(faces.map((f) => f.load()));
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const walk = document.createTreeWalker(document.querySelector('h1#page-title'), NodeFilter.SHOW_TEXT);
        for (let n; (n = walk.nextNode());) for (const m of n.nodeValue.matchAll(/\S+/g)) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); words.push([m[0], r.getBoundingClientRect().left]); }
        return [faces.map((f) => f.status).join(), words.map(([t, x], i) => (!i ? t : x > words[i - 1][1] ? ` ${t}` : ` / ${t}`)).join('')];
      }));
    }
    await ctx.close();
  }
  return { seen, had: seen.filter((_, i) => i % 3 === 0).map(([f]) => f).join(' · ') };
}

/** The reader goes on to another page, by a link as any page may have one. What was thrown until then stands in page.errors. */
async function leave(page) {
  await page.evaluate(() => { window.__stays = true; const a = document.createElement('a'); a.href = '/monero/attacks'; document.querySelector('main').append(a); a.click(); });
  await page.waitForFunction(() => window.__stays && location.pathname === '/monero/attacks' && !document.querySelector('.p-origin'));
  await page.evaluate(() => new Promise((r) => { let n = 20; const f = () => (n-- ? requestAnimationFrame(f) : r()); f(); }));
}

try {
  /* ── §1 ── */
  R.group('§1 · without scripts');
  for (const width of [390, 1440]) {
    const live = await open({ width }), all = [...new Set(await lines(live.page))];
    await seg(live.page, 0).click();
    const { said } = await lookFor(live.page, 0);
    await live.ctx.close();
    const dead = await open({ width, js: false }), there = await lines(dead.page), gone = all.filter((l) => !there.some((t) => t.includes(l)));
    R.ok(all.length > 75 && !gone.length, `${width} px: all ${all.length} lines can be read without a script`, gone.slice(0, 6).join(' · '));
    const rows = await dead.page.evaluate(() => ['h1', 'h1#page-title', '.p-origin .pin', '.p-origin .days > li', '.p-origin .seven > li', '.p-origin .ups > li', '.p-origin .agst > li', '.p-origin canvas'].map((s) => document.querySelectorAll(s).length).join());
    R.ok(rows === '1,1,3,6,7,11,5,0', `${width} px: one title, 3 pins, 6 days, 7 names, 11 upgrades and 5 more entries are in the file, and no canvas (${rows})`);
    const words = await told(dead.page);
    R.ok(said.length > 40 && words === said, `${width} px: the state that is not shown is told there, in the words that are read out for it`, `${words} · ${said}`);
    await dead.ctx.close();
  }

  /* ── §2 ── */
  R.group('§2 · the two states of the picture');
  const second = (page) => page.evaluate(() => { const i = document.querySelector('.p-origin .live img[data-photo]'); return i ? i.complete && i.naturalWidth > 500 && i.checkVisibility() && i.getBoundingClientRect().width >= document.querySelector('.p-origin .stage').clientWidth : false; });
  {
    const { ctx, page } = await open(), first = await look(page);
    R.ok(first.on === 'false,true' && !first.off && first.hang === 3 && !first.said, 'the page opens on the ice as it was, with all 3 pins on their lines', JSON.stringify(first));
    await seg(page, 1).focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Enter');
    const then = await lookFor(page, 0);
    R.ok(then.on === 'true,false' && then.off && then.hang === 2, 'by keyboard alone: Tab and Enter show it as it was announced, and the pin for what lies below steps back', JSON.stringify(then));
    R.ok(then.said.startsWith(STATES[0]) && /18 of every 100/.test(then.said), `what the button changed is read out (${then.said})`);
    await page.waitForFunction(() => { const i = document.querySelector('.p-origin .live img[data-photo]'); return i?.complete && i.naturalWidth > 0; }, null, { timeout: 8_000 }).catch(() => {});
    R.ok(await second(page), 'with reduced motion that state has a still of its own');
    await seg(page, 1).focus();
    await page.keyboard.press('Space');
    const back = await lookFor(page, 1);
    await page.waitForFunction(() => !document.querySelector('.p-origin .live img[data-photo]'), null, { timeout: 4_000 }).catch(() => {});
    R.ok(back.on === 'false,true' && !back.off && back.hang === 3 && back.said.startsWith(STATES[1]) && /82 of every 100/.test(back.said) && !(await second(page)), `and back: the first picture and all 3 pins, read out as well (${back.said})`, JSON.stringify(back));
    await ctx.close();
  }
  {
    const { ctx, page } = await open({ width: 390, touch: true });
    await seg(page, 0).tap();
    const then = await lookFor(page, 0);
    R.ok(then.on === 'true,false' && then.off, 'by touch alone, at 390 px: a tap shows the other state', JSON.stringify(then));
    await ctx.close();
  }
  {
    // the moving picture: how blue it is round the place under the water that the pin points to
    const { ctx, page } = await open({ calm: false });
    await page.waitForSelector('.p-origin .live canvas.on', { timeout: 30_000 });
    const blue = () => page.evaluate(() => {
      const c = document.querySelector('.p-origin .live canvas'), k = c.width / c.clientWidth, g = Object.assign(document.createElement('canvas'), { width: 50, height: 50 }).getContext('2d'), [x, y] = window.__below;
      g.drawImage(c, (x - 100) * k, (y - 100) * k, 200 * k, 200 * k, 0, 0, 50, 50);
      const d = g.getImageData(0, 0, 50, 50).data; let s = 0;
      for (let i = 2; i < d.length; i += 4) s += d[i];
      return s / 2500;
    });
    await page.evaluate(() => {
      // of the three places the one that lies lowest
      window.__below = [...document.querySelectorAll('.p-origin .leads circle')].map((c) => [Number(c.getAttribute('cx')), Number(c.getAttribute('cy'))]).sort((a, b) => b[1] - a[1])[0];
    });
    const until = async (f) => { let v = 0; for (let i = 0; i < 60; i++) { v = await blue(); if (f(v)) break; await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); } return v; };
    const was = await until((v) => v > 45);
    await seg(page, 0).click();
    const announced = await until((v) => v < was / 2);
    R.ok(was > 45 && announced < was / 2, `in the moving picture the ice under the water goes dark (its blue goes from ${was.toFixed(0)} to ${announced.toFixed(0)} of 255)`);
    await ctx.close();
  }
  /** What is under 12 px or too faint on the stage, in each of the three themes. */
  const weak = async (p) => {
    const bad = [];
    let n = 0;
    for (const theme of P.THEMES) {
      await p.page.evaluate((t) => window.__text.theme(t), theme);
      await P.rest(p);
      const m = await P.measure(p, '.p-origin .stage');
      n += m.texts.length;
      for (const t of m.texts) if (P.small(t) || P.faint(t)) bad.push(`${theme} “${t.text}” ${t.fs.toFixed(1)} px, ${t.ratio?.toFixed(2)} to 1`);
    }
    return { n, bad };
  };
  for (const width of P.WIDTHS) {
    // verify-contrast measures the state in which the page opens. This is the other one
    const p = await P.openContext(browser, width);
    await P.visit(p, BASE, PATH);
    await p.page.evaluate(() => document.querySelector('.p-origin .seg button').click());
    await P.rest(p);
    const { n, bad } = await weak(p);
    R.ok(n >= 45 && !bad.length, `${width} px: as it was announced, no text on the stage is under 12 px or under 4.5 to 1, the pin that stepped back among them (${n} in three themes)`, bad.slice(0, 5).join(' · '));
    await p.ctx.close();
  }
  for (const [width, height] of [[1280, 720], [1366, 768]]) {
    // verify-contrast opens one window that is wider than high, 1,440 by 900. In a lower one the lit ice comes up behind the opening text
    const p = await P.openContext(browser, width, { height });
    await P.visit(p, BASE, PATH);
    // for a picture of more than the window shows, the browser makes the window longer for a moment: it must not take the still for a phone then
    await p.page.evaluate(() => document.querySelectorAll('picture source').forEach((e) => e.remove()));
    const { n, bad } = await weak(p);
    R.ok(n >= 45 && !bad.length, `${width} by ${height} px: as the page opens, no text on the stage is under 12 px or under 4.5 to 1 (${n} in three themes)`, bad.slice(0, 5).join(' · '));
    await p.ctx.close();
  }

  /* ── §3 ── */
  R.group('§3 · the ice, counted');
  {
    const at = fileURLToPath(new URL('./dist/assets/', import.meta.url)), file = readdirSync(at).filter((f) => /^origin-scene-.*\.js$/.test(f));
    const scene = (await import(pathToFileURL(at + file[0]).href)).default(), above = { all: 0, off: 0 }, below = { all: 0, off: 0 };
    const G = { pt(x, y, z, c, size, kind) { if (kind === 0) { above.all++; if (y <= 0) above.off++; } else if (kind === 1) { below.all++; if (y >= 0) below.off++; } }, ln() {}, tri() {} };
    const steps = scene.build(G);
    if (steps?.next) while (!steps.next().done);
    const { all: up } = above, { all: down } = below;
    R.ok(file.length === 1 && up + down > 50_000 && up * 82 === down * 18, `of ${(up + down).toLocaleString('en-US')} grains of ice ${up.toLocaleString('en-US')} are for above the water and ${down.toLocaleString('en-US')} for below it: 18 to 82`);
    R.ok(up > 0 && !above.off && !below.off, 'and each of them lies on its side of the water', `${above.off} and ${below.off} on the wrong side`);
    const { ctx, page } = await open(), says = await page.$$eval('.p-origin .pin .m', (e) => e.map((x) => x.textContent));
    R.ok(says.includes('Above water, 18%') && says.includes('Below, 82%') && /82 of every 100 coins/.test(await page.locator('.p-origin .lede').textContent()), 'the pins and the line under the title say the same');

    /* ── §4, on the same page ── */
    R.group('§4 · the fixed facts');
    const shown = await page.$$eval('.p-origin [data-fact]', (e) => e.map((x) => ({ is: x.dataset.fact, days: [...x.querySelectorAll('time')].map((t) => t.dateTime), links: [...x.querySelectorAll('a')].map((a) => [a.href, a.rel]) })));
    const known = Object.entries(FACTS), bad = known.filter(([, f]) => !/^20\d\d(-\d\d(-\d\d)?)?$/.test(f.day) || !f.links.length || !f.links.every(([name, href]) => name && /^https:\/\/[^/]+\/./.test(href) || href === 'https://ccs.getmonero.org/'));
    R.ok(known.length === 14 && !bad.length, `facts.ts holds ${known.length} facts, each with a day or a month and a link`, bad.map(([k]) => k).join());
    const off = known.filter(([k, f]) => !shown.some((s) => s.is === k && f.links.every(([, href]) => s.links.some(([h, rel]) => h === href && rel === 'noopener noreferrer')))).map(([k]) => k);
    R.ok(!off.length && shown.length === known.length, `each of them stands on the page with its link: ${shown.map((s) => s.is).join(', ')}`, off.join());
    // what goes on has no day of its own: company, pay, talk and core were read on one
    const dated = known.filter(([, f]) => !f.day.startsWith('2026')), late = dated.filter(([k, f]) => !shown.find((s) => s.is === k)?.days.includes(f.day)).map(([k]) => k);
    R.ok(dated.length === 10 && !late.length, `and the ${dated.length} that happened on a day show it`, late.join());
    // the six days in April stand without their year: they are asked for below
    const days = await page.$$eval('.p-origin time', (e) => e.filter((t) => !t.closest('.days')).map((t) => [t.dateTime, t.textContent])), wrong = days.filter(([day, text]) => !words(day).includes(text));
    R.ok(days.length === dated.length - 1 + UPGRADES.length && !wrong.length, `the ${days.length} days on the page say in words what stands in their attribute`, wrong.join(' · '));
    const reports = ['seven', 'left'].map((k) => [FACTS[k].day, FACTS[k].links[0][1]]);
    R.ok(reports.every(([day, href]) => href.includes(`/${day.replaceAll('-', '/')}/`)), `and the two reports have the day that stands in their own address (${reports.map((r) => r[0]).join(', ')})`, reports.join(' · '));
    const model = await page.$$eval('.p-origin .chip', (e) => e.filter((x) => x.checkVisibility() && x.textContent === 'Model').map((x) => x.closest('section')?.querySelector('h2').textContent));
    R.ok(same(model, ['Six days in April']), `the grains of the six days say MODEL, because their pace is the planned one (${model.join(', ')})`);

    // https://github.com/monero-project/monero, README.md, read on 26 Dec 2026: the first day of each upgrade, its versions and the smallest ring
    const TABLE = '2016-03-22 v2 3|2016-09-21 v3 3|2017-01-05 v4 3|2017-04-15 v5 3|2017-09-16 v6 5|2018-04-06 v7 7|2018-10-18 v8, v9 11|2019-03-09 v10, v11 11|2019-11-30 v12 11|2020-10-17 v13, v14 11|2022-08-13 v15, v16 16';
    const rows = await page.$$eval('.p-origin .ups > li', (e) => e.map((x) => ({ is: `${x.querySelector('time').dateTime} ${x.querySelector('.v').textContent} ${x.querySelector('.ringd b').textContent}`, dots: x.querySelectorAll('.ringd i').length, day: x.querySelector('time').textContent })));
    R.ok(UPGRADES.length === 11 && rows.map((x) => x.is).join('|') === TABLE, `the ${rows.length} upgrades have the days, the names and the rings of Monero's own table`, rows.map((x) => x.is).join('|'));
    R.ok(rows.every((x) => x.is.endsWith(` ${x.dots}`)), 'and each ring has as many dots as it says', rows.map((x) => x.dots).join());
    R.ok(rows[0].day === '22 Mar 2016' && rows.at(-1).day === '13 Aug 2022', `the days are written out (${rows[0].day} to ${rows.at(-1).day})`);
    const six = await page.$$eval('.p-origin .days > li', (e) => e.map((x) => `${x.querySelector('time').dateTime} ${x.querySelector('time').textContent}`));
    R.ok(same(six, [18, 19, 20, 21, 22, 23].map((d) => `2014-04-${d} ${d} April`)), `the six days are those from the first block to the new name (${six.length})`, six.join());

    /* ── §5 ── */
    R.group('§5 · the seven');
    const seven = await page.$$eval('.p-origin .seven > li', (e) => e.map((x) => [x.querySelector('b').textContent, x.querySelector('p').textContent]));
    R.ok(same(seven.map((s) => s[0]).sort(), ['NoodleDoodle', 'davidlatapie', 'eizh', 'fluffypony', 'othe', 'smooth', 'tacotime']), `they are ${seven.map((s) => s[0]).join(', ')}, and nobody else`);
    const own = seven.filter((s) => s[1] !== 'only a name on a screen').map((s) => s.join(' ')), note = await page.locator('.p-origin section:has(.seven) .sh p').first().textContent();
    R.ok(same(own, ['fluffypony Riccardo Spagni', 'davidlatapie David Latapie']) && note.startsWith('Two of them used their own name.'), `two of them used their own name (${own.join(', ')})`, note);
    await ctx.close();
  }

  /* ── §6 ── */
  R.group('§6 · the layout');
  {
    const { seen, had } = await breaks(PATH), want = 'The / unlikely / fork.', other = seen.map(([f, l], i) => [[390, 1440, 1760][i % 3], f, l]).filter(([, , l]) => l !== want);
    R.ok(had === 'loaded,loaded · error,loaded · loaded,error · error,error' && !other.length, `at the three widths the headline breaks in the same places with both of its fonts, with either one and with none (${want})`, `${had} · ${JSON.stringify(other.slice(0, 3))}`);
  }
  for (const width of [390, 1440, 1760]) {
    const { ctx, page } = await open({ width, height: width === 1760 ? 990 : undefined, sharp: 2 });
    if (width === 390) {
      const free = await page.evaluate(() => [...document.querySelectorAll('.p-origin .seg button')].filter((b) => { const r = b.getBoundingClientRect(); return [r.top + 1, (r.top + r.bottom) / 2, r.bottom - 1].every((y) => document.elementFromPoint((r.left + r.right) / 2, y)?.closest('button') === b); }).length);
      R.ok(free === 2, `on a phone of 390 by 844 px both buttons stand on the first screen, above the bar at its foot (${free} of 2)`);
    }
    const look = () => page.evaluate(() => {
      const main = document.querySelector('main.main') ?? document.documentElement, box = (e) => e.getBoundingClientRect(), wide = innerWidth;
      const over = [...document.querySelectorAll('.p-origin .pin, .p-origin h1, .p-origin .lede, .p-origin .dock > *')], hit = [];
      over.forEach((a, i) => over.slice(i + 1).forEach((b) => { const p = box(a), q = box(b); if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) hit.push(`${a.className || a.tagName} on ${b.className || b.tagName}`); }));
      const out = [...document.querySelectorAll('.p-origin *')].filter((e) => !e.closest('.live, .leads, .sr-only') && e.checkVisibility() && (box(e).right > wide + 0.5 || box(e).left < -0.5)).map((e) => e.className || e.tagName);
      // a canvas lies on its box, on all four sides and however sharp the screen
      for (const c of document.querySelectorAll('.p-origin canvas')) if (!c.closest('.live')) {
        const p = box(c), q = box(c.parentElement), off = ['left', 'top', 'right', 'bottom'].filter((s) => Math.abs(p[s] - q[s]) > 1);
        if (off.length) out.push(`the drawing in ${c.parentElement.className || c.parentElement.parentElement.className} is ${off.map((s) => `${(p[s] - q[s]).toFixed()} px off at the ${s}`).join(', ')}`);
      }
      return { hit, out, high: main.scrollHeight };
    });
    // the drawings are made when they are seen, and none of them may make its box higher
    await page.evaluate(async () => { for (const e of document.querySelectorAll('.p-origin section, .p-origin .days > li')) { e.scrollIntoView(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); } });
    await page.waitForFunction(painted, ['.p-origin .day', 6], { polling: 100, timeout: 8_000 }).catch(() => {});
    const drawn = await page.evaluate(painted, ['.p-origin .day']), a = await look();
    await page.evaluate(() => new Promise((r) => { let n = 30; const f = () => (n-- ? requestAnimationFrame(f) : r()); f(); }));
    // a click of the page's own: a page that grows would never hold still for one of the browser's
    await seg(page, 0).evaluate((b) => b.click());
    const b = await look();
    R.ok(!a.hit.length && !b.hit.length, `${width} px: in both states no pin lies on another, on the title or on the buttons`, [...a.hit, ...b.hit].join(' · '));
    R.ok(!a.out.length && !b.out.length, `${width} px: nothing goes past the edge of the window, and no drawing past its box on a sharp screen`, [...new Set([...a.out, ...b.out])].slice(0, 5).join(' · '));
    R.ok(drawn === 6 && a.high === b.high, `${width} px: the 6 days are drawn, and 30 pictures later the page is as high as before (${a.high} px)`, `${drawn} drawn, ${b.high} px`);
    if (width === 390) { const { all, lost } = await walk(page); R.ok(all > 15 && !lost.length, `on a phone the Tab key reaches all ${all} controls of the page, and none of them hides behind the bar at the foot`, lost.join(' · ')); }
    await leave(page);
    R.ok(!page.errors.length, `${width} px: nothing was thrown, also not when the reader went on to another page`, [...new Set(page.errors)].join(' · '));
    await ctx.close();
  }
} catch (e) {
  R.ok(false, `the gate ran to its end`, e.stack?.split('\n').slice(0, 3).join(' · '));
} finally {
  await browser.close();
}
process.exit(R.finish());
