/**
 * api/_updates-core.js — the facts of the Updates page: the check they have to pass, what is kept of
 * them, and what `/api/feeds?src=upgrade` answers, as a whole or for one part (XMRIRISH-20261225-46).
 *
 * The facts are one JSON file in the public repository aqua-019/irishupdates. A daily task writes it,
 * and no person reads it before a visitor does (ledger R-13): `checkUpdates` is what stands between
 * the two. It is `scripts/check-core.mjs` of that repository at commit
 * 83c5fe823444af0bd935101c75600ee324f130ad, with the same shape, limits, patterns, hosts, accounts and
 * rules (XMRIRISH-20261226-70). This copy is the one that counts here. Only data is ever read from there,
 * never code, so a rule that changes there changes here only by hand.
 *
 * A problem says where it is and which rule it breaks, never what the file has there: no host, no
 * account and no name, which the check there does say. Of a refused file the job keeps the number of its
 * problems and nothing else.
 *
 * Underscore-prefixed, so Vercel makes no function of it. CommonJS, like the job and the feed.
 */
'use strict';

/* ── the check ─────────────────────────────────────────────────────────── */

const SCHEMA = 1;
const FACTS_MAX_BYTES = 200_000;
const MAX_PROBLEMS = 60; // where the look at the shape ends

/* Links may only go to these hosts. At GitHub anybody can make a page, so links there, and the
   repositories in `prs`, may only name these accounts. A new host or account is added by hand, on
   purpose, here and in the other repository, and with it the hash in api/_tests/verify-upgrade.mjs. */
const HOSTS = [
  'arxiv.org', 'blog.google', 'ccs.getmonero.org', 'claude.com', 'cryptography-letter.ai', 'cuprate.org', 'cyber.gouv.fr',
  'gist.github.com', 'github.com', 'hexagonmath.org', 'libera.monerologs.net', 'magicgrants.org', 'monero.observer',
  'mrelay.p2pool.observer', 'ncsc.gov.uk', 'openai.com', 'projectbullrun.org', 'repo.getmonero.org',
  'reports.zksecurity.xyz', 'www.anthropic.com', 'www.bsi.bund.de', 'www.eff.org', 'www.getmonero.org',
  'www.nist.gov', 'www.nsa.gov', 'www.whitehouse.gov',
];
const ACCOUNTS = [
  'anthropics', 'apple', 'ArticMine', 'brainchainz', 'cake-tech', 'Cuprate', 'deverickapollo', 'jeffro256', 'monero-oxide',
  'monero-project', 'plowsof', 'SChernykh', 'seraphis-migration', 'tevador', 'trailofbits', 'WeebDataHoarder', 'xmrig',
];

const s = (max, min = 1) => ({ t: 'string', max, min });
const oneOf = (...v) => ({ t: 'enum', v });
const num = (min, max) => ({ t: 'number', min, max });
const list = (of, min, max) => ({ t: 'list', of, min, max });
const obj = (f) => ({ t: 'object', f });
const nil = (of) => ({ t: 'null', of });
const opt = (of) => ({ ...of, opt: true }); // a key that a file may do without
const day = { t: 'day' }, time = { t: 'time' }, bool = { t: 'bool' }, link = { t: 'link' }, id = { t: 'id' };
const links = list(link, 1, 4), someLinks = list(link, 0, 4);
const tone = oneOf('done', 'lean', 'open');
const point = obj({ text: s(320), links: someLinks });

const SHAPE = obj({
  schema: num(SCHEMA, SCHEMA),
  checkedAt: time,
  fork: obj({ set: bool, date: nil(day), height: nil(num(3_000_000, 9_999_999)), label: s(40), text: s(240), points: list(point, 0, 8), href: link }),
  head: obj({ title: list({ ...s(80), edges: true }, 1, 5), lede: s(900) }),
  brief: list(obj({ title: s(30), text: s(260) }), 4, 4),
  stages: list(obj({ id, name: s(24), state: s(40), tone, text: s(200), to: oneOf('decisions', 'work', 'changes', 'when', 'curves'), links }), 5, 5),
  story: list(obj({ on: day, label: s(24), title: s(50), text: s(320), links }), 8, 24),
  decisions: list(obj({ id, state: tone, title: s(80), text: s(400), by: s(60), links }), 12, 50),
  poll: obj({ on: day, href: link, columns: list(s(20), 4, 4), rows: list(obj({ id, text: s(140), votes: list(num(0, 200), 4, 4) }), 1, 10) }),
  activation: list(obj({ who: s(30), month: num(0, 12), text: s(80) }), 0, 40),
  targets: list(obj({ at: day, label: s(24), kind: oneOf('meeting', 'due', 'target', 'outside'), approx: bool, text: s(240), links }), 3, 30),
  meetings: list(obj({ at: time, name: s(60), href: link }), 0, 6),
  changes: list(obj({ id: oneOf('ring', 'curves', 'turnstile', 'addresses', 'seeds', 'fees', 'headers', 'relay', 'blocks', 'audits', 'postquantum'), name: s(50), state: s(40), tone, text: s(200), who: list(s(30), 1, 6), href: link, points: list(point, 1, 20) }), 11, 11),
  strength: list(obj({ id, name: s(50), today: num(1, 256), next: num(1, 256), note: s(200, 0), links }), 2, 4),
  compare: list(obj({ name: s(60), today: s(60), next: s(60), values: list(num(0, 100_000), 2, 2), links }), 3, 12),
  curves: list(obj({ name: s(40), value: s(80), text: s(200), links }), 5, 20),
  prs: list(obj({ repo: { t: 'repo' }, number: num(1, 99_999), title: s(90), state: oneOf('open', 'draft', 'merged', 'closed'), last: s(220) }), 10, 60),
  milestone: obj({ closed: num(0, 9999), open: num(0, 9999), href: link }),
  releases: list(obj({ id: oneOf('latest', 'next', 'fork', 'test'), name: s(40), value: s(30), text: s(200), links }), 4, 4),
  repos: list(obj({ name: s(50), role: s(60), state: s(300), href: link, events: list(obj({ on: day, text: s(140), kind: oneOf('opened', 'merged', 'tagged', 'closed', 'comment') }), 0, 40) }), 4, 14),
  channels: { t: 'map', max: 12, of: s(40) },
  messages: list(obj({ at: time, channel: { t: 'channel' }, who: s(30), text: s(260), href: link }), 10, 120),
  people: list(obj({ name: s(30), github: { t: 'handle' }, role: s(50), lead: bool, text: s(260), links }), 10, 50),
  outside: list(obj({ on: day, who: s(60), kind: oneOf('agency', 'lab', 'paper', 'letter', 'browser'), text: s(300), links }), 4, 40),
  ready: list(obj({ name: s(50), state: s(30), tone, text: s(200), on: day, links }), 3, 24),
  funding: list(obj({ who: s(30), what: s(80), raised: num(0, 100_000), goal: num(0, 100_000), on: day, links }), 0, 20),
  sources: list(obj({ name: s(40), text: s(60), href: link }), 3, 12),
  phases: opt(list(obj({ fork: s(12), brings: s(60), state: s(30), next: bool, links }), 3, 6)),
  curveText: opt(obj({ lede: s(240), cost: s(160), pair: s(300), note: s(200, 0), names: list(s(20), 3, 3), links })),
  drawings: opt(obj({ addresses: list(obj({ text: s(16), tone }), 2, 3), audits: list(obj({ text: s(12), tone }), 3, 6) })),
  protocols: opt(list(obj({
    id: oneOf('fcmp', 'seraphis', 'jamtis', 'carrot', 'cuprate'), state: s(40), tone, when: s(50), line: s(90), now: s(500), links,
    figures: list(obj({ id, name: s(40), value: s(40), note: s(120, 0), links }), 0, 20),
    parts: list(obj({ name: s(24), length: num(1, 1000), text: s(120) }), 0, 8),
    tiers: list(obj({ name: s(24), can: s(120), cannot: s(120, 0) }), 0, 8),
  }), 5, 5)),
  versions: opt(list(obj({
    id: oneOf('monero', 'p2pool', 'xmrig', 'monero-node', 'superbrain', 'superpay', 'monerospace', 'superstress', 'superatomic'),
    name: s(30), value: s(16), on: day, note: s(120, 0), links,
  }), 3, 12)),
  sizes: opt(obj({ full: num(100, 5000), pruned: num(20, 2000), on: day, note: s(160, 0), links })),
});

const RE = {
  id: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  day: /^20\d\d-\d\d-\d\d$/,
  time: /^20\d\d-\d\d-\d\dT\d\d:\d\d:00Z$/,
  repo: /^[A-Za-z0-9][\w-]{0,38}\/[A-Za-z0-9][\w.-]{0,59}$/,
  handle: /^(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))?$/,
  // angle brackets, at-signs, backslashes, control characters, and invisible or direction-changing characters
  bad: /[<>@\\\p{Cc}\p{Cf}\p{Cs}\p{Default_Ignorable_Code_Point}\u2028\u2029\u2800\ufffc\ufffd]/u,
  // letters that are not Latin (but for µ and ℓ), loose accents, wide forms, and spaces of another kind
  strange: /(?![\p{Script=Latin}µℓ])\p{L}|[\p{M}\p{Nl}\u3000-\u303f\uff00-\uffef]|(?! )\p{Z}/u,
  // a word that no sentence has: 60 characters, or 26 letters and digits with a digit among them
  long: /\S{60,}|(?=[A-Za-z]*\d)[A-Za-z0-9]{26,}/,
  // what reads like the name of a website, and the files that only look like one
  site: /(?<![\p{L}\p{N}.-])[\p{L}\p{N}.-]*[\p{L}\p{N}-]\.\p{L}{2,}/gu,
  file: /\.(?:cpp|hpp|json|toml|yml|txt|cmake)$/i,
  fork: /^(?:v\d{1,3}|Later)$/,
  version: /^\d+(?:\.\d+){1,3}$/,
};
const WEB_ADDRESS = /https?:\/\/|www\./i;
/* what may tell the date of the fork: a dated page of getmonero.org, or a release */
const PRIMARY = /^https:\/\/(?:www\.getmonero\.org\/\d{4}\/|github\.com\/monero-project\/monero\/releases\/tag\/)/;

/** `text` names a moment, and is how that moment is written: 30 February would come back as 2 March. */
function isMoment(text) {
  const ms = Date.parse(text);
  return Number.isFinite(ms) && new Date(ms).toISOString() === text;
}
const isDay = (v) => typeof v === 'string' && RE.day.test(v) && isMoment(`${v}T00:00:00.000Z`);
const isTime = (v) => typeof v === 'string' && RE.time.test(v) && isMoment(v.replace('Z', '.000Z'));

/* A link leads to a page to read, never to a file to save. At the hosts where anybody can leave a file only
   these pages count. Elsewhere the name at the end of the address decides. */
const PAGES = {
  'github.com': /^\/[\w-]+(?:\/[\w.-]+(?:\/(?:issues|pulls|discussions|milestones|releases|tags|(?:issues|pull|discussions|milestone)\/\d+|commit\/[0-9a-f]{7,40}|releases\/(?:latest|tag\/[\w.+-]+)|(?:blob|tree)\/[\w.+/-]+))?)?\/?$/,
  'gist.github.com': /^\/[\w-]+(?:\/[0-9a-f]{20,40})?\/?$/,
  'repo.getmonero.org': /^\/[\w.-]+\/[\w.-]+(?:\/-\/(?:merge_requests|issues)\/\d+)?\/?$/,
};
const TO_READ = /\.(?:html?|md|pdf|txt)$/i;
const ENDING = /\.(?=[a-z\d]{1,12}$)\d*[a-z][a-z\d]*$/i; // with a letter in it: 0.18.5.1 has none
const PAPER = /^\d{4}\.\d{4,5}(?:v\d+)?$/; // 2612.13694v1 is a paper

/** The address `u`, at a host on the list, leads to a page. */
function leadsToAPage(u) {
  let path;
  try { path = decodeURIComponent(u.pathname); } catch (_) { return false; }
  const page = PAGES[u.hostname];
  if (page) return page.test(path) && (!u.search || (u.hostname === 'gist.github.com' && /^\?permalink_comment_id=\d+$/.test(u.search)));
  const name = path.split('/').filter(Boolean).at(-1) ?? '';
  return !ENDING.test(name) || TO_READ.test(name) || PAPER.test(name);
}

/** What is wrong with a link, or ''. */
function linkProblem(v) {
  if (typeof v !== 'string') return 'is not a link';
  if (v.length > 300 || !/^https:\/\/[\x21-\x7e]+$/.test(v) || /["'<>\\^`{|}]/.test(v)) return 'is not a plain https link';
  let u;
  try { u = new URL(v); } catch (_) { return 'is not a link'; }
  if (u.username || u.password || u.port) return 'has a login or a port in it';
  if (!HOSTS.includes(u.hostname)) return 'goes to a host that is not on the list';
  if (!v.startsWith(`https://${u.hostname}/`)) return 'is not written plainly';
  if (/^(?:gist\.)?github\.com$/.test(u.hostname) && !ACCOUNTS.includes(u.pathname.split('/')[1])) return 'goes to a GitHub account that is not on the list';
  if (!leadsToAPage(u)) return 'leads to a file and not to a page';
  return '';
}

/** A text may name a website only if it is on the list, where it may have a `www.` before it. */
const mayBeNamed = (name) => RE.file.test(name) || HOSTS.includes(name.toLowerCase()) || HOSTS.includes(`www.${name.toLowerCase()}`);

const isRecord = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Puts into `out` what is wrong with `v` by `rule`. `at` is the place. */
function walk(rule, v, at, out) {
  const bad = (what) => { if (out.length < MAX_PROBLEMS) out.push(`${at} ${what}`); };
  const isIn = (n) => n >= rule.min && n <= rule.max;
  const range = `${rule.min} to ${rule.max}`;
  switch (rule.t) {
    case 'string':
      if (typeof v !== 'string') return bad('is not text');
      if (!isIn(v.length)) bad(`has ${v.length} characters, allowed ${range}`);
      if (v !== v.trim() && !rule.edges) bad('starts or ends with a space');
      if (RE.bad.test(v)) bad('has a character that is not allowed');
      if (WEB_ADDRESS.test(v)) bad('has a web address in its text');
      if (RE.long.test(v)) bad('has a word that is too long');
      if (RE.strange.test(v)) bad('has a letter or a space of another kind');
      for (const [name] of v.matchAll(RE.site)) if (!mayBeNamed(name)) bad('names a website that is not on the list');
      return;
    case 'enum': if (!rule.v.includes(v)) bad(`is not one of ${rule.v.join(', ')}`); return;
    case 'number': if (typeof v !== 'number' || !isIn(v)) bad(`is not a number from ${range}`); return;
    case 'bool': if (typeof v !== 'boolean') bad('is not true or false'); return;
    case 'null': if (v !== null) walk(rule.of, v, at, out); return;
    case 'day': if (!isDay(v)) bad('is not a day like 2026-12-25'); return;
    case 'time': if (!isTime(v)) bad('is not a time like 2026-12-25T11:33:00Z'); return;
    case 'link': { const what = linkProblem(v); if (what) bad(what); return; }
    case 'id': case 'repo': case 'handle':
      if (typeof v !== 'string' || !RE[rule.t].test(v)) bad(`is not a valid ${rule.t}`);
      else if (rule.t === 'repo' && !ACCOUNTS.includes(v.split('/')[0])) bad('is at a GitHub account that is not on the list');
      return;
    case 'channel': if (typeof v !== 'string') bad('is not a channel'); return;
    case 'map':
      if (!isRecord(v)) return bad('is not a set of names');
      if (Object.keys(v).length > rule.max) bad('has too many names');
      Object.entries(v).forEach(([name, x], i) => {
        if (!RE.id.test(name)) bad('has a bad name');
        /* the check there goes by the place, and takes a channel named `title[0]` for a line of the big title */
        walk({ ...rule.of, edges: /(?:^|\.)title\[\d\]$/.test(name) }, x, `${at}[${i}]`, out);
      });
      return;
    case 'list':
      if (!Array.isArray(v)) return bad('is not a list');
      if (!isIn(v.length)) bad(`has ${v.length} records, allowed ${range}`);
      v.slice(0, rule.max).forEach((x, i) => walk(rule.of, x, `${at}[${i}]`, out));
      return;
    case 'object':
      if (!isRecord(v)) return bad('is not a record');
      for (const key of Object.keys(rule.f)) {
        if (Object.hasOwn(v, key)) walk(rule.f[key], v[key], `${at}.${key}`, out);
        else if (!rule.f[key].opt) bad(`has no ${key}`);
      }
      for (const key of Object.keys(v)) if (!Object.hasOwn(rule.f, key)) bad('has an unknown key');
  }
}

const count = (d) => Object.values(d).reduce((n, v) => n + (Array.isArray(v) ? v.length : 0), 0);
/** A name as it is compared with another: capitals and wide or raised letters make no new one. */
const plain = (name) => name.normalize('NFKC').toLowerCase();

/* The lists that may not lose more than half of their records at once. Not among them is what goes by
   itself: `messages`, `meetings`, `targets`, `funding` and the events of `repos`. */
const LASTING = ['story', 'decisions', 'activation', 'strength', 'compare', 'curves', 'prs', 'repos', 'people', 'outside', 'ready', 'sources', 'phases', 'versions'];
const IN_A_PROTOCOL = ['figures', 'parts', 'tiers'];
/* The protocols whose `when` is the date of the fork, before one is set. */
const WITH_THE_FORK = ['fcmp', 'seraphis', 'jamtis', 'carrot'];

/**
 * The problems of `d`, the file as it was parsed. None means that it is good.
 * `now` is the clock, `bytes` the size of the file, `previous` the last good one. `newerThan` is for
 * the task that writes the file: a time that `checkedAt` has to be later than.
 */
function checkUpdates(d, { now = Date.now(), bytes = 0, newerThan = '', previous = null } = {}) {
  const out = [];
  if (bytes > FACTS_MAX_BYTES) out.push(`the file has ${bytes} bytes, allowed ${FACTS_MAX_BYTES}`);
  walk(SHAPE, d, 'file', out);
  if (out.length > 0) return out; // the rules below need the right shape

  const bad = (wrong, what) => { if (wrong) out.push(what); };
  const checkedAt = Date.parse(d.checkedAt);
  const latest = now + 10 * 60_000; // no two clocks are the same
  const future = (when, what) => bad(Date.parse(when) > latest, `${what} is in the future`);

  future(d.checkedAt, 'checkedAt');
  bad(newerThan && !(checkedAt > Date.parse(newerThan)), 'checkedAt is not later than the time given');
  bad(previous && checkedAt < Date.parse(previous.checkedAt), 'checkedAt is older than the last good file');
  bad(previous && count(d) < 0.7 * count(previous), 'has far fewer records than the last good file');
  /* a key that a file may do without stays once it is there */
  for (const key of Object.keys(SHAPE.f)) bad(previous && Object.hasOwn(previous, key) && !Object.hasOwn(d, key), `has lost ${key}`);

  /* a list may get shorter, but not by more than half at once */
  const { phases = [], protocols = [], versions = [], sizes } = d;
  const few = (name, before, after) => bad(before && after && after.length < 0.5 * before.length, `${name} has less than half of the records of the last good file`);
  const byId = (records, id) => records.find((x) => x.id === id);
  if (previous) {
    for (const name of LASTING) few(name, previous[name], d[name]);
    few('fork.points', previous.fork.points, d.fork.points);
    for (const old of previous.changes) few(`the points of ${old.id}`, old.points, byId(d.changes, old.id)?.points ?? []);
    for (const old of previous.protocols ?? []) for (const name of IN_A_PROTOCOL) few(`${name} of ${old.id}`, old[name], byId(protocols, old.id)?.[name]);
    bad(previous.phases?.some((x) => x.next) && d.phases && !phases.some((x) => x.next), 'phases has lost its next fork');
  }

  /* a fork date needs a primary source, and never stands beside "not set" */
  const { set, date, height, href } = d.fork;
  bad(!set && (date !== null || height !== null), 'fork has a date or a height while set is false');
  bad(set && date === null, 'fork is set without a date');
  bad(set && ![href, new URL(href).href].every((to) => PRIMARY.test(to)), 'fork is set without a primary source');

  /* and it is told in more than one place. While none is set, all of them begin with "no date set". Once
     one is, the label, the next fork and `fcmp` no longer say so. That is one problem, in however many */
  const told = { 'fork.label': d.fork.label };
  const next = phases.findIndex((x) => x.next);
  if (next >= 0) told[`phases[${next}].state`] = phases[next].state;
  protocols.forEach((x, i) => { if (set ? x.id === 'fcmp' : WITH_THE_FORK.includes(x.id)) told[`protocols[${i}].when`] = x.when; });
  const wrong = Object.keys(told).filter((place) => (set ? /no date/i.test(told[place]) : !/^no date set/i.test(told[place]))).join(', ');
  bad(wrong, set ? `${wrong} has "no date" while set is true` : `${wrong} does not begin with "no date set" while set is false`);

  const twice = (name, keys) => { for (let n = new Set(keys).size; n < keys.length; n++) out.push(`${name} has the same record twice`); };
  for (const name of ['stages', 'decisions', 'changes', 'strength', 'releases']) twice(name, d[name].map((x) => x.id));
  for (const name of ['people', 'repos', 'ready', 'compare', 'curves']) twice(name, d[name].map((x) => plain(x.name)));
  twice('prs', d.prs.map((x) => `${x.repo}#${x.number}`));
  twice('phases', phases.map((x) => plain(x.fork)));
  bad(phases.filter((x) => x.next).length > 1, 'phases has more than one next fork');
  bad(!phases.every((x) => RE.fork.test(x.fork)), 'phases has a fork that is not named like v17 or Later');
  twice('protocols', protocols.map((x) => x.id));
  protocols.forEach((p, i) => {
    twice(`protocols[${i}].figures`, p.figures.map((x) => x.id));
    for (const name of IN_A_PROTOCOL) twice(`protocols[${i}].${name} by name`, p[name].map((x) => plain(x.name)));
  });
  for (const [name, words] of Object.entries(d.drawings ?? {})) twice(`drawings.${name}`, words.map((x) => plain(x.text)));
  twice('curveText.names', (d.curveText?.names ?? []).map(plain));
  const dayOfCheck = d.checkedAt.slice(0, 10);
  twice('versions', versions.map((x) => x.id));
  versions.forEach((x, i) => {
    bad(!RE.version.test(x.value), `versions[${i}].value is not a version like 0.18.5.5`);
    bad(x.on > dayOfCheck, `versions[${i}].on is after the check`);
  });
  bad(sizes && sizes.pruned >= sizes.full, 'sizes.pruned is not smaller than sizes.full');
  bad(sizes && sizes.on > dayOfCheck, 'sizes.on is after the check');

  const inOrder = (name, days) => bad(days.some((on, i) => i > 0 && on < days[i - 1]), `${name} is not in order of time`);
  for (const name of ['story', 'outside']) inOrder(name, d[name].map((x) => x.on));
  for (const name of ['targets', 'meetings', 'messages']) inOrder(name, d[name].map((x) => x.at));
  d.repos.forEach((r, i) => inOrder(`repos[${i}].events`, r.events.map((x) => x.on)));

  d.story.forEach((x, i) => future(x.on, `story[${i}]`));
  d.outside.forEach((x, i) => future(x.on, `outside[${i}]`));
  d.repos.forEach((r, i) => r.events.forEach((x) => future(x.on, `an event of repos[${i}]`)));
  d.messages.forEach((x, i) => {
    future(x.at, `messages[${i}]`);
    bad(!Object.hasOwn(d.channels, x.channel), `messages[${i}] names an unknown channel`);
  });
  d.funding.forEach((x, i) => bad(!(x.goal > 0), `funding[${i}] has no goal`));
  return out;
}

/** `facts` is a file that passes at `now`, looked at by itself. */
const passes = (facts, now) => checkUpdates(facts, { now }).length === 0;

/* ── what is kept ──────────────────────────────────────────────────────────
   One key, which only `api/cron/upgrade.js` writes:

     v      1
     file   { facts, readAt, refusedSince, problems }
     prs    { states: { '<repo>#<number>': { state, updatedAt } }, readAt }
     repos  { pushes: { '<owner>/<name>': <time of the last push> }, readAt }
     news   { official, observer }, each { items: [{ day, title, link }], readAt }

   Each part stands for itself, with its own time. `facts` is the last good file as it is. The `readAt`
   beside it says when the file was read last, good or not: when that one was refused, `refusedSince`
   says since when they are, and `problems` how many the newest one has (0 when it is good). The
   `readAt` of `prs` moves only when GitHub answered for every repository that the pull requests are
   in, the one of `repos` when it did for every one that it was asked about. */

const UPGRADE_KEY = 'xmri:upgrade:v1';
const PULL_STATES = ['open', 'draft', 'merged', 'closed'];

const isText = (v) => typeof v === 'string';
const isStamp = (v) => isText(v) && Number.isFinite(Date.parse(v));
const orNull = (is) => (v) => v === null || is(v);
const fits = (form) => (v) => isRecord(v) && Object.entries(form).every(([key, is]) => is(v[key]));
const eachFits = (is) => (v) => isRecord(v) && Object.values(v).every(is);
const newsFits = fits({ items: (v) => Array.isArray(v) && v.every(fits({ day: isDay, title: isText, link: (to) => linkProblem(to) === '' })), readAt: orNull(isStamp) });
const FORM = {
  file: fits({ facts: () => true, readAt: orNull(isStamp), refusedSince: orNull(isStamp), problems: orNull(Number.isInteger) }),
  prs: fits({ states: eachFits(fits({ state: (v) => PULL_STATES.includes(v), updatedAt: isStamp })), readAt: orNull(isStamp) }),
  repos: fits({ pushes: eachFits(isStamp), readAt: orNull(isStamp) }),
};

/** The parts of a stored `value`. One that is not there, or has another form, counts as never read. */
function storedParts(value) {
  const part = (is, kept, never) => (is(kept) ? kept : never);
  const news = (kept) => part(newsFits, kept, { items: [], readAt: null });
  return {
    v: 1,
    file: part(FORM.file, value?.file, { facts: null, readAt: null, refusedSince: null, problems: null }),
    prs: part(FORM.prs, value?.prs, { states: {}, readAt: null }),
    repos: part(FORM.repos, value?.repos, { pushes: {}, readAt: null }),
    news: { official: news(value?.news?.official), observer: news(value?.news?.observer) },
  };
}

/* ── what is answered ──────────────────────────────────────────────────── */

const answered = (status, { file: { facts, ...file }, prs, repos, news }) => ({
  source: 'upgrade',
  status,
  facts,
  file,
  github: { states: prs.states, statesReadAt: prs.readAt, pushes: repos.pushes, pushesReadAt: repos.readAt },
  news: {
    official: news.official.items,
    officialReadAt: news.official.readAt,
    observer: news.observer.items,
    observerReadAt: news.observer.readAt,
  },
});

/** The answer from a stored `value`, or null when it has no facts that pass at `now`. */
function upgradeEnvelope(value, now) {
  const parts = storedParts(value);
  return passes(parts.file.facts, now) ? answered('live', parts) : null;
}

/** The answer when there is nothing to show: the same keys, null or empty. */
const upgradeDegraded = () => answered('unavailable', storedParts(null));

/* The keys of the facts that can be asked for alone, with `&part=` (XMRIRISH-20261226-56). */
const FACT_PARTS = ['fork', 'protocols', 'versions', 'sizes'];

/** The whole `answer` as it is, or only one `part` of its facts and how old that is. A part that the
 *  file lacks is null. */
function upgradePart(answer, part) {
  if (!part) return answer;
  const { source, status, facts, file } = answer;
  return { source, status, facts: facts && { schema: facts.schema, checkedAt: facts.checkedAt, [part]: facts[part] ?? null }, file };
}

module.exports = {
  FACTS_MAX_BYTES,
  FACT_PARTS,
  TABLES: [SCHEMA, FACTS_MAX_BYTES, HOSTS, ACCOUNTS, SHAPE, RE, PAGES, TO_READ, ENDING, PAPER], // for the test
  UPGRADE_KEY,
  checkUpdates,
  isDay,
  linkProblem,
  passes,
  storedParts,
  upgradeEnvelope,
  upgradeDegraded,
  upgradePart,
};
