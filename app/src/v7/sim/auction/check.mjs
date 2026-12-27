/** What only the Auction has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
import { readFileSync } from 'node:fs';
import record from '../../../../../api/_record-core.js';

const TIERS = [20_000, 80_000, 320_000, 4_000_000], USD = 396.57, DAY = 864e5;
/** What /api/ answers: the readings of the mockup, of 26 Dec 2026, or others. `per` is how many of all payments chose each of the four fees, and `silent` what does not answer. */
const answers = ({ tiers = TIERS, usd = USD, per = [5410, 1126, 1550, 74], by = 2327, rows = 240, old = 0, silent = [] } = {}) => {
  const all = per.flatMap((n, l) => Array.from({ length: n }, () => l)), updatedAt = new Date(Date.now() - old * DAY).toISOString();
  const blocks = Array.from({ length: rows }, (_, b) => record.feeRow(3_000_000 + b, all.filter((_, i) => i % rows === b).map((l) => ({ fee: tiers[l] * by, size: by })), tiers));
  const is = { fees: { tiers }, price: { monero: { usd }, bitcoin: { usd: 90_000 } }, blocks: record.feeEnvelope({ v: 1, updatedAt, rows: blocks }) };
  return ({ pathname, search }) => { const k = { '/api/xmr/fees': 'fees', '/api/coingecko': 'price', '/api/feeds?src=blockfees': 'blocks' }[pathname + (pathname === '/api/feeds' ? search : '')]; return silent.includes(k) ? null : is[k] ?? null; };
};
export const feeds = answers();
/** An answer that has nothing in common with it: other fees, another mix, a smaller payment and another price. 140 of them come in a block, and they take 210 kB. */
const OTHER = { tiers: [50_000, 200_000, 400_000, 560_000], usd: 1000, per: [3360, 6720, 10_080, 13_440], by: 1500 };
/** Blocks that take twice the 300 kB, 300 payments each, at fees that pay for nothing. */
const BUSY = { tiers: [1000, 2000, 4000, 8000], per: [36_000, 18_000, 10_800, 7200], by: 2000 };
/** Blocks that are as good as full, 299 kB each. How many waited outside, nobody can see in them. */
const FULL = { per: [21_000, 4200, 5700, 300], by: 2300 };
/** And blocks of six payments that are so large that a rush is never worked off. */
const HUGE = { tiers: [20_000, 21_000, 22_000, 23_000], per: [960, 240, 240, 0], by: 56_000 };

/**
 * A hall counted by hand. Each payment has its number. The miner takes the highest fee first, and of equal ones
 * the oldest, one after the other, as long as the block stays within what that fee is worth: fee * 300 kB / 1.2 XMR
 * more than 300 kB, and never more than twice that. Where the last blocks took more than 300 kB, or as many as came
 * need more, that much counts instead. You are the one in the middle of those who come in the eleventh of thirty
 * full blocks and pay the same.
 */
/** What each source says, and where it leads. */
const CODE = 'https://github.com/monero-project/monero/blob/master/src/', SOURCES = [`The rule in the code: ${CODE}cryptonote_core/blockchain.cpp`, `Who comes first: ${CODE}cryptonote_core/tx_pool.h`, `Your payment: ${CODE}wallet/wallet2.cpp`];
const parted = new Map(), roomOf = ({ by, now, taken }) => Math.max(300_000, taken, now * by);
function byHand(n, pay, blocks, fee) {
  const { by, mix, now } = blocks, M = roomOf(blocks);
  const share = (n) => {
    const k = `${n} ${mix}`;
    if (!parted.has(k)) { const all = [0, 0, 0, 0]; mix.flatMap((m, l) => Array.from({ length: n }, (_, i) => [m / (2 * i + 1), l])).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, n).forEach(([, l]) => all[l]++); parted.set(k, all); }
    return [...parted.get(k)];
  };
  const worth = fee.map((f) => M * Math.min(2, 1 + (f * M) / 1.2)), yours = share(n);
  if (!yours[pay]) { yours[yours.indexOf(Math.max(...yours))]--; yours[pay] = 1; }
  const line = [[], [], [], []], head = [0, 0, 0, 0], block = () => { const taken = []; for (let l = 3; l >= 0; l--) while (head[l] < line[l].length && (taken.length + 1) * by <= worth[l] + 0.01) taken.push([l, line[l][head[l]++]]); return taken; };
  // an empty hall, and those who come with you
  yours.forEach((k, l) => { line[l] = Array.from({ length: k }, (_, i) => i); });
  const first = block(), sit = [0, 1, 2, 3].map((l) => first.filter((t) => t[0] === l).length);
  let id = 0, mine = -1, wait = null;
  line.forEach((_, l) => { line[l] = []; head[l] = 0; });
  for (let b = 1; b <= 3610 && !wait; b++) {
    (b === 11 ? yours : share(b <= 30 ? n : now)).forEach((k, l) => { for (let i = 1; i <= k; i++) { if (b === 11 && l === pay && i === Math.ceil(k / 2)) mine = id; line[l].push(id++); } });
    if (block().some((t) => t[1] === mine)) wait = b - 10;
  }
  return { sit, out: yours.map((k, l) => k - sit[l]), wait };
}

export default async function check({ R, open, load, mock, until, ready }) {
  const { THEN, come, hall, card, read, xmr, usd, time, part } = await load('hall.ts'), { default: make } = await load('scene.ts'), { payment } = await load('facts.ts');
  const PAY = ['Slow', 'Normal', 'Fast', 'Fastest'], ALL = [0, 1, 2, 3], places = Array.from({ length: 101 }, (_, at) => at), nf = (n) => Math.round(n).toLocaleString('en-US'), sum = (list) => list.reduce((a, b) => a + b, 0);
  const text = (s) => s.replace(/\s+/g, ' ').trim(), few = (list) => list.slice(0, 6).join('\n     '), same = (a, b) => a.wait === b.wait && a.sit.join() === b.sit.join() && a.out.join() === b.out.join();

  // the readings of the mockup, and what comes out of them
  const AU = new Function(`return ${/^const AU=(\{.*\});$/m.exec(readFileSync(new URL('../../../../../docs/v7-mockups/pages/src/sims/96-auction.js', import.meta.url), 'utf8'))[1]}`)();
  const due = { 34: '1,1,1,1', 150: '4,1,1,1', 333: '36,1,1,1', 1200: '156,57,9,1' }, table = Object.keys(due).map((n) => [n, ALL.map((l) => hall(+n, l, THEN, THEN.fee).wait).join()]);
  R.ok(table.every(([n, w]) => due[n] === w) && hall(34, 0, THEN, THEN.fee).seats === 128 && [THEN.by, THEN.now, THEN.price, THEN.mix.join(), THEN.fee.map((f) => Math.round(f * 1e9)).join()].join() === [AU.by, AU.now, AU.xmr, AU.mix.join(), AU.fee.join()].join(),
    `with the readings of the mockup there are 128 seats, and at the four fees ${table.map(([n, w]) => `${nf(+n)} payments a block wait ${w}`).join(', ')} blocks`, JSON.stringify(table));

  const theirs = await mock.evaluate(() => { const A = App.pages.auction, of = (v) => (v ? Math.round(34 * Math.pow(1200 / 34, v / 100)) : 34); return Array.from({ length: 101 }, (_, at) => { const n = of(at), s = A.seat(n); return { n, inn: s.inn, out: s.out, wait: [0, 1, 2, 3].map((l) => A.wait(n, l)) }; }); });
  const four = places.map((at) => ALL.map((l) => hall(come(at, THEN.now), l, THEN, THEN.fee))), apart = { waits: 0, blocks: 0, seats: 0 };
  four.forEach((is, at) => is.forEach((h, l) => {
    const m = theirs[at], d = Math.abs(h.wait - m.wait[l]);
    if (h.n !== m.n) apart.blocks = Infinity;
    if (d) apart.waits++;
    apart.blocks = Math.max(apart.blocks, d);
    ALL.forEach((k) => { apart.seats = Math.max(apart.seats, Math.abs(h.sit[k] - m.inn[k]), Math.abs(h.out[k] - m.out[k])); });
  }));
  R.ok(apart.blocks <= 1 && apart.seats < 2, `at each of the ${places.length * 4} places of the slider and the fee it is the mockup's hall, but in whole payments: ${apart.waits} waits are a block longer or shorter, and no fee has two seats or places more or fewer`, JSON.stringify(apart));

  /** The card, word for word, out of who sits, who waits outside and for how long. `easy`: at each of the four fees you would be in the next block. */
  const cardOf = (n, l, { sit, out, wait }, seats, easy) => {
    const waits = sum(out), more = sum(sit) - seats, one = (k, a, b) => (k === 1 ? `1 ${a}` : `${nf(k)} ${b}`), paid = more > 0 ? ` The fees have even paid for ${more === 1 ? 'one more seat' : `${nf(more)} more seats`}.` : '';
    return !waits ? `There is room for all. ${one(n, 'payment wants', 'payments want')} in, and there are ${nf(seats)} seats.${paid}${easy ? ' The lowest fee gets one as fast as the highest.' : ''}`
      : wait === 1 ? `You are in. The seats go to those who pay most. ${one(waits, 'is', 'are')} left outside for now.${paid}`
      : `You wait outside. Others pay ${sum(sit.slice(l + 1)) + sum(out.slice(l + 1)) ? 'more' : 'as much and came before you'}, and they are seated first. Your turn ${wait === null ? 'does not come in the next five days' : wait <= 20 ? 'comes while the crowd is still there' : 'comes when it gets quieter'}.`;
  };
  // by hand, with other readings too: what a payment has, how many come as usual, how they choose, and what the fees are. In four of them more than 300 kB were taken, and in two of these the number that comes is rounded
  const fees = (list) => list.map((f) => f / 1e12), LOW = fees([1000, 4000, 16_000, 200_000]), CLOSE = fees([20_000, 21_000, 22_000, 23_000]), world = (o) => { const is = { ...THEN, ...o }; return { ...is, taken: o.taken ?? is.now * is.by }; };
  const other = world({ by: 1500, mix: [0.1, 0.2, 0.3, 0.4], now: 140 }), brim = world({ by: 2300, mix: FULL.per.map((k) => k / 31_200), now: 130 }), busy = world({ by: 2000, mix: [0.5, 0.25, 0.15, 0.1], now: 300 });
  const worlds = [[THEN, THEN.fee], [other, fees(OTHER.tiers)], [busy, fees(BUSY.tiers)], [world({ mix: [0, 0, 0, 1], now: 700 }), THEN.fee], [world({ mix: [1, 0, 0, 0], now: 1 }), LOW], [world({ by: 60_000, now: 6, taken: 336_000 }), CLOSE], [world({ by: 2500, now: 120, taken: 300_900 }), THEN.fee], [world({ by: 400, mix: [0.25, 0.25, 0.25, 0.25], now: 200 }), LOW]];
  const wrong = [], lies = [], said = new Set();
  let halls = 0;
  for (const [w, [is, fee]] of worlds.entries()) for (const l of ALL) {
    let was = 0;
    for (const at of places) {
      const n = come(at, is.now), h = hall(n, l, is, fee), where = `${w}, ${PAY[l]}, ${n} payments`, card_ = card(h, nf).join(' '), waits = sum(h.out), sits = sum(h.sit);
      halls++;
      if (at % (w ? 10 : 1) === 0 && !same(h, byHand(n, l, is, fee))) wrong.push(`${where}: ${h.sit}, ${h.out}, ${h.wait}, and by hand ${JSON.stringify(byHand(n, l, is, fee))}`);
      if ((h.wait ?? Infinity) < was) wrong.push(`${where}: shorter than with fewer`);
      was = h.wait ?? Infinity;
      // as many as usual find a seat, however many that are
      if (!at && (n !== is.now || waits || h.wait !== 1)) wrong.push(`${where}: as many as usual, and ${waits} wait`);
      // you sit where those sit who pay the same, exactly when you are in the next block, and else you wait where they wait
      const [mine, at_, no] = h.wait === 1 ? [h.sit, h.me, h.mq] : [h.out, h.mq, h.me], from = sum(mine.slice(l + 1));
      if (!(at_ >= from && at_ < from + mine[l] && no === -9) || sits + waits !== n || h.sits !== sits || h.waits !== waits) wrong.push(`${where}: you are at ${h.me} and ${h.mq}, ${sits} sit and ${waits} wait`);
      said.add(card_.replace(/[\d,]+/g, 'n'));
      // nobody sits while one who pays more is outside
      if (ALL.some((k) => h.out[k] && sum(h.sit.slice(0, k))) || card_ !== cardOf(n, l, h, Math.floor(roomOf(is) / is.by + 1e-6), !waits && ALL.every((k) => hall(n, k, is, fee).wait === 1))) lies.push(`${where}: ${card_}`);
    }
  }
  R.ok(!wrong.length, `by hand, one payment after the other, the same sit and wait and just as long, at all ${places.length * 4} places and with ${worlds.length - 1} other readings; as many as usual always find a seat; you are always among those who pay the same; and no wait gets shorter when more come`, few(wrong));
  const words = [[xmr, [[0.00003072, '0.00003'], [0.006144, '0.0061'], [1.234, '1.2'], [12, '12']]], [usd, [[0.0004, 'under 0.1 cents'], [0.0122, '1.2 cents'], [0.0994, '9.9 cents'], [0.0996, '10 cents'], [0.99, '99 cents'], [0.996, '$1.00'], [12.5, '$12.50']]], [time, [[1, '2 min'], [44, '88 min'], [45, '1.5 hours'], [1439, '48.0 hours'], [1440, '2.0 days']]], [part, [[0, 'nobody'], [0.001, 'fewer than 1 of 100'], [0.5, '50 of 100'], [0.999, 'more than 99 of 100'], [1, 'everybody']]]].flatMap(([f, list]) => list.filter(([x, s]) => f(x) !== s).map(([x, s]) => `${x}: ${f(x)} and not ${s}`));
  R.ok(!lies.length && !words.length && said.size > 10, `every word of the card holds in each of ${halls} halls, whether one, many or nobody waits (${said.size} different sentences)`, few([...words, ...lies]));

  // the picture: its numbers through two rounds, from one hall of the mockup into the next, and where its words hang
  const films = [[333, 3], [1200, 2], [333, 0]], N = 768, SHIFT = 8 - 0.72 * 6.4;
  const film = await mock.evaluate(([films, N]) => {
    const A = App.pages.auction, V = App.V, begin = (n, pay) => { Object.assign(A, { n, pay }); A.redo(); return { s: [...A.an.slice(0, 4)], w: [...A.OQ], room: A.room, me: A.me, mq: A.mq, pay }; };
    const first = begin(34, 0);
    window.__film = true;
    const all = films.map(([n, pay]) => {
      Object.assign(A, { rm: undefined, bk: undefined });
      begin(34, 0);
      A.state(64);
      const set = begin(n, pay), rows = Array.from({ length: N }, (_, i) => { const { a, cam } = A.state(64 + (i + 1) / 60); return [...a.slice(0, 5), ...a.slice(7, 17), a[5], cam.yaw]; });
      window.__film = false;
      A.state(8);
      const hangs = [];
      App.V = { proj: (...p) => { hangs.push(p); return null; } };
      A.tick();
      App.V = V;
      window.__film = true;
      return { set, rows, hangs };
    });
    window.__film = false;
    begin(34, 0);
    return { first, all };
  }, [films, N]);
  const asSet = ({ s, w, room, me, mq, pay }) => ({ ...Object.fromEntries([...s.map((x, i) => [`s${i}`, x]), ...w.map((x, i) => [`w${i}`, x])]), room, me, mq, pay }), near = (x, y) => Math.abs(x - y) < 1e-4 * Math.max(1, Math.abs(x));
  /** Outside you stand in the middle of your row, where it is not covered by the words of the room and not cut off on a phone. */
  const clear = (mq) => (mq < 0 ? mq : mq - (mq % 20) + Math.max(7, Math.min(15, mq % 20))), off = [];
  film.all.forEach(({ set, rows, hangs }, k) => {
    const scene = make(), a = new Float32Array(64), show = (i, to) => scene.state({ t: 64 + SHIFT + i / 60, moving: true }, a, asSet(to));
    show(0, film.first);
    const n = rows.findIndex((r, i) => { const { cam } = show(i + 1, set), t = 64 + (i + 1) / 60, sway = 0.16 + Math.sin((t + SHIFT) * 0.05) * 0.07, is = [...a.slice(0, 5), ...a.slice(7, 17), a[5], cam.yaw]; return r.some((x, j) => !near(j === 14 ? clear(x) : j === 16 ? x + sway - (0.16 + Math.sin(t * 0.05) * 0.07) : x, is[j])); });
    if (n >= 0) off.push(`${films[k]} after ${(n / 60).toFixed(2)} s: ${rows[n].map((x) => +x.toFixed(4))}, and here ${[...a.slice(0, 17)].map((x) => +x.toFixed(4))}`);
    scene.state({ t: 8, moving: false }, a, asSet(set));
    const [wall, you] = [scene.places.wall(8), scene.places.you(8)], moved = clear(set.mq) - set.mq;
    if (!wall.every((x, i) => near(hangs[0][i], x)) || !you.every((x, i) => near(hangs[1][i] + (i ? 0 : moved * 36), x))) off.push(`${films[k]}: the words hang at ${wall} and ${you}, and there at ${hangs.join(' and ')}`);
  });
  let at = 0;
  four.flat().forEach((h) => {
    const scene = make(), a = new Float32Array(64), high = (of) => [3, 2, 1, 0].map((l) => sum(of.slice(l))), w = high(h.out), pay = at++ % 4, [from, to] = [w[2 - pay] ?? 0, w[3 - pay]];
    scene.state({ t: 8, moving: false }, a, asSet({ s: high(h.sit), w, room: h.sits, me: h.me, mq: h.mq, pay }));
    // among those who pay the same, of whom only the first 300 are drawn, and in the middle of the row if they stand there
    if (h.mq < 0 ? a[16] !== -9 : a[16] > 295 || (from < 295 && !(a[16] >= from && a[16] < to)) || (a[16] !== clear(a[16]) && a[16] !== from && a[16] !== to - 1)) off.push(`${h.n}, ${PAY[pay]}: you stand at ${a[16]}, and those who pay the same from ${from} to ${to}`);
  });
  R.ok(!off.length, `the ${films.length * N * 17} numbers that the picture is drawn from are the mockup's, through two rounds of ${films.length} halls, and its words hang where they hang there; only outside you stand in the middle of your row, where nothing covers you`, few(off));

  /** What the page says, and what its picture is drawn from. */
  const look = (page) => page.evaluate(() => {
    const t = (e) => (e?.innerText ?? '').replace(/\s+/g, ' ').trim(), all = (q) => [...document.querySelectorAll(q)];
    return {
      num: t(document.querySelector('.sld .num')), said: document.querySelector('.sld input').getAttribute('aria-valuetext'), card: all('.dcard .d-say > :is(b, p)').map(t).join(' '), score: t(document.querySelector('.d-sc')), over: all('.stage .lab').filter((e) => e.checkVisibility()).map(t).join(' · '),
      rows: all('.aurow').map((e) => `${e.classList.contains('on') ? '> ' : ''}${t(e.children[0])} | ${[...e.querySelectorAll('.sq > *')].map((x) => (x.matches('.me') ? '#' : x.matches('i') ? '.' : t(x))).join('').replace(/\.+/g, (d) => d.length)} | ${t(e.children[2])}`),
      text: t(document.querySelector('.wrap .sh p, .wrap p')), foot: t(document.querySelector('.aurow ~ p')), figs: all('.three > div').map(t).join('\n'), links: all('.wrap .src a, .three a').map((a) => `${t(a).replace(/ ↗$/, '')}: ${a.href}`).join(', '), wide: Math.round(document.querySelector('.sld input').getBoundingClientRect().width), a: window.__a,
    };
  });
  const SMALL = [480, 300], numbers = (p) => p.addInitScript(() => { const { uniform1fv } = WebGL2RenderingContext.prototype; WebGL2RenderingContext.prototype.uniform1fv = function (at, v, ...more) { if (v.length === 64) window.__a = [...v]; return uniform1fv.call(this, at, v, ...more); }; });
  // the picture is small there, so that it comes sooner
  /** All that has to stand there, word for word, worked out from the hall by hand. `when` is what the page calls the blocks that were read. */
  const wants = (n, pay, is, fee, price, most, when = 'the last 240 blocks') => {
    const four = ALL.map((l) => byHand(n, l, is, fee)), { sit, out, wait } = four[pay], cost = (l) => { const x = payment.bytes * fee[l]; return `${xmr(x)} XMR, ${usd(x * price)}`; }, sits = sum(sit), waits = sum(out), high = (of) => [3, 2, 1, 0].map((l) => sum(of.slice(l)));
    const M = roomOf(is), seats = Math.floor(M / is.by + 1e-6), quiet = is.taken < 150_000, full = is.taken >= 285_000, top = Math.min(1, (fee[3] * M) / 1.2);
    return {
      num: `${nf(n)}${n !== is.now ? '' : /^the last/.test(when) ? ', as today' : ' on 26 Dec'}`,
      card: cardOf(n, pay, four[pay], seats, four.every((h) => h.wait === 1)), score: `Your fee ${cost(pay)}${wait === 1 ? '' : wait === null ? ' · more than 5 days' : ` · about ${time(wait)}`}`,
      over: `the room: ${nf(Math.max(M, sits * is.by) / 1000)} kB${waits ? ` ${nf(waits)} wait${waits === 1 ? 's' : ''} outside` : ''}`,
      rows: four.map((h, l) => `${l === pay ? '> ' : ''}${PAY[l]} ${cost(l)} | ${h.wait === null ? `${most - 1}and more` : `${h.wait > most ? `${most - 1}and ${nf(h.wait - most)} more` : h.wait > 1 ? h.wait - 1 : ''}#`} | ${h.wait === null ? 'not in sight more than 5 days' : `${h.wait === 1 ? 'the next block' : `${nf(h.wait)} blocks`} about ${time(h.wait)}`}`),
      text: `${four.every((h) => h.wait === 1) && !waits ? `${quiet ? 'It is as quiet as this, and everybody gets into the next block' : n === is.now ? 'As many come as went into the last blocks, so everybody gets into the next one' : 'So many fit in, and everybody gets into the next block'}. Let more payments come and see who waits.`
        : 'A rush of one hour, and you come after 20 minutes of it. A square is a block, and the full one is yours. The table does not count that the room grows when the crowd stays.'} The highest fee per byte is seated first, and of two equal ones the older.`,
      foot: `An ordinary payment has ${nf(is.by)} bytes, so ${nf(seats)} fit into ${nf(M / 1000)} kB${M > 300_000 ? ', about as much as the last blocks took on average' : ''}. Yours has one input and two outputs, and that makes 1,536.`,
      figs: [
        `${nf(is.taken / 1000)} kB So much ${is.taken > 300_000 ? '' : 'of the 300 kB '}was taken on average in ${when}. ${quiet ? 'Most of the time nobody has to bid' : !full ? 'On average the blocks were not full' : is.taken > 300_000 ? 'That is more than the 300 kB that always cost the miner nothing' : 'That is as good as full'}, and ${Math.round(is.mix[0] * 100)} of 100 chose the lowest fee.${full ? ' How many waited outside, a block does not say.' : ''}`,
        `A high bid adds a seat A miner may make the block larger, but it costs him part of his reward. A high fee makes up for it. The highest one is enough for ${top === 1 ? 'twice the room' : top >= 0.01 ? `a room that is ${Math.round(top * 100)}% larger` : 'hardly any more room'}.`,
        'It follows the crowd If the crowd stays, the room grows with it, block by block. When it leaves, the room shrinks again. Wind tunnel',
      ].join('\n'),
      a: [...high(sit), ...high(out).map((x) => Math.min(300, x))], room: Math.min(256, Math.max(seats, sits)), inside: wait === 1, // more seats are not built
    };
  };
  /** Does all of it stand there? The hall takes a moment to grow. */
  const stands = async (page, due) => {
    let is, not = [];
    for (let i = 0; i < 40; i++) {
      is = await look(page);
      const a = is.a ?? [], me = due.inside ? a[15] : a[16], pay = due.rows.findIndex((r) => r.startsWith('>')), of = due.a.slice(due.inside ? 0 : 4);
      not = ['num', 'card', 'score', 'rows', 'text', 'figs'].filter((k) => `${is[k]}` !== `${due[k]}`);
      if (is.said !== is.num) not.push('said');
      if (!is.foot.endsWith(`. ${due.foot}`)) not.push('foot');
      if (is.over && !is.over.startsWith(due.over)) not.push('over');
      if (due.a.some((x, i) => a[i < 4 ? i : i + 6] !== x) || Math.abs(a[8] - due.room) > 0.5 || !(me >= (of[2 - pay] ?? 0) && me < of[3 - pay] || (!due.inside && of[2 - pay] === 300 && me === 295)) || (due.inside ? a[16] : a[15]) !== -9) not.push('a');
      if (!not.length) return '';
      await page.waitForTimeout(150);
    }
    return not.map((k) => `${k}: ${is[k]}, due ${due[k]}`).join('\n       ');
  };
  const set = async (page, at, pay) => { await page.locator('.dock input').fill(String(at)); await page.getByRole('button', { name: PAY[pay], exact: true }).click(); };

  const STATES = [[0, 0], [0, 3], [42, 0], [64, 0], [64, 3], [100, 1], [100, 2]];
  let start;
  const bad = [];
  await Promise.all([1440, 390].map(async (width) => {
    const page = await open({ width, height: 844, size: SMALL, pace: 100, before: numbers });
    await ready(page);
    for (const [at, pay] of width < 700 ? STATES.slice(3) : STATES) {
      await set(page, at, pay);
      const not = await stands(page, wants(come(at, 34), pay, THEN, THEN.fee, USD, width < 700 ? 22 : 40));
      if (not) bad.push(`${width} px, at ${at}, ${PAY[pay]}: ${not}`);
      if (width > 700 && !start) start = await look(page);
    }
    const { wide } = await look(page);
    if (wide < 220) bad.push(`${width} px: the slider is only ${wide} px long`);
    await page.context().close();
  }));
  R.ok(!bad.length, 'the number at the slider, the card, the fee, the words over the picture, the table with its squares, every sentence below and the numbers of the picture come from one hall, in seven states at 1440 px and four at 390, with motion', few(bad));
  R.ok(start && start.num === '34, as today' && start.card === 'There is room for all. 34 payments want in, and there are 128 seats. The lowest fee gets one as fast as the highest.' && start.score === 'Your fee 0.00003 XMR, 1.2 cents' && start.rows.join() === ['> Slow 0.00003 XMR, 1.2 cents', 'Normal 0.00012 XMR, 4.9 cents', 'Fast 0.00049 XMR, 19 cents', 'Fastest 0.0061 XMR, $2.44'].map((s) => `${s} | # | the next block about 2 min`).join()
    && start.foot === 'Read today: the last 240 blocks, the four fees and the price. An ordinary payment has 2,327 bytes, so 128 fit into 300 kB. Yours has one input and two outputs, and that makes 1,536.' && start.figs.startsWith('79 kB So much of the 300 kB was taken on average in the last 240 blocks. Most of the time nobody has to bid, and 66 of 100 chose the lowest fee.') && start.figs.includes('The highest one is enough for twice the room.')
    && start.links.replace(/https?:\/\/localhost:\d+|(?<=Tunnel: )https:\/\/[^/]+/gi, '') === [...SOURCES, 'Wind tunnel: /learn/sim?p=stressnet'].join(', '),
  'it begins as the mockup does: 34 payments, 128 seats, 1.2 cents, 4.9 cents, 19 cents and $2.44, 79 of the 300 kB, and 66 of 100 at the lowest fee; and each source leads to the file that it names', JSON.stringify(start));

  // other answers
  const visit = async (o, at, pay, f) => { const page = await open({ size: SMALL, pace: 100, before: numbers, ...o }); await ready(page); await until(page.waitForFunction((s) => new RegExp(s).test(document.querySelector('.aurow ~ p')?.innerText), o.foot ?? 'Read today: the last 240 blocks, the four fees and the price', { timeout: 10_000 })); await set(page, at, pay); const is = await f(page); await page.context().close(); return is; };
  const huge = world({ by: 56_000, mix: [4 / 6, 1 / 6, 1 / 6, 0], now: 6 });
  const [differs, filled, crowded, never, dear, cheap] = await Promise.all([
    visit({ feeds: answers(OTHER) }, 10, 3, async (page) => {
      const before = await stands(page, wants(come(10, 140), 3, other, worlds[1][1], 1000, 40)), { text: fits } = await look(page);
      await set(page, 100, 3);
      return { before, fits, not: await stands(page, wants(1200, 3, other, worlds[1][1], 1000, 40)), ...await look(page) };
    }),
    visit({ feeds: answers(FULL) }, 0, 0, async (page) => ({ not: await stands(page, wants(130, 0, brim, THEN.fee, USD, 40)), ...await look(page) })),
    visit({ feeds: answers(BUSY) }, 0, 0, async (page) => {
      const not = await stands(page, wants(300, 0, busy, worlds[2][1], USD, 40)), { num, over, figs, foot } = await look(page);
      await set(page, 100, 0);
      return { not, num, over, figs, foot, then: await stands(page, wants(1200, 0, busy, worlds[2][1], USD, 40)) };
    }),
    visit({ feeds: answers(HUGE) }, 100, 0, async (page) => ({ not: await stands(page, wants(1200, 0, huge, worlds[5][1], USD, 40)), ...await look(page) })),
    ...[USD * 2, USD].map((usd) => visit({ feeds: answers({ usd }) }, 64, 0, async (page) => { await stands(page, wants(333, 0, THEN, THEN.fee, usd, 40)); const { a, ...is } = await look(page); return [JSON.stringify(is), [0, 1, 2, 3, 10, 11, 12, 13, 15, 16].map((i) => a[i]).join()]; })),
  ]);
  R.ok(!differs.before && differs.fits.startsWith('So many fit in, and everybody gets into the next block.') && !differs.not && differs.card.startsWith('You wait outside. Others pay as much and came before you') && differs.foot.includes('1,500 bytes, so 200 fit into 300 kB') && differs.figs.startsWith('210 kB') && differs.figs.includes('On average the blocks were not full, and 10 of 100 chose the lowest fee.') && differs.figs.includes('a room that is 14% larger') && differs.rows[3].includes('0.00086 XMR, 86 cents'),
    'other fees, another mix, a smaller payment and another price change the card, the table, the seats and the figures', `${differs.before} · ${differs.not} · ${JSON.stringify({ ...differs, a: 0 })}`);
  R.ok(!filled.not && filled.num === '130, as today' && filled.text.startsWith('As many come as went into the last blocks, so everybody gets into the next one.') && filled.figs.startsWith('299 kB So much of the 300 kB was taken on average in the last 240 blocks. That is as good as full, and 67 of 100 chose the lowest fee. How many waited outside, a block does not say.') && !filled.foot.includes('about as much'),
    'when the last blocks were as good as full, it does not claim that there was room for all: how many waited outside, it does not know', `${filled.not} · ${JSON.stringify({ ...filled, a: 0 })}`);
  R.ok(!crowded.not && !crowded.then && crowded.num === '300, as today' && crowded.over.startsWith('the room: 600 kB') && crowded.figs.startsWith('600 kB So much was taken on average in the last 240 blocks. That is more than the 300 kB that always cost the miner nothing, and 50 of 100 chose the lowest fee. How many waited outside, a block does not say.') && crowded.figs.includes('hardly any more room') && crowded.foot.includes('so 300 fit into 600 kB, about as much as the last blocks took on average.') && !never.not && never.card.endsWith('does not come in the next five days.') && never.score.endsWith(' · more than 5 days') && never.rows[0].endsWith('39and more | not in sight more than 5 days'),
    'when the last blocks took more than 300 kB, the room begins with that, so that as many as today find a seat, and the page says so; and where a rush is never worked off, it says that, too', `${crowded.not} · ${crowded.then} · ${JSON.stringify(crowded)} · ${never.not} · ${JSON.stringify({ ...never, a: 0 })}`);
  const money = /\$[\d.]+|[\d.]+ cents/g, bare = (s) => s.replace(money, '¤');
  R.ok(bare(dear[0]) === bare(cheap[0]) && dear[1] === cheap[1] && dear[0].match(money).join() === '2.4 cents,2.4 cents,9.7 cents,39 cents,$4.87' && cheap[0].match(money).join() === '1.2 cents,1.2 cents,4.9 cents,19 cents,$2.44', 'twice the price changes the cents and nothing else', `${dear} · ${cheap}`);

  // no answer, one that does not come, and one that is old
  const THAT = 'From 26 Dec 2026', day = new Date(Date.now() - 3 * DAY), when = `${day.getUTCDate()} ${'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[day.getUTCMonth()]}`;
  const [mute, ...part_] = await Promise.all([
    [{ silent: ['fees', 'price', 'blocks'] }, `${THAT}: the last 240 blocks, the four fees and the price.`, '34 on 26 Dec'],
    [{ silent: ['fees'] }, `Read today: the last 240 blocks and the price. ${THAT}: the four fees.`, '34, as today'],
    [{ silent: ['price'] }, `Read today: the last 240 blocks and the four fees. ${THAT}: the price.`, '34, as today'],
    [{ silent: ['blocks'] }, `${THAT}: the last 240 blocks. Read today: the four fees and the price.`, '34 on 26 Dec'],
    [{ old: 3, rows: 200 }, `From ${when} ${day.getUTCFullYear()}: the last 200 blocks. Read today: the four fees and the price.`, `41 on ${when}`],
  ].map(async ([o, foot, num], i) => visit({ feeds: answers(o), foot, ...(i ? { reducedMotion: 'reduce' } : {}) }, 0, 0, async (page) => {
    const is = await look(page);
    if (is.num !== num || !is.foot.startsWith(foot) || !is.figs.includes(num.includes(' on ') ? ' blocks up to ' : ' in the last 240 blocks')) return `${JSON.stringify(o)}: ${is.num} · ${is.foot} · ${is.figs}`;
    if (i) return '';
    await set(page, 64, 0);
    return stands(page, wants(333, 0, THEN, THEN.fee, USD, 40, 'the 240 blocks up to 26 Dec 2026'));
  })));
  const ok = { ...feeds(new URL('http://x/api/feeds?src=blockfees')) }, row = ok.rows[0], now = Date.now(), back = [...ok.fields].reverse();
  const junk = [null, {}, [], 'x', { ...ok, status: 'unavailable' }, { ...ok, updatedAt: null }, { ...ok, rows: [] }, { ...ok, rows: null }, { ...ok, fields: [] }, { ...ok, rows: [row.map(String)] }, { ...ok, rows: [row.map((x) => -x)] }, { ...ok, rows: [[...row.slice(0, 4), row[4] + 1, ...row.slice(5)]] }, { ...ok, rows: [[1, 1, 1, 200_000, 1, 0, 0, 0]] }].filter((x) => read(x, now) !== null);
  const turned = read({ ...ok, fields: back, rows: [...ok.rows.slice(2).map((r) => [...r].reverse()), null, [1]] }, now);
  R.ok(!mute && !part_.some(Boolean) && !junk.length && JSON.stringify(turned) === JSON.stringify(read({ ...ok, rows: ok.rows.slice(2) }, now)) && turned.of === 238 && turned.now === 34, 'where nothing answers it runs on with the readings of 26 Dec 2026 and names that day, for each of the three alone, and it names the day of an old answer; what is no answer counts as none', few([mute, ...part_, ...junk.map((x) => JSON.stringify(x).slice(0, 90)), JSON.stringify(turned)].filter(Boolean)));

  const calm = await open({ reducedMotion: 'reduce' }), still = /The picture stands still and shows 34 payments, all of them inside\./;
  await ready(calm);
  const first = await look(calm);
  await set(calm, 64, 0);
  const second = await look(calm);
  await set(calm, 0, 0);
  const third = await look(calm), [busyDay, usual] = await Promise.all([[BUSY], [{ rows: 200 }, 'Read today: the last 200 blocks']].map(([o, foot]) => visit({ feeds: answers(o), reducedMotion: 'reduce', ...(foot && { foot }) }, 0, 0, look)));
  R.ok(!still.test(first.card) && first.over.endsWith('· you') && still.test(second.card) && second.over === 'the room: 300 kB 204 wait outside' && third.card === first.card && third.over === first.over && still.test(busyDay.card) && busyDay.over === 'the room: 600 kB' && usual.num === '41, as today' && !still.test(usual.card) && usual.over === 'the room: 300 kB · you',
    'where the picture stands still, the card says what it shows as soon as that is something else, also when 300 come today and not when 41 do, and the word “you” is not over it', JSON.stringify([first.over, second.card, second.over, third.over, busyDay.card, busyDay.over, usual.num, usual.card, usual.over]));
  await calm.context().close();
}
