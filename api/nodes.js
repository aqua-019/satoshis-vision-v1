/* ═══════════════════════════════════════════════════════════════
   api/nodes.js — Monero node health aggregator, reading from
   monero.fail/health.json
   ═══════════════════════════════════════════════════════════════

   This file is DISTINCT from api/_nodes.js, which is the node-cascade
   list that xmr.js uses for RPC routing. That file imports a hardcoded
   reference list and env vars; this file fetches a live census of
   third-party nodes' aggregate health and derives statistics from it.
   They share no code and must not.

   CommonJS module (matching api/status.js, api/feeds.js pattern).
   At most one fetch per invocation, from https://monero.fail/health.json
   with 8s timeout. Returns aggregated data without republishing any
   hostnames.

   Its address is /api/nodes and nothing else. Any other way to write it is
   400 `unknown address`, never cached, and monero.fail is not asked
   (api/_query.js).

   WHEN IT ASKS: a warm instance gives its last answer again while that is
   fresh, and asks monero.fail once it is not. `stale` says that monero.fail
   did not answer, or without a single node, and that this is the last count it
   gave, less than 30 minutes ago.

   WHOM IT COUNTS: the nodes of Monero's own network. monero.fail lists nodes
   of the test networks among them, see ownNetwork.

   WHY NO CONFIG CACHING: a vercel.json `functions` entry or `headers`
   cache rule would apply a blanket Cache-Control that overrides the
   handler's setHeader calls. Caching at the source (module scope) and
   deciding cache headers AFTER quality is known is the correct pattern
   (see withCache in api/markets.js, the warm-lambda grace precedent).
   ═══════════════════════════════════════════════════════════════ */

const { boundedJson, MAX_UPSTREAM_BYTES } = require('./_bounded.js');
const { hasUnknownKey, UNKNOWN_ADDRESS, typedAddress } = require('./_query.js');
const ALLOWED_KEYS = new Set();

const GRACE_MS = 30 * 60 * 1000; // 30 minutes
const OWN_NETWORK_BLOCKS = 100_000; // some 140 days of blocks

/* ── module-scope cache ──────────────────────────────────────────
   Survives a warm lambda instance. Last-good payload + timestamp. */
let lastPayload = null;
let lastPayloadAt = null;
let lastPayloadQuality = null;

/* ─────────────────────────────────────────────────────────────────
   HELPERS — bound to module.exports, callable from tests
   ───────────────────────────────────────────────────────────────── */

/**
 * Parse the monero.fail health.json structure.
 * Reads .monero.clear / .onion / .i2p sections.
 * Missing clear or onion, or a null section → [] + partial:true
 * Present but empty {}, or no i2p at all → [] without partial penalty:
 * monero.fail leaves out a section that has no node in it
 * Returns { clear, onion, i2p, excluded, partial }
 */
function parseHealth(json) {
  if (!json || typeof json !== 'object') {
    return { clear: [], onion: [], i2p: [], excluded: 0, partial: true };
  }

  const monero = json.monero;
  if (!monero || typeof monero !== 'object') {
    return { clear: [], onion: [], i2p: [], excluded: 0, partial: true };
  }

  let partial = false;
  /* Accumulated across ALL sections, not per-section. A per-section counter
     that never reaches the return value is a field no input can change — and
     an assertion on a constant passes forever, which is worse than no
     assertion at all. This is the one number that says "an entry arrived that
     we could not materialise", so it has exactly one definition and this is
     it; the envelope reports it verbatim rather than re-deriving it. */
  let excluded = 0;
  const sections = {};
  const KNOWN_SECTIONS = new Set(['clear', 'onion', 'i2p']);
  const IGNORED_SECTIONS = new Set(['web_compatible']); // view over clear, not a transport

  for (const key of Object.keys(monero)) {
    if (IGNORED_SECTIONS.has(key)) continue;
    if (!KNOWN_SECTIONS.has(key)) {
      partial = true; // unknown section forces partial
      continue;
    }

    const sectionData = monero[key];
    const nodes = [];

    // Missing/null section
    if (!sectionData || typeof sectionData !== 'object') {
      partial = true;
      sections[key] = nodes;
      continue;
    }

    // Empty section — no partial penalty
    const entries = Object.entries(sectionData);
    if (entries.length === 0) {
      sections[key] = nodes;
      continue;
    }

    // Parse each node. `excluded` is the function-scoped accumulator declared
    // above — deliberately NOT redeclared here.
    for (const [host, entry] of entries) {
      if (!entry || typeof entry !== 'object') {
        excluded++;
        continue;
      }

      const available = entry.available === true;
      const checks = Array.isArray(entry.checks) ? entry.checks : [];
      const lastHeight = entry.last_height;
      const checkedAt = typeof entry.datetime_checked === 'string' ? entry.datetime_checked : null;

      // Validate: must have at least available field
      if (entry.hasOwnProperty('available')) {
        nodes.push({
          transport: key,
          available,
          checks,
          lastHeight: Number.isInteger(lastHeight) ? lastHeight : null,
          checkedAt,
        });
      } else {
        excluded++;
      }
    }

    sections[key] = nodes;
  }

  // Ensure all three sections exist (empty if missing)
  const clear = sections.clear || [];
  const onion = sections.onion || [];
  const i2p = sections.i2p || [];

  // Check for missing/null sections. An i2p that is null is marked in the loop
  // above, and one that is missing is empty.
  if (!monero.hasOwnProperty('clear') || monero.clear === null || monero.clear === undefined) {
    partial = true;
  }
  if (!monero.hasOwnProperty('onion') || monero.onion === null || monero.onion === undefined) {
    partial = true;
  }

  return {
    clear,
    onion,
    i2p,
    excluded,
    partial,
  };
}

/**
 * The nodes of Monero's own network. monero.fail lists nodes of the test
 * networks under `monero` too, and does not say which. Their chains have other
 * heights, so a node is left out when its last height is more than
 * OWN_NETWORK_BLOCKS from the middle one of all reachable heights, up or down.
 * The middle one and not the most frequent: a small network whose nodes were all
 * looked at in the same minute could win that. Of two in the middle it is the
 * higher one, so it is always the height of a node.
 * A node without a height stays, and without a reachable height all of them do.
 */
function ownNetwork(nodes) {
  const hasHeight = (n) => Number.isInteger(n.lastHeight) && n.lastHeight > 0;
  const heights = nodes.filter((n) => n.available === true && hasHeight(n)).map((n) => n.lastHeight).sort((a, b) => a - b);
  if (heights.length === 0) return nodes;
  const middle = heights[Math.floor(heights.length / 2)];
  return nodes.filter((n) => !hasHeight(n) || Math.abs(n.lastHeight - middle) <= OWN_NETWORK_BLOCKS);
}

/**
 * Split nodes by transport, return counts.
 * { clear, tor, i2p, total }
 */
function transportSplit(nodes) {
  const split = { clear: 0, tor: 0, i2p: 0, total: 0 };
  for (const n of nodes) {
    split.total++;
    if (n.transport === 'clear') split.clear++;
    else if (n.transport === 'onion') split.tor++;
    else if (n.transport === 'i2p') split.i2p++;
  }
  return split;
}

/**
 * Partition nodes by availability ratio into N buckets over [0,1].
 * Nodes with ratio === 1.0 land in the LAST bucket.
 * Returns [] if nodes cannot be binned honestly (empty array input).
 */
function availabilityBuckets(nodes, bins) {
  if (!Array.isArray(nodes) || nodes.length === 0) return [];
  if (!Number.isInteger(bins) || bins < 1) return [];

  const buckets = [];
  for (let i = 0; i < bins; i++) {
    buckets.push({ from: i / bins, to: (i + 1) / bins, count: 0 });
  }

  for (const node of nodes) {
    // Ratio = passed / this node's own checks.length
    const passed = node.checks ? node.checks.filter((c) => c === true).length : 0;
    const total = node.checks ? node.checks.length : 0;

    if (total === 0) continue; // skip nodes with no check history

    const ratio = total > 0 ? passed / total : 0;

    // ratio === 1.0 goes to the LAST bucket
    if (ratio === 1.0) {
      buckets[bins - 1].count++;
    } else {
      // Find the bucket for this ratio
      const bucketIdx = Math.floor(ratio * bins);
      const clamped = Math.min(bucketIdx, bins - 1);
      buckets[clamped].count++;
    }
  }

  return buckets;
}

/**
 * Analyze height distribution, detect lagging nodes.
 * Sample = available === true AND Number.isInteger(lastHeight) AND lastHeight > 0
 * Lagging = clusters with lag > 2 (where lag = mode - clusterHeight)
 * unknownHeight = available nodes with invalid/missing/unusable height
 * Returns { mode, clusters, lagging, unknownHeight }
 */
function heightClusters(nodes) {
  if (!Array.isArray(nodes)) {
    return { mode: null, clusters: [], lagging: { count: 0, clusters: [] }, unknownHeight: 0 };
  }

  // Build sample: available nodes with valid height
  const sample = nodes.filter(
    (n) => n.available === true && Number.isInteger(n.lastHeight) && n.lastHeight > 0
  );

  // unknownHeight = available nodes with invalid/missing/non-positive height
  // (NOT including unavailable nodes, whose heights are known but untrusted)
  const availableNodes = nodes.filter((n) => n.available === true);
  const unknownHeight = availableNodes.filter(
    (n) => !Number.isInteger(n.lastHeight) || n.lastHeight <= 0
  ).length;

  if (sample.length === 0) {
    return { mode: null, clusters: [], lagging: { count: 0, clusters: [] }, unknownHeight };
  }

  // Count occurrences of each height
  const heightCounts = {};
  for (const n of sample) {
    const h = n.lastHeight;
    heightCounts[h] = (heightCounts[h] || 0) + 1;
  }

  // Find mode (highest height on tie)
  let mode = null;
  let modeCount = 0;
  for (const [heightStr, count] of Object.entries(heightCounts)) {
    const h = Number(heightStr);
    if (count > modeCount || (count === modeCount && h > mode)) {
      mode = h;
      modeCount = count;
    }
  }

  // Build clusters
  const clusters = [];
  for (const [heightStr, count] of Object.entries(heightCounts)) {
    const h = Number(heightStr);
    clusters.push({
      height: h,
      count,
      lag: mode !== null ? mode - h : 0,
    });
  }

  // Sort by height descending for consistency
  clusters.sort((a, b) => b.height - a.height);

  // Extract lagging clusters (lag > 2)
  const laggingClusters = clusters.filter((c) => c.lag > 2);
  const laggingCount = laggingClusters.reduce((sum, c) => sum + c.count, 0);

  return {
    mode,
    clusters,
    lagging: { count: laggingCount, clusters: laggingClusters },
    unknownHeight,
  };
}

/**
 * The newest checkedAt by time, in monero.fail's own words, or null when none
 * of them is a date. It writes `Sun, 27 Dec 2026 23:50:00 GMT`, and as text
 * that comes after `Mon, 28 Dec 2026 00:10:00 GMT`.
 * A text is a date when a date prints as exactly that, in this form or as
 * `2026-12-28T00:10:00Z`. Date.parse alone is no test: it finds a year in
 * `http://a.b:18089`.
 */
function newestCheck(nodes) {
  let newest = null;
  let newestTime = -Infinity;
  for (const { checkedAt } of nodes) {
    const time = Date.parse(checkedAt);
    if (!(time > newestTime)) continue; // not newer, or NaN
    const date = new Date(time);
    const iso = date.toISOString();
    if (![date.toUTCString(), iso, iso.replace('.000Z', 'Z')].includes(checkedAt)) continue;
    newest = checkedAt;
    newestTime = time;
  }
  return newest;
}

/**
 * Determine payload quality from structure and content.
 * 'degraded' when: partial, reachable === 0, or body fails shape guard
 */
function payloadQuality(body) {
  if (!body || typeof body !== 'object') return 'degraded';
  if (body.partial === true) return 'degraded';
  if (body.status === 'unavailable') return 'degraded'; // no quality for unavailable
  if (body.counts && body.counts.reachable === 0) return 'degraded';
  return 'full';
}

/**
 * Cache headers based on quality.
 * full: 300s s-maxage, 900s swr
 * degraded: 45s s-maxage, 45s swr
 */
function cacheHeadersFor(quality) {
  if (quality === 'full') {
    return { sMaxAge: 300, swr: 900 };
  }
  return { sMaxAge: 45, swr: 45 };
}

/**
 * Test-only reset cache.
 */
function _resetCache() {
  lastPayload = null;
  lastPayloadAt = null;
  lastPayloadQuality = null;
}

/* ─────────────────────────────────────────────────────────────────
   MAIN HANDLER
   ───────────────────────────────────────────────────────────────── */

module.exports = async function handler(req, res) {
  // Cache-Control set IN-HANDLER (same-origin only — no CORS headers)

  const refuse = (error) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(400).json({ error });
  };
  if (!typedAddress(req, '/api/nodes')) { refuse(UNKNOWN_ADDRESS); return; }

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'GET') {
    res.status(405).json({ error: 'GET only' });
    return;
  }

  if (hasUnknownKey(req, ALLOWED_KEYS)) { refuse('unknown parameter'); return; }

  const now = Date.now();

  // A warm instance's last answer, while it is fresh. Once it is not, monero.fail
  // is asked below, and the last answer is only for when that fails.
  if (lastPayload !== null && lastPayloadAt !== null) {
    const { sMaxAge, swr } = cacheHeadersFor(lastPayloadQuality);

    if (now - lastPayloadAt < sMaxAge * 1000) {
      res.setHeader('Cache-Control', `public, s-maxage=${sMaxAge}, stale-while-revalidate=${swr}`);
      res.setHeader('X-Cache', 'hit');
      res.setHeader('X-Nodes-Quality', lastPayloadQuality);
      return res.status(200).json(lastPayload);
    }
  }

  // Fetch from upstream
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  let upstreamStatus = null;
  let upstreamReason = null;
  let json = null;

  try {
    const response = await fetch('https://monero.fail/health.json', {
      signal: controller.signal,
    });

    upstreamStatus = response.status;

    if (!response.ok) {
      upstreamReason = 'upstream-status';
    } else {
      try {
        json = await boundedJson(response, { maxBytes: MAX_UPSTREAM_BYTES, signal: controller.signal });
      } catch (e) {
        upstreamReason = e && e.name === 'AbortError' ? 'upstream-timeout' : 'upstream-malformed';
      }
    }
  } catch (err) {
    /* FOUR reasons, FOUR producible states — and that is the whole point.
       This block previously read `if (err.name === 'AbortError') { timeout }
       else { timeout }`, with a comment saying "treat all errors as timeout".
       Both arms were identical, so no input could distinguish them: a DNS
       failure, a refused connection and a TLS error all reported that
       monero.fail TIMED OUT when it was never reached. That is a fabricated
       cause on a live surface, in the one field whose only job is to say why —
       and any gate asserting the timeout path would have been green on every
       throwing input while testing nothing.

       Scope, stated honestly: this try covers `fetch` and reading
       `.status`/`.ok` only. A throw inside parseHealth or the aggregation is
       OUTSIDE it, becomes a platform 500, and correctly reaches the panel as
       "/api/nodes did not answer" — which is a different and also true claim. */
    upstreamReason = err && err.name === 'AbortError'
      ? 'upstream-timeout'      // the 8s AbortController fired
      : 'upstream-unreachable'; // DNS, refused, TLS, socket — never reached
  } finally {
    clearTimeout(timeoutId);
  }

  // A list without a single node is no answer, and is treated like one that
  // cannot be read: a 0 must not take the place of the last count.
  const parsed = parseHealth(json);
  const listed = [...parsed.clear, ...parsed.onion, ...parsed.i2p];
  if (upstreamReason === null && listed.length === 0) upstreamReason = 'upstream-malformed';

  // Handle upstream failure with grace fallback
  if (upstreamReason !== null) {
    if (lastPayload !== null && now - lastPayloadAt < GRACE_MS) {
      // Serve stale last-good
      const staleBody = {
        ...lastPayload,
        status: 'stale',
        quality: 'degraded',
      };
      res.setHeader('Cache-Control', `public, s-maxage=45, stale-while-revalidate=45`);
      res.setHeader('X-Cache', 'hit (stale)');
      res.setHeader('X-Nodes-Quality', 'degraded');
      return res.status(200).json(staleBody);
    }

    /* No cache: unavailable, with NO numeric fields at all — a zero-count
       success is indistinguishable from a real network with no reachable
       nodes, which is exactly the fabrication this endpoint exists to avoid.
       `upstreamReason` is non-null inside this branch by construction (it is
       the branch condition), so it is used directly; an earlier
       `upstreamReason || 'upstream-timeout'` here had an unreachable right
       arm that read as a safety net while being decoration. */
    const body = {
      v: 1,
      at: new Date().toISOString(),
      source: 'monero.fail',
      status: 'unavailable',
      reason: upstreamReason,
      /* The status code, when there was one. F2: this was captured and
         discarded, so the envelope could not say WHICH status the upstream
         returned. A bare code — no URL echo, no body, nothing that could
         carry an upstream error string onto our surface. */
      upstreamStatus,
    };

    /* 45/45, NOT no-store — matching the sibling degraded exit above and
       cacheHeadersFor. `no-store` here would remove the CDN collapse
       precisely during an outage, turning every visitor request into a fresh
       upstream fetch: an origin stampede against a third party that is
       already struggling. The 45 seconds exist to retry SOON while still
       collapsing concurrent visitors; opting out of the second half is not a
       faster retry, it is an amplifier. */
    const { sMaxAge: dm, swr: dw } = cacheHeadersFor('degraded');
    res.setHeader('Cache-Control', `public, s-maxage=${dm}, stale-while-revalidate=${dw}`);
    res.setHeader('X-Nodes-Quality', 'degraded');
    return res.status(200).json(body);
  }

  // Everything below counts these, and no others
  const allNodes = ownNetwork(listed);

  // Counts
  const seen = allNodes.length;
  const reachable = allNodes.filter((n) => n.available === true).length;
  const heightAnalysis = heightClusters(allNodes);
  const unknownHeight = heightAnalysis.unknownHeight;

  const split = transportSplit(allNodes);
  const availability = availabilityBuckets(allNodes, 4);

  // Build response
  const body = {
    v: 1,
    at: new Date().toISOString(),
    source: 'monero.fail',
    sampledAt: newestCheck(allNodes),
    status: 'live',
    /* Explicit null, not absent. The client narrows a discriminated union on
       `status`, and a shape guard that reads `typeof body.reason` sees
       `undefined` for a missing key — indistinguishable from a malformed
       payload. Present-and-null says "nothing went wrong"; absent says
       nothing at all. */
    reason: null,
    quality: null, // will be set after building
    counts: {
      seen,
      reachable,
      /* Reported verbatim from parseHealth, never re-derived. An earlier
         version computed `seen - allNodes.length + (partial ? 1 : 0)` here,
         which added an entry-level exclusion for a SECTION-level absence —
         two different facts, one number, and a count nothing in the payload
         could justify. `partial` already says a section was missing. */
      excluded: parsed.excluded,
      unknownHeight,
    },
    split,
    availability,
    height: {
      mode: heightAnalysis.mode,
      clusters: heightAnalysis.clusters,
      lagging: heightAnalysis.lagging,
    },
    partial: parsed.partial,
  };

  // Determine quality
  const quality = payloadQuality(body);
  body.quality = quality;

  // Cache this payload
  lastPayload = body;
  lastPayloadAt = now;
  lastPayloadQuality = quality;

  // Set cache headers
  const { sMaxAge, swr } = cacheHeadersFor(quality);
  res.setHeader('Cache-Control', `public, s-maxage=${sMaxAge}, stale-while-revalidate=${swr}`);
  res.setHeader('X-Cache', 'miss');
  res.setHeader('X-Nodes-Quality', quality);

  return res.status(200).json(body);
};

// Export helpers for testing
module.exports.parseHealth = parseHealth;
module.exports.ownNetwork = ownNetwork;
module.exports.transportSplit = transportSplit;
module.exports.availabilityBuckets = availabilityBuckets;
module.exports.heightClusters = heightClusters;
module.exports.newestCheck = newestCheck;
module.exports.payloadQuality = payloadQuality;
module.exports.cacheHeadersFor = cacheHeadersFor;
module.exports._resetCache = _resetCache;
