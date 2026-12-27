/** What only Botanical bloom has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
// ci-seconds: 85
import { readFileSync } from 'node:fs';

export default async function check({ R, open, load, mock, until, ready }) {
  const T = await load('stem.ts'), { rule } = await load('facts.ts'), { lcg } = await load('../random.ts'), lit = (all) => all.filter(Boolean).length;

  // the stems of the mockup, from the first on. It cuts one after 17 hops, and by the rule it goes on
  const theirs = await mock.evaluate(() => { const A = App.pages.dandelion, { seed, n, sway, top, sum, num, tell } = A, all = []; Object.assign(A, { seed: 5, tell: null }); for (let i = 0; i < 300; i++) { A.cast(!i); all.push([A.n, A.sway, ...A.top]); } Object.assign(A, { seed, n, sway, top, sum, num, tell }); return all; });
  const stems = theirs.map((_, i) => T.stem(T.FIRST + i)), long = stems.filter((s) => s.hops > 17).length;
  const other = stems.flatMap(({ hops, sway, top }, i) => ((hops > 17 ? theirs[i][0] === 17 : [hops, sway, ...top].every((x, k) => Math.abs(x - theirs[i][k]) < 1e-9)) ? [] : [i]));
  R.ok(!other.length && stems[0].hops === 7 && long > 0, `300 stems are the mockup's, number by number, but for ${long} that it cuts after 17 hops`, `other ones: ${other.slice(0, 9).join(', ')} · longer than 17: ${long}`);

  // the network and the 3,000 stems: the mockup's own lines, worked out here beside ours
  const src = readFileSync(new URL('../../../../../docs/v7-mockups/pages/src/sims/10-dandelion.js', import.meta.url), 'utf8'), lines = src.slice(src.indexOf('const N=600,'), src.indexOf('A.draw=()=>'));
  const run = (lines) => new Function('lcg', '$', `${lines} return { flood: F, stem: S, long: H };`)(lcg, () => ({})), due = run(lines);
  const work = T.guesses();
  let step = work.next();
  while (!step.done) step = work.next();
  const is = step.value, same = ['flood', 'stem', 'long'].every((k) => is[k].join() === due[k].join());
  R.ok(same && lit(is.flood) === 231 && lit(is.stem) === 97 && is.flood.length === 1000 && is.stem.length === 1000 && T.COMPUTERS === 600 && T.LISTEN === 60, `on the mockup's network the first guess is right for ${lit(is.flood)} of 1,000 told at once and for ${lit(is.stem)} with a stem, payment by payment, and ${T.STEMS} stems are as long as there`, `the mockup has ${lit(due.flood)} and ${lit(due.stem)} · ${is.long} · ${due.long}`);
  // the same once more, but what is guessed from a bloom counts for nothing
  const straight = lit(run(lines.replace('return flood(at)', 'return flood(at),-1')).stem);

  const many = Array.from({ length: 10_000 }, (_, i) => T.stem(i + 6).hops), mean = many.reduce((a, b) => a + b) / many.length;
  R.ok(rule.tells === 20 && Math.abs(mean - 5) <= 0.25 && Math.min(...many) === 1, `ten thousand stems have ${mean.toFixed(2)} hops on average, and the shortest has ${Math.min(...many)}`);

  // the page: what it says after each payment, and that it was worked out in pieces. The processor is six times slower, and what else runs on this computer only adds time: so the quickest of four pages counts
  const slow = async (p) => (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: 6 });
  let page, came = false;
  const held = [], card = () => page.locator('.dcard').evaluate((e) => [e.querySelector('b').textContent, e.querySelector('.d-sc').textContent].join(' ')), says = [], should = [];
  while (held.length < 4 && !(came && held.at(-1) <= 50)) {
    await page?.context().close();
    page = await open({ reducedMotion: 'reduce', before: slow });
    await ready(page);
    came = await until(page.waitForFunction(() => [...document.querySelectorAll('.big3')].map((e) => [...e.children].map((x) => x.textContent).join(' ')).join(' | ') === '231 of 1,000 given away when the sender tells everybody at once | 97 of 1,000 given away with a stem before the bloom', null, { timeout: 15_000 }));
    held.push(Math.max(0, ...await page.evaluate(() => new Promise((done) => { const all = []; new PerformanceObserver((l) => all.push(...l.getEntries())).observe({ type: 'long-animation-frame', buffered: true }); setTimeout(() => done(all.flatMap((f) => f.scripts).filter((s) => /\/form-/.test(s.sourceURL)).map((s) => Math.round(s.duration))), 300); }))));
  }
  R.ok(came && held.at(-1) <= 50, `the page says 231 without a stem and 97 with one, and on a processor six times slower no piece of its script takes longer than 50 ms (${held.at(-1)})`, `said so: ${came} · ${held.join(', ')} ms, one page after the other`);
  let sum = 7;
  for (let k = 2; k <= 6; k++) {
    await page.getByRole('button', { name: 'Send another' }).click();
    says.push(await card());
    sum += theirs[k - 1][0];
    should.push(`${theirs[k - 1][0] === 1 ? 'One hop' : `${theirs[k - 1][0]} hops`} in the dark. ${k} payments · on average ${(sum / k).toFixed(1)} hops`);
  }
  R.ok(says.join() === should.join() && should.some((s) => s.startsWith('One hop ')), 'five more payments: the card names the hops of each, one or many, and counts on', `${says.join(' | ')}\n     ${should.join(' | ')}`);
  await page.getByRole('button', { name: 'What a listener sees' }).click();
  const told = await page.evaluate(() => [document.querySelector('.dcard p').textContent, document.querySelector('.two3').closest('section').querySelector('.sh p').textContent]), two = ['he doesn’t, unless he stands on the stem.', 'With a stem, that happens almost only when the sender hands it straight to one of them.'];
  R.ok(straight < lit(is.stem) && straight >= 0.9 * lit(is.stem) && two.every((s, i) => told[i].endsWith(s)), `the page says “${two[0]}” and “${two[1]}”, and it was so ${straight} of the ${lit(is.stem)} times`, told.join(' | '));
  await page.context().close();

  // what a listener sees: the light of the sender goes out, and only the bloom has a name
  const live = await open({ pace: 100, before: (p) => p.addInitScript(() => { const own = WebGL2RenderingContext.prototype.uniform1fv; WebGL2RenderingContext.prototype.uniform1fv = function (at, a) { if (a.length === 64) window.__given = Array.from(a); return own.call(this, at, a); }; }) }), names = () => live.$$eval('.stage .lab', (all) => all.filter((e) => e.checkVisibility()).map((e) => e.textContent).join()), glow = () => live.evaluate(() => {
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

  /** Where the name of the bloom hangs, 104 px above it, and how far from there its light lies, up or down: the seeds are violet, the listener's rings rose, and the stem and the sender orange. */
  const bloom = () => live.evaluate(() => {
    const cv = document.querySelector('.stage canvas'), s = cv.getBoundingClientRect(), w = 720, h = Math.round((w * s.height) / s.width), c = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d'), light = [];
    c.drawImage(cv, 0, 0, w, h);
    const px = c.getImageData(0, 0, w, h).data, name = [...document.querySelectorAll('.stage .lab')].find((e) => e.textContent === 'heard here first' && e.checkVisibility())?.getBoundingClientRect().y;
    for (let i = 0; i < px.length; i += 4) if (px[i] > px[i + 1] + 20 && px[i + 2] > px[i + 1]) light.push(Math.floor(i / 4 / w));
    return name === undefined || light.length < 5000 ? null : { name, off: s.y + (light[light.length >> 1] * s.width) / w - name - 104 };
  });
  // both times the light may lie 30 px beside it, so the names have to be more than 60 apart: a light that stays where it was never fits both
  const grown = async (not) => { let b; for (let i = 0; i < 100; i++) { b = await bloom(); if (b && Math.abs(b.name - not) > 60 && Math.abs(b.off) <= 30) break; await live.waitForTimeout(150); } return b; };
  const one = await grown(-1000);
  await live.getByRole('button', { name: 'Send another' }).click();
  const next = await grown(one?.name);
  // which one it is, the card says: on a busy computer one more may have come by itself. The picture has 17 beads
  const now = async () => {
    const [n, dark, ...given] = await live.evaluate(() => [+document.querySelector('.dcard .sr-only').textContent.match(/\d+/)[0], document.querySelector('.dcard b').textContent, ...[8, 6, 2, 3, 4].map((i) => window.__given[i])]), { hops, sway, top } = T.stem(T.FIRST + n - 1), due = [Math.min(hops, 17), sway, ...top];
    return { hops, fits: n > 1 && due.every((v, i) => Math.abs(v - given[i]) < 0.001) && dark === `${hops === 1 ? 'One hop' : `${hops} hops`} in the dark.`, why: `payment ${n}: ${dark} · the picture is given ${given.join(', ')} · due ${due.join(', ')}` };
  };
  let grew = await now();
  for (let i = 0; i < 40 && !grew.fits; i++) { await live.waitForTimeout(150); grew = await now(); }
  R.ok(one && next && Math.abs(next.name - one.name) > 60 && [one, next].every((b) => Math.abs(b.off) <= 30) && grew.fits, `“Send another” grows another stem in the picture, with the ${grew.hops} hops that the card names: the name goes from ${one?.name.toFixed(0)} to ${next?.name.toFixed(0)} px, and the light of the bloom goes with it (${one?.off.toFixed(0)} and ${next?.off.toFixed(0)} px beside it)`, grew.why);
  await live.context().close();

  // the next one comes by itself after 19 seconds of the picture, and nobody is interrupted by it. The page's clock stands, and goes in steps of 0.4 seconds, the longest that a picture may take
  const later = await open({ before: async (p) => { await p.clock.install({ time: '2026-12-27T12:00:00Z' }); await p.clock.pauseAt('2026-12-27T12:01:00Z'); } });
  for (const end = Date.now() + 60_000; Date.now() < end && !await later.$('.stage canvas.on');) await later.clock.fastForward(400);
  const heard = () => later.evaluate(() => window.__heard.length), was = await heard(), gone = async (says) => {
    for (let i = 0; i < 90; i++) { const [now, at] = await later.evaluate(() => [document.querySelector('.dcard .sr-only').textContent, performance.now() / 1000]); if (now !== says) return at; await later.clock.fastForward(400); }
    return NaN;
  };
  const second = await gone('Payment 1. '), third = await gone('Payment 2. '), took = third - second;
  R.ok(took > 18.5 && took < 20 && await heard() === was, `by itself the next payment comes after ${took.toFixed(0)} seconds, and it is not read out`, `after ${took.toFixed(1)} seconds · read out ${await heard() - was} times`);
  await later.context().close();
}
