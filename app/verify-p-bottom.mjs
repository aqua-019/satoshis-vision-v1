/**
 * verify-p-bottom.mjs: Bottom line, one payment followed back, /monero/bottomline.
 *
 *   §1  the words are those that were approved, each fixed fact has a day and a link, and no number stands alone
 *   §2  each step back has sixteen times as many lights as the one before, counted while the page builds its scene
 *   §3  the steps by keys and by touch: the list, the picture and what is read out go along
 *   §4  the ring of today and what comes after it are those of the daily check, in words and in grains
 *   §5  with less motion nothing runs, without a script every word is there, and on a phone nothing is too small or too wide
 *
 * What it does not see: whether the picture is well drawn, and whether a source still says what it said.
 *
 * Run against serve-dist, after `npm run build`. It never opens `/`, so it needs no word to the cold boot.
 */
// ci-seconds: 52
import { readFileSync } from 'node:fs';
import { BASE, launchChromium } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';
import { R as ROUTE } from './scripts/routes.mjs';
import { FACTS } from './src/v7/bottom/facts.ts';

const PAGE = '[data-v7-page="bottom"]';
/** Rings of sixteen, four steps back: 16 times 16, times 16, times 16. */
const LIGHTS = [1, 16, 256, 4_096, 65_536], nf = (n) => n.toLocaleString('en-US'), back = (s) => `${s} step${s > 1 ? 's' : ''} back`;
/** The parts run side by side, and each one's findings are told in one piece. */
const part = (title, check) => async () => {
  const found = [], ok = (...of) => { found.push(of); };
  await check(ok, (got, want, label) => ok(JSON.stringify(got) === JSON.stringify(want), label, `got ${JSON.stringify(got)}\n     not ${JSON.stringify(want)}`))
    .catch((e) => ok(false, 'the part ran to its end', e.message));
  return [title, found];
};

/** The daily facts: the copy that is built into the site, and what the site's own server says if it has checked them again a day later. */
const COPY = JSON.parse(readFileSync(new URL('./src/updates/snapshot/updates.json', import.meta.url), 'utf8')), FCMP = COPY.protocols.find((p) => p.id === 'fcmp');
const LATER = new Date(Date.parse(COPY.checkedAt) + 864e5).toISOString();
const answer = (url, facts, part = new URL(url).searchParams.get('part')) => (facts?.[part] ? { json: { status: 'live', facts: { schema: 1, checkedAt: LATER, [part]: facts[part] } } } : { status: 503, json: { error: 'no' } });
/** The figures of FCMP++ with other values. */
const other = (by) => [{ ...FCMP, figures: FCMP.figures.map((f) => ({ ...f, ...by[f.id] })) }];

/** What moves has a browser to itself. The processor draws it here, and every other page of that browser would wait for it. */
const [{ browser }, { browser: moving }] = await Promise.all([launchChromium(), launchChromium({ gl: true })]);

/**
 * The page as somebody has it open. What is set on a flat canvas is noted. The scene comes in a shell that
 * hands everything on, and notes each light that the page's own engine is given and which steps are lit.
 */
async function open({ width = 1440, height = width < 700 ? 844 : 900, js = true, facts, ...more } = {}) {
  const ctx = await (more.reducedMotion ? moving : browser).newContext({ viewport: { width, height }, reducedMotion: 'reduce', javaScriptEnabled: js, ...more });
  await ctx.route('**/api/**', (r) => r.fulfill(answer(r.request().url(), facts)).catch(() => {}));
  await ctx.route(/\/bottom-scene-[^/?]+\.js$/, (r) => r.fulfill({ contentType: 'text/javascript', body: `
    import make from ${JSON.stringify(new URL(r.request().url()).pathname + '?own')};
    export default () => {
      const s = make(), { build, state } = s;
      return Object.assign(s, {
        *build(G, data) {
          const { pt } = G, lights = {};
          G.pt = (x, y, z, c, size, kind, seed, aux, ...q) => {
            if (kind === 0 && size > 1 && Math.max(...c) > 0.1) (lights[aux] ??= new Set()).add([x, y, z].join());
            return pt(x, y, z, c, size, kind, seed, aux, ...q);
          };
          yield* build.call(s, G, data);
          window.__lights = Object.values(lights).map((l) => l.size);
        },
        state(v, a, ...of) { const look = state.call(s, v, a, ...of); window.__lit = [...a.slice(1, 5)]; return look; },
      });
    };` }));
  if (js) await ctx.addInitScript(() => {
    const P = CanvasRenderingContext2D.prototype, all = (window.__grains = new WeakMap());
    const note = (name, grain) => { const was = P[name]; P[name] = function (...a) { grain(this, a); return was.apply(this, a); }; };
    note('clearRect', (c) => all.set(c.canvas, []));
    note('arc', (c, [x, y, r]) => all.get(c.canvas)?.push({ x, y, r }));
  });
  const page = await ctx.newPage();
  await page.goto(`${BASE}${ROUTE.MONERO}/bottomline`, { waitUntil: 'load' });
  await page.waitForSelector(`${PAGE} h1#page-title`);
  // the static page stands before React has taken it over, and a button pressed until then does nothing
  if (js) await page.waitForFunction((s) => Object.keys(document.querySelector(s)).some((k) => k.startsWith('__reactFiber$')), PAGE);
  return page;
}
const words = async (page) => (await page.locator(PAGE).innerText()).split(/\s+/).filter(Boolean);
/** The list, the button that is pressed, and what is read out. */
const at = (page) => page.evaluate((s) => {
  const p = document.querySelector(s), says = p.querySelector('[aria-live]');
  return { list: [...p.querySelectorAll('.steps li')].map((li) => `${li.textContent}${li.className === 'off' ? ', off' : ''}`), pressed: [...p.querySelectorAll('.seg button')].map((b, i) => b.getAttribute('aria-pressed') === 'true' && i + 1).filter(Boolean), says: `${says.getAttribute('aria-live')}: ${says.textContent}` };
}, PAGE);
const shown = (n) => ({ list: LIGHTS.map((l, s) => `${nf(l)} ${s ? back(s) : 'the payment'}${s > n ? ', off' : ''}`), pressed: [n], says: `polite: Every grain is a payment that could be the one before: ${nf(LIGHTS[n])}, ${back(n)}` });

/* What the page says, typed by hand from the approved mockup and from the handoff of this page (XMRIRISH-20261226-66). */
const SAYS = [
  'Can it be traced?',
  'Not by reading the chain. Follow one payment back, and at each step the trail splits into sixteen that look the same.',
  'One of sixteen Each payment is signed by a ring. The chain shows that one of them paid. It can’t show which. Sixteen since 13 Aug 2022, table of upgrades ↗',
  'An address used once No two payments go to the same one, not even when the same person receives them.',
  'Only the two of you know The network checks that nothing was made out of nothing, and never sees the number.',
  'Where the answer is yes An honest page has to say this too. These are the ways that work.',
  'Somebody tells The exchange where you bought knows your name, the day and the sum. So does the shop you gave your address to.',
  'Somebody listens A node that you don’t own sees when your wallet speaks, and from where, unless you use Tor or run your own. Moneropedia ↗, read 26 Dec 2026',
  'A pattern gives you away A ring leaves odds, not certainty. Whoever pays you again and again can sometimes narrow them down. FCMP++ ends that by making the ring as large as the chain. Its start: ',
  'Monero’s blog ↗, 27 Apr 2024',
  'Left, the ring of one payment as it is now. Right, the crowd that FCMP++ gives it. Each grain on the right stands for 10,000 outputs.',
  'The chain keeps the secret. People don’t always. Learn how to be one of those who do.',
];

const said = part('§1 · the words', async (ok, same) => {
  const page = await open(), text = (await words(page)).join(' '), all = Object.entries(FACTS);
  same(SAYS.filter((s) => !text.includes(s)), [], `all ${SAYS.length} of its sentences stand there word for word`);
  const bad = all.filter(([, f]) => !/^20\d\d-\d\d-\d\d$/.test(f.day) || Number.isNaN(Date.parse(f.day)) || !/^https:\/\/\S+\/\S+$/.test(f.href) || !f.name);
  ok(all.length === 3 && !bad.length, `each of the ${all.length} fixed facts has a day, a name and a link`, bad.map(([id]) => id).join() || 'there were 3');
  const links = await page.$$eval(`${PAGE} a[target], ${PAGE} a[data-fact]`, (as) => as.map((a) => [a.dataset.fact, a.getAttribute('href'), a.target, a.rel, a.checkVisibility()]));
  same(links.sort(), all.map(([id, f]) => [id, f.href, '_blank', 'noopener noreferrer', true]).sort(), 'the page shows the link of each of them once, and it leads into a new tab that is told nothing');
  // the figures of the daily check have a part of their own, §4
  const numbers = (s) => s.match(/\d[\d,.]*\d|\d/g), known = numbers([...SAYS, ...LIGHTS.map(nf), 'more than 150 million', '2 3 4'].join(' '));
  same(numbers(text).filter((n) => !known.includes(n)), [], 'no other number stands on the page');
  same(await page.$$eval(`${PAGE} a.btn`, (as) => as.map((a) => `${a.innerText} ${a.getAttribute('href')}`)), [`How they work → ${ROUTE.MONERO}/tech`, `Start with the overview → ${ROUTE.MONERO}`], 'and its two ways on lead to Tech and to the overview');
  await page.context().close();
});

const steps = part('§2 and §3 · the steps', async (ok, same) => {
  const [keys, touch] = await Promise.all([open({ reducedMotion: 'no-preference' }), open({ width: 390, hasTouch: true, isMobile: true })]);

  // touch alone, on a phone, with less motion: only the still stands, and the words say it
  same(await at(touch), shown(4), 'the page begins four steps back');
  const got = [];
  for (const n of [1, 2, 3, 4]) { await touch.locator(`${PAGE} .seg button`).nth(n - 1).tap(); got.push(await at(touch)); }
  same(got, [1, 2, 3, 4].map(shown), 'by touch: a tap on each button, and the list and what is read out say how many it is');

  // keys alone, in the moving picture
  await keys.waitForFunction(() => window.__lights && window.__lit, null, { timeout: 60_000 });
  same(await keys.evaluate(() => window.__lights), LIGHTS.slice(1), `the scene has a light for each: ${LIGHTS.slice(1).map(nf).join(', ')}, all at places of their own`);
  same(await keys.evaluate(() => window.__lit), [1, 1, 1, 1], 'and it begins as its still has it, with all four steps lit');
  const right = () => keys.evaluate((s) => {
    const cv = document.querySelector(`${s} .stage canvas`), of = cv.getBoundingClientRect(), k = cv.width / of.width, c = Object.assign(document.createElement('canvas'), { width: 190, height: 380 }).getContext('2d');
    c.drawImage(cv, (1240 - of.left) * k, (260 - of.top) * k, 190 * k, 380 * k, 0, 0, 190, 380);
    const px = c.getImageData(0, 0, 190, 380).data; let sum = 0; for (let i = 0; i < px.length; i += 4) sum += Math.max(px[i], px[i + 1], px[i + 2]); return sum / (190 * 380);
  }, PAGE);
  await keys.waitForSelector(`${PAGE} .stage canvas.on`, { timeout: 60_000 });
  const far = await right(), lit = [];
  for (let i = 0; i < 90 && !await keys.evaluate((s) => document.activeElement === document.querySelector(`${s} .seg button`), PAGE); i++) await keys.keyboard.press('Tab');
  let near = 0;
  for (const n of [1, 2, 3, 4]) {
    await keys.keyboard.press(n % 2 ? 'Enter' : 'Space');
    const done = await keys.waitForFunction((n) => window.__lit.every((x, i) => Math.abs(x - (i < n ? 1 : 0)) < 0.05), n, { timeout: 45_000 }).then(() => true, () => false);
    lit.push([done, JSON.stringify(await at(keys)) === JSON.stringify(shown(n))]);
    if (n === 1) near = await right();
    await keys.keyboard.press('Tab');
  }
  same(lit, Array(4).fill([true, true]), 'by keys: Enter or Space on each button, and the scene lights so many steps and no more');
  ok(far > 60 && near < far / 3, 'where 65,536 lights shone it is dark, one step back', `it was ${Math.round(far)}, and then ${Math.round(near)}`);
  await keys.context().close(); await touch.context().close();
});

const today = part('§4 · the ring of today', async (ok, same) => {
  const { fork } = COPY, figure = (id) => FCMP.figures.find((f) => f.id === id), page = await open();
  const grains = async (which, page) => {
    const box = page.locator(`${PAGE} .${which} canvas`);
    await page.locator(`${PAGE} .crowd`).scrollIntoViewIfNeeded();
    await box.waitFor({ state: 'attached' });
    return box.evaluate((cv) => window.__grains.get(cv).length);
  };
  same([figure('ring').value, figure('set').note], ['16 outputs', 'more than 150 million'], 'the daily check says a ring of 16, and more than 150 million outputs');
  same([await grains('few', page), await grains('many', page)], [16, 150_000_000 / 10_000], 'and so many are drawn: 16 lights, and 15,000 grains of 10,000 outputs');
  same(await page.locator(`${PAGE} .crowd`).innerText().then((t) => t.split(/\n+/).filter(Boolean)), ['16', 'today', 'more than 150 million outputs'], 'with the numbers beside them');
  same(await page.locator(`${PAGE} .crowd [role="img"]`).evaluateAll((es) => es.map((e) => e.getAttribute('aria-label'))), ['16 lights in a ring', 'A crowd of 15,000 grains'], 'and who does not see them is told');
  const start = fork.set ? fork.label : fork.label[0].toLowerCase() + fork.label.slice(1), text = (await words(page)).join(' ');
  ok(text.includes(`Its start: ${start}. `) && text.includes('Sixteen today, all of them next'), `FCMP++ starts when the daily check says: ${start}`, text.match(/Its start: [^.]*\./)?.[0]);
  ok(await page.locator(`${PAGE} .crowd + .src a[href="${ROUTE.FUTURE}"]`).count() === 1, 'and the page leads to where that is checked');
  await page.context().close();

  // the site's server says something else a day later: rings of 11, 160 million outputs, and a day
  const day = '7 May 2027', next = await open({ reducedMotion: 'no-preference', facts: { fork: { ...fork, set: true, label: day }, protocols: other({ ring: { value: '11 outputs' }, set: { note: 'more than 160 million' } }) } });
  await next.waitForFunction(([s, day]) => document.querySelector(s).innerText.includes(day) && document.querySelector(`${s} .few b`).innerText === '11', [PAGE, day], { timeout: 15_000 }).catch(() => {});
  const now = (await words(next)).join(' ');
  same(['the trail splits into 11 that look the same.', '1 the payment 11 1 step back 121 2 steps back 1,331 3 steps back 14,641 4 steps back', 'One of 11 Each payment', `Its start: ${day}. `, '11 today, all of them next', '11 today more than 160 million outputs'].filter((s) => !now.includes(s)), [], 'when the daily check says a ring of 11, more than 160 million outputs and a day, each sentence and each step back says so');
  same(now.match(/sixteen|\b16\b|\b256\b|4,096|65,536|150 million|no date set/gi), null, 'and nothing on the page keeps what was there before');
  await next.waitForFunction(() => window.__lights?.[0] === 11, null, { timeout: 30_000 }).catch(() => {});
  same([await next.evaluate(() => window.__lights), await grains('few', next), await grains('many', next)], [[11, 121, 1_331, 14_641], 11, 16_000], 'the scene is built again with as many lights, and the two drawings are drawn again');
  same((await at(next)).says, 'polite: Every grain is a payment that could be the one before: 14,641, 4 steps back', 'and what is read out goes along');
  await next.context().close();

  // or it no longer has these figures, or has them in other words: then nothing is said in numbers and nothing is drawn that has none
  const gone = async (label, facts, wait, says, has, hasNot, drawn, caption) => {
    const page = await open({ facts });
    await page.waitForFunction(wait, PAGE, { timeout: 15_000 }).catch(() => {});
    const left = (await words(page)).join(' ');
    same([has.filter((s) => !left.includes(s)), left.match(hasNot), (await at(page)).says], [[], null, `polite: Every grain is a payment that could be the one before: ${says}4 steps back`], label);
    same(await page.locator(`${PAGE} .crowd figure`).evaluateAll((all) => all.map((f) => [f.querySelector('[role="img"]').getAttribute('aria-label'), f.innerText.trim()])), drawn, caption);
    await page.context().close();
  };
  const MANY = ['the trail splits into many that look the same.', '1 the payment — 1 step back — 2 steps back — 3 steps back — 4 steps back', 'One of many Each payment', 'A ring today, all of them next'];
  await gone('when it has no such figure, a dash stands in the list, and every sentence holds without one', { fork: { ...fork, set: false, label: '' }, protocols: [] }, (s) => document.querySelector(`${s} .steps`).innerText.includes('—'), '',
    [...MANY, 'Its start: —. ', 'all of them next From the daily check'], /sixteen|\b16\b|\b256\b|4,096|65,536|million|no date set|each grain|\bleft,|\bright,/i, [], 'and there is no drawing without a figure');
  await gone('when it calls the ring the whole chain, the page has no number for it either', { protocols: other({ ring: { value: 'every output on the chain' }, set: { note: 'more than 160 million outputs' } }) }, (s) => document.querySelector(s).innerText.includes('160 million'), '',
    [...MANY, 'Each grain stands for 10,000 outputs. '], /sixteen|\b16\b|\b256\b|4,096|65,536|150 million|outputs outputs|\bleft,|\bright/i, [['A crowd of 16,000 grains', 'more than 160 million outputs']], 'and the crowd is drawn alone');
  await gone('when it does not say how many outputs there are, the ring stands alone', { protocols: other({ ring: { value: '16 outputs, one of them real' }, set: { note: 'the whole chain' } }) }, (s) => !document.querySelector(s).innerText.includes('million'), '65,536, ',
    ['the trail splits into sixteen that look the same.', '65,536 4 steps back', 'Sixteen today, all of them next 16 today From the daily check'], /million|each grain|\bleft,|\bright,/i, [['16 lights in a ring', '16\ntoday']], 'and it is drawn');
});

const still = part('§5 · less motion, no script, and a phone', async (ok, same) => {
  const all = await Promise.all([1440, 390].map(async (width) => {
    const [plain, page] = await Promise.all([open({ width, js: false }), open({ width })]);
    const [a, b] = await Promise.all([plain, page].map(words));
    const calm = await page.evaluate((s) => ({ runs: document.getAnimations().filter((a) => a.playState === 'running').length, moving: document.querySelectorAll(`${s} .stage canvas`).length, fetched: performance.getEntriesByType('resource').filter((r) => /\/(engine|bottom-scene)-/.test(r.name)).length }), PAGE);
    const [wide, small] = await page.$$eval(`${PAGE} *`, (es, w) => [
      es.filter((e) => !e.closest('.stage') && e.getBoundingClientRect().right > w + 0.5).map((e) => e.className || e.tagName),
      es.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).map((e) => e.className || e.tagName),
    ], width);
    // the words under the picture say left and right
    const sides = await page.$$eval(`${PAGE} .crowd figure`, ([a, b]) => a.getBoundingClientRect().right <= b.getBoundingClientRect().left);
    const h1 = await plain.locator('h1').count();
    await plain.context().close(); await page.context().close();
    return { width, a, b, calm, wide, small, sides, h1 };
  }));
  for (const { width, a, b, calm, wide, small, sides, h1 } of all) {
    const i = b.findIndex((w, k) => w !== a[k]);
    ok(a.length > 200 && a.length === b.length && i < 0, `at ${width} px the page without a script says the same ${b.length} words`, `${a.length} words, the first other one: ${a.slice(i, i + 6).join(' ')} / ${b.slice(i, i + 6).join(' ')}`);
    same(calm, { runs: 0, moving: 0, fetched: 0 }, `at ${width} px with less motion nothing runs, and neither engine nor scene is fetched`);
    same(wide, [], `at ${width} px nothing reaches past the screen`);
    same(small, [], `at ${width} px no text is smaller than 12 px`);
    ok(sides, `at ${width} px the ring stands left of the crowd, as the words say`);
    ok(h1 === 1, 'and there is one title');
  }
});

const R = makeReporter('verify-p-bottom');
for (const [title, found] of await Promise.all([said, steps, today, still].map((run) => run()))) { R.group(title); for (const of of found) R.ok(...of); }
await Promise.all([browser.close(), moving.close()]);
process.exit(R.finish());
