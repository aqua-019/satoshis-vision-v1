#!/usr/bin/env node
/**
 * verify-codebase.mjs — offline verification gate for the codebase feed pipeline:
 *   api/_releases-core.js (GH_HEADERS), api/_codebase-core.js,
 *   api/cron/codebase.js, and the src=codebase path of api/feeds.js.
 *
 * Run: node api/_tests/verify-codebase.mjs
 *
 * Strictly offline: replaces globalThis.fetch with a deterministic router that
 * throws immediately on any unstubbed URL, and mocks Upstash KV in memory.
 */

import { createRequire } from 'node:module';
import { makeReporter } from '../../app/verify-reporter.mjs';

const require = createRequire(import.meta.url);
const releasesCore = require('../_releases-core.js');
const core = require('../_codebase-core.js');
const cronHandler = require('../cron/codebase.js');
const feedsHandler = require('../feeds.js');

const R = makeReporter('verify-codebase');

const KV_URL = 'https://kv.stub.upstash.local';
const KV_WRITE_TOKEN = 'stub-kv-write-token';
const KV_READ_TOKEN = 'stub-kv-read-token';
const CRON_SECRET_VAL = 'stub-cron-secret-value';

const realFetch = globalThis.fetch;
const realConsoleLog = console.log;
const realConsoleWarn = console.warn;
const realConsoleError = console.error;

/* ── mock req / res & KV / fetch harness ───────────────────────────────── */

function mkReq({ method = 'GET', url = '/', query = {}, headers = {} } = {}) {
  return { method, url, query, headers };
}

function mkRes() {
  const rec = {
    statusCode: 200,
    headers: {},
    body: '',
    rawBody: Buffer.alloc(0),
  };
  return {
    rec,
    setHeader(k, v) {
      rec.headers[String(k).toLowerCase()] = v;
    },
    get statusCode() {
      return rec.statusCode;
    },
    set statusCode(v) {
      rec.statusCode = v;
    },
    end(chunk) {
      if (chunk == null) {
        rec.rawBody = Buffer.alloc(0);
        rec.body = '';
      } else if (Buffer.isBuffer(chunk)) {
        rec.rawBody = chunk;
        rec.body = chunk.toString('utf8');
      } else if (ArrayBuffer.isView(chunk)) {
        rec.rawBody = Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength);
        rec.body = rec.rawBody.toString('utf8');
      } else {
        rec.body = String(chunk);
        rec.rawBody = Buffer.from(rec.body, 'utf8');
      }
      return rec;
    },
  };
}

function createKvStore() {
  return {
    data: new Map(),
    reads: 0,
    writes: 0,
    writesByKey: new Map(),
    getJson(key) {
      if (!this.data.has(key)) return null;
      return JSON.parse(this.data.get(key));
    },
    setJson(key, val) {
      this.data.set(key, JSON.stringify(val));
    },
    snapshot() {
      const out = {};
      for (const [k, v] of this.data.entries()) out[k] = v;
      return JSON.stringify(out);
    },
  };
}

function jsonRes(obj, { ok = true, status = 200, headers = {} } = {}) {
  const text = JSON.stringify(obj);
  return {
    ok,
    status,
    headers: new Headers({ 'content-type': 'application/json', ...headers }),
    text: async () => text,
    json: async () => obj,
  };
}

function textRes(text, { ok = false, status = 503, headers = {} } = {}) {
  return {
    ok,
    status,
    headers: new Headers({ 'content-type': 'text/plain', ...headers }),
    text: async () => text,
    body: {
      cancel: async () => {},
    },
  };
}

function createRouter({
  kv = createKvStore(),
  kvReadError = false,
  kvAnswer = null, // what a read is answered with, by a 200, in place of the value
  kvWriteError = false,
  routes = [],
  forbidGithub = false,
  onGithubHit = null,
} = {}) {
  const calls = [];
  let githubCalls = 0;

  async function stubFetch(url, init = {}) {
    const u = String(url);
    const headersObj = {};
    if (init && init.headers) {
      if (typeof init.headers.forEach === 'function') {
        init.headers.forEach((v, k) => {
          headersObj[String(k).toLowerCase()] = String(v);
        });
      } else {
        for (const [k, v] of Object.entries(init.headers)) {
          headersObj[String(k).toLowerCase()] = String(v);
        }
      }
    }
    calls.push({ url: u, method: init?.method || 'GET', headers: headersObj });

    if (u.startsWith(`${KV_URL}/get/`)) {
      kv.reads++;
      if (kvReadError) {
        return textRes('kv read error', { ok: false, status: 500 });
      }
      if (kvAnswer) return jsonRes(kvAnswer);
      const key = decodeURIComponent(u.slice(`${KV_URL}/get/`.length).split('?', 1)[0]);
      const result = kv.data.has(key) ? kv.data.get(key) : null;
      return jsonRes({ result });
    }

    if (u.startsWith(`${KV_URL}/set/`)) {
      if (kvWriteError) {
        return textRes('kv write error', { ok: false, status: 500 });
      }
      const key = decodeURIComponent(u.slice(`${KV_URL}/set/`.length).split('?', 1)[0]);
      const parsed = JSON.parse(init.body);
      kv.data.set(key, JSON.stringify(parsed));
      kv.writes++;
      kv.writesByKey.set(key, (kv.writesByKey.get(key) || 0) + 1);
      return jsonRes({ result: 'OK' });
    }

    let hostname = '';
    try {
      hostname = new URL(u).hostname.toLowerCase();
    } catch (_) {
      hostname = '';
    }
    if (hostname === 'api.github.com') {
      githubCalls++;
      if (onGithubHit) onGithubHit(u);
      if (forbidGithub) {
        throw new Error(`FORBIDDEN api.github.com fetch: ${u}`);
      }
    }

    for (const [matcher, responder] of routes) {
      const matched =
        typeof matcher === 'string'
          ? u === matcher
          : matcher instanceof RegExp
            ? matcher.test(u)
            : matcher(u, init);
      if (matched) return responder(u, init, headersObj);
    }

    throw new Error(`UNSTUBBED FETCH: ${u}`);
  }

  return {
    kv,
    calls,
    get githubCalls() {
      return githubCalls;
    },
    stubFetch,
  };
}

const ENV_KEYS = [
  'CRON_SECRET',
  'KV_REST_API_URL',
  'KV_REST_API_TOKEN',
  'KV_REST_API_READ_ONLY_TOKEN',
];

function saveEnv() {
  const saved = {};
  for (const k of ENV_KEYS) saved[k] = process.env[k];
  return saved;
}

function applyEnv(overrides) {
  for (const [k, v] of Object.entries(overrides)) {
    if (v === undefined || v === null) delete process.env[k];
    else process.env[k] = String(v);
  }
}

function restoreEnv(saved) {
  for (const k of ENV_KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
}

async function runCron({
  headers = { authorization: `Bearer ${CRON_SECRET_VAL}` },
  nowMs = Date.UTC(2026, 11, 16, 10, 17, 0),
  env = {},
  router,
} = {}) {
  const savedEnv = saveEnv();
  const logs = [];
  const warns = [];
  const errors = [];
  const req = mkReq({ method: 'GET', url: '/api/cron/codebase', headers });
  const res = mkRes();
  const defaultEnv = {
    CRON_SECRET: CRON_SECRET_VAL,
    KV_REST_API_URL: KV_URL,
    KV_REST_API_TOKEN: KV_WRITE_TOKEN,
    KV_REST_API_READ_ONLY_TOKEN: undefined,
  };
  applyEnv({ ...defaultEnv, ...env });
  globalThis.fetch = router.stubFetch;
  console.log = (...args) => logs.push(args.map(String).join(' '));
  console.warn = (...args) => warns.push(args.map(String).join(' '));
  console.error = (...args) => errors.push(args.map(String).join(' '));
  try {
    await cronHandler.runCronCodebase(req, res, { nowMs });
  } finally {
    console.log = realConsoleLog;
    console.warn = realConsoleWarn;
    console.error = realConsoleError;
    globalThis.fetch = realFetch;
    restoreEnv(savedEnv);
  }
  let json = null;
  try {
    json = JSON.parse(res.rec.body);
  } catch (_) {
    json = null;
  }
  return { ...res.rec, json, logs, warns, errors };
}

async function runFeeds({
  url = '/api/feeds?src=codebase',
  query = { src: 'codebase' },
  method = 'GET',
  headers = {},
  env = {},
  router,
} = {}) {
  const savedEnv = saveEnv();
  const req = mkReq({ method, url, query, headers });
  const res = mkRes();
  const defaultEnv = {
    KV_REST_API_URL: KV_URL,
    KV_REST_API_TOKEN: undefined,
    KV_REST_API_READ_ONLY_TOKEN: KV_READ_TOKEN,
    CRON_SECRET: undefined,
  };
  applyEnv({ ...defaultEnv, ...env });
  globalThis.fetch = router.stubFetch;
  feedsHandler._resetHeld(); // each call asks for itself
  try {
    await feedsHandler(req, res);
  } finally {
    globalThis.fetch = realFetch;
    restoreEnv(savedEnv);
  }
  let json = null;
  try {
    json = JSON.parse(res.rec.body);
  } catch (_) {
    json = null;
  }
  return { ...res.rec, json };
}

const URL_MAINNET_RELEASES = 'https://api.github.com/repos/monero-project/monero/releases?per_page=10';
const URL_STRESSNET_RELEASES = 'https://api.github.com/repos/seraphis-migration/monero/releases?per_page=10';
const URL_MILESTONES = 'https://api.github.com/repos/monero-project/monero/milestones?state=all&per_page=100';
const urlMilestoneIssues = (n) =>
  `https://api.github.com/repos/monero-project/monero/issues?milestone=${n}&state=closed&sort=updated&direction=desc&per_page=50`;

const MILESTONE_KEYS = ['number', 'title', 'openItems', 'closedItems', 'updatedAt', 'dueOn', 'url'];
const PERCENT_KEY_RX = /percent|progress|ratio/i;

/* ══ §1 · mapReleases & core constants ══════════════════════════════════ */
R.group('§1 · mapReleases & core constants');
{
  const gh = releasesCore.GH_HEADERS;
  R.ok(
    Boolean(gh) &&
      typeof gh['User-Agent'] === 'string' &&
      gh['User-Agent'].length > 0 &&
      typeof gh.Accept === 'string' &&
      gh.Accept.includes('github'),
    'GH_HEADERS exported from api/_releases-core.js with User-Agent and Accept',
  );

  const sourcesFrozen =
    Object.isFrozen(core.RELEASE_SOURCES) &&
    Array.isArray(core.RELEASE_SOURCES) &&
    core.RELEASE_SOURCES.length === 2 &&
    core.RELEASE_SOURCES.every((s) => Object.isFrozen(s)) &&
    core.RELEASE_SOURCES[0]?.repo === 'monero-project/monero' &&
    core.RELEASE_SOURCES[0]?.channel === 'mainnet' &&
    core.RELEASE_SOURCES[1]?.repo === 'seraphis-migration/monero' &&
    core.RELEASE_SOURCES[1]?.channel === 'stressnet';

  const milestoneFrozen =
    Object.isFrozen(core.MILESTONE_SOURCE) &&
    core.MILESTONE_SOURCE?.repo === 'monero-project/monero' &&
    core.MILESTONE_SOURCE?.title === 'fcmp++ hf';

  R.ok(
    sourcesFrozen &&
      milestoneFrozen &&
      core.CODEBASE_KEY === 'xmri:codebase:v1' &&
      core.GH_API_BASE === 'https://api.github.com' &&
      core.RELEASES_PER_REPO === 10 &&
      core.MERGED_MAX === 20 &&
      core.TITLE_MAX === 200,
    'RELEASE_SOURCES and MILESTONE_SOURCE frozen with exact values; CODEBASE_KEY and caps (10/20/200) match',
  );

  const mixedReleases = [
    {
      tag_name: 'v0.18.5.6-draft',
      name: 'Draft release',
      draft: true,
      prerelease: false,
      published_at: '2026-12-16T05:00:00Z',
      html_url: 'https://github.com/monero-project/monero/releases/tag/v0.18.5.6-draft',
    },
    {
      tag_name: 'v0.18.5.5',
      name: 'Fluorine Fermi',
      draft: false,
      prerelease: false,
      published_at: '2026-12-07T12:00:00Z',
      html_url: 'https://github.com/monero-project/monero/releases/tag/v0.18.5.5',
    },
    {
      tag_name: 'v0.19.0.0-rc1',
      name: '',
      draft: false,
      prerelease: true,
      published_at: '2026-12-10T12:00:00Z',
      html_url: 'https://github.com/monero-project/monero/releases/tag/v0.19.0.0-rc1',
    },
    {
      tag_name: 'v0.18.5.4',
      name: null,
      draft: false,
      prerelease: false,
      published_at: '2026-11-20T12:00:00Z',
      html_url: 'https://github.com/monero-project/monero/releases/tag/v0.18.5.4',
    },
    {
      tag_name: 'v-http',
      name: 'HTTP release',
      draft: false,
      prerelease: false,
      published_at: '2026-12-12T00:00:00Z',
      html_url: 'http://github.com/monero-project/monero/releases/tag/v-http',
    },
    {
      tag_name: 'v-js',
      name: 'JS URL release',
      draft: false,
      prerelease: false,
      published_at: '2026-12-12T00:00:00Z',
      html_url: 'javascript:alert(1)',
    },
    {
      tag_name: 'v-evil',
      name: 'Evil host release',
      draft: false,
      prerelease: false,
      published_at: '2026-12-12T00:00:00Z',
      html_url: 'https://evil.example/monero-project/monero/releases/tag/v-evil',
    },
    {
      tag_name: 'v-lookalike',
      name: 'Lookalike host release',
      draft: false,
      prerelease: false,
      published_at: '2026-12-12T00:00:00Z',
      html_url: 'https://github.com.evil.example/monero-project/monero/releases/tag/v-lookalike',
    },
  ];

  const mappedMain = core.mapReleases(mixedReleases, 'monero-project/monero', 'mainnet');
  R.ok(
    mappedMain.length === 3 && !mappedMain.some((r) => r.tag === 'v0.18.5.6-draft'),
    'draft release dropped while valid non-draft releases kept',
  );
  R.ok(
    mappedMain[0]?.tag === 'v0.19.0.0-rc1' &&
      mappedMain[0]?.prerelease === true &&
      mappedMain[1]?.tag === 'v0.18.5.5' &&
      mappedMain[1]?.prerelease === false,
    'prerelease true vs false flagged accurately',
  );
  R.ok(
    !mappedMain.some((r) => ['v-http', 'v-js', 'v-evil', 'v-lookalike'].includes(r.tag)),
    'http:, javascript:, evil.example, and github.com.evil.example URLs all dropped',
  );
  R.ok(
    mappedMain[0]?.name === 'v0.19.0.0-rc1' && mappedMain[2]?.name === 'v0.18.5.4',
    'name falls back to tag when empty or null',
  );

  const stressOut = core.mapReleases(
    [
      {
        tag_name: 'fcmp-beta-v3',
        name: 'R'.repeat(250),
        draft: false,
        prerelease: true,
        published_at: '2026-10-05T12:00:00Z',
        html_url: 'https://github.com/seraphis-migration/monero/releases/tag/fcmp-beta-v3',
      },
    ],
    'seraphis-migration/monero',
    'stressnet',
  );
  R.ok(
    mappedMain.every((r) => r.channel === 'mainnet') &&
      stressOut.length === 1 &&
      stressOut[0].channel === 'stressnet',
    'channel carried accurately (mainnet vs stressnet)',
  );
  R.ok(
    stressOut[0].name.length <= 200 && stressOut[0].name.endsWith('…'),
    'title > 200 chars trimmed to <= 200 chars ending in ellipsis',
  );

  // 14 valid releases in oldest-first order -> proves sort newest-first happens before cap=10 slice
  const manyReleases = Array.from({ length: 14 }, (_, i) => {
    const day = String(i + 1).padStart(2, '0');
    return {
      tag_name: `v0.18.5.${i}`,
      name: `Release ${i}`,
      draft: false,
      prerelease: false,
      published_at: `2026-11-${day}T00:00:00Z`,
      html_url: `https://github.com/monero-project/monero/releases/tag/v0.18.5.${i}`,
    };
  });
  const capped = core.mapReleases(manyReleases, 'monero-project/monero', 'mainnet');
  const sortedDesc = capped.every(
    (item, idx) => idx === 0 || Date.parse(capped[idx - 1].publishedAt) >= Date.parse(item.publishedAt),
  );
  R.ok(
    capped.length === 10 &&
      sortedDesc &&
      capped[0].tag === 'v0.18.5.13' &&
      capped[9].tag === 'v0.18.5.4' &&
      JSON.stringify(Object.keys(capped[0])) ===
        JSON.stringify(['tag', 'name', 'publishedAt', 'url', 'prerelease', 'channel']),
    'sorted newest-first before slicing, capped at RELEASES_PER_REPO=10, exact keys',
  );
}

/* ══ §2 · mapMilestone ══════════════════════════════════════════════════ */
R.group('§2 · mapMilestone');
{
  const exactMs = {
    number: 7,
    title: 'fcmp++ hf',
    open_issues: 12,
    closed_issues: 30,
    updated_at: '2026-12-16T01:00:00Z',
    due_on: '2027-01-15T00:00:00Z',
    html_url: 'https://github.com/monero-project/monero/milestone/7',
  };
  const paddedUpperMs = {
    ...exactMs,
    number: 8,
    title: '  FCMP++ HF  ',
    due_on: null,
    html_url: 'https://github.com/monero-project/monero/milestone/8',
  };
  const followupMs = {
    number: 9,
    title: 'fcmp++ hf followup',
    open_issues: 4,
    closed_issues: 1,
    updated_at: '2026-12-16T02:00:00Z',
    due_on: null,
    html_url: 'https://github.com/monero-project/monero/milestone/9',
  };

  const msExact = core.mapMilestone([exactMs], 'fcmp++ hf');
  const msCaseTrim = core.mapMilestone([paddedUpperMs], 'fcmp++ hf');
  R.ok(
    msExact !== null &&
      msExact.number === 7 &&
      msCaseTrim !== null &&
      msCaseTrim.number === 8 &&
      msCaseTrim.dueOn === null,
    'exact title match works for "fcmp++ hf" and case-insensitive trimmed "  FCMP++ HF  "',
  );

  const msFollowupOnly = core.mapMilestone([followupMs], 'fcmp++ hf');
  const msFollowupFirst = core.mapMilestone([followupMs, exactMs], 'fcmp++ hf');
  R.ok(
    msFollowupOnly === null && msFollowupFirst?.number === 7,
    '"fcmp++ hf followup" returns null alone and is skipped when both exist',
  );

  R.ok(
    msExact.number === 7 &&
      msExact.title === 'fcmp++ hf' &&
      msExact.openItems === 12 &&
      msExact.closedItems === 30 &&
      msExact.updatedAt === '2026-12-16T01:00:00Z' &&
      msExact.dueOn === '2027-01-15T00:00:00Z' &&
      msExact.url === 'https://github.com/monero-project/monero/milestone/7',
    'number, title, openItems, closedItems, updatedAt, dueOn, url carried accurately',
  );

  const msKeys = Object.keys(msExact);
  R.ok(
    JSON.stringify(msKeys) === JSON.stringify(MILESTONE_KEYS) &&
      !msKeys.some((k) => PERCENT_KEY_RX.test(k)),
    'no percentage/progress/ratio field; Object.keys(ms) strictly matches 7 exact keys',
  );

  const badMsUrls = [
    'http://github.com/monero-project/monero/milestone/7',
    'javascript:alert(1)',
    'https://evil.example/monero-project/monero/milestone/7',
    'https://github.com.evil.example/monero-project/monero/milestone/7',
  ];
  R.ok(
    badMsUrls.every((badUrl) => core.mapMilestone([{ ...exactMs, html_url: badUrl }], 'fcmp++ hf') === null),
    'rejects non-github.com and non-https: milestone URLs',
  );
}

/* ══ §3 · mapMerged ═════════════════════════════════════════════════════ */
R.group('§3 · mapMerged');
{
  const mixedIssues = [
    {
      number: 101,
      title: 'Merged PR 101',
      html_url: 'https://github.com/monero-project/monero/pull/101',
      user: { login: 'moneromooo' },
      pull_request: {
        merged_at: '2026-12-15T10:00:00Z',
        html_url: 'https://github.com/monero-project/monero/pull/101',
      },
    },
    {
      number: 102,
      title: 'Closed unmerged PR 102',
      html_url: 'https://github.com/monero-project/monero/pull/102',
      user: { login: 'dev2' },
      pull_request: {
        merged_at: null,
        html_url: 'https://github.com/monero-project/monero/pull/102',
      },
    },
    {
      number: 103,
      title: 'Plain issue 103',
      html_url: 'https://github.com/monero-project/monero/issues/103',
      user: { login: 'reporter' },
    },
    {
      number: 104,
      title: 'M'.repeat(240),
      html_url: 'https://github.com/monero-project/monero/pull/104',
      user: { login: 'author104' },
      pull_request: { merged_at: '2026-12-14T10:00:00Z' },
    },
    {
      number: 105,
      title: 'Bad host PR',
      html_url: 'https://evil.example/monero-project/monero/pull/105',
      user: { login: 'evil' },
      pull_request: { merged_at: '2026-12-16T01:00:00Z' },
    },
    {
      number: 106,
      title: 'Lookalike host PR',
      html_url: 'https://github.com.evil.example/monero-project/monero/pull/106',
      user: { login: 'evil2' },
      pull_request: { merged_at: '2026-12-16T01:00:00Z' },
    },
    {
      number: 107,
      title: 'HTTP PR',
      html_url: 'http://github.com/monero-project/monero/pull/107',
      user: { login: 'httpuser' },
      pull_request: { merged_at: '2026-12-16T01:00:00Z' },
    },
  ];

  const mapped = core.mapMerged(mixedIssues);
  R.ok(
    mapped.length === 2 &&
      JSON.stringify(Object.keys(mapped[0])) ===
        JSON.stringify(['number', 'title', 'mergedAt', 'url', 'author']) &&
      mapped[0].number === 101 &&
      mapped[0].title === 'Merged PR 101' &&
      mapped[0].mergedAt === '2026-12-15T10:00:00Z' &&
      mapped[0].url === 'https://github.com/monero-project/monero/pull/101' &&
      mapped[0].author === 'moneromooo',
    'merged PR kept with exact { number, title, mergedAt, url, author } shape',
  );
  R.ok(
    !mapped.some((m) => m.number === 102) && !mapped.some((m) => m.number === 103),
    'closed-unmerged PR (merged_at: null) and plain issue (no pull_request) dropped',
  );
  R.ok(
    mapped[1].number === 104 &&
      mapped[1].title.length <= 200 &&
      mapped[1].title.endsWith('…') &&
      !mapped.some((m) => [105, 106, 107].includes(m.number)),
    'title > 200 chars trimmed with ellipsis and non-github.com / non-https URLs dropped',
  );

  // 25 merged PRs where updated_at is reversed relative to merged_at (newest merged_at is LAST in input)
  const unsorted25 = Array.from({ length: 25 }, (_, i) => {
    const mergeDay = String(i + 1).padStart(2, '0');
    const updDay = String(25 - i).padStart(2, '0');
    return {
      number: 200 + i,
      title: `PR #${200 + i}`,
      updated_at: `2026-12-${updDay}T12:00:00Z`,
      html_url: `https://github.com/monero-project/monero/pull/${200 + i}`,
      user: { login: `dev${i}` },
      pull_request: {
        merged_at: `2026-12-${mergeDay}T08:00:00Z`,
      },
    };
  });
  const capped20 = core.mapMerged(unsorted25);
  const mergedDesc = capped20.every(
    (item, idx) => idx === 0 || Date.parse(capped20[idx - 1].mergedAt) >= Date.parse(item.mergedAt),
  );
  R.ok(
    capped20.length === core.MERGED_MAX &&
      core.MERGED_MAX === 20 &&
      mergedDesc &&
      capped20[0].number === 224 &&
      capped20[19].number === 205,
    'sorted newest merge first across > 20 items (sort before slice) and capped at MERGED_MAX=20',
  );
}

/* ══ §4 · Cron (/api/cron/codebase) ═════════════════════════════════════ */
R.group('§4 · Cron (/api/cron/codebase)');
{
  // 1. Auth guards & KV read error
  const rNoSecret = createRouter();
  const resNoSecret = await runCron({
    env: { CRON_SECRET: undefined },
    headers: { authorization: 'Bearer anything' },
    router: rNoSecret,
  });
  R.ok(
    resNoSecret.statusCode === 401 && rNoSecret.calls.length === 0 && rNoSecret.kv.writes === 0,
    'CRON_SECRET unset -> 401 (0 fetches, 0 writes)',
  );

  const rMissingAuth = createRouter();
  const resMissingAuth = await runCron({
    headers: {},
    router: rMissingAuth,
  });
  const rWrongAuth = createRouter();
  const resWrongAuth = await runCron({
    headers: { authorization: 'Bearer wrong-secret' },
    router: rWrongAuth,
  });
  R.ok(
    resMissingAuth.statusCode === 401 &&
      rMissingAuth.calls.length === 0 &&
      rMissingAuth.kv.writes === 0 &&
      resWrongAuth.statusCode === 401 &&
      rWrongAuth.calls.length === 0 &&
      rWrongAuth.kv.writes === 0,
    'missing or wrong Authorization header -> 401 (0 fetches, 0 writes)',
  );

  const rKvErr = createRouter({ kvReadError: true });
  const resKvErr = await runCron({ router: rKvErr });
  R.ok(
    resKvErr.statusCode === 500 && rKvErr.githubCalls === 0 && rKvErr.kv.writes === 0,
    'KV store read HTTP 500 -> 500 (0 GitHub calls, 0 writes)',
  );

  const rKvOdd = createRouter({ kvAnswer: { error: 'ERR' } });
  const resKvOdd = await runCron({ router: rKvOdd });
  R.ok(
    resKvOdd.statusCode === 500 && resKvOdd.json?.error === 'store read failed' && rKvOdd.githubCalls === 0 && rKvOdd.kv.writes === 0,
    'KV store answers {"error":"…"} with a 200 -> 500 store read failed (0 GitHub calls, 0 writes)',
  );

  // 2. Normal run (exactly 4 GitHub calls, GH_HEADERS, blob shape, log line)
  const T0 = Date.UTC(2026, 11, 16, 10, 17, 0);
  const sharedKv = createKvStore();
  const ghRequestsRun1 = [];

  const mainnetFixture1 = [
    {
      tag_name: 'v0.18.5.5',
      name: 'Fluorine Fermi',
      draft: false,
      prerelease: false,
      published_at: '2026-12-07T12:00:00Z',
      html_url: 'https://github.com/monero-project/monero/releases/tag/v0.18.5.5',
    },
    {
      tag_name: 'v0.18.5.6-draft',
      name: 'Draft',
      draft: true,
      prerelease: false,
      published_at: '2026-12-16T00:00:00Z',
      html_url: 'https://github.com/monero-project/monero/releases/tag/v0.18.5.6-draft',
    },
  ];
  const stressnetFixture1 = [
    {
      tag_name: 'fcmp-beta-v3',
      name: 'FCMP++ Beta v3',
      draft: false,
      prerelease: true,
      published_at: '2026-10-05T12:00:00Z',
      html_url: 'https://github.com/seraphis-migration/monero/releases/tag/fcmp-beta-v3',
    },
  ];
  const milestonesFixture1 = [
    {
      number: 99,
      title: 'fcmp++ hf followup',
      open_issues: 5,
      closed_issues: 1,
      updated_at: '2026-12-16T01:00:00Z',
      due_on: null,
      html_url: 'https://github.com/monero-project/monero/milestone/99',
    },
    {
      number: 7,
      title: 'fcmp++ hf',
      open_issues: 12,
      closed_issues: 30,
      updated_at: '2026-12-16T02:00:00Z',
      due_on: null,
      html_url: 'https://github.com/monero-project/monero/milestone/7',
    },
  ];
  const issuesFixture1 = [
    {
      number: 9501,
      title: 'fcmp: verify proof batching',
      html_url: 'https://github.com/monero-project/monero/pull/9501',
      user: { login: 'kayabaNerve' },
      pull_request: { merged_at: '2026-12-15T18:00:00Z' },
    },
    {
      number: 9502,
      title: 'plain milestone issue',
      html_url: 'https://github.com/monero-project/monero/issues/9502',
      user: { login: 'someone' },
    },
  ];

  const rNormal = createRouter({
    kv: sharedKv,
    routes: [
      [
        URL_MAINNET_RELEASES,
        (u, _init, hdrs) => {
          ghRequestsRun1.push({ url: u, headers: hdrs });
          return jsonRes(mainnetFixture1);
        },
      ],
      [
        URL_STRESSNET_RELEASES,
        (u, _init, hdrs) => {
          ghRequestsRun1.push({ url: u, headers: hdrs });
          return jsonRes(stressnetFixture1);
        },
      ],
      [
        URL_MILESTONES,
        (u, _init, hdrs) => {
          ghRequestsRun1.push({ url: u, headers: hdrs });
          return jsonRes(milestonesFixture1);
        },
      ],
      [
        urlMilestoneIssues(7),
        (u, _init, hdrs) => {
          ghRequestsRun1.push({ url: u, headers: hdrs });
          return jsonRes(issuesFixture1);
        },
      ],
    ],
  });

  const resNormal = await runCron({ nowMs: T0, router: rNormal });
  const expectedUrls = [
    URL_MAINNET_RELEASES,
    URL_STRESSNET_RELEASES,
    URL_MILESTONES,
    urlMilestoneIssues(7),
  ];
  const sentHeadersOk =
    ghRequestsRun1.length === 4 &&
    ghRequestsRun1.every(
      (req) =>
        req.headers['user-agent'] === releasesCore.GH_HEADERS['User-Agent'] &&
        req.headers.accept === releasesCore.GH_HEADERS.Accept,
    );
  const blob1 = sharedKv.getJson(core.CODEBASE_KEY);

  R.ok(
    resNormal.statusCode === 200 &&
      resNormal.json?.ok === true &&
      rNormal.githubCalls === 4 &&
      expectedUrls.every((eu) => ghRequestsRun1.some((g) => g.url === eu)) &&
      sentHeadersOk,
    'normal run -> 200, makes exactly 4 expected api.github.com calls with GH_HEADERS',
  );

  const blob1MsKeys = blob1?.milestone ? Object.keys(blob1.milestone) : [];
  R.ok(
    blob1?.v === 1 &&
      blob1?.polledAt === new Date(T0).toISOString() &&
      blob1?.releases?.mainnet?.length === 1 &&
      blob1.releases.mainnet.every((r) => r.channel === 'mainnet' && r.tag === 'v0.18.5.5') &&
      blob1?.releases?.stressnet?.length === 1 &&
      blob1.releases.stressnet.every((r) => r.channel === 'stressnet' && r.tag === 'fcmp-beta-v3') &&
      blob1?.milestone?.number === 7 &&
      JSON.stringify(blob1MsKeys) === JSON.stringify(MILESTONE_KEYS) &&
      !blob1MsKeys.some((k) => PERCENT_KEY_RX.test(k)) &&
      blob1?.merged?.length === 1 &&
      blob1.merged[0].number === 9501,
    'writes xmri:codebase:v1 blob with v:1, polledAt, separated mainnet/stressnet channels, 7-key milestone, merged',
  );

  const LOG_LINE_RX = /^\[codebase\] releases=\d+ milestone=(ok|kept|none) merged=\d+ calls=\d+$/;
  R.ok(
    resNormal.logs.some(
      (l) => LOG_LINE_RX.test(l) && l === '[codebase] releases=2 milestone=ok merged=1 calls=4',
    ),
    'normal run logs "[codebase] releases=2 milestone=ok merged=1 calls=4"',
  );

  // 3. Partial release failure: mainnet 503 keeps stored mainnet, refreshes stressnet
  const kvMainnetFail = createKvStore();
  kvMainnetFail.setJson(core.CODEBASE_KEY, blob1);
  const rMainnetFail = createRouter({
    kv: kvMainnetFail,
    routes: [
      [URL_MAINNET_RELEASES, () => textRes('mainnet down', { ok: false, status: 503 })],
      [
        URL_STRESSNET_RELEASES,
        () =>
          jsonRes([
            {
              tag_name: 'fcmp-beta-v4',
              name: 'FCMP++ Beta v4',
              draft: false,
              prerelease: true,
              published_at: '2026-12-16T09:00:00Z',
              html_url: 'https://github.com/seraphis-migration/monero/releases/tag/fcmp-beta-v4',
            },
          ]),
      ],
      [URL_MILESTONES, () => jsonRes(milestonesFixture1)],
      [urlMilestoneIssues(7), () => jsonRes(issuesFixture1)],
    ],
  });
  const resMainnetFail = await runCron({ nowMs: T0 + 3600_000, router: rMainnetFail });
  const blobMainnetFail = kvMainnetFail.getJson(core.CODEBASE_KEY);
  R.ok(
    resMainnetFail.statusCode === 200 &&
      JSON.stringify(blobMainnetFail?.releases?.mainnet) === JSON.stringify(blob1.releases.mainnet) &&
      blobMainnetFail?.releases?.stressnet?.[0]?.tag === 'fcmp-beta-v4' &&
      blobMainnetFail?.releases?.stressnet?.[0]?.channel === 'stressnet',
    'failed mainnet releases (503) -> 200, keeps stored mainnet list while refreshing stressnet',
  );

  // 4. Partial release failure: stressnet 503 keeps stored stressnet, refreshes mainnet
  const kvStressnetFail = createKvStore();
  kvStressnetFail.setJson(core.CODEBASE_KEY, blob1);
  const rStressnetFail = createRouter({
    kv: kvStressnetFail,
    routes: [
      [
        URL_MAINNET_RELEASES,
        () =>
          jsonRes([
            {
              tag_name: 'v0.18.5.6',
              name: 'Fluorine Fermi Patch',
              draft: false,
              prerelease: false,
              published_at: '2026-12-16T09:30:00Z',
              html_url: 'https://github.com/monero-project/monero/releases/tag/v0.18.5.6',
            },
          ]),
      ],
      [URL_STRESSNET_RELEASES, () => textRes('stressnet down', { ok: false, status: 503 })],
      [URL_MILESTONES, () => jsonRes(milestonesFixture1)],
      [urlMilestoneIssues(7), () => jsonRes(issuesFixture1)],
    ],
  });
  const resStressnetFail = await runCron({ nowMs: T0 + 3600_000, router: rStressnetFail });
  const blobStressnetFail = kvStressnetFail.getJson(core.CODEBASE_KEY);
  R.ok(
    resStressnetFail.statusCode === 200 &&
      JSON.stringify(blobStressnetFail?.releases?.stressnet) === JSON.stringify(blob1.releases.stressnet) &&
      blobStressnetFail?.releases?.mainnet?.[0]?.tag === 'v0.18.5.6' &&
      blobStressnetFail?.releases?.mainnet?.[0]?.channel === 'mainnet',
    'failed stressnet releases (503) -> 200, keeps stored stressnet list while refreshing mainnet',
  );

  // 5. Failed milestone lookup with stored milestone.number -> uses stored number for issues (4 calls, milestone=kept)
  const kvMsFail = createKvStore();
  kvMsFail.setJson(core.CODEBASE_KEY, blob1);
  const rMsFail = createRouter({
    kv: kvMsFail,
    routes: [
      [URL_MAINNET_RELEASES, () => jsonRes(mainnetFixture1)],
      [URL_STRESSNET_RELEASES, () => jsonRes(stressnetFixture1)],
      [URL_MILESTONES, () => textRes('milestones 503', { ok: false, status: 503 })],
      [
        urlMilestoneIssues(7),
        () =>
          jsonRes([
            {
              number: 9510,
              title: 'fcmp: new merged PR',
              html_url: 'https://github.com/monero-project/monero/pull/9510',
              user: { login: 'vtnerd' },
              pull_request: { merged_at: '2026-12-16T10:00:00Z' },
            },
          ]),
      ],
    ],
  });
  const resMsFail = await runCron({ nowMs: T0 + 7200_000, router: rMsFail });
  const blobMsFail = kvMsFail.getJson(core.CODEBASE_KEY);
  R.ok(
    resMsFail.statusCode === 200 &&
      rMsFail.githubCalls === 4 &&
      JSON.stringify(blobMsFail?.milestone) === JSON.stringify(blob1.milestone) &&
      blobMsFail?.merged?.length === 1 &&
      blobMsFail.merged[0].number === 9510 &&
      resMsFail.logs.some(
        (l) => LOG_LINE_RX.test(l) && l === '[codebase] releases=2 milestone=kept merged=1 calls=4',
      ),
    'failed milestone lookup with stored milestone.number -> uses stored number for issues (4 calls, milestone=kept), updates merged',
  );

  // 6. Failed milestone lookup on empty store -> skips issues call (3 calls, milestone=none)
  const kvMsEmptyFail = createKvStore();
  const rMsEmptyFail = createRouter({
    kv: kvMsEmptyFail,
    routes: [
      [URL_MAINNET_RELEASES, () => jsonRes(mainnetFixture1)],
      [URL_STRESSNET_RELEASES, () => jsonRes(stressnetFixture1)],
      [URL_MILESTONES, () => textRes('milestones 503', { ok: false, status: 503 })],
    ],
  });
  const resMsEmptyFail = await runCron({ nowMs: T0 + 7200_000, router: rMsEmptyFail });
  const blobMsEmptyFail = kvMsEmptyFail.getJson(core.CODEBASE_KEY);
  R.ok(
    resMsEmptyFail.statusCode === 200 &&
      rMsEmptyFail.githubCalls === 3 &&
      !rMsEmptyFail.calls.some((c) => c.url.includes('/issues')) &&
      blobMsEmptyFail?.milestone === null &&
      Array.isArray(blobMsEmptyFail?.merged) &&
      blobMsEmptyFail.merged.length === 0 &&
      blobMsEmptyFail?.releases?.mainnet?.length === 1 &&
      resMsEmptyFail.logs.some(
        (l) => LOG_LINE_RX.test(l) && l === '[codebase] releases=2 milestone=none merged=0 calls=3',
      ),
    'failed milestone lookup on empty store -> skips issues call (3 calls, milestone=none), stores succeeded releases',
  );

  // 7. Everything fails -> 500, 0 writes, previously stored blob unchanged + sentinel hygiene
  const SENTINEL_BODY = 'UPSTREAM_GH_SECRET_SENTINEL_987';
  const kvTotalFail = createKvStore();
  kvTotalFail.setJson(core.CODEBASE_KEY, blob1);
  const beforeSnap = kvTotalFail.snapshot();
  const rTotalFail = createRouter({
    kv: kvTotalFail,
    routes: [
      [URL_MAINNET_RELEASES, () => textRes(SENTINEL_BODY, { ok: false, status: 503 })],
      [URL_STRESSNET_RELEASES, () => textRes(SENTINEL_BODY, { ok: false, status: 503 })],
      [URL_MILESTONES, () => textRes(SENTINEL_BODY, { ok: false, status: 503 })],
      [urlMilestoneIssues(7), () => textRes(SENTINEL_BODY, { ok: false, status: 503 })],
    ],
  });
  const resTotalFail = await runCron({ nowMs: T0 + 10800_000, router: rTotalFail });
  R.ok(
    resTotalFail.statusCode === 500 &&
      kvTotalFail.writes === 0 &&
      kvTotalFail.snapshot() === beforeSnap &&
      resTotalFail.logs.some((l) => LOG_LINE_RX.test(l)),
    'everything fails (all GitHub calls 503) -> 500, 0 store writes, previously stored blob unchanged, log shape valid',
  );

  const rPartHygiene = createRouter({
    kv: createKvStore(),
    routes: [
      [URL_MAINNET_RELEASES, () => jsonRes(mainnetFixture1)],
      [URL_STRESSNET_RELEASES, () => textRes(SENTINEL_BODY, { ok: false, status: 503 })],
      [URL_MILESTONES, () => textRes(SENTINEL_BODY, { ok: false, status: 503 })],
    ],
  });
  const resPartHygiene = await runCron({ nowMs: T0 + 14400_000, router: rPartHygiene });
  const allOutputs = [
    resTotalFail.body,
    resPartHygiene.body,
    ...resTotalFail.logs,
    ...resTotalFail.warns,
    ...resTotalFail.errors,
    ...resPartHygiene.logs,
    ...resPartHygiene.warns,
    ...resPartHygiene.errors,
  ];
  R.ok(
    !allOutputs.some((s) => s.includes(SENTINEL_BODY)),
    'sentinel upstream error text never appears in HTTP responses or captured console logs',
  );

  // 8. Brief correction: a 200 [] (empty mapped list) must not replace a non-empty stored list
  //    and counts that source as not recovered (mainnet, stressnet, merged PRs).
  const kvEmptyMainnetPartial = createKvStore();
  kvEmptyMainnetPartial.setJson(core.CODEBASE_KEY, blob1);
  const rEmptyMainnetPartial = createRouter({
    kv: kvEmptyMainnetPartial,
    routes: [
      [URL_MAINNET_RELEASES, () => jsonRes([])],
      [
        URL_STRESSNET_RELEASES,
        () =>
          jsonRes([
            {
              tag_name: 'fcmp-beta-v5',
              name: 'FCMP++ Beta v5',
              draft: false,
              prerelease: true,
              published_at: '2026-12-16T11:00:00Z',
              html_url: 'https://github.com/seraphis-migration/monero/releases/tag/fcmp-beta-v5',
            },
          ]),
      ],
      [URL_MILESTONES, () => jsonRes(milestonesFixture1)],
      [urlMilestoneIssues(7), () => jsonRes(issuesFixture1)],
    ],
  });
  const resEmptyMainnetPartial = await runCron({ nowMs: T0 + 18000_000, router: rEmptyMainnetPartial });
  const blobEmptyMainnetPartial = kvEmptyMainnetPartial.getJson(core.CODEBASE_KEY);

  const kvEmptyMainnetSole = createKvStore();
  kvEmptyMainnetSole.setJson(core.CODEBASE_KEY, blob1);
  const rEmptyMainnetSole = createRouter({
    kv: kvEmptyMainnetSole,
    routes: [
      [URL_MAINNET_RELEASES, () => jsonRes([])],
      [URL_STRESSNET_RELEASES, () => textRes('down', { ok: false, status: 503 })],
      [URL_MILESTONES, () => textRes('down', { ok: false, status: 503 })],
      [urlMilestoneIssues(7), () => textRes('down', { ok: false, status: 503 })],
    ],
  });
  const resEmptyMainnetSole = await runCron({ nowMs: T0 + 18000_000, router: rEmptyMainnetSole });
  R.ok(
    resEmptyMainnetPartial.statusCode === 200 &&
      JSON.stringify(blobEmptyMainnetPartial?.releases?.mainnet) === JSON.stringify(blob1.releases.mainnet) &&
      blobEmptyMainnetPartial?.releases?.stressnet?.[0]?.tag === 'fcmp-beta-v5' &&
      resEmptyMainnetSole.statusCode === 500 &&
      kvEmptyMainnetSole.writes === 0,
    '200 [] for mainnet releases keeps stored mainnet list and counts mainnet as not recovered (500/0 writes if sole 200)',
  );

  const kvEmptyStressPartial = createKvStore();
  kvEmptyStressPartial.setJson(core.CODEBASE_KEY, blob1);
  const rEmptyStressPartial = createRouter({
    kv: kvEmptyStressPartial,
    routes: [
      [URL_MAINNET_RELEASES, () => jsonRes(mainnetFixture1)],
      [URL_STRESSNET_RELEASES, () => jsonRes([])],
      [URL_MILESTONES, () => jsonRes(milestonesFixture1)],
      [urlMilestoneIssues(7), () => jsonRes(issuesFixture1)],
    ],
  });
  const resEmptyStressPartial = await runCron({ nowMs: T0 + 21600_000, router: rEmptyStressPartial });
  const blobEmptyStressPartial = kvEmptyStressPartial.getJson(core.CODEBASE_KEY);

  const kvEmptyStressSole = createKvStore();
  kvEmptyStressSole.setJson(core.CODEBASE_KEY, blob1);
  const rEmptyStressSole = createRouter({
    kv: kvEmptyStressSole,
    routes: [
      [URL_MAINNET_RELEASES, () => textRes('down', { ok: false, status: 503 })],
      [URL_STRESSNET_RELEASES, () => jsonRes([])],
      [URL_MILESTONES, () => textRes('down', { ok: false, status: 503 })],
      [urlMilestoneIssues(7), () => textRes('down', { ok: false, status: 503 })],
    ],
  });
  const resEmptyStressSole = await runCron({ nowMs: T0 + 21600_000, router: rEmptyStressSole });
  R.ok(
    resEmptyStressPartial.statusCode === 200 &&
      JSON.stringify(blobEmptyStressPartial?.releases?.stressnet) === JSON.stringify(blob1.releases.stressnet) &&
      resEmptyStressSole.statusCode === 500 &&
      kvEmptyStressSole.writes === 0,
    '200 [] for stressnet releases keeps stored stressnet list and counts stressnet as not recovered (500/0 writes if sole 200)',
  );

  const kvEmptyIssuesPartial = createKvStore();
  kvEmptyIssuesPartial.setJson(core.CODEBASE_KEY, blob1);
  const rEmptyIssuesPartial = createRouter({
    kv: kvEmptyIssuesPartial,
    routes: [
      [URL_MAINNET_RELEASES, () => jsonRes(mainnetFixture1)],
      [URL_STRESSNET_RELEASES, () => jsonRes(stressnetFixture1)],
      [URL_MILESTONES, () => jsonRes(milestonesFixture1)],
      [urlMilestoneIssues(7), () => jsonRes([])],
    ],
  });
  const resEmptyIssuesPartial = await runCron({ nowMs: T0 + 25200_000, router: rEmptyIssuesPartial });
  const blobEmptyIssuesPartial = kvEmptyIssuesPartial.getJson(core.CODEBASE_KEY);

  const kvEmptyIssuesSole = createKvStore();
  kvEmptyIssuesSole.setJson(core.CODEBASE_KEY, blob1);
  const rEmptyIssuesSole = createRouter({
    kv: kvEmptyIssuesSole,
    routes: [
      [URL_MAINNET_RELEASES, () => textRes('down', { ok: false, status: 503 })],
      [URL_STRESSNET_RELEASES, () => textRes('down', { ok: false, status: 503 })],
      [URL_MILESTONES, () => textRes('down', { ok: false, status: 503 })],
      [urlMilestoneIssues(7), () => jsonRes([])],
    ],
  });
  const resEmptyIssuesSole = await runCron({ nowMs: T0 + 25200_000, router: rEmptyIssuesSole });
  R.ok(
    resEmptyIssuesPartial.statusCode === 200 &&
      JSON.stringify(blobEmptyIssuesPartial?.merged) === JSON.stringify(blob1.merged) &&
      resEmptyIssuesSole.statusCode === 500 &&
      kvEmptyIssuesSole.writes === 0,
    '200 [] for issues keeps stored merged list and counts merged as not recovered (500/0 writes if sole 200)',
  );
}

/* ══ §5 · Serving (/api/feeds?src=codebase) ═════════════════════════════ */
R.group('§5 · Serving (/api/feeds?src=codebase)');
{
  let servingGithubCalls = 0;
  const polledAt = '2026-12-16T10:17:00.000Z';
  const kvServe = createKvStore();
  kvServe.setJson(core.CODEBASE_KEY, {
    v: 1,
    polledAt,
    releases: {
      mainnet: [
        {
          tag: 'v0.18.5.5',
          name: 'Fluorine Fermi',
          publishedAt: '2026-12-07T12:00:00Z',
          url: 'https://github.com/monero-project/monero/releases/tag/v0.18.5.5',
          prerelease: false,
          channel: 'mainnet',
        },
      ],
      stressnet: [
        {
          tag: 'fcmp-beta-v3',
          name: 'FCMP++ Beta v3',
          publishedAt: '2026-10-05T12:00:00Z',
          url: 'https://github.com/seraphis-migration/monero/releases/tag/fcmp-beta-v3',
          prerelease: true,
          channel: 'stressnet',
        },
      ],
    },
    milestone: {
      number: 7,
      title: 'fcmp++ hf',
      openItems: 12,
      closedItems: 30,
      updatedAt: '2026-12-16T02:00:00Z',
      dueOn: null,
      url: 'https://github.com/monero-project/monero/milestone/7',
    },
    merged: [
      {
        number: 9501,
        title: 'fcmp: verify proof batching',
        mergedAt: '2026-12-15T18:00:00Z',
        url: 'https://github.com/monero-project/monero/pull/9501',
        author: 'kayabaNerve',
      },
    ],
  });

  const makeServingRouter = (opts = {}) =>
    createRouter({
      kv: kvServe,
      forbidGithub: true,
      onGithubHit: () => {
        servingGithubCalls++;
      },
      ...opts,
    });

  // 1. Live store
  const rLive = makeServingRouter();
  const live = await runFeeds({ url: '/api/feeds?src=codebase', query: { src: 'codebase' }, router: rLive });
  const liveMsKeys = live.json?.milestone ? Object.keys(live.json.milestone) : [];
  R.ok(
    live.statusCode === 200 &&
      live.headers['cache-control'] === 's-maxage=300, stale-while-revalidate=3600' &&
      live.json?.source === 'codebase' &&
      live.json?.status === 'live' &&
      live.json?.polledAt === polledAt &&
      live.json?.releases?.mainnet?.length === 1 &&
      live.json.releases.mainnet.every((r) => r.channel === 'mainnet' && r.tag === 'v0.18.5.5') &&
      live.json?.releases?.stressnet?.length === 1 &&
      live.json.releases.stressnet.every((r) => r.channel === 'stressnet' && r.tag === 'fcmp-beta-v3') &&
      JSON.stringify(liveMsKeys) === JSON.stringify(MILESTONE_KEYS) &&
      !liveMsKeys.some((k) => PERCENT_KEY_RX.test(k)) &&
      live.json?.merged?.length === 1 &&
      live.json.merged[0].number === 9501 &&
      rLive.githubCalls === 0,
    'live store -> 200 live envelope, Cache-Control 300/3600, stressnet separate from mainnet, no percentage field, 0 GitHub calls',
  );

  // 2. Empty, unconfigured, error store -> degraded 200 unavailable, s-maxage=30
  const kvEmpty = createKvStore();
  const rEmpty = createRouter({
    kv: kvEmpty,
    forbidGithub: true,
    onGithubHit: () => {
      servingGithubCalls++;
    },
  });
  const resEmpty = await runFeeds({ router: rEmpty });
  const resUnconf = await runFeeds({
    env: { KV_REST_API_URL: undefined, KV_REST_API_READ_ONLY_TOKEN: undefined, KV_REST_API_TOKEN: undefined },
    router: makeServingRouter(),
  });
  const resErr = await runFeeds({
    router: makeServingRouter({ kvReadError: true }),
  });
  for (const [label, res] of [
    ['empty store', resEmpty],
    ['unconfigured store', resUnconf],
    ['error store', resErr],
  ]) {
    R.ok(
      res.statusCode === 200 &&
        res.headers['cache-control'] === 's-maxage=30' &&
        JSON.stringify(res.json) ===
          JSON.stringify({ source: 'codebase', status: 'unavailable', polledAt: null }),
      `${label} -> degraded 200 { source: "codebase", status: "unavailable", polledAt: null }, s-maxage=30`,
    );
  }

  // 3. Unknown query keys -> 400 { error: "unknown parameter" }, 0 fetches (0 KV + 0 GitHub)
  const rBadFoo = makeServingRouter();
  const resBadFoo = await runFeeds({
    url: '/api/feeds?src=codebase&foo=1',
    query: { src: 'codebase', foo: '1' },
    router: rBadFoo,
  });
  const rBadN = makeServingRouter();
  const resBadN = await runFeeds({
    url: '/api/feeds?src=codebase&n=5',
    query: { src: 'codebase', n: '5' },
    router: rBadN,
  });
  R.ok(
    resBadFoo.statusCode === 400 &&
      resBadFoo.json?.error === 'unknown parameter' &&
      rBadFoo.calls.length === 0 &&
      resBadN.statusCode === 400 &&
      resBadN.json?.error === 'unknown parameter' &&
      rBadN.calls.length === 0,
    'unknown query key (?src=codebase&foo=1 and ?src=codebase&n=5) -> 400 { error: "unknown parameter" }, 0 fetches',
  );

  // 4. Non-vacuity check: KV stub calls were actually exercised and 0 GitHub calls across entire serving section
  const totalKvReads = kvServe.reads + kvEmpty.reads;
  R.ok(
    totalKvReads > 0 && servingGithubCalls === 0,
    `non-vacuity: KV stub reads recorded (${totalKvReads} > 0) and 0 calls to api.github.com across serving section`,
  );
}

process.exit(R.finish());
