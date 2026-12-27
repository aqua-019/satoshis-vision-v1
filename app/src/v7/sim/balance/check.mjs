/** What only Balance has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */

const SENDERS = ['An honest payment', 'Make up some coins', 'A box with less than nothing'];
const nf = (x) => x.toLocaleString('en-US'), xmr = (x) => (x < 0 ? '−' : '') + (Math.abs(x) / 100).toFixed(2);

/** Of each picture the 64 numbers that the scene gives to it, how many points it has, where they are and what each one is, and the camera. */
const watching = (page) => page.addInitScript(() => {
  const { uniform1fv: put, uniformMatrix4fv: look, bufferData: send, drawArrays: draw } = WebGL2RenderingContext.prototype;
  WebGL2RenderingContext.prototype.uniform1fv = function (at, a) { if (a.length === 64) window.__a = Array.from(a); return put.call(this, at, a); };
  WebGL2RenderingContext.prototype.uniformMatrix4fv = function (at, turned, m) { window.__m = Array.from(m); return look.call(this, at, turned, m); };
  WebGL2RenderingContext.prototype.bufferData = function (to, data, use) { if (data.length > 1e5) window.__sent = [...(window.__sent ?? []), data.slice()].slice(-4); return send.call(this, to, data, use); };
  WebGL2RenderingContext.prototype.drawArrays = function (mode, first, n) { if (mode === this.POINTS) window.__points = n; return draw.call(this, mode, first, n); };
});

export default async function check({ R, open, load, mock, until, ready }) {
  const { letters, lock, weigh } = await load('letters.ts'), { most } = await load('facts.ts');

  // the payments of the mockup, from the one that the page opens with on, with each of the three senders, and its table for them
  const theirs = await mock.evaluate(() => {
    App.go('balance');
    const A = App.pages.balance, all = [], { seed, mode, opn, V } = A;
    A.opn = 1;
    for (let n = 0; n < 40; n++) {
      if (n) A.cast();
      for (const sender of [0, 1, 2]) { A.mode = sender; A.set(); all.push([seed - 1 + n, sender, A.W, [...document.querySelectorAll('#ba-t li:not(.hd)')].map((e) => [e.querySelector('i').textContent, +e.querySelector('b').textContent.replaceAll(',', ''), e.className && getComputedStyle(e.querySelector('b')).color])]); }
    }
    Object.assign(A, { seed, mode, opn, V }); A.set();
    return all;
  });
  const mine = ([n, sender]) => { const l = letters(n, sender), w = weigh(l); return { l, w, rows: [[xmr(l.in[0]), w.in[0]], [xmr(l.in[1]), w.in[1]], ['', w.left], [xmr(l.pay), w.pay], [xmr(l.change), w.change], [xmr(l.fee), w.fee], ['', w.right]] }; };
  const other = theirs.filter((t) => { const { l, rows, w } = mine(t); return [...l.in, -100, l.pay, l.change, l.fee].join() !== t[2].map((x) => Math.round(x * 100)).join() || JSON.stringify(rows) !== JSON.stringify(t[3].map((r) => r.slice(0, 2))) || w.level !== (t[3][6][2] === 'rgb(140, 255, 184)'); });
  R.ok(theirs.length === 120 && !other.length && theirs[0][0] === 12 && lock(0, 1) === 7 && lock(1) === 3_914_491, `${theirs.length} payments are the mockup's: every amount, every lock and both products. A lock is 7 to the power of a random number times 3,914,491 to the power of the amount`, other.slice(0, 2).map((t) => JSON.stringify([t, mine(t)])).join('\n     '));

  // a thousand payments of each sender, and the scale against the amounts themselves
  const odd = [], sum = (l) => l.in[0] + l.in[1] - l.pay - l.change - l.fee, holds = (x) => x >= 0 && x <= most.xmr * 100, tally = [0, 0, 0], signs = [0, 0, 0, 0];
  for (let n = 0; n < 1000; n++) for (const sender of [0, 1, 2]) {
    const l = letters(n, sender), w = weigh(l);
    if (w.level !== (sum(l) === 0) || w.proven !== [l.pay, l.change].every(holds) || sum(l) !== [0, -500, 0][sender] || (sender === 2 && l.change !== -300) || (sender < 2 && !w.proven)) odd.push(`${n}, sender ${sender}`);
    if (w.level && w.proven) tally[sender]++;
    [...l.in, l.pay, l.change].forEach((x, i) => { signs[i] = Math.max(signs[i], xmr(x).length); });
  }
  R.ok(!odd.length && tally.join() === '1000,0,0', 'a thousand payments of each sender: the products agree when the amounts do and differ when they do not. The one with minus three agrees as well, and is refused all the same', `${odd.slice(0, 5).join(' · ')} · let through: ${tally}`);

  // what the page says of each sender, with the letters closed and open; and closed ones give no amount away
  const page = await open({ still: true }), wrong = [], leaks = [], press = (name) => page.getByRole('button', { name, exact: true }).press('Enter');
  await ready(page);
  const VERDICT = [['It balances.', 'and the same', 'rgb(140, 255, 184)'], ['Five coins too many.', 'and not the same', 'rgb(255, 122, 142)'], ['The scale is fooled.', 'and the same', 'rgb(140, 255, 184)']];
  const says = () => page.evaluate(() => {
    const words = (e) => e.textContent.replace(/\s+/g, ' ').trim();
    return {
      title: words(document.querySelector('.dcard b')), card: words(document.querySelector('.dcard')), score: words(document.querySelector('.d-sc')), heard: window.__heard.join(' '), name: document.querySelector('.stage').getAttribute('aria-label'),
      rows: [...document.querySelectorAll('.lck li:not(.hd)')].map((e) => [words(e.querySelector('i')), +e.querySelector('b').textContent.replaceAll(',', '')]), product: [...document.querySelectorAll('.lck .sum span')].map(words).at(-1), color: getComputedStyle([...document.querySelectorAll('.lck .sum b')].at(-1)).color,
      // every word and every attribute of the site, wherever they stand
      all: [...document.querySelectorAll('*')].flatMap((e) => [...e.attributes].map((a) => a.value).concat([...e.childNodes].filter((x) => x.nodeType === 3 || x.nodeType === 8).map((x) => x.data))).join('\n') + document.title + location.href,
    };
  });
  for (const n of [12, 13]) {
    for (const sender of [0, 1, 2]) {
      await press(SENDERS[sender]);
      const { l, w, rows } = mine([n, sender]), [title, product, color] = VERDICT[sender], shut = await says(), secret = [...l.in, l.pay, l.change].flatMap((x) => [xmr(x), xmr(Math.abs(x)), String(Math.abs(x) / 100)]).filter((x) => x.length > 3);
      const told = rows.map(([a, b], i) => [i === 2 || i === 6 ? '' : i === 5 ? a : '· · ·sealed', b]);
      if (shut.title !== title || shut.product !== `Multiplied, ${product}` || shut.color !== color || JSON.stringify(shut.rows) !== JSON.stringify(told) || shut.score !== 'in: ? · out: ? · fee: 0.01') wrong.push(`closed ${n} ${sender}: ${JSON.stringify({ ...shut, all: 0 })}`);
      leaks.push(...secret.filter((x) => shut.all.includes(x) || (n === 12 && shut.heard.includes(x))).map((x) => `${x} of payment ${n}, sender ${sender}`));
      if (n === 12) continue;
      await press('Open the letters');
      const free = await says();
      if (free.title !== title || JSON.stringify(free.rows) !== JSON.stringify(rows) || free.score !== `${xmr(l.in[0])} + ${xmr(l.in[1])} in · ${xmr(l.pay)} + ${xmr(l.change)} + 0.01 out` || w.level !== (product === 'and the same')) wrong.push(`open ${n} ${sender}: ${JSON.stringify({ ...free, all: 0 })}`);
      await press('Close the letters');
    }
    if (n === 12) await press('Another payment');
  }
  R.ok(!wrong.length, 'the page says of each sender what the sums say, in words and not in colour alone: the second one tips the scale, the third one balances and is refused. The fee is open always', wrong.slice(0, 2).join('\n     '));
  R.ok(!leaks.length, 'letters that are closed give no amount away: not in a word of the page, not in an attribute, not in what was read out', leaks.slice(0, 6).join(' · '));
  await page.context().close();

  // a lock of ten digits has room in its column, on a phone as well
  const narrow = [];
  let long = 0;
  for (const width of [390, 1440]) {
    const p = await open({ still: true, width, ...(width < 700 ? { height: 844, hasTouch: true, isMobile: true } : {}) });
    await ready(p);
    await p.getByRole('button', { name: 'Open the letters' }).click();
    for (let n = 0; n < 6; n++) {
      if (n === 3) await p.getByRole('button', { name: 'Another payment' }).click();
      await p.getByRole('button', { name: SENDERS[n % 3], exact: true }).click();
      const rows = await p.$$eval('.lck li:not(.hd)', (all) => all.map((e) => { const box = (x) => { const r = document.createRange(); r.selectNodeContents(x); return r.getBoundingClientRect(); }, b = box(e.querySelector('b')), i = box(e.querySelector('i')); return [e.textContent, b.right <= e.getBoundingClientRect().right + 1 && b.left > Math.max(i.right, box(e.querySelector('span')).right)]; }));
      long += rows.filter(([t]) => /\d,\d{3},\d{3},\d{3}$/.test(t)).length;
      narrow.push(...rows.filter(([, fits]) => !fits).map(([t]) => `${width} px: ${t}`));
    }
    await p.context().close();
  }
  R.ok(long > 6 && !narrow.length, `every lock has room in its column, at 390 and 1440 px (${long} of them have ten digits)`, narrow.slice(0, 4).join(' · '));

  // and the picture does what the page says
  const live = await open({ before: watching }), click = (name) => live.getByRole('button', { name, exact: true }).click(), seen = {};
  const comes = (what, i, from, to) => until(live.waitForFunction(([i, from, to]) => window.__a?.[i] >= from && window.__a[i] <= to, [i, from, to], { timeout: 15_000 })).then((yes) => { seen[what] = yes; });
  /** The points of the next picture are there. Its figures are made of other signs, and so of another number of points. */
  const next = async (what, name) => {
    const was = await live.evaluate(() => window.__points);
    await click(name);
    seen[what] = await until(live.waitForFunction((n) => window.__points > 100_000 && window.__points !== n, was, { timeout: 15_000 }));
  };
  await live.waitForSelector('.stage canvas.on', { timeout: 60_000 });
  await comes('level at first', 0, -0.001, 0.001);
  await comes('closed at first', 1, 0, 0);
  await next('it takes the letters of the second sender', SENDERS[1]);
  await comes('it tips for five too many', 0, -0.2001, -0.19);
  await next('and those of the third', SENDERS[2]);
  await comes('it is level for less than nothing', 0, -0.01, 0.001);
  await comes('and that letter is red', 15, 0.95, 1);
  await click('Open the letters');
  await comes('they open', 1, 0.95, 1);
  // 16.87 and 6.92, 26.78 and −3.00: no payment has longer ones
  const room = [];
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    await live.setViewportSize({ width, height });
    await until(live.waitForFunction((tall) => window.__m[0] > window.__m[5] === tall, width < height, { timeout: 15_000 }));
    room.push(await live.evaluate(() => {
      const [P, , , K] = window.__sent, a = window.__a, m = window.__m, at = [[], [], [], [], []];
      for (let i = 0; i < K.length / 4; i++) {
        const [kind, , k] = K.subarray(4 * i), b = 16 + 4 * k, s = k < 2 ? -1 : 1;
        if (kind !== 4 || k > 4) continue;
        // as the shader hangs them over their pans
        const [x, y, z] = [s * Math.cos(a[0]) * 236, 54 + s * Math.sin(a[0]) * 236, 0].map((v, j) => v + a[b + j] + (P[3 * i + j] + (j === 1 ? 50 : 0)) * a[b + 3]);
        at[k].push(((m[0] * x + m[4] * y + m[8] * z + m[12]) / (m[3] * x + m[7] * y + m[11] * z + m[15])) * innerWidth / 2);
      }
      at.forEach((all) => all.sort((p, q) => p - q));
      // where one sign ends and the next begins no point lies, and those steps are much longer than the ones inside of a sign
      const steps = at.flatMap((all) => all.slice(1).map((x, i) => x - all[i])), inside = Math.max(...steps);
      return { over: [[0, 1], [3, 4]].map(([p, q]) => at[q][0] - at[p].at(-1)), inside, signs: steps.filter((x) => x > inside * 0.4).length + 4 };
    }));
  }
  R.ok(signs.join() === '5,4,5,5' && room.every((r) => r.signs === 19 && r.over.every((x) => x > r.inside * 1.5)), `with the letters open the two amounts over a pan stand clear of each other, even the longest: ${room.map((r, i) => `${r.over.map((x) => x.toFixed(1)).join(' and ')} px lie between them at ${[390, 1440][i]} px, and ${r.inside.toFixed(1)} at most between two signs of one`).join(', ')}`, JSON.stringify([signs, room]));
  await next('they hold the next amounts', 'Another payment');
  R.ok(Object.values(seen).every(Boolean), `the picture does what the page says: ${Object.keys(seen).join(', ')}`, JSON.stringify(seen));
  await live.context().close();
}
