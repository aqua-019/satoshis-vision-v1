/** What only Bloodhound has to hold. verify-p-sim.mjs calls it, after what it asks of every simulator. */
import { readFileSync } from 'node:fs';
import { besideMockup } from '../fcmp/check.mjs';

/** The smallest ring, how many ways it gives three payments back, and from which day the network took it. */
const RINGS = [[1, 1, 'until 22 Mar 2016'], [3, 27, 'from 22 Mar 2016'], [5, 125, 'from 16 Sep 2017'], [7, 343, 'from 6 Apr 2018'], [11, 1331, 'from 18 Oct 2018'], [16, 4096, 'from 13 Aug 2022']];
const nf = (n) => n.toLocaleString('en-US');
const TURNS = /the hound took way (\d+), then (\d+), then (\d+), and the coin took way (\d+), then (\d+), then (\d+)\./;

export default async function check({ R, open, load, mock, until, ready }) {
  const T = await load('trail.ts'), { default: make } = await load('scene.ts');

  // what the hound picks and where the coin went, with the mockup's seeds
  const theirs = await mock.evaluate(() => { const it = Object.assign(Object.create(App.pages.bloodhound), { pick: [5, 9, 3], tru: [11, 4, 8], seed: 4 }); return Array.from({ length: 40 }, (_, i) => { if (i) it.cast(); return [it.pick, it.tru]; }); });
  const cast = theirs.map((_, i) => { const { pick, real } = i ? T.cast(3 + i) : T.trail(1); return [pick, real]; }), off = cast.findIndex((c, i) => String(c) !== String(theirs[i]));
  R.ok(T.RING === 16 && off < 0 && RINGS.every(([ring, n]) => T.ways(ring) === n), `${cast.length} runs have the mockup's picks and the mockup's ways, the first ${theirs[0].join(' and ')}. Rings of ${RINGS.map(([ring]) => ring).join(', ')} give ${RINGS.map(([, n]) => nf(n)).join(', ')} ways`, `${off}: ${cast[off]} and not ${theirs[off]}`);

  // who has seen one trail must not know the next. With seeds that count on, the next way is the neighbour in most of them
  const most = ['pick', 'real'].flatMap((what) => [0, 1, 2].map((k) => { const steps = new Array(16).fill(0); for (let n = 1; n <= 1000; n++) steps[(T.trail(n + 1)[what][k] - T.trail(n)[what][k] + 16) % 16]++; return Math.max(...steps); }));
  R.ok(Math.max(...most) <= 100, `one trail does not give the next away: in a thousand no step from one choice to the next, or from one right way to the next, comes more than ${Math.max(...most)} times, and 62.5 is even`, most.join());

  // two trails, the same as the mockup's but for what is said in scene.ts of the light of the right way
  const wrong = [];
  let points = 0;
  for (const run of [1, 2]) {
    const { pick, real } = T.trail(run), own = { pick, tru: real, s: 0.4, run: 0, open: 0, rev: 0 }, scene = make();
    const is = await besideMockup({
      mock, name: 'bloodhound', own, data: { run },
      scene: { ...scene, build: (g, data) => scene.build({ pt: (...p) => { if (p[10] === 2) p[10] = 1; return g.pt(...p); } }, data) },
      glsl: (s) => s.replace('return a>0.?pow(a*.012,1.35)*30.:0.;', 'return pow(max(a,0.)*.012,1.35)*30.;').replace('size*=1.+.7*tr*max(u_a[5],op); }', 'size*=1.+.7*tr*max(u_a[5],op); c*=mix(1.,max(u_a[5],op),step(1.5,q.z)); }'),
      states: [0, 8, 33.3].flatMap((t) => [[0, 0], [0, 1], [1, 0], [1, 1]].map(([open, rev]) => [t, { ...own, open, rev }, { run: 0, open, rev }])),
    });
    points = is.n;
    wrong.push(...is.wrong);
  }
  R.ok(!wrong.length && points > 220_000, `the scene is the mockup's while the hound waits, on two trails: its ${points} points, its shader, its 64 numbers and its look`, wrong.slice(0, 4).join('\n     '));

  // the grains of each way that have their light all the time, and those that wait until the way is marked
  const fair = [1, 2].map((run) => {
    const kinds = {}, real = T.index(T.trail(run).real);
    for (const _ of make().build({ pt(x, y, z, c, size, kind, seed, aux, f, k, more) { if (kind !== 3 && kind !== 4) return; const w = (kinds[[kind, size, c]] ??= { lit: new Map(), dark: new Set() }); if (more === 2) w.dark.add(k); else w.lit.set(k, (w.lit.get(k) ?? 0) + 1); } }, { run }));
    return Object.values(kinds).map(({ lit, dark }, l) => [lit.size, ...new Set(lit.values())].join(' of ') + (String([...dark]) === String(l === 2 ? real[3] * 0.37 : real[l + 1]) ? '' : ' and others are marked')).join(', ');
  });
  R.ok(fair.every((s) => s === '16 of 520, 256 of 110, 4096 of 12'), `before the way is marked no way has more light than another: ${fair[0]} grains`, fair.join(' · '));

  // a whole run, picture by picture: it waits, it runs, it stands, and the way is marked
  const GO = 120, SHOW = 500, N = 620, told = { ends: [], off: [] };
  for (const [open, n] of [[0, 1], [0, 2], [1, 3]]) {
    const { pick, real } = T.trail(n);
    const run = await mock.evaluate(([open, pick, tru, GO, SHOW, N]) => {
      let at = -1, ended = [];
      const it = Object.assign(Object.create(App.pages.bloodhound), { an: new Float32Array(64), pick, tru, open, s: 0.4, run: 0, rev: 0, lt: 0, gp: 2.2, hd: undefined, end() { ended.push(at); } });
      window.__film = true;
      try {
        return { all: Array.from({ length: N }, (_, i) => {
          at = i; if (i === GO) it.run = 1; if (i === SHOW) it.rev = 1;
          const { a, cam } = it.state(i / 60), l = it.s < 1.4 ? 1 : it.s < 2.4 ? 2 : 3, p = it.at(l, it.idx(it.tru)[l]);
          return [...Array.from(a).slice(0, 8), cam.tx, cam.tz, cam.yaw, p[0], it.hy(...p) + 14, p[1]];
        }), ended };
      } finally { window.__film = false; }
    }, [open, pick, real, GO, SHOW, N]);
    const scene = make(), a = new Float32Array(64), ended = [];
    run.all.forEach((there, i) => {
      const { cam } = scene.state({ t: i / 60, w: 1440, h: 900, scroll: 0, moving: true, project: () => [700, 300, 1] }, a, { run: i >= GO ? n : 0, open, rev: +(i >= SHOW) }, { run: n });
      const ours = [...a.slice(0, 8), cam.tx, cam.tz, cam.yaw, ...(scene.places.mark() ?? [0, 0, 0])], k = there.findIndex((x, k) => Math.abs(x - ours[k]) > 2e-4 * Math.max(1, Math.abs(x)));
      if (scene.places.end()?.[0] === n) ended.push(i);
      if (i >= GO - 1 && k >= 0) told.off.push(`trail ${n}, picture ${i}, number ${k}: ${ours[k]} and not ${there[k]}`);
    });
    told.ends.push(run.ended.join(), ended[0], N - ended.length);
  }
  const mark = (x) => { const s = make(); s.state({ t: 1, w: 1440, h: 900, scroll: 0, moving: true, project: () => [x, 300, 1] }, new Float32Array(64), { rev: 1 }, { run: 1 }); return +!!s.places.mark(); };
  R.ok(!told.off.length && new Set(told.ends.map(String)).size === 1 && [380, 381, 1289, 1290].map(mark).join('') === '0110',
    `a run is the mockup's, picture by picture, on two trails with rings and on an open ledger: where it is, how it turns and steps, the camera, the place of the label, and its end after ${((told.ends[0] - GO) / 60).toFixed(1)} s`, `${told.ends} · ${told.off.slice(0, 3).join('\n     ')}`);

  // a new trail has points of its own, and they come a little later
  const s = make(), a = new Float32Array(64), step = (from, n, set, run) => { let last; for (let i = 0; i < n; i++) { s.state({ t: from + i / 60, w: 1440, h: 900, scroll: 0, moving: true, project: () => null }, a, set, { run }); last = [a[1], a[5], s.places.end()?.[0] ?? 0]; } return last; };
  const first = step(0, 500, { run: 1, rev: 1 }, 1), waits = step(20, 200, { run: 2 }, 1), there = [step(24, 1, { run: 2, rev: 1 }, 2), step(25, 60, { run: 2 }, 2)];
  R.ok(first.join() === '-1640,1,1' && waits[0] === 470 && waits[1] < 0.01 && !waits[2] && there[0][1] === 1 && there[1][0] < 350 && !there[1][2],
    'on a new trail the hound waits at the start until its points are there, and the light of the last way does not fall on it', JSON.stringify({ first, waits, there }));

  /** The way of the coin on each of these trails, as the mockup has it on its snow: `m` points and one more on each stretch. */
  const coin = async (trails, m = 24) => {
    const ways = await mock.evaluate(([all, m]) => { const it = App.pages.bloodhound; return all.map((p) => it.idx(p).flatMap((i, l) => Array.from({ length: m + 1 }, (_, k) => { const [x, z] = it.way(l, i, k / m); return [x, it.hy(x, z) + 2.5, z]; }))); }, [trails.map((n) => T.trail(n).real), m]);
    return trails.map((n, i) => [n, ways[i]]);
  };

  // the camera does not follow the hound all the way, so what is orange may be outside the last picture. The scene says so when the hound stands
  const { camMat } = await load('../../../stage/camera.ts'), { stepBack } = await load('../../../stage/stills.ts');
  /** What the scene says of the last picture of each trail, and how many pixels of the coin's way are free in it once the camera rests: in a picture of w by h, and not behind what the page has over it. */
  const last = ([w, h, over], trails) => trails.map(([n, snow]) => {
    const scene = make(), a = new Float32Array(64), fit = stepBack(w, h);
    let lens, t = 8 + n, end, px = 0, was = null;
    const draw = () => { const { cam } = scene.state({ t: (t += 1 / 30), w, h, scroll: 0, moving: true, project: (p) => lens?.proj(...p) ?? null }, a, { run: n, open: n % 2, rev: 1 }, { run: n }); lens = camMat(fit > 1 ? { ...cam, d: cam.d * fit, ox: 0, oy: cam.oy + 0.16 } : cam, w, h); };
    while (!(end = scene.places.end())) draw();
    for (let i = 0; i < 90; i++) draw();
    for (const p of snow) {
      const s = lens.proj(...p), free = s && s[0] > 0 && s[0] < w && s[1] > 0 && s[1] < h && !over.some(([l, t, r, b]) => s[0] > l && s[0] < r && s[1] > t && s[1] < b);
      if (free && was) px += Math.hypot(s[0] - was[0], s[1] - was[1]);
      was = free ? s : null;
    }
    return { yes: end[1] === 1, px, at: `trail ${n} at ${w} px` };
  });

  // where the still has its camera
  const poses = JSON.parse(/addStills\((.*)\);/.exec(readFileSync(new URL('./stills/index.ts', import.meta.url), 'utf8'))[1].replace(/"src":s\d+,/g, ''))['sim-bloodhound'];
  /** On sixteen trails with rings, sixteen open ledgers and after a run: what lies over the still before the way is marked and then, how far that is from where the still's camera has the coin's way, and what the card says. */
  const lies = async (page, { M, ...still }) => {
    const { w, h, all } = await page.evaluate(async () => {
      const press = async (name) => { [...document.querySelectorAll('.dock button')].find((b) => b.textContent === name).click(); await null; await null; }, all = [], { clientWidth: w, clientHeight: h } = document.querySelector('.stage .live');
      const look = () => { const card = document.querySelector('.dcard').textContent; return [+/Trail (\d+)/.exec(card)[1], document.querySelector('.over svg path')?.getAttribute('d') ?? null, card]; };
      for (let i = 0; i < 16; i++) { await press('A ring at each payment'); all.push(look()); await press('Show the way'); all.push(look()); await press('An open ledger'); all.push(look()); await press('Show the way'); all.push(look()); }
      await press('A ring at each payment'); all.push(look()); await press('Let it run'); all.push(look());
      return { w, h, all };
    });
    const z = Math.max(w / still.w, h / still.h) / 2, see = ([x, y, d]) => { const to = (j) => M[j] * x + M[j + 4] * y + M[j + 8] * d + M[j + 12], c = to(3); return [w / 2 + (to(0) / c) * still.w * z, h / 2 - (to(1) / c) * still.h * z]; };
    const snow = await coin(all.map(([n]) => n)), off = all.map(([, d], i) => {
      if (i % 4 === 0) return d === null ? 0 : Infinity;
      const on = d?.slice(1, -1).split('L').map((s) => s.split(' ').map(Number)) ?? [], due = snow[i][1].map(see);
      return on.length === 200 ? Math.max(...due.map(([x, y], k) => Math.hypot((on[k][0] + on[199 - k][0]) / 2 - x, (on[k][1] + on[199 - k][1]) / 2 - y))) : Infinity;
    });
    // the light itself, where the first stretch is half over: that one is the same on every trail
    const [x, y] = see(snow[0][1][12]).map(Math.round), box = await page.locator('.stage .live').boundingBox(), colour = async () => {
      const png = await page.screenshot({ clip: { x: box.x + x - 1, y: box.y + y - 1, width: 3, height: 3 } });
      return mock.evaluate(async (src) => { const i = new Image(); i.src = src; await i.decode(); const c = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d'); c.drawImage(i, 0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; }, `data:image/png;base64,${png.toString('base64')}`);
    };
    const [r, g, b] = await colour(), says = all.every(([, , card], i) => i % 4 !== 3 || /There is only the one, and it is marked\./.test(card)) && /The orange one was right/.test(all.at(-1)[2]);
    return { off: Math.max(...off), light: r > 200 && g > 100 && g < 200 && b < 130, says, colour: [r, g, b] };
  };

  await Promise.all([
    // a thousand runs, one press for each
    async () => {
      const page = await open({ reducedMotion: 'reduce' });
      await ready(page);
      const { said, score } = await page.evaluate(async () => {
        const card = document.querySelector('.dcard'), go = document.querySelector('.dock .btn'), said = [];
        for (let i = 0; i < 1000; i++) { go.click(); await null; await null; said.push([card.querySelector('b').textContent, card.textContent]); }
        return { said, score: card.querySelector('.d-sc').textContent.replace(/\s/g, ' ') };
      });
      const runs = said.map(([title, text]) => { const w = TURNS.exec(text)?.slice(1).map((k) => k - 1) ?? []; return { title, pick: w.slice(0, 3), real: w.slice(3) }; });
      const other = runs.findIndex(({ title, pick, real }, i) => { const t = T.trail(i + 1); return String(pick) !== String(t.pick) || String(real) !== String(t.real) || title !== (String(pick) === String(real) ? 'Right, for once.' : 'It stands in the snow.'); });
      const each = [0, 1, 2].flatMap((k) => Array.from({ length: 16 }, (_, w) => runs.filter(({ pick }) => pick[k] === w).length)), right = runs.filter(({ title }) => title === 'Right, for once.').length, one = [0, 1, 2].map((k) => runs.filter(({ pick, real }) => pick[k] === real[k]).length);
      R.ok(other < 0 && Math.min(...each) >= 35 && Math.max(...each) <= 90, `a thousand runs choose each of the 16 ways between ${Math.min(...each)} and ${Math.max(...each)} times at each payment, and 62.5 is even`, `the first that is wrong: ${other} ${said[other]}`);
      R.ok(right === 1 && one.every((n) => n > 40) && score === `${right} right of 1,000 · luck alone: 1 in 4,096`, `the first payment was right ${one[0]} times, the second ${one[1]}, the third ${one[2]}, and all three ${right} time. Only then the page says “Right, for once”, and counts it`, `${right} · ${score}`);

      // where the picture stands still, a band of light over it marks the way
      const phone = await open({ width: 390, height: 844, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
      await ready(phone);
      const is = [await lies(page, poses.wide), await lies(phone, poses.tall)];
      R.ok(is.every(({ off, light, says }) => off < 1.5 && light && says), `where the picture stands still, at 1440 and 390 px, a band of orange light lies on the way of the coin once that is marked, after a run as well, and not before: on 33 trails never more than ${Math.max(...is.map((s) => s.off)).toFixed(1)} px from where the still has it`, JSON.stringify(is));
      await phone.context().close();
      await page.context().close();
    },

    // what counts as a run, and when the picture hears of the right way
    async () => {
      const page = await open({ pace: 40, before: (p) => p.addInitScript(() => {
        const f = WebGL2RenderingContext.prototype.uniform1fv;
        window.__a = [];
        WebGL2RenderingContext.prototype.uniform1fv = function (at, v, ...more) { if (v.length === 64) window.__a.push([...v.slice(0, 8), document.querySelector('.dcard b').textContent]); return f.call(this, at, v, ...more); };
      }) });
      await ready(page);
      const press = (name) => page.getByRole('button', { name, exact: true }).click(), text = async (q) => (await page.locator(q).first().textContent()).replace(/\s/g, ' '), says = (title) => until(page.waitForFunction((title) => document.querySelector('.dcard b').textContent === title, title, { timeout: 25_000 }));
      const comes = (k, from, to) => until(page.waitForFunction(([k, from, to]) => { const x = window.__a.at(-1)?.[k]; return x >= from && x <= to; }, [k, from, to], { timeout: 15_000 }));
      await press('Let it run');
      const over = await says('It stands in the snow.'), [dark, stands] = await page.evaluate(() => { const at = (title) => window.__a.filter((a) => a[8] === title); return [at('It has the scent.').length > 9 && at('It has the scent.').every((a) => a[5] === 0), at('It stands in the snow.')[0]?.[1]]; }), shown = await comes(5, 0.95, 1) && await page.locator('.lab').count(), first = await text('.d-sc'), near = await text('.dcard');
      await press('Show the way');
      const hidden = await comes(5, 0, 0.05) && !(await page.locator('.lab').count());
      // cut off on its way, and then on an open ledger: neither is a guess
      await press('Let it run');
      const cut = await comes(1, -700, 0);
      await press('An open ledger');
      const laid = [await text('.dcard b'), await text('.d-sc'), await comes(4, 0.95, 1)];
      await press('Show the way');
      laid.push(/There is only the one, and it is marked\./.test(await text('.dcard')));
      await press('Let it run');
      const open_ = [await text('.dcard b'), await page.locator('.d-sc').count(), await says('There it is.'), await text('.d-sc'), await comes(1, -1640, -1640)];
      await press('A ring at each payment');
      const then = await text('.d-sc'), due = '0 right of 1 · luck alone: 1 in 4,096';
      R.ok(over && dark && stands === -1640 && shown === 1 && first === due && hidden, 'in motion a run is over when the hound stands, it counts once, and not before then the picture hears of the right way. “Show the way” takes its light away again', JSON.stringify({ over, dark, stands, shown, first, hidden }));
      R.ok(cut && laid.join() === 'One trail.,1 way,true,true' && open_.join() === 'It has the scent.,0,true,1 way · 1 in 1,true' && then === due, 'an open ledger has one way, which is marked, and the hound comes to its end. That is no guess, and neither is a run that was cut off: none of them is counted', JSON.stringify({ cut, laid, open_, then }));
      // the fourth trail is cut off, and at the end of the fifth nothing of the coin's way is in the picture
      await press('Let it run');
      await press('Let it run');
      const far = await says('It stands in the snow.') && await text('.dcard');
      R.ok(/^Trail 1\..* The orange one was right/.test(near) && /^Trail 5\..* One of them was right/.test(far), 'after a run the card speaks of “the orange one” where that is in the picture, and of “one of them” where it is not', `${near}\n     ${far}`);

      // whether it is, on a hundred trails, half of them open ledgers, with the title, the card and the controls where this page has them
      const hundred = await coin(Array.from({ length: 100 }, (_, i) => i + 1), 96), all = [];
      for (const [width, height] of [[1440, 900], [1760, 990], [390, 844]]) {
        await page.setViewportSize({ width, height });
        all.push(...last(await page.evaluate(() => {
          const live = document.querySelector('.stage .live'), o = live.getBoundingClientRect();
          return [live.clientWidth, live.clientHeight, [...document.querySelectorAll('.stage :is(h1, .chip, .dcard, .dock > *)')].map((e) => { const r = e.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]; })];
        }), hundred));
      }
      const yes = all.filter((r) => r.yes).sort((a, b) => a.px - b.px), no = all.filter((r) => !r.yes).sort((a, b) => b.px - a.px);
      R.ok(yes.length > 60 && no.length > 60 && yes[0].px > 10 && no[0].px < 100, `and that is so once the camera rests, at 1440, 1760 and 390 px: where the scene says that it is in the picture, on ${yes.length} trails of 300, at least ${yes[0]?.px.toFixed()} px of the coin's way are free, and on the other ${no.length} at most ${no[0]?.px.toFixed()}`, [...yes.filter((r) => r.px <= 10), ...no.filter((r) => r.px >= 100)].slice(0, 6).map((r) => `${r.at}: ${r.yes ? 'yes' : 'no'}, ${r.px.toFixed()} px`).join(' · '));
      await page.context().close();
    },

    // the six clusters, dot by dot, and what stands below
    async () => {
      const page = await open({ reducedMotion: 'reduce', before: (p) => p.addInitScript(() => { const C = CanvasRenderingContext2D.prototype, f = C.arc; C.arc = function (...a) { (this.canvas.dots ??= []).push(this.fillStyle); return f.apply(this, a); }; }) });
      await ready(page);
      const is = [];
      for (const [i, box] of (await page.locator('.wrap .cv').all()).entries()) {
        await box.scrollIntoViewIfNeeded();
        await until(page.waitForFunction((i) => document.querySelectorAll('.wrap .cv')[i].querySelector('canvas')?.dots, i, { timeout: 10_000 }));
        is.push(await box.evaluate((e) => { const { dots } = e.querySelector('canvas'); return [dots.length, dots.filter((c) => c === '#ff9a4a').length, e.getAttribute('aria-label'), e.nextElementSibling.textContent, e.nextElementSibling.nextElementSibling.textContent].join('|'); }));
      }
      const due = RINGS.map(([ring, n, when]) => [n, 1, n === 1 ? 'One dot, and it is orange.' : `${nf(n)} dots, and one of them is orange.`, nf(n), `ring of ${ring}${when}`].join('|'));
      R.ok(is.join() === due.join(), `the six clusters have ${RINGS.map(([, n]) => nf(n)).join(', ')} grains, one of them orange in each, and below stand the ring and its day`, is.filter((s, i) => s !== due[i]).join('\n     '));
      const to = await page.locator('.wrap .three a').evaluateAll((all) => all.map((a) => `${a.textContent} ${a.getAttribute('href')}`));
      R.ok(to.join() === 'Camouflage tailor /learn/sim?p=ospead,Botanical bloom /learn/sim?p=dandelion', `it leads to the age of a coin and to the node: ${to.join(' · ')}`);
      await page.context().close();
    },
  ].map((f) => f()));
}
