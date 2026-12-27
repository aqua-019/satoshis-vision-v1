/** What only The keyhole has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
import { readFileSync } from 'node:fs';
import { apart, picksInTable, sameCards, sameKeys } from '../jamtis/check.mjs';
import { MOCK, OTHER, dates, emptyFacts, holds, listen, noFacts, oldWords, otherFacts, sameScene, textOf } from '../seraphis/check.mjs';

export { mockFacts as feeds } from '../seraphis/check.mjs';

/** How many points the last picture had. For `before` of open(). */
const drawn = (page) => page.addInitScript(() => {
  const { drawArrays } = WebGL2RenderingContext.prototype;
  WebGL2RenderingContext.prototype.drawArrays = function (kind, from, n) { if (kind === this.POINTS) window.__drawn = n; return drawArrays.call(this, kind, from, n); };
});

export default async function check(gate) {
  const { R, open, load, mock, until, ready } = gate, { TABLE } = await load('table.ts'), { hole, tooth } = await load('keyhole.ts'), { sees } = await load('../jamtis/keys.ts'), their = MOCK.find((p) => p.id === 'carrot'), names = their.tiers.map((t) => t.name);

  const same = await sameKeys(gate, 'carrotsim', TABLE, 3);
  R.ok(!same.other.length && same.cells === 20, `the ${same.cells} cells of the table are the mockup's. It holds for these four keys and no others, and of any number of keys each sees more than the one before it`, same.other.join('\n     '));

  const data = JSON.parse(readFileSync(new URL('mockup.json', import.meta.url), 'utf8'))['sim-carrot'];
  const scene = await sameScene(gate, 'carrotsim', names.map((name, i) => [name, { lv: i, at: i }]), { data, n: 2 });
  const heaps = await mock.evaluate((first) => {
    const A = App.pages.carrotsim;
    [...A.root.querySelectorAll('.dock button')].find((b) => b.textContent === first).click();
    return A.C.map((all) => [all.reduce((sum, [x]) => sum + x, 0) / all.length, -150, Math.max(...all.map(([, z]) => z)) + 34]);
  }, names[1]);
  R.ok(!scene.other.length && scene.points > 200_000 && data.levels === names.length, `the ${scene.points} points of its scene, the camera, the light and the numbers for the shader are the mockup's for each key`, scene.other.slice(0, 3).join('\n     '));
  const cards = await sameCards(gate, their.tiers, their.state, scene.cards);
  R.ok(!cards.length && scene.cards.length === 4, 'the card says what the mockup says for each key', cards.join('\n     '));

  // what the picture shows of a key: `n` keys, one after the other
  const a = new Float32Array(64), v = { t: 8, w: 1440, h: 900, scroll: 0, moving: false, project: () => null }, show = (n) => Array.from({ length: n }, (_, i) => { scene.scene.state(v, a, { lv: sees(i, n, 3), at: i }); return { lit: a[0], hole: a[1], teeth: a[2] + 1, named: ['in', 'change', 'spent'].map((k) => scene.scene.places[k](8)) }; });
  const wrong = [1, 2, 3, 4, 5, 6, 7, 8].filter((n) => {
    const keys = show(n), teeth = keys.map((_, i) => tooth(i + 1, n));
    return !keys.every((k, i) => Number.isInteger(k.lit) && k.teeth === i + 1 && (!i || k.hole > keys[i - 1].hole) && k.named.every((at, h) => (k.lit >= (h ? 2 : 1) ? at?.every((x, j) => Math.abs(x - heaps[h][j]) < 0.01) : at === null)))
      || Math.abs(keys.at(-1).hole - hole(3)) > 1e-6 || !teeth.every(([x, half], i) => x - half > (i ? teeth[i - 1][0] + teeth[i - 1][1] : -30) && x + half < 112);
  });
  R.ok(!wrong.length, 'with one key or with eight, each opens the wall further than the one before it and has one tooth more, and a heap of coins has its name, where the mockup has it, when it is lit', `with ${wrong.join(', ')}: ${JSON.stringify(show(wrong[0] ?? 4))} · there ${JSON.stringify(heaps)}`);

  const { bad, tables } = await picksInTable(gate, their, scene.cards, 1), odd = tables.map((t) => apart(t, same.table));
  R.ok(!odd.flat().length && odd.length === 2, 'on the page, at 1,440 and 390 px, the table has the dots and the words of the mockup', odd.map((o) => o.join(' · ')).join('\n     '));
  R.ok(!bad.length, 'a key can be picked in the table as well, by its name with the keyboard and by touch anywhere in its row. The card says what the mockup says for it, and that is read out once', bad.join('\n     '));

  // the picture hears of the key, and the names come and go with the coins
  const live = await open({ pace: 60, before: listen }), over = (due, says) => until(live.waitForFunction(([due, lv]) => {
    return window.__names() === due.join(' | ') && Math.abs(window.__told.at(-1)[1] - lv) < 0.05 && Math.abs(window.__told.at(-1)[3] - lv) < 0.05;
  }, [due, says], { timeout: 30_000 }));
  await live.waitForSelector('.stage canvas.on', { timeout: 60_000 });
  const run = [await over(['came in'], 1)];
  for (const [k, due] of [[3, ['came in', 'your change', 'spent']], [0, []]]) { await live.getByRole('button', { name: names[k], exact: true }).first().click(); run.push(await over(due, k)); }
  R.ok(run.every(Boolean), 'at first the coins that came in are lit and named, with the last key all three heaps, and with the first none', run.join(', '));
  await live.context().close();

  // facts of another day
  const words = oldWords('carrot'), at = async (feeds, says, o = {}) => { const p = await open({ reducedMotion: 'reduce', feeds, ...o }); await ready(p); await until(p.waitForFunction((says) => document.querySelector('.wrap .chip.on').textContent.includes(says), says, { timeout: 8000 })); return p; }, read = async (p) => { const text = await textOf(p), more = await p.evaluate(() => ({ table: document.querySelectorAll('table').length, dock: [...document.querySelectorAll('.dock button')].map((b) => b.textContent) })); await p.context().close(); return { text, ...more }; };
  const { default: make } = await load('scene.ts'), { Geo } = await load('../../../stage/geo.ts'), G = Geo(330_000), teeth = {};
  for (const _ of make().build(G, { levels: OTHER[3].tiers.length }));
  for (let i = 0; i < G.n; i++) if (G.K[i * 4] === 5 && G.Q[i * 3]) teeth[G.Q[i * 3]] = (teeth[G.Q[i * 3]] ?? 0) + 1;
  const [today, other, bare, empty, moving] = await Promise.all([at(null, words[0]).then(read), at(otherFacts, 'Another').then(read), at(noFacts, '—').then(read), at(emptyFacts, '—').then(read), at(otherFacts, 'Another', { reducedMotion: 'no-preference', pace: 100, before: drawn })]);
  const cut = await until(moving.waitForFunction((n) => window.__drawn === n, G.n, { timeout: 30_000 })), points = await moving.evaluate(() => window.__drawn);
  await moving.context().close();
  const shown = holds(today.text, words), left = holds(other.text, [...shown, 'four']);
  const due = ['Six keys, one wallet', 'Whoever has this key can do thing 1. He can’t do thing 2.', 'Key 2 of 6 · another state of carrot', ...OTHER[3].tiers.map((t) => `${t.name}Can ${t.can}.${t.cannot ? ` Can’t ${t.cannot}.` : ''}`), 'Another sentence on carrot.', 'value 0', 'Name 0: note 0.', 'value 1', 'Name 1.', 'value 2', 'Name 2: note 2.'], lacks = due.filter((w) => !holds(other.text, [w]).length);
  R.ok(shown.length >= 10 && today.table === 1 && !left.length && !lacks.length && !other.table && other.dock.join() === OTHER[3].tiers.map((t) => t.name).join() && Object.values(teeth).join() === Array(6).fill(1700).join() && !dates(other.text).length && cut,
    `with other facts: six keys and what each can do instead of the table, a key with up to six teeth in the picture, and none of the ${shown.length} old texts is left, nor any date`, `left: ${left.join(' · ')} · lacks: ${lacks.join(' · ')} · dates: ${dates(other.text).join(' · ')} · ${JSON.stringify({ ...other, text: '' })} · ${points} points in the picture, ${G.n} due, teeth of ${Object.values(teeth).join()}`);
  const still = ['What each key can see.', 'A key for each pair of eyes.', 'More than one key, one wallet', 'That is what the levels of Carrot were made for.', 'The daily facts say nothing about it right now.'];
  R.ok(holds(bare.text, still).length === still.length && !holds(bare.text, [...shown, 'undefined', 'null', 'NaN', '·']).length && !bare.table && !bare.dock.length && empty.text === bare.text, 'without facts all that does not change stands, and also when the facts have nothing in them', JSON.stringify([bare, empty]));
}
