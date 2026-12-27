/** What only the Wind tunnel has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
import { readFileSync } from 'node:fs';

export default async function check({ R, open, load, mock, until, ready }) {
  const { BLOCKS, HOUR, storm, sum, rate, about, bytes, waits } = await load('storm.ts'), { FREE, REWARD, loss, room, fees } = await load('rules.ts'), { default: make } = await load('scene.ts');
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

  // each sentence of the card against the blocks, for other sizes of a payment as well
  const lies = [...SIZES, 0.9, 3, 14.1, 30].flatMap((kb) => FEES.flatMap((name, fee) => places.flatMap((at) => {
    const B = storm(rate(at), kb, fee), { says, why } = sum(B, '99'), last = B.findLastIndex((b) => b.wait >= 1.5) + 1, most = Math.max(...B.map((b) => b.size)), [before, end] = B.slice(-2), comes = rate(at) * 2 * kb * 1000;
    const hours = +(/ after (\d+) hours /.exec(why)?.[1] ?? / after an (hour) /.test(why));
    const holds = {
      'It fits.': !last && most <= 330_000 && why.includes(', or to pay more') === most <= 300_000,
      'The blocks grow with it.': !last && comes > 300_000,
      'The queue goes away.': last > 0 && last < 2160 && Math.abs(last / 30 - hours) <= 0.5,
      'The queue gets shorter.': last === 2160 && end.wait < before.wait && end.size > comes,
      'The queue gets longer.': last === 2160 && end.wait >= before.wait - 1e-6 && (why.includes('allow no more') ? end.size === 2 * 50 * 300_000 && why.includes('grown to 30 MB') : fee < 3 && end.size < 1.5 * end.median),
    }[says];
    return holds ? [] : [`${name}, ${kb} kB, at ${at}: ${says} ${why}`];
  })));
  R.ok(!lies.length, `what the card says holds for each of ${6 * 404} storms, with payments of 0.9 to 30 kB`, lies.slice(0, 6).join('\n     '));

  // what stands on the page at its start, before anything is touched, and then one storm for each of the six things that the card can say
  const kinds = [[46, 1, 0], [20, 1, 0], [48, 3, 0], [60, 1, 0], [80, 0, 0], [95, 2, 1]], seen = new Set(), wrong = [], starts = [];
  await Promise.all([1440, 390].map(async (width) => {
    const page = await open({ still: true, width, height: 844 }), says = async () => text((await page.locator('.dcard :is(b, p)').allInnerTexts()).slice(0, 2).join(' ')), three = () => page.locator('.wrap .fig').allInnerTexts();
    await ready(page);
    starts.push(`${text(await page.locator('.sld .num').innerText())} a minute, ${await page.locator('.dock [aria-pressed="true"]').allInnerTexts()} · ${(await three()).join(' · ')} · ${await says()} · ${text(await page.locator('.d-sc').innerText())}`);
    for (const [at, fee, next] of kinds) {
      await page.locator('.dock input').fill(String(at));
      for (const name of [FEES[fee], next ? /^FCMP/ : /^Today/]) await page.getByRole('button', { name, exact: typeof name === 'string' }).click();
      const B = storm(rate(at), SIZES[next], fee), all = sum(B, about(rate(at)).toLocaleString('en-US')), words = `${all.says} ${all.why}`;
      seen.add(all.says + /allow no more/.test(all.why));
      // it is drawn once it is seen
      await page.locator('.wrap .cv').first().scrollIntoViewIfNeeded();
      const card = await says(), figures = await three();
      const due = [bytes(all.largest), waits(all.longest), !all.lost ? '0%' : all.lost < 0.0005 ? 'under 0.1%' : `${(all.lost * 100).toFixed(1)}%`];
      // the drawing: how high six of the columns are, and six points of the red line
      const drawn = await until(page.waitForFunction(({ sizes, line, top, longest }) => {
        const cv = document.querySelector('.wrap .cv canvas'), W = cv?.clientWidth, base = cv?.clientHeight - 34, h = base - 26, cw = W / 216, q = cv?.width / W;
        if (!W) return false;
        const px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, at = (x, y) => { const o = 4 * (Math.round(y * q) * cv.width + Math.floor(x * q)); return [px[o], px[o + 1], px[o + 2], px[o + 3]]; };
        const dot = ([r, g, b, a]) => a > 60 && (b - r > 60 || (r - b > 60 && g > 0.55 * r)), red = ([r, g, b, a]) => a > 150 && r > 200 && g < 0.6 * r && b < 0.7 * r;
        const high = sizes.every(([i, size]) => { let y = 20; while (y < base && ![-0.2, 0, 0.2].some((d) => dot(at((i + 0.5 + d) * cw, y)))) y += 1 / q; return Math.abs(y - (base - 3 - Math.max(1, Math.round(((size / top) * h) / cw)) * cw)) <= Math.max(2, 0.6 * cw); });
        return high && line.every(([x, wait]) => { const y = base - 4 - (wait / Math.max(10, longest)) * (h - 10); return [-3, -2, -1, 0, 1, 2, 3].some((d) => red(at(x * W, y + d))) === longest >= 1.5; });
      }, { sizes: [8, 40, 77, 110, 150, 190].map((i) => [i, B[i * 10 + 5].size]), line: [40, 320, 640, 960, 1280, 1600].map((i) => [i / BLOCKS, B[i].wait]), top: Math.max(330_000, all.largest), longest: all.longest }, { timeout: 8000 }));
      if (card !== words || figures.join() !== due.join() || !drawn) wrong.push(`${width} px, ${at}, ${FEES[fee]}, ${SIZES[next]} kB: “${card}” and not “${words}”, ${figures}, due ${due}, drawing ${drawn}`);
    }
    await page.context().close();
  }));
  R.ok(starts.length === 2 && starts.every((s) => s === '140 a minute, Normal,Today, 1.5 kB · 585 kB · 3.4 hours · 0.1% · The queue goes away. At first it is too much. The fees make it worth while to build larger blocks, and after 41 hours everybody gets in at once. · Hour 20 · block 392 kB wait 3.3 hours'), 'it begins with the storm of the mockup: 585 kB, 3.4 hours, 0.1%, 41 hours, and at hour 20 with 392 kB and 3.3 hours', starts.join('\n     '));
  R.ok(seen.size === 6 && !wrong.length, 'the card, the three figures, the columns and the red line come from one storm, for each of the six things that the card can say, at 1440 and 390 px', wrong.join('\n     '));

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
