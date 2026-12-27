/** What only the Lighthouse has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */

/** What the site answers here: a network that makes 6.77 GH/s, as in the mockup, or another. */
const net = (ghs) => (u) => ({ '/api/xmr/tip': { height: 3576000 }, '/api/xmr/network': { height: 3576000, difficulty: ghs * 1.2e11, hashrate_ghs: ghs, target_seconds: 120 }, '/api/xmr/blocks': [] })[u.pathname] ?? null;
export const feeds = net(6.77);

/** Every grain and every word of a drawing is written down, and what the page says from one moment to the next. */
const NOTE = () => {
  const P = CanvasRenderingContext2D.prototype, { arc, fillText } = P;
  P.arc = function (x, y, ...a) { (this.canvas.__grains ??= []).push([x, y]); return arc.call(this, x, y, ...a); };
  P.fillText = function (t, ...a) { (this.canvas.__words ??= []).push(t); return fillText.call(this, t, ...a); };
  window.__said = [];
  new MutationObserver(() => {
    const text = (q) => [...document.querySelectorAll(q)].map((e) => e.textContent), [chip] = text('.chips .model'), all = [chip, ...text('.stage .lab span'), ...text('.dcard b'), ...text('.big3 b')];
    if (/^Lighthouse/.test(document.querySelector('h1#page-title')?.textContent) && all.length === 7 && all.join() !== window.__said.at(-1)?.join()) window.__said.push(all);
  }).observe(document, { childList: true, characterData: true, subtree: true });
};
/** The slider goes through these places, and at each it is written down what the page says. */
const READ = async (places) => {
  const bar = document.querySelector('input[type=range]'), put = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set, all = [];
  for (const at of places) {
    put.call(bar, at); bar.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
    const [title, text, ...more] = [...document.querySelectorAll('.dcard b, .dcard p')].filter((e) => !e.closest('.d-sc')).map((e) => e.textContent), [lit, xmr] = [...document.querySelectorAll('.big3 b')].map((e) => e.textContent), [net, you] = [...document.querySelectorAll('.stage .lab span')].map((e) => e.textContent);
    all.push({ says: bar.getAttribute('aria-valuetext'), net, you, title, text, more: more.join(), score: document.querySelector('.d-sc').textContent, lit, xmr, find: document.querySelector('.big3 span').textContent, drawn: [...document.querySelectorAll('.wrap .cv')].map((e) => e.getAttribute('aria-label')).join(' ') });
  }
  return all;
};

export default async function check({ R, open, load, mock, until, ready }) {
  const T = await load('odds.ts'), { block, speeds } = await load('facts.ts'), scene = (await load('scene.ts')).default, EVERY = Array.from({ length: 101 }, (_, i) => i), HOUR = 1 / 24;

  // the mockup: what it says and draws at every place of the slider, and 24 seconds of its scene while the slider is moved twice
  const theirs = await mock.evaluate((EVERY) => {
    const was = App.cur;
    App.go('lighthouse');
    const A = App.pages.lighthouse, q = (s) => A.root.querySelector(s), text = (s) => q(s).textContent, bar = q('#lh-s'), P = CanvasRenderingContext2D.prototype, { arc } = P, grains = [], put = (v) => { bar.value = v; bar.oninput({ target: bar }); }, W = q('#lh-w').clientWidth;
    P.arc = function (x, y, ...a) { if (this.canvas.id === 'lh-w') grains.push([x / W, y]); return arc.call(this, x, y, ...a); };
    const rows = EVERY.map((v) => { grains.length = 0; put(v); return { says: text('#lh-s-v'), title: text('.d-say b'), text: text('.d-say p'), score: text('.d-sc'), lit: text('#lh-a'), xmr: text('#lh-b'), alone: grains.filter(([, y]) => y === 80).map(([x]) => x), parts: grains.filter(([, y]) => y === 180).map(([x]) => x) }; });
    P.arc = arc;
    const an = A.an, film = [];
    delete A.sz; A.an = new Float32Array(64); window.__film = true;
    for (let i = 0; i <= 1440; i++) { A.v = i < 480 ? 40 : i < 960 ? 100 : 0; const { cam } = A.state(8 + i / 60); if (i % 24 === 0) film.push([A.an[0], A.an[5], A.an[6], A.an[7], cam.yaw, A.an[1]]); }
    window.__film = false; delete A.sz; A.an = an; put(40);
    if (was && was !== A) App.go(Object.keys(App.pages).find((k) => App.pages[k] === was));
    return { rows, film };
  }, EVERY);

  // by trial: twenty thousand years of a computer that finds a block every so many years
  const { year, sure } = T.odds(6.77e9, 1e4), N = 20_000, found = T.alone(year * N).map((t) => t * N), gaps = found.map((t, i) => t - (found[i - 1] ?? 0)), lucky = new Set(found.map(Math.floor)).size / N, long = gaps.filter((g) => g > 3 / year).length / gaps.length;
  const lit = EVERY.map((v) => { const o = T.odds(6.77e9, T.speed(v)); return Math.abs(T.thousand(o.sure).filter(Boolean).length - 1000 * o.sure) / Math.max(1, Math.sqrt(1000 * o.sure * (1 - o.sure))); });
  R.ok(Math.abs(found.length / N / year - 1) < 0.03 && Math.abs(lucky / sure - 1) < 0.03 && Math.abs(long - 0.05) < 0.01 && lit.every((d) => d < 3) && Math.abs(365.25 / year - (6.77e9 / 1e4) / 720) < 1e-9,
    `in 20,000 years alone at 10 kH/s a block comes ${found.length} times, every ${(N / found.length).toFixed(1)} years. ${(100 * lucky).toFixed(1)} of 100 years bring one, as the rule says (${(100 * sure).toFixed(1)}), and ${(100 * long).toFixed(0)} of 100 waits take three times as long`, `${year} · ${sure} · ${Math.max(...lit)}`);

  // the words at networks of every size
  const odd = [];
  for (const rate of [1e7, 4.2e8, 1e9, 3.1e9, 6.77e9, 2.5e10, 9e11]) for (const v of EVERY) {
    const o = T.odds(rate, T.speed(v)), says = T.long(o.days), n = says.match(/^([\d,.]+) (minutes|hours|days|months|years)$/);
    const fine = (n ? !/^(0|1)(\.0+)?$/.test(n[1]) : /^(hour|day|month|year)$/.test(says)) && /^[1-9][\d,.]* [kM]?H\/s$/.test(T.power(T.speed(v))) && /^\d[\d,.]* [MG]H\/s$/.test(T.power(rate)) && o.guess >= 1 && Number.isFinite(o.guess) && (/^under 0\.0001$/.test(T.coins(o.xmr)) || parseFloat(T.coins(o.xmr)) > 0) && o.sure > 0 && o.sure <= 1 && o.days >= HOUR / 30 && !/undefined|NaN/.test(T.like(T.speed(v)));
    if (!fine) odd.push(`${rate} at ${v}: ${says}, ${T.power(T.speed(v))}, ${o.guess}, ${T.coins(o.xmr)}`);
  }
  R.ok(!odd.length, 'from 10 MH/s to 900 GH/s and at every place of the slider no time, share or sum is nothing, negative, endless or without a unit', odd.slice(0, 4).join('\n     '));

  // the picture: how large your light is, when and where a block is found, and where the camera looks. And your light goes on from where it looks
  const s = scene(), a = new Float32Array(64), film = [], turns = [];
  for (let i = 0; i <= 1440; i++) { const { cam } = s.state({ t: 8 + i / 60, moving: true }, a, { at: i < 480 ? 40 : i < 960 ? 100 : 0 }); turns.push(a[1]); if (i % 24 === 0) film.push([a[0], a[5], a[6], a[7], cam.yaw]); }
  const apart = Math.max(...film.flatMap((f, k) => f.map((x, j) => Math.abs(x - theirs.film[k][j]) / [1, 1, 300, 300, 1][j]))), round = (x) => { const y = ((x % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); return Math.min(y, 2 * Math.PI - y); };
  const angle = Math.max(...Array.from({ length: 20 }, (_, k) => round(turns[k * 24] - (8 + (k * 24) / 60) * theirs.film[k][5]))), steps = turns.slice(1).map((t, i) => (t - turns[i] + 2 * Math.PI) % (2 * Math.PI) * 60), pace = [100, 700, 1200].map((i) => steps[i]);
  R.ok(apart < 1e-3 && angle < 1e-3 && [100, 700, 1200].every((i, k) => Math.abs(pace[k] - theirs.film[i / 24 | 0][5]) < 0.01) && Math.max(...steps) < 1.27 && Math.min(...steps) > 0.15,
    `while the slider is moved, your light grows as in the mockup and turns as fast (${pace.map((p) => p.toFixed(2)).join(', ')} radians a second), blocks are found at the same moments and places, and it never jumps to another side`, `${apart} · ${angle} · ${Math.max(...steps)}`);

  const DAY = 'Model, with the hashrate of 26 Dec 2026|6.77 GH/s|10 kH/s|Every 2.6 years.|677,000|338|0.23 XMR';
  /** What differs from the mockup's words, and why: "about" stands before the room of servers as well, and a block that comes every few days cannot stay away for ever. */
  const ours = (r) => r.text.replace('That is a whole room full of servers.', 'About what a room full of servers does.').replace('be never', / years\.$/.test(r.title) ? 'be never' : 'take three times as long');
  await Promise.all([async () => {
    const page = await open({ still: true, before: (p) => p.addInitScript(NOTE) });
    await ready(page);
    await until(page.waitForFunction(() => /GH/.test(document.querySelector('.lab span')?.textContent), null, { timeout: 15_000 }));
    const mine = await page.evaluate(READ, EVERY), other = EVERY.filter((v) => { const m = mine[v], t = theirs.rows[v], n = m.lit.replace(',', ''); return m.says !== t.says || m.you !== t.says || m.net !== '6.77 GH/s' || m.title !== t.title || m.text !== ours(t) || m.score !== t.score || m.lit !== t.lit || m.xmr !== t.xmr || m.more || m.find !== `of 1,000 find${n === '1' ? 's' : ''} at least one` || !m.drawn.includes(`. ${m.lit} of them `) || !m.drawn.includes(`: ${t.alone.length || 'no'} block`); });
    const { title, score, lit, xmr } = mine[40];
    R.ok(!other.length && [title, score, lit, xmr].join(' · ') === 'Every 2.6 years. · 1 guess in 677,000 is yours · 338 · 0.23 XMR', `at each of the 101 places of the slider the page says what the mockup says. At 10 kH/s: ${[title, score, `${lit} of 1,000`, xmr].join(' · ')}`, other.slice(0, 3).map((v) => `${v}: ${JSON.stringify(mine[v])}`).join('\n     '));

    const links = (await page.locator('.src a').allTextContents()).map((t) => t.replace(/\s*↗$/, '')), { laptop, desktop } = speeds;
    R.ok(block.xmr === 0.6 && block.seconds === 120 && laptop === 1700 && desktop === 5770 && T.like(laptop) === 'a laptop does' && T.like(desktop) === 'a good desktop computer does' && links.join(' | ') === '0.6 XMR a block | 1,700 H/s in a laptop of 2017, 5,770 in a desktop of 2018',
      `the page has the figures of its sources: ${links.join(' · ')}. And beside the slider these speeds are a laptop's and a good desktop computer's`, `${JSON.stringify([block, speeds])} · ${T.like(laptop)} · ${T.like(desktop)}`);

    // the year alone and the year with P2Pool, where nothing comes, one block, five, and one almost every day
    const box = page.locator('.wrap .cv').nth(1), wrong = [];
    for (const v of [0, 40, 60, 100]) {
      await page.evaluate(READ, [v]);
      await box.scrollIntoViewIfNeeded();
      await until(page.waitForFunction((n) => document.querySelectorAll('.wrap .cv')[1].querySelector('canvas')?.__grains?.filter(([, y]) => y === 180).length === n, theirs.rows[v].parts.length, { timeout: wrong.length ? 3000 : 60_000 }));
      const { W, grains, words } = await box.evaluate((e) => { const c = e.querySelector('canvas'); return { W: c?.clientWidth, grains: c?.__grains ?? [], words: c?.__words ?? [] }; }), at = (y) => grains.filter((g) => g[1] === y).map(([x]) => x / W), near = (list, x, far) => list.some((o) => Math.abs(o - x) * W < far), t = theirs.rows[v];
      if (!(at(80).every((x) => near(t.alone, x, 0.01)) && t.alone.every((x) => near(at(80), x, 0.51)) && t.parts.every((x, i) => Math.abs(x - at(180)[i]) * W < 0.01) && words.includes('nothing this year') === !t.alone.length)) wrong.push(`${v}: ${at(80).length} blocks and ${at(180).length} parts, and there ${t.alone.length} and ${t.parts.length}; ${words}`);
    }
    R.ok(!wrong.length, `the year is drawn as in the mockup: ${[0, 40, 60, 100].map((v) => theirs.rows[v].alone.length).join(', ')} blocks alone, at their days, and the grains of P2Pool below them`, wrong.join('\n     '));
    await page.context().close();
  }, async () => {
    // another network changes every figure that hangs on it, and at both ends of the slider they are figures
    const page = await open({ still: true, feeds: net(3.18) });
    await until(page.waitForFunction(() => document.querySelector('.lab span')?.textContent === '3.18 GH/s', null, { timeout: 15_000 }));
    const mine = await page.evaluate(READ, [40, 0, 100]), t = theirs.rows[40], [m, low, high] = mine;
    R.ok(['title', 'score', 'lit', 'xmr'].every((k) => m[k] !== t[k]) && [m.title, m.score, m.xmr].join(' · ') === 'Every 15 months. · 1 guess in 318,000 is yours · 0.50 XMR' && low.title === 'Every 121 years.' && low.xmr === '0.0050 XMR' && high.title === 'Every 11 hours.' && high.xmr === '496 XMR' && high.lit === '1,000',
      `at 3.18 GH/s all of them are others: ${[m.title, m.score, `${m.lit} of 1,000`, m.xmr].join(' · ')}. At the ends of the slider: ${[low.title, low.xmr, high.title, high.xmr].join(' · ')}`, JSON.stringify(mine));
    await page.context().close();
  }, async () => {
    // so large a network that a slow computer has no chance, or next to none
    const says = await Promise.all([90, 200].map(async (ghs) => {
      const page = await open({ still: true, feeds: net(ghs) });
      await until(page.waitForFunction((rate) => document.querySelector('.lab span')?.textContent === rate, `${ghs}.00 GH/s`, { timeout: 15_000 }));
      const [m] = await page.evaluate(READ, [0]);
      await page.context().close();
      return `${m.lit} ${m.find}. ${m.drawn}`;
    }));
    R.ok(says[0].startsWith('1 of 1,000 finds at least one. 1,000 dots, one for each. 1 of them is lit.') && says[1].startsWith('0 of 1,000 find at least one. 1,000 dots, one for each. 0 of them are lit.') && says.every((s) => s.includes('One year alone: no blocks.')), 'the words hold for one of the thousand and for none of them, and for a year without a block', says.join('\n     '));
  }, async () => {
    // no answer, one that says nothing, and one that never comes
    const states = await Promise.all([{ feeds: () => null }, { feeds: net(0) }, { wait: true }].map(async ({ feeds, wait }) => {
      const page = await open({ still: true, feeds, before: async (p) => { await p.addInitScript(NOTE); if (wait) await p.route('**/api/xmr/**', () => {}); } });
      await until(page.waitForFunction(() => /2026$/.test(window.__said?.at(-1)?.[0]), null, { timeout: 15_000 }));
      const said = await page.evaluate(() => window.__said);
      await page.context().close();
      return said;
    }));
    const WAIT = 'Model, with today’s hashrate|—|10 kH/s|Every —.|—|—|— XMR';
    R.ok(states.every((s) => s.at(-1)?.join('|') === DAY && s.slice(0, -1).every((x) => x.join('|') === WAIT)) && states[2].length === 2, 'with a silent feed, and with one that knows no hashrate, it runs on with the reading of 26 Dec 2026 and names the day. Until then there is an em-dash and no figure', states.map((s) => s.map((x) => x.join('|')).join(' → ')).join('\n     '));
  }, async () => {
    // one answer, and then none any more: it is today's for a day
    let refused = 0, on = true;
    const page = await open({ still: true, feeds: (u) => (on ? net(3.18)(u) : (refused++, null)), before: async (p) => { await p.addInitScript(NOTE); await p.clock.install({ time: Date.UTC(2027, 0, 5) }); } });
    const says = () => page.evaluate(() => window.__said?.at(-1)?.join('|')), NOW = 'Model, with today’s hashrate|3.18 GH/s|10 kH/s|Every 15 months.|318,000|';
    await until(page.waitForFunction((now) => window.__said?.at(-1)?.join('|').startsWith(now), NOW, { timeout: 15_000 }));
    on = false;
    // so many hours later, and when the page has asked again and again
    const later = async (hours) => { await page.clock.fastForward(hours * 36e5); for (let i = 0, due = refused + 6; i < 60 && refused < due; i++) await page.clock.runFor(5000); return says(); };
    const [soon, late] = [await later(23), await later(2)];
    R.ok(soon.startsWith(NOW) && late === DAY, 'when the feed falls silent, its last answer is today’s for a day. After that the page names the day of its own reading', `${soon} → ${late}, refused ${refused} times`);
    await page.context().close();
  }, async () => {
    // the first answer comes late, and the card changes by itself: nobody asked for it, and it is not read out
    const held = [];
    let free = false;
    const answer = (r) => { const a = feeds(new URL(r.request().url())); return a ? r.fulfill({ json: a }) : r.fulfill({ status: 503, body: '' }); };
    const page = await open({ still: true, before: async (p) => { await p.addInitScript(NOTE); await p.route('**/api/xmr/**', (r) => (free ? answer(r) : held.push(r))); } });
    await until(page.waitForFunction(() => window.__said?.length, null, { timeout: 15_000 }));
    // what was read out before is the card of Time tide, which the static file has
    const then = await page.evaluate(() => window.__heard.length);
    free = true;
    await Promise.all(held.map(answer));
    await until(page.waitForFunction(() => /677,000/.test(document.querySelector('.d-sc')?.textContent) && /today/.test(document.querySelector('.chips').textContent), null, { timeout: 15_000 }));
    const heard = () => page.evaluate((n) => window.__heard.slice(n), then), own = await heard(), said = await page.evaluate(() => window.__said.map((s) => s[3]));
    await page.getByRole('slider', { name: 'Your computer' }).press('End');
    await until(page.waitForFunction((n) => window.__heard.length > n, then, { timeout: 15_000 }));
    const after = await heard();
    R.ok(said[0] === 'Every —.' && said.at(-1) === 'Every 2.6 years.' && !own.length && after.length === 1 && /^Every 23 hours\./.test(after[0]), 'when the hashrate comes, the card changes and is not read out. After the slider it is', `${said} · ${own} · ${after}`);
    await page.context().close();
  }, async () => {
    // where the picture stands still
    const page = await open({ reducedMotion: 'reduce' }), bar = page.getByRole('slider', { name: 'Your computer' });
    await until(page.waitForSelector('.play[data-still]', { timeout: 15_000 }));
    await until(page.waitForFunction(() => /677,000/.test(document.querySelector('.d-sc')?.textContent), null, { timeout: 15_000 }));
    const at = [await page.evaluate(READ, [40])];
    for (const key of ['Home', 'End', 'ArrowLeft']) { await bar.press(key); at.push(await page.evaluate(READ, [await bar.inputValue()])); }
    const all = at.flat(), due = [40, 0, 100, 99];
    R.ok(all.length === 4 && all.every((m, i) => { const t = theirs.rows[due[i]]; return m.title === t.title && m.score === t.score && m.you === t.says && m.more === (i ? 'The picture stands still. It shows your light at 10 kH/s.' : ''); }), 'with reduced motion the slider reaches both ends, every word follows, and the card says that the picture stands and which light it shows', JSON.stringify(all.map((m) => [m.says, m.title, m.more])));
    await page.context().close();
  }].map((f) => f()));
}
