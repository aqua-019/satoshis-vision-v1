/** What only the Eternal hearth has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
import { readFileSync } from 'node:fs';
import { points } from '../skyline/points.mjs';

/* ── answers of the site ── */

const FIELDS = ['height', 'timestamp', 'seen', 'weight', 'txs', 'reward', 'difficulty'];
/** What /api/feeds?src=blockrecord says of blocks that were paid so many XMR, the oldest first. */
const record = (paid, at = Date.now()) => ({ source: 'blockrecord', status: 'live', updatedAt: new Date(at).toISOString(), fields: FIELDS, rows: paid.map((xmr, i) => [3_835_733 + i, 1_798_243_081, 1_798_243_091, 106_619, 40, Math.round(xmr * 1e12), 797_639_266_153]) });
/** What /api/xmr/emission says when there are so many XMR. */
const chain = (xmr) => ({ current_height: 3_836_452, current_supply_xmr: xmr, tail_emission_started_height: 2_641_623, block_reward_current: 0.6 });
const on = (xmr, paid) => (url) => (url.pathname === '/api/xmr/emission' ? chain(xmr) : url.searchParams.get('src') === 'blockrecord' ? record(paid) : null);
/** What the gate sees: the coins and the fees of the mockup, as if they were those of now. */
export const feeds = on(18_850_335, Array.from({ length: 720 }, (_, i) => 0.6 + 0.0176 * (i % 2)));

/** What the mockup counts with. */
const HE = new Function(`return ${/const HE=(\{.*?\});/.exec(readFileSync(new URL('../../../../../docs/v7-mockups/pages/src/sims/92-hearth.js', import.meta.url), 'utf8'))[1]}`)();

/** The block that a year ended with, 2014 first, and when it was found: read from the chain on 27 Dec 2026. */
const ENDS = [
  [372377, 1420071093], [892862, 1451606070], [1213860, 1483228773], [1477201, 1514765258], [1738923, 1546300902], [2001313, 1577836637],
  [2264582, 1609459058], [2527313, 1640995019], [2789761, 1672530551], [3051990, 1704067003], [3315378, 1735689295], [3577875, 1767224939],
];

export default async function check({ R, open, load, mock, until, ready }) {
  const C = await load('coins.ts'), F = await load('fire.ts'), facts = await load('facts.ts'), { default: scene } = await load('scene.ts');
  const now = (xmr) => ({ xmr, day: null }), paid = (xmr, blocks = 720, day = null) => ({ xmr, blocks, day }), words = (s) => [s.head, s.text, s.fig.join('')].join(' | '), sum = (a) => a.reduce((x, y) => x + y, 0);

  /* the rule */

  const theirs = await mock.evaluate(() => {
    App.go('hearth');
    const root = App.cur.root, card = () => [...root.querySelectorAll('.dcard :is(b, p, .d-sc)')].filter((x) => !x.parentElement.closest('.d-sc, p')).map((x) => x.textContent.trim()).join(' | ');
    const years = root.querySelector('#he-s'), fed = Array.from({ length: 201 }, (_, y) => { years.value = y; years.dispatchEvent(new Event('input')); return card(); });
    root.querySelectorAll('[data-he]')[1].click();
    return { fed, out: card() };
  });
  const mine = [C.YEAR, F.FEES.xmr, ...facts.years.xmr], said = Array.from({ length: 201 }, (_, y) => words(F.card(now(HE.now), paid(HE.fee), y, true))), other = said.flatMap((t, y) => (t === theirs.fed[y] ? [] : [`${y}: ${t}\n     ${theirs.fed[y]}`]));
  R.ok(JSON.stringify(mine) === JSON.stringify([HE.yr, HE.fee, ...HE.Y.slice(0, 12)]) && C.BLOCK === 0.6 && C.BLOCK * 720 === 432 && C.YEAR === 157_788, `it counts with the mockup's numbers: ${C.BLOCK} XMR a block, ${C.BLOCK * 720} a day and ${C.YEAR} a year, and ${F.FEES.xmr} XMR a block in fees on ${F.FEES.day}`, `${mine}\n     ${JSON.stringify(HE)}`);
  R.ok(!other.length && words(F.card(now(HE.now), paid(HE.fee), 0, false)) === theirs.out, `the card says the mockup's words in every one of 201 years, from “${said[0].split(' | ')[2]}” to “${said[200].split(' | ')[2]}”, and when the fire is out`, `${other.slice(0, 3).join('\n     ')}\n     ${words(F.card(now(HE.now), paid(HE.fee), 0, false))}\n     ${theirs.out}`);
  const p = await points({ load, mock }, 'hearth');
  R.ok(p.mine === p.theirs, `the picture has the mockup's points, one by one: ${p.G.n}`, `${p.mine}\n     ${p.theirs}`);

  // Monero's own rule: a part of what is not made yet, and never less than 0.3 XMR a minute. A block took one minute until 1,009,827, and two since then
  let made = 0n;
  const at = [], off = (a, b) => Math.abs(a / b - 1);
  for (let h = 0, k = 0; k < ENDS.length; h++) {
    const two = h >= 1_009_827, part = ((1n << 64n) - 1n - made) >> (two ? 19n : 20n), low = two ? 600_000_000_000n : 300_000_000_000n;
    made += part > low ? part : low;
    if (h === ENDS[k][0]) { at.push(Number(made) / 1e12); k++; }
  }
  const each = facts.years.xmr.map((n, i) => off(n, at[i] - (at[i - 1] ?? 0))), turn = ENDS.map(([, t], i) => Math.abs(t - Date.UTC(2015 + i) / 1000) / 60);
  R.ok(off(C.BEFORE, at[11]) < 0.001 && Math.max(...each) < 0.001 && Math.max(...turn) < 12, `the twelve years add up to ${C.BEFORE} XMR. Monero's own formula gives ${at[11].toFixed(0)} at block ${ENDS[11][0]}, the last of 2025, and in no year is it a thousandth more or less`, `${each.map((x) => x.toFixed(6))} · ${turn.map((x) => x.toFixed(1))} minutes`);

  // the mockup's coins of 26 Dec 2026 are the formula's, as if a block had never been paid less for being large. On the chain the floor came with FLOOR
  const least = Number((1n << 64n) - 1n - (600_000_000_000n << 19n)) / 1e12, had = least + C.BLOCK * (3_836_451 - F.FLOOR.height + 1);
  R.ok(Math.abs(C.COINS.xmr - had) < 1 && HE.now - C.COINS.xmr === 1266 && new Date(facts.coins.day).toUTCString().slice(5, 16) === C.COINS.day, `until the chain answers it counts with what it had on ${C.COINS.day}: ${least.toFixed(0)} XMR when a block came to ${C.BLOCK}, and that with each of ${3_836_451 - F.FLOOR.height + 1} since then, ${C.COINS.xmr}. The mockup has ${HE.now - C.COINS.xmr} more`, `${C.COINS.xmr} · ${had}`);

  // the new coins of a year against all that there are at its end
  const full = F.columns(HE.now).of.map((n, i) => (i === 12 ? C.YEAR : n)), part = full.map((n, i) => n / sum(full.slice(0, i + 1))), later = Array.from({ length: 201 }, (_, y) => F.share(HE.now, y)), falls = (a) => a.every((x, i) => !i || x < a[i - 1]);
  R.ok(falls(part) && falls(later) && later.every((x, y) => off(x, C.YEAR / (HE.now + 157_788 * y)) < 1e-12), `the share of new coins falls every year: from ${(100 * part[1]).toFixed(0)}% in 2015 to ${(100 * part[12]).toFixed(2)}% in 2026, and to ${(100 * later[200]).toFixed(2)}% after 200 years`, `${part.map((x) => x.toFixed(5))}`);
  const [here, eve, next, far] = [HE.now, C.BEFORE + C.YEAR - 1, C.BEFORE + C.YEAR + 5000, C.BEFORE + 3.5 * C.YEAR].map((n) => F.columns(n));
  R.ok([here, eve, next, far].every((c) => c.of.length === 47 && c.of.slice(0, 12).join() === facts.years.xmr.join() && c.of.every((n, i) => i < 12 || 2014 + i === c.year || n === C.YEAR)) && here.year === 2026 && here.of[12] === 155_148 && eve.of[12] === C.YEAR - 1 && next.year === 2027 && next.of[13] === 5000 && far.year === 2029 && far.of[15] === C.YEAR / 2, `this year's column is what the chain has above the twelve: ${here.of[12]} XMR with the mockup's coins. After New Year it is ${C.YEAR}, and the next one begins`, [here, eve, next, far].map((c) => `${c.year}: ${c.of.slice(11, 17)}`).join(' · '));

  const see = (set) => { const a = new Float32Array(64), S = scene(); S.state({ t: 8, w: 1440, h: 900, scroll: 0, moving: false, project: () => null }, a, set, undefined); return [a[0], a[1]]; }, sizes = [0, 1, 50, 100, 200].map((y) => see({ fed: 1, heap: F.heap(HE.now, y), years: y })), out = see({ fed: 0, heap: F.heap(HE.now, 0), years: 0 });
  R.ok(sizes.every(([fire, heap], i) => fire === 1 && (!i || heap > sizes[i - 1][1])) && Math.abs(sizes[4][1] - 1) < 1e-6 && Math.abs(sizes[0][1] ** 2 - HE.now / (HE.now + 200 * HE.yr)) < 1e-6 && out[0] < 0.05 && out[1] === sizes[0][1], `the fire keeps its size, and the heap grows with the coins: from ${(100 * sizes[0][1]).toFixed(0)} to 100 parts of its width in 200 years`, `${sizes.join(' · ')} · ${out}`);

  /* the fees */

  const FEE = [
    [paid(0.0088), 'The fire goes out. | Only the fees would be left for the miners. They guard the chain, and few would do it for that. | A block would pay 0.009 XMR instead of 0.609', '0.009', 'the last 720 blocks'],
    [paid(0, 5), 'The fire goes out. | Only the fees would be left for the miners, and in the last 5 blocks there were none. They guard the chain, and few would do it for that. | A block would pay nothing instead of 0.600 XMR', '0', 'the last 5 blocks'],
    [paid(0.0002, 1), 'The fire goes out. | Only the fees would be left for the miners. They guard the chain, and few would do it for that. | A block would pay under 0.001 XMR instead of 0.600', 'under 0.001', 'the last block'],
    [paid(0.0085, 1, '5 Jan 2027'), 'The fire goes out. | Only the fees would be left for the miners. They guard the chain, and few would do it for that. | A block would pay 0.009 XMR instead of 0.609', '0.009', 'the block up to 5 Jan 2027'],
    [paid(0.7), 'The fire goes out. | Only the fees would be left for the miners. They guard the chain, and fewer would do it for less. | A block would pay 0.700 XMR instead of 1.300', '0.700', 'the last 720 blocks'],
  ].map(([fee, card, amount, which]) => [[words(F.card(now(HE.now), fee, 0, false)), F.amount(fee.xmr), F.which(fee)].join(' · '), [card, amount, which].join(' · ')]);
  R.ok(FEE.every(([a, b]) => a === b), 'what a block would pay without new coins is said right for no fees, for hardly any, for one block and for more than the new coins', FEE.filter(([a, b]) => a !== b).map((x) => x.join('\n     ')).join('\n     '));
  const t = Date.UTC(2027, 0, 5, 6), late = F.readFees(record([0.61, 0.63, 0.65], t - 80 * 60e3), t), old = F.readFees(record([0.61, 0.63, 0.65], t - 100 * 60e3), t), bad = [null, {}, record([]), { ...record([0.6]), fields: ['height'] }, { ...record([0.6]), updatedAt: 'soon' }, { ...record([0.6]), rows: [[1, 2], null] }].map((a) => F.readFees(a, t)), none = [null, {}, chain('18850335'), chain(NaN), chain(18_600_000), chain(18.85e18)].map((a) => C.readCoins(a));
  R.ok(Math.abs(late?.xmr - 0.03) < 1e-9 && late.blocks === 3 && late.day === null && old?.day === '5 Jan 2027' && bad.every((x) => x === null) && F.readFees(record([0.59]), t)?.xmr === 0 && none.every((x) => x === null) && C.readCoins(chain(19e6))?.xmr === 19e6, 'the fees are the mean above 0.6 XMR of the blocks that the site has, a list that stands still says up to which day it goes, and an answer that makes no sense is none', JSON.stringify([late, old, bad, none]));

  /* the page */

  const card = (page) => page.locator('.dcard').evaluate((e) => [...e.querySelectorAll('b, p, .d-sc')].filter((x) => !x.parentElement.closest('.d-sc, p')).map((x) => x.textContent.trim()).filter(Boolean)), press = (page, name) => page.getByRole('button', { name, exact: true }).click();
  const plate = (page) => page.$$eval('.stage .lab', (all) => all.filter((e) => e.checkVisibility()).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).join()), column = (page) => page.locator('.three > div').first().innerText();
  await Promise.all([
    async () => { // the chain answers
      const page = await open({ still: true, feeds: on(19_500_000, [0.61, 0.612, 0.6149]) });
      await ready(page);
      await until(page.waitForFunction(() => !document.querySelector('main').innerText.includes('26 Dec 2026'), null, { timeout: 10_000 }));
      const first = (await card(page)).join(' | '), label = await plate(page);
      await press(page, 'Never fed again');
      const cold = (await card(page)).join(' | '), gone = await plate(page), fees = await column(page), text = await page.locator('main').innerText(), link = page.locator('main a[href="/live/mempool?block=2641623"]'), says = [await link.innerText(), await link.getAttribute('aria-label')].join(' · ');
      await page.getByLabel('Years from now').focus();
      await page.keyboard.press('ArrowRight');
      const again = (await card(page)).join(' | '), pressed = await page.locator('.dock [aria-pressed="true"]').innerText();
      R.ok(first.endsWith('all the coins so far. | 19.5 million XMR · 0.81% new a year') && cold.endsWith('A block would pay 0.012 XMR instead of 0.612') && /^0\.012 XMR\s/.test(fees) && fees.includes('on average in the last 3 blocks,') && !text.includes('26 Dec 2026'), 'it counts from what the chain has now, and from the fees of the last blocks', `${first}\n     ${cold}\n     ${fees}`);
      R.ok(label === 'the next block 0.6 XMR' && !gone && again.startsWith('In 1 year. | ') && pressed === 'Fed for ever', 'when the fire is out there is no next block, and whoever moves the years on feeds it again', `${label} · ${gone} · ${again} · ${pressed}`);
      const cited = [...Object.values(facts).filter((x) => x?.href), F.FLOOR];
      R.ok(says === '9 June 2022 · 9 June 2022, block 2,641,623' && F.FLOOR.height === 2_641_623 && cited.length === 4, `it has ${cited.length} fixed facts with a day and a link. One goes to block ${F.FLOOR.height}, the first with 0.6 XMR and not more`, says);
      await page.context().close();
    },
    async () => { // nobody answers, and later on the chain does
      let answers = null, asked = 0;
      const page = await open({ still: true, feeds: (url) => { if (url.pathname === '/api/xmr/emission') asked++; return answers?.(url); }, before: (p) => p.addInitScript(() => { window.__XMR_TIER_MS__ = { record: 400 }; }) });
      await ready(page);
      await until(page.waitForResponse((r) => r.url().includes('/api/xmr/emission') && r.status() === 503));
      const coins = (await card(page)).join(' | '), below = await column(page);
      await press(page, 'Never fed again');
      const fees = (await card(page)).join(' | ');
      await press(page, 'Fed for ever');
      R.ok(coins.endsWith('all the coins so far. | The coins are counted from those of 26 Dec 2026. | 18.8 million XMR · 0.84% new a year') && fees.endsWith('| The fees are those of 26 Dec 2026. | A block would pay 0.009 XMR instead of 0.609') && below.includes('on average in the 720 blocks up to 26 Dec 2026,'), 'a silent feed does not stop it: it runs on with the coins and the fees of 26 Dec 2026, and names that day', `${coins}\n     ${fees}\n     ${below}`);
      answers = feeds;
      const day = await until(page.waitForFunction(() => !document.querySelector('main').innerText.includes('26 Dec 2026'), null, { timeout: 10_000 })), then = asked;
      await page.waitForTimeout(1600);
      R.ok(day && then > 1 && asked === then, `it asks again until there is an answer, and then no more (${then} times)`, `${day} · ${then} · ${asked}`);
      await page.context().close();
    },
    async () => { // the picture stands
      const page = await open({ reducedMotion: 'reduce' }), line = 'The picture stands still and shows the fire as it is now.';
      await ready(page);
      const first = (await card(page)).join(' ');
      await press(page, 'Never fed again');
      const cold = (await card(page)).join(' ');
      R.ok(!first.includes(line) && cold.includes(line), 'with reduced motion the words go on, and it says that the picture does not', `${first}\n     ${cold}`);
      await page.context().close();
    },
  ].map((f) => f()));
}
