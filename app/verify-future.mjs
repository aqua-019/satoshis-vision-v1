// verify-future.mjs — the gate of the Updates page (/future).
//
// The page tells the facts of a file that a daily check rewrites (src/updates/facts.ts). Its static HTML is made of the state
// that lies in the repo, the snapshot, and once it stands it takes a newer one from /api/feeds?src=upgrade. So the gate reads
// that file too, and compares: all of it has to be on the page, word for word, and with a newer state all of it is replaced.
//
//   §1  the static page, without a script          §10 the moving model
//   §2  what only this page loads                  §11 the dates, the poll and the guesses
//   §3  a newer answer                             §12 the drawings of the cards
//   §4  any other answer                           §13 from a number to its source and back
//   §5  when it asks                               §14 words that may not come back
//   §6  the late mark                              §15 MoneroSpace: named and linked, no lineage claimed
//   §7  what the facts say does no harm            §16 type, ink, width, keyboard, whom the page asks
//   §8  how still the page stands                  §17 what stands under the sections
//   §9  the strip and the stages                   §18 no month for the fork, on any page
//                                                  §19 the lanes of the work
//                                                  §20 the live wire
//                                                  §21 what happens next
//
// §15 walks the whole repo, `.md` and `.html` included. Its number is cited elsewhere, so it stays.
//
// Every answer comes from here, so the gate needs no network. NO waiting for the network to fall quiet anywhere in this file:
// the site polls, so that is no state of the page. Each wait is for the thing that is checked next.
//
// Run against serve-dist, NOT `vite preview`. Preview is an SPA server that falls back to dist/index.html for every path, so a
// broken prerender would pass unnoticed; serve-dist mirrors Vercel's real-file → directory-index → SPA-shell order.
//   npm run build && (node scripts/serve-dist.mjs &) && npm run wait-preview && node verify-future.mjs
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { BASE, coldBootOff, launchChromium, makeReporter, mockStatus } from './verify-lib.mjs';
import { oldPage } from './scripts/folders.mjs';
import { PAGES } from './src/nav/ia.ts';

const APP = dirname(fileURLToPath(import.meta.url));
const R = makeReporter('verify-future');

/* ── the facts ─────────────────────────────────────────────────────────────────────────────────────────────────────────── */

const SNAPSHOT = JSON.parse(readFileSync(join(APP, 'src/updates/snapshot/updates.json'), 'utf8'));
const HOUR = 3_600_000;
const CHECKED = Date.parse(SNAPSHOT.checkedAt);
const AT = CHECKED + HOUR;
const iso = (ms) => new Date(ms).toISOString().replace('.000Z', 'Z');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const changed = (change) => { const f = structuredClone(SNAPSHOT); change(f); return f; };
const live = (facts) => ({ source: 'upgrade', status: 'live', facts, file: null, github: null, news: null });

const TONES = ['done', 'lean', 'open'];
/** What a pull request can be, what can happen in a repository, and who can speak from outside. */
const PULLS = ['open', 'draft', 'merged', 'closed'];
const HAPPENED = ['opened', 'merged', 'tagged', 'closed', 'comment'];
const OUTSIDE = ['agency', 'lab', 'paper', 'letter', 'browser'];
/** What the page itself says of a tone of the decisions, of a kind of target, and over each of its sections. */
const COLUMNS = { done: ['Chosen so far', 'chosen'], lean: ['Leaning', 'leaning'], open: ['Still to choose', 'open'] };
const KINDS = { meeting: 'Meeting', due: 'Due', target: 'Target', outside: 'From outside' };
const NEXT = { meeting: 'Meeting or due date', due: 'Meeting or due date', target: 'Target voiced', outside: 'Outside date' };
const SECTIONS = { stands: 'Where it stands', when: 'Targets voiced, not dates set', story: 'How it got here', wire: 'Live wire', decisions: 'Decided, leaning, open', changes: 'What changes', curves: 'The curve change', work: 'The work', ahead: 'What happens next', sources: 'Sources' };
/** What the strip leads to, in its order. */
const STRIP = ['Status', 'When', 'Story', 'Decisions', 'Changes', 'Curves', 'The work', 'Sources'];

/**
 * A newer state in which nothing that the page shows is what it was: each text is another one, and so is each figure in it, each
 * address, day, tone, kind, vote and strength, and of most things there are more or fewer. Only what the page knows a thing by
 * is the same.
 */
const NEWER = changed((f) => {
  const next = (list, v) => list[(list.indexOf(v) + 1) % list.length];
  /** The words that a key can hold, where these are not free. */
  const WORDS = { repos: HAPPENED, prs: PULLS, outside: OUTSIDE, targets: Object.keys(KINDS), decisions: TONES, messages: Object.keys(SNAPSHOT.channels) };
  const other = (v, key, of) => {
    if (Array.isArray(v)) return v.map((x) => other(x, key, of));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, other(x, k, of)]));
    if (key === 'id' || key === 'schema' || v === '') return v;
    if (key === 'tone') return next(TONES, v);
    if (key === 'kind' || key === 'channel' || (key === 'state' && (of === 'decisions' || of === 'prs'))) return next(WORDS[of], v);
    if (key === 'to') return next(['decisions', 'work', 'changes', 'when'], v);
    if (key === 'on' || key === 'at') return iso(Date.parse(v) + 40 * 24 * HOUR).slice(0, of === 'messages' || of === 'meetings' ? 20 : 10);
    if (key === 'href' && of === 'repos') return v.replace('https://github.com/', 'https://github.com/new-');
    if (key === 'href' || key === 'links') return v.replace('https://', 'https://new.');
    if (key === 'repo' || key === 'github') return `new-${v}`;
    if (typeof v === 'number') return v + 1;
    if (typeof v === 'boolean') return !v;
    return `New ${String(v).replace(/\d+/g, (n) => +n + 1)}`;
  };
  for (const key of Object.keys(f)) f[key] = other(f[key], key, key);
  f.checkedAt = iso(CHECKED + 5 * HOUR);
  f.stages.pop();
  f.fork.points.push(f.story.shift());
  f.targets.splice(5, 2);
  f.poll.rows.pop();
  f.activation.pop();
  f.changes.splice(7, 1);
  f.changes[2].points.length = 3;
  f.phases.splice(2, 0, { ...f.phases[2], fork: 'New v18b' });
  f.phases.forEach((p, i) => { p.next = i === 3; });
  f.drawings.addresses.push({ text: 'New third', tone: 'done' });
  f.drawings.audits.shift();
});

/** How the drawings show a word that is done, leaned to or open, and what the menu calls the three that the Outlook tells of. */
const DRAWN = { done: 'whole', lean: 'dashed', open: 'other' };
const OUTLOOK = { fcmp: 'FCMP++', seraphis: 'Seraphis', jamtis: 'Jamtis' };
const by = (f, tone) => f.decisions.filter((d) => d.state === tone);
/** The strengths the page shows. */
const BARS = ['known', 'rumoured'];
/** What the card of the curves draws of them. */
const strengths = (f) => { const [known, rumoured] = BARS.map((id) => f.strength.find((s) => s.id === id)); return [known.today, rumoured.today, known.next, rumoured.next]; };
/** The size of the curves today and in the plan, as the captions give it, and what a strength is against the line. */
const sizes = (f) => [f.brief[0], f.brief[2]].map((b) => b.text.match(/(\d+)-bit curves/)?.[1]);
const against = (bits) => (bits < 128 ? 'under' : bits > 128 ? 'over' : 'at');
const dayOf = (on) => new Date(on).toUTCString().slice(5, 11).replace(/^0/, '');
const fold = (n, shown) => (n > shown ? `Show all ${n}` : '');
/** The repository that an address is of, and the pull requests and issues there that a text names: not the number of a meeting. */
const repoAt = (href) => href.match(/^https:\/\/github\.com\/([^/]+\/[^/]+)$/)?.[1];
const numbers = (words, repo) => (repo ? [...words.matchAll(/(meeting |Tech )?#(\d+)/g)].filter((m) => !m[1]).map((m) => `https://github.com/${repo}/issues/${m[2]}`) : []);
/** The pull requests in the order of the file, first the ones ahead and then the others. */
const pulls = (f) => [['open', 'draft'], ['merged', 'closed']].map((states) => f.prs.filter((p) => states.includes(p.state)));
const leading = (f) => [true, false].map((lead) => f.people.filter((p) => p.lead === lead));

/** The tabs of the wire after the first, each with what stands beside its entries. */
const TABS = { github: ['GitHub', 'GitHub'], chat: ['Dev chat', 'Chat'], news: ['News', 'News'], official: ['Official', 'Official'], outside: ['Outside', 'Outside'] };
/** All that has a day, the newest first, and what the server has read of the news. Of one day the entries with a time stand first. */
const wired = (f, { observer = null, official = null } = {}) => [
  ...f.messages.map((m) => ({ kind: 'chat', at: m.at, who: `${m.who} · ${f.channels[m.channel]}`, text: m.text, to: [m.href] })),
  ...f.repos.flatMap((r) => r.events.map((e) => ({ kind: 'github', at: e.on, who: r.name, text: e.text, to: [numbers(e.text, repoAt(r.href))[0] ?? r.href] }))),
  ...f.outside.map((o) => ({ kind: 'outside', at: o.on, who: o.who, text: o.text, to: o.links })),
  ...[['news', 'Monero Observer', observer], ['official', 'getmonero.org', official]].flatMap(([kind, who, all]) => (all ?? []).map((n) => ({ kind, at: n.day, who, text: n.title, to: [n.link] }))),
].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).map(({ at, ...e }) => ({ ...e, as: TABS[e.kind][1], day: new Date(at).toUTCString().slice(5, 16).replace(/^0/, ''), time: at.slice(11, 16) || '·' }));
/** What the drawing of the three curves says: the equation of the first, the field and the order of the two that form a pair, and the field of the third. */
const three = (f) => {
  const [one, other, third] = f.curveText.names.map((name) => { const { value } = f.curves.find((c) => c.name === name); return { name, value, over: value.match(/over F_\w+/)[0], has: `has ${value.match(/order (\w+)/)?.[1]} points` }; });
  return [one.value.split(' over ')[0], one.name, one.over, other.name, other.over, one.has, other.has, `${third.name} ${third.over}`];
};
/** When an entry of the wire was, and whether that is one of the ten days that a replay has. */
const when = (e) => Date.parse(`${e.day} ${e.time === '·' ? '00:00' : e.time} UTC`), recent = (e, _, all) => when(e) >= when(all[0]) - 10 * 24 * HOUR;
/** The wire as the page has to show it. Which of two entries of the same time stands above the other is not said, so both are put into one order. */
const wire = (f, read = {}) => {
  const all = wired(f, read), [first] = all, of = (kind) => all.filter((e) => e.kind === kind).length;
  return { entries: all.map((e) => JSON.stringify(e)).sort(), sorted: true, tabs: [`All ${all.length}`, ...Object.entries(TABS).map(([kind, [name]]) => `${name} ${(kind === 'news' && !read.observer) || (kind === 'official' && !read.official) ? '—' : of(kind)}`)],
    latest: [`${first.day.slice(0, -5)}${first.time === '·' ? '' : ` ${first.time} UTC`}`, `${first.who.split(' · ')[0]}: ${first.text}`, first.to[0], '1 / 8'], feeds: f.sources.map((s) => `${s.name} · ${s.text} → ${s.href}`) };
};

/** The three targets that come next at a time. The day of one lasts until midnight. */
const ahead = (f, now) => f.targets.filter((t) => Date.parse(t.at) + 24 * HOUR > now).slice(0, 3).map((t) => ({ kind: NEXT[t.kind], label: t.label, text: `${t.text} Source ↗`, href: t.links[0] }));

/** What the page has to say of a state of the facts, in the shape `said` reads it in. */
const told = (f) => ({
  top: { headline: f.head.title.join(''), strong: f.head.title.filter((_, i) => i % 2), label: f.fork.label, text: f.fork.text, at: [f.fork.href], brief: f.brief.map((b) => `${b.title} ${b.text}`) },
  stages: f.stages.map((s) => ({ name: s.name, state: s.state, tone: s.tone, to: SECTIONS[s.to] ? `#${s.to}` : null, text: s.text, at: s.links })),
  points: f.fork.points.map((p) => ({ text: p.text, at: p.links })),
  targets: f.targets.map((t) => ({ kind: t.kind, read: `${KINDS[t.kind]}:`, label: t.label, text: t.text, href: t.links[0], at: t.links })),
  line: f.targets.map((t, i) => [`${i + 1}`, t.kind, `${t.label}: ${t.text}`, `#target-${i + 1}`]),
  poll: { title: `The ${dayOf(f.poll.on)} straw poll`, text: f.story.find((s) => s.on === f.poll.on).text, href: f.poll.href, at: [f.poll.href], columns: f.poll.columns,
    rows: f.poll.rows.map((r) => ({ text: `${r.id} ${r.text}`, votes: r.votes.flatMap((n, i) => (n ? [`${i}: ${n}`] : [])), read: f.poll.columns.map((c, i) => `${c} ${r.votes[i]}`).join(', ') })) },
  guesses: f.activation.map((g) => ({ who: g.who, text: g.text, read: `(Q${Math.floor(g.month / 3) + 1} 2027)` })),
  story: f.story.map((s) => ({ label: s.label, title: s.title, text: s.text, href: s.links[0], at: s.links })),
  wire: wire(f),
  decisions: { bar: TONES.map((tone) => `${by(f, tone).length} ${COLUMNS[tone][1]}`), read: TONES.map((tone) => `${by(f, tone).length} ${COLUMNS[tone][1]}`).join(', '),
    columns: TONES.map((tone) => ({ tone, title: `${COLUMNS[tone][0]} ${by(f, tone).length}`, fold: fold(by(f, tone).length, 4), all: by(f, tone).map((d) => ({ title: d.title, text: d.text, by: d.by, href: d.links[0], at: d.links })) })) },
  changes: f.changes.map((c) => ({ name: c.name, href: c.href, state: c.state, tone: c.tone, text: c.text, fold: fold(c.points.length, 3),
    points: c.points.map((p) => ({ text: p.text, at: p.links })), who: c.who.join(', '), at: [c.href] })),
  drawings: { ...Object.fromEntries(['addresses', 'audits'].map((id) => [id, f.drawings[id].map((w) => ({ text: w.text, drawn: DRAWN[w.tone] }))])),
    runs: f.drawings.audits.filter((w, i, all) => w.tone !== all[i - 1]?.tone).map((w) => ({ done: 'done', lean: 'begun', open: 'needed' })[w.tone]) },
  rail: f.phases.map((p) => [`${p.fork}${p.next ? ' ● NEXT' : ''}`, p.brings, p.state]),
  outlook: Object.entries(OUTLOOK).map(([id, title]) => { const p = f.protocols.find((x) => x.id === id); return { title, when: p.when, text: `${p.line} ${p.now}` }; }),
  strength: { named: f.strength.filter((s) => BARS.includes(s.id)).map((s) => ({ name: s.name, at: s.links })), drawn: strengths(f).map(String) },
  curves: { lede: f.curveText.lede, cost: f.curveText.cost, pair: f.curveText.pair, note: f.curveText.note, at: [f.curveText.links, f.curveText.links, f.curveText.links],
    strengths: ['today', 'next'].map((when, i) => ({ of: `${sizes(f)[i]}-bit ${i ? 'proposed' : 'today'}`,
      all: f.strength.map((s) => ({ id: s.id, text: `${s[when]} · ${s.name}${s.id === 'known' ? '' : `, ${against(s[when])} the line`}`, note: i ? '' : s.note, at: i ? [] : s.links })) })),
    costs: f.compare.map((c) => ({ name: c.name, words: [`Today: ${c.today}`, `Proposed: ${c.next}`], at: c.links })),
    three: three(f), table: f.curves.map((c) => ({ words: [c.name, c.value, c.text], at: c.links })) },
  releases: f.releases.map((r) => ({ name: r.name, value: r.value, text: r.text, at: r.links })),
  repos: f.repos.map((r) => { const repo = repoAt(r.href); return { name: r.name, href: r.href, role: r.role, state: r.state, lane: r.events.map((e) => ({ kind: e.kind, read: `${dayOf(e.on)}: ${e.text}`, text: `${dayOf(e.on)} ${e.text}` })),
    numbers: [r.state, ...r.events.map((e) => e.text)].flatMap((words) => numbers(words, repo)), ways: repo ? ['pulls', 'issues', 'commits'].map((way) => `${r.href}/${way}`) : [r.href] }; }),
  prs: pulls(f).map((all) => all.map((p) => ({ cells: [p.repo, `#${p.number} ↗`, p.title, p.state, p.last], to: [`https://github.com/${p.repo}`, `https://github.com/${p.repo}/pull/${p.number}`, ...numbers(p.last, p.repo)] }))),
  milestone: [`${f.milestone.closed} closed, ${f.milestone.open} open ↗`, f.milestone.href],
  people: leading(f).map((all) => all.map((p) => ({ name: p.name, role: p.role, text: p.text, github: p.github && `https://github.com/${p.github}`, at: p.links }))),
  ready: f.ready.map((r) => ({ name: r.name, state: r.state, tone: r.tone, text: r.text, at: r.links })),
  ahead: ahead(f, Date.parse(f.checkedAt)),
  funding: f.funding.map((x) => ({ who: x.who, what: `${x.what}${x.raised >= x.goal ? ' · complete' : ''}`, raised: `${x.raised} of ${x.goal} XMR`, on: `read ${dayOf(x.on)}`, at: x.links })),
  /** The addresses of all of that, each once, in the order the page comes to them. */
  sources: [...new Set([f.fork.href, ...f.strength.filter((s) => BARS.includes(s.id)).flatMap((s) => s.links), ...f.stages.flatMap((s) => s.links),
    ...f.fork.points.flatMap((p) => p.links), ...f.targets.flatMap((t) => t.links), f.poll.href, ...f.story.flatMap((s) => s.links),
    ...TONES.flatMap((tone) => by(f, tone).flatMap((d) => d.links)), ...f.changes.flatMap((c) => [...c.points.flatMap((p) => p.links), c.href]),
    ...f.curveText.links, ...f.strength.flatMap((s) => s.links), ...f.compare.flatMap((c) => c.links), ...f.curves.flatMap((c) => c.links),
    ...[...f.releases, ...leading(f).flat(), ...f.ready, ...f.funding].flatMap((x) => x.links)])],
});

/** What the page says of the facts. Without the numbers of the sources, whose addresses are `at`, and what is only read out. */
const said = (page) => page.evaluate(() => {
  const text = (el) => { const c = el.cloneNode(true); c.querySelectorAll('.u-chip, .u-sr, summary').forEach((x) => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
  const all = (sel, read, root = document) => [...root.querySelectorAll(sel)].map((el, i) => read(el, i));
  const at = (el) => all('.u-chip', (a) => document.querySelector(a.getAttribute('href'))?.querySelector('span a')?.getAttribute('href') ?? `${a.textContent} leads nowhere`, el);
  const one = (sel, root = document) => root.querySelector(sel);
  const href = (sel, root) => one(sel, root).getAttribute('href');
  const read = (sel, root) => one(`${sel} .u-sr`, root).textContent.trim();
  /** How something is drawn: whole and in green, dashed and in green, or neither. */
  const dot = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const green = (c) => { if (c === 'none') return false; dot.clearRect(0, 0, 1, 1); dot.fillStyle = c; dot.fillRect(0, 0, 1, 1); const [r, g] = dot.getImageData(0, 0, 1, 1).data; return g > 200 && r < 200; };
  const drawn = (el) => { const s = getComputedStyle(el); return !green(s.stroke) && !green(s.fill) ? 'other' : s.strokeDasharray === 'none' ? 'whole' : 'dashed'; };
  /** An entry of the wire, in the shape of `wired`. */
  const entry = (li) => { const who = text(one('p > span', li)), as = one('small', li).textContent; return { kind: li.dataset.kind, who: who.slice(as.length + 1), text: text(one('p', li)).slice(who.length).trim(), to: all(':scope > span:last-child a', (a) => a.getAttribute('href'), li), as, day: one('h3', li.closest('.u-day')).textContent, time: (one('time', li) ?? li.firstChild).textContent }; };
  const entries = all('.u-list li', entry), times = entries.map((e) => Date.parse(`${e.day} ${e.time === '·' ? '00:00' : e.time} UTC`));
  const audits = one('.u-drawing circle[cy="46"]').closest('svg'), words = (y) => all(`text[y="${y}"]`, text, audits), [over, under] = [words(20), words(84)];
  return {
    top: { headline: one('#page-title').textContent, strong: all('#page-title em', text), label: text(one('.u-verdict > b')), text: text(one('.u-verdict > span:last-child')), at: at(one('.u-verdict')), brief: all('.u-brief li', text) },
    stages: all('.u-stages li', (li) => ({ name: text(one('.u-mono', li)), state: text(one('a:not(.u-chip), b', li)), tone: li.dataset.tone, to: one('a:not(.u-chip)', li)?.getAttribute('href') ?? null, text: text(one('p', li)), at: at(li) })),
    points: all('.u-points li', (li) => ({ text: text(li), at: at(li) })),
    targets: all('.u-targets li', (li) => ({ kind: li.dataset.kind, read: read(':scope >', li), label: text(one('a', li)).replace(/ ↗$/, ''), text: text(one(':scope > span:not(.u-sr)', li)).replace(/^· /, ''), href: href('a', li), at: at(li) })),
    line: all('.u-line a', (a) => [one(':scope > text', a).textContent, a.dataset.kind, one('title', a).textContent, a.getAttribute('href')]),
    poll: { title: text(one('.u-two h3')), text: text(one('.u-two .u-card > p')).replace(/ Meeting log ↗$/, ''), href: href('.u-two .u-card > p a'), at: at(one('.u-two .u-card > p')), columns: all('.u-votes li', text),
      rows: all('.u-poll li', (li) => ({ text: text(one('p', li)), votes: all('[data-vote]', (v) => `${v.dataset.vote}: ${v.textContent}`, li), read: one('[role="img"]', li).getAttribute('aria-label') })) },
    guesses: all('.u-guesses li', (li) => ({ who: text(one('b', li)), text: text(one(':scope > span', li)), read: read(':scope > span', li) })),
    story: all('.u-story li', (li) => ({ label: text(one('.u-mono', li)), title: text(one('b', li)), text: text(one('p', li)), href: href('b a', li), at: at(li) })),
    wire: { entries: entries.map((e) => JSON.stringify(e)).sort(), sorted: times.every((t, i) => !i || t <= times[i - 1]), tabs: all('.u-kinds label', text),
      latest: [...all('.u-latest > .u-mono:not(b)', text).slice(0, 1), text(one('.u-latest a')), href('.u-latest a'), ...all('.u-latest > .u-mono:not(b)', text).slice(1)], feeds: all('.u-feeds li', (li) => `${text(li)} → ${href('a', li)}`) },
    decisions: { bar: all('.u-meter span', text), read: one('.u-meter').getAttribute('aria-label'),
      columns: all('.u-board > div', (col) => ({ tone: col.dataset.tone, title: text(one('h3', col)), fold: one('summary span', col)?.textContent ?? '', all: all('li', (li) => ({ title: text(one('b', li)), text: text(one('p', li)), by: text(one('small', li)), href: href('b a', li), at: at(li) }), col) })) },
    changes: all('.u-changes > li', (li) => ({ name: text(one('h3', li)), href: href('h3 a', li), state: text(one('.u-state', li)), tone: one('.u-state', li).dataset.tone, text: text(one('.u-lead p', li)), fold: one('summary span', li)?.textContent ?? '',
      points: all('ul li', (p) => ({ text: text(p), at: at(p) }), li), who: text(one('small', li)), at: at(one('small', li)) })),
    drawings: { addresses: all('.u-drawing g > path + text', (t) => ({ text: text(t), drawn: drawn(t.previousElementSibling) })),
      audits: all('circle', (c, i) => ({ text: over.length ? (i % 2 ? over : under)[i >> 1] : under[i], drawn: drawn(c) }), audits), runs: words(104) },
    rail: all('.u-rail li', (li) => [...li.children].map((c) => c.textContent)),
    outlook: all('#outlook .u-when', (w) => { const entry = w.parentElement.parentElement.parentElement, [side, body] = entry.children; return { title: side.children[1].textContent, when: w.textContent, text: body.textContent }; }),
    strength: { named: all('.u-gauge dl > div:has(.u-chip) dt', (dt) => ({ name: text(dt), at: at(dt) })), drawn: all('.u-drawing g > rect + text', text) },
    curves: { lede: text(one('#curves > .u-sub')), cost: text(one('.u-pad:has(.u-costs) > p')).replace('Grey is today, cream is proposed. ', ''), pair: text(one('.u-pad:has(.u-three) > p')), note: text(one('#curves .u-note')),
      at: ['#curves > .u-sub', '.u-pad:has(.u-three) > p', '#curves .u-note'].map((sel) => at(one(sel))),
      strengths: all('.u-strengths > div', (group) => ({ of: text(one('h4', group)), all: all('li', (li) => { const note = one('small', li)?.textContent ?? '', p = text(one('p', li)); return { id: li.dataset.of, text: note ? p.slice(0, -note.length).trim() : p, note, at: at(li) }; }, group) })),
      costs: all('.u-costs li', (li) => ({ name: li.firstChild.textContent, words: all('p', (p) => p.textContent, li), at: at(li) })),
      three: all('.u-three text', text), table: all('.u-parameters tbody tr', (tr) => ({ words: all('td', text, tr), at: at(tr) })) },
    releases: all('.u-releases li', (li) => ({ name: text(one('.u-mono', li)), value: text(one('b', li)), text: text(one('p', li)), at: at(li) })),
    repos: all('.u-repos > li', (li) => ({ name: text(one('h3', li)), href: href('h3 a', li), role: text(one(':scope > span', li)), state: text(one(':scope > p', li)),
      lane: all('.u-lane input', (i) => ({ kind: i.dataset.what, read: i.getAttribute('aria-label'), text: text(i.nextElementSibling) }), li), numbers: all('.u-in[href^="https"]', (a) => a.getAttribute('href'), li), ways: all('small a', (a) => a.getAttribute('href'), li) })),
    prs: all('.u-pulls', (table) => all('tbody tr', (tr) => ({ cells: all('td', text, tr), to: all('a:not([href^="#"])', (a) => a.getAttribute('href'), tr) }), table)),
    milestone: [text(one('.u-milestone a')), href('.u-milestone a')],
    people: all('.u-people', (ul) => all('li', (li) => ({ name: text(one('b', li)), role: text(one('span', li)), text: text(one('p', li)), github: one('small a', li)?.getAttribute('href') ?? '', at: at(li) }), ul)),
    ready: all('.u-ready li', (li) => ({ name: text(one('b', li)), state: text(one('.u-state', li)), tone: one('.u-state', li).dataset.tone, text: text(one('p', li)), at: at(li) })),
    funding: all('.u-funds li', (li) => ({ who: text(one('b', li)), what: text(one('div', li)), raised: text(one('p', li)).replace(` ${text(one('small', li))}`, ''), on: text(one('small', li)), at: at(li) })),
    ahead: all('.u-ahead li', (li) => ({ kind: text(one('.u-mono', li)), label: text(one('b', li)), text: text(one('p', li)), href: href('p a[target]', li) })),
    sources: all('.u-sources li', (li) => href('span a', li)),
  };
});
/** The names of the people that stand in a text of the page without leading to the card of that name. */
const lost = (page, f) => page.evaluate((names) => {
  const name = new RegExp(`(?<![\\w/@.-])(${names.map((n) => n.replace(/\W/g, '\\$&')).join('|')})(?![\\w-]|[./]\\w)`), out = [], walk = document.createTreeWalker(document.querySelector('.upd'), NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode()); ) if (name.test(n.data) && !n.parentElement.closest('a, button, .u-people li > b')) out.push(n.data);
  const leads = [...document.querySelectorAll('.upd a[href^="#p-"]')];
  return { leads: leads.length, out: [...out, ...leads.filter((a) => document.querySelector(a.getAttribute('href'))?.querySelector('b').textContent !== a.textContent).map((a) => `${a.textContent} leads to ${a.hash}`)] };
}, f.people.map((p) => p.name));
/** The parts in which what is said is not what is told. */
const differs = (a, b) => Object.keys(b).filter((key) => !same(a[key], b[key]));

/** The line of the targets as it is drawn: the names of its months, and of each mark its place, whether its middle can be seen, and the place of its number. */
const line = (page) => page.evaluate(() => {
  const svg = document.querySelector('.u-line'), mid = (el) => { const b = el.getBBox(); return b.x + b.width / 2; };
  svg.scrollIntoView({ block: 'center' });
  const free = (el) => { const r = el.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === el; };
  const months = [...svg.querySelectorAll('g:not(.u-today)')], today = svg.querySelector('.u-today');
  return {
    months: months.map((m) => m.querySelector('text').textContent), ticks: months.map((m) => m.querySelector('path').getBBox().x), today: today && { x: mid(today.querySelector('circle')), said: today.textContent },
    marks: [...svg.querySelectorAll('a')].map((a) => { const m = a.querySelector('circle, rect, a > path'), t = a.querySelector('text'), n = t.getBBox(); return { x: mid(m), free: free(m), shape: m.tagName, kind: a.dataset.kind, from: n.x, to: n.x + n.width, n: t.textContent }; }),
  };
});
/** Gives each part of the page its layout, for one that waits to be seen has none yet or still the one it had, and lets no colour be on its way to another. */
const laidOut = (page) => page.evaluateHandle((rules) => { const style = document.createElement('style'); style.textContent = rules; document.head.append(style); return style; }, '.upd :is(.u-later, .u-wire) { content-visibility: visible !important; } .upd * { transition: none !important; }'); // Playwright's own way waits for a script
/** The marks of the lanes that are not at their day, or as near to it as the ones beside them let them, and the days that a lane names. */
const lanes = (f, { lanes, days }) => {
  const all = f.repos.flatMap((r) => r.events.map((e) => Date.parse(e.on))), to = Math.max(Date.parse(f.checkedAt.slice(0, 10)), ...all), from = Math.min(to - 14 * 24 * HOUR, ...all), named = [from, (from + to) / 2, to].map(dayOf);
  return [...(same(days, f.repos.flatMap(() => named)) ? [] : [`the days under the lanes (${days.slice(0, 3)})`]), ...f.repos.flatMap(({ name, events }, r) => {
    const due = events.map((e) => ((Date.parse(e.on) - from) / (to - from)) * 100), gap = Math.min(5, 100 / (events.length - 1)), at = lanes[r];
    const near = (i) => { const beside = due.filter((d, k) => k !== i && Math.abs(d - due[i]) < gap * 2).length; return Math.abs(at[i] - due[i]) <= (beside ? gap * events.length : 0.1); };
    return at.length === due.length && at.every((x, i) => x > -0.1 && x < 100.1 && near(i) && (!i || x - at[i - 1] > gap - 0.1)) ? [] : [`the lane of ${name}`];
  })];
};
/** What is drawn at another place or in another size than the facts give it: the marks of the line, the guesses, and every bar. */
const misplaced = async (page, f) => {
  await laidOut(page);
  const { months, ticks, marks } = await line(page);
  const [first, second] = months.map((m) => 'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(m.slice(0, 3)) / 3), step = (second - first + 12) % 12 || 12;
  /** Where a mark is, and where a day is, in months since the first one that is named. */
  const at = (m) => m && ((m.x - ticks[0]) / (ticks[1] - ticks[0])) * step;
  const due = (day) => { const d = new Date(Date.parse(day) + 12 * HOUR), y = d.getUTCFullYear(), m = d.getUTCMonth(), from = Date.UTC(y, m); return (y - months[0].slice(4)) * 12 + m - first + (d - from) / (Date.UTC(y, m + 1) - from); };
  const got = await page.evaluate(() => {
    const sizes = (sel, side, root = document) => [...root.querySelectorAll(sel)].map((el) => el.getBoundingClientRect()[side]), year = document.querySelector('.u-guesses > div').getBoundingClientRect();
    /** Where the bars of the strengths end, on the scale that stands under them, and the line that they are held against. */
    const scale = document.querySelector('.u-strengths'), [zero, , , , last, asked] = [...scale.querySelectorAll('ol li')].map((li) => { const r = li.getBoundingClientRect(); return li.nextSibling ? (r.left + r.right) / 2 : r.left; }), on = (x) => ((x - zero) / (last - zero)) * 200;
    return { scale: { line: on(asked), bars: sizes('ul i', 'right', scale).map(on) }, costs: [...document.querySelectorAll('.u-costs li')].map((li) => sizes('i', 'width', li)),
      guesses: sizes('.u-guesses li > span > span', 'right').map((x) => ((x - year.left) / year.width) * 12), votes: [...document.querySelectorAll('.u-poll [role="img"]')].map((row) => sizes('[data-vote]', 'width', row)),
      funds: [...document.querySelectorAll('.u-funds li')].map((li) => sizes('i', 'width', li)), lanes: [...document.querySelectorAll('.u-lane')].map((lane) => { const r = lane.getBoundingClientRect(); return [...lane.querySelectorAll('input')].map((i) => { const m = i.getBoundingClientRect(); return (((m.left + m.right) / 2 - r.left) / r.width) * 100; }); }),
      days: [...document.querySelectorAll('.u-lane > span')].map((t) => t.textContent), decisions: sizes('.u-meter span', 'width'), strengths: sizes('.u-drawing g:has(> rect + text) rect', 'height') };
  });
  /** Whether sizes stand to one another as the numbers do. */
  const like = (sizes = [], numbers) => { const part = (list, i) => list[i] / list.reduce((a, b) => a + b, 0); return sizes.length === numbers.length && numbers.every((_, i) => Math.abs(part(sizes, i) - part(numbers, i)) < 0.01); };
  return [
    ...f.targets.filter((t, i) => !(Math.abs(at(marks[i]) - due(t.at)) < 0.03)).map((t) => `the mark of "${t.label}"`),
    ...f.activation.filter((g, i) => !(Math.abs(got.guesses[i] - g.month) < 0.1)).map((g) => `the guess of ${g.who}`),
    ...f.poll.rows.filter((r, i) => !like(got.votes[i], r.votes.filter(Boolean))).map((r) => `the votes on "${r.id}"`),
    ...(like(got.decisions, TONES.map((tone) => by(f, tone).length)) ? [] : ['the bar over the decisions']),
    ...(like(got.strengths, strengths(f)) ? [] : ['the bars of the strengths']),
    ...(Math.abs(got.scale.line - 128) < 0.5 ? [] : [`the line at 128 bits, which is at ${got.scale.line.toFixed(1)}`]),
    ...f.strength.flatMap((s, i) => [s.today, s.next].filter((bits, k) => !(Math.abs(got.scale.bars[i + k * f.strength.length] - bits) < 0.5)).map((bits) => `the bar of ${bits} bits in "${s.name}"`)),
    ...f.compare.filter((c, i) => !like(got.costs[i], c.values)).map((c) => `what "${c.name}" costs`),
    ...f.funding.filter((x, i) => !(Math.abs(got.funds[i][1] / got.funds[i][0] - x.raised / x.goal) < 0.01)).map((x) => `what is raised for ${x.who}`),
    ...lanes(f, got),
  ];
};

/* ── the pages ─────────────────────────────────────────────────────────────────────────────────────────────────────────── */

const { browser } = await launchChromium();
const json = (body, status = 200) => (r) => r.fulfill({ status, contentType: 'application/json', body: typeof body === 'string' ? body : JSON.stringify(body) });
/** What the site's server says as long as it does not know the question. */
const none = json({ error: 'unknown src' }, 400);

/** A few pages are open at a time. */
let free = 8;
const waiting = [];

/**
 * Opens a page of the site and closes it again. `answer` answers what the page asks for the facts, and `seen` has each such
 * question, how many of them are over, each error and every address asked. With `time` the page has that time and a clock that only moves when it is
 * told to; with `date` it has that date and a clock that goes on by itself. The reader's own day is another one than UTC's for eleven hours of each day,
 * because all days of the page are UTC's.
 */
async function visit({ answer = none, path = '/future', width = 1440, script = true, theme, time, date, before }, use) {
  if (free > 0) free--;
  else await new Promise((go) => waiting.push(go));
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, javaScriptEnabled: script, timezoneId: 'Pacific/Pago_Pago' });
  try {
    if (theme) await ctx.addInitScript((id) => localStorage.setItem('xmri.theme', id), theme);
    const seen = { asked: [], done: 0, errors: [], addresses: [] };
    await ctx.route('**/api/**', json({ error: 'off' }, 503));
    await mockStatus(ctx);
    await coldBootOff(ctx);
    await ctx.route('**/api/feeds?src=upgrade', async (r) => { seen.asked.push(r.request().url()); await answer(r, seen.asked.length); });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => seen.errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) seen.errors.push(m.text()); });
    page.on('request', (r) => seen.addresses.push(r.url()));
    for (const end of ['requestfinished', 'requestfailed']) page.on(end, (r) => { if (r.url().includes('src=upgrade')) seen.done++; });
    if (time !== undefined) { await page.clock.install({ time: time - 1000 }); await page.clock.pauseAt(time); } // it goes on by itself until it is paused
    if (date !== undefined) await page.addInitScript((to) => {
      const Real = Date, off = to - Real.now();
      window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } };
    }, date);
    await before?.(page);
    await page.goto(BASE + path, { waitUntil: script ? 'domcontentloaded' : 'load' }); // without a script nothing else waits for the sheets
    // The model writes its hop when the script has taken the page over, and no static page can say it.
    if (script) await page.waitForFunction((own) => window.__XMR_BOOT__?.mode && (!own || (document.querySelector('.u-asof span') && / hop /.test(document.querySelector('.u-hud').textContent))), path === '/future', { polling: 50 });
    return await use(page, seen);
  } finally {
    await ctx.close();
    const next = waiting.shift();
    if (next) next();
    else free++;
  }
}
const until = (page, test, arg) => page.waitForFunction(test, arg, { timeout: 8000, polling: 50 }).catch(() => {});
const newer = (page) => until(page, () => document.querySelector('#page-title').textContent.startsWith('New '));
/** Lets a page with a clock of its own finish what it has begun. */
const settle = async (page) => { await page.clock.runFor(50); await page.evaluate(() => fetch('/favicon.svg').catch(() => {})); };
/** Puts the page's tab behind another, or in front again. */
const see = (page, state) => page.evaluate((s) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => s }); document.dispatchEvent(new Event('visibilitychange')); }, state);
/** Once the browser has told whoever watches it whether the model is on the screen, which it does with a frame of its own. */
const watched = (page) => page.evaluate(() => new Promise((go) => { const io = new IntersectionObserver(() => { io.disconnect(); go(); }); io.observe(document.querySelector('.u-canvas')); }));
/** Brings the wire into the window, and waits until the page has been told that it is seen, and has drawn what follows from it. */
const readWire = (page) => page.locator('#wire').evaluate((el) => new Promise((go) => {
  el.scrollIntoView({ block: 'center' });
  const { port1, port2 } = new MessageChannel(), io = new IntersectionObserver((all) => { if (all.at(-1).isIntersecting) { io.disconnect(); port2.postMessage(0); } });
  port1.onmessage = () => { port1.close(); go(); };
  io.observe(el);
}));
/**
 * Clicks something once it lies free and still in the window, and brings it back to the middle when what stands above it grows. It does so with the mouse
 * itself: in a page without a script neither a timer nor a frame of the page runs, and Playwright's own click hangs on them when its first try fails.
 */
const press = async (el) => {
  const mouse = el.page().mouse;
  let was, still = 0;
  for (let i = 0; i < 100; i++) {
    const at = await el.evaluate((e, top) => {
      if (e.getBoundingClientRect().top !== top) e.scrollIntoView({ block: 'center' });
      const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      return e.contains(document.elementFromPoint(x, y)) ? { x, y, top: r.top } : null;
    }, was?.top);
    still = at && same(at, was) ? still + 1 : 0;
    if (still === 2) return mouse.click(at.x, at.y);
    was = at;
    await mouse.move(at?.x ?? 1, at?.y ?? 1); // the browser does that with its next frame, so there is one between two looks
  }
  throw new Error('what is to be clicked never lies free and still');
};
const count = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((el) => el.checkVisibility()).length, sel);

/** The parts run side by side and are told in their order. One that breaks off says so, and the others go on. */
const parts = [];
const part = (title, run) => {
  const lines = [];
  const ok = (cond, label) => lines.push([!!cond, label]);
  parts.push({ title, lines, done: run(ok).catch((e) => ok(false, `it broke off: ${String(e.message ?? e).split('\n')[0]}`)) });
};

const files = (dir, ends) => readdirSync(dir).flatMap((name) => {
  if (['node_modules', '.git', 'dist', 'dist-ssr', '.vercel'].includes(name)) return [];
  const path = join(dir, name);
  return statSync(path).isDirectory() ? files(path, ends) : ends.some((e) => path.endsWith(e)) ? [path] : [];
});
const read = (path) => readFileSync(path, 'utf8');
const SRC = files(join(APP, 'src'), ['.ts', '.tsx', '.css']).map((path) => ({ path: relative(APP, path), text: read(path) }));
const DIST = readdirSync(join(APP, 'dist'), { recursive: true }).map((f) => f.split('\\').join('/'));

/* ── the page ──────────────────────────────────────────────────────────────────────────────────────────────────────────── */

const want = told(SNAPSHOT);
const points = SNAPSHOT.changes.reduce((n, c) => n + c.points.length, 0);

for (const width of [390, 1440]) part(`§1 · the static page at ${width} px, without a script`, (ok) => visit({ script: false, width }, async (page) => {
  const got = await said(page);
  ok(same(got.top, want.top), `headline, "${got.top.label}" with its line, and ${got.top.brief.length} captions`);
  const check = await page.evaluate(() => [...document.querySelectorAll('.u-asof, .u-fresh')].map((el) => el.textContent).sort().join(' | '));
  ok(check === 'Checked 25 Dec | Last check 25 Dec 2026, 14:20 UTC' && !(await count(page, '.upd [data-late]')), `when the facts were checked, and not how long ago or that this is late (${check})`);
  ok(same(got.stages, want.stages), `${want.stages.length} stages, each with a link to its section where the page has that`);
  ok(same(got.points, want.points) && same(got.targets, want.targets), `${want.points.length} points about the fork and ${want.targets.length} targets, each read out as what it is`);
  ok(same(got.line, want.line), `a mark for each of these on the line, with its number and in its kind`);
  ok(same(got.poll, want.poll) && same(got.guesses, want.guesses), `the poll with what the story says of it, and ${want.guesses.length} guesses in the words they were made in`);
  ok(same(got.story, want.story), `${want.story.length} steps`);
  ok(same(got.wire, want.wire), `the live wire with all of its ${got.wire.entries.length} entries, the newest first, each with a link to its source, how many are under each tab (${got.wire.tabs.join(', ')}), the newest in the line under the strip, and ${got.wire.feeds.length} feeds`);
  ok(same(await page.locator('.u-next').allTextContents(), [`${SNAPSHOT.meetings[0].name} · ${dayOf(SNAPSHOT.meetings[0].at)}`]), `and the next meeting, with its day (${await page.locator('.u-next').allTextContents()})`);
  ok(same(got.decisions, want.decisions), `${SNAPSHOT.decisions.length} decisions, each in its column, under the title of that (${got.decisions.columns.map((c) => c.title).join(', ')})`);
  ok(same(got.changes, want.changes), `${want.changes.length} cards with their ${points} facts`);
  ok(same(got.strength, want.strength), `the strengths that are known and rumoured (${got.strength.drawn.join(', ')})`);
  ok(same(got.drawings, want.drawings), `the words of the two drawings whose state changes, each drawn as what it is (${[...got.drawings.addresses, ...got.drawings.audits].map((w) => `${w.text} ${w.drawn}`).join(', ')})`);
  ok(same(got.rail, want.rail) && same(got.outlook, want.outlook), `the rail (${got.rail.map(([fork]) => fork).join(', ')}), and in the Outlook ${got.outlook.map((o) => `${o.title}: ${o.when}`).join(', ')}`);
  ok(same(got.curves, want.curves), `the curves: ${got.curves.strengths.map((g) => `${g.of} ${g.all.map((s) => s.text.split(' ')[0]).join('/')}`).join(', ')} bits, ${got.curves.costs.length} costs and ${got.curves.table.length} parameters, and the sentences and names of the facts`);
  ok(same(got.releases, want.releases) && same(got.repos, want.repos), `${got.releases.map((r) => `${r.name} ${r.value}`).join(', ')}; ${got.repos.length} repositories with ${got.repos.flatMap((r) => r.lane).length} marks, the words of each beside it, and the links under them (${got.repos.map((r) => r.ways.length).join(' ')})`);
  ok(same(got.prs, want.prs) && same(got.milestone, want.milestone), `${got.prs[0].length} pull requests that are open or a draft, and ${got.prs[1].length} that are merged or closed, and of the milestone ${got.milestone[0]}`);
  ok(same(got.people, want.people), `${got.people[0].length} people who lead and ${got.people[1].length} others, each with what they do and where they sign`);
  ok(same(got.ready, want.ready) && same(got.funding, want.funding), `who is ready (${got.ready.map((r) => `${r.name}: ${r.state}`).join(', ')}) and what is funded (${got.funding.map((x) => `${x.who} ${x.raised}`).join(', ')})`);
  ok(got.ahead.length === 3 && same(got.ahead, want.ahead), `what happens next, by the day of the last check (${got.ahead.map((t) => `${t.label}, ${t.kind}`).join(' | ')})`);
  const { leads, out } = await lost(page, SNAPSHOT);
  ok(leads > 100 && !out.length, `each name of one of the people, in any text of the page, leads to their card (${leads}; not: ${out.join(' | ').slice(0, 200) || 'none'})`);
  ok(same(got.sources, want.sources), `${want.sources.length} sources in the order of the page, and each number leads to one of what it stands at`);

  const titles = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.u-page section[id]')].map((s) => [s.id, s.querySelector('h2').textContent])));
  ok(same(titles, SECTIONS), `each section under its own title (${Object.values(titles).join(' · ')})`);

  const layout = await laidOut(page), folds = await page.evaluate(() => ({
    columns: [...document.querySelectorAll('.u-board > div')].map((c) => ({ n: +c.querySelector('h3 span').textContent, shown: c.querySelectorAll(':scope > ul > li').length, all: c.querySelectorAll('li').length, fold: c.querySelector('summary span')?.textContent ?? '' })),
    cards: [...document.querySelectorAll('.u-changes > li')].map((c) => ({ shown: c.querySelectorAll(':scope > ul > li').length, all: c.querySelectorAll('ul li').length, fold: c.querySelector('summary span')?.textContent ?? '' })),
    bars: [...document.querySelectorAll('.u-changes summary')].map((s) => { const r = s.getBoundingClientRect(), f = getComputedStyle(s); return [r.height, r.width - s.closest('.u-card').getBoundingClientRect().width, parseFloat(f.fontSize), /mono/i.test(f.fontFamily)].join(); }),
  }));
  ok(folds.columns.every((c) => c.shown === 4 && c.n === c.all && c.fold === `Show all ${c.n}`), `each column shows four and folds the rest (${folds.columns.map((c) => `${c.shown} of ${c.n}`)})`);
  ok(folds.cards.every((c) => c.shown === Math.min(3, c.all) && c.fold === (c.all > 3 ? `Show all ${c.all}` : '')), `each card shows up to three and folds the rest (${folds.cards.map((c) => c.fold.slice(9) || '–').join(' ')})`);
  ok(same([...new Set(folds.bars)], ['44,0,12,true']), `the bar of such a fold is 44 px high, 12 px mono and as wide as the card (${[...new Set(folds.bars)].join(' | ')})`);
  await layout.evaluate((style) => style.remove());
  const LISTS = '.u-board li, .u-changes ul li, .u-what li, .u-more :is(li, tbody tr)', shut = await count(page, LISTS);
  for (const s of await page.locator('.u-page summary').all()) await press(s);
  const all = await page.locator(LISTS).count(), open = await count(page, LISTS);
  ok(shut < open && open === all && !(await page.locator('.u-page details:not([open])').count()), `every fold opens (${shut} → ${open} of ${all})`);
}));

part('§2 · what only this page loads', async (ok) => {
  const own = (ends) => DIST.filter((f) => /^assets\/(FuturePage|updates-facts)-/.test(f) && f.endsWith(ends));
  const [sheet] = own('.css'), scripts = own('.js');
  ok(own('.css').length === 1 && scripts.length === 2, `one stylesheet, one script and the snapshot (${[sheet, ...scripts].join(', ')})`);
  const html = DIST.filter((f) => f.endsWith('.html')).map((f) => ({ f, text: read(join(APP, 'dist', f)) }));
  const linked = html.filter(({ text }) => text.includes(sheet)).map(({ f }) => f), named = html.filter(({ text }) => scripts.some((s) => text.includes(s))).map(({ f }) => f);
  const head = html.find(({ f }) => f === 'future/index.html').text.split('</head>')[0];
  ok(same(linked, ['future/index.html']) && head.split(`<link rel="stylesheet"`).filter((l) => l.includes(sheet)).length === 1, `of ${html.length} static files only its own links the sheet, once and in its head (${linked})`);
  ok(named.every((f) => f === 'future/index.html'), `and no other names its script or the snapshot (${named})`);
  await visit({}, async (page) => {
    const rules = await page.evaluate((name) => {
      const loose = [], frames = [];
      let n = 0;
      const apart = (s) => { const out = ['']; let deep = 0; for (const c of s) { if (c === '(') deep++; if (c === ')') deep--; if (c === ',' && !deep) out.push(''); else out[out.length - 1] += c; } return out.map((x) => x.trim()); };
      const walk = (list) => { for (const r of list) { if (r instanceof CSSKeyframesRule) frames.push(r.name); else if (r.selectorText) apart(r.selectorText).forEach((s) => { n++; if (!/^\.upd(?![\w-])/.test(s)) loose.push(s); }); else if (r.cssRules) walk(r.cssRules); } };
      for (const s of document.styleSheets) if (s.href?.includes(name)) walk(s.cssRules);
      return { n, loose, frames: frames.filter((f) => !f.startsWith('u-')) };
    }, sheet);
    ok(rules.n > 200 && !rules.loose.length && !rules.frames.length, `each of the sheet's ${rules.n} selectors begins with the page's root (${[...rules.loose, ...rules.frames].slice(0, 3)})`);
  });
  // the page of FCMP++ asks for its own two parts of the facts. For all of them it asks when a reader comes near what needs the rest
  for (const [path, parts, there] of [['/', [], 'main'], ['/future/protocol?p=fcmp', ['fork', 'protocols'], 'main .p-fcmp section.b'], ['/operate/superstress', ['versions', 'fork', 'protocols'], 'main']]) await visit({ path }, async (page, seen) => {
    const asks = (part, a) => a.endsWith(`src=upgrade&part=${part}`);
    await page.waitForLoadState('networkidle'); // a page asks for its feeds once its script runs, and that is after `load`
    await page.locator(there).first().waitFor();
    await until(page, (all) => all.every((part) => performance.getEntriesByType('resource').some((r) => r.name.endsWith(`part=${part}`))), parts);
    const got = seen.addresses.filter((a) => [sheet, ...scripts].some((f) => a.includes(f)) || (a.includes('src=upgrade') && !parts.some((part) => asks(part, a))));
    ok(seen.addresses.length > 5 && !got.length && parts.every((part) => seen.addresses.some((a) => asks(part, a))), `${path} loads none of it and ${parts.length ? `asks for ${parts.join(' and ')} alone` : `does not ask for the facts${path === '/' ? ' before a reader comes to its doors' : ''}`} (${got})`);
  });
});

part('§3 · a newer answer takes the place of all of it at once', (ok) => {
  let release;
  const held = new Promise((go) => { release = go; });
  // The clock goes on: while it stands still, React does all of its work in one go, and what is mixed for a moment only would not be seen.
  return visit({ answer: async (r) => { await held; await json(live(NEWER))(r); }, date: CHECKED + 6 * HOUR }, async (page, seen) => {
    await page.locator('.u-board [data-tone="open"] summary').click();
    await page.locator('.u-changes > li:nth-child(5) summary').click();
    await page.evaluate(() => {
      const places = ['#page-title', '.u-verdict > b', '.u-stages li', '.u-targets li', '.u-story li', '.u-board [data-tone="open"] li', '.u-changes h3', '.u-changes ul li', '.u-releases li', '.u-repos h3', '.u-pulls td:nth-child(3)', '.u-people b', '.u-ready b', '.u-funds b'];
      window.__mixed = [];
      new MutationObserver(() => {
        const now = [...places.map((s) => document.querySelector(s).textContent.includes('New ')), document.querySelector('.u-asof b').textContent.includes('19:20')];
        if (new Set(now).size > 1) window.__mixed.push(now.join());
      }).observe(document.querySelector('.upd'), { subtree: true, childList: true, characterData: true });
    });
    release();
    await newer(page);
    const more = await page.locator('.u-wire button.u-mono').textContent(); // beside the sections it is in the window, so it waits to be asked
    await page.locator('.u-wire button.u-mono').click();
    const got = await said(page), check = await page.locator('.u-asof b').textContent(), old = differs(got, told(NEWER)), kept = Object.keys(want).filter((key) => same(got[key], want[key])), wrong = await misplaced(page, NEWER);
    ok(!old.length && !kept.length, `all that the page says is the newer one, with its figures, links, kinds and numbers (not: ${old.join(', ') || 'none'}; as before: ${kept.join(', ') || 'none'})`);
    ok(more === `Show ${got.wire.entries.length} new`, `the wire, which is in the window, says how many entries are new before it shows them (${more})`);
    ok(!(await lost(page, NEWER)).out.length, 'and so are the people that its names lead to');
    ok(!wrong.length, `and so is all that it draws (not: ${wrong.join(', ') || 'none'})`);
    ok(check === '25 Dec 2026, 19:20 UTC', `and so is the time of the check (${check})`);
    ok(!(await page.evaluate(() => window.__mixed.length)), 'never two versions at once');
    const opened = await page.evaluate(() => [...document.querySelectorAll('.u-page details[open]')].map((d) => d.closest('[data-tone]')?.dataset.tone ?? d.closest('.u-card').querySelector('h3').textContent));
    ok(same(opened, ['open', NEWER.changes[4].name]), `the folds the reader opened stay open, and no other opens (${opened.join(', ')})`);
    ok(!seen.errors.length, `no error (${seen.errors})`);
  });
});

/** The facts that stand, and what the server has read by itself since: when that was, the states, the pushes and the news. */
const hourly = (at, states, pushes, news = {}) => ({ ...live(SNAPSHOT), github: { states: Object.fromEntries(Object.entries(states).map(([n, state]) => [`monero-project/monero#${n}`, { state, updatedAt: iso(at - HOUR) }])), statesReadAt: iso(at), pushes: Object.fromEntries(Object.entries(pushes).map(([repo, ms]) => [repo, iso(ms)])), pushesReadAt: iso(at) }, news: Object.fromEntries(['official', 'observer'].flatMap((place) => [[place, news[place] ?? []], [`${place}ReadAt`, news[place] ? iso(at) : null]])) });
/** What the server has read of the news: a few of one place, the newest on the day of the last check, and none of the other. */
const NEWS = { observer: [25, 24, 21].map((d) => ({ day: `2026-12-${d}`, title: `A headline of the ${d}th`, link: `https://monero.observer/${d}/` })), official: [] };
part('§3 · what the server reads every hour, with the same facts', async (ok) => {
  const [open, merged] = pulls(SNAPSHOT).map((all) => all[0].number), NOW = CHECKED + 6 * HOUR, states = { [open]: 'merged', [merged]: 'draft' }, pushes = { 'monero-project/monero': CHECKED + 3 * HOUR, 'jeffro256/carrot': Date.UTC(2026, 11, 2) };
  const got = await Promise.all([['after the last check', CHECKED + 5 * HOUR], ['before it', CHECKED - HOUR]].map(([, at]) => visit({ answer: json(hourly(at, states, pushes, at > CHECKED ? NEWS : {})), time: NOW }, async (page, seen) => {
    await until(page, () => /ago/.test(document.querySelector('.u-push').textContent));
    await settle(page);
    const is = await said(page), row = (n) => is.prs.flatMap((all, i) => all.filter((p) => p.cells[1] === `#${n} ↗`).map((p) => `${i ? 'folded' : 'shown'}: ${p.cells[3]}`)).join();
    return { not: differs(is, want), wire: is.wire, rows: [row(open), row(merged)], sizes: is.prs.map((all) => all.length), pushes: await page.locator('.u-push').allTextContents(), errors: seen.errors };
  })));
  const [after, before] = got, moved = want.prs.map((all) => all.length);
  ok(same(after.not, ['wire', 'prs']) && same(after.rows, ['folded: merged after the last check', 'shown: draft after the last check']) && same(after.sizes, moved) && !after.errors.length, `a pull request that was merged since is among the merged ones, one that was opened again among the open ones, both say so, and but for the news nothing else is another (${after.rows.join(', ')}; ${after.not})`);
  ok(same(after.wire, wire(SNAPSHOT, NEWS)), `the news stand in the wire with all the rest, and the newest of them in the line under the strip (${after.wire.tabs.join(', ')}; ${after.wire.latest[1]})`);
  ok(!before.not.length && !before.errors.length, `what was read before the last check changes none (${before.rows.join(', ')})`);
  ok(same(after.pushes, ['Last push 3 h ago · after the last check', ...Array(3).fill('Last push —'), 'Last push 2 Dec 2026', ...Array(2).fill('Last push —')]), `each repository says when somebody pushed to it, and whether that was after the last check (${after.pushes.join(' | ')})`);
});

/** What the page asks of an answer, as it is in its own code, without a page around it. */
const CHECKS = {};
new Function('exports', ts.transpileModule(read(join(APP, 'src/updates/facts.ts')).replace(/^import file .*$/m, 'const file = {};'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(CHECKS);

part('§3 · of two readings of one thing the later one stands', async (ok) => {
  const read = (at, state, title) => CHECKS.hourly.bind(null, hourly(at, { 1: state }, { 'monero-project/monero': at - HOUR }, { observer: [{ day: '2026-12-25', title, link: 'https://monero.observer/a/' }], official: [] }));
  const first = read(AT, 'draft', 'One')({}), earlier = read(AT - HOUR, 'open', 'Another')(first), later = read(AT + HOUR, 'merged', 'A third')(first);
  ok(Object.values(first).every((part) => part.at === iso(AT)) && same(earlier, first) && Object.keys(later).length === 4 && Object.values(later).every((part) => part.at === iso(AT + HOUR)), `an earlier one changes none of the ${Object.keys(first).length} (${[first, earlier, later].map((r) => `${r.states.of['monero-project/monero#1'].state}, ${r.observer.of[0].title}`).join(' | ')})`);
});

part('§3 · two entries with one name leave nothing behind', (ok) => {
  const TWICE = changed((f) => {
    f.checkedAt = NEWER.checkedAt;
    for (const list of [f.compare, f.curves, f.sources, f.repos.find((r) => r.events.length > 2).events, f.poll.rows, f.messages, f.outside, f.targets]) list[0] = structuredClone(list[1]);
  }), RIGHT = changed((f) => { f.checkedAt = iso(Date.parse(NEWER.checkedAt) + HOUR); });
  return visit({ time: AT, answer: (r, n) => json(live(n === 1 ? TWICE : RIGHT))(r) }, async (page, seen) => {
    const costs = [];
    for (const f of [TWICE, RIGHT]) {
      await settle(page);
      await until(page, (at) => document.querySelector('.u-asof b').textContent.includes(at), f.checkedAt.slice(11, 16));
      costs.push(await page.locator('.u-costs > li').count());
      await page.clock.fastForward(15 * 60_000 + 1000);
    }
    const not = differs(await said(page), told(RIGHT));
    ok(same(costs, Array(2).fill(SNAPSHOT.compare.length)) && !not.length && !seen.errors.length, `the next right answer stands on the page by itself (${costs.join(', then ')} costs; other than it should be: ${not.join(', ') || 'nothing'})`);
  });
});

part('§4 · which keys an answer has to have, each of its kind', async (ok) => {
  const LATER = changed((f) => { f.checkedAt = NEWER.checkedAt; });
  /** The way to each thing in the facts, in a list to its last entry. */
  const ways = (v, way = []) => [way, ...(Array.isArray(v) ? (v.length ? ways(v.at(-1), [...way, v.length - 1]) : []) : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => ways(x, [...way, k])) : [])];
  const taken = (way, change) => { const f = structuredClone(LATER); change(way.slice(0, -1).reduce((at, k) => at[k], f), way.at(-1)); return !!CHECKS.newer(live(f), SNAPSHOT); };
  const without = (way) => typeof way.at(-1) === 'string' && way[0] + way.length !== 'channels2' && taken(way, (at, k) => { delete at[k]; }); // of the channels there can be more or fewer
  const all = ways(LATER).filter((way) => way.length), spare = all.filter((way) => without(way) || taken(way, (at, k) => { at[k] = /number|boolean/.test(typeof at[k]) ? 'x' : 5; }));
  const names = [...new Set(spare.map((way) => way.map((k) => (typeof k === 'number' ? '*' : k)).slice(0, 3).join('.')))];
  /** What the file has for others than this page. */
  const OTHERS = ['fork.date', 'fork.height', 'ready.*.on', 'outside.*.kind', 'phases.*.links', ...['state', 'tone', 'links', 'figures', 'parts', 'tiers'].map((k) => `protocols.*.${k}`)];
  ok(all.length > 200 && CHECKS.newer(live(LATER), SNAPSHOT) && same(names.sort(), OTHERS.sort()), `an answer that lacks one of the ${all.length - spare.length} things the page reads, or has another kind of thing there, is not taken (it does not need ${names.join(', ')})`);
});

const { TABLES, checkUpdates } = createRequire(import.meta.url)(join(APP, '../api/_updates-core.js'));
/**
 * A file that the site's server would let through, made from its own table. `most`: each list, text and number is as long or as high as that allows, with
 * words of 58 letters, and the fork has a date. `one`: they are as short and as low, with one entry in a list. `none`: and with no entry and no word where
 * there may be none. Only the most of everything at once would be too large for it.
 */
const extreme = (size) => {
  const most = size === 'most', least = size === 'one' ? 1 : 0, used = new Map();
  let n = 0;
  const word = () => `${(++n).toString(36)}${'_as_a_name_in_the_code'.repeat(3)}`.slice(0, 58);
  const say = (long) => (long < 10 ? (++n).toString(36).slice(-long || 9) : Array.from({ length: Math.ceil(long / 59) }, word).join(' ').slice(0, long));
  const next = (v) => { used.set(v, (used.get(v) ?? -1) + 1); return v[used.get(v) % v.length]; };
  const kinds = {
    object: ({ f }) => Object.fromEntries(Object.entries(f).map(([k, rule]) => [k, make(rule)])),
    list: ({ of, min, max }) => Array.from({ length: most ? max : Math.max(least, min) }, () => make(of)),
    map: ({ of }) => ({ channel: make(of) }),
    string: ({ min, max }) => (min || least || most ? say(most ? max : 1) : ''),
    number: ({ min, max }) => (most ? max : min),
    enum: ({ v }) => next(v),
    null: () => null,
    bool: () => false,
    day: () => '2026-12-20',
    time: () => '2026-12-20T15:00:00Z',
    link: () => `https://github.com/monero-project/monero/pull/${++n}`,
    repo: () => `monero-project/name-${++n}`,
    channel: () => 'channel',
  };
  const make = (rule) => (kinds[rule.t] ?? (() => `name-${++n}`))(rule);
  const file = make(TABLES[4]), unset = 'No date set';
  Object.assign(file.fork, most ? { set: true, date: '2027-10-14', height: 3_600_000, href: 'https://www.getmonero.org/2027/10/01/the-fork.html' } : { label: unset });
  if (!most) for (const p of file.protocols) p.when = unset;
  file.phases.forEach((p, i) => { p.fork = `v${100 + i}`; });
  file.versions = file.versions.slice(0, 9).map((v) => ({ ...v, value: most ? '1234.5678.901.23' : '0.1' })); // nine programs are all that there are
  return { ...file, checkedAt: NEWER.checkedAt, funding: file.funding.map((x) => ({ ...x, goal: x.goal || 1 })) };
};

part('§4 · whatever the site\'s server lets through, the page can show', async (ok) => {
  for (const [size, width] of [['none', 1440], ['one', 390], ['most', 390], ['most', 1180]]) {
    const file = extreme(size), most = size === 'most', problems = checkUpdates(file, { now: CHECKED + 6 * HOUR });
    await visit({ answer: json(live(file)), date: CHECKED + 6 * HOUR, width }, async (page, seen) => {
      await until(page, () => document.querySelector('.u-asof b').textContent.includes('19:20'));
      const got = await page.evaluate(() => {
        const page = document.querySelector('.upd'), main = document.querySelector('main.main');
        page.dataset.whole = '';
        for (const fold of page.querySelectorAll('details')) fold.open = true;
        return {
          check: document.querySelector('.u-asof b').textContent, over: Math.max(main.scrollWidth - main.clientWidth, document.documentElement.scrollWidth - innerWidth),
          costs: [...new Set([...document.querySelectorAll('.u-costs i')].map((i) => i.style.width))], when: document.querySelector('#when h2').textContent,
          odd: page.innerHTML.match(/NaN|Infinity|undefined|\[object/g) ?? [], empty: [...page.querySelectorAll(':is(ul, ol, tbody, p:not(.u-sr)):empty')].map((el) => el.className || el.parentElement.className),
        };
      });
      const fine = !problems.length && got.check.includes('19:20') && got.over <= 0 && same(got.costs, [most ? '48%' : '0%']) && got.when === (most ? 'Targets voiced' : 'Targets voiced, not dates set') && ![...got.odd, ...got.empty, ...seen.errors].length;
      ok(fine, `${{ none: 'none of what may be missing', one: 'the least', most: 'the most' }[size]} of everything, at ${width} px (${[...problems.slice(0, 3), got.check, `${got.over} px over`, `costs ${got.costs}`, `"${got.when}"`, ...got.odd, ...got.empty.map((what) => `empty: ${what}`), ...seen.errors].slice(0, 9).join(', ')})`);
    });
  }
});

part('§4 · any other answer changes nothing and shows no error', (ok) => {
  const broken = (change) => json(live(changed((f) => { Object.assign(f, structuredClone(NEWER)); change(f); })));
  const answers = Object.entries({
    'an older check': broken((f) => { f.checkedAt = iso(CHECKED - HOUR); }),
    'the same check': broken((f) => { f.checkedAt = SNAPSHOT.checkedAt; }),
    unavailable: json({ ...live(NEWER), status: 'unavailable' }),
    'unavailable, without facts': json({ ...live(null), status: 'unavailable' }),
    'a 400': none,
    'a 500': json({ error: 'upstream' }, 500),
    'broken JSON': json('{"status":"live","facts":{"checkedAt":'),
    'a page instead of JSON': (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>x</title>' }),
    'no connection': (r) => r.abort(),
    'no answer at all': () => new Promise(() => {}),
    'facts without decisions': broken((f) => { delete f.decisions; }),
    'facts with an unknown tone': broken((f) => { f.stages[0].tone = 'constructor'; }),
    'facts with a number as text': broken((f) => { f.fork.text = 5; }),
    'facts with a check at no time': broken((f) => { f.checkedAt = 'soon'; }),
  });
  // One after another on one page, which asks again 15 minutes after each. The last answer is one that it has to take.
  return visit({ answer: (r, n) => (answers[n - 1]?.[1] ?? json(live(NEWER)))(r), time: CHECKED + 6 * HOUR }, async (page, seen) => {
    for (const [i, [name]] of answers.entries()) {
      if (name === 'no answer at all') await page.clock.fastForward(5 * 60_000);
      for (let k = 0; k < 100 && seen.done <= i; k++) await new Promise((go) => setTimeout(go, 50));
      await settle(page);
      const words = await page.locator('.u-page').innerText(), check = await page.locator('.u-asof b').textContent(), not = differs(await said(page), want);
      ok(seen.asked.length === i + 1 && seen.done === i + 1 && !not.length && check === '25 Dec 2026, 14:20 UTC' && !seen.errors.length && !/error|unavailable|failed/i.test(words), `${name}${not.length ? ` (changed: ${not})` : ''}`);
      await page.clock.fastForward(16 * 60_000);
    }
    await newer(page);
    ok(!differs(await said(page), told(NEWER)).length, 'and after all of them it still takes a newer one');
  });
});

part('§5 · it asks once, and again every 15 minutes while its tab is in front', (ok) =>
  visit({ answer: (r, n) => (n < 3 ? new Promise(() => {}) : json(live(NEWER))(r)), time: CHECKED + 6 * HOUR }, async (page, seen) => {
    const asked = async () => { await settle(page); return seen.asked.length; };
    ok((await asked()) === 1, `once when it stands (${seen.asked.length})`);
    await page.clock.fastForward(15 * 60_000 - 2000);
    ok((await asked()) === 1, `not again before the 15 minutes are over, though the first question had no answer (${seen.asked.length})`);
    await page.clock.fastForward(4000);
    ok((await asked()) === 2, `again after them (${seen.asked.length})`);
    await page.clock.fastForward(30_000);
    await see(page, 'hidden');
    await page.clock.fastForward(60 * 60_000);
    ok((await asked()) === 2, `not from a tab behind another (${seen.asked.length})`);
    await see(page, 'visible');
    await page.clock.runFor(100);
    await newer(page);
    ok(seen.asked.length === 3 && !differs(await said(page), told(NEWER)).length, `at once when the tab comes back, and it takes what it gets then (${seen.asked.length})`);
  }));

part('§6 · the late mark', (ok) => visit({ time: CHECKED + 36 * HOUR - 60_000 }, async (page) => {
  const marks = () => page.evaluate(() => [document.querySelector('.u-asof').textContent, document.querySelector('.u-fresh').textContent]);
  const early = await marks();
  ok(!/late/i.test(early.join()), `a minute before 36 hours it is not there (${early.join(' | ')})`);
  await page.clock.fastForward(100_000);
  await until(page, () => /late/.test(document.querySelector('.u-asof').textContent));
  const late = await marks();
  ok(late[0].endsWith('36 h ago · the daily check is late') && late[1] === 'Check late · 36 h ago', `just after them it is (${late.join(' | ')})`);
}));

part('§7 · what the facts say does no harm', (ok) => {
  const HIT = 'javascript:window.__hit=1', IMG = '<img src=x onerror="window.__hit = 1">';
  const nasty = changed((f) => {
    f.checkedAt = NEWER.checkedAt;
    f.head.title = ['New <b id="nasty">bold</b> headline'];
    Object.assign(f.stages[0], { text: IMG, to: 'constructor' });
    f.stages[1].links = [HIT, 'http://example.org/', 'https://example.org/fine', 'constructor'];
    f.strength[0].id = 'constructor';
    f.strength[1].id = '__proto__';
    f.fork.href = HIT;
    Object.assign(f.changes[0], { id: 'constructor', name: 'A <i>name</i>', href: HIT, who: ['<b>who</b>'] });
    Object.assign(f.changes[1], { id: '__proto__', href: 'http://example.org/' });
    f.changes[2].points[0] = { text: IMG, links: [HIT, 'https://example.org/fine'] };
    f.changes[3].points = f.changes[3].points.slice(0, 2);
    Object.assign(f.messages.at(-1), { who: '<b>who</b>', channel: 'constructor', text: IMG, href: HIT });
    f.outside.at(-1).links = [HIT, 'https://example.org/fine'];
    f.sources[0].href = f.meetings[0].href = HIT;
  });
  return visit({ answer: json(live(nasty)), time: CHECKED + 6 * HOUR }, async (page, seen) => {
    await newer(page);
    const got = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.u-changes > li')], flat = (el) => el.textContent.replace(/\s+/g, ' ');
      return {
        texts: [flat(document.querySelector('#page-title')), flat(cards[0].querySelector('h3')), flat(cards[2].querySelector('ul li')), flat(document.querySelector('.u-list li')), flat(document.querySelector('.u-latest > span:not(.u-mono)'))],
        made: document.querySelectorAll('#nasty, .u-page img, .u-changes i, .u-changes small b').length, hit: window.__hit,
        bad: [...document.querySelectorAll('.u-page a')].map((a) => a.getAttribute('href')).filter((h) => !/^(#|https:\/\/|\/)/.test(h)),
        chips: [document.querySelector('.u-stages li:nth-child(2)'), ...cards.slice(0, 2).map((c) => c.querySelector('small'))].map((el) => el.querySelectorAll('.u-chip').length),
        names: cards.slice(0, 2).map((c) => c.querySelectorAll('h3 a').length), drawn: cards.slice(0, 2).map((c) => c.querySelector('svg').childElementCount), folds: cards[3].querySelectorAll('details').length,
      };
    });
    ok(got.texts[0] === 'New <b id="nasty">bold</b> headline' && got.texts[1] === 'A <i>name</i>' && /^<img src=x onerror="window.__hit = 1"> \d+$/.test(got.texts[2]) && /^\d\d:\d\dChat <b>who<\/b> <img src=x onerror="window.__hit = 1">$/.test(got.texts[3]) && got.texts[4] === '<b>who</b>: <img src=x onerror="window.__hit = 1">' && !got.made && got.hit === undefined, `text stays text (${got.texts.join(' · ')})`);
    ok(!got.bad.length && same(got.chips, [1, 0, 0]) && same(got.names, [0, 0]), `what does not begin with https:// is no link and has no number (${got.bad}; ${got.chips})`);
    ok(same(got.drawn, [0, 0]) && !got.folds, 'a card with a name the page does not know has no drawing, and one with few facts no fold');
    ok(!seen.errors.length, `no error (${seen.errors})`);
  });
});

part('§8 · how still the page stands, from the start until 8 s after a newer answer', async (ok) => {
  /** What stands there is another text in every place that the first screen has, and the names are no longer. */
  const answer = async (r) => { await new Promise((go) => setTimeout(go, 700)); await json(live(changed((f) => {
    f.checkedAt = NEWER.checkedAt;
    f.head.title = ['The next upgrade is being ', 'planned anew', ' around larger curves, and it has no date yet.'];
    f.fork.text = 'Another line of about the same length stands here, and it says what holds the date up as of this newer check.';
    f.brief.forEach((b) => { b.title = b.title.split('').reverse().join(''); });
    f.decisions[0].text += ' And more.';
    f.changes[0].points[0].text += ' And more.';
  })))(r); };
  const runs = [768, 1440, 1760].flatMap((width) => [[width, 'with a newer answer', { answer, date: CHECKED + 6 * HOUR }], [width, 'with a check that is late', { date: CHECKED + 100 * HOUR }]]);
  const got = await Promise.all(runs.map(([width, name, how]) => visit({ ...how, width, before: (page) => page.addInitScript(() => {
    window.__moved = [];
    const of = (n) => { const e = n?.nodeType === 1 ? n : n?.parentElement; return e ? `${e.tagName.toLowerCase()}.${(e.className?.baseVal ?? e.className ?? '').toString().split(' ')[0]}` : '?'; };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__moved.push([e.value, e.sources.map((s) => of(s.node)).join('+')]); }).observe({ type: 'layout-shift', buffered: true });
  }) }, async (page) => {
    await until(page, how.answer ? () => document.querySelector('#page-title').textContent.includes('planned anew') : () => /late/.test(document.querySelector('.u-asof').textContent));
    const there = await page.locator('.u-top').textContent();
    await page.waitForTimeout(8000);
    const moved = await page.evaluate(() => window.__moved);
    return [width, name, moved.reduce((n, [v]) => n + v, 0), moved.filter(([v]) => v > 0.002).map(([v, of]) => `${v.toFixed(4)} ${of}`), there.includes(how.answer ? 'planned anew' : 'the daily check is late')];
  })));
  for (const [width, name, sum, of, there] of got) ok(there && sum <= 0.01, `${width} px, ${name}: ${sum.toFixed(4)} of 0.01 ${of.join(' | ')}`);
});

/** The facts with one thing more: a message of an hour after the last check. */
const LATER = changed((f) => { f.checkedAt = NEWER.checkedAt; f.head.title[0] = `New ${f.head.title[0]}`; f.messages.push({ ...f.messages.at(-1), at: iso(CHECKED + HOUR), text: 'A later message.' }); });
/** A newer state that changes how high the page is, above each of its sections. It comes when it is called for. */
const TALLER = changed((f) => {
  const more = ' And one sentence more than there was before, so that this takes a line or two more than it did.';
  f.checkedAt = NEWER.checkedAt;
  f.head.title[0] = `New ${f.head.title[0]}`;
  f.brief[2].text += ' And since then there is one more thing that has been said about them.';
  f.fork.points[0].text += more;
  f.targets.splice(3, 0, { ...f.targets[2], text: 'One more meeting.' }, { ...f.targets[2], text: 'And another.' });
  f.story.unshift(...[1, 2, 3].map((n) => ({ ...f.story.at(-1), title: `One more step ${n}` })));
  f.messages.push(...LATER.messages.slice(-1));
  for (const { text, ...rest } of f.decisions.slice(0, 2)) f.decisions.push({ ...rest, title: `${rest.title} again`, text: text + more });
  f.changes[0].points[0].text += more;
});
const onCall = (facts = TALLER) => { let call; const called = new Promise((go) => { call = go; }); return { call, answer: async (r) => { await called; await json(live(facts))(r); } }; };
// A browser that keeps what is read in its place does so by the first thing in the window, which can lie under the strip. Others,
// Safari among them, do nothing, and in those no part of the page waits for its layout. So the page sees to it itself, and it has
// to be right with their help and without.
for (const width of [390, 1440]) part(`§8 · what is being read when newer facts come, at ${width} px`, async (ok) => {
  const FOLD = '.u-changes > li:nth-child(3)';
  const cases = [true, false].flatMap((help) => ['#decisions', '#changes', '#outlook', 'an open fold'].map((place) => [help, place]));
  const got = await Promise.all(cases.map(([help, place]) => { const { answer, call } = onCall(); return visit({ width, date: AT, answer, path: `/future${place[0] === '#' ? place : ''}` }, async (page, seen) => {
    if (!help) await page.addStyleTag({ content: '* { overflow-anchor: none !important; } .u-later { content-visibility: visible !important; }' });
    const read = place[0] === '#' ? `${place} :is(h2, .kicker)` : `${FOLD} details li:last-child`;
    if (place[0] !== '#') {
      await press(page.locator(`${FOLD} summary`));
      await page.locator(read).evaluate((el) => { el.style.scrollMarginTop = '80px'; el.scrollIntoView({ block: 'start' }); });
    }
    await rest(page, read);
    const at = () => page.evaluate((s) => [document.querySelector(s).getBoundingClientRect().top, document.querySelector('.upd').offsetHeight], read);
    const [was, high] = await at();
    call();
    await newer(page);
    await page.evaluate(() => new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go))));
    const [is, higher] = await at();
    return [`${place}${help ? '' : ' without help'}`, was > -1 && was < 900 && high !== higher && !seen.errors.length ? is - was : NaN];
  }); }));
  ok(got.every(([, by]) => Math.abs(by) <= 1), `it stays where it is (moved by ${got.map(([name, by]) => `${name} ${by.toFixed(1)}`).join(', ')})`);
});
// Where the window scrolls, up to 768 px, Chromium counts each part whose place is kept as one that has moved, because the site clips what stands around the page. So there it is only looked at whether it moves, which is above.
for (const width of [1180, 1440]) part(`§8 · how still the page stands further down when newer facts and news come, at ${width} px`, (ok) => { let call; const called = new Promise((go) => { call = go; }); return visit({ width, date: AT, path: '/future#work', answer: async (r) => { await called; await json({ ...hourly(CHECKED + 6 * HOUR, {}, {}, NEWS), facts: TALLER })(r); } }, async (page) => {
  await page.evaluate(() => document.fonts.ready);
  await rest(page, '#work');
  await page.evaluate(() => { window.__moved = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__moved.push(e.value); }).observe({ type: 'layout-shift' }); });
  call();
  await newer(page);
  await page.waitForTimeout(1000);
  const sum = (await page.evaluate(() => window.__moved)).reduce((n, v) => n + v, 0), says = await page.locator('.u-wire button.u-mono').textContent();
  ok(sum <= 0.01 && says === 'Show 4 new', `${sum.toFixed(4)} of 0.01, with the wire in the window, which says what has come (${says})`);
}); });
part('§8 · when one of the four captions gets longer', (ok) => { const { answer, call } = onCall(); return visit({ width: 768, date: AT, answer }, async (page) => {
  const look = () => page.evaluate(() => [Math.round(document.querySelector('.u-brief').getBoundingClientRect().height), ...[...document.querySelectorAll('.u-brief button span span')].map((s) => parseFloat(getComputedStyle(s).fontSize))]);
  const [high, size] = await look();
  call();
  await newer(page);
  const [now, ...sizes] = await look();
  ok(now === high && sizes.length === 4 && sizes.every((s) => s === sizes[0]) && sizes[0] < size && sizes[0] >= 12, `all four are set smaller together, and they take no more room (${size} → ${sizes.join(', ')} px; ${high} and ${now} px high)`);
}); });
for (const width of [390, 1440]) part(`§8 · reading from the end of the page upwards, at ${width} px`, (ok) => visit({ width, date: AT }, async (page) => {
  await page.waitForLoadState('load');
  // What waits for its layout gets it a window and a half before it is seen, and nothing in the window may move by that.
  const { steps, jumps } = await page.evaluate(async () => {
    const box = innerWidth > 768 ? document.querySelector('main.main') : document.scrollingElement, frames = async (n) => { while (n--) await new Promise(requestAnimationFrame); }, jumps = [];
    let steps = 0;
    box.scrollTop = 1e6;
    await frames(5);
    for (; box.scrollTop > 0; steps++) {
      box.scrollTop -= 300;
      const el = document.elementFromPoint(innerWidth / 2, innerHeight / 2), was = el.getBoundingClientRect().top;
      await frames(4);
      const by = Math.round(el.getBoundingClientRect().top - was);
      if (Math.abs(by) > 2) jumps.push(`${by} px at ${Math.round(box.scrollTop)}`);
    }
    return { steps, jumps };
  });
  ok(steps > 15 && !jumps.length, `nothing moves by itself (${steps} steps; ${jumps.join(', ') || 'none'})`);
}));

part('§9 · the strip and the stages', (ok) => visit({ time: AT }, async (page) => {
  const got = await page.evaluate(() => {
    const strip = [...document.querySelectorAll('.u-strip nav a')].map((a) => [a.textContent, a.getAttribute('href').slice(1)]);
    const tops = strip.map(([, id]) => document.getElementById(id)?.getBoundingClientRect().top ?? NaN);
    return { strip, sorted: tops.every((y, i) => (i ? y > tops[i - 1] : !Number.isNaN(y))), sections: [...document.querySelectorAll('.u-page section[id]')].map((s) => s.id),
      to: [...document.querySelectorAll('.u-stages li')].map((li) => li.querySelector('a:not(.u-chip)')?.getAttribute('href') ?? null) };
  });
  ok(same(got.strip.map(([name]) => name), STRIP) && got.sorted, `the strip names sections that are there, in their order (${got.strip.map(([name]) => name).join(', ')})`);
  ok(SNAPSHOT.stages.every((s, i) => got.to[i] === (got.sections.includes(s.to) ? `#${s.to}` : null)), `a stage links to its section where that is there, and only there (${got.to.map((t) => t ?? '–').join(' ')})`);
}));

part('§9 · the line under the strip', (ok) => { const { answer, call } = onCall(LATER); return visit({ date: AT, answer }, async (page) => {
  const line = page.locator('.u-latest'), read = () => line.evaluate((el) => [el.querySelector('span:not(.u-mono)').textContent.trim(), [...el.querySelectorAll('.u-mono')].at(-1).textContent]);
  const eight = await page.evaluate(() => [...document.querySelectorAll('.u-list li')].slice(0, 8).map((li) => { const p = li.querySelector('p'); return `${li.querySelector('b').textContent}: ${p.textContent.slice(p.firstChild.textContent.length).trim()}`; }));
  const got = [];
  for (let i = 0; i < 9; i++) { got.push(await read()); await line.getByRole('button', { name: 'Earlier item' }).click(); }
  ok(new Set(eight).size === 8 && same(got, [...eight, eight[0]].map((text, i) => [text, `${(i % 8) + 1} / 8`])), `it goes through the eight newest of the wire, and then begins again (${got.map(([, n]) => n[0]).join(' ')})`);
  await line.getByRole('button', { name: 'Later item' }).click();
  const was = await read();
  call();
  await newer(page);
  const is = await read();
  ok(was[0] === is[0] && was[1] === '1 / 8' && is[1] === '2 / 8', `the one the reader has gone to stays when a newer one comes (${was[1]} → ${is[1]})`);
}); });
part('§9 · an entry of the same name that comes while the line under the strip is read', (ok) => {
  // The second newest is read, and one comes that is of the same time, by the same and with the same link.
  const { who, text } = wired(SNAPSHOT)[1], { answer, call } = onCall(changed((f) => {
    f.checkedAt = NEWER.checkedAt;
    f.head.title[0] = `New ${f.head.title[0]}`;
    for (const list of [f.messages, f.outside, ...f.repos.map((r) => r.events)]) { const at = list.findIndex((e) => e.text === text); if (at >= 0) list.splice(at + 1, 0, { ...list[at], text: `And more. ${text}` }); }
  }));
  return visit({ date: AT, answer }, async (page) => {
    const read = () => page.locator('.u-latest').evaluate((el) => [el.querySelector('span:not(.u-mono)').textContent.trim(), [...el.querySelectorAll('.u-mono')].at(-1).textContent]);
    await page.getByRole('button', { name: 'Earlier item' }).click();
    const was = await read();
    call();
    await newer(page);
    const is = await read(), said = `${who.split(' · ')[0]}: ${text}`;
    ok(same([was, is], [[said, '2 / 8'], [said, '3 / 8']]), `it does not take the place of the one that is read (${was.join(', ')} → ${is.join(', ')})`);
  });
});
for (const width of [390, 1440]) part(`§9 · when the newest entry was, in the line under the strip, at ${width} px`, (ok) => visit({ width, date: AT }, async (page) => {
  const { day, time } = wired(SNAPSHOT)[0], says = await page.locator('.u-latest b + span').evaluate((el) => el.innerText.trim());
  ok(says === `${day.slice(0, -5)}${time === '·' || width < 560 ? '' : ` ${time} UTC`}`.toUpperCase(), `no time stands there without its zone, and on a phone only the day (${says})`);
}));
part('§9 · the next meeting in the strip', (ok) => visit({ time: AT }, async (page) => {
  const [first, second] = SNAPSHOT.meetings, from = Date.parse(first.at), got = [];
  for (const [at, want] of [[AT, `${first.name} · in 3 d 2 h`], [from - 125 * 60_000, `${first.name} · in 2 h 0`], [from - 12 * 60_000, `${first.name} · in 1`], [from + HOUR, `${first.name} · now`], [from + 1.9 * HOUR, `${second.name} · in 22 h 0`], [Date.parse(SNAPSHOT.meetings.at(-1).at) + 2 * HOUR, '']]) {
    await page.clock.fastForward(at + 21_000 - (await page.evaluate(() => Date.now()))); // it looks at the clock every 20 s
    await until(page, (w) => { const said = document.querySelector('.u-next')?.textContent ?? ''; return w ? said.startsWith(w) : !said; }, want);
    const said = await page.evaluate(() => document.querySelector('.u-next')?.textContent ?? '');
    got.push([said, want ? said.startsWith(want) : !said]);
  }
  ok(got.every(([, fine]) => fine), `how long it is until then, "now" while it can still be going on, then the one after it, and after the last none (${got.map(([said]) => said || '–').join(' | ')})`);
}));

/** Once a place of the page has come to rest: how far below the strip it stands. */
const rest = async (page, sel) => {
  const at = () => page.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().top - document.querySelector('.u-strip').getBoundingClientRect().bottom), sel);
  let was, same = 0;
  for (let i = 0; i < 80 && same < 5; i++) { const now = await at(); same = now === was ? same + 1 : 0; was = now; await new Promise((go) => setTimeout(go, 50)); }
  return was;
};
// A part that is not near the screen has no layout, so each link starts from a page that was only just opened.
for (const [width, script] of [[390, true], [768, true], [1440, true], [390, false], [1440, false]]) part(`§9 · where the links of the strip lead, at ${width} px${script ? '' : ' without a script'}`, async (ok) => {
  const got = await Promise.all(STRIP.map((_, i) => i + 1).map((n) => visit({ width, script, ...(script && { date: AT }) }, async (page) => {
    await page.waitForLoadState('load');
    const link = page.locator(`.u-strip nav a:nth-child(${n})`), to = await link.getAttribute('href');
    const seen = n === 1 ? '.u-latest' : to, was = await rest(page, seen);
    await link.click();
    return [to, await rest(page, seen), await page.locator(`${to}:target`).count(), was];
  })));
  ok(got.every(([, y, target, was], i) => Math.abs(y - (i ? 16 : was)) <= 2 && target), `the first to the top of the page, where the newest of the wire stands, each other to its section, 16 px below the strip (${got.map(([to, y]) => `${to} ${y}`).join(', ')})`);
});

// When the site gets no data it says so in a bar of its own, which lies where the strip is. On a phone it goes away with the page.
for (const width of [1180, 1440]) part(`§9 · the strip while the site's own bar stands above, at ${width} px`, (ok) => visit({ width, time: AT }, async (page) => {
  for (let i = 0; i < 60 && !(await page.locator('.degraded-banner').count()); i++) { await page.clock.runFor(1000); await settle(page); }
  const free = (sel) => page.evaluate((s) => { const all = [...document.querySelectorAll(s)]; return all.filter((el) => { const r = el.getClientRects()[0]; return [2, r.height / 2, r.height - 2].every((y) => el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + y))); }).length === all.length; }, sel);
  const LINKS = '.u-strip nav a', top = [await free('#page-title'), await free(LINKS)];
  await page.keyboard.press('Tab');
  await page.locator(LINKS).first().focus();
  // it glides, and so does the site's own row
  const out = () => until(page, () => Math.abs(document.querySelector('.u-strip').getBoundingClientRect().top - document.querySelector('.degraded-banner').getBoundingClientRect().bottom) < 1);
  await out();
  const keyed = await free(LINKS);
  ok(same(top, [true, false]) && keyed, `at the very top the strip leaves the headline free, and comes out when the keyboard is in it (${top}, ${keyed})`);
  const got = [];
  for (const n of [5, 4, 2, STRIP.length, 3, 6]) {
    if (!got.length) await page.evaluate(() => { document.activeElement.blur(); document.querySelector('main.main').scrollTop = 120; });
    await out();
    const link = page.locator(`${LINKS}:nth-child(${n})`), bare = await free(LINKS), to = await link.getAttribute('href');
    await link.click({ timeout: 3000 }).catch(() => {}); // what covers it is told by `bare`
    const y = await rest(page, to);
    await until(page, (h) => document.querySelector('.u-strip [aria-current]')?.getAttribute('href') === h, to);
    got.push([to, bare, y, await page.evaluate(() => document.querySelector('.u-strip [aria-current]')?.getAttribute('href'))]);
  }
  ok(got.every(([to, bare, y, marked]) => bare && Math.abs(y - 16) <= 2 && marked === to), `once the page has moved each link of the strip is free, leads to its section, 16 px below the strip, and is marked there (${got.map((g) => g.join(' ')).join(', ')})`);
}));

part('§9 · an address that names something around the page, or nothing', async (ok) => {
  const stands = async (page, seen) => {
    await until(page, () => window.__XMR_NAV_DEBUG__?.decision === 'hash' || !document.querySelector('.upd'));
    return [await page.evaluate((title) => document.querySelector('#page-title')?.textContent === title, SNAPSHOT.head.title.join('')), ...seen.errors];
  };
  const got = await Promise.all([visit({ date: AT }, async (page, seen) => {
    await page.locator('.skip-link').focus();
    await page.keyboard.press('Enter');
    return stands(page, seen);
  }), ...['main', 'root', 'nowhere', 'constructor'].map((id) => visit({ path: `/future#${id}`, date: AT }, stands))]);
  ok(got.every((s) => same(s, [true])), `the page stands with no error, after "Skip to content" and at #main, #root, #nowhere and #constructor (${got.map((s) => s.join(' ').slice(0, 60)).join(', ')})`);
});

// The whole list, because a line of it is about as high as the strip and a few steps can miss it by chance. The page's time stands
// still: after a few seconds the site would say that it has no data, and its bar for that keeps the strip clear by itself.
for (const width of [390, 1440]) part(`§9 · what the Tab key reaches among the sources, at ${width} px`, (ok) => visit({ width, time: AT }, async (page) => {
  const links = page.locator('.u-sources a'), all = await links.count();
  const covered = async (from, key) => {
    await links.nth(from).focus();
    for (let i = 1; i < all; i++) {
      await page.keyboard.press(key);
      const free = () => page.evaluate(() => { const el = document.activeElement, r = el.getClientRects()[0]; return !!el.closest('.u-sources') && el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); });
      for (let n = 0; !(await free()); n++) { if (n === 10) return i; await new Promise((go) => setTimeout(go, 30)); }
    }
    return 0;
  };
  const down = await covered(0, 'Tab'), up = await covered(all - 1, 'Shift+Tab');
  ok(all === 2 * want.sources.length && !down && !up, `neither the strip nor the bar at the foot of a phone covers one of the ${all} links on the way down (${down || 'none'}) or up (${up || 'none'})`);
}));

const hop = (page) => page.evaluate(() => document.querySelector('.u-hud span:last-child').textContent);
const stage = (page) => page.evaluate(() => [document.querySelector('.u-field').dataset.stage, [...document.querySelectorAll('.u-brief button')].findIndex((b) => b.getAttribute('aria-pressed') === 'true') + 1].join());
/** What the model says it is at, before and after two seconds of the page's own time. */
const moves = async (page, ms = 2000) => { const was = await hop(page); await page.clock.runFor(ms); return [was, await hop(page)]; };
const pressed = (page, n) => page.locator('.u-brief button').nth(n - 1);

part('§10 · the moving model', (ok) => visit({ time: AT }, async (page, seen) => {
  const button = page.locator('.u-ctl > button');
  await watched(page);
  const free = await moves(page);
  ok(free[0] !== free[1], `it moves by itself (${free.join(' → ')})`);
  await page.clock.runFor(7500);
  ok((await stage(page)) === '2,2', `and goes on to its next stage by itself (${await stage(page)})`);
  await button.click();
  const paused = await moves(page), says = await button.textContent();
  await button.click();
  const again = await moves(page);
  ok(paused[0] === paused[1] && says === 'Play' && again[0] !== again[1], `Pause stops it, and Play lets it go on (${paused[1]}, ${again[1]})`);
  await see(page, 'hidden');
  await page.clock.runFor(50);
  const hidden = await moves(page);
  await see(page, 'visible');
  const back = await moves(page);
  ok(hidden[0] === hidden[1] && back[0] !== back[1], `it stands in a tab behind another, and goes on when that comes back (${hidden[1]}, ${back[1]})`);
  await page.evaluate(() => { document.querySelector('main.main').scrollTop = 1e6; });
  await until(page, () => document.querySelector('.u-canvas').getBoundingClientRect().bottom < 0);
  await watched(page);
  await page.clock.runFor(50);
  const away = await moves(page);
  ok(away[0] === away[1], `and out of view (${away[1]})`);
  ok(!seen.errors.length, `no error (${seen.errors})`);
}));

part('§10 · the model for a reader who asks for less motion, or has no mouse', (ok) => visit({ time: AT, before: (page) => page.emulateMedia({ reducedMotion: 'reduce' }) }, async (page) => {
  await watched(page);
  await page.clock.runFor(50);
  const still = await moves(page, 10_000);
  ok(still[0] === still[1] && / hop /i.test(still[1]) && (await stage(page)) === '1,1', `it is drawn and stands (${still[1]})`);
  const picked = [];
  for (const n of [2, 3, 4, 1]) {
    await pressed(page, n).focus();
    await page.keyboard.press(n % 2 ? 'Enter' : 'Space');
    await page.clock.runFor(100);
    picked.push(await page.evaluate(() => [document.querySelector('.u-field').dataset.stage, document.querySelector('.u-hud span:last-child').textContent.slice(0, 12), document.querySelector('.u-field [role="status"]').textContent.slice(0, 8)].join(' ')));
  }
  ok(same(picked, [2, 3, 4, 1].map((n) => `${n} Stage ${n} of 4 Stage ${n}.`)), `each of its four stages can be picked with the keyboard, and is read out (${picked.join(' | ')})`);
  const labels = await page.evaluate(() => [...document.querySelectorAll('.u-labels span')].filter((l) => getComputedStyle(l).visibility === 'visible').map((l) => { getSelection().selectAllChildren(l); return [l.textContent, getSelection().toString()]; }));
  ok(labels.length >= 2 && labels.every(([a, b]) => a && a === b), `its labels are text that can be selected (${labels.map((l) => l[1]).join(' | ')})`);
  const words = await page.locator('.u-field').innerText();
  ok(/^MODEL\b/m.test(words) && /not a transaction and not live network data/.test(words) && !/audited/i.test(words), 'it says MODEL, that this is no live data, and nothing about an audit');
  const drawn = SRC.filter((f) => f.path.startsWith('src/updates/') && /\b(fill|stroke)Text\b/.test(f.text.replace(/\/\*[\s\S]*?\*\//g, '')));
  ok(!drawn.length, `and no word is drawn on its canvas (${drawn.map((f) => f.path)})`);
}));

part('§10 · the strengths beside it are of the facts', (ok) => {
  const other = changed((f) => { f.checkedAt = iso(CHECKED + HOUR / 2); Object.assign(f.strength[0], { today: 120, next: 180 }); Object.assign(f.strength[1], { today: 60, next: 100 }); });
  return visit({ answer: json(live(other)), time: AT }, async (page) => {
    await until(page, () => /120/.test(document.querySelector('.u-gauge').textContent));
    const at = async (n) => { await pressed(page, n).click(); await page.clock.runFor(1200); return page.evaluate(() => ({ said: (document.querySelector('.u-gauge').innerText + ' ' + document.querySelector('.u-cap').textContent + ' ' + document.querySelector('.u-labels').textContent).replace(/\s+/g, ' '), bars: [...document.querySelectorAll('.u-bar i')].map((i) => i.style.width).join() })); };
    const two = await at(2), three = await at(3);
    ok(/about 120 bits/.test(two.said) && /about 60 bits, under the line/.test(two.said) && two.bars === '60%,30%', `today's (${two.bars})`);
    ok(/about 180 bits/.test(three.said) && /about 100 bits, under the line/.test(three.said) && three.bars === '90%,50%', `and the larger curves' (${three.bars})`);
    ok(!/\b85\b|128 bits|\b191\b/.test(two.said + three.said), "and none of the snapshot's stays");
  });
});
part("§10 · the ring and the sizes of the curves are the captions'", async (ok) => {
  const captions = (first, third) => json(live(changed((f) => { f.checkedAt = NEWER.checkedAt; f.head.title[0] = `New ${f.head.title[0]}`; f.brief[0].text = first; f.brief[2].text = third; })));
  const CASES = [
    ["the snapshot's", none, ['Ring of 16', 'ring of 16', 'a ring of 16 outputs', '255-bit today', '383-bit proposed', 'Today a spend hides in a ring of 16.', "Monero's real fields have about 2²⁵⁵ numbers today and about 2³⁸³ in the proposal, which is 2¹²⁸ times as many.",
      "On Monero's real curves the count runs to about 2²⁵⁵ today and about 2³⁸³ in the proposal.", 'On the 383-bit field the same attack would still leave about 128.']],
    ['others', captions('A spend hides in a ring of 24 outputs, on 300-bit curves.', 'Move to 500-bit curves.'), ['Ring of 24', 'ring of 24', 'a ring of 24 outputs', '300-bit today', '500-bit proposed', 'Today a spend hides in a ring of 24.', "Monero's real fields have about 2³⁰⁰ numbers today and about 2⁵⁰⁰ in the proposal, which is 2²⁰⁰ times as many.",
      "On Monero's real curves the count runs to about 2³⁰⁰ today and about 2⁵⁰⁰ in the proposal.", 'On the 500-bit field the same attack would still leave about 128.']],
    ['none', captions('A spend hides among a few.', 'Move to larger curves.'), ['Ring of outputs', 'ring of outputs', 'a ring of outputs', 'today', 'proposed', 'Today a spend hides in a ring of outputs.', "Monero's real fields are far larger.",
      "On Monero's real curves the count runs far higher.", 'On the larger field the same attack would still leave about 128.']],
  ];
  for (const [name, answer, words] of CASES) await visit({ answer, time: AT }, async (page) => {
    if (answer !== none) await newer(page);
    const read = (sel) => page.evaluate((s) => document.querySelector(`.u-field ${s}`).textContent.trim(), sel);
    const [, one] = (await read('.u-cap')).match(/^(.+?\.)/), ending = (text) => text.slice(text.indexOf("Monero's real") - (text.includes('On Monero') ? 3 : 0));
    const got = [await read('.u-key li:last-child b'), await read('[data-label="ring"]'), await read('.u-gauge dl > div:last-child dd'), await read('.u-ctl [role="group"] button:first-child'), await read('.u-ctl [role="group"] button:last-child'), one,
      ending(await read('figcaption')), ending(await read('.u-what p:last-child'))];
    await pressed(page, 3).click();
    got.push((await read('.u-cap')).replace(' Rings stay until the fork.', ''));
    ok(same(got, words), `with ${name} in them (${got.filter((w, i) => w !== words[i]).join(' · ') || got.slice(2, 5).join(', ')})`);
  });
});

part('§11 · the line of the targets', async (ok) => {
  await visit({ time: AT }, async (page) => {
    const now = await line(page);
    ok(now.months[0] === 'Dec 2026' && now.months.at(-1) === 'Dec' && now.months.length === 13, `from the month of its first target to a month after its last (${now.months.join(' ')})`);
    ok(now.marks.length === SNAPSHOT.targets.length && now.marks.every((m) => m.shape === { target: 'circle', outside: 'path', meeting: 'rect', due: 'rect' }[m.kind]), `${now.marks.length} marks, each in the shape of its kind`);
    const wrong = await misplaced(page, SNAPSHOT);
    ok(!wrong.length, `each at its place in time, each guess at its own in the year, and each bar as long as what it stands for (not: ${wrong.join(', ') || 'none'})`);
    ok(now.today?.said === 'today, 25 Dec' && now.today.x > now.ticks[0] && now.today.x < now.marks[0].x, `and today (${now.today?.said})`);
    const cross = now.marks.filter((m, k) => k && m.from < now.marks[k - 1].to), hidden = now.marks.filter((m) => !m.free);
    ok(!cross.length && !hidden.length, `no number lies on another, and no mark is hidden (${cross.length}, ${hidden.length})`);
  });
  await visit({ time: Date.UTC(2026, 9, 3) }, async (page) => {
    const early = (await line(page)).months;
    ok(early[0] === 'Oct 2026' && early.length === 15, `it begins with today's month when that is the earlier one (${early.slice(0, 4).join(' ')})`);
  });
  await visit({ time: Date.UTC(2027, 0, 9, 12) }, async (page) => {
    const { today, marks } = await line(page), on = marks[SNAPSHOT.targets.findIndex((t) => t.at === '2027-01-09')];
    ok(Math.abs(today.x - on.x) < 5 && marks.every((m) => m.free), `on the day of a meeting its mark can be seen as well as today's (${Math.abs(today.x - on.x).toFixed(1)} apart; hidden: ${marks.filter((m) => !m.free).map((m) => m.n)})`);
  });
  await visit({ time: Date.UTC(2027, 0, 20) }, async (page) => {
    const notes = await page.evaluate(() => [...document.querySelectorAll('.u-targets li')].map((li) => `${li.querySelector('a').firstChild.textContent.trim()}: ${li.querySelector('small')?.textContent.replace(/^ · /, '') ?? '–'}`));
    const over = SNAPSHOT.targets.filter((t) => t.at < '2027-01-20' && /^\d/.test(t.label)).map((t) => `${t.label}: ${t.kind === 'target' ? 'passed' : 'date passed'}`);
    const noted = notes.filter((n) => /^\d/.test(n) && !n.endsWith('–'));
    ok(over.length === 8 && over.includes('31 Dec: passed') && same(noted, over), `a day that is over says so, also where somebody only aimed at it, and a target is not called a date (${noted.join(', ')})`);
    ok(notes.includes('About 8 Jan: –') && notes.includes('January: –') && notes.filter((n) => !/^\d/.test(n)).every((n) => n.endsWith('–')), 'what is no day has none that is over, such as "About 8 Jan" or "January"');
  });
});
/** Words of a drawing that say how what is drawn stands to the rest, and are no facts. */
const PLAIN = ['today', 'next', 'done', 'begun', 'needed', 'the fork', 'fully post-quantum'];
part('§12 · the drawings of the cards', (ok) => visit({ time: AT }, async (page) => {
  const got = await page.evaluate(() => [...document.querySelectorAll('.u-changes > li')].map((li) => { const s = li.querySelector('.u-drawing svg'), r = s.getBoundingClientRect(); return { words: [...s.querySelectorAll('text')].map((t) => t.textContent), box: [r.width, r.height, s.getAttribute('aria-hidden')].join() }; }));
  const strange = got.flatMap(({ words }, i) => {
    const c = SNAPSHOT.changes[i], text = [c.name, c.text, ...c.points.map((p) => p.text)].join('\n').toLowerCase();
    return words.filter((w) => !PLAIN.includes(w) && !text.includes(w.toLowerCase()) && !SNAPSHOT.drawings[c.id]?.some((d) => d.text === w) && !(c.id === 'curves' && SNAPSHOT.strength.some((s) => [s.today, s.next].includes(+w))));
  });
  ok(got.length === 11 && got.every((d) => d.words.length) && !strange.length, `each card has one, with no word that its facts do not have (${strange})`);
  ok(same([...new Set(got.map((d) => d.box))], ['300,112,true']), `each as large as it was drawn, and not read out (${[...new Set(got.map((d) => d.box))].join(' | ')})`);
  // A narrower card shows less of the sides of its drawing.
  const cut = [];
  for (let width = 320; width <= 1440; width += 20) {
    await page.setViewportSize({ width, height: 900 });
    cut.push(...(await page.evaluate(() => [...document.querySelectorAll('.u-drawing')].flatMap((d) => { const r = d.getBoundingClientRect(); return [...d.querySelectorAll('text')].filter((t) => { const b = t.getBoundingClientRect(); return b.left < r.left || b.right > r.right; }).map((t) => `${t.textContent} at ${innerWidth}`); }))));
  }
  ok(!cut.length, `and no word of one is cut off, from 320 to 1440 px (${cut.length}: ${cut.slice(0, 4).join(', ')})`);
}));
part('§12 · the two drawings of the facts, as full as the file allows', async (ok) => {
  const word = (text, tone) => ({ text, tone }), MOST = 'twelve signs', LONGEST = 'sixteen of signs';
  const answers = { few: { addresses: [word(LONGEST, 'done'), word('b', 'open')], audits: TONES.map((t) => word('seven of', t)) }, many: { addresses: TONES.map((t) => word(LONGEST, t)), audits: [...TONES, ...TONES].map((t) => word(MOST, t)) } };
  for (const [name, drawings] of Object.entries(answers)) await visit({ answer: json(live(changed((f) => { f.checkedAt = NEWER.checkedAt; f.head.title[0] = `New ${f.head.title[0]}`; f.drawings = drawings; }))), time: AT }, async (page) => {
    await newer(page);
    await laidOut(page);
    const got = await page.evaluate(() => ['.u-drawing g > path + text', '.u-drawing circle[cy="46"]'].map((s) => {
      const svg = document.querySelector(s).closest('svg'), words = [...svg.querySelectorAll('text')].map((t) => t.getBBox()), touch = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height - 3 && b.y < a.y + a.height - 3;
      return [words.length, words.filter((a, i) => a.x < 0 || a.x + a.width > 300 || words.some((b, k) => k > i && touch(a, b))).length].join();
    }));
    ok(same(got, name === 'few' ? ['2,0', '6,0'] : ['3,0', '12,0']), `with ${name} words none lies on another or leaves the drawing (words, and how many do: ${got.join(' and ')})`);
  });
});

part('§13 · the list of the sources', (ok) => visit({ script: false }, async (page) => {
  const lost = await page.evaluate(() => [...document.querySelectorAll('.u-sources li')].flatMap((li, i) => {
    const out = li.querySelector('span a'), named = [...document.querySelectorAll(`.u-chip[href="#${li.id}"]`)], back = document.querySelector(li.querySelector(':scope > a').getAttribute('href')), used = +/used (\d+) time/.exec(li.textContent)?.[1];
    const fine = +li.querySelector('b').textContent === i + 1 && li.id === `s-${i + 1}` && out.textContent.trim() && out.target === '_blank' && out.rel === 'noopener noreferrer' && used === named.length && back === named[0];
    return fine ? [] : [`${li.id}: used ${used}, ${named.length} numbers, back to ${back?.id}`];
  }));
  ok(!lost.length, `each is numbered, opens in a new tab without a way back into this one, says how often it is used and leads to where it is used first (${lost.slice(0, 3).join(' · ')})`);
}));
for (const [width, script] of [[1440, true], [390, true], [1440, false]]) part(`§13 · from a number to its source and back, at ${width} px${script ? '' : ' without a script'}`, (ok) => visit({ width, script, ...(script && { time: AT }) }, async (page, seen) => {
  /** Where a place of the page is: whether it stands on the screen below the strip, and whether it is marked. */
  const at = (sel) => page.evaluate((s) => {
    const el = document.querySelector(s), r = el.getBoundingClientRect(), strip = document.querySelector('.u-strip').getBoundingClientRect();
    return el.checkVisibility() && r.top >= strip.bottom - 1 && r.bottom <= innerHeight + 1 && el.matches(':target') && getComputedStyle(el).backgroundColor !== 'rgba(0, 0, 0, 0)';
  }, sel);
  const chip = page.locator('.u-changes > li:nth-child(2) > ul .u-chip').first(), n = +(await chip.textContent());
  await chip.click();
  ok(await at(`#s-${n}`), `number ${n} leads to its line, which is marked`);
  if (script) {
    await until(page, () => document.querySelector('.u-strip [aria-current]')?.textContent === 'Sources');
    const marked = await page.evaluate(() => { const a = document.querySelector('.u-strip [aria-current]'), r = a?.getBoundingClientRect(), nav = document.querySelector('.u-strip nav').getBoundingClientRect(); return `${a?.textContent}${r && r.left >= nav.left - 1 && r.right <= nav.right + 1 ? '' : ', out of view'}`; });
    ok(marked === 'Sources', `the strip marks where that is (${marked})`);
  }
  const first = await page.evaluate((k) => document.querySelector(`.u-chip[href="#s-${k}"]`).id, n);
  await page.locator(`#s-${n} > a`).click();
  ok(first === `c-${n}` && (await at(`#c-${n}`)), 'and the arrow back to where it is used first');
  const shut = await page.evaluate(() => { const a = [...document.querySelectorAll('.u-changes .u-rest .u-chip[id]')].at(-1); return a.closest('details').open ? 0 : +a.textContent; });
  await page.locator(`#s-${shut} > a`).click();
  ok(shut && (await at(`#c-${shut}`)), `also into a fold that was shut (${shut})`);
  ok(!seen.errors.length, `no error (${seen.errors})`);
}));

/* ── words ─────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

part('§14 · words that may not come back', async (ok) => {
  const banned = SRC.filter((f) => /friend's|paid-tier|x_bearer/i.test(f.text)).map((f) => f.path);
  ok(SRC.length > 100 && !banned.length, `no "friend's", "paid-tier" or "X_BEARER" in ${SRC.length} files of app/src (${banned})`);
  /* What the page and the Outlook say of the upgrade is of the facts, so none of its names and numbers stands in their code but in a comment. An id is not written like a name. */
  const own = SRC.filter((f) => /^src\/updates\/|\/OutlookTab\.tsx$/.test(f.path)), bare = (f) => (f.path.endsWith('.css') ? f.text.replace(/\/\*[^]*?\*\//g, '') : ts.transpileModule(f.text, { compilerOptions: { removeComments: true, jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ESNext } }).outputText);
  const typed = own.flatMap((f) => [...bare(f).replace(/["'](?:carrot|jamtis|seraphis|fcmp)["']/g, '').matchAll(/.*(?:carrot|jamtis|seraphis|fcmp|v17|v18|v0\.\d|383).*/gi)].map(([row]) => [f.path, row.trim()]));
  ok(own.length > 20 && !typed.length, `no Carrot, Jamtis, Seraphis, FCMP++, v17, v18, v0.19 or 383 is typed in the ${own.length} files of the page and the Outlook, but as an id (${typed.map(([path, row]) => `${path}: ${row.slice(0, 60)}`).join(' · ')})`);
});

part('§15 · MoneroSpace is named and its repo is linked, and no lineage is claimed', async (ok) => {
  /* Where MoneroSpace comes from is not settled: its repo points at one origin, an earlier text of this site named another, and
     its maintainer has not answered. Until then to name and to link it is as much as can be said. The patterns are narrow on
     purpose: "v4 mempool" by itself is not banned, because this site had one. */
  const LINEAGE = /fork of (this site|xmr\.irish)|xmr\.irish v4'?s? mempool|this site'?s? v4 mempool|pipes its txpool|mempool\.space|first fcmp\+\+ chain/i;
  const tree = files(join(APP, '..'), ['.ts', '.tsx', '.js', '.mjs', '.css', '.json', '.md', '.html']).filter((f) => !f.endsWith('verify-future.mjs'));
  const claims = tree.filter((f) => LINEAGE.test(read(f))).map((f) => relative(join(APP, '..'), f));
  ok(tree.length > 300 && !claims.length, `no claim of its lineage in ${tree.length} files of the repo (${claims})`);
  const named = SRC.filter((f) => /MoneroSpace/.test(f.text)).length, linked = SRC.filter((f) => /github\.com\/brainchainz\/Monero-Superbrain/.test(f.text)).length;
  ok(named && linked, `it is named, and its repo linked (${named} and ${linked} files)`);
});

/* ── the whole page ────────────────────────────────────────────────────────────────────────────────────────────────────── */

for (const [width, theme] of [[390], [768], [1180], [1440], [1760], [390, 'indigo'], [1440, 'indigo'], [390, 'phosphor'], [1440, 'phosphor']]) part(`§16 · the page at ${width} px${theme ? `, ${theme}` : ''}`, (ok) => visit({ width, theme, date: AT }, async (page, seen) => {
  await page.locator('#outlook .kicker').first().waitFor();
  await page.evaluate(() => { for (const d of document.querySelectorAll('.u-page details')) d.open = true; });
  await page.waitForLoadState('load');
  const all = await laidOut(page);
  const got = await page.evaluate(() => {
    const main = document.querySelector('main.main'), sizes = [];
    for (const el of main.querySelectorAll('*')) {
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())) continue;
      if (el.matches('svg title')) continue; // the browser's own small window
      const drawn = el instanceof SVGElement ? el.getScreenCTM().a : 1; // a drawing's type is as large as the drawing is shown
      sizes.push([Math.round(parseFloat(getComputedStyle(el).fontSize) * drawn * 100) / 100, `${el.tagName.toLowerCase()} "${el.textContent.trim().slice(0, 24)}"`]);
    }
    /* Whether a text can be seen, and how it stands against its ground. What is only read out, what the model puts up and takes away, the other word of a fold, the marks of a lane that are not picked and what an empty tab says are not there to be seen at any one time, and on a small screen neither is the next meeting. */
    const dot = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
    const ink = (c) => { dot.clearRect(0, 0, 1, 1); dot.fillStyle = c; dot.fillRect(0, 0, 1, 1); const [r, g, b, a] = dot.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255]; };
    const over = (top, under) => under.map((v, i) => (i < 3 ? top[i] * top[3] + v * (1 - top[3]) : 1));
    const light = (c) => [0.2126, 0.7152, 0.0722].reduce((sum, part, i) => { const v = c[i] / 255; return sum + part * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0);
    const unseen = [], faint = [];
    let lowest = 99;
    for (const el of main.querySelectorAll('.u-page *')) {
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim()) || el.matches('svg title, .u-sr, .u-sr *, .u-labels *, .u-still, .u-rest summary span') || (el.closest('.u-lane p') && !el.checkVisibility()) || (innerWidth <= 768 && el.matches('.u-meter b')) || el.matches('.u-none') || (innerWidth <= 1090 && el.closest('.u-next')) || (innerWidth <= 560 && el.matches('.u-latest > span.u-mono:last-of-type, .u-latest i'))) continue;
      const box = el.getBoundingClientRect(), s = getComputedStyle(el), name = `${el.className?.baseVal ?? (el.className || el.tagName.toLowerCase())} "${el.textContent.trim().slice(0, 24)}"`;
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || box.width < 2 || box.height < 2) { unseen.push(name); continue; }
      const grounds = [];
      let shown = 1;
      for (let e = el; e; e = e.parentElement) { const b = getComputedStyle(e); shown *= b.opacity; grounds.unshift(ink(b.backgroundColor)); if (grounds[0][3] === 1) break; }
      const ground = grounds.reduce((under, g) => over(g, under), [0, 0, 0, 1]), [r, g, b, a] = ink(el instanceof SVGElement ? s.fill : s.color);
      const [hi, lo] = [light(over([r, g, b, a * shown], ground)), light(ground)].sort((x, y) => y - x), by = (hi + 0.05) / (lo + 0.05);
      lowest = Math.min(lowest, by);
      if (by < 4.5) faint.push(`${by.toFixed(1)} ${name}`);
    }
    const past = [...main.querySelectorAll('*')].filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && r.right > innerWidth + 0.5 && !el.closest('.u-scroll, .u-stages, .u-strip nav, .u-drawing'); });
    const rows = [...main.querySelectorAll('.u-scroll, .u-stages, .u-strip nav')].filter((el) => innerWidth >= 1180 && el.scrollWidth > el.clientWidth).map((el) => `${el.className || el.tagName} by ${el.scrollWidth - el.clientWidth}`);
    return { boot: window.__XMR_BOOT__, theme: document.documentElement.dataset.theme, rows, unseen, faint, lowest, n: sizes.length, small: sizes.filter(([px]) => px < 11.99), over: Math.max(main.scrollWidth - main.clientWidth, document.documentElement.scrollWidth - innerWidth), past: past.map((el) => el.className?.baseVal ?? el.className) };
  });
  await all.evaluate((style) => style.remove());
  ok(got.boot.mode === 'hydrate' && !got.boot.recoverable.length && !seen.errors.length, `the script takes the static page over with no error (${got.boot.mode}, ${got.boot.recoverable.length}, ${seen.errors.slice(0, 2)})`);
  ok(got.n > 500 && !got.small.length, `no text is under 12 px (${got.n} read; ${got.small.slice(0, 3).map((s) => s.join(' ')).join(', ')})`);
  ok(got.theme === (theme ?? 'classic') && !got.unseen.length && !got.faint.length && got.lowest < 21, `each text of the facts can be seen, and stands out from its ground by 4.5 to 1 or more (hidden: ${got.unseen.slice(0, 3).join(', ') || 'none'}; ${got.faint.slice(0, 3).join(', ') || `the lowest ${got.lowest.toFixed(2)}`})`);
  ok(got.over <= 0 && !got.past.length && !got.rows.length, `nothing scrolls sideways or runs off the page (over by ${got.over}; ${got.past.slice(0, 3)}${got.rows})`);
  const strangers = seen.addresses.filter((a) => !a.startsWith(BASE) && !/^(data|blob):/.test(a));
  ok(seen.addresses.length > 10 && !strangers.length, `the browser asks only this site (${seen.addresses.length} addresses; ${strangers.slice(0, 3)})`);

  await page.keyboard.press('Tab'); // from here on a focus is one of the keyboard
  const rings = await page.evaluate(() => {
    const all = [...document.querySelectorAll('.u-page :is(a[href], button, summary)')].filter((el) => el.checkVisibility()); // a lane shows the text of one mark, and a small screen no next meeting
    return { n: all.length, cut: all.filter((el) => {
      el.focus();
      const s = getComputedStyle(el), wide = parseFloat(s.outlineOffset) + parseFloat(s.outlineWidth), rects = [...el.getClientRects()];
      if (document.activeElement !== el || s.outlineStyle !== 'solid' || s.outlineWidth !== '2px') return true;
      for (let box = el.parentElement, across = true; !box.matches('main'); box = box.parentElement) {
        const b = getComputedStyle(box), r = box.getBoundingClientRect();
        if (b.overflowX === 'visible' && b.contentVisibility !== 'auto') continue;
        if (b.overflowX === 'auto' && box.scrollWidth > box.clientWidth) across = false; // in a row that scrolls sideways a link can stand at its edge
        if (rects.some((x) => x.top - wide < r.top - 0.5 || x.bottom + wide > r.bottom + 0.5 || (across && (x.left - wide < r.left - 0.5 || x.right + wide > r.right + 0.5)))) return true;
      }
      return false;
    }).map((el) => el.textContent.trim().slice(0, 24)) };
  });
  ok(rings.n > 500 && !rings.cut.length, `the ring around what the Tab key reaches is nowhere cut off (${rings.n} links and buttons; ${rings.cut.slice(0, 4).join(', ')})`);
}));
for (const width of [390, 1440]) part(`§16 · what the keyboard reaches, at ${width} px`, (ok) => visit({ width, date: AT }, async (page) => {
  await laidOut(page);
  const got = await page.evaluate(() => {
    const page = document.querySelector('.upd'), phone = innerWidth <= 768, scroller = phone ? document.scrollingElement : document.querySelector('main'), under = [];
    const [head, foot] = phone ? [0, innerHeight] : [scroller.getBoundingClientRect().top, scroller.getBoundingClientRect().bottom], bar = phone ? document.querySelector('.n-bar').getBoundingClientRect().top : foot;
    for (const fold of page.querySelectorAll('details')) fold.open = true;
    const all = [...page.querySelectorAll('a[href], button, summary, input, [tabindex]')].filter((el) => el.checkVisibility() && !el.closest('.u-strip') && el.offsetHeight < 300), box = (el) => el.getBoundingClientRect();
    // Each is put at the very edge of the window, where the strip or the site's bar covers it, and has to come out when the focus gets there.
    for (const el of all) for (const edge of ['top', 'bottom']) {
      document.activeElement.blur();
      scroller.scrollTop += box(el)[edge] - (edge === 'top' ? head : foot);
      el.focus({ focusVisible: true });
      const { top, bottom } = box(el), strip = box(page.querySelector('.u-strip')).bottom;
      if (top < strip - 1 || bottom > bar + 1) under.push(`${el.tagName} "${(el.getAttribute('aria-label') ?? el.textContent).slice(0, 30)}" at ${Math.round(top)} to ${Math.round(bottom)} of ${Math.round(strip)} to ${Math.round(bar)}`);
    }
    return { n: all.length, under };
  });
  ok(got.n > 300 && !got.under.length, `nothing that has the focus is under the strip or the site's bar (${got.n} looked at, ${got.under.length} are: ${got.under.slice(0, 3).join(' · ') || 'none'})`);
}));

part('§17 · what stands under the sections', async (ok) => {
  await visit({ time: AT }, async (page) => {
    await page.locator('#outlook .kicker').first().waitFor();
    const got = await page.evaluate(() => ({
      links: [...document.querySelectorAll('.u-pages a')].map((a) => `${a.textContent} ${a.getAttribute('href')}`),
      order: ['.u-page', '.u-pages', '.u-rail', '#outlook'].map((s) => document.querySelector(s).getBoundingClientRect().top),
      outlook: document.querySelector('#outlook').textContent, titles: document.querySelectorAll('#page-title').length,
      coming: [...document.querySelector('#outlook .u-when').parentElement.parentElement.parentElement.parentElement.children].map((entry) => entry.firstElementChild.children[1].textContent),
    }));
    const due = PAGES.filter((x) => /^\/future\/protocol\?p=|^\/operate\/superstress$/.test(x.p)).map((x) => `${x.l} ${x.p}`);
    ok(due.length === 6 && same(got.links, due), `links to the five protocol pages and the Superstress hub, by the names of the site's one list and in its order (${got.links.join(', ')})`);
    ok(/Privacy demand is structural/.test(got.outlook) && /The final accounting/.test(got.outlook) && got.titles === 1, 'and the Outlook, whole and without a title of its own');
    ok(got.order.every((y, i) => !i || y > got.order[i - 1]), 'in that order, below the sections');
    ok(same(got.coming, ['EU AMLR Full Enforcement', 'FCMP++', 'Fifth Bitcoin Halving', 'Seraphis', 'Jamtis']), `what the Outlook says is coming, in its order (${got.coming.join(', ')})`);
  });
  for (const [path, to] of [['/future#outlook', '/future#outlook'], ['/future/outlook', '/future#outlook'], ['/monero/future', '/future']]) await visit({ path, date: AT }, async (page) => {
    await until(page, (want) => location.pathname + location.hash === want && document.querySelector('.u-asof span') && document.querySelector('#outlook .kicker'), to);
    if (to.includes('#')) await until(page, () => { const y = document.querySelector('#outlook').getBoundingClientRect().top; return y >= 0 && y < 200; });
    const at = await page.evaluate(() => [location.pathname + location.hash, Math.round(document.querySelector('#outlook')?.getBoundingClientRect().top ?? -1)]);
    ok(at[0] === to && (!to.includes('#') || (at[1] >= 0 && at[1] < 200)), `${path} leads to ${at[0]}${to.includes('#') ? `, ${at[1]} px below the top` : ''}`);
  });
  if (oldPage('/learn/sim', '§17: the page of the stress test leads to the Superstress hub', R)) await visit({ path: '/learn/sim?p=stressnet', date: AT }, async (page) => {
    const hub = page.locator('main a', { hasText: 'See the Superstress hub' });
    await hub.waitFor({ timeout: 8000 }).catch(() => {});
    ok((await hub.count()) === 1 && (await hub.getAttribute('href')) === '/operate/superstress', 'the stress test\'s own page leads to the hub, and no longer to a card here');
  });
  const OLD = ['ProtocolCard', 'ProtocolBand', 'ProtoPopup', 'DevLabPulse', 'MoneroNewsCard', 'AUTOMATION_ROWS', 'roadmapStatus', 'useMrlIssues', 'useMoneroBlog', 'data-future-section', 'v6-future-card', 'v6-proto-grid', 'v6-rail', 'proto-title', 'open-cue',
    'Landing next', 'Live to try', 'Further out', 'Fork status · ETAs', 'how this tab stays current', 'open window'];
  const built = DIST.filter((f) => /\.(js|css|html)$/.test(f)).map((f) => ({ path: `dist/${f}`, text: read(join(APP, 'dist', f)) }));
  const left = [...SRC, ...built].flatMap((f) => OLD.filter((name) => f.text.includes(name)).map((name) => `${name} in ${f.path}`));
  ok(built.length > 60 && !left.length, `nothing is left of the old cards in ${SRC.length} files of app/src and ${built.length} of the build (${left.slice(0, 4).join(', ')})`);
  const tabs = new Set(read(join(APP, 'dist/monero/index.html')).match(/href="\/monero\/[a-z]+"/g)), future = built.filter((f) => f.path.endsWith('.html') && f.text.includes('href="/monero/future"')).map((f) => f.path);
  ok(tabs.size > 5, `the Monero page leads to ${tabs.size} others that have their address under its own`);
  ok(!future.length, `and nothing leads to the Future tab of old (${future})`);
});

/* ── the whole site ────────────────────────────────────────────────────────────────────────────────────────────────────── */

const FOUR = 'fcmp|carrot|seraphis|jamtis';
const NAMED = new RegExp(`${FOUR}|full-chain membership|\\b(?:hard|mainnet|next|the) fork\\b|\\bfork v?\\d|\\bv1[789]\\b|\\b(?:network|monero|next|the) upgrade\\b|\\bmainnet activation\\b|\\bactivates? on mainnet\\b`, 'i');
const TIME = /(?:\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(?:\d{1,2},?\s+)?|\bq\s*([1-4])\s*)?(?<!\d)(20[2-9]\d)(?!\d)(?:\s*[-–/]\s*(\d\d)(?!\d))?/gi;
const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?';
/** A month or a quarter that says its year. */
const DATED = new RegExp(`\\b(?:${MONTH}(?:\\s*[–-]\\s*${MONTH})?(?:\\s+\\d{1,2}(?:st|nd|rd|th)?,?)?|q\\s?[1-4])\\s+20\\d\\d`, 'gi');
/** A month, a quarter or a season by itself, and a year that is told from today. May only where a word or a day beside it says that it is the month. */
const LOOSE = new RegExp(`\\b(?!may)${MONTH}(?![\\w-])|\\b(?:in|by|for|of|to|on|until|since|from|before|after|mid|early|late|\\d{1,2})[\\s-]+may\\b|\\bmay\\s+\\d{1,2}\\b|\\bq\\s?[1-4]\\b|\\b(?:spring|summer|autumn|winter)\\b|\\b(?:this|next|coming|following|last|first|second|third|fourth)\\s+(?:year|month|quarter|half|fall)\\b`, 'gi');
/** What says of a time that it is still to come. */
const AHEAD = /tentative|expected|\btarget|\beta\b|scheduled|planned/i;
/**
 * The times in a text that say when FCMP++, Carrot, Seraphis or Jamtis will come. A time is one to come when it begins after `now`, or
 * when a word beside it makes it one, and also when it does not say its year. A text says it of one of the four when it names it,
 * when it names the fork or the upgrade that is to bring them, or when it stands in a place that is about it alone (`own`). What
 * has happened, a law and the halving are none of that.
 */
const toCome = (text, own = false, now = CHECKED) => !own && !NAMED.test(text) ? [] : [...text.matchAll(TIME)].filter(([, month, quarter, year, end]) => {
  const at = month ? 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(month.toLowerCase()) / 3 : quarter ? (quarter - 1) * 3 : 0;
  return Date.UTC(+year, at) > now || (end && Date.UTC(2000 + +end) > now) || (+year >= new Date(now).getUTCFullYear() && AHEAD.test(text));
}).concat([...text.replace(DATED, ' ').matchAll(LOOSE)].filter((m) => !/\b(?:may|mar(?:ch)?)\b/.test(m[0]))).map((m) => m[0].trim()); // these two in small letters are other words

/** The lines of a source file, each with whether it is about one of the four: in its simulator, and in a record of its own. */
const linesOf = ({ path, text }) => text.split(/^\s*\{\s*$/m).flatMap((record) => {
  const own = new RegExp(`protocols/(?:${FOUR})\\.tsx$`).test(path) || new RegExp(`^\\s*id: "(?:${FOUR})\\b`, 'm').test(record);
  return record.split('\n').map((line) => ({ path, line: line.trim(), own }));
});
/**
 * The texts of a source file, whole however their lines are broken: what an element says with all that is in it, and the strings
 * of its attributes, of a record or of a row, which say something together.
 */
const textsOf = ({ path, text }) => {
  const out = [], isText = (n) => ts.isStringLiteralLike(n) || ts.isJsxText(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n);
  const words = (n) => { if (ts.isJsxAttributes(n)) return ''; if (isText(n)) return n.text; const all = []; ts.forEachChild(n, (c) => void all.push(words(c))); return all.join(' '); };
  const plain = (n) => (n && !ts.isObjectLiteralExpression(n) && !ts.isArrayLiteralExpression(n) ? words(n) : '');
  const walk = (n, own) => {
    let said = '';
    if (ts.isObjectLiteralExpression(n)) {
      own ||= n.properties.some((p) => p.name?.text === 'id' && new RegExp(`^(?:${FOUR})\\b`).test(p.initializer?.text));
      said = n.properties.map((p) => plain(p.initializer)).join(' ');
    } else if (ts.isArrayLiteralExpression(n)) said = n.elements.map(plain).join(' ');
    else if (ts.isJsxAttributes(n)) said = n.properties.map((p) => plain(p.initializer)).join(' ');
    else if (ts.isTemplateExpression(n) || ts.isStringLiteralLike(n) || ts.isBinaryExpression(n) || ((ts.isJsxElement(n) || ts.isJsxFragment(n)) && n.children.some((c) => ts.isJsxText(c) && c.text.trim()))) said = words(n);
    if (said.trim()) out.push({ path, line: said.replace(/\s+/g, ' ').trim(), own });
    ts.forEachChild(n, (c) => void walk(c, own));
  };
  if (/\.tsx?$/.test(path)) walk(ts.createSourceFile(path, text, ts.ScriptTarget.Latest, false, path.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS), new RegExp(`protocols/(?:${FOUR})\\.tsx$`).test(path));
  return out;
};
const monthsIn = (sources, now) => [...new Set(sources.flatMap((file) => [...linesOf(file), ...textsOf(file)]).flatMap(({ path, line, own }) => toCome(line, own, now).map((time) => `${path}: ${time} in "${line.slice(0, 90)}"`)))];

/** The pages of the protocols are made of these texts of the day's facts, and may say there what somebody said, as the Updates page may. A bare month or quarter is none of them. */
const TOLD = [...JSON.stringify(['protocols', 'fork', 'phases', 'stages', 'decisions', 'changes'].map((key) => SNAPSHOT[key])).matchAll(/"(?:[^"\\]|\\.)*"/g)].map(([t]) => JSON.parse(t))
  .filter((t) => [TIME, LOOSE].some((time) => t.search(time) >= 0) && /[a-z]{4}/i.test([DATED, TIME, LOOSE].reduce((left, time) => left.replace(time, ' '), t)));
/**
 * What a page, or each of some documents, says with a time in it, but for the facts: the Updates page, and `told` on the pages of the protocols. A short label is told with what it
 * stands at. Where a figure is a year, a month in its note is told with that year when the words before it say that something was done in it.
 * All of a note that has another year, or speaks of what is to come, stays as it is. The day of an entry and the day of its source are
 * no saying on the pages of the protocols, if they are the day that their element or their address gives, and that is not after the day
 * of the facts. One after it is told without its year, so that it is found. Only what this site reads off the chain itself may be younger.
 */
const sayings = (page, documents, told = TOLD, until = CHECKED) => page.evaluate(([docs, dated, loose, month, ahead, told, at, until]) => {
  const facts = new RegExp(`(?<!\\w)(?:${told.sort((a, b) => b.length - a.length).map((t) => t.replace(/[^\w\s]/g, '\\$&')).join('|')})(?!\\w)`, 'gi');
  const dayIn = (t) => {
    const el = t.parentElement.closest('time[datetime], a[href^="http"]'), day = el && (/^\d{4}-\d\d-\d\d/.exec(el.getAttribute('datetime'))?.[0] ?? /\/(20\d\d)([01]\d)([0-3]\d)(?!\d)/.exec(el.getAttribute('href'))?.slice(1).join('-'));
    if (!day) return t.data;
    const said = new Date(day).toUTCString().slice(5, 11).replace(/^0/, ''), whole = new RegExp(`(?<!\\d)${said}(?: ${day.slice(0, 4)}\\b|\\b(?! \\d{4}))`);
    if (day <= until) return t.data.replace(whole, ' ');
    return el.closest('[data-fact]')?.querySelector('a[href^="/live/"]') ? t.data : t.data.replace(whole, said);
  };
  const own = (t) => (t.parentElement.closest(at) ? dayIn(t).replace(facts, ' ') : t.data);
  const timed = (text) => /20[2-9]\d/.test(text) || new RegExp(loose, 'i').test(text.replace(new RegExp(dated, 'gi'), ' '));
  const of = (doc) => {
    const texts = (el) => { const out = [], walk = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT); while (walk.nextNode()) if (!walk.currentNode.parentElement.closest('script, style, .u-page')) out.push(walk.currentNode); return out; };
    const say = (el) => texts(el).map(own).join(' ').replace(/\s+/g, ' ').trim();
    return [...[...doc.head.querySelectorAll('title, meta[content]')].map((el) => el.content ?? el.textContent), ...texts(doc.body).filter((t) => timed(own(t))).map((t) => {
      let el = t.parentElement;
      const label = say(el).length, year = el.closest('div')?.querySelector(':scope > .fig')?.textContent;
      while (label < 40 && say(el).length < label + 12 && el !== doc.body) el = el.parentElement;
      const text = say(el), done = /^20\d\d$/.test(year) && !text.replaceAll(year, '').match(/20\d\d/) && !new RegExp(`${ahead}|\\b(?:will|be|comes?|coming)\\b`, 'i').test(text);
      return done ? text.replace(new RegExp(`(?<=\\b(?:proposed|explained|published|released|finished|activated)\\s(?:on\\s[^\\s,;]+\\s)?in\\s)${month}(?![\\w-]|\\.?\\s+${year})`, 'gi'), `$& ${year}`) : text;
    })];
  };
  return docs ? docs.map((html) => of(new DOMParser().parseFromString(html, 'text/html'))) : of(document);
}, [documents, DATED.source, LOOSE.source, MONTH, AHEAD.source, told, ['protocols', 'cuprate', ...FOUR.split('|')].map((id) => `.p-${id}`).join(), new Date(until).toISOString().slice(0, 10)]);

part('§18 · no month for the fork, on any page', async (ok) => {
  /* The old text of each place, as it was on 25 Dec 2026. The first 17 are the ones that were ruled out by name. */
  const THEN = Date.UTC(2026, 11, 25), data = (id, line) => ['src/pages/future/data.ts', `  {\n    id: "${id}",\n    ${line}\n  },`];
  const OLD = [
    ['src/protocols/fcmp.tsx', 'kicker="MONERO PROTOCOL · 06 · FULL-CHAIN MEMBERSHIP PROOFS · MAR 2027"'],
    ['src/protocols/fcmp.tsx', '{ label: "Eligible ETA Mar 2027", tone: "acc" },'],
    ['src/protocols/fcmp.tsx', 'The working plan for the fork targets activation in March 2027, and says of itself that it guarantees nothing.'],
    ['src/protocols/carrot.tsx', '{ label: "Spec draft · 2027+", tone: "" },'],
    ['src/protocols/carrot.tsx', '<span className="k">Timeline</span><span className="v">2027+ · wallet-side</span>'],
    ['src/protocols/seraphis.tsx', 'kicker="MONERO PROTOCOL · FUTURE · SERAPHIS · FORK V18 TARGET 2027"'],
    ['src/protocols/seraphis.tsx', '{ label: "Fork v18 · 2027", tone: "" },'],
    ['src/protocols/seraphis.tsx', 'It targets hard fork v18 (2027) and ships after FCMP++ lands'],
    ['src/pages/monero/MarketsThesisTab.tsx', 'b: "FCMP++ (March 2027 per the working plan for the fork, non-binding) replaces 16-decoy rings'],
    ['src/pages/monero/AttacksTab.tsx', 'FCMP++ will close most remaining theoretical attack surface when it activates — targeted for March 2027 by the working plan for the fork.'],
    ['src/pages/monero/TechTab.tsx', '{ k: "FCMP++ (Mar 2027)",  q: "How big is the crowd?",   c: "var(--g-50)",'],
    ['src/pages/_education/Journey.tsx', 'Beta stressnet in May 2026; the working plan for the mainnet hard fork targets March 2027.'],
    data('fcmp', 'status: "BETA · stressnet live", eta: "Mar 2027 · fork v17", sim: "fcmp",'),
    data('fcmp', '"Carrot rides the same fork. jeffro256\'s working plan for the release … that plan targets March 2027, and says of itself that it is a non-binding draft",'),
    data('seraphis', 'status: "BETA · audit in progress", eta: "2027 · fork v18", sim: "seraphis",'),
    data('seraphis', 'metrics: [["Wallets", "simpler"], ["Fork", "v18 · 2027"], ["Pairs with", "Jamtis"]],'),
    data('carrot', 'status: "BETA · merging for the FCMP++ fork", eta: "Mar 2027 · with FCMP++", sim: "carrot",'),
    ['src/pages/_education/Journey.tsx', '<EduMilestone date="2025 – 2027" title="FCMP++ & Cuprate" tone="var(--p-50)">'],
    ['src/pages/monero/OutlookTab.tsx', '{ d: "Mid-2026 (tentative)", t: "FCMP++ Mainnet Deployment", c: "var(--tk-accent)",'],
    ['src/pages/monero/OutlookTab.tsx', '{ d: "2026 – 2028", t: "Seraphis & Jamtis", c: "var(--p-50)",'],
    ['src/data/timeline.ts', '{ d: "Mid-2026 (tentative)", t: "FCMP++ Mainnet Hard Fork", c: "monero",'],
    ['src/landing/names.ts', '  {\n    id: "fcmp-outlook",\n    meta: "Mid-2026 (tentative)",\n  },'],
  ].map(([path, text]) => ({ path, text }));
  const missed = OLD.filter((old) => !monthsIn([old], THEN).length).map((old) => `${old.path}: ${old.text}`);
  ok(!missed.length, `each of the ${OLD.length} old texts is found (${missed})`);
  /* A time need not say its year, and a text need not stand on one line. */
  const BROKEN = [
    ['src/protocols/fcmp.tsx', '<Proto kicker="MONERO PROTOCOL · 06 · FULL-CHAIN MEMBERSHIP PROOFS · PLANNED FOR MARCH" />'],
    ['src/pages/MinePage.tsx', '"FCMP++ activates in the third quarter"'], ['src/pages/MinePage.tsx', '"Carrot comes with it in spring"'], ['src/pages/MinePage.tsx', '`The hard fork comes\n  by the end of May`'],
    ['src/pages/SimulatePage.tsx', '<p>\n  <b>FCMP++</b> activates on mainnet{" "}\n  in <i>October\n  2027</i>.\n</p>'], ['src/pages/SimulatePage.tsx', '"Seraphis is expected " +\n  "next year"'],
    ['src/data/timeline.ts', '[{\n  d: "Q3 2027",\n  t: "FCMP++ Mainnet Hard Fork",\n}]'], ['src/pages/future/data.ts', '[{\n  id: "jamtis",\n  metrics: [\n    ["First wallet", "Summer"],\n  ],\n}]'],
    ['src/pages/_education/Journey.tsx', '<EduMilestone\n  date="Mid-March"\n  title="Carrot"\n/>'], ['src/pages/MinePage.tsx', '"The network upgrade activates in March 2027"'],
    ['src/pages/MinePage.tsx', '"Mainnet activation: March 2027"'], ['src/pages/MinePage.tsx', '"The upgrade is planned for March 2027"'],
  ].map(([path, text]) => ({ path, text: `const x = ${text};` }));
  const lost = BROKEN.filter((one) => !monthsIn([one], THEN).length).map((one) => one.text.replace(/\s+/g, ' '));
  ok(!lost.length, `and so is one that does not say its year, is broken over lines, or speaks of the upgrade without naming any of the four (${lost})`);
  const FINE = [
    ['src/pages/monero/OutlookTab.tsx', '{ d: "July 2027 (expected)", t: "EU AMLR Full Enforcement",'], ['src/pages/monero/OutlookTab.tsx', '{ d: "April 2028 (expected)", t: "Fifth Bitcoin Halving",'],
    ['src/data/timeline.ts', '{ d: "May 6, 2026", t: "FCMP++ Beta Stressnet Launches", b: "… exercised before the mainnet hard fork.",'], ['src/data/timeline.ts', '{ d: "2026", t: "Seraphis & Jamtis in Beta",'],
    ['src/data/timeline.ts', '{ d: "Mar–Apr 2024", t: "FCMP++ Proposal Published",'], ['src/pages/monero/thesisData.ts', '["Testnet fork", "to hard fork from the current testnet on October 3rd, 2025"],'],
    ['src/pages/A.tsx', 'const x = (\n  <div>\n    <p>FCMP++ may come when it is ready.</p>\n    <p>The halving comes in April 2028.</p>\n  </div>\n);'], ['src/pages/A.tsx', 'const x = [\n  { d: "April 2028", t: "Halving" },\n  { d: "", t: "FCMP++" },\n];'],
    data('fcmp', '["Trail of Bits · cryptography implementation review · Jul 2026", "…", "audit"],'), data('cuprate', 'status: "BETA · 0.1.0-preview released", eta: "0.1.0-preview · Aug 2026", etaLabel: "RELEASED",'),
  ].map(([path, text]) => ({ path, text }));
  // the file that take-stills.mjs writes beside a still has the numbers of a camera and no words, and 189.2057 is no year
  const written = SRC.filter((f) => !f.path.endsWith('/stills/index.ts')), wrong = monthsIn(FINE, THEN), found = monthsIn(written);
  ok(!wrong.length, `and a law, the halving and what has happened are not (${wrong})`);
  ok(!found.length, `none stands in the ${written.length} files of app/src (${found.slice(0, 3).join(' · ')})`);

  const html = DIST.filter((f) => f.endsWith('.html')), GONE = /without changing addresses|rides the same fork|merging for the FCMP\+\+ fork|ships with (?:seraphis · )?(?:fork )?v18|fork v18|working plan for the/i;
  const row = (date, title, text) => `<div><div><div>${date}</div><div>${title}</div></div><div>${text}</div></div>`;
  const figure = (value, note) => `<div><b class="fig">${value}</b><p><span>Split from FCMP++:</span> ${note}, says the page of the project.</p></div>`;
  await visit({ path: '/about/sources' }, async (page) => {
    const [facts, list, figures] = await sayings(page, ['<div class="u-page"><p>Activation of the fork in March 2027, says somebody.</p></div>',
      row('July 2027 (expected)', 'EU AMLR Full Enforcement', 'It bans privacy coins.') + row('Mid-2026 (tentative)', 'FCMP++ Mainnet Deployment', 'Every output.') + row('April 2028 (expected)', 'Fifth Bitcoin Halving', 'The reward drops.') + row('2026 – 2028', 'Seraphis & Jamtis', 'The most ambitious.') + row('By May', 'Carrot in every wallet', 'New addresses.'),
      figure('2024', 'proposed in March, explained on getmonero.org in April') + figure('2027', 'activated in March') + figure('2024', 'activates on mainnet in June') + figure('2024', 'to be released in October') + figure('2024', 'released in July of 2027') + figure('Jamtis', 'activated in April')]);
    const control = [facts, list, figures].map((of) => of.flatMap((text) => toCome(text, false, THEN)).join());
    ok(same(control, ['', '2026,2028,By May', '2027,March 2027,March 2027,June,June,October,October,2027,July,2027,July,April']), `on a page a date is read with what it stands at, a month below a year is one of that year where the note says what was done in it, and the facts of the Updates page may say what somebody said (${control.join(' | ')})`);
    const said = '<p>Tech meeting, 21 Dec ·</p>', on = (text) => `<div class="p-jamtis">${text}</div>`, TYPED = [said, ...['<p>Jamtis comes on 21 Dec.</p>', '<p>The hard fork activates in February.</p>', row('Q3', 'FCMP++ on mainnet', 'Every output.'), row('Q4 2027', 'FCMP++ Mainnet Deployment', 'Every output.'), row('Mid-March', 'Carrot in every wallet', 'New addresses.')].map(on)];
    const [fact, ...typed] = (await sayings(page, [on(said), ...TYPED], [...TOLD, 'Tech meeting, 21 Dec'])).map((of) => of.flatMap((text) => toCome(text, true, THEN)).join());
    ok(!fact && typed.every(Boolean), `on the pages of the protocols a text of the facts may say it, but no other one there, and not that one anywhere else (${fact} | ${typed.join(' | ')})`);
    const entry = (iso, day) => `<p>The new curves need a review of their own. <time datetime="${iso}">${day}</time></p>`, source = (of, day) => `<p>The new curves need a review of their own. <a href="https://libera.monerologs.net/monero-dev/${of}#c1">channel log, ${day} ↗</a></p>`;
    const DAYS = [entry('2026-12-21', '21 Dec'), entry('2026-12-25', '25 Dec 2026'), source('20261225', '25 Dec')].map(on);
    const NOT = [...[entry('2026-12-26', '26 Dec 2026'), entry('2026-12-26', '26 Dec'), source('20261226', '26 Dec'), source('20261221', '26 Dec'), source('20261221', 'Dec'), '<p>Start of the upgrade: <time datetime="2026-12-21">December</time></p>', '<p>Start of the upgrade: 21 Dec</p>', source('20261221', '21 Dec').replace('The new curves need a review of their own.', 'The upgrade starts in March.')].map(on), source('20261221', '21 Dec')];
    const all = (await sayings(page, [...DAYS, ...NOT], TOLD, THEN)).map((of) => of.flatMap((text) => toCome(text, true, THEN)).join());
    ok(same(all.map(Boolean), [...DAYS.map(() => false), ...NOT.map(() => true)]), `and so may the day of an entry and that of its source, up to the day of the facts: not one after it, not another than the address gives, no month beside the start of the upgrade, and none on another page (${all.join(' | ')})`);
    const told = await sayings(page, html.map((f) => read(join(APP, 'dist', f))));
    const months = told.flatMap((of, i) => of.flatMap((text) => toCome(text).map((time) => `${html[i]}: ${time} in "${text.slice(0, 90)}"`)));
    ok(html.length > 25 && told.flat().length > 100 && !months.length, `none stands in the ${html.length} static pages (${months.slice(0, 3).join(' · ')})`);
  });
  const script = [...FOUR.split('|').map((id) => `/learn/sim?p=${id}`), ...FOUR.split('|').map((id) => `/future/protocol?p=${id}`)], pages = {};
  // The months are asked of every page that stands there. That there is no date yet, and in which words, is asked of the old ones.
  const sims = oldPage('/learn/sim', '§18: its pages of the four say that there is no date yet', R), index = oldPage('/future/protocol', '§18: the row of FCMP++ says that no date is set', R);
  const old = script.filter((path) => (path.startsWith('/learn') ? sims : oldPage(path, '§18: it says that there is no date yet, and what the facts say of the addresses, of Carrot and of Jamtis', R)));
  // The static page of every simulator is Time tide, which has a title as well. So its stage has to be gone, and nothing may still be on its way.
  const come = 'main:not(:has([data-stage="sim"], .route-loading)) #page-title';
  await Promise.all(script.map((path) => visit({ path, date: AT }, async (page) => {
    await page.locator(!old.includes(path) ? (path.startsWith('/learn') ? come : `main .p-${path.split('=')[1]} section.b`) : path.startsWith('/learn') ? '.proto-head .kicker' : '[data-protocol-switcher]').first().waitFor({ timeout: 8000 });
    pages[path] = { text: await page.locator('main').textContent(), months: (await sayings(page)).flatMap((text) => toCome(text, true)) };
  })));
  const say = script.filter((path) => pages[path].months.length || (old.includes(path) && !/no date set|BETA/i.test(pages[path].text)));
  ok(!say.length, `nor on the ${script.length} pages about the four that need a script (${say.map((path) => `${path}: ${pages[path].months}`)})`);

  const WORDS = { fcmp: ["It needs new addresses: the curves it is moving to don't fit today's.", "Carrot was to ride the same fork. On the new curves its subaddresses don't work, and the developers lean to Jamtis in its place."],
    carrot: ['BETA · unlikely on the new curves', "Carrot was to ride the same fork. On the new curves its subaddresses don't work, and the developers lean to Jamtis in its place."] };
  const untold = Object.entries(WORDS).flatMap(([id, words]) => (old.includes(`/future/protocol?p=${id}`) ? words.filter((w) => !pages[`/future/protocol?p=${id}`].text.includes(w)) : []));
  const listed18 = !index || read(join(APP, 'dist/future/protocol/index.html')).replace(/<[^>]+>/g, '').includes('no date set · leaning for the next fork');
  ok(!untold.length && listed18, `their pages say what the facts say of the addresses, of Carrot and of Jamtis (${untold})`);
  const back = [...SRC, ...DIST.filter((f) => /\.(js|html)$/.test(f)).map((f) => ({ path: `dist/${f}`, text: read(join(APP, 'dist', f)) }))].filter((f) => GONE.test(f.text)).map((f) => `${f.path}: ${f.text.match(GONE)[0]}`);
  ok(!back.length, `and what they contradict is gone (${back.slice(0, 3).join(' · ')})`);
});

/* ── the work ──────────────────────────────────────────────────────────────────────────────────────────────────────────── */

/** What each lane reads out. */
const heard = (page) => page.evaluate(() => [...document.querySelectorAll('.u-lane')].map((lane) => [...lane.querySelectorAll('p')].filter((p) => p.checkVisibility()).map((p) => p.textContent).join(' + ')));
for (const [width, script] of [[390, false], [1440, true]]) part(`§19 · the lanes of the work, at ${width} px${script ? '' : ' without a script'}`, (ok) => visit({ width, script, ...(script && { date: AT }) }, async (page) => {
  await page.waitForLoadState('load');
  await laidOut(page);
  const words = SNAPSHOT.repos.map((r) => r.events.map((e) => `${dayOf(e.on)} ${e.text}`)), first = await heard(page), most = words.reduce((k, all, i) => (all.length > words[k].length ? i : k), 0);
  ok(first.every((said, i) => (words[i].length ? said === words[i].at(-1) : /^Nothing noted since \d+ \w+\.$/.test(said))), `each reads out the newest of what happened, until another is picked (${first.map((said) => said.slice(0, 16)).join(' | ')})`);
  const hidden = await page.evaluate(() => [...document.querySelectorAll('.u-lane input')].filter((mark) => {
    mark.scrollIntoView({ block: 'center' });
    const r = mark.getBoundingClientRect(), [x, y] = [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
    return [[0, 0], [-5, 0], [5, 0], [0, -5], [0, 5]].some(([dx, dy]) => document.elementFromPoint(x + dx, y + dy) !== mark);
  }).map((mark) => mark.getAttribute('aria-label')));
  ok(!hidden.length, `no mark hides another (${hidden.slice(0, 3).join(' · ') || 'none'})`);
  const lane = page.locator('.u-lane').nth(most), marks = lane.locator('input'), said = [], rings = [];
  await lane.evaluate((el) => [...el.closest('li').querySelectorAll('a')].filter((a) => a.compareDocumentPosition(el) & 4).at(-1).focus());
  await page.keyboard.press('Tab');
  const on = await page.evaluate(() => document.activeElement.getAttribute('aria-label'));
  ok(on?.replace(':', '') === words[most].at(-1) && (await lane.locator('input:checked').count()) === 1, `and that is where the Tab key leads (${on})`);
  for (let i = 0; i < words[most].length; i++) {
    await page.keyboard.press('ArrowRight'); // from the newest to the oldest
    said.push((await heard(page))[most]);
    rings.push(await marks.nth(i).evaluate((el) => { const s = getComputedStyle(el, '::after'); return `${s.outlineStyle} ${s.outlineWidth} ${s.boxShadow === 'none' ? 'plain' : 'ringed'}`; }));
  }
  ok(same(said, words[most]) && same([...new Set(rings)], ['solid 2px ringed']), `with the arrow keys each of the ${said.length} marks of ${SNAPSHOT.repos[most].name} is picked and read out, and it shows where the keyboard is (${[...new Set(rings)].join(' | ')})`);
  await press(marks.nth(2));
  ok((await heard(page))[most] === words[most][2] && (await lane.locator('input:checked').count()) === 1, `and with the pointer (${(await heard(page))[most]})`);
}));
part('§19 · a mark that was picked, when newer facts come', (ok) => {
  const { answer, call } = onCall(changed((f) => { f.checkedAt = NEWER.checkedAt; f.head.title[0] = `New ${f.head.title[0]}`; for (const r of f.repos) if (r.events.length) r.events.push({ on: '2026-12-25', text: 'One thing more', kind: 'merged' }); }));
  return visit({ date: AT, answer }, async (page) => {
    await laidOut(page);
    const [first, ...others] = SNAPSHOT.repos.filter((r) => r.events.length), lane = page.locator('.u-lane').nth(SNAPSHOT.repos.indexOf(first));
    await press(lane.locator('input').nth(1));
    call();
    await newer(page);
    const got = (await heard(page)).filter((said) => !said.startsWith('Nothing'));
    ok(got[0] === `${dayOf(first.events[1].on)} ${first.events[1].text}` && got.length === others.length + 1 && got.slice(1).every((said) => said === '25 Dec One thing more'), `it stays, and where none was, the newest is read out (${got.slice(0, 2).join(' | ')})`);
  });
});

part('§19 · what the looks of the curves and the work say', (ok) => visit({ time: AT }, async (page) => {
  await laidOut(page);
  const got = await page.evaluate(() => {
    const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const tint = (css) => { pixel.clearRect(0, 0, 1, 1); pixel.fillStyle = css; pixel.fillRect(0, 0, 1, 1); const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data; return !a ? 'none' : g > r ? 'green' : r - b > 90 ? 'orange' : 'cream'; };
    /** The colour of a bar, and whether it is full, striped at 45 degrees or only an outline. */
    const bar = (el) => { const s = getComputedStyle(el), of = (css) => tint(css.match(/(?:oklch|rgba?)\([^)]*\)/)[0]); return s.backgroundImage.startsWith('repeating-linear-gradient(135deg') ? `striped ${of(s.backgroundImage)}` : tint(s.backgroundColor) === 'none' ? `outlined ${of(s.boxShadow)}` : tint(s.backgroundColor); };
    const light = (css) => { pixel.fillStyle = css; pixel.fillRect(0, 0, 1, 1); return Math.max(...pixel.getImageData(0, 0, 1, 1).data.slice(0, 3)); };
    const all = (sel, of) => [...document.querySelectorAll(sel)].map(of), columns = (el) => getComputedStyle(el).gridTemplateColumns.split(' ').map(parseFloat), state = document.querySelector('.u-ready .u-state');
    return {
      strengths: all('.u-strengths ul', (ul) => [...ul.querySelectorAll('i')].map(bar)), funds: all('.u-funds li', (li) => [bar(li.querySelector('i i')), li.querySelector('i').offsetHeight, li.textContent.includes('· complete')]),
      ready: [columns(document.querySelector('.u-ready li')).slice(0, 2), state.offsetHeight, getComputedStyle(state).fontSize], fund: columns(document.querySelector('.u-funds li')),
      costs: all('.u-costs li', (li) => [...li.querySelectorAll('i')].map((i) => light(getComputedStyle(i).backgroundColor))), pulls: [...new Set(all('.u-pulls .u-state', (el) => `${el.textContent} ${bar(el)}`))].sort(),
      feeds: [...new Set(all('.u-feeds li', (li) => tint(getComputedStyle(li, '::before').backgroundColor)))],
    };
  });
  const LOOKS = { known: () => 'cream', rumoured: (bits) => (bits >= 128 ? 'outlined green' : 'orange'), published: (bits) => `striped ${bits >= 128 ? 'green' : 'orange'}` }, due = ['today', 'next'].map((when) => SNAPSHOT.strength.map((s) => LOOKS[s.id](s[when])));
  ok(same(got.strengths, due), `the known attacks are cream, the rumoured one is orange and where it reaches the line green, the published one striped (${got.strengths.map((of) => of.join(', ')).join(' | ')})`);
  const full = SNAPSHOT.funding.map((x) => x.raised >= x.goal);
  ok(full.includes(true) && full.includes(false) && same(got.funds, full.map((is) => [is ? 'green' : 'cream', 8, is])), `what is paid for is green and says so, and the bars are 8 px high (${got.funds.map(([tint, high, says]) => `${tint} ${high}${says ? ' complete' : ''}`).join(', ')})`);
  ok(same(got.ready, [[220, 150], 22, '12px']) && got.fund[0] === 140 && got.fund[2] === 150, `the columns are as wide as they were drawn, and a state is 22 px high in 12 px (${got.ready.flat().join(', ')} | ${got.fund.map(Math.round).join(', ')})`);
  ok(got.costs.length === SNAPSHOT.compare.length && got.costs.every(([today, next]) => today < 180 && next > 220), `the bars of the costs are what the sentence over them says, grey for today and cream for what is proposed (${[...new Set(got.costs.map((two) => two.join(' and ')))].join(', ')})`);
  ok(same(got.pulls, ['closed outlined cream', 'draft outlined cream', 'merged green', 'open outlined orange'].filter((s) => SNAPSHOT.prs.some((p) => s.startsWith(p.state)))), `a pull request that is merged is green and an open one orange, the others neither (${got.pulls.join(', ')})`);
  ok(same(got.feeds, ['cream']), `and the dot of a feed says nothing of how it is, for nobody knows that (${got.feeds})`);
}));

/* ── the live wire ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

/** What can be read in the list of the wire, and how far it is scrolled. */
const listed = (page) => page.evaluate(() => [...document.querySelectorAll('.u-list :is(li, .u-none)')].filter((el) => el.checkVisibility({ visibilityProperty: true })).map((el) => `${el.dataset.kind}: ${el.textContent}`));
const tab = (page, name) => page.locator('.u-kinds label', { hasText: name });
for (const [width, script] of [[390, false], [1440, true]]) part(`§20 · the tabs of the wire, at ${width} px${script ? ', with news' : ' without a script'}`, (ok) => visit({ width, script, ...(script && { date: AT, answer: json(hourly(AT, {}, {}, NEWS)) }) }, async (page) => {
  if (script) await until(page, () => /News 3/.test(document.querySelector('.u-kinds').textContent));
  const all = wired(SNAPSHOT, script ? NEWS : {}), late = all.filter(recent), got = [], plays = [];
  for (const [kind, name] of [...Object.entries(TABS).map(([id, [title]]) => [id, title]), ['all', 'All']]) {
    if (script) await page.locator('.u-list').evaluate((el) => { el.scrollTop = 1e6; });
    await press(tab(page, name));
    const of = all.filter((e) => kind === 'all' || e.kind === kind), is = await listed(page), n = await tab(page, name).locator('i').textContent();
    const none = !of.length && (script ? ['0', `${kind}: Nothing of this kind yet.`] : ['—', `${kind}: Not read yet.`]);
    const top = await page.locator('.u-list').evaluate((el) => el.scrollTop);
    got.push([name, n, none ? n === none[0] && same(is, [none[1]]) : +n === of.length && is.length === of.length && is.every((text) => kind === 'all' || text.startsWith(`${kind}: `)) && is[0].includes(of[0].text) && (!script || top === 0)]);
    plays.push([name, await page.locator('.u-replay').isVisible(), late.some((e) => kind === 'all' || e.kind === kind)]);
  }
  ok(got.every(([, , fine]) => fine), `under each stand as many as it says, the newest at the top, and one with nothing in it says so (${got.map(([name, n, fine]) => `${name} ${n}${fine ? '' : ' not so'}`).join(', ')})`);
  ok((await page.locator('.u-feeds h3').textContent()).endsWith('Times are UTC'), 'the wire says once in which zone its times are');
  if (script) ok(plays.every(([, is, due]) => is === due) && plays.some(([, , due]) => !due), `a replay is offered where one of the last ten days has something of the kind (${plays.map(([name, is]) => `${name} ${is ? 'yes' : 'no'}`).join(', ')})`);
  else ok(!(await page.locator('.u-replay').count()), 'and nothing offers to play what only a script can');
}));

for (const width of [390, 768, 1180, 1440, 1760]) part(`§20 · where the wire stands, at ${width} px`, (ok) => visit({ width, date: AT }, async (page) => {
  await page.waitForLoadState('load');
  await laidOut(page);
  const beside = width >= 1180, got = await page.evaluate(async () => {
    const box = (id) => document.getElementById(id).getBoundingClientRect(), frame = () => new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go)));
    const [story, wire, next] = [document.querySelector('.u-story').getBoundingClientRect(), box('wire'), document.querySelector('.u-board').getBoundingClientRect()], from = box('story').top, at = {}, over = [];
    for (const id of ['story', 'decisions', 'changes', 'curves', 'work', 'sources']) for (const block of ['start', 'end']) {
      document.getElementById(id).scrollIntoView({ block });
      await frame();
      const w = box('wire'), strip = document.querySelector('.u-strip').getBoundingClientRect().bottom, free = [[4, 20], [-4, 20], [4, -20], [-4, -20]].every(([x, y]) => document.elementFromPoint((x > 0 ? w.left : w.right) + x, (y > 0 ? w.top : w.bottom) + y)?.closest('#wire'));
      at[`${id} ${block}`] = w.top >= strip && w.bottom <= innerHeight && free;
      for (const s of document.querySelectorAll('.u-page section:not(#wire)')) { const r = s.getBoundingClientRect(); if (r.left < w.right - 1 && r.right > w.left + 1 && r.top < w.bottom - 1 && r.bottom > w.top + 1) over.push(`${s.id} at ${id}`); }
    }
    return { story, wire, next, from, at, over };
  });
  const { story, wire: w, next, from, at, over } = got, away = Object.keys(at).filter((k) => !at[k]);
  if (beside) ok(w.left >= story.right + 20 && w.width === 372 && Math.abs(w.top - from - 34) < 1 && same(away, ['story start', 'sources start', 'sources end'].filter((k) => away.includes(k))), `beside the sections, from the story on, and in view while each of them passes, from its head to its foot (${Math.round(w.left - story.right)} px beside them; not in view at ${away.join(', ') || 'none'})`);
  else ok(w.top >= story.bottom && w.bottom <= next.top && Math.abs(w.left - story.left) < 1 && Math.abs(w.right - story.right) < 1, `between the story and the decisions, and as wide as they are (${Math.round(w.width)} of ${Math.round(story.width)})`);
  ok(!over.length, `it lies over no section (${over.slice(0, 3).join(', ') || 'none'})`);
  const where = () => page.evaluate(() => document.activeElement.closest('section')?.id), keys = [], LINKS = 'a[href], button, summary, input';
  await page.locator(`#story :is(${LINKS})`).last().focus();
  await page.keyboard.press('Tab');
  keys.push(await where());
  await page.locator('.u-skip').focus();
  await page.keyboard.press('Enter');
  await until(page, () => location.hash === '#decisions');
  await page.keyboard.press('Tab');
  keys.push(await where());
  await page.locator(`#decisions :is(${LINKS})`).first().focus();
  await page.keyboard.press('Shift+Tab');
  keys.push(await where());
  ok(same(keys, ['wire', 'decisions', 'wire']), `the Tab key goes from the story to the wire and on to the decisions, and one link skips it (${keys.join(', ')})`);
  if (!beside) {
    await page.locator('#wire').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await until(page, () => !document.querySelector('.u-strip [aria-current]'));
    ok(!(await page.locator('.u-strip [aria-current]').count()), 'while it is read the strip marks no section');
  }
}));

part('§20 · the wire beside the sections without a script', (ok) => visit({ script: false, path: '/future#work' }, async (page) => {
  const box = await page.evaluateHandle(() => { const [w, m] = [document.querySelector('#wire'), document.querySelector('main')].map((el) => el.getBoundingClientRect()); return { foot: m.bottom - w.bottom, under: w.top - document.querySelector('.n-row').getBoundingClientRect().bottom }; }), { foot, under } = await box.jsonValue();
  ok(under >= 0 && under < 100 && foot >= 0, `it stands under the site's header (${Math.round(under)} px), and ends above the foot of the window (${Math.round(foot)} px)`);
}));
part('§20 · a replay, and newer facts during it', (ok) => { const { answer, call } = onCall(LATER); return visit({ time: AT, answer }, async (page, seen) => {
  const button = page.locator('.u-replay'), was = await listed(page), counts = [], first = [];
  await button.click();
  for (let i = 0; i < 150 && (await button.textContent()) === 'Stop replay'; i++) {
    const is = await listed(page);
    counts.push(is.length);
    first.push(await page.evaluate(() => { const l = document.querySelector('.u-list'), now = l.querySelector('[data-now]'); return !now || Math.abs(now.getBoundingClientRect().top - l.getBoundingClientRect().top - now.closest('.u-day').querySelector('h3').offsetHeight) <= 1; }));
    if (i === 3) { call(); await newer(page); }
    await page.clock.fastForward(420);
    await until(page, (n) => document.querySelector('.u-replay').textContent !== 'Stop replay' || [...document.querySelectorAll('.u-list li')].filter((li) => li.checkVisibility({ visibilityProperty: true })).length !== n, is.length);
  }
  const older = was.length - wired(SNAPSHOT).filter(recent).length;
  ok(counts[0] === older && counts.every((n, i) => n === older + i) && counts.at(-1) === was.length && first.every(Boolean), `it begins with what is older than ten days, and one entry after the other comes in, at the top of the list (${counts[0]} … ${counts.at(-1)})`);
  ok(same(await listed(page), was) && (await button.textContent()) === 'Replay 10 days' && (await page.locator('.u-wire [role="status"]').textContent()) === 'Replay finished.', `it ends by itself with the same list as before (${was.length} entries)`);
  const more = page.locator('.u-wire button.u-mono'), says = await more.textContent();
  await more.click();
  ok(says === 'Show 1 new' && same((await said(page)).wire, wire(LATER)) && !seen.errors.length, `what came during it is offered then, and shown when it is asked for (${says}; ${seen.errors})`);
}); });
part('§20 · a replay that is stopped, and none for a reader who asks for less motion', async (ok) => {
  await visit({ width: 390, time: AT }, async (page) => {
    await tab(page, 'Outside').click();
    const button = page.locator('.u-replay'), was = await listed(page);
    await button.click();
    const during = [(await listed(page)).length];
    await page.clock.fastForward(420);
    await until(page, (n) => [...document.querySelectorAll('.u-list li')].filter((li) => li.checkVisibility({ visibilityProperty: true })).length !== n, during[0]);
    during.push((await listed(page)).length);
    await button.click();
    ok(during[0] < was.length && during[1] === during[0] + 1 && same(await listed(page), was) && (await button.textContent()) === 'Replay 10 days' && !(await page.locator('.u-list').evaluate((el) => el.scrollTop)), `its button stops it, and the list is whole again (${during.join(', ')}, ${was.length} from outside)`);
    await button.click();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await until(page, () => !document.querySelector('.u-replay'));
    ok(same(await listed(page), was), 'so does a reader who asks for less motion while it plays');
  });
  await visit({ date: AT, before: (page) => page.emulateMedia({ reducedMotion: 'reduce' }) }, async (page) => {
    await until(page, () => document.querySelector('.u-next')?.textContent.includes(' in ')); // the page's clock, which the button waits for too
    ok(!(await page.locator('.u-replay').count()) && (await listed(page)).length === wired(SNAPSHOT).length, 'and who has asked for it before finds the whole list and no button');
  });
});
part('§20 · an entry that is put right or taken back while the wire is read', (ok) => {
  const FEWER = changed((f) => { f.checkedAt = NEWER.checkedAt; f.head.title[0] = `New ${f.head.title[0]}`; f.messages.at(-1).text += ' And that is all.'; f.messages.shift(); }), { answer, call } = onCall(FEWER);
  return visit({ date: AT, answer }, async (page) => {
    await readWire(page);
    const was = await listed(page), more = page.locator('.u-wire button.u-mono');
    call();
    await newer(page);
    await more.waitFor();
    const is = await listed(page), says = await more.textContent();
    await more.click();
    ok(same(is, was) && says === 'Show update' && same((await said(page)).wire, wire(FEWER)), `nothing moves, the wire says that there is an update and calls none of it new, and shows it when it is asked for (${says}; ${was.length}, then ${(await listed(page)).length})`);
  });
});
for (const width of [390, 1440]) part(`§20 · an entry that comes while the wire is read, at ${width} px`, (ok) => { const { answer, call } = onCall(LATER); return visit({ width, date: AT, answer }, async (page) => {
  await page.locator('.u-wire').evaluate((el) => { el.scrollIntoView({ block: 'center' }); el.querySelector('.u-list').scrollTop = 300; });
  const at = () => page.evaluate(() => { const list = document.querySelector('.u-list'), top = list.getBoundingClientRect().top, li = [...list.querySelectorAll('li')].find((x) => x.getBoundingClientRect().top >= top); return [li.textContent, Math.round(li.getBoundingClientRect().top)]; });
  const was = await at();
  call();
  await newer(page);
  await until(page, () => document.querySelector('.u-wire button.u-mono'));
  const is = await at(), more = page.locator('.u-wire button.u-mono'), says = await more.textContent();
  ok(same(was, is) && says === 'Show 1 new', `what is read stays in its place, and the wire says that there is more (${says})`);
  await more.click();
  const [first] = await listed(page), then = await page.evaluate(() => [document.querySelector('.u-list').scrollTop, document.activeElement.className]);
  ok(first.includes('A later message.') && same(then, [0, 'u-list']), `it stands at the top once it is asked for, and the keyboard is in the list (${first.slice(0, 40)}; ${then})`);
}); });

part('§21 · what happens next, by the clock of who reads', async (ok) => {
  const got = [], kinds = [];
  // The clock of a page can go on by some days only, so what is further on is seen on others.
  for (const [from, steps] of [[AT, [[AT, '28 Dec, 29 Dec, 30 Dec'], [Date.UTC(2026, 11, 28, 23, 59), '28 Dec, 29 Dec, 30 Dec'], [Date.UTC(2026, 11, 29), '29 Dec, 30 Dec, 31 Dec']]], [Date.UTC(2027, 0, 14), [[Date.UTC(2027, 0, 14), '15 Jan, 15 Jan, January']]], [Date.UTC(2027, 10, 15, 23), [[Date.UTC(2027, 10, 15, 23), 'Q4 2027'], [Date.UTC(2027, 10, 16), '']]]]) await visit({ time: from }, async (page) => {
    for (const [at, want] of steps) {
      await page.clock.fastForward(at + 21_000 - (await page.evaluate(() => Date.now()))); // it looks at the clock every 20 s
      await until(page, (w) => [...document.querySelectorAll('.u-ahead b')].map((b) => b.textContent).join(', ') === w, want);
      const is = (await said(page)).ahead;
      got.push([is.map((t) => t.label).join(', '), want]);
      kinds.push([[...new Set(is.map((t) => t.kind))], same(is, ahead(SNAPSHOT, at))]);
    }
    if (from === AT) {
      await page.evaluate(() => document.querySelector('#ahead').scrollIntoView());
      const reads = () => { const e = document.querySelector('#ahead').getBoundingClientRect().top - document.querySelector('.u-strip').getBoundingClientRect().bottom; return e >= 0 && e < 30 && !document.querySelector('.u-strip [aria-current]'); };
      await until(page, reads);
      ok(await page.evaluate(reads), 'while this is read, the strip, which does not name it, marks no other section');
    } else if (!steps.at(-1)[1]) {
      const says = (await page.locator('#ahead > p').allTextContents()).at(-1);
      ok(says === 'No date on the list is still ahead.', `when nothing is left it says so (${says})`);
    }
  });
  ok(got.every(([is, want]) => is === want), `the next three, each until its day is over, and in the end the last one (${got.map(([is]) => is || '–').join(' | ')})`);
  ok(kinds.every(([, fine]) => fine) && new Set(kinds.flatMap(([all]) => all)).size === 3, `each as what it is, with its source (${[...new Set(kinds.flatMap(([all]) => all))].join(', ')})`);
});

for (const { title, lines, done } of parts) {
  await done;
  R.group(title);
  for (const [cond, label] of lines) R.ok(cond, label);
}
await browser.close();
process.exit(R.finish());
