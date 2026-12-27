/**
 * verify-ia.mjs — Information Architecture Agreement Gate
 *
 * Offline assertion that four source artifacts agree on navigation restructure.
 * Verifies: routes.mjs (canonical), vercel.json (13 server 301s), App.tsx (13 client mirrors, derived),
 * nav/ia.ts (the one list of pages), and MoneroPage.tsx (hash-based nav for 2 client-only transitions).
 *
 * Cannot verify: HTTP 301 status codes (marked R.fixture), runtime routing, URL fragment delivery.
 * Hash rows and identity rows are never served by vercel.json — they are documented and skipped.
 *
 * Run: node verify-ia.mjs (from app/ directory)
 * Exit code: result count from R.finish()
 * ── IF AN OLD PATH EVER APPEARS HERE, DO NOT SWEEP IT ────────────────────
 * As written, this file contains NO pre-restructure path literal — every
 * path it reasons about comes from REDIRECTS or from vercel.json, and a
 * grep for /mempool, /markets, /education, /simulate, /node, /peers,
 * /sources and /network returns nothing but this paragraph. The banner used
 * to claim the opposite ("every pre-restructure path here IS a redirect
 * source"), which read as a standing exemption over two files that had
 * nothing to exempt — an open invitation to add a hardcoded literal under
 * its cover. Corrected in v6.1.6's review rather than deleted, because the
 * RULE still applies the day someone needs one:
 *
 * an old path written here would be a redirect SOURCE, i.e. the thing under
 * test. A sweep that 'modernised' it to its destination would delete the
 * assertion while leaving it looking green — the gate would then prove that
 * /live/mempool redirects to /live/mempool. This file and
 * verify-redirects.mjs are the two deliberate exclusions from the v6.1.6
 * route-literal sweep.
 */

import { makeReporter } from './verify-reporter.mjs';
import { FOLDERS } from './scripts/folders.mjs';
// REDIRECTS is the canonical old->new map. It lives in scripts/routes.mjs so that
// App.tsx, ia.ts and this gate all read ONE list; vercel.json restates it as static
// JSON only because JSON cannot import, and verify-redirects.mjs proves they agree.
let REDIRECTS = [];
let HASH_REDIRECTS = [];
try { ({ REDIRECTS, HASH_REDIRECTS } = await import('./scripts/routes.mjs')); REDIRECTS ??= []; HASH_REDIRECTS ??= []; } catch { REDIRECTS = []; HASH_REDIRECTS = []; }
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const R = makeReporter('verify-ia');

let routes = [];
let vecelRedirects = [];
let appNavigates = [];

/**
 * Strip `//` and block comments, preserving length and newlines.
 * Code legitimately names its own banned patterns in documentation, so a naive
 * substring must not match comments.
 */
function stripComments(src) {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const two = src.slice(i, i + 2);
    if (two === '//') {
      while (i < src.length && src[i] !== '\n') { out += ' '; i++; }
    } else if (two === '/*') {
      while (i < src.length && src.slice(i, i + 2) !== '*/') { out += src[i] === '\n' ? '\n' : ' '; i++; }
      out += '  '; i += 2;
    } else {
      out += src[i]; i++;
    }
  }
  return out;
}

/**
 * Strip single and double quoted strings, preserving length and newlines.
 * Prevents substring collisions with string literals in the code.
 */
function stripStrings(src) {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '"' || ch === "'") {
      const quote = ch;
      out += ' '; i++;
      while (i < src.length && src[i] !== quote) {
        out += src[i] === '\n' ? '\n' : ' '; i++;
      }
      if (i < src.length) { out += ' '; i++; } // closing quote
    } else if (ch === '`') {
      out += ' '; i++;
      while (i < src.length && src[i] !== '`') {
        out += src[i] === '\n' ? '\n' : ' '; i++;
      }
      if (i < src.length) { out += ' '; i++; } // closing backtick
    } else {
      out += src[i]; i++;
    }
  }
  return out;
}

// ============================================================================
// §1 · routes.mjs canonical list
// ============================================================================
R.group('§1 · routes.mjs exports exactly 18 ROUTES in specified order');

try {
  const routesModule = await import(pathToFileURL(join(__dirname, 'scripts', 'routes.mjs')).href);
  routes = routesModule.ROUTES;

  if (!Array.isArray(routes)) {
    R.ok(false, 'ROUTES is not an array');
  } else {
    // 14 ROUTES and 12 REDIRECTS are different numbers; a blanket rename of one
    // caught the other and left this message reading "expected 12" while the
    // assertion correctly tested 13. Harmless to the result, corrosive to trust
    // in the output — a gate whose text disagrees with its own condition is the
    // reason people stop reading gate logs.
    //
    // p4·04 · 14 -> 15. THREE literals move together in this section, not two:
    // the group title above, the count here, and the order array below. The
    // title is prose and cannot red, which is exactly why it is the one that
    // rots — it is listed here so the next sweep counts three.
    //
    // p3·16 · 13 -> 14. THIS SECTION IS WHY THE PROMPT'S REGISTRATION SWEEP WAS
    // INCOMPLETE, and it is worth naming: that sweep listed §7 (routes<->ia,
    // both directions) as verify-ia's stake in a new route, which is true and
    // is not the assertion a new route hits FIRST. §1 pins the COUNT and the
    // ORDER as literals, so `/operate/superstress` reddened two assertions here
    // before §7 was ever reached. A count literal one hop from the thing that
    // changed is exactly the p2·10 CHUNK_COUNT lesson in a different file.
    // p4·06 · 16 -> 17, and the THIRD literal (the group title above) moves
    // with them, exactly as the p4·04 note below says to count.
    // p4·07 · 17 -> 18, all THREE literals, exactly as the note above says
    // to count them.
    // p4·M12 · 18 -> 19, all THREE literals, exactly as the note above says
    // to count them. The nineteenth is /about/terms, appended LAST so the
    // About column's own header destination (cols[0].items[0].p) is unmoved.
    // -11 (V7-03 part 2): 19 -> 17. /future/outlook folded into /future#outlook
    // and /operate/superstress/explorer folded into /operate/superstress#explorer;
    // both keep 301 redirects. All THREE literals (group title, length, expected).
    // The Tree (/future/tree), after the Updates page: 17 -> 18, all three again.
    R.ok(routes.length === 18, `ROUTES length: ${routes.length} (expected 18)`);

    const expected = [
      '/', '/live/mempool', '/live/markets', '/live/markets/thesis',
      '/live/network', '/learn', '/learn/sim', '/monero', '/future',
      '/future/tree', '/future/protocol', '/operate/node', '/operate/mine',
      '/operate/superstress',
      '/operate/peers', '/about/sources', '/about/site', '/about/terms',
    ];

    const ordered = routes.length === expected.length &&
                    routes.every((r, i) => r === expected[i]);
    R.ok(ordered, ordered ? 'Order matches spec' : `Order mismatch at position ${routes.findIndex((r, i) => r !== expected[i])}`);
  }
} catch (e) {
  R.ok(false, `import failed: ${e.message}`);
}

// ============================================================================
// §2 · vercel.json structure: 18 path redirects + 1 www host redirect + explicit rewrites (X8)
// ============================================================================
R.group('§2 · vercel.json: 18 path redirects + 1 www host redirect (all 301, no /api/) + explicit rewrites (no catch-all)');

let vercelJsonContent;
try {
  const vercelPath = join(__dirname, '..', 'vercel.json');
  vercelJsonContent = JSON.parse(readFileSync(vercelPath, 'utf8'));

  // Check redirects array (18 path redirects + 1 www->apex host redirect = 19 entries)
  if (!Array.isArray(vercelJsonContent.redirects)) {
    R.ok(false, `redirects is ${typeof vercelJsonContent.redirects} (expected array of 19)`);
  } else {
    const hostRedirects = vercelJsonContent.redirects.filter(r => Array.isArray(r.has) && r.has.length > 0);
    const pathRedirects = vercelJsonContent.redirects.filter(r => !Array.isArray(r.has) || r.has.length === 0);

    R.ok(pathRedirects.length === 18, `path redirects.length: ${pathRedirects.length} (expected 18)`);
    const wwwRule = hostRedirects.find(
      r => r.source === '/:path*' &&
           r.destination === 'https://xmr.irish/:path*' &&
           r.statusCode === 301 &&
           r.has.some(h => h.type === 'host' && h.value === 'www.xmr.irish')
    );
    R.ok(hostRedirects.length === 1 && wwwRule !== undefined,
      wwwRule ? 'host redirect www.xmr.irish/:path* -> https://xmr.irish/:path* (301) exists' : `expected 1 www->apex host redirect, got ${hostRedirects.length}`);

    if (vercelJsonContent.redirects.length > 0) {
      const all301 = vercelJsonContent.redirects.every(r => r.statusCode === 301);
      R.ok(all301, all301 ? `All ${vercelJsonContent.redirects.length} redirects have statusCode 301` : 'Some redirects lack statusCode 301');

      const hasApiSource = vercelJsonContent.redirects.some(r => r.source.startsWith('/api/'));
      R.ok(!hasApiSource, hasApiSource ? 'Found /api/ sources in redirects' : 'No /api/ sources');

      vecelRedirects = pathRedirects.map(r => ({ source: r.source, destination: r.destination }));
    }
  }

  // Check rewrites array (X8: NO SPA catch-all; explicit /api/xmr + /live/mempool/tx/:txid + default-tab aliases)
  if (!Array.isArray(vercelJsonContent.rewrites)) {
    R.ok(false, `rewrites is ${typeof vercelJsonContent.rewrites} (expected array)`);
  } else {
    const spaCatchAll = vercelJsonContent.rewrites.find(
      r => r.source === '/((?!api/).*)' || r.source === '/(.*)'
    );
    R.ok(spaCatchAll === undefined,
      spaCatchAll === undefined ? 'no SPA catch-all rewrite (X8 real 404s active)' : `SPA catch-all still present: ${spaCatchAll.source}`);

    const txRewrite = vercelJsonContent.rewrites.find(
      r => r.source === '/live/mempool/tx/:txid' && r.destination === '/live/mempool/index.html'
    );
    R.ok(txRewrite !== undefined,
      txRewrite ? 'explicit dynamic tx rewrite /live/mempool/tx/:txid -> /live/mempool/index.html exists' : 'missing /live/mempool/tx/:txid -> /live/mempool/index.html rewrite');

    const apiRewrite = vercelJsonContent.rewrites.find(
      r => r.source === '/api/xmr/:path*' && r.destination === '/api/xmr?_p=:path*'
    );
    R.ok(apiRewrite !== undefined,
      apiRewrite ? 'explicit /api/xmr/:path* rewrite exists' : 'missing /api/xmr/:path* rewrite');
  }

  R.info('Vercel evaluates rewrites and redirects before filesystem lookup — array position does not determine evaluation order.');

} catch (e) {
  R.ok(false, `parse error: ${e.message}`);
}

// ============================================================================
// §3 · App.tsx Navigate routes (client-side)
// ============================================================================
/* §3 · App.tsx DERIVES its client mirrors; it does not restate them.
 *
 * This assertion was rewritten, and the reason matters more than the code.
 * It used to regex App.tsx for literal
 *   <Route path="X" element={<Navigate to="Y" replace />} />
 * and count 12 of them. Two things were wrong with that.
 *
 * First, it mandated a defect. React Router's `to` is `string | Partial<Path>`,
 * and a string literal cannot carry `location.search` — so every one of those
 * redirects DROPPED THE QUERY STRING. `/mempool?v=reactor` would have landed
 * on `/live/mempool` with the view silently gone, on exactly the shared-link
 * shape requirement 1 exists to protect. A gate that requires the broken form
 * is worse than no gate: it converts a defect into a compliance obligation.
 * The correct component is `routes/RedirectTo.tsx`, which appends
 * `search + hash` and substitutes `:params`.
 *
 * Second, the redirect map now has ONE authority — `scripts/routes.mjs`'s
 * REDIRECTS — and App.tsx maps over it. There are no literal <Route path="/old">
 * strings left to count, and there should not be. Counting them would push the
 * list back into being hand-maintained, which is the duplication this whole
 * change removes.
 *
 * So what is checked here is DERIVATION, not enumeration: App.tsx imports
 * REDIRECTS, maps it, and restates no redirect source of its own. The
 * REDIRECTS <-> vercel.json agreement is a separate gate (verify-redirects.mjs)
 * because vercel.json is static JSON and cannot import the source of truth.
 */
R.group('§3 · App.tsx derives its client mirrors from REDIRECTS (does not restate them)');

try {
  const appPath = join(__dirname, 'src', 'App.tsx');
  const appSource = stripComments(readFileSync(appPath, 'utf8'));

  R.ok(/from\s+["'][^"']*scripts\/routes\.mjs["']/.test(appSource),
    'imports the canonical route module');
  R.ok(/\bREDIRECTS\b/.test(appSource) && /REDIRECTS\s*\.\s*map\s*\(/.test(appSource),
    'maps over REDIRECTS to generate its redirect routes');
  R.ok(/\bRedirectTo\b/.test(appSource),
    'uses RedirectTo (preserves search + hash) rather than a bare <Navigate to="literal">');

  // A literal old path in App.tsx means the list drifted back to hand-maintained.
  const restated = REDIRECTS
    .map((r) => r.from)
    .filter((from) => !from.includes(':'))
    .filter((from) => new RegExp(`["']${from}["']`).test(appSource));
  R.ok(restated.length === 0,
    restated.length === 0
      ? 'restates no redirect source as a literal'
      : `restates ${restated.length} redirect source(s) literally: ${restated.join(', ')} — the map has one authority`);
} catch (e) {
  R.ok(false, `App.tsx parse failed: ${e.message}`);
}

// ============================================================================
// §4 · /pro absence
// ============================================================================
/* §4 · /pro appears NOWHERE. It never existed.
 *
 * `/pro` is not a legacy URL — it is fiction inherited from
 * docs/v6-mockups/nav-ia-mockup.html, whose IA describes a larger site than
 * this repo has ever had, alongside the equally-fictional /operate/pro.
 *
 * A redirect for it was proposed on the argument that a 301 for a URL nobody
 * ever held is free insurance. It is not free: it manufactures a connection
 * the repo's history does not support, and Requirement 1 protects EXISTING
 * URLs. This guard exists specifically to resist that argument, so it asserts
 * absence in both directions rather than merely not-a-route.
 */
R.group('§4 · /pro appears nowhere — never a route, never a redirect source or destination');

if (routes.length > 0) {
  R.ok(!routes.includes('/pro'), 'absent from ROUTES');
}
R.ok(!REDIRECTS.some((r) => r.from === '/pro' || r.to === '/pro'),
  'absent from the canonical REDIRECTS map (both directions)',
  'a redirect for a URL that never existed manufactures history the repo does not have');
if (vecelRedirects.length > 0) {
  R.ok(!vecelRedirects.some((r) => r.source === '/pro' || r.destination === '/pro'),
    'absent from vercel.json redirects (both directions)');
}

// ============================================================================
// §5 · No collision between redirect sources and ROUTES
// ============================================================================
R.group('§5 · No redirect source collides with a prerendered ROUTES entry');

if (vecelRedirects.length === 0 || routes.length === 0) {
  R.skip('redirects or ROUTES unavailable', `redirects: ${vecelRedirects.length}, routes: ${routes.length}`);
} else {
  const collisions = vecelRedirects.filter(r => routes.includes(r.source));
  R.ok(collisions.length === 0,
    collisions.length === 0
      ? `No collisions (${vecelRedirects.length} redirects checked against ${routes.length} routes)`
      : `${collisions.length} collisions: ${collisions.map(c => c.source).join(', ')}`);
}

// ============================================================================
// §6 · Redirect destinations resolve
// ============================================================================
R.group('§6 · Every redirect destination resolves (static prefix in ROUTES or parameterised)');

if (vecelRedirects.length === 0 || routes.length === 0) {
  R.skip('redirects or ROUTES unavailable', `redirects: ${vecelRedirects.length}, routes: ${routes.length}`);
} else {
  const unresolved = [];

  for (const redirect of vecelRedirects) {
    // Strip query string and fragment for resolution check
    const destWithoutQuery = redirect.destination.split('?')[0].split('#')[0];

    // Extract static prefix: stop at first :
    // /learn/sim?p=:id → /learn/sim, /live/mempool/tx/:txid → /live/mempool
    let prefix = destWithoutQuery;
    const colonIdx = prefix.indexOf(':');
    if (colonIdx !== -1) {
      prefix = prefix.substring(0, colonIdx);
    }
    prefix = prefix.replace(/\/$/, ''); // Trim trailing /

    // A destination resolves if it IS a route, or if it sits UNDER one.
    // /live/mempool/tx/:txid is deliberately absent from ROUTES (parameterised,
    // no finite set to prerender) but is served by App.tsx beneath
    // /live/mempool. Requiring an exact ROUTES hit would fail a correct tree —
    // the same class of unsatisfiable assertion already removed from §2.
    // Segment boundary matters: `startsWith(route)` alone would let
    // /live/marketsX resolve against /live/markets.
    const under = (p) => routes.some((r) => r !== '/' && (p === r || p.startsWith(r + '/')));
    const found = routes.includes(destWithoutQuery) || routes.includes(prefix) || under(prefix);
    if (!found) {
      unresolved.push(`${redirect.destination} (prefix: ${prefix})`);
    }
  }

  R.ok(unresolved.length === 0,
    unresolved.length === 0
      ? `All ${vecelRedirects.length} destinations resolve`
      : `${unresolved.length} unresolved: ${unresolved.join('; ')}`);

  R.info('Prefix resolution: /learn/:tab and /learn/sim?p=:id match against /learn prefix, not proof the :param route exists in App.tsx');
}

// ============================================================================
// §7 · nav/ia.ts, the one list of pages
// ============================================================================
/* The row under the header, the map, the door, the foot and the error screen
 * all read this list, so whatever is wrong in it is wrong everywhere at once.
 * An import that fails is a FAIL and never a skip: the list is what is tested. */
R.group('§7 · nav/ia.ts is one list: each page once, and each address opens a page');

const TX = '/live/mempool/tx/' + '0123456789abcdef'.repeat(4);
const src = (...p) => stripComments(readFileSync(join(__dirname, 'src', ...p), 'utf8'));
const load = (...p) => import(pathToFileURL(join(__dirname, 'src', ...p)).href);

let ia = null;
let tabPaths = [];
let protocolIds = [];
try {
  ia = await load('nav', 'ia.ts');
  /* Overview is /monero itself and Journey is /learn itself. */
  const { MONERO_TABS } = await load('pages', 'monero', 'tabs.ts');
  const { EDU_TABS } = await load('pages', '_education', 'tabs.ts');
  tabPaths = [
    ...MONERO_TABS.map(({ id }) => (id === 'overview' ? '/monero' : `/monero/${id}`)),
    ...EDU_TABS.map(({ id }) => (id === 'journey' ? '/learn' : `/learn/${id}`)),
  ];
  /* The five are pages in folders of src/v7, and ids.ts says at which ?p= each stands. */
  protocolIds = FOLDERS.filter((f) => f.at.startsWith('/future/protocol?p=')).map((f) => f.at.split('?p=')[1]);
} catch (e) {
  R.ok(false, `§7 could not run: ${e.message}`);
}

if (ia && R.ok(routes.length > 0 && tabPaths.length === 12 && protocolIds.length === 5,
  `the list is checked against ${routes.length} routes, ${tabPaths.length} tabs and ${protocolIds.length} protocols (${protocolIds.join(', ')})`)) {
  const { IA, NAV_IA, PAGES, WORDS, pageAt, wordOf } = ia;
  const said = (list) => (list.length ? list.join(' · ') : 'none');
  const twice = (list) => list.filter((x, i) => list.indexOf(x) !== i);

  const words = NAV_IA.map((s) => s.label);
  R.ok(words.join(' · ') === 'Live · Learn · Explore · Updates · Take part', `the five words, in their order (${words.join(' · ')})`);
  R.ok(IA.length === 6 && IA[5].key === 'about' && IA[5].nav === 'footer' && !NAV_IA.includes(IA[5]),
    'About is the sixth, in the foot and not among the words');
  R.ok(IA.every((s) => s.path === s.cols[0].items[0].p), 'a word leads to the first page of its list');

  /* The map, the door and the foot all draw this list. */
  const updates = IA.find((s) => s.key === 'updates')?.cols[0].items.map((x) => x.p) ?? [];
  R.ok(PAGES.length === 31 && updates.slice(0, 3).join() === '/future,/future/tree,/future/protocol',
    `${PAGES.length} pages, and Updates leads to the page of the upgrade, then to the tree, then to the protocols (${updates.slice(0, 3).join(', ')})`);
  const missing = [...routes.filter((r) => r !== '/' && r !== '/learn/sim'), ...tabPaths, ...protocolIds.map((id) => `/future/protocol?p=${id}`)]
    .filter((p) => !PAGES.some((x) => x.p === p));
  R.ok(missing.length === 0, `every route but Home and the simulators, every tab and every protocol is in the list (missing: ${said(missing)})`);
  const lost = PAGES.map((x) => x.p)
    .filter((p) => !routes.includes(p) && !tabPaths.includes(p) && !protocolIds.some((id) => p === `/future/protocol?p=${id}`));
  R.ok(lost.length === 0, `every address in the list opens a page (dead: ${said(lost)})`);

  const names = [...PAGES.map((x) => x.l), ...IA.map((s) => s.label), ia.HOME.l].map((l) => l.toLowerCase());
  R.ok(twice(names).length === 0, `no name stands for two pages, or for a page and a word (${said(twice(names))})`);
  R.ok(twice(PAGES.map((x) => x.p)).length === 0 && twice(PAGES.map((x) => x.id)).length === 0,
    `no address and no id stands twice (${said([...twice(PAGES.map((x) => x.p)), ...twice(PAGES.map((x) => x.id))])})`);
  const bare = PAGES.filter((x) => !x.l.trim() || !x.line.trim() || !/^#[0-9A-F]{6}$/.test(x.hue) || !WORDS[x.id]).map((x) => x.id);
  R.ok(bare.length === 0, `each page has a name, a line, a colour and words to find it by (bare: ${said(bare)})`);
  const stray = Object.keys(WORDS).filter((id) => !PAGES.some((x) => x.id === id));
  R.ok(stray.length === 0, `and no words stand for a page that is not there (${said(stray)})`);

  /* Its pictures: the small one in the map, the wide one on the door that leads to it. */
  const size = (file) => {
    if (!existsSync(file)) return 'missing';
    const b = readFileSync(file);
    const kind = b.toString('latin1', 12, 16);
    if (kind === 'VP8 ') return `${b.readUInt16LE(26) & 0x3fff}x${b.readUInt16LE(28) & 0x3fff}`;
    return kind === 'VP8X' ? `${b.readUIntLE(24, 3) + 1}x${b.readUIntLE(27, 3) + 1}` : `a ${kind} file`;
  };
  const drawn = PAGES.flatMap(({ id }) => [[`th-${id}`, '186x132'], [`nx-${id}`, '1384x300']])
    .map(([name, is]) => [name, is, size(join(__dirname, 'public', 'nav', `${name}.webp`))]).filter(([, is, found]) => found !== is);
  R.ok(drawn.length === 0, `each page has its two pictures, as large as the map and the door say (${said(drawn.map(([name, , found]) => `${name}: ${found}`))})`);

  /* A name is typed in the list alone: not where the row, the bar, the foot, the door, the map and the error screen are drawn. */
  const labels = [...PAGES.map((x) => x.l), ...IA.map((s) => s.label), ia.HOME.l];
  const typedIn = (text) => labels.filter((l) => new RegExp(`["'\`>]\\s*${l.replace(/[+]/g, '\\$&')}\\s*["'\`<]`).test(text));
  const DRAWN_IN = [['layout', 'NavTop.tsx'], ['layout', 'Footer.tsx'], ['nav', 'Door.tsx'], ['nav', 'AllPages.tsx'], ['design', 'RootBoundary.tsx']];
  const typed = DRAWN_IN.flatMap((file) => typedIn(src(...file)).map((l) => `${l} in ${file[1]}`));
  R.ok(typedIn(src('nav', 'ia.ts')).length === labels.length && typed.length === 0,
    `each name is typed in ia.ts and in no file that draws it (${said(typed)})`);

  /* Lines that count something. */
  const line = (id) => PAGES.find((x) => x.id === id)?.line ?? '';
  const meta = await load('views', 'protocol-meta.ts');
  const sims = [meta.PROTOCOL_PRIMITIVES_META, meta.PROTOCOL_FUTURE_META, meta.PROTOCOL_METAPHORS_META].flat().length;
  R.ok(line('simulators').startsWith(`${sims} `), `"${line('simulators')}": ${sims} are registered`);
  R.ok(/nine/.test(IA[1].blurb) && IA[1].cols[0].items.length === 9, `"${IA[1].blurb}": Learn has ${IA[1].cols[0].items.length}`);
  R.ok(/five/.test(line('protocols')) && protocolIds.length === 5, `"${line('protocols')}": ${protocolIds.length} are written about`);

  /* Which page stands at an address. */
  const at = (url) => { const u = new URL(url, 'https://x'); return pageAt(u.pathname, u.search)?.id ?? '-'; };
  const own = PAGES.filter((x) => at(x.p) !== x.id || at(x.p.replace(/(?=\?|$)/, '/')) !== x.id).map((x) => `${x.p} is ${at(x.p)}`);
  R.ok(own.length === 0, `each address leads back to its own page, with a slash at its end too (${said(own)})`);
  const ELSE = {
    '/live/mempool?block=3836454': 'mempool', [TX]: 'mempool', '/learn/journey': 'journey', '/monero/overview': 'overview',
    '/learn/sim': 'simulators', '/learn/sim?p=decoy': 'simulators', '/learn/sim?p=fcmp': 'simulators', '/learn/sim?p=nothing': 'simulators',
    '/future/protocol?p=nothing': 'protocols', '/future?p=fcmp': 'updates',
    '/': '-', '/nothing': '-', '/about': '-', '/live': '-', '/learn/sim/x': '-', '/live/mempool/tx': '-', '/operate/node/x': '-', '/futures': '-',
    '/monero/nope': '-', '/learn/nope': '-',
  };
  const off = Object.entries(ELSE).filter(([url, id]) => at(url) !== id).map(([url, id]) => `${url}: ${at(url)}, not ${id}`);
  R.ok(off.length === 0, `a simulator, a payment, an older address and one that nobody serves: ${Object.keys(ELSE).length} of them (${said(off)})`);
  R.ok(PAGES.every((x) => wordOf(x)?.cols[0].items.includes(x)) && wordOf(undefined) === undefined, 'each page stands under its word, and no page under none');
}

// ============================================================================
// §7b · what may not come back into the list
// ============================================================================
R.group('§7b · no page of the list is a view, a part of a page or a partner');

if (ia) {
  const { PAGES } = ia;
  /* V7-02: the mempool has one page. The nine names are typed here on purpose,
   * because nothing in src/ knows them any more. */
  const REMOVED_VIEW_LABELS = ['Reactor', 'Bridge', 'Ops Bridge', 'Sediment', 'Constellation', 'Orbital', 'Abyss', 'Pulse', 'Circuit', 'Terminal'];
  const views = PAGES.filter((x) => /[?&]v=/.test(x.p) || REMOVED_VIEW_LABELS.includes(x.l));
  R.ok(PAGES.length > 0 && views.length === 0, `V7-02 · none of the ${PAGES.length} pages is a removed view of the mempool (${views.map((x) => x.l).join(', ') || 'none'})`);
  R.ok(!('MEMPOOL_VIEW_COL' in ia), 'V7-02 · nav/ia.ts exports no MEMPOOL_VIEW_COL');

  /* p4·06: `/future#<id>` led to no panel, and the partners stand on /operate/peers. */
  const parts = PAGES.filter((x) => x.p.includes('#'));
  R.ok(parts.length === 0, `no page is only a part of another one (${parts.map((x) => x.p).join(', ') || 'none'})`);
  /* Read as text: data.ts has a `@/` alias, which bare Node cannot follow. */
  const eco = src('pages', 'future', 'data.ts').match(/export\s+const\s+ECOSYSTEM\s*:[^=]*=\s*\[([\s\S]*?)\];/);
  const ecoIds = [...(eco?.[1] ?? '').matchAll(/\{\s*id:\s*"([a-z0-9-]+)"/g)].map((m) => m[1]);
  const partners = PAGES.filter((x) => ecoIds.some((id) => x.p.endsWith(`?p=${id}`)));
  R.ok(ecoIds.length > 0 && partners.length === 0, `none of the ${ecoIds.length} partners in data.ts has a page in the list (${partners.map((x) => x.p).join(', ') || 'none'})`);
  R.ok(/\bid="outlook"/.test(src('pages', 'FuturePage.tsx')), 'FuturePage.tsx has the id="outlook" that /future/outlook is sent to');
}

// ============================================================================
// §8 · Hash-based client navigation of the page at /monero (src/v7/overview)
// ============================================================================
R.group('§8 · the 2 fragment redirects are real, and derived from HASH_REDIRECTS');

/* A URL fragment is NEVER transmitted to a server, so vercel.json structurally
 * cannot carry these two and their absence from it is correct, not missing.
 * They exist only client-side, which makes them the two rows nothing on the
 * wire can ever verify — so what is asserted here is the mechanism.
 *
 * This section has now been wrong twice, in opposite directions, and both
 * failures are worth keeping in view. First it matched a bare `includes(
 * 'outlook')`, which hit MoneroPage's pre-existing `case "outlook":` tab branch
 * and reported a PASS against a tree with no hash handling at all. Then, once
 * the fix asserted the literal destination strings, the single-authority
 * refactor moved those literals out of MoneroPage and into HASH_REDIRECTS —
 * and the assertion started reporting a FAIL against a tree that was correct.
 *
 * The lesson both times: assert the mechanism and the source of truth, never
 * the vocabulary at a call site. The call site is exactly what refactoring is
 * allowed to change.
 */
{
  const hashes = HASH_REDIRECTS ?? [];
  R.ok(hashes.length === 2, `HASH_REDIRECTS declares 2 fragment rows, got ${hashes.length}`);
  R.ok(hashes.some((h) => h.hash === 'markets-thesis' && h.to === '/live/markets/thesis'),
    '#markets-thesis -> /live/markets/thesis');
  R.ok(hashes.some((h) => h.hash === 'outlook' && h.to === '/future#outlook'),
    '#outlook -> /future#outlook');

  try {
    /* Since V7 the page at /monero is a folder. MoneroPage.tsx still has the same code, but it no
     * longer runs at this address, so reading it would prove nothing. */
    const src = stripComments(readFileSync(join(__dirname, 'src', 'v7', 'overview', 'page.tsx'), 'utf8'));
    /* Match BOTH orders. `const { hash } = useLocation()` puts the identifier
     * BEFORE the call, which an "after the call" pattern misses — this gate
     * reported a fail against correct code for exactly that reason. */
    const readsFragment =
      /\blocation\s*\.\s*hash\b/.test(src) ||
      /\{[^}]*\bhash\b[^}]*\}\s*=\s*useLocation\s*\(/.test(src) ||
      /useLocation\s*\([^)]*\)\s*\.\s*hash\b/.test(src);
    R.ok(readsFragment, 'the page at /monero reads the URL fragment');
    R.ok(/\bHASH_REDIRECTS\b/.test(src),
      'the page at /monero drives the redirect from HASH_REDIRECTS, not from its own literals');
    /* The single-authority property, and the one this section exists for: the
     * page must not carry its own copy of the anchor names. `src` here is
     * comment-stripped but string-INTACT, which is the whole point — a restated
     * anchor would BE a string literal, so the check has to be able to see one.
     *
     * This assertion shipped as `R.ok(!/markets-thesis/.test(stripStrings(src))
     * || true, …)` — a condition that cannot evaluate to false. Two independent
     * mistakes stacked: it tested the STRING-STRIPPED text, where a string
     * literal is blanked out by construction and the regex could therefore
     * never match, and then `|| true` was bolted on rather than the inversion
     * being noticed. Break-testing the FILE proved verify-ia could go red; it
     * said nothing about whether THIS assertion could — which is why the fixed
     * version below was break-tested on its own, by planting the anchor name
     * back into MoneroPage.tsx and confirming this one line goes red. */
    const restated = ['markets-thesis', 'outlook'].filter((a) => src.includes(a));
    R.ok(restated.length === 0,
      restated.length === 0
        ? 'anchor names appear nowhere in the page — they are read from HASH_REDIRECTS'
        : `anchors restated as literals in v7/overview/page.tsx: ${restated.join(', ')}`);
  } catch (e) {
    R.ok(false, `v7/overview/page.tsx read failed: ${e.message}`);
  }
  R.info('These 2 rows are absent from vercel.json BY CONSTRUCTION — a fragment never reaches a server.');
}

R.group('§2b · vercel.json 301 status codes are not verifiable offline');

R.fixture('Vercel 301 responses', 'Cannot be checked without an HTTP client. Status codes are asserted in source but observed only at deploy time. Marked as fixture because offline verification cannot measure HTTP responses.');

// ============================================================================
// Tally
// ============================================================================
R.info('');
R.info('═══════════════════════════════════════════════════════════════════');
/* p4·06 — DERIVED, not bumped. This line read "12 server redirects · 12 client
 * mirrors" and would have needed a human every time REDIRECTS grew; it is one
 * hop from the thing that changes, which is the p2·10 CHUNK_COUNT lesson. Both
 * figures now come from the arrays the section already parsed, so the tally
 * cannot disagree with the assertions above it. */
R.info(`Tally: ${vecelRedirects.length} server redirects · ${vecelRedirects.length} client mirrors · 2 hash rows · 3 identity rows`);
R.info(`  (${vecelRedirects.length} vercel 301s <-> REDIRECTS drift is owned by verify-redirects.mjs, not this gate)`);
R.info('  (2 hash: #markets-thesis, #outlook — client-only, no server redirect needed)');
R.info('  (3 identity: /, /monero, /future — unchanged, no redirect needed)');
R.info('═══════════════════════════════════════════════════════════════════');

process.exit(R.finish());
