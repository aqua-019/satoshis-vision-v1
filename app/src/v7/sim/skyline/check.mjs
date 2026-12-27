/** What only Skyline has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
// ci-seconds: 92
import { readFileSync } from 'node:fs';
import { points } from './points.mjs';

/* ── answers of the feed ── */

const FIELDS = ['height', 'pool', 'evidence', 'wallet', 'outputs', 'tags', 'nonce', 'mm', 'rv'], CLAIMS = ['height', 'hash16', 'pool', 'how', 'at'];
const id = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
/** What /api/feeds?src=blockattr says when the blocks were found so, the oldest first: [the pool, how that is known]. `said`: when the pools' own lists were read last. */
const answer = (blocks, { from = 3_836_212, at = Date.now(), said = at } = {}) => {
  const of = (...how) => [...new Set(blocks.filter((b) => how.includes(b[1])).map((b) => b[0]))].map((name) => ({ id: id(name), name, site: `${id(name)}.example` }));
  return {
    source: 'blockattr', status: 'live', updatedAt: new Date(at).toISOString(), fields: FIELDS, registry: of('viewkey'),
    rows: blocks.map(([name, how], i) => [from + i, how === 'viewkey' ? id(name) : how === 'shape' ? 'p2pool' : null, ['viewkey', 'shape'].includes(how) ? how : null, null, 1, '1.2', 17, 0, 1]),
    claims: {
      status: 'live', updatedAt: new Date(said).toISOString(), fields: CLAIMS, pools: of('list', 'sidechain'),
      rows: blocks.flatMap(([name, how], i) => (['list', 'sidechain', 'disputed'].includes(how) ? [[from + i, 'bccba4f94fd09a15', how === 'disputed' ? null : id(name), how, 1_798_299_219]] : [])),
    },
  };
};
const some = (...list) => list.flatMap(([n, name, how]) => Array.from({ length: n }, () => [name, how]));
/** The 240 letters of the mockup, one for each block. */
const WHO = {
  s: ['SupportXMR', 'viewkey'], h: ['HashVault', 'viewkey'], m: ['MoneroOcean', 'viewkey'], x: ['xmrpool.eu', 'viewkey'], p: ['P2Pool', 'sidechain'],
  k: ['Kryptex', 'list'], n: ['Nanopool', 'list'], c: ['C3Pool', 'list'], y: ['SkyPool', 'list'], '-': [null, 'nobody'],
};
const mockup = [...JSON.parse(readFileSync(new URL('../../../../../docs/v7-mockups/pages/src/sims/att.json', import.meta.url), 'utf8')).att].map((c) => WHO[c]);
const on = (blocks, o) => (url) => (url.searchParams.get('src') === 'blockattr' ? answer(blocks, o) : null);
/** What the gate sees: the blocks of the mockup, as if they were the last ones. */
export const feeds = on(mockup);

const ONE = some([240, 'SupportXMR', 'viewkey']);
const FIVE = some([70, 'Kryptex', 'list'], [52, 'P2Pool', 'sidechain'], [48, 'HashVault', 'viewkey'], [40, 'MoneroOcean', 'viewkey'], [30, 'C3Pool', 'list']);
const small = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 1, 1];
const TWENTY = some(...[24, 22, 20, 18, 16, 14, 12, 11, ...small].map((n, i) => [n, `Pool ${i + 1}`, i % 2 ? 'list' : 'viewkey']), [40, null, 'nobody'], [4, null, 'disputed'], [2, null, 'shape']);

/** Neighbours of nearly one height, and their names are long: side by side there is no room for them. */
const NEAR = some([60, 'SupportXMR', 'viewkey'], [50, 'Kryptex', 'list'], [42, 'Nanopool', 'list'], [24, 'HashVault', 'viewkey'], [18, 'P2Pool', 'sidechain'], [16, 'C3Pool', 'list'], [10, 'MoneroOcean', 'viewkey'], [5, 'HeroMiners', 'list'], [4, 'xmrpool.eu', 'viewkey'], [11, null, 'nobody']);

export default async function check({ R, open, load, mock, until, ready }) {
  const T = await load('town.ts'), W = await load('../../../moneromempool/who.ts'), { default: scene } = await load('scene.ts'), { camMat } = await load('../../../stage/camera.ts'), now = Date.now(), town = (blocks) => T.read(answer(blocks), now);
  const count = (t) => t.houses.map((h) => `${T.plate(h)} ${h.n}`).join(', '), sum = (a) => a.reduce((x, y) => x + y, 0);

  /* the rule */

  const theirs = await mock.evaluate(() => { const A = App.pages.skyline; A.count(); A.build(Geo(A.cap)); return { n: A.N, level: A.LV, houses: A.H.map(([x, h, z, k, n]) => [PLS_NAME(k), n, x, h, z]) }; function PLS_NAME(k) { return document.querySelectorAll('#sk-l > .lab')[A_INDEX(k)].firstChild.data; } function A_INDEX(k) { return App.pages.skyline.L.findIndex((e) => e[0] === k); } });
  const same = [T.FIRST, town(mockup)].every((t) => t.line.every((y) => y === theirs.level) && t.blocks.length === theirs.n && JSON.stringify(t.houses.map((h) => [T.plate(h), h.n, h.x, h.h, h.z])) === JSON.stringify(theirs.houses)), two = T.FIRST.pools[0].n + T.FIRST.pools[1].n;
  R.ok(same && theirs.houses.length === 10, `the blocks of 26 Dec 2026 give the ten houses of the mockup, each at its place and as tall: ${count(T.FIRST)}`, `${count(town(mockup))}\n     ${JSON.stringify(theirs.houses)}`);
  R.ok(two === 121 && T.part(two, 240) === '50.4%' && T.need(T.FIRST) === 2, `the two tallest have ${two} of 240, ${T.part(two, 240)}, so ${T.need(T.FIRST)} would have to join to have more than half`);
  // a floor that is not full is as high as a full one, and two houses have two roofs: so the line is asked about every two that there can be
  const near = [], tower = (t) => { const a = new Float32Array(64), S = scene(), q = T.picture(t); S.state({ t: 8, w: 1440, h: 900, scroll: 0, moving: false, project: () => null }, a, { join: 1 }, q); return { roof: a[6] + q.houses[1].h, line: a[3], words: S.places.half()?.[1] }; };
  let pairs = 0;
  for (let a = 1; a < 240; a++) for (let b = 1; b <= a && a + b <= 240; b++, pairs++) {
    const t = T.build(Array.from({ length: 240 }, (_, i) => [i + 1, i < a ? 'A' : i < a + b ? 'B' : null, i < a + b ? 'claimed' : 'nobody'])), { roof, line, words } = tower(t);
    if (words !== line || (roof > line) !== (a + b > 120) || Math.abs(roof - line) < 8 || t.houses.slice(2).some((h) => h.h > line && h.n <= 120) || t.houses.some((h) => (h.h > t.line[0]) !== (h.n > 120))) near.push(`${a} and ${b}: ${roof} at ${line}, ${t.houses.map((h) => `${h.n} is ${h.h}`)} at ${t.line[0]}`);
  }
  R.ok(!near.length && tower(T.FIRST).line === theirs.level, `above the line of one half stands only what has more than half, and all that has: of ${pairs} pairs each alone, and both in one. With the blocks of 26 Dec 2026 it is as high as in the mockup`, `${near.length}: ${near.slice(0, 5).join(' · ')}`);
  const p = await points({ load, mock }, 'skyline', T.picture(T.FIRST));
  R.ok(p.mine === p.theirs, `the picture has the mockup's points, one by one: ${p.G.n}`, `${p.mine}\n     ${p.theirs}`);

  // the mempool page reads the same feed. Rows of every kind, and broken ones, by a fixed seed
  const { rng } = await load('../random.ts'), r = rng(77), any = (...a) => a[Math.floor(r() * a.length)], HOW = { viewkey: 'proven', sidechain: 'proven', list: 'claimed', disputed: 'disputed', shape: 'form', nobody: 'nobody' }, kinds = {}, other = [];
  for (let k = 0; k < 60; k++) {
    const raw = answer(mockup);
    for (const row of raw.rows) if (r() < 0.3) { [row[1], row[2]] = any(['p2pool', 'shape'], ['p2pool', 'shape'], [null, null], ['hashvault', 'viewkey'], ['kryptex', 'viewkey'], ['p2pool', 'viewkey'], [null, 'shape'], ['supportxmr', null], [7, 'own']); if (r() < 0.1) row[4] = any(0, '1', null, 2.5); if (r() < 0.1) row[0] = any(-1, '3836300', row[0] + 1); if (r() < 0.1) row.pop(); }
    for (const row of raw.claims.rows) if (r() < 0.4) { [row[2], row[3]] = any([null, 'disputed'], [null, 'disputed'], ['p2pool', 'sidechain'], ['c3pool', 'list'], ['p2pool', 'list'], ['supportxmr', 'list'], ['kryptex', 'sidechain'], ['kryptex', 'disputed'], ['nobody', 'list'], [null, 'shape']); if (r() < 0.1) row[1] = any('', 'BCCBA4F94FD09A15', null); if (r() < 0.1) row.push(1); }
    const mine = new Map(T.read(raw, now).blocks.map((b) => [b[0], b])), held = { feed: W.parseNames(raw), at: now };
    for (let h = 3_836_200; h < 3_836_460; h++) {
      const w = W.whoMined(held, now, h, null), says = HOW[w.how] ? [h, ['proven', 'claimed'].includes(HOW[w.how]) ? w.pool.name : null, HOW[w.how]] : undefined;
      kinds[w.how] = (kinds[w.how] ?? 0) + 1;
      if (JSON.stringify(mine.get(h)) !== JSON.stringify(says)) other.push(`${JSON.stringify(mine.get(h))}, and there ${JSON.stringify(says)}`);
    }
  }
  R.ok(!other.length && Object.keys(HOW).every((k) => kinds[k] > 100), `of ${Object.values(kinds).reduce((a, b) => a + b)} blocks it says what the mempool page says of them: ${Object.entries(kinds).map(([k, n]) => `${n} ${k}`).join(', ')}`, `${other.length}: ${other.slice(0, 4).join(' · ')}`);

  // whatever the numbers are, the words round them hold: they are worked out here once more, from the blocks alone
  const wrong = [], seen = {};
  let towns = 0;
  for (const all of [1, 2, 3, 11, 40, 100, 239, 240]) for (const pools of [0, 1, 2, 3, 5, 9, 10, 11, 20]) for (const known of [0, 0.3, 0.5, 0.8, 1]) for (const flat of [0.3, 1, 2.5]) {
    const blocks = Array.from({ length: all }, (_, i) => (pools && i < Math.ceil(known * all) ? [(flat > 2 ? i % 2 : flat < 1 && i % 9 === 4) ? 'P2Pool' : `Pool ${String.fromCharCode(65 + Math.floor(pools * Math.pow(r(), flat)))}`, null] : [null, any('nobody', 'nobody', 'disputed', 'shape')])).map(([name, how]) => [name, name ? (name === 'P2Pool' ? 'sidechain' : name.charCodeAt(5) % 2 ? 'list' : 'viewkey') : how]);
    const t = town(blocks), by = {};
    for (const [name] of blocks) if (name) by[name] = (by[name] ?? 0) + 1;
    const sizes = Object.values(by).sort((a, b) => b - a), pair = (sizes[0] ?? 0) + (sizes[1] ?? 0), free = all - sum(sizes);
    // P2Pool has no owner who could agree to it
    const own = Object.entries(by).filter(([name]) => name !== 'P2Pool').map(([, n]) => n).sort((a, b) => b - a), whose = own.length < sizes.length ? 'with an owner' : 'that are known', these = all === 1 ? 'this one block' : `these ${all} blocks`;
    let m = 0, got = 0;
    while (m < own.length && got <= all / 2) got += own[m++];
    const needed = got > all / 2 ? m : 0, joined = T.card(t, -1, true), [big, what] = T.halves(t), says = [T.card(t, -1, false), joined, ...t.houses.map((_, i) => T.card(t, i, false))], text = [...says.map((s) => `${s.head} ${s.text} ${s.fig.join('')}`), `${big} ${what}`].join('\n');
    const bad = (is, why) => { seen[why] = true; if (!is) wrong.push(`${why}: ${all} blocks, ${JSON.stringify(sizes)} · ${text.slice(0, 300)}`); };
    const most = [...t.houses].sort((x, y) => y.n - x.n)[0], [one, second] = t.houses;
    bad((most.h > t.line[0]) === (most.n > all / 2) && (sizes.length < 2 || (one.h + second.h > t.line[1]) === (pair > all / 2)), 'the line of one half is right for the largest house and for the two in one');
    const pc = (s) => Number(/([\d.]+)%/.exec(s.fig[1])?.[1]), v = (100 * pair) / all;
    bad(sum(t.houses.map((h) => h.n)) === all && t.houses.length <= 10 && t.houses.length === Math.min(10, sizes.length + (free ? 1 : 0)), 'the houses hold all blocks, and are ten at most');
    const shared = t.houses.find((h) => h.pools.length > 1), alone = t.houses.filter((h) => h.pools.length === 1);
    bad(!shared || (alone.every((h) => shared.pools.every((q) => q.n <= h.n)) && shared.pools.every((q) => T.card(t, t.houses.indexOf(shared), false).text.includes(`${q.name} ${q.n}`)) && shared.pools.length + alone.length === sizes.length), 'the smallest share one, and all of them are named');
    if (sizes.length > 1) {
      bad(joined.head === (2 * pair > all ? 'More than half.' : 2 * pair === all ? 'Exactly half.' : 'Not half yet.') && joined.text.includes(`together found ${pair} of the last ${all} blocks`) && Math.abs(pc(joined) - v) <= 0.5 && (!(v > 48 && v < 52 && v !== 50) || /\d\.\d%/.test(joined.fig[1])), 'more than half is said only when it is, and near it with a decimal');
      // word for word: which of its sentences is the right one follows from the blocks
      const [p, q] = t.pools.map((d) => d.name), alone = 2 * by[p] > all;
      bad(by[p] === sizes[0] && by[q] === sizes[1] && joined.text === `${p} and ${q} together found ${pair} of the last ${all} blocks.${alone ? ` ${p} alone has more than half.` : ''}${[p, q].includes('P2Pool') ? ' But P2Pool has no owner who could agree to it.' : alone ? '' : 2 * pair > all ? ' One owner would have the say over which payments go in.'
        : needed === 3 ? ' It would take a third.' : needed ? ` It would take ${['four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][needed - 4] ?? needed} of them.` : ` All the pools ${whose} have no more than half together.`}`, 'what the two largest could do, or how many it would take, and P2Pool cannot agree to anything');
    } else bad(!/together|half/i.test(joined.head + joined.text) && (sizes.length ? Math.abs(pc(joined) - 100 * sizes[0] / all) <= 0.5 : joined.fig[1] === '—'), 'one alone joins nobody');
    bad(`${big} ${what}` === (needed > 1 ? `${needed} pools would have to join to have more than half of ${these}` : needed ? `1 pool has more than half of ${these} by itself` : own.length > 1 ? `— all the pools ${whose} have no more than half of ${these} together`
      : own.length ? `— the only pool ${whose.replace('are', 'is')} has no more than half of ${these}` : `— no pool ${sizes.length ? 'with an owner ' : ''}is known to have found any of ${these}`), 'how many would have half, without P2Pool');
    const row = t.houses.filter((h) => h.pools.length).sort((x, y) => y.n - x.n).map((h) => Math.abs(h.x + 20) / 104), last = t.houses.find((h) => !h.pools.length);
    bad(row.every((d, i) => d === Math.ceil(i / 2)) && new Set(t.houses.map((h) => h.x)).size === t.houses.length && (!last || t.houses.every((h) => h.x <= last.x)), 'the taller a house the nearer to the middle, and at the right end the one that no pool is named for');
    bad(!/undefined|NaN|null|\bsolo\b|\b1 (blocks|pools)\b|\b(one|1) (are|have|were)\b|\b(no|two|three|four|five|six|seven|eight|nine|ten|\d\d+) (is|has)\b|\.\.|  | \./i.test(text) && says.every((s) => /^[A-Z].*\.$/.test(s.head) && (!s.text || /^\S.*[.]$/.test(s.text))), 'whole sentences, one or many');
    towns++;
  }
  R.ok(!wrong.length && Object.keys(seen).length === 9, `${towns} towns of 1 to 240 blocks and no to twenty pools: ${Object.keys(seen).join('; ')}`, `${wrong.length}: ${wrong.slice(0, 3).join('\n     ')}`);

  const old = T.read(answer(FIVE, { at: Date.UTC(2027, 0, 5, 3) }), Date.UTC(2027, 0, 5, 6)), late = T.read(answer(FIVE, { at: Date.UTC(2027, 0, 5, 5) }), Date.UTC(2027, 0, 5, 6)), silent = [{ ...answer(FIVE), status: 'unavailable' }, { ...answer(FIVE), claims: { status: 'unavailable' } }, answer([]), null].map((a) => T.read(a, now));
  const before = [T.card(old, -1, false), T.card(old, 0, false), T.card(old, -1, true)].map((s) => s.text);
  R.ok(before[0].endsWith('These are 240 blocks up to 5 Jan 2027, about eight hours.') && before[1].startsWith('70 of these 240 blocks.') && before[2].startsWith('Kryptex and P2Pool together found 122 of these 240 blocks.') && T.card(late, -1, false).text.endsWith('These are the last 240, about eight hours.') && silent.every((t) => t === null), 'blocks that nobody has added to for an hour and a half are not called the last ones, and a feed that says it is silent is taken at its word', before.join('\n     '));
  const behind = [0, 29, 31, 480].map((min) => T.read(answer(FIVE, { said: now - min * 60e3 }), now)), both = T.read(answer(FIVE, { at: now - 80 * 60e3 }), now), noTime = answer(FIVE);
  noTime.claims.updatedAt = null;
  R.ok(behind.map((t) => t?.houses.length ?? 0).join() === '5,5,0,0' && both?.when === null && T.read(noTime, now) === null, 'when the pools’ own lists are half an hour behind the blocks nobody can tell whose a block is not, so there is no town', `${behind.map((t) => t?.houses.length)} · ${both?.when} · ${T.read(noTime, now)}`);

  /* the page */

  const card = (page) => page.locator('.dcard').evaluate((e) => [...e.querySelectorAll('b, p, .d-sc')].filter((x) => !x.parentElement.closest('.d-sc, p')).map((x) => x.textContent.trim()).filter(Boolean)), press = (page, name) => page.getByRole('button', { name, exact: true }).click();
  const plates = (page) => page.$$eval('.stage .lab', (all) => all.filter((e) => e.checkVisibility({ visibilityProperty: true })).map((e) => e.innerText.replace(/\s+/g, ' ').trim())), pick = async (page, k) => { await page.locator('.spots button').nth(k).focus(); await page.keyboard.press('Enter'); };
  const lit = (t) => { const G = { n: 0, windows: 0, pt(...a) { this.n++; if (a[4] === 26) this.windows++; }, ln() {}, tri() {} }; for (const _ of scene().build(G, T.picture(t))); return G.windows; };
  const TEST = [
    ['one pool', ONE, 1, '240 are full, 0 half and 0 empty', ['The only pool has 100% · tap its house', 'There is only one.', 'SupportXMR is the only pool that is known here, so there are no two that could join.', '100% in one hand'], '1 pool has more than half of these 240 blocks by itself'],
    ['five', FIVE, 5, '140 are full, 100 half and 0 empty', ['The tallest has 29% · tap a house', 'More than half.', 'Kryptex and P2Pool together found 122 of the last 240 blocks. But P2Pool has no owner who could agree to it.', '50.8% together'], '3 pools would have to join to have more than half of these 240 blocks'],
    ['twenty', TWENTY, 10, '103 are full, 91 half and 46 empty', ['The largest pool has 10% · tap a house', 'Not half yet.', 'Pool 1 and Pool 2 together found 46 of the last 240 blocks. It would take seven of them.', '19% in one hand'], '7 pools would have to join to have more than half of these 240 blocks'],
  ];
  await Promise.all(TEST.map(async ([name, blocks, houses, marks, says, half]) => {
    const page = await open({ still: true, feeds: on(blocks) });
    await ready(page);
    await until(page.waitForFunction((n) => document.querySelector('.chip.on') && document.querySelectorAll('.spots button').length === n, houses, { timeout: 10_000 }));
    const labels = await plates(page), n = labels.filter((t) => t !== 'half of all blocks').map((t) => Number(/ (\d+)$/.exec(t)?.[1])), first = await card(page), windows = lit(town(blocks)), grains = await page.locator('.wrap .cv').first().getAttribute('aria-label');
    await press(page, 'The two largest join');
    const join = await card(page), all = (await page.locator('.big3').innerText()).replace(/\s+/g, ' ');
    R.ok(n.length === houses && sum(n) === 240 && windows === 240 && grains.endsWith(`${marks}.`), `${name}: ${houses} house${houses > 1 ? 's' : ''} with ${windows} windows for 240 blocks, of which ${marks}`, `${labels.join(', ')} · ${windows} · ${grains}`);
    R.ok([first.at(-1), ...join].join(' | ') === says.join(' | ') && all === half, `${name}: “${says[1]} ${says[2]}”, and ${half}`, `${[first.at(-1), ...join].join(' | ')} · ${all}`);
    if (houses === 10) {
      await pick(page, 8);
      const shared = await card(page), ear = await page.locator('.spots button').nth(8).getAttribute('aria-label');
      await pick(page, 9);
      const nobody = await card(page), names = small.map((_, i) => `Pool ${i + 9}`);
      R.ok(shared[0] === 'Twelve pools in one house.' && small.every((k, i) => new RegExp(`${names[i]} ${k}(,| and|\\.)`).test(shared[1])) && names.every((s) => ear.includes(s)) && shared[1].endsWith('57 of the last 240 blocks, 31 proven by a key and 26 only named on a website.') && labels.includes('12 small pools 57'), 'there are more pools than places, so the twelve smallest share one house, and all of them are named', shared.join(' | '));
      R.ok(nobody.join(' | ') === 'Not known. | Nobody has said that 40 of these are his. That is as it should be: a block doesn’t have to name its finder. Four are claimed by more than one pool. Two have the form that P2Pool builds, but the proof isn’t there yet. | 19% · tap another house' && !/\bsolo\b/i.test(await page.locator('main').innerText()), 'of the blocks of which nothing is known it says that, and never that somebody mined them solo', nobody.join(' | '));
    }
    await page.context().close();
  }));

  // the picture stands, and it is that of 26 Dec 2026. The last blocks are others
  {
    const page = await open({ reducedMotion: 'reduce', feeds: on(FIVE) }), S = scene(), q = T.picture(T.FIRST);
    await until(page.waitForFunction(() => document.querySelector('.dcard')?.textContent.includes('are below') && document.querySelector('.stage .lab')?.checkVisibility(), null, { timeout: 10_000 }));
    const says = (await card(page)).join(' '), chips = await page.locator('.chips').innerText(), past = await page.locator('.play').evaluate((e) => 'past' in e.dataset), names = await plates(page), below = [await page.locator('.wrap .cv').first().getAttribute('aria-label'), (await page.locator('.big3').innerText()).replace(/\s+/g, ' '), await page.locator('.wrap').first().innerText()].join(' ');
    R.ok(says === 'A window for each block. The more blocks a pool finds, the taller its house. These are 240 blocks of 26 Dec 2026. The last 240 blocks are below. The tallest has 31% · tap a house' && /^blocks of 26 dec 2026\s+still picture$/i.test(chips) && !past && names.join() === theirs.houses.map((d) => `${d[0]} ${d[1]}`).join() && ['140 are full, 100 half and 0 empty', '3 pools would have to join', 'The last 240 blocks in the order'].every((s) => below.includes(s)),
      'with reduced motion the picture, its names, their figures and the card are all of 26 Dec 2026, it is not dimmed, and the last blocks are below', [says, chips, past, names, below.slice(0, 300)].join(' · '));
    // what stands there is the still, 1600 by 900, as large as it takes to cover the stage
    const [w, h] = await page.locator('.stage').evaluate((e) => [e.clientWidth, e.clientHeight]), lens = camMat(S.state({ t: S.still, w: 1600, h: 900, scroll: 0, moving: false, project: () => null }, new Float32Array(64), {}, q).cam, 1600, 900), wide = Math.max(w / 1600, h / 900), hung = await page.$$eval('.stage .lab', (all) => all.map((e) => { const b = e.getBoundingClientRect(), s = e.closest('.stage').getBoundingClientRect(); return [b.left + b.width / 2 - s.left, b.bottom - s.top]; }));
    const off = hung.map(([x, y], i) => { const [a, b] = lens.proj(...T.over(q, i)); return Math.round(Math.hypot(x - w / 2 - (a - 800) * wide, y - h / 2 - (b - 450) * wide)); });
    const under = () => page.evaluate(() => { const c = document.querySelector('.dcard').getBoundingClientRect(); return [...document.querySelectorAll('.stage .lab')].filter((e) => { const b = e.getBoundingClientRect(); return b.left < c.right && b.bottom > c.top; }).map((e) => e.textContent); }), alone = await under();
    await press(page, 'The two largest join');
    const joined = [(await card(page)).join(' ').includes('shows them side by side'), ...await under()];
    R.ok(off.length === 10 && off.every((d) => d < 3) && !alone.length && joined.join() === 'true', 'there each name hangs over the house of its pool, and none is under the card, with two in one neither', `${off.join()} · ${alone.join()} · ${joined.join()}`);
    await page.context().close();
  }

  // names of two lines, for towns as they are now, for much other ones, for many pools and for blocks of which little is known: with the camera of the scene, as wide as a letter can be
  {
    const normal = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r()), draw = (of) => { const all = sum(of.map((x) => x[1])); return T.build(Array.from({ length: 240 }, (_, i) => { let u = r() * all, k = 0; while (k < of.length - 1 && (u -= of[k][1]) > 0) k++; return [i + 1, of[k][0], of[k][0] ? 'claimed' : 'nobody']; })); };
    const NOW = [['SupportXMR', 75], ['Kryptex', 50], ['Nanopool', 42], ['HashVault', 25], ['P2Pool', 18], ['C3Pool', 11], ['MoneroOcean', 8], ['HeroMiners', 2.5], ['SkyPool', 2], ['xmrpool.eu', 1], [null, 14]], kinds = [() => NOW.map(([k, n]) => [k, n * Math.exp(0.25 * normal())]), () => NOW.map(([k, n]) => [k, n * Math.exp(0.9 * normal())]), () => [...'ABCDEFGHIJKLMNOPQRST'].map((c) => [`Pool of ${c}`, Math.exp(0.7 * normal())]).concat([[null, 2]]), () => NOW.map(([k, n]) => [k, k ? n * Math.exp(0.9 * normal()) : 1200])];
    const run = [], raised = [], words = [];
    let crowded = 0, shown = 0;
    for (let k = 0; k < 600; k++) for (const join of [0, 1]) for (const [w, h] of [[1440, 810], [1760, 900]]) {
      const t = k ? draw(kinds[k % 4]()) : T.FIRST, q = T.picture(t), S = scene(), a = new Float32Array(64);
      let lens = null;
      // the second picture knows where the first one put things
      for (const _ of [1, 2]) lens = camMat(S.state({ t: k * 7.3, w, h, scroll: 0, moving: false, project: (p) => lens?.proj(...p) ?? null }, a, { join }, q).cam, w, h);
      const box = (at, i) => { const [x, y] = lens.proj(...at), half = T.plate(t.houses[i]).length * 3.9; return [x - half, y - 35, x + half, y]; }, free = (i) => T.over(q, i, i === 1 ? join : 0), boxes = (of) => t.houses.map((_, i) => (join && !i ? null : of(i))).map((at, i) => at && box(at, i)).filter(Boolean), touch = (all) => all.some((a, i) => all.some((b, j) => j < i && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]));
      const hung = boxes((i) => S.places[`h${i}`]()), line = S.places.half(), top = lens.proj(470, t.line[join], 46)[1];
      if (touch(boxes(free))) crowded++;
      if (touch(hung) || hung.some((b) => b[1] < 0 || (b[0] < 352 && b[1] < 216))) run.push(`${T.plate(t.houses[0])}: ${count(t)} at ${w}${join ? ', two in one' : ''}`);
      if (!k && t.houses.some((_, i) => !(join && !i) && S.places[`h${i}`]()[1] - free(i)[1] > 1.5)) raised.push(`${w}${join ? ', two in one' : ''}`);
      if (line ? lens.proj(...line)[1] < 65 : top > 67) words.push(`${count(t)} at ${w}: ${top.toFixed()}`);
      shown += +!!line;
    }
    R.ok(crowded > 600 && !run.length && !raised.length, `no name over a house runs into another, into the title or out of the picture: two of them would in ${crowded} of 2,400 pictures, and there the one of the taller house is raised. With the blocks of 26 Dec 2026 each hangs as in the mockup`, `${crowded} · ${run.length}: ${run.slice(0, 3).join(' · ')} · raised at ${raised.join()}`);
    R.ok(!words.length && shown > 600 && shown < 2400, `“half of all blocks” stands at its line in ${shown} of them, and in none where the edge of the stage would cut it`, `${shown} · ${words.length}: ${words.slice(0, 3).join(' · ')}`);
  }

  // the first answer is on its way, then it comes, and then the list stands still
  {
    let held, answers = feeds;
    const asked = new Promise((on) => { held = on; }), page = await open({ still: true, feeds: (url) => answers(url), before: async (p) => { await p.addInitScript(() => { window.__XMR_TIER_MS__ = { record: 400 }; }); await p.route(/src=blockattr/, (r) => held(r), { times: 1 }); } });
    await ready(page);
    const chip = () => page.locator('.chips > :first-child').evaluate((e) => `${e.textContent}${e.matches('.on') ? ', lit' : ''}`), says = (text) => until(page.waitForFunction((t) => document.querySelector('.dcard').textContent.includes(t), text, { timeout: 10_000 }));
    const first = await chip(), states = [await card(page)], route = await Promise.race([asked, page.waitForTimeout(10_000)]);
    for (let k = 0; k < 10; k++) { await pick(page, k); states.push(await card(page)); }
    await press(page, 'The two largest join');
    states.push(await card(page));
    await press(page, 'As it is');
    await route?.fulfill({ json: feeds(new URL(route.request().url())) });
    const came = [await says('These are the last 240'), await chip(), !(await card(page))[1].includes('on their way')], hours = Date.now() - 3 * 36e5, day = new Date(hours).toUTCString().slice(5, 16).replace(/^0/, '');
    answers = on(mockup, { at: hours });
    const stood = [await says(`These are 240 blocks up to ${day}`), await chip()];
    R.ok(first === 'The last 240 blocks' && new Set(states.map((x) => x[0])).size === 12 && states.every(([, x]) => /(These are 240 blocks of 26 Dec 2026\. The last ones are on their way|The blocks are of 26 Dec 2026, until the last ones come)\.$/.test(x)) && came.join() === 'true,The last 240 blocks, lit,true' && stood.join() === `true,Blocks up to ${day}`, 'the chip is lit only when these are the last 240 blocks: until the first answer all 12 states of the card say that they are of 26 Dec 2026, and where the list stands still the chip says of which day they are', [[first], ...states, came, stood].map((x) => x.join(' · ')).join('\n     '));
    await page.context().close();
  }

  // the feed is silent, then answers, then falls silent again. `light`: how much of it the middle of the picture gives
  let answers = null;
  const page = await open({ feeds: (url) => answers?.(url), before: (p) => p.addInitScript(() => { window.__XMR_TIER_MS__ = { record: 400 }; window.__later = 0; const real = Date.now; Date.now = () => real() + window.__later; }) });
  const light = () => page.evaluate(() => { const c = document.querySelector('.stage canvas'), d = Object.assign(document.createElement('canvas'), { width: 32, height: 32 }).getContext('2d'); d.drawImage(c, c.width * 0.44, c.height * 0.2, c.width * 0.24, c.height * 0.5, 0, 0, 32, 32); return d.getImageData(0, 0, 32, 32).data.reduce((s, v, i) => s + (i % 4 === 3 ? 0 : v), 0) / 3072; });
  const rest = async () => { let v = await light(); for (let i = 0, calm = 0; i < 60 && calm < 3; i++) { await page.waitForTimeout(200); const w = await light(); calm = Math.abs(w - v) < 0.02 * v ? calm + 1 : 0; v = w; } return v; }, lab = (n) => until(page.waitForFunction((n) => document.querySelectorAll('.spots button').length === n, n, { timeout: 10_000 }));
  await page.waitForSelector('.stage canvas.on', { timeout: 60_000 });
  await until(page.waitForFunction(() => /dark/.test(document.querySelector('.dcard b').textContent)));
  const dark = await card(page), names = await plates(page), picks = await page.locator('.spots button').count(), big = await page.locator('.big3 b').innerText(), low = await rest();
  answers = feeds;
  const lamps = await lab(10), high = await rest(), back = await card(page);
  answers = on(NEAR);
  const apart = () => until(page.waitForFunction(() => { const all = [...document.querySelectorAll('.stage .lab')].filter((e) => e.checkVisibility({ visibilityProperty: true })).map((e) => e.getBoundingClientRect()); return all.length > 8 && !all.some((a, i) => all.some((b, j) => j < i && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)); }, null, { timeout: 10_000 }));
  const room = [await until(page.waitForFunction(() => document.querySelector('.stage').textContent.includes('HeroMiners5'), null, { timeout: 10_000 })), await apart()];
  await press(page, 'The two largest join');
  room.push(await until(page.waitForFunction(() => !document.querySelector('.stage .lab').checkVisibility({ visibilityProperty: true }), null, { timeout: 20_000 })), await apart());
  R.ok(room.every(Boolean), 'on the page, too, no two names touch each other where the neighbours are nearly of one height, side by side and with two in one', room.join());
  await press(page, 'As it is');
  // no answer is on its way any more, and then the clock goes on
  const refused = () => page.waitForResponse((r) => r.url().includes('blockattr') && r.status() === 503), later = (s) => page.evaluate((s) => { window.__later = s * 1000; }, s);
  answers = null;
  await refused();
  await later(460);
  await refused();
  await refused();
  const holds = await page.locator('.spots button').count();
  await later(500);
  const out = await lab(0);
  R.ok(dark.length === 2 && /^[A-Z][^.]*\.$/.test(dark[0]) && dark[1] === 'The tallest has —' && !names.length && !picks && big === '—' && !/\d/.test(dark.join('')), 'a silent feed leaves the town dark with one sentence, and with no name and no figure', `${dark.join(' | ')} · ${names.join()} · ${picks} · ${big}`);
  R.ok(lamps && high > 1.7 * low && back[1].includes('These are the last 240') && holds === 10 && out, `when it answers the lights go on (${low.toFixed(1)} → ${high.toFixed(1)}), and eight minutes after its last answer the town is dark again`, `${lamps} · ${back.join(' | ')} · ${holds} · ${out}`);
  await page.context().close();
}
