/**
 * What only Address loom has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator.
 * The keyhole takes from here what the keys and their table are asked for.
 */
import { readFileSync } from 'node:fs';
import { MOCK, OTHER, emptyFacts, holds, listen, noFacts, oldWords, otherFacts, sameScene, textOf } from '../seraphis/check.mjs';

export { mockFacts as feeds } from '../seraphis/check.mjs';

/** The rules of the keys: every cell of the table is the mockup's (those that are not are given back), it holds for these keys alone, and whatever their number each sees more than the one before it. */
export async function sameKeys({ mock, load }, page, table, top) {
  const K = await load('../jamtis/keys.ts'), { heads, rows } = await mock.evaluate((page) => {
    App.go(page);
    const all = (q, of) => [...of.querySelectorAll(q)], text = (e) => e.textContent, t = App.cur.root.querySelector('.tb5');
    return { heads: all('th', t).slice(1).map(text), rows: all('tbody tr', t).map((r) => [text(r.cells[0]), ...all('.vh', r).map(text)]) };
  }, page);
  const keys = rows.map(([name]) => ({ name, can: 'a', cannot: 'b' })), odd = [keys.slice(1), keys.slice(0, -1), [...keys, keys[0]], [...keys].reverse(), keys.map((k, i) => (i === 2 ? { ...k, name: 'Another' } : k)), []];
  const ours = rows.map((_, i) => [table.keys[i], ...K.row(table, i)]), up = [2, 3, 4, 5, 6, 7, 8].map((n) => Array.from({ length: n }, (_, i) => K.sees(i, n, top)));
  const other = ours.flatMap((r, i) => r.flatMap((says, j) => (says === rows[i][j] ? [] : [`${rows[i][0]} · ${heads[j - 1]}: ${says}, and there ${rows[i][j]}`])));
  if (table.does.map(([what]) => what).join() !== heads.join()) other.push(`${heads.join()} there`);
  if (!K.knows(table, keys) || odd.some((k) => K.knows(table, k))) other.push('it takes other keys for its own');
  if (K.sees(0, 1, top) !== top || !up.every((l) => l[0] === 0 && l.at(-1) === top && l.every((v, i) => !i || v > l[i - 1])) || up[rows.length - 2].some((v, i) => v !== i)) other.push(`what they see: ${JSON.stringify(up)}`);
  return { keys, cells: rows.length * heads.length, other };
}
/** The card of each key beside the mockup's. */
export async function sameCards({ load }, tiers, state, cards) {
  const K = await load('../jamtis/keys.ts');
  return tiers.flatMap((_, i) => { const { head, text, score } = K.card(tiers, i, state), ours = [head, text, score.join('')].join(' | '), due = cards[i].join(' | '); return ours === due ? [] : [`${ours} — and there ${due}`]; });
}
/** A key can be picked where the table is, too: with the keyboard on its name, and with a finger anywhere in its row. Each time the card says it once. */
export async function picksInTable({ open, ready, until }, { tiers, state }, from) {
  const out = [], names = tiers.map((t) => t.name);
  for (const touch of [false, true]) {
    const page = await open({ reducedMotion: 'reduce', ...(touch ? { width: 390, height: 844, hasTouch: true, isMobile: true } : {}) });
    await ready(page);
    // the facts of the mockup may have another state than the build's own copy, and when they come the card says so by itself
    await until(page.waitForFunction((state) => document.querySelector('.wrap .chip.on').textContent === state, state, { timeout: 8000 }));
    for (const k of [from + 2, from + 1]) {
      const heard = await page.evaluate(() => window.__heard.length), row = page.locator('.tb5 tbody tr').nth(k);
      if (touch) await row.locator('td').last().tap(); else { await row.getByRole('button').focus(); await page.keyboard.press(k % 2 ? 'Enter' : 'Space'); }
      const says = await until(page.waitForFunction((name) => document.querySelector('.dcard b').textContent === `${name}.`, names[k], { timeout: 3000 }));
      const at = await page.evaluate(() => [window.__heard.length, ...['.tb5', '.dock .seg'].map((q) => [...document.querySelectorAll(`${q} button`)].flatMap((b, i) => (b.getAttribute('aria-pressed') === 'true' ? [i] : [])).join())]);
      if (!says || at.join(' ') !== [heard + 1, k, k].join(' ')) out.push(`${touch ? 'by touch' : 'with the keyboard'}, ${names[k]}: read out ${at[0] - heard} times, marked ${at.slice(1).join(' and ')}`);
    }
    await page.context().close();
  }
  return out;
}

export default async function check(gate) {
  const { R, open, load, mock, until, ready } = gate, L = await load('loom.ts'), their = MOCK.find((p) => p.id === 'jamtis'), lengths = their.parts.map((p) => p.length), others = OTHER[2].parts.map((p) => p.length);

  const same = await sameKeys(gate, 'jamtissim', L.TABLE, 4);
  // the one cell in which the mockup is wrong: see loom.ts
  R.ok(same.other.join() === 'Find received · Make addresses: no, and there yes' && same.cells === 25, `of the ${same.cells} cells of the table all but one are the mockup's, and in that one the key that finds payments makes no addresses. The table holds for these five keys and no others, and of any number of keys each sees more than the one before it`, same.other.join('\n     '));

  const data = JSON.parse(readFileSync(new URL('mockup.json', import.meta.url), 'utf8'))['sim-jamtis'], names = their.tiers.map((t) => t.name);
  const scene = await sameScene(gate, 'jamtissim', names.map((name, lv) => [name, { lv, weave: 0 }]), { data });
  await mock.evaluate((first) => [...App.pages.jamtissim.root.querySelectorAll('.dock button')].find((b) => b.textContent === first).click(), names[0]);
  R.ok(!scene.other.length && scene.points > 150_000 && data.parts.join() === lengths.join(), `the ${scene.points} points of its scene, the camera, the light and the numbers for the shader are the mockup's for each key`, scene.other.slice(0, 3).join('\n     '));
  const cards = await sameCards(gate, their.tiers, their.state, scene.cards);
  R.ok(!cards.length && scene.cards.length === 5, 'the card says what the mockup says for each key', cards.join('\n     '));

  // each part of the address: how wide it is in the cloth, by its colour, where its name hangs, and how many characters belong to it
  const { default: make } = await load('scene.ts'), { Geo } = await load('../../../stage/geo.ts');
  const wide = (parts) => {
    const s = make(), G = Geo(s.cap), of = new Map();
    for (const _ of s.build(G, { parts }));
    for (let i = 0; i < G.n; i++) if (G.K[i * 4] === 1) { const c = G.C.subarray(i * 3, i * 3 + 3), x = G.P[i * 3], hue = c.map((v) => v / (c[0] + c[1] + c[2])).join(' ').replace(/\d\.\d+/g, (v) => (+v).toFixed(3)), e = of.get(hue) ?? [x, x]; of.set(hue, [Math.min(e[0], x), Math.max(e[1], x)]); }
    return { edges: [...of.values()].sort((a, b) => a[0] - b[0]), names: Object.entries(s.places).flatMap(([k, at]) => (/^p/.test(k) ? [at(8)] : [])), dots: L.characters(parts) };
  };
  for (const parts of [lengths, others]) {
    const { edges, names, dots } = wide(parts), sum = dots.length, all = edges.at(-1)[1] - edges[0][0], off = edges.map(([a, b], i) => ((b - a) / all) * (sum / parts[i]) - 1);
    const hang = names.map(([x, , z], i) => x / (1 + (z + 150) / 6600) - (edges[i][0] + edges[i][1]) / 2 + (i ? 0 : 14));
    R.ok(edges.length === parts.length && off.every((o) => Math.abs(o) < 0.05) && hang.length === parts.length && hang.every((o) => Math.abs(o) < 1) && parts.every((n, k) => dots.filter((d) => d === k).length === n),
      `parts of ${parts.join(', ')} characters: their widths in the cloth stand in the same ratio, the name of each hangs over its middle, and each has as many dots below`, `the widths are off by ${off.map((o) => o.toFixed(3)).join(', ')} · the names by ${hang.map((o) => o.toFixed(1)).join(', ')}`);
  }

  const bad = await picksInTable(gate, their, 1);
  R.ok(!bad.length, 'a key can be picked in the table as well, by its name with the keyboard and by touch anywhere in its row, and that is read out once', bad.join('\n     '));

  // the picture hears of both controls, in its own time: one that rests between two rows does not while more were asked for
  const live = await open({ pace: 60, before: listen });
  await live.waitForSelector('.stage canvas.on', { timeout: 60_000 });
  const over = await until(live.waitForFunction((all) => { const on = [...document.querySelectorAll('.stage .lab[data-on]')]; return on.length === all.length && on.every((e, i) => e.textContent === all[i]) && +getComputedStyle(on[0].parentElement).opacity === 1; }, their.parts.map((p) => p.name + p.length), { timeout: 20_000 }));
  const from = await live.evaluate(([key, more]) => { const b = [...document.querySelectorAll('.dock button')], press = (t) => b.find((e) => e.textContent === t).click(); press(key); for (let i = 0; i < 4; i++) press(more); return window.__told.length; }, [names[3], 'Weave another']);
  const wove = await until(live.waitForFunction((n) => { const t = window.__told, a = t[n + 2]; return a && t.at(-1)[2] > a[2] + 2.2 && t.at(-1)[1] > 2.9; }, from, { timeout: 60_000 }));
  const rows = (await live.evaluate((n) => window.__told.slice(n + 2).map((a) => a[2]), from)), rests = rows.filter((v, i) => i && v < rows[0] + 2.2 && v === rows[i - 1]).length;
  R.ok(over && wove && !rests, 'the names of the parts hang over the cloth, the picture turns to the key that is picked, and with four more rows asked for the shuttle does not rest', `names ${over} · woven ${wove}, ${rows[0]} → ${rows.at(-1)} · ${rests} rests`);
  await live.context().close();

  // facts of another day: with motion the cloth is that of the new address, and a still says that it is not
  const words = oldWords('jamtis'), at = async (feeds, says, o = {}) => { const p = await open({ reducedMotion: 'reduce', feeds, ...o }); await ready(p); await until(p.waitForFunction((says) => document.querySelector('.wrap .chip.on').textContent.includes(says), says, { timeout: 8000 })); return p; }, read = async (p) => { const text = await textOf(p), more = await p.evaluate(() => ({ table: document.querySelectorAll('table').length, dock: [...document.querySelectorAll('.dock button')].map((b) => b.textContent), names: getComputedStyle(document.querySelector('.stage .lab')?.parentElement ?? document.body).opacity, dots: document.querySelector('.chars')?.getAttribute('aria-label') ?? '', shape: document.querySelector('.chars')?.getBoundingClientRect().toJSON(), to: [...document.querySelectorAll('.wrap a[href*="/future/protocol"]')].map((a) => a.getAttribute('href')).join() })); await p.context().close(); return { text, ...more }; };
  const [today, other, bare, empty, moving] = await Promise.all([at(null, words[0]).then(read), at(otherFacts, 'Another').then(read), at(noFacts, '—').then(read), at(emptyFacts, '—').then(read), at(otherFacts, 'Another', { reducedMotion: 'no-preference', pace: 100 })]);
  const hung = await until(moving.waitForFunction(() => { const on = [...document.querySelectorAll('.stage .lab[data-on]')]; return on.map((e) => e.textContent).join() === 'Piece 012,Piece 140,Piece 27,Piece 390' && +getComputedStyle(on[0].parentElement).opacity === 1; }, null, { timeout: 30_000 }));
  await moving.context().close();
  const shown = holds(today.text, words), left = holds(other.text, [...shown, 'five', `${L.characters(lengths).length}`]), sum = L.characters(others).length;
  const due = ['Six keys, one cloth.', 'Six keys, one wallet', 'Whoever has this key can do thing 0. He can’t do thing 1.', 'Key 1 of 6 · another state of jamtis', ...OTHER[2].tiers.map((t) => `${t.name}Can ${t.can}.${t.cannot ? ` Can’t ${t.cannot}.` : ''}`), `${sum} characters`, 'Another sentence on jamtis.', ...OTHER[2].parts.map((p) => `${p.length}${p.name}: ${p.text}.`), 'Its parts had other lengths.'], lacks = due.filter((w) => !holds(other.text, [w]).length);
  R.ok(shown.length >= 10 && today.table === 1 && today.names === '1' && !left.length && !lacks.length && !other.table && other.names === '0' && other.dock.join() === [...OTHER[2].tiers.map((t) => t.name), 'Weave another'].join() && other.dots.includes('four colours') && Math.abs(other.shape.width / other.shape.height / (124 / (1.5 * Math.ceil(sum / 124))) - 1) < 0.01 && hung,
    `with other facts: six keys and what each can do instead of the table, four parts, ${sum} dots, their names over a new cloth, and none of the ${shown.length} old texts is left`, `left: ${left.join(' · ')} · lacks: ${lacks.join(' · ')} · ${JSON.stringify({ ...other, text: '' })} · names over the cloth: ${hung}`);
  const still = ['More than one key, one cloth.', 'Each row is an address.', 'More than one key, one wallet', 'What an address is made of', 'The daily facts say nothing about it right now.'];
  R.ok(holds(bare.text, still).length === still.length && !holds(bare.text, [...shown, 'undefined', 'null', 'NaN', '·']).length && !bare.table && !bare.dots && bare.dock.join() === 'Weave another' && empty.text === bare.text && [today, other, bare, empty].every((p) => p.to === '/future/protocol?p=jamtis'), 'without facts all that does not change stands, and also when the facts have nothing in them, and rows can still be woven. In each case it leads to the page where a character can be changed', JSON.stringify([bare, empty]));
}
