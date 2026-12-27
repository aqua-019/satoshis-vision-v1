/**
 * The pictures of shared links: 1,200 by 630, one for each page and each simulator.
 *
 *   node docs/v7-mockups/pages/cards/make.mjs <folder to write to> [card …]
 *
 * They are photographs of the approved mockups: the scene at the second of its still, the page's title, and the
 * name of the site. Home and the Tree come from boot-home.html and tree.html beside this folder, the Mempool and
 * the upgrade from extra.js. app/scripts/heads.json names them all.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), pages = dirname(here), root = join(pages, '../../..');
const [, , to, ...only] = process.argv;
if (!to) { console.error('Where to? node make.mjs <folder> [card …]'); process.exit(1); }
const out = resolve(to); mkdirSync(out, { recursive: true });
const { launchChromium } = await import(pathToFileURL(process.env.CARDS_LIB || join(root, 'app/verify-lib.mjs')));

/** Card → page of the mockup. The simulators have other names there. */
const SIM = { decoy: 'sim', fcmp: 'fcmpsim', seraphis: 'seraphissim', jamtis: 'jamtissim', carrot: 'carrotsim', cuprate: 'cupratesim' };
const pageOf = (card) => card === 'mempool' ? 'cmem' : card === 'updates' ? 'cupd' : card.startsWith('sim-') ? SIM[card.slice(4)] ?? card.slice(4) : card;
/** How far the scene stands to the right, so that the title does not lie on it. */
const ASIDE = { overview: .14, legality: .10, bitcoin: .10, fcmp: .16, superstress: .24, mine: .18, cuprate: .20, seraphis: .16, protocols: .10, sources: .12, network: .08, thesis: .10, tech: .06, quotes: .04, node: .08,
  cupratesim: .14, stressnet: .16, silo: .18, hearth: .08, auction: .10, carrotsim: .12, metronome: .14, ringct: .10, balance: .10, seraphissim: .06, fcmpsim: .06, thermostat: .06, skyline: .10, dandelion: .12 };
const CSS = `
 header,.top,#bar,#sub,#bb,nav,.onw,.foot,.leads{display:none!important} html,body{overflow:hidden!important;background:#050506!important}
 main .stage{position:fixed!important;inset:0!important;height:630px!important;min-height:0!important;z-index:50} .run{height:auto!important}
 .over{position:absolute!important;inset:0!important;padding:0!important;height:630px!important;min-height:0!important} .over>:not(h1){display:none!important}
 main .stage .over h1{position:absolute!important;left:56px!important;bottom:50px!important;top:auto!important;right:auto!important;margin:0!important;max-width:var(--mw,10ch)!important;color:#F5EFE6;font:italic 500 var(--fs,92px)/.96 Newsreader,serif!important;letter-spacing:-.022em;opacity:1!important;transform:none!important;text-shadow:0 0 34px rgba(5,5,6,.9),0 0 90px rgba(5,5,6,.8)}
 .stage::after{background:linear-gradient(90deg,rgba(5,5,6,.72),rgba(5,5,6,.34) 38%,transparent 58%),linear-gradient(0deg,rgba(5,5,6,.6),transparent 40%)!important}
 #cmark{position:fixed;left:54px;top:42px;z-index:60;display:flex;align-items:center;gap:14px;font:600 25px/1 "JetBrains Mono",monospace;letter-spacing:.13em;color:#F5EFE6} #cmark svg{width:36px;height:36px}`;

const all = [...new Set(Object.values(JSON.parse(readFileSync(join(root, 'app/scripts/heads.json'), 'utf8'))).map((h) => h.card))];
const want = only.length ? only : all, name = (c) => join(out, `${c}.jpg`);
const site = join(out, '.site.html');
execFileSync('node', [join(pages, 'build.mjs'), site], { stdio: 'ignore' });
const { browser } = await launchChromium({ gl: true });
try {
  const p = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 }), said = [];
  p.on('pageerror', (e) => said.push(String(e)));
  await p.addInitScript(() => { window.__manual = true; window.__pr = 1.5; });
  await p.goto(pathToFileURL(site).href); await p.waitForFunction(() => window.__ready, null, { timeout: 120_000 }); await p.evaluate(() => document.fonts.ready);
  await p.addStyleTag({ content: CSS }); await p.addScriptTag({ path: join(here, 'extra.js') });
  const { clover, faces } = await p.evaluate(() => {
    const d = document.createElement('div'); d.id = 'cmark'; d.innerHTML = CLOVER + '<span>XMR.IRISH</span>'; document.body.append(d);
    const c0 = camMat; window.__aside = 0; camMat = (c, W, H, z) => c0({ ...c, ox: (c.ox || 0) + window.__aside }, W, H, z);
    return { clover: CLOVER, faces: [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules]; } catch { return []; } }).filter((r) => r.type === 5 && /Newsreader|JetBrains/.test(r.cssText)).map((r) => r.cssText).join('\n') };
  });
  for (const card of want.filter((c) => c !== 'home' && c !== 'tree')) {
    const id = pageOf(card);
    const t = await p.evaluate(([id, aside]) => {
      window.__aside = aside; App.go(id);
      const P = App.pages[id], over = P.root.querySelector('.over'), h = P.root.querySelector('.over h1, h1'), s = document.documentElement.style;
      if (h.parentNode !== over) over.append(h);
      const n = h.textContent.trim().length, one = { cupd: '80px', simulators: '66px' }[id];
      s.setProperty('--fs', one || (n > 34 ? '74px' : n > 26 ? '82px' : '92px')); s.setProperty('--mw', one ? 'none' : n > 34 ? '13ch' : n > 26 ? '11.5ch' : '10ch');
      App.size(); return P.still || 8;
    }, [id, ASIDE[id] || 0]);
    await p.evaluate((t) => window.__frame(t), t); await p.waitForTimeout(400); await p.evaluate((t) => window.__frame(t), t);
    await p.screenshot({ path: name(card), type: 'jpeg', quality: 84 });
  }
  if (said.length) throw new Error(said.join('\n'));
  await p.close();

  /* Home and the Tree: their own mockups, with everything hidden but the picture */
  const over = (h1, hue) => `<div id="card" style="position:fixed;inset:0;z-index:99999"><div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(5,5,6,.62),rgba(5,5,6,.28) 38%,transparent 58%),linear-gradient(0deg,rgba(5,5,6,.55),transparent 40%)"></div><div style="position:absolute;left:54px;top:42px;display:flex;align-items:center;gap:14px;font:600 25px/1 'JetBrains Mono',monospace;letter-spacing:.13em;color:#F5EFE6"><span style="width:36px;height:36px;display:block">${clover}</span>XMR.IRISH</div><div style="position:absolute;left:56px;bottom:50px;white-space:nowrap;font:italic 500 92px/.96 Newsreader,serif;letter-spacing:-.022em;color:#F5EFE6;text-shadow:0 0 34px rgba(5,5,6,.9),0 0 90px rgba(5,5,6,.8)">${h1.replace('<em>', `<em style="font-style:italic;font-weight:600;color:${hue}">`)}</div></div>`;
  for (const [card, file, move, h1, hue, wait] of [
    ['home', 'boot-home.html', 'inset:0;transform:translate(19%,-4%) scale(1.06)', 'Monero,<br><em>in public,<br>in private.</em>', '#FFB070', 5000],
    ['tree', 'tree.html', 'inset:-30px -10px -10px auto;transform:translate(14%,6%) scale(1.24)', 'The Monero<br><em>tree.</em>', '#8CFFB8', 16000],
  ]) {
    if (!want.includes(card)) continue;
    const q = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    await q.goto(pathToFileURL(join(pages, '..', file)).href);
    await q.addStyleTag({ content: `${faces} body *:not(#gl):not(#card):not(#card *){visibility:hidden!important} #gl{position:fixed!important;${move.replace(/;/g, '!important;')}!important;visibility:visible!important;z-index:9999;${card === 'home' ? 'width:100%!important;height:100%!important' : ''}} #card,#card *{visibility:visible!important} html,body{background:#050506!important;overflow:hidden!important}` });
    await q.evaluate((h) => document.body.insertAdjacentHTML('beforeend', h), over(h1, hue));
    if (card === 'home') await q.evaluate(() => { const e = document.querySelector('#scrub'); e.value = 500; e.dispatchEvent(new Event('input', { bubbles: true })); });
    await q.waitForTimeout(wait); await q.evaluate(() => document.fonts.ready);
    await q.screenshot({ path: name(card), type: 'jpeg', quality: 84, timeout: 60_000 });
    await q.close();
  }
} finally { await browser.close(); rmSync(site, { force: true }); }
const missing = want.filter((c) => !existsSync(name(c)));
if (missing.length) throw new Error('no picture for ' + missing.join(', '));
console.log(`${want.length} pictures in ${to}`);
