/**
 * api/cron/codebase.js — `/api/cron/codebase`, the sole writer and sole GitHub
 * caller for the Monero codebase feed (releases, active milestone, and merged
 * milestone PRs).
 *
 * Scheduled poller guarded by `CRON_SECRET` (fail-closed). Reads the previous
 * blob from Upstash Redis upfront so partial upstream failures carry forward
 * last-good data instead of blanking any section, fetches GitHub via bounded
 * streaming JSON reads, and persists one versioned blob to `CODEBASE_KEY`.
 * `api/feeds.js?src=codebase` serves that blob with zero GitHub calls.
 *
 * ── GITHUB RATE-LIMIT BUDGET ──────────────────────────────────────────────
 * Unauthenticated GitHub allows 60 requests/hour per egress IP.
 *
 *   api/cron/releases.js : <= 4 calls/run x 6 runs/hr (`*​/10 * * * *`) = <= 24 calls/hr
 *   api/cron/codebase.js : <= 4 calls/run x 1 run/hr  (`17 * * * *`)    = <=  4 calls/hr
 *   api/cron/upgrade.js  : <= 16 calls/run x 1 run/hr (`52 * * * *`)    = <= 16 calls/hr
 *   ────────────────────────────────────────────────────────────────────────────────────
 *   Combined GitHub budget                                               <= 44 of 60 calls/hour
 *
 * One run of this handler costs:
 *   Wave 1 (parallel):
 *     1 call  monero-project/monero releases (`mainnet`)
 *     1 call  seraphis-migration/monero releases (`stressnet`)
 *     1 call  monero-project/monero milestones (`state=all`)
 *   Wave 2 (only when a milestone number is known from Wave 1 or stored blob):
 *     1 call  monero-project/monero closed issues for that milestone
 *   ─────────
 *   <= 4 calls per run (3 when no milestone number is available).
 *
 * CommonJS, matching `api/cron/releases.js` and `api/cron/x.js`.
 */

const { GH_HEADERS, storeRead, storeWrite } = require('../_releases-core.js');
const { boundedJson, MAX_UPSTREAM_BYTES } = require('../_bounded.js');
const {
  CODEBASE_KEY,
  GH_API_BASE,
  RELEASE_SOURCES,
  MILESTONE_SOURCE,
  RELEASES_PER_REPO,
  MERGED_MAX,
  mapReleases,
  mapMilestone,
  mapMerged,
} = require('../_codebase-core.js');

const GH_FETCH_TIMEOUT_MS = 8000;

function sendJson(res, status, payload) {
  res.statusCode = status;
  return res.end(JSON.stringify(payload));
}

async function cancelBodyQuietly(r) {
  try {
    if (r && r.body && typeof r.body.cancel === 'function') {
      await r.body.cancel();
    }
  } catch (_) {
    /* ignore body cleanup errors */
  }
}

async function runCronCodebase(req, res, { nowMs = Date.now() } = {}) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const secret = process.env.CRON_SECRET;
  const auth = req?.headers?.authorization || '';
  if (!secret || auth !== `Bearer ${secret}`) {
    return sendJson(res, 401, {
      ok: false,
      error: secret ? 'unauthorized' : 'CRON_SECRET is not set on this deployment',
    });
  }

  const prev = await storeRead(CODEBASE_KEY);
  if (!prev || prev.state === 'error' || prev.state === 'unconfigured') {
    return sendJson(res, 500, { ok: false, error: 'store read failed' });
  }

  const prevVal =
    prev.state === 'live' && prev.value && typeof prev.value === 'object' ? prev.value : null;
  const prevMainnet = Array.isArray(prevVal?.releases?.mainnet) ? prevVal.releases.mainnet : [];
  const prevStressnet = Array.isArray(prevVal?.releases?.stressnet)
    ? prevVal.releases.stressnet
    : [];
  const prevMilestone =
    prevVal?.milestone &&
    typeof prevVal.milestone === 'object' &&
    Number.isInteger(prevVal.milestone.number) &&
    prevVal.milestone.number > 0
      ? prevVal.milestone
      : null;
  const prevMerged = Array.isArray(prevVal?.merged) ? prevVal.merged : [];

  let calls = 0;

  async function fetchGhArray(url, timeoutMs = GH_FETCH_TIMEOUT_MS) {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), timeoutMs);
    try {
      calls++;
      const r = await fetch(url, { headers: GH_HEADERS, signal: ac.signal });
      if (!r || !r.ok) {
        await cancelBodyQuietly(r);
        throw new Error('upstream HTTP error');
      }
      const json = await boundedJson(r, { maxBytes: MAX_UPSTREAM_BYTES, signal: ac.signal });
      if (!Array.isArray(json)) {
        throw new Error('upstream non-array response');
      }
      return json;
    } finally {
      clearTimeout(timer);
    }
  }

  const mainnetSrc = RELEASE_SOURCES.find((s) => s.channel === 'mainnet');
  const stressnetSrc = RELEASE_SOURCES.find((s) => s.channel === 'stressnet');

  const mainnetUrl = `${GH_API_BASE}/repos/${mainnetSrc.repo}/releases?per_page=${RELEASES_PER_REPO}`;
  const stressnetUrl = `${GH_API_BASE}/repos/${stressnetSrc.repo}/releases?per_page=${RELEASES_PER_REPO}`;
  const milestonesUrl = `${GH_API_BASE}/repos/${MILESTONE_SOURCE.repo}/milestones?state=all&per_page=100`;

  /* Wave 1: independent releases + milestone lookup */
  const [mainnetR, stressnetR, milestonesR] = await Promise.allSettled([
    fetchGhArray(mainnetUrl),
    fetchGhArray(stressnetUrl),
    fetchGhArray(milestonesUrl),
  ]);

  /* Milestone resolution */
  let nextMilestone = null;
  let milestoneRecovered = false;
  let milestoneLog = 'none';
  let milestoneNumber = null;

  if (milestonesR.status === 'fulfilled') {
    const ms = mapMilestone(milestonesR.value, MILESTONE_SOURCE.title);
    if (ms !== null) {
      nextMilestone = ms;
      milestoneRecovered = true;
      milestoneLog = 'ok';
      milestoneNumber = ms.number;
    }
  }
  if (!milestoneRecovered) {
    if (prevMilestone !== null) {
      nextMilestone = prevMilestone;
      milestoneLog = 'kept';
      milestoneNumber = prevMilestone.number;
    } else {
      nextMilestone = null;
      milestoneLog = 'none';
      milestoneNumber = null;
    }
  }

  /* Wave 2: closed issues for the resolved or carried-forward milestone */
  let nextMerged = prevMerged;
  let mergedRecovered = false;
  if (milestoneNumber !== null) {
    const issuesUrl =
      `${GH_API_BASE}/repos/${MILESTONE_SOURCE.repo}/issues` +
      `?milestone=${encodeURIComponent(String(milestoneNumber))}&state=closed&sort=updated&direction=desc&per_page=50`;
    const [issuesR] = await Promise.allSettled([fetchGhArray(issuesUrl)]);
    if (issuesR.status === 'fulfilled') {
      const mappedMerged = mapMerged(issuesR.value, MERGED_MAX);
      if (mappedMerged.length > 0 || prevMerged.length === 0) {
        nextMerged = mappedMerged;
        mergedRecovered = true;
      }
    }
  }

  /* Releases resolution */
  let nextMainnet = prevMainnet;
  let mainnetRecovered = false;
  if (mainnetR.status === 'fulfilled') {
    const mappedMainnet = mapReleases(mainnetR.value, mainnetSrc.repo, mainnetSrc.channel);
    if (mappedMainnet.length > 0 || prevMainnet.length === 0) {
      nextMainnet = mappedMainnet;
      mainnetRecovered = true;
    }
  }

  let nextStressnet = prevStressnet;
  let stressnetRecovered = false;
  if (stressnetR.status === 'fulfilled') {
    const mappedStressnet = mapReleases(stressnetR.value, stressnetSrc.repo, stressnetSrc.channel);
    if (mappedStressnet.length > 0 || prevStressnet.length === 0) {
      nextStressnet = mappedStressnet;
      stressnetRecovered = true;
    }
  }

  console.log(
    `[codebase] releases=${nextMainnet.length + nextStressnet.length} milestone=${milestoneLog} merged=${nextMerged.length} calls=${calls}`,
  );

  if (!(mainnetRecovered || stressnetRecovered || milestoneRecovered || mergedRecovered)) {
    return sendJson(res, 500, { ok: false, error: 'upstream fetch failed' });
  }

  const polledAt = new Date(nowMs).toISOString();
  const blob = {
    v: 1,
    polledAt,
    releases: {
      mainnet: nextMainnet,
      stressnet: nextStressnet,
    },
    milestone: nextMilestone,
    merged: nextMerged,
  };

  const w = await storeWrite(blob, CODEBASE_KEY);
  if (!w || !w.ok) {
    return sendJson(res, 500, { ok: false, error: 'store write failed' });
  }

  return sendJson(res, 200, {
    ok: true,
    polledAt,
    counts: {
      mainnet: nextMainnet.length,
      stressnet: nextStressnet.length,
      merged: nextMerged.length,
    },
    milestone: milestoneLog,
    calls,
  });
}

const handler = (req, res) => runCronCodebase(req, res);
handler.runCronCodebase = runCronCodebase;

module.exports = handler;
