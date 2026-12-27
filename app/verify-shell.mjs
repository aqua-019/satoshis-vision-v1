#!/usr/bin/env node
/**
 * verify-shell.mjs — D0721 persistent layout route gate.
 *
 * Verifies that SiteLayout mounts the site chrome (ArtBackground, skip link,
 * NavTop, ChromeStatus, NetRail, `<main id="main">`, Footer) ONCE and keeps
 * those exact DOM nodes mounted across client navigation while swapping only
 * `#main`'s content:
 *
 *   §0  Static prerender audit over all 29 dist/<route>/index.html files (+ 3 controls)
 *   §1  Chrome persistence across ≥6 real nav-link hops at 1440 & 390 (+ reload control)
 *   §2  Route-table parity after CLIENT navigation (rail, fluid, tier, intensity)
 *   §3  Lazy route loading INSIDE persistent chrome with 2,000 ms delay (+ double-chrome control)
 *   §4  Scroll restore + focus with 2,000 ms delayed chunk (+ >12-frame delay proof)
 *   §5  #pill CSSTransition on transform under normal motion, instant under reduce (+ same-node control)
 *   §6  ColdBoot handoff style cleanup on persistent #main (interrupted mid-handoff + normal)
 *   §7  REDIRECTS stay outside the layout route (no chrome painted on redirect source)
 *
 * Run from app/: node verify-shell.mjs (against serve-dist on :4173).
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  BASE,
  launchChromium,
  makeReporter,
  coldBootOffBrowser,
  assertColdBootBypassed,
} from './verify-lib.mjs';
import { R as Routes, REDIRECTS } from './scripts/routes.mjs';
import { folderAt } from './scripts/folders.mjs';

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
  const topbars = (html.match(/<div\b[^>]*\bclass="[^"]*\btopbar\b/g) || []).length;
  const footers = (html.match(/<div\b[^>]*\bclass="[^"]*\bfooter-tele\b/g) || []).length;
  const rails = (html.match(/<aside\b[^>]*\bclass="[^"]*\brail\b/g) || []).length;
  const fluid = /<main\b[^>]*\bclass="[^"]*\bmain--fluid\b/.test(html);
  const intensity = (html.match(/<div\b[^>]*\bclass="[^"]*\bart\b[^"]*"[^>]*\bdata-intensity="([^"]+)"/) || [])[1] ?? null;
  const suspended = SUSPENDED_RE.test(rootHtml);
  const folder = [...html.matchAll(/ data-v7-page="(\w+)"/g)].map((m) => m[1]).join();
  const wantFolder = folderAt(route === '/404' ? '*' : route)?.id ?? '';

  const wantRail = RAIL_ROUTES.has(route) ? 1 : 0;
  const wantFluid = FLUID_ROUTES.has(route);
  const wantIntensity = BUSY_ROUTES.has(route) ? 'busy' : 'calm';

  const reasons = [];
  if (mains !== 1) reasons.push(`main#main=${mains} (want 1)`);
  if (topbars !== 1) reasons.push(`.topbar=${topbars} (want 1)`);
  if (footers !== 1) reasons.push(`.footer-tele=${footers} (want 1)`);
  if (rails !== wantRail) reasons.push(`.rail=${rails} (want ${wantRail})`);
  if (fluid !== wantFluid) reasons.push(`main--fluid=${fluid} (want ${wantFluid})`);
  if (intensity !== wantIntensity) reasons.push(`data-intensity=${intensity} (want ${wantIntensity})`);
  if (suspended) reasons.push('SUSPENDED_RE matched');
  if (folder !== wantFolder) reasons.push(`data-v7-page=${folder || 'none'} (want ${wantFolder || 'none'})`);
  return { ok: reasons.length === 0, reasons, mains, topbars, footers, rails, fluid, intensity, suspended };
}

/* ═══════════════════════════════════════════════════════════════════════════
 * §0 · static prerender audit (28 dist/<route>/index.html files + 404.html + controls)
 * ═══════════════════════════════════════════════════════════════════════════ */
R.group('§0 · prerendered HTML chrome parity (static, 28 routes + 404.html)');
{
  const files = existsSync(DIST_DIR) ? walkIndexHtml(DIST_DIR).sort() : [];
  R.ok(files.length === 28, `0a · found ${files.length} prerendered dist/**/index.html files (expected 28)`);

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
    `0b · all ${files.length} prerendered routes have 1 main#main, 1 .topbar, 1 .footer-tele, exact rail/fluid/intensity, and 0 suspended text`,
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

const SECTION_FOR_HREF = (href) => {
  if (href === Routes.LIVE_MEMPOOL) return 'Mempool';
  if (href === Routes.MARKETS_THESIS) return 'Learn';
  if (href.startsWith('/live/')) return 'Live';
  if (href.startsWith('/monero') || href.startsWith('/learn')) return 'Learn';
  if (href === Routes.FUTURE || href === Routes.FUTURE_TREE || href.startsWith('/future/protocol')) return 'Updates';
  if (href.startsWith('/operate/')) return 'Operate';
  if (href.startsWith('/about/')) return 'Footer';
  return null;
};

async function clickNavLink(page, width, href) {
  if (href === Routes.HOME) {
    await page.click('a.brand');
    return;
  }
  const section = SECTION_FOR_HREF(href);
  if (!section) {
    // NotFound or non-IA path: click a real in-app anchor so NavTransitions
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
    return;
  }
  if (section === 'Footer') {
    // About pages live in the persistent .footer-tele strip; focus with
    // preventScroll + Enter so Playwright never scrolls document.scrollingElement
    // at 390px before navigation (preserving parked scroll positions in §4).
    const focused = await page.evaluate((to) => {
      const a = document.querySelector(`.footer-tele a[href="${to}"]`);
      if (!a) return false;
      a.focus({ preventScroll: true });
      return document.activeElement === a;
    }, href);
    if (!focused) throw new Error(`clickNavLink: missing .footer-tele link for ${href}`);
    await page.keyboard.press('Enter');
    return;
  }
  if (section === 'Mempool') {
    if (width > 720) {
      await page.locator(`nav.nav-main a.navitem[href="${href}"]`).first().click();
    } else {
      await page.locator(`a.tabbar-item[href="${href}"]`).first().click();
    }
    return;
  }

  if (width > 720) {
    const sel = `#nav-dd-panel.on a[href="${href}"]`;
    const isVis = () => page.locator(sel).first().waitFor({ state: 'visible', timeout: 800 }).then(() => true, () => false);
    if (!(await isVis())) {
      const btn = page.locator('nav.nav-main button.navitem', { hasText: new RegExp(`^${section}`, 'i') }).first();
      await btn.focus();
      await page.keyboard.press('ArrowDown');
      if (!(await isVis())) {
        // Fallback: scan all navitems
        const items = page.locator('nav.nav-main button.navitem');
        const n = await items.count();
        for (let i = 0; i < n; i++) {
          await items.nth(i).focus();
          await page.keyboard.press('ArrowDown');
          if (await isVis()) break;
          await page.keyboard.press('Escape');
        }
      }
    }
    await page.locator(sel).first().click();
  } else {
    const tab = page.locator('a.tabbar-item', { hasText: new RegExp(`^${section}$`, 'i') }).first();
    await tab.click();
    const link = page.locator(`[role="dialog"] a[href="${href}"]`).first();
    await link.waitFor({ state: 'visible', timeout: 8000 });
    await link.click();
  }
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

/** What the bottom bar says after the feed's state. The mempool page has HEIGHT, HASH and MEMPOOL in its own strip, and it alone. */
const BAR = (path) => (path.startsWith(Routes.LIVE_MEMPOOL) ? 'TXS RING FORK UTC ABOUT SOURCES TERMS ©2026' : 'HEIGHT HASH TXS MEMPOOL RING FORK UTC ABOUT SOURCES TERMS ©2026');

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
      topbar: document.querySelector('.topbar'),
      footer: document.querySelector('.footer-tele'),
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
  R.ok(tagged.found, `1a [${vp.tag}] · tagged all 4 chrome roots (.topbar, .footer-tele, .art, #main) on /`);
  R.ok(!tagged.rail && !tagged.fluid && tagged.tier === 'wide' && tagged.intensity === 'busy',
    `2a [${vp.tag}] · / initial chrome matches table (rail=${tagged.rail}, fluid=${tagged.fluid}, tier=${tagged.tier}, intensity=${tagged.intensity})`);

  for (const hop of HOPS) {
    await clickNavLink(page, vp.width, hop.path);
    await waitRouteReady(page, hop.path);

    const state = await page.evaluate(() => {
      const ref = window.__SHELL_NODES__ || {};
      const topbar = document.querySelector('.topbar');
      const footer = document.querySelector('.footer-tele');
      const art = document.querySelector('.art');
      const main = document.getElementById('main');
      const shell = document.querySelector('.shell');
      const shells = document.querySelectorAll('.page-shell');
      return {
        path: location.pathname,
        sameTopbar: topbar === ref.topbar && topbar?.__shellTag === 'tagged-topbar',
        sameFooter: footer === ref.footer && footer?.__shellTag === 'tagged-footer',
        sameArt: art === ref.art && art?.__shellTag === 'tagged-art',
        sameMain: main === ref.main && main?.__shellTag === 'tagged-main',
        railCount: document.querySelectorAll('.shell > .rail').length,
        shellGtcInline: shell ? shell.style.gridTemplateColumns : null,
        fluid: !!main?.classList.contains('main--fluid'),
        psCount: shells.length,
        psTier: shells.length === 1 ? shells[0].getAttribute('data-w') : null,
        intensity: art?.getAttribute('data-intensity') ?? null,
        folder: [...document.querySelectorAll('[data-v7-page]')].map((e) => e.dataset.v7Page).join(),
        behind: document.querySelectorAll('.art-canvas, #bg-plates, #bg-fx, #bg-grain').length,
        wide: Math.abs((main?.getBoundingClientRect().width ?? 0) - (shell?.getBoundingClientRect().width ?? -9)) <= 1,
        bar: [...(footer?.children ?? [])].slice(1).map((e) => e.textContent.split(' ')[0]).join(' '),
      };
    });

    const allSame = state.sameTopbar && state.sameFooter && state.sameArt && state.sameMain;
    R.ok(state.path === hop.path && allSame,
      `1b [${vp.tag} → ${hop.path}] · all 4 chrome nodes persisted (topbar=${state.sameTopbar}, footer=${state.sameFooter}, art=${state.sameArt}, main=${state.sameMain})`);

    const wantRailCount = hop.rail ? 1 : 0;
    const wantGtc = hop.rail ? '' : '1fr';
    const tierOk = hop.folder ? state.psCount === 0 && state.folder === hop.folder && state.behind === 0 && state.wide
      : state.folder === '' && state.behind > 0 && (hop.tier === 'fluid' ? state.psCount === 0 : (state.psCount === 1 && state.psTier === hop.tier));
    R.ok(
      state.railCount === wantRailCount &&
      state.shellGtcInline === wantGtc &&
      state.fluid === hop.fluid &&
      tierOk &&
      state.intensity === hop.intensity,
      `2b [${vp.tag} → ${hop.path}] · client parity matches table (rail=${state.railCount}, gtc=${JSON.stringify(state.shellGtcInline)}, fluid=${state.fluid}, ps=${state.psCount}/${state.psTier}, intensity=${state.intensity}, folder=${state.folder || 'none'}, layers of the old background=${state.behind})`,
    );
    R.ok(state.bar === BAR(hop.path), `2c [${vp.tag} → ${hop.path}] · the bottom bar has, after the feed's state: ${state.bar}`, `want ${BAR(hop.path)}`);
  }

  // Planted control: full page.goto produces brand new nodes (tags absent)
  await page.goto(BASE + Routes.FUTURE, { waitUntil: 'domcontentloaded' });
  await waitRouteReady(page, Routes.FUTURE);
  const ctrl = await page.evaluate(() => {
    const ref = window.__SHELL_NODES__;
    const els = [
      document.querySelector('.topbar'),
      document.querySelector('.footer-tele'),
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
  const topbars = document.querySelectorAll('.topbar');
  const footers = document.querySelectorAll('.footer-tele');
  const mains = document.querySelectorAll('main#main');
  const art = document.querySelector('.art');
  return {
    topbars: topbars.length,
    footers: footers.length,
    mains: mains.length,
    sameTopbar: topbars[0] === ref.topbar,
    sameFooter: footers[0] === ref.footer,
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
      topbar: document.querySelector('.topbar'),
      footer: document.querySelector('.footer-tele'),
      art: document.querySelector('.art'),
      main: document.getElementById('main'),
    };
  });

  await clickNavLink(page, vp.width, Routes.ABOUT_SITE);
  // Wait for the loading fallback to appear inside #main during the 2,000 ms delay
  await soft(page.waitForFunction(
    () => (document.querySelector('main#main')?.textContent || '').includes('loading…'),
    null,
    { timeout: 3000 },
  ));

  const mid = await page.evaluate(readChromeCounts);
  R.ok(
    mid.topbars === 1 && mid.footers === 1 && mid.mains === 1 &&
    mid.sameTopbar && mid.sameFooter && mid.sameArt && mid.sameMain,
    `3a [${vp.tag}] · during 2,000 ms lazy load: 1 nav/footer/main and all 4 chrome nodes unchanged (hits=${delayedHits}, counts=${mid.topbars}/${mid.footers}/${mid.mains})`,
  );
  R.ok(mid.mainText.includes('loading…'),
    `3b [${vp.tag}] · during lazy load: #main shows "loading…" fallback (got ${JSON.stringify(mid.mainText.slice(0, 40))})`);

  // Wait for the delayed chunk to commit
  await waitRouteReady(page, Routes.ABOUT_SITE, 15000);
  const done = await page.evaluate(readChromeCounts);
  R.ok(done.titles === 1 && !done.mainText.includes('loading…') && done.sameMain && done.sameTopbar,
    `3c [${vp.tag}] · after chunk resolves: #page-title present (${done.titles}), fallback gone, chrome unchanged`);

  // Planted control: injecting a cloned .topbar trips the exact same reader
  await page.evaluate(() => {
    const clone = document.querySelector('.topbar').cloneNode(true);
    clone.id = '__shell-ctrl-topbar';
    document.body.appendChild(clone);
  });
  const ctrl = await page.evaluate(readChromeCounts);
  await page.evaluate(() => document.getElementById('__shell-ctrl-topbar')?.remove());
  R.ok(ctrl.topbars === 2,
    `3d CONTROL [${vp.tag}] · double-chrome clone goes RED through the same reader (topbars=${ctrl.topbars})`);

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

  await clickNavLink(page, vp.width, Routes.ABOUT_TERMS);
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

/* ═══════════════════════════════════════════════════════════════════════════
 * §5 · #pill sliding transition (1440: normal motion vs reduced motion)
 * ═══════════════════════════════════════════════════════════════════════════ */
R.group('§5 · #pill slides via CSSTransition on persistent NavTop');
for (const reducedMotion of ['no-preference', 'reduce']) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion });
  const page = await ctx.newPage();
  await page.goto(BASE + Routes.LIVE_MEMPOOL, { waitUntil: 'domcontentloaded' });
  await waitRouteReady(page, Routes.LIVE_MEMPOOL);
  await page.waitForTimeout(450);

  const before = await page.evaluate(() => {
    const pill = document.getElementById('pill');
    window.__PILL_NODE__ = pill;
    return pill ? { left: pill.getBoundingClientRect().left, width: pill.getBoundingClientRect().width } : null;
  });
  R.ok(before !== null && before.width > 20, `5a [${reducedMotion}] · #pill initialised on Mempool (width=${before?.width?.toFixed(1)}px)`);

  // Click top-level "Learn" nav button directly (navigates to /learn via NavTop)
  await page.locator('nav.nav-main button.navitem', { hasText: /^Learn/i }).first().click();

  // Sample #pill animations immediately on the next frame (during the 300ms --d-3 transition)
  const midAnim = await page.evaluate(() => new Promise((resolve) => {
    requestAnimationFrame(() => {
      const pill = document.getElementById('pill');
      const anims = pill ? pill.getAnimations() : [];
      resolve({
        sameNode: pill === window.__PILL_NODE__,
        runningTransform: anims.some((a) => a.transitionProperty === 'transform' && a.playState === 'running'),
        runningCount: anims.filter((a) => a.playState === 'running').length,
      });
    });
  }));

  if (reducedMotion === 'no-preference') {
    R.ok(midAnim.runningTransform, `5b [no-preference] · #pill has a running CSSTransition on transform mid-flight (running=${midAnim.runningCount})`);
  } else {
    R.ok(midAnim.runningCount === 0, `5b [reduce] · #pill has 0 running animations under reduced motion (got ${midAnim.runningCount})`);
  }

  await page.waitForTimeout(550);
  const after = await page.evaluate(() => {
    const pill = document.getElementById('pill');
    const active = document.querySelector('nav.nav-main .navitem[aria-current="page"]');
    const pr = pill?.getBoundingClientRect();
    const ar = active?.getBoundingClientRect();
    return {
      sameNode: pill === window.__PILL_NODE__,
      pillLeft: pr?.left ?? null,
      pillWidth: pr?.width ?? null,
      activeLeft: ar?.left ?? null,
      activeWidth: ar?.width ?? null,
    };
  });
  R.ok(after.sameNode && midAnim.sameNode,
    `5c CONTROL [${reducedMotion}] · #pill is the SAME DOM node before, during, and after navigation`);
  const leftDiff = after.pillLeft !== null && after.activeLeft !== null ? Math.abs(after.pillLeft - after.activeLeft) : 999;
  const widthDiff = after.pillWidth !== null && after.activeWidth !== null ? Math.abs(after.pillWidth - after.activeWidth) : 999;
  R.ok(leftDiff <= 1 && widthDiff <= 1,
    `5d [${reducedMotion}] · #pill landed within 1px of active navitem (Δleft=${leftDiff.toFixed(2)}px, Δwidth=${widthDiff.toFixed(2)}px)`);

  await ctx.close();
}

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
        return n.matches('.topbar, .footer-tele, main#main') || !!n.querySelector('.topbar, .footer-tele, main#main');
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
      topbars: document.querySelectorAll('.topbar').length,
      footers: document.querySelectorAll('.footer-tele').length,
      mains: document.querySelectorAll('main#main').length,
      chromePaths: window.__REACT_CHROME_PATHS__ || [],
      onSource: (window.__REACT_CHROME_PATHS__ || []).filter((p) => p === srcPath).length,
    }), pair.from);

    R.ok(
      res.finalPath === pair.to && res.topbars === 1 && res.footers === 1 && res.mains === 1,
      `7a [${vp.tag}] · ${pair.from} redirected to ${res.finalPath} with 1 nav/footer/main`,
    );
    R.ok(res.chromePaths.length >= 1,
      `7b [${vp.tag}] · MutationObserver floor: observed ${res.chromePaths.length} React chrome mount(s) (non-vacuous)`);
    R.ok(res.onSource === 0,
      `7c [${vp.tag}] · zero React chrome painted while pathname was ${pair.from} (observed paths: ${[...new Set(res.chromePaths)].join(', ')})`);
    await ctx.close();
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * §8 · phoneBar switch contract (-10 §3.4: all current routes default "site")
 * ═══════════════════════════════════════════════════════════════════════════ */
R.group('§8 · phoneBar switch contract (all current routes are "site")');
{
  const shellMod = await import(pathToFileURL(join(APP_DIR, 'src', 'routes', 'shell.ts')).href);
  const { DEFAULT_SHELL, shellFor } = shellMod;
  R.ok(DEFAULT_SHELL?.phoneBar === 'site',
    `8a · DEFAULT_SHELL.phoneBar defaults to "site" (got ${JSON.stringify(DEFAULT_SHELL?.phoneBar)})`);

  const allRoutes = [
    ...(existsSync(DIST_DIR) ? walkIndexHtml(DIST_DIR).map(routeFromHtmlPath).sort() : []),
    '/live/mempool/tx/0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    '/__nope__',
  ];
  const auditPhoneBars = (list, lookup) => {
    const bad = [];
    for (const r of list) {
      const pb = lookup(r)?.phoneBar;
      if (pb !== 'site') bad.push(`${r}=${pb}`);
    }
    return { ok: bad.length === 0, bad };
  };
  const liveAudit = auditPhoneBars(allRoutes, shellFor);
  R.ok(liveAudit.ok && allRoutes.length === 30,
    `8b · all 28 prerendered routes + tx + NotFound resolve phoneBar="site" (${allRoutes.length} checked)`,
    liveAudit.bad.join(', '));

  // Planted fail-side control: switching one route to "page" trips the exact same auditor
  const ctrl = auditPhoneBars(allRoutes, (r) => (r === Routes.LIVE_MEMPOOL ? { ...shellFor(r), phoneBar: 'page' } : shellFor(r)));
  R.ok(!ctrl.ok && ctrl.bad.includes(`${Routes.LIVE_MEMPOOL}=page`),
    `8c CONTROL · a "page" phoneBar route trips the auditor RED (${ctrl.bad.join(', ')})`);

  const shellSrc = readFileSync(join(APP_DIR, 'src', 'routes', 'shell.ts'), 'utf8');
  R.ok(/phoneBar:\s*PhoneBarKind|"site"\s*\|\s*"page"/.test(shellSrc) && /"page"[\s\S]{0,200}Home/i.test(shellSrc),
    '8d · routes/shell.ts documents the "page" phoneBar contract (must render its own bottom bar with a visible Home control)');

  const layoutSrc = readFileSync(join(APP_DIR, 'src', 'layout', 'SiteLayout.tsx'), 'utf8');
  R.ok(/phoneBar\s*!==\s*["']page["'][\s\S]{0,40}<BottomTabBar/.test(layoutSrc),
    '8e · SiteLayout hides <BottomTabBar /> only for phoneBar === "page"');
}

await browser.close();
process.exit(R.finish());
