/**
 * verify-redirects.mjs — redirect map agreement + X8 wire gate (404, 301, security.txt, www->apex).
 *
 * Run from app/:
 *   node verify-redirects.mjs         (static checks + auto-runs wire checks if serve-dist is up)
 *   node verify-redirects.mjs --live  (static + MANDATORY live wire checks against serve-dist; wired in verify:e2e)
 *
 * ── SECTIONS ──────────────────────────────────────────────────────────────
 *   §1 both lists load (scripts/routes.mjs REDIRECTS + vercel.json)
 *   §2 vercel.json path redirects ⊆ REDIRECTS (no extra path rows invented in JSON)
 *   §3 REDIRECTS ⊆ vercel.json path redirects (no canonical rows dropped)
 *   §4 row shape (all 301, no /api/ source, no route shadow, 1 www->apex host rule, explicit rewrites / no catch-all)
 *   §5 tally (18 path redirects matched / 0 drift + 1 www host redirect)
 *   §6 security.txt static RFC 9116 audit (+ planted fail-side controls)
 *   §7 live HTTP wire verification against serve-dist (404, 28 prerendered 200s, tx & tab-alias 200s,
 *      18 path 301s, www->apex host 301, security.txt 200 text/plain, and which file an address with a query gets)
 */

import { existsSync, readFileSync } from 'node:fs';
import { request as httpRequest } from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { makeReporter } from './verify-reporter.mjs';
import { ASKED, fileOf } from './scripts/folders.mjs';

const APP = dirname(fileURLToPath(import.meta.url));
const BASE = process.env.VERIFY_BASE || 'http://localhost:4173';
const REQUIRE_LIVE = process.argv.includes('--live');
const R = makeReporter('verify-redirects');

let REDIRECTS = null;
let ROUTES = [];
let ALL_JSON_REDIRECTS = null;
let PATH_JSON_REDIRECTS = [];
let HOST_JSON_REDIRECTS = [];
let JSON_REWRITES = null;

R.group('§1 · both lists load');
try {
  const mod = await import(pathToFileURL(join(APP, 'scripts', 'routes.mjs')).href);
  ROUTES = Array.isArray(mod.ROUTES) ? mod.ROUTES : [];
  REDIRECTS = Array.isArray(mod.REDIRECTS) ? mod.REDIRECTS : null;
  R.ok(REDIRECTS !== null,
    'scripts/routes.mjs exports REDIRECTS (the canonical map)',
    'export a REDIRECTS array of { from, to } — App.tsx and this gate both read it');
  R.ok(ROUTES.length === 18, `scripts/routes.mjs exports ${ROUTES.length} ROUTES (expected 18)`);
} catch (e) {
  R.ok(false, `scripts/routes.mjs failed to import: ${e.message}`);
}

try {
  const v = JSON.parse(readFileSync(join(APP, '..', 'vercel.json'), 'utf8'));
  ALL_JSON_REDIRECTS = Array.isArray(v.redirects) ? v.redirects : null;
  JSON_REWRITES = Array.isArray(v.rewrites) ? v.rewrites : null;
  R.ok(ALL_JSON_REDIRECTS !== null,
    'vercel.json has a redirects array',
    'vercel.json currently has no `redirects` key');
  R.ok(JSON_REWRITES !== null, 'vercel.json has a rewrites array');
  if (ALL_JSON_REDIRECTS) {
    HOST_JSON_REDIRECTS = ALL_JSON_REDIRECTS.filter((r) => Array.isArray(r.has) && r.has.length > 0);
    PATH_JSON_REDIRECTS = ALL_JSON_REDIRECTS.filter((r) => !Array.isArray(r.has) || r.has.length === 0);
  }
} catch (e) {
  R.ok(false, `vercel.json failed to parse: ${e.message}`);
}

const comparable = REDIRECTS !== null && ALL_JSON_REDIRECTS !== null
  && REDIRECTS.length > 0 && PATH_JSON_REDIRECTS.length > 0;

const key = (from, to) => `${from} -> ${to}`;
const canon = comparable ? REDIRECTS.map((r) => key(r.from, r.to)) : [];
const json = comparable ? PATH_JSON_REDIRECTS.map((r) => key(r.source, r.destination)) : [];

R.group('§2 · vercel.json invents nothing — every path redirect is in the canonical map');
if (!comparable) {
  R.skip('vercel.json vs REDIRECTS', `canonical: ${REDIRECTS?.length ?? 'absent'}, json: ${PATH_JSON_REDIRECTS.length} — both required`);
} else {
  const extra = json.filter((k) => !canon.includes(k));
  R.ok(extra.length === 0,
    extra.length === 0
      ? `no extra path rows (${json.length} checked)`
      : `${extra.length} row(s) in vercel.json absent from REDIRECTS: ${extra.join(' | ')}`);
}

R.group('§3 · vercel.json drops nothing — every canonical row is in the JSON');
if (!comparable) {
  R.skip('REDIRECTS vs vercel.json', 'both lists required');
} else {
  const missing = canon.filter((k) => !json.includes(k));
  R.ok(missing.length === 0,
    missing.length === 0
      ? `no missing rows (${canon.length} checked)`
      : `${missing.length} canonical row(s) absent from vercel.json: ${missing.join(' | ')}`);
}

R.group('§4 · row shape, www->apex host rule, and X8 explicit rewrites');
if (!ALL_JSON_REDIRECTS || ALL_JSON_REDIRECTS.length === 0) {
  R.skip('row shape', 'vercel.json has no redirects to inspect');
} else {
  const notPermanent = ALL_JSON_REDIRECTS.filter((r) => r.statusCode !== 301);
  R.ok(notPermanent.length === 0,
    notPermanent.length === 0
      ? `all ${ALL_JSON_REDIRECTS.length} redirects declare statusCode 301`
      : `${notPermanent.length} row(s) not 301: ${notPermanent.map((r) => r.source).join(', ')}`,
    'Vercel permanent:true emits 308, so statusCode: 301 must be explicit');

  const apiSrc = PATH_JSON_REDIRECTS.filter((r) => String(r.source).startsWith('/api/'));
  R.ok(apiSrc.length === 0,
    apiSrc.length === 0 ? 'no row redirects an /api/ path' : `${apiSrc.length} row(s) shadow /api/`);

  const shadow = PATH_JSON_REDIRECTS.filter((r) => ROUTES.includes(r.source));
  R.ok(shadow.length === 0,
    shadow.length === 0
      ? 'no path redirect shadows a prerendered route'
      : `${shadow.length} row(s) shadow a real route: ${shadow.map((r) => r.source).join(', ')}`);

  // X8 · www -> apex host redirect
  const wwwRule = HOST_JSON_REDIRECTS.find((r) =>
    r.source === '/:path*' &&
    r.destination === 'https://xmr.irish/:path*' &&
    r.statusCode === 301 &&
    r.has.some((h) => h.type === 'host' && h.value === 'www.xmr.irish')
  );
  R.ok(HOST_JSON_REDIRECTS.length === 1 && Boolean(wwwRule),
    'vercel.json declares www.xmr.irish -> https://xmr.irish/:path* (301, has host condition)',
    `host redirects found: ${JSON.stringify(HOST_JSON_REDIRECTS)}`);

  // X8 · no catch-all rewrite, explicit tx + /api/xmr + default-tab rewrites
  const rewrites = JSON_REWRITES || [];
  const catchAll = rewrites.find((r) => r.source === '/((?!api/).*)' || r.source === '/(.*)');
  R.ok(!catchAll, 'vercel.json has no SPA catch-all rewrite (X8 real 404s)');
  R.ok(rewrites.some((r) => r.source === '/live/mempool/tx/:txid' && r.destination === '/live/mempool/index.html'),
    'vercel.json declares explicit /live/mempool/tx/:txid -> /live/mempool/index.html rewrite');
  R.ok(rewrites.some((r) => r.source === '/api/xmr/:path*' && r.destination === '/api/xmr?_p=:path*'),
    'vercel.json preserves /api/xmr/:path* rewrite');
  R.ok(rewrites.some((r) => r.source === '/learn/journey' && r.destination === '/learn/index.html') &&
       rewrites.some((r) => r.source === '/monero/overview' && r.destination === '/monero/index.html'),
    'vercel.json declares default-tab alias rewrites (/learn/journey, /monero/overview)');

  // Each address with a `?p=` of its own, and the page at that path without one, both ways: heads.json knows
  // which there are, and vercel.json which file each gets. The plain row takes all that is left, so it comes last.
  const paths = [...new Set(ASKED.map((at) => at.split('?')[0]))];
  const want = paths.flatMap((path) => [...ASKED.filter((at) => at.startsWith(`${path}?`)).sort(), path].map((at) => `${at} → /${fileOf(at)}`));
  const rows = paths.flatMap((path) => {
    const of = rewrites.filter((r) => r.source === path).map((r) => `${path}${(r.has ?? []).map((h) => (h.type === 'query' ? `?${h.key}=${h.value}` : JSON.stringify(h))).join('')} → ${r.destination}`);
    return [...of.slice(0, -1).sort(), ...of.slice(-1)];
  });
  const off = [...want.filter((x) => !rows.includes(x)).map((x) => `no row: ${x}`), ...rows.filter((x) => !want.includes(x)).map((x) => `too many: ${x}`)];
  R.ok(ASKED.length > 20 && rows.join() === want.join(),
    `vercel.json leads each of the ${ASKED.length} addresses with a ?p= of their own to its file, and all else at ${paths.join(' and ')} to the page itself`,
    off.slice(0, 4).join('\n') || 'the row without a query is not the last one of its path');
}

R.group('§5 · tally');
if (comparable) {
  const matched = canon.filter((k) => json.includes(k)).length;
  const drift = (canon.length - matched) + json.filter((k) => !canon.includes(k)).length;
  R.info(`canonical ${canon.length} · vercel.json path ${json.length} · host ${HOST_JSON_REDIRECTS.length} · matched ${matched} · drift ${drift}`);
  R.ok(canon.length === 18,
    `the canonical map has 18 path rows (16 prior + /future/outlook + /operate/superstress/explorer), got ${canon.length}`,
    '/pro is deliberately NOT among them — it never existed as a live route');
  R.ok(canon.includes('/future/outlook -> /future#outlook'),
    'folded /future/outlook -> /future#outlook is present in both maps');
  R.ok(canon.includes('/operate/superstress/explorer -> /operate/superstress#explorer'),
    'folded /operate/superstress/explorer -> /operate/superstress#explorer is present in both maps');
  R.ok(drift === 0 && matched === canon.length && matched === json.length,
    `${matched} matched / ${drift} drift`,
    'the two lists must agree exactly, in both directions');
} else {
  R.skip('tally', 'one or both lists unavailable — nothing to count');
}

// ── §6 · X8 security.txt static audit (+ planted fail-side controls) ────────
const EXPECTED_SECURITY_FIELDS = [
  'Contact: https://github.com/aqua-019/satoshis-vision-v1/security/advisories/new',
  'Expires: 2027-12-12T00:00:00Z',
  'Preferred-Languages: en',
  'Canonical: https://xmr.irish/.well-known/security.txt',
];

function auditSecurityTxt(body) {
  const reasons = [];
  if (/\r/.test(body)) reasons.push('contains CR byte');
  const lines = body.split('\n').map((l) => l.trim()).filter(Boolean);
  for (const reqLine of EXPECTED_SECURITY_FIELDS) {
    if (!lines.includes(reqLine)) reasons.push(`missing "${reqLine}"`);
  }
  if (/mailto:|@/i.test(body)) reasons.push('contains email address (privacy invariant)');
  return { ok: reasons.length === 0, reasons, lines };
}

R.group('§6 · X8 app/public/.well-known/security.txt (RFC 9116, no email)');
{
  const secPath = join(APP, 'public', '.well-known', 'security.txt');
  const exists = existsSync(secPath);
  R.ok(exists, 'app/public/.well-known/security.txt exists');
  if (exists) {
    const raw = readFileSync(secPath, 'utf8');
    const res = auditSecurityTxt(raw);
    R.ok(res.ok, 'security.txt carries all 4 required RFC 9116 fields, 0 CR bytes, no email', res.reasons.join('; '));

    // Planted fail-side controls through the exact same auditor
    const ctrlMissing = auditSecurityTxt(raw.replace(/Expires:.*\n?/, ''));
    R.ok(!ctrlMissing.ok && ctrlMissing.reasons.some((r) => r.includes('Expires:')),
      'CONTROL · dropping Expires trips the security.txt auditor RED');
    const ctrlEmail = auditSecurityTxt(raw + 'Contact: mailto:security@example.com\n');
    R.ok(!ctrlEmail.ok && ctrlEmail.reasons.some((r) => r.includes('email')),
      'CONTROL · adding an email address trips the security.txt auditor RED');
  }
}

// ── §7 · live HTTP wire checks against serve-dist ──────────────────────────
function wireGet(pathWithQuery, extraHeaders = {}, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const u = new URL(BASE);
    const req = httpRequest(
      {
        hostname: u.hostname,
        port: Number(u.port || 80),
        path: pathWithQuery,
        method: 'GET',
        headers: extraHeaders,
        timeout: timeoutMs,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8'),
          });
        });
      },
    );
    req.on('timeout', () => { req.destroy(new Error('timeout')); });
    req.on('error', reject);
    req.end();
  });
}

let serverUp = false;
try {
  const probe = await wireGet('/', {}, 600);
  serverUp = probe.status > 0;
} catch {
  serverUp = false;
}

if (!serverUp) {
  if (REQUIRE_LIVE) {
    R.group('§7 · live HTTP wire checks (--live)');
    R.ok(false, `serve-dist unreachable at ${BASE} (--live requires a running server)`);
  } else {
    R.fixture('live HTTP wire checks (404, 301s, security.txt, www->apex)',
      `serve-dist not running at ${BASE} during offline pass — enforced against serve-dist in verify:e2e via --live`);
  }
} else {
  R.group('§7 · live HTTP wire checks against serve-dist (X8: 404, 28 routes 200, tx 200, 18+1 301s, security.txt)');

  // 7a · Unknown paths -> real HTTP 404 with prerendered NotFoundPage (data-route-404, no data-prerender)
  for (const badPath of ['/does-not-exist', '/pro', '/learn/nonexistent-tab', '/monero/nonexistent-tab']) {
    const res = await wireGet(badPath);
    const has404Marker = /data-route-404/.test(res.body);
    const hasPrerenderAttr = /<div id="root"[^>]*data-prerender=/.test(res.body);
    R.ok(res.status === 404 && has404Marker && !hasPrerenderAttr,
      `404 wire: ${badPath} -> HTTP ${res.status}, data-route-404=${has404Marker}, no data-prerender=${!hasPrerenderAttr}`);
  }

  // 7b · All 28 prerendered routes -> HTTP 200 with exact data-prerender
  const { MONERO_TABS } = await import('./src/pages/monero/tabs.ts');
  const { EDU_TABS } = await import('./src/pages/_education/tabs.ts');
  const all28 = [
    ...ROUTES,
    ...MONERO_TABS.filter((t) => t.id !== 'overview').map((t) => `/monero/${t.id}`),
    ...EDU_TABS.filter((t) => t.id !== 'journey').map((t) => `/learn/${t.id}`),
  ];
  const bad200 = [];
  for (const r of all28) {
    const res = await wireGet(r);
    if (res.status !== 200 || !res.body.includes(`data-prerender="${r}"`)) {
      bad200.push(`${r} (HTTP ${res.status})`);
    }
  }
  R.ok(all28.length === 28 && bad200.length === 0,
    `all ${all28.length} prerendered routes return HTTP 200 with matching data-prerender`,
    bad200.join(', '));

  // 7c · Dynamic tx rewrite + default-tab alias rewrites -> HTTP 200
  const txPath = `/live/mempool/tx/${'a'.repeat(64)}`;
  const txRes = await wireGet(txPath);
  R.ok(txRes.status === 200 && txRes.body.includes('data-prerender="/live/mempool"') && txRes.body === (await wireGet('/live/mempool')).body,
    `dynamic tx route ${txPath} -> HTTP ${txRes.status} with the mempool page's own static HTML, byte for byte`);
  for (const alias of ['/learn/journey', '/monero/overview']) {
    const aRes = await wireGet(alias);
    R.ok(aRes.status === 200 && aRes.body.includes('<div id="root"'),
      `default-tab rewrite ${alias} -> HTTP ${aRes.status} with prerendered tab HTML`);
  }

  // 7d · Every one of the 18 path redirects -> HTTP 301 to its exact target
  const SAMPLE_PARAMS = { tab: 'timeline', id: 'decoy', txid: 'abc123' };
  const materialize = (tpl) => tpl.replace(/:([a-z]+)/gi, (_m, k) => SAMPLE_PARAMS[k] || 'sample');
  const bad301 = [];
  for (const row of REDIRECTS || []) {
    const reqPath = materialize(row.from);
    const wantLoc = materialize(row.to);
    const res = await wireGet(reqPath);
    if (res.status !== 301 || res.headers.location !== wantLoc) {
      bad301.push(`${reqPath}: got ${res.status} -> ${res.headers.location} (want 301 -> ${wantLoc})`);
    }
  }
  R.ok(bad301.length === 0 && (REDIRECTS || []).length === 18,
    `all ${(REDIRECTS || []).length} path redirects return HTTP 301 to exact Location`,
    bad301.join('; '));

  // Query-string preservation through 301 (e.g. /mempool?v=reactor -> /live/mempool?v=reactor)
  const qRes = await wireGet('/mempool?v=reactor');
  R.ok(qRes.status === 301 && qRes.headers.location === '/live/mempool?v=reactor',
    `/mempool?v=reactor -> HTTP ${qRes.status} Location: ${qRes.headers.location}`);

  // 7e · Host redirect www.xmr.irish -> https://xmr.irish/:path* (preserving path & query)
  const wwwRoot = await wireGet('/', { Host: 'www.xmr.irish' });
  R.ok(wwwRoot.status === 301 && wwwRoot.headers.location === 'https://xmr.irish/',
    `Host: www.xmr.irish / -> HTTP ${wwwRoot.status} Location: ${wwwRoot.headers.location}`);
  const wwwDeep = await wireGet('/live/markets?range=90D', { Host: 'www.xmr.irish' });
  R.ok(wwwDeep.status === 301 && wwwDeep.headers.location === 'https://xmr.irish/live/markets?range=90D',
    `Host: www.xmr.irish /live/markets?range=90D -> HTTP ${wwwDeep.status} Location: ${wwwDeep.headers.location}`);

  // 7g · Which file an address with a query gets. Vercel answered these forms so on a preview, 27 Dec 2026: the value is
  // decoded and compared as a whole, capitals or not, the last of two counts, and the key and the path mind capitals.
  const ownFile = [];
  for (const at of ASKED) {
    const res = await wireGet(at);
    if (res.status !== 200 || !res.body.includes(`<div id="root" data-prerender="${at}"`)) ownFile.push(`${at} (HTTP ${res.status}, ${/data-prerender="([^"]*)"/.exec(res.body)?.[1]})`);
  }
  R.ok(ownFile.length === 0, `each of the ${ASKED.length} addresses with a ?p= of their own returns HTTP 200 with its own file`, ownFile.slice(0, 5).join(', '));
  const [SIM, ONE, TWO] = ['/learn/sim', '/learn/sim?p=fcmp', '/learn/sim?p=decoy'], PROTOCOL = '/future/protocol';
  const FORMS = {
    [SIM]: SIM, [`${SIM}?p=nonsense`]: SIM, [`${SIM}?p=`]: SIM, [`${SIM}?p=fcmpx`]: SIM, [`${SIM}?p=xfcmp`]: SIM, [`${SIM}?P=fcmp`]: SIM, [`${SIM}?a=fcmp`]: SIM, [`${TWO}&p=nonsense`]: SIM,
    [`${ONE}&a=1`]: ONE, [`${SIM}?a=1&p=fcmp`]: ONE, [`${SIM}?p=FCMP`]: ONE, [`${SIM}?p=%66cmp`]: ONE, [`${TWO}&p=fcmp`]: ONE, [`${ONE}&p=decoy`]: TWO,
    [PROTOCOL]: PROTOCOL, [`${PROTOCOL}?p=nonsense`]: PROTOCOL, [`${PROTOCOL}?p=decoy`]: PROTOCOL, [`${PROTOCOL}?p=fcmp&a=1`]: `${PROTOCOL}?p=fcmp`,
  };
  const otherFile = [];
  for (const [at, file] of Object.entries(FORMS)) {
    const res = await wireGet(at), got = /<div id="root" data-prerender="([^"]*)"/.exec(res.body)?.[1];
    if (res.status !== 200 || got !== file) otherFile.push(`${at}: HTTP ${res.status}, ${got} (want ${file})`);
  }
  R.ok(otherFile.length === 0, `and ${Object.keys(FORMS).length} other forms of these addresses get the file that Vercel hands out for them`, otherFile.join('\n'));
  const slash = await wireGet(`${SIM}/?p=fcmp`), capital = await wireGet('/Learn/sim?p=fcmp');
  R.ok(slash.status === 308 && slash.headers.location === ONE && capital.status === 404,
    `with a slash after the path it is HTTP ${slash.status} to ${slash.headers.location}, and with a capital in it HTTP ${capital.status}`);

  // 7f · /.well-known/security.txt -> HTTP 200 text/plain with all 4 RFC 9116 fields
  const secRes = await wireGet('/.well-known/security.txt');
  const secCt = String(secRes.headers['content-type'] || '');
  const secAudit = auditSecurityTxt(secRes.body);
  R.ok(secRes.status === 200 && secCt.toLowerCase().startsWith('text/plain') && secAudit.ok,
    `/.well-known/security.txt -> HTTP ${secRes.status}, content-type="${secCt}", all 4 RFC 9116 fields valid`,
    secAudit.reasons.join('; '));
}

R.info('2 hash rows (#markets-thesis, #outlook) are absent from vercel.json BY CONSTRUCTION — a URL fragment is never transmitted to a server. Verified in verify-ia.mjs §8.');

process.exit(R.finish());
