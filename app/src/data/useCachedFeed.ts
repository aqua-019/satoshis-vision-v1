/**
 * data/useCachedFeed.ts — 24h localStorage-backed feed cache for the /future page.
 *
 * The /future page pulls a handful of public project-metadata feeds (GitHub
 * repo pulse, monero-project/meta "MRL" issue tracker, getmonero.org blog).
 * All of them go through the same-origin `/api/feeds` proxy — the site's CSP
 * is `connect-src 'self'`, so the browser must never fetch a third-party
 * origin directly (same rule `useMarketHistory`/`useTickers` follow for
 * CoinGecko via `/api/coingecko`).
 *
 * Each source is fetched at most once per FEED_TTL (24h) per visitor, and the
 * result is shared across every card on the page that asks for the same
 * source — see the module-level `inFlight` map below. This mirrors this
 * repo's "last-good, never synthesis" invariant (see README.md): a failed
 * fetch never clobbers a good cached value, and nothing here is ever
 * fabricated — a source with no cache and a failed fetch reports `data: null`,
 * not a placeholder.
 *
 * Privacy note: what's cached here is public project metadata only — repo
 * star counts, issue titles, blog post titles/dates. No txids, no addresses,
 * no wallet state. Keep it that way if this cache is ever extended.
 *
 * The reusable primitives (`readCache`/`writeCache`/`safeStore`) live in
 * `useMarketHistory.ts` and are shared here at a different TTL rather than
 * forked — see that file's `readCache(store, key, now, maxAge)` signature.
 */

import * as React from "react";
import { getJSON } from "./http";
import { readCache, writeCache, safeStore, type CachedSeries } from "./useMarketHistory";
import type { ReleaseNote } from "./releases";

export const FEED_TTL = 864e5; // 24 hours
export const FEED_PREFIX = "xmri.feed.";
export const FEED_PROXY = "/api/feeds";

export type FeedState = "load" | "cached" | "live" | "fail";
export interface FeedResult<T> { data: T | null; at: number | null; state: FeedState }

/** Namespaced localStorage key for a feed id. */
export function feedCacheKey(id: string): string {
  return `${FEED_PREFIX}${id}`;
}

/* ── pure cache read/write, exported so verify-feedcache.mjs can exercise
   them directly without rendering anything (no React/DOM required). Thin
   wrappers over useMarketHistory's readCache/writeCache at FEED_TTL. ──── */

/** Read a feed's cached entry; null if absent, corrupt, or older than FEED_TTL. */
export function readFeedCache<T>(id: string, now = Date.now()): CachedSeries<T> | null {
  return readCache<T>(safeStore(), feedCacheKey(id), now, FEED_TTL);
}

/** Write a feed's cached entry; swallows quota/private-mode errors. */
export function writeFeedCache<T>(id: string, data: T, now = Date.now()): void {
  writeCache(safeStore(), feedCacheKey(id), data, now);
}

/* ── in-flight request de-dup (module scope; survives StrictMode's
   double-invoked effects and lets two cards asking for the same id share
   one network request instead of firing two). Keyed by cache id, not by
   fetcher identity — callers for the same id are expected to fetch the
   same thing.
   This is LOAD-BEARING: everything that changes the payload must be baked
   into `id` (see useRepoPulse/useMrlIssues/useMoneroBlog below, where a
   varying `repo`/`n` is folded into the cache id itself). A caller that
   varies its `fetcher` without varying its `id` would silently receive
   another caller's in-flight (or cached) data. ─────────────────────── */

const inFlight = new Map<string, Promise<unknown>>();

function fetchOnce<T>(id: string, fetcher: () => Promise<T | null>): Promise<T | null> {
  const existing = inFlight.get(id);
  if (existing) return existing as Promise<T | null>;
  const p = fetcher().finally(() => {
    inFlight.delete(id);
  });
  inFlight.set(id, p);
  return p;
}

/**
 * One fetch per source per 24h, shared by every card that asks for it.
 *
 * - `id === null` means "don't fetch" — returns the empty/loading shape and
 *   runs no network effect.
 * - The initial cache read happens once in a lazy `useState` initialiser (no
 *   stale-closure seed), and is re-read whenever `id` changes.
 * - A fresh cache hit (age < FEED_TTL) never triggers a fetch.
 * - A fetch failure never clobbers good cached data: `state` becomes "fail"
 *   but `data` stays whatever was last cached (only `null` when there is
 *   genuinely nothing cached).
 */
export function useCachedFeed<T>(
  id: string | null,
  fetcher: () => Promise<T | null>,
  deps: React.DependencyList = [],
): FeedResult<T> {
  // D1911 — match SSR's empty/loading state on first client render; localStorage
  // is read right after hydration inside the effect below via startTransition.
  const [result, setResult] = React.useState<FeedResult<T>>({ data: null, at: null, state: "load" });

  React.useEffect(() => {
    if (id === null) {
      React.startTransition(() =>
        setResult((prev) => (prev.data === null && prev.at === null && prev.state === "load" ? prev : { data: null, at: null, state: "load" })),
      );
      return;
    }

    let alive = true;

    // Read localStorage cache after hydration (or when id changes) — a fresh hit needs no fetch.
    const hit = readFeedCache<T>(id);
    if (hit) {
      React.startTransition(() => setResult({ data: hit.data, at: hit.at, state: "cached" }));
      return;
    }

    React.startTransition(() =>
      setResult((prev) => (prev.state === "load" ? prev : { data: null, at: null, state: "load" })),
    );

    // "fail" fallback: keep whatever is genuinely cached, else null. Bound to
    // the `then`'s *onRejected* argument (below) rather than a chained
    // `.catch()`, so it only ever reacts to fetchOnce/fetcher failing (or a
    // legitimately-empty upstream result) — never to a bug thrown by
    // writeFeedCache/setResult on the success path, which would otherwise be
    // swallowed and mislabeled as a feed failure by a trailing `.catch()`.
    const fail = () => {
      if (!alive) return;
      const fallback = readFeedCache<T>(id);
      React.startTransition(() =>
        setResult(fallback ? { data: fallback.data, at: fallback.at, state: "fail" } : { data: null, at: null, state: "fail" }),
      );
    };

    fetchOnce(id, fetcher).then((data) => {
      if (!alive) return;
      if (data == null) {
        // getJSON never throws — an upstream miss/parse-empty resolves with
        // null. Per the "no synthesis" rule that's a failure, not a fact.
        fail();
        return;
      }
      const now = Date.now();
      writeFeedCache(id, data, now);
      React.startTransition(() => setResult({ data, at: now, state: "live" }));
    }, fail);

    return () => { alive = false; };
    // `id` drives the cache read + fetch; caller-supplied `deps` (e.g. a
    // page-size `n`) are folded in so their changes re-trigger the effect too.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, ...deps]);

  return result;
}

/* ── /api/feeds consumers ───────────────────────────────────────────── */

interface GhRepoResponse { status?: string; stars?: number; pushed?: string; issues?: number; issueAt?: string | null }
interface FeedItemsResponse<I> { status?: string; items?: I[] }

/** Pure normalizers rejecting degraded-200 (`status: "unavailable"`) envelopes so
 *  useCachedFeed routes them to `fail()` without clobbering 24h last-good cache. */
export function parseRepoPulseResponse(raw: unknown): RepoPulse | null {
  const r = raw as GhRepoResponse | null;
  if (!r || typeof r !== "object" || r.status === "unavailable") return null;
  return typeof r.stars === "number" && typeof r.pushed === "string" && typeof r.issues === "number"
    // `issueAt` is deliberately NOT part of the guard above. It is
    // normalized, not required: a visitor holding a cache entry written
    // before this field existed still has good stars/pushed/issues, and
    // failing the whole guard would throw that away for up to 24h to
    // punish a missing optional. Absent/malformed → null → renders "—".
    ? { stars: r.stars, pushed: r.pushed, issues: r.issues, issueAt: typeof r.issueAt === "string" ? r.issueAt : null }
    : null;
}

export function parseFeedItemsResponse<I>(raw: unknown): I[] | null {
  const r = raw as FeedItemsResponse<I> | null;
  if (!r || typeof r !== "object" || r.status === "unavailable" || !Array.isArray(r.items)) return null;
  return r.items;
}

/**
 * `pushed` and `issueAt` are two independent signals and must stay that way.
 * A repo nobody pushes to can still have live discussion in its issues —
 * monero-project/research-lab is exactly that case, and collapsing the two
 * made the Future tab imply Monero research had stopped.
 * `issues` is GitHub's `open_issues_count`, which INCLUDES open pull
 * requests; every surface that renders it says so.
 */
export interface RepoPulse { stars: number; pushed: string; issues: number; issueAt: string | null }

/**
 * v6.1.4: returns `{ pulse, at, state }`, matching its three siblings below.
 *
 * It used to destructure `{ data }` alone and return `RepoPulse | null`, which
 * threw away the state machine `useCachedFeed` had already computed. A caller
 * could not tell "still loading" from "the proxy is dead" — both were `null` —
 * so every pulse surface rendered "fetching via /api/feeds …" forever against a
 * dead proxy. A spinner that will never resolve is a lie told patiently, and it
 * was the only one of the four wrappers that told it.
 */
export function useRepoPulse(repo: string): { pulse: RepoPulse | null; at: number | null; state: FeedState } {
  // `repo` fully determines the payload, so it's folded into the id itself
  // — the effect's `deps` array would be redundant (see fetchOnce above).
  //
  // v6.1.1: `.v2.` because the payload SHAPE changed (issueAt), and that is
  // the same rule the fetchOnce note above states — anything that changes the
  // payload is baked into the id. It matters here because useCachedFeed
  // returns a cache hit WITHOUT re-validating its shape: a returning visitor
  // holding a pre-v6.1.1 entry would otherwise read "last issue activity —"
  // on an actively-discussed repo for up to 24h, which is the exact
  // misreading this change exists to fix. Cost is one refetch per repo, once;
  // the old `gh.<repo>` keys are left to expire rather than swept, because a
  // sweeper is more code and more failure modes than ~1 KB justifies.
  const id = repo ? `gh.v2.${repo}` : null;
  const { data, at, state } = useCachedFeed<RepoPulse>(id, () =>
    getJSON<GhRepoResponse>(`${FEED_PROXY}?src=ghrepo&repo=${encodeURIComponent(repo)}`).then(parseRepoPulseResponse),
  );
  return { pulse: data, at, state };
}

/** The same-origin URL a repo pulse is fetched from. Exported so a failing
 *  surface can NAME the endpoint rather than saying "something went wrong" —
 *  the rule verify-future.mjs already enforces for the announcements column. */
export const repoPulseEndpoint = (repo: string): string =>
  `${FEED_PROXY}?src=ghrepo&repo=${encodeURIComponent(repo)}`;

export interface MrlIssue { n: number; t: string; u: string; url: string; c: number }

export function useMrlIssues(n = 6): { issues: MrlIssue[] | null; at: number | null; state: FeedState } {
  // `n` changes the payload's length, so — same rule as useRepoPulse — it's
  // folded into the id. A fixed "mrl.issues" id would let a caller that
  // switches `n` hit a cache entry sized for a different `n` and silently
  // render the wrong item count for up to 24h.
  const { data, at, state } = useCachedFeed<MrlIssue[]>(`mrl.issues.${n}`, () =>
    getJSON<FeedItemsResponse<MrlIssue>>(`${FEED_PROXY}?src=mrl&n=${n}`).then(parseFeedItemsResponse<MrlIssue>),
  );
  return { issues: data, at, state };
}

export interface BlogPost { title: string; url: string; date: string }

export function useMoneroBlog(n = 5): { posts: BlogPost[] | null; at: number | null; state: FeedState } {
  // Same reasoning as useMrlIssues: `n` is folded into the id.
  const { data, at, state } = useCachedFeed<BlogPost[]>(`getmonero.blog.${n}`, () =>
    getJSON<FeedItemsResponse<BlogPost>>(`${FEED_PROXY}?src=getmonero&n=${n}`).then(parseFeedItemsResponse<BlogPost>),
  );
  return { posts: data, at, state };
}

/* ── the release ledger (/api/releases) ─────────────────────────────── */

/** One merged pull request: the release spine's entry, with its body as the
 *  head-to-toe summary. `bodyTruncated` is a fact reported by the server, not
 *  a formatting choice made here — see api/_releases-core.js `normalizeBody`. */
export interface LedgerPull {
  v: string; note: string; date: string; url: string;
  body: string; bodyTruncated: boolean;
}

/** One commit: the work log beneath the spine. */
export interface LedgerCommit {
  sha: string; short: string; note: string; date: string; url: string;
}

/** What the store had, and how it was doing. `store` is four-valued for the
 *  same reason the server keeps it four-valued: "the cron has not run",
 *  "there are no credentials" and "the store answered badly" are three
 *  different operator actions. */
export interface Ledger {
  rev: number;
  source: string;
  repo: string;
  fetchedAt: string;
  polledAt: string | null;
  store: "live" | "empty" | "unconfigured" | "error";
  bodyCap: number;
  pulls: LedgerPull[];
  commits: LedgerCommit[];
  note?: string;
}

/**
 * FIVE states, and the fifth is the point of this whole hook.
 *
 * `mismatch` means the endpoint answered with a `source` that is not the one
 * we asked for — i.e. something other than the code in this repo served the
 * request. That happened in production on `/api/feeds` for roughly two weeks:
 * every `src` came back as `getmonero`, and the page rendered a silent empty
 * list, because "the feed returned nothing I could use" and "the deployment is
 * not running this code" were the same event to the client. They are not the
 * same event to an operator, so they are no longer the same state here.
 */
export type LedgerState = "load" | "cached" | "live" | "fail" | "mismatch";

export const LEDGER_ENDPOINT = "/api/releases?src=ledger";
const LEDGER_CACHE_ID = "ledger.v1";

/** True when the envelope is one THIS code asked for. Both halves matter:
 *  a missing `rev` means the responder predates the echo (or is not this
 *  function at all), and a wrong `source` means it answered someone else's
 *  question. */
export function isOurLedger(r: unknown): r is Ledger {
  const o = r as Partial<Ledger> | null;
  return !!o && typeof o === "object"
    && typeof o.rev === "number"
    && o.source === "ledger"
    && Array.isArray(o.pulls)
    && Array.isArray(o.commits);
}

/**
 * The ledger, with last-good fallback.
 *
 * DELIBERATELY NOT BUILT ON `useCachedFeed`, and the reason is the `mismatch`
 * state. That hook caches whatever its fetcher returns non-null and collapses
 * everything else to "fail" — so a cross-served envelope would either be
 * PERSISTED for 24h (if returned) or become indistinguishable from a network
 * failure (if nulled). Neither is acceptable for the one signal this pipe
 * exists to surface. The storage primitives are reused rather than reimplemented.
 *
 * NO TTL GATE ON THE FETCH. `useCachedFeed`'s 24h TTL is right for a blog feed
 * and wrong here: the server re-polls every ~10 minutes, so a day-old client
 * cache would hide fresh data the store already has. Instead the cached copy is
 * shown IMMEDIATELY at any age (so the section is never blank on a repeat
 * visit) and a fetch always runs behind it. That costs nothing upstream —
 * `/api/releases` reads a store and is edge-cached, and makes no GitHub call at
 * all — which is precisely what the store-backed design bought.
 */
export function useReleaseLedger(): { ledger: Ledger | null; at: number | null; state: LedgerState } {
  // D1911 — match SSR on first client render; hydrate cached ledger in the effect below.
  const [result, setResult] = React.useState<{ ledger: Ledger | null; at: number | null; state: LedgerState }>({
    ledger: null,
    at: null,
    state: "load",
  });

  React.useEffect(() => {
    let alive = true;

    // Any age — this is last-good, not a freshness decision.
    const cached = readCache<Ledger>(safeStore(), feedCacheKey(LEDGER_CACHE_ID), Date.now(), Infinity);
    if (cached) {
      React.startTransition(() => setResult({ ledger: cached.data, at: cached.at, state: "cached" }));
    }

    const keepLastGood = (state: LedgerState) => {
      if (!alive) return;
      const fallback = readCache<Ledger>(safeStore(), feedCacheKey(LEDGER_CACHE_ID), Date.now(), Infinity);
      React.startTransition(() =>
        setResult(fallback ? { ledger: fallback.data, at: fallback.at, state } : { ledger: null, at: null, state }),
      );
    };

    getJSON<unknown>(LEDGER_ENDPOINT).then((raw) => {
      if (!alive) return;
      if (raw == null) { keepLastGood("fail"); return; }
      if (!isOurLedger(raw)) {
        /* Not cached, on purpose: persisting a cross-served envelope would
           carry a deployment fault forward into a visitor's next session. */
        keepLastGood("mismatch");
        return;
      }
      const now = Date.now();
      writeFeedCache(LEDGER_CACHE_ID, raw, now);
      React.startTransition(() => setResult({ ledger: raw, at: now, state: "live" }));
    }, () => keepLastGood("fail"));

    return () => { alive = false; };
  }, []);

  return result;
}

export function useReleaseNotes(n = 12): { releases: ReleaseNote[] | null; at: number | null; state: FeedState } {
  // `n` changes the payload's length, so — same rule as useMrlIssues/
  // useMoneroBlog — it's folded into the id. A fixed "pulls.releases" id
  // would let a caller that switches `n` hit a cache entry sized for a
  // different `n` and silently render the wrong item count for up to 24h.
  //
  // p3·17: src=commits -> src=pulls, and the cache id moves WITH it. The id
  // is part of the schema, not decoration: a returning visitor holds up to 24h
  // of `commits.releases.12` entries whose payload is `[]` — the dead feed's
  // last word — and reusing that id would serve the empty commits answer in
  // place of the live pulls one for a day. A new id orphans the stale entry
  // instead (`useCachedFeed`'s TTL sweeps it), which is the same reasoning
  // p3·12 applied when it pruned the three dead `mh:v1:` kinds rather than
  // bumping the whole schema.
  const { data, at, state } = useCachedFeed<ReleaseNote[]>(`pulls.releases.${n}`, () =>
    getJSON<FeedItemsResponse<ReleaseNote>>(`${FEED_PROXY}?src=pulls&n=${n}`).then(parseFeedItemsResponse<ReleaseNote>),
  );
  return { releases: data, at, state };
}

/* ── display helpers ────────────────────────────────────────────────── */

/**
 * "12m ago" / "5h ago" / "9d ago"; "—" for null/invalid.
 * `now` is an internal testability hook (defaults to the real clock) — the
 * public 1-arg contract is unaffected.
 */
export function agoStr(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return "—";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "—";
  const diffMs = Math.max(0, now - t);
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(diffMs / 3_600_000);
  if (hours < 48) return `${hours}h ago`;
  const days = Math.floor(diffMs / 86_400_000);
  return `${days}d ago`;
}

/**
 * True when `iso` is older than `days` (default 90). Null/invalid → false.
 * `now` is an internal testability hook (defaults to the real clock) — the
 * public 1/2-arg contract is unaffected.
 */
export function isStale(iso: string | null | undefined, days = 90, now = Date.now()): boolean {
  if (!iso) return false;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return false;
  return now - t > days * 86_400_000;
}
