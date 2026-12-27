// verify-explorer.mjs: #explorer on /operate/superstress, where the address of the old explorer of the test chain leads.
//
// The explorer was drawn by a model of this site, and it is gone. What stands at its address is the wind tunnel, which is
// the same model with a slider. The risk is the same as before: a picture of blocks with sizes and fees beside it is one
// crop away from being taken for a reading of a chain. So:
//
//   §1  every way there leads to the wind tunnel
//   §2  it says MODEL where the reader looks, and nothing in it claims a live reading
//   §3  no parameter of the test chain is made up, and no live view is promised
//   §4  its figures come from the model and from nowhere else, and they follow the slider
//       all twelve blocks are drawn at every width, and the words at the two lines stand clear of them
//   §5  reduced motion, and a second visit
//
// The controls by keyboard and by touch, and the two figures of the daily facts, are in verify-p-superstress.
//
// Run from app/, with the built site served (scripts/serve-dist.mjs).

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { BASE, launch } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';
import { R as ROUTE, REDIRECTS } from './scripts/routes.mjs';
import { folderAt } from './scripts/folders.mjs';

const R = makeReporter('verify-explorer');
const HUB = ROUTE.OPERATE_SUPERSTRESS, OLD = `${HUB}/explorer`, PLACE = `${HUB}#explorer`;

const { browser } = await launch();

/** The page at an address, once React has it and nothing in it moves any more. Nothing under /api/ answers. */
async function open(at, width = 1440, options = {}) {
  const page = await (await browser.newContext({ viewport: { width, height: width < 800 ? 844 : 900 }, ...options })).newPage();
  await page.route('**/api/**', (r) => r.fulfill({ status: 503, body: '' }));
  await page.goto(BASE + at, { waitUntil: 'load' });
  await page.waitForFunction(() => Object.keys(document.querySelector('[data-v7-page="superstress"] input') ?? {}).some((k) => k.startsWith('__react')));
  await rest(page);
  return page;
}
/** Until #explorer has kept its place for 12 frames. */
const rest = (page) => page.evaluate(() => new Promise((done) => {
  let was = NaN, same = 0;
  (function look() { const now = document.querySelector('#explorer')?.getBoundingClientRect().top ?? NaN; same = now === was ? same + 1 : 0; was = now; if (same < 12) requestAnimationFrame(look); else done(); })();
}));
/** True where the whole box is inside the window and nothing lies over its middle. */
const seen = (page, selector) => page.$eval(selector, (e) => {
  const r = e.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return r.width > 0 && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth && (e === top || e.contains(top));
});
/** The slider's five read-outs and the sentence over them, as they are after a turn to `storm`. */
const turn = async (page, storm) => { await page.locator('#storm').fill(String(storm)); return read(page); };
const read = (page) => page.$eval('#explorer', (e) => ({
  say: e.querySelector('.say').textContent,
  rows: Object.fromEntries([...e.querySelectorAll('.tst li')].map((li) => [li.querySelector('span').textContent, li.querySelector('b').textContent])),
}));
/** The picture of the blocks, once it was painted with the fonts of the site. */
const picture = async (page) => {
  await page.locator('#explorer .blocks').scrollIntoViewIfNeeded();
  await page.waitForSelector('#explorer .blocks canvas');
  return page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const cv = document.querySelector('#explorer .blocks canvas'), { data } = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height);
    let lit = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i]) lit++;
    return { lit: lit / (data.length / 4), png: cv.toDataURL() };
  });
};

/** What the drawing shows: how many numbers stand under it, over how many of them a block stands, and for each word at a line whether it is seen, stands clear of the grains, and is near its line or over the drawing. */
const drawn = async (page) => {
  await picture(page);
  return page.evaluate(() => {
    const cv = document.querySelector('#explorer .blocks canvas'), c = cv.getContext('2d'), k = cv.width / cv.clientWidth, w = cv.clientWidth, h = cv.clientHeight, at = cv.getBoundingClientRect(), card = document.querySelector('#explorer .tunnel').getBoundingClientRect();
    const lit = (x, y, wide, high) => { const { data, width } = c.getImageData(Math.round(x * k), Math.round(y * k), Math.max(1, Math.round(wide * k)), Math.max(1, Math.round(high * k))), out = []; for (let i = 3; i < data.length; i += 4) if (data[i]) out.push([((i >> 2) % width) / k, Math.floor((i >> 2) / width) / k]); return out; };
    // the numbers stand in one row, next to the word for the heap that waits, and there are more than 8 px between two of them
    const row = [...new Set(lit(0, h - 40, w, 10).map(([x]) => Math.round(x)))].sort((a, b) => a - b), numbers = row.filter((x, i) => !i || x - row[i - 1] > 8).slice(1);
    // a block is drawn when the lowest row of its grains stands over its number: a number alone is no block
    const blocks = numbers.filter((x, i) => lit(x, h - 60, (numbers[i + 1] ?? x + 60) - x - 4, 10).length).length;
    // right of the last block nothing is drawn but the two lines
    const lines = [...new Set(lit(w - 30, 0, 30, h).map(([, y]) => Math.round(y)))].filter((y, i, all) => !i || y - all[i - 1] > 3);
    return { numbers: numbers.length, blocks, lines, words: [...document.querySelectorAll('#explorer .marks span')].map((e, i) => {
      const r = e.getBoundingClientRect(), over = Math.min(r.bottom, at.bottom) - Math.max(r.top, at.top) > 0;
      const gap = (over ? at.top + lines[i] : at.top) - r.bottom;
      return { says: e.textContent, seen: e.checkVisibility() && r.left >= card.left && r.right <= card.right, clear: !over || !lit(r.left - at.left, r.top - at.top, r.width, r.height).length, near: gap >= 0 && gap < (over ? 12 : 60) };
    }) };
  });
};

try {
  R.group('§1 · every way there leads to the wind tunnel');
  const pages = [];
  for (const width of [1440, 390]) {
    for (const at of [PLACE, OLD]) {
      const page = await open(at, width);
      const there = await page.evaluate(() => ({ at: location.pathname + location.hash, h2: [...document.querySelectorAll('#explorer h2')].map((e) => e.textContent).join() }));
      R.ok(there.at === PLACE && there.h2 === 'The wind tunnel' && await seen(page, '#explorer h2'), `${width} px: ${at} leads to ${there.at}, and the reader sees “${there.h2}”`);
      if (at === PLACE) pages.push([width, page]); else await page.context().close();
    }
  }
  R.ok(REDIRECTS.some((r) => r.from === OLD && r.to === PLACE), 'the old address is on the list of redirects, which verify-redirects compares with the server’s');
  const page = pages[0][1];
  const from = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await from.goto(BASE + ROUTE.ABOUT_SOURCES, { waitUntil: 'load' });
  await from.waitForFunction(() => window.__XMR_NAV_DEBUG__);
  const entry = `#nav-dd-panel.on a[href="${PLACE}"]`;
  await from.locator('nav.nav-main button.navitem', { hasText: 'Operate' }).focus();
  await from.keyboard.press('ArrowDown');
  await from.locator(entry).click();
  await from.waitForSelector('#explorer h2');
  await rest(from);
  R.ok(await seen(from, '#explorer h2'), 'the menu on another page leads there, too, where the browser itself doesn’t follow the hash');
  await from.context().close();

  R.group('§2 · it says MODEL, and nothing in it claims a live reading');
  for (const [width, p] of pages) {
    const chips = await p.$$eval('#explorer .chip', (els) => els.map((e) => `${e.className}: ${e.textContent}`));
    R.ok(chips.join() === 'chip model: Model, nothing here was measured' && await seen(p, '#explorer .chip'), `${width} px: beside the heading the reader sees the one mark, “${chips.join()}”`);
  }
  const text = await page.$eval('#explorer', (e) => e.innerText), sentences = (s) => s.split(/(?<=[.!?])\s+|\n+/).filter((x) => x.trim());
  const lie = /\blive\b|\breal[- ]time\b|\bmainnet\b|\bfrom the (?:beta[- ]?chain|test (?:chain|network)|node)\b|\bupdated \d+\s?s\b|\bright now on\b/i;
  const control = ['These blocks are live.', 'Blocks from the test chain, newest first.', 'Updated 12 s ago.'];
  R.ok(sentences(text).length > 10 && !sentences(text).some((s) => lie.test(s)) && control.every((s) => lie.test(s)),
    `no sentence claims to be a reading of a chain (${sentences(text).length} read, and the same look finds ${control.length} planted ones)`, sentences(text).filter((s) => lie.test(s)).join(' | '));
  const label = await page.$eval('#explorer .blocks', (e) => `${e.getAttribute('role')}: ${e.ariaLabel}`);
  R.ok(label === 'img: Twelve blocks built of grains, the newest first, under a line that marks the most a block can hold and one at the median', `who can’t see the picture is told what it shows (${label.slice(0, 40)}…)`);
  const { dir } = folderAt(HUB), files = readdirSync(dir).filter((f) => /\.tsx?$/.test(f)), code = files.map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
  R.ok(files.length >= 5 && !/MoneroLive|\/api\/xmr/.test(code), `the page doesn’t read the feed of the main chain, so nothing of it can stand beside the model (${files.length} files)`);
  const hex = text.match(/\b[0-9a-f]{16,}\b/gi) ?? [];
  R.ok(!hex.length, 'nothing in it looks like the hash of a block or of a transaction', hex.join());

  R.group('§3 · no parameter of the test chain is made up, and no live view is promised');
  // nobody has published these for the test chain, and a model is the likeliest place for a made-up one to look right
  const whole = await page.$eval('[data-v7-page]', (e) => e.innerText);
  const embargo = [
    ['a genesis block', /\bgenesis (?:block|hash|tx)\b/i, 'the genesis block'],
    ['a type of network', /\bnettype\b|\btestnet\b|\bstagenet\b/i, 'nettype 3'],
    ['a port', /\bports?\b[^.!?]{0,40}\b\d{4,5}\b|\b\d{4,5}\b[^.!?]{0,40}\bports?\b/i, 'its P2P port is 18085'],
    ['the address of a peer', /\b(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?\b/, '10.0.0.1:18085'],
    ['a Monero address', /\b[48][0-9AB][1-9A-HJ-NP-Za-km-z]{93}\b/, `4A${'b'.repeat(93)}`],
    ['an onion address', /\b[a-z2-7]{16,56}\.onion\b/i, `${'a2'.repeat(28)}.onion`],
    ['a difficulty or a block time of the test chain', /\bthe (?:beta[- ]?chain|stressnet|test (?:chain|network))[’']?s? (?:difficulty|block (?:target|time))\b/i, 'the test chain’s difficulty'],
  ];
  const found = embargo.filter(([, rx]) => rx.test(whole)), blind = embargo.filter(([, rx, planted]) => !rx.test(planted));
  R.ok(whole.length > 3000 && !found.length && !blind.length, `the page names none of ${embargo.length} things that nobody has published (${whole.length} characters read, and each is found where it is planted)`,
    [...found.map(([name]) => `named: ${name}`), ...blind.map(([name]) => `not found where planted: ${name}`)].join(' | '));
  const soon = /\bpending\b|awaiting|(?:landing|coming) soon|to be wired|not wired|still to come|\bwhen (?:the |a )?live\b|\bonce (?:the )?(?:endpoint|node) (?:is |lands)\b/i;
  R.ok(!sentences(text).some((s) => soon.test(s)) && soon.test('A live view is coming soon.'), 'and it doesn’t promise a live view', sentences(text).filter((s) => soon.test(s)).join(' | '));

  R.group('§4 · its figures come from the model, and they follow the slider');
  const dial = await page.$$eval('#explorer input', (els) => els.map((e) => [e.type, e.min, e.max, document.querySelector(`label[for="${e.id}"]`)?.textContent].join()));
  R.ok(dial.join('|') === 'range,0,100,Storm', `one slider, from 0 to 100, with its name (${dial.join('|')})`);
  // the largest block and the median at rest, as the model has them
  const model = readFileSync(join(dir, '../../protocols/stressnet-model.ts'), 'utf8'), number = (name) => +model.match(new RegExp(`${name} = (\\d+);`))[1];
  const median = Math.round(1.7 * number('LTM_KB')), cap = `${((2 * median) / 1000).toFixed(2)} MB`;
  R.ok(model.includes('CAP_KB = 2 * Math.round(1.7 * LTM_KB)'), `the model still has the rule for the largest block by which this gate counts (${cap})`);
  const calm = await turn(page, 8), calmPicture = await picture(page), storm = await turn(page, 96), stormPicture = await picture(page);
  const NAMES = ['Next block', 'Cost to the miner', 'Fees', 'Left waiting', 'Time to check it'];
  R.ok(Object.keys(calm.rows).join() === NAMES.join() && Object.values({ ...calm.rows, ...storm.rows }).every((v) => v && !/NaN|undefined|Infinity/.test(v)), `five read-outs: ${NAMES.join(', ')}`);
  R.ok(calm.say.startsWith('Quiet.') && calm.rows['Left waiting'] === 'nothing' && calm.rows['Cost to the miner'] === '0.0%' && calm.rows.Fees === '1.0×', `at 8 everything fits, and it costs nothing (${Object.values(calm.rows).join(', ')})`);
  R.ok(storm.say.startsWith('More arrives than fits.') && /^[\d.]+ [kM]B$/.test(storm.rows['Left waiting']) && storm.rows['Next block'] === cap && storm.rows['Cost to the miner'] === '100%', `at 96 the block is as large as it can be, and the rest waits (${Object.values(storm.rows).join(', ')})`);
  const between = await turn(page, 50);
  R.ok(between.say.startsWith('It holds.') && between.rows['Left waiting'] === 'nothing' && parseFloat(between.rows['Cost to the miner']) > 0, `between them it holds at a cost (${Object.values(between.rows).join(', ')})`);
  R.ok(calmPicture.lit > 0.005 && stormPicture.lit > calmPicture.lit * 1.5, `the picture follows: grains and lines cover ${(calmPicture.lit * 100).toFixed(1)}% of it at 8 and ${(stormPicture.lit * 100).toFixed(1)}% at 96`);
  for (const [width, p] of pages) {
    const said = [];
    for (const [at, middle] of [[8, null], [96, median]]) {
      await turn(p, at);
      const d = await drawn(p), wants = [`the most a block can hold, ${cap}`, middle && `median, ${middle} kB`];
      if (d.numbers !== 12 || d.blocks !== 12 || d.lines.length !== 2) said.push(`at ${at}: ${d.numbers} numbers, ${d.blocks} blocks over them and ${d.lines.length} lines`);
      if (d.words.length !== 2 || d.words.some((t, i) => !t.seen || !t.clear || !t.near || (wants[i] ? t.says !== wants[i] : !/^median, \d+ kB$/.test(t.says) || t.says === `median, ${median} kB`))) said.push(`at ${at}: ${JSON.stringify(d.words)}`);
    }
    R.ok(!said.length, `${width} px: all twelve blocks are drawn, and the words at the two lines are in sight and clear of the grains, in the smallest storm and in the largest`, said.join('\n'));
  }
  R.ok(!/Math\.random/.test(code) && /import \{ rng \} from "@\/stage\/geo"/.test(code) && /from "@\/protocols\/stressnet-model"/.test(code), 'its grains are laid by a seeded generator and its numbers are the model’s, nothing is drawn by lot');

  R.group('§5 · reduced motion, and a second visit');
  const again = await open(PLACE, 1440, { reducedMotion: 'reduce' });
  const same = await turn(again, 96), samePicture = await picture(again);
  R.ok(JSON.stringify(same) === JSON.stringify(storm), 'with reduced motion the slider gives the same figures', JSON.stringify(same));
  R.ok(samePicture.png === stormPicture.png, 'and the same picture, grain for grain, as the visit before');
  R.ok(await again.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length) === 0, 'and nothing moves');
  await again.context().close();
} catch (error) {
  R.ok(false, `the gate stopped: ${error.message}`, error.stack);
} finally {
  await browser.close();
}
process.exit(R.finish());
