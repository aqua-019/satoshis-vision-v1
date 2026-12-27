#!/usr/bin/env node
/**
 * verify-coldboot-live.mjs — the POSITIVE CONTROL of every gate that switches the boot of Home off.
 *
 * ── WHY THIS IS ITS OWN GATE, AND WHY IT RUNS FIRST ───────────────────────
 *
 * Many gates in `verify:e2e` call `assertColdBootBypassed()`, which asserts
 * that `[data-coldboot]` is ABSENT. An absence passes for three reasons and
 * cannot tell them apart from the inside: the bypass worked, the selector is
 * dead, or Home has no boot any more. Only a POSITIVE control separates them,
 * and if it fails, everything after it is uninterpretable. So it goes first,
 * and it may never skip.
 *
 * What the boot does, how it is ended and what is given back is the subject of
 * verify-coldboot.mjs. What it looks like is that of verify-boot-picture.mjs.
 */

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  makeReporter, launchChromium, BASE,
  coldBootOff, assertColdBootBypassed,
  COLDBOOT_SEL, COLDBOOT_DECIDED_SEL, COLDBOOT_FLAG,
} from './verify-lib.mjs';
import { open, world } from './verify-home-page.mjs';
import { PENDING_CLASS, RUNNING_CLASS } from './src/landing/boot/gate.ts';

/** This file lives at app/, so its own directory IS the app root. Derived
 *  rather than assumed from process.cwd(), because `cd` drift has produced
 *  wrong conclusions in this repo more than once. */
const APP_DIR = dirname(fileURLToPath(import.meta.url));


const R = makeReporter('verify-coldboot-live');

/* Installed BEFORE any section runs, or a skip earlier in the file would not
 * be counted by the assertion at the end. */
let _skips = 0;
const _origSkip = R.skip.bind(R);
R.skip = (label, why) => { _skips++; _origSkip(label, why); };

/* ══ §0 · DERIVED SWEEP AUDIT — static, runs before any browser ══════════
 *
 * The `/`-reaching set must be DERIVED, not maintained by hand. Three
 * hand-assembled lists of it produced three different answers during this
 * task; the two independently DERIVED ones agreed (12), and both disagreed
 * with the briefed 14 — `verify-contrast` visits `/live/markets` only and
 * never reaches Home, while `verify-charts` reaches it as the third element
 * of a route array, where no leading-'/' grep would find it.
 *
 * A list that must be updated by hand every time a gate adds a navigation is
 * a list that will be wrong again. This assertion makes the drift a build
 * failure instead: any WIRED gate that reaches `/` without installing the
 * bypass fails here, by name.
 *
 * Orphaned gates (wired to neither npm nor CI) are counted and INFO'd, never
 * failed — nothing runs them, so a fix there cannot be proven correct, and
 * CLAUDE.md already records 68 stale route literals in them as a knowing
 * decision. Recorded as a decision rather than an omission. */
/* ── D1908 · the run must be able to see its own subject ──────────────────
 *
 * Before any assertion about the served page, prove the served page was built
 * from the commit we are claiming to test. Nothing else in this harness does:
 * verify:e2e, every gate, and serve-dist.mjs contain no rev-parse, no
 * BUILD_SHA, no mtime comparison.
 *
 * That gap produced five confident false results in one hour, from opposite
 * directions — a rebuild while serve-dist was serving (server died mid-chain,
 * every later gate reported ERR_CONNECTION_REFUSED), and a dist served from
 * ten minutes before the checkout (four RED assertions about a `phase`
 * attribute the bundle predated). No gate was wrong in either case. The
 * bytes and the SHA simply disagreed and nothing was looking.
 *
 * It runs FIRST in the FIRST gate of the chain and, on a mismatch, EXITS
 * IMMEDIATELY rather than merely recording a failure.
 *
 * That exit is load-bearing and this docblock originally lied about it. It
 * claimed a stale dist "aborts before anything measures it" — but `R.ok`
 * records a failure and returns; the rest of THIS gate carried on and printed
 * ~20 further assertions against the stale dist. Only the `&&` between gates
 * protected the chain. A reader trusting that sentence would have treated
 * exactly the assertions the guard had just declared untrustworthy as
 * evidence. Now the code does what the prose says, which is the honest way to
 * resolve prose contradicting code — the other way round leaves a reader
 * correctly expecting the safer behaviour and not getting it.
 *
 * TWO CHECKS, because the SHA alone has a hole big enough to drive the most
 * common version of this mistake through:
 *
 *   0a-1  stamp === HEAD    catches a COMMIT boundary being crossed —
 *                           committing mid-run, or checking out another rev
 *   0a-2  no source newer    catches the everyday case with NO commit at all:
 *         than the stamp     edit a tracked file, forget to rebuild, measure
 *                            the old bundle, believe the result
 *
 * `git rev-parse HEAD` does not move when you edit a tracked file, so 0a-1
 * passes green on a dirty tree — the commit is right and the bytes are not.
 * That is `built === head` being an assertion with its own unseen
 * precondition (that HEAD still describes the working tree), which is the
 * exact family this whole gate exists to close.
 *
 * 0a-2 also subsumes the no-git case: mtimes need no git, so a build stamped
 * "unknown" is still checkable for staleness rather than merely skipped.
 *
 * TWO HONEST LIMITS, stated here rather than discovered later:
 *   · it reds on a content-preserving touch (`git stash pop`, a checkout that
 *     rewrites an unchanged file). That is a CONSERVATIVE false red costing
 *     one rebuild, never a false green.
 *   · SCOPE is src/ + index.html + scripts/ — the inputs prerender and vite
 *     actually read. It says nothing about api/ or public/, and the label
 *     names that scope rather than implying coverage it does not have, which
 *     is the defect this PR has now found four times. */
R.group('── 0a · the dist under test was built from HEAD ──────────────────');
{
  const shaPath = join(APP_DIR, '.perf', 'build-sha.txt');
  const built = existsSync(shaPath) ? readFileSync(shaPath, 'utf8').trim() : null;
  let head = null;
  try {
    head = execFileSync('git', ['rev-parse', 'HEAD'],
      { cwd: APP_DIR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch { /* no git — reported below, never assumed to match */ }

  if (built === null) {
    R.ok(false, 'dist carries a build stamp (.perf/build-sha.txt)',
      'No stamp. Run `npm run build` before the chain — without it nothing ties the bytes ' +
      'being measured to the commit being claimed, which has produced false REDs and false GREENs.');
  } else if (built === 'unknown' || head === null) {
    R.skip('the dist under test was built from HEAD',
      `UNVERIFIABLE: build stamp is "${built}", git HEAD is ${head ?? 'unavailable'}. ` +
      'Counted, not passed — this check exists precisely because an unverified match is not a match.');
  } else {
    R.ok(built === head,
      `dist was built from HEAD (${head.slice(0, 8)})`,
      built === head ? '' :
        `STALE DIST: serving a build of ${built.slice(0, 8)} while HEAD is ${head.slice(0, 8)}. ` +
        'Every assertion after this one would describe a tree that is not the one under test. ' +
        'Rebuild (`npm run build`) and restart serve-dist AFTER the build, never during — ' +
        'vite clears dist/ and the running server dies on the missing index.html.');
    if (built !== head) { R.finish(); process.exit(1); }
  }

  /* 0a-2 · no source input is newer than the build stamp. Catches the case
   * 0a-1 structurally cannot: a dirty tree, where HEAD is unchanged and the
   * bytes are stale anyway. */
  /* SUPPRESSED when the tree is clean AND the SHA matches, and this is not a
   * weakening — it drops the one input 0a-2 provably cannot learn from.
   *
   * If `git status --porcelain` is empty and stamp === HEAD, then disk content
   * == HEAD content == the content the stamped build was made from. A newer
   * mtime under that condition cannot indicate stale BYTES, only a rewrite:
   * `git checkout --` restoring a file after a break test rewrites it with
   * identical content and a fresh mtime, as do `git stash pop` and a branch
   * bounce.
   *
   * The rate is what forces this. The false red is not occasional — it fires
   * on EVERY break-test cycle, because the act of cleaning up after testing a
   * check trips the check, and a guard that costs a pointless rebuild every
   * time you exercise it is a guard people learn to route around.
   *
   * It still runs in exactly the cases that matter: a DIRTY tree (precisely
   * when the SHA cannot help — the hole 0a-2 exists for) and no git at all
   * (precisely when 0a-1 is a skip). */
  let treeClean = null;
  try {
    treeClean = execFileSync('git', ['status', '--porcelain'],
      { cwd: APP_DIR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() === '';
  } catch { /* no git — leave null so the mtime check runs */ }

  if (built !== null && treeClean === true && built === head) {
    R.info('0a-2 not run: tree is clean and stamp === HEAD, so disk content is HEAD content — ' +
           'a newer mtime there can only be a content-preserving rewrite (checkout/stash/branch).');
  } else if (built !== null) {
    const stampAt = statSync(shaPath).mtimeMs;
    let newest = 0, newestPath = '';
    const walk = (dir) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) { walk(p); continue; }
        const m = statSync(p).mtimeMs;
        if (m > newest) { newest = m; newestPath = p.slice(APP_DIR.length + 1); }
      }
    };
    for (const root of ['src', 'scripts']) {
      const d = join(APP_DIR, root);
      if (existsSync(d)) walk(d);
    }
    const html = join(APP_DIR, 'index.html');
    if (existsSync(html)) {
      const m = statSync(html).mtimeMs;
      if (m > newest) { newest = m; newestPath = 'index.html'; }
    }
    const fresh = newest <= stampAt;
    R.ok(fresh,
      `no input under src/, scripts/ or index.html is newer than the build stamp` +
      (fresh ? ` (newest: ${newestPath}, ${Math.round((stampAt - newest) / 1000)}s before it)` : ''),
      fresh ? '' :
        `STALE DIST: ${newestPath} was modified ${Math.round((newest - stampAt) / 1000)}s AFTER the ` +
        'build. The SHA check above passed because editing a tracked file does not move HEAD — ' +
        'the commit is right and the bytes are not. Rebuild before running the chain.');
    if (!fresh) { R.finish(); process.exit(1); }
  }
}

/* ── D1908b · the SERVER under test is serving THIS dist ──────────────────
 *
 * §0a proves commit <-> disk. It proves NOTHING about the wire: APP_DIR and
 * git are both disk-side, and nothing in §0a touches the server. Those are
 * different links and only one of them was asserted:
 *
 *   the commit      <-> the bytes on disk     §0a
 *   the bytes on disk <-> the bytes on the wire   §0b (this)
 *
 * The gap is not hypothetical — it is the failure that produced this section.
 * A serve-dist left running from an earlier build (or another worktree) holds
 * 4173; every `nohup` replacement exits 1 on the busy port; you rebuild, §0a
 * reads the local stamp and correctly reports "built from HEAD", and every
 * gate measures a DIFFERENT tree at a perfectly healthy HTTP 200. Each
 * "serve HTTP 200" confirms a server, never WHICH server.
 *
 * IT MUST COMPARE CONTENT, NOT STATUS, and the obvious cheap version is
 * structurally broken. vercel.json's catch-all is `/((?!api/).*)` ->
 * /index.html and serve-dist.mjs:92 faithfully mirrors it, so a MISSING asset
 * does not 404 — measured: `GET /assets/index-DOESNOTEXIST.js` returns
 * **200 with 41,242 bytes of index.html**. A `status === 200` freshness check
 * therefore passes on exactly the stale server it exists to catch. That is
 * this PR's standing family once more: an assertion whose subject is wider
 * than its claim — "200" means the server answered, not that it has the file.
 *
 * The entry chunk is resolved FROM dist/index.html rather than globbed:
 * dist/assets/ holds more than one `index-*.js`, so a `.find()` picks an
 * arbitrary one — measured, the glob's first match is index-BBP8o3R3.js while
 * the real entry is index-BXixSDdM.js. Vite content-hashes the filename, so
 * the name alone discriminates between builds, and comparing bytes settles it.
 *
 * DO NOT "simplify" this to compare dist/index.html instead. That looks like
 * the cheaper subject and is the wrong one: index.html was not byte-stable
 * across two builds of an identical tree until the Footer clock was guarded
 * (it baked the build machine's wall time into all thirteen routes), and any
 * future prerender-time value of that kind would make an index.html
 * comparison false-red on every innocuous rebuild. The entry chunk is the
 * subject whose bytes are a pure function of the source. */
R.group('── 0b · the server under test is serving THIS dist ────────────────');
{
  const distIndex = join(APP_DIR, 'dist', 'index.html');
  if (!existsSync(distIndex)) {
    R.ok(false, 'dist/index.html exists to compare against',
      'No local build to compare the wire against — run `npm run build` first.');
    R.finish(); process.exit(1);
  }
  const localHtml = readFileSync(distIndex);
  const entry = (localHtml.toString().match(/\/assets\/(index-[A-Za-z0-9_-]+\.js)/) || [])[1] ?? null;

  R.ok(entry !== null, 'resolved the entry chunk from dist/index.html',
    entry !== null ? `${entry}` :
      'Could not find /assets/index-*.js in dist/index.html — the shell shape changed and this ' +
      'check would silently compare nothing.');

  if (entry) {
    const localJs = readFileSync(join(APP_DIR, 'dist', 'assets', entry));
    let servedJs = null, fetchErr = null;
    try {
      const res = await fetch(`${BASE}/assets/${entry}`);
      servedJs = Buffer.from(await res.arrayBuffer());
    } catch (e) { fetchErr = String(e && e.message || e); }

    if (servedJs === null) {
      R.ok(false, `the server at ${BASE} answered for ${entry}`,
        `No response: ${fetchErr}. Start serve-dist AFTER the build and confirm it is still up.`);
      R.finish(); process.exit(1);
    }
    const match = servedJs.equals(localJs);
    R.ok(match,
      `the server under test is serving THIS dist (${entry}, ${localJs.length} B)`,
      match ? '' :
        `WRONG SERVER: ${BASE} answered ${servedJs.length} B for ${entry}; this dist has ` +
        `${localJs.length} B. The port is held by a DIFFERENT build — most often a serve-dist ` +
        `still running from an earlier build or another worktree, which every replacement ` +
        `attempt silently lost the port race to. Kill it by PID (never pkill -f, the pattern ` +
        `matches your own shell) and restart AFTER the build.`);
    if (!match) { R.finish(); process.exit(1); }
  }
}

R.group('── 0 · derived sweep audit: every /-reaching gate installs the bypass ──');
{
  const files = readdirSync('.').filter((f) => /^verify-.*\.mjs$/.test(f)).sort();

  const wiredText =
    (existsSync('package.json') ? readFileSync('package.json', 'utf8') : '') +
    (existsSync('../.github/workflows/ci.yml') ? readFileSync('../.github/workflows/ci.yml', 'utf8') : '');

  // Strip block and line comments before pattern-matching: several gates
  // legitimately NAME these idioms in their own headers, and a comment must
  // not be read as a navigation.
  // NOTE: `/*` must be preceded by line-start or whitespace to count as a
  // comment opener. Without that guard this ate live code: route globs like
  // '**/api/**' contain a literal `/*`, so the naive regex matched from
  // inside a glob string to the next `*/` and swallowed verify-origins'
  // whole launch block — the gate then vanished from the audit silently.
  const decomment = (s) => s
    .replace(/(^|\s)\/\*[\s\S]*?\*\//g, '$1')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');

  /* The gates of Home open it with `open()` of verify-home-page.mjs. That switches the boot off by itself (§1b proves it),
   * unless a gate asks for the boot with `boot: true`. */
  const OPENS_HOME = /import\s*\{[^}]*\bopen\b[^}]*\}\s*from\s*['"]\.\/verify-home-page\.mjs['"]/;
  const bypasses = (src) => /coldBootOffBrowser\s*\(|coldBootOff\s*\(/.test(src) || (OPENS_HOME.test(src) && !/\bboot:\s*true\b/.test(src));

  const REACHES_HOME = [
    OPENS_HOME,
    // explicit root navigation, both BASE spellings
    /goto\(\s*(?:BASE|base)\s*\+\s*['"]\/['"]/,
    // template-literal Home, including query-string forms like `${BASE}/?tier=high`
    /goto\(\s*[`]\$\{(?:BASE|base)\}\/(?:[`?#])/,
    // a route ARRAY containing '/' as an element — verify-charts' blind spot
    /\[\s*(?:[^\]]*?,\s*)?['"]\/['"]\s*(?:,[^\]]*?)?\]/,
    // canonical HOME constants
    /\b(?:R|RT|Routes)\.HOME\b/,
    // the 43-entry test surface, whose first element is '/'
    /import\s*\{[^}]*\bROUTES\b[^}]*\}\s*from\s*['"]\.\/verify-lib\.mjs['"]/,
    /* the CANONICAL 14-route list, whose first element is R.HOME === '/'.
     * ADDED p4·02, and this assertion is what found the hole: the rewritten
     * verify-mobile ITERATES `ROUTES` from scripts/routes.mjs instead of
     * holding a '/' literal, so it installed the bypass while the detector
     * could not see it reach Home — and the audit reported "16 wired" over a
     * set that was really 17. The two ROUTES modules are DIFFERENT lists with
     * the same export name (14 canonical paths here; 43 tab/query permutations
     * there), so each needs its own pattern.
     *
     * THE IMPORT ALONE IS NOT ENOUGH, AND MATCHING ON IT IS A FALSE POSITIVE —
     * measured, not predicted. The first version of this pattern keyed on the
     * import and immediately accused `verify-superstress.mjs`, which imports
     * ROUTES purely as a MEMBERSHIP TEST (`ROUTES.includes(path)` at :695) and
     * never navigates to ROUTES[0]. That gate's own header at :20 already
     * worried about this shape from the other side. So the pattern requires an
     * ITERATION FORM that can actually drive a `goto` — `of ROUTES`, or a
     * map/forEach over it. `.includes()` and `.some()` are predicates asked
     * ABOUT a path, not loops that visit one, which is exactly the distinction
     * between a gate that renders Home and a gate that merely knows Home
     * exists. */
    /(?:\bof\s+ROUTES\b|\bROUTES\s*\.\s*(?:map|forEach)\s*\()[\s\S]*/,
  ];

  /* The gates whose subject at `/` is the boot itself.
   *
   * verify-perf §3 counts rAF callbacks on a hidden tab, and only a page that
   * boots has a loop to stop: with the bypass it would report 0 frames for a
   * page with no loop in it. verify-boot-picture compares the boot with the
   * mockup.
   *
   * A hand-maintained exemption list is exactly the rot this file warns about,
   * so this one is GUARDED RATHER THAN TRUSTED: the exempted gate must carry
   * its own positive control asserting that the boot is PRESENT. Delete that
   * control and this assertion goes red, so the exemption cannot outlive the
   * reason for it. */
  const BOOT_IS_THE_SUBJECT = new Map([
    ['verify-perf.mjs', /\[data-coldboot\]/],
    ['verify-boot-picture.mjs', /\[data-coldboot\]/],
  ]);

  /** The boot's own gate, and the two modules that hold the switch. */
  const NOT_ASKED = new Set(['verify-coldboot.mjs', 'verify-lib.mjs', 'verify-home-page.mjs']);

  const reaching = [], bypassing = [], orphanReaching = [], missing = [], exempt = [];

  for (const f of files) {
    if (NOT_ASKED.has(f)) continue;
    const raw = readFileSync(f, 'utf8');
    const src = decomment(raw);
    if (!REACHES_HOME.some((re) => re.test(src))) continue;
    // A source-assertion gate that never opens a browser cannot meet the
    // boot, whatever route literals it holds.
    if (!/\b(?:chromium|webkit)\.launch\b|launchChromium\(|\blaunch\(\)/.test(src)) continue;

    reaching.push(f);
    const wired = wiredText.includes(f) || f.startsWith('verify-p-'); // scripts/ci-shards.mjs finds those by name
    const hasBypass = bypasses(src);
    if (hasBypass) bypassing.push(f);
    if (!wired) { orphanReaching.push(f); continue; }
    if (BOOT_IS_THE_SUBJECT.has(f)) {
      // Exempt ONLY while its own positive control is still in place.
      if (BOOT_IS_THE_SUBJECT.get(f).test(src)) { exempt.push(f); continue; }
      missing.push(`${f} (exempt, but its control that the boot is there is GONE)`);
      continue;
    }
    if (!hasBypass) missing.push(f);
  }

  R.info(`gates reaching / : ${reaching.length} → ${reaching.join(', ')}`);
  R.info(`of those, installing the bypass: ${bypassing.length}`);
  R.info(`ORPHANED (wired to neither npm nor CI) — recorded, not failed: ` +
         `${orphanReaching.length}${orphanReaching.length ? ' → ' + orphanReaching.join(', ') : ''}`);

  R.info(`EXEMPT (the boot is the subject; each guarded by its own positive control): ` +
         `${exempt.length}${exempt.length ? ' → ' + exempt.join(', ') : ''}`);

  R.ok(missing.length === 0,
    `every WIRED /-reaching gate installs the cold-boot bypass ` +
    `(${reaching.length - orphanReaching.length} wired, ${exempt.length} exempt, ${missing.length} missing)`,
    missing.length
      ? `NOT bypassing: ${missing.join(', ')} — each will measure the boot and report a ` +
        `confident number about the wrong page state.`
      : '');

  // The audit's own vacuity guard. If the detector matched nothing, the
  // assertion above passes for free — the same empty-loop failure the hero
  // gate's matched-counter exists to prevent.
  // The label used to say "expected ~12 wired + ~7 orphans" while the
  // predicate only tested the SUM — so it stated a breakdown it never
  // checked, and the breakdown was wrong (measured: 14 wired, 5 orphans).
  // A label asserting more than its predicate is the same defect as an
  // assertion whose subject is wider than its claim, pointed the other way:
  // here the claim is wider than the check. Now both halves are asserted
  // separately, so a shift BETWEEN the buckets — a wired gate silently
  // becoming an orphan — reds instead of hiding inside a stable total.
  const wiredReaching = reaching.length - orphanReaching.length;
  R.ok(wiredReaching >= 10,
    `the /-reaching detector found a plausible WIRED set (${wiredReaching} wired, ${orphanReaching.length} orphaned, need >=10 wired)`,
    wiredReaching < 10
      ? 'Detector matched almost nothing — its patterns have gone stale and the assertion above is vacuous.'
      : '');

  /* SELF-CHECK, and it is the stronger of the two guards. A count threshold
   * catches TOTAL detector failure but not a PARTIAL miss — 17 >= 10 passed
   * cleanly while verify-origins was silently absent from the set.
   *
   * Every gate that INSTALLS the bypass is, by the act of installing it,
   * claiming to reach `/`. So `bypassing` must be a subset of `reaching`. A
   * file that bypasses but is not detected as reaching means the detector has
   * gone stale — which is precisely the state in which the assertion above
   * passes while measuring less than it claims. */
  const undetected = [];
  for (const f of files) {
    if (NOT_ASKED.has(f)) continue;
    if (bypasses(decomment(readFileSync(f, 'utf8'))) && !reaching.includes(f)) undetected.push(f);
  }
  R.ok(undetected.length === 0,
    `every gate installing the bypass is also DETECTED as reaching / (${bypassing.length} detected)`,
    undetected.length
      ? `DETECTOR STALE — these install the bypass but the patterns do not see them reach /: ` +
        `${undetected.join(', ')}. The audit above is measuring a smaller set than it reports.`
      : '');
}

const { browser } = await launchChromium();

/** Fresh context WITHOUT the bypass — a real cold visitor. */
const cold = async (opts = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  return { ctx, page: await ctx.newPage() };
};


/* ══ §1 · the boot is there to be switched off ═══════════════════════════ */
R.group('── 1 · positive control: the bypass has something to bypass ──────');
/** Whether Home has decided about its boot, how, and how many strips of a boot are there. */
const decided = async (page) => {
  await page.waitForSelector(COLDBOOT_DECIDED_SEL, { state: 'attached', timeout: 10_000 }).catch(() => {});
  return page.evaluate(([boot, marker]) => ({
    boots: document.querySelectorAll(boot).length,
    said: document.querySelector(marker)?.getAttribute('data-coldboot-decided') ?? null,
    page: document.querySelectorAll('.page-shell').length,
  }), [COLDBOOT_SEL, COLDBOOT_DECIDED_SEL]);
};
{
  const { ctx, page } = await cold();
  await page.goto(BASE + '/', { waitUntil: 'load' });
  const d = await decided(page);
  R.ok(d.boots === 1 && d.said === 'boot',
    `a first visit of / has a boot (${d.boots} × ${COLDBOOT_SEL}, decided "${d.said}")`,
    d.said === null
      ? `Home never said whether it boots (${COLDBOOT_DECIDED_SEL} is absent, ${d.page} page(s) in the document): its script did not run, or the marker has another name now.`
      : d.said === 'rest'
        ? 'Home decided to have none. In this browser that means no WebGL 2, reduced motion or saved data, or the rule in index.html is wrong.'
        : `HAZARD — Home says that it boots, and ${COLDBOOT_SEL} is not there. Every assertColdBootBypassed() would pass while measuring the boot.`);
  await ctx.close();
}

/* ══ §1b · the bypass switches it off, and so does the way in which the gates of Home open it ══ */
for (const [label, opened] of [
  [`/ with ${COLDBOOT_FLAG}="off"`, async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await coldBootOff(ctx);
    const page = await ctx.newPage();
    await page.goto(BASE + '/', { waitUntil: 'load' });
    return page;
  }],
  ["/ opened by the gates of Home", () => open(browser, world())],
]) {
  const page = await opened();
  await assertColdBootBypassed(page, R, label);
  const d = await decided(page);
  R.ok(d.said === 'rest', `${label}: Home has decided it, so the absence is an answer (decided "${d.said}")`,
    'the marker is absent: the page had not run when the boot was looked for');
  await page.context().close();
}

/* ══ §1c · the page under the boot — a LOAD-BEARING PRECONDITION ════════
 *
 * `index.html` stamps `cb-pending` on <html> before the first paint when Home
 * will boot, and landing.css dims the page to next to nothing under it. Wired
 * wrongly, that dims the page of gates that would still print green:
 * `assertColdBootBypassed` knows nothing about opacity. So it is proven here
 * that a page with the bypass, and a page that is not Home, never get it.
 *
 * The watchdog is pinned far out in every context below, so what takes the
 * class away is the page and not the timer. `verify-cbpending.mjs` owns the
 * static half: that both copies of the rule agree, and who removes the class. */
R.group('── 1c · the page is dimmed for a boot on /, and NOWHERE else ─────');
{
  /** The parts of the page that a boot dims, and one that it must not touch. */
  const seen = () => {
    const parts = [...document.querySelectorAll('.n-head, .main > *, .hm > :not(.h-boot)')];
    const dim = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o; };
    return { parts: parts.length, most: Math.max(...parts.filter((el) => !el.matches('.hm')).map(dim)), least: Math.min(...parts.map(dim)) };
  };
  const watch = async (ctx) => {
    await ctx.addInitScript(() => { window.__xmriBootTimeoutMs = 100000; });
    await ctx.addInitScript(`(${(look) => {
      window.__classes = [];
      new MutationObserver(() => {
        const now = document.documentElement?.className ?? '';
        if (window.__classes.at(-1) !== now) window.__classes.push(now);
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
      // The first frame that has something of the page in it.
      const first = () => {
        if (!document.querySelector('.main > *')) return requestAnimationFrame(first);
        window.__first = { cls: document.documentElement.className, ...look() };
      };
      requestAnimationFrame(first);
    }})(${seen})`);
  };
  const firstOf = (page) => page.waitForFunction(() => window.__first, null, { timeout: 10_000 }).then((h) => h.jsonValue()).catch(() => null);
  const held = (page) => page.evaluate(() => window.__classes.filter((c) => /\bcb-/.test(c)));

  /* 1c-1 · a first visit of / */
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await watch(ctx);
    const page = await ctx.newPage();
    await page.goto(BASE + '/', { waitUntil: 'load' });
    const f = await firstOf(page);
    R.ok(f !== null && f.cls.includes(PENDING_CLASS) && f.parts > 1 && f.most < 0.01,
      `first visit of /: in its first frame the page is dimmed (class "${f?.cls}", ${f?.parts} parts, opacity at most ${f?.most})`,
      'the page is painted before its boot covers it');
    const taken = await page.waitForFunction(([pending, running]) => {
      const c = document.documentElement.classList;
      return !c.contains(pending) && c.contains(running);
    }, [PENDING_CLASS, RUNNING_CLASS], { timeout: 8000 }).then(() => true).catch(() => false);
    R.ok(taken && (await page.locator(COLDBOOT_SEL).count()) === 1,
      'first visit of /: the page takes the boot over, long before the watchdog could',
      `classes: ${JSON.stringify(await held(page))}`);
    await page.keyboard.press('Escape');
    await page.waitForFunction((running) => !document.documentElement.classList.contains(running), RUNNING_CLASS, { timeout: 8000 }).catch(() => {});
    const after = await page.evaluate(`({ ...(${seen})(), cls: document.documentElement.className, text: document.querySelector('.page-shell').innerText.trim().length })`);
    R.ok(after.least === 1 && after.text > 200 && !/\bcb-/.test(after.cls),
      `first visit of /: once it is over the page is there, whole (${after.text} characters, opacity ${after.least})`,
      `class "${after.cls}"`);
    await ctx.close();
  }

  /* 1c-2 · with the bypass, and 1c-3 · another page. The assertions that protect every other gate. */
  for (const [label, path, bypass] of [[`/ with ${COLDBOOT_FLAG}="off"`, '/', true], ['a first visit of /live/mempool', '/live/mempool', false]]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await watch(ctx);
    if (bypass) await coldBootOff(ctx);
    const page = await ctx.newPage();
    await page.goto(BASE + path, { waitUntil: 'load' });
    const f = await firstOf(page);
    if (bypass) await decided(page);
    const ever = await held(page);
    R.ok(f !== null && f.least === 1 && ever.length === 0,
      `${label}: the page is there in its first frame, and neither class was ever set (${f?.parts} parts, opacity ${f?.least})`,
      `first frame ${JSON.stringify(f)}, classes with cb- in them: ${JSON.stringify(ever)}`);
    if (bypass) {
      const control = await page.evaluate(`(() => {
        const c = document.documentElement.classList, look = ${seen};
        c.add('${PENDING_CLASS}');
        const dimmed = look();
        c.remove('${PENDING_CLASS}');
        return { dimmed: dimmed.most, back: look().least };
      })()`);
      await page.waitForFunction(() => window.__classes.length > 0, null, { timeout: 2000 }).catch(() => {});
      const noticed = await page.evaluate(() => window.__classes.length);
      R.ok(control.dimmed < 0.01 && control.back === 1 && noticed > 0,
        `CONTROL: the class set by hand dims the page (${control.dimmed}) and is noticed, taken away it is gone (${control.back})`,
        'the rule or the observer is not there, so the line above says nothing');
    }
    await ctx.close();
  }
}

await browser.close();

/* A skip is neither a pass nor a failure: the gates that depend on this one
 * would run against an unproven control with nothing red anywhere. */
R.ok(_skips === 0, `this gate produced a verdict for every check — 0 skips (got ${_skips})`);
process.exit(R.finish());
