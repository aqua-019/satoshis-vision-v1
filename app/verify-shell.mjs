#!/usr/bin/env node
/**
 * verify-shell.mjs — D0721 persistent layout route gate.
 *
 * Verifies that SiteLayout mounts the site chrome (ArtBackground, skip link,
 * NavTop with the header and the phone's bar, ChromeStatus, NetRail and
 * `<main id="main">`) ONCE and keeps those exact DOM nodes mounted across
 * client navigation while swapping only `#main`'s content. The door and the
 * foot are the end of that content:
 *
 *   §0  Static prerender audit over all 29 dist/<route>/index.html files (+ 3 controls)
 *   §1  Chrome persistence across ≥6 real nav-link hops at 1440 & 390 (+ reload control)
 *   §2  Route-table parity after CLIENT navigation (rail, fluid, tier, intensity)
 *   §3  Lazy route loading INSIDE persistent chrome with 2,000 ms delay (+ double-chrome control)
 *   §4  Scroll restore + focus with 2,000 ms delayed chunk (+ >12-frame delay proof)
 *   §6  ColdBoot handoff style cleanup on persistent #main (interrupted mid-handoff + normal)
 *   §7  REDIRECTS stay outside the layout route (no chrome painted on redirect source)
 *
 * Run from app/: node verify-shell.mjs (against serve-dist on :4173).
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BASE,
  launchChromium,
  makeReporter,
  goByNav,
  coldBootOffBrowser,
  assertColdBootBypassed,
} from './verify-lib.mjs';
import { R as Routes, REDIRECTS } from './scripts/routes.mjs';
import { folderAt } from './scripts/folders.mjs';
import { IA, PAGES, wordOf } from './src/nav/ia.ts';
import { SITE_VERSION } from './src/data/siteVersion.ts';

const APP_DIR = dirname(fileURLToPath(import.meta.url));
const DIST_DIR = join(APP_DIR, 'dist');
const R = makeReporter('verify-shell');

// A page in a folder of src/v7 has none of these: tier 'stage' below says what it has.
const old = (...paths) => new Set(paths.filter((p) => !folderAt(p)));
const RAIL_ROUTES = old(Routes.LIVE_MARKETS, Routes.LIVE_NETWORK);
const FLUID_ROUTES = old(Routes.LIVE_MEMPOOL, Routes.LEARN_SIM);
const BUSY_ROUTES = old(Routes.HOME, Routes.FUTURE);

const SUSPENDED_RE = (() => {
  const src = readFileSync(join(APP_DIR, 'src', 'entry-ssr.tsx'), 'utf8');
  const m = src.match(/export const SUSPENDED_RE\s*=\s*\/(.+)\/([a-z]*);/);
  if (!m) throw new Error('verify-shell: could not extract SUSPENDED_RE from src/entry-ssr.tsx');
  return new RegExp(m[1], m[2]);
})();

function walkIndexHtml(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walkIndexHtml(p, out);
    else if (e.name === 'index.html') out.push(p);
  }
  return out;
}

function routeFromHtmlPath(absPath) {
  const rel = relative(DIST_DIR, absPath).replace(/\\/g, '/');
  if (rel === 'index.html') return '/';
  return '/' + rel.replace(/\/index\.html$/, '');
}

function auditPrerenderHtml(route, html) {
  const rootStart = html.indexOf('<div id="root"');
  const bodyEnd = html.indexOf('</body>');
  const rootHtml = rootStart >= 0 && bodyEnd > rootStart ? html.slice(rootStart, bodyEnd) : html;
  const mains = (html.match(/<main\b[^>]*\bid="main"/g) || []).length;
  const heads = (html.match(/<header\b[^>]*\bclass="[^"]*\bn-head\b/g) || []).length;
  const bars = (html.match(/<nav\b[^>]*\bclass="[^"]*\bn-bar\b/g) || []).length;
  const doors = (html.match(/<nav\b[^>]*\bclass="[^"]*\bn-door\b/g) || []).length;
  const footers = (html.match(/<footer\b[^>]*\bclass="[^"]*\bn-foot\b/g) || []).length;
  const rails = (html.match(/<aside\b[^>]*\bclass="[^"]*\brail\b/g) || []).length;
  const fluid = /<main\b[^>]*\bclass="[^"]*\bmain--fluid\b/.test(html);
  const intensity = (html.match(/<div\b[^>]*\bclass="[^"]*\bart\b[^"]*"[^>]*\bdata-intensity="([^"]+)"/) || [])[1] ?? null;
  const suspended = SUSPENDED_RE.test(rootHtml);
  const folder = [...html.matchAll(/ data-v7-page="(\w+)"/g)].map((m) => m[1]).join();
  const wantFolder = folderAt(route === '/404' ? '*' : route)?.id ?? '';

  const wantRail = RAIL_ROUTES.has(route) ? 1 : 0;
  const wantFluid = FLUID_ROUTES.has(route);
  const wantIntensity = BUSY_ROUTES.has(route) ? 'busy' : 'calm';
  const wantDoors = [Routes.HOME, '/404'].includes(route) ? 0 : 1;

  const reasons = [];
  if (mains !== 1) reasons.push(`main#main=${mains} (want 1)`);
  if (heads !== 1) reasons.push(`.n-head=${heads} (want 1)`);
  if (bars !== 1) reasons.push(`.n-bar=${bars} (want 1)`);
  if (doors !== wantDoors) reasons.push(`.n-door=${doors} (want ${wantDoors})`);
  if (footers !== 1) reasons.push(`.n-foot=${footers} (want 1)`);
  if (rails !== wantRail) reasons.push(`.rail=${rails} (want ${wantRail})`);
  if (fluid !== wantFluid) reasons.push(`main--fluid=${fluid} (want ${wantFluid})`);
  if (intensity !== wantIntensity) reasons.push(`data-intensity=${intensity} (want ${wantIntensity})`);
  if (suspended) reasons.push('SUSPENDED_RE matched');
  if (folder !== wantFolder) reasons.push(`data-v7-page=${folder || 'none'} (want ${wantFolder || 'none'})`);
  return { ok: reasons.length === 0, reasons, mains, rails, suspended };
}

/* ═══════════════════════════════════════════════════════════════════════════
 * §0 · static prerender audit (27 dist/<route>/index.html files + 404.html + controls)
 * ═══════════════════════════════════════════════════════════════════════════ */
R.group('§0 · prerendered HTML chrome parity (static, 27 routes + 404.html)');
{
  const files = existsSync(DIST_DIR) ? walkIndexHtml(DIST_DIR).sort() : [];
  R.ok(files.length === 27, `0a · found ${files.length} prerendered dist/**/index.html files (expected 27)`);

  const bad = [];
  const sampleHtml = new Map();
  for (const f of files) {
    const route = routeFromHtmlPath(f);
    const html = readFileSync(f, 'utf8');
    if (route === Routes.HOME || route === Routes.LIVE_MARKETS || route === Routes.LEARN) {
      sampleHtml.set(route, html);
    }
    const res = auditPrerenderHtml(route, html);
    if (!res.ok) bad.push(`${route}: ${res.reasons.join(', ')}`);
  }
  R.ok(bad.length === 0,
    `0b · all ${files.length} prerendered routes have one main#main, header, bar and foot, a door unless it is Home, exact rail/fluid/intensity, and 0 suspended text`,
    bad.slice(0, 6).join(' | '));

  // X8: audit prerendered dist/404.html (must have chrome, data-route-404, 0 suspended, NO data-prerender)
  const html404Path = join(DIST_DIR, '404.html');
  const has404File = existsSync(html404Path);
  R.ok(has404File, '0b2 · dist/404.html exists');
  if (has404File) {
    const html404 = readFileSync(html404Path, 'utf8');
    const res404 = auditPrerenderHtml('/404', html404);
    const has404Attr = /data-route-404/.test(html404);
    const noPrerender = !/<div id="root"[^>]*data-prerender=/.test(html404);
    R.ok(res404.ok && has404Attr && noPrerender,
      `0b3 · dist/404.html has valid chrome, data-route-404=${has404Attr}, no data-prerender=${noPrerender}`,
      res404.reasons.join(', '));
  }

  // Planted controls through the exact same instrument
  const homeHtml = sampleHtml.get(Routes.HOME) || '';
  const marketsHtml = sampleHtml.get(Routes.LIVE_MARKETS) || '';
  const learnHtml = sampleHtml.get(Routes.LEARN) || '';

  const cDupMain = auditPrerenderHtml(Routes.HOME, homeHtml.replace('</main>', '</main><main id="main"></main>'));
  R.ok(!cDupMain.ok && cDupMain.mains === 2 && !cDupMain.suspended,
    `0c CONTROL · duplicated <main id="main"> goes RED (${cDupMain.reasons.join(', ')})`);

  if (RAIL_ROUTES.has(Routes.LIVE_MARKETS)) {
    const cDropRail = auditPrerenderHtml(Routes.LIVE_MARKETS, marketsHtml.replace(/<aside\b[^>]*\bclass="[^"]*\brail\b/, '<div class="nope"'));
    R.ok(!cDropRail.ok && cDropRail.rails === 0 && !cDropRail.suspended,
      `0d CONTROL · missing rail on ${Routes.LIVE_MARKETS} goes RED (${cDropRail.reasons.join(', ')})`);
  }

  const cSusp = auditPrerenderHtml(Routes.LEARN, learnHtml.replace('</main>', '<div>loading…</div></main>'));
  R.ok(!cSusp.ok && cSusp.suspended,
    `0e CONTROL · injected Suspense fallback text goes RED (${cSusp.reasons.join(', ')})`);
}

/* ═══════════════════════════════════════════════════════════════════════════
 * browser setup (Chromium pinned; rawNewContext saved BEFORE coldBootOffBrowser)
 * ═══════════════════════════════════════════════════════════════════════════ */
const { browser, engine } = await launchChromium();
const rawNewContext = browser.newContext.bind(browser);
await coldBootOffBrowser(browser);
R.info(`engine: ${engine}`);
R.info(`base:   ${BASE}`);

const soft = (p) => p.catch(() => null);

/** Goes to a page by the header, one of the site's own by the foot, and to any other address by a link that is put there. */
async function clickNavLink(page, href) {
  const word = wordOf(PAGES.find((x) => x.p === href));
  if (href === Routes.HOME || (word && word.nav !== 'footer')) return goByNav(page, href);
  if (word) {
    // The foot is the end of the page. Focus with preventScroll + Enter so
    // Playwright never scrolls the page there before navigation (preserving
    // parked scroll positions in §4).
    const focused = await page.evaluate((to) => {
      const a = document.querySelector(`.n-foot > a[href="${to}"]`);
      if (!a) return false;
      a.focus({ preventScroll: true });
      return document.activeElement === a;
    }, href);
    if (!focused) throw new Error(`clickNavLink: missing link for ${href} in the foot`);
    await page.keyboard.press('Enter');
    return;
  }
  // NotFound or a simulator: click a real in-app anchor so NavTransitions
  // performs a genuine client-side React Router navigation.
  await page.evaluate((to) => {
    const a = document.createElement('a');
    a.id = '__shell-test-link';
    a.href = to;
    a.textContent = to;
    a.style.cssText = 'position:fixed;top:0;left:0;z-index:99999;padding:4px;';
    document.body.appendChild(a);
  }, href);
  await page.click('#__shell-test-link');
  await page.evaluate(() => document.getElementById('__shell-test-link')?.remove());
}

async function waitRouteReady(page, targetPath, timeout = 15000) {
  await soft(page.waitForFunction(
    (p) => location.pathname === p && document.querySelectorAll('#page-title').length === 1 && !document.querySelector('main#main')?.textContent?.includes('loading…'),
    targetPath,
    { timeout },
  ));
  await page.waitForTimeout(200);
}

const HOPS = [
  // Exercises: no-rail→rail, non-fluid→fluid, busy→calm, fluid→non-fluid,
  // rail→no-rail, calm→busy, busy→calm, both rail routes, both fluid routes, NotFound.
  { path: Routes.LIVE_MEMPOOL,  rail: false, fluid: true,  tier: 'fluid',    intensity: 'calm' },
  { path: Routes.LIVE_MARKETS,  rail: true,  fluid: false, tier: 'standard', intensity: 'calm' },
  { path: Routes.LIVE_NETWORK,  rail: true,  fluid: false, tier: 'standard', intensity: 'calm' },
  { path: Routes.LEARN,         rail: false, fluid: false, tier: 'reading',  intensity: 'calm' },
  { path: Routes.LEARN_SIM,     rail: false, fluid: true,  tier: 'fluid',    intensity: 'calm' },
  { path: '/monero/bottomline', rail: false, fluid: false, tier: 'reading',  intensity: 'calm' },
  { path: Routes.FUTURE,        rail: false, fluid: false, tier: 'wide',     intensity: 'busy' },
  { path: '/__nope__',          rail: false, fluid: false, tier: 'standard', intensity: 'calm' },
].map((h) => {
  const folder = folderAt(h.path === '/__nope__' ? '*' : h.path);
  return folder ? { path: h.path, rail: false, fluid: false, tier: 'stage', intensity: 'calm', folder: folder.id } : h;
});

/** What the foot says after the time and the state of the feeds, on every page. */
const FOOT = [SITE_VERSION, ...IA.find((s) => s.nav === 'footer').cols.flatMap((c) => c.items).map((x) => x.l), '© 2026 xmr.irish'].join(' | ');

const VIEWPORTS = [
  { width: 1440, height: 900, tag: '1440' },
  { width: 390,  height: 844, tag: '390' },
];

/* ═══════════════════════════════════════════════════════════════════════════
 * §1 & §2 · persistence + client-navigation route-table parity (1440 & 390)
 * ═══════════════════════════════════════════════════════════════════════════ */
R.group('§1 & §2 · chrome persistence & route-table parity across client navigation');
for (const vp of VIEWPORTS) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  const page = await ctx.newPage();
  await page.goto(BASE + Routes.HOME, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.art-stage', { timeout: 15000 });
  await assertColdBootBypassed(page, R, `${Routes.HOME} [${vp.tag}]`);
  await waitRouteReady(page, Routes.HOME);

  // Tag the 4 chrome roots on window
  const tagged = await page.evaluate(() => {
    const nodes = {
      head: document.querySelector('.n-head'),
      bar: document.querySelector('.n-bar'),
      art: document.querySelector('.art'),
      main: document.getElementById('main'),
    };
    window.__SHELL_NODES__ = nodes;
    for (const [k, el] of Object.entries(nodes)) {
      if (el) el.__shellTag = `tagged-${k}`;
    }
    return {
      found: Object.values(nodes).every(Boolean),
      intensity: nodes.art?.getAttribute('data-intensity') ?? null,
      rail: !!document.querySelector('.shell > .rail'),
      fluid: !!nodes.main?.classList.contains('main--fluid'),
      tier: document.querySelector('.page-shell')?.getAttribute('data-w') ?? null,
    };
  });
  R.ok(tagged.found, `1a [${vp.tag}] · tagged all 4 chrome roots (.n-head, .n-bar, .art, #main) on /`);
  R.ok(!tagged.rail && !tagged.fluid && tagged.tier === 'wide' && tagged.intensity === 'busy',
    `2a [${vp.tag}] · / initial chrome matches table (rail=${tagged.rail}, fluid=${tagged.fluid}, tier=${tagged.tier}, intensity=${tagged.intensity})`);

  for (const hop of HOPS) {
    await clickNavLink(page, hop.path);
    await waitRouteReady(page, hop.path);

    const state = await page.evaluate(() => {
      const ref = window.__SHELL_NODES__ || {};
      const head = document.querySelector('.n-head');
      const bar = document.querySelector('.n-bar');
      const foot = document.querySelector('.n-foot');
      const art = document.querySelector('.art');
      const main = document.getElementById('main');
      const shell = document.querySelector('.shell');
      const shells = document.querySelectorAll('.page-shell');
      return {
        path: location.pathname,
        sameHead: head === ref.head && head?.__shellTag === 'tagged-head',
        sameBar: bar === ref.bar && bar?.__shellTag === 'tagged-bar',
        sameArt: art === ref.art && art?.__shellTag === 'tagged-art',
        sameMain: main === ref.main && main?.__shellTag === 'tagged-main',
        railCount: document.querySelectorAll('.shell > .rail').length,
        shellGtcInline: shell ? shell.style.gridTemplateColumns : null,
        fluid: !!main?.classList.contains('main--fluid'),
        psCount: shells.length,
        psTier: shells.length === 1 ? shells[0].getAttribute('data-w') : null,
        intensity: art?.getAttribute('data-intensity') ?? null,
        // the end of what scrolls: the door, and after it the foot
        end: foot && [[main, document.querySelector('[data-mm-root]')].includes(foot.parentElement) && foot === foot.parentElement.lastElementChild, !!foot.previousElementSibling?.matches('.n-door')].join(),
        foot: [...(foot?.children ?? [])].filter((e) => e.localName !== 'noscript').map((e) => e.textContent),
        folder: [...document.querySelectorAll('[data-v7-page]')].map((e) => e.dataset.v7Page).join(),
        behind: document.querySelectorAll('.art-canvas, #bg-plates, #bg-fx, #bg-grain').length,
        wide: Math.abs((main?.getBoundingClientRect().width ?? 0) - (shell?.getBoundingClientRect().width ?? -9)) <= 1,
        // its picture goes from the words of the header down to the foot of the window, and the row lies over it
        fills: (() => { const p = document.querySelector('.v7 .live')?.getBoundingClientRect(); return !p || [p.top - document.querySelector('.n-top').getBoundingClientRect().bottom, p.bottom - innerHeight].every((d) => Math.abs(d) <= 1); })(),
      };
    });

    const allSame = state.sameHead && state.sameBar && state.sameArt && state.sameMain;
    R.ok(state.path === hop.path && allSame,
      `1b [${vp.tag} → ${hop.path}] · all 4 chrome nodes persisted (header=${state.sameHead}, bar=${state.sameBar}, art=${state.sameArt}, main=${state.sameMain})`);

    const wantRailCount = hop.rail ? 1 : 0;
    const wantGtc = hop.rail ? '' : '1fr';
    const tierOk = hop.folder ? state.psCount === 0 && state.folder === hop.folder && state.behind === 0 && state.wide && state.fills
      : state.folder === '' && state.behind > 0 && (hop.tier === 'fluid' ? state.psCount === 0 : (state.psCount === 1 && state.psTier === hop.tier));
    R.ok(
      state.railCount === wantRailCount &&
      state.shellGtcInline === wantGtc &&
      state.fluid === hop.fluid &&
      tierOk &&
      state.intensity === hop.intensity,
      `2b [${vp.tag} → ${hop.path}] · client parity matches table (rail=${state.railCount}, gtc=${JSON.stringify(state.shellGtcInline)}, fluid=${state.fluid}, ps=${state.psCount}/${state.psTier}, intensity=${state.intensity}, folder=${state.folder || 'none'}${hop.folder ? `, its picture fills the window under the header=${state.fills}` : ''}, layers of the old background=${state.behind})`,
    );
    const [time, , ...rest] = state.foot;
    R.ok(state.end === `true,${hop.path !== '/__nope__'}` && /^UTC \d\d:\d\d$/.test(time) && rest.join(' | ') === FOOT,
      `2c [${vp.tag} → ${hop.path}] · the page ends with ${hop.path === '/__nope__' ? 'the foot' : 'the door and the foot'}, which has the time, the state of the feeds, the release and the pages about the site`, `${state.end}; ${state.foot.join(' | ')}; want ${FOOT}`);
  }

  // Planted control: full page.goto produces brand new nodes (tags absent)
  await page.goto(BASE + Routes.FUTURE, { waitUntil: 'domcontentloaded' });
  await waitRouteReady(page, Routes.FUTURE);
  const ctrl = await page.evaluate(() => {
    const ref = window.__SHELL_NODES__;
    const els = [
      document.querySelector('.n-head'),
      document.querySelector('.n-bar'),
      document.querySelector('.art'),
      document.getElementById('main'),
    ];
    return {
      refAbsent: ref === undefined,
      tagsAbsent: els.every((el) => el && el.__shellTag === undefined),
    };
  });
  R.ok(ctrl.refAbsent && ctrl.tagsAbsent,
    `1c CONTROL [${vp.tag}] · full page.goto produces NEW chrome nodes (refAbsent=${ctrl.refAbsent}, tagsAbsent=${ctrl.tagsAbsent})`);

  await ctx.close();
}

/* ═══════════════════════════════════════════════════════════════════════════
 * §3 · lazy route loading INSIDE persistent chrome (1440 & 390 + control)
 * ═══════════════════════════════════════════════════════════════════════════ */
R.group('§3 · lazy route loads inside persistent chrome (2,000 ms delay)');
const readChromeCounts = () => {
  const ref = window.__SHELL_NODES__ || {};
  const heads = document.querySelectorAll('.n-head');
  const bars = document.querySelectorAll('.n-bar');
  const mains = document.querySelectorAll('main#main');
  const art = document.querySelector('.art');
  return {
    heads: heads.length,
    bars: bars.length,
    mains: mains.length,
    ends: [...document.querySelectorAll('.n-door, .n-foot')].filter((e) => e.checkVisibility()).length,
    sameHead: heads[0] === ref.head,
    sameBar: bars[0] === ref.bar,
    sameArt: art === ref.art,
    sameMain: mains[0] === ref.main,
    mainText: (mains[0]?.textContent || '').trim(),
    titles: document.querySelectorAll('#page-title').length,
  };
};

/** The script of the page that stands at an address: its folder's, or the old page's. */
const scriptOf = (path, name) => `**/assets/${folderAt(path) ? `${folderAt(path).id}-page` : name}-*.js`;

for (const vp of VIEWPORTS) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  const page = await ctx.newPage();

  // Delay the page's own script by 2,000 ms before navigating
  let delayedHits = 0;
  await page.route(scriptOf(Routes.ABOUT_SITE, 'SitePage'), async (route) => {
    delayedHits++;
    await new Promise((r) => setTimeout(r, 2000));
    await route.continue();
  });

  await page.goto(BASE + Routes.HOME, { waitUntil: 'domcontentloaded' });
  await waitRouteReady(page, Routes.HOME);
  await page.evaluate(() => {
    window.__SHELL_NODES__ = {
      head: document.querySelector('.n-head'),
      bar: document.querySelector('.n-bar'),
      art: document.querySelector('.art'),
      main: document.getElementById('main'),
    };
  });

  await clickNavLink(page, Routes.ABOUT_SITE);
  // Wait for the loading fallback to appear inside #main during the 2,000 ms delay
  await soft(page.waitForFunction(
    () => (document.querySelector('main#main')?.textContent || '').includes('loading…'),
    null,
    { timeout: 3000 },
  ));

  const mid = await page.evaluate(readChromeCounts);
  R.ok(
    mid.heads === 1 && mid.bars === 1 && mid.mains === 1 && mid.ends === 0 &&
    mid.sameHead && mid.sameBar && mid.sameArt && mid.sameMain,
    `3a [${vp.tag}] · during 2,000 ms lazy load: 1 header/bar/main, all 4 chrome nodes unchanged, and neither door nor foot (hits=${delayedHits}, counts=${mid.heads}/${mid.bars}/${mid.mains}/${mid.ends})`,
  );
  R.ok(mid.mainText.includes('loading…'),
    `3b [${vp.tag}] · during lazy load: #main shows "loading…" fallback (got ${JSON.stringify(mid.mainText.slice(0, 40))})`);

  // Wait for the delayed chunk to commit
  await waitRouteReady(page, Routes.ABOUT_SITE, 15000);
  const done = await page.evaluate(readChromeCounts);
  R.ok(done.titles === 1 && !done.mainText.includes('loading…') && done.ends === 2 && done.sameMain && done.sameHead,
    `3c [${vp.tag}] · after chunk resolves: #page-title present (${done.titles}), fallback gone, door and foot there (${done.ends}), chrome unchanged`);

  // Planted control: injecting a cloned header trips the exact same reader
  await page.evaluate(() => {
    const clone = document.querySelector('.n-head').cloneNode(true);
    clone.id = '__shell-ctrl-head';
    document.body.appendChild(clone);
  });
  const ctrl = await page.evaluate(readChromeCounts);
  await page.evaluate(() => document.getElementById('__shell-ctrl-head')?.remove());
  R.ok(ctrl.heads === 2,
    `3d CONTROL [${vp.tag}] · double-chrome clone goes RED through the same reader (headers=${ctrl.heads})`);

  await ctx.close();
}

/* ═══════════════════════════════════════════════════════════════════════════
 * §4 · scroll restore + focus with a slow 2,000 ms chunk (1440 & 390)
 * ═══════════════════════════════════════════════════════════════════════════ */
R.group('§4 · scroll restore + focus with a slow 2,000 ms chunk');
for (const vp of VIEWPORTS) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  const page = await ctx.newPage();

  await page.route(scriptOf(Routes.ABOUT_TERMS, 'TermsPage'), async (route) => {
    await new Promise((r) => setTimeout(r, 2000));
    await route.continue();
  });

  await page.goto(BASE + Routes.LEARN, { waitUntil: 'domcontentloaded' });
  await waitRouteReady(page, Routes.LEARN);
  await page.waitForTimeout(300);

  const scrollerKind = vp.width > 720 ? 'main' : 'doc';
  const extent = await page.evaluate((kind) => {
    const el = kind === 'main' ? document.querySelector('main.main') : document.scrollingElement;
    return el ? el.scrollHeight - el.clientHeight : 0;
  }, scrollerKind);
  R.ok(extent >= 300, `4a [${vp.tag}] · /learn ${scrollerKind} scroller is scrollable (max=${extent}px)`);

  const targetY = Math.min(400, Math.floor(extent * 0.6));
  await page.evaluate(([kind, y]) => {
    const el = kind === 'main' ? document.querySelector('main.main') : document.scrollingElement;
    if (el) el.scrollTop = y;
  }, [scrollerKind, targetY]);
  await page.waitForTimeout(150); // allow rAF-coalesced save to commit

  const parked = await page.evaluate((kind) => {
    const el = kind === 'main' ? document.querySelector('main.main') : document.scrollingElement;
    return el ? el.scrollTop : -1;
  }, scrollerKind);
  R.ok(Math.abs(parked - targetY) <= 1, `4b [${vp.tag}] · parked /learn scroll at ${targetY}px (got ${parked}px)`);

  // Start frame counter to prove >12 frames elapsed during chunk load
  await page.evaluate(() => {
    window.__SHELL_FRAMES__ = 0;
    window.__SHELL_COUNTING__ = true;
    const step = () => {
      if (!window.__SHELL_COUNTING__) return;
      window.__SHELL_FRAMES__++;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  await clickNavLink(page, Routes.ABOUT_TERMS);
  await page.waitForTimeout(350);

  // While suspended, RouteChrome inside <Suspense> must NOT have committed for /about/terms yet
  const midDebug = await page.evaluate(() => ({
    pathname: location.pathname,
    debugPath: window.__XMR_NAV_DEBUG__?.pathname ?? null,
    suspended: (document.querySelector('main#main')?.textContent || '').includes('loading…'),
  }));
  R.ok(midDebug.suspended && midDebug.debugPath === Routes.LEARN,
    `4c [${vp.tag}] · while delayed: <RouteChrome/> stays suspended with the page (suspended=${midDebug.suspended}, debugPath=${midDebug.debugPath})`);

  await waitRouteReady(page, Routes.ABOUT_TERMS, 15000);
  await page.waitForTimeout(200);
  const afterTerms = await page.evaluate(() => {
    window.__SHELL_COUNTING__ = false;
    return {
      frames: window.__SHELL_FRAMES__,
      activeId: document.activeElement?.id ?? null,
      titles: document.querySelectorAll('#page-title').length,
      debug: window.__XMR_NAV_DEBUG__ ?? null,
    };
  });
  R.ok(afterTerms.frames > 12,
    `4d CONTROL [${vp.tag}] · delay was real: ${afterTerms.frames} animation frames elapsed before commit (need >12)`);
  R.ok(afterTerms.activeId === 'main' && afterTerms.titles === 1 && afterTerms.debug?.pathname === Routes.ABOUT_TERMS && afterTerms.debug?.decision === 'top',
    `4e [${vp.tag}] · after slow commit on ${Routes.ABOUT_TERMS}: focus=#${afterTerms.activeId}, #page-title=${afterTerms.titles}, decision=${afterTerms.debug?.decision}`);

  // Go back to /learn and verify restore within 1px + focus + 1 #page-title
  await page.goBack();
  await waitRouteReady(page, Routes.LEARN, 15000);
  await page.waitForTimeout(400);
  const back = await page.evaluate((kind) => {
    const el = kind === 'main' ? document.querySelector('main.main') : document.scrollingElement;
    return {
      path: location.pathname,
      scrollTop: el ? el.scrollTop : -1,
      activeId: document.activeElement?.id ?? null,
      titles: document.querySelectorAll('#page-title').length,
      debug: window.__XMR_NAV_DEBUG__ ?? null,
    };
  }, scrollerKind);
  R.ok(
    back.path === Routes.LEARN &&
    back.debug?.decision === 'restore' &&
    Math.abs(back.scrollTop - targetY) <= 1,
    `4f [${vp.tag}] · Back restored /learn scroll within 1px (got ${back.scrollTop}px vs ${targetY}px, decision=${back.debug?.decision})`,
  );
  R.ok(back.activeId === 'main' && back.titles === 1,
    `4g [${vp.tag}] · Back focused #main (got #${back.activeId}) with 1 #page-title (got ${back.titles})`);

  await ctx.close();
}

/* §5 · RETIRED with the pill (XMRIRISH-20261226-55): ten assertions on the mark
 * that slid from one menu to the next. The line under the open word is a part
 * of that word and does not slide. That the header is the same node on every
 * page is 1b, and that the right word is marked is verify-nav §17. */

/* ═══════════════════════════════════════════════════════════════════════════
 * §6 · ColdBoot handoff cleanup on persistent #main (rawNewContext, splash ON)
 * ═══════════════════════════════════════════════════════════════════════════ */
R.group('§6 · ColdBoot handoff clears #main inline styles on interruption and completion');
for (const vp of VIEWPORTS) {
  // 6a: Interrupted mid-handoff via route change away from /
  {
    const ctx = await rawNewContext({ viewport: { width: vp.width, height: vp.height } });
    // Session flag skips the 5.56s decrypt loop while keeping the real 1,333ms X-ramp handoff
    await ctx.addInitScript(() => {
      try { sessionStorage.setItem('xmrirish.coldboot', '1'); } catch {}
    });
    const page = await ctx.newPage();
    await page.goto(BASE + Routes.HOME, { waitUntil: 'domcontentloaded' });
    const ready = await page.waitForSelector('[data-coldboot-console="ready"]', { timeout: 15000 }).then(() => true, () => false);
    R.ok(ready, `6a [${vp.tag}] · ColdBoot console mounted on un-bypassed cold /`);

    await page.evaluate(() => { window.__CB_MAIN__ = document.getElementById('main'); });
    await page.keyboard.press('Enter');

    // Positive precondition: prove applyHandoffFrame actually wrote inline styles onto #main
    const wroteStyles = await page.waitForFunction(() => {
      const m = document.getElementById('main');
      return !!m && (m.style.opacity !== '' || m.style.transform !== '' || m.style.filter !== '');
    }, null, { timeout: 5000 }).then(() => true, () => false);
    R.ok(wroteStyles, `6b [${vp.tag}] · precondition: ColdBoot handoff actively styled #main before interruption`);

    // Navigate away mid-handoff via real client link click above the z-index:1000 ColdBoot overlay
    await page.evaluate((to) => {
      const a = document.createElement('a');
      a.id = '__cb-escape-link';
      a.href = to;
      a.textContent = 'escape';
      a.style.cssText = 'position:fixed;top:0;left:0;z-index:99999;padding:4px;';
      document.body.appendChild(a);
    }, Routes.LIVE_MEMPOOL);
    await page.click('#__cb-escape-link');
    await page.evaluate(() => document.getElementById('__cb-escape-link')?.remove());
    await soft(page.waitForFunction(() => location.pathname === Routes.LIVE_MEMPOOL, null, { timeout: 10000 }));
    await page.waitForTimeout(300);

    const afterInterrupt = await page.evaluate(() => {
      const m = document.getElementById('main');
      return {
        path: location.pathname,
        sameMain: m === window.__CB_MAIN__,
        splashes: document.querySelectorAll('[data-coldboot]').length,
        opacity: m?.style.opacity ?? null,
        transform: m?.style.transform ?? null,
        filter: m?.style.filter ?? null,
      };
    });
    R.ok(
      afterInterrupt.path === Routes.LIVE_MEMPOOL &&
      afterInterrupt.sameMain &&
      afterInterrupt.splashes === 0 &&
      afterInterrupt.opacity === '' &&
      afterInterrupt.transform === '' &&
      afterInterrupt.filter === '',
      `6c [${vp.tag}] · interrupted mid-handoff cleared all #main inline styles on persistent #main (sameMain=${afterInterrupt.sameMain}, splashes=${afterInterrupt.splashes}, style=${JSON.stringify({ op: afterInterrupt.opacity, tf: afterInterrupt.transform, fl: afterInterrupt.filter })})`,
    );
    await ctx.close();
  }

  // 6b: Normal handoff completion on /
  {
    const ctx = await rawNewContext({ viewport: { width: vp.width, height: vp.height } });
    await ctx.addInitScript(() => {
      try { sessionStorage.setItem('xmrirish.coldboot', '1'); } catch {}
    });
    const page = await ctx.newPage();
    await page.goto(BASE + Routes.HOME, { waitUntil: 'domcontentloaded' });
    await soft(page.waitForSelector('[data-coldboot-console="ready"]', { timeout: 15000 }));
    await page.keyboard.press('Enter');
    await soft(page.waitForFunction(() => document.querySelectorAll('[data-coldboot]').length === 0, null, { timeout: 8000 }));
    await page.waitForTimeout(200);

    const afterNormal = await page.evaluate(() => {
      const m = document.getElementById('main');
      return {
        splashes: document.querySelectorAll('[data-coldboot]').length,
        opacity: m?.style.opacity ?? null,
        transform: m?.style.transform ?? null,
        filter: m?.style.filter ?? null,
      };
    });
    R.ok(
      afterNormal.splashes === 0 &&
      afterNormal.opacity === '' &&
      afterNormal.transform === '' &&
      afterNormal.filter === '',
      `6d [${vp.tag}] · normal ColdBoot handoff ends with zero inline styles on #main`,
    );
    await ctx.close();
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * §7 · REDIRECTS stay outside the layout route (MutationObserver from paint 0)
 * ═══════════════════════════════════════════════════════════════════════════ */
R.group('§7 · REDIRECTS never paint chrome on the redirect source route');
{
  const pair = REDIRECTS.find((r) => r.from === '/mempool') || REDIRECTS[0];
  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    await ctx.addInitScript(() => {
      window.__REACT_CHROME_PATHS__ = [];
      const hasChrome = (n) => {
        if (!(n instanceof Element)) return false;
        return n.matches('.n-head, .n-foot, main#main') || !!n.querySelector('.n-head, .n-foot, main#main');
      };
      // Observe from first paint; record React-mounted chrome (data-boot="ok"
      // is stamped right before createRoot().render() in main.tsx, separating
      // React mounts from serve-dist's static dist/index.html SPA fallback).
      const mo = new MutationObserver((muts) => {
        if (document.documentElement.dataset.boot !== 'ok') return;
        for (const m of muts) {
          for (const n of m.addedNodes) {
            if (hasChrome(n)) window.__REACT_CHROME_PATHS__.push(location.pathname);
          }
        }
      });
      mo.observe(document, { childList: true, subtree: true });
    });
    const page = await ctx.newPage();
    // X8: serve-dist now mirrors vercel.json's HTTP 301 for /mempool, which
    // would redirect before React loads and leave client <RedirectTo> untested.
    // Fulfill dist/index.html on this single request so §7 still exercises the
    // client-side <RedirectTo> route directly outside <SiteLayout>.
    const indexShell = readFileSync(join(DIST_DIR, 'index.html'), 'utf8');
    await page.route(BASE + pair.from, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: indexShell }));
    await page.goto(BASE + pair.from, { waitUntil: 'domcontentloaded' });
    await waitRouteReady(page, pair.to, 15000);

    const res = await page.evaluate((srcPath) => ({
      finalPath: location.pathname,
      heads: document.querySelectorAll('.n-head').length,
      footers: document.querySelectorAll('.n-foot').length,
      mains: document.querySelectorAll('main#main').length,
      chromePaths: window.__REACT_CHROME_PATHS__ || [],
      onSource: (window.__REACT_CHROME_PATHS__ || []).filter((p) => p === srcPath).length,
    }), pair.from);

    R.ok(
      res.finalPath === pair.to && res.heads === 1 && res.footers === 1 && res.mains === 1,
      `7a [${vp.tag}] · ${pair.from} redirected to ${res.finalPath} with 1 header/foot/main`,
    );
    R.ok(res.chromePaths.length >= 1,
      `7b [${vp.tag}] · MutationObserver floor: observed ${res.chromePaths.length} React chrome mount(s) (non-vacuous)`);
    R.ok(res.onSource === 0,
      `7c [${vp.tag}] · zero React chrome painted while pathname was ${pair.from} (observed paths: ${[...new Set(res.chromePaths)].join(', ')})`);
    await ctx.close();
  }
}

/* §8 · RETIRED with the switch it looked at (XMRIRISH-20261226-55). `phoneBar`
 * in routes/shell.ts let a page keep the site's bar away and draw one of its
 * own. No page ever did. The bar is the header's now, on every page (0b, 1b). */

await browser.close();
process.exit(R.finish());
