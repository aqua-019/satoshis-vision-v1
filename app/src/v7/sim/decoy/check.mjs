/** What only Time tide has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
export default async function check({ R, open, load, mock, until, ready }) {
  const T = await load('tide.ts'), { curve } = await load('facts.ts');

  // the casts of the mockup, from the one that the page opens with on
  const theirs = await mock.evaluate(() => { const A = App.pages.sim, { seed } = A, all = []; for (let s = seed; s < seed + 20; s++) for (const even of [0, 1]) { Object.assign(A, { seed: s, even }); A.cast(); all.push([s, even, A.real, A.L, A.X]); } Object.assign(A, { seed, even: 0 }); A.cast(); return all; });
  const near = (a, b) => a.flat().every((x, i) => Math.abs(x - b.flat()[i]) < 1e-9);
  const other = theirs.filter(([s, even, real, L, X]) => { const c = T.cast(s, !!even); return c.real !== real || !near(c.ages, L) || !near(c.at, X); });
  R.ok(!other.length && theirs[0][0] === 47, `${theirs.length} casts are the mockup's, number by number`, other.map((o) => o.slice(0, 2).join(' ')).join(', '));

  // the wallet's curve, summed up in small steps between the youngest and the oldest age, and where its quarters lie
  const steps = 200_000, dL = (T.OLDEST - T.YOUNGEST) / steps, sum = [0];
  for (let i = 0; i < steps; i++) { const L = T.YOUNGEST + (i + 0.5) * dL; sum.push(sum[i] + Math.exp((curve.shape - 1) * Math.log(L) - curve.rate * L)); }
  const due = [0.25, 0.5, 0.75].map((q) => Math.exp(T.YOUNGEST + sum.findIndex((s) => s >= q * sum[steps]) * dL));
  const ages = Array.from({ length: 1000 }, (_, i) => T.cast(i + 1).ages).flat().sort((a, b) => a - b), got = [0.25, 0.5, 0.75].map((q) => Math.exp(ages[Math.floor(q * ages.length)]));
  const off = got.map((g, i) => g / due[i] - 1), days = (s) => (s / 86400).toFixed(2);
  R.ok(curve.shape === 19.28 && curve.rate === 1.61 && ages.length === 16_000 && off.every((o) => Math.abs(o) < 0.05), `the ages of a thousand casts lie as the wallet's curve has them: quarters at ${got.map(days).join(', ')} days, and it says ${due.map(days).join(', ')}`);

  // how often the newest one is the real one: what the page says, and thirty thousand other payments
  const page = await open({ still: true });
  await ready(page);
  const says = (await page.locator('.big3 b').allInnerTexts()).map(Number), often = [false, true].map((even) => Array.from({ length: 30 }, (_, i) => T.newest(1000 + i, even).filter(Boolean).length).reduce((a, b) => a + b) / 30);
  R.ok(says.length === 2 && says.every((n, i) => n === [T.newest(33), T.newest(77, true)][i].filter(Boolean).length && Math.abs(n - often[i]) < 3 * Math.sqrt(often[i] * (1 - often[i] / 1000))), `the newest one is the real one in ${says.join(' and in ')} of 1,000, as the page says, and in ${often.map((n) => n.toFixed(1)).join(' and ')} on average`);

  // what the card says of a guess, and how it counts
  const card = () => page.locator('.dcard').evaluate((e) => { const c = e.cloneNode(true); for (const x of c.querySelectorAll('.sr-only')) x.remove(); return [...c.querySelectorAll('b, p, .d-sc')].filter((x) => !x.parentElement.closest('.d-sc, p')).map((x) => x.textContent.trim()).join(' '); }), press = (name) => page.getByRole('button', { name, exact: true }).click();
  const pick = async (k) => { await page.locator('.spots button').nth(k).focus(); await page.keyboard.press('Enter'); };
  const now = T.cast(47), rank = now.ages.filter((L) => L <= now.ages[now.real]).length;
  const names = await page.locator('.spots button').evaluateAll((all) => all.map((e) => e.getAttribute('aria-label')));
  R.ok(names.length === 16 && names.every((n, k) => n === `Buoy ${k + 1} of 16, ${T.age(now.ages[k])} old`), 'each buoy is read out with its number and its age, which is how far out it lies in the picture', names.find((n, k) => n !== `Buoy ${k + 1} of 16, ${T.age(now.ages[k])} old`));
  await pick(now.real);
  const right = await card();
  await press('Cast again');
  const next = T.cast(48), wrong = (next.real + 1) % 16;
  await pick(wrong);
  const no = await card(), ear = await page.locator('.dcard p .sr-only').textContent(), ring = await page.locator('.spots button').evaluateAll((all) => all.flatMap((e, i) => (e.hasAttribute('data-on') ? [i] : [])));
  R.ok(rank === 9 && right.startsWith(`Right. That was luck. It is ${T.age(now.ages[now.real])} old, number 9 of 16 by age.`) && / 1 right of 1 · luck alone: 1 in 16$/.test(right), 'the first cast: the real one is the ninth of sixteen by age, and to guess it is luck', right);
  R.ok(no.startsWith(`No. It was the orange one. It is ${T.age(next.ages[next.real])} old,`) && no.includes(`Yours was ${T.age(next.ages[wrong])} old.`) && / 1 right of 2 · luck/.test(no) && ring.join() === String(next.real) && ear.trim() === `It is buoy ${next.real + 1}.`, 'a wrong guess: it says how old both are, and which was the real one', `${no} · ring ${ring} · ${ear}`);
  await press('Picked evenly from all years');
  const anew = await card(), even = T.cast(49, true);
  await pick(even.real);
  const plain = await card();
  R.ok(/ No guess yet$/.test(anew) && /^Right\. It is /.test(plain) && / 1 right of 1$/.test(plain), 'the other way to pick starts a new count, and to be right is no luck there', `${anew} · ${plain}`);
  await page.getByRole('link', { name: /OSPEAD simulator/ }).click();
  R.ok(await until(page.waitForFunction(() => location.search === '?p=ospead' && /^Camouflage tailor/.test(document.querySelector('h1')?.textContent), null, { timeout: 15_000 })), 'it leads to the simulator of OSPEAD');
  await page.context().close();

  // on a phone the real one of the first cast lies outside the picture
  for (const reducedMotion of ['reduce', 'no-preference']) {
    const phone = await open({ width: 390, height: 844, hasTouch: true, isMobile: true, reducedMotion, pace: 250 });
    await ready(phone);
    await phone.getByRole('button', { name: 'Show me' }).tap();
    const edge = await until(phone.waitForFunction((k) => {
      const e = document.querySelectorAll('.spots button')[k], b = e.getBoundingClientRect(), s = e.closest('.stage').getBoundingClientRect(), style = getComputedStyle(e);
      return e.hasAttribute('data-on') && e.dataset.off === 'left' && b.x >= s.x && b.x < s.x + 4 && style.visibility === 'visible' && style.boxShadow.includes('rgb(255, 178, 122)') && getComputedStyle(e, '::after').content === '"→"' && getComputedStyle(e, '::after').transform.startsWith('matrix(-1');
    }, now.real, { timeout: 8000 }));
    R.ok(edge, `390 px, ${reducedMotion === 'reduce' ? 'reduced motion' : 'with motion'}: the real one lies outside the picture, and a ring with an arrow at its edge shows where`, await phone.locator('.spots button').nth(now.real).evaluate((e) => `${e.outerHTML} ${getComputedStyle(e).boxShadow} ${getComputedStyle(e, '::after').content}`));
    await phone.context().close();
  }

  // the picture itself shows which one was real: there it turns from violet to orange
  const live = await open(), warm = () => live.evaluate((k) => {
    const cv = document.querySelector('.stage canvas'), b = document.querySelectorAll('.spots button')[k].getBoundingClientRect(), s = cv.getBoundingClientRect(), q = cv.width / s.width, c = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d');
    c.drawImage(cv, (b.x + b.width / 2 - s.x - 14) * q, (b.y + b.height / 2 - s.y - 14) * q, 28 * q, 28 * q, 0, 0, 1, 1);
    const [r, , blue] = c.getImageData(0, 0, 1, 1).data;
    return r - blue;
  }, now.real);
  await live.waitForSelector('.stage canvas.on', { timeout: 60_000 });
  await live.waitForFunction(() => document.querySelector('.spots button').style.transform);
  const cold = await warm();
  await live.getByRole('button', { name: 'Show me' }).click();
  let hot = cold;
  for (let i = 0; i < 60 && hot < 20; i++) { await live.waitForTimeout(150); hot = await warm(); }
  // violet has more blue than red and orange more red, and what runs along the lines only makes violet paler
  R.ok(cold < 0 && hot >= 20, `“Show me” turns the real one from violet to orange in the picture (${cold} → ${hot})`);
  await live.context().close();
}
