/**
 * What only The new engine has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator.
 * Address loom and The keyhole take from here how a scene is set against the mockup's, and the other facts.
 */
import { readFileSync } from 'node:fs';

/** Kind by kind, how many points there are, and the sum of each of their numbers and of its square. It runs here and in the mockup. */
const sums = (G) => {
  const out = {};
  for (let i = 0; i < G.n; i++) {
    const o = (out[G.K[i * 4]] ??= [0]), all = [...G.P.subarray(i * 3, i * 3 + 3), ...G.Q.subarray(i * 3, i * 3 + 3), ...G.C.subarray(i * 3, i * 3 + 3), ...G.K.subarray(i * 4 + 1, i * 4 + 4)];
    o[0]++;
    all.forEach((v, j) => { o[1 + 2 * j] = (o[1 + 2 * j] ?? 0) + v; o[2 + 2 * j] = (o[2 + 2 * j] ?? 0) + v * v; });
  }
  return out;
};
const near = (a, b) => (typeof a === 'number' ? Math.abs(a - b) <= 1e-5 * Math.max(1, Math.abs(a), Math.abs(b)) : a !== null && typeof a === 'object' ? Object.keys(a).length === Object.keys(b ?? {}).length && Object.keys(a).every((k) => near(a[k], b[k])) : a === b);

/**
 * The scene of ours beside the mockup's: its points, and what it tells the engine at the second of the still, after each of `steps`.
 * A step is the button that is pressed in the mockup, and what our page then gives to the scene. `n`: so many of the numbers for the shader are the mockup's.
 */
export async function sameScene({ mock, load }, page, steps, { data, n = 8 } = {}) {
  const { default: make } = await load('scene.ts'), { Geo } = await load('../../../stage/geo.ts'), scene = make(), G = Geo(scene.cap);
  for (const _ of scene.build(G, data) ?? []);
  const theirs = await mock.evaluate(([sums, page, buttons]) => {
    App.go(page);
    const A = App.cur, press = (t) => t && [...A.root.querySelectorAll('.dock button')].find((b) => b.textContent === t).click();
    const looks = buttons.map((t) => { press(t); const { a, ...look } = A.state(8); return { ...look, a: [...a], card: ['.dcard b', '.dcard p', '.dcard .num'].map((q) => A.root.querySelector(q).textContent), names: [...A.root.querySelectorAll('.lab')].map((e) => e.textContent) }; });
    return { sums: (0, eval)(`(${sums})`)(A.G), cap: A.cap, still: A.still ?? 8, looks };
  }, [String(sums), page, steps.map(([button]) => button)]);
  const v = { t: scene.still, w: 1440, h: 900, scroll: 0, moving: false, project: () => null }, a = new Float32Array(64), mine = sums(G);
  const other = [...new Set([...Object.keys(mine), ...Object.keys(theirs.sums)])].filter((k) => !near(mine[k], theirs.sums[k])).map((k) => `points of kind ${k}: ${mine[k]?.[0] ?? 0} and ${theirs.sums[k]?.[0] ?? 0} there`);
  steps.forEach(([button, set], i) => {
    const look = scene.state(v, a, set, data), { a: b, card, names, ...due } = theirs.looks[i];
    if (!near(due, look) || !near([...a].slice(0, n), b.slice(0, n))) other.push(`after “${button || 'nothing'}”: ${JSON.stringify([look, [...a].slice(0, n)])} and there ${JSON.stringify([due, b.slice(0, n)])}`);
  });
  return { points: G.n, other, cards: theirs.looks.map((l) => l.card.join(' | ')), names: theirs.looks.map((l) => l.names), scene };
}

/**
 * For `before` of open(): what the page tells the shader with each picture, the numbers of the scene and the second. And what
 * a reader finds on it: the card, piece by piece as in the mockup, and the names over the picture, from the left to the right.
 */
export const listen = (page) => page.addInitScript(() => {
  const middle = (e) => { const { left, right } = e.getBoundingClientRect(); return left + right; };
  window.__card = () => ['.dcard b', '.dcard p', '.dcard .num'].map((q) => document.querySelector(q)?.textContent).join(' | ');
  window.__names = () => [...document.querySelectorAll('.stage .lab[data-on]')].sort((a, b) => middle(a) - middle(b)).map((e) => e.textContent).join(' | ');
  const { uniform1fv } = WebGL2RenderingContext.prototype, all = window.__told = [];
  WebGL2RenderingContext.prototype.uniform1fv = function (at, a, ...rest) { if (a.length === 64) all.push([performance.now(), ...a]); return uniform1fv.call(this, at, a, ...rest); };
});

/* ── the facts of another day ── */

const { protocols } = JSON.parse(readFileSync(new URL('../../../updates/snapshot/updates.json', import.meta.url), 'utf8'));
const answer = (protocols) => (url) => (url.searchParams.get('part') === 'protocols' ? { status: 'live', facts: { schema: 1, checkedAt: new Date().toISOString(), protocols } } : null);
/** Every word and every number of the three is another one: four parts of an address, six levels, and one that can do all. */
export const OTHER = protocols.map((p) => ({
  ...p, state: `Another state of ${p.id}`, now: `Another sentence on ${p.id}.`,
  figures: p.figures.map((f, i) => ({ ...f, name: `Name ${i}`, value: `value ${i}`, note: i % 2 ? '' : `note ${i}` })),
  parts: [12, 40, 7, 90].map((length, i) => ({ name: `Piece ${i}`, length, text: `text of piece ${i}` })),
  tiers: Array.from({ length: 6 }, (_, i) => ({ name: `Level ${i}`, can: `do thing ${i}`, cannot: i < 5 ? `do thing ${i + 1}` : '' })),
}));
/** And the facts without any protocol, and with all of them, but nothing in them. */
export const otherFacts = answer(OTHER), noFacts = answer([]), emptyFacts = answer(protocols.map(({ id }) => ({ id, state: null, now: null, figures: null, parts: null, tiers: null })));
/** Those of the mockup, and the same as if they were today's: what is set against it stays as it is when the build's own copy changes. */
export const MOCK = JSON.parse(readFileSync(new URL('../../../../../docs/v7-mockups/pages/facts.json', import.meta.url), 'utf8')).protocols;
export const mockFacts = answer(MOCK), feeds = mockFacts;
/** What the build's own copy says of one protocol: every text of it that is longer than a word. */
export const oldWords = (id) => { const p = protocols.find((x) => x.id === id), all = (o) => Object.values(o).flatMap((v) => (typeof v === 'object' ? all(v) : [String(v)])); return all(p).filter((s) => / /.test(s) && !s.startsWith('https:')); };
/** The text of the page, small letters and one space between words, so that a chip in capitals counts as well. */
export const textOf = (page) => page.evaluate(() => [...document.querySelectorAll('.play, .wrap section:not(:has(.more21))')].map((e) => e.textContent).join(' ').replace(/\s+/g, ' ').toLowerCase());
/**
 * The years and the months in the text of a page, where words of two elements can stand together without a space.
 * No date is set for the upgrade, so with other facts the only one left is that of a fixed fact.
 */
const MONTH = '(?:jan|feb|mar|march|apr|may|jun|jul|aug|sept?|oct|nov|dec)', DATE = new RegExp(`(?<!\\d)20\\d\\d(?!\\d)|january|february|april|june|july|august|september|october|november|december|${MONTH}\\.? \\d+|\\d ${MONTH}(?![a-z])`, 'g');
export const dates = (text) => text.match(DATE) ?? [];
export const holds = (text, words) => words.filter((w) => text.includes(w.replace(/\s+/g, ' ').toLowerCase()));

/* ── The new engine ── */

export default async function check({ R, open, load, mock, until, ready }) {
  const E = await load('engine.ts'), one = E.choose(E.FIRST, 'one'), states = [E.FIRST, E.change(E.FIRST), one, E.change(one)];
  R.ok(E.QUESTIONS.length === 3 && E.stopped('one').length === 3 && E.stopped('three').join() === '0' && E.PROOFS.one.length === 1 && E.PROOFS.three.length === 3 && E.change(states[1]).changed === false && E.change(states[3]).tries === 2,
    'three questions: one signature answers all of them and stands still when a part of it is to be changed, and of three proofs one is changed while two go on');

  const same = await sameScene({ mock, load }, 'seraphissim', ['', 'Change the first part', 'Today: one piece', 'Change the first part'].map((b, i) => [b, E.picture(states[i])]));
  await mock.evaluate(() => [...App.pages.seraphissim.root.querySelectorAll('.dock button')].find((b) => b.textContent === 'Seraphis: three parts').click());
  R.ok(!same.other.length && same.points > 200_000, `the ${same.points} points of its scene, the camera, the light and the numbers for the shader are the mockup's in each of the four states`, same.other.slice(0, 3).join('\n     '));
  const said = states.map((e) => Object.values(E.card(e, 'Off the path to the fork')).join(' | ')), due = same.cards;
  R.ok(said.join('\n') === due.join('\n') && /^One part changed/.test(said[1]) && / 1 of 16 · off the path/.test(said[0]), 'the card says what the mockup says in each of them', said.map((s, i) => (s === due[i] ? '' : `${s} — and there ${due[i]}`)).filter(Boolean).join('\n     '));

  // the picture: 60 frames in a second, one of them running, then the four seconds, then a second more
  const a = new Float32Array(64), film = (e, s) => { let first; for (let i = 0; i < s * 60; i++) { t += 1 / 60; same.scene.state({ t, moving: true, w: 1440, h: 900, scroll: 0, project: () => null }, a, E.picture(e)); first ??= a[3]; } return a[3] - first; };
  let t = 20;
  const turns = [film(one, 1), film(states[3], E.STILL_S), film(one, 1)];
  R.ok(turns[0] > 0.3 && turns[1] === 0 && turns[2] > 0.1 && a[2] < 1, 'in the picture its wheels stand while it does, and turn before and after', turns.join(', '));

  // the card: the page's own clock is stopped, and goes on as far as it is told to
  const page = await open({ reducedMotion: 'reduce', before: (p) => p.clock.install({ time: 0 }) });
  await ready(page);
  // the facts of the mockup may have another state than the build's own copy, and when they come the card says so by itself
  await until(page.waitForFunction((state) => document.querySelector('.wrap .chip.on').textContent === state, 'Off the path to the fork', { timeout: 8000 }));
  await page.clock.pauseAt(3_600_000);
  const press = (name) => page.evaluate((name) => [...document.querySelectorAll('.dock button')].find((b) => b.textContent === name).click(), name), heard = () => page.evaluate(() => window.__heard.length), listened = () => page.evaluate(() => document.querySelector('.dcard').getAttribute('aria-live') === 'polite');
  const head = async (says) => await until(page.waitForFunction((says) => document.querySelector('.dcard b').textContent === says, says, { timeout: 2000 }));
  const run = [await listened()];
  await press('Today: one piece');
  run.push(await head('One piece.'));
  await page.clock.runFor(2000);
  run.push(await listened());
  const before = await heard();
  await press('Change the first part');
  run.push(await head('It stands still.'), await heard() === before + 1);
  await page.clock.runFor(2000);
  await press('Change the first part');
  await page.waitForFunction((n) => window.__heard.length > n, before + 1, { timeout: 2000 }).catch(() => {});
  await page.clock.runFor(3990);
  run.push(await head('It stands still.'), await heard() === before + 2);
  await page.clock.runFor(20);
  run.push(await head('One piece.'), await heard() === before + 2);
  R.ok(E.STILL_S === 4 && run.every(Boolean), 'the one piece stands still for four seconds after the last press. Each press is read out once, by a card that is listened to before it, and that it runs again is not', run.join(', '));
  await page.context().close();

  // on the page: the card, and the questions over the wheels with what answers each, but none over the one piece
  const live = await open({ pace: 100, before: listen }), off = [], shows = due.map((card, i) => [card, i < 2 ? same.names[i].join(' | ') : '']);
  await live.waitForSelector('.stage canvas.on', { timeout: 60_000 });
  for (const [button, i] of [[null, 0], ['Change the first part', 1], ['Change the first part', 0], ['Today: one piece', 2], ['Change the first part', 3], ['Seraphis: three parts', 0]]) {
    if (button) await live.getByRole('button', { name: button }).click();
    if (!await until(live.waitForFunction(([card, names]) => window.__card() === card && window.__names() === names, shows[i], { timeout: 20_000 }))) off.push(`after “${button ?? 'nothing'}”: ${await live.evaluate(() => `${window.__card()} · ${window.__names()}`)} — and there ${shows[i].join(' · ')}`);
  }
  R.ok(!off.length && same.names[0].length === 3 && same.names[0][0] !== same.names[1][0], 'on the page the card says the same, and over the three wheels stand the three questions, each with what answers it. They change with the first part, and go while it is one piece', off.join('\n     '));
  await live.context().close();

  // other facts, and none
  const words = oldWords('seraphis'), at = async (feeds, says) => { const p = await open({ reducedMotion: 'reduce', feeds }); await ready(p); await until(p.waitForFunction((says) => document.querySelector('.wrap .chip.on').textContent.includes(says), says, { timeout: 8000 })); const text = await textOf(p); await p.context().close(); return text; };
  const [copy, other, bare, empty] = await Promise.all([at(null, words[0]), at(otherFacts, 'Another'), at(noFacts, '—'), at(emptyFacts, '—')]);
  const shown = holds(copy, words), left = holds(other, shown), new3 = holds(other, ['1 of 16 · another state of seraphis', 'Another sentence on seraphis.', 'value 0', 'Name 0: note 0.', 'value 1', 'Name 1.', 'value 2', 'Name 2: note 2.']);
  R.ok(shown.length >= 7 && !left.length && new3.length === 8 && dates(other).join() === '2020', `with other facts its state, its sentence and its three figures are the new ones, and none of the ${shown.length} old texts is left, nor a date but that of CLSAG`, `left: ${left.join(' · ')} · new: ${new3.join(' · ')} · dates: ${dates(other).join(' · ')}`);
  R.ok(!holds(bare, [...shown, 'undefined', 'null', 'NaN', '·']).length && holds(bare, ['Three parts on one shaft.', '1 of 16', 'The daily facts say nothing about it right now.', 'Is the coin on the chain?', 'As much goes in as comes out']).length === 5 && empty === bare, 'without facts its state is a dash, and all that does not change stands, and also when the facts have nothing in them', `${bare}\n     ${empty}`);
}
