/** What only the Assembly line has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
import { readFileSync } from 'node:fs';

const MOCKUPS = new URL('../../../../../docs/v7-mockups/pages/src/', import.meta.url);
/** The points of the picture: as many as the engine draws at once. */
const counting = (page) => page.addInitScript(() => {
  const draw = WebGL2RenderingContext.prototype.drawArrays;
  WebGL2RenderingContext.prototype.drawArrays = function (mode, first, n) { if (mode === this.POINTS) window.__points = n; return draw.call(this, mode, first, n); };
});

export default async function check({ R, open, load, mock, until, ready }) {
  const { PAYMENT, PARTS } = await load('payment.ts'), by = Object.fromEntries(PARTS.map((p) => [p.name, p.bytes])), all = (list) => list.reduce((a, b) => a + b, 0);

  // the bytes: by rule, in the mockup of this page, and in the mockup of /monero/tech
  const theirs = await mock.evaluate(() => {
    App.go('ringct');
    const A = App.cur, where = [];
    // where the name of each gate stands when one stands there, at the second of the still
    for (let at = 0; at < 6; at++) { A.at = at; __frame(A.still); where.push([...A.root.querySelectorAll('.lab')].map((e) => (+e.style.opacity ? e.style.transform.match(/translate\(([-\d.]+)px, ?([-\d.]+)px\)$/)?.slice(1).map(Number) : null))); }
    A.at = 0;
    const figs = [...A.root.querySelectorAll('.fig')];
    return { where, legend: figs.map((e) => +e.textContent), colors: figs.map((e) => getComputedStyle(e).color.match(/\d+/g).map(Number)) };
  });
  const tech = readFileSync(new URL('monero/30-tech.js', MOCKUPS), 'utf8').match(/GR3=\{.*?\};/s)[0], [who, much, whom, bare] = [...tech.matchAll(/,(\d+)\]/g)].map((m) => +m[1]);
  R.ok(PARTS.length === 6 && all(PARTS.map((p) => p.bytes)) === 1533 && PAYMENT.size === 1533 && PARTS.slice(0, 5).map((p) => p.bytes).join() === theirs.legend.join() && theirs.legend.join() === '80,74,110,640,608' && by['In the open'] === 21, `six parts by rule, ${PARTS.map((p) => p.bytes).join(' + ')} = ${all(PARTS.map((p) => p.bytes))} bytes, and the first five are the mockup's ${theirs.legend.join(', ')}`);
  R.ok([who, much, whom, bare].join() === '682,720,110,21' && by.Ring + by.Seal === who && by.Amount + by.Range === much && by['Two boxes'] === whom && by['In the open'] === bare, `they agree with the four in the mockup of /monero/tech: who paid ${who}, how much ${much}, to whom ${whom}, in the open ${bare}`, JSON.stringify(by));

  // the page says them, names the payment, and draws a grain for each byte
  const page = await open({ still: true });
  await ready(page);
  const says = await page.evaluate(() => ({ figures: [...document.querySelectorAll('.wrap .fig')].map((e) => +e.textContent), text: document.querySelector('.wrap section').innerText.replace(/\s+/g, ' '), to: [...document.querySelectorAll('.wrap .sh p a')].map((a) => a.getAttribute('href')) }));
  R.ok(says.figures.join() === theirs.legend.join() && ['1,533 bytes', 'A real payment of 26 December 2026, in block 3,836,454: one coin in, two boxes out', 'The last 21 come from no gate'].every((t) => says.text.includes(t)) && PAYMENT.block === 3836454 && PAYMENT.day === '2026-12-26' && /^[0-9a-f]{64}$/.test(PAYMENT.id) && says.text.includes(`by its id: ${PAYMENT.id}`) && says.to.includes('/monero/tech'), 'the page names the payment as a real one, with its day, its block and its whole id, says where all its bytes are, and leads to the tools behind the gates', JSON.stringify(says));
  await page.locator('.wrap .cv').scrollIntoViewIfNeeded();
  await page.waitForSelector('.wrap .cv canvas');
  // the colour of each dot, in the mockup's row of 111, as [which of the six, how many one after the other]
  const dots = await page.evaluate(({ size, colors }) => {
    const cv = document.querySelector('.wrap .cv canvas'), g = cv.width / 111, px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, runs = [];
    for (let i = 0; i < size + 5; i++) {
      const k = 4 * (Math.floor((Math.floor(i / 111) + 0.5) * g) * cv.width + Math.floor(((i % 111) + 0.5) * g));
      const is = px[k + 3] ? colors.findIndex((c) => c.every((x, j) => Math.abs(x - px[k + j]) < 6)) : 'none';
      if (runs.at(-1)?.[0] === is) runs.at(-1)[1]++; else runs.push([is, 1]);
    }
    return runs;
  }, { size: PAYMENT.size, colors: [...theirs.colors, [143, 134, 168]] });
  R.ok(JSON.stringify(dots) === JSON.stringify([...PARTS.map((p, i) => [i, p.bytes]), ['none', 5]]), `the drawing has a dot for each byte, 111 in a row and in the colours of the mockup, gate after gate: ${dots.map(([, n]) => n).slice(0, 6).join(', ')}, and none after them`, JSON.stringify(dots));

  // the amount: from 0.1 to 99.9, said by the slider, and shown by the card without being read out twice
  const slider = page.locator('.dock input'), card = () => page.locator('.d-say').innerText(), amounts = [];
  await slider.focus();
  for (const key of ['Home', 'End']) { await page.keyboard.press(key); amounts.push(`${await slider.getAttribute('aria-valuetext')} | ${(await card()).split('\n')[0]} | ${await page.locator('.d-say b [aria-live="off"]').textContent()}`); }
  R.ok(amounts.join() === '0.1 XMR | 0.1 XMR goes in. | 0.1,99.9 XMR | 99.9 XMR goes in. | 99.9', 'the amount goes from 0.1 to 99.9 XMR. The slider reads it out, and the card shows it and keeps quiet', amounts.join());
  await page.context().close();

  // the boxes carry it until the first gate, and nothing after it: two amounts change the picture there and nowhere else
  const shots = await Promise.all(['12.5', '99.9', '0.1'].map(async (amount) => {
    const p = await open({ still: 1, data: { 'sim-ringct': amount }, before: counting });
    await p.waitForFunction(() => window.__stills?.['sim-ringct'], null, { timeout: 60_000 });
    const shot = await p.evaluate(() => {
      const cv = document.querySelector('.stage canvas'), c = Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height }), { M, w } = window.__stills['sim-ringct'];
      c.getContext('2d').drawImage(cv, 0, 0);
      const x = (X) => Math.round(((M[0] * X + M[4] * 38 + M[12]) / (M[3] * X + M[7] * 38 + M[15]) * 0.5 + 0.5) * w);
      return { points: window.__points, half: (x(-430) + x(-215)) / 2, url: c.toDataURL() };
    });
    await p.context().close();
    return shot;
  }));
  const [a, ...others] = shots;
  const off = await mock.evaluate(async ({ urls, half }) => {
    const [a, ...others] = await Promise.all(urls.map(async (src) => {
      const i = Object.assign(new Image(), { src });
      await i.decode();
      const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }).getContext('2d');
      c.drawImage(i, 0, 0);
      return c.getImageData(0, 0, i.width, i.height);
    }));
    return others.map((b) => {
      const most = { near: 0, after: 0 };
      a.data.forEach((v, i) => { const side = (i >> 2) % a.width > half ? 'after' : 'near'; most[side] = Math.max(most[side], Math.abs(v - b.data[i])); });
      return most;
    });
  }, { urls: shots.map((s) => s.url), half: a.half });
  R.ok(off.every((o) => o.near > 40 && o.after <= 2), `three amounts: the picture differs at the first gate, by up to ${off.map((o) => o.near).join(' and ')} of 255, and after it by ${off.map((o) => o.after).join(' and ')}`, JSON.stringify({ off, half: a.half }));

  // the slider reaches the picture, and each of the six places is where the mockup has it
  const live = await open({ before: counting, pace: 60 });
  await live.waitForSelector('.stage canvas.on', { timeout: 60_000 });
  const first = await live.evaluate(() => window.__points);
  await live.locator('.dock input').focus();
  await live.keyboard.press('End');
  R.ok(first === a.points && others[0].points !== a.points && await until(live.waitForFunction((n) => window.__points === n, others[0].points, { timeout: 15_000 })), `the slider reaches the picture: with 99.9 XMR it has the ${others[0].points} points of that amount in place of ${a.points}`, `${first} → ${await live.evaluate(() => window.__points)}`);
  const buttons = live.locator('.dock button'), lost = [];
  for (const at of [1, 2, 3, 4, 5, 0]) {
    await buttons.nth(at).click();
    const due = theirs.where[at].filter(Boolean);
    const there = await until(live.waitForFunction((due) => {
      const got = [...document.querySelectorAll('.stage .lab[data-on]')].map((e) => { const b = e.getBoundingClientRect(), s = e.closest('.stage').querySelector('.live').getBoundingClientRect(); return [b.x + b.width / 2 - s.x, b.y + b.height - s.y]; });
      // the camera sways with the time, and the stage is some pixels lower than the mockup's
      return got.length === due.length && got.every(([x, y], i) => Math.abs(x - due[i][0]) < 70 && Math.abs(y - due[i][1]) < 60);
    }, due, { timeout: 15_000 }));
    const score = await live.locator('.d-sc').innerText();
    if (!there || score !== (at ? `Gate ${at} of 5` : 'Five gates · one payment')) lost.push(`${at}: “${score}”, ${JSON.stringify(await live.$$eval('.stage .lab[data-on]', (all) => all.map((e) => [e.textContent, e.style.transform])))}, and there ${JSON.stringify(due)}`);
  }
  R.ok(theirs.where.map((w) => w.filter(Boolean).length).join() === '5,1,1,1,1,1' && !lost.length, 'six places to stand: at the whole line all five gates have their name, at a gate it alone, and each is where the mockup has it', lost.join('\n     '));
  await live.context().close();
}
