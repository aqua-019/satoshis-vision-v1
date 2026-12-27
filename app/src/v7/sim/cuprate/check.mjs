/** What only Twin engines has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
// ci-seconds: 77

/** What each source says, and where it leads. */
const SOURCES = ['MRL-0002: https://www.getmonero.org/resources/research-lab/pubs/MRL-0002.pdf', 'Block 202,612 in the code: https://github.com/monero-project/monero/blob/master/src/cryptonote_basic/cryptonote_format_utils.cpp'];
export default async function check({ R, open, load, mock, until, ready }) {
  const { COMES, verdicts, count } = await load('engines.ts'), { default: make } = await load('scene.ts');
  const states = [false, true].flatMap((one) => COMES.map((name, comes) => ({ name, comes, one })));
  const texts = (root) => [...root.querySelectorAll('.d-say b, .d-say p, .d-sc')].map((e) => e.textContent.trim()).join(' ');

  // the numbers that the picture is drawn from, sixty times a second and for longer than a round, and what the card says
  const [numbers, cards] = await mock.evaluate(([states, texts]) => {
    const A = App.pages.cupratesim, read = (0, eval)(`(${texts})`), press = (k, v) => A.root.querySelector(`[data-${k}="${v}"]`).click();
    window.__film = true;
    const numbers = states.map(({ comes, one }) => { Object.assign(A, { kindb: comes, one: +one, t0: 100, ok: undefined }); return Array.from({ length: 480 }, (_, i) => [...A.state(100 + i / 60).a.slice(0, 11)]); });
    window.__film = false;
    const cards = states.map(({ comes, one }) => { press('cv', +one); press('cu', comes); return read(A.root); });
    press('cv', 0); press('cu', 0);
    return [numbers, cards];
  }, [states, String(texts)]);
  const wrong = states.flatMap(({ name, comes, one }, k) => {
    const scene = make(), a = new Float32Array(64), at = numbers[k].findIndex((due, i) => { scene.state({ t: 100 + i / 60, moving: true }, a, { comes, one: +one, turn: 1 }); return due.some((x, j) => Math.abs(x - a[j]) > 1e-6); });
    return at < 0 ? [] : [`${name}, ${one ? 'one' : 'two'}: after ${(at / 60).toFixed(2)} s`];
  });
  R.ok(numbers.flat(2).length === 6 * 480 * 11 && !wrong.length, `in each of the six states the ${numbers.flat(2).length} numbers that the picture is drawn from are the mockup's, for a whole round`, wrong.join(' · '));

  // the lights as they are in the picture: the colour of each lip, right above the name of its engine
  const eyes = () => {
    const c = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
    window.__lights = () => [...document.querySelectorAll('.stage .lab')].map((e) => {
      const cv = document.querySelector('.stage canvas'), s = cv.getBoundingClientRect(), b = e.getBoundingClientRect(), q = cv.width / s.width;
      c.clearRect(0, 0, 1, 1);
      c.drawImage(cv, (b.x + b.width / 2 - s.x - 20) * q, (b.y - 48 - s.y) * q, 40 * q, 26 * q, 0, 0, 1, 1);
      const [r, g, blue] = c.getImageData(0, 0, 1, 1).data;
      return Math.max(r, g, blue) < 50 ? 'off' : g > r && g > blue ? 'yes' : r > 1.5 * g && blue > 0.9 * g ? 'no' : '';
    }).join();
  };
  const found = [];
  await Promise.all([false, true].map(async (one) => {
    const page = await open();
    await page.waitForSelector('.stage canvas.on', { timeout: 60_000 });
    await page.evaluate(eyes);
    // the good block comes last of the two that check, and first of the one: so every press is a change
    for (const s of states.filter((s) => s.one === one).sort((a, b) => (one ? a.comes - b.comes : (a.comes || 3) - (b.comes || 3)))) {
      await page.getByRole('button', { name: one && !s.comes ? 'Only one' : s.name, exact: true }).click();
      const due = verdicts(s.comes, one).map((v) => (v === null ? 'off' : v ? 'yes' : 'no'));
      // a new block comes in, with both lights out, and then they have to say it, and nothing else before
      const began = await until(page.waitForFunction(() => !/yes|no/.test(window.__lights()), null, { polling: 'raf' }));
      const seen = await page.evaluate(async (due) => {
        const seen = new Set(), from = performance.now();
        while (performance.now() - from < 12_000) { await new Promise((r) => requestAnimationFrame(r)); seen.add(window.__lights()); if (seen.has(due)) break; }
        return [...seen];
      }, due.join());
      const lights = began && seen.at(-1) === due.join() && seen.every((l) => l.split(',').every((x, i) => !x || x === due[i]));
      const card = await page.evaluate((f) => (0, eval)(`(${f})`)(document), String(texts)), name = await page.locator('.stage .lab').nth(1).innerText();
      const n = due.filter((d) => d !== 'off'), says = n.length === 1 ? '1 program · 0 to compare it with' : `2 programs · ${count(verdicts(s.comes, one))}`;
      const words = card === cards[states.indexOf(s)] && card.endsWith(says) && [...says.matchAll(/(\d) (yes|no)/g)].every(([, k, w]) => +k === n.filter((d) => d === w).length);
      if (!lights || !words || /switched off/.test(name) !== one) found.push(`${s.name}, ${one ? 'one' : 'two'}: due ${due}, lights ${seen.join(' → ')}, card “${card}”, name “${name.replace('\n', ' ')}”`);
    }
    await page.context().close();
  }));
  R.ok(!found.length, 'in each of the six states the two lights in the picture, the card and the count say the same, and the card has the words of the mockup', found.join('\n     '));

  const calm = await open({ reducedMotion: 'reduce' }), stands = /The picture stands still and shows a good block and two programs\./, says = () => calm.locator('.dcard').innerText();
  await ready(calm);
  const first = await says();
  await calm.getByRole('button', { name: 'Only one', exact: true }).click();
  const then = await says();
  await calm.getByRole('button', { name: 'Two check', exact: true }).click();
  R.ok(!stands.test(first) && stands.test(then) && !stands.test(await says()), 'where the picture stands still, the card says what it shows as soon as that is something else', then);
  await calm.context().close();

  // a newer answer of the site's own server takes the place of the copy that is built in
  const cuprate = { id: 'cuprate', state: 'Out of its beta', now: 'It is out, and people run it.', figures: [{ id: 'release', name: 'Newest release', value: '1.0.0', note: 'the first one' }] };
  const page = await open({ still: true, feeds: (url) => (url.search === '?src=upgrade&part=protocols' ? { status: 'live', facts: { schema: 1, checkedAt: '2100-01-01T00:00:00Z', protocols: [cuprate] } } : null) });
  await ready(page);
  // the day it happened, what the program counted wrongly, the block, and which of the two is written in what: the mockup says it word for word
  const told = (root) => { const t = (e) => e.textContent.replace(/\s+/g, ' ').trim(); return [t(root.querySelector('.wrap p')), root.querySelector('.wrap :is(canvas, .cv)').getAttribute('aria-label'), ...[...root.querySelectorAll('.stage .lab')].map((e) => t(e).replace(/(?=C\+\+|Rust)/, ': '))]; };
  const [theirs, ours, linked] = await Promise.all([mock.evaluate((f) => (0, eval)(`(${f})`)(App.pages.cupratesim.root), String(told)), page.evaluate((f) => (0, eval)(`(${f})`)(document), String(told)), page.locator('.wrap .src a').evaluateAll((l) => l.map((a) => `${a.textContent.replace(/\s*↗$/, '')}: ${a.href}`))]);
  const { split, block } = await load('facts.ts'), day = new Date(`${/^On (\d+ \w+ \d{4}) /.exec(theirs[0])?.[1]} UTC`).toISOString().slice(0, 10);
  R.ok(theirs.join('\n') === ours.join('\n') && ours[2] === 'monerod: C++' && ours[3] === 'Cuprate: Rust' && split.day === day && block.day === day && linked.join() === SOURCES.join(), 'the day it happened, the 514 entries, the two that were left out, block 202,612, and what each of the two is written in are the mockup\'s, and each source leads to what it names', `${ours.join(' · ')} · ${split.day}, ${block.day} · ${linked}, and there ${theirs.join(' · ')}`);

  // the split as it is drawn: in each of 22 strips how high the blue stands and how high the red, and where the word stands
  const drawn = (cv) => {
    const q = cv.width / cv.clientWidth, px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, of = Array.from({ length: 22 }, () => [[0, 0], [0, 0]]), word = [0, 0, 0];
    for (let y = 0, i = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++, i += 4) {
      if (px[i + 3] < 60) continue;
      const cold = px[i + 2] - px[i], strip = of[Math.floor((x * 22) / cv.width)];
      if (Math.abs(cold) > 60) { strip[+(cold < 0)][0] += y / q; strip[+(cold < 0)][1]++; } else { word[0] += x / q; word[1] += y / q; word[2]++; }
    }
    return [...of.map((two) => two.map(([y, n]) => (n > 20 ? Math.round(y / n) : null))), word.slice(0, 2).map((x) => Math.round(x / word[2]))];
  };
  await page.locator('.wrap .cv').first().scrollIntoViewIfNeeded();
  await until(page.waitForFunction(() => document.querySelector('.wrap .cv canvas')?.width));
  const [chain, due] = await Promise.all([page.evaluate((f) => (0, eval)(`(${f})`)(document.querySelector('.wrap .cv canvas')), String(drawn)), mock.evaluate((f) => { App.go('cupratesim'); return (0, eval)(`(${f})`)(App.pages.cupratesim.root.querySelector('.wrap canvas')); }, String(drawn))]);
  R.ok(chain.length === 23 && chain.every((is, i) => is.every((at, k) => (at === null || due[i][k] === null ? at === due[i][k] : Math.abs(at - due[i][k]) <= (i < 22 ? 2 : 4)))), 'the drawing of that day is the mockup\'s: one chain that splits into a blue one above and a red one below, and the block is named where it does', `${JSON.stringify(chain)}, and there ${JSON.stringify(due)}`);

  const part = page.locator('.wrap section').nth(1), live = await until(page.waitForFunction((s) => [...document.querySelectorAll('.wrap .chip.on')].some((e) => e.textContent === s), cuprate.state));
  const reads = (await part.innerText()).replace(/\s+/g, ' ');
  R.ok(live && /It is out, and people run it\. OUT OF ITS BETA 1\.0\.0 Newest release: the first one\. — First sync of the chain\.$/i.test(reads), 'where Cuprate stands comes from the site\'s own server, and a figure that is not there is an em-dash', reads);
  await page.context().close();
}
