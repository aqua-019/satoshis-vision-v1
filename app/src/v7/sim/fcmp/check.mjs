/** What only Murmuration has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
import { readFileSync } from 'node:fs';

const near = (a, b) => (typeof a === 'number' ? Math.abs(a - b) <= 1e-5 * Math.max(1, Math.abs(a)) : a && typeof a === 'object' ? !!b && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => near(a[k], b[k])) : a === b);
const plain = (s) => s.replace(/\s+/g, '');

/** The points of a scene, a thousand in one sum for each of their numbers. The order counts as well. */
const POINTS = (build) => {
  const sums = [];
  let n = 0;
  build({ pt(...a) { const s = (sums[Math.floor(n / 1000)] ??= new Array(13).fill(0)); a.flat().forEach((x, i) => { s[i] += x * (1 + (n % 7)); }); return n++; } });
  return { n, sums };
};

/**
 * A scene beside the mockup's: its shader, its points, and in each state the 64 numbers, the look and the places. What differs is
 * given back in words. `states` has [second, what the mockup keeps in itself, what the page gives to ours]; `blind` are those of the
 * 64 that differ on purpose while nothing is shown, and `glsl` says of the mockup's shader what is another on purpose.
 */
export async function besideMockup({ scene, data, mock, name, states, own = {}, blind = () => [], glsl = (s) => s }) {
  const theirs = await mock.evaluate(([name, points, states, own]) => {
    const it = Object.assign(Object.create(App.pages[name]), own, { tell() {}, say() {} });
    const all = (0, eval)(`(${points})`)((g) => it.build(g));
    return { still: it.still, cap: it.cap, cam: { ...it.cam }, glsl: it.glsl, ...all, states: states.map(([t, more]) => { const { a, ...look } = Object.assign(it, own, more).state(t); return { a: Array.from(a), look, at: it.P?.map((p) => [...p]) }; }) };
  }, [name, String(POINTS), states, own]);
  const wrong = [], is = (what, a, b) => { if (!near(a, b)) wrong.push(`${what}: ${JSON.stringify(b)?.slice(0, 120)}, and there ${JSON.stringify(a)?.slice(0, 120)}`); };
  const ours = POINTS((g) => { for (const _ of scene.build(g, data) ?? []); });
  is('points', theirs.n, ours.n);
  is('thousands of points that differ', 0, theirs.sums.filter((s, i) => !near(s, ours.sums[i])).length);
  is('the second of the still', theirs.still, scene.still);
  is('the camera', theirs.cam, { ...scene.cam });
  if (scene.cap < ours.n) wrong.push(`room for ${scene.cap} points, and there are ${ours.n}`);
  if (plain(scene.glsl) !== plain(glsl(theirs.glsl))) wrong.push('the shader');
  states.forEach(([t, , set], i) => {
    const a = new Float32Array(64), look = scene.state({ t, w: 1440, h: 900, scroll: 0, moving: false, project: () => null }, a, set, data), skip = blind(set), { cam: { ...cam }, ...rest } = look, there = theirs.states[i];
    is(`the 64 numbers at ${t} s with ${JSON.stringify(set)}`, there.a.map((x, k) => (skip.includes(k) ? 0 : x)), Array.from(a, (x, k) => (skip.includes(k) ? 0 : x)));
    is(`the look at ${t} s`, there.look, { ...rest, cam });
    if (there.at) is(`the places at ${t} s`, there.at, there.at.map((_, k) => scene.places[`b${k}`](t)));
  });
  return { n: ours.n, wrong };
}

/** The daily facts as they are built into the site, and what they say of FCMP++. */
const { checkedAt, protocols } = JSON.parse(readFileSync(new URL('../../../updates/snapshot/updates.json', import.meta.url), 'utf8')), FCMP = protocols.find((p) => p.id === 'fcmp');
const figure = (id) => FCMP.figures.find((f) => f.id === id);
/** The site's server with another state of them: what it says of each part, and when that was checked. */
const server = (parts) => (url) => { const part = url.searchParams.get('part'); return part in parts ? { status: 'live', facts: { schema: 1, checkedAt: parts[part].at, [part]: parts[part].of } } : undefined; };
const withFigures = (more, figures) => protocols.map((p) => (p === FCMP ? { ...p, ...more, figures: p.figures.flatMap((f) => (f.id in figures ? (figures[f.id] ? [{ ...f, ...figures[f.id] }] : []) : [f])) } : p));

export default async function check({ R, open, load, mock, until, ready }) {
  const F = await load('flock.ts'), { default: make } = await load('scene.ts');

  // which bird is the real one, with the mockup's seeds
  const theirs = await mock.evaluate(() => { const it = Object.assign(Object.create(App.pages.fcmpsim), { tell() {}, seed: 8 }); return Array.from({ length: 40 }, (_, i) => { it.cast(!i); return it.real; }); });
  const cast = theirs.map((_, i) => (i ? F.cast(8 + i) : F.real(0)));
  R.ok(F.RING === 16 && theirs[0] === 4 && cast.join() === theirs.join(), `${theirs.length} payments have the mockup's bird: ${theirs.slice(0, 12).join(', ')} …`, cast.join());

  // who has seen one of them must not know the next. With seeds that count on, the next is the neighbour nine times in ten
  const steps = new Array(16).fill(0);
  for (let i = 0; i < 1000; i++) steps[(F.real(i + 1) - F.real(i) + 16) % 16]++;
  R.ok(Math.max(...steps) <= 100, `one real bird does not give the next away: in a thousand payments no step from one to the next comes more than ${Math.max(...steps)} times, and 62.5 is even`, steps.join());

  const none = { all: 0, rev: 0, real: 4, gs: -9, hv: -9 }, off = { all: 0, lit: 0, real: -9, guess: -9, hv: -9 };
  const { n, wrong } = await besideMockup({
    scene: make(), mock, name: 'fcmpsim', own: none, blind: (set) => (set.real < 0 ? [1] : []),
    states: [0, 8, 33.3, 600].flatMap((t) => [[t, none, off], [t, { ...none, rev: 1, gs: 11, hv: 2 }, { ...off, lit: 1, real: 4, guess: 11, hv: 2 }], [t, { ...none, all: 1 }, { ...off, all: 1 }], [t, { ...none, all: 1, rev: 1, real: 9 }, { ...off, all: 1, lit: 1, real: 9 }]]),
  });
  R.ok(!wrong.length && n > 260_000, `the scene is the mockup's in every state: its ${n} points, its shader, its 64 numbers, its look and where the 16 fly`, wrong.slice(0, 4).join('\n     '));

  // the light of a bird goes out on that bird, before the scene forgets which it was
  const scene = make(), a = new Float32Array(64), run = (from, set) => Array.from({ length: 120 }, (_, i) => { scene.state({ t: from + i / 60, moving: true }, a, { ...off, ...set }); return [a[1], a[2]]; });
  const before = run(700, {}), shown = run(702, { real: 6, lit: 1 }), after = run(704, {});
  R.ok(before.every(([k, l]) => k === -9 && l === 0) && shown.at(-1)[0] === 6 && shown.at(-1)[1] > 0.99 && after[0][0] === 6 && after.every(([k, l]) => (l >= 0.01 ? k === 6 : k === -9)) && after.at(-1)[0] === -9,
    'the scene is not told which bird is real before it is shown, and forgets it when its light is out', JSON.stringify([before.at(-1), shown.at(-1), after[0], after.at(-1)]));

  // how many coins a note speaks of
  const notes = {
    'more than 150 million': '150000000 more than|150 million', 'about 151,500,000 outputs': '151500000 about|151,500,000', 'over 1.2 billion on 3 May 2027': '1200000000 over|1.2 billion', '163 million': '163000000 |163 million',
    'between 150 and 160 million': '', '150 to 160 million': '', '150–160 million': '', '150 million, up from 149 million': '', 'about 1,5 million': '', 'every one since 2014': '', '': '',
  };
  const read = Object.entries(notes).map(([note, due]) => { const c = F.count(note), is = c ? `${c.n} ${c.how}|${c.says}` : ''; return is === due ? '' : `“${note}” gives “${is}”`; }).filter(Boolean);
  R.ok(!read.length && 150e6 / F.GRAINS === 3750, `the number of coins is read from the note, and a note without one, with two or with a range gives none (${Object.keys(notes).length} notes). At 150 million a grain stands for 3,750`, read.join(' · '));

  await Promise.all([
    // a thousand payments, each with a tap on any bird
    async () => {
      const page = await open({ reducedMotion: 'reduce' });
      await ready(page);
      const { told, looks, score } = await page.evaluate(async () => {
        const spots = [...document.querySelectorAll('.spots button')], play = document.querySelector('.play'), below = document.querySelector('.wrap'), card = document.querySelector('.dcard'), looks = new Set(), told = [];
        let s = 73;
        const any = () => Math.floor(((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296) * 16), press = async (k) => { spots[k].click(); await null; await null; };
        for (let i = 0; i < 1000; i++) {
          const k = any();
          looks.add(play.outerHTML.replace(/Payment \d+/, '').replace(card.querySelector('.d-sc').outerHTML, '') + below.outerHTML);
          await press(k);
          told.push([k, +/It was bird (\d+)\./.exec(card.textContent)?.[1] - 1, card.querySelector('b').textContent, spots.flatMap((e, j) => (e.hasAttribute('data-on') ? [j] : [])).join()]);
          await press(any());
        }
        return { told, looks: looks.size, score: card.querySelector('.d-sc').textContent };
      });
      const right = told.filter(([k, real]) => k === real).length, other = told.findIndex(([k, real, says, ring], i) => real !== F.real(i) || ring !== String(real) || says !== (k === real ? 'Right. That was luck.' : 'No. It was the orange one.')), each = Array.from({ length: 16 }, (_, k) => told.filter(([, real]) => real === k).length);
      R.ok(told.length === 1000 && other < 0 && right >= 42 && right <= 83 && score === `${right} right of 1,000`, `a thousand taps on random birds are right ${right} times, and one in 16 is 62.5. The card says each time what is so, and counts them`, `${score} · the first that is wrong: ${other} ${told[other]}`);
      R.ok(looks === 1 && Math.min(...each) >= 35, `before a bird is shown the page is the same in all thousand, on the stage and below it, whichever it is (each of the 16 is real between ${Math.min(...each)} and ${Math.max(...each)} times)`, `${looks} looks`);
      await page.context().close();
    },

    // what the picture is told while it moves
    async () => {
      const page = await open({ pace: 60, before: (p) => p.addInitScript(() => {
        const f = WebGL2RenderingContext.prototype.uniform1fv;
        window.__a = [];
        WebGL2RenderingContext.prototype.uniform1fv = function (at, v, ...more) { if (v.length === 64) window.__a.push(Array.from(v.slice(0, 5))); return f.call(this, at, v, ...more); };
      }) });
      await ready(page);
      const card = page.locator('.dcard'), press = (name) => page.getByRole('button', { name, exact: true }).click(), first = await card.textContent();
      // the whole flock, the real bird, its light, the one that is pointed at, the one that was tapped: each a number, or from … to, or whatever
      const comes = (...due) => until(page.waitForFunction((due) => window.__a.at(-1)?.every((x, i) => due[i] === null || (typeof due[i] === 'number' ? x === due[i] : x >= due[i][0] && x <= due[i][1])), due, { timeout: 15_000 })), ON = [0.99, 1], OUT = [0, 0.01];
      const dark = await comes(0, -9, 0, -9, -9);
      await press('Another payment');
      const next = F.real(1), other = (next + 5) % 16, said = await card.textContent();
      await page.locator('.spots button').nth(other).focus();
      await page.keyboard.press('Enter');
      const lit = await comes(0, next, ON, other, other), label = await page.locator('.lab[data-on]').allInnerTexts();
      await press('Another payment');
      const out = await comes(0, -9, OUT, null, -9), told = await page.evaluate(() => [...new Set(window.__a.map((a) => a[1]))].sort((a, b) => a - b).join());
      R.ok(dark && lit && out && told === `-9,${next}` && label.join() === 'this one' && said !== first, 'in motion the picture hears of the real bird when it is shown and not before, and its light goes out with the next payment', JSON.stringify({ dark, lit, out, told, label }));

      await press('With FCMP++: the whole flock');
      const flock = await comes(ON, -9, OUT, null, -9), bar = await page.getByRole('toolbar').count(), any = await card.textContent(), b = await page.locator('.stage').boundingBox();
      for (const [x, y] of [[0.55, 0.3], [0.62, 0.38], [0.7, 0.34]]) await page.mouse.click(b.x + b.width * x, b.y + b.height * y);
      const same = await card.textContent() === any;
      await press('Show me');
      const seen = await comes(ON, F.real(3), [0.5, 1], null, -9) && await page.locator('.lab[data-on]').count() === 1, one = await card.textContent();
      const lost = await comes(ON, F.real(3), OUT, null, -9), then = [await page.locator('.lab').count(), await card.textContent() === one];
      R.ok(flock && !bar && same && /Any of them\./.test(any) && seen && /This one\./.test(one) && lost && then.join() === '0,true', 'in the whole flock nothing can be picked. “Show me” lights one bird up, and by itself it is lost again', JSON.stringify({ flock, bar, same, seen, lost, then, any, one }));
      await page.context().close();
    },

    // the figures of the upgrade: as they are built in, others, and none
    async () => {
      const day = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).replace('Sept', 'Sep');
      const NUMBER = /\d[\d.,]*\d|\d/g;
      const look = async (feeds, has, o = {}) => {
        const page = await open({ reducedMotion: 'reduce', feeds, ...o });
        await ready(page);
        await until(page.waitForFunction((has) => document.querySelector('.wrap').textContent.includes(has), has, { timeout: 10_000 }));
        // all that is written on the stage and in the parts below it, or said of a drawing
        const texts = [], read = async () => texts.push(...await page.evaluate(() => [...document.querySelectorAll('.play, .wrap > section:not(:has(.more21))')].flatMap((e) => {
          const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), is = [...e.querySelectorAll('.cv')].map((c) => c.getAttribute('aria-label'));
          while (w.nextNode()) is.push(w.currentNode.data);
          return is;
        }))), press = async (name) => { await page.getByRole('button', { name }).click(); await read(); };
        await read();
        await press('Show me');
        await press('With FCMP++: the whole flock');
        const is = await page.evaluate(() => {
          const t = (q) => [...document.querySelectorAll(q)].map((e) => e.textContent.replace(/\s+/g, ' ').trim());
          return { score: t('.d-sc')[0], coins: t('.wrap .big3')[1], dots: document.querySelectorAll('.wrap .cv')[1].getAttribute('aria-label'), state: t('.wrap .chip')[0], day: / on (.*)\.$/.exec(t('.wrap .sh p')[1])?.[1], figures: t('.wrap .three > div').join(' | '), page: t('.v7')[0], out: [...document.querySelectorAll('.v7 :is(.play, .wrap) *')].filter((e) => !e.closest('.live') && e.getBoundingClientRect().right > innerWidth + 0.5).length };
        });
        await press('Show me');
        return [page, { ...is, numbers: [...new Set(texts.join(' ').match(NUMBER))] }];
      };
      // beside those of the facts there are the 16, the 40,000 grains, and which payment and which bird it is
      const typed = (is, ...facts) => is.numbers.filter((x) => !['1', '2', '16', '40,000', String(F.real(0) + 1), ...facts.join(' ').match(NUMBER)].includes(x));
      const same = (is, due) => Object.keys(due).filter((k) => is[k] !== due[k]).map((k) => `${k}: “${is[k]}” and not “${due[k]}”`).join('\n     ');
      const four = ['size', 'size-next', 'verify', 'fee'], line = (f) => `${f.value}${f.name}${f.note ? `: ${f.note}.` : '.'}`;
      const now = F.count(figure('set').note), grain = now && `${now.n % 40_000 ? 'about ' : ''}${Math.round(now.n / 40_000).toLocaleString('en-US')}`;
      const other = { size: { name: 'One payment', value: '9.1 kB', note: 'with the last curves' }, 'size-next': { name: 'Two of them', value: 'about 17 kB', note: '' }, verify: { name: 'To look at it', value: '21 ms', note: 'on a phone' }, fee: { name: 'What it takes', value: 'twice as much', note: 'an estimate of the other day' }, set: { note: 'roughly 163,840,007' } };
      const [[one, copy], [two, later], [three, less], [four_, nothing]] = await Promise.all([
        look(undefined, day(checkedAt)),
        look(server({ protocols: { at: '2099-05-02T10:00:00Z', of: withFigures({ state: 'In the release of the other day', when: 'block 9,000,000 · fork v99' }, other) }, fork: { at: '2099-05-02T10:00:00Z', of: { set: true, label: 'not this one' } } }), '2 May 2099', { width: 390, height: 844 }),
        look(server({ protocols: { at: '2099-05-02T10:00:00Z', of: withFigures({}, { set: { note: '' }, size: null, fee: { note: '' } }) }, fork: { at: '2099-05-03T10:00:00Z', of: { set: true, label: 'Block 9,100,000' } } }), '2 May 2099'),
        look(server({ protocols: { at: '2099-05-02T10:00:00Z', of: [] }, fork: { at: '2099-05-02T10:00:00Z', of: { set: false, label: 'No date set' } } }), '2 May 2099'),
      ]);
      const old = [FCMP.state, FCMP.when, day(checkedAt), now?.says, grain, ...four.flatMap((id) => [figure(id).value, figure(id).note, figure(id).name])].filter(Boolean), gone = old.filter((s) => !copy.page.includes(s)), left = old.filter((s) => later.page.includes(s));
      const first = same(copy, { score: `1 in ${now ? `${now.how} ${now.says}`.trim() : '—'} · ${FCMP.when}`, state: FCMP.state, day: day(checkedAt), figures: four.map((id) => line(figure(id))).join(' | '), ...(now ? { dots: `40,000 dots, each for ${grain} coins.` } : {}) });
      R.ok(!first && !gone.length, `without an answer the page has the figures that were built in: ${copy.score}, a grain is ${grain ?? 'not counted'}`, `${first} ${gone.join(', ')}`);
      const changed = same(later, { score: '1 in roughly 163,840,007 · block 9,000,000 · fork v99', coins: 'roughly 163,840,007with FCMP++: every coin on the chain. One grain stands for about 4,096', dots: '40,000 dots, each for about 4,096 coins.', state: 'In the release of the other day', day: '2 May 2099', figures: four.map((id) => line(other[id])).join(' | '), out: 0 });
      R.ok(!changed && old.length > 12 && !left.length, `another file of facts changes the card, the state, the day, the four figures and what a grain stands for, and none of the ${old.length} old values is left`, `${changed} left: ${left.join(', ')}`);
      const more = [...typed(later, JSON.stringify(other), 'block 9,000,000 · fork v99', '2 May 2099', '4,096'), ...typed(nothing, '2 May 2099')];
      R.ok(!more.length && later.numbers.length > 9, `no figure of the upgrade is typed: with another file of facts each of the ${later.numbers.length} numbers on the page is one of its own, and with an empty one ${nothing.numbers.length} are left (${nothing.numbers.join(' · ')})`, more.join(' · '));
      const holds = [
        same(less, { score: '1 in — · Block 9,100,000', coins: '—with FCMP++: every coin on the chain', dots: '40,000 dots for all the coins on the chain.', figures: `—Size of a payment: not known at the moment. | ${line(figure('size-next'))} | ${line(figure('verify'))} | ${line({ ...figure('fee'), note: '' })}` }),
        same(nothing, { score: '1 in — · no date set', coins: '—with FCMP++: every coin on the chain', state: 'State: —', figures: ['Size of a payment', 'Its size later', 'Time to check it', 'Its fee'].map((s) => `—${s}: not known at the moment.`).join(' | ') }),
      ].filter(Boolean);
      R.ok(!holds.length, 'a figure that is missing is a dash, and the sentences round it hold. Of the two dates the one that was looked up last counts', holds.join('\n     '));
      await Promise.all([one, two, three, four_].map((p) => p.context().close()));
    },

    // the two drawings, grain by grain
    async () => {
      const page = await open({ reducedMotion: 'reduce', before: (p) => p.addInitScript(() => {
        const C = CanvasRenderingContext2D.prototype, count = (what) => { const f = C[what]; C[what] = function (...a) { const s = (this.canvas.drawn ??= { arc: [], fillRect: [], pieces: [] }); s[what].push(this.fillStyle); if (!s.busy) { s.busy = true; s.pieces.push(0); queueMicrotask(() => { s.busy = false; }); } s.pieces[s.pieces.length - 1]++; return f.apply(this, a); }; };
        count('arc'); count('fillRect');
      }) });
      await ready(page);
      const drawn = async (i, what, n) => { await page.locator('.wrap .cv').nth(i).scrollIntoViewIfNeeded(); await until(page.waitForFunction(([i, what, n]) => document.querySelectorAll('.wrap .cv')[i].querySelector('canvas')?.drawn?.[what].length >= n, [i, what, n], { timeout: 10_000 })); return page.evaluate(([i, what]) => { const s = document.querySelectorAll('.wrap .cv')[i].querySelector('canvas').drawn; return { n: s[what].length, orange: s[what].filter((c) => c === '#ff9a4a').length, at: s[what].indexOf('#ff9a4a'), most: Math.max(...s.pieces) }; }, [i, what]); };
      const ring = await drawn(0, 'arc', 16), all = await drawn(1, 'fillRect', 40_000);
      R.ok(ring.n === 16 && ring.orange === 1 && all.n === 40_000 && all.orange === 1 && all.most <= 2500, `the drawings have ${ring.n} dots and ${all.n} grains, one of them orange in each, and no more than 2,500 are drawn in one piece`, JSON.stringify({ ring, all }));
      R.ok(ring.at >= 0 && ring.at !== F.real(0), `the orange one of the 16 dots is number ${ring.at + 1}, and that is not the bird that the game begins with`, `both are ${F.real(0) + 1}`);
      await page.context().close();
    },
  ].map((f) => f()));
}
