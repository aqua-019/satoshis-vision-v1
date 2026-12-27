/** What only the Wind tunnel has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
import { readFileSync } from 'node:fs';

export default async function check({ R, open, load, mock, until, ready }) {
  const { BLOCKS, HOUR, storm, sum, rate, about, bytes, waits, kB } = await load('storm.ts'), { FREE, REWARD, loss, room, fees } = await load('rules.ts'), { default: make } = await load('scene.ts'), { cost } = await load('drawings.ts');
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
   */
  const cards = (B, kb, at) => {
    const often = (rate(at) < 100 ? Math.round(rate(at)) : rate(at) < 1000 ? Math.round(rate(at) / 10) * 10 : Math.round(rate(at) / 50) * 50).toLocaleString('en-US'), comes = rate(at) * 2 * kb * 1000, all = B.length;
    const last = B.findLastIndex((b) => b.wait >= 1.5) + 1, peak = B.reduce((k, b, i) => (b.wait > B[k].wait ? i : k), 0) + 1, most = Math.max(...B.map((b) => b.size)), full = B.findIndex((b) => b.size >= 2 * 50 * 300_000) + 1, hours = (n) => Math.round(n / 30);
    const grows = B.slice(1, peak).every((b, i) => b.wait > B[i].wait), falls = B.slice(peak).every((b) => b.size > comes), first = B[0].size < comes, stays = last === all && B.at(-1).size < comes;
    return [
      [!last && most <= 300_000, `It fits. ${often} payments a minute go into blocks of the usual size. Nobody has to wait, or to pay more.`],
      [!last && most > 300_000 && most <= 330_000, `It fits. ${often} payments a minute go into blocks of the usual size. Nobody has to wait.`],
      [!last && most > 330_000 && comes > 300_000, `The blocks grow with it. ${often} payments a minute are more than 300 kB a block, and the fees pay for the room. Nobody has to wait.`],
      [last && last < all && first && most > 300_000, `The queue goes away. At first it is too much. The fees make it worth while to build larger blocks, and after ${hours(last) === 1 ? 'an hour' : `${hours(last)} hours`} everybody gets in at once.`],
      [last === all && peak < all && first && grows && falls, `The queue stays. It gets longer for ${hours(peak)} hours. Then more payments go into a block than come, but after three days it is still there.`],
      [stays && grows && full, `The queue gets longer. After ${hours(full)} hours the blocks have grown to 30 MB, and the rules allow no more so soon. The payments wait, whatever they pay.`],
      [stays && grows && !full, `The queue gets longer. At this fee it doesn’t pay to grow beyond ${most < 999_500 ? `${Math.round(most / 1000)} kB` : `${(most / 1e6).toFixed(1)} MB`} in three days. The payments wait, or they pay more.`],
    ].filter(([is]) => is).map(([, words]) => words);
  };
  const heard = new Set(), lies = [...SIZES, 0.9, 3, 14.1, 30].flatMap((kb) => FEES.flatMap((name, fee) => places.flatMap((at) => {
    const B = storm(rate(at), kb, fee), { says, why } = sum(B, about(rate(at)).toLocaleString('en-US')), due = cards(B, kb, at);
    heard.add(`${says} ${why}`.replace(/[\d.,]+ (payments|hours|kB in|MB)/g, 'n $1').replace('an hour ', 'n hours '));
    return due.length === 1 && due[0] === `${says} ${why}` ? [] : [`${name}, ${kb} kB, at ${at}: “${says} ${why}”, due “${due.join('” or “')}”`];
  })));
  R.ok(!lies.length && heard.size === 8, `every word of the card holds for each of ${6 * 404} storms, with payments of 0.9 to 30 kB: how long the queue grows, when it is gone, what the blocks have, and whether anybody waits`, `${heard.size} different · ${lies.slice(0, 6).join('\n     ')}`);

  // what a larger block costs, as it is drawn: at each place as many dots as the program leaves of the reward, and orange above the median
  const costly = (W) => {
    const cols = new Map(), words = [], pen = new Proxy({}, { set: (o, k, v) => { o[k] = v; return true; }, get: (o, k) => o[k] ?? {
      arc: (x, y) => { const k = x.toFixed(2), c = cols.get(k) ?? { x, n: 0, fill: new Set() }; c.n++; c.fill.add(o.fillStyle); cols.set(k, c); }, fillText: (t, x) => words.push([t, Math.round((x / W) * 2.2 * 100) / 100]), measureText: () => ({ width: 40 }),
    }[k] ?? (() => {}) });
    cost(pen, W, 230, () => '#ffffff');
    const bad = [...cols.values()].filter(({ x, n, fill }) => { const times = (x / W) * 2.2, left = Number(reward(300_000n, big(Math.round(times * 300_000)))) / Number(BASE); return Math.abs(n - 24 * left) > 0.51 || [...fill].join() !== (times > 1 + 1e-9 ? '#FFB070' : '#7FC4FF'); });
    return [cols.size, bad.length, words.map(([t]) => t).join()].join(' · ');
  };
  const drawn2 = [1100, 358].map(costly), WORDS = (t) => `the median,1.5 times,${t},0.6 XMR,0.45 XMR`;
  R.ok(drawn2[0] === `157 · 0 · ${WORDS('twice, and no more')}` && drawn2[1] === `51 · 0 · ${WORDS('twice')}`, 'the drawing of what a larger block costs has at every place as many dots as the program leaves of the reward, and orange ones above the median', drawn2.join('\n     '));

  // what stands on the page at its start, before anything is touched, and then one storm for each of the eight things that the card can say
  const kinds = [[46, 1, 0], [20, 1, 0], [41, 2, 0], [48, 3, 0], [60, 1, 0], [80, 0, 0], [80, 1, 0], [95, 2, 1]], seen = new Set(), wrong = [], starts = [];
  // the words beside the two drawings are the mockup's, and so is what the second one is called
  const [first1, first2, called2] = await mock.evaluate(() => { const r = App.pages.stressnet.root, all = (q) => [...r.querySelectorAll(q)]; return [all('.wrap p')[0].textContent, all('.wrap p').at(-1).textContent, all('.wrap canvas').at(-1).getAttribute('aria-label')]; });
  await Promise.all([1440, 390].map(async (width) => {
    const page = await open({ still: true, width, height: 844 }), says = async () => text((await page.locator('.dcard :is(b, p)').allInnerTexts()).slice(0, 2).join(' ')), three = () => page.locator('.wrap .fig').allInnerTexts();
    await ready(page);
    starts.push(`${text(await page.locator('.sld .num').innerText())} a minute, ${await page.locator('.dock [aria-pressed="true"]').allInnerTexts()} · ${(await three()).join(' · ')} · ${await says()} · ${text(await page.locator('.d-sc').innerText())}`);
    for (const [at, fee, next] of kinds) {
      await page.locator('.dock input').fill(String(at));
      for (const name of [FEES[fee], next ? /^FCMP/ : /^Today/]) await page.getByRole('button', { name, exact: typeof name === 'string' }).click();
      const B = storm(rate(at), SIZES[next], fee), all = sum(B, ''), [words] = cards(B, SIZES[next], at), queue = all.longest >= 1.5;
      seen.add(words.replace(/[\d.,]+/g, 'n'));
      // it is drawn once it is seen
      await page.locator('.wrap .cv').first().scrollIntoViewIfNeeded();
      const card = await says(), figures = await three();
      const due = [bytes(all.largest), waits(all.longest), !all.lost ? '0%' : all.lost < 0.0005 ? 'under 0.1%' : `${(all.lost * 100).toFixed(1)}%`];
      const beside = [...await page.locator('.wrap section .sh p').allTextContents(), ...await page.locator('.wrap .cv').evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')))].map(text).join('\n');
      const should = [`${first1}${queue ? '' : ' Here nobody waits, so there is no red line.'}`, first2, `Three days of blocks and of the queue. The largest block: ${due[0]}. The longest wait: ${due[1]}.`, called2].join('\n');
      // the drawing: how high six of the columns are, but for one or two that the red line covers there, and six points of that line
      const drawn = await until(page.waitForFunction(({ sizes, line, top, longest }) => {
        const cv = document.querySelector('.wrap .cv canvas'), W = cv?.clientWidth, base = cv?.clientHeight - 34, h = base - 26, cw = W / 216, q = cv?.width / W;
        if (!W) return false;
        const px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, at = (x, y) => { const o = 4 * (Math.round(y * q) * cv.width + Math.floor(x * q)); return [px[o], px[o + 1], px[o + 2], px[o + 3]]; };
        const dot = ([r, g, b, a]) => a > 60 && (b - r > 60 || (r - b > 60 && g > 0.55 * r)), red = ([r, g, b, a]) => a > 150 && r > 200 && g < 0.6 * r && b < 0.7 * r;
        const reaches = (wait) => base - 4 - (wait / Math.max(10, longest)) * (h - 10), stack = (size) => base - 3 - Math.max(1, Math.round(((size / top) * h) / cw)) * cw;
        const open = sizes.filter(([, size, wait]) => longest < 1.5 || Math.abs(reaches(wait) - stack(size)) > 12), high = open.length > 3 && open.every(([i, size]) => { let y = 20; while (y < base && ![-0.2, 0, 0.2].some((d) => dot(at((i + 0.5 + d) * cw, y)))) y += 1 / q; return Math.abs(y - stack(size)) <= Math.max(2, 0.6 * cw); });
        return high && line.every(([x, wait]) => { const y = reaches(wait); return [-3, -2, -1, 0, 1, 2, 3].some((d) => red(at(x * W, y + d))) === longest >= 1.5; });
      }, { sizes: [8, 40, 77, 110, 150, 180].map((i) => [i, B[i * 10 + 5].size, B[i * 10 + 5].wait]), line: [40, 320, 640, 960, 1280, 1600].map((i) => [i / BLOCKS, B[i].wait]), top: Math.max(330_000, all.largest), longest: all.longest }, { timeout: 8000 }));
      if (card !== words || figures.join() !== due.join() || beside !== should || !drawn) wrong.push(`${width} px, ${at}, ${FEES[fee]}, ${SIZES[next]} kB: “${card}”, due “${words}”, ${figures}, due ${due}, drawing ${drawn}${beside === should ? '' : `, “${beside}”, due “${should}”`}`);
    }
    await page.context().close();
  }));
  R.ok(starts.length === 2 && starts.every((s) => s === '140 a minute, Normal,Today, 1.5 kB · 585 kB · 3.4 hours · 0.1% · The queue goes away. At first it is too much. The fees make it worth while to build larger blocks, and after 41 hours everybody gets in at once. · Hour 20 · block 392 kB wait 3.3 hours'), 'it begins with the storm of the mockup: 585 kB, 3.4 hours, 0.1%, 41 hours, and at hour 20 with 392 kB and 3.3 hours', starts.join('\n     '));
  R.ok(seen.size === 8 && !wrong.length, 'the card, the three figures, the words beside the drawings, the columns and the red line come from one storm, for each of the eight things that the card can say, at 1440 and 390 px', `${seen.size} · ${wrong.join('\n     ')}`);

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
    const page = await open({ still: true, feeds: (url) => (url.search === '?src=upgrade&part=protocols' ? { status: 'live', facts: { schema: 1, checkedAt: '2100-01-01T00:00:00Z', protocols: [{ id: 'fcmp', state: '', now: '', figures: [{ id: 'size', name: '', value, note: '' }] }] } } : null) });
    await ready(page);
    await until(page.waitForFunction((v) => { const b = [...document.querySelectorAll('.dock button')].map((e) => e.textContent); return b.includes(`FCMP++, ${v}`) || !b.some((t) => t.startsWith('FCMP')); }, value));
    const next = page.getByRole('button', { name: /^FCMP/ }), n = await next.count();
    if (n) await next.click();
    const is = [await page.locator('.dock button').count(), text(await page.locator('.dcard').innerText()), (await page.locator('.wrap .fig').allInnerTexts()).join()];
    await page.context().close();
    return is;
  };
  // 4.2 kB, because the figures of 8.2 kB are those of the 7.6 kB that are built in
  const [read, unread] = await Promise.all(['4.2 kB', 'about 4 to 5 times today’s'].map(kind)), larger = sum(storm(rate(46), 4.2, 1), '');
  R.ok(read[0] === 6 && read[1].startsWith('140 payments a minute of 4.2 kB, at the fee Normal.') && read[2].startsWith(`${bytes(larger.largest)},${waits(larger.longest)},`) && unread[0] === 4 && unread[2].startsWith('585 kB,3.4 hours,'), 'another size of a payment with FCMP++ changes the storm, and where none can be read, its button is not there', `${read.join(' · ')} · ${unread.join(' · ')}`);
}
