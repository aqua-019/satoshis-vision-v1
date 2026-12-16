/**
 * api/cron/x.js — `/api/cron/x`, the sole writer and sole X API v2 caller for
 * the curated Monero X feed.
 *
 * Scheduled poller guarded by `CRON_SECRET` (fail-closed) and gated on
 * `X_BEARER_TOKEN` (no-op skip when unset). Reads the existing blob from
 * Upstash Redis, refreshes due profiles + avatars, performs at most one daily
 * re-read of stored posts to prune deletions and refresh edits, polls each
 * configured account's timeline with `since_id` advancing only on final posts,
 * enforces daily spend caps, and persists the merged blob.
 *
 * CommonJS, matching `api/cron/releases.js` and `api/_x-core.js`.
 */

const {
  X_ACCOUNTS,
  X_FEED_KEY,
  X_API_BASE,
  DISPLAY_MAX,
  FIRST_RUN_MAX,
  PER_CALL_MAX,
  PROFILE_REFRESH_MS,
  AVATAR_MAX_BYTES,
  avatarStoreKey,
  isAllowedAvatarUrl,
  normalizeAvatarMime,
  isFinal,
  mapPost,
  mergePosts,
  applyRecheck,
  utcDayKey,
  ensureUsageDay,
  canSpend,
  record,
} = require('../_x-core.js');
const { boundedJson, boundedBuffer, MAX_UPSTREAM_BYTES } = require('../_bounded.js');
const { storeRead, storeWrite } = require('../_releases-core.js');

const X_FETCH_TIMEOUT_MS = 10000;
const AVATAR_FETCH_TIMEOUT_MS = 8000;
const SNOWFLAKE_RX = /^[0-9]+$/;
const TWEET_FIELDS = 'created_at,entities,note_tweet,edit_controls';
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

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

async function fetchXJson(url, token, timeoutMs = X_FETCH_TIMEOUT_MS) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const r = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      signal: ac.signal,
    });
    if (!r || !r.ok) {
      await cancelBodyQuietly(r);
      return { ok: false, json: null };
    }
    const json = await boundedJson(r, { maxBytes: MAX_UPSTREAM_BYTES, signal: ac.signal });
    return { ok: true, json };
  } catch (_) {
    return { ok: false, json: null };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchAndStoreAvatar(acct, url, nowIso) {
  if (typeof url !== 'string' || !isAllowedAvatarUrl(url)) return;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), AVATAR_FETCH_TIMEOUT_MS);
  try {
    const r = await fetch(url, { redirect: 'error', signal: ac.signal });
    if (!r || !r.ok) {
      await cancelBodyQuietly(r);
      return;
    }
    if (r.url && !isAllowedAvatarUrl(r.url)) {
      await cancelBodyQuietly(r);
      return;
    }
    const rawCt = r.headers?.get
      ? r.headers.get('content-type')
      : (r.headers?.['content-type'] || r.headers?.['Content-Type']);
    const mime = normalizeAvatarMime(rawCt);
    if (!mime) {
      await cancelBodyQuietly(r);
      return;
    }
    const buf = await boundedBuffer(r, { maxBytes: AVATAR_MAX_BYTES, signal: ac.signal });
    if (!buf || buf.byteLength <= 0) return;
    const b64 = Buffer.isBuffer(buf) ? buf.toString('base64') : Buffer.from(buf).toString('base64');
    await storeWrite({ mime, b64, fetchedAt: nowIso }, avatarStoreKey(acct));
  } catch (_) {
    /* Silent: keep any previously stored avatar on failure */
  } finally {
    clearTimeout(timer);
  }
}

function isProfileDue(entry, nowMs) {
  if (!entry || !entry.id || !entry.profileFetchedAt) return true;
  const fetchedMs = Date.parse(entry.profileFetchedAt);
  if (!Number.isFinite(fetchedMs)) return true;
  return nowMs - fetchedMs >= PROFILE_REFRESH_MS;
}

function maxSnowflakeId(a, b) {
  const validA = typeof a === 'string' && SNOWFLAKE_RX.test(a);
  const validB = typeof b === 'string' && SNOWFLAKE_RX.test(b);
  if (!validA) return validB ? b : null;
  if (!validB) return a;
  return BigInt(b) > BigInt(a) ? b : a;
}

function cloneAccounts(prevAccounts) {
  const next = {};
  for (const key of Object.keys(prevAccounts)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    if (!Object.prototype.hasOwnProperty.call(prevAccounts, key)) continue;
    const src = prevAccounts[key];
    if (!src || typeof src !== 'object') continue;
    next[key] = {
      id: typeof src.id === 'string' && SNOWFLAKE_RX.test(src.id) ? src.id : null,
      name: typeof src.name === 'string' ? src.name : '',
      username: typeof src.username === 'string' ? src.username : key,
      profileFetchedAt: typeof src.profileFetchedAt === 'string' ? src.profileFetchedAt : null,
      sinceId: typeof src.sinceId === 'string' && SNOWFLAKE_RX.test(src.sinceId) ? src.sinceId : null,
    };
  }
  return next;
}

async function runCronX(req, res, { nowMs = Date.now() } = {}) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const secret = process.env.CRON_SECRET;
  const auth = req.headers?.authorization || '';
  if (!secret || auth !== `Bearer ${secret}`) {
    return sendJson(res, 401, {
      ok: false,
      error: secret ? 'unauthorized' : 'CRON_SECRET is not set on this deployment',
    });
  }

  const token = process.env.X_BEARER_TOKEN;
  if (!token) {
    return sendJson(res, 200, { ok: true, skipped: 'X_BEARER_TOKEN is not set' });
  }

  const hit = await storeRead(X_FEED_KEY);
  if (hit.state === 'error' || hit.state === 'unconfigured') {
    return sendJson(res, 500, { ok: false, error: 'store read failed' });
  }

  const nowIso = new Date(nowMs).toISOString();
  const today = utcDayKey(nowMs);
  const prevBlob = hit.state === 'live' && hit.value && typeof hit.value === 'object' ? hit.value : null;
  const isFirstRun = !prevBlob;
  const prevAccounts = prevBlob?.accounts && typeof prevBlob.accounts === 'object' ? prevBlob.accounts : {};
  const prevPosts = Array.isArray(prevBlob?.posts) ? prevBlob.posts : [];
  const prevLastRecheckDay = typeof prevBlob?.lastRecheckDay === 'string' ? prevBlob.lastRecheckDay : null;
  let usage = ensureUsageDay(prevBlob?.usage, today);
  const nextAccounts = cloneAccounts(prevAccounts);

  let runPosts = 0;
  let runProfiles = 0;
  let capReached = false;
  let attemptedCalls = 0;
  let succeededCalls = 0;

  /* 1. Profiles & Avatars */
  const due = X_ACCOUNTS.filter((acct) => isProfileDue(nextAccounts[acct], nowMs));
  if (due.length > 0) {
    if (!canSpend(usage, 'profiles', due.length)) {
      capReached = true;
    } else {
      attemptedCalls++;
      const url =
        `${X_API_BASE}/users/by?usernames=${due.map(encodeURIComponent).join(',')}` +
        '&user.fields=name,username,profile_image_url';
      const profRes = await fetchXJson(url, token);
      if (profRes.ok && Array.isArray(profRes.json?.data)) {
        succeededCalls++;
        runProfiles += profRes.json.data.length;
        usage = record(usage, 'profiles', profRes.json.data.length);

        for (const u of profRes.json.data) {
          if (!u || typeof u !== 'object') continue;
          const uName = typeof u.username === 'string' ? u.username : '';
          const uId = u.id != null ? String(u.id) : '';
          if (!uName || !SNOWFLAKE_RX.test(uId)) continue;
          const acct = due.find((a) => a.toLowerCase() === uName.toLowerCase());
          if (!acct) continue;

          nextAccounts[acct] = {
            id: uId,
            name: typeof u.name === 'string' ? u.name : '',
            username: uName,
            profileFetchedAt: nowIso,
            sinceId: nextAccounts[acct]?.sinceId || null,
          };

          if (typeof u.profile_image_url === 'string' && isAllowedAvatarUrl(u.profile_image_url)) {
            await fetchAndStoreAvatar(acct, u.profile_image_url, nowIso);
          }
        }
      }
    }
  }

  /* 2. Daily re-read (deletion pruning & edit refresh) */
  let workingPosts = prevPosts;
  let nextLastRecheckDay = prevLastRecheckDay;
  if (prevPosts.length === 0) {
    nextLastRecheckDay = today;
  } else if (prevLastRecheckDay !== today) {
    const ids = prevPosts
      .map((p) => p?.id)
      .filter((id) => typeof id === 'string' && SNOWFLAKE_RX.test(id))
      .slice(0, 100);
    if (ids.length > 0) {
      if (!canSpend(usage, 'posts', ids.length)) {
        capReached = true;
      } else {
        attemptedCalls++;
        const url = `${X_API_BASE}/tweets?ids=${ids.join(',')}&tweet.fields=${TWEET_FIELDS}`;
        const recheckRes = await fetchXJson(url, token);
        if (recheckRes.ok && recheckRes.json && typeof recheckRes.json === 'object') {
          const hasData = Array.isArray(recheckRes.json.data) && recheckRes.json.data.length > 0;
          const requestedIdSet = new Set(ids);
          const namedGoneIds = new Set();
          if (Array.isArray(recheckRes.json.errors)) {
            for (const errItem of recheckRes.json.errors) {
              if (!errItem || typeof errItem !== 'object') continue;
              for (const cand of [errItem.resource_id, errItem.value, errItem.id]) {
                if (cand != null) {
                  const s = String(cand);
                  if (requestedIdSet.has(s)) namedGoneIds.add(s);
                }
              }
            }
          }
          if (hasData) {
            succeededCalls++;
            const returned = recheckRes.json.data;
            runPosts += returned.length;
            usage = record(usage, 'posts', returned.length);
            workingPosts = applyRecheck(prevPosts, returned);
            nextLastRecheckDay = today;
          } else if (namedGoneIds.size > 0) {
            succeededCalls++;
            workingPosts = prevPosts.filter((p) => !namedGoneIds.has(p.id));
            nextLastRecheckDay = today;
          }
        }
      }
    }
  }

  /* 3. Timelines per account */
  const maxResults = isFirstRun ? FIRST_RUN_MAX : PER_CALL_MAX;
  const incomingFinal = [];
  for (const acct of X_ACCOUNTS) {
    const acc = nextAccounts[acct];
    if (!acc?.id) continue;
    if (!canSpend(usage, 'posts', maxResults)) {
      capReached = true;
      continue;
    }
    attemptedCalls++;
    const base =
      `${X_API_BASE}/users/${encodeURIComponent(acc.id)}/tweets` +
      `?exclude=replies,retweets&max_results=${maxResults}&tweet.fields=${TWEET_FIELDS}`;
    const url = acc.sinceId ? `${base}&since_id=${encodeURIComponent(acc.sinceId)}` : base;
    const tlRes = await fetchXJson(url, token);
    if (tlRes.ok && tlRes.json && typeof tlRes.json === 'object') {
      succeededCalls++;
      const rawList = Array.isArray(tlRes.json.data) ? tlRes.json.data : [];
      runPosts += rawList.length;
      usage = record(usage, 'posts', rawList.length);

      let nextSinceId = acc.sinceId || null;
      for (const tw of rawList) {
        if (!isFinal(tw, nowMs)) continue;
        const mapped = mapPost(tw, acct);
        if (!mapped) continue;
        nextSinceId = maxSnowflakeId(nextSinceId, mapped.id);
        incomingFinal.push(mapped);
      }
      acc.sinceId = nextSinceId;
    }
  }

  /* 4. Mandatory structured usage log */
  if (capReached) {
    console.log('[x] daily cap reached');
  }
  console.log(
    `[x] posts=${runPosts} profiles=${runProfiles} day=${today} dayPosts=${usage.posts} dayProfiles=${usage.profiles}`,
  );

  /* 5. Write & response */
  if (attemptedCalls === 0 && capReached) {
    return sendJson(res, 200, { ok: true, skipped: 'daily cap reached' });
  }
  if (succeededCalls === 0) {
    return sendJson(res, 500, { ok: false, error: 'upstream fetch failed' });
  }

  const posts = mergePosts(workingPosts, incomingFinal, DISPLAY_MAX);
  const blob = {
    v: 1,
    polledAt: nowIso,
    accounts: nextAccounts,
    posts,
    lastRecheckDay: nextLastRecheckDay,
    usage,
  };
  const w = await storeWrite(blob, X_FEED_KEY);
  if (!w || !w.ok) {
    return sendJson(res, 500, { ok: false, error: 'store write failed' });
  }

  return sendJson(res, 200, {
    ok: true,
    polledAt: nowIso,
    counts: { posts: posts.length, runPosts, runProfiles },
  });
}

const handler = (req, res) => runCronX(req, res);
handler.runCronX = runCronX;

module.exports = handler;
