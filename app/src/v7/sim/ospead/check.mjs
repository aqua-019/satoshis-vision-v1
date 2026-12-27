/** What only Camouflage tailor has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
// ci-seconds: 93
import { readFileSync } from 'node:fs';

export default async function check({ R, open, load, until, ready }) {
  const T = await load('tailor.ts'), { ospead } = await load('facts.ts'), { lcg } = await load('../random.ts');
  // the mockup's own lines, worked out here beside ours
  const src = readFileSync(new URL('../../../../../docs/v7-mockups/pages/src/sims/90-ospead.js', import.meta.url), 'utf8'), from = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));
  const { OS, age, ring } = new Function(`${from('const OS=', "simpage('ospead'")} const ${from('yr=s=>', ';let seed=3')}, ${from('ring=(R,CR,CD,D)=>', ',CR=OS.cdf')}; return { OS, age: (i) => one(yr((OS.E(i) + OS.E(i + 1)) / 2)), ring };`)();
  const far = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i]) / b[i])), cuts = Array.from({ length: 101 }, (_, i) => i / 100), best = cuts.map((s) => T.best(T.cut(s)) * 100), figures = (p) => `${p.toFixed(1)} and ${(100 / p).toFixed(1)}`;

  const off = Math.max(far(T.real, OS.RE), far(T.cut(0), OS.TD), far(T.cut(1), OS.NW), far(best, cuts.map((s) => OS.best(OS.RE, OS.cut(s)) * 100))), rise = Math.max(...best.slice(1).map((p, i) => p - best[i])), low = Math.min(...best), at = best.indexOf(low);
  // the real ages lie nearest to a cut a little before the new one, so the figure has its lowest there
  R.ok(off < 1e-9 && figures(best[0]) === '23.5 and 4.2' && figures(best[100]) === '7.6 and 13.2' && figures(best[0]) === ospead.today.join(' and ') && figures(best[100]) === ospead.anew.join(' and ') && rise <= 0.1 && best[100] - low <= 0.25, `today's cut gives ${figures(best[0])} and the new one ${figures(best[100])}, as published, and all 101 cuts are the mockup's. From one to the next it never rises by more than ${rise.toFixed(2)} points, and the new one stands ${(best[100] - low).toFixed(2)} above the lowest, at ${at}`, `off by ${off}`);

  const guessed = [0, 0.4, 1].map((s) => { const D = OS.cut(s), CR = OS.cdf(OS.RE), CD = OS.cdf(D), r = lcg(77), is = T.thousand(T.cut(s)); for (let i = 0; i < 9; i++) r(); return [is.filter(Boolean).length, is.length === 1000 && is.every((v) => v === (ring(r, CR, CD, D).w === 0))]; });
  R.ok(guessed.every(([, same]) => same) && guessed[0][0] === 242 && guessed[2][0] === 60, `of the thousand rings the mockup's ${guessed.map(([n]) => n).join(', ')} are guessed right, ring by ring, with today's cut, one between and the new one`);

  // fifty rings by hand: the share of real coins to decoys for each of the 16 ages, and the highest one
  const page = await open(), D = T.cut(0), seeds = Array.from({ length: 50 }, (_, i) => T.FIRST + i);
  await ready(page);
  const answer = (seed, D, theirs) => {
    const { ages } = T.sixteen(seed, D), share = ages.map((x) => OS.RE[x] / theirs[x]), top = share.lastIndexOf(Math.max(...share)), named = age(ages[top]), own = age(ages[0]);
    return `Ring ${seed - T.FIRST + 1}. ${top === 0 ? `Right this time. He named a coin that is ${named} old, and it was the real one.` : `Wrong. He named a coin that is ${named} old. The real one is ${own === named ? 'just as old' : `${own} old`}.`}`;
  }, due = seeds.map((seed) => answer(seed, D, OS.TD));
  const said = await page.evaluate(async (n) => {
    const p = document.querySelector('.two3 p'), b = [...document.querySelectorAll('button')].find((e) => e.textContent === 'Another sixteen'), all = [p.textContent];
    while (all.length < n) { b.click(); await new Promise(requestAnimationFrame); all.push(p.getAttribute('aria-live') === 'polite' ? p.textContent : `not read out: ${p.textContent}`); }
    return all;
  }, seeds.length), wrong = due.flatMap((s, i) => (s === said[i] ? [] : [`${said[i]} | ${s}`])), kinds = ['Right this time.', ' minutes old. The real one is ', 'just as old'].map((k) => due.filter((s) => s.includes(k)).length);
  R.ok(!wrong.length && kinds.every((n) => n > 0), `“Another sixteen”: in ${seeds.length} rings it names the coin with the highest share of real to decoy and says truthfully whether it was the real one (${kinds[0]} times), or one just as old (${kinds[2]})`, wrong[0]);

  // the button: figure, card, curves and the thousand go together, the ear hears it once, and the drawings do not flicker
  const all = () => page.evaluate(() => [document.querySelector('.d-sc').textContent, document.querySelector('.big3 b').textContent, document.querySelector('.dock input').getAttribute('aria-valuetext'), document.querySelector('.d-say > [aria-hidden] b').textContent].join(' · '));
  const red = () => page.evaluate(() => {
    const cv = document.querySelector('.stage canvas'), c = Object.assign(document.createElement('canvas'), { width: 480, height: 300 }).getContext('2d');
    c.drawImage(cv, 0, 0, 480, 300);
    const d = c.getImageData(0, 0, 480, 300).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] - d[i + 1] > 70 && d[i + 2] > d[i + 1] * 0.8) n++;
    return n;
  });
  const bare = () => page.$$eval('.stage .lab', (e) => e.some((x) => x.textContent === 'a real coin shows here' && x.checkVisibility()));
  await page.waitForSelector('.stage canvas.on', { timeout: 60_000 });
  await page.locator('.two3').scrollIntoViewIfNeeded();
  await until(page.waitForFunction(() => document.querySelectorAll('.two3 canvas').length === 2 && [...document.querySelectorAll('.two3 canvas')].every((c) => c.width > 300)));
  const before = [await all(), await red(), await bare()];
  await page.evaluate(() => {
    const card = document.querySelector('.dcard'), at = { ear: card.querySelector('.sr-only'), score: card.querySelector('.d-sc'), below: document.querySelector('.two3 p') }, w = window.__way = { live: 0, cv: [...document.querySelectorAll('.two3 canvas')] };
    for (const k in at) w[k] = [at[k].textContent];
    w.was = w.cv.map((c) => c.toDataURL());
    new MutationObserver(() => { for (const k in at) if (w[k].at(-1) !== at[k].textContent) { w[k].push(at[k].textContent); w.live += k === 'below' && at[k].getAttribute('aria-live') === 'polite'; } }).observe(document.body, { childList: true, characterData: true, subtree: true });
    document.querySelector('.dock .btn.pri').click();
  });
  await until(page.waitForFunction(() => document.querySelector('.dock input').value === '100' && window.__way.ear.length > 1, null, { timeout: 20_000 }));
  await page.waitForTimeout(700);
  const way = await page.evaluate(() => { const w = window.__way, now = [...document.querySelectorAll('.two3 canvas')]; return { ear: w.ear, score: w.score.map((s) => +s.match(/[\d.]+/)[0]), below: w.below.length - 1, live: w.live, kept: now.length === 2 && now.every((c, i) => c === w.cv[i] && c.toDataURL() !== w.was[i]) }; });
  const up = Math.max(...way.score.slice(1).map((p, i) => p - way.score[i]));
  R.ok(before[0] === 'Right in 23.5 of 100 · as if only 4.2 stood there · 242 · as today · Too short below.' && await all() === 'Right in 7.6 of 100 · as if only 13.2 stood there · 60 · the new one · It fits.' && way.score.length > 5 && up <= 0.1001 && way.kept, `“Cut it anew”: card, slider, curves and the thousand go together, in ${way.score.length - 1} steps, and the drawings keep their canvas`, `${before[0]} → ${await all()} · up by ${up} · kept: ${way.kept}`);
  R.ok(way.ear.length === 2 && way.ear[1].endsWith('Right in 7.6 of 100 rings, as if only 13.2 coins stood there.') && way.below > 0 && !way.live, `the ear hears the outcome once, and none of the ${way.below} answers that the sixteen below give on the way`, `${way.ear.length - 1} times · ${way.ear.at(-1)} · of those below: ${way.live}`);

  // what is bare is red, and it goes when the coat covers it. The picture stands still while nobody sees it, so back to it first
  await page.locator('.stage').scrollIntoViewIfNeeded();
  let left = await red();
  for (let i = 0; i < 100 && left > before[1] / 10; i++) { await page.waitForTimeout(150); left = await red(); }
  R.ok(before[1] > 1000 && left <= before[1] / 10 && before[2] && !await bare(), `with the new cut the red is gone (${before[1]} points of it → ${left}), and so are the words beside it`, `${before[2]} → ${await bare()}`);
  await page.locator('.dock .btn.pri').click();
  let back = await all();
  for (let i = 0; i < 130 && back !== before[0]; i++) { await page.waitForTimeout(150); back = await all(); }
  R.ok(back === before[0] && await page.evaluate(() => window.__way.live) === 0, '“Back to today’s” leads back to where it began, and the answer below is not read out once more', back);

  // asked for while the cut is still on its way: the answer waits until it has come to rest, and is read out once and as a whole
  await page.evaluate(async () => {
    const p = document.querySelector('.two3 p'), all = window.__said = [];
    // a reader speaks what is new in the text, and not that it may speak now
    new MutationObserver(() => { if (p.getAttribute('aria-live') === 'polite' && p.textContent !== all.at(-1)) all.push(p.textContent); }).observe(p, { childList: true, characterData: true, subtree: true });
    document.querySelector('.dock .btn.pri').click();
    await new Promise(requestAnimationFrame);
    [...document.querySelectorAll('button')].find((e) => e.textContent === 'Another sixteen').click();
  });
  await until(page.waitForFunction(() => document.querySelector('.dock input').value === '100' && window.__said.length, null, { timeout: 20_000 }));
  await page.waitForTimeout(700);
  const once = await page.evaluate(() => [...window.__said, `atomic: ${document.querySelector('.two3 p').getAttribute('aria-atomic')}`]), last = answer(T.FIRST + seeds.length, T.cut(1), OS.NW);
  R.ok(once.join('|') === `${last}|atomic: true`, 'one that is asked for on the way is read out once, as a whole, when the cut has come to rest', `${once.join(' | ')}\n     ${last}`);

  // these two have a canvas of their own making, so it is asked here whether they follow the window. One that nobody sees is painted when it comes into sight, so each is looked at in sight, and first in the wide window
  const drawn = page.locator('.two3 .cv'), wide = () => drawn.evaluateAll((all) => all.map((e) => e.clientWidth)), fit = async () => {
    const all = [];
    for (const i of [0, 1]) {
      await drawn.nth(i).scrollIntoViewIfNeeded();
      for (let k = 0; k < 60 && !all[i]; k++) {
        if (k) await page.waitForTimeout(100);
        all[i] = await drawn.nth(i).evaluate((e) => {
          const c = e.querySelector('canvas'), w = c.clientWidth, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          let last = 0;
          for (let i = 3; i < d.length; i += 4) if (d[i]) last = Math.max(last, ((i >> 2) % c.width) / c.width);
          return w === e.clientWidth && last > 0.95;
        });
      }
    }
    return all.join();
  };
  const fits = [await fit()], was = await wide();
  await page.setViewportSize({ width: 900, height: 900 });
  fits.push(await fit());
  const is = await wide();
  R.ok(fits.every((f) => f === 'true,true') && is.every((w, i) => Math.abs(w - was[i]) > 50), `in a narrower window the drawings are as wide as their place (${was.join(' and ')} px, then ${is.join(' and ')}), and painted to its edge`, `${fits.join(' → ')} · ${was.join(' and ')} → ${is.join(' and ')} px`);

  for (const [name, p] of [['Time tide', 'decoy'], ['Murmuration', 'fcmp']]) {
    await page.locator('.three').getByRole('link', { name }).click();
    const there = await until(page.waitForFunction(([name, p]) => location.search === `?p=${p}` && document.querySelector('h1')?.textContent.startsWith(name), [name, p], { timeout: 15_000 }));
    R.ok(there, `it leads to ${name}, and back`, `it shows ${await page.evaluate(() => `${location.search} ${document.querySelector('h1')?.textContent}`)}`);
    await page.goBack();
    await until(page.waitForFunction(() => location.search === '?p=ospead' && document.querySelector('.three'), null, { timeout: 15_000 }));
  }
  await page.context().close();

  // with reduced motion a press is there at once. The ear hears where it leads, once, and at every cut the card has the mockup's words and the figures of this very cut
  const calm = await open({ reducedMotion: 'reduce' }), words = new Function('s', `return ${from("s<.3?'<b>", ",'Right in <b>'")}`), cards = [], theirs = [];
  await ready(calm);
  await calm.evaluate(() => {
    const card = document.querySelector('.dcard'), ear = () => [...card.querySelectorAll('b, p')].filter((e) => !e.closest('[aria-hidden="true"]')).map((e) => e.textContent).join(' '), all = window.__ear = [ear()];
    new MutationObserver(() => { if (ear() !== all.at(-1)) all.push(ear()); }).observe(card, { childList: true, characterData: true, subtree: true });
    document.querySelector('.dock .btn.pri').click();
  });
  await until(calm.waitForFunction(() => window.__ear.at(-1).startsWith('It fits. '), null, { timeout: 5000 }));
  const hears = await calm.evaluate(() => window.__ear.slice(1));
  R.ok(hears.length === 1 && hears[0].endsWith(' Right in 7.6 of 100 rings, as if only 13.2 coins stood there. The picture stands still and shows today’s cut.'), 'with reduced motion, too, the ear hears the outcome once', hears.join(' | '));
  for (const x of [0, 1, 29, 30, 84, 85, 99, 100]) {
    const ear = `${words(x / 100)}<p>Right in ${best[x].toFixed(1)} of 100 rings, as if only ${(100 / best[x]).toFixed(1)} coins stood there.</p>`;
    await calm.locator('.dock input').fill(String(x));
    await until(calm.waitForFunction((ear) => document.querySelector('.d-say > .sr-only').innerHTML === ear, ear, { timeout: 3000 }));
    cards.push(await calm.evaluate(() => [document.querySelector('.d-say > [aria-hidden]').innerHTML, document.querySelector('.d-sc').textContent, document.querySelector('.dock input').getAttribute('aria-valuetext'), document.querySelector('.big3 b').textContent, document.querySelector('.d-say > .sr-only').innerHTML].join(' · ')));
    theirs.push([words(x / 100), `Right in ${best[x].toFixed(1)} of 100 · as if only ${(100 / best[x]).toFixed(1)} stood there`, x === 0 ? 'as today' : x === 100 ? 'the new one' : `${x}%`, T.thousand(T.cut(x / 100)).filter(Boolean).length, ear].join(' · '));
  }
  const odd = cards.findIndex((c, i) => c !== theirs[i]);
  R.ok(odd < 0 && new Set(theirs.map((c) => c.slice(0, 20))).size === 3, `at ${cards.length} cuts the card has the mockup's words, all three of them, to be seen and to be heard, and with the slider and the thousand the figures of this very cut`, `${cards[odd]}\n     ${theirs[odd]}`);
  await calm.context().close();

  // on a processor six times slower, there and back. What else runs on this computer only adds time, so the quickest of eight ways counts
  const slow = await open(), ways = [];
  await ready(slow);
  await slow.locator('.two3').scrollIntoViewIfNeeded();
  await until(slow.waitForFunction(() => document.querySelectorAll('.two3 canvas').length === 2));
  await (await slow.context().newCDPSession(slow)).send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await slow.evaluate(() => { window.__held = []; new PerformanceObserver((l) => window.__held.push(...l.getEntries().flatMap((f) => f.scripts).filter((s) => /\/assets\//.test(s.sourceURL)).map((s) => Math.round(s.duration)))).observe({ type: 'long-animation-frame' }); });
  while (ways.length < 8 && !(ways.at(-1) <= 50)) {
    const end = ways.length % 2 ? '0' : '100';
    await slow.evaluate(() => { window.__held.length = 0; document.querySelector('.dock .btn.pri').click(); });
    const there = await until(slow.waitForFunction((end) => document.querySelector('.dock input').value === end, end, { timeout: 30_000 }));
    await slow.waitForTimeout(300);
    ways.push(there ? Math.max(0, ...await slow.evaluate(() => window.__held)) : Infinity);
  }
  R.ok(Math.min(...ways) <= 50, `and on a processor six times slower no piece of the way takes longer than 50 ms (${Math.min(...ways)})`, `${ways.join(', ')} ms, there and back and there again`);
  await slow.context().close();
}
