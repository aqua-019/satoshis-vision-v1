/* api/_codebase-core.js — shared constants and pure transforms for the scheduled
   codebase feed job (`api/cron/codebase.js`) and the store-backed feed endpoint
   (`api/feeds.js`).

   Underscore-prefixed so Vercel excludes it from serverless routing.
   CommonJS with literal object exports so both CommonJS handlers and ESM tests load cleanly. */

const CODEBASE_KEY = 'xmri:codebase:v1';
const GH_API_BASE = 'https://api.github.com';

const RELEASE_SOURCES = Object.freeze([
  Object.freeze({ repo: 'monero-project/monero', channel: 'mainnet' }),
  Object.freeze({ repo: 'seraphis-migration/monero', channel: 'stressnet' }),
]);

const MILESTONE_SOURCE = Object.freeze({
  repo: 'monero-project/monero',
  title: 'fcmp++ hf',
});

const RELEASES_PER_REPO = 10;
const MERGED_MAX = 20;
const TITLE_MAX = 200;

function isHttpsUrl(u) {
  if (typeof u !== 'string' || u.length === 0) return false;
  try {
    return new URL(u).protocol === 'https:';
  } catch (_) {
    return false;
  }
}

function isGithubHttpsUrl(u) {
  if (!isHttpsUrl(u)) return false;
  try {
    const parsed = new URL(u);
    if (parsed.username || parsed.password || parsed.port) return false;
    if (parsed.hostname.toLowerCase() !== 'github.com') return false;
    return /^https:\/\/github\.com\/.+/i.test(u);
  } catch (_) {
    return false;
  }
}

function trimTitle(raw, max = TITLE_MAX) {
  if (typeof raw !== 'string') return '';
  const s = raw.replace(/[\r\n\t]+/g, ' ').trim();
  if (s.length <= max) return s;
  return s.slice(0, Math.max(0, max - 1)).trimEnd() + '\u2026';
}

function validIsoTimestamp(raw) {
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s) return null;
  return Number.isFinite(Date.parse(s)) ? s : null;
}

function parseNonNegInt(val) {
  if (val === null || val === undefined || typeof val === 'boolean' || val === '') return null;
  const n = Number(val);
  return Number.isInteger(n) && n >= 0 ? n : null;
}

function mapReleases(json, repo, channel) {
  if (!Array.isArray(json)) return [];
  const ch = typeof channel === 'string' ? channel.trim() : '';
  if (!ch) return [];

  const items = [];
  for (const r of json) {
    if (!r || typeof r !== 'object') continue;
    if (Boolean(r.draft)) continue;

    const tag = trimTitle(r.tag_name, TITLE_MAX);
    if (!tag) continue;

    const url = typeof r.html_url === 'string' ? r.html_url.trim() : '';
    if (!isGithubHttpsUrl(url)) continue;

    const name = trimTitle(r.name, TITLE_MAX) || tag;
    const publishedAt = validIsoTimestamp(r.published_at) || validIsoTimestamp(r.created_at);
    const prerelease = Boolean(r.prerelease);

    items.push({
      tag,
      name,
      publishedAt,
      url,
      prerelease,
      channel: ch,
    });
  }

  items.sort((a, b) => {
    const ta = a.publishedAt ? Date.parse(a.publishedAt) : -Infinity;
    const tb = b.publishedAt ? Date.parse(b.publishedAt) : -Infinity;
    if (tb === ta) return 0;
    return tb > ta ? 1 : -1;
  });

  return items.slice(0, RELEASES_PER_REPO);
}

function mapMilestone(list, title = MILESTONE_SOURCE.title) {
  if (!Array.isArray(list) || typeof title !== 'string') return null;
  const target = title.trim().toLowerCase();
  if (!target) return null;

  for (const m of list) {
    if (!m || typeof m !== 'object') continue;
    if (typeof m.title !== 'string') continue;
    if (m.title.trim().toLowerCase() !== target) continue;

    const number = parseNonNegInt(m.number);
    if (number === null || number <= 0) continue;

    const openItems = parseNonNegInt(m.open_issues);
    const closedItems = parseNonNegInt(m.closed_issues);
    if (openItems === null || closedItems === null) continue;

    const url = typeof m.html_url === 'string' ? m.html_url.trim() : '';
    if (!isGithubHttpsUrl(url)) continue;

    const updatedAt = validIsoTimestamp(m.updated_at);
    const dueOn = validIsoTimestamp(m.due_on);

    return {
      number,
      title: trimTitle(m.title, TITLE_MAX),
      openItems,
      closedItems,
      updatedAt,
      dueOn,
      url,
    };
  }

  return null;
}

function mapMerged(issues, cap = MERGED_MAX) {
  if (!Array.isArray(issues)) return [];
  const limit = Number.isInteger(cap) && cap > 0 ? cap : MERGED_MAX;

  const items = [];
  const seen = new Set();

  for (const item of issues) {
    if (!item || typeof item !== 'object') continue;
    if (!item.pull_request || typeof item.pull_request !== 'object') continue;

    const mergedAt = validIsoTimestamp(item.pull_request.merged_at);
    if (!mergedAt) continue;

    const number = parseNonNegInt(item.number);
    if (number === null || number <= 0) continue;
    if (seen.has(number)) continue;

    const title = trimTitle(item.title, TITLE_MAX);
    if (!title) continue;

    const rawUrl = typeof item.html_url === 'string' && item.html_url.trim()
      ? item.html_url.trim()
      : (typeof item.pull_request.html_url === 'string' ? item.pull_request.html_url.trim() : '');
    if (!isGithubHttpsUrl(rawUrl)) continue;

    const author = typeof item.user?.login === 'string' ? item.user.login.trim() : '';

    seen.add(number);
    items.push({
      number,
      title,
      mergedAt,
      url: rawUrl,
      author,
    });
  }

  items.sort((a, b) => Date.parse(b.mergedAt) - Date.parse(a.mergedAt));
  return items.slice(0, limit);
}

module.exports = {
  CODEBASE_KEY,
  GH_API_BASE,
  RELEASE_SOURCES,
  MILESTONE_SOURCE,
  RELEASES_PER_REPO,
  MERGED_MAX,
  TITLE_MAX,
  isHttpsUrl,
  isGithubHttpsUrl,
  trimTitle,
  mapReleases,
  mapMilestone,
  mapMerged,
};
