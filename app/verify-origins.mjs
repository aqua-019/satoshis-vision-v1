// verify-origins.mjs — v6.1.0. "Exactly one origin", enforced.
//
// The standing rule (app/PORTING.md, MASTER-HANDOFF.md sitewide rule 2) is that
// a hardened browser should see one domain and nothing else: no font CDN, no
// pool APIs, no CoinGecko from the browser. Brave Shields and Tor block
// third-party origins, so every one of them is a broken feature waiting to
// happen — and on the Vercel deploy `connect-src 'self'` already refuses them
// outright, which means a stray third-party call isn't merely risky, it is
// dead code that looks alive.
//
// Phase 1 (static) scans for absolute URLs in SUBRESOURCE positions only.
// Phase 2 loads the built app and asserts zero off-origin requests.
// Phase 3 opens every static address and counts what it asks for, by kind. Those
// are the numbers on /about/site, which reads them from
// src/v7/mission/requests.json with the day of the count. Always: nothing goes to
// another address, every request is of a known kind, and that file adds up. Whether
// it still says what is counted now, a tenth more or less, is judged where a change
// goes live, on the way into `main` or with --release. Elsewhere the difference is
// printed: nearly every new page moves these numbers, and the day keeps them true.
//
// v6.1.0 removed a third phase. It served the 20 repo-root v4 pages from disk
// under the CSP parsed out of netlify.toml and asserted zero violations — the
// de-risking pass for shipping a CSP to a site that had never had one. Those
// pages, that CSP and that Netlify deploy are all gone: vercel.json publishes
// app/dist, so nothing at the repo root was ever reachable. Phase 1 shrank with
// it (it walked root js/ and css/), as did the ChangeNOW allowance, which
// existed for one iframe in hold-monero.html. What remains covers the only
// front-end that ships.
//
// Run: npm run build && (node scripts/serve-dist.mjs &) && npm run wait-preview
//      && node verify-origins.mjs
//      node verify-origins.mjs --static     (phase 1 only; no browser needed)
//      node verify-origins.mjs --count      (phase 3 only, and it writes the
//      numbers and the day into requests.json. Then build again: the page has them)
//      node verify-origins.mjs --release    (judges the numbers, as on the way into main)
import { chromium, webkit } from 'playwright';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname } from 'node:path';
import { oldPage, staticPages } from './scripts/folders.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(__dirname, '..');
const base = 'http://localhost:4173';
const staticOnly = process.argv.includes('--static');
const countOnly = process.argv.includes('--count');
const release = countOnly || process.argv.includes('--release') || process.env.GITHUB_BASE_REF === 'main';

let fail = false;
const ok = (cond, msg) => { console.log((cond ? '✅ ' : '❌ ') + msg); if (!cond) fail = true; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function walk(dir, exts, out = [], skip = []) {
  for (const name of readdirSync(dir)) {
    if (skip.includes(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, exts, out, skip);
    else if (exts.includes(extname(name))) out.push(p);
  }
  return out;
}

// ── 1) static — absolute URLs in subresource positions ─────────────────────
// Deliberately NOT flagging <a href>: ~150 legitimate outbound links exist
// (getmonero.org, the Nakamoto Institute, Wikipedia). An anchor issues no
// request until a user clicks it and navigates away; that is not a leak.
if (!countOnly) {
  const files = [
    join(__dirname, 'index.html'),
    ...walk(join(__dirname, 'src'), ['.ts', '.tsx', '.css']),
    ...walk(join(__dirname, 'legacy'), ['.js', '.jsx']),
  ];

  // Only <link> rels that actually FETCH. rel=canonical / alternate / me are
  // metadata — they name a URL but issue no request, so flagging them would be
  // noise (index.html's own canonical is the obvious case).
  const SUBRESOURCE = [
    /<link[^>]*\brel=["']?(?:stylesheet|preconnect|preload|prefetch|dns-prefetch|icon|shortcut icon|apple-touch-icon|manifest)["']?[^>]*\bhref=["'](https?:\/\/[^"']+)/gi,
    /<link[^>]*\bhref=["'](https?:\/\/[^"']+)["'][^>]*\brel=["']?(?:stylesheet|preconnect|preload|prefetch|dns-prefetch|icon|manifest)/gi,
    /\ssrc=["'](https?:\/\/[^"']+)/gi,
    /@import\s+["'](https?:\/\/[^"']+)/gi,
    /url\((["']?)(https?:\/\/[^)"']+)/gi,
    /fetch\(\s*["'`](https?:\/\/[^"'`]+)/gi,
    /new\s+(?:Worker|EventSource|WebSocket)\(\s*["'`](\w+:\/\/[^"'`]+)/gi,
  ];

  const hits = [];
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    const rel = f.replace(repoRoot + '/', '');
    for (const re of SUBRESOURCE) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(src))) {
        const url = (m[2] || m[1] || '').replace(/^["']/, '');
        if (!/^https?:\/\//.test(url)) continue;
        hits.push(`${rel}: ${url.slice(0, 90)}`);
      }
    }
  }

  ok(hits.length === 0, `1 · no third-party subresources${hits.length ? ':\n    ' + hits.join('\n    ') : ''}`);

  // Named regression guards for the specific things this pass removed.
  //
  // These run over COMMENT-STRIPPED source. Every one of these removals is
  // documented in a comment that necessarily names the thing it removed
  // ("these named the five fonts.bunny.net faces"), so without stripping, the
  // guard fires on the prose explaining why the guard passes.
  //
  // Line comments are stripped BEFORE block comments: a `//` comment mentioning
  // a path like `/api/xmr/*` contains a false `/*` opener, and running the
  // block pass first would swallow real code up to the next `*/`.
  const strip = (src) =>
    src
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/^[ \t]*\/\/.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

  const all = files.map((f) => strip(readFileSync(f, 'utf8'))).join('\n');
  ok(!/fonts\.bunny\.net/.test(all), '1 · zero fonts.bunny.net references');
  ok(!/unpkg\.com|cdn\.jsdelivr|esm\.sh/.test(all), '1 · zero JS CDN references');
  ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(all), '1 · zero Google Fonts references');
  // The pool-API guard used to scan repo-root js/. That directory is gone, so
  // the check now covers the only browser code left — app sources — where the
  // rule is identical: p2pool/MoneroOcean are reached through /api/xmr, never
  // directly, because `connect-src 'self'` refuses them outright.
  ok(!/p2pool\.io\/api|moneroocean\.stream\/api/.test(all),
     '1 · pool APIs are not called from the browser (they go through /api/xmr)');
  // Scheme-qualified on purpose: app/src legitimately carries bare hostnames in
  // user-facing provenance labels (pages/future/data.ts lists "api.github.com/
  // repos/*, via /api/feeds proxy" as a source). Naming an upstream honestly in
  // the UI is the opposite of calling it from the browser.
  // Self-hosting only counts if the files are actually there. A typo'd
  // url('/fonts/…') fails SILENTLY — font-display:swap has already painted the
  // system fallback, so the page looks fine and the branded face simply never
  // arrives. That is precisely how the typography could rot back to system-only
  // without anyone noticing, so resolve every referenced face against disk.
  const fontRefs = [];
  for (const f of walk(join(__dirname, 'src'), ['.css'])) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/url\((['"]?)(\/fonts\/[^)'"]+)\1\)/g)) {
      const rel = m[2];
      // app/src/ resolves /fonts/* against app/public, which Vite copies verbatim.
      fontRefs.push([rel, existsSync(join(__dirname, 'public', rel))]);
    }
  }
  const missingFonts = fontRefs.filter(([, ok]) => !ok).map(([r]) => r);
  ok(fontRefs.length > 0, `1 · fonts are self-hosted from /fonts/ (${fontRefs.length} faces referenced)`);
  ok(missingFonts.length === 0,
     `1 · every referenced font file exists${missingFonts.length ? ': missing ' + [...new Set(missingFonts)].join(', ') : ''}`);

  const appSrc = walk(join(__dirname, 'src'), ['.ts', '.tsx']).map((f) => strip(readFileSync(f, 'utf8'))).join('\n');
  ok(!/https?:\/\/api\.coingecko\.com|https?:\/\/api\.github\.com/.test(appSrc),
     '1 · app/src never fetches CoinGecko or GitHub directly (proxied via /api)');
}

if (staticOnly) {
  console.log(fail ? '\n❌ verify-origins (static) FAILED' : '\n✅ verify-origins (static): passed');
  process.exit(fail ? 1 : 0);
}

function findChrome() {
  const root = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers';
  if (!existsSync(root)) return undefined;
  for (const d of readdirSync(root).filter((n) => n.startsWith('chromium-')).sort().reverse()) {
    const p = root + '/' + d + '/chrome-linux/chrome';
    if (existsSync(p)) return p;
  }
  return undefined;
}

// v6.1.8 cold boot: its route list at :182 leads with '/'.
import { coldBootOffBrowser, assertColdBootBypassed, launchChromium } from './verify-lib.mjs';

let b, engine = 'chromium';
try {
  const executablePath = findChrome();
  b = await chromium.launch(executablePath ? { executablePath } : {});
} catch {
  engine = 'webkit';
  b = await webkit.launch();
}
console.log('engine:', engine);
await coldBootOffBrowser(b);

// ── 2) the built app makes no off-origin request ───────────────────────────
if (!countOnly) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const offOrigin = [];
  ctx.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(base) && !u.startsWith('data:') && !u.startsWith('blob:')) offOrigin.push(u);
  });
  const p = await ctx.newPage();
  await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));

  // p4·05 adds '/about/site' — a fundraiser on kuno.anne.media and an operator
  // link — so it is a page where an anchor could plausibly become a request by
  // accident (an embedded widget, a progress badge, a favicon). Phase 1 above
  // deliberately does not flag <a href>; this is the run that proves the
  // distinction held.
  /* p4·M11 CORRECTION — THIS COMMENT CLAIMED /about/site CARRIES "more OUTBOUND
     ANCHORS than any other route" AND THAT WAS ALREADY FALSE, by a factor of
     four, before this release touched anything. Counted over the prerendered
     documents at 9847dfe (`<a href="http…">` per dist/<route>/index.html):
     /operate/mine 13 · /operate/peers 10 (9 hosts) · /future 9 ·
     /operate/superstress 7 · /about/site 3 · every other route 2.
     /about/site ranks FIFTH. Since then the Updates page took /future's place:
     hundreds of them, each a source or a way to one, and it leads by far.
     The p4·06 comment below is stale the same way:
     /future/protocol's prerendered document carries 2, not "five off-origin
     resource anchors" — the rest exist only in its ?p= detail state, which is
     the same open-the-panel distinction p4·M3 found on /operate/peers.
     The ranking is stated rather than the superlative repaired, because a
     superlative is what one counterexample breaks and a count is not. */
  /* p4·06 adds BOTH of its routes, on p4·05's own precedent (which added
     /about/site here for exactly this reason). /future/protocol carries the
     five off-origin resource anchors including the two new audit links, so it
     is now the page in this sweep where an anchor most plausibly becomes a
     request by accident — which is the sentence directly above. /operate/peers
     renders six partner cards whose hrefs all point off-origin — and, since
     p4·M3, six self-hosted partner screenshots that only exist once a brief is
     opened. See the block inside the loop below. */
  /* p4·07 adds '/operate/superstress/explorer' on the same precedent. It is
     the only page on the site that renders a whole simulated blockchain, and
     the failure it would hide is specific: an explorer is exactly the shape
     of page that grows a "look this up on a block explorer" fetch. It must
     issue ZERO off-origin requests, like every other page, and now that is
     measured rather than assumed. */
  /* p4·M12 adds '/about/terms', and the argument is p4·05's own applied with
     more force than p4·05 had. That release added '/about/site' so "the page's
     claim covers the page itself" — /about/site SAYS the browser reaches no
     third party, so the gate should measure the page saying it. /about/terms
     is the CONTRACTUAL version of that claim: it states in a document written
     to be parsed that this site is served under `connect-src 'self'` and that
     "third parties never see you". A terms page asserting zero off-origin
     requests, on a route nothing counted requests for, would be the one page
     on this site whose central promise was unmeasured.
     It carries exactly one outbound anchor, a `mailto:`, and no image — so
     phase 1 is satisfied by that sweep's own stated carve-out (an <a href>
     issues no request until a reader clicks it) and phase 2 should read ZERO,
     with no popup to open first, unlike /operate/peers or /monero/thesis. */
  for (const route of ['/', '/live/markets', '/live/mempool', '/live/network', '/future', '/future/tree', '/monero', '/learn',
                       '/about/site', '/about/terms', '/future/protocol', '/operate/peers',
                       '/operate/superstress', '/monero/thesis']) {
    await p.goto(base + route, { waitUntil: 'load' }).catch(() => {});
    // v6.1.8 PRECONDITION — Home only. This gate counts OFF-ORIGIN REQUESTS;
    // if the splash covered Home and issued none, the zero would be the
    // splash's zero, not the route's.
    if (route === '/') await assertColdBootBypassed(p, { ok }, route);
    await p.waitForTimeout(300);

    /* p4·M3 — /operate/peers IS THE ONE ROUTE WHERE VISITING IT IS NOT ENOUGH,
     * and until this release the sweep above was measuring the wrong subject
     * on it.
     *
     * That page's six partner screenshots live in the `our brief` DIALOG, and
     * `V6Modal` unmounts when closed — so on a page nobody has clicked, the
     * <img> tags do not exist, no image request is issued, and "zero
     * off-origin requests" was a true statement about a page that had not yet
     * loaded the assets most likely to be off-origin. A hotlinked partner
     * screenshot would have sailed through this gate untouched.
     *
     * So the briefs are OPENED, all six, and the requests they issue are
     * counted by the same listener as everything else. THE FLOOR MATTERS AS
     * MUCH AS THE COUNT: if the clicks silently did nothing, this would go
     * back to measuring an unopened page while looking like it had improved,
     * which is the same defect one layer up. `shotsSeen` is therefore asserted
     * POSITIVE — six same-origin image requests must actually have happened. */
    /* p4·M11 — /monero/thesis IS THE SECOND ROUTE WHERE VISITING IT IS NOT
     * ENOUGH, and for exactly the reason p4·M3 records below for peers.
     *
     * Every one of this page's source links lives inside a brief that V6Modal
     * unmounts when closed, so an unopened /monero/thesis contains ZERO
     * outbound anchors and ZERO off-origin-capable elements. Sweeping it
     * unopened would be a true statement about the wrong subject — and this is
     * the page in the whole sweep with the most off-origin links to get wrong:
     * 27 source rows over 26 distinct URLs and 23 hosts, more than double
     * /operate/peers' 9 hosts, which is the current maximum anywhere on the
     * site. Every one is a plain <a>; nothing here may become a request.
     *
     * All seven briefs are opened. The FLOOR is asserted first: if the clicks
     * silently did nothing this would go back to measuring an unopened page
     * while looking like it had improved. `anchorsSeen` must be positive, and
     * every anchor found must be an absolute https URL carrying
     * rel="noopener noreferrer" — the one property no other gate in this suite
     * checks for this page (verify-origins counts REQUESTS; the four existing
     * rel checks are each scoped to a surface a Monero tab does not inherit). */
    if (route === '/monero/thesis' && oldPage(route, '2: with each of the seven briefs open nothing foreign is asked for, and each source is an https link with rel="noopener noreferrer"')) {
      const panels = await p.evaluate(() =>
        [...document.querySelectorAll('[data-thesis-panel]')].map((b) => b.getAttribute('data-thesis-panel')));
      ok(panels.length === 7,
         `2 · /monero/thesis exposes ${panels.length} brief controls to open (floor: an unopened page has no source anchor at all, so a zero here makes this sweep vacuous)`);

      let anchorsSeen = 0;
      const badRel = [];
      const badScheme = [];
      const hosts = new Set();
      for (const id of panels) {
        await p.click(`[data-thesis-panel="${id}"]`).catch(() => {});
        await p.waitForSelector('.th-brief', { timeout: 4000 }).catch(() => {});
        const found = await p.evaluate(() =>
          [...document.querySelectorAll('.th-srcs a')].map((a) => ({
            href: a.getAttribute('href') || '',
            rel: a.getAttribute('rel') || '',
            target: a.getAttribute('target') || '',
          })));
        for (const a of found) {
          anchorsSeen++;
          if (!/^https:\/\//.test(a.href)) badScheme.push(a.href);
          if (a.target === '_blank' && !/noopener/.test(a.rel)) badRel.push(a.href);
          if (!/noreferrer/.test(a.rel)) badRel.push(a.href);
          try { hosts.add(new URL(a.href).host); } catch { badScheme.push(a.href); }
        }
        await p.keyboard.press('Escape');
        await p.locator('.th-brief').waitFor({ state: 'hidden', timeout: 4000 }).catch(() => {});
      }
      ok(anchorsSeen >= 27,
         `2 · the seven briefs rendered ${anchorsSeen} source anchors across ${hosts.size} hosts (floor 27 — the count is the sum of the seven srcs arrays, so a panel that stopped rendering its sources reds here)`);
      ok(badScheme.length === 0,
         `2 · every source href is an absolute https URL${badScheme.length ? ' — offenders: ' + badScheme.slice(0, 4).join(', ') : ''}`);
      ok(badRel.length === 0,
         `2 · every source anchor carries rel="noopener noreferrer"${badRel.length ? ' — offenders: ' + badRel.slice(0, 4).join(', ') : ''}`);
    }

    if (route === '/operate/peers' && oldPage(route, '2: with each brief open nothing foreign is asked for, and each picture that the data names has loaded')) {
      const ids = await p.evaluate(() =>
        [...document.querySelectorAll('[data-peer-brief]')].map((b) => b.getAttribute('data-peer-brief')));
      ok(ids.length >= 6,
         `2 · /operate/peers exposes ${ids.length} brief controls to open (floor: an unopened page issues no image request, so a zero here would make the sweep below vacuous)`);

      /* p4·M6b — THE EXPECTED COUNT IS DERIVED, NOT ASSUMED UNIFORM.
       *
       * This read `shotsSeen === ids.length`, which silently assumed every
       * partner carries a screenshot. `EcoShot` has been OPTIONAL since p4·M3
       * ("an entry with none…"), so that equality was a true statement about
       * the roster that happened to hold rather than an invariant. This block
       * used to add "and the seventh peer, whose artwork was never delivered,
       * is the first entry to falsify it" — true when written and false within
       * the same session, because the file arrived and kathie declares a shot.
       * NO entry falsifies it on the shipping roster today. The derivation is
       * kept on its own merits: left as an equality, an honest absence would
       * have read as a blocked or hotlinked image.
       *
       * So the expectation comes from data.ts: exactly those entries that
       * DECLARE a shot must have loaded one, and every entry that declares none
       * must render no <img> at all. That is strictly stronger than the old
       * equality — it catches a shot that fails to load AND a shot appearing
       * where the data declares none — and it no longer breaks when the roster
       * stops being uniform. */
      /* SEGMENTED, NOT A LOOKAHEAD, and that was measured rather than assumed.
       * The obvious form — /id:\s*"(\w+)"[\s\S]{0,4000}?shot:\s*\{/ — was
       * written first and tested against both parsers: it MISSED an entry that
       * carried ~50 lines of comment between its id and its shot, so a bounded
       * window silently drops such a one. That is exactly the defect
       * verify-peers §9 records against its own earlier regex: a comment
       * changes what the parser can see. Cutting the file at every `id:` and
       * asking whether THAT segment declares a shot is exact at any comment
       * length. */
      const dataSrc = readFileSync(join(__dirname, 'src', 'pages', 'future', 'data.ts'), 'utf8');
      const marks = [...dataSrc.matchAll(/\bid:\s*"([a-z0-9]+)"/g)];
      const declaresShot = new Set(marks.filter((m, i) =>
        /\bshot:\s*\{/.test(dataSrc.slice(m.index, (marks[i + 1] || { index: dataSrc.length }).index))
      ).map((m) => m[1]));
      const expectShot = ids.filter((i) => declaresShot.has(i));
      ok(expectShot.length >= 6,
         `2 · data.ts declares a screenshot for ${expectShot.length} of the ${ids.length} rendered briefs (floor: a parse that found none would make the sweep below vacuous)`);

      let shotsSeen = 0, strays = [];
      for (const id of ids) {
        await p.click(`[data-peer-brief="${id}"]`).catch(() => {});
        await p.waitForSelector('[role="dialog"]', { timeout: 8000 }).catch(() => {});
        if (declaresShot.has(id)) {
          await p.waitForFunction((i) => {
            const im = document.querySelector(`img[data-peer-shot="${i}"]`);
            return im && im.complete && im.naturalWidth > 0;
          }, id, { timeout: 8000 }).then(() => { shotsSeen++; }).catch(() => {});
        } else {
          /* The other half of the claim: an entry with no shot must render no
             image, rather than an <img> with a broken or borrowed src.
             MEASURE THE DIALOG BEFORE MEASURING ITS IMAGES. The click above is
             `.catch`-swallowed and the wait after it is too, so on a page where
             the control cannot be reached this branch would count the images in
             a dialog that never opened — find zero, push no stray, and print
             GREEN with a message byte-identical to the healthy one. Reproduced
             during this release's own pre-merge audit by disabling one brief
             control's pointer events. The floor is the same shape verify-peers
             §11 uses: count the SUBJECT, which exists in both polarities. */
          const opened = await p.evaluate(() =>
            document.querySelectorAll('[role="dialog"]').length).catch(() => -1);
          if (opened !== 1) { strays.push(`${id}:no-dialog(${opened})`); continue; }
          const imgs = await p.evaluate(() =>
            document.querySelectorAll('[role="dialog"] img').length).catch(() => -1);
          if (imgs !== 0) strays.push(`${id}:${imgs}`);
        }
        await p.keyboard.press('Escape').catch(() => {});
        await p.waitForTimeout(220);
      }
      ok(shotsSeen === expectShot.length,
         `2 · and all ${expectShot.length} declared partner screenshots loaded and decoded while this listener was counting (${shotsSeen})`);
      /* VACUOUS BY ROSTER, AND THE MESSAGE SAYS SO — every partner declares a
         shot today, so this sweeps an empty set and would pass over a deleted
         branch. It is kept because the roster is data and will change; the
         count is printed so a reader sees "0 such briefs" rather than assuming
         coverage. Do not add a `>= 1` floor here: it would red the shipping
         tree for a state that is not a defect. */
      ok(strays.length === 0,
         `2 · every brief that declares NO screenshot renders no <img> at all (${ids.length - expectShot.length} such briefs — vacuous while that is 0)`,
         strays.join(', ') + '  — an image where the data declares none is either a borrowed src or a broken one.');
    }
  }
  ok(offOrigin.length === 0,
     `2 · the app requests exactly one origin${offOrigin.length ? ': ' + [...new Set(offOrigin)].join(', ') : ''}`);
  await ctx.close();
}

await b.close();

// ── 3) what the pages ask for, by kind ─────────────────────────────────────
// Each static address is opened once, as by a reader who was never here, and
// every address it asks for counts once, however often the page reads it again.
// What the API answers makes no difference to the count, so it answers nothing.
// A page is done when its picture moves, if it has one, and it has asked for
// nothing new for a while. A browser without WebGL2 would never fetch the engine.
{
  const file = join(__dirname, 'src/v7/mission/requests.json');
  const KIND = { script: 'code', stylesheet: 'code', fetch: 'live', xhr: 'live', font: 'letters', document: 'pages', image: 'pictures' };
  const dist = join(__dirname, 'dist');
  // the addresses with a `?p=` are left out: they ask for the same scripts as the page above them
  const pages = staticPages(dist).map(({ at }) => at).filter((at) => !at.includes('?'));
  const { browser } = await launchChromium({ gl: true });
  const now = { code: 0, live: 0, letters: 0, pages: 0, pictures: 0 }, elsewhere = [], strange = [], still = [];
  const queue = [...pages];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let at = queue.shift(); at; at = queue.shift()) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const p = await ctx.newPage(), asked = new Set();
      let open = 0, last = Date.now();
      ctx.on('request', (r) => {
        open++;
        const u = r.url();
        if (/^(data|blob):/.test(u) || asked.has(u)) return;
        asked.add(u); last = Date.now();
        if (!u.startsWith(base + '/')) elsewhere.push(`${at} → ${u}`);
        else if (KIND[r.resourceType()]) now[KIND[r.resourceType()]]++;
        else strange.push(`${at} → ${u} (${r.resourceType()})`);
      });
      for (const end of ['requestfinished', 'requestfailed']) ctx.on(end, () => { open--; });
      await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
      await p.goto(base + at, { waitUntil: 'load' });
      await p.waitForFunction(() => [...document.querySelectorAll('.stage')].every((s) => s.querySelector('canvas.on')), null, { timeout: 30000 })
        .catch(() => still.push(at));
      const end = Date.now() + 60_000;
      while ((open > 0 || Date.now() - last < 1500) && Date.now() < end) await sleep(100);
      if (Date.now() >= end) strange.push(`${at} is still asking after a minute`);
      await ctx.close();
    }
  }));
  await browser.close();

  const sum = (kinds) => Object.values(kinds).reduce((a, n) => a + n, 0);
  ok(pages.length > 20 && still.length === 0, `3 · ${pages.length} static addresses opened, and every picture on them moves${still.length ? ': not on ' + still.join(', ') : ''}`);
  ok(strange.length === 0, `3 · every request is of one of the five kinds${strange.length ? ': ' + strange.join(', ') : ''}`);
  ok(elsewhere.length === 0, `3 · none of the ${sum(now)} requests goes to another address${elsewhere.length ? ': ' + elsewhere.join(', ') : ''}`);
  if (countOnly && !fail) {
    writeFileSync(file, JSON.stringify({ day: new Date().toISOString().slice(0, 10), pages: pages.length, elsewhere: elsewhere.length, kinds: now }, null, 2) + '\n');
    console.log(`written: ${sum(now)} requests on ${pages.length} pages ${JSON.stringify(now)}`);
  }
  const said = JSON.parse(readFileSync(file, 'utf8')), whole = [said.pages, said.elsewhere, ...Object.values(said.kinds)].every((n) => Number.isInteger(n) && n >= 0);
  const dated = /^\d{4}-\d\d-\d\d$/.test(said.day) && Date.parse(said.day) <= Date.now();
  ok(whole && dated && Object.keys(said.kinds).join() === Object.keys(now).join() && said.kinds.pages === said.pages && said.elsewhere === 0,
    `3 · what /about/site says adds up: ${sum(said.kinds)} requests of the five kinds on ${said.pages} pages, one for each page itself, ${said.elsewhere} to anybody else, counted ${said.day}`);
  // a tenth of the few pictures is less than one picture, so five are always allowed
  const rows = [['pages opened', said.pages, pages.length, 0], ...Object.keys(now).map((k) => [k, said.kinds[k], now[k], Math.max(now[k] / 10, 5)]), ['all', sum(said.kinds), sum(now), sum(now) / 10]];
  if (release) {
    for (const [what, a, z, room] of rows) {
      const near = Math.abs(a - z) <= room;
      ok(near, `3 · ${what}: /about/site says ${a}, counted ${z}${near ? '' : ', too far off. Count again: npm run build, node verify-origins.mjs --count, npm run build'}`);
    }
  } else {
    const moved = rows.filter(([, a, z]) => a !== z).map(([what, a, z]) => `${what} ${a} → ${z}`);
    console.log(`   3 · since ${said.day}, not judged here: ${moved.join(', ') || 'nothing has moved'}`);
  }
}

console.log(fail ? '\n❌ verify-origins FAILED' : '\n✅ verify-origins: all assertions passed');
process.exit(fail ? 1 : 0);
