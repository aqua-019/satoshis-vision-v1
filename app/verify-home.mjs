#!/usr/bin/env node
/**
 * verify-home.mjs — what can be known of Home without opening it: that no name and no address of a page is typed in its files, how
 * its live tail takes a reading, what its door to the Updates page counts, that its river has a light for every event of the Timeline page and
 * no other, and that the boot and the Home before it are gone.
 *
 * What a reader sees of it is the subject of verify-landing.mjs, the boot's that of verify-coldboot.mjs and verify-boot-picture.mjs.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { R as PATH, ROUTES } from './scripts/routes.mjs';
import { doorOf, newerDoor, stopsOf } from './src/landing/door-facts.ts';
import { NAMES } from './src/landing/river.ts';
import { EMPTY, FIRST, MOST, step } from './src/landing/tail.ts';
import { IA } from './src/nav/ia.ts';
import { SIMULATORS } from './src/nav/simulators.ts';
import { EVENTS, KINDS } from './src/v7/timeline/facts.ts';
import { doorFacts } from './scripts/door-facts.ts';
import { makeReporter } from './verify-reporter.mjs';

// the Timeline page's own modules, as Node reads them
registerHooks({ resolve: (s, c, next) => next(/^\..*\/[\w-]+$/.test(s) ? `${s}.ts` : s, c) });
const { riverOf } = await import('./src/v7/timeline/river.ts');
const { jamtisOf } = await import('./src/v7/timeline/shared/jamtis.ts');

const R = makeReporter('verify-home');
const APP = dirname(fileURLToPath(import.meta.url));
const read = (file) => readFileSync(join(APP, file), 'utf8');
const filesIn = (dir, kind) => readdirSync(join(APP, dir), { recursive: true }).map((f) => `${dir}/${f}`.replaceAll('\\', '/')).filter((f) => kind.test(f)).sort();
const is = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ══ 1 · names and addresses ═══════════════════════════════════════════════ */
R.group('── 1 · every name and address of a page comes from the navigation');
/** The words of the header, the pages, and the simulators, each by both of its names. */
const pages = IA.flatMap((s) => [{ l: s.label, p: s.path }, ...s.cols.flatMap((c) => c.items)])
  .concat(SIMULATORS.flatMap((s) => [s.name, s.what].map((l) => ({ l, p: `${PATH.LEARN_SIM}?p=${s.id}` }))));
const names = [...new Set(pages.map((p) => p.l))];
const addresses = [...new Set([...ROUTES, ...pages.map((p) => p.p)].map((p) => p.replace(/[?#].*$/, '')))].filter((p) => p !== '/');
/** Some of the network's own things have a page that is called like them. Here the thing is meant, not the page. */
const THINGS = {
  'RingCT': 'the upgrade of January 2017',
  'FCMP++': 'the upgrade that comes next',
  'Jamtis': 'a part of that upgrade',
  'Carrot': 'a part of that upgrade',
  'Dandelion++': 'how a node passes a payment on',
  'Bitcoin': 'the network that the story begins with',
  'Network': 'the nodes, in the heading above the orb',
  'Hashrate': 'a figure of the chain',
  'Fees': 'what the payments offer now',
};
const whole = (name) => new RegExp(`(^|[^\\p{L}\\p{N}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}\\p{N}+])`, 'u');

/** Every text in a file, but what it imports from: strings, the parts of a template, and the words between two tags. */
function textsOf(file, source) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out = [];
  const walk = (n) => {
    if (ts.isImportDeclaration(n)) return;
    if (ts.isStringLiteralLike(n) || ts.isJsxText(n) || ts.isTemplateHead(n) || ts.isTemplateMiddleOrTemplateTail(n)) {
      const text = n.text.replace(/\s+/g, ' ').trim();
      if (text) out.push({ text, at: `${file}:${tree.getLineAndCharacterOfPosition(n.getStart()).line + 1}` });
    }
    ts.forEachChild(n, walk);
  };
  walk(tree);
  return out;
}
/** A name is written with a capital, so an id like "mempool" is none. "Live tail" is a heading and names no page. */
const typedIn = (texts) => texts.flatMap(({ text, at }) => [
  ...names.filter((name) => whole(name).test(text.replace('Live tail', ''))).map((name) => ({ name, at, text })),
  ...addresses.filter((a) => text === a || new RegExp(`^${a}[/?#]`).test(text)).map((name) => ({ name, at, text })),
]);

const landing = filesIn('src/landing', /\.tsx?$/);
const texts = landing.flatMap((file) => textsOf(file, read(file)));
const typed = typedIn(texts);
R.ok(landing.length > 15 && names.length > 40 && addresses.length > 15 && texts.length > 400,
  `there is something to look at: ${texts.length} texts in ${landing.length} files, for ${names.length} names and ${addresses.length} addresses`);
const wrong = typed.filter((t) => !(t.name in THINGS));
R.ok(wrong.length === 0, 'none of them is typed in the files of Home', wrong.map((t) => `${t.at} “${t.name}” in “${t.text.slice(0, 60)}”`).join(' · '));
const idle = Object.keys(THINGS).filter((name) => !typed.some((t) => t.name === name));
R.ok(idle.length === 0, `but ${Object.keys(THINGS).length} things of the network that a page is called like, each of them needed`, `no longer there: ${idle.join(', ')}`);
const planted = typedIn(textsOf('x.tsx', 'export const X = () => <a href="/learn/timeline" title={`The ${n} Timeline`}>Take part</a>;')).map((t) => t.name);
R.ok(is(planted.sort(), ['/learn', '/learn/timeline', 'Take part', 'Timeline']), 'CONTROL: a name between two tags, one in a template and an address are each found', planted.join(', '));

/* ══ 2 · the live tail ═════════════════════════════════════════════════════ */
R.group('── 2 · the live tail takes one reading after the other');
const NOW = 1_800_000_000;
const block = (height, over = {}) => ({ hash: `block ${height}`, height, txs: 40, sizeKB: 95.5, timestamp: NOW - (1000 - height) * 120, reward: 0.6, ...over });
const tx = (id, over = {}) => ({ id, size: 1540, perB: 80_000, fee: 0.0001, seen: null, ...over });
const chain = (tip, n = 40) => Array.from({ length: n }, (_, i) => block(tip - i));
const reading = (over = {}) => ({ blocks: chain(1000), payments: [tx('a'), tx('b')], whole: true, at: NOW, ...over });
const say = (tail) => tail.rows.map((r) => r.key).join(', ');

const first = step(EMPTY, reading());
R.ok(first.rows.length === FIRST && first.rows.every((r) => r.kind === 'block' && !r.fresh) && first.rows.at(-1).key === 'block 1000' && first.rows[0].key === `block ${1001 - FIRST}`,
  `the first one leaves the last ${FIRST} blocks, the newest at the foot, and no payment, for nobody saw those come`, say(first));
R.ok(step(first, reading({ at: NOW + 3 })) === first, 'the same reading once more changes nothing at all');

const paid = step(first, reading({ payments: [tx('c', { seen: NOW + 1 }), tx('a'), tx('b')], at: NOW + 3 }));
const row = paid.rows.at(-1);
R.ok(paid.rows.length === FIRST + 1 && row.kind === 'payment' && row.key === 'c' && row.fresh && row.at === NOW + 1, 'a payment that is new stands at the foot, with the time at which the server first saw it', JSON.stringify(row));
R.ok(step(first, reading({ payments: [tx('c'), tx('a')], at: NOW + 3 })).rows.at(-1).at === NOW + 3, 'or with the time of the reading, where the server does not say');
const gone = step(paid, reading({ payments: [tx('d', { seen: NOW + 5 }), tx('a'), tx('b')], at: NOW + 6 }));
const back = step(gone, reading({ payments: [tx('d', { seen: NOW + 5 }), tx('c', { seen: NOW + 1 }), tx('a'), tx('b')], at: NOW + 9 }));
R.ok(is(back.rows.slice(FIRST).map((r) => r.key), ['c', 'd']), 'one that leaves the pool as another comes, and then comes back, stands there once', say(back));

const mined = step(paid, reading({ blocks: chain(1001), payments: [tx('a'), tx('b')], at: NOW + 6 }));
const tip = mined.rows.at(-1);
R.ok(mined.rows.length === FIRST + 2 && tip.kind === 'block' && tip.height === 1001 && tip.fresh && tip.at === NOW + 120, 'a block that is new stands below it, with the time by its own clock', JSON.stringify(tip));
const other = step(mined, reading({ blocks: [block(1001, { hash: 'another 1001' }), ...chain(1000)], payments: [tx('a'), tx('b')], at: NOW + 9 }));
R.ok(other.rows.at(-1).key === 'another 1001' && other.rows.length === FIRST + 3, 'and so does the one that takes its place in the chain', say(other));
R.ok(step(first, reading({ blocks: [...chain(1000), block(900)], at: NOW + 3 })).rows.length === FIRST, 'an old block that a longer list brings along does not');

const silent = step(paid, { blocks: null, payments: null, whole: true, at: NOW + 6 });
R.ok(silent === paid, 'a feed that is silent changes nothing');
const late = step(step(EMPTY, reading({ blocks: null })), reading({ payments: [tx('c', { seen: NOW + 1 }), tx('a'), tx('b')], at: NOW + 3 }));
R.ok(late.rows.length === FIRST + 1 && late.rows.at(-1).key === 'c', 'blocks that answer after the payments stand above them', say(late));

const part = step(EMPTY, reading({ payments: [tx('a', { seen: NOW - 9 }), tx('b', { seen: NOW - 5 })], whole: false }));
const more = step(part, reading({ payments: [tx('old', { seen: NOW - 30 }), tx('new', { seen: NOW + 2 }), tx('b', { seen: NOW - 5 }), tx('dateless')], whole: false, at: NOW + 3 }));
R.ok(is(more.rows.slice(FIRST).map((r) => r.key), ['new']), 'of a list that is only a part, one counts as new only if the server saw it later than all before', say(more));
const many = step(first, reading({ payments: [tx('a'), tx('b'), ...Array.from({ length: 90 }, (_, i) => tx(`p${i}`, { seen: NOW + i }))], at: NOW + 100 }));
R.ok(many.rows.length === MOST && many.rows.at(-1).key === 'p89', `no more than ${MOST} rows stand there, the newest of them`, `${many.rows.length} rows`);

/* ══ 3 · the door to the Updates page ══════════════════════════════════════ */
R.group('── 3 · the door to the Updates page counts what the facts say');
const facts = JSON.parse(read('src/updates/snapshot/updates.json'));
const count = (state) => facts.decisions.filter((d) => d.state === state).length;
const door = doorOf(facts);
R.ok(door && door.done === count('done') && door.lean === count('lean') && door.open === count('open') && door.done + door.lean + door.open === facts.decisions.length && door.done > 0,
  `${count('done')} decided, ${count('lean')} leaning and ${count('open')} open are the counts of the file in the repo`, JSON.stringify(door));
R.ok(door?.fork === facts.fork.label, `and of the fork's date it says what the file says (“${facts.fork.label}”)`, door?.fork);

const later = { ...facts, checkedAt: new Date(Date.parse(facts.checkedAt) + 864e5).toISOString() };
const decided = { ...later, decisions: facts.decisions.map((d, i) => (i % 2 ? { ...d, state: 'done' } : d)) };
const answer = (f, status = 'live') => ({ source: 'upgrade', status, facts: f });
const newer = newerDoor(answer(decided), door);
R.ok(newer?.done === decided.decisions.filter((d) => d.state === 'done').length && newer.done !== door.done, 'an answer with other decisions changes them', JSON.stringify(newer));
const DATE = '2027-06-12';
const dated = (label) => newerDoor(answer({ ...later, fork: { ...facts.fork, set: true, date: DATE, label } }), door)?.fork;
R.ok(dated('12 Jun 2027, block 3,700,000') === '12 Jun 2027, block 3,700,000', 'a date that is set stands in place of the label', dated('12 Jun 2027, block 3,700,000'));
R.ok(dated('Set by the release') === '12 Jun 2027 · Set by the release', 'and before a label that does not say it', dated('Set by the release'));
R.ok(newerDoor(answer(facts), door) === null && newerDoor(answer({ ...decided, checkedAt: '2020-01-01T00:00:00Z' }), door) === null, 'an answer of the same check, or of an older one, changes nothing');
const broken = [null, {}, answer(decided, 'unavailable'), answer({ ...later, decisions: [] }), answer({ ...later, decisions: [{ state: 'maybe' }] }), answer({ ...later, fork: null }), answer({ ...later, fork: { set: false } }), answer({ ...later, checkedAt: 'soon' })];
R.ok(broken.every((b) => newerDoor(b, door) === null), `nor does one of ${broken.length} that cannot be read`, broken.map((b) => JSON.stringify(newerDoor(b, door))).join());

/* ══ 4 · the river ═════════════════════════════════════════════════════════ */
R.group('── 4 · the river and the Timeline page tell the same story');
const BLOCK_1 = '2014-04-18';
const since = EVENTS.filter((e) => e.day >= BLOCK_1 || (e.hangs ?? '') >= BLOCK_1);
const [events, key, told] = ['__RIVER__', '__RIVER_KEY__', '__RIVER_TOLD__'].map((name) => JSON.parse(doorFacts[name]));
const both = (list) => list.map(([day, kind, hangs]) => `${day} ${kind} ${hangs}`).sort();
const [lights, wanted] = [both(events), both(since.map((e) => [e.day, e.kind, e.hangs ?? '']))];
const [lacks, odd] = [wanted.filter((l) => !lights.includes(l)), lights.filter((l) => !wanted.includes(l))];
R.ok(since.length >= 30 && lacks.length + odd.length === 0 && lights.length === since.length && key.count === EVENTS.length,
  `each of the ${since.length} events since Monero's first block has a light of its kind, and no light is without an event`, `without a light: ${lacks.join(', ')} · without an event: ${odd.join(', ')}`);
R.ok(new Set(EVENTS.map((e) => e.day)).size === EVENTS.length, 'no two events have the same day, by which a light names its stop');
R.ok(Object.entries(KINDS).every(([kind, [, hue]]) => key.hues[kind] === hue), 'the hue of a kind is that of the Timeline page');
R.ok(told.length === events.length && told.every(([title, text], i) => { const e = EVENTS.find((e) => e.day === events[i][0]); return e.title === title && e.text === text; }), 'what a light tells is the title and the sentence of its event');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const astray = Object.entries(NAMES).filter(([day, [, small]]) => !since.some((e) => e.day === day) || small.split(' · ')[0] !== `${MONTHS[day.slice(5, 7) - 1]} ${day.slice(0, 4)}`);
R.ok(astray.length === 0, `each of the ${Object.keys(NAMES).length} names belongs to an event, and has its month under it`, astray.map(([day, [words]]) => `${day} ${words}`).join(', '));
const having = (place) => Object.values(NAMES).filter((n) => n[place]).length;
R.ok(is([having(3), having(4), having(5)], [21, 18, 12]), '21 names stand on the wide river, 18 on the one from 1,200 px on, 12 on the one that runs down the page', [having(3), having(4), having(5)].join(', '));
/** The facts, as they are with another line on when Jamtis comes. */
const jamtis = (when, tone = 'lean', at = later) => newerDoor(answer({ ...at, protocols: facts.protocols.map((p) => (p.id === 'jamtis' ? { ...p, when, tone } : p)) }), door)?.jamtis;
const ties = [jamtis('no date set · leaning for the next fork'), jamtis('no date set · in the next fork', 'done'), jamtis('no date set', 'open'), newerDoor(answer({ ...later, protocols: 'none' }), door)?.jamtis];
R.ok(is(ties, [1, 2, 0, null]), 'whether Jamtis comes with the next fork follows the facts: leaning that way, on its way, not tied to it, and nothing where they do not say', JSON.stringify(ties));
R.ok(is([2, 1, 0, null].map((jamtis) => stopsOf(EVENTS.length, { jamtis })), [3, 3, 2, 2].map((n) => EVENTS.length + n)), `and so does the count of the stops: ${stopsOf(EVENTS.length, { jamtis: 1 })} or ${stopsOf(EVENTS.length, { jamtis: 0 })}`);
/** What both say when the facts have this line on Jamtis, with and without a day for the fork: whether it is there, and how many stops there are. */
const agreed = [['no date set · leaning for the next fork', 'lean'], ['no date set · in the next fork', 'done'], ['no date set', 'open']].flatMap(([when, tone]) => [facts.fork, { ...facts.fork, set: true, date: '2027-06-12', label: '12 June 2027' }].map((fork) => {
  const protocols = facts.protocols.map((p) => (p.id === 'jamtis' ? { ...p, when, tone } : p)), here = newerDoor(answer({ ...later, fork, protocols }), door), page = riverOf(Date.parse('2026-12-27'), fork, jamtisOf(protocols));
  return [`${when}${fork.set ? ', 12 June 2027' : ''}`, [!!here.jamtis, stopsOf(EVENTS.length, here)], [page.at(-1).title === 'Jamtis', page.length]];
}));
R.ok(agreed.every(([, home, page]) => is(home, page)) && new Set(agreed.map(([, home]) => home[1])).size === 2, 'and the Timeline page has Jamtis, and as many stops, whenever Home says so', JSON.stringify(agreed.filter(([, home, page]) => !is(home, page))));

/* ══ 5 · the old ones ══════════════════════════════════════════════════════ */
R.group('── 5 · the boot and the Home before it are gone');
const GONE = ['src/coldboot', 'src/pages/home', 'src/pages/HomePage.tsx'];
const there = GONE.filter((p) => existsSync(join(APP, p)));
R.ok(there.length === 0, `${GONE.join(', ')} are not there`, there.join(', '));
const NAMED = /\bcoldboot\/|\/coldboot[\"'`]|pages\/home\b|\bHomePage\b|\bColdBoot(?:Console)?\b|home-hero/;
const build = [...filesIn('src', /\.(tsx?|mjs|mts|css|json)$/), ...filesIn('scripts', /\.(mjs|mts|ts)$/), 'index.html', 'vite.config.ts', 'vite.ssr.config.ts', 'package.json', 'tsconfig.json', '../vercel.json'];
const naming = build.flatMap((file) => read(file).split('\n').flatMap((line, i) => (NAMED.test(line) ? [`${file}:${i + 1} ${line.trim().slice(0, 80)}`] : [])));
R.ok(build.length > 200 && naming.length === 0, `and none of the ${build.length} files that the site is built from names them`, naming.join(' · '));
R.ok(NAMED.test('import { ColdBoot } from "@/coldboot/ColdBoot";') && NAMED.test('const HomePage = lazyRoute(…)') && !NAMED.test('window.__XMR_COLDBOOT__ = "off"') && !NAMED.test('"verify:coldboot": "node verify-coldboot.mjs"'),
  'CONTROL: an import of either is found, and the name of the switch and of a gate are not');

process.exit(R.finish());
