/** What only Lighthouse in fog has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
import { readFileSync } from 'node:fs';

/** On so many nights, one after the other, there is one with none that fits by chance, one with one, and one with five. */
const NIGHTS = 61;

export default async function check({ R, open, load, mock, until, ready }) {
  const T = await load('night.ts'), { lcg } = await load('../random.ts'), nf = (n) => n.toLocaleString('en-US');

  const theirs = await mock.evaluate((n) => { const A = App.pages.viewtags, { seed, B, me, mt } = A, all = []; for (let i = 0; i < n; i++) { A.seed = 3 + i; A.cast(); all.push({ boats: A.B, open: A.mt }); } Object.assign(A, { seed, B, me, mt }); return all; }, NIGHTS);
  const nights = theirs.map((_, i) => T.night(T.FIRST + i)), other = nights.flatMap((n, i) => (n.open === theirs[i].open && n.boats.length === 1024 && n.boats.every((b, k) => { const [x, z, f] = theirs[i].boats[k]; return Math.abs(b.x - x) < 1e-9 && Math.abs(b.z - z) < 1e-9 && b.fits === f > 0 && (k === n.mine) === (f === 2); }) ? [] : [i + 1]));
  R.ok(!other.length && nights[0].open === 4, `${NIGHTS} nights are the mockup's, boat by boat, and on the first ${nights[0].open} of 1,024 have to be opened`, `other nights: ${other.slice(0, 9).join(', ')}`);

  // the 2,048 payments: the mockup's own lines, worked out here beside ours. And the rule, on a thousand nights
  const src = readFileSync(new URL('../../../../../docs/v7-mockups/pages/src/sims/15-viewtags.js', import.meta.url), 'utf8');
  const due = new Function('lcg', `${src.slice(src.indexOf('const R=lcg(98764)'), src.indexOf("$('#vt-a').textContent"))} return T;`)(lcg), many = T.payments();
  let fit = 0;
  for (let s = 1; s <= 1000; s++) fit += T.night(s).open - 1;
  const one = (1000 * 1023) / fit;
  R.ok(many.length === 2048 && many.join() === due.join() && many.filter(Boolean).length === 8 && Math.abs(one / 256 - 1) < 0.05, `of 2,048 payments ${many.filter(Boolean).length} have the right byte, the same ones as in the mockup, and in a thousand nights one in ${one.toFixed(0)} has it by chance`);

  // the card of each of these nights, in words that are made here
  const W = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'], word = (n) => W[n] ?? String(n), byChance = theirs.map((n) => n.open - 1);
  const should = byChance.map((n) => `${word(n + 1)} to open. Every payment carries one byte. Your wallet knows which byte yours would have, and lets ${nf(1023 - n)} go by. ${n ? `${word(n)} ${n === 1 ? 'has' : 'have'} it by chance, and one is yours.` : 'None has it by chance, so this one is yours.'} 1,024 seen · ${n + 1} opened`);
  const page = await open({ reducedMotion: 'reduce' }), card = (p) => p.locator('.dcard').evaluate((e) => [...e.querySelectorAll('b, p, .d-sc')].filter((x) => !x.closest('.d-sc') || x.matches('.d-sc')).map((x) => x.textContent).join(' '));
  await ready(page);
  const says = [];
  for (let i = 0; i < NIGHTS; i++) {
    if (i) await page.getByRole('button', { name: 'Another night' }).click();
    says.push((await card(page)).replace(' The picture stands still and shows the first night, with the byte.', ''));
  }
  const wrong = says.findIndex((s, i) => s !== should[i]);
  R.ok(wrong < 0 && [0, 1, 5].every((n) => byChance.includes(n)), `the card is right on ${NIGHTS} nights, with none, one, five and up to ${Math.max(...byChance)} that fit by chance`, `night ${wrong + 1}: ${says[wrong]}\n     ${should[wrong]}`);
  const big = await page.$$eval('.big3', (all) => all.map((e) => [...e.children].map((x) => x.textContent).join(' ')).join(', and '));
  R.ok(big === `${nf(2048)} of 2,048 without the byte, and ${due.filter(Boolean).length} of 2,048 with it. One in 256 has the right byte by chance`, `below it says how many have to be opened: “${big}”`);
  await page.context().close();

  // the picture: on another night your boat lies elsewhere, and without the byte nobody knows which one is yours
  const live = await open({ pace: 100 }), where = () => live.evaluate(() => { const e = document.querySelector('.stage .lab'); return e?.checkVisibility() ? e.getBoundingClientRect().x + 15 : null; });
  /** Nothing in this picture is green but the light over your boat: so many points of it are to be seen, and the middle one is there. */
  const green = () => live.evaluate(() => {
    const cv = document.querySelector('.stage canvas'), s = cv.getBoundingClientRect(), w = 1440, h = Math.round((w * cv.height) / cv.width), c = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d'), at = [];
    c.drawImage(cv, 0, 0, w, h);
    const px = c.getImageData(0, 0, w, h).data;
    for (let i = 0; i < px.length; i += 4) if (px[i + 1] > px[i] + 30 && px[i + 1] > px[i + 2] + 15) at.push((i / 4) % w);
    return { n: at.length, x: s.x + (at.sort((a, b) => a - b)[at.length >> 1] * s.width) / w };
  });
  await live.waitForSelector('.stage canvas.on', { timeout: 60_000 });
  await live.waitForFunction(() => document.querySelector('.stage .lab[data-on]')?.style.transform);
  const from = await where();
  await live.getByRole('button', { name: 'Another night' }).click();
  await until(live.waitForFunction((x) => Math.abs(document.querySelector('.stage .lab').getBoundingClientRect().x + 15 - x) > 40, from, { timeout: 30_000 }));
  let to = await where(), now = await green();
  for (let i = 0; i < 60 && !(now.n > 100 && Math.abs(now.x - to) < 40); i++) { await live.waitForTimeout(150); to = await where(); now = await green(); }
  R.ok(from !== null && to !== null && Math.abs(to - from) > 40 && Math.abs(now.x - to) < 40, `“Another night”: your boat lies elsewhere, its name at ${Math.round(from)} px and then at ${Math.round(to)}, and its green light goes with it (at ${Math.round(now.x)})`);
  const lit = now.n;
  await live.getByRole('button', { name: 'Without it' }).click();
  let left = lit;
  for (let i = 0; i < 80 && (left > lit / 10 || await where() !== null); i++) { await live.waitForTimeout(150); left = (await green()).n; }
  const text = await card(live);
  R.ok(lit > 100 && left <= lit / 10 && await where() === null && text.startsWith('All 1,024 of them. ') && text.endsWith(' 1,024 seen · 1,024 opened'), `“Without it” takes the name and the green light off your boat (${lit} points of it → ${left}), and the card has all 1,024 opened`, text);
  await live.context().close();
}
