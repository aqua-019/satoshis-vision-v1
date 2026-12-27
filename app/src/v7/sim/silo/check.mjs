/** What only the Grain silo has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
import { readFileSync } from 'node:fs';
import { points } from '../skyline/points.mjs';

/** What /api/xmr/emission says when there are so many XMR. */
const on = (xmr) => (url) => (url.pathname === '/api/xmr/emission' ? { current_height: 3_836_452, current_supply_xmr: xmr, tail_emission_started_height: 2_641_623, block_reward_current: 0.6 } : null);
/** What the gate sees: the coins of the mockup, as if they were those of now. */
export const feeds = on(18_850_335);

/** What the mockup counts with. */
const SI = new Function(`return ${/const SI=(\{.*?\});/.exec(readFileSync(new URL('../../../../../docs/v7-mockups/pages/src/sims/94-silo.js', import.meta.url), 'utf8'))[1]}`)();
/** Years from now, and how many of a thousand are lost each year: here the picture is compared with the mockup's. */
const LOOKS = [[0, 5], [12, 5], [200, 5], [60, 20], [120, 1], [300, 0], [299, 10]];

export default async function check({ R, open, load, mock, until, ready }) {
  const G = await load('grain.ts'), C = await load('../hearth/coins.ts'), facts = await load('facts.ts'), { default: scene } = await load('scene.ts');
  const now = { xmr: SI.xmr, day: null }, all = Array.from({ length: 21 }, (_, k) => G.run(SI.xmr, k / 1000, 980)), [none, tenth, half, one, two] = [0, 1, 5, 10, 20].map((k) => all[k]);
  const words = (s) => [s.head, s.text, s.fig.join('')].join(' | '), off = (a, b) => Math.abs(a / b - 1), M = (n) => (n / 1e6).toFixed(1);

  /* the rules */

  const theirs = await mock.evaluate((LOOKS) => {
    App.go('silo');
    const A = App.pages.silo, card = App.cur.root.querySelector('.dcard'), all = Array.from({ length: 21 }, (_, k) => {
      A.l = k / 1000; A.redo();
      return { btc: A.D.B, xmr: A.D.M, says: Array.from({ length: 301 }, (_, y) => { A.y = y; A.say2(); return [...card.querySelectorAll('b, p, .d-sc')].filter((x) => !x.parentElement.closest('.d-sc, p')).map((x) => x.textContent.trim()).join(' | '); }) };
    });
    const looks = LOOKS.map(([y, k]) => { A.y = y; A.l = k / 1000; A.redo(); return [...A.state(8).a.slice(0, 8)]; });
    A.y = 0; A.l = 0.005; A.redo();
    return { all, looks };
  }, LOOKS);

  const spring = 210_000 / 144, halvings = [0, 1, 2, 3].map((n) => G.bitcoin(spring * n + 1) - G.bitcoin(spring * n)), days = (Date.UTC(2026, 11, 26) - Date.UTC(2024, 3, 20)) / 864e5;
  R.ok(G.bitcoin(0) === 19_687_500 && halvings.every((n, i) => Math.abs(n - 450 / 2 ** i) < 1e-6) && days === 980 && G.daysAt(C.COINS.xmr) === days && G.run(C.COINS.xmr, 0).btc[0] === none.btc[0] && none.btc[0] === 19_687_500 + 450 * days && new Date(Date.UTC(2024, 3, 20) + spring * 864e5).toISOString().slice(0, 7) === '2028-04', `Bitcoin: 19,687,500 on 20 Apr 2024, 450 a day since then, and half as much from the spring of 2028 and every four years after. That is ${none.btc[0]} on 26 Dec 2026`, `${G.bitcoin(0)} · ${halvings} · ${days} · ${none.btc[0]}`);
  R.ok(C.YEAR === SI.yr && all.every((r, k) => r.xmr.length === 301 && r.xmr.every((n, y) => off(n, theirs.all[k].xmr[y]) < 1e-9)), `Monero: ${C.YEAR} a year. With the mockup's ${SI.xmr} to begin with, for each of the 21 losses its silo has the mockup's coins in every one of 300 years`);
  const apart = Math.max(...all.flatMap((r, k) => r.btc.map((n, y) => Math.abs(n - theirs.all[k].btc[y]))));
  R.ok(apart < 7000 && M(half.btc[200]) === '7.7' && M(half.xmr[200]) === '26.9' && M(G.settles(0.005)) === '31.6', `with 0.5% lost a year there are ${M(half.btc[200])} million of Bitcoin and ${M(half.xmr[200])} million of Monero after 200 years, and Monero settles at ${M(G.settles(0.005))} million. Bitcoin is never ${Math.ceil(apart / 1000)},000 away from the mockup, which counts in months`, `${apart} · ${half.btc[200]} · ${half.xmr[200]}`);
  const last = none.fresh.findIndex((n) => !n), closes = new Date(Date.UTC(2024, 3, 20) + (33 * 210_000 - 840_000) / 144 * 864e5).getUTCFullYear();
  R.ok(none.btc.every((n, y) => n < 21e6 && (!y || n >= none.btc[y - 1])) && M(none.btc[300]) === '21.0' && G.bitcoin(1e7) === none.btc[300] && last === 114 && none.btc[last] === none.btc[300] && closes === 2140, `with no loss Bitcoin comes to 21.0 million and never above it: ${none.btc[300]}. The last ones come in ${closes}`, `${none.btc[300]} · ${last} · ${closes}`);
  const way = tenth.xmr[300] / G.settles(0.001);
  R.ok(off(one.xmr[300], 157_788 / 0.01) < 0.01 && off(two.xmr[300], 157_788 / 0.02) < 0.01 && G.settles(0.02) === 157_788 / 0.02 && way > 0.32 && way < 0.36, `Monero settles where as many are lost as are new: after 300 years with 1 and 2% lost it is within a hundredth of ${M(G.settles(0.01))} and ${M(G.settles(0.02))} million, and with 0.1% it has come ${way.toFixed(2)} of the way`, `${one.xmr[300]} · ${two.xmr[300]} · ${way}`);

  /* the words */

  const said = all.map((r, k) => r.btc.map((_, y) => words(G.card(r, now, y, k / 1000)))), other = said.flatMap((s, k) => s.flatMap((t, y) => (t === theirs.all[k].says[y] ? [] : [[k, y]])));
  const dry = other.map(([k, y]) => said[k][y].split(' | ')[0]);
  R.ok(JSON.stringify(other) === '[[0,114],[1,114],[1,115]]' && dry.join() === 'One closed, one open.,One runs dry.,One runs dry.', `the card says the mockup's words in all but 3 of ${21 * 301} states. In those the mockup still has Bitcoin getting less and less, when it gets no more at all`, other.slice(0, 5).map(([k, y]) => `${k} of 1000, year ${y}: ${said[k][y]}\n     ${theirs.all[k].says[y]}`).join('\n     '));
  const states = all.flatMap((r, k) => r.btc.map((n, y) => ({ s: said[k][y], k, y, n, m: r.xmr[y], more: r.fresh[Math.min(y, 299)] }))), tell = (t) => states.filter((x) => x.s.includes(t));
  R.ok(tell('less and less').every((x) => x.more > 0 && x.k) && tell('or next to nothing').every((x) => x.more < 5 && x.k && x.n < 0.6 * x.m) && tell('fills up to 21').every((x) => x.more > 0 && !x.k) && tell('came around 2140').every((x) => !x.more && !x.k) && tell('Both have a leak').every((x) => x.k), 'what it says of Bitcoin is so in each of them: that it gets less and less, next to nothing, or no more at all');

  /* the picture */

  const p = await points({ load, mock }, 'silo');
  R.ok(p.mine === p.theirs, `the picture has the mockup's points, one by one: ${p.G.n}`, `${p.mine}\n     ${p.theirs}`);
  const S = scene(), a = new Float32Array(64), see = (years, k, coins = SI.xmr) => { S.state({ t: 8, w: 1440, h: 900, scroll: 0, moving: false, project: () => null }, a, { years, loss: k / 1000, coins }, undefined); return [...a.slice(0, 8)]; };
  const looks = LOOKS.map(([y, k]) => see(y, k)), far = Math.max(...looks.flatMap((l, i) => l.map((x, j) => Math.abs(x - theirs.looks[i][j]))));
  R.ok(far < 0.002, `how full the silos are, what falls in, what runs out and where the ring lies is as in the mockup in ${LOOKS.length} states`, looks.map((l, i) => `${LOOKS[i]}: ${l.map((x) => x.toFixed(4))}\n     ${' '.repeat(String(LOOKS[i]).length)}  ${theirs.looks[i].map((x) => x.toFixed(4))}`).join('\n     '));
  const run = (t, years) => { S.state({ t, w: 1440, h: 900, scroll: 0, moving: true, project: () => null }, a, { years, loss: 0.005, coins: C.COINS.xmr }, undefined); return S.places.now(); }, own = G.run(C.COINS.xmr, 0.005);
  see(0, 5, C.COINS.xmr);
  const steps = Array.from({ length: 400 }, (_, i) => run(8 + i / 60, 300)), sinks = steps.filter(([b], i) => !i || b < steps[i - 1][0]).length;
  see(300, 5, C.COINS.xmr);
  const [btc, xmr] = S.places.now();
  R.ok(sinks > 50 && M(steps[0][0]) === '20.1' && Math.abs(steps[399][0] - btc) < 1e3 && btc === own.btc[300] && xmr === own.xmr[300], `what stands above the silos are the coins that lie in them just then, and in the end those of the last year: ${M(btc)} and ${M(xmr)} million`, `${sinks} steps · ${steps[0]} · ${steps[399]} · ${btc} · ${xmr}`);

  /* the page */

  const card = (page) => page.locator('.dcard').innerText().then((t) => t.replace(/\s+/g, ' ').trim()), plates = (page) => page.$$eval('.stage .lab', (all) => all.map((e) => e.textContent.replace('million', ' million').replace(/\s+/g, ' ').trim()).join(' · '));
  const slide = (page, name, to) => page.getByRole('slider', { name }).evaluate((e, to) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, to); e.dispatchEvent(new Event('input', { bubbles: true })); }, String(to));
  const shows = (page, ...parts) => until(page.waitForFunction((parts) => { const t = [...document.querySelectorAll('.stage .lab')].map((e) => e.textContent); return parts.every((p, i) => t[i] === p); }, parts, { timeout: 15_000 }));
  await Promise.all([
    async () => { // the chain answers, 1,020 days later
      const page = await open({ still: true, feeds: on(C.COINS.xmr + 432 * 1020) });
      await ready(page);
      const count = await shows(page, 'Bitcoin20.5 million', 'Monero19.3 million'), text = await page.locator('main').innerText(), chart = page.locator('.wrap .cv'), says = await chart.getAttribute('aria-label');
      R.ok(count && !text.includes('26 Dec 2026') && G.bitcoin(2000) === 20_343_750 + 225 * (2000 - spring), `it counts from what the chain has now, and Bitcoin goes on with the days: ${M(G.bitcoin(2000))} and ${M(C.COINS.xmr + 432 * 1020)} million after 1,020 more`, `${await plates(page)} · ${G.bitcoin(2000)}`);
      const [slider, note] = await page.locator('.dock').evaluate((e) => ['Lost each year', 'Nobody knows how much is lost'].map((t) => [...e.children].find((x) => x.textContent.startsWith(t))?.getBoundingClientRect().toJSON()));
      R.ok(note && note.left > slider.right && note.left - slider.right < 30 && note.top < slider.bottom && note.bottom > slider.top, 'beside the slider it says that nobody knows how much is lost', JSON.stringify([slider, note]));
      await slide(page, 'Lost each year', 0);
      const free = await chart.getAttribute('aria-label');
      R.ok(says.includes('with 0.5% lost each year. Bitcoin: ') && free.includes('with nothing lost. Bitcoin: 21.0 million, 21.0 million and 21.0 million. Monero: '), 'the label of the drawing says the numbers, and others when another share is lost', `${says}\n     ${free}`);
      const cited = Object.values(facts).filter((x) => x?.href);
      R.ok(cited.length === 3 && facts.half.start === 50 && facts.half.every === 210_000 && facts.rule.minute * 2 === C.BLOCK && facts.coins.xmr === C.COINS.xmr, `it has ${cited.length} fixed facts with a day and a link: Bitcoin's rule, Monero's, and how many coins that made by 26 Dec 2026`);
      R.ok(text.includes('If one coin in 200 is lost each year, as many are lost as come in once there are 31.6 million, and there it stays.') && M(G.settles(1 / 200)) === '31.6', 'it says where Monero settles, and not that the two are equal there');
      await page.context().close();
    },
    async () => { // nobody answers, and later on the chain does
      let answers = null;
      const page = await open({ still: true, feeds: (url) => answers?.(url), before: (p) => p.addInitScript(() => { window.__XMR_TIER_MS__ = { record: 400 }; }) });
      await ready(page);
      const line = 'The coins are counted from those of 26 Dec 2026.', silent = await card(page), count = await shows(page, 'Bitcoin20.1 million', 'Monero18.8 million');
      answers = feeds;
      const gone = await until(page.waitForFunction((t) => !document.querySelector('main').innerText.includes(t), line, { timeout: 10_000 }));
      R.ok(silent.includes(line) && count && gone, 'a silent feed does not stop it: it runs on with the coins of 26 Dec 2026 and names that day, until the chain answers', `${silent} · ${await plates(page)}`);
      await page.context().close();
    },
    async () => { // the picture moves
      const page = await open();
      await ready(page);
      await shows(page, 'Bitcoin20.1 million', 'Monero18.9 million');
      await page.evaluate(() => { const e = document.querySelector('.stage .lab span'); window.__ran = [e.textContent]; new MutationObserver(() => window.__ran.push(e.textContent)).observe(e, { childList: true, characterData: true, subtree: true }); });
      await slide(page, 'Years from now', 200);
      const there = await shows(page, 'Bitcoin7.7 million', 'Monero26.9 million'), ran = await page.evaluate(() => window.__ran);
      R.ok(there && ran.length > 3 && ran.every((t, i) => !i || parseFloat(t) <= parseFloat(ran[i - 1])), 'the coins above the silos only sink while the picture goes on, and stop at the year that was chosen', `${await plates(page)} · ${ran.slice(0, 30)}`);
      await page.context().close();
    },
    async () => { // the picture stands, on a phone
      const page = await open({ reducedMotion: 'reduce', width: 390, height: 844, hasTouch: true, isMobile: true }), line = 'The picture stands still and shows the silos as they are now, with 0.5% lost each year.';
      await ready(page);
      await until(page.waitForFunction(() => document.querySelector('.dcard')?.textContent.includes('26 Dec 2026') === false, null, { timeout: 10_000 }));
      const first = await card(page), tall = () => page.locator('.dcard p', { hasText: 'Bitcoin' }).last().evaluate((e) => e.getBoundingClientRect().height);
      await slide(page, 'Years from now', 1);
      const year = await card(page);
      await slide(page, 'Lost each year', 20); await slide(page, 'Years from now', 300);
      const end = await card(page), phone = await tall();
      await page.setViewportSize({ width: 1440, height: 900 });
      // the words in the picture are there at once, and the line leaves a step later
      await until(page.waitForFunction(() => document.querySelector('.stage .lab').checkVisibility() && [...document.querySelectorAll('.dcard p')].filter((e) => e.textContent.includes('Bitcoin')).at(-1).getBoundingClientRect().height <= 1, null, { timeout: 10_000 }));
      const wide = await tall();
      R.ok(first.includes('Now: Bitcoin 20.1 million, Monero 18.9 million.') && year.includes('In 1 year: Bitcoin 20.2 million, Monero 18.9 million.') && end.includes('In 300 years: Bitcoin 49,000, Monero 7.9 million.') && phone > 15 && wide <= 1, 'on a phone, where no words stand in the picture, the card shows how many there are. On a wide screen that line is for the ear alone', `${phone} and ${wide} px\n     ${first}\n     ${year}\n     ${end}`);
      R.ok(!first.includes(line) && year.includes(line) && end.includes(line), 'with reduced motion the words go on, and it says that the picture does not', `${first}\n     ${end}`);
      await page.context().close();
    },
  ].map((f) => f()));
}
