// verify-p-superstress.mjs: the figures, the fixed facts and the controls of /operate/superstress.
//
//   §1  nothing answers: the figures of the build's own copy of the daily facts
//   §2  another answer changes every live figure
//   §3  a part of the facts is silent, or lacks something: an em-dash, and no wrong sentence
//   §4  every fixed fact has its link and its day
//   §5  every control, by keyboard alone and by touch alone, and what is read out
//   §6  each app has its own place in the rack
//   §7  every word is there without a script
//   §8  a link to a place on the page, before its script is there and after, and Back
//
// What the page says is in verify-superstress, the wind tunnel in verify-explorer, the moving picture in verify-stage.
// It looks at the page with reduced motion, where the still stands for the moving picture and every word is the same.
//
// The copy that is built into the site always has the date of the fork and the five protocols, and no answer takes a part away
// again. So the silent parts here are answers with an empty list in them, which look the same to the page.
//
// ci-seconds: 22
//
// Run from app/, with the built site served (scripts/serve-dist.mjs).

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { BASE, launch } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';
import { folderAt } from './scripts/folders.mjs';

const R = makeReporter('verify-p-superstress');
const HUB = '/operate/superstress', PAGE = '[data-v7-page="superstress"]', PARTS = ['versions', 'fork', 'protocols'];
const { dir } = folderAt(HUB), COPY = JSON.parse(readFileSync(join(dir, '../../updates/snapshot/updates.json'), 'utf8'));
const APPS = ['superbrain', 'superpay', 'monerospace', 'superstress', 'superatomic'];
const day = (at) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(at)).replace('Sept', 'Sep');

/** Other values for everything that is live, checked later than the copy. Each stands on the page only if the page took it from here. */
const OTHER = {
  checkedAt: '2031-02-03T09:15:00Z',
  fork: { set: false, date: null, height: null, label: 'After block nine million', text: '', points: [], href: 'https://fork.example.org/a' },
  versions: [...APPS, 'monero-node'].map((id, k) => ({ id, name: id, value: `7${k}.8.${k + 1}`, on: '2031-02-01', note: '', links: ['https://versions.example.org/'] })),
  protocols: [
    { id: 'carrot', now: 'Not this one.', links: ['https://wrong.example.org/'], figures: [] },
    { id: 'fcmp', now: 'Beta 9 runs on another test network.', links: ['https://tested.example.org/b', 'https://github.com/example/example/pull/90'], figures: [
      { id: 'ring', name: 'Not this one', value: '99 outputs', note: '', links: ['https://wrong.example.org/'] },
      { id: 'size', name: 'A transaction', value: '20 kB', note: 'on the second test network', links: ['https://size.example.org/c'] },
      { id: 'verify', name: 'To verify it', value: 'about 90 ms', note: 'on a slow machine', links: ['https://time.example.org/d'] },
    ] },
  ],
};
/** What the approved mockup had typed in, as a picture of a page and not as a figure of today. */
const TYPED = ['1.6.1', '1.3.1', '1.0.15', '1.8.7', '0.5.3', '0.18.5.5', '7.6 kB', '37 ms'];

const { browser } = await launch();

/** The page, once it has taken what the site's server answers. With no facts the server does not answer at all. */
async function open(facts, { width = 1440, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width, height: width < 800 ? 844 : 900 }, reducedMotion: 'reduce', ...options });
  const page = await context.newPage();
  await page.route('**/api/**', (route) => {
    const url = new URL(route.request().url()), part = url.searchParams.get('part');
    if (!facts || url.searchParams.get('src') !== 'upgrade' || !PARTS.includes(part)) return route.fulfill({ status: 503, body: '' });
    return route.fulfill({ json: { source: 'upgrade', status: 'live', facts: { schema: 1, checkedAt: facts.checkedAt, [part]: facts[part] ?? null }, file: null } });
  });
  const answers = PARTS.map((part) => page.waitForResponse((r) => r.url().endsWith(`src=upgrade&part=${part}`)));
  await page.goto(BASE + HUB, { waitUntil: 'load' });
  await Promise.all(answers);
  await quiet(page);
  return page;
}
/** Until React has the page and its words have been the same for 12 frames. */
const quiet = (page) => page.evaluate((s) => new Promise((done) => {
  let was = '', same = 0;
  (function look() {
    const now = Object.keys(document.querySelector(`${s} .dock button`) ?? {}).some((k) => k.startsWith('__react')) ? document.querySelector(s).textContent : '';
    same = now && now === was ? same + 1 : 0; was = now;
    if (same < 12) requestAnimationFrame(look); else done();
  })();
}), PAGE);

/** Every live figure where it stands, by a name for it. */
const figures = (page) => page.$eval(PAGE, (root) => {
  const at = (s) => root.querySelector(s), said = (s) => at(s)?.textContent.replace(/\s+/g, ' ').trim() ?? '', leads = (s) => at(s)?.getAttribute('href') ?? '';
  const out = {};
  for (const li of root.querySelectorAll('li[data-app]')) out[li.dataset.app] = li.querySelector('h3 .m').textContent;
  return {
    ...out, 'the picked app': said('.pin.app .m'), 'Monero Node': said('.pin.node .m'), 'day of the versions': said('.apps') && said('.sh .src'),
    'what is tested': said('[data-fig="tested"] b + p'), 'its sources': [...root.querySelectorAll('[data-fig="tested"] a')].map((a) => a.getAttribute('href')).join(' '), 'its name': said('[data-fig="tested"] b'),
    'the fork': said('[data-fig="fork"] b'), 'day of the fork': said('[data-fig="fork"] b + p'), 'source of the fork': leads('[data-fig="fork"] a'),
    size: said('[data-figure="size"]'), 'source of the size': leads('[data-figure="size"] a'), time: said('[data-figure="verify"]'), 'source of the time': leads('[data-figure="verify"] a'),
    'time to check a block': said('#explorer .tst li:last-child b'),
  };
});
/** What the page has to show with these facts. */
function expected(facts) {
  const version = (id) => facts.versions?.find((v) => v.id === id)?.value ?? '—', fcmp = facts.protocols?.find((p) => p.id === 'fcmp');
  const [size, time] = ['size', 'verify'].map((id) => fcmp?.figures.find((f) => f.id === id)), number = (f) => parseFloat(f.value.replace('about ', ''));
  const figure = (f) => `${f.name}: ${f.value} ↗${f.note && `, ${f.note}`}.`, site = (href) => new URL(href).hostname.replace(/^www\./, '').replace('libera.monerologs.net', 'channel log') + (/\/(?:pull|issues)\/\d+/.test(href) ? ` #${href.match(/\d+/)}` : ''), silent = 'The daily facts say nothing of it right now.';
  return {
    ...Object.fromEntries(APPS.map((id) => [id, version(id)])), 'the picked app': `Superstress ${version('superstress')}`, 'Monero Node': `Monero Node ${version('monero-node')}`,
    'day of the versions': facts.versions?.some((v) => APPS.includes(v.id)) ? `Versions from the daily check of ${day(facts.checkedAt)}` : NO_VERSIONS,
    'what is tested': fcmp ? `${fcmp.now} ${fcmp.links.map((href) => `${site(href)} ↗`).join(' · ')}` : silent, 'its sources': fcmp?.links.join(' ') ?? '', 'its name': fcmp ? 'FCMP++' : '—',
    'the fork': facts.fork.label, 'day of the fork': `From the daily check of ${day(facts.checkedAt)}. ${site(facts.fork.href)} ↗`, 'source of the fork': facts.fork.href,
    size: size && time ? figure(size) : '', 'source of the size': size && time ? size.links[0] : '', time: size && time ? figure(time) : '', 'source of the time': size && time ? time.links[0] : '',
    // the storm that the page opens with builds a block of this many kB, by the site's own model
    'time to check a block': size && time ? `${((BLOCK_KB / number(size)) * number(time) / 1000).toFixed(1)} s` : '—',
  };
}
const NO_VERSIONS = 'The daily facts name no version of these five right now', NO_NUMBERS = 'The daily facts don’t give both in a form that this model can use right now.';
const BLOCK_KB = 55 + 0.42 ** 1.5 * 2400;
const differ = (has, wants) => Object.keys(wants).filter((k) => has[k] !== wants[k]).map((k) => `${k}: “${has[k]}”, not “${wants[k]}”`);
const words = (page) => page.$eval(PAGE, (e) => e.innerText);
/** What a sentence looks like when a value in it is missing: a dash with words after it, or what a program prints for nothing. */
const NONSENSE = /\bundefined\b|\bnull\b|\bNaN\b|\bInvalid\b|\[object|\(\)|, [,.]|—[ \u00A0]+\S|—\s+of\b/;

try {
  R.group('§1 · nothing answers');
  const page = await open(null);
  const copy = await figures(page), wrong = differ(copy, expected(COPY));
  R.ok(!wrong.length, `the ${Object.keys(copy).length} live places show what the build's own copy has, and a dash where it has nothing`, wrong.join('\n     '));

  R.group('§2 · another answer changes every live figure');
  const other = await open(OTHER), now = await figures(other), off = differ(now, expected(OTHER));
  R.ok(!off.length, `all ${Object.keys(now).length} show what the answer says, the time to check a block among them (${now['time to check a block']})`, off.join('\n     '));
  // what the page shows is called FCMP++ in both, because that is what is tested and not a figure
  const kept = Object.keys(now).filter((k) => now[k] === copy[k] && k !== 'its name');
  R.ok(!kept.length, `none of them is the same as before (${Object.keys(now).length - 1} compared)`, kept.join(', '));
  const text = await words(other), typed = TYPED.filter((v) => text.includes(v));
  R.ok(!typed.length, `and none of the ${TYPED.length} readings that the mockup had typed in is left`, typed.join(', '));
  const cards = [];
  for (const [k, id] of APPS.entries()) {
    await other.locator(`${PAGE} .dock .seg button`).nth(k).click();
    cards.push((await other.$eval(`${PAGE} .pin.app .m`, (e) => e.textContent)).endsWith(` ${OTHER.versions[k].value}`) || id);
  }
  R.ok(cards.every((c) => c === true), 'the card in the rack has the new version of each app that is picked', cards.filter((c) => c !== true).join(', '));
  const beside = await other.$eval(PAGE, (root, value) => [...root.querySelectorAll('p, li, b, span')].filter((e) => [...e.childNodes].some((n) => n.textContent.includes(value))).map((e) => e.closest('[data-figure]')?.dataset.figure ?? (e.querySelector('[data-figure="size"]') ? 'size' : 'nowhere')), '20 kB');
  R.ok(now.size.endsWith(', on the second test network.') && beside.length > 0 && beside.every((f) => f === 'size'), `the size stands on the page once, with the name of its network beside it (“${now.size}”)`, beside.join());
  R.ok(!/network/.test(now.time) && now.time.endsWith(', on a slow machine.'), `and the time carries its own note and not that name (“${now.time}”)`);
  await other.context().close();

  R.group('§3 · a part is silent, or lacks something');
  const fcmp = OTHER.protocols[1], without = (id) => fcmp.figures.filter((f) => f.id !== id), said = { ...fcmp.figures[1], value: 'under 20 kB' }, seconds = { ...fcmp.figures[2], value: '0.09 s' };
  const states = [
    ['the versions are silent', { ...OTHER, versions: [] }, NO_VERSIONS],
    ['Monero Node alone has a version', { ...OTHER, versions: OTHER.versions.filter((v) => v.id === 'monero-node') }, NO_VERSIONS],
    ['the test network is silent', { ...OTHER, protocols: [] }, 'The daily facts say nothing of it right now.'],
    ['one app has no version', { ...OTHER, versions: OTHER.versions.filter((v) => v.id !== 'monerospace') }, 'MoneroSpace —'],
    ['the test network has no size', { ...OTHER, protocols: [{ ...fcmp, figures: without('size') }] }, NO_NUMBERS],
    ['its size is not a number', { ...OTHER, protocols: [{ ...fcmp, figures: [said, fcmp.figures[2]] }] }, NO_NUMBERS],
    ['its time is in seconds', { ...OTHER, protocols: [{ ...fcmp, figures: [fcmp.figures[1], seconds] }] }, NO_NUMBERS],
    ['a figure has no note', { ...OTHER, protocols: [{ ...fcmp, figures: fcmp.figures.map((f) => ({ ...f, note: '' })) }] }, 'A transaction: 20 kB'],
  ];
  for (const [name, facts, sentence] of states) {
    const p = await open(facts), wants = expected(facts);
    if (['its size is not a number', 'its time is in seconds'].includes(name)) Object.assign(wants, { size: '', 'source of the size': '', time: '', 'source of the time': '', 'time to check a block': '—' });
    if (name === 'one app has no version') await p.locator(`${PAGE} .dock .seg button`).nth(2).click();
    const has = await figures(p), all = await words(p), bad = differ({ ...has, 'the picked app': wants['the picked app'] }, wants), odd = all.match(NONSENSE);
    if (name === 'the test network is silent' && /\bnetwork\b.{0,60}\d+ (?:kB|ms)\b/.test(all)) bad.push('a figure stands beside its name');
    R.ok(!bad.length && !odd && all.replace(/\u00A0/g, ' ').toLowerCase().includes(sentence.toLowerCase()), `${name}: “${sentence}”, and the rest is as it was`, [...bad, odd && `“${odd[0]}”`].filter(Boolean).join('\n     '));
    await p.context().close();
  }

  R.group('§4 · every fixed fact has its link and its day');
  const listed = [...readFileSync(join(dir, 'facts.ts'), 'utf8').matchAll(/^ {2}(\w+): \{ on: /gm)].map((m) => m[1]);
  // the file that says it, and not the front page of its repository
  const GITHUB = 'https://github.com/', PAPERS = `${GITHUB}brainchainz/Monero-Superbrain/blob/b1701aa4da37114cd58102bcc6f9568e169b2ae5/superbrainapps.md`;
  const LEADS = { apps: `${PAPERS}#the-suite-at-a-glance`, fee: `${PAPERS.replace('superbrainapps.md', 'brainchainz-monero-superbrain/umbrel-app.yml')}#L62-L63`, node: `${GITHUB}deverickapollo/umbrel-monero`, swap: `${GITHUB}brainchainz/eigenwallet-core`, alone: `${PAPERS}#5-monero-superstress-fcmp-stressnet` };
  const shown = await page.$$eval(`${PAGE} [data-fact]`, (els) => els.map((a) => {
    const t = a.nextElementSibling;
    return { id: a.dataset.fact, words: a.textContent.trim(), href: a.href, seen: !a.closest('[hidden]') && a.checkVisibility(), at: t?.tagName === 'TIME' && t.checkVisibility() ? t.dateTime : '', day: t?.textContent ?? '' };
  }));
  const bare = shown.filter((f) => f.href !== LEADS[f.id] || !f.seen || !/^\d{4}-\d{2}-\d{2}$/.test(f.at) || new Date(f.at) > new Date() || f.day !== day(f.at) || f.words.length < 6);
  R.ok(listed.length > 0 && shown.map((f) => f.id).sort().join() === [...listed].sort().join() && !bare.length, `all ${listed.length} of facts.ts stand on the page once, each with a day and with the link that bears it out (${shown.map((f) => f.id).join(', ')})`, JSON.stringify(bare));
  // the scene has no words, only the numbers of its geometry
  const rest = readdirSync(dir).filter((f) => /\.tsx?$/.test(f) && f !== 'facts.ts' && f !== 'scene.ts').map((f) => [f, readFileSync(join(dir, f), 'utf8')]);
  const dated = /\b(?:19|20)\d\d\b|\b\d{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b|\b\d+\.\d+\.\d+\b|\b\d[\d.]* (?:kB|MB|ms|minutes)\b/;
  const loose = rest.flatMap(([f, s]) => s.split('\n').filter((l) => dated.test(l.replace(/XMRIRISH-\d+-\d+/g, ''))).map((l) => `${f}: ${l.trim().slice(0, 90)}`));
  R.ok(rest.length >= 3 && !loose.length && dated.test('by 1 Jun') && dated.test('it takes 37 ms'), `no other file of the page has a day, a version, a size or a time typed into it (${rest.length} read)`, loose.join('\n     '));
  await page.context().close();

  R.group('§5 · every control, by keyboard alone and by touch alone, and what is read out');
  const COMMAND = 'xmrig -o umbrel.local:8888 -u "Rig Name" -p x', permissions = ['clipboard-read', 'clipboard-write'];
  /** What has the focus: whether it belongs to the page, what it is called, and whether it shows that it has it. */
  const here = (p) => p.evaluate((s) => { const e = document.activeElement, c = getComputedStyle(e); return { inside: !!e.closest(s), name: (e.labels?.[0]?.textContent ?? e.textContent).trim(), ring: c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 }; }, PAGE);
  const walk = await open(null), stops = [];
  for (let k = 0; k < 80; k++) { await walk.keyboard.press('Tab'); const at = await here(walk); if (at.inside) stops.push(at); else if (stops.length) break; }
  const all = await walk.$$eval(`${PAGE} :is(a, button, input)`, (els) => els.map((e) => (e.labels?.[0]?.textContent ?? e.textContent).trim())), dull = stops.filter((s) => !s.ring);
  R.ok(all.length >= 16 && stops.map((s) => s.name).join() === all.join() && !dull.length, `Tab goes to all ${all.length} links and controls of the page in their order, and each shows that it has the focus`, `${stops.length} stops, without a ring: ${dull.map((s) => s.name).join(' | ')}`);
  await walk.context().close();
  const hand = {
    async keyboard() {
      const p = await open(null, { permissions });
      const to = async (name) => { for (let k = 0; k < 60; k++) { await p.keyboard.press('Tab'); const at = await here(p); if (at.inside && at.name.startsWith(name)) return; } throw new Error(`Tab does not reach “${name}”`); };
      return { p, press: async (name) => { await to(name); await p.keyboard.press('Enter'); }, slide: async () => { await to('Storm'); await p.keyboard.press('End'); await p.keyboard.press('ArrowLeft'); } };
    },
    async touch() {
      const p = await open(null, { permissions, width: 390, hasTouch: true, isMobile: true });
      const at = (name) => p.locator(`${PAGE} button, ${PAGE} a`).filter({ hasText: new RegExp(`^${name}`) }).first();
      return { p, press: (name) => at(name).tap(), slide: async () => {
        await p.locator('#storm').scrollIntoViewIfNeeded();
        const b = await p.locator('#storm').boundingBox();
        await p.touchscreen.tap(b.x + b.width * 0.95, b.y + b.height / 2);
      } };
    },
  };
  for (const [by, make] of Object.entries(hand)) {
    const { p, press, slide } = await make();
    const told = [], live = (s) => p.$eval(`${PAGE} ${s}`, (e) => ({ said: e.textContent, loud: e.closest('[aria-live="polite"], [role="status"]') !== null }));
    for (const name of ['Superbrain', 'SuperPay', 'MoneroSpace', 'Superstress', 'SuperAtomic']) {
      await press(name);
      const pin = await live('.pin.app'), on = await p.$$eval(`${PAGE} .dock [aria-pressed="true"]`, (els) => els.map((e) => e.textContent).join());
      if (!pin.loud || !pin.said.startsWith(name) || on !== name) told.push(`${name}: pressed ${on}, “${pin.said.slice(0, 30)}”`);
    }
    R.ok(!told.length, `${by}: each of the five apps can be picked, its button is pressed, and its card is read out`, told.join(' | '));
    await press('Install them');
    const steps = await p.waitForFunction(() => { const r = document.querySelector('#install h2').getBoundingClientRect(); return r.top >= 0 && r.bottom < innerHeight; }, null, { timeout: 5000 }).then(() => true, () => false);
    // the shell round main cuts off what is too high, and a link can scroll it all the same: then the header is gone
    const shell = await p.evaluate(() => { let moved = 0; for (let e = document.querySelector('main').parentElement; e !== document.documentElement; e = e.parentElement) moved += e.scrollTop; return moved; });
    R.ok(steps && !shell && await p.evaluate(() => location.hash) === '#install', `${by}: “Install them” leads to the steps, and the site round the page stays where it is (${shell})`);
    await press('Copy');
    await p.waitForFunction((s) => document.querySelector(`${s} .ln [role="status"]`).textContent === 'Copied', PAGE);
    R.ok(await p.evaluate(() => navigator.clipboard.readText()) === COMMAND, `${by}: Copy puts the command on the clipboard, whole and without the prompt, and “Copied” is read out`);
    const before = await live('#explorer .tst');
    await slide();
    await p.waitForFunction((s) => document.querySelector(`${s} #explorer [role="status"]`).textContent !== '', PAGE);
    const after = await live('#explorer .tst'), news = await live('#explorer [role="status"]'), value = await p.$eval('#storm', (e) => [+e.value, e.getAttribute('aria-valuetext')]);
    const values = await p.$$eval('#explorer .tst b', (els) => els.map((e) => e.textContent));
    R.ok(value[0] >= 85 && value[1] === `${value[0]} of 100` && after.said !== before.said && news.loud && news.said.startsWith('More arrives than fits.') && values.every((v) => news.said.includes(v)), `${by}: the storm goes up to ${value[0]}, and the sentence and all five figures are read out`, news.said);
    await p.context().close();
  }

  // on a narrow screen the twelve blocks are wider than their box
  for (const [by, options, push] of [
    ['keyboard', {}, async (p) => {
      for (let k = 0; k < 60 && !await p.evaluate(() => document.activeElement.matches('#explorer [data-wide]')); k++) await p.keyboard.press('Tab');
      for (let k = 0; k < 16; k++) await p.keyboard.press('ArrowRight');
    }],
    ['touch', { hasTouch: true, isMobile: true }, async (p) => {
      const b = await p.locator('#explorer [data-wide]').boundingBox(), cdp = await p.context().newCDPSession(p);
      const finger = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: b.y + b.height / 2 }] });
      for (let k = 0; k < 4; k++) { await finger('touchStart', 330); for (let x = 315; x > 30; x -= 15) await finger('touchMove', x); await finger('touchEnd'); }
    }],
  ]) {
    const p = await open(null, { width: 390, ...options });
    await p.waitForFunction(() => { const e = document.querySelector('#explorer [data-wide]'); e.scrollIntoView({ block: 'center' }); return e.tabIndex === 0; }, null, { timeout: 5000 }).catch(() => {});
    await push(p);
    const end = await p.waitForFunction(() => { const e = document.querySelector('#explorer [data-wide]'); return e.scrollWidth - e.clientWidth > 300 && e.scrollLeft >= e.scrollWidth - e.clientWidth - 1; }, null, { timeout: 5000 }).then(() => true, () => false);
    const box = await p.$eval('#explorer [data-wide]', (e) => ({ is: `${e.getAttribute('role')} “${e.ariaLabel}”`, stop: e.getAttribute('tabindex'), at: Math.round(e.scrollLeft), of: e.scrollWidth - e.clientWidth, focus: e === document.activeElement, ring: getComputedStyle(e).outlineStyle !== 'none' }));
    R.ok(end && box.is === 'group “Twelve blocks side by side”' && box.stop === '0' && (by === 'touch' || (box.focus && box.ring)), `${by}: at 390 px the blocks can be pushed sideways to the oldest one, and their box has a name (${box.is})`, JSON.stringify(box));
    await p.context().close();
  }

  R.group('§6 · each app has its own place in the rack');
  for (const width of [1440, 390]) {
    const p = await open(null, { width }), dots = [];
    for (const k of APPS.keys()) { await p.locator(`${PAGE} .dock .seg button`).nth(k).click(); await quiet(p); dots.push(await p.$$eval(`${PAGE} .leads circle`, (els) => els.filter((e) => e.parentElement.style.display !== 'none').map((e) => [+e.getAttribute('cx'), +e.getAttribute('cy')]))); }
    // two of the three dots stay where they are, the third is the picked app's
    const same = (a, b) => a[0] === b[0] && a[1] === b[1], own = dots.map((d) => d.filter((x) => !dots.every((e) => e.some((y) => same(x, y)))));
    if (width > 900) R.ok(own.every((d) => d.length === 1) && own.every((d, k) => !k || d[0][1] > own[k - 1][0][1] + 20), `${width} px: the line from the card leads to five places, one under the other, in the order of the buttons (${own.map((d) => d[0]?.[1].toFixed(0)).join(', ')})`);
    else R.ok(await p.$eval(`${PAGE} .pin.app`, (e) => getComputedStyle(e).position === 'static' && e.checkVisibility()), `${width} px: the card stands under the picture and needs no line`);
    await p.context().close();
  }

  R.group('§7 · every word is there without a script');
  const each = (p) => p.$eval(PAGE, (root) => [...root.querySelectorAll('*')].filter((e) => !(e instanceof SVGElement) && e.checkVisibility()).flatMap((e) => [...e.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()).map((n) => n.data.replace(/\s+/g, ' ').trim())));
  for (const width of [1440, 390]) {
    const p = await open(null, { width }), dry = await (await browser.newContext({ viewport: { width, height: 900 }, javaScriptEnabled: false })).newPage();
    await dry.goto(BASE + HUB, { waitUntil: 'load' });
    const on = await each(p), without = await each(dry), lost = on.filter((w) => !without.includes(w));
    R.ok(on.length > 120 && !lost.length, `${width} px: all ${on.length} pieces of text`, lost.join(' | '));
    // a link works by itself. Whatever else takes the focus would do nothing
    const reached = [], links = await dry.$$eval(`${PAGE} a[href]`, (els) => els.length);
    for (let k = 0; k < 80; k++) { await dry.keyboard.press('Tab'); const at = await dry.evaluate((s) => { const e = document.activeElement; return e.closest(s) && `${e.matches('a[href]') ? '' : e.tagName}${e.textContent}`; }, PAGE); if (at) reached.push(at); else if (reached.length) break; }
    R.ok(reached.length === links && links > 10 && !reached.some((t) => /^(?:BUTTON|INPUT|DIV)/.test(t)), `${width} px: nothing takes the focus that would do nothing: Tab goes to the ${links} links and to no button, slider or box`, reached.join(' | '));
    await dry.locator(`${PAGE} .ln:has(.cp) code`).click();
    const picked = await dry.evaluate(() => getSelection().toString().trim()), plain = (e) => { const c = getComputedStyle(e); return c.boxShadow === 'none' && c.backgroundColor === 'rgba(0, 0, 0, 0)'; };
    const words = [await dry.$eval(`${PAGE} .cp`, plain), await dry.$eval(`${PAGE} .seg`, plain), ...await dry.$$eval(`${PAGE} .seg button`, (els) => els.map((e) => getComputedStyle(e).backgroundColor === 'rgba(0, 0, 0, 0)'))];
    R.ok(words.length === 7 && words.every(Boolean) && picked === COMMAND, `${width} px: the five names under the rack and “Copy” look like words and not like buttons, and one click picks the command, whole and without the prompt`, `${words} “${picked}”`);
    await p.context().close(); await dry.context().close();
  }

  R.group('§8 · a link to a place on the page, and Back');
  // from 769 px on main scrolls, below that the window
  const scrolled = (p, to) => p.evaluate((y) => { const e = innerWidth > 768 ? document.querySelector('main') : document.scrollingElement; if (y !== null) e.scrollTop = y; return Math.round(e.scrollTop); }, to ?? null);
  /** How far below the top of the screen the place stands, once it has been there for 12 frames. */
  const place = (p, id) => p.evaluate((s) => new Promise((done) => {
    let was = NaN, same = 0;
    (function look() { const now = Math.round(document.getElementById(s).getBoundingClientRect().top); same = now === was ? same + 1 : 0; was = now; if (same < 12) requestAnimationFrame(look); else done(now); })();
  }), id);
  const near = (a, b) => Math.abs(a - b) <= 1;
  for (const width of [1440, 390]) for (const late of [true, false]) {
    let let_go; const held = new Promise((done) => { let_go = done; }), p = await (await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })).newPage();
    await p.route('**/api/**', (route) => route.fulfill({ status: 503, body: '' }));
    if (late) await p.route('**/superstress-page-*.js', async (route) => { await held; await route.continue(); });
    await p.goto(BASE + HUB, { waitUntil: late ? 'domcontentloaded' : 'load' });
    if (!late) await quiet(p);
    const from = await scrolled(p, 300);
    await p.$eval(`${PAGE} .dock a[href="#install"]`, (a) => a.click());
    const first = await place(p, 'install'), early = await p.$eval(`${PAGE} .dock button`, (e) => !Object.keys(e).some((k) => k.startsWith('__react')));
    let_go();
    await quiet(p);
    const then = await place(p, 'install');
    await p.goBack({ waitUntil: 'commit' });
    await place(p, 'install');
    const back = await scrolled(p);
    R.ok(early === late && first >= 0 && first < 200 && near(first, then) && from === 300 && near(back, from), `${width} px, ${late ? 'before the script is there: the place is reached and stays where it is when the script comes' : 'with the script: the place is reached'} (${first}, ${then}), and Back leads to where the link was (${back} of ${from})`);
    await p.context().close();
  }
} catch (error) {
  R.ok(false, `the gate stopped: ${error.message}`, error.stack);
} finally {
  await browser.close();
}
process.exit(R.finish());
