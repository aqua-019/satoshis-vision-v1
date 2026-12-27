/** What only the Two-key chamber has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */

/** Which dots of a drawing are lit, in rows of 50. The mockup draws the same thousand. */
const lit = (cv) => {
  const g = cv.width / 50, px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, at = (i, j) => px[4 * (Math.floor((Math.floor(i / 50) + 0.5) * g) * cv.width + Math.floor(((i % 50) + 0.5) * g)) + j];
  return Array.from({ length: 1000 }, (_, i) => i).filter((i) => at(i, 0) - at(i, 2) > 100);
};
/** The 64 numbers of each picture: how far each of the twelve crystals has grown, and whether the wallet is looking. */
const watching = (page) => page.addInitScript(() => {
  const put = WebGL2RenderingContext.prototype.uniform1fv;
  WebGL2RenderingContext.prototype.uniform1fv = function (at, a) { if (a.length === 64) window.__a = Array.from(a); return put.call(this, at, a); };
});
const nf = (x) => x.toLocaleString('en-US'), one = (s) => s.replace(/\s+/g, ' ').trim();

export default async function check({ R, open, load, mock, until, ready }) {
  const S = await load('secret.ts');

  // the first forty throws of the mockup, its ten of a thousand, and its card for one payment up to twelve
  const theirs = await mock.evaluate((lit) => {
    App.go('stealth');
    const A = App.cur, all = (id) => [...document.querySelectorAll(`${id} dd`)].map((e) => +e.textContent.replaceAll(',', '')), throws = [], cards = [], { n, wal } = A;
    for (let i = 0; i < 40; i++) { throws.push([...all('#tk-s'), ...all('#tk-w')]); document.querySelector('#tk-r').click(); }
    A.draw();
    for (const w of [0, 1]) for (let k = 1; k <= 12; k++) { Object.assign(A, { n: k, wal: w }).tell(); cards.push(['.dcard b', '.dcard p', '.dcard .d-sc'].map((s) => A.root.querySelector(s).textContent)); }
    Object.assign(A, { n, wal }).tell();
    return { throws, cards, ten: (0, eval)(`(${lit})`)(document.querySelector('#tk-g2')) };
  }, String(lit));
  const steps = ({ dice, sent, sender, wallet }) => [dice, sent, S.PUBLIC, sender, S.YOURS, sent, sent, wallet];
  let q = S.FIRST;
  const throws = theirs.throws.map(() => { const t = steps(S.roll(q)); q = S.next(q); return t; });
  R.ok(throws.length === 40 && JSON.stringify(throws) === JSON.stringify(theirs.throws) && throws[0].join() === '57412,897840,364280,478901,48271,897840,897840,478901', `${throws.length} throws are the mockup's, step by step on both sides. The first: the dice show ${nf(throws[0][0])}, and both get ${nf(throws[0][3])}`, JSON.stringify([throws[0], theirs.throws[0]]));

  // a thousand throws, held against sums that stand nowhere in the page: big numbers, one factor after the other from the top bit down
  const pow = (b, e) => [...e.toString(2)].reduce((x, bit) => (x * x * (bit === '1' ? BigInt(b) : 1n)) % 1_000_003n, 1n), odd = [];
  q = S.FIRST;
  for (let i = 0; i < 1000; i++, q = S.next(q)) { const { dice, sent, sender, wallet } = S.roll(q); if (sender !== wallet || sent === sender || BigInt(sent) !== pow(2, dice) || BigInt(sender) !== pow(2, BigInt(dice) * 48271n) || dice < 1000 || dice > 90999) odd.push(dice); }
  R.ok(!odd.length, 'a thousand throws: both sides find the same secret, and for none of them is it what is sent along', `the dice of those that do not: ${odd.slice(0, 5)}`);

  // the page says so, and one more throw works with the keyboard alone and by touch alone, and is read out once
  const says = (page) => page.evaluate(() => ({ steps: [...document.querySelectorAll('.wrap .dh dd')].map((e) => +e.textContent.replaceAll(',', '')), sum: document.querySelector('.dhs b').textContent, heard: window.__told, live: document.querySelectorAll('.wrap :is([aria-live], [role="status"], [role="alert"])').length }));
  const wrong = [], due = (i) => ({ steps: throws[i], sum: `${nf(throws[i][3])} = ${nf(throws[i][7])}` });
  for (const [how, o] of [['the keyboard', {}], ['touch', { width: 390, height: 844, hasTouch: true, isMobile: true }]]) {
    const page = await open({ still: true, ...o }), roll = page.getByRole('button', { name: 'Roll the dice again' });
    await ready(page);
    await page.evaluate(() => { const e = document.querySelector('.dhs [role="status"]'); window.__told = []; new MutationObserver(() => window.__told.push(e.textContent)).observe(e, { childList: true, characterData: true, subtree: true }); });
    for (let i = 0; i < 3; i++) {
      if (i) await (how === 'touch' ? roll.tap() : roll.press('Enter'));
      const said = await says(page), told = Array.from({ length: i }, (_, k) => `The dice show ${nf(throws[k + 1][0])}. The sender gets ${nf(throws[k + 1][3])}, and your wallet gets ${nf(throws[k + 1][7])}.`);
      if (JSON.stringify(said) !== JSON.stringify({ ...due(i), heard: told, live: 1 })) wrong.push(`${how}, throw ${i + 1}: ${JSON.stringify(said)}`);
    }
    if (how === 'touch') { await page.context().close(); continue; }

    // the ten, and the card for each number of payments
    await page.locator('.two3 .cv').first().scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelectorAll('.two3 .cv canvas').length === 2);
    const grids = await page.evaluate((lit) => [...document.querySelectorAll('.two3 .cv canvas')].map((0, eval)(`(${lit})`)), String(lit)), figures = (await page.locator('.big3 b').allInnerTexts()).join();
    R.ok(!grids[0].length && grids[1].join() === theirs.ten.join() && theirs.ten.length === 10 && S.PAID.size === 10 && theirs.ten.every((i) => S.PAID.has(i)) && figures === '0,10', `of a thousand boxes none is lit for the world, and for the wallet the mockup's ten are: ${grids[1].join(', ')}`, JSON.stringify({ grids, theirs: theirs.ten, figures }));
    const other = [], card = () => page.evaluate(() => ['.dcard b', '.dcard p', '.dcard .d-sc'].map((s) => document.querySelector(s).textContent));
    for (const wallet of [0, 1]) {
      await page.getByRole('button', { name: ['What the world sees', 'What your wallet sees'][wallet] }).press('Enter');
      // it opens with four, goes up to twelve and begins anew with one
      for (let k = 0; k < 12; k++) {
        const n = ((3 + k) % 12) + 1, mine = await card(), them = [...theirs.cards[wallet * 12 + n - 1]];
        if (wallet) them[1] += ' Spending them takes a second key.';
        if (mine.map(one).join('|') !== them.map(one).join('|')) other.push(`${n}: ${mine.join('|')} · and there ${them.join('|')}`);
        await page.getByRole('button', { name: 'Pay again' }).press('Enter');
      }
    }
    R.ok(!other.length, 'the card is the mockup\'s for one payment up to twelve, as the world sees them and as the wallet does, and after twelve it begins anew', other.slice(0, 3).join('\n     '));
    await page.context().close();
  }
  R.ok(!wrong.length, 'the dice can be rolled again with the keyboard alone and by touch alone: both sides show the next pair, step by step, and it is read out once', wrong.join('\n     '));

  // in the picture one more crystal grows for each payment, and the wallet's eyes tie them together
  const live = await open({ before: watching }), grown = (n, least) => until(live.waitForFunction(([n, least]) => { const g = window.__a?.slice(16, 28); return g?.every((x, k) => (k < n ? x > 0 : x === 0)) && g[n - 1] >= least; }, [n, least], { timeout: 20_000 }));
  await live.waitForSelector('.stage canvas.on', { timeout: 60_000 });
  const pay = live.getByRole('button', { name: 'Pay again' }), seen = [await grown(4, 0.5)];
  await pay.click();
  seen.push(await until(live.waitForFunction(() => { const g = window.__a.slice(16, 28); return g[4] > 0 && g[4] < 1; }, null, { timeout: 5000 })), await grown(5, 1));
  for (let n = 6; n <= 12; n++) await pay.click();
  seen.push(await grown(12, 0));
  await pay.click();
  seen.push(await grown(1, 1));
  await live.getByRole('button', { name: 'What your wallet sees' }).click();
  seen.push(await until(live.waitForFunction(() => window.__a[1] > 0.95, null, { timeout: 10_000 })));
  await live.getByRole('button', { name: 'What the world sees' }).click();
  seen.push(await until(live.waitForFunction(() => window.__a[1] < 0.05, null, { timeout: 10_000 })));
  R.ok(seen.every(Boolean), 'in the picture there are four crystals, a fifth grows with the next payment, there are twelve at most and then one again, and they light up for the wallet alone', `four · the fifth begins · is there · twelve · one · the wallet · the world: ${seen.join(', ')}`);
  await live.context().close();
}
