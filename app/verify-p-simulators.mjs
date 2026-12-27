/**
 * verify-p-simulators.mjs — the wall of the 21 simulators, /learn/simulators.
 *
 * What the wall says, and in which order, is held against the mockup itself: SIM, SG and SCR are read out
 * of docs/v7-mockups/pages/src/learn/40-wall.js. The order matters twice, because the shader has a
 * picture for every place of the list. Where a screen stands in the window is worked out here, from SCR
 * and the camera that the engine or the still reports, and not asked of the page.
 *
 *   npm run build, serve dist, VERIFY_BASE=http://localhost:4173 node verify-p-simulators.mjs
 */
// ci-seconds: 12
import { readFileSync } from 'node:fs';
import * as P from './verify-contrast-page.mjs';
import { BASE, launchChromium, makeReporter } from './verify-lib.mjs';

const R = makeReporter('verify-p-simulators'), AT = '/learn/simulators';
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');

const wall = read('../docs/v7-mockups/pages/src/learn/40-wall.js');
const { SIM, SG, SCR } = new Function(`${wall.slice(wall.indexOf('const SIM='), wall.indexOf('/* where each one is'))}; return { SIM, SG, SCR };`)();
// the address of each: there Time tide is the page itself, and the names of its other pages may end in "sim"
const SID = JSON.parse(wall.match(/const SID=(\[[^\]]+\])/)[1].replaceAll("'", '"')).map((s) => (s === 'sim' ? 'decoy' : s.replace(/sim$/, '')));
const words = SIM.map(([name, what, line, g]) => [SG[g][0], name, what, line].join(' | '));
const ids = [...read('./src/views/protocol-meta.ts').matchAll(/\{ id: "(\w+)"/g)].map((m) => m[1]);
const rgb = (hex) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;

const { browser } = await launchChromium({ gl: true });
const errors = [];
/** `still`: the engine draws one picture and stops, so that a screen stays where it is. */
const open = async ({ width = 1440, height = 900, still = false, before, ...ctx } = {}) => {
  const page = await (await browser.newContext({ viewport: { width, height }, ...ctx })).newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.route('**/api/**', (r) => r.fulfill({ status: 503, body: '' }));
  await page.addInitScript((still) => {
    if (still) window.__still = { pr: 1 };
    /** How bright the picture is round a point of the window, 0 to 255. */
    window.__light = ([x, y]) => {
      const cv = document.querySelector('[data-stage] canvas'), b = cv.getBoundingClientRect(), k = cv.width / b.width;
      const g = Object.assign(document.createElement('canvas'), { width: 60, height: 40 }).getContext('2d');
      g.drawImage(cv, (x - b.left - 60) * k, (y - b.top - 40) * k, 120 * k, 80 * k, 0, 0, 60, 40);
      const d = g.getImageData(0, 0, 60, 40).data;
      let s = 0;
      for (let i = 0; i < d.length; i += 4) s += Math.max(d[i], d[i + 1], d[i + 2]);
      return s / 2400;
    };
  }, still);
  await before?.(page);
  await page.goto(BASE + AT, { waitUntil: 'load' });
  return page;
};
const list = (page) => page.$$eval('.simlist section', (all) => all.flatMap((s) => [...s.querySelectorAll('a')].map((a) => ({
  says: [s.querySelector('h3'), ...['b', 'span', 'p'].map((x) => a.querySelector(x))].map((e) => e.textContent).join(' | '),
  id: a.getAttribute('href').replace('/learn/sim?p=', ''), hue: getComputedStyle(a.querySelector('span')).color, seen: a.checkVisibility() && a.getBoundingClientRect().width > 100,
}))));
const card = (page) => page.$eval('.stage .pin', (e) => ({ says: ['b', '.m', 'p'].map((x) => e.querySelector(x).textContent).join(' | '), id: e.querySelector('a').getAttribute('href').replace('/learn/sim?p=', ''), live: e.getAttribute('aria-live') }));
const until = (p) => p.then(() => true, () => false);
/** The card comes to the simulator k, with its words and its link. */
const shows = async (page, k, id) => {
  await until(page.waitForFunction((name) => document.querySelector('.stage .pin b')?.textContent === name, SIM[k][0], { timeout: 4000 }));
  const c = await card(page);
  return c.says === SIM[k].slice(0, 3).join(' | ') && c.id === id ? c : null;
};
/** Where the 21 screens stand in the window: by the camera of the picture that was drawn, or by that of the still, which covers its stage. */
const places = async (page, still) => {
  const p = still ?? await page.waitForFunction(() => window.__stills?.simulators, null, { timeout: 30_000 }).then((x) => x.jsonValue());
  const b = await page.locator('.live').boundingBox(), z = Math.max(b.width / p.w, b.height / p.h) / 2, M = p.M;
  return SIM.map((_, k) => {
    const { x, y, z: d } = SCR(k), at = (i) => M[i] * x + M[i + 4] * y + M[i + 8] * d + M[i + 12];
    return [b.x + b.width / 2 + (at(0) / at(3)) * p.w * z, b.y + b.height / 2 - (at(1) / at(3)) * p.h * z];
  });
};

R.group('1 · what the wall says');
{
  const page = await open({ still: true }), l = await list(page);
  R.ok(l.length === 21 && l.every((x, i) => x.says === words[i]), 'the 21 simulators of the mockup in their four groups and their order, each with its name, its line and what it explains', l.map((x) => x.says).find((x, i) => x !== words[i]));
  R.ok(l.length === 21 && l.every((x, i) => x.id === SID[i]) && [...ids].sort().join() === [...SID].sort().join(), 'each leads to its own address, and ?p= keeps every name', l.filter((x, i) => x.id !== SID[i]).map((x) => `${x.says.split(' | ')[1]} leads to ${x.id}`).join(', '));
  R.ok(l.every((x, i) => x.hue === rgb(SG[SIM[i][3]][1])), 'each has the colour of its group');
  R.ok(await page.locator('h1').count() === 1 && /^Twenty-one machines\s+you can touch\.$/.test(await page.locator('h1#page-title').innerText()), 'one title');
  R.ok(/^models, not live data$/i.test(await page.locator('.dock .chip.model').innerText()), 'it says that these are models');
  await page.context().close();
}

R.group('2 · without a script');
for (const width of [390, 1440]) {
  const page = await open({ width, javaScriptEnabled: false }), l = await list(page);
  R.ok(l.length === 21 && l.every((x, i) => x.says === words[i] && x.seen), `${width} px: the whole list is there and can be seen`);
  R.ok(await page.locator('.live img').evaluate((e) => e.naturalWidth > 700) && (await card(page)).says === SIM[5].slice(0, 3).join(' | '), `${width} px: the still, and the card of the screen that is lit on it`);
  const out = await page.$$eval('.over *, .wrap *', (all) => all.filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 0.5 || r.left < -0.5; }).map((e) => e.outerHTML.slice(0, 80)));
  R.ok(out.length === 0, `${width} px: nothing stands out to the side`, out[0]);
  R.ok(/list below/.test(await page.$eval('.dock .m', (e) => getComputedStyle(e, '::after').content)), `${width} px: it does not only ask to point at a screen, which nothing answers there`);
  await page.context().close();
}

const order = [], STILL = JSON.parse(read('./src/v7/simulators/stills/index.ts').match(/addStills\((.+)\);/)[1].replace(/:s\d/g, ':0')).simulators.wide;
R.group('3 · pointing at a screen');
for (const calm of [false, true]) {
  const page = await open(calm ? { reducedMotion: 'reduce' } : { still: true }), name = calm ? 'reduced motion' : 'motion', l = await list(page);
  order.push(...l.map((x) => x.id).slice(order.length));
  const at = await places(page, calm ? STILL : undefined), wrong = [];
  R.ok(await page.locator('[data-stage] canvas').count() === (calm ? 0 : 1), calm ? 'reduced motion: the still stays, and there is no canvas' : 'motion: one canvas');
  const line = () => page.$eval('.ring polygon', (e) => { const b = e.getBoundingClientRect(); return b.width ? [b.x + b.width / 2, b.y + b.height / 2, b.width] : null; }), off = [];
  for (let k = 20; k >= 0 && wrong.length < 3; k--) {
    await page.mouse.move(...at[k], { steps: 2 });
    if ((await shows(page, k, l[k].id))?.live !== 'polite') wrong.push(`${SIM[k][0]}: ${JSON.stringify(await card(page))}`);
    const b = await line();
    // the middle of a box round a slanted screen is a little beside its own, and that grows with the picture
    if (calm ? !b || Math.hypot(b[0] - at[k][0], b[1] - at[k][1]) > b[2] / 18 || b[2] < 100 : b) off.push(`${SIM[k][0]}: ${b?.map(Math.round)} and the screen is at ${at[k].map(Math.round)}`);
  }
  R.ok(wrong.length === 0, `${name}: each of the 21 shows its card, which is read out`, wrong.join('\n     '));
  R.ok(off.length === 0, calm ? 'reduced motion: a line goes round the screen that the card names' : 'motion: no line is needed, for the screen lights up', off.join('\n     '));
  await page.mouse.move(...at[8], { steps: 2 });
  await shows(page, 8, 'seraphis');
  await page.mouse.click(...at[8]);
  R.ok(await until(page.waitForURL('**/learn/sim?p=seraphis', { timeout: 8000 })), `${name}: a click opens the one that is lit`);
  await page.context().close();
}

{
  const page = await open({ before: (p) => p.route('**/assets/simulators-scene-*.js', (r) => r.abort()) }), at = await places(page, STILL);
  await until(page.waitForFunction(() => document.querySelector('.ring polygon').getBoundingClientRect().width > 0, null, { timeout: 15_000 }));
  await page.mouse.move(...at[8], { steps: 2 });
  await shows(page, 8, 'seraphis');
  const b = await page.$eval('.ring polygon', (e) => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
  R.ok(Math.hypot(b[0] - at[8][0], b[1] - at[8][1]) < 12, 'where its scene does not come, the still has this line as well', b.map(Math.round).join());
  errors.splice(0, errors.length, ...errors.filter((e) => !/^stage simulators: /.test(e))); // what the ground says of it
  await page.context().close();
}

R.group('4 · by touch, and with the keyboard alone');
{
  const page = await open({ width: 390, height: 844, still: true, hasTouch: true, isMobile: true });
  const at = await places(page), k = at.findIndex(([x, y], i) => i !== 5 && x > 60 && x < 330 && y > 200), id = order[k];
  await page.touchscreen.tap(...at[k]);
  R.ok((await shows(page, k, id))?.live === 'polite' && !page.url().includes('?p='), `a finger picks first (${SIM[k][0]})`);
  await page.touchscreen.tap(...at[k]);
  R.ok(await until(page.waitForURL(`**/learn/sim?p=${id}`, { timeout: 8000 })), 'and opens it with the second tap');
  await page.context().close();
}
{
  const page = await open({ still: true }), wrong = [];
  await page.locator('.simlist a').first().focus();
  for (let k = 0; k < 21 && wrong.length < 3; k++) {
    // the link says by itself what the card says, so the card is not read out as well
    if ((await shows(page, k, order[k]))?.live !== 'off') wrong.push(SIM[k][0]);
    if (k < 20) await page.keyboard.press('Tab');
  }
  R.ok(wrong.length === 0, 'the focus goes through the 21, and the card goes along', wrong.join(', '));
  await page.keyboard.press('Enter');
  R.ok(await until(page.waitForURL('**/learn/sim?p=auction', { timeout: 8000 })), 'Enter opens the one that has the focus');
  await page.context().close();
}

{
  // the one who looks at the wall sways behind the words of the dock, with a bright line round them: a light of up to .16. Here all of the picture has it
  const p = await P.openContext(browser, 390);
  await P.visit(p, BASE, AT);
  await p.page.addStyleTag({ content: '.stage .live { background: rgb(112, 112, 112); } .stage .live > * { visibility: hidden; }' });
  await P.rest(p);
  const { texts } = await P.measure(p, '.stage .dock');
  R.ok(texts.length > 1 && !texts.some(P.faint), `390 px: the ${texts.length} texts in the dock can be read, also where the picture behind them is at its brightest`, texts.map((t) => `“${t.text}” ${t.ratio?.toFixed(2)}`).join(' · '));
  await p.ctx.close();
}

R.group('5 · the light is where the card says');
{
  const page = await open();
  await page.waitForSelector('[data-stage] canvas.on', { timeout: 30_000 });
  // Twin engines hangs near the middle, where the slow turn of the camera hardly moves it
  const at = [880, 455], dark = await page.evaluate((at) => window.__light(at), at);
  await page.mouse.move(...at, { steps: 2 });
  const there = await shows(page, 11, 'cuprate');
  R.ok(there && await until(page.waitForFunction(([at, dark]) => window.__light(at) > dark * 1.35, [at, dark], { timeout: 8000 })), `the screen under the pointer lights up (from ${dark.toFixed(1)})`);
  await page.context().close();
}

R.ok(errors.length === 0, 'no error on the way', errors.join('\n     '));
await browser.close();
process.exit(R.finish());
