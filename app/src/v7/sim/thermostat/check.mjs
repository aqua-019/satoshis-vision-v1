/** What only the Thermostat has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */

/** What Monero's own next_difficulty says for the twenty rows below: difficulty.cpp of 26 Dec 2026, compiled as it is. */
const MONERO = `726171218938 752050392271 768711917502 737536514023 711024422035 736236823108 721598575177 728601399703 801951827299 770137669975
  674334512865 686591216434 655695292442 663793880548 684092924184 655413548145 653431690298 45413932435 45764177630 6669963770`.split(/\s+/);

/** Every grain and every curve of a drawing is written down, in its pixels. */
const INK = () => {
  const P = CanvasRenderingContext2D.prototype, { arc, beginPath, moveTo, lineTo, stroke } = P;
  P.arc = function (x, y, ...a) { (this.canvas.__grains ??= []).push([x, y]); return arc.call(this, x, y, ...a); };
  P.beginPath = function () { this.__line = []; return beginPath.call(this); };
  P.moveTo = function (x, y) { this.__line?.push([x, y]); return moveTo.call(this, x, y); };
  P.lineTo = function (x, y) { this.__line?.push([x, y]); return lineTo.call(this, x, y); };
  P.stroke = function (...a) { if (this.__line?.length > 9) (this.canvas.__curves ??= {})[this.strokeStyle] = this.__line; return stroke.apply(this, a); };
};

export default async function check({ R, open, load, mock, until, ready }) {
  const T = await load('run.ts'), scene = (await load('scene.ts')).default, { lcg } = await load('../random.ts'), mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

  // Monero's rule, for twenty rows of times and work. From the sixth on the clocks are up to two hours off, and from the eleventh on some of them up to a week
  const rows = MONERO.map((_, k) => {
    const r = lcg(k + 1), times = [], work = [];
    let t = 1_790_000_000, w = 600_000_000_000_000_000n;
    for (let i = 0; i < ([720, 719, 601, 600, 2][k - 15] ?? 735); i++) {
      t += Math.ceil(-Math.log(1 - r()) * 120); w += BigInt(Math.floor((1 + r()) * 5e11));
      times.push(t + (k < 5 ? 0 : Math.floor((r() - 0.5) * (k > 9 && i % 12 === 0 ? 1_209_600 : 14_400)))); work.push(w);
    }
    return [times, work];
  });
  const other = rows.filter(([t, w], k) => String(T.asked(t, w)) !== MONERO[k]), out = rows.filter(([t]) => t.some((x, i) => i && x < t[i - 1])).length;
  R.ok(!other.length && out === 15 && T.asked([5], [1n]) === 1n, `what is asked for the next block is what Monero's next_difficulty says, to the last digit, in ${rows.length} rows of times and work, ${out} of them out of order`, other.map(([t, w]) => `${t.length} blocks: ${T.asked(t, w)}`).join(' · '));

  // the mockup: its four runs, its card at the hour of the still, and 24 seconds of its scene from the start of each run
  const theirs = await mock.evaluate(() => {
    const A = App.pages.thermostat, text = (q) => A.root.querySelector(q).textContent, was = { mode: A.mode, an: A.an }, eased = ['pw', 'df', 'of', 'gl', 'pa'], anew = () => { for (const k of eased) delete A[k]; };
    const all = [60, 40, 24, 72].map((hours, k) => {
      A.mode = k; A.redo();
      const D = A.D.filter((d) => d[0] < hours), film = [];
      A.h = [16, 12, 8, 14][k]; A.q = A.at(A.h); A.num();
      const card = ['.d-say b', '.d-say p', '.d-sc'].map(text);
      anew(); Object.assign(A, { h: 0, lt: 0, an: new Float32Array(64) });
      window.__film = true;
      for (let i = 0; i <= 1440; i++) { A.state(i / 60); if (i % 24 === 0) film.push([0, 1, 3, 4, 5].map((j) => A.an[j])); }
      window.__film = false;
      return { D, card, film };
    });
    anew(); Object.assign(A, was, { lt: 0 }); A.redo();
    return all;
  });
  const runs = T.MINERS.map((m, k) => T.run(k).filter((b) => b.h > 0 && b.h < m.hours)), off = runs.map((run, k) => (run.length === theirs[k].D.length ? Math.max(...run.map((b, i) => { const [h, power, asked, gap] = theirs[k].D[i]; return Math.max(Math.abs(b.h - h), Math.abs(b.asked / asked - 1), Math.abs(b.gap / gap - 1), +(b.power !== power)); })) : 1));
  R.ok(off.every((o) => o < 2e-4), `the four runs are the mockup's, block by block (${runs.map((r) => r.length).join(', ')} of them): they differ by ${(1e4 * Math.max(...off)).toFixed(1)} of 10,000 at most, because Monero counts in whole seconds`, off.join(', '));

  // the two needles, the light between them, their trails and the glass, on the way through each run and over its end
  const film = theirs.map((_, k) => { const s = scene(), a = new Float32Array(64), all = []; for (let i = 0; i <= 1440; i++) { s.state({ t: i / 60, moving: true }, a, { mode: k, from: 1 }); if (i % 24 === 0) all.push([0, 1, 3, 4, 5].map((j) => a[j])); } return all; });
  // the glass is compared from the third second on: at the start of a run the mockup has only the few blocks since then, and here are always 31
  const apart = film.map((f, k) => Math.max(...f.flatMap((a, i) => a.map((x, j) => (j === 4 && (i < 8 || i > 54) ? 0 : Math.abs(x - theirs[k].film[i][j]) / [1, 1, 1, 5, 330][j])))));
  const calm = T.MINERS.flatMap((_, k) => [0, 0.5, 1, 2, 3].map((h) => T.at(T.run(k), h))), usual = calm.filter((b) => b.power === 1 && b.gap > 55 && b.gap < 185).length;
  R.ok(apart.every((x) => x < 0.004) && film.every((f) => f.length === 61) && usual === calm.length, 'the two needles, their trails and the glass go through each run as in the mockup, and begin anew after 22 seconds. Until something changes a block takes about two minutes', `${apart.join(', ')} · ${calm.map((b) => T.ms(b.gap)).join(', ')}`);

  // what the card says of the first three: sixty other runs of each. How long a block takes until the rule can know of it, and when what is asked is back within a twentieth
  const said = [[4, 'four minutes at first', 31, 'about 31 hours'], [1, 'every minute at first', 15, 'about 15 hours'], [0.2, 'every twelve seconds at first', 6, 'about six hours']], CHANGE = 4;
  const lots = said.map((_, k) => Array.from({ length: 60 }, (_, i) => T.mine(T.MINERS[k].power, 1000 + i * 17, T.MINERS[k].hours)));
  const waits = lots.map((list, k) => {
    const first = mean(list.flatMap((run) => { const i = run.findIndex((b) => b.h >= CHANGE) + 1; return run.slice(i, i + 15).map((b) => b.gap); })) / 60;
    const power = T.MINERS[k].power(CHANGE), near = (h) => Math.abs(mean(list.map((run) => T.at(run, CHANGE + h).asked)) / power - 1) < 0.05;
    let back = 0; while (back < 56 && !near(back)) back += 0.25;
    return [first, back];
  });
  R.ok(waits.every(([first, back], k) => { const [min, at, hours, after] = said[k], { text } = T.MINERS[k]; return Math.abs(first / min - 1) < 0.1 && Math.abs(back / hours - 1) < 0.1 && text.includes(at) && text.includes(after); }),
    `over sixty runs of each, a block takes ${waits.map(([first]) => T.ms(first * 60)).join(', ')} at first, and what is asked is back after ${waits.map(([, back]) => back).join(', ')} hours. The card says so`, T.MINERS.map((m) => m.text).join(' | '));
  // and of the fourth
  const his = Array.from({ length: 40 }, (_, i) => T.mine(T.MINERS[3].power, 1000 + i * 17, 72).filter((b) => b.h > 28)).flat(), [there, gone] = [2.2, 1].map((p) => mean(his.filter((b) => b.power === p).map((b) => b.asked))), hours = Array.from({ length: 44 }, (_, i) => mean(his.filter((b) => Math.floor(b.h) === 28 + i).map((b) => b.asked))), swing = Math.max(...hours) / Math.min(...hours) - 1;
  R.ok(there < gone && swing > 0.05 && swing < 0.2, `the large miner has the easy hours: ${there.toFixed(2)} is asked while he is there, and ${gone.toFixed(2)} while he is not. The work more than doubles, and what is asked moves by ${Math.round(100 * swing)} of 100`, `${there} · ${gone} · ${hours}`);

  const press = (page, name) => page.getByRole('button', { name, exact: true }).click(), names = T.MINERS.map((m) => m.name), card = (page) => page.locator('.dcard').evaluate((e) => [...e.querySelectorAll('b, p, .d-sc')].filter((x) => !x.parentElement.closest('.d-sc')).map((x) => x.textContent));
  await Promise.all([async () => {
    // the drawing has a grain for each block of its run, for each of the four choices
    const page = await open({ still: true, before: (p) => p.addInitScript(INK) }), drawn = [];
    await ready(page);
    for (let k = 0; k < 4; k++) {
      if (k) await press(page, names[k]);
      await page.locator('.wrap .cv').scrollIntoViewIfNeeded();
      await until(page.waitForFunction((n) => document.querySelector('.wrap .cv canvas')?.__grains?.length === n, runs[k].length, { timeout: drawn.includes(false) ? 3000 : 60_000 }));
      const { w, grains, curves } = await page.evaluate(() => { const cv = document.querySelector('.wrap .cv canvas'); return { w: cv.clientWidth, grains: cv.__grains ?? [], curves: cv.__curves ?? {} }; }), top = Math.max(...runs[k].map((b) => b.power)) * 1.12;
      const at = (b, v) => [(b.h / T.MINERS[k].hours) * w, 196 - (v / top) * 180], on = (P, key) => P?.length > 300 && P.every(([x, y]) => runs[k].some((b) => { const [X, Y] = at(b, b[key]); return Math.abs(X - x) < 0.01 && Math.abs(Y - y) < 0.01; }));
      drawn.push(grains.length === runs[k].length && grains.every(([x, y], i) => Math.abs(x - (runs[k][i].h / T.MINERS[k].hours) * w) < 0.01 && Math.abs(y - (252 + (1 - Math.min(1, runs[k][i].gap / 900)) * 112)) < 0.01) && on(curves['#ff9a4a'], 'power') && on(curves['#7fc4ff'], 'asked'));
      await page.evaluate(() => scrollTo(0, 0));
    }
    R.ok(drawn.every(Boolean), `the drawing has a grain for each block of the run that the needles show, at its hour and as high as it took, and both curves are of that run`, drawn.join(', '));
    await page.context().close();
  }, async () => {
    // where the picture stands still, each choice shows its hour of the mockup, and the reader goes through the others
    const page = await open({ reducedMotion: 'reduce' }), bar = page.getByRole('slider', { name: 'Hour' }), wrong = [], cards = [];
    const note = async () => { const c = await card(page); cards.push([c[0], c[1], c.at(-1)]); };
    await until(page.waitForSelector('.play[data-still]', { timeout: 15_000 }));
    const holds = async (k, h, what) => { const [title, , note] = await card(page), b = T.at(T.run(k), h), line = await page.locator('.d-sc').textContent(), pct = (x) => `${Math.round(100 * x).toLocaleString('en-US')}%`; const due = `Hour ${h} · a block every ${T.ms(b.gap)}work ${pct(b.power)}, asked ${pct(b.asked)} of the day before`; if (title !== `${T.MINERS[k].title}.` || line !== due || (await bar.inputValue()) !== String(h) || (await bar.getAttribute('aria-valuetext')) !== `${h}, a block every ${T.ms(b.gap)}` || /^The picture stands still\. It shows hour 16 /.test(note) === (k === 0 && h === 16)) wrong.push(`${what}: ${title} ${line} · ${note} · due ${due}`); };
    await holds(0, 16, 'at first');
    await note();
    for (const [key, h] of [['Home', 0], ['End', 60], ['ArrowLeft', 59]]) { await bar.press(key); await holds(0, h, key); }
    for (const k of [1, 2, 3]) { await press(page, names[k]); await note(); await holds(k, T.MINERS[k].still, names[k]); await bar.press('End'); await holds(k, T.MINERS[k].hours, 'its end'); }
    await press(page, 'From the start');
    await holds(3, 0, 'from the start');
    const same = cards.map(([title, text, line], k) => title === theirs[k].card[0] && text.replace('his coming and going hardly moves it', 'he hardly moves it') === theirs[k].card[1] && line.startsWith(theirs[k].card[2]));
    R.ok(same.length === 4 && same.every(Boolean), 'the card says of each of the four what it says in the mockup, with the hour of its still and how long a block takes then', `${same} · ${cards.map((c) => c.join(' ')).join(' | ')}`);
    R.ok(!wrong.length, 'with reduced motion the reader comes to every hour of every run, the card has what the needles and the glass would show, and it says that the picture stands still', wrong.join('\n     '));
    await page.context().close();
  }, async () => {
    // with motion, picture by picture: each is 0.4 seconds after the one before
    const page = await open({ width: 1000, height: 600, before: async (p) => { await p.clock.install({ time: 1e12 }); await p.clock.pauseAt(1e12 + 1000); } });
    const look = async (ms = 400) => {
      if (ms) await page.clock.fastForward(ms);
      return page.evaluate(async () => {
        for (let i = 0; i < 4; i++) await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
        const [, h, took] = document.querySelector('.d-sc')?.textContent.match(/^Hour (\d+) · a block every (\d+:\d\d)$/) ?? [];
        return { on: !!document.querySelector('.stage canvas.on'), h: +h, took, heard: window.__heard.length };
      });
    };
    await page.clock.runFor(1600);
    let now = await look();
    for (const end = Date.now() + 30_000; !now.on && Date.now() < end;) now = await look();
    /** Whether the words at the two needles stand clear of each other, a moment later: they are moved with the next picture. */
    const clear = async () => { await look(16); return page.locator('.lab').evaluateAll(([a, b]) => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return p.width > 0 && q.width > 0 && (p.bottom <= q.top || q.bottom <= p.top || p.right <= q.left || q.right <= p.left); }); };
    const wrong = [], follow = async (k, steps) => {
      const seen = [];
      for (let i = 0; i < steps; i++) {
        now = await look();
        seen.push(now.h);
        // what the card says of an hour has to be so at some moment of it
        const moments = [now.h, now.h + 0.999, ...T.run(k).filter((b) => b.h > now.h && b.h < now.h + 1).flatMap((b) => [b.h, b.h + 1e-6])];
        if (!moments.some((h) => T.ms(T.at(T.run(k), h).gap) === now.took)) wrong.push(`${names[k]}, hour ${now.h}: ${now.took}`);
        if (i % 2 && !(await clear())) wrong.push(`${names[k]}, hour ${now.h}: the words at the needles touch`);
      }
      return seen;
    };
    /** How often something was read out: while the first run goes on and begins anew, and from each of the controls until well after it. */
    const heard = [], reads = async (f) => { const { heard: n } = await look(0), out = await f(); heard.push(now.heard - n); return out; };
    const first = await reads(() => follow(0, 60)), over = first.findIndex((h, i) => i && h < first[i - 1]), pace = (first[over - 1] - first[0]) / (over - 1);
    const after = (name, k, steps) => reads(async () => { await press(page, name); return follow(k, steps); });
    const next = await after(names[2], 2, 10);
    for (const k of [1, 3]) await after(names[k], k, 16);
    const again = await after('From the start', 3, 4), due = (k) => (0.4 * T.MINERS[k].hours) / 22;
    R.ok(!wrong.length && first[0] >= 16 && first[0] < 24 && Math.abs(pace / due(0) - 1) < 0.08 && first[over] < 3 && first.slice(over).every((h, i, a) => !i || h >= a[i - 1]) && next[0] <= 1 && Math.abs(next[9] - 10 * due(2)) <= 1.5 && again[0] <= 1 && again[3] < 7,
      `with motion a run takes 22 seconds: from hour 16 to its end, and anew from the start, as after each control. What the card says of an hour is so in the run, and the words at the needles stand clear of each other`, `${first} | ${next} | ${again} · ${wrong.slice(0, 4).join(' · ')}`);
    R.ok(heard.join() === '0,1,1,1,1', 'what a control changes is read out once, and nothing is while the hours go by', `read out: ${heard.join(', ')}`);
    await page.context().close();
  }].map((f) => f()));
}
