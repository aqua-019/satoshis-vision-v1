/* verify-feeds.mjs — offline unit test for api/feeds.js.
   Run: node api/_tests/verify-feeds.mjs
   The sandbox proxy returns CONNECT 403 for getmonero.org and
   api.github.com, so we verify the pure parseAtom / parseRepoParam /
   mapRepo / mapIssues helpers against a committed Atom fixture and inline
   JSON fixtures that mirror real getmonero.org / GitHub API shapes.
   Live-network verification (real feed.xml, real GitHub responses) is
   deferred to a post-deploy curl pass, same as verify-tx-parse.mjs does
   for monerod. */

import { createRequire } from 'module';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const require = createRequire(import.meta.url);
const feedsHandler = require('../feeds.js');
const { parseAtom, parseRepoParam, mapRepo, mapIssues, latestIssueAt, GH_ALLOWED, canonicalRepo, SELF_REPO, parseCommitVersion, mapCommits, mapLedgerCommits, mapPulls } = feedsHandler;

const __dirname = dirname(fileURLToPath(import.meta.url));

let failed = 0;
function ok(cond, msg) {
  if (cond) {
    console.log(`✅ ${msg}`);
  } else {
    console.log(`❌ ${msg}`);
    failed++;
  }
}

/* ── parseAtom ─────────────────────────────────────────────────────── */

const fixture = readFileSync(join(__dirname, '..', '_fixtures', 'getmonero-feed.xml'), 'utf8');

const items = parseAtom(fixture, 5);

/* 4 <entry> elements in the fixture, but the 4th has no <link> and must
   be skipped — so 3 items, in feed order. */
ok(items.length === 3, 'parseAtom(fixture, 5) returns 3 items (4th entry has no <link>, skipped)');

ok(items[0]?.title === 'Monero Missions #7', 'item[0] title is plain text, unescaped');
ok(items[0]?.url === 'https://www.getmonero.org/2026/07/20/monero-missions-7.html', 'item[0] url from <link href>');
ok(items[0]?.date === '2026-07-20T00:00:00+00:00', 'item[0] date from <published>');

ok(items[1]?.title === "Community member's guide to CCS & funding",
  'item[1] title decodes &#39; and &amp; entities');
ok(items[1]?.url === 'https://www.getmonero.org/2026/06/15/ccs-funding-guide.html', 'item[1] url correct');
ok(items[1]?.date === '2026-06-15T00:00:00+00:00', 'item[1] date from <published>');

ok(items[2]?.title === 'Hard fork scheduled: FCMP++ activation window',
  'item[2] title decodes from CDATA wrapper');
ok(items[2]?.url === 'https://www.getmonero.org/2026/05/01/fcmp-hard-fork.html', 'item[2] url correct');
ok(items[2]?.date === '2026-05-01T12:30:00+00:00',
  'item[2] date falls back to <updated> (no <published> present)');

ok(!items.some((i) => i.title.includes('Malformed')), 'entry with no <link> is skipped, not emitted with empty url');
ok(!items.some((i) => i.url === ''), 'no item has an empty url');

/* Loud-failure path: format change / empty feed → []. The caller (feeds.js
   handler) is responsible for turning [] into a 502, not this function. */
ok(Array.isArray(parseAtom('<feed></feed>', 5)) && parseAtom('<feed></feed>', 5).length === 0,
  'parseAtom("<feed></feed>", 5) returns [] — loud-failure path, no throw');

/* n is respected. */
ok(parseAtom(fixture, 2).length === 2, 'parseAtom respects n (n=2 returns 2)');
ok(parseAtom(fixture, 1).length === 1, 'parseAtom respects n (n=1 returns 1)');

/* Only the first 2,000 characters of a post are looked at. */
const titlesWhenLinkEndsAt = (end) => {
  const [title, link] = ['<title>A</title>', '<link href="https://a.org/"'];
  const post = title + 'x'.repeat(end - title.length - link.length) + link;
  return parseAtom(`<feed><entry>${post}/></entry><entry><title>B</title><link href="https://b.org/"/></entry></feed>`, 5).map((i) => i.title).join();
};
ok(titlesWhenLinkEndsAt(2000) === 'A,B', 'a post whose link ends with its 2,000th character is read');
ok(titlesWhenLinkEndsAt(2001) === 'B', 'one whose link ends with the 2,001st is not, and the next one is');

/* ── parseRepoParam ────────────────────────────────────────────────── */

ok(parseRepoParam('monero-project/monero') === 'monero-project/monero', 'parseRepoParam accepts owner/name');
ok(parseRepoParam('') === null, 'parseRepoParam rejects empty string');
ok(parseRepoParam('../etc') === null, 'parseRepoParam rejects ".." traversal');
ok(parseRepoParam('a/b/c') === null, 'parseRepoParam rejects more than one slash');
ok(parseRepoParam('/monero') === null, 'parseRepoParam rejects leading slash');
ok(parseRepoParam('monero/') === null, 'parseRepoParam rejects trailing slash');
ok(parseRepoParam('https://api.github.com/x/y') === null, 'parseRepoParam rejects a scheme/URL');
ok(parseRepoParam('a'.repeat(100) + '/' + 'b'.repeat(100)) === null, 'parseRepoParam rejects a 200-char string');
ok(parseRepoParam(null) === null, 'parseRepoParam rejects non-string input');
ok(parseRepoParam(undefined) === null, 'parseRepoParam rejects undefined');

/* Every allowlisted repo must itself pass validation — otherwise the
   allowlist would be dead code no caller could ever reach. */
for (const repo of GH_ALLOWED) {
  ok(parseRepoParam(repo) === repo, `GH_ALLOWED entry "${repo}" passes parseRepoParam`);
}
/* An exact SET check, not just a count — a count alone would let a swapped
   entry through, and the casing of the two v6.1.1 additions is load-bearing
   (api.github.com paths are case-sensitive where github.com redirects). */
const EXPECTED_ALLOWED = [
  'kayabaNerve/fcmp-plus-plus',
  'seraphis-migration/wallet3',
  'UkoeHB/Seraphis',
  'jeffro256/carrot',
  'Cuprate/cuprate',
  'monero-project/monero',
  'monero-project/research-lab',
  'aqua-019/satoshis-vision-v1',
  'brainchainz/Monero-Superbrain',
];
ok(GH_ALLOWED.length === 9, 'GH_ALLOWED has exactly 9 repos (7 original + this site + Monero-Superbrain)');
ok(JSON.stringify([...GH_ALLOWED].sort()) === JSON.stringify([...EXPECTED_ALLOWED].sort()),
  'GH_ALLOWED is exactly the expected set — no silent additions or swaps');
ok(GH_ALLOWED.includes('brainchainz/Monero-Superbrain'),
  'Monero-Superbrain is stored with GitHub\'s exact casing');
ok(canonicalRepo('brainchainz/monero-superbrain') === 'brainchainz/Monero-Superbrain',
  'canonicalRepo repairs a lowercase caller into the canonical casing sent upstream');

/* ── mapIssues ─────────────────────────────────────────────────────── */

const issuesFixture = [
  { number: 101, title: 'Real issue one', updated_at: '2026-07-01T00:00:00Z', html_url: 'https://github.com/monero-project/research-lab/issues/101', comments: 3 },
  { number: 102, title: 'This is actually a PR', updated_at: '2026-07-02T00:00:00Z', html_url: 'https://github.com/monero-project/research-lab/pull/102', comments: 1, pull_request: { url: 'https://api.github.com/...' } },
  { number: 103, title: 'Real issue two', updated_at: '2026-06-30T00:00:00Z', html_url: 'https://github.com/monero-project/research-lab/issues/103', comments: 0 },
];

const mappedIssues = mapIssues(issuesFixture);
ok(mappedIssues.length === 2, 'mapIssues drops the entry carrying a pull_request key');
ok(mappedIssues.every((i) => !('pull_request' in i)), 'no mapped issue carries a pull_request key');
ok(mappedIssues[0].n === 101 && mappedIssues[0].t === 'Real issue one'
  && mappedIssues[0].u === '2026-07-01T00:00:00Z'
  && mappedIssues[0].url === 'https://github.com/monero-project/research-lab/issues/101'
  && mappedIssues[0].c === 3,
  'mapIssues maps {n,t,u,url,c} correctly for issue #101');
ok(mappedIssues[1].n === 103, 'mapIssues preserves order, skipping only the PR');
ok(mapIssues([]).length === 0, 'mapIssues([]) returns []');
ok(mapIssues(null).length === 0, 'mapIssues(null) returns [] (defensive, does not throw)');

/* ── latestIssueAt ─────────────────────────────────────────────────────
   The repo pulse reports push age and issue age as two separate signals, so
   a repo nobody pushes to (monero-project/research-lab) is not reported as
   dead while its issues are busy. issuesFixture is the adversarial case: its
   PR at index 1 carries the NEWEST updated_at, so a naive "take [0] of the
   raw list" would return the PR's date. */
ok(latestIssueAt(issuesFixture) === '2026-07-01T00:00:00Z',
  'latestIssueAt skips the newer PR and returns the newest real issue\'s updated_at');
ok(latestIssueAt([]) === null,
  'latestIssueAt([]) -> null (a repo with no issues, e.g. this site\'s own)');
ok(latestIssueAt(null) === null, 'latestIssueAt(null) -> null (defensive, does not throw)');
ok(latestIssueAt([{ number: 9, pull_request: {}, updated_at: '2026-07-09T00:00:00Z' }]) === null,
  'a window containing only PRs -> null, never the PR\'s date');
ok(latestIssueAt([{ number: 9, title: 'x', html_url: 'u', comments: 0 }]) === null,
  'an issue with no updated_at -> null, never undefined leaking into the payload');

/* ── mapRepo ───────────────────────────────────────────────────────── */

const repoFixture = {
  full_name: 'monero-project/monero',
  stargazers_count: 9876,
  pushed_at: '2026-07-29T10:00:00Z',
  open_issues_count: 234,
  forks_count: 5555, // present in real payloads, ignored by mapRepo
};
const mappedRepo = mapRepo(repoFixture);
ok(mappedRepo.stars === 9876, 'mapRepo maps stargazers_count -> stars');
ok(mappedRepo.pushed === '2026-07-29T10:00:00Z', 'mapRepo maps pushed_at -> pushed');
ok(mappedRepo.issues === 234, 'mapRepo maps open_issues_count -> issues');
/* issueAt comes from a DIFFERENT endpoint and is merged in getGhRepo. Pinning
   its absence here keeps mapRepo a single-payload pure transform. */
ok(!('issueAt' in mappedRepo),
  'mapRepo emits no issueAt — the issue timestamp is a second call, merged in getGhRepo');

/* ── parseCommitVersion ────────────────────────────────────────────── */

ok(
  JSON.stringify(parseCommitVersion('v6.0.2 — type pass: monero tabs, education, layout'))
    === JSON.stringify({ v: 'v6.0.2', note: 'type pass: monero tabs, education, layout' }),
  'parseCommitVersion parses "vX.Y.Z — note" (em dash) into { v, note }'
);

ok(parseCommitVersion('Merge pull request #125 from aqua-019/foo') === null,
  'parseCommitVersion rejects a merge-commit subject');
ok(parseCommitVersion('chore: arm AQUA v3 stack') === null,
  'parseCommitVersion rejects a chore subject mentioning a bare "v3"');
ok(parseCommitVersion('fix(mempool): tighten pan (v5.0.11)') === null,
  'parseCommitVersion rejects a version mentioned mid-sentence, not anchored at start');
ok(parseCommitVersion('Mobile hotfix (v5.0.2): layout') === null,
  'parseCommitVersion rejects another mid-sentence version mention');
ok(parseCommitVersion('') === null, 'parseCommitVersion rejects an empty subject');

ok(
  JSON.stringify(parseCommitVersion('v1.2.3 — note')) === JSON.stringify({ v: 'v1.2.3', note: 'note' }),
  'parseCommitVersion accepts the em-dash (—) form'
);
ok(
  JSON.stringify(parseCommitVersion('v1.2.3 – note')) === JSON.stringify({ v: 'v1.2.3', note: 'note' }),
  'parseCommitVersion accepts the en-dash (–) form'
);
ok(
  JSON.stringify(parseCommitVersion('v1.2.3 - note')) === JSON.stringify({ v: 'v1.2.3', note: 'note' }),
  'parseCommitVersion accepts the plain-hyphen (-) form'
);

/* ── mapCommits ────────────────────────────────────────────────────── */
/* Fixture mirrors the GitHub commits-list API shape:
   { sha, commit: { message, author: { date } }, html_url }.
   Ordered newest-first, as GitHub returns it. Built inline rather than as
   a committed fixture file — this is the only test that needs it. */

const commitsFixture = [
  { sha: '7e668de1111111111111111111111111111111',
    commit: { message: 'v6.0.2 — type pass: monero tabs, education, layout', author: { date: '2026-07-30T10:00:00Z' } },
    html_url: 'https://github.com/aqua-019/satoshis-vision-v1/commit/7e668de1111111111111111111111111111111' },
  { sha: 'mergeabc2222222222222222222222222222222',
    commit: { message: 'Merge pull request #125 from aqua-019/foo\n\nSome merge body text', author: { date: '2026-07-29T09:00:00Z' } },
    html_url: 'https://github.com/aqua-019/satoshis-vision-v1/commit/mergeabc2222222222222222222222222222222' },
  { sha: '7dc05503333333333333333333333333333333',
    commit: { message: 'v6.0.2 — fix mempool pan on mobile', author: { date: '2026-07-28T08:00:00Z' } },
    html_url: 'https://github.com/aqua-019/satoshis-vision-v1/commit/7dc05503333333333333333333333333333333' },
  { sha: 'choreabc4444444444444444444444444444444',
    commit: { message: 'chore: arm AQUA v3 stack', author: { date: '2026-07-27T07:00:00Z' } },
    html_url: 'https://github.com/aqua-019/satoshis-vision-v1/commit/choreabc4444444444444444444444444444444' },
  { sha: '1bc8f06555555555555555555555555555555',
    commit: { message: 'v6.0.2 — polish layout details', author: { date: '2026-07-26T06:00:00Z' } },
    html_url: 'https://github.com/aqua-019/satoshis-vision-v1/commit/1bc8f06555555555555555555555555555555' },
  { sha: 'fixmempool666666666666666666666666666',
    commit: { message: 'fix(mempool): tighten pan (v5.0.11)', author: { date: '2026-07-25T05:00:00Z' } },
    html_url: 'https://github.com/aqua-019/satoshis-vision-v1/commit/fixmempool666666666666666666666666666' },
  { sha: '4f97c21777777777777777777777777777777',
    commit: { message: 'v6.0.2 — initial type pass', author: { date: '2026-07-24T04:00:00Z' } },
    html_url: 'https://github.com/aqua-019/satoshis-vision-v1/commit/4f97c21777777777777777777777777777777' },
  { sha: 'mobilehotfix88888888888888888888888888',
    commit: { message: 'Mobile hotfix (v5.0.2): layout', author: { date: '2026-07-23T03:00:00Z' } },
    html_url: 'https://github.com/aqua-019/satoshis-vision-v1/commit/mobilehotfix88888888888888888888888888' },
  { sha: 'multiline999999999999999999999999999999',
    commit: { message: 'v9.9.9 — multiline note first line\n\nBody text mentions v1.2.3 — should not matter\nAnd more body', author: { date: '2026-07-01T00:00:00Z' } },
    html_url: 'https://github.com/aqua-019/satoshis-vision-v1/commit/multiline999999999999999999999999999999' },
  { sha: 'emptymsg000000000000000000000000000000',
    commit: { message: '', author: { date: '2026-06-20T00:00:00Z' } },
    html_url: 'https://github.com/aqua-019/satoshis-vision-v1/commit/emptymsg000000000000000000000000000000' },
  { sha: 'v509sha0000000000000000000000000000000',
    commit: { message: 'v5.0.9 — mempool tuning', author: { date: '2026-06-10T00:00:00Z' } },
    html_url: 'https://github.com/aqua-019/satoshis-vision-v1/commit/v509sha0000000000000000000000000000000' },
  { sha: 'v510sha1111111111111111111111111111111',
    commit: { message: 'v5.1.0 — research lab sync', author: { date: '2026-06-07T00:00:00Z' } },
    html_url: 'https://github.com/aqua-019/satoshis-vision-v1/commit/v510sha1111111111111111111111111111111' },
  { sha: 'v508sha2222222222222222222222222222222',
    commit: { message: 'v5.0.8 — minor fixes', author: { date: '2026-06-01T00:00:00Z' } },
    html_url: 'https://github.com/aqua-019/satoshis-vision-v1/commit/v508sha2222222222222222222222222222222' },
];

/* 8 of the 13 fixture commits match; 5 unique versions
   (v6.0.2, v9.9.9, v5.0.9, v5.1.0, v5.0.8) — well under the default cap
   of 12, so every unique version survives. */
const mappedCommits = mapCommits(commitsFixture);
ok(mappedCommits.length === 5, 'mapCommits collapses the fixture to 5 unique-version items under the default cap');

const v602 = mappedCommits.find((i) => i.v === 'v6.0.2');
ok(!!v602, 'mapCommits produces an item for v6.0.2');
ok(v602?.also === 3, 'mapCommits folds the 3 duplicate v6.0.2 commits into also === 3 on the kept item');
ok(v602?.sha === '7e668de1111111111111111111111111111111',
  'mapCommits keeps the newest of the 4 duplicate v6.0.2 commits (7e668de), not a later one');
ok(v602?.note === 'type pass: monero tabs, education, layout',
  'mapCommits keeps the note from the newest v6.0.2 commit, not a duplicate\'s');
ok(v602?.date === '2026-07-30', 'mapCommits derives date as YYYY-MM-DD from commit.author.date');
ok(v602?.url === 'https://github.com/aqua-019/satoshis-vision-v1/commit/7e668de1111111111111111111111111111111',
  'mapCommits maps commit.html_url -> url');

const multilineItem = mappedCommits.find((i) => i.v === 'v9.9.9');
ok(multilineItem?.note === 'multiline note first line',
  'mapCommits reads only the first line of a multi-line commit message');
ok(!mappedCommits.some((i) => i.v === 'v1.2.3'),
  'mapCommits does not pick up a version mentioned on a later line of the message body');

/* Order preservation: v5.1.0 is chronologically between v5.0.9 and v5.0.8
   in the fixture (as it is in real history) — mapCommits must never sort,
   so that relative order must survive verbatim. */
const idx509 = mappedCommits.findIndex((i) => i.v === 'v5.0.9');
const idx510 = mappedCommits.findIndex((i) => i.v === 'v5.1.0');
const idx508 = mappedCommits.findIndex((i) => i.v === 'v5.0.8');
ok(idx509 >= 0 && idx510 >= 0 && idx508 >= 0 && idx509 < idx510 && idx510 < idx508,
  'mapCommits preserves GitHub order — v5.1.0 stays between v5.0.9 and v5.0.8, no semver sort');

/* Cap: with cap=2, only the first 2 *unique* versions are kept as items,
   but scanning continues so a later duplicate of an already-kept version
   (v6.0.2) is still folded into also — not silently lost at the cap edge. */
const capped = mapCommits(commitsFixture, 2);
ok(capped.length === 2, 'mapCommits respects a cap of 2 (2 unique-version items, not 2 input rows)');
ok(capped.find((i) => i.v === 'v6.0.2')?.also === 3,
  'mapCommits still folds duplicates of an already-kept version after the cap is reached');
ok(!capped.some((i) => i.v === 'v5.0.9'),
  'mapCommits does not add a 3rd unique version once the cap of 2 is reached');

/* Non-matching input. */
const nonMatching = commitsFixture.filter((c) => parseCommitVersion(String(c.commit.message).split('\n', 1)[0].trim()) === null);
ok(nonMatching.length === 5, 'sanity: fixture has exactly 5 non-matching commits (merge/chore/fix/hotfix/empty)');
ok(mapCommits(nonMatching).length === 0, 'mapCommits on an all-non-matching input returns []');
ok(mapCommits([]).length === 0, 'mapCommits([]) returns []');
ok(mapCommits(null).length === 0, 'mapCommits(null) returns [] (defensive, does not throw)');

/* ── the site's own repo, and why it is now allowlisted ───────────────
   This block used to assert the OPPOSITE — that GH_ALLOWED must not contain
   this site's own repo — on the reasoning that src=commits accepts no
   caller-supplied repo param and therefore needs no allowlist entry. That
   reasoning still holds for src=commits, and is asserted below. What changed
   in v6.1.1 is that a DIFFERENT caller appeared: src=ghrepo does take a
   caller-supplied repo, and the Future tab's "This site" pulse row asks for
   this repo by name. The entry exists for that caller alone. */
ok(SELF_REPO === 'aqua-019/satoshis-vision-v1', 'SELF_REPO is this site\'s repo');
ok(GH_ALLOWED.filter((r) => r === SELF_REPO).length === 1,
  'SELF_REPO appears exactly once in GH_ALLOWED — reachable via src=ghrepo, listed once');
ok(canonicalRepo(SELF_REPO) === SELF_REPO, 'src=ghrepo can resolve this site\'s own repo');
/* The invariant the old assertion was really protecting: src=commits reads
   SELF_REPO directly and never consults the allowlist, so allowlisting the
   repo cannot widen what src=commits will serve. */
ok(!/GH_ALLOWED/.test(
  readFileSync(new URL('../feeds.js', import.meta.url), 'utf8')
    .split('if (src === "commits")')[1].split('if (src ===')[0]),
  'the src=commits branch never consults GH_ALLOWED');

/* ── mapPulls (p3·17) ──────────────────────────────────────────────────
   The fixture mirrors a REAL response measured against this repo on
   2026-08-16, and its most important property is deliberately hostile:
   `merged` reads FALSE on rows that carry a real `merged_at`. That is not an
   invented edge case — the pulls LIST endpoint really does that, on every one
   of #178-#185. A mapPulls keyed on `merged` would return [] against a
   perfectly healthy upstream, which is why the shape is pinned here. */
const pullsFixture = [
  // merged, and `merged` is the upstream's own misleading false
  { number: 185, title: 'p3·16 — the Superstress hub: /operate/superstress, the 14th route',
    merged: false, merged_at: '2026-08-16T18:19:56Z', state: 'closed',
    html_url: 'https://github.com/aqua-019/satoshis-vision-v1/pull/185' },
  // merged, and the title carries an HTML entity exactly as upstream sends it
  { number: 180, title: 'p3·12d — vitals calibration: main&#39;s missing baseline',
    merged: false, merged_at: '2026-08-15T11:52:59Z', state: 'closed',
    html_url: 'https://github.com/aqua-019/satoshis-vision-v1/pull/180' },
  // closed WITHOUT merging — shipped nothing, must never appear
  { number: 179, title: 'abandoned experiment', merged: false, merged_at: null,
    state: 'closed', html_url: 'https://github.com/aqua-019/satoshis-vision-v1/pull/179' },
  // still open — not a release
  { number: 178, title: 'work in progress', merged: false, merged_at: null,
    state: 'open', html_url: 'https://github.com/aqua-019/satoshis-vision-v1/pull/178' },
  // titleless — a release note with no note is not a release note
  { number: 177, title: '', merged: false, merged_at: '2026-08-14T10:00:00Z',
    state: 'closed', html_url: 'https://github.com/aqua-019/satoshis-vision-v1/pull/177' },
  // defensive: GitHub does not repeat numbers, but the render keys by `v`
  { number: 185, title: 'a duplicate that must be dropped', merged: true,
    merged_at: '2026-08-16T18:19:56Z', state: 'closed',
    html_url: 'https://github.com/aqua-019/satoshis-vision-v1/pull/185' },
];

const mappedPulls = mapPulls(pullsFixture);
ok(mappedPulls.length === 2,
  `mapPulls keeps only merged, titled, unique PRs (got ${mappedPulls.length}, expected 2)`);
ok(mappedPulls[0]?.v === '#185', 'mapPulls keys a release by "#" + PR number');
ok(mappedPulls[0]?.note === 'p3·16 — the Superstress hub: /operate/superstress, the 14th route',
  'mapPulls uses the PR TITLE as the note');
ok(mappedPulls[0]?.date === '2026-08-16', 'mapPulls derives date as YYYY-MM-DD from merged_at');
ok(mappedPulls[0]?.url === 'https://github.com/aqua-019/satoshis-vision-v1/pull/185',
  'mapPulls maps html_url -> url');
/* The assertion that would have caught a `merged`-keyed implementation: both
   kept rows carry merged === false upstream. If the predicate ever moves to
   `merged`, this reds at length 0 instead of silently serving an empty list. */
ok(pullsFixture.filter((p) => p.merged === true && p.merged_at).length === 1
   && mappedPulls.length === 2,
  'mapPulls keys on merged_at, NOT on the unreliable `merged` flag (2 kept, only 1 has merged:true)');
ok(!mappedPulls.some((r) => r.v === '#179' || r.v === '#178'),
  'a closed-unmerged PR and an open PR are both excluded — neither shipped anything');
ok(!mappedPulls.some((r) => r.v === '#177'), 'a titleless PR is excluded');
ok(new Set(mappedPulls.map((r) => r.v)).size === mappedPulls.length,
  'mapPulls never repeats a `v` (the render keys rows by it)');
ok(mappedPulls[1]?.note === "p3·12d — vitals calibration: main's missing baseline",
  'mapPulls decodes HTML entities in a title (&#39; -> ’apostrophe’), as upstream really sends them');
ok(mapPulls(pullsFixture, 1).length === 1, 'mapPulls honours an explicit cap');
ok(mapPulls(null).length === 0 && mapPulls(undefined).length === 0 && mapPulls({}).length === 0,
  'mapPulls returns [] for a non-array payload rather than throwing');
/* Order is upstream's. Re-sorting would invent an ordering the caller did not
   ask for — mapCommits' own rule, restated here because it is easy to "fix". */
ok(mappedPulls.map((r) => r.v).join(',') === '#185,#180',
  'mapPulls preserves upstream order and never sorts');
/* Same structural invariant the src=commits branch carries: no caller-supplied
   repo reaches this path, so the allowlist cannot widen what it serves. */
ok(!/GH_ALLOWED/.test(
  readFileSync(new URL('../feeds.js', import.meta.url), 'utf8')
    .split('if (src === "pulls")')[1].split('let items;')[0]),
  'the src=pulls branch never consults GH_ALLOWED');

/* ── src=commits ledger-backed handler (p5·00 §5) ──────────────────── */
{
  const realFetch = globalThis.fetch;
  const savedUrl = process.env.KV_REST_API_URL;
  const savedTok = process.env.KV_REST_API_TOKEN;
  const savedRo = process.env.KV_REST_API_READ_ONLY_TOKEN;

  function mkRes() {
    const rec = { statusCode: 200, headers: {}, body: '' };
    return {
      rec,
      setHeader(k, v) { rec.headers[String(k).toLowerCase()] = v; },
      get statusCode() { return rec.statusCode; },
      set statusCode(v) { rec.statusCode = v; },
      end(b) { rec.body = b == null ? '' : String(b); return rec; },
    };
  }

  async function callFeeds(query = { src: 'commits' }, method = 'GET') {
    const res = mkRes();
    feedsHandler._resetHeld(); // each call asks for itself
    await feedsHandler({ method, url: `/api/feeds?${new URLSearchParams(query)}`, query, headers: {} }, res);
    return { ...res.rec, json: res.rec.body ? JSON.parse(res.rec.body) : null };
  }
  const callCommits = (query = { src: 'commits' }) => callFeeds(query, 'GET');

  try {
    process.env.KV_REST_API_URL = 'https://stub.upstash.io';
    process.env.KV_REST_API_TOKEN = 'stub-token';
    delete process.env.KV_REST_API_READ_ONLY_TOKEN;

    // 1) 3-commit ledger (including 1 versioned subject) -> 3 items, source: 'ledger', polledAt echoed, 0 GitHub calls
    const ledgerBlob = {
      polledAt: '2026-12-15T12:00:00Z',
      pulls: [],
      commits: [
        { sha: '1111111aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', short: '1111111', note: 'feat: data hygiene pass', date: '2026-12-15', url: 'https://github.com/aqua-019/satoshis-vision-v1/commit/1111111' },
        { sha: '2222222bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', short: '2222222', note: 'v6.1.9 — versioned release note', date: '2026-12-14', url: 'https://github.com/aqua-019/satoshis-vision-v1/commit/2222222' },
        { sha: '3333333ccccccccccccccccccccccccccccccccc', short: '3333333', note: 'chore: windows esm fix', date: '2026-12-13', url: 'https://github.com/aqua-019/satoshis-vision-v1/commit/3333333' },
      ],
    };
    const calls1 = [];
    globalThis.fetch = async (url) => {
      calls1.push(String(url));
      if (String(url).includes('/get/')) {
        return { ok: true, status: 200, json: async () => ({ result: JSON.stringify(ledgerBlob) }) };
      }
      throw new Error('unexpected fetch: ' + url);
    };
    const rLedger = await callCommits({ src: 'commits' });
    ok(rLedger.statusCode === 200 && rLedger.json.source === 'ledger' && rLedger.json.polledAt === '2026-12-15T12:00:00Z',
      `src=commits ledger hit returns source="ledger" + polledAt (got ${rLedger.json.source})`);
    ok(rLedger.json.items.length === 3 && calls1.every((u) => !u.includes('api.github.com')),
      `src=commits 3-commit ledger returns 3 items with 0 GitHub calls (got ${rLedger.json.items.length})`);
    ok(rLedger.json.items[0].v === '1111111' && rLedger.json.items[0].note === 'feat: data hygiene pass' &&
       rLedger.json.items[0].sha === '1111111aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' &&
       rLedger.json.items[0].date === '2026-12-15',
      'src=commits maps standard ledger commits with v = short (7-char SHA)');
    ok(rLedger.json.items[1].v === 'v6.1.9' && rLedger.json.items[1].note === 'versioned release note',
      'src=commits preserves parsed v and note for versioned "vX.Y.Z — note" subjects');
    ok(mapLedgerCommits(ledgerBlob.commits, 2).length === 2, 'mapLedgerCommits respects cap');

    // 2) KV down -> single GitHub call, source: 'github-fallback'
    const calls2 = [];
    globalThis.fetch = async (url) => {
      calls2.push(String(url));
      if (String(url).includes('/get/')) return { ok: false, status: 500, json: async () => ({}) };
      if (String(url).includes('api.github.com/repos/aqua-019/satoshis-vision-v1/commits')) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify([
            { sha: 'aaaaaaa111111111111111111111111111111111', html_url: 'https://github.com/x/y/commit/aaaaaaa', parents: [{ sha: 'p' }], commit: { message: 'fix: fallback commit', author: { date: '2026-12-15T10:00:00Z' } } },
            { sha: 'bbbbbbb222222222222222222222222222222222', html_url: 'https://github.com/x/y/commit/bbbbbbb', parents: [{ sha: 'p' }], commit: { message: 'v7.0.0 — tagged fallback', author: { date: '2026-12-14T10:00:00Z' } } },
          ]),
        };
      }
      throw new Error('unexpected fetch: ' + url);
    };
    const rFallback = await callCommits({ src: 'commits', n: '5' });
    const ghCalls2 = calls2.filter((u) => u.includes('api.github.com')).length;
    ok(rFallback.statusCode === 200 && rFallback.json.source === 'github-fallback' && ghCalls2 === 1,
      `src=commits KV down falls back to 1 GitHub call with source="github-fallback" (ghCalls=${ghCalls2})`);
    ok(rFallback.json.items.length === 2 && rFallback.json.items[0].v === 'aaaaaaa' && rFallback.json.items[1].v === 'v7.0.0',
      'src=commits github-fallback maps both ordinary and versioned subjects');

    // 3) KV and GitHub both down -> items: [], status: 'unavailable', short degraded cache
    globalThis.fetch = async () => ({ ok: false, status: 503, text: async () => '' });
    const rUnavail = await callCommits({ src: 'commits' });
    ok(rUnavail.statusCode === 200 &&
       Array.isArray(rUnavail.json.items) && rUnavail.json.items.length === 0 &&
       rUnavail.json.status === 'unavailable' &&
       rUnavail.headers['cache-control'] === 's-maxage=30',
      `src=commits KV+GitHub both down returns items:[] + status:"unavailable" + s-maxage=30 (got status=${rUnavail.json.status}, cc=${rUnavail.headers['cache-control']})`);

    // 4) V7-00b: methods (OPTIONS/405), unknown query keys, own-property X handles, https-only links, degraded 200 & fixed error strings
    let netCalls = 0;
    globalThis.fetch = async () => { netCalls++; throw new Error('SECRET_FEEDS_UPSTREAM_MSG'); };

    const rOpt = await callFeeds({}, 'OPTIONS');
    ok(rOpt.statusCode === 200 && rOpt.body === '' && netCalls === 0, 'feeds OPTIONS -> 200 empty, 0 fetches');
    const rPost = await callFeeds({ src: 'commits' }, 'POST');
    ok(rPost.statusCode === 405 && rPost.json?.error === 'GET only' && netCalls === 0, 'feeds POST -> 405 GET only, 0 fetches');

    const rUnknown = await callFeeds({ src: 'commits', foo: '1' });
    ok(rUnknown.statusCode === 400 && rUnknown.json?.error === 'unknown parameter' && netCalls === 0,
      'feeds ?src=commits&foo=1 -> 400 unknown parameter, 0 fetches');
    const rCrossKey = await callFeeds({ src: 'commits', repo: 'monero-project/monero' });
    ok(rCrossKey.statusCode === 400 && rCrossKey.json?.error === 'unknown parameter' && netCalls === 0,
      'feeds ?src=commits&repo=... -> 400 unknown parameter, 0 fetches');

    for (const protoKey of ['toString', 'constructor', '__proto__', 'valueOf']) {
      const rProto = await callFeeds({ src: 'x', handle: protoKey });
      ok(rProto.statusCode === 400 && rProto.json?.error === 'unknown handle' && netCalls === 0,
        `feeds ?src=x&handle=${protoKey} rejected via own-property check -> 400 unknown handle, 0 fetches`);
    }

    const rBadRepo = await callFeeds({ src: 'ghrepo', repo: 'evil/not-allowed' });
    ok(rBadRepo.statusCode === 400 && rBadRepo.json?.error === 'invalid repo' && !('hint' in rBadRepo.json) && netCalls === 0,
      'feeds invalid repo returns fixed {"error":"invalid repo"} with no hint');

    // https-only link filtering (L4): http:, javascript:, data:, relative URLs are dropped across Atom, MRL, pulls, ledger commits
    const badAtom = `<feed>
      <entry><title>Good</title><link href="https://www.getmonero.org/ok"/><published>2026-12-01T00:00:00Z</published></entry>
      <entry><title>Http</title><link href="http://www.getmonero.org/bad"/><published>2026-12-01T00:00:00Z</published></entry>
      <entry><title>Js</title><link href="javascript:alert(1)"/><published>2026-12-01T00:00:00Z</published></entry>
      <entry><title>Rel</title><link href="/relative/path"/><published>2026-12-01T00:00:00Z</published></entry>
    </feed>`;
    const atomFiltered = parseAtom(badAtom, 5);
    ok(atomFiltered.length === 1 && atomFiltered[0].url === 'https://www.getmonero.org/ok',
      `parseAtom drops non-https links (kept ${atomFiltered.length})`);

    const issuesFiltered = mapIssues([
      { number: 1, title: 'ok', updated_at: '2026-12-01T00:00:00Z', html_url: 'https://github.com/monero-project/research-lab/issues/1', comments: 0 },
      { number: 2, title: 'http', updated_at: '2026-12-01T00:00:00Z', html_url: 'http://example.com/2', comments: 0 },
      { number: 3, title: 'js', updated_at: '2026-12-01T00:00:00Z', html_url: 'javascript:alert(1)', comments: 0 },
    ]);
    ok(issuesFiltered.length === 1 && issuesFiltered[0].n === 1,
      `mapIssues drops non-https links (kept ${issuesFiltered.length})`);

    const pullsFiltered = mapPulls([
      { number: 10, title: 'ok', merged_at: '2026-12-01T00:00:00Z', html_url: 'https://github.com/a/b/pull/10' },
      { number: 11, title: 'http', merged_at: '2026-12-01T00:00:00Z', html_url: 'http://github.com/a/b/pull/11' },
      { number: 12, title: 'js', merged_at: '2026-12-01T00:00:00Z', html_url: 'javascript:void(0)' },
    ]);
    ok(pullsFiltered.length === 1 && pullsFiltered[0].v === '#10',
      `mapPulls drops non-https links (kept ${pullsFiltered.length})`);

    const ledgerFiltered = mapLedgerCommits([
      { sha: '1111111aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', short: '1111111', note: 'good', date: '2026-12-01', url: 'https://github.com/a/b/commit/1111111' },
      { sha: '2222222bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', short: '2222222', note: 'http', date: '2026-12-01', url: 'http://github.com/a/b/commit/2222222' },
      { sha: '3333333ccccccccccccccccccccccccccccccccc', short: '3333333', note: 'js', date: '2026-12-01', url: 'javascript:alert(1)' },
    ]);
    ok(ledgerFiltered.length === 1 && ledgerFiltered[0].v === '1111111',
      `mapLedgerCommits drops non-https links (kept ${ledgerFiltered.length})`);

    // Degraded 200 on upstream failure / empty X store — s-maxage=30, status:"unavailable", zero err.message/hint leaked
    const prevFetch = globalThis.fetch;
    try {
      for (const [label, q] of [
        ['getmonero', { src: 'getmonero', n: '5' }],
        ['mrl', { src: 'mrl', n: '5' }],
        ['pulls', { src: 'pulls', n: '5' }],
        ['ghrepo', { src: 'ghrepo', repo: 'monero-project/monero' }],
        ['x (empty store)', { src: 'x', handle: 'monero', n: '5' }],
      ]) {
        if (q.src === 'x') {
          globalThis.fetch = async (url) => {
            if (String(url).includes('/get/')) {
              return { ok: true, status: 200, json: async () => ({ result: null }) };
            }
            throw new Error('SECRET_FEEDS_UPSTREAM_MSG');
          };
        } else {
          globalThis.fetch = prevFetch;
        }
        const rDeg = await callFeeds(q);
        const bodyStr = JSON.stringify(rDeg.json);
        ok(rDeg.statusCode === 200 &&
          rDeg.json?.status === 'unavailable' &&
          rDeg.headers['cache-control'] === 's-maxage=30' &&
          !bodyStr.includes('SECRET_FEEDS_UPSTREAM_MSG') &&
          !('hint' in (rDeg.json || {})),
          `feeds ${label} failure -> degraded 200 status:"unavailable", s-maxage=30, no err.message/hint leaked`);
      }
    } finally {
      globalThis.fetch = prevFetch;
    }
  } finally {
    globalThis.fetch = realFetch;
    if (savedUrl === undefined) delete process.env.KV_REST_API_URL; else process.env.KV_REST_API_URL = savedUrl;
    if (savedTok === undefined) delete process.env.KV_REST_API_TOKEN; else process.env.KV_REST_API_TOKEN = savedTok;
    if (savedRo === undefined) delete process.env.KV_REST_API_READ_ONLY_TOKEN; else process.env.KV_REST_API_READ_ONLY_TOKEN = savedRo;
  }
}

if (failed > 0) {
  console.log(`\n${failed} check(s) FAILED`);
  process.exit(1);
}
console.log('\nAll checks passed ✅');
