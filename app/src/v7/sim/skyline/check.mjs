/** What only Skyline has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
import { readFileSync } from 'node:fs';
import { points } from './points.mjs';

/* ── answers of the feed ── */

const FIELDS = ['height', 'pool', 'evidence', 'wallet', 'outputs', 'tags', 'nonce', 'mm', 'rv'], CLAIMS = ['height', 'hash16', 'pool', 'how', 'at'];
const id = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
/** What /api/feeds?src=blockattr says when the blocks were found so, the oldest first: [the pool, how that is known]. */
const answer = (blocks, { from = 3_836_212, at = Date.now() } = {}) => {
  const of = (...how) => [...new Set(blocks.filter((b) => how.includes(b[1])).map((b) => b[0]))].map((name) => ({ id: id(name), name, site: `${id(name)}.example` }));
  return {
    source: 'blockattr', status: 'live', updatedAt: new Date(at).toISOString(), fields: FIELDS, registry: of('viewkey'),
    rows: blocks.map(([name, how], i) => [from + i, how === 'viewkey' ? id(name) : how === 'shape' ? 'p2pool' : null, ['viewkey', 'shape'].includes(how) ? how : null, null, 1, '1.2', 17, 0, 1]),
    claims: {
      status: 'live', updatedAt: new Date(at).toISOString(), fields: CLAIMS, pools: of('list', 'sidechain'),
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

export default async function check({ R, open, load, mock, until, ready }) {
  const T = await load('town.ts'), W = await load('../../../moneromempool/who.ts'), { default: scene } = await load('scene.ts'), now = Date.now(), town = (blocks) => T.read(answer(blocks), now);
  const count = (t) => t.houses.map((h) => `${T.plate(h)} ${h.n}`).join(', '), sum = (a) => a.reduce((x, y) => x + y, 0);

  /* the rule */

  const theirs = await mock.evaluate(() => { const A = App.pages.skyline; A.count(); A.build(Geo(A.cap)); return { n: A.N, level: A.LV, houses: A.H.map(([x, h, z, k, n]) => [PLS_NAME(k), n, x, h, z]) }; function PLS_NAME(k) { return document.querySelectorAll('#sk-l > .lab')[A_INDEX(k)].firstChild.data; } function A_INDEX(k) { return App.pages.skyline.L.findIndex((e) => e[0] === k); } });
  const same = [T.FIRST, town(mockup)].every((t) => t.level === theirs.level && t.blocks.length === theirs.n && JSON.stringify(t.houses.map((h) => [T.plate(h), h.n, h.x, h.h, h.z])) === JSON.stringify(theirs.houses)), two = T.FIRST.pools[0].n + T.FIRST.pools[1].n;
  R.ok(same && theirs.houses.length === 10, `the blocks of 26 Dec 2026 give the ten houses of the mockup, each at its place and as tall: ${count(T.FIRST)}`, `${count(town(mockup))}\n     ${JSON.stringify(theirs.houses)}`);
  R.ok(two === 121 && T.part(two, 240) === '50.4%' && T.need(T.FIRST) === 2, `the two tallest have ${two} of 240, ${T.part(two, 240)}, so ${T.need(T.FIRST)} would have to join to have more than half`);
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
    const blocks = Array.from({ length: all }, (_, i) => (pools && i < Math.ceil(known * all) ? [flat > 2 && i % 2 ? 'P2Pool' : `Pool ${String.fromCharCode(65 + Math.floor(pools * Math.pow(r(), flat)))}`, null] : [null, any('nobody', 'nobody', 'disputed', 'shape')])).map(([name, how]) => [name, name ? (name === 'P2Pool' ? 'sidechain' : name.charCodeAt(5) % 2 ? 'list' : 'viewkey') : how]);
    const t = town(blocks), by = {};
    for (const [name] of blocks) if (name) by[name] = (by[name] ?? 0) + 1;
    const sizes = Object.values(by).sort((a, b) => b - a), pair = (sizes[0] ?? 0) + (sizes[1] ?? 0), free = all - sum(sizes);
    let m = 0, got = 0;
    while (m < sizes.length && got <= all / 2) got += sizes[m++];
    const needed = got > all / 2 ? m : 0, joined = T.card(t, -1, true), [big, what] = T.halves(t), says = [T.card(t, -1, false), joined, ...t.houses.map((_, i) => T.card(t, i, false))], text = [...says.map((s) => `${s.head} ${s.text} ${s.fig.join('')}`), `${big} ${what}`].join('\n');
    const bad = (is, why) => { seen[why] = true; if (!is) wrong.push(`${why}: ${all} blocks, ${JSON.stringify(sizes)} · ${text.slice(0, 300)}`); };
    const pc = (s) => Number(/([\d.]+)%/.exec(s.fig[1])?.[1]), v = (100 * pair) / all;
    bad(sum(t.houses.map((h) => h.n)) === all && t.houses.length <= 10 && t.houses.length === Math.min(10, sizes.length + (free ? 1 : 0)), 'the houses hold all blocks, and are ten at most');
    const shared = t.houses.find((h) => h.pools.length > 1), alone = t.houses.filter((h) => h.pools.length === 1);
    bad(!shared || (alone.every((h) => shared.pools.every((q) => q.n <= h.n)) && shared.pools.every((q) => T.card(t, t.houses.indexOf(shared), false).text.includes(`${q.name} ${q.n}`)) && shared.pools.length + alone.length === sizes.length), 'the smallest share one, and all of them are named');
    if (sizes.length > 1) {
      bad(joined.head === (2 * pair > all ? 'More than half.' : 2 * pair === all ? 'Exactly half.' : 'Not half yet.') && joined.text.includes(`together found ${pair} of the last ${all} blocks`) && Math.abs(pc(joined) - v) <= 0.5 && (!(v > 48 && v < 52 && v !== 50) || /\d\.\d%/.test(joined.fig[1])), 'more than half is said only when it is, and near it with a decimal');
      bad(joined.text.includes('P2Pool has no owner') === [...Object.entries(by)].sort((a, b) => b[1] - a[1] || t.pools.findIndex((q) => q.name === a[0]) - t.pools.findIndex((q) => q.name === b[0])).slice(0, 2).some(([n]) => n === 'P2Pool'), 'P2Pool cannot agree to anything');
    } else bad(!/together|half/i.test(joined.head + joined.text) && (sizes.length ? Math.abs(pc(joined) - 100 * sizes[0] / all) <= 0.5 : joined.fig[1] === '—'), 'one alone joins nobody');
    bad(big === (needed ? String(needed) : '—') && (needed ? (needed === 1) === what.startsWith('pool has') : /no more than half|no pool is known/.test(what)), 'how many have half');
    bad(!/undefined|NaN|null|\bsolo\b|\b1 (blocks|pools)\b|\b(one|1) (are|have|were)\b|\b(no|two|three|four|five|six|seven|eight|nine|ten|\d\d+) (is|has)\b|\.\.|  | \./i.test(text) && says.every((s) => /^[A-Z].*\.$/.test(s.head) && (!s.text || /^\S.*[.]$/.test(s.text))), 'whole sentences, one or many');
    towns++;
  }
  R.ok(!wrong.length && Object.keys(seen).length === 7, `${towns} towns of 1 to 240 blocks and no to twenty pools: ${Object.keys(seen).join('; ')}`, `${wrong.length}: ${wrong.slice(0, 3).join('\n     ')}`);

  const old = T.read(answer(FIVE, { at: Date.UTC(2027, 0, 5, 3) }), Date.UTC(2027, 0, 5, 6)), late = T.read(answer(FIVE, { at: Date.UTC(2027, 0, 5, 5) }), Date.UTC(2027, 0, 5, 6)), silent = [{ ...answer(FIVE), status: 'unavailable' }, { ...answer(FIVE), claims: { status: 'unavailable' } }, answer([]), null].map((a) => T.read(a, now));
  R.ok(T.card(old, -1, false).text.endsWith('These are 240 blocks up to 5 Jan 2027, about eight hours.') && T.card(old, 0, false).text.startsWith('70 of these 240 blocks.') && T.card(late, -1, false).text.endsWith('These are the last 240, about eight hours.') && silent.every((t) => t === null), 'blocks that nobody has added to for an hour and a half are not called the last ones, and a feed that says it is silent is taken at its word', T.card(old, -1, false).text);

  /* the page */

  const card = (page) => page.locator('.dcard').evaluate((e) => [...e.querySelectorAll('b, p, .d-sc')].filter((x) => !x.parentElement.closest('.d-sc, p')).map((x) => x.textContent.trim()).filter(Boolean)), press = (page, name) => page.getByRole('button', { name, exact: true }).click();
  const plates = (page) => page.$$eval('.stage .lab', (all) => all.filter((e) => e.checkVisibility({ visibilityProperty: true })).map((e) => e.innerText.replace(/\s+/g, ' ').trim())), pick = async (page, k) => { await page.locator('.spots button').nth(k).focus(); await page.keyboard.press('Enter'); };
  const lit = (t) => { const G = { n: 0, windows: 0, pt(...a) { this.n++; if (a[4] === 26) this.windows++; }, ln() {}, tri() {} }; for (const _ of scene().build(G, T.picture(t))); return G.windows; };
  const TEST = [
    ['one pool', ONE, 1, '240 are full, 0 half and 0 empty', ['The only pool has 100% · tap its house', 'There is only one.', 'SupportXMR is the only pool that is known here, so there are no two that could join.', '100% in one hand'], '1 pool has more than half of these 240 blocks by itself'],
    ['five', FIVE, 5, '140 are full, 100 half and 0 empty', ['The tallest has 29% · tap a house', 'More than half.', 'Kryptex and P2Pool together found 122 of the last 240 blocks. But P2Pool has no owner who could agree to it.', '50.8% together'], '2 pools would have to join to have more than half of these 240 blocks'],
    ['twenty', TWENTY, 10, '103 are full, 91 half and 46 empty', ['The largest pool has 10% · tap a house', 'Not half yet.', 'Pool 1 and Pool 2 together found 46 of the last 240 blocks. It would take seven of them.', '19% in one hand'], '7 pools would have to join to have more than half of these 240 blocks'],
  ];
  await Promise.all(TEST.map(async ([name, blocks, houses, marks, says, half]) => {
    const page = await open({ still: true, feeds: on(blocks) });
    await ready(page);
    await until(page.waitForFunction((n) => document.querySelectorAll('.spots button').length === n && document.querySelector('.d-sc').textContent, houses, { timeout: 10_000 }));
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

  // the picture stands, and its houses are not those of the feed
  const calm = async (blocks) => {
    const page = await open({ reducedMotion: 'reduce', feeds: on(blocks) });
    await until(page.waitForFunction((n) => document.querySelectorAll('.spots button').length === n && document.querySelector('.stage .lab').checkVisibility(), town(blocks).houses.length, { timeout: 10_000 }));
    const says = (await card(page)).join(' '), at = await page.$$eval('.stage .lab', (all) => Object.fromEntries(all.map((e) => { const b = e.getBoundingClientRect(); return [e.firstChild.data, [Math.round(b.left + b.width / 2), Math.round(b.bottom)]]; })));
    await page.context().close();
    return { says, at };
  };
  const [there, still] = await Promise.all([mockup, FIVE].map(calm)), hung = Object.keys(still.at);
  R.ok(still.says.includes('The picture is that of 26 Dec 2026.') && still.says.includes('The tallest has 29%'), 'with reduced motion the figures are the last ones, and it says that the picture is not', still.says);
  R.ok(hung.length === 6 && hung.every((k) => there.at[k]?.every((v, i) => Math.abs(v - still.at[k][i]) < 2)) && [mockup, ONE, FIVE, TWENTY].every((b) => new Set(T.seats(town(b))).size === town(b).houses.length), 'there each name hangs over the house that its pool has in the picture, and no two over one', `${JSON.stringify(still.at)}\n     ${JSON.stringify(there.at)}`);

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
