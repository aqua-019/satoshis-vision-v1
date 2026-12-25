/**
 * api/cron/upgrade.js — `/api/cron/upgrade`: the facts of the Updates page, read and checked every
 * hour (XMRIRISH-20261225-46).
 *
 * The only writer of `xmri:upgrade:v1`, which `/api/feeds?src=upgrade` answers from. The check that a
 * file has to pass, and the form of what is kept, are in `api/_updates-core.js`. A run reads the key,
 * asks, and writes the key once. A part that fails keeps what it had, with the time of it, and leaves
 * the others alone:
 *
 *  - THE FILE comes from one fixed address. It is taken only when it has no problem, beside the last
 *    good one. One that is refused, too long or no JSON leaves the last good one in place, and only
 *    the number of its problems is kept. When none arrives, nothing changes. Without any good one the
 *    run writes nothing: there is nothing to show, and a store that seems empty may only have failed to
 *    say what it holds. With a good one it begins anew then, so for some hours the file can be an older
 *    one than before, and states can be missing.
 *  - THE PULL REQUESTS are those that the last good file names. A repository's list has the hundred
 *    that moved last. That is enough for one whose state is known, because a new state moves it. One
 *    that is unknown and in no list is asked for by itself, six a run at most, and every hour begins
 *    six further on: numbers that GitHub does not know cannot keep the others out.
 *  - THE REPOSITORIES are those that the file names at github.com: the time of the last push.
 *  - THE NEWS is getmonero.org's newest posts, and what the beginning of Monero Observer's feed says
 *    about the upgrade. That feed is 2.5 MB long, so without a `Range` that is honoured it is not read.
 *
 * ── WHAT IT COSTS ─────────────────────────────────────────────────────────
 * At `52 * * * *`, a minute on which only the recorder starts. One store read and one write. One
 * question each to raw.githubusercontent.com (none of GitHub's 60 an hour), getmonero.org and
 * monero.observer. GitHub is asked one question after the other, so that a 403 or a 429 is the last:
 *   <= 3 lists + <= 6 pull requests + <= 7 repositories = <= 16 calls a run, and an hour
 * The sum over all jobs is in `api/cron/codebase.js`. Two runs at the same time ask twice, and what the
 * later one writes stays until the next hour. An answer may take 8 s. After 44 s no question is started
 * and none is waited for, which leaves a slow store its 8 s for the write inside the function's 60.
 *
 * Its answer and its one log line hold counts, times and words of this file. No failure is described:
 * the text of an error can quote the answer it failed on.
 *
 * Guarded by `CRON_SECRET` (fail-closed) before any read. CommonJS, like the other jobs.
 */
'use strict';

const { GH_HEADERS, storeRead, storeWrite } = require('../_releases-core.js');
const { boundedText, MAX_UPSTREAM_BYTES } = require('../_bounded.js');
const { GH_API_BASE, trimTitle } = require('../_codebase-core.js');
const { FEEDS, parseAtom, decodeEntities } = require('../feeds.js');
const { FACTS_MAX_BYTES, UPGRADE_KEY, checkUpdates, isDay, linkProblem, passes, storedParts } = require('../_updates-core.js');

const FACTS_URL = 'https://raw.githubusercontent.com/aqua-019/irishupdates/main/data/updates.json';
const OBSERVER_URL = 'https://monero.observer/feed.xml';
const OBSERVER_MAX_BYTES = 131_072; // the beginning of it, some fifty items

const ANSWER_MS = 8000; // one answer's time, body included
const WORK_END_MS = 44_000; // no question is started or waited for after this
const CLOCKS_MS = 10 * 60_000; // how far another clock may be ahead of this one

const LISTS_MAX = 3;
const SINGLES_MAX = 6;
const REPOS_MAX = 7;
const NEWS_MAX = 12;
const TITLE_MAX = 160;
const HEAD_MAX = 2000; // how much of a post or a field is read: on a very long one the patterns in api/feeds.js take minutes

const REPO_PAGE = /^https:\/\/github\.com\/([A-Za-z0-9][\w-]{0,38}\/[A-Za-z0-9][\w.-]{0,59})$/;
const LEADING_TAGS = /^(?:\[[^\]]*\]\s*)+/;
const ABOUT_THE_UPGRADE =
  /fcmp|carrot|jamtis|helios|selene|turnstile|stressnet|curve|quantum|bulletproofs|cuprate|research lab|monero tech|hard fork|network upgrade/i;

function sendJson(res, status, payload) {
  res.statusCode = status;
  return res.end(JSON.stringify(payload));
}

/* What is read of an answer, and how much of it at most. Null for one that is not wanted. */
const readAnswer = (r, signal) => (r.status === 200 ? boundedText(r, { maxBytes: MAX_UPSTREAM_BYTES, signal }) : null);
const readFacts = (r, signal) => (r.status === 200 ? boundedText(r, { maxBytes: FACTS_MAX_BYTES, signal }) : null);
const readBeginning = (r, signal) =>
  r.status === 206 && /^bytes 0-/.test(r.headers.get('content-range')) ? boundedText(r, { maxBytes: OBSERVER_MAX_BYTES, signal }) : null;

/** Asks `address` once: `{ status, text, tooLong }`. `text` is null when no wanted answer came whole and in time. */
async function ask(address, ms, { headers, read = readAnswer } = {}) {
  const said = { status: 0, text: null, tooLong: false };
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(address, {
      headers: { 'User-Agent': GH_HEADERS['User-Agent'], ...headers },
      redirect: 'error',
      signal: ac.signal,
    });
    said.status = r.status;
    said.text = await read(r, ac.signal);
    if (said.text === null) await r.body?.cancel();
  } catch (e) {
    said.tooLong = e?.code === 'BODY_TOO_LARGE';
  } finally {
    clearTimeout(timer);
  }
  return said;
}

/** `text` as JSON, or null. */
function parsed(text) {
  try {
    return JSON.parse(text);
  } catch (_) {
    return null;
  }
}

/** The time that GitHub wrote as `text`, in our own form. Null when it is none, or still to come. */
function pastTime(text, nowMs) {
  const ms = typeof text === 'string' ? Date.parse(text) : NaN;
  return ms <= nowMs + CLOCKS_MS ? new Date(ms).toISOString() : null;
}

/* ── the file ──────────────────────────────────────────────────────────── */

function nextFile(last, { text, tooLong }, nowMs, at) {
  if (text === null && !tooLong) return last;
  const facts = parsed(text); // null when it was too long or no JSON, and that is one problem
  const previous = passes(last.facts, nowMs) ? last.facts : null;
  const problems = checkUpdates(facts, { now: nowMs, bytes: Buffer.byteLength(text ?? ''), previous }).length;
  if (problems === 0) return { facts, readAt: at, refusedSince: null, problems };
  return { ...last, readAt: at, refusedSince: last.refusedSince ?? at, problems };
}

/* ── GitHub ────────────────────────────────────────────────────────────── */

/** The state of a pull request as GitHub's issues have it, or null when `entry` is an issue. */
function pullState(entry) {
  if (!entry.pull_request) return null;
  if (entry.pull_request.merged_at) return 'merged';
  if (entry.state === 'closed') return 'closed';
  return entry.draft ? 'draft' : 'open';
}

async function nextPulls(last, facts, askGitHub, nowMs, at) {
  const tracked = new Set(facts.prs.map((p) => `${p.repo}#${p.number}`));
  const states = Object.fromEntries(Object.entries(last.states).filter(([key]) => tracked.has(key)));
  const seen = new Set();
  const take = (repo, entry) => {
    const key = `${repo}#${entry?.number}`;
    if (!tracked.has(key)) return;
    seen.add(key);
    const state = pullState(entry);
    const updatedAt = pastTime(entry.updated_at, nowMs);
    if (state && updatedAt && !(states[key]?.updatedAt > updatedAt)) states[key] = { state, updatedAt };
  };

  const repos = [...new Set(facts.prs.map((p) => p.repo))];
  let lists = 0;
  for (const repo of repos.slice(0, LISTS_MAX)) {
    const entries = await askGitHub(`/repos/${repo}/issues?state=all&sort=updated&direction=desc&per_page=100`);
    if (!Array.isArray(entries)) continue;
    lists += 1;
    for (const entry of entries) take(repo, entry);
  }

  const unknown = [...tracked].filter((key) => !states[key] && !seen.has(key));
  const first = Math.floor(nowMs / 3_600_000) * SINGLES_MAX;
  for (let n = 0; n < Math.min(SINGLES_MAX, unknown.length); n++) {
    const [repo, number] = unknown[(first + n) % unknown.length].split('#');
    take(repo, await askGitHub(`/repos/${repo}/issues/${number}`));
  }
  return { states, readAt: lists === repos.length ? at : last.readAt };
}

async function nextPushes(last, facts, askGitHub, nowMs, at) {
  const repos = [...new Set(facts.repos.flatMap((r) => REPO_PAGE.exec(r.href)?.[1] ?? []))].slice(0, REPOS_MAX);
  const pushes = {};
  let answers = 0;
  for (const repo of repos) {
    const pushed = pastTime((await askGitHub(`/repos/${repo}`))?.pushed_at, nowMs);
    if (pushed) answers += 1;
    const latest = [last.pushes[repo], pushed].filter(Boolean).sort().at(-1);
    if (latest) pushes[repo] = latest;
  }
  return { pushes, readAt: answers === repos.length ? at : last.readAt };
}

/* ── the news ──────────────────────────────────────────────────────────── */

/** The posts of getmonero.org's feed. Title, link and day stand at the beginning of each. */
const parsePosts = (xml) => parseAtom(xml.split('<entry>').map((post) => post.slice(0, HEAD_MAX)).join('<entry>'), Infinity);

/** The items of an RSS feed that are there to their end: the one that a cut goes through is not. */
function parseRss(xml) {
  return xml.split('<item>').slice(1).filter((piece) => piece.includes('</item>')).map((piece) => {
    const field = (name) => {
      const [, rest = ''] = piece.split(`<${name}>`, 2);
      const end = Math.max(rest.indexOf(`</${name}>`), 0);
      return decodeEntities(rest.slice(0, Math.min(end, HEAD_MAX)));
    };
    return { title: field('title'), url: field('link'), date: field('pubDate') };
  });
}

/** Numeric entities, which `decodeEntities` leaves as they are: a feed may write FCMP&#43;&#43;, in a link too. */
const decodeNumbers = (text) =>
  text.replace(/&#(?:x([\da-f]{1,6})|(\d{1,7}));/gi, (_, hex, decimal) => {
    const code = hex ? parseInt(hex, 16) : Number(decimal);
    return code <= 0x10ffff ? String.fromCodePoint(code) : '';
  });

/** Day, title and link of the entries that `isAbout` takes, in the feed's own order: the newest first.
 *  Null when no entry at all has the three. Then it is the feed that changed, and not the news. */
function headlines(entries, host, isAbout) {
  const readable = entries.flatMap(({ title, url, date }) => {
    /* invisible characters go, some of them turn the direction of what follows, and so do halves of an emoji */
    const whole = decodeNumbers(title).replace(/[\p{Cf}\p{Cs}]/gu, '').replace(/[\s\p{Cc}]+/gu, ' ').trim();
    const short = trimTitle(whole.replace(LEADING_TAGS, ''), TITLE_MAX).replace(/\p{Cs}/gu, ''); // the cut may leave one
    const link = decodeNumbers(url);
    const ms = Date.parse(date);
    const day = Number.isFinite(ms) ? new Date(ms).toISOString().slice(0, 10) : '';
    if (!short || /[<>]/.test(short) || !isDay(day) || linkProblem(link) || new URL(link).hostname !== host) return [];
    return [{ whole, item: { day, title: short, link } }];
  });
  if (readable.length === 0) return null;
  return readable.filter(({ whole }) => isAbout(whole)).slice(0, NEWS_MAX).map(({ item }) => item);
}

function nextNews(last, items, at) {
  return items ? { items, readAt: at } : last;
}

/* ── one run ───────────────────────────────────────────────────────────── */

async function runCronUpgrade(req, res, { nowMs = Date.now(), clock = Date.now, answerMs = ANSWER_MS } = {}) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const secret = process.env.CRON_SECRET;
  const auth = req?.headers?.authorization || '';
  if (!secret || auth !== `Bearer ${secret}`) {
    return sendJson(res, 401, {
      ok: false,
      error: secret ? 'unauthorized' : 'CRON_SECRET is not set on this deployment',
    });
  }

  const startMs = clock();
  const left = () => WORK_END_MS - (clock() - startMs);
  try {
    const kept = await storeRead(UPGRADE_KEY);
    if (kept.state !== 'live' && kept.state !== 'empty') {
      return sendJson(res, 500, { ok: false, error: 'store read failed' });
    }
    const last = storedParts(kept.value);
    const at = new Date(nowMs).toISOString();

    /* the file and the two feeds at the same time. Nothing is worked out before all three are in: a
       feed that takes long to read must not cost the file its time */
    const ms = Math.min(answerMs, left());
    const [saidFile, saidOfficial, saidObserver] = await Promise.all([
      ask(FACTS_URL, ms, { read: readFacts }),
      ask(FEEDS.getmonero, ms),
      ask(OBSERVER_URL, ms, { headers: { Range: `bytes=0-${OBSERVER_MAX_BYTES - 1}` }, read: readBeginning }),
    ]);
    const file = nextFile(last.file, saidFile, nowMs, at);
    const official = nextNews(
      last.news.official,
      headlines(parsePosts(saidOfficial.text ?? ''), new URL(FEEDS.getmonero).hostname, () => true),
      at,
    );
    const observer = nextNews(
      last.news.observer,
      headlines(parseRss(saidObserver.text ?? ''), new URL(OBSERVER_URL).hostname, (title) => ABOUT_THE_UPGRADE.test(title)),
      at,
    );

    /* GitHub, for what the good file names */
    let github = 0;
    let stopped = false;
    const askGitHub = async (path) => {
      if (stopped || left() <= 0) return null;
      github += 1;
      const { status, text } = await ask(GH_API_BASE + path, Math.min(answerMs, left()), { headers: GH_HEADERS });
      stopped = status === 403 || status === 429;
      return parsed(text);
    };
    const facts = passes(file.facts, nowMs) ? file.facts : null;
    const prs = facts ? await nextPulls(last.prs, facts, askGitHub, nowMs, at) : last.prs;
    const repos = facts ? await nextPushes(last.repos, facts, askGitHub, nowMs, at) : last.repos;

    /* every reading has a new time or a new state, so the same value again means that nothing was read */
    const next = { v: 1, file, prs, repos, news: { official, observer } };
    let idle = '';
    if (JSON.stringify(next) === JSON.stringify(last)) idle = 'nothing was read';
    else if (!facts) idle = 'there is no good file';
    const written = !idle && (await storeWrite(next, UPGRADE_KEY)).ok;

    const parts = { file, prs, repos, official, observer };
    const report = {
      unread: Object.keys(parts).filter((name) => parts[name].readAt !== at),
      problems: file.problems,
      states: Object.keys(prs.states).length,
      tracked: facts?.prs.length ?? 0,
      pushes: Object.keys(repos.pushes).length,
      official: official.items.length,
      observer: observer.items.length,
      github,
      written,
    };
    console.log(
      `[upgrade] unread=${report.unread.join(',') || 'none'} problems=${report.problems} states=${report.states}/${report.tracked} pushes=${report.pushes} official=${report.official} observer=${report.observer} github=${github} written=${written} ms=${clock() - startMs}`,
    );
    if (!written) return sendJson(res, 500, { ok: false, error: idle || 'store write failed', ...report });
    return sendJson(res, 200, { ok: true, ...report });
  } catch (_) {
    return sendJson(res, 500, { ok: false, error: 'upgrade failed' });
  }
}

const handler = (req, res) => runCronUpgrade(req, res);
handler.runCronUpgrade = runCronUpgrade;

module.exports = handler;
