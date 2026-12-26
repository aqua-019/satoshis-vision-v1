// verify-site.mjs — DOM gate for /about/site, the site's page about itself. In V7
// that is the page in src/v7/mission: a meadow, what the pages ask for, six
// promises, the generations, the ways to support, and who runs it.
//
//   §1  the static page has the words, and no canvas
//   §5  reduced motion — the still stays, nothing runs, no word is lost
//   §6  CLS, from the still to the moving picture, against this repo's own 0.005
//   §7  every promise names something that is there and says what is claimed
//   §8  the ways to support: links, never a fetch, and no figures
//   §10 the operator's slot is a real anchor or an honest null — never a guess
//   §11 390px
//   §12 section ORDER, and that asking for support is no nag
//
// The clover, the numbers and the days are in verify-p-mission.mjs, the count of
// the requests in verify-origins.mjs.
//
// WHAT WENT WITH THE OLD PAGE, and its subject: §2 to §4 and the checks of the
// overlay in §1, §5, §6 and §11 (the clover that flew over the page as it
// opened, and the small one that stood in it) · §9 (the list of all pages, made
// from nav/ia.ts) · in §12 that support comes second and the list last, and that
// the way to Kuno is bigger than the two others (the three are alike now).
//
// ── NO COLD-BOOT BYPASS HERE, DELIBERATELY — do not "restore" it. ─────────
// verify-peers, verify-superstress and verify-mine carry the identical note and
// the identical reason. verify-coldboot-live §0 audits which gates install the
// bypass against the set its own patterns detect as REACHING `/`. This gate
// never navigates to `/`, holds no array containing '/', names no R.HOME, and
// does not ITERATE the canonical ROUTES — it imports that list purely as a
// membership predicate (`.includes()` in §1), the shape that gate's §0 carves
// out. Installing a bypass this gate does not need reds §0 with "DETECTOR
// STALE". It is also structurally unnecessary: coldboot/gate.ts's predicate
// ends `return pathname === R.HOME`, so the splash cannot reach this route.
//
// BLIND SPOTS (stated, not hidden):
//   — Whether the fundraiser URL is correct or the fund is live. Nothing
//     offline can know that. §8 asserts the anchor, character for character, and
//     that the browser never REQUESTS the host; the destination is an operator
//     check.
//   — Prose QUALITY, and whether the promises are morally sufficient. §7 checks
//     each against what it names. It cannot check that naming that was the right
//     thing to promise.
//
// Run against serve-dist (NOT vite preview — see verify-future.mjs header):
//   npm run build && npm run wait-preview && node verify-site.mjs

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChromium } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';
import { ROUTES } from './scripts/routes.mjs';

const BASE = 'http://localhost:4173';
const __dirname = dirname(fileURLToPath(import.meta.url));
const R = makeReporter('verify-site');

const SITE = '/about/site';
/** This repo's own CLS ceiling, the figure verify-cls judges against. */
const CLS_CEILING = 0.005;

const { browser, engine } = await launchChromium({ gl: true });
R.info(`engine: ${engine}`);

/** The page, once its own script has drawn it. */
async function gotoSite(p) {
  const answer = await p.goto(BASE + SITE, { waitUntil: 'load' });
  await p.waitForSelector('[data-site-section="operator"]', { timeout: 8000 });
  return answer;
}
const moves = (p) => p.waitForSelector('.stage canvas.on', { state: 'attached', timeout: 30_000 });

/* ══ §1 · prerendered, and the words are in the HTML ════════════════════ */
R.group('§1 · the route is prerendered — a JS-off reader gets the page');
{
  R.ok(ROUTES.includes(SITE), `1 · ${SITE} is a registered route`);
  const pre = readFileSync(join(__dirname, 'dist/about/site/index.html'), 'utf8');
  R.ok(pre.length > 4000, `dist/about/site/index.html exists (${pre.length} chars)`);
  const body = pre.replace(/<script[\s\S]*?<\/script>/g, '').replace(/&#x27;/g, "'");
  for (const [what, needle] of [
    ['the title', 'Nothing here <em>is for sale.</em>'],
    ['the clover and its button', 'One of them has four leaves.'],
    ['what the site is for', "xmr.irish exists to make one argument legible: that a transparent ledger is a surveillance ledger, and that Monero's privacy is an architecture rather than a setting."],
    ['what it is', 'It is a teaching tool and a blockchain explorer at the same time — the explanations sit beside the live chain they describe, so a claim on this site can be checked against the numbers on the same screen.'],
    ['the promises', 'Nobody measures you'],
    ['the generations', '22 pages, written by hand.'],
    ['the ways to support', 'Donate XMR · Kuno →'],
    ['the operator', 'no company · no sponsor'],
  ]) {
    R.ok(body.includes(needle), `1 · ${what}: in the prerendered HTML`);
  }
  R.ok(!/<canvas/.test(body), '1 · no canvas is prerendered: a JS-off reader has the still, and no empty box');
}

/* ══ §5 · reduced motion ═══════════════════════════════════════════════ */
R.group('§5 · reduced motion — the still, no loop, nothing lost');
{
  const chars = async (p) => (await p.locator('main.main').innerText()).length;
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), q = await ctx.newPage();
  await gotoSite(q); await moves(q);
  const all = await chars(q);
  await ctx.close();
  const rctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const p = await rctx.newPage(), scripts = [];
  p.on('request', (r) => { if (r.resourceType() === 'script') scripts.push(r.url()); });
  await gotoSite(p);
  await p.waitForLoadState('networkidle').catch(() => {});
  const m = await p.evaluate(() => ({
    canvas: document.querySelectorAll('.stage canvas').length,
    still: [...document.querySelectorAll('.stage img')].filter((i) => i.complete && i.naturalWidth > 0).length,
    running: document.getAnimations().filter((a) => a.playState === 'running').length,
    smil: document.querySelectorAll('animate,animateTransform,animateMotion').length,
  }));
  R.ok(m.still === 1, `5 · the still is on the page (${m.still})`);
  R.ok(m.canvas === 0, `5 · no canvas is laid over it (${m.canvas})`);
  R.ok(!scripts.some((u) => /mission-scene|engine/.test(u)), '5 · neither the engine nor the scene is fetched');
  const n = await chars(p);
  R.ok(n === all && n > 2000, `5 · the reader has every word of the moving page (${n} chars, ${all} there)`);
  R.ok(m.running === 0, `5 · zero running animations (${m.running})`);
  R.ok(m.smil === 0, `5 · no SMIL, which no CSS reduce rule can stop (${m.smil})`);
  await rctx.close();
}

/* ══ §6 · CLS ══════════════════════════════════════════════════════════
   MEASURED, not argued: from the first paint, over the canvas that fades in on
   the still, to the last section. */
R.group('§6 · CLS from the still to the moving picture');
for (const [width, height] of [[1440, 900], [390, 844]]) {
  const cctx = await browser.newContext({ viewport: { width, height } });
  const p = await cctx.newPage();
  await p.addInitScript(() => {
    window.__CLS__ = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.__CLS__ += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await gotoSite(p); await moves(p);
  await p.evaluate(() => document.querySelector('[data-site-section="operator"]').scrollIntoView());
  await p.waitForFunction(() => [...document.querySelectorAll('.dots')].every((d) => d.querySelector('canvas')), null, { timeout: 8000 }).catch(() => {});
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const cls = await p.evaluate(() => window.__CLS__);
  R.ok(cls <= CLS_CEILING, `6 · ${width}: CLS ${cls.toFixed(5)} ≤ ${CLS_CEILING}`);
  await cctx.close();
}

/* ══ §7 · what holds each promise ═══════════════════════════════════════
   The section's whole value is that a reader can go and check it. A promise
   naming a thing that does not exist is worse than none, so each is read off
   the page and checked against the tree and the server's answer — for what it
   says, not merely for being there. */
R.group('§7 · the promises name what exists and say what is claimed');
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage();
  const headers = (await gotoSite(p)).headers();
  const promises = await p.$$eval('[data-site-section="promises"] .prom li', (ls) =>
    ls.map((l) => ({ head: l.querySelector('b').textContent, by: l.querySelector('.num').textContent })));
  await ctx.close();
  const by = (head) => promises.find((q) => q.head === head)?.by ?? '';
  R.ok(promises.length === 6 && promises.every((q) => q.by.length > 5),
    `7 · six promises, and each names what holds it (${promises.length})`, JSON.stringify(promises));

  const csp = headers['content-security-policy'] ?? '';
  R.ok(by('Nobody measures you') === "connect-src 'self'" && csp.split(';').some((d) => d.trim() === "connect-src 'self'"),
    `7 · the page is served with connect-src 'self', as it says (“${by('Nobody measures you')}”)`, csp);
  R.ok(by('Others never see you') === `Referrer-Policy: ${headers['referrer-policy']}` && headers['referrer-policy'] === 'no-referrer',
    `7 · …and with “${by('Others never see you')}”`, headers['referrer-policy']);

  /* THE NUMBER IS READ OFF THE PAGE, NOT RETYPED HERE. A gate that compares the
     tree with a literal of its own stays green over a page that says "40 files". */
  const fonts = readdirSync(join(__dirname, 'public/fonts')).filter((f) => f.endsWith('.woff2'));
  const claimed = Number((by('Even the letters are ours').match(/^(\d+) font files, no CDN$/) || [])[1]);
  R.ok(claimed === fonts.length,
    `7 · the page's own font count matches the tree — page says ${claimed}, tree has ${fonts.length}`);

  R.ok(/^verify-[a-z-]+$/.test(by('It works without JavaScript')) && existsSync(join(__dirname, `${by('It works without JavaScript')}.mjs`)),
    `7 · the test it names is there (${by('It works without JavaScript')})`);
  R.ok(existsSync(join(__dirname, 'scripts/prerender.mjs')), '7 · …and so is the script that writes the static pages');

  // the origins gate must actually cover THIS page, or the claim overstates
  const origins = readFileSync(join(__dirname, 'verify-origins.mjs'), 'utf8');
  R.ok(origins.includes(`'${SITE}'`),
    `7 · verify-origins drives ${SITE}, so "none to anyone else" is true of this page`);

  // "not in the code" — the one promise that is an ABSENCE. The Updates page draws the network's own turnstile, the way
  // of old coins into the new pool. The one line that names its drawing is left out, and nothing else in that file or any other.
  // This page names the thing that it does not have, once.
  const CHALLENGE = /\b(captcha|turnstile|hcaptcha|recaptcha)\b/i;
  const scan = (dir) => {
    const out = [];
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (['node_modules', 'dist', '.git', 'dist-ssr', '.perf'].includes(e.name)) continue;
      const f = join(dir, e.name);
      if (e.isDirectory()) out.push(...scan(f));
      else if (/\.(ts|tsx|js|jsx|mjs|html|css)$/.test(e.name)) out.push(f);
    }
    return out;
  };
  const files = scan(join(__dirname, 'src')).concat([join(__dirname, 'index.html')]);
  R.ok(files.length > 100, `7 · the absence sweep has a corpus (${files.length} files)`);
  const NAMED = { 'src/updates/Drawing.tsx': /^ *"turnstile",$/m, 'src/v7/mission/below.tsx': /"No CAPTCHA, no “checking your browser”\. / };
  const text = (f) => { const t = readFileSync(f, 'utf8'), k = Object.keys(NAMED).find((n) => f.endsWith(n)); return k ? t.replace(NAMED[k], '') : t; };
  const hits = files.filter((f) => CHALLENGE.test(text(f)));
  R.ok(by('No gatekeeper') === 'not in the code' && hits.length === 0,
    `7 · no bot-challenge code anywhere in app/src (${hits.length})`,
    hits.join(', '));
}

/* ══ §8 · support: a link, never a fetch, and no figures ════════════════ */
R.group('§8 · the ways to support link out and print no numbers');
{
  const sctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const offOrigin = [];
  sctx.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:')) offOrigin.push(u);
  });
  const p = await sctx.newPage();
  await gotoSite(p); await moves(p);
  const ways = await p.$$eval('[data-site-section="support"] .agst a', (as) => as.map((a) => ({
    text: a.textContent, href: a.getAttribute('href'), rel: a.getAttribute('rel') || '', target: a.getAttribute('target'),
    fund: a.hasAttribute('data-support-link'),
  })));
  // where money goes, character for character: one wrong letter is somebody else's page
  R.ok(JSON.stringify(ways.map((w) => [w.text, w.href])) === JSON.stringify([
    ['Donate XMR · Kuno →', 'https://kuno.anne.media/fundraiser/tu3b/'],
    ['Run a node', '/operate/node'],
    ['Mine Monero', '/operate/mine'],
  ]), '8 · the three ways lead where they always led, character for character', JSON.stringify(ways));
  const fund = ways.find((w) => w.fund);
  R.ok(!!fund && fund.rel.includes('noopener') && fund.rel.includes('noreferrer') && fund.target === '_blank',
    `8 · the way to the fund opens beside the page and tells it nothing (rel="${fund?.rel}", target="${fund?.target}")`);
  const said = await p.locator('[data-site-section="support"]').innerText();
  R.ok(said.length > 400,
    `8 · the section's prose was captured (${said.length} chars)`,
    'the no-figures check below is vacuous over an empty selection');
  const bad = /(?:[$€£]\s?\d|\d+\s?(?:XMR|%)|\braised\b|\bgoal\b|\bof target\b)/i;
  R.ok(!bad.test(said),
    '8 · the section prints no total, goal or percentage — live would need a forbidden fetch, hardcoded would rot');
  R.ok(offOrigin.length === 0,
    `8 · the browser made ZERO off-origin requests on this page — the fund is an anchor, not an embed (${offOrigin.length})`,
    [...new Set(offOrigin)].join(', '));
  await sctx.close();
}

/* ══ §10 · the operator's slot ═════════════════════════════════════════ */
R.group('§10 · the operator link is real or honestly null — never a guess');
{
  const octx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await octx.newPage();
  await gotoSite(p);
  const m = await p.evaluate(() => {
    const el = document.querySelector('[data-operator-link]');
    return el && {
      state: el.getAttribute('data-operator-link'),
      tag: el.tagName.toLowerCase(),
      href: el.getAttribute('href'),
      rel: el.getAttribute('rel'),
      text: el.textContent.trim(),
      below: [...document.querySelectorAll('.agst li')].every((l) => l.getBoundingClientRect().bottom <= el.getBoundingClientRect().top),
    };
  });
  R.ok(!!m, '10 · the operator slot is rendered in one of its two states');
  if (m) {
    R.ok(m.below, '10 · …below the ways to support');
    R.ok(m.state === 'linked' || m.state === 'pending',
      `10 · it declares its state (${m.state})`);
    if (m.state === 'pending') {
      R.ok(m.tag === 'span' && !m.href,
        '10 · pending: it is NOT an anchor and carries no href — an unconfirmed handle is not linked');
      R.ok(/pending/i.test(m.text), `10 · …and it says so on the page ("${m.text}")`);
    } else {
      R.ok(m.tag === 'a' && /^https:\/\//.test(m.href || ''),
        `10 · linked: a real https anchor (${m.href})`);
      R.ok((m.rel || '').includes('noreferrer'), `10 · …with rel="${m.rel}"`);
    }
  }
  // both states are in the page's source, and no handle stands outside the one constant
  const dir = join(__dirname, 'src/v7/mission');
  const src = readdirSync(dir).filter((f) => /\.tsx?$/.test(f)).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
  R.ok(/data-operator-link="linked" href=\{OPERATOR\.href\} target="_blank" rel="noopener noreferrer"/.test(src) && /data-operator-link="pending"/.test(src)
    && (src.match(/const OPERATOR\b/g) || []).length === 1,
    '10 · the page has both states, and one constant decides');
  const handles = [...src.replace(/^const OPERATOR\b.*$/m, '').matchAll(/@[A-Za-z][A-Za-z0-9_]{2,}/g)].map((x) => x[0])
    .filter((h, i, a) => !new RegExp(`["']${h}/`).test(src) && a.indexOf(h) === i);
  R.ok(src.length > 8000 && handles.length === 0,
    `10 · no social handle is written anywhere else in the page source (${handles.length}: ${handles.join(', ')})`,
    'an invented handle on the page that says who runs the site is an impersonation vector');
  await octx.close();
}

/* ══ §11 · 390px ═══════════════════════════════════════════════════════ */
R.group('§11 · 390px');
{
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await mctx.newPage();
  await gotoSite(p); await moves(p);
  const m = await p.evaluate(() => {
    const past = [...document.querySelectorAll('main.main *')]
      .filter((e) => !e.closest('.live') && e.getBoundingClientRect().right > window.innerWidth + 0.5).map((e) => e.className || e.tagName);
    const svgText = document.querySelectorAll('main.main svg text').length;
    return { past, svgText, chars: (document.querySelector('main.main')?.innerText || '').length };
  });
  R.ok(m.past.length === 0, `11 · nothing overflows the viewport (${m.past.length} elements past the right edge)`, m.past.join(', '));
  R.ok(m.svgText === 0,
    `11 · the page renders no SVG <text> (${m.svgText}) — so verify-mobile §6's bounded list gains no entry`);
  R.ok(m.chars > 2000, `11 · the content is all there at 390 (${m.chars} chars)`);
  await mctx.close();
}

/* ══ §12 · SECTION ORDER, and no nag ════════════════════════════════════
   The order is an EDITORIAL decision and nothing structural protects it, so it
   is read out of the DOM. And a way to give money that follows the reader down
   the page is the nag this page's own argument forbids: the one regression here
   that a screenshot at the top of the page would not show. */
R.group('§12 · section order, and asking for support is no nag');
{
  const octx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await octx.newPage();
  await gotoSite(p);
  const EXPECTED = ['requests', 'promises', 'generations', 'support', 'operator'];
  const order = await p.$$eval('[data-site-section]', (es) => es.map((e) => e.getAttribute('data-site-section')));
  R.ok(order.join(',') === EXPECTED.join(','),
    `12 · they render in the shipped order (${order.join(' → ')})`,
    `expected: ${EXPECTED.join(' → ')}`);
  R.ok(await p.evaluate(() => {
    const [say, heads] = ['.say', '.sh'].map((s) => document.querySelector(`[data-site-section="promises"] ${s}`));
    return !!(say.compareDocumentPosition(heads) & Node.DOCUMENT_POSITION_FOLLOWING);
  }), '12 · what the site is for stands over the promises');

  const cta = await p.evaluate(() => {
    const el = document.querySelector('[data-support-link]');
    let stuck = null;
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      const pos = getComputedStyle(n).position;
      if (pos === 'fixed' || pos === 'sticky') { stuck = n.tagName.toLowerCase() + '/' + pos; break; }
    }
    const look = [...document.querySelectorAll('.agst .btn')].map((b) => { const c = getComputedStyle(b); return [Math.round(b.getBoundingClientRect().height) + 'px high', c.fontSize, c.fontWeight, c.color, c.backgroundColor, c.borderColor].join(', '); });
    return { tag: el.tagName.toLowerCase(), stuck, dialog: !!el.closest('dialog, [role="dialog"], [aria-modal="true"]'), digits: /\d/.test(el.textContent), look };
  });
  R.ok(cta.tag === 'a', `12 · it is an ANCHOR, not a scripted button (<${cta.tag}>)`);
  R.ok(cta.stuck === null,
    `12 · it sits in the flow of the page — no fixed or sticky ancestor (${cta.stuck})`,
    'a donate control that follows the reader down the page is a nag');
  R.ok(cta.dialog === false, '12 · and it is not inside a dialog or modal');
  R.ok(!cta.digits, '12 · the control itself prints no digit — no total, no goal');
  R.ok(cta.look.length === 3 && new Set(cta.look).size === 1 && parseInt(cta.look[0]) >= 24,
    `12 · the three ways weigh the same (${[...new Set(cta.look)].join(' · ')})`);
  await octx.close();
}

await browser.close();
process.exit(R.finish());
