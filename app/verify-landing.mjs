#!/usr/bin/env node
/**
 * verify-landing.mjs — Home as a reader finds it once the boot is over: that it fits, that its live tail shows what the feeds bring, what
 * stands there when they are silent, what its doors say, and that the orb lies in its place.
 *
 * What can be known of it without opening it is the subject of verify-home.mjs, the boot's that of verify-coldboot.mjs.
 *
 *   node verify-landing.mjs                 all of it
 *   node verify-landing.mjs tail,silent     only these parts
 */
import { CPU_THROTTLE, launchChromium, makeReporter } from './verify-lib.mjs';
import { answered, AT, FACTS, inParts, open, part, WIDTHS, world } from './verify-home-page.mjs';
import { IA, PAGES } from './src/nav/ia.ts';
import { SIMULATORS } from './src/nav/simulators.ts';

const R = makeReporter('verify-landing');
const { browser } = await launchChromium();
const DASH = '—';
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

await inParts(R, [
  part('fit', 'it fits on the screen, and is whole on a phone', async (ok) => {
    for (const [width, height] of WIDTHS) for (const feed of ['answers', 'is silent']) {
      const w = world(feed === 'answers' ? {} : { down: new Set(['all']) });
      const page = await home(w, { width, height });
      const at = `${width} by ${height}, the feed ${feed}`;
      if (feed === 'answers') await answered(page);
      else {
        // the site says so too, in a banner that lies over the first pixels of the page
        await page.waitForSelector('[data-hm-silent]');
        await page.waitForSelector('.degraded-banner');
        const { high, under } = await page.evaluate(() => {
          const banner = document.querySelector('.degraded-banner').getBoundingClientRect();
          return { high: banner.height, under: [...document.querySelectorAll('.hm :is(h1, h2)')].filter((el) => { const r = el.getBoundingClientRect(); return r.top < banner.bottom && r.bottom > banner.top; }).map((el) => el.textContent.trim()) };
        });
        ok(high > 20 && under.length === 0, `${at}: the site's banner, ${Math.round(high)} px high, hides no name of a panel`, under.join(' · '));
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

    // One feed alone. The site's banner does not come for that, so each place that still shows a figure of it has to say so itself.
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
    const next = await text(page, '#learn .h-next');
    ok(now.fork === '12 Jun 2027' && next.includes('12 Jun 2027') && !/no date set/i.test(await text(page, '.hm')), 'and a date that is set stands in place of “no date set”, in the door and in the line of the upgrades', `${now.fork} · ${next}`);
    await page.waitForSelector('#newest');
    ok(['upgrade', 'codebase', 'x'].every((a) => three().filter((b) => b === a).length >= 1) && three().filter((a) => a === 'codebase').length === 1 && three().filter((a) => a === 'x').length === 1, 'the feeds are asked once, when the doors come near', three().join(', '));

    /** The navigation's own places, by address. */
    const places = new Map([...IA.map((s) => [s.path, s.label]), ...PAGES.map((i) => [i.p, i.l])]);
    const links = await page.evaluate(() => [...document.querySelectorAll('.hm a[href^="/"]')].map((a) => ({ to: a.getAttribute('href'), text: a.innerText.replace(/\s+/g, ' ') })));
    const lost = links.filter((l) => !places.has(l.to));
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
