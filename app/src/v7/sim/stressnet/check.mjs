/** What only the Wind tunnel has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
import { readFileSync } from 'node:fs';

/** What the site's own server says of the size of a payment with FCMP++, later than the copy that is built into the page, which is another one from day to day. */
const fcmp = (value) => ({ search }) => (search === '?src=upgrade&part=protocols' ? { status: 'live', facts: { schema: 1, checkedAt: '2100-01-01T00:00:00Z', protocols: [{ id: 'fcmp', state: '', now: '', figures: [{ id: 'size', name: '', value, note: '' }] }] } } : null);
/** That of the mockup. */
export const feeds = fcmp('7.6 kB');
/** What each source says, and where it leads. */
const CODE = 'https://github.com/monero-project/monero/blob/master/src/', SOURCES = [`The rules: ${CODE}cryptonote_config.h`, `The loss: ${CODE}cryptonote_basic/cryptonote_basic_impl.cpp`, `1.5 kB a payment: ${CODE}wallet/wallet2.cpp`];

export default async function check({ R, open, load, mock, until, ready }) {
  const { BLOCKS, HOUR, storm, sum, rate, about, bytes, waits, kB } = await load('storm.ts'), { FREE, REWARD, loss, room, fees } = await load('rules.ts'), { default: make } = await load('scene.ts'), { cost, days } = await load('drawings.ts');
  const FEES = ['Slow', 'Normal', 'Fast', 'Fastest'], places = Array.from({ length: 101 }, (_, at) => at), text = (s) => s.replace(/\s+/g, ' ').trim();

  // every place of the slider at each fee, with both sizes of a payment
  const [, its] = /^const ST=(\{.*\});$/m.exec(readFileSync(new URL('../../../../../docs/v7-mockups/pages/src/sims/65-stressnet.js', import.meta.url), 'utf8')), ST = new Function(`return ${its}`)();
  const SIZES = await mock.evaluate(() => [...App.pages.stressnet.root.querySelectorAll('.dock button')].map((b) => parseFloat(/, ([\d.]+) kB$/.exec(b.textContent)?.[1])).filter(Boolean));
  const other = SIZES.flatMap((kb) => FEES.flatMap((name, fee) => places.filter((at) => {
    const due = ST.run(10 * Math.pow(300, at / 100), kb, fee), is = storm(rate(at), kb, fee);
    return is.length !== due.length || is.some((b, i) => [b.size, b.wait, b.median, b.lost].some((x, k) => !(Math.abs(x - due[i][k]) <= 1e-9 * Math.max(1, due[i][k]))));
  }).map((at) => `${name}, ${kb} kB, at ${at}`)));
  R.ok(BLOCKS === 2160 && SIZES.join() === '1.5,7.6' && !other.length, `${SIZES.length * 404} storms are the mockup's: each of the ${BLOCKS} blocks, the wait, the median and the loss`, `${SIZES} kB · ${other.slice(0, 8).join(' · ')}`);

  // the program itself, in whole piconero: get_block_reward() of cryptonote_basic_impl.cpp, and the four fees of blockchain.cpp while the median of 100,000 blocks is 300 kB
  const BASE = 600_000_000_000n, FULL = 300_000n, big = BigInt;
  const reward = (M, B) => (B <= M ? BASE : B > 2n * M ? null : (((2n * M - B) * B * BASE) / M) / M);
  const four = (M) => { const low = BASE * 3000n, Fm = (16n * low) / (FULL * FULL), Fh = (4n * Fm * FULL) / ((96_000n * M) / FULL); return [low / (FULL * FULL), (4n * low) / (FULL * FULL), Fm, Fh > 4n * Fm ? Fh : 4n * Fm]; };
  const not = [300_000, 1_000_000].flatMap((M) => [
    ...[1, 1.25, 1.5, 2].filter((x) => !(Math.abs((1 - loss(x * M, M)) * REWARD * 1e12 - Number(reward(big(M), big(x * M)))) < 1)).map((x) => `the loss at ${x} times ${M}`),
    ...fees(M).flatMap((f, i) => {
      // the block that a miner builds: a payment more or one less, and he has less in the end. Twice the median is the most.
      const fee = four(big(M))[i], B = big(Math.floor(room(f, M))), has = (B) => (reward(big(M), B) === null ? -1n : reward(big(M), B) + fee * B);
      return [...(Math.abs(f * 1e12 - Number(fee)) < 1 ? [] : [`fee ${i} at ${M}: ${f * 1e12}, and there ${fee}`]), ...(has(B) >= has(B + 1500n) && has(B) >= has(B - 1500n) ? [] : [`the block at fee ${i} and ${M}`])];
    }),
  ]);
  const above = fees(FREE).map((f) => +((room(f, FREE) / FREE - 1) * 100).toFixed(6)), nanonero = fees(FREE).map((f) => +(f * 1e9).toFixed(6));
  R.ok(FREE === 300_000 && REWARD === 0.6 && !not.length && nanonero.join() === '20,80,320,4000' && above.join() === '0.5,2,8,100', `a block of 1, 1.25, 1.5 and 2 times a median of 300 kB and of 1 MB costs what the program takes, and with its fees of ${nanonero.join(', ')} nanonero it pays to go ${above.join(', ')} of 100 above 300 kB`, `${not.join(' · ')} · ${nanonero} · ${above}`);

  // the units, value by value: what the page says of a wait, of a block, of the wind, and what it reads out of a figure
  const VALUES = [
    [waits, [[1.4, 'the next block'], [1.6, '2 minutes'], [89.4, '89 minutes'], [89.6, '1.5 hours'], [203, '3.4 hours'], [596, '9.9 hours'], [598, '10 hours'], [2879, '48 hours'], [2880, '2.0 days'], [4158, '2.9 days']]],
    [bytes, [[391_600, '392 kB'], [999_400, '999 kB'], [999_600, '1.0 MB'], [1_741_000, '1.7 MB'], [30_000_000, '30 MB']]],
    [about, [[10, 10], [86.6, 87], [137.8, 140], [994, 990], [1224, 1200], [1249, 1250], [3000, 3000]]],
    [kB, [['7.6 kB', 7.6], ['about 8 kB', 8], ['4 to 5 kB', null], ['0 kB', null], [undefined, null]]],
  ].flatMap(([f, list]) => list.filter(([x, due]) => f(x) !== due).map(([x, due]) => `${x}: ${f(x)} and not ${due}`));
  R.ok(!VALUES.length, 'a wait, a block and a wind are said in the units that fit them: 1.6 is 2 minutes, 4,158 are 2.9 days, 999,600 bytes are 1.0 MB, and 1,224 payments are about 1,200', VALUES.join(' · '));

  /**
   * The card, word for word, out of the blocks alone: each thing that it can say, and when all of it is so. `comes` is what
   * the payments of one block have in bytes, `last` the last block that leaves a wait, and `peak` the one that leaves the longest.
   * Where the blocks are said to be too slow, they grow to the end, and with the next higher fee they are larger and the queue is shorter.
   */
  const cards = (B, kb, at, fee) => {
    const often = (rate(at) < 100 ? Math.round(rate(at)) : rate(at) < 1000 ? Math.round(rate(at) / 10) * 10 : Math.round(rate(at) / 50) * 50).toLocaleString('en-US'), comes = rate(at) * 2 * kb * 1000, all = B.length;
    const last = B.findLastIndex((b) => b.wait >= 1.5) + 1, peak = B.reduce((k, b, i) => (b.wait > B[k].wait ? i : k), 0) + 1, most = Math.max(...B.map((b) => b.size)), full = B.findIndex((b) => b.size >= 2 * 50 * 300_000) + 1, hours = (n) => Math.round(n / 30);
    const slow = () => { const dearer = storm(rate(at), kb, fee + 1).at(-1), end = B.at(-1); return B.slice(1).every((b, i) => b.size >= B[i].size) && end.size > B[0].size && dearer.size > end.size && dearer.wait < end.wait; };
    const grows = B.slice(1, peak).every((b, i) => b.wait > B[i].wait), falls = B.slice(peak).every((b) => b.size > comes), first = B[0].size < comes, stays = last === all && B.at(-1).size < comes;
    return [
      [!last && most <= 300_000, `It fits. ${often} payments a minute go into blocks of the usual size. Nobody has to wait, or to pay more.`],
      [!last && most > 300_000 && most <= 330_000, `It fits. ${often} payments a minute go into blocks of the usual size. Nobody has to wait.`],
      [!last && most > 330_000 && comes > 300_000, `The blocks grow with it. ${often} payments a minute are more than 300 kB a block, and the fees pay for the room. Nobody has to wait.`],
      [last && last < all && first && most > 300_000, `The queue goes away. At first it is too much. The fees make it worth while to build larger blocks, and after ${hours(last) === 1 ? 'an hour' : `${hours(last)} hours`} everybody gets in at once.`],
      [last === all && peak < all && first && grows && falls, `The queue stays. It gets longer for ${hours(peak)} hours. Then more payments go into a block than come, but after three days it is still there.`],
      [stays && grows && full, `The queue gets longer. After ${hours(full)} hours the blocks have grown to 30 MB, and the rules allow no more so soon. The payments wait, whatever they pay.`],
      [stays && grows && !full && slow(), `The queue gets longer. At this fee the blocks grow too slowly to catch up. After three days they have ${B.at(-1).size < 999_500 ? `${Math.round(B.at(-1).size / 1000)} kB` : `${(B.at(-1).size / 1e6).toFixed(1)} MB`}. The payments wait, or they pay more.`],
    ].filter(([is]) => is).map(([, words]) => words);
  };
  const heard = new Set(), lies = [...SIZES, 0.9, 3, 14.1, 30].flatMap((kb) => FEES.flatMap((name, fee) => places.flatMap((at) => {
    const B = storm(rate(at), kb, fee), { says, why } = sum(B, about(rate(at)).toLocaleString('en-US')), due = cards(B, kb, at, fee);
    heard.add(`${says} ${why}`.replace(/[\d.,]*\d/g, 'n').replace('an hour ', 'n hours '));
    return due.length === 1 && due[0] === `${says} ${why}` ? [] : [`${name}, ${kb} kB, at ${at}: “${says} ${why}”, due “${due.join('” or “')}”`];
  })));
  R.ok(!lies.length && heard.size === 8, `every word of the card holds for each of ${6 * 404} storms, with payments of 0.9 to 30 kB: how long the queue grows, when it is gone, what the blocks have, whether anybody waits, and that a higher fee helps where it says so`, `${heard.size} different · ${lies.slice(0, 6).join('\n     ')}`);

  /** A canvas that writes down what is drawn on it: each dot with its colour, each word with its place, and each line. */
  const paper = (draw, W, H) => {
    const o = {}, dots = [], words = [], lines = [];
    let way = [];
    draw(new Proxy(o, { get: (_, k) => o[k] ?? {
      arc: (x, y) => dots.push([x, y, o.fillStyle]), fill: (path) => path?.at.forEach(([x, y]) => dots.push([x, y, o.fillStyle])),
      fillText: (t, x, y) => words.push(`${t} ${Math.round(x)} ${Math.round(y)} ${o.textAlign}`), measureText: () => ({ width: 40 }),
      moveTo: (x, y) => { way = [[x, y]]; }, lineTo: (x, y) => way.push([x, y]), stroke: () => lines.push([o.strokeStyle, way]),
    }[k] ?? (() => {}) }), W, H, () => '#ffffff');
    return { dots, words: words.join(' · '), lines };
  };
  globalThis.Path2D ??= class { at = []; rect(x, y, w, h) { this.at.push([x + w / 2, y + h / 2]); } };
  const [BLUE, ORANGE, RED] = ['#7FC4FF', '#FFB070', '#FF6B7F'], WIDE = [1328, 358];

  // what a larger block costs: at each place as many dots as the program leaves of the reward, and orange above the median
  const costly = WIDE.map((W) => {
    const { dots, words } = paper(cost, W, 230), cols = Map.groupBy(dots, ([x]) => x.toFixed(2)), at = (times) => Math.round((times / 2.2) * W);
    const bad = [...cols.values()].filter((of) => { const times = (of[0][0] / W) * 2.2, left = Number(reward(300_000n, big(Math.round(times * 300_000)))) / Number(BASE); return Math.abs(of.length - 24 * left) > 0.51 || of.some(([, , c]) => c !== (times > 1 + 1e-9 ? ORANGE : BLUE)); });
    const due = `the median ${at(1)} 214 center · 1.5 times ${at(1.5)} 214 center · ${W < 760 ? 'twice' : 'twice, and no more'} ${at(2)} 214 center · 0.6 XMR 4 22 left · 0.45 XMR ${at(1.5) + 8} 66 left`;
    return cols.size === { 1328: 190, 358: 51 }[W] && !bad.length && words === due ? '' : `${W} px: ${cols.size} columns, ${bad.length} of them wrong, “${words}”, due “${due}”`;
  }).filter(Boolean);
  R.ok(!costly.length, 'the drawing of what a larger block costs has at every place as many dots as the program leaves of the reward, orange ones above the median, and each word where it belongs', costly.join('\n     '));

  // the storms that are looked at one by one: one for each of the eight things that the card can say
  const kinds = [[46, 1, 0], [20, 1, 0], [41, 2, 0], [48, 3, 0], [60, 1, 0], [80, 0, 0], [80, 1, 0], [95, 2, 1]], most = (B, k) => Math.max(...B.map((b) => b[k]));
  // three days: each column is as high as its block, blue up to the median of that block and orange above it; the red line goes through the waits
  const daily = WIDE.flatMap((W) => kinds.map(([at, fee, next]) => {
    const B = storm(rate(at), SIZES[next], fee), { dots, words, lines } = paper(days({ blocks: B, all: sum(B, '') }), W, 320), top = Math.max(330_000, most(B, 'size')), longest = most(B, 'wait'), cw = W / 216, y = (bytes) => 286 - (bytes / top) * 260;
    const cols = Map.groupBy(dots, ([x]) => Math.floor(x / cw)), bad = Array.from({ length: 216 }, (_, i) => i).filter((i) => {
      const { size, median } = B[i * 10 + 5], of = cols.get(i) ?? [], bytes = ([, y]) => ((283 - y) / 260) * top;
      return !of.length || (of.length > 1 && Math.abs(of.length * cw - (size / top) * 260) > cw / 2 + 1e-6) || of.some((d) => Math.abs(d[0] - (i + 0.5) * cw) > 0.01 || (Math.abs(bytes(d) - median) > 1 && d[2] !== (bytes(d) > median ? ORANGE : BLUE)));
    });
    const due = `now 0 308 left · day 1 ${Math.round(W / 3)} 308 center · day 2 ${Math.round((W / 3) * 2)} 308 center · day 3 ${W} 308 right · ${bytes(top)} 4 18 left · 300 kB ${W - 4} ${Math.round(y(300_000) - 7)} right`;
    const red = lines.filter(([c]) => c === RED).flatMap(([, way]) => way), waits = longest < 1.5 ? [] : B.filter((_, i) => i % 8 === 0).map((b, i) => [(i / 270) * W, 282 - (b.wait / Math.max(10, longest)) * 250]), free = lines.some(([, way]) => way.every(([, at]) => Math.abs(at - y(300_000)) < 0.01) && way[0][0] === 0 && way.at(-1)[0] === W);
    const off = red.length !== waits.length || red.some(([x, y], i) => Math.abs(x - waits[i][0]) + Math.abs(y - waits[i][1]) > 0.01);
    return bad.length || words !== due || off || !free ? `${W} px, ${at}, ${FEES[fee]}, ${SIZES[next]} kB: ${bad.length} columns wrong${off ? ', the red line, too' : ''}${free ? '' : ', no line at 300 kB'}, “${words}”, due “${due}”` : '';
  })).filter(Boolean);
  R.ok(!daily.length, 'the drawing of the three days has 216 columns as high as their blocks, blue up to the median of each and orange above it, with its top, the 300 kB and the days where they belong, and a red line through the waits, in eight storms', daily.join('\n     '));

  // what stands on the page at its start, before anything is touched, and then each of the eight storms
  const seen = new Set(), wrong = [], starts = [];
  // the words beside the two drawings and below the three figures are the mockup's, and so is what the second drawing is called
  const [first1, first2, called2, below] = await mock.evaluate(() => { const r = App.pages.stressnet.root, all = (q) => [...r.querySelectorAll(q)]; return [all('.wrap p')[0].textContent, all('.wrap p').at(-1).textContent, all('.wrap canvas').at(-1).getAttribute('aria-label'), all('.three p').map((e) => e.textContent)]; });
  /** The three figures out of the blocks alone, each with its words. */
  const three = (B) => { const lost = most(B, 'lost'); return [bytes(most(B, 'size')), waits(most(B, 'wait')), !lost ? '0%' : lost < 0.0005 ? 'under 0.1%' : `${(lost * 100).toFixed(1)}%`].map((is, i) => `${is} ${below[i]}`); };
  const asked = (page, value) => until(page.waitForFunction((v) => [...document.querySelectorAll('.dock button')].some((e) => e.textContent === `FCMP++, ${v}`), value));
  await Promise.all([1440, 390].map(async (width) => {
    const page = await open({ still: true, width, height: 844 }), says = async () => text((await page.locator('.dcard :is(b, p)').allInnerTexts()).slice(0, 2).join(' ')), figs = async () => (await page.locator('.wrap .three > div').allInnerTexts()).map(text);
    const number = async () => [text(await page.locator('.sld .num').innerText()), await page.locator('.sld input').getAttribute('aria-valuetext')];
    await ready(page);
    await asked(page, '7.6 kB');
    starts.push(`${await number()} a minute, ${await page.locator('.dock [aria-pressed="true"]').allInnerTexts()} · ${(await figs()).join(' ')} · ${await says()} · ${text(await page.locator('.d-sc').innerText())} · ${(await page.locator('.wrap .src a').evaluateAll((l) => l.map((a) => `${a.textContent.replace(/\s*↗$/, '')}: ${a.href}`))).join(', ')}`);
    for (const [at, fee, next] of kinds) {
      await page.locator('.dock input').fill(String(at));
      for (const name of [FEES[fee], next ? /^FCMP/ : /^Today/]) await page.getByRole('button', { name, exact: typeof name === 'string' }).click();
      const B = storm(rate(at), SIZES[next], fee), longest = most(B, 'wait'), [words] = cards(B, SIZES[next], at, fee), queue = longest >= 1.5, often = about(rate(at)).toLocaleString('en-US');
      seen.add(words.replace(/[\d.,]+/g, 'n'));
      // it is drawn once it is seen
      await page.locator('.wrap .cv').first().scrollIntoViewIfNeeded();
      const card = await says(), figures = await figs(), due = three(B), ear = text(await page.locator('.dcard .sr-only').innerText()), hears = `${often} payments a minute of ${SIZES[next]} kB, at the fee ${FEES[fee]}.`, slider = await number();
      const beside = [...await page.locator('.wrap section .sh p').allTextContents(), ...await page.locator('.wrap .cv').evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')))].map(text).join('\n');
      const should = [`${first1}${queue ? '' : ' Here nobody waits, so there is no red line.'}`, first2, `Three days of blocks and of the queue. The largest block: ${bytes(most(B, 'size'))}. The longest wait: ${waits(longest)}.`, called2].join('\n');
      // the drawing: how high six of the columns are, but for one or two that the red line covers there, and six points of that line
      const drawn = await until(page.waitForFunction(({ sizes, line, top, longest }) => {
        const cv = document.querySelector('.wrap .cv canvas'), W = cv?.clientWidth, base = cv?.clientHeight - 34, h = base - 26, cw = W / 216, q = cv?.width / W;
        if (!W) return false;
        const px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, at = (x, y) => { const o = 4 * (Math.round(y * q) * cv.width + Math.floor(x * q)); return [px[o], px[o + 1], px[o + 2], px[o + 3]]; };
        const dot = ([r, g, b, a]) => a > 60 && (b - r > 60 || (r - b > 60 && g > 0.55 * r)), red = ([r, g, b, a]) => a > 150 && r > 200 && g < 0.6 * r && b < 0.7 * r;
        const reaches = (wait) => base - 4 - (wait / Math.max(10, longest)) * (h - 10), stack = (size) => base - 3 - Math.max(1, Math.round(((size / top) * h) / cw)) * cw;
        const open = sizes.filter(([, size, wait]) => longest < 1.5 || Math.abs(reaches(wait) - stack(size)) > 12), high = open.length > 3 && open.every(([i, size]) => { let y = 20; while (y < base && ![-0.2, 0, 0.2].some((d) => dot(at((i + 0.5 + d) * cw, y)))) y += 1 / q; return Math.abs(y - stack(size)) <= Math.max(2, 0.6 * cw); });
        return high && line.every(([x, wait]) => { const y = reaches(wait); return [-3, -2, -1, 0, 1, 2, 3].some((d) => red(at(x * W, y + d))) === longest >= 1.5; });
      }, { sizes: [8, 40, 77, 110, 150, 180].map((i) => [i, B[i * 10 + 5].size, B[i * 10 + 5].wait]), line: [40, 320, 640, 960, 1280, 1600].map((i) => [i / BLOCKS, B[i].wait]), top: Math.max(330_000, most(B, 'size')), longest }, { timeout: 8000 }));
      if (card !== words || figures.join() !== due.join() || beside !== should || !drawn || ear !== hears || slider.some((s) => s !== often)) wrong.push(`${width} px, ${at}, ${FEES[fee]}, ${SIZES[next]} kB: “${card}”, due “${words}”, ${figures}, due ${due}, slider ${slider}, due ${often}, “${ear}”, due “${hears}”, drawing ${drawn}${beside === should ? '' : `, “${beside}”, due “${should}”`}`);
    }
    await page.context().close();
  }));
  R.ok(starts.length === 2 && starts.every((s) => s === `140,140 a minute, Normal,Today, 1.5 kB · 585 kB the largest block in three days. 3.4 hours the longest wait. 0.1% of his reward is the most that a miner gave up for a larger block. · The queue goes away. At first it is too much. The fees make it worth while to build larger blocks, and after 41 hours everybody gets in at once. · Hour 20 · block 392 kB wait 3.3 hours · ${SOURCES.join(', ')}`), 'it begins with the storm of the mockup: 585 kB, 3.4 hours, 0.1%, 41 hours, and at hour 20 with 392 kB and 3.3 hours; and each source leads to the file that it names', starts.join('\n     '));
  R.ok(seen.size === 8 && !wrong.length, 'the card, the number at the slider, the three figures with their words, those beside the drawings, what is read out, the columns and the red line come from one storm, for each of the eight things that the card can say, at 1440 and 390 px', `${seen.size} · ${wrong.join('\n     ')}`);

  // the numbers that the picture is drawn from: from its first moment into four other storms, and through the whole three days of each
  const films = [[60, 1, 0], [100, 0, 0], [30, 3, 0], [90, 2, 1]], N = 2760, SHIFT = 8 - 0.7 * 3.2;
  const numbers = await mock.evaluate(([films, N]) => {
    const A = App.pages.stressnet, begin = (p, tier, big) => { Object.assign(A, { p, tier, big }); A.redo(); };
    window.__film = true;
    const all = films.map((to) => {
      begin(46, 1, 0);
      Object.assign(A, { h: 20, lt: 100, sz: undefined, so: undefined, bk: undefined, cp: undefined });
      A.state(100);
      begin(...to);
      return Array.from({ length: N }, (_, i) => [...A.state(100 + (i + 1) / 60).a.slice(0, 5)]);
    });
    window.__film = false;
    begin(46, 1, 0);
    return all;
  }, [films, N]);
  const off = films.flatMap(([at, fee, next], k) => {
    const scene = make(), a = new Float32Array(64), show = (i, set) => scene.state({ t: 100 + SHIFT + i / 60, moving: true }, a, set);
    show(0, { at: 46, fee: 1, kb: 1.5, turn: 0 });
    const n = numbers[k].findIndex((due, i) => { show(i + 1, { at, fee, kb: SIZES[next], turn: 1 }); return due.some((x, j) => !(Math.abs(x - a[j]) < 1e-4 * Math.max(1, Math.abs(x)) || (j === 4 && Math.abs(Math.abs(x - a[j]) - 1) < 1e-4))); });
    return n < 0 ? [] : [`${at}, ${FEES[fee]}: after ${(n / 60).toFixed(2)} s ${numbers[k][n].map((x) => x.toFixed(4))}, and here ${[...a.slice(0, 5)].map((x) => x.toFixed(4))}`];
  });
  R.ok(numbers.flat(2).length === films.length * N * 5 && !off.length, `the ${numbers.flat(2).length} numbers that the picture is drawn from are the mockup's, in four storms and through all three days`, off.join(' · '));

  // the picture goes on from hour 20 of its still, and begins again with whatever is changed; the line in the card goes with it
  const live = await open(), hour = () => live.waitForFunction((from) => { const h = +document.querySelector('.d-sc b').textContent; return h > from && h; }, 20, { polling: 50 }).then((h) => h.jsonValue(), () => NaN);
  await live.waitForSelector('.stage canvas.on', { timeout: 60_000 });
  const goes = await hour();
  await live.getByRole('button', { name: 'Fast', exact: true }).click();
  const anew = await until(live.waitForFunction(() => +document.querySelector('.d-sc b').textContent < 3, null, { polling: 50 })), then = await until(live.waitForFunction(() => { const h = +document.querySelector('.d-sc b').textContent; return h > 3 && h < 20; }, null, { polling: 50 }));
  const now = await live.locator('.d-sc').innerText().then(text), [, h, size, wait] = /^Hour (\d+) · block (.+) wait (.+)$/.exec(now) ?? [], fast = storm(rate(46), 1.5, 2);
  R.ok(goes > 20 && goes < 24 && anew && then && fast.slice(h * HOUR, (+h + 1) * HOUR).some((b) => bytes(b.size) === size && waits(b.wait) === wait), 'the hours in the card go with the picture from hour 20 on, and from the start again when something is changed', `${goes} · ${anew} · ${then} · ${now}`);
  await live.context().close();

  const calm = await open({ reducedMotion: 'reduce' }), stands = /The picture stands still and shows the first wind\./, says = () => calm.locator('.dcard').innerText();
  await ready(calm);
  const first = await says();
  await calm.getByRole('button', { name: 'Slow', exact: true }).click();
  const second = await says();
  await calm.getByRole('button', { name: 'Normal', exact: true }).click();
  R.ok(!stands.test(first) && stands.test(second) && !stands.test(await says()), 'where the picture stands still, the card says what it shows as soon as that is something else', second);
  await calm.context().close();

  // the size of a payment with FCMP++ comes from the site's own server, and what is no size takes its button away
  const kind = async (value) => {
    const page = await open({ still: true, feeds: fcmp(value) });
    await ready(page);
    await until(page.waitForFunction((v) => { const b = [...document.querySelectorAll('.dock button')].map((e) => e.textContent); return b.includes(`FCMP++, ${v}`) || !b.some((t) => t.startsWith('FCMP')); }, value));
    const next = page.getByRole('button', { name: /^FCMP/ }), n = await next.count();
    if (n) await next.click();
    const is = [await page.locator('.dock button').count(), text(await page.locator('.dcard').innerText()), (await page.locator('.wrap .three > div').allInnerTexts()).map(text).join()];
    await page.context().close();
    return is;
  };
  // 4.2 kB, because the figures of 8.2 kB are those of the 7.6 kB that are built in
  const [read, unread] = await Promise.all(['4.2 kB', 'about 4 to 5 times today’s'].map(kind)), larger = three(storm(rate(46), 4.2, 1));
  R.ok(read[0] === 6 && read[1].startsWith('140 payments a minute of 4.2 kB, at the fee Normal.') && read[2] === larger.join() && unread[0] === 4 && unread[2] === three(storm(rate(46), 1.5, 1)).join(), 'another size of a payment with FCMP++ changes the storm, and where none can be read, its button is not there', `${read.join(' · ')} · ${unread.join(' · ')}`);
}
