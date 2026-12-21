/* api/_x-core.js — shared constants and pure transforms for the scheduled X feed job
   (`api/cron/x.js`) and the store-backed feed endpoint (`api/feeds.js`).

   Underscore-prefixed so Vercel excludes it from serverless routing.
   CommonJS with literal object exports so both CommonJS handlers and ESM tests load cleanly. */

const X_ACCOUNTS = Object.freeze(['monero', 'MoneroResearchL']);

function assertAccountsCap(list) {
  if (!Array.isArray(list) || list.length > 10) {
    throw new Error('X_ACCOUNTS must be an array of at most 10 accounts');
  }
}

assertAccountsCap(X_ACCOUNTS);

const X_HANDLE_MAP = Object.freeze(
  X_ACCOUNTS.reduce((acc, handle) => {
    acc[handle.toLowerCase()] = handle;
    return acc;
  }, Object.create(null))
);

const X_FEED_KEY = 'xmri:x:feed:v1';
const X_AVATAR_KEY_PREFIX = 'xmri:x:avatar:v1:';
const X_API_BASE = 'https://api.x.com/2';

const DISPLAY_MAX = 30;
const FIRST_RUN_MAX = 5;
const PER_CALL_MAX = 20;
const DAY_POST_CAP = 150;
const DAY_PROFILE_CAP = 2 * X_ACCOUNTS.length;
const PROFILE_REFRESH_MS = 7 * 24 * 60 * 60 * 1000;
const FALLBACK_FINAL_MS = 65 * 60 * 1000;
const AVATAR_MAX_BYTES = 65536;
const AVATAR_HOSTS = Object.freeze(['pbs.twimg.com']);
const AVATAR_TYPES = Object.freeze(['image/jpeg', 'image/png', 'image/webp']);

const POST_ID_RE = /^[0-9]+$/;

function avatarStoreKey(username) {
  return X_AVATAR_KEY_PREFIX + String(username).toLowerCase();
}

function resolveXHandle(raw) {
  if (typeof raw !== 'string') return null;
  const lower = raw.toLowerCase();
  return Object.hasOwn(X_HANDLE_MAP, lower) ? X_HANDLE_MAP[lower] : null;
}

function isHttpsUrl(u) {
  if (typeof u !== 'string' || u.length === 0) return false;
  try {
    return new URL(u).protocol === 'https:';
  } catch (_) {
    return false;
  }
}

function isAllowedAvatarUrl(u) {
  if (typeof u !== 'string' || u.length === 0) return false;
  try {
    const parsed = new URL(u);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    return AVATAR_HOSTS.includes(parsed.hostname.toLowerCase());
  } catch (_) {
    return false;
  }
}

function normalizeAvatarMime(ct) {
  const mime = String(ct || '').split(';', 1)[0].trim().toLowerCase();
  return AVATAR_TYPES.includes(mime) ? mime : null;
}

function isFinal(post, nowMs = Date.now()) {
  if (!post || typeof post !== 'object' || !Number.isFinite(nowMs)) return false;
  if (post.edit_controls != null && typeof post.edit_controls === 'object') {
    const rawUntil = post.edit_controls.editable_until;
    const t = typeof rawUntil === 'string' ? Date.parse(rawUntil) : NaN;
    if (Number.isFinite(t)) return t <= nowMs;
  }
  const c = typeof post.created_at === 'string' ? Date.parse(post.created_at) : NaN;
  return Number.isFinite(c) && (c + FALLBACK_FINAL_MS) <= nowMs;
}

function mapPost(raw, username) {
  if (typeof username !== 'string' || username.length === 0) return null;
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.id !== 'string' || !POST_ID_RE.test(raw.id)) return null;

  const text = (typeof raw.note_tweet?.text === 'string' && raw.note_tweet.text.length > 0)
    ? raw.note_tweet.text
    : (typeof raw.text === 'string' ? raw.text : null);
  if (text === null) return null;

  const entities = raw.note_tweet?.entities !== undefined
    ? raw.note_tweet.entities
    : (raw.entities !== undefined ? raw.entities : null);

  const created_at = typeof raw.created_at === 'string' ? raw.created_at : '';
  const url = `https://x.com/${username}/status/${raw.id}`;
  if (!isHttpsUrl(url)) return null;

  return {
    id: raw.id,
    username,
    created_at,
    text,
    entities,
    url,
  };
}

function comparePostIdsDesc(aId, bId) {
  const a = BigInt(aId);
  const b = BigInt(bId);
  if (a === b) return 0;
  return a > b ? -1 : 1;
}

function mergePosts(stored, incoming, cap = DISPLAY_MAX) {
  const byId = new Map();
  if (Array.isArray(stored)) {
    for (const p of stored) {
      if (p && typeof p === 'object' && typeof p.id === 'string' && POST_ID_RE.test(p.id)) {
        byId.set(p.id, p);
      }
    }
  }
  if (Array.isArray(incoming)) {
    for (const p of incoming) {
      if (p && typeof p === 'object' && typeof p.id === 'string' && POST_ID_RE.test(p.id)) {
        byId.set(p.id, p);
      }
    }
  }
  const limit = Number.isFinite(cap) && cap >= 0 ? Math.floor(cap) : DISPLAY_MAX;
  return Array.from(byId.values())
    .sort((a, b) => comparePostIdsDesc(a.id, b.id))
    .slice(0, limit);
}

function applyRecheck(stored, returned) {
  if (!Array.isArray(stored) || stored.length === 0 || !Array.isArray(returned) || returned.length === 0) {
    return [];
  }
  const storedById = new Map();
  for (const p of stored) {
    if (p && typeof p === 'object' && typeof p.id === 'string' && POST_ID_RE.test(p.id)) {
      storedById.set(p.id, p);
    }
  }
  const refreshed = new Map();
  for (const r of returned) {
    if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !POST_ID_RE.test(r.id)) continue;
    const prev = storedById.get(r.id);
    if (!prev) continue;
    const username = typeof r.username === 'string' && r.username ? r.username : prev.username;
    const mapped = mapPost(r, username);
    if (mapped) refreshed.set(mapped.id, mapped);
  }
  return Array.from(refreshed.values())
    .sort((a, b) => comparePostIdsDesc(a.id, b.id))
    .slice(0, DISPLAY_MAX);
}

function utcDayKey(nowMs = Date.now()) {
  return new Date(nowMs).toISOString().slice(0, 10);
}

function nonNegInt(val) {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

function ensureUsageDay(usage, day = utcDayKey()) {
  if (!usage || typeof usage !== 'object' || usage.day !== day) {
    return { day, posts: 0, profiles: 0 };
  }
  return {
    day,
    posts: nonNegInt(usage.posts),
    profiles: nonNegInt(usage.profiles),
  };
}

function canSpend(usage, kind, n) {
  let cap;
  if (kind === 'posts') cap = DAY_POST_CAP;
  else if (kind === 'profiles') cap = DAY_PROFILE_CAP;
  else return false;
  return Number.isFinite(n) && n >= 0 && (Number(usage?.[kind] || 0) + n) <= cap;
}

function record(usage, kind, n) {
  const day = usage && typeof usage.day === 'string' && usage.day ? usage.day : utcDayKey();
  const delta = Number.isFinite(Number(n)) ? Math.max(0, Number(n)) : 0;
  const next = {
    day,
    posts: nonNegInt(usage && usage.posts),
    profiles: nonNegInt(usage && usage.profiles),
  };
  if (kind === 'posts') next.posts += delta;
  else if (kind === 'profiles') next.profiles += delta;
  return next;
}

module.exports = {
  X_ACCOUNTS,
  assertAccountsCap,
  X_HANDLE_MAP,
  X_FEED_KEY,
  X_AVATAR_KEY_PREFIX,
  X_API_BASE,
  DISPLAY_MAX,
  FIRST_RUN_MAX,
  PER_CALL_MAX,
  DAY_POST_CAP,
  DAY_PROFILE_CAP,
  PROFILE_REFRESH_MS,
  FALLBACK_FINAL_MS,
  AVATAR_MAX_BYTES,
  AVATAR_HOSTS,
  AVATAR_TYPES,
  avatarStoreKey,
  resolveXHandle,
  isHttpsUrl,
  isAllowedAvatarUrl,
  normalizeAvatarMime,
  isFinal,
  mapPost,
  comparePostIdsDesc,
  mergePosts,
  applyRecheck,
  utcDayKey,
  ensureUsageDay,
  canSpend,
  record,
};
