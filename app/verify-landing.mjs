#!/usr/bin/env node
/**
 * verify-landing.mjs — Home as a reader finds it once the boot is over: that it fits, that its live tail shows what the feeds bring, what
 * stands there when they are silent, what its doors say, that every name of the river stands where the mockup has it and leads to its stop,
 * that the water moves, that the card of the code says what its feed says, and that the orb lies in its place.
 *
 * What can be known of it without opening it is the subject of verify-home.mjs, the boot's that of verify-coldboot.mjs.
 *
 *   node verify-landing.mjs                 all of it
 *   node verify-landing.mjs tail,silent     only these parts
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BASE, CPU_THROTTLE, launchChromium, makeReporter } from './verify-lib.mjs';
import { answered, APP, AT, FACTS, inParts, open, part, WIDTHS, world } from './verify-home-page.mjs';
import { IA, PAGES } from './src/nav/ia.ts';
import { SIMULATORS } from './src/nav/simulators.ts';
import { NAMES } from './src/landing/river.ts';
import { EVENTS } from './src/v7/timeline/facts.ts';

const R = makeReporter('verify-landing');
const { browser } = await launchChromium();
const DASH = '—', SNAP_AT = new Date(AT * 1000).toISOString();
const clock = (seconds) => `${new Date(seconds * 1000).toISOString().slice(11, 19)} UTC`;

/** Without WebGL 2 the words are the same, and nothing has to be drawn for them. */
const plain = { fn: () => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return kind === 'webgl2' ? null : get.call(this, kind, ...rest); }; } };
const home = (w, over = {}) => open(browser, w, { init: plain, ...over });
const text = (page, selector) => page.locator(selector).first().innerText();
const figures = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-hm]')].map((el) => [el.dataset.hm, el.textContent.trim()])));
const says = (page, selector, wanted) => page.waitForFunction(([selector, wanted]) => document.querySelector(selector)?.textContent.trim() === wanted, [selector, wanted], { timeout: 15_000 }).then(() => true, () => false);

/**
 * Every line of words on the page with the box that it takes, as far as nothing cuts it off: those that something cuts off, those that
 * stand on one another, and those that leave the window at the side.
 */
const lines = (page, within) => page.evaluate((within) => {
  const all = [];
  const walk = document.createTreeWalker(document.querySelector(within), NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement;
    if (!n.nodeValue.trim() || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) if (r.width > 1 && r.height > 1) all.push({ el, name: `${el.closest('[class^="h-"]')?.className ?? el.tagName}: ${n.nodeValue.trim().slice(0, 30)}`, l: r.left, r: r.right, t: r.top, b: r.bottom });
  }
  const cut = [], out = [];
  const seen = all.filter((line) => {
    if (line.l < -0.5 || line.r > innerWidth + 0.5) out.push(line.name);
    for (let box = line.el; box && box !== document.body; box = box.parentElement) {
      const { overflowX, overflowY } = getComputedStyle(box);
      const page = box.matches('main');
      if (page || (overflowX === 'visible' && overflowY === 'visible')) continue;
      const c = box.getBoundingClientRect();
      // the box of a line reaches above its capitals and below its commas, and only the letters count
      const [top, bottom] = [line.t + 0.15 * (line.b - line.t), line.b - 0.1 * (line.b - line.t)];
      if (line.r > c.right + 1.5 || line.l < c.left - 1.5 || bottom > c.bottom + 0.5 || top < c.top - 0.5) {
        // the tail has more rows than room, the oldest above its edge, and a long name of a node ends in dots and is whole in its title
        if (!box.matches('.h-tail') && !(box.matches('.h-hosts li') && box.title)) cut.push(line.name);
        return false;
      }
    }
    return true;
  });
  const on = [];
  for (let i = 0; i < seen.length; i++)
    for (let j = i + 1; j < seen.length; j++) {
      const [a, b] = [seen[i], seen[j]];
      const [w, h] = [Math.min(a.r, b.r) - Math.max(a.l, b.l), Math.min(a.b, b.b) - Math.max(a.t, b.t)];
      if (w > 1 && h > 3) on.push(`${a.name} / ${b.name}`);
    }
  return { all: all.length, cut, out, on };
}, within);

/** The events that have a light on the river. */
const SINCE = EVENTS.filter((e) => (e.hangs ?? e.day) >= '2014-04-18');
/**
 * What stands on the river, counted from its upper left corner: the lights that have a name, with its box and its stem, and all other words. Then which of
 * the names meet another word, a stem that is not their own, or the edge.
 */
const onRiver = (page) => page.evaluate(() => {
  const river = document.querySelector('.h-river'), from = river.getBoundingClientRect();
  const seen = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const boxOf = (el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const all = [...range.getClientRects()].filter((r) => r.width > 1);
    return { l: Math.min(...all.map((r) => r.left)) - from.left, r: Math.max(...all.map((r) => r.right)) - from.left, t: Math.min(...all.map((r) => r.top)) - from.top, b: Math.max(...all.map((r) => r.bottom)) - from.top };
  };
  const lights = [...river.querySelectorAll('li')], paths = [...river.querySelectorAll('.h-stems g')].find(seen);
  const names = lights.filter((li) => seen(li.querySelector('.h-word'))).map((li) => {
    const word = li.querySelector('.h-word'), at = li.getBoundingClientRect(), x = at.left - from.left, y = at.top - from.top, own = getComputedStyle(li, '::before');
    const upright = own.borderLeftStyle === 'none', stem = !upright && li.dataset.light ? [[x, y + parseFloat(own.top)], [x, y + parseFloat(own.top) + parseFloat(own.height)]] : null;
    return { words: word.querySelector('b').textContent, small: word.querySelector('b + span').innerText, to: li.querySelector('a').getAttribute('href'), x, y, stem, ...boxOf(word) };
  });
  const stems = names.filter((n) => n.stem).map((n) => ({ of: n.words, at: n.stem }));
  for (const path of paths ? paths.children : []) {
    const points = path.getAttribute('d').match(/-?[\d.]+/g).map(Number), left = path.ownerSVGElement.getBoundingClientRect().left - from.left;
    const at = [[points[0], points[1]], [points[2], points[3]], [points[4], points[3]]].map(([x, y]) => [left + x, y]);
    stems.push({ of: names.reduce((a, b) => (Math.abs((b.t + b.b) / 2 - at[2][1]) < Math.abs((a.t + a.b) / 2 - at[2][1]) ? b : a)).words, at });
  }
  const others = [...river.querySelectorAll('.h-side, .h-years span, .h-now em')].filter((el) => seen(el) && el.textContent.trim()).map((el) => ({ words: el.textContent, ...boxOf(el) }));
  const all = [...names, ...others], bad = [];
  for (const o of others) if (o.b - o.t > 24) bad.push(`${o.words} | more than one line`);
  for (const [i, a] of all.entries()) {
    if (a.l < 0 || a.r > from.width || a.t < 0 || a.b > from.height) bad.push(`${a.words} | the edge`);
    for (const b of all.slice(i + 1)) if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0) bad.push(`${a.words} | ${b.words}`);
    for (const { of, at } of stems) {
      for (let k = 1; k < at.length; k++) for (let q = 0; q <= 60; q++) {
        const [x, y] = [0, 1].map((d) => at[k - 1][d] + ((at[k][d] - at[k - 1][d]) * q) / 60);
        if (x > a.l && x < a.r && y > a.t && y < a.b) { bad.push(`${a.words} | the stem of ${of}`); k = at.length; break; }
      }
    }
  }
  return { names, stems: stems.length, others: others.length, lights: lights.length, bad, high: from.height, wide: from.width };
});
/** The same names on the mockup that Aqua approved, on the same day. */
const onMockup = async (width) => {
  const c = await browser.newContext({ viewport: { width, height: 900 } });
  await c.route('**/the-mockup', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: readFileSync(join(APP, '../docs/v7-mockups/home-timeline/home-timeline.html'), 'utf8') }));
  const page = await c.newPage();
  await page.clock.setFixedTime(AT * 1000);
  await page.goto(`${BASE}/the-mockup`);
  await page.waitForSelector('.river .name');
  const names = await page.evaluate(() => {
    const from = document.querySelector('.river').getBoundingClientRect();
    return [...document.querySelectorAll('.river .name')].map((el) => { const r = el.getBoundingClientRect(); return { words: el.querySelector('b').textContent, left: el.style.textAlign !== 'right', x: (el.style.textAlign === 'right' ? r.right : r.left) - from.left, y: r.top - from.top }; });
  });
  await c.close();
  return names;
};
/** A canvas as so many numbers. */
const pixels = (page) => page.evaluate(() => {
  const el = document.querySelector('.h-water'), { data } = el.getContext('2d').getImageData(0, 0, el.width, el.height), out = [];
  for (let i = 0; i < data.length; i += 4 * 7) out.push(Math.max(data[i], data[i + 1], data[i + 2]));
  return out;
});
const share = (list, of) => list.filter(of).length / list.length;
const nearRiver = async (page) => {
  await page.locator('.h-river').scrollIntoViewIfNeeded();
  await page.waitForSelector('.h-water[data-drawn]', { timeout: 45_000 });
};

await inParts(R, [
  part('fit', 'it fits on the screen, and is whole on a phone', async (ok) => {
    for (const [width, height] of WIDTHS) for (const feed of ['answers', 'is silent']) {
      const w = world(feed === 'answers' ? {} : { down: new Set(['all']) });
      const page = await home(w, { width, height });
      const at = `${width} by ${height}, the feed ${feed}`;
      if (feed === 'answers') await answered(page);
      else {
        // the header says so too
        await page.waitForSelector('[data-hm-silent]');
        await page.waitForSelector('.n-late');
      }
      if (width > 760) {
        const box = await page.evaluate(() => {
          const c = document.querySelector('.h-console').getBoundingClientRect(), main = document.querySelector('main'), bar = document.querySelector('.n-head').getBoundingClientRect();
          return { top: c.top, bottom: c.bottom, bar: bar.bottom, high: innerHeight, down: main.scrollTop, panes: [...document.querySelectorAll('.h-pane')].filter((p) => p.scrollHeight > p.clientHeight + 1 || p.getBoundingClientRect().bottom > c.bottom + 1).map((p) => p.className) };
        });
        ok(box.top >= box.bar && box.bottom <= box.high && box.bottom > box.high * 0.8 && box.down === 0 && box.panes.length === 0, `${at}: the console stands whole under the bar and above the lower edge`, JSON.stringify(box));
      }
      const words = await lines(page, width > 760 ? '.h-console' : '.hm');
      ok(words.all > (width > 760 ? 80 : 180) && words.cut.length + words.out.length + words.on.length === 0, `${at}: none of its ${words.all} lines of words is cut off, stands on another one or leaves the window`, JSON.stringify(words));
      const wide = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.querySelector('main').scrollWidth) - innerWidth);
      ok(wide <= 0, `${at}: nothing scrolls to the side`, `${wide} px`);
      await page.context().close();
    }
  }),

  part('edge', 'nothing is cut off below the header', async (ok) => {
    // Home has no row, so its page begins and is cut off right under the words, however far it has been scrolled
    const page = await home(world());
    await answered(page);
    for (const [width, height] of [[390, 844], [1280, 800], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      const edge = await page.evaluate(async () => {
        const main = document.querySelector('main.main'), line = document.querySelector('.n-top').getBoundingClientRect().bottom, box = main.scrollHeight > main.clientHeight + 5 && getComputedStyle(main).overflowY !== 'visible' ? main : document.scrollingElement;
        const rest = () => new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go))), all = [];
        box.scrollTop = 0;
        await rest();
        const from = main.getBoundingClientRect().top - line;
        for (const y of [0, 330, 900]) {
          box.scrollTop = y;
          await rest();
          all.push([box.scrollTop === y, ...[0.02, 0.3, 0.7, 0.98].map((x) => [1, 20, 43].every((d) => main.contains(document.elementFromPoint(innerWidth * x, line + d))))]);
        }
        return { from, seen: all.flat().every(Boolean), all };
      });
      ok(edge.from === 0 && edge.seen, `${width} by ${height}: the page begins right under the words of the header, and what scrolls is seen up to them`, JSON.stringify(edge));
    }
    await page.context().close();
  }),

  part('ring', 'the check of a ring goes round, and nothing below it moves', async (ok) => {
    const page = await home(world());
    await answered(page);
    /** What stands beside the ring while its members are gone through, or when they all are, and how high its panel is then at each width. */
    const at = async (found) => {
      await page.waitForFunction((found) => { const step = Number(document.querySelector('[data-hm-ring]').dataset.hmRing); return found ? step > 16 : step > 1 && step < 6; }, found, { timeout: 20_000 });
      const says = await page.locator('.h-ringread > span').innerText(), high = [];
      for (const width of [360, 375, 390, 1152, 1440, 1760]) {
        await page.setViewportSize({ width, height: 900 });
        high.push(await page.evaluate((found) => { const panel = document.querySelector('[data-hm-ring]'); return Number(panel.dataset.hmRing) >= 16 === found ? panel.getBoundingClientRect().height : 'too late'; }, found));
      }
      return { says, high };
    };
    const [going, done] = [await at(false), await at(true)];
    ok(going.says === 'members checked' && done.says === 'one signed · which, hidden' && going.high.every((h, i) => h > 150 && h === done.high[i]),
      'what stands beside it changes when all sixteen are checked, and its panel stays as high as it was, at 360 px as at 1,760', JSON.stringify([going, done]));
    await page.context().close();
  }),

  part('tail', 'a payment and a block stand in the tail within one reading', async (ok) => {
    const w = world();
    let machine = null;
    const page = await home(w, { every: { fast: 400, chain: 400 }, first: async (page) => {
      // the rows that stand there when the first figure comes. On a slow machine, because there what comes one step later is painted later
      await page.addInitScript(() => {
        new MutationObserver((_, self) => {
          if (!/\d/.test(document.querySelector('[data-hm="height"]')?.textContent ?? '')) return;
          window.__FIRST_ROWS__ = document.querySelectorAll('[data-hm-row]').length;
          self.disconnect();
        }).observe(document, { subtree: true, childList: true, characterData: true });
      });
      machine = await page.context().newCDPSession(page);
      await machine.send('Emulation.setCPUThrottlingRate', { rate: CPU_THROTTLE });
    } });
    await answered(page);
    await machine.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const rows = () => page.evaluate(() => [...document.querySelectorAll('[data-hm-row]')].map((el) => ({ kind: el.dataset.hmRow, key: el.dataset.key, text: el.innerText.replace(/\s+/g, ' ') })));
    const before = await rows();
    ok(before.length === w.blocks.slice(0, 22).length && before.every((r) => r.kind === 'block') && before.at(-1).key === w.blocks[0].hash, `at first the last ${before.length} blocks stand there, and no payment is said to have come`);
    const first = await page.evaluate(() => window.__FIRST_ROWS__);
    ok(first === before.length, `and they stand there in the same picture as the first figure (${first})`);

    /** From here on each of these addresses answers once more, and then no more until it is let go. What it is to say has to be set before. */
    const once = async (...addresses) => {
      const kept = [], said = new Set();
      const url = (u) => addresses.includes(u.pathname);
      const hold = async (route) => {
        const { pathname } = new URL(route.request().url());
        if (said.has(pathname)) return void kept.push(route);
        said.add(pathname);
        await route.fallback();
      };
      await page.context().route(url, hold);
      return async () => { await page.context().unroute(url, hold); await Promise.all(kept.map((route) => route.abort().catch(() => {}))); };
    };
    const has = (key) => page.waitForFunction((key) => !!document.querySelector(`[data-key="${key}"]`), key, { timeout: 10_000 }).then(() => true, () => false);
    const id = 'c0ffee'.padEnd(64, '7'), hash = 'b10c'.padEnd(64, '3');

    w.payments = [{ txid: id, blob_size: 2210, weight: 2210, fee_rate: 80_000, fee: 176_800_000, first_seen_here: AT + 5 }, ...w.payments];
    let go = await once('/api/xmr/mempool');
    ok(await has(id), 'a payment that the feed brings is there after one reading of the pool');
    const paid = (await rows()).filter((r) => r.key === id);
    ok(paid.length === 1 && paid[0].kind === 'payment' && paid[0].text.includes(clock(AT + 5)) && paid[0].text.includes('2.2 kB'), 'with the time at which it was first seen, and its size', JSON.stringify(paid));
    ok(await says(page, '[data-hm="pool"]', `${w.payments.length} tx`), `and the pool counts it (${w.payments.length} tx)`);
    await go();

    const tip = w.blocks[0];
    w.blocks = [{ ...tip, height: tip.height + 1, hash, timestamp: AT + 9, tx_count: 61 }, ...w.blocks];
    w.payments = w.payments.slice(0, 40);
    go = await once('/api/xmr/tip', '/api/xmr/blocks');
    ok(await has(hash), 'a block that the feed brings is there after one reading of the chain');
    const mined = (await rows()).filter((r) => r.key === hash);
    const height = (tip.height + 1).toLocaleString('en-US');
    ok(mined.length === 1 && mined[0].kind === 'block' && mined[0].text.includes(clock(AT + 9)) && mined[0].text.includes(height) && mined[0].text.includes('61 tx'), 'with the time by its own clock, its height and its payments', JSON.stringify(mined));
    ok(await says(page, '[data-hm="height"]', height), `and the height goes up with it (${height})`);
    await go();

    const asked = w.asked.length;
    while (w.asked.slice(asked).filter((a) => a === '/api/xmr/mempool').length < 4 || !w.asked.slice(asked).includes('/api/xmr/tip')) await new Promise((later) => setTimeout(later, 50));
    const after = await rows();
    ok([id, hash].every((key) => after.filter((r) => r.key === key).length === 1) && after.length === before.length + 2 && new Set(after.map((r) => r.key)).size === after.length, 'four readings later each of them stands there once, and nothing else has come', `${before.length} rows before, ${after.length} after`);
    const seen = await page.evaluate((keys) => keys.map((key) => { const el = document.querySelector(`[data-key="${key}"]`), r = el.getBoundingClientRect(), t = el.closest('[data-hm-tail]').getBoundingClientRect(); return r.top >= t.top && r.bottom <= t.bottom; }), [id, hash]);
    ok(seen.every(Boolean), 'and both are on the screen');
    ok(page.problems.length === 0, 'without an error', page.problems.join(' · '));
    await page.context().close();
  }),

  part('silent', 'without an answer every figure is an em-dash, and the page says so', async (ok) => {
    const w = world({ down: new Set(['all']) });
    const page = await home(w, { every: { fast: 400, chain: 400 } });
    await page.waitForFunction(() => /returned nothing|NO NODE/.test(document.querySelector('[data-hm-silent]')?.textContent ?? ''), null, { timeout: 15_000 });
    const none = await figures(page);
    const live = ['height', 'pool', 'fee', 'hashrate'];
    ok(live.every((k) => none[k]?.startsWith(DASH)), 'height, pool, fee and hashrate are em-dashes', JSON.stringify(none));
    // What is left with a digit in it is no figure of a feed: the model of a ring, what a plain payment weighs, what a grain stands for,
    // and what the doors to the Updates page and to the Tree say, which comes with the build.
    const digits = await page.evaluate(() => {
      const mine = '[data-hm-ring], [data-hm-door="updates"], [data-hm-door="tree"], .h-fine';
      const out = [];
      for (const area of document.querySelectorAll('.h-console, #live, #doors')) {
        const walk = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) if (/\d/.test(n.nodeValue) && !n.parentElement.closest(mine)) out.push(n.parentElement.closest('p, dd, dt, li, td, th, .h-lab, h2')?.textContent.replace(/\s+/g, ' ').trim());
        for (const el of area.querySelectorAll('[title], [aria-label]')) for (const a of ['title', 'aria-label']) if (/\d/.test(el.getAttribute(a) ?? '') && !el.closest(mine)) out.push(`${a}: ${el.getAttribute(a)}`);
      }
      return [...new Set(out)].sort();
    });
    const constants = ['1 grain · 100 bytes', 'Each light is one reachable node', 'Transfer: 1 in, 2 out, about 1,540 bytes.', 'last 6 blocks'];
    const made = digits.filter((d) => !constants.some((c) => d === c || (c.startsWith('Each') && d.includes(c) && !/\d/.test(d.split(c)[0]))));
    ok(made.length === 0 && digits.length >= 3, `and nowhere in the console, the strip and the door to the pool stands another figure (${digits.length} texts with a digit in them, none from a feed)`, made.join(' · '));
    const shapes = await page.evaluate(() => document.querySelectorAll('.h-bars i, .h-tierbar i, [data-hm-row], .h-hosts li').length);
    ok(shapes === 0, 'no bar, no row and no name of a node stands for one either', `${shapes}`);
    const said = await page.locator('[data-hm-silent]').evaluate((el) => { const r = el.getBoundingClientRect(); return { text: el.textContent, seen: r.top > 0 && r.bottom < innerHeight && el.checkVisibility() }; });
    ok(said.seen && /NO NODE RESPONSE/.test(said.text) && /\/api\/xmr/.test(said.text), `the page says that the feed is silent, on the first screen (“${said.text}”)`, JSON.stringify(said));

    w.down.clear();
    await answered(page);
    ok((await page.waitForSelector('[data-hm-silent]', { state: 'detached', timeout: 15_000 }).then(() => true, () => false)) && live.every((k) => k in none), 'when it answers, the figures come and that line goes');
    const full = await figures(page);
    w.down.add('all');
    const stale = await page.waitForFunction(() => /STALE/.test(document.querySelector('[data-hm-silent]')?.textContent ?? ''), null, { timeout: 20_000 }).then(() => true, () => false);
    const kept = await figures(page);
    ok(stale && live.every((k) => /\d/.test(full[k]) && kept[k] === full[k]), 'when it falls silent again, the last ones stand, and the page says that they are old', JSON.stringify([full, kept]));
    await page.context().close();

    // One feed alone. The header says nothing of that, so each place that still shows a figure of it has to say so itself.
    const some = world();
    const one = await home(some, { every: { fast: 400, chain: 400 } });
    await answered(one);
    const PLACES = { 'the console': '.h-mid h2', 'the strip': '#live', 'the door to the pool': '#door-mempool' };
    const all = Object.keys(PLACES).join(', '), two = all.replace(/, [^,]*$/, '');
    const old = (page) => page.evaluate((places) => Object.keys(places).filter((name) => /stale/i.test(document.querySelector(places[name]).textContent)).join(', '), PLACES);
    const becomes = (wanted) => one.waitForFunction(([places, wanted]) => Object.keys(places).filter((name) => /stale/i.test(document.querySelector(places[name]).textContent)).join(', ') === wanted, [PLACES, wanted], { timeout: 12_000 }).catch(() => {});
    ok((await old(one)) === '', 'while all of them answer, no place says that a figure is old', await old(one));
    // the chain is read again only when a block has come
    const mines = setInterval(() => { const [tip] = some.blocks; some.blocks = [{ ...tip, height: tip.height + 1, hash: `${tip.height}`.padEnd(64, 'e'), timestamp: tip.timestamp + 60 }, ...some.blocks]; }, 300);
    for (const [feed, where] of [['/api/xmr/mempool', all], ['/api/xmr/blocks', all], ['/api/xmr/network', all], ['/api/xmr/fees', two]]) {
      some.down.add(feed);
      await becomes(where);
      const said = await old(one);
      ok(said === where && !/^\D*$/.test((await figures(one)).pool), `${feed} alone falls silent: ${where} say that a figure there is old`, `it is said by: ${said || 'none'}`);
      some.down.clear();
      await becomes('');
    }
    clearInterval(mines);
    ok((await old(one)) === '', 'and when they answer again, none does any more', await old(one));
    await one.context().close();
  }),

  part('doors', 'the doors say what the facts and the navigation say', async (ok) => {
    const count = (facts, state) => facts.decisions.filter((d) => d.state === state).length;
    const still = await open(browser, world(), { context: { javaScriptEnabled: false }, clock: false });
    const inFile = Object.fromEntries(await Promise.all(['choices', 'done', 'lean', 'open', 'fork'].map(async (k) => [k, (await still.locator(`[data-hm="${k}"]`).textContent()).trim()])));
    await still.context().close();
    ok(inFile.done === String(count(FACTS, 'done')) && inFile.lean === String(count(FACTS, 'lean')) && inFile.open === String(count(FACTS, 'open')) && inFile.choices === String(FACTS.decisions.length) && inFile.fork === FACTS.fork.label,
      `the page's file counts ${inFile.done} decided, ${inFile.lean} leaning and ${inFile.open} open of ${inFile.choices}, and says “${inFile.fork}”: the facts in the repo`, JSON.stringify(inFile));

    const w = world();
    w.facts = { ...FACTS, checkedAt: new Date(Date.parse(FACTS.checkedAt) + 864e5).toISOString(), fork: { ...FACTS.fork, set: true, date: '2027-06-12', label: '12 Jun 2027' }, decisions: [...FACTS.decisions.map((d) => (d.state === 'lean' ? { ...d, state: 'done' } : d)), { ...FACTS.decisions[0], id: 'one more', state: 'open' }] };
    const page = await home(w);
    await answered(page);
    const three = () => w.asked.filter((a) => ['upgrade', 'codebase', 'x'].includes(a));
    // the site's own foot reads the facts on every page, so only the two that nothing but this page reads are looked at
    ok(!three().some((a) => a !== 'upgrade'), 'on the first screen the feeds of the lower part are not asked', three().join(', '));
    await page.locator('#doors').scrollIntoViewIfNeeded();
    ok(await says(page, '[data-hm="done"]', String(count(w.facts, 'done'))), `another file of facts changes the counts (${count(w.facts, 'done')} decided)`);
    const now = await figures(page);
    ok(now.lean === '0' && now.open === String(count(w.facts, 'open')) && now.choices === String(w.facts.decisions.length), 'all of them', JSON.stringify(now));
    await page.locator('#learn').scrollIntoViewIfNeeded();
    const next = await says(page, '#learn .h-ahead b + span', 'Next · 12 Jun 2027');
    ok(now.fork === '12 Jun 2027' && next && !/no date set/i.test(await text(page, '.hm')), 'and a date that is set stands in place of “no date set”, in the door and on the river', `${now.fork} · ${await text(page, '#learn .h-ahead')}`);
    await page.waitForSelector('#newest');
    ok(['upgrade', 'codebase', 'x'].every((a) => three().filter((b) => b === a).length >= 1) && three().filter((a) => a === 'codebase').length === 1 && three().filter((a) => a === 'x').length === 1, 'the feeds are asked once, when the doors come near', three().join(', '));

    /** The navigation's own places, by address. */
    const places = new Map([...IA.map((s) => [s.path, s.label]), ...PAGES.map((i) => [i.p, i.l])]);
    const links = await page.evaluate(() => [...document.querySelectorAll('.hm a[href^="/"]')].map((a) => ({ to: a.getAttribute('href'), text: a.innerText.replace(/\s+/g, ' ') })));
    const lost = links.filter((l) => !places.has(l.to.replace(/\?e=.*$/, '')));
    ok(links.length >= 15 && lost.length === 0, `each of the ${links.length} links within the site leads to a place of the navigation`, lost.map((l) => l.to).join(', '));
    const within = await page.evaluate(() => [...document.querySelectorAll('.hm a[href^="#"]')].map((a) => [a.getAttribute('href'), !!document.querySelector('.hm').querySelector(a.getAttribute('href'))]));
    ok(within.length > 1 && within.every(([, there]) => there), `each of the ${within.length} links within the page leads to something on it (${within.map(([to]) => to).join(', ')})`);
    const section = (key) => IA.find((s) => s.key === key);
    const leaf = (id) => PAGES.filter((i) => i.id === id).map((i) => [i.l, i.p])[0];
    const doors = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-hm-door]')].map((a) => [a.dataset.hmDoor, [a.querySelector('h3').textContent, a.getAttribute('href')]])));
    ok(JSON.stringify(doors) === JSON.stringify({ mempool: leaf('mempool'), updates: [section('updates').label, section('updates').path], tree: leaf('tree') }),
      `the doors have the names and addresses that the navigation gives them, and the Tree's leads to ${doors.tree?.[1]}`, JSON.stringify(doors));
    const quick = await page.evaluate(() => [...document.querySelectorAll('.h-quick a')].map((a) => [a.querySelector('b').textContent, a.getAttribute('href')]));
    ok(JSON.stringify(quick) === JSON.stringify([leaf('node'), leaf('mine')]), `so have Node and Mine (${quick.map((q) => q[0]).join(', ')})`, JSON.stringify(quick));
    const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
    const chapters = section('learn').cols[0].items.length, models = SIMULATORS.length;
    const learn = await page.evaluate(() => document.querySelector('.h-cards').textContent);
    ok(learn.includes(`Monero, in ${words[chapters]} chapters`) && learn.includes(`${models} simulators`), `the chapters and the simulators are counted there: ${words[chapters]} and ${models}`, learn.slice(0, 400));
    ok(page.problems.length === 0, 'without an error', page.problems.join(' · '));
    await page.context().close();
  }),

  part('river', 'every name of the river stands where the mockup has it, and leads to its stop', async (ok) => {
    const COUNT = { 320: 12, 390: 12, 768: 12, 1200: 18, 1280: 18, 1440: 21, 1920: 21 };
    const page = await home(world());
    await answered(page);
    for (const width of Object.keys(COUNT).map(Number)) {
      await page.setViewportSize({ width, height: 900 });
      const { names, stems, others, bad } = await onRiver(page), told = names.filter((n) => !/e=(next|jamtis)$/.test(n.to));
      ok(told.length === COUNT[width] && names.length === told.length + 2 && stems === told.length && others >= (width < 1200 ? 1 : 13) && bad.length === 0,
        `at ${width} px it has ${COUNT[width]} names and the two of what comes next, and none meets another word, a stem or the edge`, `${told.length} names, ${stems} stems, ${others} other words · ${bad.slice(0, 6).join(' · ')}`);
      if (![390, 1280, 1440].includes(width)) continue;
      const wanted = await onMockup(width), off = wanted.filter((m) => { const n = names.find((n) => n.words === m.words); return !n || Math.abs((m.left ? n.l : n.r) - m.x) > 2 || Math.abs(n.t - m.y) > 4; });
      ok(wanted.length === names.length && off.length === 0, `and each stands where the mockup has it`, `${wanted.length} there · ${off.slice(0, 4).map((m) => `${m.words} at ${Math.round(m.x)}, ${Math.round(m.y)} there and ${JSON.stringify(names.find((n) => n.words === m.words))}`).join(' · ')}`);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    const found = await page.evaluate(() => [...document.querySelectorAll('.h-river li[data-light]')].map((li) => [li.querySelector('a').getAttribute('href'), getComputedStyle(li).color]));
    const HUES = { bitcoin: 'rgb(255, 154, 74)', monero: 'rgb(220, 203, 255)', rules: 'rgb(255, 107, 127)', both: 'rgb(127, 232, 208)' };
    ok(JSON.stringify(found.toSorted()) === JSON.stringify(SINCE.map((e) => [`/learn/timeline?e=${e.day}`, HUES[e.kind]]).toSorted()), `each of the ${SINCE.length} events since the first block has a light of its hue, which leads to its day on the Timeline page`, JSON.stringify(found).slice(0, 400));
    const quiet = SINCE.findLast((e) => !(e.day in NAMES)), asked = [];
    page.on('request', (r) => /river-told/.test(r.url()) && asked.push(r.url()));
    const early = await page.evaluate((told) => document.documentElement.outerHTML.includes(told), quiet.text);
    await page.locator('.h-river').scrollIntoViewIfNeeded();
    await page.locator(`.h-river li:has(a[href$="${quiet.day}"]) i`).hover();
    const says = await page.locator('.h-told').innerText({ timeout: 15_000 }).catch(() => 'nothing');
    ok(!early && asked.length === 1 && says.includes(quiet.title) && says.includes(quiet.text) && says.includes(quiet.day.slice(0, 4)), `a light without a name tells its day, its title and its sentence when somebody points at it, and only then are they loaded (“${quiet.title}”)`, `${early} · ${asked.length} · ${says}`);
    await page.keyboard.press('Escape');
    ok((await page.locator('.h-told').count()) === 0, 'and Escape closes it');
    await page.mouse.move(2, 2); // a card that opens under the pointer would be told of it
    const cut = [];
    for (const width of [390, 768, 1200, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      cut.push(...await page.evaluate(async (width) => {
        const out = [], river = document.querySelector('.h-river').getBoundingClientRect(), lights = [...document.querySelectorAll('[data-light] > a')];
        for (const a of lights) {
          a.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
          const own = () => document.querySelector('.h-told')?.style.getPropertyValue('--x') === a.parentElement.style.getPropertyValue('--x') && document.querySelector('.h-told').style.getPropertyValue('--s') === a.parentElement.style.getPropertyValue('--s');
          for (let i = 0; i < 120 && !own(); i++) await new Promise(requestAnimationFrame);
          const card = own() && document.querySelector('.h-told p')?.getBoundingClientRect(), name = `${width} px: ${a.textContent}`;
          if (!card) out.push(`${name} has none`);
          else if (card.top < river.top || card.bottom > river.bottom || card.left < river.left || card.right > river.right) out.push(`${name}, ${Math.round(card.top - river.top)} to ${Math.round(card.bottom - river.top)} of ${Math.round(river.height)}`);
        }
        return lights.length > 20 ? out : ['no lights'];
      }, width));
    }
    ok(cut.length === 0, 'at 390, 768, 1200 and 1440 px the card of every light lies whole in the river', cut.join(' · '));
    ok(page.problems.length === 0, 'without an error', page.problems.join(' · '));
    await page.context().close();
  }),

  part('takeover', 'whoever walks through the names by the keyboard stays where they are when the script of the river comes', async (ok) => {
    for (const width of [1280, 390]) {
      let go; const held = new Promise((r) => { go = r; }), page = await home(world(), { width });
      await page.route('**/assets/RiverStrip-*.js', (r) => held.then(() => r.continue()));
      const at = () => page.evaluate(() => [document.activeElement.getAttribute('href'), Object.keys(document.querySelector('.h-river li')).some((k) => k.startsWith('__reactFiber'))].join());
      await page.locator('.h-river a[href$="2014-09-04"]').focus();
      const before = await at();
      go();
      await page.waitForFunction(() => Object.keys(document.querySelector('.h-river li') ?? {}).some((k) => k.startsWith('__reactFiber')), null, { timeout: 15_000 }).catch(() => {});
      const after = await at();
      await page.keyboard.press('Shift+Tab');
      const next = await at();
      ok(before === '/learn/timeline?e=2014-09-04,false' && after === '/learn/timeline?e=2014-09-04,true' && next === `/learn/timeline?e=${SINCE[SINCE.findIndex((e) => e.day === '2014-09-04') - 1].day},true`, `at ${width} px the focus is on the same name before and after, and goes on from there`, [before, after, next].join(' · '));
      ok(page.problems.length === 0, 'without an error', page.problems.join(' · '));
      await page.context().close();
    }
  }),

  part('next', 'what comes next follows the facts', async (ok) => {
    const later = new Date(Date.parse(FACTS.checkedAt) + 864e5).toISOString(), stops = EVENTS.length + 2;
    const jamtis = (when, tone) => FACTS.protocols.map((p) => (p.id === 'jamtis' ? { ...p, when, tone } : p));
    const read = (page) => page.evaluate(() => ({ ahead: [...document.querySelectorAll('.h-ahead')].map((li) => `${li.querySelector('b').textContent}: ${li.querySelector('b + span').textContent}`), ring: [...document.querySelectorAll('.h-after')].map((li) => `${getComputedStyle(li.querySelector('i')).borderTopStyle} ${getComputedStyle(li, '::after').borderLeftStyle}`).join(), all: document.querySelector('.h-foot').innerText + document.querySelector('.h-cards').innerText }));
    for (const [name, facts, ahead, ring, count] of [
      ['as the repo has them', {}, ['FCMP++: Next · No date set', 'Jamtis: leaning that way'], 'dashed dashed', stops + 1],
      ['Jamtis is on its way', { protocols: jamtis('no date set · in the next fork', 'done') }, ['FCMP++: Next · No date set', 'Jamtis: on its way'], 'solid solid', stops + 1],
      ['Jamtis is off the fork', { protocols: jamtis('no date set', 'open') }, ['FCMP++: Next · No date set'], '', stops],
      ['the fork has a date', { fork: { ...FACTS.fork, set: true, date: '2027-06-12', label: '12 Jun 2027' } }, ['FCMP++: Next · 12 Jun 2027', 'Jamtis: leaning that way'], 'dashed dashed', stops + 1],
    ]) {
      const page = await home(world({ facts: { ...FACTS, ...facts, ...(name.startsWith('as') ? {} : { checkedAt: later }) } }));
      await page.locator('#learn').scrollIntoViewIfNeeded();
      await page.waitForFunction((all) => [...document.querySelectorAll('.h-ahead')].map((li) => `${li.querySelector('b').textContent}: ${li.querySelector('b + span').textContent}`).join() === all, ahead.join(), { timeout: 15_000 }).catch(() => {});
      const now = await read(page), { bad } = await onRiver(page);
      ok(JSON.stringify(now.ahead) === JSON.stringify(ahead) && now.ring === ring && now.all.includes(`Walk the whole river: ${count} stops`) && now.all.includes(`${count} stops on one river`) && bad.length === 0,
        `${name}: ${ahead.join(', ')}, and ${count} stops`, JSON.stringify([now, bad]));
      await page.context().close();
    }
  }),

  part('water', 'the water moves while somebody sees it, and is one still picture where nothing may move', async (ok) => {
    /** Which canvases have a WebGL context. */
    const count = { fn: () => { const has = new Set(); window.__WEBGL__ = has; const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { const c = get.call(this, kind, ...rest); if (c && /webgl/.test(kind)) has.add(this); return c; }; } };
    const page = await home(world(), { init: count });
    const drawn = () => page.evaluate(() => window.__XMR_STAGE__?.doors.river ?? 0);
    const before = await drawn();
    await nearRiver(page);
    const [one, from, at] = [await pixels(page), await drawn(), await page.evaluate(() => performance.now())];
    await page.waitForFunction(([from, at]) => window.__XMR_STAGE__.doors.river > from + 1 && performance.now() > at + 1000, [from, at], { timeout: 30_000 });
    const two = await pixels(page), other = share(two, (v, i) => Math.abs(v - one[i]) > 12);
    ok(before === 0 && share(one, (v) => v > 60) > 0.05 && other > 0.02, `two pictures a second apart are not the same (${(other * 100).toFixed(0)} % of it changed), and before the reader came near there was none`, `${before} · ${share(one, (v) => v > 60)}`);
    await page.evaluate(() => { document.querySelector('main').scrollTop = 0; });
    const rest = await page.evaluate(async () => {
      const s = window.__XMR_STAGE__, next = async (n) => { const from = s.frames; while (s.frames < from + n) await new Promise((r) => requestAnimationFrame(r)); };
      await next(3);
      const from = s.doors.river;
      await next(6);
      return s.doors.river - from;
    });
    ok(rest === 0, 'out of view it rests', `${rest} more`);
    ok((await page.evaluate(() => window.__WEBGL__.size)) === 1, 'the whole page has one WebGL context');
    ok(page.problems.length === 0, 'without an error', page.problems.join(' · '));
    await page.context().close();

    for (const [name, over] of [['with reduced motion', { init: null, context: { reducedMotion: 'reduce' } }], ['without WebGL 2', {}], ['without WebGL 2, on a phone', { width: 390, height: 844 }]]) {
      const page = await home(world(), over);
      await nearRiver(page);
      const fades = await page.evaluate(() => getComputedStyle(document.querySelector('.h-water')).transitionDuration);
      // it may be drawn once more when its place is measured, and then stays
      const same = await page.evaluate(async () => {
        const el = document.querySelector('.h-water'), read = () => el.toDataURL(), pause = () => new Promise((r) => requestIdleCallback(() => setTimeout(r, 300)));
        for (let last = '', k = 0; k < 20; k++) { const now = read(); if (now === last) return true; last = now; await pause(); }
        return false;
      });
      const first = await pixels(page), at = await page.evaluate(() => performance.now());
      await page.waitForFunction((at) => performance.now() > at + 1000, at);
      const second = await pixels(page);
      ok(same && (!over.context || fades === '0s') && share(first, (v) => v > 60) > 0.03 && first.every((v, i) => v === second[i]), `${name} it is there, and is the same a second later (${(share(first, (v) => v > 60) * 100).toFixed(0)} % of it is lit)`, `${same} · ${share(first, (v) => v > 60)} · fades in ${fades}`);
      await page.context().close();
    }
  }),

  part('bare', 'without a script the river stands there', async (ok) => {
    for (const [width, count] of [[390, 12], [1440, 21]]) {
      const page = await open(browser, world(), { width, context: { javaScriptEnabled: false }, clock: false });
      const { names, bad, lights } = await onRiver(page), paint = await page.evaluate(() => { const el = [...document.querySelectorAll('.h-band svg')].find((s) => s.checkVisibility()); const r = el.getBoundingClientRect(); return { bands: el.querySelectorAll('path').length, long: Math.max(r.width, r.height), foot: document.querySelector('.h-foot').innerText }; });
      ok(names.length === count + 2 && lights === SINCE.length + 2 && names.every((n) => /^\/learn\/timeline\?e=./.test(n.to) && /\w/.test(n.small)) && bad.length === 0 && paint.bands === 2 && paint.long > 700 && /^Press a light/.test(paint.foot),
        `at ${width} px its ${count} names, their dates and links, both ends and a band of light stand in their places`, JSON.stringify([names.length, lights, bad.slice(0, 4), paint]));
      await page.context().close();
    }
  }),

  part('code', 'the card of the code says what the feed says', async (ok) => {
    // ten releases of each network and twenty merges, all made up, some of them close together. Newest first, as the feed has them
    const DAY = 864e5, NOW = AT * 1000, iso = (t) => new Date(t).toISOString();
    const main = [9, 60, 71, 161, 218, 280, 339, 392, 433, 477].map((d, i) => ({ tag: `v0.18.${9 - i}.5`, name: i ? `Made-up Release ${9 - i}` : '', publishedAt: iso(NOW - d * DAY), url: `https://github.com/monero-project/monero/releases/tag/v0.18.${9 - i}.5`, prerelease: false }));
    const test = [51, 82, 203, 230, 231.4, 314, 341, 407, 421, 427].map((d, i) => ({ tag: `v0.19.0.0-${i < 5 ? 'beta' : 'alpha'}.${10 - i}.1`, name: `Made-up test ${10 - i}`, publishedAt: iso(NOW - d * DAY), url: `https://github.com/seraphis-migration/monero/releases/tag/t${10 - i}`, prerelease: true }));
    const merged = Array.from({ length: 20 }, (_, i) => ({ number: 9000 - i, title: `made-up change \`${i}\``, mergedAt: iso(NOW - (19 + i * 9.3) * DAY), url: `https://github.com/monero-project/monero/pull/${9000 - i}`, author: `author${i}` }));
    const milestone = { title: 'made up', openItems: 5, closedItems: 16, url: 'https://github.com/monero-project/monero/milestone/9' };
    const feed = (over = {}) => ({ source: 'codebase', status: 'live', polledAt: SNAP_AT, releases: { mainnet: main, stressnet: test }, merged, milestone, ...over });
    const near = async (w, width = 1440, before) => {
      const page = await home(w, { width, first: before });
      await answered(page);
      await page.locator('#doors').scrollIntoViewIfNeeded();
      await page.waitForSelector('#newest');
      return page;
    };
    const short = (tag) => tag.replace(/^v0\.19\.0\.0-(\w+)\./, '$1 ').replace(/^v/, ''), when = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).replace('Sept', 'Sep');
    for (const [width, posts] of [[1440], [1440, 3], [1024], [390], [320]]) {
      const w = world({ code: feed(), ...(posts ? { posts: [1, 2, 3].map((n) => ({ id: `${n}`, username: 'made_up', text: `A made-up post, the ${n}.`, created_at: '2026-12-15T09:30:00Z', url: `https://x.com/made_up/status/${n}` })), accounts: [{ username: 'made_up', name: 'Made Up' }] } : {}) });
      const page = await near(w, width);
      await page.waitForFunction(() => document.querySelectorAll('.h-line em').length > 5);
      const got = await page.evaluate(() => {
        const line = document.querySelector('.h-line'), l = line.getBoundingClientRect(), of = (e) => { const r = e.getBoundingClientRect(); return { words: e.textContent, test: e.matches('.is-test'), l: r.left - l.left, r: r.right - l.left, t: r.top - l.top, b: r.bottom - l.top }; };
        return { wide: l.width, names: [...line.querySelectorAll('em')].map(of), ticks: [...line.querySelectorAll('time')].map(of), tall: [...document.querySelectorAll('.h-col')].map((e) => Math.round(e.getBoundingClientRect().height)), top: [...document.querySelectorAll('.h-col')].map((e) => Math.round(e.getBoundingClientRect().top)),
          facts: [...document.querySelectorAll('.h-facts > a')].map((a) => [a.getAttribute('href'), a.innerText.replace(/\s+/g, ' ').trim()]), dots: [document.querySelectorAll('.h-items i').length, document.querySelectorAll('.h-items .is-open').length] };
      });
      // where a release stands, reckoned here: from its day, between the oldest of all and now
      const all = [...main, ...test].map((r) => Date.parse(r.publishedAt)), first = Math.min(...all, ...merged.map((m) => Date.parse(m.mergedAt))), from = first - (NOW - first) * 0.036, x = (t) => 20 + ((got.wide - 48) * (t - from)) / (NOW - from);
      const off = got.names.flatMap((n) => { const r = [...main, ...test].find((r) => short(r.tag) === n.words); if (!r) return [`${n.words}: no such release`]; const at = x(Date.parse(r.publishedAt)); return Math.min(Math.abs(n.l - at - 5), Math.abs(at - 5 - n.r)) < 1.5 && n.test === test.includes(r) && (n.test ? n.t > 132 : n.b < 132) ? [] : [`${n.words} at ${Math.round(n.l)}, its light at ${Math.round(at)}`]; });
      const row = [...got.names, ...got.ticks], meet = row.flatMap((a, i) => row.slice(i + 1).filter((b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t).map((b) => `${a.words} / ${b.words}`)), over = row.filter((n) => n.l < 0 || n.r > got.wide).map((n) => n.words);
      const least = { 1440: posts ? 11 : 15, 1024: 12, 390: 9, 320: 7 }[width];
      ok(got.names.length >= least && [main[0], test[0]].every((r) => got.names.some((n) => n.words === short(r.tag))) && !off.length && !meet.length && !over.length, `at ${width} px${posts ? ', with posts beside it' : ''} ${got.names.length} of 20 releases have their name, the newest of both networks among them; each stands at its day and on its side of the line, and none meets another, a month or the edge`, [...off, ...meet, ...over].slice(0, 4).join(' · '));
      // all of it in the window, or what scrolls would count as cut off
      await page.setViewportSize({ width, height: 2400 });
      await page.evaluate(() => document.querySelector('#newest').scrollIntoView({ block: 'end' }));
      const seen = await lines(page, '#newest');
      ok(!seen.cut.length && !seen.out.length && !seen.on.length && (width < 760 || got.top.some((t, i) => got.top.indexOf(t) !== i)) && got.top.every((t, i) => got.top.every((u, k) => t !== u || got.tall[i] === got.tall[k])), `at ${width} px${posts ? ', with posts beside it' : ''} no words are cut off or lie on others, and cards that stand beside each other are equally high (${got.tall.join(', ')})`, [...seen.cut, ...seen.out, ...seen.on].slice(0, 4).join(' · '));
      if (width === 1440 && !posts) {
        const [m, t, g] = [main[0], test[0], merged[0]];
        const want = [[m.url, `Newest release ${m.tag} ${when(m.publishedAt)} · 9 days ago`], [g.url, `Newest merge #${g.number} ${g.title} ${when(g.mergedAt)} · ${g.author}`], [t.url, `Test network ${short(t.tag)} ${t.name} ${when(t.publishedAt)} · v0.19.0.0, prerelease`], [milestone.url, 'Milestone · made up 16 of 21 closed 5 still open']];
        ok(JSON.stringify(got.facts).toLowerCase() === JSON.stringify(want).toLowerCase() && got.dots.join() === '21,5', 'the newest release, the newest merge, the newest of the test network and the milestone stand there with their days and links, and a light for each item of the milestone', `${JSON.stringify(got.facts)} ${got.dots}`);
        const says = () => page.evaluate(() => { const a = document.querySelector('.h-merge'); return `${a.getAttribute('href').split('/').at(-1)} ${a.textContent.trim()}`; }), is = (i) => `${merged[i].number} #${merged[i].number} ${merged[i].title} · ${merged[i].author} · ${when(merged[i].mergedAt).replace(/ \d+$/, '')}`, run = [await says()];
        await page.focus('.h-merge'); await page.keyboard.press('ArrowLeft'); run.push(await says()); for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight'); run.push(await says());
        const box = await page.locator('.h-line').boundingBox(), to = async (px) => { await page.mouse.move(box.x + px, box.y + 60); return says(); };
        run.push(await to(x(Date.parse(merged[7].mergedAt)) + 2), await to(30));
        ok(JSON.stringify(run) === JSON.stringify([is(1), is(2), is(0), is(7), is(7)]), 'the line under the picture begins with the merge before the newest. The arrow keys go to the one before and after it and no further than the last, and so does the pointer, but not where no merge is near', JSON.stringify(run));
      }
      await page.context().close();
    }
    const kinds = async (code, before) => { const page = await near(world({ code }), 1440, before), got = await page.evaluate(() => [document.querySelectorAll('[data-hm-news]').length, document.querySelectorAll('.h-line').length, document.querySelectorAll('.h-merge').length, document.querySelectorAll('.h-facts > *').length, document.querySelectorAll('.h-items').length].join()); await page.context().close(); return got; };
    const run = [await kinds(feed({ releases: { mainnet: main, stressnet: [] }, merged: [], milestone: { ...milestone, closedItems: 80 } })), await kinds(feed({ releases: {}, merged: null })), await kinds(feed({ releases: null, merged: [], milestone: null })), await kinds(feed(), (page) => page.route(/\/assets\/Code-/, (r) => r.abort())), await kinds(feed(), (page) => page.route(/\/assets\/Code-/, () => {}))];
    ok(run.join(' ') === '2,1,0,2,0 2,0,0,1,1 1,0,0,0,0 1,0,0,0,0 1,0,0,0,0', 'what the feed does not have is not there: without merges no line under the picture, without releases no picture, and with nothing at all, or if its script fails or hangs, no card. A milestone of more than 84 items has no lights', run.join(' '));
  }),

  part('posts', 'posts from X show only when there are any', async (ok) => {
    const near = async (w) => {
      const page = await home(w);
      await answered(page);
      await page.locator('#doors').scrollIntoViewIfNeeded();
      return page;
    };
    const about = (page) => page.evaluate(() => {
      const all = [];
      for (const el of document.querySelector('.hm').querySelectorAll('*')) {
        for (const n of el.childNodes) if (n.nodeType === 3 && /\b(X|Twitter|tweets?|posts?)\b/.test(n.nodeValue)) all.push(n.nodeValue.trim());
        for (const { name, value } of el.attributes) if (/(^|[/.])(x|twitter)\.com\b|\btweet/i.test(value) || (/^(title|aria-label|alt)$/.test(name) && /\b(X|Twitter)\b/.test(value))) all.push(`${name}=${value}`);
      }
      return all;
    });
    let page = await near(world());
    await page.waitForSelector('#newest');
    const columns = () => page.evaluate(() => [...document.querySelectorAll('[data-hm-news]')].map((el) => el.dataset.hmNews).join());
    const none = await about(page);
    ok((await columns()) === 'code,community' && none.length === 0, 'without them the code and the community stand there, and no word on the page speaks of X', none.join(' · '));
    const out = await page.evaluate(() => [...document.querySelectorAll('#newest a')].filter((a) => !/^https:\/\//.test(a.href) || a.target !== '_blank' || !/noopener/.test(a.rel) || !/noreferrer/.test(a.rel)).map((a) => a.outerHTML.slice(0, 90)));
    ok(out.length === 0, 'its links lead out safely', out.join(' · '));
    await page.context().close();

    const posts = [1, 2, 3, 4].map((n) => ({ id: `${n}`, username: 'made_up', text: `A made-up post, the ${n}.`, created_at: '2026-12-15T09:30:00Z', url: `https://x.com/made_up/status/${n}` }));
    page = await near(world({ posts, accounts: [{ username: 'made_up', name: 'Made Up' }] }));
    await page.waitForSelector('[data-hm-news="posts"]', { timeout: 15_000 }).catch(() => {});
    const shown = await page.evaluate(() => [...document.querySelectorAll('.h-post')].map((el) => el.innerText.replace(/\s+/g, ' ')));
    ok((await columns()) === 'code,posts,community' && shown.length === 3 && shown[0].includes('Made Up') && shown[0].includes('@made_up') && shown[0].includes('A made-up post, the 1.') && shown[0].includes('15 Dec 2026, 09:30 UTC'), 'with them three stand between the two, each with its name and its time', JSON.stringify(shown));
    const found = await about(page), address = (s) => /^[\w-]+=/.test(s);
    ok(found.some(address) && !found.every(address), 'CONTROL: the same search then finds X in the words and in the addresses', found.join(' · '));
    await page.context().close();

    const w = world({ down: new Set(['upgrade', 'codebase', 'x']) });
    page = await near(w);
    while (!['upgrade', 'codebase', 'x'].every((a) => w.asked.includes(a))) await new Promise((later) => setTimeout(later, 50));
    // the last of them has failed once the page has nothing left to do, twice over
    for (let i = 0; i < 2; i++) await page.evaluate(() => new Promise((later) => requestIdleCallback(later)));
    ok((await page.locator('#newest').count()) === 0 && (await page.locator('.h-col').count()) === 0, 'when none of the three feeds answers, nothing stands there: no empty box, and no word on why');
    await page.context().close();
  }),

  part('orb', 'the orb lies in its place, and says what it shows', async (ok) => {
    const w = world();
    const page = await open(browser, w);
    await answered(page);
    const answer = await page.evaluate(() => fetch('/api/nodes').then((r) => r.json()));
    const lit = await page.waitForFunction((n) => window.__XMR_STAGE__?.phase === 'rest' && window.__XMR_STAGE__.frames > 5 && window.__XMR_STAGE__.lights === n, answer.counts.reachable, { timeout: 30_000 }).then(() => true, () => false);
    ok(lit, `the orb has a light for each of the ${answer.counts.reachable} nodes that the census can reach`, JSON.stringify(await page.evaluate(() => window.__XMR_STAGE__)));
    const census = (await text(page, '[data-hm-census]')).replace(/\s+/g, ' ');
    const full = (n) => n.toLocaleString('en-US');
    ok([`${full(answer.split.clear)} clearnet`, `${full(answer.split.tor)} Tor`, `${full(answer.counts.reachable)} of ${full(answer.counts.seen)} reachable`].every((s) => census.includes(s)), 'the census beside it is that of the feed', census);
    ok(/one reachable node/.test(census) && /positions are not geographic/.test(census), 'it says that a light is one reachable node, and that where it stands is no place on earth', census);
    const hosts = await page.evaluate(() => (document.querySelector('.h-right').innerHTML.match(/\b[a-z0-9-]+(\.[a-z0-9-]+)*\.(onion|i2p|com|net|org|io|xyz|me|de|fail)\b/gi) ?? []).filter((h) => h !== 'monero.fail'));
    ok(hosts.length === 0, 'and it names no node', hosts.join(', '));

    /** Where the light in the right half of the window is, as the middle of what is brighter than the ground, and how much there is of it. */
    const light = async () => {
      const slot = await page.evaluate(() => { const b = document.querySelector('[data-hm-orb]').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: Math.min(b.width, b.height) / 2 }; });
      const png = (await page.screenshot({ clip: { x: slot.x - slot.r, y: Math.max(0, slot.y - slot.r), width: 2 * slot.r, height: 2 * slot.r } })).toString('base64');
      const at = await page.evaluate(async (png) => {
        const bytes = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
        const picture = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
        const c = new OffscreenCanvas(picture.width, picture.height), x = c.getContext('2d');
        x.drawImage(picture, 0, 0);
        const { data } = x.getImageData(0, 0, c.width, c.height);
        let [sum, sx, sy, lit] = [0, 0, 0, 0];
        for (let i = 0; i < data.length; i += 4) { const l = Math.max(0, 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2] - 24); if (l) lit++; sum += l; sx += l * ((i / 4) % c.width); sy += l * Math.floor(i / 4 / c.width); }
        return { x: sx / sum / c.width - 0.5, y: sy / sum / c.height - 0.5, lit: lit / (data.length / 4) };
      }, png);
      return { ...at, slot };
    };
    const still = await light();
    const middle = (l) => Math.abs(l.x) < 0.06 && Math.abs(l.y) < 0.06;
    ok(still.lit > 0.2 && middle(still), `it is drawn, in the middle of its place (${(still.lit * 100).toFixed(0)} % of it is lit)`, JSON.stringify(still));
    await page.evaluate(() => { document.querySelector('main').scrollTop = 120; });
    const frames = await page.evaluate(() => window.__XMR_STAGE__.frames);
    await page.waitForFunction((n) => window.__XMR_STAGE__.frames > n + 2, frames, { timeout: 15_000 });
    const moved = await light();
    ok(Math.round(still.slot.y - moved.slot.y) === 120 && moved.lit > 0.2 && middle(moved), 'and it goes along when the page is scrolled', JSON.stringify([still, moved]));

    /** The brightest spot in the place of a part of the site's frame while the part itself is away: what lies behind its words. */
    const behind = async (part, clip) => {
      const box = await page.evaluate(([part, clip]) => {
        const el = document.querySelector(part), { x, y, width, height } = el.getBoundingClientRect();
        el.style.visibility = 'hidden';
        document.querySelector('.h-stage').style.clipPath = clip;
        return { x, y, width, height };
      }, [part, clip]);
      const png = (await page.screenshot({ clip: box })).toString('base64');
      return page.evaluate(async ([png, part]) => {
        document.querySelector(part).style.visibility = document.querySelector('.h-stage').style.clipPath = '';
        const picture = await createImageBitmap(new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], { type: 'image/png' }));
        const x = new OffscreenCanvas(picture.width, picture.height).getContext('2d');
        x.drawImage(picture, 0, 0);
        return x.getImageData(0, 0, picture.width, picture.height).data.reduce((most, v, i) => (i % 4 < 3 && v > most ? v : most), 0);
      }, [png, part]);
    };
    await page.setViewportSize({ width: 1440, height: 900 });
    const from = await page.evaluate(() => { document.querySelector('main').scrollTop = 320; return window.__XMR_STAGE__.frames; });
    await page.waitForFunction((n) => window.__XMR_STAGE__.frames > n + 4, from, { timeout: 15_000 });
    const [shown, whole] = [await behind('.n-head', ''), await behind('.n-head', 'none')];
    ok(shown < 40 && whole > 100, `where the orb would lie behind the words of the site's bar, it ends before it (${shown} of 255 at its brightest, ${whole} if it went on)`);
    // the foot does not stand in the window any more, it comes after the page
    await page.setViewportSize({ width: 1440, height: 640 });
    const foot = () => page.evaluate(() => { const b = document.querySelector('.n-foot').getBoundingClientRect(); return b.top < innerHeight && b.bottom <= innerHeight + 1; });
    const above = await page.evaluate(() => { document.querySelector('main').scrollTop = 0; return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }).then(foot);
    const end = await page.evaluate(() => { const m = document.querySelector('main'); m.scrollTop = m.scrollHeight; return new Promise((r) => setTimeout(r, 400)); }).then(foot);
    const under = end ? await behind('.n-foot', '') : NaN;
    ok(!above && end && under < 40, `the foot stands after the page and not in the orb's window, and at the end no light of the orb lies behind its words (${under} of 255 at the brightest)`, JSON.stringify({ above, end }));
    ok(page.problems.length === 0, 'without an error', page.problems.join(' · '));

    const without = await open(browser, world({ down: new Set(['/api/nodes']) }));
    await answered(without);
    await without.waitForFunction(() => window.__XMR_STAGE__?.phase === 'rest' && window.__XMR_STAGE__.frames > 5, null, { timeout: 30_000 });
    const empty = (await text(without, '[data-hm-census]')).replace(/\s+/g, ' ').split('Each light')[0];
    const lights = await without.evaluate(() => window.__XMR_STAGE__.lights);
    ok(!/\d/.test(empty) && empty.split(DASH).length === 5 && lights === 0, 'without a census its four figures are em-dashes, and the orb has no light', `${empty} · ${lights} lights`);
    const says = async (page) => (await text(page, '.h-right h2')).replace(/\s+/g, ' ');
    const old = await open(browser, world({ census: { status: 'stale', quality: 'degraded' } }));
    await old.waitForFunction(() => /\d/.test(document.querySelector('[data-hm-census] b').textContent), null, { timeout: 15_000 });
    const three = [await says(page), await says(old), await says(without)];
    ok(/monero\.fail census$/i.test(three[0]) && /stale/i.test(three[1]) && /unavailable/i.test(three[2]), 'over it stands whether the census is fresh, is some minutes old or did not come', three.join(' | '));
    const strip = [await text(page, '#live .h-eyebrow'), await text(old, '#live .h-eyebrow')];
    ok(!/network|stale/i.test(strip[0]) && /network\W+stale/i.test(strip[1]), 'and the strip, which shows its figures too, says it when they are old', strip.join(' | '));
    for (const one of [page, old, without]) await one.context().close();
  }),
]);
await browser.close();
process.exit(R.finish());
