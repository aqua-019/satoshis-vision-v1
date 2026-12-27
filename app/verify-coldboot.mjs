#!/usr/bin/env node
/**
 * verify-coldboot.mjs — the boot of Home: when it runs, how a reader ends it, what is there without it, and what is given back.
 *
 * What it looks like is the subject of verify-boot-picture.mjs, how fast it is that of verify-vitals.mjs, and that the other gates
 * can switch it off that of verify-coldboot-live.mjs, which runs first.
 *
 *   node verify-coldboot.mjs                 all of it
 *   node verify-coldboot.mjs ways,rest       only these parts
 */
import { launchChromium, makeReporter } from './verify-lib.mjs';
import { answered, inParts, open, part, world } from './verify-home-page.mjs';
import { PATIENCE_MS } from './src/landing/boot/gate.ts';

const R = makeReporter('verify-coldboot');
const { browser } = await launchChromium();

/**
 * In the page from its first moment on: what the reader could see of it in each frame, and what became of an input. The moments in which the
 * storm is made and in which it lands are too short to be met by chance, so the boot can be `held` in one of them: in the first until it is
 * let go, in the second until the reader's key.
 */
const watch = (held) => {
  if (held === 'landing') {
    window.__XMR_STAGE_HOLD__ = { T: 0.96, seconds: 7.2 };
    addEventListener('keydown', () => delete window.__XMR_STAGE_HOLD__, true);
  }
  if (held === 'making') {
    // a card that is not done with its programs, and says so, whatever the browser itself can tell of that
    window.__held = true;
    const COMPLETION_STATUS_KHR = 0x91b1, card = WebGL2RenderingContext.prototype, { getExtension, getProgramParameter } = card;
    card.getExtension = function (name) { return name === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR } : getExtension.call(this, name); };
    card.getProgramParameter = function (of, what) { return what === COMPLETION_STATUS_KHR ? !window.__held : getProgramParameter.call(this, of, what); };
  }
  const seen = (window.__seen = { dimmed: false, least: 1, input: null, stood: null, canvases: new Set() });
  const shows = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
  const PARTS = ['#page-title', '.h-console', '#live', '#learn', '.main > *', 'footer', 'nav'];
  window.__stands = () => {
    const parts = PARTS.map((p) => document.querySelector(p)).filter(Boolean);
    return parts.length > 4 ? Math.min(...parts.map(shows)) : 0;
  };
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    const context = get.call(this, kind, ...rest);
    if (context && /webgl/.test(kind)) seen.canvases.add(this);
    return context;
  };
  for (const type of ['keydown', 'pointerdown', 'wheel']) addEventListener(type, (e) => (seen.input ??= e.timeStamp), { capture: true, passive: true });
  const look = () => {
    const boots = /\bcb-/.test(document.documentElement.className) || !!document.querySelector('[data-coldboot]');
    if (boots) seen.dimmed = true, (window.__since ??= window.__xmriCbT0 ?? performance.now());
    if (document.querySelector('#page-title')) {
      const now = window.__stands();
      seen.least = Math.min(seen.least, now);
      // the page stands, and the storm behind it is over as well
      if (seen.input !== null && seen.stood === null && now === 1 && !boots && window.__XMR_STAGE__?.phase !== 'boot') seen.stood = performance.now();
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
  /** Every element with words of its own, and where it stands on the page. */
  window.__words = () => [...document.querySelectorAll('body *')].flatMap((el) => {
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue.trim()).join(' ').trim();
    const box = text && el.getBoundingClientRect();
    if (!box || !box.width || !box.height) return [];
    const down = (el.closest('main')?.scrollTop ?? 0) + scrollY;
    return [{ el, text, shows: shows(el), left: box.left, right: box.right, top: box.top + down }];
  });
};
const visit = (over = {}, w = world()) => open(browser, w, { boot: true, init: { fn: watch }, ...over });
const decided = (page) => page.waitForSelector('[data-coldboot-decided]', { state: 'attached', timeout: 15_000 }).then((el) => el.getAttribute('data-coldboot-decided'));
const runs = (page) => page.waitForFunction(() => window.__XMR_STAGE__?.phase === 'boot' && window.__XMR_STAGE__.T > 0.1, null, { timeout: 20_000 });
const seen = (page) => page.evaluate(() => ({ ...window.__seen, canvases: window.__seen.canvases.size, now: window.__stands(), stage: window.__XMR_STAGE__ ?? null }));
const engine = '**/assets/engine-*.js';
/** So many more frames of the page: what does not come in them does not come. A slow machine gets as many looks as a fast one. */
const frames = (page, n = 30) => page.evaluate((n) => new Promise((done) => { const next = () => (n-- > 0 ? requestAnimationFrame(next) : done()); next(); }), n);
/** Whether the stage comes to rest: nothing of it is being made, and for so many frames of the page it draws no picture. */
const standsStill = (page, n = 30) => page.waitForFunction((n) => {
  const s = window.__XMR_STAGE__, was = (window.__still ??= { frames: -1, for: 0 });
  if (s?.phase !== 'rest' || s.frames !== was.frames) window.__still = { frames: s?.frames, for: 0 };
  return window.__still.for++ >= n;
}, n, { timeout: 15_000 }).then(() => true, () => false);
/** Everything that the page asks for by itself is there. */
const loaded = (page) => page.waitForLoadState('networkidle');

const session = part('session', '1 · once in a session, and only on Home', async (ok) => {
  const page = await visit();
  ok((await decided(page)) === 'boot', 'the first visit of Home in a session opens with the boot');
  await runs(page);
  const storm = (await seen(page)).stage;
  ok(storm.grains > 1000 && storm.made !== null, `and its storm is drawn (${storm.grains} grains)`);
  await page.keyboard.press('Enter');
  await page.reload();
  ok((await decided(page)) === 'rest', 'the second visit has no boot');
  await page.waitForFunction(() => window.__XMR_STAGE__?.phase === 'rest', null, { timeout: 15_000 });
  const again = await seen(page);
  ok(!again.dimmed && again.least === 1 && again.stage.made === null && again.stage.grains === 0, 'the page stands in every frame of it, and no storm is made', JSON.stringify(again));
  await page.close();

  const other = await visit({ path: '/learn' });
  await other.waitForSelector('#page-title');
  await loaded(other);
  await frames(other);
  const learn = await seen(other);
  ok(!learn.dimmed && learn.canvases === 0 && learn.stage === null, 'another page has no boot and asks for no WebGL');
  await other.locator('a[href="/"]:visible').first().click();
  ok((await decided(other)) === 'boot', 'the way from there to Home, the first in the session, opens with the boot');
  await runs(other);
  await other.goBack();
  await other.waitForFunction(() => location.pathname === '/learn' && window.__XMR_STAGE__.phase === 'closed', null, { timeout: 8000 });
  const left = () => other.evaluate(() => ({
    root: document.documentElement.className, shows: +getComputedStyle(document.querySelector('.shell')).opacity, frames: window.__XMR_STAGE__.frames,
    contexts: [...window.__seen.canvases].map((c) => (c.getContext('webgl2').isContextLost() && !c.isConnected ? 'given back' : 'kept')).join(),
  }));
  const back = await left();
  ok(!/\bcb-/.test(back.root) && back.shows === 1, 'who leaves Home while it boots finds the other page as it is', JSON.stringify(back));
  await frames(other);
  const later = await left();
  ok(back.contexts === 'given back' && later.frames === back.frames, `and nothing of the storm is left: its context is ${back.contexts}, and no frame is drawn any more (${back.frames}, later ${later.frames})`);
  await other.goForward();
  ok((await decided(other)) === 'rest', 'and Home without a boot after that');
  await other.close();

  // the second is the shape in which other sites hand a link on; React makes that page anew
  for (const path of ['/#learn', '/?from=elsewhere#learn']) {
    const place = await visit({ path });
    ok((await decided(place)) === 'rest' && !(await seen(place)).dimmed, `${path} names a place on Home, so there is no boot`);
    const at = () => document.querySelector('main').scrollTop > 0 && Math.abs(document.querySelector('#learn').getBoundingClientRect().top - document.querySelector('.topbar').getBoundingClientRect().bottom) < 80;
    ok(await place.waitForFunction(at, null, { timeout: 5000 }).then(() => true, () => false), `${path}: and it opens at that place`);
    await place.close();
  }
});

/** Ends the boot in one way and says how long that took, and what of the page moved after that: of all of it, or of what is on the screen. */
async function ends(page, how, all, then, ok) {
  await how(page, ok);
  await page.waitForFunction(() => window.__seen.stood !== null, null, { timeout: 8000, polling: 20 }).catch(() => {});
  const { input, stood } = await seen(page);
  const drawn = await page.evaluate((all) => {
    window.__before = window.__words().filter((w) => all || w.top < innerHeight);
    return window.__XMR_STAGE__?.frames ?? 0;
  }, all);
  await then?.();
  // until the orb stands in its place and was drawn there twenty times
  await page.waitForFunction((n) => window.__XMR_STAGE__?.phase === 'rest' && window.__XMR_STAGE__.frames >= n, drawn + 20, { timeout: 20_000 });
  const moved = await page.evaluate(() => {
    const now = new Map(window.__words().map((w) => [w.el, w]));
    return window.__before.flatMap(({ el, text, left, right, top }) => {
      const w = now.get(el);
      if (!w) return [`${text} is gone`];
      return Math.abs(w.top - top) > 1 || (Math.abs(w.left - left) > 1 && Math.abs(w.right - right) > 1) ? [`${text}: ${[left, top].map(Math.round)} → ${[w.left, w.top].map(Math.round)}`] : [];
    });
  });
  return { ms: input === null || stood === null ? Infinity : Math.round(stood - input), moved };
}
const WAYS = {
  'a key': (page) => page.keyboard.press('Enter'),
  'the space bar': (page) => page.keyboard.press(' '),
  'a click': (page) => page.mouse.click(720, 640),
  'a tap': (page) => page.touchscreen.tap(195, 500),
  Skip: async (page, ok) => {
    const at = await page.evaluate(() => { const b = document.querySelector('.h-skip').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; return { x, y, hit: !!document.elementFromPoint(x, y)?.closest('.h-skip') }; });
    ok(at.hit, 'Skip is there to be pressed, with nothing over it');
    await (page.viewportSize().width < 760 ? page.touchscreen.tap(at.x, at.y) : page.mouse.click(at.x, at.y));
  },
  'the wheel': (page) => page.mouse.wheel(0, 240),
};
const phone = { width: 390, height: 844, context: { hasTouch: true, isMobile: true } };
const ways = part('ways', '2 · each way out, within 100 ms, and nothing moves afterwards', async (ok) => {
  /**
   * `ready` opens a page and brings it to the moment. One late picture of a busy machine can use up the time, but what the page itself does
   * too late is late each time. So what was late is tried again, twice at most.
   */
  const judge = async (name, when, ready, all = true) => {
    let page, then, end;
    for (let again = 2; !end || (end.ms > 100 && again--); ) {
      await page?.close();
      [page, then] = await ready();
      end = await ends(page, WAYS[name], all, then, ok);
    }
    const { ms, moved } = end;
    ok(ms <= 100, `${name} ends it ${when}, in ${ms} ms`);
    ok(moved.length === 0, `and no word ${all ? '' : 'on the screen '}moves after that`, moved.slice(0, 4).join(' · '));
    const after = await page.evaluate(() => ({ at: location.pathname, down: (document.querySelector('main')?.scrollTop ?? 0) + scrollY, strip: getComputedStyle(document.querySelector('.h-boot')).display, grains: window.__XMR_STAGE__?.grains ?? 0 }));
    ok(after.at === '/' && (name === 'the wheel' || after.down === 0) && after.strip === 'none' && after.grains === 0, 'it does nothing else to the page: no link is followed, nothing scrolls, no grain is left', JSON.stringify(after));
    if (page.problems.length) ok(false, 'without an error on the way', page.problems.join(' · '));
    await page.close();
  };
  for (const [name, where] of [...Object.keys(WAYS).map((name) => [name, name === 'a tap' ? phone : {}]), ['Skip', phone]])
    await judge(name, where === phone ? 'on a phone while it runs' : 'while it runs', async () => {
      const page = await visit(where);
      await runs(page);
      await answered(page);
      return [page];
    });
  for (const [name, held, when] of [
    ['the space bar', '**/assets/index-*.js', 'before a script of the page has run'],
    ['a click', engine, 'while it is being fetched'],
  ])
    await judge(name, when, async () => {
      const page = await visit({ path: '/about/terms' });
      await page.route('**/api/**', () => {}); // what the feeds bring later does move the page, and is no work of the boot's
      let go = null;
      const wait = new Promise((yes) => (go = yes));
      await page.route(held, async (route) => { await wait; await route.continue().catch(() => {}); });
      await page.goto(page.url().replace('/about/terms', '/'), { waitUntil: 'commit' });
      await page.waitForFunction((held) => /\bcb-/.test(document.documentElement.className) && !!document.querySelector('#learn') && (/index/.test(held) || !!document.querySelector('[data-coldboot]')), held, { timeout: 8000 });
      // the script comes only after the page stands. The page's own puts the mark of today to its place, far below
      return [page, go];
    }, held === engine);
  for (const [name, held, when] of [
    ['a click', 'making', 'while the storm is being made'],
    ['a key', 'landing', 'in its last half second'],
  ])
    await judge(name, when, async () => {
      const page = await visit({ init: { fn: watch, arg: held } });
      const there = (held) => (held === 'making' ? window.__XMR_STAGE__?.phase === held : window.__XMR_STAGE__?.phase === 'boot' && window.__XMR_STAGE__.T > 0.95);
      await page.waitForFunction(there, held, { timeout: 20_000 });
      await (held === 'making' ? loaded(page) : answered(page)); // while the storm is made the figures do not show yet
      if (!(await page.evaluate(there, held))) ok(false, `the boot is held ${when}`, JSON.stringify((await seen(page)).stage));
      return [page, () => page.evaluate(() => { window.__held = false; })];
    });
});

const quiet = part('quiet', '3 · what is on the screen and in the reading order while it runs', async (ok) => {
  const page = await visit();
  await runs(page);
  await answered(page);
  const during = await page.evaluate(() => ({ words: window.__words(), T: window.__XMR_STAGE__.T }));
  const visible = during.words.filter((w) => w.shows > 0.01).map((w) => w.text);
  ok(during.T < 0.8 && during.words.length > 100 && visible.length === 0, `no word is on the screen (${during.words.length} words' places looked at, at ${(during.T * 7.5).toFixed(1)} s)`, visible.join(' · '));
  const tree = await page.locator('body').ariaSnapshot();
  ok(/heading "XMR\.IRISH" \[level=1\]/.test(tree) && /Where to go from here/.test(tree), 'a reader of the screen has the whole page');
  ok(!/skip the boot/i.test(tree) && (await page.locator('.h-skip').getAttribute('tabindex')) === '-1', 'and no boot: neither in the tree nor by the Tab key');
  await page.waitForFunction(() => !document.documentElement.classList.contains('cb-boot'), null, { timeout: 15_000 });
  const end = await page.evaluate(() => ({ stands: window.__stands(), T: window.__XMR_STAGE__.T, phase: window.__XMR_STAGE__.phase, strip: getComputedStyle(document.querySelector('.h-boot')).display }));
  ok(end.stands === 1 && end.T === 1 && end.phase === 'rest' && end.strip === 'none', 'at its end the page stands by itself', JSON.stringify(end));
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.h-hot')).display === 'none', null, { timeout: 10_000 }).catch(() => {});
  ok((await page.locator('.h-hot').evaluate((el) => getComputedStyle(el).display)) === 'none', 'and the glow of the name dies down');
  ok(page.problems.length === 0, 'without an error', page.problems.join(' · '));
  await page.close();
});

const rest = part('rest', '4 · without motion, with saved data, without WebGL 2', async (ok) => {
  for (const [name, over, grains] of [
    ['reduced motion', { context: { reducedMotion: 'reduce' } }, 'still'],
    ['saved data', { prepare: () => Object.defineProperty(Navigator.prototype, 'connection', { get: () => ({ saveData: true, addEventListener() {}, removeEventListener() {} }) }) }, 'none'],
    ['no WebGL 2', { prepare: () => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return kind === 'webgl2' ? null : get.call(this, kind, ...rest); }; } }, 'none'],
  ]) {
    const { prepare, ...how } = over;
    const page = await open(browser, world(), { path: '/about/terms', init: { fn: watch }, boot: true, ...how });
    const asked = [];
    page.on('request', (r) => /engine-/.test(r.url()) && asked.push(r.url()));
    if (prepare) await page.addInitScript(prepare);
    await page.goto(page.url().replace('/about/terms', '/'));
    const way = await decided(page);
    await answered(page);
    await loaded(page);
    if (grains === 'still') await page.waitForFunction(() => window.__XMR_STAGE__?.frames > 0, null, { timeout: 15_000 });
    const s = await seen(page);
    ok(way === 'rest' && !s.dimmed && s.least === 1, `${name}: the landing stands from the first frame on`, JSON.stringify(s));
    if (grains === 'none') ok(asked.length === 0 && s.stage === null, `${name}: nothing of the boot is even loaded, so no grain is made`, asked.join());
    else {
      ok(s.stage?.made === null && s.stage.grains === 0, `${name}: no grain is made`, JSON.stringify(s.stage));
      const still = await standsStill(page), drawn = (await seen(page)).stage.frames;
      ok(still && drawn > 0, `${name}: the orb is drawn (${drawn} times) and then stands still`);
    }
    await page.evaluate(() => document.querySelector('#doors').scrollIntoView());
    await page.waitForFunction(() => { const c = document.querySelector('[data-hm-door="tree"] canvas, #door-tree canvas'); if (!c?.width) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let lit = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i] + d[i + 1] + d[i + 2] > 120) lit++; return lit > 300; }, null, { timeout: 12_000 }).then(() => true, () => false).then((drawn) => ok(drawn, `${name}: the doors have their pictures`));
    ok(page.problems.length === 0, `${name}: without an error`, page.problems.join(' · '));
    await page.close();
  }
});

const late = part('late', '5 · a boot that does not come keeps nobody waiting', async (ok) => {
  for (const [name, handle, atMost] of [
    ['its script cannot be had', (r) => r.abort(), 1500],
    ['its script never arrives', () => new Promise(() => {}), PATIENCE_MS + 700],
  ]) {
    const page = await open(browser, world(), { path: '/about/terms', init: { fn: watch }, boot: true });
    await page.route(engine, handle);
    await page.goto(page.url().replace('/about/terms', '/'), { waitUntil: 'commit' });
    const took = await page.waitForFunction(() => window.__seen?.dimmed && !/\bcb-/.test(document.documentElement.className) && !document.querySelector('[data-coldboot]') && window.__stands() === 1 && performance.now() - window.__since, null, { timeout: 12_000, polling: 'raf' }).then((h) => h.jsonValue(), () => Infinity);
    ok(took <= atMost, `${name}: the landing stands after ${Math.round(took)} ms (at most ${atMost})`);
    await page.close();
  }
  for (const [name, fault] of [
    ['the card gives up in the middle of it', () => [...window.__seen.canvases][0].getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()],
    ['a picture fails in the middle of it', () => { WebGL2RenderingContext.prototype.drawArrays = () => { throw new Error('a card that does not draw'); }; }],
  ]) {
    const page = await visit();
    await runs(page);
    await page.evaluate(fault);
    const stands = await page.waitForFunction(() => window.__stands() === 1 && !document.querySelector('[data-coldboot]') && !document.querySelector('.h-stage'), null, { timeout: 3000 }).then(() => true, () => false);
    ok(stands && page.problems.length === 0, `${name}: the landing stands, without the canvas`, page.problems.join(' · '));
    await page.close();
  }
});

const leave = part('leave', '6 · one context, and it is given back', async (ok) => {
  const page = await visit({ boot: false });
  await page.waitForFunction(() => window.__XMR_STAGE__?.phase === 'rest' && window.__XMR_STAGE__.frames > 5, null, { timeout: 15_000 });
  await page.evaluate(() => document.querySelector('#doors').scrollIntoView({ block: 'center' }));
  await page.waitForFunction(() => { const d = window.__XMR_STAGE__.doors; return d.mempool > 2 && d.updates > 2 && d.tree > 2; }, null, { timeout: 20_000 });
  const here = await seen(page);
  ok(here.canvases === 1, `landing and doors are drawn with one WebGL context (${here.canvases})`);
  await page.locator('#learn a[href^="/learn"]:visible').first().click();
  await page.waitForFunction(() => location.pathname.startsWith('/learn'), null, { timeout: 8000 });
  const gone = () => page.evaluate(() => { const c = [...window.__seen.canvases][0]; return { lost: c.getContext('webgl2')?.isContextLost() ?? true, there: c.isConnected, frames: window.__XMR_STAGE__.frames, phase: window.__XMR_STAGE__.phase }; });
  await page.waitForFunction(() => window.__XMR_STAGE__.phase === 'closed', null, { timeout: 8000 }).catch(() => {});
  const first = await gone();
  ok(first.lost && !first.there && first.phase === 'closed', 'after Home is left its context is lost and its canvas gone', JSON.stringify(first));
  await frames(page);
  const later = await gone();
  ok(later.frames === first.frames, `and no frame is drawn any more (${first.frames}, later ${later.frames})`);
  await page.goBack();
  await page.waitForFunction(() => location.pathname === '/' && window.__XMR_STAGE__.phase === 'rest' && window.__XMR_STAGE__.frames > 2, null, { timeout: 15_000 });
  ok((await seen(page)).canvases === 2, 'who comes back gets a new one');
  await page.close();
});

const held = part('held', '7 · the page holds still while the storm is made', async (ok) => {
  const w = world(), page = await open(browser, w, { path: '/about/terms', init: { fn: watch, arg: 'making' }, boot: true });
  let go = null;
  const making = new Promise((yes) => (go = yes));
  await page.route('**/api/**', async (route) => { await making; await route.fallback(); });
  await page.goto(page.url().replace('/about/terms', '/'), { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__XMR_STAGE__?.phase === 'making', null, { timeout: 20_000 });
  w.asked.length = 0;
  go();
  await loaded(page);
  await frames(page, 10);
  const during = await page.evaluate(() => ({ height: document.querySelector('[data-hm="height"]').textContent, phase: window.__XMR_STAGE__.phase }));
  ok(w.asked.includes('/api/xmr/network') && during.phase === 'making' && !/\d/.test(during.height), 'what the feeds bring meanwhile does not show yet', JSON.stringify({ ...during, answered: w.asked }));
  await page.evaluate(() => { window.__held = false; });
  await answered(page).catch(() => {});
  const then = await page.evaluate(() => ({ height: document.querySelector('[data-hm="height"]').textContent, phase: window.__XMR_STAGE__.phase }));
  ok(then.phase === 'boot' && /\d/.test(then.height), 'it shows once the storm is made, while the boot runs', JSON.stringify(then));
  ok(page.problems.length === 0, 'without an error', page.problems.join(' · '));
  await page.close();
});

const thin = part('thin', '8 · where its pictures come too slowly', async (ok) => {
  /* How fast a machine really is decides nothing here: in this page each picture comes so many milliseconds after the one before it. The
     storm is held at one moment, and goes on being thinned out there. */
  const clock = (each) => {
    window.__XMR_STAGE_HOLD__ = { T: 0.6, seconds: 4.5 };
    const ask = window.requestAnimationFrame.bind(window);
    let [was, at] = [0, performance.now()];
    window.requestAnimationFrame = (go) => ask((now) => { if (now !== was) [was, at] = [now, at + each]; go(at); });
  };
  const storm = async (each) => {
    const page = await open(browser, world(), { boot: true, init: { fn: clock, arg: each }, clock: false }); // Playwright's own clock would bring its own pictures
    await page.waitForFunction(() => window.__XMR_STAGE__?.phase === 'boot' && window.__XMR_STAGE__.frames > 0, null, { timeout: 20_000 });
    return page;
  };
  const drawn = (page) => page.evaluate(() => { const { grains, sharp, frames } = window.__XMR_STAGE__; return { grains, sharp: +sharp.toFixed(3), frames }; });
  const later = (page, from, n) => page.waitForFunction((n) => window.__XMR_STAGE__.frames >= n, from.frames + n, { timeout: 30_000 });
  {
    const page = await storm(40);
    const there = await page.waitForFunction(() => window.__XMR_STAGE__.grains <= 12_000 && window.__XMR_STAGE__.sharp < 0.221, null, { timeout: 30_000 }).then(() => true, () => false);
    const at = await drawn(page);
    ok(there && at.grains === 12_000, 'pictures 40 ms apart thin it out to 12,000 grains, 0.22 as sharp', JSON.stringify(at));
    await later(page, at, 30);
    const then = await drawn(page);
    ok(then.grains === at.grains && then.sharp === at.sharp, 'and no further', JSON.stringify(then));
    await page.close();
  }
  {
    const page = await storm(16);
    const at = await drawn(page);
    await later(page, at, 60);
    const then = await drawn(page);
    ok(at.grains >= 12_000 && then.grains >= at.grains && then.sharp === at.sharp, 'pictures 16 ms apart never do', `${JSON.stringify(at)} → ${JSON.stringify(then)}`);
    await page.close();
  }
});

// The boot lasts seven and a half seconds whatever else goes on, and the others can be looked at meanwhile. The ways out are timed, so they are alone.
await inParts(R, [quiet, session, rest, late, leave, held, thin]);
await inParts(R, [ways]);
await browser.close();
process.exit(R.finish());
