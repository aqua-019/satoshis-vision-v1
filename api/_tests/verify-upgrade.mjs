#!/usr/bin/env node
/**
 * verify-upgrade.mjs — the facts of the Updates page (XMRIRISH-20261225-46): the check in
 * api/_updates-core.js, the job in api/cron/upgrade.js, and `/api/feeds?src=upgrade`.
 *
 * Run: node api/_tests/verify-upgrade.mjs
 *
 * Offline: `fetch` is a stub with a small world behind it (the file, two feeds, GitHub and one store),
 * and an address that this world does not have throws. The facts are copies of the real file,
 * `data/updates.json` of aqua-019/irishupdates: of its first commit,
 * b01f35e46792926103f2bb88a18fa5bf8e2dd953, and of ec2f698efe09016f9c5cc07828ce0e8d9ec6b5ce, where it
 * also has the four keys that a file may do without (XMRIRISH-20261225-50). From both, one point of the
 * card `seeds` is gone, as Aqua ruled on 25 December: the rules of XMRIRISH-20261225-53 refuse it. So the
 * second is now, byte for byte, the file of 1a90aaf4d6e9bc36b6962198faee1d32474e4f5f there. No file there
 * has `versions` or `sizes` yet, which it may do without too (XMRIRISH-20261226-56): the third copy is
 * the second with those of irishupdates-versions-sizes.json, which are made up.
 */
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { inspect, isDeepStrictEqual } from 'node:util';
import { makeReporter } from '../../app/verify-reporter.mjs';

const require = createRequire(import.meta.url);
const { TABLES, checkUpdates } = require('../_updates-core.js');
const { runCronUpgrade } = require('../cron/upgrade.js');
const feeds = require('../feeds.js');

const R = makeReporter('verify-upgrade');
const fixture = (name) => readFileSync(new URL(`../_fixtures/${name}`, import.meta.url), 'utf8');

const FILE = fixture('irishupdates-b01f35e.json');
const FULL = fixture('irishupdates-ec2f698.json');
const BOTH = JSON.stringify({ ...JSON.parse(FULL), ...JSON.parse(fixture('irishupdates-versions-sizes.json')) });
/* the four keys that a file may do without, and what each has to be */
const FOUR = { phases: 'a list', curveText: 'a record', drawings: 'a record', protocols: 'a list' };
/* and the two that came after them */
const TWO = { versions: 'a list', sizes: 'a record' };
const NOW = Date.parse('2026-12-25T15:52:00Z');
const HOUR = 3_600_000;
const iso = (ms) => new Date(ms).toISOString();
const range = (n) => Array.from({ length: n }, (_, i) => i);

/** The real file after `change`, which changes it in place. */
const facts = (change = () => {}, file = FILE) => { const d = JSON.parse(file); change(d); return d; };
/** The same for the one that has the four keys. */
const full = (change) => facts(change, FULL);
/** And for the one that has `versions` and `sizes` as well. */
const both = (change) => facts(change, BOTH);
const without = (...keys) => (d) => { for (const key of keys) delete d[key]; };

/** An assertion: `make` gives what was found and what it has to be. */
async function is(label, make) {
  const show = (v) => inspect(v, { depth: 8, breakLength: 160, maxArrayLength: 40, maxStringLength: 300 });
  try {
    const [got, want] = await make();
    R.ok(isDeepStrictEqual(got, want), label, `got  ${show(got)}\n     want ${show(want)}`);
  } catch (e) {
    R.ok(false, label, `threw ${e.stack}`);
  }
}

/* ── the world ─────────────────────────────────────────────────────────── */

const RAW = 'https://raw.githubusercontent.com/aqua-019/irishupdates/main/data/updates.json';
const OFFICIAL = 'https://www.getmonero.org/feed.xml';
const OBSERVER = 'https://monero.observer/feed.xml';
const API = 'https://api.github.com/repos/';
const KV = 'https://kv.example';
const KEY = 'xmri:upgrade:v1';
const MONERO = 'monero-project/monero';
const OXIDE = 'monero-oxide/monero-oxide';
const LIST = '/issues?state=all&sort=updated&direction=desc&per_page=100';
const MARK = 'zq7marker'; // stands in everything from outside that has no business in a log

/** A pull request as GitHub's issues have it. */
const issue = (number, state, updated_at) => ({
  number,
  title: MARK,
  state: ['open', 'draft'].includes(state) ? 'open' : 'closed',
  draft: state === 'draft',
  updated_at,
  pull_request: { merged_at: state === 'merged' ? updated_at : null },
});
const atom = (posts) => `<feed><title>Monero</title>${posts.map(({ title, link, day = '2026-12-20' }) => `<entry><title type="html">${title}</title><link href="${link}" rel="alternate"/><published>${day}T00:00:00+00:00</published><content type="html">${MARK}</content></entry>`).join('')}</feed>`;
const rss = (items) => `<?xml version="1.0"?><rss version="2.0"><channel><title>Monero Observer</title><link>https://monero.observer/</link>${items.map(({ title, link = 'https://monero.observer/x/', date = 'Sun, 20 Dec 2026 23:30:00 +0000', text = MARK }) => `<item><title>${title}</title><link>${link}</link><pubDate>${date}</pubDate><description>${text}</description></item>`).join('')}</channel></rss>`;
const post = (i) => ({ title: `Post ${i}`, link: `https://www.getmonero.org/${i}.html` });
const item = (title, i = 0) => ({ title, link: `https://monero.observer/${i}/` });

/** A world as it is on 25 December: six of the 26 pull requests of monero-project/monero, and the one of
 *  monero-oxide, moved within the last days and are in the lists. */
function world(over = {}) {
  const { prs, repos } = facts();
  const moved = iso(NOW - 5 * HOUR);
  const entries = prs.filter((p) => p.repo === MONERO).map((p, i) => issue(p.number, p.state, i < 6 ? moved : '2026-11-02T08:00:00.000Z'));
  return {
    kept: null, // the text in the store
    file: FILE,
    official: atom(range(3).map(post)),
    observer: rss([item('FCMP++ code audit', 1)]),
    lists: { [MONERO]: [issue(1, 'open', moved), ...entries.slice(0, 6)], [OXIDE]: [issue(219, 'open', moved)] },
    others: { [MONERO]: entries.slice(6) },
    pushed: Object.fromEntries(repos.map((r, i) => [r.href.replace('https://github.com/', ''), iso(NOW - (i + 1) * 24 * HOUR)])),
    failing: {}, // by part: what becomes of a good answer
    onGitHub: () => null, // may answer in GitHub's place
    asked: [], // every address but the store's, in order
    sent: [], // the headers that went there
    store: [], // the store's: get or set, and the key
    ...over,
  };
}

/** A body of `text` that counts what is read of it, and how often one was dropped before its end. */
let bytesRead = 0;
let dropped = 0;
const counted = (text) => {
  const bytes = Buffer.from(text);
  let at = 0;
  return new ReadableStream({
    pull(c) {
      const chunk = bytes.subarray(at, at + 16_384);
      at += chunk.length;
      bytesRead += chunk.length;
      if (chunk.length) c.enqueue(new Uint8Array(chunk)); else c.close();
    },
    cancel() { dropped += 1; },
  }, { highWaterMark: 0 });
};
/** A server that honours `Range`. */
function ranged(text, asked) {
  const all = Buffer.from(text);
  const [, from, to] = /^bytes=(\d+)-(\d+)$/.exec(asked).map(Number);
  const part = all.subarray(from, to + 1);
  return new Response(counted(part), { status: 206, headers: { 'content-range': `bytes ${from}-${from + part.length - 1}/${all.length}` } });
}

let live = null; // the world that is asked
const PART_OF = { [RAW]: 'file', [OFFICIAL]: 'official', [OBSERVER]: 'observer' };
function good(url, { headers }) {
  const json = (data) => (data === undefined ? new Response('{}', { status: 404 }) : new Response(JSON.stringify(data)));
  if (url === RAW) return new Response(live.file);
  if (url === OFFICIAL) return new Response(live.official);
  if (url === OBSERVER) return ranged(live.observer, headers.Range);
  const [, repo, rest] = /^([^/]+\/[^/]+)(.*)$/.exec(url.slice(API.length));
  if (rest === '') return json(live.pushed[repo] && { pushed_at: live.pushed[repo] });
  if (rest === LIST) return json(live.lists[repo]);
  if (/^\/issues\/\d+$/.test(rest)) return json(live.others[repo]?.find((x) => rest === `/issues/${x.number}`));
  throw new Error(`${url} is not stubbed`);
}
let inFlight = 0;
let mostInFlight = 0; // of the questions to GitHub
globalThis.fetch = async (input, init = {}) => {
  const url = String(input);
  if (url.startsWith(KV)) {
    const [, verb, key] = new URL(url).pathname.split('/').map(decodeURIComponent);
    live.store.push(`${verb} ${key}`);
    if (live.failing[verb]) return live.failing[verb]();
    if (verb === 'set') live.kept = init.body;
    return new Response(JSON.stringify({ result: verb === 'get' ? live.kept : 'OK' }));
  }
  live.asked.push(url);
  live.sent.push(init.headers);
  const isGitHub = url.startsWith(API);
  if (!isGitHub && !PART_OF[url]) throw new Error(`${url} is not stubbed`);
  if (isGitHub) mostInFlight = Math.max(mostInFlight, ++inFlight);
  try {
    await null;
    const instead = isGitHub && live.onGitHub(live.asked.filter((x) => x.startsWith(API)).length, init);
    const failure = live.failing[PART_OF[url] ?? (url.includes('/issues') ? 'pulls' : 'repos')];
    return instead || (failure ? await failure(() => good(url, init), init) : good(url, init));
  } finally {
    if (isGitHub) inFlight -= 1;
  }
};

/* ── a run of the job, and an answer of the address ────────────────────── */

const SECRET = 'made-up';
const ENV = { CRON_SECRET: SECRET, KV_REST_API_URL: KV, KV_REST_API_TOKEN: 'made-up', KV_REST_API_READ_ONLY_TOKEN: 'made-up' };
Object.assign(process.env, ENV);
let clock = NOW;
Date.now = () => clock;

const ownTimeout = setTimeout; // one assertion looks at the job's
const said = []; // every line of every run: which console method, what
const replies = [];
async function quietly(work) {
  const own = {};
  for (const how of ['log', 'info', 'warn', 'error', 'debug']) { own[how] = console[how]; console[how] = (...what) => said.push([how, what.join(' ')]); }
  try { return await work(); } finally { Object.assign(console, own); }
}
const answerOf = () => { const res = { statusCode: 200, headers: {}, body: '', setHeader(k, v) { res.headers[k.toLowerCase()] = v; }, end(body) { res.body = String(body); } }; return res; };

/** One run of the job in the world `w`, `hours` after the first. */
async function run(w, hours = 0, { auth = `Bearer ${SECRET}`, ...options } = {}) {
  live = w;
  Object.assign(w, { asked: [], sent: [], store: [] });
  const res = answerOf();
  const from = performance.now();
  let timer;
  const tooLong = new Promise((_, reject) => { timer = ownTimeout(() => reject(new Error('the run does not end')), 8000); });
  try {
    await quietly(() => Promise.race([tooLong, runCronUpgrade({ headers: { authorization: auth } }, res, { nowMs: NOW + hours * HOUR, answerMs: 40, ...options })]));
  } finally {
    clearTimeout(timer);
  }
  replies.push(res.body);
  return { status: res.statusCode, reply: JSON.parse(res.body), kept: JSON.parse(w.kept), took: performance.now() - from };
}

/** What `/api/feeds?<search>` answers in the world `w`. */
async function read(w, search = 'src=upgrade') {
  live = w;
  Object.assign(w, { asked: [], store: [] });
  feeds._resetHeld();
  const query = {};
  for (const [name, text] of new URLSearchParams(search)) query[name] = name in query ? [query[name], text].flat() : text;
  const res = answerOf();
  await quietly(() => feeds({ method: 'GET', url: `/api/feeds?${search}`, query, headers: {} }, res));
  return { status: res.statusCode, cache: res.headers['cache-control'], text: res.body, body: JSON.parse(res.body), asked: [...w.store, ...w.asked] };
}

const github = (w) => w.asked.filter((url) => url.startsWith(API)).map((url) => url.slice(API.length));
const singles = (w) => github(w).filter((path) => /\/issues\/\d+$/.test(path));

/* ═════════════════════════════════════════════════════════════════════════ */
R.group('A · the check');

const problems = (d, options) => checkUpdates(d, { now: NOW, ...options });
/** Puts `value` at `place`, like `story[0].text`. */
const put = (place, value) => (d) => {
  const keys = place.match(/\w+/g);
  const last = keys.pop();
  keys.reduce((v, key) => v[key], d)[last] = value;
};
/** Leaves the first `n` records of the list at `place`. */
const cut = (place, n) => put(`${place}.length`, n);
const RELEASE = 'https://github.com/monero-project/monero/releases/tag/v0.20.0.0';
const PAGE = 'https://www.getmonero.org/2027/01/01/fork.html';
/** A fork date from a release, in every place that tells it. */
const dated = (over) => (d) => {
  Object.assign(d.fork, { set: true, date: '2027-03-01', label: 'March 2027', href: RELEASE, ...over });
  for (const x of d.phases ?? []) if (x.next) x.state = 'March 2027';
  for (const x of d.protocols ?? []) if (x.id === 'fcmp') x.when = 'March 2027';
};
await is('the first file passes, which has none of the four keys', () => [problems(facts(), { bytes: Buffer.byteLength(FILE) }), []]);
await is('the one that has the four keys passes', () => [problems(full(), { bytes: Buffer.byteLength(FULL) }), []]);

/** Leaves `n` of the 257 records, and at least half of each list that has to keep half. */
const records = (n) => (d) => { for (const [name, left] of [['messages', 10], ['targets', 3], ['people', 14], ['prs', 14], ['decisions', n - 154]]) d[name].length = left; };
const HREF = 'file.sources[0].href';
const REFUSED = {
  'a missing key': [(d) => { delete d.story[0].title; }, 'file.story[0] has no title'],
  'an unknown key': [(d) => { d.people[1].extra = 1; }, 'file.people[1] has an unknown key'],
  '`__proto__` as a key': [(d) => { d.brief[0] = JSON.parse('{"__proto__":{"a":1},"title":"A","text":"B"}'); }, 'file.brief[0] has an unknown key'],
  '`__proto__` as a channel': [(d) => { d.channels = JSON.parse(`{"__proto__":"x",${JSON.stringify(d.channels).slice(1)}`); }, 'file.channels has a bad name'],
  'an angle bracket': [(d) => { d.story[2].text = 'a <b'; }, 'file.story[2].text has a character that is not allowed'],
  'an at-sign': [(d) => { d.head.lede = 'ask a@b'; }, 'file.head.lede has a character that is not allowed'],
  'a direction mark': [(d) => { d.messages[0].text = 'a\u202eb'; }, 'file.messages[0].text has a character that is not allowed'],
  'a web address inside a text': [(d) => { d.fork.text = 'see https://x'; }, 'file.fork.text has a web address in its text'],
  'one without its https': [(d) => { d.fork.text = 'see WWW.x'; }, 'file.fork.text has a web address in its text'],
  'an http: link': [(d) => { d.sources[0].href = 'http://github.com/x'; }, `${HREF} is not a plain https link`],
  'a link with a login': [(d) => { d.sources[0].href = 'https://github.com@openai.com/x'; }, `${HREF} has a login or a port in it`],
  'a link with a port': [(d) => { d.sources[0].href = 'https://github.com:8443/x'; }, `${HREF} has a login or a port in it`],
  'a host that begins like one on the list': [(d) => { d.sources[0].href = 'https://github.com.example.org/x'; }, `${HREF} goes to a host that is not on the list`],
  'a host that ends like one on the list': [(d) => { d.sources[0].href = 'https://evil-github.com/x'; }, `${HREF} goes to a host that is not on the list`],
  'a link to another account at github.com': [(d) => { d.sources[0].href = 'https://github.com/x/tevador'; }, `${HREF} goes to a GitHub account that is not on the list`],
  'one to another account at gist.github.com': [(d) => { d.sources[0].href = 'https://gist.github.com/x/tevador'; }, `${HREF} goes to a GitHub account that is not on the list`],
  'one that climbs out of an account on the list': [(d) => { d.sources[0].href = 'https://github.com/tevador/../x/y'; }, `${HREF} goes to a GitHub account that is not on the list`],
  'an account on the list in other capitals': [(d) => { d.sources[0].href = 'https://github.com/Tevador/x'; }, `${HREF} goes to a GitHub account that is not on the list`],
  'a host under one on the list': [(d) => { d.sources[0].href = 'https://user.cuprate.org/x'; }, `${HREF} goes to a host that is not on the list`],
  '`www.` before a host on the list': [(d) => { d.sources[0].href = 'https://www.cuprate.org/x'; }, `${HREF} goes to a host that is not on the list`],
  'Cuprate in small letters at github.com': [(d) => { d.sources[0].href = 'https://github.com/cuprate/cuprate'; }, `${HREF} goes to a GitHub account that is not on the list`],
  'a link that ends with its host': [(d) => { d.sources[0].href = 'https://github.com'; }, `${HREF} is not written plainly`],
  'a link with an empty login': [(d) => { d.sources[0].href = 'https://@github.com/tevador/x'; }, `${HREF} is not written plainly`],
  'a link with the port that it has anyway': [(d) => { d.sources[0].href = 'https://github.com:443/tevador/x'; }, `${HREF} is not written plainly`],
  'a repository of another account': [(d) => { d.prs[0].repo = 'x/tevador'; }, 'file.prs[0].repo is at a GitHub account that is not on the list'],
  'a soft hyphen': [(d) => { d.messages[0].text = 'a\u00adb'; }, 'file.messages[0].text has a character that is not allowed'],
  'an Arabic letter mark': [(d) => { d.messages[0].text = 'a\u061cb'; }, 'file.messages[0].text has a character that is not allowed'],
  '30 February': [(d) => { d.ready[0].on = '2026-02-30'; }, 'file.ready[0].on is not a day like 2026-12-25'],
  'a day in a 13th month': [(d) => { d.ready[0].on = '2026-13-01'; }, 'file.ready[0].on is not a day like 2026-12-25'],
  'a record twice': [(d) => { d.prs.push(d.prs[3]); }, 'prs has the same record twice'],
  'messages out of order': [(d) => { d.messages.reverse(); }, 'messages is not in order of time'],
  'a time in the future': [(d) => { d.checkedAt = '2026-12-25T16:03:00Z'; }, 'checkedAt is in the future'],
  'a day in the future': [(d) => { d.outside.at(-1).on = '2026-12-26'; }, 'outside[15] is in the future'],
  'a fork date while `set` is false': [(d) => { d.fork.date = '2027-03-01'; }, 'fork has a date or a height while set is false'],
  'a height while `set` is false': [(d) => { d.fork.height = 3_900_000; }, 'fork has a date or a height while set is false'],
  'a fork set without a date': [dated({ date: null }), 'fork is set without a date'],
  'a fork set without a primary source': [dated({ href: 'https://monero.observer/x' }), 'fork is set without a primary source'],
  'one whose source only begins like a primary one': [dated({ href: 'https://github.com/monero-project/monero/releases/tag/../../../../tevador/y' }), 'fork is set without a primary source'],
  '200,001 bytes': [() => {}, 'the file has 200001 bytes, allowed 200000', { bytes: 200_001 }],
  'a file older than the last good one': [() => {}, 'checkedAt is older than the last good file', { previous: facts((d) => { d.checkedAt = '2026-12-25T14:21:00Z'; }) }],
  'one with under 70 % of its records': [records(179), 'has far fewer records than the last good file', { previous: facts() }],
};
for (const [what, [change, problem, options]] of Object.entries(REFUSED)) await is(`refused: ${what}`, () => [problems(facts(change), options), [problem]]);

/* Every rule that the list above does not name, broken by itself. */
/** Files that have one of `values` at `place`. */
const having = (place, what, ...values) => values.map((value) => [put(place, value), `file.${place} ${what}`]);
const sameTwice = (name, key) => [(d) => { d[name][1][key] = d[name][0][key]; }, `${name} has the same record twice`];
const backwards = (name) => [(d) => { d[name].reverse(); }, `${name} is not in order of time`];
const nowhere = (channel) => [(d) => { d.messages[0].channel = channel; }, 'messages[0] names an unknown channel'];
const ALSO_REFUSED = [
  ...having('brief[0].title', 'is not text', 5, null),
  ...having('brief[0].title', 'has 0 characters, allowed 1 to 30', ''),
  ...having('brief[0].title', 'has 31 characters, allowed 1 to 30', 'x'.repeat(31)),
  ...having('brief[0].title', 'starts or ends with a space', ' x', 'x '),
  ...having('brief[0].title', 'has a character that is not allowed', 'a>', 'a\\b', 'a\nb', 'a\u200bb', 'a\u200fb', 'a\u2066b', 'a\ufeffb'),
  ...having('brief[0].title', 'has a web address in its text', 'http://x', 'HTTPS://x'),
  ...having('prs[0].state', 'is not one of open, draft, merged, closed', 'lost', null),
  ...having('milestone.open', 'is not a number from 0 to 9999', -1, 10_000, '8', null),
  ...having('people[0].lead', 'is not true or false', 1, null),
  ...having('ready[0].on', 'is not a day like 2026-12-25', ['2026-12-24'], '2026-12-24T00:00:00Z'),
  ...having('messages[0].at', 'is not a time like 2026-12-25T11:33:00Z', '2026-12-20T24:00:00Z', '2026-12-20', null),
  ...having('messages[0].channel', 'is not a channel', 5),
  ...having('stages[0].id', 'is not a valid id', 'A', 5),
  ...having('prs[0].repo', 'is not a valid repo', 'monero', 'a/b/c'),
  ...having('people[0].github', 'is not a valid handle', '-a', 'a/b'),
  ...having('channels', 'is not a set of names', [], null),
  ...having('channels', 'has too many names', { ...facts().channels, ...Object.fromEntries(range(5).map((i) => [`more-${i}`, 'x'])) }),
  ...having('brief', 'is not a list', {}, null),
  ...having('brief', 'has 3 records, allowed 4 to 4', facts().brief.slice(1)),
  ...having('meetings', 'has 7 records, allowed 0 to 6', Array(7).fill(facts().meetings[0])),
  ...having('fork', 'is not a record', [], null, 'x'),
  ...having('sources[0].href', 'is not a link', 5),
  ...having('sources[0].href', 'is not a plain https link', `https://github.com/${'x'.repeat(282)}`, 'https://github.com/a b', ...'"\'<>\\^`{|}'.split('').map((mark) => `https://github.com/${mark}`)),
  ...having('sources[0].href', 'has a login or a port in it', 'https://:x@github.com/x'),
  ...having('sources[0].href', 'is not written plainly', 'https://GitHub.com/tevador/x', 'https://www.eff.org'),
  ...having('sources[0].href', 'goes to a GitHub account that is not on the list', 'https://github.com/', 'https://github.com//tevador/x', 'https://github.com/tevador/%2E%2e/x/y', 'https://github.com/tevador%2f..%2fx/y', 'https://gist.github.com/tevador/../x/y'),
  ...having('prs[0].repo', 'is at a GitHub account that is not on the list', 'Tevador/x', 'tevador-x/y'),
  ...['stages', 'decisions', 'changes', 'strength', 'releases'].map((name) => sameTwice(name, 'id')),
  ...['people', 'repos', 'ready'].map((name) => sameTwice(name, 'name')),
  ...['story', 'outside', 'targets', 'meetings'].map(backwards),
  ...['nowhere', 'constructor'].map(nowhere),
  [(d) => { d.repos[0].events.reverse(); }, 'repos[0].events is not in order of time'],
  [(d) => { d.repos[0].events.at(-1).on = '2026-12-26'; }, 'an event of repos[0] is in the future'],
  [(d) => { d.story.at(-1).on = '2026-12-26'; }, 'story[13] is in the future'],
  [(d) => { d.messages.at(-1).at = '2026-12-25T16:03:00Z'; }, 'messages[38] is in the future'],
  [(d) => { d.funding[0].goal = 0; }, 'funding[0] has no goal'],
  [dated({ href: 'https://github.com/monero-project/monero-site/releases/tag/x' }), 'fork is set without a primary source'],
  [dated({ href: 'https://www.eff.org/y?https://www.getmonero.org/2027/' }), 'fork is set without a primary source'],
  [dated({ href: 'https://www.eff.org/y?https://github.com/monero-project/monero/releases/tag/v1' }), 'fork is set without a primary source'],
  [dated({ date: null, height: 3_900_000 }), 'fork is set without a date'],
  [(d) => { d.channels['title[0]'] = ' x'; }, 'file.channels has a bad name'],
  [(d) => { d.channels.title = 'x '; }, 'file.channels[8] starts or ends with a space'],
  [() => {}, 'checkedAt is not later than the time given', { newerThan: '2026-12-25T14:20:00Z' }],
];
await is(`refused: each of ${ALSO_REFUSED.length} other files that break one rule`, () => [
  ALSO_REFUSED.map(([change, , options]) => problems(facts(change), options)),
  ALSO_REFUSED.map(([, problem]) => [problem]),
]);
await is('the shape with its limits, the patterns in `RE`, `PAGES`, `TO_READ`, `ENDING` and `PAPER`, the hosts, the accounts and the 60 problems at most are those of the named commit', () => {
  /* the hash of the same tables in scripts/check-core.mjs of aqua-019/irishupdates at commit
     83c5fe823444af0bd935101c75600ee324f130ad. That the lines of the big title may end in a space is said
     here by the shape, and there by the check */
  const [before, after, ...more] = JSON.stringify(TABLES, (_, v) => (v instanceof RegExp ? String(v) : v)).split(',"edges":true');
  const many = facts((d) => { for (const m of d.messages) Object.assign(m, { who: 5, text: 5 }); });
  return [
    [createHash('sha256').update(before + after).digest('hex'), /"head":\{"t":"object","f":\{"title":\{"t":"list","of":\{[^{}]*$/.test(before), more, problems(many).length],
    ['9147e755b714e8c34993beebaa25b0b6e54046993c1134cbdf87350ed697bfe0', true, [], 60],
  ];
});

await is('what lies just inside a limit passes', () => {
  const allowed = [
    [(d) => { d.checkedAt = '2026-12-25T16:02:00Z'; }],
    [(d) => { d.outside.at(-1).on = '2026-12-25'; }],
    [dated({ height: 3_900_000 })],
    [dated({ href: PAGE })],
    [() => {}, { bytes: 200_000 }],
    [() => {}, { previous: facts() }],
    [records(180), { previous: facts() }],
  ];
  return [allowed.map(([change, options]) => problems(facts(change), options)), allowed.map(() => [])];
});
await is('links to cuprate.org, and to Cuprate at github.com, pass, and so does a repository there', () => {
  const allowed = [(d) => { d.sources[0].href = 'https://cuprate.org/blog/'; }, (d) => { d.sources[0].href = 'https://github.com/Cuprate/cuprate'; }, (d) => { d.prs[0].repo = 'Cuprate/cuprate'; }];
  return [allowed.map((change) => problems(facts(change))), [[], [], []]];
});
await is('a problem says where, and never what the file has there', () => {
  const marked = facts((d) => {
    d[MARK] = 1;
    d.channels[`${MARK} `] = 1;
    d.story[0].text = `${MARK}<`;
    d.sources[0].href = `https://${MARK}.org/`;
    d.sources[1].href = `https://github.com/${MARK}/x`;
    d.prs[0].repo = MARK;
    d.prs[1].repo = `${MARK}/x`;
    d.stages[0].id = `${MARK} `;
  });
  const found = problems(marked);
  return [[found.length, found.filter((text) => text.includes(MARK))], [9, []]];
});

/* ── where a link leads ── */

const HASH = '0123456789abcdef0123456789abcdef01234567';
const CODE = 'https://github.com/monero-project/monero';
const GIST = `https://gist.github.com/tevador/${HASH.slice(8)}`;
const GITLAB = 'https://repo.getmonero.org/monero-project/ccs-proposals';
const SITE = 'https://www.getmonero.org';
const below = (address, ...ends) => ends.map((end) => address + end);
const TO_A_PAGE = [
  'https://github.com/tevador', 'https://github.com/tevador/', CODE,
  ...below(`${CODE}/`, '', 'releases', 'releases/', 'releases/latest', 'releases/tag/v0.18.5.1', 'releases/tag/v0.19.0.0-beta.3+1', 'releases/tag/v0.19.0.0-beta.3%2B1', 'tags', 'issues', 'pulls', 'discussions', 'milestones'),
  ...below(`${CODE}/`, 'issues/9000', 'issues/9000#issuecomment-1', 'pull/9000', 'pull/9000#discussion_r1', 'discussions/9000', 'milestone/9'),
  ...below(`${CODE}/`, `commit/${HASH}`, `commit/${HASH.slice(0, 7)}`, 'blob/master/README.md', 'blob/master/src/a_b.cpp#L1-L2', 'blob/master/a.zip', 'tree/release-v0.18/src'),
  'https://gist.github.com/tevador', ...below(GIST, '', '/', '#file-a-md', '?permalink_comment_id=5341134', '?permalink_comment_id=5341134#gistcomment-5341134'), `https://gist.github.com/tevador/${HASH.slice(20)}`,
  ...below(GITLAB, '', '/', '/-/merge_requests/600', '/-/merge_requests/600#note_1', '/-/issues/60'),
  ...below('https://arxiv.org/', 'abs/2612.13694', 'abs/2612.13694v1', 'pdf/2612.13694v12', 'pdf/2612.13694v1.pdf'),
  ...below(`${SITE}/`, '', 'a', 'a/', 'a.html', 'a.html/', 'a.htm', 'a.md', 'a.txt', 'a.pdf', 'A.PDF', 'a.pdf?x=1.zip', 'a.html#a.zip', 'a.zip/b', '0.18.5.1', 'v0.18.5.1/', 'v0.18.5.1-released/', 'a%2Ehtml'),
];
const NOT_TO_A_PAGE = {
  'at github.com: every other kind of address below a repository, a commit with an ending, and whatever has something behind a `?`': [
    ...['releases/download/v1/a.zip', 'releases/latest/download/a.zip', 'releases/tag', 'releases/tag/a/b', 'releases/new', 'releases.atom', 'archive/master.zip', 'archive/refs/tags/v1.tar.gz', 'zipball/master', 'tarball/master', 'raw/master/a.exe', 'files/1/a.zip', 'assets/1/2'],
    ...['suites/1/artifacts/2', 'actions', 'actions/runs/1/artifacts/2', 'commits', 'commits/master', 'compare/a...b', 'blame/master/a', 'wiki', 'wiki/a', 'security', 'labels/a', 'projects/1', 'blob', 'blob/', 'tree', 'releases%2Fdownload%2Fv1%2Fa.zip', '%zz'],
    ...['issues/new', 'issues/1/a', 'issues/1.a', 'issues/a', 'pull', 'pull/1/files', 'pull/1.diff', 'pull/1.patch', 'pulls/a', 'discussions/a', 'discussions/categories/a', 'milestone', 'milestone/a', 'tags/a'],
    ...['commit', `commit/${HASH}.patch`, `commit/${HASH}.diff`, `commit/${HASH}/a`, `commit/${HASH}0`, 'commit/012345', 'commit/master'],
    ...['?tab=readme-ov-file', 'releases?page=2', 'releases/latest?a', 'releases/tag/v1?a=1', 'issues?q=a', 'issues/1?a=1#a', 'pull/1?diff=split', `commit/${HASH}?a=1`, 'blob/master/a.pdf?raw=true', 'blob/master/a.pdf?raw=1#a', 'tree/master?permalink_comment_id=1'],
  ].map((path) => `${CODE}/${path}`).concat('https://github.com/tevador?tab=repositories'),
  'at gist.github.com: everything after the number of a gist, but for `?permalink_comment_id=` with a number': [
    ...below(GIST, '/raw', '/raw/a.txt', `/archive/${HASH}.zip`, '/revisions', '/forks', '.js', '.git', '.md', '?a=1', '?file=a', '?permalink_comment_id=', '?permalink_comment_id=a', '?permalink_comment_id=1&a=1', '?a=1&permalink_comment_id=1', '?a=1?permalink_comment_id=1', '/raw?permalink_comment_id=1'),
    ...below('https://gist.github.com/tevador', '/starred', `/${HASH.slice(21)}`, `/${HASH}0`, '?page=2'),
  ],
  'at repo.getmonero.org: everything but a project, an issue and a merge request': [
    ...below(GITLAB, '/-/raw/master/a.zip', '/-/archive/master/a.zip', '/-/blob/master/a.md', '/-/tree/master', '/-/jobs/1/artifacts/download', '/-/releases', '/-/issues', '/-/merge_requests', '/-/merge_requests/a', '/uploads/1/a.zip', '/issues/1', '/merge_requests/1', '/a'),
    ...below(`${GITLAB}/-/merge_requests/1`, '/diffs', '.diff', '.patch', '?a=1'), ...below(`${GITLAB}/-/issues/1`, '/a', '.json', '?a=1'), `${GITLAB}?a=1`, `${GITLAB}?permalink_comment_id=1`,
    ...below('https://repo.getmonero.org/', '', 'monero-project', 'monero-project/', '-/project/1/uploads/2/a.zip'),
  ],
  'elsewhere: a last part with another ending, also in capitals, before a `/`, a `?` or a `#`, and when a letter or the dot is written with `%`. And a `%` that stands for no letter': [
    ...below(`${SITE}/a.`, 'zip', 'exe', '7z', 'mp4', 'tar.gz', 'tar.bz2', 'AppImage', 'EXE', 'Zip', 'pdf.exe', 'htmlx', '0.18.5.1.zip', 'b'.repeat(12), 'zip/', 'zip//', 'zip?a', 'zip?a=b.html', 'zip#a', 'zip#a.html', 'zip/?a#b', '%7Aip', 'z%69p', 'zi%70', '%37z', '%65x%65/', 'zip%2F'),
    ...below(`${SITE}/a`, '%2Ezip', '%2ezip', '%2E%7a%69%70?a', '/b.zip', '%2Fb.zip', '.html%23b.zip', '.html%3Fb.zip', '%zz', '/%E0%A4%A'),
    ...below('https://arxiv.org/', 'abs/2612.13694v1.zip', 'abs/2612.13694a', 'abs/2612.136v1', 'abs/12612.13694v1'), 'https://monero.observer/a.torrent', 'https://ccs.getmonero.org/a.msi',
  ],
};
/** Those of `addresses` that do not have exactly the problems `want`, as a link in `sources` or as one in `versions`. */
const judgedOtherwise = (addresses, want) => addresses.filter((to) =>
  ['sources[0].href', 'versions[0].links[0]'].some((place) => !isDeepStrictEqual(problems(both(put(place, to))), want(place))));
await is(`a link may lead to each of ${TO_A_PAGE.length} pages: an account, a repository, its releases, issues, pull requests, commits and files, a gist and a comment on it, a project, a paper, and what ends with \`/\`, .html, .md, .txt or .pdf`, () => [
  judgedOtherwise(TO_A_PAGE, () => []),
  [],
]);
for (const [what, addresses] of Object.entries(NOT_TO_A_PAGE)) await is(`refused as a link ${what} (${addresses.length} addresses)`, () => [
  judgedOtherwise(addresses, (place) => [`file.${place} leads to a file and not to a page`]),
  [],
]);

/* ── the four keys ── */

const REFUSED_IN_FULL = {
  'two next forks, the first and the last': [(d) => { d.phases[1].next = false; d.phases[0].next = d.phases[3].next = true; d.phases[0].state = 'no date set'; }, 'phases has more than one next fork'],
  'a fork twice': [(d) => { d.phases[3].fork = d.phases[0].fork; }, 'phases has the same record twice'],
  'a protocol twice': [(d) => { Object.assign(d.protocols[4], { id: 'fcmp', when: 'no date set' }); }, 'protocols has the same record twice'],
  'one of the five protocols missing': [(d) => { d.protocols.splice(1, 1); }, 'file.protocols has 4 records, allowed 5 to 5'],
  'a figure twice in one protocol, the first and the last of seven': [(d) => { d.protocols[2].figures[6].id = d.protocols[2].figures[0].id; }, 'protocols[2].figures has the same record twice'],
  'a figure twice in the last protocol': [(d) => { d.protocols[4].figures[1].id = d.protocols[4].figures[0].id; }, 'protocols[4].figures has the same record twice'],
  'a tone that is none of the three': [(d) => { d.protocols[4].tone = 'paused'; }, 'file.protocols[4].tone is not one of done, lean, open'],
  'a part of an address with a length of 0': [(d) => { d.protocols[2].parts[1].length = 0; }, 'file.protocols[2].parts[1].length is not a number from 1 to 1000'],
  '`<b>` in a `now`': [(d) => { d.protocols[0].now = 'It is <b>here'; }, 'file.protocols[0].now has a character that is not allowed'],
  'a figure without a link': [(d) => { d.protocols[0].figures[3].links = []; }, 'file.protocols[0].figures[3].links has 0 records, allowed 1 to 4'],
  'a figure without its `links`': [(d) => { delete d.protocols[0].figures[3].links; }, 'file.protocols[0].figures[3] has no links'],
  'an unknown key inside a protocol': [(d) => { d.protocols[3].extra = 1; }, 'file.protocols[3] has an unknown key'],
  'the text on the curves without its `links`': [(d) => { delete d.curveText.links; }, 'file.curveText has no links'],
  'an unknown key in the drawings': [(d) => { d.drawings.extra = 1; }, 'file.drawings has an unknown key'],
  'an audit in the drawings with another tone': [(d) => { d.drawings.audits[0].tone = 'paused'; }, 'file.drawings.audits[0].tone is not one of done, lean, open'],
};
for (const [what, [change, problem]] of Object.entries(REFUSED_IN_FULL)) await is(`refused: ${what}`, () => [problems(full(change)), [problem]]);
await is('each of these is refused too when the file has only that one of the four keys', () => {
  const cases = Object.values(REFUSED_IN_FULL);
  const others = (problem) => Object.keys(FOUR).filter((key) => !problem.includes(key));
  return [cases.map(([change, problem]) => problems(full((d) => { change(d); without(...others(problem))(d); }))), cases.map(([, problem]) => [problem])];
});
await is('refused after a good file with the four keys: one that has lost any of them, or all, or has null in its place', () => [
  [...Object.keys(FOUR).map((key) => [without(key), (d) => { d[key] = null; }]), [without(...Object.keys(FOUR))]].map((some) => some.map((change) => problems(full(change), { previous: full() }))),
  [...Object.entries(FOUR).map(([key, what]) => [[`has lost ${key}`], [`file.${key} is not ${what}`]]), [Object.keys(FOUR).map((key) => `has lost ${key}`)]],
]);
await is('while the last good file has only one of the four, that one is asked for', () => [
  Object.keys(FOUR).map((key) => problems(full(without(...Object.keys(FOUR))), { previous: full(without(...Object.keys(FOUR).filter((other) => other !== key))) })),
  Object.keys(FOUR).map((key) => [`has lost ${key}`]),
]);
await is('while the last good file does without one of them, or all four, the next one may too, and may have them', () => {
  const cases = [...Object.keys(FOUR).map((key) => without(key)), without(...Object.keys(FOUR))];
  return [cases.map((change) => [change, () => {}].map((next) => problems(full(next), { previous: full(change) }))), cases.map(() => [[], []])];
});
await is('a lost key, a fork twice that is not named like one and a figure twice are four problems. None names the fork or the figure, and a lost key that is none of ours is none', () => {
  const four = full((d) => { delete d.drawings; for (const i of [0, 1]) { d.phases[i].fork = MARK; d.protocols[0].figures[i].id = MARK; } });
  return [problems(four, { previous: full((d) => { d[MARK] = 1; }) }), ['has lost drawings', 'phases has the same record twice', 'phases has a fork that is not named like v17 or Later', 'protocols[0].figures has the same record twice']];
});
await is('the forks and the protocols count as records: 186 of 265 are enough, 185 are not', () => [
  [177, 176].map((others) => problems(full(records(others)), { previous: full() })),
  [[], ['has far fewer records than the last good file']],
]);

/* ── what a text may have in it ── */

const inText = (text) => problems(facts(put('fork.text', text)));
await is('a text may have a version, `e.g.`, µ, ℓ and accents in it, a host on the list without its `www.` and in any capitals, the name of a source file, a word of 59 characters, 26 letters, or 25 letters and digits', () => {
  const texts = ['Version 0.19.0.0-beta.3.1', 'e.g.', '37 µs', 'ℓ', 'Müller', 'getmonero.org', 'Getmonero.org', 'GitHub.com', 'hardforks.cpp', 'Cargo.TOML', 'x'.repeat(59), 'x'.repeat(26), `${'x'.repeat(24)}1`];
  return [texts.map(inText), texts.map(() => [])];
});
await is('refused in a text: a website that is not on the list, also one that ends like a host there or stands beside one, a word of 60 characters, 26 letters and digits, a letter that is not Latin, a loose accent, a wide form, a space that is not the plain one, and more signs that nobody sees. Five rules broken are five problems', () => {
  const website = 'names a website that is not on the list';
  const long = 'has a word that is too long';
  const strange = 'has a letter or a space of another kind';
  const sign = 'has a character that is not allowed';
  const texts = [
    ...['example.org', 'hardforks.cpp.org', 'github.com.example.org', 'evil-github.com', 'login.github.com', 'login.getmonero.org', 'monero.org', 'gov.uk', 'github.com and example.org'].map((text) => [text, website]),
    ['example.org or example.net', website, website], ['example.org and example.org', website, website],
    ['x'.repeat(60), long], [`${'x'.repeat(25)}1`, long],
    ['p\u0430per', strange], ['e\u0301', strange], ['\uff36\uff11', strange], ['a\u00a0b', strange], ['a\u2009b', strange], ['a\u3000b', strange],
    ['a\u2800b', sign], ['a\ufffdb', sign], ['a\ud83db', sign], ['a\u115fb', sign, strange],
    [`www.<\u0430 ${'x'.repeat(60)} example.org`, sign, 'has a web address in its text', long, strange, website],
  ];
  return [texts.map(([text]) => inText(text)), texts.map(([, ...found]) => found.map((what) => `file.fork.text ${what}`))];
});

/* ── names ── */

const IN_A_PROTOCOL = ['figures', 'parts', 'tiers'];
await is('one name twice is refused in `people`, `repos`, `ready`, `compare`, `curves`, the drawings, the names of the curves and each list of each protocol, also in other capitals or with a raised figure', () => {
  const lists = [
    ...['people', 'repos', 'ready', 'compare', 'curves'].map((name) => [name, `${name}[*].name`]),
    ...['addresses', 'audits'].map((name) => [`drawings.${name}`, `drawings.${name}[*].text`]),
    ['curveText.names', 'curveText.names[*]'],
    ...range(5).flatMap((i) => IN_A_PROTOCOL.map((name) => [`protocols[${i}].${name} by name`, `protocols[${i}].${name}[*].name`])),
  ];
  const cases = lists.flatMap(([name, place]) => ['Name x2', 'NAME X2', 'Name x²'].map((other) => [name, (d) => {
    for (const p of d.protocols) for (const list of IN_A_PROTOCOL) p[list] = structuredClone(d.protocols[2][list]); // which has some of all three
    put(place.replace('*', 0), 'Name x2')(d);
    put(place.replace('*', 1), other)(d);
  }]));
  return [cases.map(([, change]) => problems(full(change))), cases.map(([name]) => [`${name} has the same record twice`])];
});
await is('a fork is named like `v17` or `Later`, and in other capitals it is the same fork', () => {
  const odd = 'phases has a fork that is not named like v17 or Later';
  const found = { v1: [], v123: [], v1234: [odd], later: [odd], Next: [odd], V16: ['phases has the same record twice', odd] };
  return [Object.keys(found).map((fork) => problems(full(put('phases[3].fork', fork)))), Object.values(found)];
});

/* ── the date of the fork, wherever it is told ── */

const TOLD = ['fork.label', 'phases[1].state', ...range(4).map((i) => `protocols[${i}].when`)];
const toldAs = (text, places) => (d) => { for (const place of places) put(place, text)(d); };
/** Makes fork `i` of the rail the next one, or none of them. */
const nextIs = (i, state) => (d) => { d.phases.forEach((x, n) => { x.next = n === i; if (x.next) x.state = state; }); };
const reversed = (name) => (d) => { d[name].reverse(); };
await is('while no date is set, the label, the next fork, wherever it stands, and the `when` of fcmp, seraphis, jamtis and carrot begin with "no date set", in any capitals. Each of them is looked at, and several are one problem', () => {
  const wrong = (...places) => [`${places.join(', ')} does not begin with "no date set" while set is false`];
  const changes = [
    ...TOLD.map((place) => toldAs('March 2027', [place])), ...['March 2027', 'Still no date set', 'No date yet', 'NO DATE SET yet'].map((text) => toldAs(text, TOLD)),
    nextIs(0, 'soon'), nextIs(2, 'soon'), nextIs(2, 'no date set'),
  ];
  return [
    changes.map((change) => problems(full(change))),
    [...TOLD.map((place) => wrong(place)), wrong(...TOLD), wrong(...TOLD), wrong(...TOLD), [], wrong('phases[0].state'), wrong('phases[2].state'), []],
  ];
});
await is('once one is set, the label, the next fork and the `when` of fcmp, wherever it stands, say "no date" nowhere, and the other three may', () => {
  const [three, others] = [TOLD.slice(0, 3), TOLD.slice(3)];
  const wrong = (places) => [`${places} has "no date" while set is true`];
  const fcmpLast = full((d) => { dated()(d); toldAs('no date set', ['protocols[0].when'])(d); reversed('protocols')(d); });
  return [
    [...[[], ...three.map((place) => [place]), three, others].map((places) => problems(full((d) => { dated()(d); toldAs('still No date', places)(d); }))), problems(fcmpLast)],
    [[], ...three.map(wrong), wrong(three.join(', ')), [], wrong('protocols[4].when')],
  ];
});
await is('the date is from a release of Monero or a dated page of getmonero.org, by the link as it is written and as a browser reads it', () => {
  const others = [
    ...['pull/1', 'releases', 'releases/latest', 'tree/releases/tag/v0.20.0.0', 'releases/tag%2Fv0.20.0.0'].map((path) => `https://github.com/monero-project/monero/${path}`), 'https://github.com/seraphis-migration/monero/releases/tag/v0.20.0.0',
    ...['2027', '202/x', '20270/x', 'blog/x', 'downloads/', '2027/../downloads/', 'downloads/../2027/01/01/fork.html'].map((path) => `https://www.getmonero.org/${path}`),
  ];
  return [[RELEASE, PAGE, ...others].map((href) => problems(full(dated({ href })))), [[], [], ...others.map(() => ['fork is set without a primary source'])]];
});

/* ── beside the last good file ── */

/** The problems of a file whose last good one, `before`, is a month older. `make` says which of the two files both are. */
const afterAMonth = (make, change, before = () => {}) => problems(make(change), { previous: make((d) => { d.checkedAt = '2026-11-25T14:20:00Z'; before(d); }) });
const few = (name) => `${name} has less than half of the records of the last good file`;
/** Every list of `d` that has to keep half of its records, by its name in a problem. */
const lasting = (d) => Object.entries({
  ...Object.fromEntries(['story', 'decisions', 'activation', 'strength', 'compare', 'curves', 'prs', 'repos', 'people', 'outside', 'ready', 'sources', 'phases', 'versions'].map((name) => [name, d[name]])),
  'fork.points': d.fork.points,
  ...Object.fromEntries(d.changes.map((x) => [`the points of ${x.id}`, x.points])),
  ...Object.fromEntries(d.protocols.flatMap((x) => IN_A_PROTOCOL.map((name) => [`${name} of ${x.id}`, x[name]]))),
});
const LISTS = lasting(both()).map(([name]) => name);
await is(`each of ${LISTS.length} lists has to keep half of its records, and exactly half is enough`, () => {
  /* the last good file has the list twice over, which is enough, and then one record more, which is not */
  const after = (i, ...more) => problems(both(), { previous: both((d) => { const [, list] = lasting(d)[i]; list.push(...list, ...more); }) });
  return [LISTS.map((_, i) => [after(i), after(i, {})]), LISTS.map((name) => [[], [few(name)]])];
});
await is('refused after a good file, with the four keys and without them: 12 of its 31 decisions, 10 of its 28 people, 4 of its 13 entries of `activation` or none, no point on the fork, one point of a change, and a change that is gone', () => {
  const cases = [
    [cut('decisions', 12), few('decisions')], [cut('people', 10), few('people')], [cut('activation', 4), few('activation')], [cut('activation', 0), few('activation')],
    [cut('fork.points', 0), few('fork.points')], [cut('changes[1].points', 1), few('the points of curves')], [put('changes[4].id', 'ring'), few('the points of seeds'), 'changes has the same record twice'],
  ];
  return [cases.map(([change]) => [facts, full].map((make) => afterAMonth(make, change))), cases.map(([, ...found]) => [found, found])];
});
await is('refused after a good file: a protocol without its figures, its parts or its tiers, and a rail without a next fork, wherever that one stood', () => {
  const cases = [
    [cut('protocols[0].figures', 0), few('figures of fcmp')], [cut('protocols[2].parts', 0), few('parts of jamtis')], [cut('protocols[2].tiers', 0), few('tiers of jamtis')],
    [nextIs(), 'phases has lost its next fork'], [nextIs(), 'phases has lost its next fork', nextIs(2, 'no date set')],
  ];
  return [cases.map(([change, , before]) => afterAMonth(full, change, before)), cases.map(([, problem]) => [problem])];
});
await is('taken after a good file, with the four keys and without them: a decision fewer, two points of a change fewer, no meetings, a third of the targets, one entry of `funding`, 10 messages, a repository without events, one line of the big title, one row of the poll, and the changes in another order', () => {
  const cases = [
    cut('decisions', 30), cut('changes[1].points', 5), cut('meetings', 0), cut('targets', 6), cut('funding', 1), cut('messages', 10), cut('repos[0].events', 0), cut('head.title', 1), cut('poll.rows', 1),
    reversed('changes'),
  ];
  return [cases.map((change) => [facts, full].map((make) => afterAMonth(make, change))), cases.map(() => [[], []])];
});
await is('taken after a good file: the protocols in another order, another next fork, and none where there was none', () => [
  [afterAMonth(full, reversed('protocols')), afterAMonth(full, nextIs(2, 'no date set')), afterAMonth(full, nextIs(), nextIs())],
  [[], [], []],
]);

/* ── `versions` and `sizes` ── */

await is('a file may have both, one of them or none, by itself and after a good file that has none', () => {
  const files = [both(), both(without('versions')), both(without('sizes')), full()];
  return [files.map((d) => [problems(d), problems(d, { previous: full() })]), files.map(() => [[], []])];
});
await is('refused after a good file with both: one that has lost either of them, or both, or has null in its place', () => [
  [...Object.keys(TWO).flatMap((key) => [without(key), (d) => { d[key] = null; }]), without(...Object.keys(TWO))].map((change) => problems(both(change), { previous: both() })),
  [...Object.entries(TWO).flatMap(([key, what]) => [[`has lost ${key}`], [`file.${key} is not ${what}`]]), Object.keys(TWO).map((key) => `has lost ${key}`)],
]);
await is('a version is two to four numbers with dots between them, and nothing else', () => {
  const versions = ['0.18', '1.2.3', '0.18.5.5', '26.12.100.2026'];
  const others = ['v1.2', 'latest', '1.2.3-rc1', '1.2.3.4.5', '1', '1.', '.1', '1..2', '1.2.', '1.2b', '1,2', '1.2 3.4'];
  return [
    [...versions, ...others].map((value) => problems(both(put('versions[1].value', value)))),
    [...versions.map(() => []), ...others.map(() => ['versions[1].value is not a version like 0.18.5.5'])],
  ];
});
await is('each of the nine kinds of program may be there, once. A tenth kind is refused, and so is one of the nine that is there twice', () => {
  const nine = ['monero', 'p2pool', 'xmrig', 'monero-node', 'superbrain', 'superpay', 'monerospace', 'superstress', 'superatomic'];
  const all = (d) => { d.versions = nine.map((id) => ({ ...d.versions[0], id })); };
  return [
    [all, put('versions[4].id', 'feather'), put('versions[4].id', 'monero')].map((change) => problems(both(change))),
    [[], [`file.versions[4].id is not one of ${nine.join(', ')}`], ['versions has the same record twice']],
  ];
});
await is('the pruned chain is smaller than the full one: as large is refused, and larger too', () => {
  const wrong = ['sizes.pruned is not smaller than sizes.full'];
  return [[299, 300, 301].map((pruned) => problems(both(put('sizes.pruned', pruned)))), [[], wrong, wrong]];
});
await is('no version and no size of the chain is from a day after the check, whatever day it is by the clock and in the last good file. The day of the check itself is good', () => {
  const places = ['versions[0]', 'versions[4]', 'sizes'];
  const file = (day, on, those = places) => both((d) => { d.checkedAt = `${day}T14:20:00Z`; for (const place of those) put(`${place}.on`, on)(d); });
  const late = (those) => those.map((place) => `${place}.on is after the check`);
  const cases = [
    ['2026-12-25', '2026-12-25', places, []],
    ...places.map((place) => ['2026-12-25', '2026-12-26', [place], late([place])]),
    ['2026-12-25', '2027-01-01', places, late(places)],
    ['2026-12-24', '2026-12-24', places, []],
    ['2026-12-24', '2026-12-25', places, late(places)],
  ];
  return [
    cases.map(([day, on, those]) => [null, file('2026-12-23', '2026-12-23')].map((previous) => problems(file(day, on, those), { previous }))),
    cases.map(([, , , found]) => [found, found]),
  ];
});
/** The file with only `key` of the six that it may lack, or with none of them. */
const alone = (key, change = () => {}) => both((d) => { change(d); without(...Object.keys({ ...FOUR, ...TWO }).filter((other) => other !== key))(d); });
await is('no version, one `id` twice, a pruned chain that is too large and a day after the check are refused too when the file has only that one of the six keys, at the first record and at the last, by itself and after a good file. So they are with both keys, after a good file with both and after one with neither', () => {
  const cases = [
    ['versions', put('versions[0].value', 'latest'), 'versions[0].value is not a version like 0.18.5.5'],
    ['versions', put('versions[4].value', 'latest'), 'versions[4].value is not a version like 0.18.5.5'],
    ['versions', put('versions[4].id', 'monero'), 'versions has the same record twice'],
    ['versions', put('versions[0].on', '2026-12-26'), 'versions[0].on is after the check'],
    ['versions', put('versions[4].on', '2026-12-26'), 'versions[4].on is after the check'],
    ['sizes', put('sizes.pruned', 300), 'sizes.pruned is not smaller than sizes.full'],
    ['sizes', put('sizes.on', '2026-12-26'), 'sizes.on is after the check'],
  ];
  return [
    cases.map(([key, change]) => [[alone(key, change), null], [alone(key, change), alone(key)], [both(change), both()], [both(change), full()]].map(([d, previous]) => problems(d, { previous }))),
    cases.map(([, , problem]) => [[problem], [problem], [problem], [problem]]),
  ];
});
await is('while the last good file has only one of the two, that one is asked for, and `versions` has to keep half of its records', () => [
  [...Object.keys(TWO).map((key) => problems(alone(), { previous: alone(key) })), problems(alone('versions'), { previous: alone('versions', (d) => { d.versions.push(...d.versions, {}); }) })],
  [...Object.keys(TWO).map((key) => [`has lost ${key}`]), [few('versions')]],
]);
await is('the four accounts that came with them may be linked to and have pull requests, in their own letters. In others, and at any other account, that is refused in both keys too', () => {
  const at = (name) => [...['versions[0].links[0]', 'sizes.links[0]'].map((place) => put(place, `https://github.com/${name}/x`)), put('prs[0].repo', `${name}/x`)].map((change) => problems(both(change)));
  const no = 'GitHub account that is not on the list';
  const others = ['Brainchainz', 'DeverickApollo', 'schernykh', 'XMRig', 'x'];
  return [
    [...['brainchainz', 'deverickapollo', 'SChernykh', 'xmrig'], ...others].map(at),
    [...Array(4).fill([[], [], []]), ...others.map(() => [[`file.versions[0].links[0] goes to a ${no}`], [`file.sizes.links[0] goes to a ${no}`], [`file.prs[0].repo is at a ${no}`]])],
  ];
});

/* ═════════════════════════════════════════════════════════════════════════ */
R.group('B · the job');

const REPOS = ['monero-project/monero', 'monero-project/research-lab', 'seraphis-migration/monero', 'monero-oxide/monero-oxide', 'jeffro256/carrot', 'jeffro256/fcmp-carrot-plan', 'monero-project/meta'];
await is('a first run: one read and one write of the store, the file, the two feeds, and GitHub 15 times, one question after the other', async () => {
  const w = world();
  const first = await run(w);
  const asked = github(w);
  R.info(`a first run asks GitHub ${asked.length} times (2 lists, ${singles(w).length} pull requests, ${asked.filter((path) => !path.includes('/issues')).length} repositories), and raw.githubusercontent.com, getmonero.org and monero.observer once each`);
  return [
    [first.status, w.store, w.asked.slice(0, 3), asked.slice(0, 2), singles(w).length, asked.slice(8), mostInFlight],
    [200, [`get ${KEY}`, `set ${KEY}`], [RAW, OFFICIAL, OBSERVER], [MONERO + LIST, OXIDE + LIST], 6, REPOS, 1],
  ];
});
await is('every question says who asks and carries no secret, and only the second feed is asked for a part', async () => {
  const w = world();
  await run(w);
  const name = 'xmr.irish/6.0 (+https://xmr.irish)';
  const [file, official, observer, ...others] = w.sent;
  return [[file, official, observer, [...new Set(others.map((x) => JSON.stringify(x)))].map((x) => JSON.parse(x))], [
    { 'User-Agent': name }, { 'User-Agent': name }, { 'User-Agent': name, Range: 'bytes=0-131071' }, [{ Accept: 'application/vnd.github+json', 'User-Agent': name }],
  ]];
});
await is('it keeps the file as it is, and the states, pushes and headlines with the times', async () => {
  const { kept } = await run(world());
  const states = Object.values(kept.prs.states);
  return [
    { ...kept, file: { ...kept.file, facts: JSON.stringify(kept.file.facts) === JSON.stringify(facts()) }, prs: [states.length, kept.prs.states[`${OXIDE}#219`], kept.prs.readAt] },
    {
      v: 1,
      file: { facts: true, readAt: iso(NOW), refusedSince: null, problems: 0 },
      prs: [13, { state: 'open', updatedAt: iso(NOW - 5 * HOUR) }, iso(NOW)],
      repos: { pushes: Object.fromEntries(REPOS.map((repo, i) => [repo, iso(NOW - (i + 1) * 24 * HOUR)])), readAt: iso(NOW) },
      news: {
        official: { items: range(3).map((i) => ({ day: '2026-12-20', title: `Post ${i}`, link: `https://www.getmonero.org/${i}.html` })), readAt: iso(NOW) },
        observer: { items: [{ day: '2026-12-20', title: 'FCMP++ code audit', link: 'https://monero.observer/1/' }], readAt: iso(NOW) },
      },
    },
  ];
});
await is('27 pull requests of which none is known or in a list: 6 more are filled in each run, and none is asked for twice', async () => {
  const w = world();
  w.others = { [MONERO]: [...w.lists[MONERO], ...w.others[MONERO]], [OXIDE]: w.lists[OXIDE] };
  w.lists = { [MONERO]: [], [OXIDE]: [] };
  const known = [];
  const asked = [];
  for (const hour of range(6)) {
    known.push(Object.keys((await run(w, hour)).kept.prs.states).length);
    asked.push(...singles(w));
  }
  R.info(`with all of them known, a run asks GitHub ${github(w).length} times`);
  return [[known, asked.length, new Set(asked).size, github(w).length], [[6, 12, 18, 24, 27, 27], 27, 27, 9]];
});
await is('numbers that GitHub does not know do not keep the others out', async () => {
  const w = world();
  const last = w.others[MONERO].slice(-3);
  w.others = { [MONERO]: last };
  for (const hour of range(5)) await run(w, hour);
  return [last.map((x) => JSON.parse(w.kept).prs.states[`${MONERO}#${x.number}`]?.state), ['merged', 'merged', 'merged']];
});
const MADE_UP = ['tevador/a', 'plowsof/b', 'apple/c'];
const CROWDED = JSON.stringify(facts((d) => {
  for (const [i, repo] of MADE_UP.entries()) d.prs[i].repo = repo;
  for (const i of range(4)) d.repos.push({ ...d.repos[0], name: `More ${i}`, href: `https://github.com/cake-tech/${i}`, events: [] });
}));
await is('a run asks GitHub 16 times at most: 3 lists, 6 pull requests and 7 repositories', async () => {
  const w = world({ file: CROWDED, lists: {}, others: {} });
  await run(w);
  const asked = github(w);
  return [[asked.filter((path) => path.endsWith(LIST)), singles(w).length, asked.slice(9)], [MADE_UP.map((repo) => repo + LIST), 6, REPOS]];
});
await is('with more repositories among the pull requests than a run asks for lists, the time of the states does not move', async () => {
  const w = world({ file: CROWDED });
  Object.assign(w.lists, Object.fromEntries(MADE_UP.map((repo) => [repo, []])));
  const { kept, reply } = await run(w);
  return [[kept.prs.readAt, reply.unread, github(w).filter((path) => path.endsWith(LIST)).length], [null, ['prs'], 3]];
});
await is('the last push is asked for only where the address is `https://github.com/<owner>/<name>`', async () => {
  const others = [
    ['https://github.com/tevador/b/', 'https://github.com/tevador/b/tree/main', 'https://github.com/tevador/b#x', 'https://github.com/tevador/b?'],
    ['https://github.com/tevador', `https://gist.github.com/tevador/${HASH.slice(20)}`, 'https://www.eff.org/y?https://github.com/tevador/b'],
  ];
  const asked = [];
  for (const hrefs of others) {
    const w = world({ file: JSON.stringify(facts((d) => { hrefs.forEach((href, i) => { d.repos[i].href = href; }); })) });
    await run(w);
    asked.push(github(w).filter((path) => !path.includes('/issues')));
  }
  return [asked, others.map((hrefs) => REPOS.slice(hrefs.length))];
});
await is('a merged draft reads `merged`, one closed without a merge `closed`, and an issue has no state and is not asked for again', async () => {
  const w = world();
  const [open, draft, merged, closed, notOne] = w.lists[MONERO].slice(1);
  const at = iso(NOW - HOUR);
  Object.assign(open, issue(open.number, 'open', at));
  Object.assign(draft, issue(draft.number, 'draft', at));
  Object.assign(merged, issue(merged.number, 'merged', at), { draft: true });
  Object.assign(closed, issue(closed.number, 'closed', at), { draft: true });
  delete notOne.pull_request;
  const asked = [];
  for (const hour of range(5)) { await run(w, hour); asked.push(...singles(w)); }
  const { states } = JSON.parse(w.kept).prs;
  return [
    [[open, draft, merged, closed, notOne].map((x) => states[`${MONERO}#${x.number}`]?.state), asked.length, asked.filter((path) => path.endsWith(`/${notOne.number}`))],
    [['open', 'draft', 'merged', 'closed', undefined], 20, []],
  ];
});
await is('an older answer never replaces a newer state or push, and a time still to come is not taken', async () => {
  const w = world();
  await run(w);
  const [, older, newer, ahead] = w.lists[MONERO];
  Object.assign(older, issue(older.number, 'closed', iso(NOW - 6 * HOUR)));
  Object.assign(newer, issue(newer.number, 'closed', iso(NOW + HOUR / 2)));
  Object.assign(ahead, issue(ahead.number, 'closed', iso(NOW + 2 * HOUR)));
  Object.assign(w.pushed, { [REPOS[0]]: iso(NOW - 25 * HOUR), [REPOS[1]]: iso(NOW), [REPOS[2]]: iso(NOW + 2 * HOUR) });
  const { prs, repos } = (await run(w, 1)).kept;
  return [
    [[older, newer, ahead].map((x) => prs.states[`${MONERO}#${x.number}`]), REPOS.slice(0, 3).map((repo) => repos.pushes[repo])],
    [
      [{ state: 'open', updatedAt: iso(NOW - 5 * HOUR) }, { state: 'closed', updatedAt: iso(NOW + HOUR / 2) }, { state: 'open', updatedAt: iso(NOW - 5 * HOUR) }],
      [iso(NOW - 24 * HOUR), iso(NOW), iso(NOW - 72 * HOUR)],
    ],
  ];
});
await is('what the file no longer names is dropped', async () => {
  const w = world();
  const before = (await run(w)).kept;
  const gone = facts().prs[0];
  w.file = JSON.stringify(facts((d) => { d.prs.shift(); d.repos.shift(); }));
  const { prs, repos } = (await run(w, 1)).kept;
  const has = (v) => [`${MONERO}#${gone.number}` in v.prs.states, REPOS[0] in v.repos.pushes, REPOS[1] in v.repos.pushes];
  return [[has(before), has({ prs, repos })], [[true, true, true], [false, false, true]]];
});
for (const status of [403, 429]) {
  await is(`a ${status} from GitHub is the last question of the run, and what came before it is kept`, async () => {
    const found = [];
    for (const last of [1, 3, 10, 15]) {
      const w = world({ onGitHub: (n) => n === last && new Response('{}', { status }) });
      const { kept, reply } = await run(w);
      found.push([github(w).length, Object.keys(kept.prs.states).length, Object.keys(kept.repos.pushes).length, reply.unread]);
    }
    return [found, [[1, 0, 0, ['prs', 'repos']], [3, 7, 0, ['repos']], [10, 13, 1, ['repos']], [15, 13, 6, ['repos']]]];
  });
}

/* Each part fails in each way, in a run in which everything has something new. */
const whole = async (make) => { const r = make(); return [await r.text(), { status: r.status, headers: r.headers }]; };
const FAILURES = {
  'no answer in time': (make, { signal }) => new Promise((_, reject) => { signal.addEventListener('abort', () => reject(signal.reason)); }),
  'a body that never ends': (make) => { const { status, headers } = make(); return new Response(new ReadableStream({ pull: () => new Promise(() => {}) }), { status, headers }); },
  'a 404': async (make) => { const [text, { headers }] = await whole(make); return new Response(text, { status: 404, headers }); },
  'a 500': async (make) => { const [text, { headers }] = await whole(make); return new Response(text, { status: 500, headers }); },
  'a body too long': async (make) => { const [text, how] = await whole(make); return new Response(text + ' '.repeat(2 * 1024 * 1024), how); },
  'broken JSON, or a feed without an item': async (make) => { const [text, how] = await whole(make); return new Response(text.startsWith('<') ? text.replace(/<(entry|item)>/g, '') : text.slice(0, -1), how); },
  'a redirect': (make, { redirect }) => { if (redirect === 'error') throw new TypeError('fetch failed'); return make(); },
};
const PARTS = { file: (v) => v.file, pulls: (v) => v.prs, repos: (v) => v.repos, official: (v) => v.news.official, observer: (v) => v.news.observer };
const NEWER = JSON.stringify(facts((d) => { d.checkedAt = '2026-12-25T15:30:00Z'; d.story[0].text = 'Something new.'; }));
async function second(failing) {
  const w = world();
  const before = (await run(w)).kept;
  const moved = issue(w.lists[MONERO][1].number, 'merged', iso(NOW));
  Object.assign(w, { file: NEWER, official: atom(range(4).map(post)), observer: rss([item('Jamtis is here', 2)]), pushed: { ...w.pushed, [REPOS[0]]: iso(NOW) }, failing });
  w.lists[MONERO][1] = moved;
  return { before, after: (await run(w, 1)).kept };
}
const { before: untouched, after: allNew } = await second({});
for (const [what, failure] of Object.entries(FAILURES)) {
  const refused = ['a body too long', 'broken JSON, or a feed without an item'].includes(what);
  await is(`${what}: the part it hits keeps its last good state and time, and the others move on`, async () => {
    const got = {};
    const want = {};
    for (const hit of Object.keys(PARTS)) {
      const { before, after } = await second({ [hit]: failure });
      const same = (part, a, b) => JSON.stringify(PARTS[part](a)) === JSON.stringify(PARTS[part](b));
      got[hit] = Object.keys(PARTS).map((part) => (same(part, after, before) ? 'kept' : same(part, after, allNew) ? 'new' : 'other'));
      want[hit] = Object.keys(PARTS).map((part) => (part === hit ? 'kept' : 'new'));
      if (hit === 'file' && refused) {
        want.file[0] = 'other';
        got.refused = { ...after.file, facts: JSON.stringify(after.file.facts) === JSON.stringify(before.file.facts) };
        want.refused = { facts: true, readAt: iso(NOW + HOUR), refusedSince: iso(NOW + HOUR), problems: 1 };
      }
    }
    return [got, want];
  });
}
await is('control: without a failure all five parts move on', () => [Object.values(PARTS).map((of) => JSON.stringify(of(untouched)) === JSON.stringify(of(allNew))), [false, false, false, false, false]]);

const EVIL = JSON.stringify(facts((d) => {
  d.checkedAt = '2026-12-25T15:30:00Z';
  d[MARK] = MARK;
  d.story[0].text = `${MARK} <b>`;
  d.sources[0].href = `https://${MARK}.org/`;
  d.prs[0].repo = `${MARK}/${MARK}`;
  d.repos[0].href = `https://github.com/${MARK}/${MARK}`;
}));
await is('a refused file changes no byte of `facts`, nothing of it is kept, answered or asked for, and `file` says since when; the first good one clears that', async () => {
  const w = world();
  const good = JSON.stringify((await run(w)).kept.file.facts);
  const found = [];
  for (const [hour, file] of [[1, EVIL], [2, EVIL], [3, '[]'], [4, NEWER]]) {
    const { file: { facts: kept, ...how } } = (await run(Object.assign(w, { file }), hour)).kept;
    const asked = w.asked;
    const { body, text } = await read(w);
    const outside = [w.kept, text, asked.join(' ')].filter((x) => x.includes(MARK)).length;
    found.push([JSON.stringify(kept) === good, JSON.stringify(body.facts) === JSON.stringify(kept), how, isDeepStrictEqual(body.file, how), outside]);
  }
  return [found, [
    [true, true, { readAt: iso(NOW + HOUR), refusedSince: iso(NOW + HOUR), problems: 5 }, true, 0],
    [true, true, { readAt: iso(NOW + 2 * HOUR), refusedSince: iso(NOW + HOUR), problems: 5 }, true, 0],
    [true, true, { readAt: iso(NOW + 3 * HOUR), refusedSince: iso(NOW + HOUR), problems: 1 }, true, 0],
    [false, true, { readAt: iso(NOW + 4 * HOUR), refusedSince: null, problems: 0 }, true, 0],
  ]];
});
await is('a file that is older or much smaller than the last good one is refused by the job', async () => {
  const w = world({ file: NEWER });
  await run(w);
  const smaller = JSON.stringify(facts((d) => { records(179)(d); d.checkedAt = '2026-12-25T15:40:00Z'; }));
  const found = [];
  for (const file of [FILE, smaller]) { const { kept } = await run(Object.assign(w, { file }), 1); found.push([kept.file.problems, JSON.stringify(kept.file.facts) === NEWER]); }
  return [found, [[1, true], [1, true]]];
});
await is('after a file with the four keys, one that has lost any of them is refused by the job, and the last good one stays in the store and in the answer, up to 30 days on', async () => {
  const w = world({ file: FULL });
  await run(w);
  const found = [];
  for (const [i, key] of Object.keys(FOUR).entries()) {
    w.file = JSON.stringify(full((d) => { d.checkedAt = '2026-12-25T15:30:00Z'; delete d[key]; }));
    const hours = 1 + i * 240;
    const { kept: { file } } = await run(w, hours);
    clock = NOW + hours * HOUR;
    const { body } = await read(w).finally(() => { clock = NOW; });
    found.push([file.problems, ...[file, body].map((x) => JSON.stringify(x.facts) === JSON.stringify(full()))]);
  }
  return [found, Object.keys(FOUR).map(() => [1, true, true])];
});
await is('after one without them, one with them is taken by the job, and the address gives it as it is', async () => {
  const w = world();
  await run(w);
  const { kept: { file } } = await run(Object.assign(w, { file: FULL }), 1);
  const { body } = await read(w);
  return [[file.problems, ...[file, body].map((x) => JSON.stringify(x.facts) === JSON.stringify(full()))], [0, true, true]];
});
await is('the same for `versions` and `sizes`: the job takes a file with both after one without, and then none that has lost either', async () => {
  const w = world({ file: FULL });
  await run(w);
  const files = [BOTH, ...Object.keys(TWO).map((key) => JSON.stringify(both((d) => { d.checkedAt = '2026-12-25T15:30:00Z'; delete d[key]; })))];
  const found = [];
  for (const [i, file] of files.entries()) {
    const { kept } = await run(Object.assign(w, { file }), i + 1);
    const { body } = await read(w);
    found.push([kept.file.problems, ...[kept.file, body].map((x) => JSON.stringify(x.facts) === BOTH)]);
  }
  return [found, [[0, true, true], [1, true, true], [1, true, true]]];
});
await is('a store that cannot be read: 500, and nothing is asked or written', async () => {
  const found = [];
  for (const failing of [{ get: () => new Response('', { status: 500 }) }, { get: () => new Response('{') }, { get: () => new Response(JSON.stringify({ result: '{' })) }, { get: () => new Response('{"error":"ERR"}') }, 'no address']) {
    const w = world({ kept: '{"v":1}', ...(failing === 'no address' ? {} : { failing }) });
    if (failing === 'no address') delete process.env.KV_REST_API_URL;
    const { status, reply } = await run(w);
    Object.assign(process.env, ENV);
    found.push([status, reply, w.asked, w.kept]);
  }
  return [found, found.map(() => [500, { ok: false, error: 'store read failed' }, [], '{"v":1}'])];
});
await is('no secret, no request\'s secret or a wrong one: 401 before anything is read or asked', async () => {
  const found = [];
  for (const [auth, secret] of [[undefined, SECRET], ['', SECRET], ['Bearer wrong', SECRET], [SECRET, SECRET], ['Bearer undefined', undefined], ['Bearer ', '']]) {
    const w = world({ kept: '{}' });
    if (secret === undefined) delete process.env.CRON_SECRET; else process.env.CRON_SECRET = secret;
    const res = await run(w, 0, { auth: auth ?? null });
    Object.assign(process.env, ENV);
    found.push([res.status, res.reply.ok, w.store, w.asked]);
  }
  return [found, found.map(() => [401, false, [], []])];
});
await is('a store that cannot be written, or a run in which nothing answers, is a 500, and the second writes nothing', async () => {
  const unwritten = world({ failing: { set: () => new Response('', { status: 500 }) } });
  const a = await run(unwritten);
  const silent = world();
  const before = (await run(silent), silent.kept);
  silent.failing = Object.fromEntries(Object.keys(PARTS).map((part) => [part, FAILURES['a 500']]));
  const b = await run(silent, 1);
  return [[a.status, a.reply.error, b.status, b.reply.error, silent.store, silent.kept === before], [500, 'store write failed', 500, 'nothing was read', [`get ${KEY}`], true]];
});
await is('a run in which only one list answers keeps the state that it brought, and no time moves', async () => {
  const w = world();
  const { kept } = await run(w);
  const [, moved] = w.lists[MONERO];
  Object.assign(moved, issue(moved.number, 'merged', iso(NOW)));
  w.failing = Object.fromEntries(['file', 'repos', 'official', 'observer'].map((part) => [part, FAILURES['a 500']]));
  delete w.lists[OXIDE];
  w.others = {};
  const next = await run(w, 1);
  kept.prs.states[`${MONERO}#${moved.number}`] = { state: 'merged', updatedAt: iso(NOW) };
  return [[next.status, next.reply.written, next.kept], [200, true, kept]];
});
await is('with nothing in the store a refused file writes nothing, and a good one begins', async () => {
  const found = [];
  for (const file of [EVIL, FILE]) {
    const { status, reply, kept } = await run(world({ file }));
    found.push([status, reply.error, kept?.file.problems]);
  }
  return [found, [[500, 'there is no good file', undefined], [200, undefined, 0]]];
});
await is('of a kept file that does not pass any more nothing is asked for, and it keeps no good one out', async () => {
  const w = world();
  const { kept } = await run(w);
  kept.file.facts.checkedAt = '2027-01-01T00:00:00Z';
  Object.assign(w, { kept: JSON.stringify(kept), failing: { file: FAILURES['a 404'] } });
  const { reply } = await run(w, 1);
  const asked = github(w);
  w.failing = {};
  const { file } = (await run(w, 2)).kept;
  return [[reply.error, asked, file.facts.checkedAt, file.problems], ['there is no good file', [], facts().checkedAt, 0]];
});
await is('what goes wrong inside of a run is a 500 without a word about it, and nothing is written', async () => {
  const w = world();
  let calls = 0;
  const { status, reply, kept } = await run(w, 0, { clock: () => { if (++calls > 1) throw new Error(MARK); return 0; } });
  return [[status, reply, kept], [500, { ok: false, error: 'upgrade failed' }, null]];
});
await is('a part of another form in the store counts as never read, and the rest is used', async () => {
  const w = world();
  const { kept } = await run(w);
  const { body } = await read(w);
  const never = { states: { states: {}, statesReadAt: null }, pushes: { pushes: {}, pushesReadAt: null }, official: { official: [], officialReadAt: null }, observer: { observer: [], observerReadAt: null } };
  const BENT = [
    ['github', 'states', (v) => { v.prs.states[`${MONERO}#1`] = { state: 'lost', updatedAt: iso(NOW) }; }],
    ['github', 'states', (v) => { v.prs.states[`${MONERO}#1`] = { state: 'open', updatedAt: 5 }; }],
    ['github', 'states', (v) => { v.prs.readAt = 'soon'; }],
    ['github', 'pushes', (v) => { v.repos.pushes = []; }],
    ['github', 'pushes', (v) => { v.repos.pushes['a/b'] = 5; }],
    ['news', 'official', (v) => { v.news.official.items[0].link = `https://${MARK}.org/`; }],
    ['news', 'official', (v) => { v.news.official.items[0].day = 'soon'; }],
    ['news', 'observer', (v) => { v.news.observer.items[0].link = 'https://monero.observer/x.zip'; }],
    ['news', 'observer', (v) => { v.news.observer.items = {}; }],
    ['news', 'observer', (v) => { v.news.observer.readAt = 5; }],
  ];
  const found = [];
  for (const [, , change] of BENT) { const v = structuredClone(kept); change(v); found.push((await read({ ...w, kept: JSON.stringify(v) })).body); }
  /* and a value without any part does not stop the job */
  for (const value of ['text', [], { v: 2 }]) found.push((await run({ ...world(), kept: JSON.stringify(value) })).kept);
  return [found, [...BENT.map(([group, part]) => ({ ...body, [group]: { ...body[group], ...never[part] } })), kept, kept, kept]];
});
await is('an answer has 8 s', async () => {
  const waits = new Set();
  globalThis.setTimeout = (work, ms) => { waits.add(ms); return ownTimeout(work, ms); };
  try { await run(world(), 0, { answerMs: undefined }); } finally { globalThis.setTimeout = ownTimeout; }
  return [[...waits], [8000]];
});
await is('after 44 s no question is started, and none is waited for: what there is gets written', async () => {
  let t = 0;
  const slow = world({ onGitHub: () => { t += 7000; } });
  const a = await run(slow, 0, { clock: () => t });
  t = 0;
  const stuck = world({ onGitHub: (n, { signal }) => { t = 43_990; return n > 1 && FAILURES['no answer in time'](null, { signal }); } });
  const b = await run(stuck, 0, { clock: () => t, answerMs: 8000 });
  return [[github(slow).length, a.reply.written, b.reply.written, b.took < 4000], [7, true, true, true]];
});

/* ── the news ── */

const TITLES = [
  ['[ANN] [CCS] Jamtis moves on', 'Jamtis moves on'],
  ['Helios &amp; Selene: the new CURVES&#39; state', 'Helios & Selene: the new CURVES\' state'],
  ['<![CDATA[A turnstile for old coins]]>', 'A turnstile for old coins'],
  ['\u202eStressnet\u200b goes\n  on', 'Stressnet goes on'],
  [`Quantum ${'x'.repeat(200)}`, `Quantum ${'x'.repeat(151)}…`],
  [`Cuprate ${'x'.repeat(152)}`, `Cuprate ${'x'.repeat(152)}`],
  [`Curves ${'x'.repeat(151)}\u{1f600} and more`, `Curves ${'x'.repeat(151)}…`],
  ['FCMP&#43;&#43; &#x201C;beta&#X201d;&#8238; &#38; more&#9999999; &#xDB40;&#x200B;&#xDC01;', 'FCMP++ “beta” & more'],
  ['[Monero Tech] Weekly notes', 'Weekly notes'],
  ['Research Lab meeting', 'Research Lab meeting'],
  ['Bulletproofs++ paper', 'Bulletproofs++ paper'],
  ['Next hard fork', 'Next hard fork'],
];
const NOT_THERE = ['XMR price analysis', 'A shop takes Monero', 'Carrot a < b', 'Carrot &#60;b&#62;', '[Carrot]', 'Haveno 1.2 released'];
await is('of Monero Observer\'s feed 131,072 bytes are read and the newest 12 about the upgrade kept: tags, entities and invisible characters gone, no coin, no shop, and not the item that the cut goes through', async () => {
  const size = 2_200;
  const items = [...NOT_THERE, ...TITLES.map(([title]) => title), 'FCMP++ 13'].map((title, i) => ({ ...item(title, i), text: 'x'.repeat(size) }));
  const w = world({ observer: rss([...items, ...range(60).map((i) => ({ ...item('A shop', i), text: 'x'.repeat(size) }))]) });
  bytesRead = 0;
  const { kept } = await run(w);
  const read1 = bytesRead;
  /* the 131,072 bytes end inside of the last item that is about it */
  const filler = (n) => rss([item('FCMP++ whole', 1), { ...item('A shop', 2), text: 'x'.repeat(n) }, item('FCMP++ cut', 3)]);
  const n = 131_072 - Buffer.byteLength(filler(0)) + 20;
  const cut = (await run(world({ observer: filler(n) }))).kept.news.observer.items.map((x) => x.title);
  const there = (await run(world({ observer: filler(n - 40) }))).kept.news.observer.items.map((x) => x.title);
  return [
    [read1, kept.news.observer.items.map((x) => x.title), kept.news.observer.items[0], cut, there],
    [131_072, TITLES.map(([, title]) => title), { day: '2026-12-20', title: 'Jamtis moves on', link: `https://monero.observer/${NOT_THERE.length}/` }, ['FCMP++ whole'], ['FCMP++ whole', 'FCMP++ cut']],
  ];
});
await is('each of the 15 words, in any case, makes a headline one about the upgrade', async () => {
  const words = ['fcmp', 'Carrot', 'JAMTIS', 'helios', 'Selene', 'TURNSTILE', 'StressNet', 'curve', 'Quantum', 'BULLETPROOFS', 'cuprate', 'Research Lab', 'MONERO TECH', 'Hard Fork', 'network upgrade'];
  const found = [];
  for (const word of words) found.push(...(await run(world({ observer: rss([item('A shop'), item(`About ${word}`)]) }))).kept.news.observer.items.map((x) => x.title));
  return [found, words.map((word) => `About ${word}`)];
});
await is('when `Range` is not honoured the feed is dropped unread, and an answer longer than was asked for as soon as it is too long: the last good news stay', async () => {
  const w = world();
  const { kept } = await run(w);
  const text = rss([item('Jamtis is here', 2)]);
  const found = [];
  const long = text.padEnd(200_000);
  for (const [body, how] of [[text], [text, { status: 206, headers: { 'content-range': 'bytes 100-200/300' } }], [text, { status: 206 }], [long, { status: 206, headers: { 'content-range': 'bytes 0-131071/200000' } }]]) {
    bytesRead = dropped = 0;
    w.failing = { observer: () => new Response(counted(body), how) };
    found.push([isDeepStrictEqual((await run(w, 1)).kept.news.observer, kept.news.observer), bytesRead, dropped]);
  }
  return [found, [[true, 0, 1], [true, 0, 1], [true, 0, 1], [true, 9 * 16_384, 1]]];
});
await is('a headline needs a day, and a plain link to a page of the feed\'s own host once its entities are decoded; a feed that has none about the upgrade gives an empty list with its time', async () => {
  const bad = [
    { ...item('FCMP++'), link: 'https://github.com/x' }, { ...item('FCMP++'), link: 'https://monero.observer.example.org/x' }, { ...item('FCMP++'), link: 'http://monero.observer/x' },
    { ...item('FCMP++'), link: 'https://a@monero.observer/x' }, { ...item('FCMP++'), link: 'https://monero.observer/&#34;x' }, { ...item('FCMP++'), link: 'https://monero.observer/x&#46;zip' }, { ...item('FCMP++'), date: 'soon' }, { ...item('FCMP++'), date: '' },
  ];
  const fine = { title: 'FCMP++ is fine', link: 'https://monero.observer/fcmp&#43;&#x2b;-alpha/' };
  const w = world({ observer: rss([...bad, fine]), official: atom([{ title: 'Elsewhere', link: 'https://monero.observer/x' }, { title: 'No day', link: 'https://www.getmonero.org/x', day: 'x' }, post(1)]) });
  const { news } = (await run(w)).kept;
  const none = (await run(Object.assign(w, { observer: rss([item('A shop')]) }), 1)).kept.news.observer;
  return [
    [news.observer.items.map((x) => [x.title, x.link]), news.official.items.map((x) => x.title), none],
    [[['FCMP++ is fine', 'https://monero.observer/fcmp++-alpha/']], ['Post 1'], { items: [], readAt: iso(NOW + HOUR) }],
  ];
});
await is('of getmonero.org the newest 12 posts are kept, and a feed in the form of the real one is read', async () => {
  const many = (await run(world({ official: atom(range(15).map(post)) }))).kept.news.official.items;
  const inItsForm = (await run(world({ official: fixture('getmonero-feed.xml') }))).kept.news.official.items;
  return [
    [many.map((x) => x.title), inItsForm],
    [range(12).map((i) => `Post ${i}`), [
      { day: '2026-07-20', title: 'Monero Missions #7', link: 'https://www.getmonero.org/2026/07/20/monero-missions-7.html' },
      { day: '2026-06-15', title: 'Community member\'s guide to CCS & funding', link: 'https://www.getmonero.org/2026/06/15/ccs-funding-guide.html' },
      { day: '2026-05-01', title: 'Hard fork scheduled: FCMP++ activation window', link: 'https://www.getmonero.org/2026/05/01/fcmp-hard-fork.html' },
    ]],
  ];
});
await is('a feed that is made to be slow to read does not hold the run up', async () => {
  const slow = '<'.repeat(100 * 1024);
  const { reply, took } = await run(world({ official: atom([{ ...post(1), title: slow }]), observer: rss([item(slow)]) }));
  return [[reply.unread, reply.written, took < 3000], [['official', 'observer'], true, true]];
});
await is('a post of 2 MB of unfinished tags is through in under half a second, in a run and at src=getmonero, and the post after it is read', async () => {
  const found = [];
  for (const tag of ['<title', '<link href="', '<published>']) {
    const w = world({ official: `<feed><entry>${tag.repeat(2_090_000 / tag.length)}</entry>${atom([post(1)])}` });
    const { kept, took } = await run(w);
    const from = performance.now();
    const { body } = await read(w, 'src=getmonero&n=5');
    const waited = performance.now() - from;
    found.push([kept.news.official.items.map(({ link }) => link), took < 500, body.items.map(({ url }) => url), waited < 500]);
  }
  const link = post(1).link;
  return [found, Array(3).fill([[link], true, [link], true])];
});

/* ═════════════════════════════════════════════════════════════════════════ */
R.group('C · the address');

const LIVE = 's-maxage=900, stale-while-revalidate=3600';
await is('live: the last good file and what belongs to it, from one read of the store and nobody else', async () => {
  const w = world();
  const { kept } = await run(w);
  const { status, cache, text, body, asked } = await read(w);
  const size = (x) => `${Buffer.byteLength(x)} bytes (${gzipSync(x).length} with gzip)`;
  R.info(`the stored value has ${size(w.kept)}, the answer ${size(text)}`);
  return [
    [status, cache, asked, { ...body, facts: JSON.stringify(body.facts) === JSON.stringify(facts()) }],
    [200, LIVE, [`get ${KEY}`], {
      source: 'upgrade', status: 'live', facts: true, file: { readAt: iso(NOW), refusedSince: null, problems: 0 },
      github: { states: kept.prs.states, statesReadAt: iso(NOW), pushes: kept.repos.pushes, pushesReadAt: iso(NOW) },
      news: { official: kept.news.official.items, officialReadAt: iso(NOW), observer: kept.news.observer.items, observerReadAt: iso(NOW) },
    }],
  ];
});
await is('its bytes are those of a time without parts, for a file with none of the six keys that it may lack, with four and with all: these keys in this order, and the facts as they are stored', async () => {
  const found = [];
  for (const file of [FILE, FULL, BOTH]) {
    const w = world({ file });
    const { kept: { file: { facts: stored, ...how }, prs, repos, news: { official, observer } } } = await run(w);
    const { text } = await read(w);
    found.push([JSON.stringify(stored) === JSON.stringify(JSON.parse(file)), text === JSON.stringify({
      source: 'upgrade', status: 'live', facts: stored, file: how,
      github: { states: prs.states, statesReadAt: prs.readAt, pushes: repos.pushes, pushesReadAt: repos.readAt },
      news: { official: official.items, officialReadAt: official.readAt, observer: observer.items, observerReadAt: observer.readAt },
    })]);
  }
  return [found, Array(3).fill([true, true])];
});
const ONLY = ['fork', 'protocols', 'versions', 'sizes'];
await is('a part is that key as the whole answer has it, with the same `checkedAt` and `file` and nothing else, from one read of the store. One that the stored file lacks is null', async () => {
  const found = [];
  const want = [];
  const sizes = [];
  for (const file of [FILE, FULL, BOTH]) {
    const w = world({ file });
    await run(w);
    await run(Object.assign(w, { file: EVIL }), 1); // so that `file` has something to tell
    const { body: whole } = await read(w);
    for (const part of ONLY) {
      const { status, cache, text, body, asked } = await read(w, `src=upgrade&part=${part}`);
      found.push([status, cache, asked, body]);
      want.push([200, LIVE, [`get ${KEY}`], {
        source: 'upgrade', status: 'live', facts: { schema: 1, checkedAt: whole.facts.checkedAt, [part]: whole.facts[part] ?? null },
        file: { readAt: iso(NOW + HOUR), refusedSince: iso(NOW + HOUR), problems: 5 },
      }]);
      if (file === BOTH) sizes.push(`${part} ${Buffer.byteLength(text)} (${gzipSync(text).length} with gzip)`);
    }
  }
  R.info(`the bytes of each part of the third file: ${sizes.join(', ')}`);
  return [found, want];
});
/* what is asked for: the whole, then each part. When there is nothing to show: */
const ASKED = ['src=upgrade', ...ONLY.map((part) => `src=upgrade&part=${part}`)];
const NO_PART = { source: 'upgrade', status: 'unavailable', facts: null, file: { readAt: null, refusedSince: null, problems: null } };
const NOTHING = [{
  ...NO_PART,
  github: { states: {}, statesReadAt: null, pushes: {}, pushesReadAt: null }, news: { official: [], officialReadAt: null, observer: [], observerReadAt: null },
}, ...ONLY.map(() => NO_PART)];
await is('unavailable, the whole and each part: the same keys, null or empty, for 30 s, when the store is empty, broken, unreachable, not set up, of another form, or its facts do not pass by the clock of the request', async () => {
  const w = world();
  const { kept } = await run(w);
  const value = (change) => { const v = structuredClone(kept); change(v); return { kept: JSON.stringify(v) }; };
  const worlds = {
    empty: { kept: null }, broken: { kept: '{' }, unreachable: { failing: { get: () => new Response('', { status: 500 }) } }, 'no answer': { failing: { get: () => { throw new TypeError('fetch failed'); } } }, 'not set up': {},
    'of another form': { kept: '[]' }, 'no file part': value((v) => { delete v.file; }), 'no facts': value((v) => { v.file.facts = null; }), 'facts with a fault': value((v) => { v.file.facts.fork.date = '2027-03-01'; }),
    'facts from the future': value((v) => { v.file.facts.checkedAt = '2026-12-25T16:03:00Z'; }),
    'no such time': value((v) => { v.file.readAt = 5; }), 'no such time of a refusal': value((v) => { v.file.refusedSince = 'soon'; }), 'no such number': value((v) => { v.file.problems = '1'; }),
  };
  const found = {};
  for (const [name, over] of Object.entries(worlds)) {
    if (name === 'not set up') delete process.env.KV_REST_API_URL;
    found[name] = [];
    for (const search of ASKED) {
      const { status, cache, body, asked } = await read({ ...world(), kept: w.kept, ...over }, search);
      found[name].push([status, cache, body, asked.filter((x) => !x.startsWith('get '))]);
    }
    Object.assign(process.env, ENV);
  }
  return [found, Object.fromEntries(Object.keys(worlds).map((name) => [name, NOTHING.map((body) => [200, 's-maxage=30', body, []])]))];
});
await is('what goes wrong while an answer is made is the unavailable one, the whole and each part', async () => {
  const w = world();
  await run(w);
  const tells = Date.now;
  const found = [];
  for (const search of ASKED) {
    let looks = 0;
    Date.now = () => { if (++looks === 1) throw new Error(MARK); return tells(); }; // the check needs the time first
    const { status, cache, body } = await read(w, search).finally(() => { Date.now = tells; });
    found.push([status, cache, body]);
  }
  return [found, NOTHING.map((body) => [200, 's-maxage=30', body])];
});
await is('another parameter, a part that is none, or another way to write the address is a 400, never cached, and nobody is asked', async () => {
  const found = [];
  const ways = [
    'src=upgrade&n=5', 'src=upgrade&repo=a/b', 'src=upgrade&x=1', 'src=Upgrade', 'SRC=upgrade', 'src=upgrade&src=upgrade', 'src=upgrade%20',
    ...['news', '', 'Fork', 'fork%20', 'fork,sizes', 'github', 'facts', 'constructor', ...Object.keys(TABLES[4].f).filter((key) => !ONLY.includes(key))].map((part) => `src=upgrade&part=${part}`),
    'src=upgrade&part', 'src=upgrade&part=fork&part=fork', 'src=upgrade&part=fork&part=sizes', 'part=fork&src=upgrade', 'src=upgrade&PART=fork', 'src=upgrade&part=fork&n=5',
    'part=fork', 'src=mrl&part=fork', 'src=blockrecord&part=fork',
  ];
  for (const search of ways) { const { status, cache, asked } = await read(world(), search); found.push([search, status, cache, asked]); }
  return [found, ways.map((search) => [search, 400, 'no-store', []])];
});

/* ═════════════════════════════════════════════════════════════════════════ */
R.group('D · schedule and log');

await is('every hour at minute 52, on which only the recorder runs too, for 60 s at most', () => {
  const { crons, functions } = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'));
  const runsAt = (minutes, m) => minutes.split(',').some((x) => (x.startsWith('*') ? m % Number(x.split('/')[1] ?? 1) === 0 : Number(x) === m));
  const at52 = crons.filter(({ schedule }) => runsAt(schedule.split(' ')[0], 52)).map(({ path, schedule }) => [path, schedule]);
  return [[at52, functions['api/cron/upgrade.js']], [[['/api/cron/record', '* * * * *'], ['/api/cron/upgrade', '52 * * * *']], { maxDuration: 60 }]];
});
await is('a line of the log and a reply of the job hold counts, times and words of ours, and nothing from outside', () => {
  const PART = '(?:file|prs|repos|official|observer)';
  const line = new RegExp(`^\\[upgrade\\] unread=(?:none|${PART}(?:,${PART})*) problems=(?:\\d+|null) states=\\d+/\\d+ pushes=\\d+ official=\\d+ observer=\\d+ github=\\d+ written=(?:true|false) ms=\\d+$`);
  const odd = said.filter(([how, text]) => how !== 'log' || !line.test(text));
  return [[said.length > 100, odd, replies.filter((text) => text.includes(MARK))], [true, [], []]];
});

process.exitCode = R.finish();
