/** What only Botanical bloom has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
import { readFileSync } from 'node:fs';

/** The last column of the histogram says that it holds the longer ones as well, and the mockup's has no name. */
export default async function check({ R, open, load, mock, until, ready }) {
  const T = await load('stem.ts'), { rule } = await load('facts.ts'), { lcg } = await load('../random.ts'), lit = (all) => all.filter(Boolean).length;

  // the stems of the mockup, from the first on. It cuts one after 17 hops, and by the rule it goes on
  const theirs = await mock.evaluate(() => { const A = App.pages.dandelion, { seed, n, sway, top, sum, num, tell } = A, all = []; Object.assign(A, { seed: 5, tell: null }); for (let i = 0; i < 300; i++) { A.cast(!i); all.push([A.n, A.sway, ...A.top]); } Object.assign(A, { seed, n, sway, top, sum, num, tell }); return all; });
  const stems = theirs.map((_, i) => T.stem(T.FIRST + i)), long = stems.filter((s) => s.hops > 17).length;
  const other = stems.flatMap(({ hops, sway, top }, i) => ((hops > 17 ? theirs[i][0] === 17 : [hops, sway, ...top].every((x, k) => Math.abs(x - theirs[i][k]) < 1e-9)) ? [] : [i]));
  R.ok(!other.length && stems[0].hops === 7 && long > 0, `300 stems are the mockup's, number by number, but for ${long} that it cuts after 17 hops`, `other ones: ${other.slice(0, 9).join(', ')} · longer than 17: ${long}`);

  // the network and the 3,000 stems: the mockup's own lines, worked out here beside ours
  const src = readFileSync(new URL('../../../../../docs/v7-mockups/pages/src/sims/10-dandelion.js', import.meta.url), 'utf8');
  const due = new Function('lcg', '$', `${src.slice(src.indexOf('const N=600,'), src.indexOf('A.draw=()=>'))} return { flood: F, stem: S, long: H };`)(lcg, () => ({}));
  const work = T.guesses();
  let step = work.next();
  while (!step.done) step = work.next();
  const is = step.value, same = ['flood', 'stem', 'long'].every((k) => is[k].join() === due[k].join());
  R.ok(same && lit(is.flood) === 231 && lit(is.stem) === 97 && is.flood.length === 1000 && is.stem.length === 1000 && T.COMPUTERS === 600 && T.LISTEN === 60, `on the mockup's network the first guess is right for ${lit(is.flood)} of 1,000 told at once and for ${lit(is.stem)} with a stem, payment by payment, and ${T.STEMS} stems are as long as there`, `the mockup has ${lit(due.flood)} and ${lit(due.stem)} · ${is.long} · ${due.long}`);

  const many = Array.from({ length: 10_000 }, (_, i) => T.stem(i + 6).hops), mean = many.reduce((a, b) => a + b) / many.length;
  R.ok(rule.tells === 20 && Math.abs(mean - 5) <= 0.25 && Math.min(...many) === 1, `ten thousand stems have ${mean.toFixed(2)} hops on average, and the shortest has ${Math.min(...many)}`);

  // the page: what it says after each payment, and that it was worked out in pieces. The processor is six times slower
  const slow = async (p) => (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: 6 });
  const page = await open({ reducedMotion: 'reduce', before: slow }), card = () => page.locator('.dcard').evaluate((e) => [e.querySelector('b').textContent, e.querySelector('.d-sc').textContent].join(' ')), says = [], should = [];
  await ready(page);
  const came = await until(page.waitForFunction(() => [...document.querySelectorAll('.big3 b')].map((e) => e.textContent).join() === '231,97', null, { timeout: 15_000 }));
  const held = await page.evaluate(() => new Promise((done) => { const all = []; new PerformanceObserver((l) => all.push(...l.getEntries())).observe({ type: 'long-animation-frame', buffered: true }); setTimeout(() => done(all.flatMap((f) => f.scripts).filter((s) => /\/form-/.test(s.sourceURL)).map((s) => Math.round(s.duration))), 300); }));
  R.ok(came && Math.max(0, ...held) <= 50, `the page says 231 and 97, and on a processor six times slower no piece of its script takes longer than 50 ms (${Math.max(0, ...held)})`, `said so: ${came} · ${held.join(', ')} ms`);
  let sum = 7;
  for (let k = 2; k <= 6; k++) {
    await page.getByRole('button', { name: 'Send another' }).click();
    says.push(await card());
    sum += theirs[k - 1][0];
    should.push(`${theirs[k - 1][0] === 1 ? 'One hop' : `${theirs[k - 1][0]} hops`} in the dark. ${k} payments · on average ${(sum / k).toFixed(1)} hops`);
  }
  R.ok(says.join() === should.join() && should.some((s) => s.startsWith('One hop ')), 'five more payments: the card names the hops of each, one or many, and counts on', `${says.join(' | ')}\n     ${should.join(' | ')}`);
  await page.context().close();

  // what a listener sees: the light of the sender goes out, and only the bloom has a name
  const live = await open({ pace: 100 }), names = () => live.$$eval('.stage .lab', (all) => all.filter((e) => e.checkVisibility()).map((e) => e.textContent).join()), glow = () => live.evaluate(() => {
    const cv = document.querySelector('.stage canvas'), { width: W, height: H } = cv, c = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d'), M = window.__at ??= (() => { const s = cv.getBoundingClientRect(), b = [...document.querySelectorAll('.stage .lab')].find((e) => e.textContent === 'the sender').getBoundingClientRect(); return [(b.x - 16 - s.x) / s.width, (b.y - 10 - s.y) / s.height]; })();
    c.drawImage(cv, M[0] * W - W / 80, M[1] * H - W / 80, W / 40, W / 40, 0, 0, 1, 1);
    const [r, , b] = c.getImageData(0, 0, 1, 1).data;
    return r - b;
  });
  await live.waitForSelector('.stage canvas.on', { timeout: 60_000 });
  await live.waitForFunction(() => document.querySelector('.stage .lab[data-on]')?.style.transform);
  const before = [await names(), await glow()];
  await live.getByRole('button', { name: 'What a listener sees' }).click();
  await until(live.waitForFunction(() => /heard here first/.test([...document.querySelectorAll('.stage .lab')].filter((e) => e.checkVisibility()).map((e) => e.textContent).join()), null, { timeout: 15_000 }));
  let left = await glow();
  for (let i = 0; i < 60 && left > before[1] / 4; i++) { await live.waitForTimeout(150); left = await glow(); }
  const after = await names();
  R.ok(before[0] === 'the sender' && after === 'heard here first' && before[1] > 40 && left <= before[1] / 4, `“What a listener sees” puts the light of the sender out (${before[1]} → ${left}), and the name stands at the bloom`, `${before[0]} → ${after}`);
  await live.context().close();

  // the next one comes by itself after 19 seconds of the picture, and nobody is interrupted by it. The page's clock goes in steps of 0.4 seconds, the longest that a picture may take
  const later = await open({ before: (p) => p.clock.install() });
  for (let i = 0; i < 100 && !await later.$('.stage canvas.on'); i++) await later.clock.fastForward(400);
  const heard = () => later.evaluate(() => window.__heard.length), was = await heard(), gone = async (says) => {
    for (let i = 0; i < 90; i++) { const [now, at] = await later.evaluate(() => [document.querySelector('.dcard .sr-only').textContent, performance.now() / 1000]); if (now !== says) return at; await later.clock.fastForward(400); }
    return NaN;
  };
  const second = await gone('Payment 1. '), third = await gone('Payment 2. '), took = third - second;
  R.ok(took > 18.5 && took < 22 && await heard() === was, `by itself the next payment comes after ${took.toFixed(0)} seconds, and it is not read out`, `after ${took.toFixed(1)} seconds · read out ${await heard() - was} times`);
  await later.context().close();
}
