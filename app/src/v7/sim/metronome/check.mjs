/** What only the Metronome has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
export default async function check({ R, open, load, mock, until, ready }) {
  const B = await load('beat.ts'), { beat } = await load('facts.ts'), same = (a, b) => a.length === b.length && a.every((x, i) => (Array.isArray(x) ? same(x, b[i]) : Math.abs(x - b[i]) < 1e-9));
  /** The card without what is only read out, and without white space. */
  const CARD = () => { window.__card = () => { const c = document.querySelector('.dcard').cloneNode(true); for (const x of c.querySelectorAll('.sr-only')) x.remove(); return c.textContent.replace(/\s+/g, ''); }; };
  /** How many grains stand in each of n columns of a drawing: every arc is written down. */
  const GRAINS = () => {
    const arc = CanvasRenderingContext2D.prototype.arc, clear = CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect = function (...a) { this.canvas.__xs = []; return clear.apply(this, a); };
    CanvasRenderingContext2D.prototype.arc = function (x, ...a) { (this.canvas.__xs ??= []).push((x * this.getTransform().a) / this.canvas.width); return arc.call(this, x, ...a); };
    window.__columns = (cv, n) => { const c = new Array(n).fill(0); for (const x of cv.__xs) c[Math.floor(x * n)]++; return c; };
  };

  // the mockup at work: its card, three more days, and then its scene for three hundred blocks
  const theirs = await mock.evaluate((GRAINS) => {
    (0, eval)(`(${GRAINS})`)();
    const A = App.pages.metronome, r = A.root, text = (q) => r.querySelector(q).textContent.replace(/\s+/g, ''), out = { days: [], cards: [], figures: [], day: [], beats: [] };
    const note = () => { A.draw(r); out.days.push(A.D); out.cards.push(text('.d-say') + text('.d-sc')); out.figures.push(text('#me-n')); out.day.push(__columns(r.querySelector('#me-h'), 30)); };
    note();
    for (let i = 0; i < 3; i++) { r.querySelector('#me-d').click(); note(); }
    out.tens = __columns(r.querySelector('#me-t'), 50);
    const { said } = A;
    Object.assign(A, { R: null, B: [], n: 0, sum: 0, now: 0, lt: 0, pv: undefined, said: () => out.beats.push([A.n, A.last, A.sum]) });
    window.__film = true;
    for (let t = 0; out.beats.length < 301; t += 0.1) A.state(t);
    window.__film = false;
    A.said = said;
    return out;
  }, String(GRAINS));
  const days = [0, 1, 2, 3].map(B.day), b = B.listen(), beats = [[b.n, b.last, b.sum]];
  while (beats.length < theirs.beats.length) { b.found(); beats.push([b.n, b.last, b.sum]); }
  R.ok(same(days, theirs.days) && same(beats, theirs.beats) && beats[0][0] === 9 && same(B.columns(B.tens(), 60, 50), theirs.tens) && days.every((d, k) => same(B.columns(d, 30, 30), theirs.day[k])),
    `four days of ${days[0].length} gaps, ${beats.length} blocks as they come and ${B.tens().length} times ten of them are the mockup's, number by number`, `days ${days.map((d, k) => same(d, theirs.days[k]))} · blocks ${same(beats, theirs.beats)} · tens ${same(B.columns(B.tens(), 60, 50), theirs.tens)}`);

  // the rule: minus the logarithm of a random number, times two minutes. What it gives, what the page says, and what a hundred days come to
  const share = (list, f) => (100 * list.filter(f).length) / list.length, lots = Array.from({ length: 100 }, (_, k) => B.day(k)), all = lots.flat(), late = (s) => Math.exp(-s / beat.seconds);
  const due = [100 * (1 - late(60)), 100 * late(240), 720 * late(600)], got = [share(all, (g) => g < 60), share(all, (g) => g > 240), all.filter((g) => g > 600).length / 100];
  /** The part of all payments that has waited for its ten blocks after so many minutes. */
  const rested = (min) => { const x = (min * 60) / beat.seconds; let t = 1, s = 1; for (let k = 1; k < beat.rest; k++) { t *= x / k; s += t; } return 1 - Math.exp(-x) * s; };
  const at = (part) => { let m = 0; while (rested(m) < part) m += 0.001; return m; };
  R.ok(beat.seconds === 120 && beat.rest === 10 && all.length === 72_000 && got.every((g, i) => Math.abs(g / due[i] - 1) < [0.02, 0.04, 0.15][i]) && due.map(Math.round).join() === '39,14,5',
    `over a hundred days ${got[0].toFixed(1)} of 100 gaps are under a minute, ${got[1].toFixed(1)} over four, and ${got[2].toFixed(2)} a day over ten. The rule says ${due.map((d) => d.toFixed(1)).join(', ')}`);

  // every sentence, for few, for many and for none
  const short = (n) => [...Array(n).fill(30), ...Array(720 - n).fill(100)], of = (n) => B.ofDay(short(n))[1].split('. ')[1];
  const kinds = [[0.2, 'That was quick: under a second.', 'Some'], [19.9, 'That was quick: 0:19.', 'Some'], [20, 'That one took 0:20.', 'Some'], [59.9, 'That one took 0:59.', 'Some'], [60, 'That one took 1:00.', 'The '], [240, 'That one took 4:00.', 'The '], [240.1, 'That one took 4:00.', 'More'], [3723, 'That one took 62:03.', 'More']];
  const off = kinds.filter(([s, title, text]) => { const [a, b] = B.ofBlock(s); return a !== title || !b.startsWith(text); }).map(([s]) => `${s} s: ${B.ofBlock(s).join(' ')}`);
  R.ok(!off.length && of(0) === 'None of them came within a minute.' && of(1) === 'One of them came within a minute.' && of(249) === '249 of them came within a minute.' && of(720) === 'All of them came within a minute.' && B.figures(short(0)).map((f) => f[0]).join() === '0%,0%,0',
    'the card has a sentence for a quick block, a slow one and an ordinary one, and what it says of a day holds for none, one and all', [...off, of(0), of(1), of(720)].join(' · '));

  const words = (page) => page.evaluate(() => window.__card()), press = (page, name) => page.getByRole('button', { name, exact: true }).click();

  await Promise.all([async () => {
    // the page beside the mockup: the first card, and after each day the card, the three figures and the grains
    const page = await open({ still: true, before: async (p) => { await p.addInitScript(CARD); await p.addInitScript(GRAINS); } }), own = { cards: [], figures: [], day: [] };
    await ready(page);
    const drawn = (i) => until(page.waitForFunction(([i, sum]) => document.querySelectorAll('.wrap .cv')[0].querySelector('canvas')?.__xs?.length === 720 && window.__columns(document.querySelectorAll('.wrap .cv')[0].querySelector('canvas'), 30).join() === sum, [i, B.columns(days[i], 30, 30).join()], { timeout: own.day.includes(false) ? 3000 : 60_000 }));
    for (let i = 0; i < 4; i++) {
      if (i) await press(page, 'Let a day go by');
      own.cards.push(await words(page));
      own.figures.push((await page.locator('.three').textContent()).replace(/\s+/g, ''));
      if (!i) await page.locator('.wrap .cv').first().scrollIntoViewIfNeeded();
      own.day.push(await drawn(i));
    }
    await page.locator('.wrap .cv').nth(1).scrollIntoViewIfNeeded();
    const tens = await until(page.waitForFunction((sum) => { const cv = document.querySelectorAll('.wrap .cv')[1].querySelector('canvas'); return cv?.__xs && window.__columns(cv, 50).join() === sum; }, theirs.tens.join(), { timeout: own.day.includes(false) ? 3000 : 60_000 }));
    R.ok(own.cards.join() === theirs.cards.join() && own.figures.join() === theirs.figures.join() && own.cards[1].includes('720blocks,andthelongestwaitwas18:17.283ofthem') && own.cards[1].includes('729blocks'),
      'the first card is the mockup\'s, and each “Let a day go by” counts 720 more, names the longest wait and gives three new figures, as there', `${own.cards.join(' | ')}\n     ${theirs.cards.join(' | ')}\n     ${own.figures.join(' | ')}\n     ${theirs.figures.join(' | ')}`);
    R.ok(own.day.every(Boolean) && tens, 'the grains on the page are these gaps, column by column, and the other drawing has the 3,000 payments', `${own.day} · ${tens}`);
    const counted = days.map((d) => `${Math.round(share(d, (g) => g < 60))}%comewithinaminute.Onaverageitis${Math.round(due[0])}.${Math.round(share(d, (g) => g > 240))}%takelongerthanfourminutes.Onaverageitis${Math.round(due[1])},onein${['', '', '', '', '', '', '', 'seven'][Math.round(100 / due[1])]}.${d.filter((g) => g > 600).length}tooklongerthantenminutesonthisday.Onaverageitis${['', '', '', '', '', 'five'][Math.round(due[2])]}.`);
    const text = await page.locator('.wrap').textContent(), [from, to] = text.match(/nine out of ten rest between (\d+) and (\d+) minutes/).slice(1).map(Number), waits = B.tens().map((s) => s / 60), inside = share(waits, (w) => w >= from && w <= to);
    R.ok(own.figures.join() === counted.join() && from === Math.round(at(0.05)) && to === Math.round(at(0.95)) && Math.abs(inside - 90) < 2, `the three figures are counted from the 720 gaps, the averages beside them are the rule's, and so are ${from} and ${to} minutes for ten blocks: ${inside.toFixed(1)} of 100 lie between`, `${own.figures[0]} | ${counted[0]} · ${at(0.05)} · ${at(0.95)}`);
    await page.context().close();
  }, async () => {
    // where the picture stands still, the reader lets the blocks come
    const page = await open({ reducedMotion: 'reduce', before: (p) => p.addInitScript(CARD) });
    await until(page.waitForSelector('.play[data-still]', { timeout: 15_000 }));
    const says = [];
    for (let n = 10; n < 14; n++) { await press(page, 'Next block'); says.push([await words(page), B.ofBlock(B.heard(n).last)]); }
    const mark = await page.locator('.lab').nth(1).textContent();
    R.ok(says.every(([is, [a, b]]) => is.startsWith((a + b).replace(/\s+/g, '')) && is.includes('Thepicturestandsstillandshowsanearliermoment.')) && [/^Thatwasquick/, /^Thatonetook.*Morethantwice/, /^Thatonetook.*Thebeatistwo/].every((k) => says.some(([is]) => k.test(is))) && mark === '0:31',
      'with reduced motion “Next block” brings a quick one, a slow one and an ordinary one, and the words on the picture stay those of its moment', `${says.map((s) => s[0]).join(' | ')} · ${mark}`);
    await page.context().close();
  }, async () => {
    // with motion, picture by picture: each is 0.4 seconds after the one before
    const page = await open({ width: 1000, height: 600, before: async (p) => { await p.addInitScript(CARD); await p.clock.install({ time: 1e12 }); await p.clock.pauseAt(1e12 + 1000); } });
    const look = async (ms = 400) => {
      if (ms) await page.clock.fastForward(ms);
      return page.evaluate(async () => {
        for (let i = 0; i < 4; i++) await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
        // between the static page and that of the script there is neither card nor words
        const took = document.querySelectorAll('.lab')[1]?.textContent, card = took ? window.__card() : '';
        return { on: !!document.querySelector('.stage canvas.on'), card, n: +(card.match(/([\d,]+)blocks·/)?.[1].replace(',', '') ?? 9), took, heard: window.__heard.length };
      });
    };
    await page.clock.runFor(1600);
    let now = await look();
    for (const end = Date.now() + 30_000; !now.on && Date.now() < end;) now = await look();
    /** The number of the block whose time stands in the picture: the blocks come in the order of the sums. */
    const first = { n: 9, found: true }, follow = ({ took }) => { for (let n = first.n; n < first.n + 12; n++) if (B.ms(B.heard(n).last) === took) return (first.n = n); first.found = false; return first.n; };
    const run = async (beats) => {
      const from = follow(now), wrong = [];
      for (let i = 0; i < 50; i++) { now = await look(200); follow(now); if (now.n > 9 && !now.card.startsWith(B.ofBlock(B.heard(now.n).last)[0].replace(/\s+/g, ''))) wrong.push(now.card); }
      return { came: follow(now) - from, due: (10 * beats) / 2.6, wrong };
    };
    const slow = await run(1);
    await press(page, 'Fast');
    // what the page shows is a picture or two behind the clock
    const fast = await run(3.2), done = B.listen(), beats = 0.82 + slow.due + fast.due, off = (0.4 * 3.2) / 2.6;
    const by = (beats) => { while (done.next <= beats) done.found(); return done.n; }, least = by(beats - off), most = by(beats + off);
    R.ok(first.found && !slow.wrong.length && !fast.wrong.length && first.n >= least && first.n <= most, `with motion the blocks come when the sums say, slow and then fast (${slow.came} and ${fast.came} of them in ten seconds each), and the card says of each how long it took`, `the ${first.n}th, due ${least} to ${most} · ${[...slow.wrong, ...fast.wrong].slice(0, 2).join(' | ')}`);
    const before = now.heard, n0 = first.n;
    await press(page, 'Let a day go by');
    now = await look(0);
    const day = now.card;
    let stood = 0, came = n0;
    for (; stood < 60 && now.card === day; stood++) { now = await look(); came = now.card === day ? follow(now) : came; }
    R.ok(/^Adayhasgoneby\.720blocks,andthelongestwaitwas18:17/.test(day) && stood * 0.4 >= 6 && stood < 60 && came > n0 && now.heard === before + 1, `the card of a day is left for ${(stood * 0.4).toFixed(0)} seconds while ${came - n0} more blocks come, and it is read out once`, `${day} → ${now.card} · read out ${now.heard - before} times · ${came - n0} blocks`);

    // a block comes in the very moment of the press: the words on the picture have moved, and the page has not shown yet what is new. So on until it was so with a day and with one of the other two
    await page.evaluate(() => new MutationObserver(() => { const b = window.__press; window.__press = null; b?.click(); }).observe(document, { attributes: true, attributeFilter: ['style'], subtree: true }));
    const names = ['Slow', 'Fast', 'Let a day go by'], met = new Set(), times = [];
    for (let k = 0, wait = 9; k < 24 && !times.some((n) => n !== 1) && !(met.size > 1 && met.has(names[2])); k++) {
      // the card is left alone for two seconds, and that of a day for eight
      for (; wait; wait--) follow(now = await look(200));
      const { heard } = now;
      await page.evaluate((name) => { window.__press = [...document.querySelectorAll('.dock button')].find((b) => b.textContent === name); }, names[k % 3]);
      const shown = follow(now = await look());
      times.push(now.heard - heard);
      if ((now.n - shown) % 720) met.add(names[k % 3]);
      wait = k % 3 === 2 ? 39 : 9;
    }
    R.ok(first.found && times.every((n) => n === 1) && met.size > 1 && met.has(names[2]), 'a press is read out once as well where a block comes in the same moment', `read out: ${times} · with a block: ${[...met]} · ${first.found}`);
    await page.context().close();
  }].map((f) => f()));
}
