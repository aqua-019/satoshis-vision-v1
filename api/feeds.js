// api/feeds.js — xmr.irish v6 · 24-hour news/feed proxy
//
// Why this file exists: the Future tab wants getmonero.org announcements and
// (optionally) the two X accounts. Neither can be read from a browser —
// verified 2026-07-23:
//
//   getmonero.org/feed.xml   200 OK, real Atom feed, but sends NO
//                            Access-Control-Allow-Origin → fetch() blocked.
//   x.com                    served from Upstash KV populated by the X poll
//                            cron; this handler never calls X upstream.
//
// api.github.com DOES send ACAO:*, but this site's own CSP is
// `connect-src 'self'` (vercel.json), so the browser blocks cross-origin
// fetches regardless. GitHub therefore routes through here too — which also
// keeps visitor IPs off GitHub and keeps the app's same-origin invariant
// (see app/src/data/http.ts).
//
// CommonJS on purpose — api/xmr.js is CommonJS and mixing module systems in
// this directory has bitten this project before (see v5.0.22 notes).
//
// Contract:
//   GET /api/feeds?src=getmonero&n=5
//     → { source, fetchedAt, items: [{ title, url, date }] }
//   GET /api/feeds?src=mrl&n=6
//     → { source, fetchedAt, items: [{ n, t, u, url, c }] }
//   GET /api/feeds?src=ghrepo&repo=owner/name
//     → { source, fetchedAt, repo, stars, pushed, issues, issueAt }
//       `pushed` and `issueAt` are two DIFFERENT signals and must not be
//       collapsed: a repo nobody pushes to can still have active issues
//       (monero-project/research-lab is exactly that). `issueAt` is null
//       when the repo has no issue activity, or when that one upstream
//       call failed — the row still renders either way.
//   GET /api/feeds?src=x&handle=monero&n=10
//     → { source: "x", status: "live", polledAt, accounts: [{ username, name, avatar }], items: [{ id, username, created_at, text, entities, url }] }
//     → store-backed (Upstash KV via api/_x-core.js); optional `handle` filters
//       to one allowlisted account, `n` caps items (1–30, default 10).
//       Returns 200 + { source: "x", status: "unavailable", polledAt: null, items: [] }
//       with s-maxage=30 when the store is empty or unreachable.
//   GET /api/feeds?src=xavatar&handle=<username>
//     → cached profile avatar bytes from KV (Content-Type: image/jpeg,
//       image/png, or image/webp; s-maxage=86400, stale-while-revalidate=604800).
//       Returns 400 JSON on unknown handle and 404 JSON (s-maxage=60) when absent.
//   GET /api/feeds?src=codebase
//     → { source: "codebase", status: "live", polledAt, releases, milestone, merged }
//     → store-only (Upstash KV key `xmri:codebase:v1` via api/_codebase-core.js),
//       zero GitHub calls; Cache-Control: s-maxage=300, stale-while-revalidate=3600.
//       Returns 200 + { source: "codebase", status: "unavailable", polledAt: null }
//       with s-maxage=30 when the store is empty, unconfigured, or unreachable.
//   GET /api/feeds?src=poolrecord&res=1m|10m
//     → { source: "poolrecord", status: "live", res, updatedAt, rule, fields: [14 names], samples: [[t, height, b0..b3, n0..n3, r0..r3]],
//         first: { since, fields: ["id16", "t"], rows: [[id16, t]] } }   (`first` with res=1m only)
//     → store-only (Upstash KV keys `xmri:record:pool:1m:v1` / `xmri:record:pool:10m:v1`
//       via api/_record-core.js, written ONLY by api/cron/record.js), zero node calls and
//       zero GitHub calls. `res` is optional and defaults to "1m"; any other value → 400
//       { error: "unknown res" } (nothing echoed). A minute the node could not list is
//       absent from `samples`, never a zero. `first` says since when the recorder knows each pending
//       transaction: the first 16 characters of its id and the unix second of the run that first listed
//       and stored it, the longest waiting one first, up to ten minutes after it left the pool; `since`
//       is the first run that kept them. It is null when the store has none, and `rule` says what `t` is
//       when it has.
//       Cache-Control: s-maxage=60, stale-while-revalidate=120 for 1m; s-maxage=300,
//       stale-while-revalidate=1200 for 10m.
//       Returns 200 + { source: "poolrecord", status: "unavailable", res, updatedAt: null, rule, fields, samples: [] }
//       (and first: null for 1m) with s-maxage=30 when the store is empty, unconfigured, unreachable, or
//       holds a wrong-shape blob.
//   GET /api/feeds?src=chainrecord
//     → { source: "chainrecord", status: "live", updatedAt, target, rule,
//         hourly: { fields, samples }, daily: { fields, samples }, seed: { step, complete, fields, points } }
//     → store-only (Upstash KV key `xmri:record:chain:v1` via api/_record-core.js, written ONLY by
//       api/cron/record.js), zero node calls and zero GitHub calls. `target` is the node-reported
//       block target or null, never a literal 120. Cache-Control: s-maxage=600,
//       stale-while-revalidate=3600. Returns 200 + { source: "chainrecord", status: "unavailable",
//       updatedAt: null, target: null, rule, hourly, daily, seed } with empty series and s-maxage=30
//       when the store is empty, unconfigured, unreachable, or holds a wrong-shape blob.
//   GET /api/feeds?src=blockrecord
//     → { source: "blockrecord", status: "live", updatedAt, rule: [4 one-line strings],
//         fields: [14 names], rows: [[height, timestamp, seen, weight, txs, reward, difficulty,
//         payouts, projected, matched, left_out, pulled, unseen, age]],
//         day: { fields: [15 names], current: [..15..] | null },
//         days: { fields: [15 names], rows: [[date, blocks, txs, weight, reward, first_timestamp,
//         last_timestamp, first_seen, last_seen, audited, projected, matched, left_out, pulled, unseen]] } }
//     → store-only (Upstash KV keys `xmri:record:blocks:v1` / `xmri:record:blockdays:v1` via
//       api/_record-core.js, written ONLY by api/cron/record.js, read with the read-only token),
//       zero node calls and zero GitHub calls. `src` is the only key; any other → 400
//       { error: "unknown parameter" }. One row per mined block (the block's own height; `seen`
//       is the recorder's clock, `timestamp` the miner's); the six audit columns are null for a
//       block the recorder held no fresh projection for, never a zero. `day.current` is the UTC
//       day still being built, `days.rows` the finished ones; an unreadable days blob alone
//       leaves `days.rows` empty and the rest live. Cache-Control: s-maxage=60,
//       stale-while-revalidate=300 — but s-maxage=30 (no stale-while-revalidate) when the days
//       blob read is unusable (error, unconfigured, or wrong shape; an EMPTY days key is not),
//       because a degraded payload is never cached at the full TTL. Returns 200 + { source: "blockrecord", status: "unavailable",
//       updatedAt: null, rule, fields, rows: [], day: { fields, current: null },
//       days: { fields, rows: [] } } with s-maxage=30 when the blocks blob is empty,
//       unconfigured, unreachable, or wrong-shape (the days blob is not read then).
//   GET /api/feeds?src=blockfees
//     → { source: "blockfees", status: "live", updatedAt, rule: [4 one-line strings],
//         fields: [19 names], rows: [[height, txs, fees, bytes, n0, n1, n2, n3, b0, b1, b2, b3,
//         rate_min, rate_median, rate_max, r0, r1, r2, r3]] }
//     → store-only (Upstash KV key `xmri:record:blockfees:v1` via api/_record-core.js, written ONLY
//       by api/cron/record.js, read with the read-only token), zero node calls and zero GitHub
//       calls. `src` is the only key; any other → 400 { error: "unknown parameter" }. One row per
//       recorded block, complete or absent: a block whose every transaction could not be read has
//       no row. `fees` is piconero, `bytes` blob bytes (a node does not report a mined
//       transaction's weight), the three rates piconero per byte floored (null for a block with no
//       transactions), n0..n3 / b0..b3 the transactions and bytes in each node fee tier and r0..r3
//       the four tier floors the row was classified against. Rows join `src=blockrecord` by
//       `height` (the block's own height); the two rings are independent, so a height in one need
//       not be in the other. Cache-Control: s-maxage=60, stale-while-revalidate=300. Returns 200 +
//       { source: "blockfees", status: "unavailable", updatedAt: null, rule, fields, rows: [] }
//       with s-maxage=30 when the store is empty, unconfigured, unreachable, or holds a
//       wrong-shape blob.
//   GET /api/feeds?src=blockattr
//     → { source: "blockattr", status: "live", updatedAt, rule: [4 one-line strings],
//         fields: [9 names], rows: [[height, pool, evidence, wallet, outputs, tags, nonce, mm, rv]],
//         registry: [{ id, name, site, address, coinbasePayouts, enabled, source, checked, version }],
//         summary: { from, to, blocks, byPool: { <id>: { viewkey, shape } }, unattributed, mergeMined },
//         claims: { status, updatedAt, rule: [7 one-line strings], fields: [5 names],
//                   rows: [[height, hash16, pool, how, at]], pools: [{ id, name, site }],
//                   sources: [{ id, kind, name, address, lastOk, listed, ok }],
//                   summary: { blocks, viewkey, sidechain, list, shape, disputed, unnamed } } }
//     → store-only (Upstash KV key `xmri:record:blockattr:v1` via api/_record-core.js, written ONLY
//       by api/cron/record.js, read with the read-only token), zero node calls and zero GitHub
//       calls. `src` is the only key; any other → 400 { error: "unknown parameter" }. One row per
//       block the recorder fetched, keyed by the block's own `height` (it joins `src=blockrecord`
//       and `src=blockfees`; the three rings are independent, so a height in one need not be in
//       another). `pool` is a registry id, "p2pool" or null; `evidence` is "viewkey" (the
//       coinbase output re-derives from the pool's published address and view key), "shape"
//       (P2Pool's coinbase form: inferred, not proven) or null. `pool: null` means nothing on the
//       block proves a pool: it is NOT "solo". `wallet` is the index of the registry wallet that
//       proved it (null otherwise), `outputs` the coinbase output count, `tags` the dot-joined
//       tx_extra tag order (only the FIRST 8 tags are kept), `nonce` the extra-nonce length (null
//       when there is none) and `mm` the number of merge-mining tags (both are facts of the whole
//       extra field, even when the tag order was cut), `rv` the registry version that judged the row;
//       a row is never re-judged and a height with no row was not examined. `registry` is the
//       PUBLIC registry (api/_pool-keys.js): one entry per pool with the FIRST wallet's address
//       and the link to the pool's own page (`source`, `checked`: null until it is known, never a
//       guessed link). NO VIEW KEY IS IN THIS FEED OR IN ANY OTHER RESPONSE: the registry is
//       projected field by field and never carries `viewKey` or `wallets`. `summary.byPool` is a
//       count per pool id that occurs, over the rows returned. Cache-Control: s-maxage=60,
//       stale-while-revalidate=300. Returns 200 + { source: "blockattr", status: "unavailable",
//       updatedAt: null, rule, fields, rows: [], registry, summary, claims } with s-maxage=30 when
//       the store is empty, unconfigured, unreachable, or holds a wrong-shape blob.
//       `claims` (XMRIRISH-20261222-33) is what the pools SAY about blocks that prove nothing, and
//       the proof of P2Pool's: KV key `xmri:record:blockclaims:v1` via api/_claims-core.js, written
//       ONLY by api/cron/poolclaims.js, one more store read beside the first. `how` is "list" (the
//       pool's own block list holds the block: a CLAIM, never a proof), "sidechain" (P2Pool,
//       proven), "disputed" (no pool named) or null; `claims.rule` says so in plain sentences. The
//       names come from api/_pool-lists.js, never from a list. `claims.summary` counts each block
//       of `rows` once, under its strongest evidence. When that blob is empty, unreadable or of the
//       wrong shape, or the rest of the answer is unavailable, `claims` is { status: "unavailable" }
//       with the same keys and no rows, and everything before it is unaffected; a FAILED read of it
//       is cached for s-maxage=30 only.
//   GET /api/feeds?src=upgrade
//     → { source: "upgrade", status: "live", facts,
//         file: { readAt, refusedSince, problems },
//         github: { states: { "<repo>#<number>": { state, updatedAt } }, statesReadAt,
//                   pushes: { "<owner>/<name>": <time of the last push> }, pushesReadAt },
//         news: { official: [{ day, title, link }], officialReadAt, observer: [{ day, title, link }], observerReadAt } }
//     → store-only (Upstash KV key `xmri:upgrade:v1` via api/_updates-core.js, written ONLY by
//       api/cron/upgrade.js), one store read, nobody else is asked. `part`, below, is the only other
//       key. `facts` is the last good file of aqua-019/irishupdates as it is, and the README there says
//       what its keys hold. `file.readAt` is when that file was read last, good or not. When the newest
//       one was refused, `refusedSince` says since when files are, and `problems` how many it has;
//       nothing else of it is here. `state` is open, draft, merged or closed, and a pull request without a
//       known one is not in `states`. `statesReadAt` moves only when GitHub answered for every
//       repository that they are in, `pushesReadAt` when it did for every one it was asked about. Each
//       part keeps its last good content and its own time.
//       Cache-Control: s-maxage=900, stale-while-revalidate=3600. Returns 200 + the same keys, null or
//       empty, with status: "unavailable" and s-maxage=30 when the store is empty, unconfigured,
//       unreachable or of another form, or when its facts do not pass the check at the time of the request.
//   GET /api/feeds?src=upgrade&part=fork|protocols|versions|sizes
//     → { source: "upgrade", status: "live", facts: { schema, checkedAt, <part> }, file }
//     → one key of those facts, for a page that shows no more of them (XMRIRISH-20261226-56). It is cut
//       out of the answer above, so all the facts have passed the check, and its caching is the same.
//       `<part>` is null when the stored file lacks it. Unavailable is facts: null. Each address is held
//       for itself, so two parts can come from two files: a page that shows both compares `checkedAt`.
//   GET /api/feeds?src=commits&n=12
//     → { source, polledAt?, fetchedAt, repo, items: [{ v, note, date, sha, url }] }
//     → p5·00 §5: reads the release ledger from KV via api/_releases-core.js
//       (same store read as /api/releases), mapping each commit newest-first up
//       to `n` (default 12). Versioned subjects ("vX.Y.Z — note") retain their
//       parsed `v` and `note`; all other commits use `v = short` (7-char SHA).
//       Reports `source: "ledger"` + `polledAt` on a KV hit, falls back to a
//       single GitHub commits request (`source: "github-fallback"`) when KV is
//       unavailable, and returns `items: []` with `status: "unavailable"` when
//       both fail (never a silent empty list). No caller-supplied repo param —
//       SELF_REPO is a fixed module constant, so GH_ALLOWED does not apply.
//   GET /api/feeds?src=pulls&n=12
//     → { source, fetchedAt, repo, items: [{ v, note, date, url }] }
//     → p3·17: PR-KEYED release notes — `v` is "#186", `note` is the pull
//       request TITLE. This is what the project actually ships; see
//       app/src/data/siteVersion.ts for why merge-commit parsing was rejected
//       (the merge commits carry no body, and the branch half is a random
//       slug). ONE upstream request, versus up to MAX_PAGES for src=commits.
//       No caller-supplied repo param — SELF_REPO again, so GH_ALLOWED does
//       not apply here either.
//
// One answer has one address (XMRIRISH-20261223-38, api/_query.js): /api/feeds, then the
// parameters in the order they have above, each once and in small letters, a number as it is
// printed and inside its range, `repo` as GH_ALLOWED spells it. `src` left out is getmonero. A
// percent-encoded letter or an empty pair (`&&`) in the query makes no other address. Any other way
// to write it is 400 { error: "unknown address" }, no-store, and asks nobody.
// Every answer is held for as long as its own s-maxage says (api/_held.js), a degraded one too:
// asked for again, it is the same bytes with what is left of its s-maxage, and nobody is asked.

const { boundedJson, boundedText, MAX_UPSTREAM_BYTES } = require("./_bounded.js");
const { storeRead, mapAllCommits } = require("./_releases-core.js");
const { hasUnknownKey, UNKNOWN_ADDRESS, typedAddress, plainValues, whole, oneOf } = require("./_query.js");
const { heldAnswers } = require("./_held.js");
const {
  X_ACCOUNTS,
  X_HANDLE_MAP,
  X_FEED_KEY,
  DISPLAY_MAX,
  AVATAR_TYPES,
  AVATAR_MAX_BYTES,
  avatarStoreKey,
  resolveXHandle,
  comparePostIdsDesc,
} = require("./_x-core.js");
const { CODEBASE_KEY } = require("./_codebase-core.js");
const { UPGRADE_KEY, FACT_PARTS, upgradeEnvelope, upgradeDegraded, upgradePart } = require("./_updates-core.js");
const { POOL_KEYS, POOL_KEYS_VERSION } = require("./_pool-keys.js");
const {
  POOL_1M_KEY,
  POOL_10M_KEY,
  CHAIN_KEY,
  BLOCKS_KEY,
  BLOCKDAYS_KEY,
  BLOCKFEES_KEY,
  BLOCKATTR_KEY,
  poolEnvelope,
  poolDegraded,
  chainEnvelope,
  chainDegraded,
  validBlocks,
  validDays,
  blockEnvelope,
  blockDegraded,
  feeEnvelope,
  feeDegraded,
  attrRegistry,
  attrEnvelope,
  attrDegraded,
} = require("./_record-core.js");
const { BLOCKCLAIMS_KEY, claimsEnvelope, claimsDegraded } = require("./_claims-core.js");

/* The public registry, projected ONCE at load: id, name, site, the first wallet's
   address, flags, the link to the pool's own page and the registry version. It
   never carries a view key or the wallet list (see attrRegistry). */
const ATTR_REGISTRY = attrRegistry(POOL_KEYS, POOL_KEYS_VERSION);

const FEEDS = {
  getmonero: "https://www.getmonero.org/feed.xml",
};

/** Only emit links with an explicit https: scheme (X4 / L4). */
function isHttpsUrl(u) {
  if (typeof u !== "string" || !u) return false;
  try {
    return new URL(u).protocol === "https:";
  } catch (_) {
    return false;
  }
}

const DAY = 86400; // seconds

/* This site's own repo. For src=commits it is a fixed module constant and
   that path accepts no repo param, so GH_ALLOWED — which exists purely to
   constrain a CALLER-SUPPLIED repo param — remains inapplicable there.
   v6.1.1: it is nonetheless listed in GH_ALLOWED below, because the Future
   tab's automation registry now pulses this repo through src=ghrepo, and
   that path does take a caller-supplied param. The two facts are separate;
   neither implies the other. */
const SELF_REPO = "aqua-019/satoshis-vision-v1";

/* src=commits: cap by parsed releases, not upstream pages. MAX_PAGES is a
   pure backstop so a pathological history can't spin the function forever. */
const RELEASES_CAP = 12;
const MAX_PAGES = 3;

/* Matches a commit subject like "v6.0.2 — type pass: ...". Anchored at ^ on
   purpose: real non-matching subjects in this repo include "Merge pull
   request #125 from …", "chore: arm AQUA v3 stack", and version numbers
   mentioned mid-sentence (e.g. "fix(mempool): … (v5.0.11)") — none of those
   are releases and none may match. */
const VERSION_RX = /^(v\d+\.\d+\.\d+)\s*[—–-]\s*(.+)$/;

/* GitHub rejects requests with no User-Agent. Sent on every github.com call
   (src=ghrepo and src=mrl). */
const GH_HEADERS = {
  "User-Agent": "xmr.irish/6.0 (+https://xmr.irish)",
  Accept: "application/vnd.github+json",
};

/* Hard allowlist — this endpoint must not become an open GitHub proxy.
   Canonical case as GitHub reports it, and the one spelling an address may
   use. A name of this list in other letters is `unknown address`, any other
   name is `invalid repo` (see canonicalRepo). */
const GH_ALLOWED = [
  "kayabaNerve/fcmp-plus-plus",
  "seraphis-migration/wallet3",
  "UkoeHB/Seraphis",
  "jeffro256/carrot",
  "Cuprate/cuprate",
  "monero-project/monero",
  "monero-project/research-lab",
  SELF_REPO,
  // Exact case matters upstream: github.com/brainchainz/monero-superbrain
  // redirects in a browser, but api.github.com paths do not.
  "brainchainz/Monero-Superbrain",
];

/* What each `src` takes, in the order the pages send it (see api/_query.js), and what a parameter
   is when it was left out. One that has no such value has to be there. */
const SRC_PARAMS = {
  getmonero: { n: whole(1, 20, 5) },
  mrl: { n: whole(1, 20, 5) },
  commits: { n: whole(1, 20, RELEASES_CAP) },
  pulls: { n: whole(1, 20, RELEASES_CAP) },
  ghrepo: { repo: oneOf(GH_ALLOWED) },
  x: { handle: oneOf(Object.keys(X_HANDLE_MAP), null), n: whole(1, DISPLAY_MAX, 10) },
  xavatar: { handle: oneOf(Object.keys(X_HANDLE_MAP)) },
  codebase: {},
  poolrecord: { res: oneOf(["1m", "10m"], "1m") },
  chainrecord: {},
  blockrecord: {},
  blockfees: {},
  blockattr: {},
  upgrade: { part: oneOf(FACT_PARTS, null) },
};
const VALID_SRCS = Object.keys(SRC_PARAMS);
const DEFAULT_SRC = "getmonero";
const FEEDS_ALLOWED_KEYS = new Set(["src", ...Object.values(SRC_PARAMS).flatMap(Object.keys)]);

/* ── minimal Atom parser ──────────────────────────────────────────
   getmonero.org is Jekyll-generated Atom: <entry> with <title>,
   <link href> and <published>. Not a general-purpose feed parser —
   deliberately narrow so it fails loudly if the format changes.
   The three stand at the beginning of a post, and only that is looked
   at: on a post of 2 MB the patterns below would take minutes. */
const POST_HEAD = 2000;
function parseAtom(xml, n) {
  const items = [];
  const entries = xml.split("<entry>").slice(1);
  for (const entry of entries) {
    if (items.length >= n) break;
    const e = entry.slice(0, POST_HEAD);
    const title = (e.match(/<title[^>]*>([\s\S]*?)<\/title>/) || [])[1] || "";
    const url = (e.match(/<link[^>]*href="([^"]+)"/) || [])[1] || "";
    const date = (e.match(/<published>([^<]+)<\/published>/) || [])[1]
      || (e.match(/<updated>([^<]+)<\/updated>/) || [])[1] || "";
    if (!title || !isHttpsUrl(url)) continue;
    items.push({ title: decodeEntities(title.trim()), url, date });
  }
  return items;
}

function decodeEntities(s) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/<[^>]+>/g, "")
    .trim();
}

/* Pure: match a single-line commit subject against VERSION_RX. Returns
   { v, note } on match, null otherwise. Callers are responsible for
   reducing a (possibly multi-line) commit message down to its first line
   before calling this — the ^…$ anchors mean a raw multi-line message
   containing a version on line 1 would otherwise fail to match at all,
   since "." never crosses a newline. */
function parseCommitVersion(subject) {
  const s = typeof subject === "string" ? subject.trim() : "";
  const m = VERSION_RX.exec(s);
  if (!m) return null;
  return { v: m[1], note: m[2].trim() };
}

/* Validate a caller-supplied "owner/name" repo string. Pure — no network,
   no allowlist check (see canonicalRepo for that). Returns the trimmed
   string on success, null on any rejection. */
function parseRepoParam(raw) {
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  if (!s || s.length > 100) return null;
  if (s.includes("..")) return null;
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\/[A-Za-z0-9][A-Za-z0-9._-]*$/.test(s)) return null;
  return s;
}

/* Case-insensitive match against GH_ALLOWED, returning the canonically
   cased entry (what we send upstream) or null if not allowlisted. */
function canonicalRepo(parsed) {
  const lower = parsed.toLowerCase();
  return GH_ALLOWED.find((r) => r.toLowerCase() === lower) || null;
}

/* Pure transform: GitHub repo API JSON → response fields. Separated from
   the network call so it's testable offline. */
function mapRepo(json) {
  return {
    stars: json?.stargazers_count,
    pushed: json?.pushed_at,
    issues: json?.open_issues_count,
  };
}

/* Pure transform: GitHub issues-list API JSON → items[]. The issues
   endpoint also returns PRs (they carry a `pull_request` key) — drop those. */
function mapIssues(json) {
  const arr = Array.isArray(json) ? json : [];
  return arr
    .filter((i) => i && !("pull_request" in i) && isHttpsUrl(i.html_url))
    .map((i) => ({
      n: i.number,
      t: i.title,
      u: i.updated_at,
      url: i.html_url,
      c: i.comments,
    }));
}

/* Pure transform: GitHub issues-list API JSON → the newest non-PR issue's
   `updated_at`, or null. Built on mapIssues so the "a pull request is not an
   issue" filter is defined exactly once — GitHub's issues endpoint returns
   both, and PR churn is not research activity. Upstream is asked for
   sort=updated&direction=desc, so the first surviving row IS the newest;
   nothing here re-sorts (re-sorting would invent an ordering the caller
   didn't ask for). null means "no issue activity found" and is rendered as
   an em-dash — it is never a stand-in for a value we failed to fetch. */
function latestIssueAt(json) {
  const items = mapIssues(json);
  const u = items.length ? items[0].u : null;
  return typeof u === "string" && u ? u : null;
}

/* Pure transform: GitHub commits-list API JSON → release-note items[].
   Never sorts — GitHub's reverse-chronological order is the truthful
   "what shipped when" sequence (semver sorting would misrepresent history,
   e.g. move v5.1.0 out of its real chronological slot). Keeps the first
   (newest) occurrence of each version and folds later duplicates into
   `also` on that item, since the UI keys rows by version. Capped by number
   of parsed releases, not input length — `cap` defaults to RELEASES_CAP. */
function mapCommits(json, cap) {
  const arr = Array.isArray(json) ? json : [];
  const limit = Number.isInteger(cap) && cap > 0 ? cap : RELEASES_CAP;
  const items = [];
  const byVersion = new Map();

  for (const c of arr) {
    const subject = String(c?.commit?.message || "").split("\n", 1)[0].trim();
    const parsed = parseCommitVersion(subject);
    if (!parsed) continue;

    const existing = byVersion.get(parsed.v);
    if (existing) {
      existing.also = (existing.also || 0) + 1;
      continue;
    }
    if (items.length >= limit) continue; // cap reached; keep scanning for dups of kept versions

    const item = {
      v: parsed.v,
      note: parsed.note,
      date: String(c?.commit?.author?.date || "").slice(0, 10),
      sha: c?.sha || "",
      url: c?.html_url || "",
    };
    items.push(item);
    byVersion.set(parsed.v, item);
  }

  return items;
}

/* Pure transform: GitHub pulls-list API JSON → release-note items[].
   Sibling of mapCommits, not a replacement — see the src=pulls block in the
   header for why the commit path could not be made to work.

   Never sorts. Upstream is asked for sort=updated&direction=desc and the
   merged-at order is the truthful "what shipped when" sequence; re-sorting
   would invent an ordering the caller didn't ask for (mapCommits' own rule).

   THE MERGED TEST IS `merged_at`, NOT `merged`. Measured against this repo's
   own API on 2026-08-16: the pulls LIST endpoint returns `"merged": false` on
   PRs #178-#185, every one of which is demonstrably merged and carries a real
   `merged_at`. `merged` is only populated reliably on the single-PR endpoint.
   Keying on `merged` would have returned an EMPTY list against a healthy
   upstream — an honest-looking empty state produced by a wrong predicate,
   which is worse than a loud failure because nothing distinguishes it from
   "nothing has shipped".

   An unmerged or still-open PR is not a release and must never appear: a
   closed-without-merging PR shipped nothing. Capped by number of KEPT items,
   the same contract as mapCommits. */
function mapPulls(json, cap) {
  const arr = Array.isArray(json) ? json : [];
  const limit = Number.isInteger(cap) && cap > 0 ? cap : RELEASES_CAP;
  const items = [];
  const seen = new Set();

  for (const p of arr) {
    if (items.length >= limit) break;

    const mergedAt = typeof p?.merged_at === "string" ? p.merged_at : "";
    if (!mergedAt) continue; // open, or closed without merging — shipped nothing

    const n = Number(p?.number);
    if (!Number.isInteger(n) || n <= 0) continue;

    const v = "#" + n;
    if (seen.has(v)) continue; // defensive — GitHub does not repeat numbers
    seen.add(v);

    const title = decodeEntities(String(p?.title || "")).trim();
    if (!title) continue; // a titleless release note is not a release note

    const url = typeof p?.html_url === "string" ? p.html_url : "";
    if (!isHttpsUrl(url)) continue;

    items.push({
      v,
      note: title,
      date: mergedAt.slice(0, 10),
      url,
    });
  }

  return items;
}

async function fetchBoundedJson(url, { headers, timeoutMs = 8000, label = "upstream" } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { headers, signal: ctrl.signal });
    if (!r.ok) {
      const err = new Error(`${label} HTTP ${r.status}`);
      err.httpStatus = r.status;
      throw err;
    }
    return await boundedJson(r, { maxBytes: MAX_UPSTREAM_BYTES, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchBoundedText(url, { headers, timeoutMs = 8000, label = "upstream" } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { headers, signal: ctrl.signal });
    if (!r.ok) {
      const err = new Error(`${label} HTTP ${r.status}`);
      err.httpStatus = r.status;
      throw err;
    }
    return await boundedText(r, { maxBytes: MAX_UPSTREAM_BYTES, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

/* Pure transform: release-ledger commits (`{ sha, short, note, date, url }`)
   → the `/api/feeds?src=commits` contract (`{ v, note, date, sha, url }`).
   Keeps parsed `v` and `note` when a subject matches `vX.Y.Z — note`;
   otherwise sets `v = short` (7-char SHA). Newest-first, capped by `cap`. */
function mapLedgerCommits(entries, cap = RELEASES_CAP) {
  const arr = Array.isArray(entries) ? entries : [];
  const limit = Number.isInteger(cap) && cap > 0 ? cap : RELEASES_CAP;
  const items = [];
  for (const c of arr) {
    if (items.length >= limit) break;
    const sha = typeof c?.sha === "string" ? c.sha : "";
    const rawNote = typeof c?.note === "string" ? c.note.trim() : "";
    const url = typeof c?.url === "string" ? c.url : "";
    if (!sha || !rawNote || !isHttpsUrl(url)) continue;
    const short = typeof c?.short === "string" && c.short ? c.short : sha.slice(0, 7);
    const parsed = parseCommitVersion(rawNote);
    items.push({
      v: parsed ? parsed.v : short,
      note: parsed ? parsed.note : rawNote,
      date: typeof c?.date === "string" ? c.date.slice(0, 10) : "",
      sha,
      url,
    });
  }
  return items;
}

/* Self-repo merged pull requests → release-note items. ONE upstream call:
   per_page=100 against a cap of at most 20 means page 1 always satisfies it,
   so unlike getSelfCommits there is no pagination loop to bound. Sorted by
   `updated` rather than `created` so a recently-merged PR cannot be pushed off
   page 1 by 100 newer open ones. */
async function getSelfPulls(cap) {
  const limit = Number.isInteger(cap) && cap > 0 ? cap : RELEASES_CAP;
  const json = await fetchBoundedJson(
    `https://api.github.com/repos/${SELF_REPO}/pulls?state=closed&sort=updated&direction=desc&per_page=100`,
    { headers: GH_HEADERS, timeoutMs: 8000, label: "github pulls" }
  );
  return mapPulls(json, limit);
}

async function getMoneroBlog(n) {
  const xml = await fetchBoundedText(FEEDS.getmonero, {
    headers: { "User-Agent": "xmr.irish/6.0 (+https://xmr.irish)" },
    timeoutMs: 8000,
    label: "getmonero.org feed",
  });
  const items = parseAtom(xml, n);
  if (!items.length) throw new Error("getmonero.org feed parsed to 0 items — format may have changed");
  return items;
}

/* research-lab open issues, newest-updated first. */
async function getMrlIssues(n) {
  const json = await fetchBoundedJson(
    `https://api.github.com/repos/monero-project/research-lab/issues?state=open&sort=updated&per_page=${n}`,
    { headers: GH_HEADERS, timeoutMs: 8000, label: "github issues" }
  );
  return mapIssues(json);
}

/* Repo metadata (stars/pushed/open issues) plus that repo's newest issue
   activity, for an allowlisted repo.

   TWO upstream calls, deliberately CONCURRENT. Each carries its own 8s
   timeout and vercel.json caps this function at maxDuration 15, so running
   them in sequence could blow the cap on a slow upstream; allSettled keeps
   the worst case at ~8s.

   They also fail INDEPENDENTLY, on purpose. Repo metadata is the row, so its
   rejection still throws and the client renders an honest failure. Issue
   activity is one field of that row, so its rejection degrades to
   issueAt: null and everything else still renders — losing one signal must
   not blank the other three.

   Returns `{ fields, issuesDegraded }`. `issuesDegraded` is true only when the
   issues call failed TRANSIENTLY — it is what stops a half-empty payload being
   pinned at the edge for a full day (this repo's standing rule: never cache a
   degraded payload at the full TTL). A repo whose issue tracker is simply
   disabled answers 404/410, which is a stable fact, not a degradation, and
   caches normally. The flag is never serialized to the browser. */
async function getGhRepo(repoCanonical) {
  const [repoRes, issuesRes] = await Promise.allSettled([
    fetchBoundedJson(`https://api.github.com/repos/${repoCanonical}`, {
      headers: GH_HEADERS,
      timeoutMs: 8000,
      label: "github repo",
    }),
    // state=all: an update to a CLOSED issue is still issue activity.
    fetchBoundedJson(
      `https://api.github.com/repos/${repoCanonical}/issues?state=all&sort=updated&direction=desc&per_page=30`,
      { headers: GH_HEADERS, timeoutMs: 8000, label: "github issues" }
    ),
  ]);

  if (repoRes.status !== "fulfilled") throw repoRes.reason;
  const json = repoRes.value;

  let issueAt = null;
  let issuesDegraded = false;
  if (issuesRes.status === "fulfilled") {
    issueAt = latestIssueAt(issuesRes.value);
  } else {
    const st = issuesRes.reason?.httpStatus;
    // 404/410 = no issue tracker on this repo. A stable fact; cache it.
    issuesDegraded = st !== 404 && st !== 410;
  }

  return { fields: { ...mapRepo(json), issueAt }, issuesDegraded };
}

/* Single-request GitHub fallback for src=commits when the KV ledger is
   unavailable. Uses the same non-merge mapping as the ledger cron and maps
   into `{ v, note, date, sha, url }`. */
async function getSelfCommitsFallback(cap) {
  const limit = Number.isInteger(cap) && cap > 0 ? cap : RELEASES_CAP;
  const batch = await fetchBoundedJson(
    `https://api.github.com/repos/${SELF_REPO}/commits?per_page=100`,
    { headers: GH_HEADERS, timeoutMs: 8000, label: "github commits" }
  );
  return mapLedgerCommits(mapAllCommits(batch, limit), limit);
}

const held = heldAnswers();

/* The 400s of this function that say more than `unknown address`. None repeats what was typed. */
function wrongValue(src, query) {
  if (src === "ghrepo") {
    const repo = parseRepoParam(Array.isArray(query.repo) ? query.repo[0] : query.repo);
    return repo && canonicalRepo(repo) ? null : "invalid repo";
  }
  if (src === "xavatar" || (src === "x" && query.handle !== undefined)) {
    return resolveXHandle(query.handle) ? null : "unknown handle";
  }
  if (src === "poolrecord") {
    return [undefined, "1m", "10m"].includes(query.res) ? null : "unknown res";
  }
  return null;
}

module.exports = async (req, res) => {
  const refuse = (error) => {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.statusCode = 400;
    return res.end(JSON.stringify({ error }));
  };

  const typed = typedAddress(req, "/api/feeds");
  if (!typed) return refuse(UNKNOWN_ADDRESS);

  if (req.method === "OPTIONS") {
    res.statusCode = 200;
    return res.end();
  }
  if (req.method !== "GET") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.statusCode = 405;
    return res.end(JSON.stringify({ error: "GET only" }));
  }

  if (hasUnknownKey(req, FEEDS_ALLOWED_KEYS)) return refuse("unknown parameter");
  const src = String(req.query?.src || DEFAULT_SRC).toLowerCase();
  if (!Object.hasOwn(SRC_PARAMS, src)) return refuse("unknown src");
  if (hasUnknownKey(req, new Set(["src", ...Object.keys(SRC_PARAMS[src])]))) return refuse("unknown parameter");
  const wrong = wrongValue(src, req.query ?? {});
  if (wrong) return refuse(wrong);

  const asked = plainValues(typed.pairs, { src: oneOf([src], DEFAULT_SRC), ...SRC_PARAMS[src] });
  if (!asked) return refuse(UNKNOWN_ADDRESS);

  res.setHeader("Content-Type", "application/json; charset=utf-8");
  return held.answer(JSON.stringify(asked), res, (out) => answer(asked, out));
};

/* What a plain address is answered with. Every value has been checked, and is there. */
async function answer({ src, n, repo, handle, res: resolution, part }, res) {
  try {
    if (src === "ghrepo") {
      // Single-object response — no items[].
      const { fields, issuesDegraded } = await getGhRepo(repo);
      // A transiently issue-less payload gets the short negative TTL instead
      // of 24h, so one blipped upstream can't blank a repo's issue age for a
      // whole day. The browser's own 24h localStorage cache is written either
      // way, so this changes edge revalidation only — not request counts.
      res.setHeader(
        "Cache-Control",
        issuesDegraded ? "s-maxage=300" : `s-maxage=${DAY}, stale-while-revalidate=${DAY}`,
      );
      res.statusCode = 200;
      return res.end(JSON.stringify({
        source: src,
        fetchedAt: new Date().toISOString(),
        repo,
        ...fields,
      }));
    }

    if (src === "x") {
      const canonicalHandle = resolveXHandle(handle);
      const hit = await storeRead(X_FEED_KEY);
      if (hit.state !== "live" || !hit.value || typeof hit.value !== "object" || !Array.isArray(hit.value.posts)) {
        res.setHeader("Cache-Control", "s-maxage=30");
        res.statusCode = 200;
        return res.end(JSON.stringify({
          source: "x",
          status: "unavailable",
          polledAt: null,
          items: [],
        }));
      }
      const storedAccounts =
        hit.value.accounts && typeof hit.value.accounts === "object" ? hit.value.accounts : {};
      const storedKeys = Object.keys(storedAccounts);
      const targetAccounts = canonicalHandle ? [canonicalHandle] : X_ACCOUNTS;
      const accounts = targetAccounts.map((acct) => {
        let storedAcc = null;
        if (Object.hasOwn(storedAccounts, acct)) {
          storedAcc = storedAccounts[acct];
        } else {
          const lower = acct.toLowerCase();
          const matchKey = storedKeys.find((k) => k.toLowerCase() === lower);
          if (matchKey && Object.hasOwn(storedAccounts, matchKey)) {
            storedAcc = storedAccounts[matchKey];
          }
        }
        const username = acct;
        const name = typeof storedAcc?.name === "string" && storedAcc.name ? storedAcc.name : username;
        return {
          username,
          name,
          avatar: `/api/feeds?src=xavatar&handle=${username.toLowerCase()}`,
        };
      });
      const canonicalLower = canonicalHandle ? canonicalHandle.toLowerCase() : null;
      const items = hit.value.posts
        .filter((p) => {
          if (!p || typeof p.id !== "string" || !/^[0-9]+$/.test(p.id)) return false;
          if (!isHttpsUrl(p.url)) return false;
          if (canonicalLower && String(p.username || "").toLowerCase() !== canonicalLower) return false;
          return true;
        })
        .sort((a, b) => comparePostIdsDesc(a.id, b.id))
        .slice(0, n)
        .map((p) => ({
          id: p.id,
          username: p.username,
          created_at: p.created_at || "",
          text: p.text,
          entities: p.entities ?? null,
          url: p.url,
        }));
      res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=600");
      res.statusCode = 200;
      return res.end(JSON.stringify({
        source: "x",
        status: "live",
        polledAt: typeof hit.value.polledAt === "string" ? hit.value.polledAt : null,
        accounts,
        items,
      }));
    }

    if (src === "xavatar") {
      const hit = await storeRead(avatarStoreKey(resolveXHandle(handle)));
      if (
        hit.state === "live" &&
        typeof hit.value?.mime === "string" &&
        AVATAR_TYPES.includes(hit.value.mime) &&
        typeof hit.value?.b64 === "string" &&
        hit.value.b64.length > 0
      ) {
        const buf = Buffer.from(hit.value.b64, "base64");
        if (buf.byteLength > 0 && buf.byteLength <= AVATAR_MAX_BYTES) {
          res.setHeader("Content-Type", hit.value.mime);
          res.setHeader("Cache-Control", "s-maxage=86400, stale-while-revalidate=604800");
          res.statusCode = 200;
          return res.end(buf);
        }
      }
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Cache-Control", "s-maxage=60");
      res.statusCode = 404;
      return res.end(JSON.stringify({ error: "not found" }));
    }

    if (src === "codebase") {
      const hit = await storeRead(CODEBASE_KEY);
      if (
        hit.state !== "live" ||
        !hit.value ||
        typeof hit.value !== "object" ||
        !hit.value.releases ||
        typeof hit.value.releases !== "object" ||
        !Array.isArray(hit.value.releases.mainnet) ||
        !Array.isArray(hit.value.releases.stressnet) ||
        !Array.isArray(hit.value.merged)
      ) {
        res.setHeader("Cache-Control", "s-maxage=30");
        res.statusCode = 200;
        return res.end(JSON.stringify({
          source: "codebase",
          status: "unavailable",
          polledAt: null,
        }));
      }

      const sanitizeReleases = (arr, channel) =>
        arr
          .filter((r) => r && typeof r === "object" && typeof r.tag === "string" && r.tag && isHttpsUrl(r.url))
          .map((r) => ({
            tag: r.tag,
            name: typeof r.name === "string" && r.name ? r.name : r.tag,
            publishedAt: typeof r.publishedAt === "string" && r.publishedAt ? r.publishedAt : null,
            url: r.url,
            prerelease: Boolean(r.prerelease),
            channel,
          }));

      const mainnet = sanitizeReleases(hit.value.releases.mainnet, "mainnet");
      const stressnet = sanitizeReleases(hit.value.releases.stressnet, "stressnet");

      const rawMs = hit.value.milestone;
      const milestone =
        rawMs &&
        typeof rawMs === "object" &&
        Number.isInteger(rawMs.number) &&
        rawMs.number > 0 &&
        typeof rawMs.title === "string" &&
        rawMs.title.length > 0 &&
        Number.isInteger(rawMs.openItems) &&
        rawMs.openItems >= 0 &&
        Number.isInteger(rawMs.closedItems) &&
        rawMs.closedItems >= 0 &&
        isHttpsUrl(rawMs.url)
          ? {
              number: rawMs.number,
              title: rawMs.title,
              openItems: rawMs.openItems,
              closedItems: rawMs.closedItems,
              updatedAt: typeof rawMs.updatedAt === "string" && rawMs.updatedAt ? rawMs.updatedAt : null,
              dueOn: typeof rawMs.dueOn === "string" && rawMs.dueOn ? rawMs.dueOn : null,
              url: rawMs.url,
            }
          : null;

      const merged = hit.value.merged
        .filter(
          (p) =>
            p &&
            typeof p === "object" &&
            Number.isInteger(p.number) &&
            p.number > 0 &&
            typeof p.title === "string" &&
            p.title.length > 0 &&
            typeof p.mergedAt === "string" &&
            p.mergedAt.length > 0 &&
            isHttpsUrl(p.url)
        )
        .map((p) => ({
          number: p.number,
          title: p.title,
          mergedAt: p.mergedAt,
          url: p.url,
          author: typeof p.author === "string" ? p.author : "",
        }));

      res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=3600");
      res.statusCode = 200;
      return res.end(JSON.stringify({
        source: "codebase",
        status: "live",
        polledAt: typeof hit.value.polledAt === "string" ? hit.value.polledAt : null,
        releases: { mainnet, stressnet },
        milestone,
        merged,
      }));
    }

    if (src === "poolrecord") {
      /* Store-only. The query's `res` is `resolution` here; `res` is the response. */
      const hit = await storeRead(resolution === "10m" ? POOL_10M_KEY : POOL_1M_KEY);
      const env = hit.state === "live" ? poolEnvelope(hit.value, resolution) : null;
      if (env === null) {
        res.setHeader("Cache-Control", "s-maxage=30");
        res.statusCode = 200;
        return res.end(JSON.stringify(poolDegraded(resolution)));
      }
      res.setHeader(
        "Cache-Control",
        resolution === "10m"
          ? "s-maxage=300, stale-while-revalidate=1200"
          : "s-maxage=60, stale-while-revalidate=120"
      );
      res.statusCode = 200;
      return res.end(JSON.stringify(env));
    }

    if (src === "chainrecord") {
      const hit = await storeRead(CHAIN_KEY);
      const env = hit.state === "live" ? chainEnvelope(hit.value) : null;
      if (env === null) {
        res.setHeader("Cache-Control", "s-maxage=30");
        res.statusCode = 200;
        return res.end(JSON.stringify(chainDegraded()));
      }
      res.setHeader("Cache-Control", "s-maxage=600, stale-while-revalidate=3600");
      res.statusCode = 200;
      return res.end(JSON.stringify(env));
    }

    if (src === "blockrecord") {
      /* Store-only, two keys. The blocks blob decides live or degraded; the
         days blob is read only once it is live, and an unreadable one alone
         leaves `days.rows` empty — the block rows stay live. */
      const hit = await storeRead(BLOCKS_KEY);
      if (hit.state !== "live" || !validBlocks(hit.value)) {
        res.setHeader("Cache-Control", "s-maxage=30");
        res.statusCode = 200;
        return res.end(JSON.stringify(blockDegraded()));
      }
      const d = await storeRead(BLOCKDAYS_KEY);
      const env = blockEnvelope(hit.value, d.state === "live" ? d.value : null);
      if (env === null) {
        res.setHeader("Cache-Control", "s-maxage=30");
        res.statusCode = 200;
        return res.end(JSON.stringify(blockDegraded()));
      }
      /* An EMPTY days key is a clean "no day has finished yet"; an unreadable or
         wrong-shape one is a degraded part, and a degraded payload is never
         cached at the full TTL. */
      const daysUsable = d.state === "empty" || (d.state === "live" && validDays(d.value));
      res.setHeader(
        "Cache-Control",
        daysUsable ? "s-maxage=60, stale-while-revalidate=300" : "s-maxage=30",
      );
      res.statusCode = 200;
      return res.end(JSON.stringify(env));
    }

    if (src === "blockfees") {
      /* Store-only, one key, the read-only token. An empty, unreadable or
         wrong-shape blob is a degraded payload, never cached at the full TTL. */
      const hit = await storeRead(BLOCKFEES_KEY);
      const env = hit.state === "live" ? feeEnvelope(hit.value) : null;
      if (env === null) {
        res.setHeader("Cache-Control", "s-maxage=30");
        res.statusCode = 200;
        return res.end(JSON.stringify(feeDegraded()));
      }
      res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=300");
      res.statusCode = 200;
      return res.end(JSON.stringify(env));
    }

    if (src === "blockattr") {
      /* Store-only, two keys, the read-only token. An empty, unreadable or
         wrong-shape blob is a degraded payload, never cached at the full TTL.
         The registry is the module's own constant: no node and no GitHub call.
         `claims` comes last and is the only part its own blob can change. */
      const [hit, claimed] = await Promise.all([storeRead(BLOCKATTR_KEY), storeRead(BLOCKCLAIMS_KEY)]);
      const env = hit.state === "live" ? attrEnvelope(hit.value, ATTR_REGISTRY) : null;
      if (env === null) {
        res.setHeader("Cache-Control", "s-maxage=30");
        res.statusCode = 200;
        return res.end(JSON.stringify({ ...attrDegraded(ATTR_REGISTRY), claims: claimsDegraded() }));
      }
      const claims = claimed.state === "live" ? claimsEnvelope(claimed.value, env.rows) : null;
      /* An empty key is a job that has not run yet, not a failure. */
      const claimsFailed = claims === null && claimed.state !== "empty";
      res.setHeader("Cache-Control", claimsFailed ? "s-maxage=30" : "s-maxage=60, stale-while-revalidate=300");
      res.statusCode = 200;
      return res.end(JSON.stringify({ ...env, claims: claims ?? claimsDegraded() }));
    }

    if (src === "upgrade") {
      /* Store-only, one key, one read. The facts pass the check once more, by the clock of this
         request. When they do not, the whole answer is the unavailable one, and so is any part. */
      const hit = await storeRead(UPGRADE_KEY);
      const env = hit.state === "live" ? upgradeEnvelope(hit.value, Date.now()) : null;
      res.setHeader("Cache-Control", env === null ? "s-maxage=30" : "s-maxage=900, stale-while-revalidate=3600");
      res.statusCode = 200;
      return res.end(JSON.stringify(upgradePart(env ?? upgradeDegraded(), part)));
    }

    if (src === "commits") {
      // Single-object-plus-repo response backed by the KV release ledger,
      // falling back to a single GitHub call when KV is down and to a stated
      // unavailable absence when both fail. SELF_REPO is a fixed constant.
      const hit = await storeRead();
      if (hit.state === "live" && Array.isArray(hit.value?.commits)) {
        const items = mapLedgerCommits(hit.value.commits, n);
        if (items.length > 0) {
          res.setHeader("Cache-Control", "s-maxage=300");
          res.statusCode = 200;
          return res.end(JSON.stringify({
            source: "ledger",
            polledAt: typeof hit.value.polledAt === "string" ? hit.value.polledAt : null,
            fetchedAt: new Date().toISOString(),
            repo: SELF_REPO,
            items,
          }));
        }
      }
      try {
        const items = await getSelfCommitsFallback(n);
        if (items.length > 0) {
          res.setHeader("Cache-Control", "s-maxage=300");
          res.statusCode = 200;
          return res.end(JSON.stringify({
            source: "github-fallback",
            fetchedAt: new Date().toISOString(),
            repo: SELF_REPO,
            items,
          }));
        }
      } catch (_) {
        // Fall through to honest unavailable state below.
      }
      res.setHeader("Cache-Control", "s-maxage=30");
      res.statusCode = 200;
      return res.end(JSON.stringify({
        source: "commits",
        status: "unavailable",
        fetchedAt: new Date().toISOString(),
        repo: SELF_REPO,
        items: [],
      }));
    }

    if (src === "pulls") {
      // Same envelope as src=commits — repo-stamped, not the generic items
      // envelope — so the two release sources are interchangeable to the
      // client and swapping between them needs no client-side reshaping.
      const items = await getSelfPulls(n);
      res.setHeader("Cache-Control", `s-maxage=${DAY}, stale-while-revalidate=${DAY}`);
      res.statusCode = 200;
      return res.end(JSON.stringify({
        source: src,
        fetchedAt: new Date().toISOString(),
        repo: SELF_REPO,
        items,
      }));
    }

    let items;
    if (src === "getmonero") {
      items = await getMoneroBlog(n);
    } else {
      items = await getMrlIssues(n);
    }

    // Cache at the edge for 24h; serve stale for another 24h while
    // revalidating, so a slow upstream never blocks the page.
    res.setHeader("Cache-Control", `s-maxage=${DAY}, stale-while-revalidate=${DAY}`);
    res.statusCode = 200;
    return res.end(JSON.stringify({ source: src, fetchedAt: new Date().toISOString(), items }));
  } catch (_) {
    // Degraded 200 (X4 / H3): Vercel never caches 5xx/501 responses, so upstream
    // failures answer 200 with status: "unavailable" and s-maxage=30, keeping
    // the endpoint's existing envelope and leaking no exception detail.
    res.setHeader("Cache-Control", "s-maxage=30");
    res.statusCode = 200;
    if (src === "ghrepo") {
      return res.end(JSON.stringify({
        source: src,
        status: "unavailable",
        fetchedAt: new Date().toISOString(),
        repo,
      }));
    }
    if (src === "pulls" || src === "commits") {
      return res.end(JSON.stringify({
        source: src,
        status: "unavailable",
        fetchedAt: new Date().toISOString(),
        repo: SELF_REPO,
        items: [],
      }));
    }
    if (src === "codebase") {
      return res.end(JSON.stringify({
        source: "codebase",
        status: "unavailable",
        polledAt: null,
      }));
    }
    if (src === "poolrecord") {
      return res.end(JSON.stringify(poolDegraded(resolution)));
    }
    if (src === "chainrecord") {
      return res.end(JSON.stringify(chainDegraded()));
    }
    if (src === "blockrecord") {
      return res.end(JSON.stringify(blockDegraded()));
    }
    if (src === "blockfees") {
      return res.end(JSON.stringify(feeDegraded()));
    }
    if (src === "blockattr") {
      return res.end(JSON.stringify({ ...attrDegraded(ATTR_REGISTRY), claims: claimsDegraded() }));
    }
    if (src === "upgrade") {
      return res.end(JSON.stringify(upgradePart(upgradeDegraded(), part)));
    }
    return res.end(JSON.stringify({
      source: src,
      status: "unavailable",
      fetchedAt: new Date().toISOString(),
      items: [],
    }));
  }
}

module.exports._resetHeld = held.clear;
module.exports.isHttpsUrl = isHttpsUrl;
module.exports.VALID_SRCS = VALID_SRCS;
module.exports.FEEDS = FEEDS;

module.exports.parseAtom = parseAtom;
module.exports.decodeEntities = decodeEntities;
module.exports.parseRepoParam = parseRepoParam;
module.exports.mapRepo = mapRepo;
module.exports.mapIssues = mapIssues;
module.exports.latestIssueAt = latestIssueAt;
module.exports.GH_ALLOWED = GH_ALLOWED;
module.exports.canonicalRepo = canonicalRepo;
module.exports.SELF_REPO = SELF_REPO;
module.exports.parseCommitVersion = parseCommitVersion;
module.exports.mapCommits = mapCommits;
module.exports.mapLedgerCommits = mapLedgerCommits;
module.exports.mapPulls = mapPulls;
