// verify-protocol.mjs — /future/protocol, the peers relocation, and the death
// of the hollow anchors. p4·06.
//
// WHAT THIS GATE IS FOR
// Ten Future-dropdown rows were `/future#<id>` and #184 measured that /future
// renders no panel any of them can scroll to. p4·06 gave the five protocol
// rows a real `?p=` page, moved the four PARTNER rows behind one working
// "Trusted peers" leaf, and relocated that leaf from About to Operate. Three
// classes of defect follow from that and are what this file watches:
//
//   1. SILENT SUBSTITUTION — five URLs rendering one component. If `?p=` were
//      mis-read, every id would render the same protocol and every other
//      assertion here would still pass. §2 is five DISTINCT titles, and it is
//      the reason this gate exists rather than a single smoke check.
//   2. A HOLLOW ANCHOR COMING BACK — §4 asserts the absence in the RENDERED
//      nav, where verify-ia §7c asserts it in the exported IA object. Two
//      instruments, because a nav that renders something the IA does not
//      contain is exactly the drift neither alone can see.
//   3. A ROUTE THAT MOVED BREAKING ITS OLD LINK — §5, in BOTH layers.
//
// Run against serve-dist (NOT vite preview — see verify-future.mjs header).
//   npm run build && npm run wait-preview && node verify-protocol.mjs
//
// NO COLD-BOOT BYPASS IS INSTALLED HERE, and that is structural rather than
// asserted: the splash gate's own predicate (coldboot/gate.ts) ends
// `pathname === R.HOME`, and this gate never visits `/`. Adding a bypass would
// red verify-coldboot-live §0, which audits the set of gates that install one.

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch, mockStatus, BASE } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';
import { oldPage } from './scripts/folders.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const R = makeReporter('verify-protocol');

const DATA = readFileSync(join(__dirname, 'src', 'pages', 'future', 'data.ts'), 'utf8');
const { R: ROUTE, REDIRECTS } = await import(pathToFileURL(join(__dirname, 'scripts', 'routes.mjs')).href);

/* The five ids, PARSED from data.ts rather than typed here. A hardcoded list
 * would make this gate agree with itself instead of with the app — the defect
 * p3·19 recorded when a gate compared the source to itself through the DOM. */
const FUTURE_SRC = (DATA.match(/export\s+const\s+FUTURE_PROTOCOLS\s*:[^=]*=\s*\[([\s\S]*?)\];/) || [])[1] || '';
const IDS = [...FUTURE_SRC.matchAll(/\{\s*id:\s*"([a-z0-9-]+)"/g)].map((m) => m[1]);
const TAGS = [...FUTURE_SRC.matchAll(/\btag:\s*"([^"]+)"/g)].map((m) => m[1]);

/** What this gate asks of a page, it asks while that page is an old one. */
const INDEX = oldPage('/future/protocol', '§1, §3: without ?p= the list of all five, and an unknown ?p= is named, announced and replaced by nothing', R);
const OWN = IDS.filter((id) => oldPage(`/future/protocol?p=${id}`, '§2, §9: it shows itself and no other, marks itself in the row of the five, and its button leads to its own simulator', R));
const FCMP = oldPage('/future/protocol?p=fcmp', '§7, §10, §11: the audit with who, when, what was reviewed and what was found, no claim beyond it, and the pulse of its repository with and without an answer', R);
const PEERS = oldPage('/operate/peers', '§5, §6, §8: the old address leads to its cards, they stand in 3, 2 and 1 columns, and xmr.club is told as a directory, without counts and apart from kyc.rip', R);

const { browser } = await launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();

try {
  // ══ §0 · instrument floor ══════════════════════════════════════════════
  /* Every set comparison below is vacuously true against an empty parse, and
   * an empty parse is exactly what a moved file or a changed literal shape
   * produces. Floor first, always. */
  R.group('§0 · the instrument found its subject');
  R.ok(FUTURE_SRC.length > 0, 'located FUTURE_PROTOCOLS in data.ts source');
  R.ok(IDS.length >= 5, `parsed ${IDS.length} protocol ids: ${IDS.join(', ')}`);
  R.ok(TAGS.length === IDS.length, `parsed one tag per id (${TAGS.length} tags / ${IDS.length} ids)`);

  // ══ §1 · the three states ══════════════════════════════════════════════
  R.group('§1 · the bare path, a known id and an unknown id are three different pages');

  const state = async (url) => {
    await page.goto(BASE + url, { waitUntil: 'networkidle' });
    return page.evaluate(() => ({
      index: !!document.querySelector('[data-protocol-index]'),
      notfound: !!document.querySelector('[data-protocol-notfound]'),
      switcher: !!document.querySelector('[data-protocol-switcher]'),
      links: [...document.querySelectorAll('[data-protocol-link]')].map((a) => a.getAttribute('data-protocol-link')),
      h1: (document.querySelector('h1')?.innerText || '').trim(),
      current: [...document.querySelectorAll('[data-protocol-switcher] [aria-current]')].length,
      text: document.body.innerText,
    }));
  };

  if (INDEX) {
  const bare = await state('/future/protocol');
  R.ok(bare.index && !bare.notfound, 'bare /future/protocol renders the INDEX, not a protocol and not an error');
  R.ok(bare.links.length === IDS.length && IDS.every((id) => bare.links.includes(id)),
    `the index links all ${IDS.length} protocols (${bare.links.join(', ')})`);
  R.ok(bare.h1.length > 0, `the index carries a real h1 ("${bare.h1.slice(0, 48)}")`);

  /* `?p=` with NO VALUE must fall through to the index, not error. This is
   * SimulatePage's `requested !== ""` clause; without it a trailing `?p=` —
   * which browsers and share sheets produce on their own — reads as a
   * fabricated id and shows a not-found for something nobody asked for. */
  const empty = await state('/future/protocol?p=');
  R.ok(empty.index && !empty.notfound, 'a valueless ?p= falls through to the index rather than erroring');
  }

  // ══ §2 · five ids, five DISTINCT pages ═════════════════════════════════
  /* THE SECTION THIS GATE EXISTS FOR. One component renders five URLs, so the
   * failure that costs most is the quiet one: every id resolving to the same
   * protocol. Distinctness is asserted as a SET SIZE, so it cannot be
   * satisfied by four matches and one repeat. */
  R.group('§2 · each ?p= renders its OWN protocol (the silent-substitution class)');

  const titles = [];
  for (const id of OWN) {
    const i = IDS.indexOf(id);
    const s = await state(`/future/protocol?p=${id}`);
    titles.push(s.h1);
    R.ok(!s.index && !s.notfound && s.switcher,
      `?p=${id} renders a protocol (index=${s.index} notfound=${s.notfound})`);
    R.ok(s.h1.includes(TAGS[i]),
      `?p=${id} names "${TAGS[i]}" in its h1 (got "${s.h1.slice(0, 56)}")`);
    R.ok(s.current === 1, `?p=${id} marks exactly one switcher chip aria-current (${s.current})`);
  }
  const distinct = new Set(titles.map((t) => t.trim()));
  if (OWN.length) R.ok(distinct.size === OWN.length,
    `all ${OWN.length} ids render DISTINCT titles (${distinct.size} distinct) — no id silently substitutes another`);

  // ══ §3 · the unknown id names it and substitutes nothing ═══════════════
  /* The shape of §9's unknown simulator: a positive AND a negative. Naming the id is
   * not enough on its own — a page could name it and still render a fallback
   * underneath, which is the v6.0.9 defect. */
  R.group('§3 · an unknown ?p= names what it could not find and renders no protocol');

  if (INDEX) {
  const BOGUS = 'definitely-not-a-protocol';
  const nf = await state(`/future/protocol?p=${BOGUS}`);
  R.ok(nf.notfound && !nf.index, 'an unknown id renders the not-found, not the index and not a protocol');
  R.ok(nf.text.includes(BOGUS), `the page NAMES the id it could not find ("${BOGUS}")`);
  R.ok(nf.current === 0, `no switcher chip is aria-current under not-found (${nf.current}) — it refuses to highlight a substitute`);
  R.ok((await page.locator('[role="alert"]').count()) >= 1, 'the not-found is announced (role="alert")');

  /* NO ARTBOARD. FutureMini is the only <canvas> this page ever renders, so
   * its absence is the machine-checkable form of "renders no artboard".
   * Counted rather than asserted as a boolean, and PAIRED against a known id
   * in the same run — otherwise "0 canvases" would also pass on a page whose
   * visualization had simply broken everywhere. */
  if (OWN.length) {
  const nfCanvas = await page.locator('canvas').count();
  await page.goto(`${BASE}/future/protocol?p=${OWN[0]}`, { waitUntil: 'networkidle' });
  const okCanvas = await page.locator('canvas').count();
  R.ok(okCanvas > nfCanvas,
    `the not-found renders no artboard while a real id does (${nfCanvas} vs ${okCanvas} canvases)`);
  }
  }

  // ══ §4 · the hollow anchors are gone from the RENDERED nav ═════════════
  /* verify-ia §7c asserts this over the exported IA object. This asserts it
   * over what a reader can actually click, which is a different subject: a
   * nav that renders a link the IA does not contain is invisible to §7c.
   *
   * -11 folded Outlook into /future as a real `<section id="outlook">`, so a
   * `/future#<id>` nav link is hollow only when /future has no element with
   * that id — verified against the live ids collected from /future once here,
   * paired with a `/future#nope` planted control. */
  R.group('§4 · no rendered nav link is a hollow /future# fragment (every /future#<id> resolves on /future)');

  /* THE DROPDOWN MUST BE OPENED, AND EVERY SECTION'S, and the first run of
   * this section is why. Read off a freshly-loaded page the sweep found 55
   * anchors and ZERO protocol links — the panel only renders the section
   * currently open, so the absence assertion below was passing against a page
   * that contained no nav leaves at all. The paired positive control is what
   * caught it, which is the entire reason it is here.
   *
   * Sweeping only the Future column would be the same mistake one level in: a
   * hollow anchor that reappeared in any OTHER column would go unseen. So all
   * six open in turn and the hrefs accumulate. Hover, never click — the
   * section button's onClick NAVIGATES. */
  await page.goto(`${BASE}/future`, { waitUntil: 'networkidle' });
  const futureIds = new Set(await page.evaluate(() =>
    [...document.querySelectorAll('[id]')].map((el) => el.id).filter(Boolean)));
  R.ok(futureIds.size > 0, `collected ${futureIds.size} element id(s) on /future (floor: empty set would misclassify every fragment)`);
  const navShape = await page.evaluate(() => ({
    direct: [...document.querySelectorAll('nav.nav-main a.navitem')].map((a) => a.textContent.trim()),
    menus: [...document.querySelectorAll('nav.nav-main button.navitem')].map((b) => b.textContent.trim()),
  }));
  const sectionKeys = navShape.menus;
  R.ok(navShape.direct.length === 1 && sectionKeys.length === 4,
    `5 top-level nav items (1 direct: ${navShape.direct.join(', ')}; ${sectionKeys.length} dropdown sections to open: ${sectionKeys.join(', ')})`);

  const navHrefs = [];
  for (let i = 0; i < sectionKeys.length; i++) {
    await page.locator('button.navitem').nth(i).hover();
    /* WAIT ON *THIS* BUTTON, not on "some panel is open". The first version
       waited for `[aria-expanded="true"].length === 1` plus a non-empty panel
       — both already true of the PREVIOUS section, so the read raced the
       switch: 108 anchors accumulated where six sections hold 67, the Future
       column was missed entirely, and the positive control below read 0. The
       p4·03 click-and-read race, in a hover. */
    await page.waitForFunction(
      (idx) => {
        const btns = [...document.querySelectorAll('button.navitem')];
        return btns[idx]?.getAttribute('aria-expanded') === 'true' &&
               document.querySelectorAll('#nav-dd-panel a[href]').length > 0;
      },
      i, { timeout: 5000 },
    ).catch(() => {});
    navHrefs.push(...await page.evaluate(() =>
      [...document.querySelectorAll('#nav-dd-panel a[href]')].map((a) => a.getAttribute('href'))));
  }
  R.ok(navHrefs.length > 0, `${navHrefs.length} rendered dropdown anchors across ${sectionKeys.length} sections (floor: a closed nav would pass vacuously)`);
  const findHollowFutureAnchors = (hrefs, idSet) => hrefs.filter((h) => {
    if (!h || !h.includes('/future#')) return false;
    const frag = h.split('#')[1] || '';
    return !frag || !idSet.has(frag);
  });
  const futureFrags = navHrefs.filter((h) => h && h.includes('/future#'));
  const hollow = findHollowFutureAnchors(navHrefs, futureIds);
  R.ok(hollow.length === 0,
    hollow.length === 0
      ? `zero hollow /future# anchors rendered (${futureFrags.length} /future# link(s) resolved on /future: ${futureFrags.join(', ') || 'none'})`
      : `${hollow.length} hollow anchor(s) rendered (no matching id on /future): ${hollow.join(', ')}`);
  const ctrlHollow = findHollowFutureAnchors([...navHrefs, '/future#nope'], futureIds);
  R.ok(ctrlHollow.length === 1 && ctrlHollow[0] === '/future#nope',
    `CONTROL · injected /future#nope (id absent on /future) goes RED through the same hollow-anchor check (got: ${ctrlHollow.join(', ') || 'none'})`);
  const protoHrefs = navHrefs.filter((h) => h && h.includes('/future/protocol?p='));
  R.ok(protoHrefs.length >= IDS.length,
    `the protocol destinations render as real anchors (${protoHrefs.length} found) — the positive half, so the absence above cannot pass on a page with no links at all`);

  // ══ §5 · the peers relocation, in BOTH layers ══════════════════════════
  R.group('§5 · /about/peers -> /operate/peers is redirected server-side AND client-side');

  /* SERVER LAYER — asserted from configuration, because serve-dist emits no
   * 3xx by design (verify-redirects records the same limitation). What CAN be
   * checked offline is that the two layers declare the same pair. */
  const vercel = JSON.parse(readFileSync(join(__dirname, '..', 'vercel.json'), 'utf8'));
  const srvRow = vercel.redirects.find((r) => r.source === '/about/peers');
  R.ok(!!srvRow && srvRow.destination === ROUTE.OPERATE_PEERS && srvRow.statusCode === 301,
    `vercel.json 301s /about/peers -> ${srvRow ? srvRow.destination : '(absent)'}`);
  const cliRow = REDIRECTS.find((r) => r.from === '/about/peers');
  R.ok(!!cliRow && cliRow.to === ROUTE.OPERATE_PEERS,
    `routes.mjs mirrors it client-side -> ${cliRow ? cliRow.to : '(absent)'}`);

  /* NO CHAIN. `/peers` predates this move and pointed at `/about/peers`;
   * left alone it would now be hop one of two. verify-ia §6 reds on that
   * independently, and this states the property in the terms a reader cares
   * about: every redirect lands on something that is actually served. */
  const chained = REDIRECTS.filter((r) => REDIRECTS.some((o) => o.from === r.to));
  R.ok(chained.length === 0,
    chained.length === 0
      ? 'no redirect destination is itself a redirect source (no two-hop chains)'
      : `${chained.length} chained redirect(s): ${chained.map((r) => `${r.from} -> ${r.to}`).join(', ')}`);

  /* CLIENT LAYER — observable here. serve-dist does not redirect, so the old
   * path falls through to the SPA shell and <RedirectTo> does the work; that
   * is precisely the mirror we want to exercise. */
  await page.goto(`${BASE}/about/peers`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => location.pathname !== '/about/peers', null, { timeout: 8000 }).catch(() => {});
  const landed = new URL(page.url()).pathname;
  R.ok(landed === ROUTE.OPERATE_PEERS, `visiting the old /about/peers lands on ${landed}`);
  if (PEERS) {
  const peerCards = await page.locator('.v6-peer-grid > .v6-stagger').count();
  R.ok(peerCards >= 3, `and it lands on REAL CONTENT, not an empty shell (${peerCards} partner cards)`);

  // ══ §6 · the grid's responsive shape ═══════════════════════════════════
  /* verify-peers makes ZERO geometry assertions, so a 4-column-to-3-column
   * change is invisible to it. Column count is read off the COMPUTED
   * `grid-template-columns` — the resolved track list — rather than inferred
   * from card positions, which would also "pass" on a collapsed grid. */
  R.group('§6 · the peers grid is 3 / 2 / 1 columns across the repo\'s own bands');

  const cols = async (w, h) => {
    const c = await browser.newContext({ viewport: { width: w, height: h } });
    const pp = await c.newPage();
    await pp.goto(`${BASE}${ROUTE.OPERATE_PEERS}`, { waitUntil: 'networkidle' });
    /* p4·M3 FIX — WAIT FOR THE STAGGER, BECAUSE `networkidle` DOES NOT.
       The cards animate in on `stagger-rise` (styles.css: `var(--d-3)` = 300ms,
       per-card `animation-delay: calc(var(--stagger-i) * 45ms)`, fill
       `backwards`), so reading getBoundingClientRect().top at networkidle can
       read a TRANSFORM IN FLIGHT rather than the settled row, and each in-flight
       card contributes its own distinct `top` to the Set.

       AT FOUR PARTNERS THE LAST DELAY LANDED INSIDE networkidle's SLACK AND
       THIS ASSERTION WAS GREEN BY LUCK: the last card settled at 135 + 300 =
       435ms. At six it settles at 225 + 300 = 525ms — 90ms later — and the row
       count was measured varying 4-5 run to run on a slower machine. Nothing
       about the grid regressed; a legitimate content change exposed a latent
       defect in the INSTRUMENT. Same shape as p4·07's M5, where a break test
       that refused to fire turned out to be the gate's defect and not the
       page's.

       MEASURED HERE RATHER THAN ASSUMED, and the honest version is that this
       machine WINS the race: standalone 3/3 and in-chain, the unfixed gate read
       `2 rows of 3, 6 cards`. What a direct geometry probe DID catch is the
       mechanism itself — at networkidle the sixth card was still running, at
       `transform: matrix(1, 0, 0, 1, 0, 0.0418408)`, `opacity: 0.995816`, with
       `top` 607.542 against a settled 607.5. Sub-pixel here, 0.64px on the
       reporting machine, and enough to split the Set on a slower one. A gate
       that passes only sometimes is defective wherever it happens to be run.
       (CPU throttling does NOT reproduce it, and that is worth knowing: 4x, 6x
       and 10x all read 2 rows, because throttling delays networkidle by as much
       as it delays hydration and so makes the race EASIER to win.)

       WAITING ON THE ANIMATIONS THEMSELVES rather than on a sleep: exact, with
       no magic number to re-tune when a seventh partner arrives, and a no-op
       under reduced motion where getAnimations() returns []. All four viewports
       in this section share cols(), so one insertion covers all four. */
    await pp.evaluate(() => Promise.all(
      [...document.querySelectorAll('.v6-peer-grid > *')]
        .flatMap((el) => el.getAnimations())
        .map((a) => a.finished),
    ));
    const out = await pp.evaluate(() => {
      const g = document.querySelector('.v6-peer-grid');
      if (!g) return null;
      const tracks = getComputedStyle(g).gridTemplateColumns.split(' ').filter(Boolean).length;
      const items = [...g.children];
      const rows = new Set(items.map((el) => Math.round(el.getBoundingClientRect().top))).size;
      const de = document.documentElement;
      let over = 0;
      for (const el of document.querySelectorAll('body *')) {
        const b = el.getBoundingClientRect();
        if (b.width > 0 && b.right > de.clientWidth + 0.5) over++;
      }
      return { tracks, items: items.length, rows, over };
    });
    await c.close();
    return out;
  };

  const d = await cols(1440, 900);
  R.ok(d && d.tracks === 3, `1440 (desktop band): ${d ? d.tracks : 'no grid'} columns`);
  /* p4·M3 — THE ASSERTION IS UNCHANGED AND ITS MESSAGE IS NOT, because the
   * message had stopped describing what it measures. At four partners this
   * read "the fourth card WRAPS to a second row rather than padding the
   * first"; six partners in three columns is TWO FULL ROWS, so the sentence
   * named a card that is no longer the wrapping one while the number it
   * asserts (2) happened to stay correct. A step name must name what it runs —
   * and a stale one is worse here than elsewhere, because a reader checking
   * this gate would have gone looking for a half-empty second row that no
   * longer exists. The property is still `rows === 2`: the grid FLOWS into as
   * many rows as it needs and never pads a short one.
   *
   * p4·M6b — AND THAT LAST SENTENCE WAS TRUE OF THE PROPERTY AND FALSE OF THE
   * ASSERTION, which is why this went red on the seventh partner. `rows === 2`
   * is not "as many rows as it needs"; it is a literal that happened to equal
   * ceil(6 / 3). p4·M3 saw the hazard exactly — it wrote that "the number it
   * asserts (2) happened to stay correct" — corrected the MESSAGE and left the
   * LITERAL. Seven cards in three columns is 3 + 3 + 1, and a short last row is
   * the DESIGNED behaviour (`.v6-peer-grid` flows and deliberately never pads;
   * an empty cell is honest, a placeholder partner would not be).
   *
   * DERIVED NOW, and that is not a retreat from this repo's "recount, never
   * edit the literal to fit" rule — it is that rule applied to the right
   * subject. The ROSTER SIZE is pinned by a hand-written literal in
   * verify-peers §1 (`expectedPartnerCount === 7`), which is where an
   * unintended roster change must be caught. What THIS assertion owns is a
   * LAYOUT property that has to hold for any n: the grid occupies exactly
   * ceil(n / tracks) rows, so there is no padded row and no orphaned one. A
   * literal here cannot express that and reds on every roster change instead. */
  const wantRows = d ? Math.ceil(d.items / d.tracks) : -1;
  R.ok(d && d.rows === wantRows, `and the grid FLOWS into exactly the rows it needs and pads none (${d ? d.rows : '?'} rows for ${d ? d.items : '?'} cards in ${d ? d.tracks : '?'} columns, expected ${wantRows})`);

  const t = await cols(1000, 900);
  R.ok(t && t.tracks === 2, `1000 (the 769-1199 tablet band): ${t ? t.tracks : 'no grid'} columns`);

  const m = await cols(390, 844);
  R.ok(m && m.tracks === 1, `390 (phone): ${m ? m.tracks : 'no grid'} column`);
  /* THE ONE THAT WOULD HAVE CAUGHT A REAL REGRESSION. The <=768 layer
   * collapses grids by matching `[style*="grid-template-columns"]` — the
   * INLINE attribute. Moving this grid into a class means that blanket rule no
   * longer sees it, so the phone case now rests entirely on the class's own
   * mobile-first default. If that default were ever dropped, the desktop
   * three-column rule would not apply either and the grid would silently fall
   * back to ONE track anyway — which is why the overflow check below, not the
   * track count above, is the assertion with teeth here. */
  R.ok(m && m.over === 0, `and nothing overflows the viewport at 390 (${m ? m.over : '?'} elements past the edge)`);

  const n = await cols(320, 844);
  R.ok(n && n.tracks === 1 && n.over === 0, `320: ${n ? n.tracks : '?'} column, ${n ? n.over : '?'} elements past the edge`);
  }

  // ══ §7 · the FCMP++ audit is cited, and cited accurately ═══════════════
  if (FCMP) {
  R.group('§7 · the Trail of Bits audit renders as two dated, sourced resources');

  await page.goto(`${BASE}/future/protocol?p=fcmp`, { waitUntil: 'networkidle' });
  const res = await page.evaluate(() =>
    [...document.querySelectorAll('.v6-res')].map((a) => ({
      text: a.textContent.replace(/\s+/g, ' ').trim(),
      href: a.getAttribute('href'),
    })));
  R.ok(res.length >= 5, `the fcmp resources row renders ${res.length} entries (floor: an empty row would pass the absence checks below vacuously)`);

  const tob = res.find((r) => /Trail of Bits/i.test(r.text));
  R.ok(!!tob, 'a Trail of Bits resource is rendered');
  R.ok(!!tob && /trailofbits\/publications/.test(tob.href || ''),
    `it links Trail of Bits' own publications repo (${tob ? (tob.href || '').slice(0, 78) : 'n/a'})`);
  /* THE DATE IS THE REVIEW'S, NOT THE ANNOUNCEMENT'S. Trail of Bits' own
   * index dates this review Jul 2026 and their filename says 2026-07; the
   * MAGIC Grants post is Aug 2026. Dating the audit by its announcement is
   * the easy error and it is a month wrong, so the two are asserted apart. */
  R.ok(!!tob && /Jul 2026/.test(tob.text), `and is dated by the REVIEW (${tob ? tob.text.slice(0, 68) : 'n/a'})`);

  const mg = res.find((r) => /magicgrants\.org/.test(r.href || ''));
  R.ok(!!mg, 'the MAGIC Grants announcement is rendered');
  R.ok(!!mg && /Aug 2026/.test(mg.text), `and is dated by the POST (${mg ? mg.text.slice(0, 68) : 'n/a'})`);

  /* NO COMPLETION CLAIM. ToB's index marks this entry "fix review report";
   * that is their fact, not ours to restate as "fixed" or "resolved" on a
   * page that did not verify it. */
  const fcmpText = await page.innerText('body');
  const overclaim = ['findings fixed', 'all issues resolved', 'passed the audit', 'no findings']
    .filter((s) => fcmpText.toLowerCase().includes(s));
  R.ok(overclaim.length === 0,
    overclaim.length === 0
      ? 'no completion claim is made about the audit — the links say what they are'
      : `overclaim(s) on the page: ${overclaim.join(', ')}`);
  }

  // ══ §8 · xmr.club is described as what it is ═══════════════════════════
  /* A PAIR, and it has to be. The old copy called xmr.club "the social layer"
   * and a "community hub … discussion, projects, culture". Asserting only the
   * NEW words would stay green if the old paragraph were still on the page
   * beside them, so the old ones are asserted ABSENT too. Neither half is
   * checkable against the live site from CI — the gateway answers 403 to
   * CONNECT for xmr.club — and this gate does not pretend otherwise: it
   * checks what the repo SAYS, which is the operator's to review. */
  if (PEERS) {
  R.group('§8 · the xmr.club entry describes a directory, not a social hub');

  await page.goto(`${BASE}${ROUTE.OPERATE_PEERS}`, { waitUntil: 'networkidle' });
  const clubCard = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('.v6-peer-grid > .v6-stagger')];
    const c = cards.find((el) => /xmr\.club/i.test(el.innerText));
    return c ? c.innerText.replace(/\s+/g, ' ') : null;
  });
  R.ok(!!clubCard, 'the xmr.club card renders on the peers page');
  R.ok(!!clubCard && clubCard.length > 60, `and carries real copy (${clubCard ? clubCard.length : 0} chars — floor, so the absences below are not vacuous)`);

  const STALE = ['social layer', 'where the humans hang out', 'meetup coordination', 'discussion, projects, culture'];
  const survived = STALE.filter((s) => clubCard && clubCard.toLowerCase().includes(s.toLowerCase()));
  R.ok(survived.length === 0,
    survived.length === 0
      ? 'none of the four superseded descriptions survive'
      : `superseded copy still on the page: ${survived.join(' | ')}`);
  R.ok(!!clubCard && /audited/i.test(clubCard) && /director|directory/i.test(clubCard),
    'the card describes an audited directory');

  /* NO COUNTS. A listing total would be true on the day it shipped and wrong
   * the day the directory grew — the same rot SITE_PR was built to detect.
   * Scoped to the xmr.club card so the site's own live figures elsewhere are
   * not in range. */
  const clubDigits = (clubCard || '').match(/\b\d[\d,]{1,}\b/g) || [];
  R.ok(clubDigits.length === 0,
    clubDigits.length === 0
      ? 'the xmr.club card quotes no counts (nothing to go stale)'
      : `the card quotes ${clubDigits.length} number(s): ${clubDigits.join(', ')}`);

  /* DIFFERENTIATION. Two partners now occupy no-KYC territory; the page must
   * say how they differ or it is describing one project twice. */
  const peersText = await page.innerText('body');
  /* THE DIFFERENTIATION LIVES IN `body[]`, WHICH THE CARD DOES NOT RENDER —
   * the card shows `blurb`, and `body` is the "our brief" modal. Asserted
   * against the card, this went red against correct copy on its first run: a
   * true fact about the wrong element. Open the brief. */
  R.ok(/kyc\.rip/i.test(peersText), 'kyc.rip is itself still on the page');

  const clubIdx = await page.evaluate(() =>
    [...document.querySelectorAll('.v6-peer-grid > .v6-stagger')].findIndex((el) => /xmr\.club/i.test(el.innerText)));
  R.ok(clubIdx >= 0, `located the xmr.club card (index ${clubIdx})`);
  /* The exact aria-label, NOT a role+name regex. The Card itself carries
     role="button" (the whole card is clickable), so `getByRole('button',
     { name: /our brief/i })` resolves to TWO elements and Playwright's strict
     mode throws — which CRASHED this section on its first run and took the
     four assertions below with it. p3·16 recorded the same shape from the
     other side: one unresolvable locator masking every later assertion. */
  await page.locator(`button[aria-label="Read our brief on xmr.club"]`).click();
  await page.waitForSelector('[role="dialog"]', { timeout: 8000 });
  const brief = (await page.locator('[role="dialog"]').innerText()).replace(/\s+/g, ' ');
  R.ok(brief.length > 200, `the brief opens and carries ${brief.length} chars (floor)`);
  R.ok(/xmr\.club/i.test(brief), 'and it is xmr.club\'s brief');
  R.ok(/kyc\.rip/i.test(brief),
    'the brief names kyc.rip, so the two no-KYC partners are told apart rather than described twice');
  R.ok(/rubric|methodology/i.test(brief) && /curator/i.test(brief),
    'and it describes the published rubric and the curator\'s stack — the site\'s own headings');
  const staleBrief = STALE.filter((s) => brief.toLowerCase().includes(s.toLowerCase()));
  R.ok(staleBrief.length === 0,
    staleBrief.length === 0
      ? 'no superseded description survives in the brief either'
      : `superseded copy in the brief: ${staleBrief.join(' | ')}`);
  }

  // ══ §9 · each protocol leads to its own simulator ══════════════════════
  R.group('§9 · each protocol leads to its own simulator');

  for (const id of OWN) {
    const i = IDS.indexOf(id);
    await page.goto(`${BASE}/future/protocol?p=${id}`, { waitUntil: 'domcontentloaded' });
    const button = page.locator('main button.proto-btn');
    await button.first().waitFor();
    const label = `RUN THE ${TAGS[i].toUpperCase()} SIMULATOR`;
    const shown = (await button.allInnerTexts()).join(' | ');
    R.ok(shown.includes(label) && !shown.includes('SIMULATOR PENDING') && (await button.first().isEnabled()), `${TAGS[i]} offers it ("${shown}")`);
    await button.first().click();
    await page.waitForURL((u) => u.pathname === ROUTE.LEARN_SIM, { timeout: 8000 }).catch(() => {});
    const at = new URL(page.url());
    R.ok(at.pathname === ROUTE.LEARN_SIM && at.searchParams.get('p') === id, `and its button lands on it, not on another (${at.pathname}${at.search})`);
  }

  // Comments are stripped, or the words that describe the button would do for the button.
  const detail = readFileSync(join(__dirname, 'src', 'pages', 'future', 'ProtocolDetail.tsx'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .split('\n').map((l) => l.replace(/(^|[^:])\/\/.*$/, '$1')).join('\n');
  R.ok(/SIM_IDS\.has\(p\.sim\)/.test(detail) && /SIMULATOR PENDING/.test(detail),
    'a protocol without a simulator would say so and lead nowhere (ProtocolDetail.tsx, without its comments)');

  if (oldPage(ROUTE.LEARN_SIM, '§9: an unknown ?p= is named and no other simulator stands in for it', R)) {
  await page.goto(`${BASE}${ROUTE.LEARN_SIM}?p=definitely-not-a-simulator`, { waitUntil: 'domcontentloaded' });
  await page.locator('[role="alert"]').waitFor({ timeout: 8000 }).catch(() => {});
  const alert = (await page.locator('[role="alert"]').allInnerTexts()).join(' ');
  R.ok(alert.includes('definitely-not-a-simulator') && !/decoy selection/i.test(alert),
    'an unknown simulator is named and no other one stands in for it');
  }

  // ══ §10 · the review of FCMP++ ═════════════════════════════════════════
  if (FCMP) {
  R.group('§10 · the review of FCMP++ is told on its page, and claims no more than it found');

  await page.goto(`${BASE}/future/protocol?p=fcmp`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-proto-review]').waitFor({ timeout: 8000 }).catch(() => {});
  const review = await page.evaluate(() => {
    const el = document.querySelector('main [data-proto-review]');
    const flat = (n) => (n?.textContent || '').replace(/\s+/g, ' ').trim();
    return el && { text: flat(el), kicker: flat(el.querySelector('.kicker')), scope: flat(el.querySelector('[data-review-scope]')), hrefs: [...el.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')), all: flat(document.querySelector('main')) };
  });
  R.ok(!!review, 'the page has a block about it');
  if (review) {
    R.ok(/Trail of Bits/i.test(review.text) && /\bJuly 2026/.test(review.kicker), `it names who reviewed, and when ("${review.kicker}")`);
    R.ok(/six/i.test(review.text) && /informational/i.test(review.text), 'what was found: six, informational');
    // What was reviewed is what stops `audited` from being read as said of the protocol or of the network.
    R.ok(review.scope.length > 30 && /implementation/i.test(review.scope), `what was reviewed ("${review.scope.slice(0, 72)}…")`);
    R.ok(review.hrefs.some((h) => /trailofbits\/publications/.test(h || '')), 'and where the report is');
    /* Not a ban of words: the page has to say that FCMP++ is not on mainnet, and it quotes the reviewers on
     * `exploitable behavior`. What it may not do is both in one sentence, a claim that a running network is
     * free of exploits. The two controls show that the split finds either kind. */
    const sentences = review.all.split(/(?<=[.!?])\s+/).filter((s) => s.trim());
    const exploit = (s) => /\bexploit\w*\b|\bvulnerab\w*\b/i.test(s), deployed = (s) => /\bmainnet\b|\bin production\b|\bdeployed\b/i.test(s);
    const both = sentences.filter((s) => exploit(s) && deployed(s));
    R.ok(sentences.length > 8 && sentences.some(exploit) && sentences.some(deployed) && both.length === 0,
      `no sentence claims that a running network is free of exploits (${both.length} of ${sentences.length}: ${JSON.stringify(both.slice(0, 2))})`);
    R.ok(/not (a review of a running network|on mainnet)|has not activated on mainnet/i.test(review.all), 'and the page says that FCMP++ is not on mainnet');
  }

  // ══ §11 · the pulse of a protocol's repository ═════════════════════════
  R.group("§11 · the pulse of a protocol's repository");

  const pulsed = async ({ fails = false, width = 1440 } = {}) => {
    const c = await browser.newContext({ viewport: { width, height: 900 } });
    await c.route('**/api/**', (r) => r.fulfill({ status: 503, json: { error: 'off' } }));
    await mockStatus(c);
    const asked = [];
    await c.route('**/api/feeds?*', (r) => {
      const repo = new URL(r.request().url()).searchParams.get('repo');
      const ago = (days) => new Date(Date.now() - days * 86_400_000).toISOString();
      asked.push(repo);
      return fails
        ? r.fulfill({ status: 500, json: { error: 'upstream', hint: null } })
        : r.fulfill({ json: { source: 'ghrepo', fetchedAt: ago(0), repo, stars: 4242, pushed: ago(repo === 'Cuprate/cuprate' ? 200 : 3), issues: 17, issueAt: ago(2) } });
    });
    return { page: await c.newPage(), asked, close: () => c.close() };
  };
  {
    const { page: p, asked, close } = await pulsed();
    const read = async (id) => {
      await p.goto(`${BASE}/future/protocol?p=${id}`, { waitUntil: 'load' });
      await p.waitForFunction(() => document.querySelector('main').innerText.includes('★ 4,242'), null, { timeout: 8000 }).catch(() => {});
      await p.evaluate(() => new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go))));
      return (await p.locator('main').innerText()).replace(/\s+/g, ' ');
    };
    const both = OWN.includes('cuprate');
    if (both) {
    const quiet = await read('cuprate');
    R.ok(/last push 200d ago · push quiet/.test(quiet) && !/repo quiet/i.test(quiet), 'a repository without a push for 200 days is "push quiet", which is said of its pushes and not of the whole repository');
    }
    const fcmp = await read('fcmp');
    R.ok(/★ 4,242 · open issues 17 \(incl\. PRs\)/.test(fcmp) && /last push 3d ago/.test(fcmp) && !/push quiet/.test(fcmp), 'its figures are the answer\'s, and the issues say that they count the pull requests');
    R.ok(/read \d+[mhd] ago via \/api\/feeds/.test(fcmp) && !/refreshed every/i.test(fcmp), `it says how old its reading is, and no promise of when it is read again ("${(fcmp.match(/read \d+\w ago[^★]{0,16}/) || ['none'])[0]}")`);
    const cold = [...asked];
    const again = await read('fcmp');
    R.ok(cold.length === (both ? 2 : 1) && (!both || cold[0] === 'Cuprate/cuprate') && again.includes('★ 4,242') && asked.length === cold.length, `each repository is asked for once, and not again on a reload within a day (${asked.join(', ')})`);
    await close();
  }
  for (const width of [1440, 820, 390]) {
    const { page: p, close } = await pulsed({ fails: true, width });
    await p.goto(`${BASE}/future/protocol?p=fcmp`, { waitUntil: 'domcontentloaded' });
    await p.locator('[data-pulse-state="fail"]').waitFor({ timeout: 15_000 }).catch(() => {});
    const down = await p.evaluate(() => {
      const main = document.querySelector('main.main');
      return {
        said: (document.querySelector('[data-pulse-state="fail"]')?.innerText ?? '').replace(/\s+/g, ' '),
        rest: !!document.querySelector('main [data-proto-review]'),
        over: Math.max(main.scrollWidth - main.clientWidth, document.documentElement.scrollWidth - innerWidth),
        past: [...main.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.right > innerWidth + 0.5; }).length,
      };
    });
    if (width === 1440) R.ok(down.said.includes('/api/feeds') && down.said.includes('src=ghrepo') && !/fetching via/i.test(down.said) && down.rest, `without an answer it names what failed, no longer says that it is fetching, and the rest of the page stands ("${down.said.slice(0, 90)}…")`);
    R.ok(down.said !== '' && down.over <= 0 && down.past === 0, `${width}: and that long address widens nothing (over by ${down.over}px, ${down.past} elements past the edge)`);
    await close();
  }
  }

} catch (err) {
  R.ok(false, `Test crashed: ${err.message}`);
} finally {
  await browser.close();
}

process.exit(R.finish());
