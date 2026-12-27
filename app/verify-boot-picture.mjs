#!/usr/bin/env node
/**
 * verify-boot-picture.mjs — the boot of Home looks like the mockup's: docs/v7-mockups/boot-home.html, at eight moments of its 7.5 seconds.
 *
 * Both are held at the same second, with every grain and at one pixel for a pixel, and each picture is brought down to 48 by 30 squares
 * of brightness. Two pictures are alike when those go up and down together and are on average about as bright. At the last moment the page
 * is there, which is not the mockup's in every word, so only the orb is compared.
 *
 * That the measure tells anything is proven each time: a picture of the mockup at another moment has to fail it, and so has the mockup
 * with a camera that stands still.
 */
import { pathToFileURL } from 'node:url';
import { launchChromium, makeReporter } from './verify-lib.mjs';
import { MOCKUP, open, world } from './verify-home-page.mjs';

const R = makeReporter('verify-boot-picture');
const { browser } = await launchChromium();

const SECONDS = 7.5;
const DESK = { width: 1440, height: 900, grains: 1_600_000, moments: [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5] };
const PHONE = { width: 390, height: 844, grains: 400_000, moments: [2.5, 5.5] };
/** At these the camera of the boot is well under way. */
const MOVED = [3.5, 4.5, 5.5];
/** How much alike two pictures have to be: how closely their squares go together, and how far apart they are, of 255. */
const ALIKE = { together: 0.98, apart: 2 };
const alike = (m) => m.together >= ALIKE.together && m.apart <= ALIKE.apart;
const said = (m) => `${m.together.toFixed(4)} together, ${m.apart.toFixed(2)} apart`;

/** Brings a picture down to its squares, or a part of it. Done in a page, because that can read a picture. */
const lab = await (await browser.newContext()).newPage();
const squares = (png, part) => lab.evaluate(async ([data, part]) => {
  const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
  const box = part ?? { x: 0, y: 0, width: picture.width, height: picture.height };
  const c = new OffscreenCanvas(picture.width, picture.height), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(picture, 0, 0);
  const { data: px } = x.getImageData(0, 0, c.width, c.height);
  const across = part ? 30 : 48, down = 30, out = [];
  for (let j = 0; j < down; j++)
    for (let i = 0; i < across; i++) {
      const [l, r] = [i, i + 1].map((k) => Math.round(box.x + (k / across) * box.width)), [t, b] = [j, j + 1].map((k) => Math.round(box.y + (k / down) * box.height));
      let sum = 0;
      for (let y = t; y < b; y++) for (let x = l; x < r; x++) { const o = (y * c.width + x) * 4; sum += 0.2126 * px[o] + 0.7152 * px[o + 1] + 0.0722 * px[o + 2]; }
      out.push(sum / ((r - l) * (b - t)));
    }
  return out;
}, [png.toString('base64'), part]);
function compare(a, b) {
  const mean = (v) => v.reduce((s, x) => s + x, 0) / v.length, ma = mean(a), mb = mean(b);
  let ab = 0, aa = 0, bb = 0, apart = 0;
  for (let i = 0; i < a.length; i++) {
    const da = a[i] - ma, db = b[i] - mb;
    ab += da * db; aa += da * da; bb += db * db; apart += Math.abs(a[i] - b[i]);
  }
  return { together: ab / Math.max(1e-9, Math.sqrt(aa * bb)), apart: apart / a.length };
}
const around = ({ x, y, r }) => ({ x: x - 1.5 * r, y: y - 1.5 * r, width: 3 * r, height: 3 * r });
const last = (s) => s === SECONDS;

/** The page, held at each moment. */
async function ours({ width, height, grains, moments }) {
  const holds = (s) => ({ T: Math.min(1, s / SECONDS), seconds: s, grains, sharp: 1, share: 1 });
  const page = await open(browser, world(), { width, height, boot: true, init: { fn: (hold) => { window.__XMR_STAGE_HOLD__ = hold; }, arg: holds(moments[0]) } });
  await page.waitForSelector('[data-coldboot]', { timeout: 15_000 });
  await page.waitForFunction(() => window.__XMR_STAGE__?.phase === 'boot', null, { timeout: 15_000 });
  const taken = new Map();
  for (const s of moments) {
    const n = await page.evaluate((hold) => { window.__XMR_STAGE_HOLD__ = hold; return window.__XMR_STAGE__.frames; }, holds(s));
    await page.waitForFunction(([n, orb]) => window.__XMR_STAGE__.frames > n && (!orb || window.__XMR_STAGE__.orbAt !== null), [n, s > 6], { timeout: 60_000 });
    if (last(s)) await page.waitForFunction(() => document.querySelector('.hm').dataset.stage !== undefined && !document.getAnimations().some((a) => a.playState === 'running' && a.effect.getComputedTiming().iterations !== Infinity), null, { timeout: 30_000 });
    const png = await page.screenshot();
    const orb = last(s) && (await page.evaluate(() => { const b = document.querySelector('[data-hm-orb]').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: Math.min(b.width, b.height) / 3 }; }));
    taken.set(s, await squares(png, orb ? around(orb) : undefined));
  }
  const whole = await page.evaluate(() => window.__XMR_STAGE__.whole);
  await page.context().close();
  return { taken, whole, problems: page.problems };
}
/** The mockup without its bar, held in the same way, and at some of the moments once more with a camera that stands still. */
async function theirs({ width, height, grains, moments }, moved = []) {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  await page.goto(pathToFileURL(MOCKUP).href, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__v7?.n > 0, null, { timeout: 60_000 });
  await page.addStyleTag({ content: '#mock{display:none!important}' });
  await page.evaluate((grains) => {
    document.documentElement.style.setProperty('--bar', '0px');
    const { st } = window.__v7, held = (window.__held = { T: 0, time: 0, rot: 0.6, gov: 1 });
    for (const k of Object.keys(held)) Object.defineProperty(st, k, { get: () => held[k], set() {} });
    // every 13 seconds, by the clock, a node lights up, and any of them may. Not while pictures are taken
    Object.defineProperty(st, 'lastRip', { get: () => Infinity, set() {} });
    Object.assign(st, { snap: true, stormN: grains, booting: false });
  }, grains);
  const take = async (s, camera) => {
    await page.evaluate(([s, all, camera]) => {
      window.__v7.st.cam = camera;
      Object.assign(window.__held, { T: Math.min(1, s / all), time: s, rot: 0.6 + 0.075 * s });
      document.documentElement.classList.toggle('booting', s / all < 0.9);
      dispatchEvent(new Event('resize'));
      return new Promise((done) => { let n = 2; const next = () => (n-- > 0 ? requestAnimationFrame(next) : done()); next(); });
    }, [s, SECONDS, camera]);
    const png = await page.screenshot();
    const orb = last(s) && (await page.evaluate(() => { const { x, y, r } = window.__v7.st.orb; return { x, y, r }; }));
    return squares(png, orb ? around(orb) : undefined);
  };
  const taken = new Map(), still = new Map();
  for (const s of moments) taken.set(s, await take(s, true));
  for (const s of moved) still.set(s, await take(s, false));
  await page.context().close();
  return { taken, still };
}

// One after the other: each of them draws as fast as the machine can.
const desk = await ours(DESK), mockup = await theirs(DESK, MOVED), phone = await ours(PHONE), small = await theirs(PHONE);

R.group('── 1 · at 1,440 by 900, second by second');
R.ok(desk.whole === DESK.grains, `the whole storm has ${DESK.grains.toLocaleString('en')} grains on a desk`, `it has ${desk.whole}`);
for (const s of DESK.moments) {
  const m = compare(desk.taken.get(s), mockup.taken.get(s));
  R.ok(alike(m), `${s} s: ${last(s) ? 'the orb has landed as in the mockup' : 'the picture is that of the mockup'} (${said(m)})`, `it has to be ${ALIKE.together} together and at most ${ALIKE.apart} apart`);
}

R.group('── 2 · the measure notices what is missing');
const others = DESK.moments.filter((s) => !last(s)).map((s) => {
  const near = DESK.moments.filter((o) => o !== s && !last(o)).map((o) => ({ o, ...compare(desk.taken.get(s), mockup.taken.get(o)) }));
  return { s, passes: near.filter(alike).map((m) => m.o), nearest: near.sort((a, b) => b.together - a.together)[0] };
});
for (const { s, passes, nearest } of others)
  R.ok(passes.length === 0, `CONTROL: at ${s} s the mockup of no other second passes, so none of the phases can be missing (nearest ${nearest.o} s: ${said(nearest)})`, `these pass: ${passes.join(', ')}`);
for (const s of MOVED) {
  const m = compare(desk.taken.get(s), mockup.still.get(s));
  R.ok(!alike(m), `CONTROL: at ${s} s the mockup with a camera that stands still does not pass (${said(m)})`);
}

R.group('── 3 · at 390 by 844');
R.ok(phone.whole === PHONE.grains, `the whole storm has ${PHONE.grains.toLocaleString('en')} grains on a phone`, `it has ${phone.whole}`);
for (const s of PHONE.moments) {
  const m = compare(phone.taken.get(s), small.taken.get(s));
  R.ok(alike(m), `${s} s: the picture is that of the mockup (${said(m)})`);
}
R.ok(desk.problems.length + phone.problems.length === 0, 'without an error in the console', [...desk.problems, ...phone.problems].join(' · '));

await browser.close();
process.exit(R.finish());
