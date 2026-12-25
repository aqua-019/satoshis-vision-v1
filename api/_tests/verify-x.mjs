#!/usr/bin/env node
/**
 * verify-x.mjs — offline verification gate for the X feed pipeline:
 *   api/_x-core.js, api/cron/x.js, and the src=x / src=xavatar paths of api/feeds.js.
 *
 * Run: node api/_tests/verify-x.mjs
 *
 * Strictly offline: replaces globalThis.fetch with a deterministic router that
 * throws immediately on any unstubbed URL, and mocks Upstash KV in memory.
 */

import { createRequire } from 'node:module';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeReporter } from '../../app/verify-reporter.mjs';

const require = createRequire(import.meta.url);
const { boundedBuffer } = require('../_bounded.js');
const core = require('../_x-core.js');
const cronHandler = require('../cron/x.js');
const feedsHandler = require('../feeds.js');

const __dirname = dirname(fileURLToPath(import.meta.url));
const API_DIR = resolve(__dirname, '..');
const REPO_ROOT = resolve(API_DIR, '..');

const R = makeReporter('verify-x');

const KV_URL = 'https://kv.stub.upstash.local';
const KV_WRITE_TOKEN = 'stub-kv-write-token';
const KV_READ_TOKEN = 'stub-kv-read-token';
const CRON_SECRET_VAL = 'stub-cron-secret-value';
const X_TOKEN_VAL = 'stub-x-bearer-token';

const realFetch = globalThis.fetch;
const realConsoleLog = console.log;
const realConsoleWarn = console.warn;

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
  };
}

function bytesRes(buf, { ok = true, status = 200, contentType = 'image/png', url = '' } = {}) {
  const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
  return {
    ok,
    status,
    url,
    headers: new Headers({ 'content-type': contentType }),
    arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength),
  };
}

function streamRes(chunks, { ok = true, status = 200, contentType = 'image/jpeg', url = '' } = {}) {
  const body = new ReadableStream({
    start(controller) {
      for (const ch of chunks) {
        controller.enqueue(Buffer.isBuffer(ch) ? new Uint8Array(ch) : new Uint8Array(Buffer.from(ch)));
      }
      controller.close();
    },
  });
  return {
    ok,
    status,
    url,
    headers: new Headers({ 'content-type': contentType }),
    body,
  };
}

function createRouter({
  kv = createKvStore(),
  kvReadError = false,
  kvAnswer = null, // what a read is answered with, by a 200, in place of the value
  kvWriteError = false,
  routes = [],
  forbidXApi = false,
  onXApiHit = null,
} = {}) {
  const calls = [];
  let xApiHits = 0;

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
    calls.push({ url: u, method: init?.method || 'GET', redirect: init?.redirect, headers: headersObj });

    if (u.startsWith(`${KV_URL}/get/`)) {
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
    if (hostname === 'api.x.com') {
      xApiHits++;
      if (onXApiHit) onXApiHit(u);
      if (forbidXApi) {
        throw new Error(`FORBIDDEN api.x.com fetch: ${u}`);
      }
    }

    for (const [matcher, responder] of routes) {
      const matched =
        typeof matcher === 'string'
          ? u.includes(matcher)
          : matcher instanceof RegExp
            ? matcher.test(u)
            : matcher(u, init);
      if (matched) return responder(u, init, headersObj);
    }

    throw new Error(`unstubbed fetch: ${u}`);
  }

  return {
    kv,
    calls,
    get xApiHits() {
      return xApiHits;
    },
    stubFetch,
  };
}

const ENV_KEYS = [
  'CRON_SECRET',
  'X_BEARER_TOKEN',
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
  nowMs = Date.UTC(2026, 11, 16, 10, 0, 0),
  env = {},
  router,
} = {}) {
  const savedEnv = saveEnv();
  const logs = [];
  const warns = [];
  const req = mkReq({ method: 'GET', url: '/api/cron/x', headers });
  const res = mkRes();
  const defaultEnv = {
    CRON_SECRET: CRON_SECRET_VAL,
    X_BEARER_TOKEN: X_TOKEN_VAL,
    KV_REST_API_URL: KV_URL,
    KV_REST_API_TOKEN: KV_WRITE_TOKEN,
    KV_REST_API_READ_ONLY_TOKEN: undefined,
  };
  applyEnv({ ...defaultEnv, ...env });
  globalThis.fetch = router.stubFetch;
  console.log = (...args) => logs.push(args.map(String).join(' '));
  console.warn = (...args) => warns.push(args.map(String).join(' '));
  try {
    await cronHandler.runCronX(req, res, { nowMs });
  } finally {
    console.log = realConsoleLog;
    console.warn = realConsoleWarn;
    globalThis.fetch = realFetch;
    restoreEnv(savedEnv);
  }
  let json = null;
  try {
    json = JSON.parse(res.rec.body);
  } catch (_) {
    json = null;
  }
  return { ...res.rec, json, logs, warns };
}

async function runFeeds({
  url = '/api/feeds?src=x',
  query = { src: 'x' },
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
    X_BEARER_TOKEN: undefined,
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

const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01, 0x02, 0x03]);
const WEBP_BYTES = Buffer.from([0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);

/* ══ §1 · isFinal ══════════════════════════════════════════════════════ */
R.group('§1 · isFinal');
{
  const nowMs = Date.UTC(2026, 11, 16, 12, 0, 0);
  const pastIso = new Date(nowMs - 1000).toISOString();
  const futureIso = new Date(nowMs + 60_000).toISOString();
  const oldCreatedIso = new Date(nowMs - 120 * 60_000).toISOString();
  const ago66mIso = new Date(nowMs - 66 * 60_000).toISOString();
  const ago64mIso = new Date(nowMs - 64 * 60_000).toISOString();

  R.ok(
    core.isFinal({ created_at: nowMs, edit_controls: { editable_until: pastIso } }, nowMs) === true,
    'editable_until in past -> true',
  );
  R.ok(
    core.isFinal({ created_at: oldCreatedIso, edit_controls: { editable_until: futureIso } }, nowMs) === false,
    'editable_until in future -> false even if created_at > 65m ago',
  );
  R.ok(
    core.isFinal({ created_at: ago66mIso }, nowMs) === true,
    'no edit_controls, created_at 66 min ago -> true',
  );
  R.ok(
    core.isFinal({ created_at: ago64mIso }, nowMs) === false,
    'no edit_controls, created_at 64 min ago -> false',
  );
  R.ok(
    core.isFinal({ created_at: ago66mIso, edit_controls: {} }, nowMs) === true &&
      core.isFinal({ created_at: ago66mIso, edit_controls: { editable_until: 'not-a-date' } }, nowMs) === true,
    'edit_controls without parseable editable_until, created_at 66 min ago -> true (fallback to 65m)',
  );
  R.ok(
    core.isFinal({ created_at: ago64mIso, edit_controls: {} }, nowMs) === false &&
      core.isFinal({ created_at: ago64mIso, edit_controls: { editable_until: 'not-a-date' } }, nowMs) === false,
    'edit_controls without parseable editable_until, created_at 64 min ago -> false (fallback to 65m)',
  );
}

/* ══ §2 · mapPost & assertAccountsCap ══════════════════════════════════ */
R.group('§2 · mapPost & assertAccountsCap');
{
  const longText = 'A'.repeat(600);
  const noteEntities = { urls: [{ url: 'https://t.co/abc', expanded_url: 'https://getmonero.org' }] };
  const mappedLong = core.mapPost(
    {
      id: '1900000000000000101',
      text: 'Short truncated preview...',
      created_at: '2026-12-16T09:00:00Z',
      entities: { urls: [] },
      note_tweet: { text: longText, entities: noteEntities },
    },
    'monero',
  );
  R.ok(
    mappedLong !== null && mappedLong.text === longText && mappedLong.text.length === 600,
    '600-character note_tweet.text stays exact 600 characters unaltered',
  );
  R.ok(
    JSON.stringify(mappedLong?.entities) === JSON.stringify(noteEntities),
    'note_tweet.entities kept intact',
  );
  R.ok(
    mappedLong?.url === 'https://x.com/monero/status/1900000000000000101',
    'url equals https://x.com/<username>/status/<id>',
  );

  const plainEntities = { hashtags: [{ tag: 'Monero' }] };
  const mappedPlain = core.mapPost(
    {
      id: '1900000000000000102',
      text: 'Standard tweet #Monero',
      created_at: '2026-12-16T09:05:00Z',
      entities: plainEntities,
    },
    'MoneroResearchL',
  );
  R.ok(
    JSON.stringify(mappedPlain?.entities) === JSON.stringify(plainEntities) &&
      mappedPlain?.url === 'https://x.com/MoneroResearchL/status/1900000000000000102',
    'fallback entities kept intact and url uses exact username',
  );

  for (const badId of ['abc', '', '123x']) {
    R.ok(
      core.mapPost({ id: badId, text: 'hello', created_at: '2026-12-16T09:00:00Z' }, 'monero') === null,
      `non-numeric id ${JSON.stringify(badId)} dropped (null)`,
    );
  }

  let threwOn11 = false;
  try {
    core.assertAccountsCap(Array.from({ length: 11 }, (_, i) => `acct${i}`));
  } catch (_) {
    threwOn11 = true;
  }
  let okOn10 = true;
  try {
    core.assertAccountsCap(Array.from({ length: 10 }, (_, i) => `acct${i}`));
  } catch (_) {
    okOn10 = false;
  }
  R.ok(threwOn11 && okOn10, 'assertAccountsCap allows <= 10 accounts and throws when > 10');
}

/* ══ §3 · Cron guard ═══════════════════════════════════════════════════ */
R.group('§3 · Cron guard');
{
  const rNoSecret = createRouter();
  const resNoSecret = await runCron({
    env: { CRON_SECRET: undefined },
    headers: { authorization: 'Bearer anything' },
    router: rNoSecret,
  });
  R.ok(
    resNoSecret.statusCode === 401 && rNoSecret.calls.length === 0 && rNoSecret.kv.writes === 0,
    'no CRON_SECRET env -> 401 (0 fetches, 0 store writes)',
  );

  const rWrong = createRouter();
  const resWrong = await runCron({
    headers: { authorization: 'Bearer wrong-secret' },
    router: rWrong,
  });
  R.ok(
    resWrong.statusCode === 401 && rWrong.calls.length === 0 && rWrong.kv.writes === 0,
    'wrong Authorization secret -> 401 (0 fetches, 0 store writes)',
  );

  const rNoToken = createRouter();
  const resNoToken = await runCron({
    env: { X_BEARER_TOKEN: undefined },
    router: rNoToken,
  });
  R.ok(
    resNoToken.statusCode === 200 &&
      resNoToken.json?.ok === true &&
      resNoToken.json?.skipped === 'X_BEARER_TOKEN is not set' &&
      rNoToken.calls.length === 0 &&
      rNoToken.kv.writes === 0,
    'valid secret, no X_BEARER_TOKEN -> 200 skipped, 0 fetches, 0 store writes',
  );

  const rKvErr = createRouter({ kvReadError: true });
  const resKvErr = await runCron({ router: rKvErr });
  R.ok(
    resKvErr.statusCode === 500 && rKvErr.xApiHits === 0 && rKvErr.kv.writes === 0,
    'valid secret + token, KV store read error (HTTP 500) -> 500, 0 X calls, 0 store writes',
  );

  const rKvOdd = createRouter({ kvAnswer: { error: 'ERR' } });
  const resKvOdd = await runCron({ router: rKvOdd });
  R.ok(
    resKvOdd.statusCode === 500 && resKvOdd.json?.error === 'store read failed' && rKvOdd.xApiHits === 0 && rKvOdd.kv.writes === 0,
    'valid secret + token, KV store answers {"error":"…"} with a 200 -> 500 store read failed, 0 X calls, 0 store writes',
  );
}

/* ══ §4 & §5 · First run & Second run (plus mergePosts) ════════════════ */
const T0 = Date.UTC(2026, 11, 16, 10, 0, 0);
const sharedKv = createKvStore();
let run1SinceMonero = null;

R.group('§4 · First run');
{
  const avatarAuthHeaders = [];
  const timelineUrls = [];
  const usersByUrls = [];
  const recheckUrls = [];

  const r1 = createRouter({
    kv: sharedKv,
    routes: [
      [
        '/2/users/by',
        (u) => {
          usersByUrls.push(u);
          return jsonRes({
            data: [
              {
                id: '101',
                username: 'monero',
                name: 'Monero',
                profile_image_url: 'https://pbs.twimg.com/profile_images/101/avatar.png',
              },
              {
                id: '102',
                username: 'MoneroResearchL',
                name: 'Monero Research Lab',
                profile_image_url: 'https://pbs.twimg.com/profile_images/102/avatar.webp',
              },
            ],
          });
        },
      ],
      [
        'https://pbs.twimg.com/profile_images/101/avatar.png',
        (_u, _init, hdrs) => {
          avatarAuthHeaders.push(hdrs.authorization || null);
          return bytesRes(PNG_BYTES, { contentType: 'image/png' });
        },
      ],
      [
        'https://pbs.twimg.com/profile_images/102/avatar.webp',
        (_u, _init, hdrs) => {
          avatarAuthHeaders.push(hdrs.authorization || null);
          return bytesRes(WEBP_BYTES, { contentType: 'image/webp' });
        },
      ],
      [
        '/2/tweets?',
        (u) => {
          recheckUrls.push(u);
          return jsonRes({ data: [] });
        },
      ],
      [
        '/2/users/101/tweets',
        (u) => {
          timelineUrls.push(u);
          return jsonRes({
            data: [
              {
                id: '2000',
                text: 'Pending newest post',
                created_at: new Date(T0 - 5 * 60_000).toISOString(),
                edit_controls: { editable_until: new Date(T0 + 30 * 60_000).toISOString() },
              },
              {
                id: '1500',
                text: 'Final post 1500',
                created_at: new Date(T0 - 90 * 60_000).toISOString(),
                edit_controls: { editable_until: new Date(T0 - 60 * 60_000).toISOString() },
              },
              {
                id: '1200',
                text: 'Final post 1200',
                created_at: new Date(T0 - 120 * 60_000).toISOString(),
              },
            ],
          });
        },
      ],
      [
        '/2/users/102/tweets',
        (u) => {
          timelineUrls.push(u);
          return jsonRes({
            data: [
              {
                id: '1400',
                text: 'MRL final post 1400',
                created_at: new Date(T0 - 80 * 60_000).toISOString(),
                edit_controls: { editable_until: new Date(T0 - 50 * 60_000).toISOString() },
              },
            ],
          });
        },
      ],
    ],
  });

  const res1 = await runCron({ nowMs: T0, router: r1 });
  R.ok(res1.statusCode === 200 && res1.json?.ok === true, 'first run returns 200 ok');
  R.ok(usersByUrls.length === 1, 'empty KV store -> exactly 1 users/by call');
  R.ok(
    avatarAuthHeaders.length === 2 && avatarAuthHeaders.every((h) => h === null),
    '2 avatar fetches to pbs.twimg.com with NO Authorization header',
  );
  R.ok(recheckUrls.length === 0, '0 /2/tweets recheck calls on first run');

  const tlParamsOk =
    timelineUrls.length === 2 &&
    timelineUrls.every((u) => {
      const sp = new URL(u).searchParams;
      return (
        sp.get('max_results') === '5' &&
        sp.get('exclude') === 'replies,retweets' &&
        sp.get('tweet.fields') === 'created_at,entities,note_tweet,edit_controls' &&
        !sp.has('since_id') &&
        !sp.has('expansions')
      );
    });
  R.ok(
    tlParamsOk,
    '2 timeline calls with max_results=5, exclude=replies,retweets, tweet.fields, NO since_id, NO expansions',
  );

  const blob1 = sharedKv.getJson(core.X_FEED_KEY);
  const storedIds1 = (blob1?.posts || []).map((p) => p.id);
  run1SinceMonero = blob1?.accounts?.monero?.sinceId;
  R.ok(
    !storedIds1.includes('2000') &&
      JSON.stringify(storedIds1) === JSON.stringify(['1500', '1400', '1200']),
    'only final posts stored; pending post 2000 excluded',
  );
  R.ok(
    run1SinceMonero === '1500' && blob1?.accounts?.MoneroResearchL?.sinceId === '1400',
    'sinceId equals newest stored (final) id (1500), NOT newer pending id (2000)',
  );
  R.ok(
    blob1?.v === 1 &&
      typeof blob1.polledAt === 'string' &&
      blob1.accounts &&
      Array.isArray(blob1.posts) &&
      blob1.lastRecheckDay === '2026-12-16' &&
      blob1.usage?.day === '2026-12-16',
    'stored blob has v: 1, polledAt, accounts, posts, lastRecheckDay, usage',
  );
}

R.group('§5 · Second run & mergePosts');
{
  const T1 = T0 + 70 * 60_000; // same UTC day, 70m later so post 2000 is now final
  const usersByUrls = [];
  const avatarUrls = [];
  const recheckUrls = [];
  const timelineUrls = [];

  const r2 = createRouter({
    kv: sharedKv,
    routes: [
      ['/2/users/by', (u) => { usersByUrls.push(u); return jsonRes({ data: [] }); }],
      ['pbs.twimg.com', (u) => { avatarUrls.push(u); return bytesRes(PNG_BYTES); }],
      ['/2/tweets?', (u) => { recheckUrls.push(u); return jsonRes({ data: [] }); }],
      [
        '/2/users/101/tweets',
        (u) => {
          timelineUrls.push(u);
          return jsonRes({
            data: [
              {
                id: '2000',
                text: 'Previously pending post 2000 (now final)',
                created_at: new Date(T0 - 5 * 60_000).toISOString(),
                edit_controls: { editable_until: new Date(T0 + 30 * 60_000).toISOString() },
              },
              {
                id: '1500',
                text: 'Final post 1500',
                created_at: new Date(T0 - 90 * 60_000).toISOString(),
                edit_controls: { editable_until: new Date(T0 - 60 * 60_000).toISOString() },
              },
            ],
          });
        },
      ],
      [
        '/2/users/102/tweets',
        (u) => {
          timelineUrls.push(u);
          return jsonRes({
            data: [
              {
                id: '1400',
                text: 'MRL final post 1400',
                created_at: new Date(T0 - 80 * 60_000).toISOString(),
              },
            ],
          });
        },
      ],
    ],
  });

  const res2 = await runCron({ nowMs: T1, router: r2 });
  R.ok(res2.statusCode === 200 && res2.json?.ok === true, 'second run returns 200 ok');
  R.ok(
    usersByUrls.length === 0 && avatarUrls.length === 0 && recheckUrls.length === 0,
    '0 users/by, 0 avatar fetches, 0 /2/tweets calls on same-day second run',
  );

  const tl101 = timelineUrls.find((u) => u.includes('/users/101/'));
  const tl102 = timelineUrls.find((u) => u.includes('/users/102/'));
  R.ok(
    Boolean(tl101) &&
      Boolean(tl102) &&
      new URL(tl101).searchParams.get('max_results') === '20' &&
      new URL(tl101).searchParams.get('since_id') === run1SinceMonero &&
      new URL(tl102).searchParams.get('max_results') === '20' &&
      new URL(tl102).searchParams.get('since_id') === '1400',
    'timeline calls send max_results=20 and since_id=<run1 sinceId>',
  );

  const blob2 = sharedKv.getJson(core.X_FEED_KEY);
  const ids2 = (blob2?.posts || []).map((p) => p.id);
  R.ok(
    JSON.stringify(ids2) === JSON.stringify(['2000', '1500', '1400', '1200']) &&
      blob2?.accounts?.monero?.sinceId === '2000',
    'previously pending post 2000 now stored, sinceId advances to 2000, duplicates never stored',
  );

  // Also verify mergePosts dedupes and sorts BigInt descending capped at DISPLAY_MAX=30
  const bigStored = Array.from({ length: 20 }, (_, i) => ({
    id: String(9007199254740990n + BigInt(i)),
    username: 'monero',
    text: `s${i}`,
    created_at: '2026-12-16T00:00:00Z',
    entities: null,
    url: `https://x.com/monero/status/${9007199254740990n + BigInt(i)}`,
  }));
  const bigIncoming = [
    ...Array.from({ length: 20 }, (_, i) => ({
      id: String(9007199254741005n + BigInt(i)), // overlaps 5 IDs, adds 15 higher BigInt IDs
      username: 'monero',
      text: `in${i}`,
      created_at: '2026-12-16T01:00:00Z',
      entities: null,
      url: `https://x.com/monero/status/${9007199254741005n + BigInt(i)}`,
    })),
  ];
  const merged = core.mergePosts(bigStored, bigIncoming);
  const mergedSet = new Set(merged.map((p) => p.id));
  const sortedOk = merged.every((p, idx) => idx === 0 || BigInt(merged[idx - 1].id) > BigInt(p.id));
  R.ok(
    merged.length === core.DISPLAY_MAX &&
      core.DISPLAY_MAX === 30 &&
      mergedSet.size === 30 &&
      sortedOk &&
      merged[0].id === '9007199254741024',
    'mergePosts dedupes, sorts BigInt descending, and caps at DISPLAY_MAX=30',
  );
}

/* ══ §6 · Re-read (daily) ══════════════════════════════════════════════ */
R.group('§6 · Re-read (daily)');
{
  const T_DAY1 = T0 + 24 * 60 * 60_000; // 2026-12-17
  const recheckCallsDay1 = [];
  const rDay1 = createRouter({
    kv: sharedKv,
    routes: [
      [
        '/2/tweets?',
        (u) => {
          recheckCallsDay1.push(u);
          // Omit '1200' (deleted!), refresh '1500' text
          return jsonRes({
            data: [
              { id: '2000', text: 'Previously pending post 2000 (now final)', created_at: new Date(T0 - 5 * 60_000).toISOString() },
              { id: '1500', text: 'Edited post 1500 refreshed', created_at: new Date(T0 - 90 * 60_000).toISOString() },
              { id: '1400', text: 'MRL final post 1400', created_at: new Date(T0 - 80 * 60_000).toISOString() },
            ],
          });
        },
      ],
      ['/2/users/101/tweets', () => jsonRes({ data: [] })],
      ['/2/users/102/tweets', () => jsonRes({ data: [] })],
    ],
  });

  const resDay1 = await runCron({ nowMs: T_DAY1, router: rDay1 });
  const spRecheck = recheckCallsDay1.length === 1 ? new URL(recheckCallsDay1[0]).searchParams : null;
  R.ok(
    resDay1.statusCode === 200 &&
      recheckCallsDay1.length === 1 &&
      spRecheck?.get('ids') === '2000,1500,1400,1200' &&
      spRecheck?.get('tweet.fields') === 'created_at,entities,note_tweet,edit_controls' &&
      !spRecheck?.has('expansions'),
    'next UTC day (day + 1) runs /2/tweets?ids=...&tweet.fields=... (NO expansions) once',
  );

  const blobDay1 = sharedKv.getJson(core.X_FEED_KEY);
  const p1500 = blobDay1.posts.find((p) => p.id === '1500');
  R.ok(
    !blobDay1.posts.some((p) => p.id === '1200') &&
      p1500?.text === 'Edited post 1500 refreshed' &&
      p1500?.username === 'monero' &&
      blobDay1.lastRecheckDay === '2026-12-17',
    'omitted post 1200 dropped, returned posts keep refreshed fields, lastRecheckDay updated',
  );

  // Second run on same UTC day (day + 1 + 30m) makes 0 /2/tweets calls
  const recheckCallsDay1Again = [];
  const rDay1Again = createRouter({
    kv: sharedKv,
    routes: [
      ['/2/tweets?', (u) => { recheckCallsDay1Again.push(u); return jsonRes({ data: [] }); }],
      ['/2/users/101/tweets', () => jsonRes({ data: [] })],
      ['/2/users/102/tweets', () => jsonRes({ data: [] })],
    ],
  });
  const resDay1Again = await runCron({ nowMs: T_DAY1 + 30 * 60_000, router: rDay1Again });
  R.ok(
    resDay1Again.statusCode === 200 && recheckCallsDay1Again.length === 0,
    'second run on same UTC day makes 0 /2/tweets calls',
  );

  // Failed re-read on day + 2 (503) drops NOTHING and does NOT advance lastRecheckDay
  const T_DAY2 = T0 + 48 * 60 * 60_000; // 2026-12-18
  const rDay2Fail = createRouter({
    kv: sharedKv,
    routes: [
      ['/2/tweets?', () => textRes('service unavailable', { ok: false, status: 503 })],
      ['/2/users/101/tweets', () => jsonRes({ data: [] })],
      ['/2/users/102/tweets', () => jsonRes({ data: [] })],
    ],
  });
  const resDay2Fail = await runCron({ nowMs: T_DAY2, router: rDay2Fail });
  const blobDay2Fail = sharedKv.getJson(core.X_FEED_KEY);
  R.ok(
    resDay2Fail.statusCode === 200 &&
      JSON.stringify(blobDay2Fail.posts.map((p) => p.id)) === JSON.stringify(['2000', '1500', '1400']) &&
      blobDay2Fail.lastRecheckDay === '2026-12-17',
    'failed re-read (HTTP 503) drops nothing and does NOT advance lastRecheckDay',
  );

  // Retry on same day + 2 succeeds
  const recheckCallsDay2Retry = [];
  const rDay2Retry = createRouter({
    kv: sharedKv,
    routes: [
      [
        '/2/tweets?',
        (u) => {
          recheckCallsDay2Retry.push(u);
          return jsonRes({
            data: [
              { id: '2000', text: 'Previously pending post 2000 (now final)', created_at: new Date(T0 - 5 * 60_000).toISOString() },
              { id: '1500', text: 'Edited post 1500 refreshed', created_at: new Date(T0 - 90 * 60_000).toISOString() },
              { id: '1400', text: 'MRL final post 1400', created_at: new Date(T0 - 80 * 60_000).toISOString() },
            ],
          });
        },
      ],
      ['/2/users/101/tweets', () => jsonRes({ data: [] })],
      ['/2/users/102/tweets', () => jsonRes({ data: [] })],
    ],
  });
  const resDay2Retry = await runCron({ nowMs: T_DAY2 + 30 * 60_000, router: rDay2Retry });
  const blobDay2Retry = sharedKv.getJson(core.X_FEED_KEY);
  R.ok(
    resDay2Retry.statusCode === 200 &&
      recheckCallsDay2Retry.length === 1 &&
      blobDay2Retry.lastRecheckDay === '2026-12-18',
    'next run retries /2/tweets and advances lastRecheckDay to 2026-12-18',
  );

  // Empty 200 {} (neither data nor errors) on day + 3 counts as a failed re-read: drops nothing, does NOT advance lastRecheckDay
  const T_DAY3 = T0 + 72 * 60 * 60_000; // 2026-12-19
  const rDay3Empty = createRouter({
    kv: sharedKv,
    routes: [
      ['/2/tweets?', () => jsonRes({})],
      ['/2/users/101/tweets', () => jsonRes({ data: [] })],
      ['/2/users/102/tweets', () => jsonRes({ data: [] })],
    ],
  });
  const resDay3Empty = await runCron({ nowMs: T_DAY3, router: rDay3Empty });
  const blobDay3Empty = sharedKv.getJson(core.X_FEED_KEY);
  R.ok(
    resDay3Empty.statusCode === 200 &&
      JSON.stringify(blobDay3Empty.posts.map((p) => p.id)) === JSON.stringify(['2000', '1500', '1400']) &&
      blobDay3Empty.lastRecheckDay === '2026-12-18',
    'empty 200 {} re-read (neither data nor errors) counts as failed: drops nothing and does NOT advance lastRecheckDay',
  );

  // 200 body with no data whose errors name a stored id (not found / not authorized) still drops that post
  const rDay3Errors = createRouter({
    kv: sharedKv,
    routes: [
      [
        '/2/tweets?',
        () =>
          jsonRes({
            errors: [
              { resource_id: '1400', value: '1400', parameter: 'ids', title: 'Not Found Error' },
            ],
          }),
      ],
      ['/2/users/101/tweets', () => jsonRes({ data: [] })],
      ['/2/users/102/tweets', () => jsonRes({ data: [] })],
    ],
  });
  const resDay3Errors = await runCron({ nowMs: T_DAY3 + 30 * 60_000, router: rDay3Errors });
  const blobDay3Errors = sharedKv.getJson(core.X_FEED_KEY);
  R.ok(
    resDay3Errors.statusCode === 200 &&
      JSON.stringify(blobDay3Errors.posts.map((p) => p.id)) === JSON.stringify(['2000', '1500']) &&
      blobDay3Errors.lastRecheckDay === '2026-12-19',
    '200 re-read with errors naming stored id 1400 (no data) drops 1400 and advances lastRecheckDay',
  );
}

/* ══ §7 · Budget ═══════════════════════════════════════════════════════ */
R.group('§7 · Budget');
{
  const nowMs = Date.UTC(2026, 11, 19, 10, 0, 0);
  const today = core.utcDayKey(nowMs);
  const priorPolledAt = '2026-12-19T08:00:00.000Z';

  // At DAY_POST_CAP (150) with fresh profiles
  const kvPostCap = createKvStore();
  kvPostCap.setJson(core.X_FEED_KEY, {
    v: 1,
    polledAt: priorPolledAt,
    accounts: {
      monero: { id: '101', name: 'Monero', username: 'monero', profileFetchedAt: new Date(nowMs - 3600_000).toISOString(), sinceId: '1500' },
      MoneroResearchL: { id: '102', name: 'MRL', username: 'MoneroResearchL', profileFetchedAt: new Date(nowMs - 3600_000).toISOString(), sinceId: '1400' },
    },
    posts: [{ id: '1500', username: 'monero', created_at: '2026-12-16T00:00:00Z', text: 'hi', entities: null, url: 'https://x.com/monero/status/1500' }],
    lastRecheckDay: today,
    usage: { day: today, posts: core.DAY_POST_CAP, profiles: 0 },
  });
  const rPostCap = createRouter({ kv: kvPostCap });
  const resPostCap = await runCron({ nowMs, router: rPostCap });
  R.ok(
    core.DAY_POST_CAP === 150 &&
      resPostCap.statusCode === 200 &&
      rPostCap.xApiHits === 0 &&
      resPostCap.logs.some((l) => l.includes('[x] daily cap reached')) &&
      kvPostCap.writes === 0 &&
      kvPostCap.getJson(core.X_FEED_KEY).polledAt === priorPolledAt,
    'at DAY_POST_CAP (150) with fresh profiles: 0 X calls, [x] daily cap reached logged, 0 store writes, prior polledAt preserved',
  );

  // At DAY_PROFILE_CAP (4) with stale profiles
  const kvProfCap = createKvStore();
  const staleAt = new Date(nowMs - core.PROFILE_REFRESH_MS - 60_000).toISOString();
  kvProfCap.setJson(core.X_FEED_KEY, {
    v: 1,
    polledAt: priorPolledAt,
    accounts: {
      monero: { id: '101', name: 'Monero', username: 'monero', profileFetchedAt: staleAt, sinceId: '1500' },
      MoneroResearchL: { id: '102', name: 'MRL', username: 'MoneroResearchL', profileFetchedAt: staleAt, sinceId: '1400' },
    },
    posts: [{ id: '1500', username: 'monero', created_at: '2026-12-16T00:00:00Z', text: 'hi', entities: null, url: 'https://x.com/monero/status/1500' }],
    lastRecheckDay: today,
    usage: { day: today, posts: 0, profiles: core.DAY_PROFILE_CAP },
  });
  const usersByCalls = [];
  const rProfCap = createRouter({
    kv: kvProfCap,
    routes: [
      ['/2/users/by', (u) => { usersByCalls.push(u); return jsonRes({ data: [] }); }],
      ['/2/users/101/tweets', () => jsonRes({ data: [] })],
      ['/2/users/102/tweets', () => jsonRes({ data: [] })],
    ],
  });
  const resProfCap = await runCron({ nowMs, router: rProfCap });
  R.ok(
    core.DAY_PROFILE_CAP === 4 &&
      resProfCap.statusCode === 200 &&
      usersByCalls.length === 0 &&
      resProfCap.logs.some((l) => l.includes('[x] daily cap reached')),
    'at DAY_PROFILE_CAP (4) with stale profiles: 0 users/by calls, [x] daily cap reached logged',
  );
}

/* ══ §8 · Avatar guard ═════════════════════════════════════════════════ */
R.group('§8 · Avatar guard');
{
  const nowMs = Date.UTC(2026, 11, 20, 10, 0, 0);
  const today = core.utcDayKey(nowMs);
  const staleAt = new Date(nowMs - core.PROFILE_REFRESH_MS - 60_000).toISOString();
  const freshAt = new Date(nowMs - 1000).toISOString();
  const avatarKeyMonero = core.avatarStoreKey('monero');
  const seededAvatar = {
    mime: 'image/png',
    b64: PNG_BYTES.toString('base64'),
    fetchedAt: '2026-12-10T00:00:00.000Z',
  };

  const hostileCases = [
    {
      label: 'non-allowlisted host https://evil.example/a.png',
      avatarUrl: 'https://evil.example/a.png',
      expectFetch: false,
      routes: [],
    },
    {
      label: 'non-HTTPS http://pbs.twimg.com/a.png',
      avatarUrl: 'http://pbs.twimg.com/a.png',
      expectFetch: false,
      routes: [],
    },
    {
      label: 'wrong Content-Type image/svg+xml',
      avatarUrl: 'https://pbs.twimg.com/profile_images/101/bad.svg',
      expectFetch: true,
      routes: [
        [
          'https://pbs.twimg.com/profile_images/101/bad.svg',
          () => bytesRes(Buffer.from('<svg/>'), { contentType: 'image/svg+xml' }),
        ],
      ],
    },
    {
      label: '> 65536 byte JPEG stream',
      avatarUrl: 'https://pbs.twimg.com/profile_images/101/huge.jpg',
      expectFetch: true,
      routes: [
        [
          'https://pbs.twimg.com/profile_images/101/huge.jpg',
          () => {
            const chunks = Array.from({ length: 5 }, () => Buffer.alloc(14000, 0xff)); // 70,000 bytes
            return streamRes(chunks, { contentType: 'image/jpeg' });
          },
        ],
      ],
    },
    {
      label: 'redirect response refused under redirect: "error"',
      avatarUrl: 'https://pbs.twimg.com/profile_images/101/redir.png',
      expectFetch: true,
      routes: [
        [
          'https://pbs.twimg.com/profile_images/101/redir.png',
          (_u, init) => {
            if (init?.redirect !== 'error') {
              throw new Error('avatar fetch did not pass redirect: "error"');
            }
            const err = new TypeError('fetch failed: unexpected redirect');
            throw err;
          },
        ],
      ],
    },
  ];

  for (const hc of hostileCases) {
    const kvAv = createKvStore();
    kvAv.setJson(avatarKeyMonero, seededAvatar);
    kvAv.setJson(core.X_FEED_KEY, {
      v: 1,
      polledAt: staleAt,
      accounts: {
        monero: { id: '101', name: 'Monero', username: 'monero', profileFetchedAt: staleAt, sinceId: '1500' },
        MoneroResearchL: { id: '102', name: 'MRL', username: 'MoneroResearchL', profileFetchedAt: freshAt, sinceId: '1400' },
      },
      posts: [{ id: '1500', username: 'monero', created_at: '2026-12-16T00:00:00Z', text: 'hi', entities: null, url: 'https://x.com/monero/status/1500' }],
      lastRecheckDay: today,
      usage: { day: today, posts: 0, profiles: 0 },
    });

    let avatarFetched = false;
    const rAv = createRouter({
      kv: kvAv,
      routes: [
        [
          '/2/users/by',
          () =>
            jsonRes({
              data: [
                { id: '101', username: 'monero', name: 'Monero', profile_image_url: hc.avatarUrl },
              ],
            }),
        ],
        ...hc.routes.map(([m, fn]) => [
          m,
          (u, init, hdrs) => {
            avatarFetched = true;
            return fn(u, init, hdrs);
          },
        ]),
        ['/2/users/101/tweets', () => jsonRes({ data: [] })],
        ['/2/users/102/tweets', () => jsonRes({ data: [] })],
      ],
    });

    const resAv = await runCron({ nowMs, router: rAv });
    const afterAvatar = kvAv.getJson(avatarKeyMonero);
    const avCalls = rAv.calls.filter((c) => c.url === hc.avatarUrl);
    const redirectStrict = !hc.expectFetch || (avCalls.length === 1 && avCalls[0].redirect === 'error');
    const preserved =
      (kvAv.writesByKey.get(avatarKeyMonero) || 0) === 0 &&
      afterAvatar?.b64 === seededAvatar.b64 &&
      afterAvatar?.mime === seededAvatar.mime;
    R.ok(
      resAv.statusCode === 200 && preserved && avatarFetched === hc.expectFetch && redirectStrict,
      `avatar guard rejects ${hc.label} and preserves previous valid bytes`,
    );
  }
}

/* ══ §9 · Partial & total failure ══════════════════════════════════════ */
R.group('§9 · Partial & total failure');
{
  const nowMs = Date.UTC(2026, 11, 21, 10, 0, 0);
  const today = core.utcDayKey(nowMs);
  const freshAt = new Date(nowMs - 60_000).toISOString();

  const kvPartial = createKvStore();
  kvPartial.setJson(core.X_FEED_KEY, {
    v: 1,
    polledAt: freshAt,
    accounts: {
      monero: { id: '101', name: 'Monero', username: 'monero', profileFetchedAt: freshAt, sinceId: '1500' },
      MoneroResearchL: { id: '102', name: 'MRL', username: 'MoneroResearchL', profileFetchedAt: freshAt, sinceId: '1400' },
    },
    posts: [
      { id: '1500', username: 'monero', created_at: '2026-12-16T00:00:00Z', text: 'prev monero', entities: null, url: 'https://x.com/monero/status/1500' },
      { id: '1400', username: 'MoneroResearchL', created_at: '2026-12-16T00:00:00Z', text: 'prev mrl', entities: null, url: 'https://x.com/MoneroResearchL/status/1400' },
    ],
    lastRecheckDay: today,
    usage: { day: today, posts: 0, profiles: 0 },
  });

  const rPartial = createRouter({
    kv: kvPartial,
    routes: [
      [
        '/2/users/101/tweets',
        () =>
          jsonRes({
            data: [
              { id: '1600', text: 'new monero post', created_at: new Date(nowMs - 120 * 60_000).toISOString() },
            ],
          }),
      ],
      ['/2/users/102/tweets', () => textRes('upstream 503', { ok: false, status: 503 })],
    ],
  });

  const resPartial = await runCron({ nowMs, router: rPartial });
  const blobPartial = kvPartial.getJson(core.X_FEED_KEY);
  const partialIds = (blobPartial?.posts || []).map((p) => p.id);
  R.ok(
    resPartial.statusCode === 200 &&
      JSON.stringify(partialIds) === JSON.stringify(['1600', '1500', '1400']) &&
      blobPartial.accounts.monero.sinceId === '1600' &&
      blobPartial.accounts.MoneroResearchL.sinceId === '1400',
    'partial failure: succeeding account new posts stored AND failed account previous posts & sinceId kept intact',
  );

  // Total failure: every X call fails -> HTTP 500, 0 store writes, previous blob untouched
  const kvTotal = createKvStore();
  kvTotal.setJson(core.X_FEED_KEY, blobPartial);
  const beforeSnap = kvTotal.snapshot();
  const rTotal = createRouter({
    kv: kvTotal,
    routes: [
      ['/2/users/101/tweets', () => textRes('upstream 503', { ok: false, status: 503 })],
      ['/2/users/102/tweets', () => textRes('upstream 503', { ok: false, status: 503 })],
    ],
  });
  const resTotal = await runCron({ nowMs, router: rTotal });
  R.ok(
    resTotal.statusCode === 500 && kvTotal.writes === 0 && kvTotal.snapshot() === beforeSnap,
    'total failure: every X call fails -> HTTP 500, 0 store writes, previous blob untouched',
  );
}

/* ══ §10 · Secret & body hygiene ═══════════════════════════════════════ */
R.group('§10 · Secret & body hygiene');
{
  const SENTINEL_TOKEN = 'SECRET_X_BEARER_SENTINEL_999';
  const SENTINEL_BODY = 'UPSTREAM_SECRET_LEAK_BODY_888';
  const nowMs = Date.UTC(2026, 11, 22, 10, 0, 0);
  const today = core.utcDayKey(nowMs);
  const freshAt = new Date(nowMs - 60_000).toISOString();

  const kvHygiene = createKvStore();
  kvHygiene.setJson(core.X_FEED_KEY, {
    v: 1,
    polledAt: freshAt,
    accounts: {
      monero: { id: '101', name: 'Monero', username: 'monero', profileFetchedAt: freshAt, sinceId: '1500' },
      MoneroResearchL: { id: '102', name: 'MRL', username: 'MoneroResearchL', profileFetchedAt: freshAt, sinceId: '1400' },
    },
    posts: [{ id: '1500', username: 'monero', created_at: '2026-12-16T00:00:00Z', text: 'hi', entities: null, url: 'https://x.com/monero/status/1500' }],
    lastRecheckDay: '2026-12-21',
    usage: { day: today, posts: 0, profiles: 0 },
  });

  // All-failing run with sentinel body
  const rFailHyg = createRouter({
    kv: kvHygiene,
    routes: [
      ['/2/tweets?', () => textRes(SENTINEL_BODY, { ok: false, status: 503 })],
      ['/2/users/101/tweets', () => textRes(SENTINEL_BODY, { ok: false, status: 503 })],
      ['/2/users/102/tweets', () => textRes(SENTINEL_BODY, { ok: false, status: 503 })],
    ],
  });
  const resFailHyg = await runCron({
    nowMs,
    env: { X_BEARER_TOKEN: SENTINEL_TOKEN },
    router: rFailHyg,
  });

  // Partially-succeeding run with sentinel body on failing call
  const rPartHyg = createRouter({
    kv: kvHygiene,
    routes: [
      ['/2/tweets?', () => textRes(SENTINEL_BODY, { ok: false, status: 503 })],
      [
        '/2/users/101/tweets',
        () =>
          jsonRes({
            data: [{ id: '1700', text: 'clean post', created_at: new Date(nowMs - 120 * 60_000).toISOString() }],
          }),
      ],
      ['/2/users/102/tweets', () => textRes(SENTINEL_BODY, { ok: false, status: 503 })],
    ],
  });
  const resPartHyg = await runCron({
    nowMs,
    env: { X_BEARER_TOKEN: SENTINEL_TOKEN },
    router: rPartHyg,
  });

  const combinedOutputs = [
    resFailHyg.body,
    resPartHyg.body,
    ...resFailHyg.logs,
    ...resFailHyg.warns,
    ...resPartHyg.logs,
    ...resPartHyg.warns,
  ];
  const leaked = combinedOutputs.some(
    (s) => s.includes(SENTINEL_TOKEN) || s.includes(SENTINEL_BODY),
  );
  R.ok(
    !leaked,
    'neither bearer sentinel nor upstream error body sentinel appears in any HTTP response or console output',
  );

  const USAGE_LOG_RX = /^\[x\] posts=\d+ profiles=\d+ day=\d{4}-\d{2}-\d{2} dayPosts=\d+ dayProfiles=\d+$/;
  R.ok(
    resFailHyg.logs.some((l) => USAGE_LOG_RX.test(l)) &&
      resPartHyg.logs.some((l) => USAGE_LOG_RX.test(l)),
    'mandatory [x] posts=... profiles=... day=... dayPosts=... dayProfiles=... log line format matches',
  );
}

/* ══ §11 · Serving (/api/feeds) ════════════════════════════════════════ */
R.group('§11 · Serving (/api/feeds)');
{
  let servingXApiCalls = 0;
  const kvServe = createKvStore();
  const polledAt = '2026-12-16T12:00:00.000Z';

  // Seed 30 posts (15 monero, 15 MoneroResearchL), unsorted on purpose to prove newest-first sort
  const seededPosts = [];
  for (let i = 1; i <= 30; i++) {
    const isMonero = i % 2 === 1;
    const username = isMonero ? 'monero' : 'MoneroResearchL';
    const id = String(5000 + i);
    seededPosts.push({
      id,
      username,
      created_at: `2026-12-16T10:${String(i).padStart(2, '0')}:00Z`,
      text: `Post ${id} from ${username}`,
      entities: isMonero ? { hashtags: [{ tag: 'Monero' }] } : null,
      url: `https://x.com/${username}/status/${id}`,
    });
  }
  kvServe.setJson(core.X_FEED_KEY, {
    v: 1,
    polledAt,
    accounts: {
      monero: { id: '101', name: 'Monero', username: 'monero', profileFetchedAt: polledAt, sinceId: '5029' },
      MoneroResearchL: { id: '102', name: 'Monero Research Lab', username: 'MoneroResearchL', profileFetchedAt: polledAt, sinceId: '5030' },
    },
    posts: seededPosts,
    lastRecheckDay: '2026-12-16',
    usage: { day: '2026-12-16', posts: 30, profiles: 2 },
  });
  kvServe.setJson(core.avatarStoreKey('monero'), {
    mime: 'image/png',
    b64: PNG_BYTES.toString('base64'),
    fetchedAt: polledAt,
  });

  const makeServingRouter = (opts = {}) =>
    createRouter({
      kv: kvServe,
      forbidXApi: true,
      onXApiHit: () => {
        servingXApiCalls++;
      },
      ...opts,
    });

  // Live store
  const rLive = makeServingRouter();
  const live = await runFeeds({ url: '/api/feeds?src=x', query: { src: 'x' }, router: rLive });
  R.ok(
    live.statusCode === 200 &&
      live.headers['cache-control'] === 's-maxage=60, stale-while-revalidate=600' &&
      live.json?.source === 'x' &&
      live.json?.status === 'live' &&
      live.json?.polledAt === polledAt,
    'src=x live store -> 200, Cache-Control, { source: "x", status: "live", polledAt }',
  );
  R.ok(
    JSON.stringify(live.json?.accounts) ===
      JSON.stringify([
        { username: 'monero', name: 'Monero', avatar: '/api/feeds?src=xavatar&handle=monero' },
        { username: 'MoneroResearchL', name: 'Monero Research Lab', avatar: '/api/feeds?src=xavatar&handle=moneroresearchl' },
      ]),
    'src=x live store accounts shape matches exact contract',
  );
  R.ok(
    Array.isArray(live.json?.items) &&
      live.json.items.length === 10 &&
      live.json.items[0].id === '5030' &&
      live.json.items[9].id === '5021' &&
      JSON.stringify(Object.keys(live.json.items[0])) ===
        JSON.stringify(['id', 'username', 'created_at', 'text', 'entities', 'url']),
    'src=x default n=10, newest-first ordering, exact item keys',
  );

  // Handle filtering (in small letters, the one way to write it) & n parameter (1..30)
  const rHandle = await runFeeds({
    url: '/api/feeds?src=x&handle=moneroresearchl',
    query: { src: 'x', handle: 'moneroresearchl' },
    router: makeServingRouter(),
  });
  const rHandle3 = await runFeeds({
    url: '/api/feeds?src=x&handle=moneroresearchl&n=3',
    query: { src: 'x', handle: 'moneroresearchl', n: '3' },
    router: makeServingRouter(),
  });
  const rLimit30 = await runFeeds({
    url: '/api/feeds?src=x&n=30',
    query: { src: 'x', n: '30' },
    router: makeServingRouter(),
  });
  const rLimit1 = await runFeeds({
    url: '/api/feeds?src=x&n=1',
    query: { src: 'x', n: '1' },
    router: makeServingRouter(),
  });
  R.ok(
    rHandle.statusCode === 200 &&
      rHandle.json?.accounts?.length === 1 &&
      rHandle.json.accounts[0].username === 'MoneroResearchL' &&
      rHandle.json.items.length === 10 &&
      rHandle.json.items.every((it) => it.username === 'MoneroResearchL'),
    'src=x&handle=moneroresearchl filters to that one account',
  );
  R.ok(
    rHandle3.statusCode === 200 &&
      rHandle3.json?.accounts?.[0]?.username === 'MoneroResearchL' &&
      rHandle3.json?.items?.length === 3 &&
      rHandle3.json.items.every((it) => it.username === 'MoneroResearchL') &&
      rLimit30.json?.items?.length === 30 &&
      rLimit1.json?.items?.length === 1,
    'src=x handle and n together, and n respected (1..30, default 10)',
  );

  // Unknown handle & prototype keys -> 400 with 0 fetches
  for (const badHandle of ['nobody', '__proto__', 'constructor', 'toString']) {
    const rBad = makeServingRouter();
    const resBad = await runFeeds({
      url: `/api/feeds?src=x&handle=${encodeURIComponent(badHandle)}`,
      query: { src: 'x', handle: badHandle },
      router: rBad,
    });
    R.ok(
      resBad.statusCode === 400 &&
        resBad.json?.error === 'unknown handle' &&
        rBad.calls.length === 0,
      `src=x&handle=${badHandle} -> 400 { error: "unknown handle" } with 0 fetches`,
    );
  }

  // Empty store, unconfigured store, error store -> degraded 200
  const kvEmpty = createKvStore();
  const resEmpty = await runFeeds({
    router: createRouter({ kv: kvEmpty, forbidXApi: true, onXApiHit: () => servingXApiCalls++ }),
  });
  const resUnconf = await runFeeds({
    env: { KV_REST_API_URL: undefined, KV_REST_API_READ_ONLY_TOKEN: undefined, KV_REST_API_TOKEN: undefined },
    router: makeServingRouter(),
  });
  const resStoreErr = await runFeeds({
    router: makeServingRouter({ kvReadError: true }),
  });
  for (const [label, r] of [
    ['empty store', resEmpty],
    ['unconfigured store', resUnconf],
    ['error store', resStoreErr],
  ]) {
    R.ok(
      r.statusCode === 200 &&
        r.headers['cache-control'] === 's-maxage=30' &&
        JSON.stringify(r.json) ===
          JSON.stringify({ source: 'x', status: 'unavailable', polledAt: null, items: [] }),
      `src=x ${label} -> degraded 200 unavailable, s-maxage=30`,
    );
  }

  // src=xavatar&handle=monero -> 200 binary
  const resAvatar = await runFeeds({
    url: '/api/feeds?src=xavatar&handle=monero',
    query: { src: 'xavatar', handle: 'monero' },
    router: makeServingRouter(),
  });
  R.ok(
    resAvatar.statusCode === 200 &&
      Buffer.compare(resAvatar.rawBody, PNG_BYTES) === 0 &&
      resAvatar.headers['content-type'] === 'image/png' &&
      resAvatar.headers['cache-control'] === 's-maxage=86400, stale-while-revalidate=604800',
    'src=xavatar&handle=monero -> 200, exact binary bytes, image/png, 86400/604800 cache',
  );

  // src=xavatar missing in store -> 404
  const resAvMissing = await runFeeds({
    url: '/api/feeds?src=xavatar&handle=moneroresearchl',
    query: { src: 'xavatar', handle: 'moneroresearchl' },
    router: makeServingRouter(),
  });
  R.ok(
    resAvMissing.statusCode === 404 &&
      resAvMissing.json?.error === 'not found' &&
      resAvMissing.headers['cache-control'] === 's-maxage=60',
    'src=xavatar missing in store -> 404 { error: "not found" }, s-maxage=60',
  );

  // src=xavatar unknown / missing handle -> 400
  const rAvUnk = makeServingRouter();
  const resAvUnk = await runFeeds({
    url: '/api/feeds?src=xavatar&handle=nobody',
    query: { src: 'xavatar', handle: 'nobody' },
    router: rAvUnk,
  });
  const rAvNoHandle = makeServingRouter();
  const resAvNoHandle = await runFeeds({
    url: '/api/feeds?src=xavatar',
    query: { src: 'xavatar' },
    router: rAvNoHandle,
  });
  R.ok(
    resAvUnk.statusCode === 400 &&
      resAvUnk.json?.error === 'unknown handle' &&
      rAvUnk.calls.length === 0 &&
      resAvNoHandle.statusCode === 400 &&
      resAvNoHandle.json?.error === 'unknown handle' &&
      rAvNoHandle.calls.length === 0,
    'src=xavatar unknown handle / missing handle -> 400 { error: "unknown handle" }',
  );

  // Unknown query keys -> 400 { error: "unknown parameter" }
  const resBadKeyX = await runFeeds({
    url: '/api/feeds?src=x&foo=1',
    query: { src: 'x', foo: '1' },
    router: makeServingRouter(),
  });
  const resBadKeyAv = await runFeeds({
    url: '/api/feeds?src=xavatar&handle=monero&n=5',
    query: { src: 'xavatar', handle: 'monero', n: '5' },
    router: makeServingRouter(),
  });
  R.ok(
    resBadKeyX.statusCode === 400 &&
      resBadKeyX.json?.error === 'unknown parameter' &&
      resBadKeyAv.statusCode === 400 &&
      resBadKeyAv.json?.error === 'unknown parameter',
    'unknown query keys on src=x (?src=x&foo=1) and src=xavatar (?src=xavatar&handle=monero&n=5) -> 400 { error: "unknown parameter" }',
  );

  R.ok(servingXApiCalls === 0, '0 fetches to api.x.com across the entire serving section');
}

/* ══ §12 · Source scan ═════════════════════════════════════════════════ */
R.group('§12 · Source scan');
{
  const feedsSrc = readFileSync(join(API_DIR, 'feeds.js'), 'utf8');
  R.ok(
    !feedsSrc.includes('api.x.com') && !feedsSrc.includes('X_BEARER_TOKEN'),
    'api/feeds.js contains neither api.x.com nor X_BEARER_TOKEN',
  );

  function walkApiJs(dir, out = []) {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.isDirectory()) {
        if (entry.name === '_tests' || entry.name === '_fixtures') continue;
        walkApiJs(join(dir, entry.name), out);
      } else if (entry.isFile() && entry.name.endsWith('.js')) {
        out.push(join(dir, entry.name));
      }
    }
    return out;
  }

  const jsFiles = walkApiJs(API_DIR);
  const hits = jsFiles
    .filter((f) => readFileSync(f, 'utf8').includes('api.x.com'))
    .map((f) => relative(REPO_ROOT, f).replace(/\\/g, '/'))
    .sort();
  const allowedXApiFiles = new Set(['api/_x-core.js', 'api/cron/x.js']);
  R.ok(
    jsFiles.length > 0 &&
      hits.includes('api/_x-core.js') &&
      hits.every((f) => allowedXApiFiles.has(f)),
    `across api/**/*.js (excluding _tests/_fixtures), ONLY api/_x-core.js and api/cron/x.js may contain api.x.com (found: ${hits.join(', ')})`,
  );
}

/* ══ §13 · boundedBuffer ═══════════════════════════════════════════════ */
R.group('§13 · boundedBuffer');
{
  // 1. Streaming body over maxBytes is cut off mid-stream and rejects BODY_TOO_LARGE
  let pulled = 0;
  let cancelledOver = false;
  const overStream = new ReadableStream({
    pull(controller) {
      if (pulled >= 10) {
        controller.close();
        return;
      }
      pulled++;
      controller.enqueue(new Uint8Array(100).fill(pulled));
    },
    cancel() {
      cancelledOver = true;
    },
  });
  let overErr = null;
  try {
    await boundedBuffer({ body: overStream }, { maxBytes: 250 });
  } catch (e) {
    overErr = e;
  }
  R.ok(
    overErr?.code === 'BODY_TOO_LARGE' && cancelledOver === true && pulled < 10,
    `streaming body over maxBytes cuts off mid-stream (cancelled=${cancelledOver}, pulled=${pulled}/10) with BODY_TOO_LARGE`,
  );

  // 2a. Pre-aborted AbortSignal rejects with AbortError
  const acPre = new AbortController();
  acPre.abort();
  let preAbortErr = null;
  try {
    await boundedBuffer(
      { body: new ReadableStream({ start(c) { c.enqueue(new Uint8Array([1, 2])); c.close(); } }) },
      { maxBytes: 1024, signal: acPre.signal },
    );
  } catch (e) {
    preAbortErr = e;
  }
  R.ok(
    preAbortErr?.name === 'AbortError',
    'pre-aborted AbortSignal rejects with err.name === AbortError',
  );

  // 2b. Mid-stream abort cancels the stream and rejects with AbortError
  const acMid = new AbortController();
  let midPulled = 0;
  let midCancelled = false;
  const midStream = new ReadableStream({
    pull(controller) {
      midPulled++;
      if (midPulled === 1) {
        controller.enqueue(new Uint8Array([1, 2, 3, 4]));
      } else {
        setTimeout(() => acMid.abort(), 5);
      }
    },
    cancel() {
      midCancelled = true;
    },
  });
  let midAbortErr = null;
  try {
    await boundedBuffer({ body: midStream }, { maxBytes: 1024, signal: acMid.signal });
  } catch (e) {
    midAbortErr = e;
  }
  await new Promise((r) => setTimeout(r, 10));
  R.ok(
    midAbortErr?.name === 'AbortError' && midCancelled === true,
    `mid-stream AbortSignal rejects with AbortError and cancels stream (cancelled=${midCancelled})`,
  );

  // 3. Valid multi-chunk stream with non-UTF-8 binary bytes (JPEG magic)
  const jpegBytes = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46,
    0x49, 0x46, 0x00, 0x01, 0x80, 0xfe, 0xff, 0xd9,
  ]);
  const multiChunks = [
    jpegBytes.subarray(0, 4),
    jpegBytes.subarray(4, 11),
    jpegBytes.subarray(11),
  ];
  const validStream = new ReadableStream({
    start(controller) {
      for (const ch of multiChunks) controller.enqueue(new Uint8Array(ch));
      controller.close();
    },
  });
  const gotBuf = await boundedBuffer({ body: validStream }, { maxBytes: 1024 });
  R.ok(
    Buffer.isBuffer(gotBuf) && Buffer.compare(gotBuf, jpegBytes) === 0,
    'valid multi-chunk binary stream resolves to Buffer with exact unmodified JPEG bytes',
  );

  // 4. arrayBuffer() fallback path within maxBytes and over maxBytes
  const abWithin = jpegBytes.buffer.slice(jpegBytes.byteOffset, jpegBytes.byteOffset + jpegBytes.byteLength);
  const gotFallback = await boundedBuffer(
    { arrayBuffer: async () => abWithin },
    { maxBytes: jpegBytes.byteLength },
  );
  let fallbackOverErr = null;
  try {
    await boundedBuffer({ arrayBuffer: async () => abWithin }, { maxBytes: jpegBytes.byteLength - 1 });
  } catch (e) {
    fallbackOverErr = e;
  }
  R.ok(
    Buffer.isBuffer(gotFallback) &&
      Buffer.compare(gotFallback, jpegBytes) === 0 &&
      fallbackOverErr?.code === 'BODY_TOO_LARGE',
    'arrayBuffer() fallback returns exact Buffer within maxBytes and rejects BODY_TOO_LARGE when over',
  );
}

process.exit(R.finish());
