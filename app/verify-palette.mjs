// verify-palette.mjs: the map behind "All pages", ⌘K and Ctrl K (src/nav/AllPages.tsx). e2e.
//
// Run: node scripts/serve-dist.mjs 4173 &   and then   node verify-palette.mjs
//
// What it holds the map to is the one list in src/nav/ia.ts. That the list itself is right is verify-ia's. What the Mempool does
// with a height or an id that the map gives it is verify-mm-insp's §17, with answers from a node.

import { readdirSync, readFileSync } from 'node:fs';
import { BASE, PHONE, launchChromium, makeReporter, coldBootOffBrowser } from './verify-lib.mjs';
import { oldPage } from './scripts/folders.mjs';
import { IA, PAGES } from './src/nav/ia.ts';
import { SIMULATORS } from './src/nav/simulators.ts';

const R = makeReporter('verify-palette');
const { browser } = await launchChromium();
await coldBootOffBrowser(browser);

const DESK = { viewport: { width: 1440, height: 900 } };
const HAND = { viewport: { width: 390, height: 844 }, deviceScaleFactor: PHONE.deviceScaleFactor, hasTouch: true, isMobile: true };
const same = (a, b, what) => { const [x, y] = [a, b].map((v) => JSON.stringify(v)); return R.ok(x === y, what, `got  ${x?.slice(0, 700)}\n     want ${y?.slice(0, 700)}`); };

/** Each part in a tab of its own. One that breaks off is a failure, what it had seen until then is said, and the others go on. */
const part = (title, on, path, look) => async () => {
  const ctx = await browser.newContext(on), page = await ctx.newPage(), log = [];
  page.setDefaultTimeout(10000);
  page.on('request', (r) => log.push(new URL(r.url()).pathname));
  const say = [() => R.group(`── ${title}`)]; // said together at the end, so the parts do not run into each other
  try {
    if (path) { await page.goto(BASE + path, { waitUntil: 'domcontentloaded' }); await alive(page); }
    await look(page, { ctx, log, same: (...a) => say.push(() => same(...a)), ok: (...a) => say.push(() => R.ok(...a)) });
  } catch (e) { say.push(() => R.ok(false, 'could be looked at to its end', String(e).slice(0, 500))); }
  finally { await ctx.close(); }
  return () => say.forEach((f) => f());
};
/** The foot shows the time once React has taken the page over, and the site listens for its keys from then on. */
const alive = (page) => page.waitForFunction(() => /UTC \d\d:\d\d/.test(document.querySelector('footer')?.textContent), null, { timeout: 20000 });

const button = (page) => page.getByRole('button', { name: /^All pages/ });
const map = (page) => page.getByRole('dialog', { name: 'All pages' });
const field = (page) => map(page).getByRole('textbox', { name: 'Where to?' });
/** Once nothing in the map moves any more. */
const still = (page) => page.waitForFunction(() => document.querySelector('[role="dialog"]')?.parentElement.getAnimations({ subtree: true }).length === 0, null, { timeout: 8000 }).catch(() => {});
const opened = async (page) => { await button(page).click(); await map(page).waitFor(); await still(page); };
/** Until no dialog is there, or not in time: then it is put away, and false. */
const gone = (page) => page.waitForFunction(() => !document.querySelector('[role="dialog"]'), null, { timeout: 8000 }).then(() => true, async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(400); return false; });
const at = (page) => page.evaluate(() => location.pathname + location.search);
/** What the map shows for these words: the page that Enter opens, those that light up, and the line under the field. */
const asked = async (page, typed) => {
  await field(page).fill(typed);
  return map(page).evaluate((e) => ({
    top: e.querySelector('.is-top b')?.textContent ?? null,
    lit: [...e.querySelectorAll('.is-hit b')].map((x) => x.textContent),
    more: [...e.querySelectorAll('[role="status"] > :not(.sr-only)')].map((x) => [x.textContent, x.getAttribute('href')].filter(Boolean)),
  }));
};

/** Whether it has its styles, and what has the focus. */
const whole = (page) => map(page).evaluate((e) => [getComputedStyle(e.querySelector('.ap-words')).display, document.activeElement.getAttribute('aria-label')]);
/** What the window keeps. */
const kept = (page) => page.evaluate(() => Object.keys(sessionStorage));

const parts = [
  part('§1 · it opens, keeps the focus inside, and gives it back', DESK, '/monero/attacks', async (page, { same, ok }) => {
    const dialogs = () => page.locator('[role="dialog"]').count(), focus = () => page.evaluate(() => document.activeElement.getAttribute('aria-label') ?? document.activeElement.textContent);
    const seen = [await dialogs()];
    await opened(page);
    seen.push(await dialogs(), await focus());
    same(seen, [0, 1, 'Where to?'], 'no dialog is there before; a press on "All pages" opens one with that name, and "Where to?" has the focus');
    const keys = [];
    for (const key of ['Control+k', 'Control+k', 'Meta+k', 'Control+Shift+K', 'Escape', 'Meta+k']) {
      const open = await dialogs();
      await page.keyboard.press(key);
      if (key !== 'Escape' && !open) { await map(page).waitFor({ timeout: 3000 }).catch(() => {}); keys.push(await dialogs()); } else keys.push(await gone(page) ? 0 : 1);
    }
    same(keys, [0, 1, 0, 1, 0, 1], 'Ctrl K and ⌘K open and close it, with Shift too, and Escape closes it');
    await page.keyboard.press('Escape');
    await gone(page);
    const back = [];
    for (const shut of [() => page.keyboard.press('Escape'), () => map(page).getByRole('button', { name: 'Close' }).click(), () => page.mouse.click(8, 450)]) {
      await opened(page);
      await shut();
      back.push(await gone(page) && await focus());
    }
    ok(back.every((x) => x && x.startsWith('All pages')), 'closed with Escape, with "Close" or by a press beside the pages, it gives the focus back to "All pages"', back.join(' | '));
    await opened(page);
    const inside = () => page.evaluate(() => [!!document.activeElement.closest('[role="dialog"]'), document.activeElement.getAttribute('aria-label') ?? document.activeElement.value ?? document.activeElement.textContent]);
    await page.keyboard.press('Shift+Tab');
    const round = [await inside()];
    await page.keyboard.press('Tab');
    round.push(await inside());
    let stops = 0;
    for (let i = 0; i < 80; i++) { await page.keyboard.press('Tab'); stops++; const [there, what] = await inside(); if (!there || what === 'Where to?') break; }
    same([round, stops, await inside()], [[[true, 'classic'], [true, 'Where to?']], PAGES.length + 3, [true, 'Where to?']], `the Tab key goes round inside: the field, "Close", ${PAGES.length} pages, the chosen colour, and the field again`);
    await map(page).locator('h3').first().click(); // plain text, so the dialog itself gets the focus
    const from = await page.evaluate(() => document.activeElement.getAttribute('role'));
    await page.keyboard.press('Shift+Tab');
    same([from, await inside()], ['dialog', [true, 'classic']], 'after a press on plain text, too, Shift Tab stays inside');
    await page.keyboard.type('node');
    same([await focus(), await field(page).inputValue()], ['Where to?', 'node'], 'wherever the focus is in it, what is typed goes into the field');
  }),
  part('§1 · on a phone it leaves the page where it is, and Back closes it', HAND, '/about/terms', async (page, { same }) => {
    const where = () => page.evaluate(() => [location.pathname, document.activeElement.id || document.activeElement.className]);
    const arrived = (path) => page.waitForFunction((p) => location.pathname === p && document.activeElement.id === 'main', path);
    await page.locator('.n-bar a', { hasText: 'Take part' }).tap();
    await arrived('/operate/node');
    const stays = [];
    for (const shut of [() => page.keyboard.press('Escape'), () => map(page).getByRole('button', { name: 'Close' }).tap()]) {
      await page.evaluate(() => scrollTo(0, 900));
      await page.waitForFunction(() => scrollY === 900);
      await opened(page);
      await shut();
      stays.push(await gone(page) && await page.evaluate(() => scrollY));
    }
    same(stays, [900, 900], 'closed with Escape or with "Close", it leaves the page where the reader was in it');
    await opened(page);
    await page.goBack();
    const shut = await gone(page);
    await arrived('/about/terms').catch(() => {});
    same([shut, await where()], [true, ['/about/terms', 'main']], 'Back closes it, and the page before is there with the focus');
  }),
  ...(oldPage('/operate/peers', '§1: Ctrl K does not open the map over a dialog that this page has open', R) ? [part('§1 · it leaves another dialog and another field alone', DESK, '/operate/peers', async (page, { same }) => {
    await page.locator('button', { hasText: 'our brief' }).first().click();
    await page.locator('[role="dialog"]').waitFor();
    await page.keyboard.press('Control+k');
    await page.waitForTimeout(300);
    const over = await page.locator('[role="dialog"]').count() + await map(page).count();
    await page.keyboard.press('Escape');
    await gone(page);
    await page.evaluate(() => { document.body.append(Object.assign(document.createElement('input'), { id: 'other' })); document.getElementById('other').focus(); });
    await page.keyboard.press('Control+k');
    await page.waitForTimeout(300);
    const typing = await page.locator('[role="dialog"]').count();
    await gone(page);
    await page.evaluate(() => document.getElementById('other').remove());
    await page.keyboard.press('Control+k');
    await map(page).waitFor({ timeout: 3000 }).catch(() => {});
    same([over, typing, await map(page).count()], [1, 0, 1], 'Ctrl K opens nothing over an open dialog, and nothing while another field has the focus, but does once that is gone');
  })] : []),
  // its button sends Ctrl K, because the page does not know who opens the list
  ...[['the mouse', DESK, (b) => b.click()], ['a key', DESK, (b) => b.press('Enter')], ['a finger', HAND, (b) => b.tap()]].map(([by, on, press]) => part(`§1 · the 404 page has a button of its own for it, pressed with ${by}`, on, '/no/such/page', async (page, { same }) => {
    const own = page.locator('[data-route-404] button'), label = () => page.evaluate(() => document.activeElement.getAttribute('aria-label'));
    await press(own);
    await map(page).waitFor();
    const open = await label();
    await page.keyboard.press('Escape');
    same([open, await gone(page), await own.evaluate((e) => e === document.activeElement)], ['Where to?', true, true], 'it opens the map, with the focus in "Where to?", and has the focus again when that is closed');
  })),
  part('§2 · all pages, and the one that is open', DESK, '/monero/attacks', async (page, { same, ok }) => {
    await opened(page);
    const shown = () => map(page).evaluate((e) => [...e.querySelectorAll('section')].map((s) => [s.querySelector('h3').textContent, s.querySelector('p').textContent, [...s.querySelectorAll('a')].map((a) => [a.querySelector('b').textContent, a.querySelector('small').textContent, a.getAttribute('href'), a.querySelector('img').getAttribute('src')])]));
    same(await shown(), IA.map((s) => [s.label, s.blurb, s.cols.flatMap((c) => c.items).map((x) => [x.l, x.line, x.p, `/nav/th-${x.id}.webp`])]), `${PAGES.length} pages stand under their ${IA.length} words, in the order of the list, each with its name, its line, its address and its picture`);
    await page.waitForFunction(() => [...document.querySelectorAll('[role="dialog"] img')].every((i) => i.complete));
    const bad = await map(page).evaluate((e) => [...e.querySelectorAll('img')].filter((i) => i.naturalWidth !== 186 || i.naturalHeight !== 132 || i.alt !== '').map((i) => i.src));
    ok(bad.length === 0, 'every picture is there', bad.join(' '));
    const open = [];
    for (const path of ['/monero/attacks', '/learn/sim?p=decoy', '/live/mempool/tx/abc', '/monero', '/']) {
      if (path !== '/monero/attacks') { await page.goto(BASE + path, { waitUntil: 'domcontentloaded' }); await alive(page); await page.keyboard.press('Control+k'); await map(page).waitFor(); }
      open.push(await map(page).evaluate((e) => [...e.querySelectorAll('[aria-current]')].map((a) => `${a.getAttribute('aria-current')} ${a.querySelector('b').textContent}`)));
    }
    same(open, [['page Attacks'], ['page Simulators'], ['page Mempool'], ['page Overview'], []], 'the open page is marked, on a simulator\'s page Simulators, and on Home none');
  }),
  ...[
    [['node', 'Node'], ['fee', 'Network'], ['price', 'Markets'], ['mine', 'Mine']],
    [['law', 'Legality'], ['fork', 'The upgrade'], ['satoshi', 'Quotes'], ['donate', 'Mission']],
    [['privacy', 'Overview'], ['seraphis', 'Seraphis'], ['view key', 'Carrot'], ['  MarKets ', 'Markets'], ['home', 'Home']],
  ].map((words) => part(`§3 · Enter opens ${words.map(([, name]) => name).join(', ')}`, DESK, '/about/terms', async (page, { same }) => {
    const got = [];
    for (const [typed] of words) {
      await opened(page);
      const { top, more } = await asked(page, typed), says = await map(page).evaluate((e) => e.querySelector('[role="status"] .sr-only')?.textContent ?? null);
      await page.keyboard.press('Enter');
      const shut = await gone(page);
      if (shut) await page.waitForFunction(() => document.activeElement?.id === 'main', null, { timeout: 5000 }).catch(() => {});
      got.push([typed, top ?? more[0]?.[0], says, shut, await at(page), await page.evaluate(() => document.activeElement.id)]);
    }
    same(got, words.map(([typed, name]) => { const p = PAGES.find((x) => x.l === name); return [typed, p ? name : 'Home where the line begins', `Enter opens ${name}.`, true, p?.p ?? '/', 'main']; }), `${words.map(([typed, name]) => `"${typed.trim()}" ${name}`).join(' · ')}: said before, the map closes, and the page has the focus`);
  })),
  part('§3 · what lights up, and the line under the field', DESK, '/', async (page, { same, ok }) => {
    await opened(page);
    const none = await asked(page, ''), HINT = 'Type a word, a block’s height or a payment’s id.', NOTHING = 'Nothing here has that name. Try fee, node, price or ring.';
    const all = await map(page).evaluate((e) => [...e.querySelectorAll('.ap-words b')].every((b) => getComputedStyle(b).color === getComputedStyle(e.querySelector('h3')).color));
    same([none, all], [{ top: null, lit: [], more: [[HINT]] }, true], 'with nothing typed no page is dimmed, and the line says what can be typed');
    const node = await asked(page, 'node');
    const dims = await page.waitForFunction(() => [...document.querySelectorAll('[role="dialog"] .ap-words a')].every((a) => { const o = Number(getComputedStyle(a.querySelector('img')).opacity); return a.classList.contains('is-hit') ? o === 1 : o < 0.5; }), null, { timeout: 8000 }).then(() => true, () => false);
    same([node.top, node.lit, dims], ['Node', ['Network', 'Cuprate', 'Node'], true], '"node" lights up three pages and dims the others, and the one whose name begins with it comes first');
    const nothing = [await asked(page, 'zzz'), await asked(page, '?!'), await asked(page, 'indigo')], proposed = [];
    for (const x of ['fee', 'node', 'price', 'ring']) proposed.push((await asked(page, x)).lit.length > 0);
    same([nothing, proposed], [Array(3).fill({ top: null, lit: [], more: [[NOTHING]] }), [true, true, true, true]], 'a word that fits nothing says so, and the four that it proposes find something. A colour is not found');
    await asked(page, 'zzz');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    same([await map(page).count(), await at(page)], [1, '/'], '…and Enter does nothing then');
    const decoy = await asked(page, 'decoy'), sims = await asked(page, 'sim'), wrong = [];
    same([decoy.more[0], sims.top, sims.more.length, sims.more[6]], [['Time tide Decoy selection', '/learn/sim?p=decoy'], 'Simulators', 7, [`and ${SIMULATORS.length - 6} more simulators`]], '"decoy" shows Time tide, the simulator of that. "sim" shows the page, six simulators, and how many more there are');
    for (const { id, name, what } of SIMULATORS) for (const typed of [name, what]) { const { more } = await asked(page, typed); if (!more.some(([, href]) => href === `/learn/sim?p=${id}`)) wrong.push(`${typed}: ${JSON.stringify(more)}`); }
    ok(wrong.length === 0, `each of the ${SIMULATORS.length} simulators is found by both of its names`, wrong.slice(0, 4).join(' | '));
    await asked(page, 'Time tide');
    await page.keyboard.press('Enter');
    await gone(page);
    await page.waitForFunction(() => location.search, null, { timeout: 5000 }).catch(() => {});
    same(await at(page), '/learn/sim?p=decoy', 'and Enter opens it when no page has that name');
  }),
  part('§4 · a block by its height, and an id that is kept nowhere', DESK, '/learn?k=v', async (page, { same }) => {
    /** Where the site or the browser keeps this id: addresses, history, stores, attributes. */
    const kept = (id) => page.evaluate(async (id) => {
      const has = (s) => String(s).toLowerCase().includes(id.slice(0, 16).toLowerCase()), where = { address: location.href, state: JSON.stringify(history.state), history: navigation.entries().map((e) => e.url + JSON.stringify(e.getState() ?? null)).join(' '), title: document.title, name: window.name, cookie: document.cookie, local: JSON.stringify({ ...localStorage }), session: JSON.stringify({ ...sessionStorage }), databases: JSON.stringify(await indexedDB.databases()), caches: String(await caches.keys()) };
      for (const e of document.querySelectorAll('*')) for (const a of e.attributes) where[`${e.localName}[${a.name}]`] = `${where[`${e.localName}[${a.name}]`] ?? ''} ${a.value}`;
      return Object.keys(where).filter((k) => has(where[k]));
    }, id);
    const blocks = [];
    for (const typed of ['3836454', '# 3,836,454']) {
      await page.goto(BASE + '/learn?k=v', { waitUntil: 'domcontentloaded' });
      await alive(page);
      await opened(page);
      const { more } = await asked(page, typed), first = await map(page).locator('[role="status"] > :first-child').evaluate((e) => [e.localName, e.className.includes('is-first')]);
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => location.pathname === '/live/mempool', null, { timeout: 8000 }).catch(() => {});
      blocks.push([more, first, await at(page)]);
    }
    const BLOCK = [[['Block 3,836,454 opens in the Mempool', '/live/mempool?block=3836454']], ['a', true], '/live/mempool?block=3836454'];
    same(blocks, [BLOCK, BLOCK], 'a height, with or without its marks, is a block, and Enter opens it by its address');
    const ID = '3F'.repeat(32), got = [];
    // it tells an id that is kept from one that is not
    await page.evaluate((id) => { document.body.dataset.test = id; }, ID);
    got.push(await kept(ID));
    await page.evaluate(() => { delete document.body.dataset.test; });
    /** The caches and databases there are. The site needs none, and one could hold anything. */
    const stores = () => page.evaluate(async () => [...await caches.keys(), ...(await indexedDB.databases()).map((d) => d.name)]);
    for (const take of [() => page.keyboard.press('Enter'), () => map(page).getByRole('button', { name: /^Payment or block/ }).click()]) {
      await page.goto(BASE + '/learn?k=v', { waitUntil: 'domcontentloaded' });
      await alive(page);
      await opened(page);
      const { more } = await asked(page, ` ${ID} `), tag = await map(page).locator('[role="status"] > :first-child').evaluate((e) => e.localName), typed = await kept(ID);
      // until the lookup was answered: what is written down late counts as well
      await Promise.all([page.waitForResponse((r) => r.url().toLowerCase().endsWith(`/${ID.toLowerCase()}`), { timeout: 20000 }).then((r) => r.finished()), take()]);
      await page.waitForFunction(() => location.pathname === '/live/mempool' && document.querySelector('[data-mm-heading]'), null, { timeout: 15000 }).catch(() => {});
      got.push([more, tag, typed, await at(page), await page.evaluate(() => navigation.entries().slice(-2).map((e) => new URL(e.url).pathname + new URL(e.url).search)), await kept(ID), await stores()]);
    }
    const TAKEN = [[[`Payment or block ${ID.slice(0, 8)}… opens in the Mempool, and stays out of the address`]], 'button', [], '/live/mempool', ['/learn?k=v', '/live/mempool'], [], []];
    same(got, [['body[data-test]'], TAKEN, TAKEN], 'an id of 64 characters opens in the Mempool, with Enter and with a press. It is in no address, no history entry, no store and no attribute, neither while it stands in the field nor afterwards, and there is no cache and no database');
  }),
  part('§5 · the colours', DESK, null, async (page, { ctx, same, ok }) => {
    const theme = (page) => page.evaluate(() => document.documentElement.dataset.theme), KEY = 'xmri.theme';
    /** The colour of a page for a reader whose store holds this: with scripts off, before the site's own script runs, and once it has. */
    const colour = async (held, js = true, bundle = true) => {
      const c = await browser.newContext({ ...DESK, javaScriptEnabled: js }), p = await c.newPage();
      if (!bundle) await p.route('**/assets/*.js', (r) => r.abort());
      if (js && held !== undefined) await p.addInitScript(([k, v]) => localStorage.setItem(k, v), [KEY, held]);
      await p.goto(BASE + '/about/terms', { waitUntil: 'domcontentloaded' });
      if (js && bundle) await alive(p);
      const is = js ? await theme(p) : (await p.content()).match(/<html[^>]* data-theme="(\w+)"/)?.[1];
      await c.close();
      return is;
    };
    const none = await Promise.all([colour(undefined, false), colour(undefined, true, false), colour(undefined), colour('sepia', true, false), colour('sepia')]);
    same(none, Array(5).fill('classic'), 'who has not chosen gets Classic: with scripts off, before the site\'s script, and after it; and so does a store that holds none of the three');
    const v6 = await Promise.all(['indigo', 'phosphor'].flatMap((x) => [colour(x, true, false), colour(x)]));
    same(v6, ['indigo', 'indigo', 'phosphor', 'phosphor'], 'one that V6 has stored still counts, before the site\'s script and after it');
    await page.goto(BASE + '/monero/attacks', { waitUntil: 'domcontentloaded' });
    await alive(page);
    await opened(page);
    const boxes = () => map(page).evaluate((e) => [...e.querySelectorAll('input[type="radio"]')].map((i) => `${i.closest('label').textContent}${i.checked ? ' *' : ''}`));
    const look = () => map(page).evaluate((e) => { const c = (q, k) => getComputedStyle(e.querySelector(q))[k]; return { words: c('h3', 'color') + c('fieldset', 'borderTopColor'), pictures: [...e.querySelectorAll('img')].map((i) => { const s = getComputedStyle(i); return s.filter + s.opacity + s.mixBlendMode; }).join() + c('[aria-current] b', 'color') }; });
    const seen = [], looks = [];
    for (const name of ['Indigo', 'Classic', 'Phosphor']) {
      await map(page).getByText(name, { exact: true }).click();
      await page.waitForFunction((t) => document.documentElement.dataset.theme === t, name.toLowerCase(), { timeout: 3000 }).catch(() => {});
      await page.waitForFunction(() => !document.documentElement.dataset.vt).catch(() => {});
      seen.push([await theme(page), await boxes(), await page.evaluate((k) => localStorage.getItem(k), KEY)]);
      looks.push(await look());
    }
    const BOXES = (x) => ['Classic', 'Indigo', 'Phosphor'].map((n) => (n === x ? `${n} *` : n));
    same(seen, [['indigo', BOXES('Indigo'), 'indigo'], ['classic', BOXES('Classic'), 'classic'], ['phosphor', BOXES('Phosphor'), 'phosphor']], 'three buttons at the map\'s foot, one of them chosen; a press changes the site\'s colours and is stored');
    same([new Set(looks.map((x) => x.words)).size, new Set(looks.map((x) => x.pictures)).size], [3, 1], 'they change words and lines, and neither a picture nor the colour of a page');
    await page.route('**/assets/*.js', (r) => r.abort());
    await page.reload({ waitUntil: 'domcontentloaded' });
    same(await theme(page), 'phosphor', 'what was chosen stands after a reload before the site\'s script has run');
    // by the word and not by the call, because a file can give the setter another name or hand it on. In comments too: a pattern
    // that takes those out takes code with them, from the first "/*" in a text on
    const files = readdirSync('src', { recursive: true }).filter((f) => /\.tsx?$/.test(f)).map((f) => [f, readFileSync(`src/${f}`, 'utf8')]), from = (rx) => files.filter(([, code]) => rx.test(code)).map(([f]) => f).sort(), HOME = 'design/VisualContext.tsx';
    same([from(/\bsetTheme\b/), from(/setAttribute\(\s*["'`]data-theme|dataset\.theme\s*=[^=]/), from(/["'`]xmri\.theme/)], [[HOME, 'nav/AllPages.tsx'], [HOME], [HOME]], 'and nothing else offers a colour: beside the file that sets and stores it only the map knows the setter');
  }),
  part('§6 · on a phone', HAND, '/monero/attacks', async (page, { same, ok }) => {
    await opened(page);
    const state = () => map(page).evaluate((e) => {
      const seen = (x) => x.checkVisibility(), on = [...e.querySelectorAll('.ap-words a')].filter(seen), veil = e.parentElement;
      const small = [...e.querySelectorAll('a, button, label, input[type="text"]')].filter(seen).filter((x) => { const r = x.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map((x) => x.textContent || 'the field');
      return { on: on.map((a) => a.querySelector('b').textContent), words: [...e.querySelectorAll('h3')].filter(seen).map((x) => x.textContent), small, over: veil.scrollWidth - veil.clientWidth };
    });
    const got = {};
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      for (const typed of ['', 'node', '3836454', '3f'.repeat(32), 'sim', 'zzz']) { await field(page).fill(typed); got[`${width} ${typed.slice(0, 8)}`] = await state(); }
    }
    const all = Object.values(got);
    same([[...new Set(all.flatMap((x) => x.small))], all.filter((x) => x.over > 0).length], [[], 0], 'at 390 and 320 px every target has 44 px, and nothing runs off the side, whatever is typed');
    same([got['390 '].on.length, got['390 '].words.length, got['390 node'].on, got['390 node'].words, got['390 zzz'].on, got['390 zzz'].words], [PAGES.length, IA.length, ['Network', 'Cuprate', 'Node'], ['Live', 'Updates', 'Take part'], [], []], 'with nothing typed all pages are there, and then only what was found, under its words');
    await page.setViewportSize(HAND.viewport);
    const low = [];
    for (const typed of ['node', 'simulator', 'view key', ...'abcdefghijklmnopqrstuvwxyz']) {
      await field(page).fill(typed);
      const [first, end] = await map(page).evaluate((e) => {
        const [[box, a] = []] = [...e.querySelectorAll('.ap-words a')].filter((x) => x.checkVisibility()).map((x) => [x.getBoundingClientRect(), x]).sort(([x], [y]) => x.top - y.top);
        return a ? [a.matches('.is-top'), box.bottom] : [!e.querySelector('.is-top'), 0];
      });
      if (!first || end > HAND.viewport.height / 2) low.push(`${typed} ${Math.round(end)}`);
    }
    same(low, [], 'for "node", "simulator", "view key" and each letter the page that Enter opens stands first, and in the upper half of the window, which the keyboard leaves free');
    await page.keyboard.press('Escape');
    await gone(page);
    await opened(page);
    const now = () => page.evaluate(() => [document.activeElement.getAttribute('aria-label'), document.querySelector('[role="dialog"]').parentElement.scrollTop > 0]);
    const first = await now(), finger = await page.context().newCDPSession(page);
    const touch = (type, ...ys) => finger.send('Input.dispatchTouchEvent', { type, touchPoints: ys.map((y) => ({ x: 150, y })) });
    await touch('touchStart', 700);
    for (let y = 680; y >= 400; y -= 40) await touch('touchMove', y);
    await touch('touchEnd');
    await page.waitForFunction(() => document.querySelector('[role="dialog"]').parentElement.scrollTop > 0, null, { timeout: 3000 }).catch(() => {});
    same([first, await now()], [['Where to?', false], [null, true]], 'here too the field has the focus, and the map begins at its top. Pulled at, the map moves and the field lets the focus go, and with it the keyboard that covers the pages');
  }),
  part('§6 · the first press on a phone, with its script still on its way', HAND, '/about/terms', async (page, { same }) => {
    let come;
    const held = new Promise((done) => { come = done; });
    await page.route('**/assets/AllPages-*.js', async (r) => { await held; await r.continue(); });
    // at the window the press comes last, after React
    await page.evaluate(() => window.addEventListener('click', () => { window.within = [document.activeElement.tagName, document.activeElement.ariaLabel]; }, { once: true }));
    await button(page).tap();
    const within = await page.evaluate(() => window.within);
    come();
    await map(page).waitFor();
    await still(page);
    const there = [await whole(page), await page.locator('.n-hold').count()];
    await map(page).getByRole('button', { name: 'Close' }).tap();
    await gone(page);
    same([within, there, await page.evaluate(() => document.activeElement.matches('button.n-all'))], [['INPUT', 'Where to?'], [['grid', 'Where to?'], 0], true], 'before the press is over a field has the focus, because Safari brings the keyboard for nothing that comes later. The field of the map takes it over, nothing else is left of the first one, and at the end the button has the focus');
  }),
  ...['classic', 'indigo', 'phosphor'].map((theme) => part(`§6 · it can be read, ${theme}`, DESK, null, async (page, { ok }) => {
    await page.addInitScript((t) => localStorage.setItem('xmri.theme', t), theme);
    await page.goto(BASE + '/monero/attacks', { waitUntil: 'domcontentloaded' });
    await alive(page);
    await opened(page);
    let n = 0;
    const bad = [];
    for (const typed of ['', 'node', '3836454']) {
      await field(page).fill(typed);
      const [count, ill] = await map(page).evaluate((e) => {
        const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
        /** These colours one over the other, as the eye gets them. */
        const mixed = (...cs) => { ctx.clearRect(0, 0, 1, 1); for (const c of cs) { ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); } return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
        const lum = (c) => c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
        const out = [], walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
        let n = 0;
        for (let t; (t = walk.nextNode()); ) {
          const p = t.parentElement;
          if (!t.data.trim() || p.closest('.sr-only') || !p.checkVisibility()) continue;
          n++;
          const s = getComputedStyle(p), grounds = [];
          for (let x = p; x; x = x.parentElement) grounds.unshift(getComputedStyle(x).backgroundColor);
          // what lies behind the map is at worst white
          const back = ['#fff', ...grounds.slice(grounds.length - [...function* () { for (let x = p; x && x !== e.parentElement.parentElement; x = x.parentElement) yield x; }()].length)];
          const [a, b] = [lum(mixed(...back, s.color)), lum(mixed(...back))], ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), size = parseFloat(s.fontSize);
          if (size < 12 || ratio < (size >= 24 ? 3 : 4.5)) out.push(`"${t.data.trim().slice(0, 24)}" ${size}px ${ratio.toFixed(2)}`);
        }
        return [n, out];
      });
      n += count; bad.push(...ill);
    }
    ok(n > 200 && bad.length === 0, `${n} texts are 12 px or larger and at least 4.5 to 1, with nothing typed, with a word and with a height`, bad.slice(0, 5).join(' | '));
  })),
  part('§7 · what is fetched when', DESK, '/monero/attacks', async (page, { log, same }) => {
    const of = () => [log.filter((p) => /\/AllPages-.*\.js$/.test(p)).length, log.filter((p) => p.startsWith('/nav/')).length];
    await page.waitForLoadState('load');
    await page.waitForTimeout(500);
    const before = of();
    await opened(page);
    await page.waitForFunction(() => [...document.querySelectorAll('[role="dialog"] img')].every((i) => i.complete));
    same([before, of()], [[0, 0], [1, PAGES.length]], `neither the map's script nor a picture of it is fetched before it is asked for. Then its script and ${PAGES.length} pictures are, once`);
  }),
  ...[['script', '**/assets/AllPages-*.js'], ['stylesheet', '**/assets/AllPages-*.css']].map(([what, file]) => part(`§7 · its ${what} cannot be had at first`, DESK, '/monero/attacks', async (page, { log, same }) => {
    const loads = () => log.filter((p) => p === '/monero/attacks').length;
    await page.route(file, (r) => (loads() > 1 ? r.continue() : r.abort()));
    await button(page).click();
    await map(page).waitFor({ timeout: 15000 });
    await still(page);
    same([await whole(page), loads(), await kept(page)], [['grid', 'Where to?'], 2, []], 'the page is loaded anew, once, and then the map opens by itself and is whole');
  })),
  part('§7 · its script cannot be had for longer', DESK, '/monero/attacks', async (page, { log, same }) => {
    let down = true;
    await page.route('**/assets/AllPages-*.js', (r) => (down ? r.abort() : r.continue()));
    const loads = () => log.filter((p) => p === '/monero/attacks').length, title = () => page.locator('h1').innerText(), was = await title(), got = [];
    for (let n = 0; n < 2; n++) {
      const before = loads(), failed = page.waitForEvent('requestfailed', { predicate: (r) => loads() > before && r.url().includes('/AllPages-'), timeout: 15000 });
      await button(page).click();
      await failed;
      await alive(page);
      await page.waitForFunction(() => !sessionStorage.length, null, { timeout: 5000 }).catch(() => {}); // it has given up
      await page.waitForTimeout(500); // that it does not begin again is no state one could wait for
      got.push([loads() - before, await map(page).count(), await title() === was]);
    }
    down = false;
    await button(page).click();
    await map(page).waitFor({ timeout: 15000 });
    await still(page);
    same([got, await whole(page)], [[[1, 0, true], [1, 0, true]], ['grid', 'Where to?']], 'each press loads the page anew once, and it stays. As soon as the script can be had the next press opens the map');
  }),
  // The second press of a double click can come in the very moment in which the map does. That moment is long on a slow machine.
  part('§7 · a press in the map as soon as it is there', DESK, '/monero/attacks', async (page, { same }) => {
    await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 6 });
    await page.evaluate(() => {
      new MutationObserver((_, watch) => {
        const indigo = document.querySelector('.ap-colours [value="indigo"]');
        if (indigo) { watch.disconnect(); indigo.click(); window.pressed = true; }
      }).observe(document.body, { childList: true, subtree: true });
      document.querySelector('button.n-all').click();
    });
    await page.waitForFunction(() => window.pressed, null, { timeout: 15000 });
    await still(page);
    same([await page.evaluate(() => document.documentElement.dataset.theme), await map(page).count()], ['indigo', 1], 'it counts, and the map stays');
  }),
  // The reader goes on before the map is there. What is held back comes after that.
  ...[['its script is on its way', '**/assets/AllPages-*.js'], ['its script cannot be had and the site is asked whether it answers', `${BASE}/robots.txt`], ['its script cannot be had and the page is being loaded anew', `${BASE}/monero/attacks`]].flatMap(([when, what], n) => [['another word', HAND], ['Escape', DESK]].map(([how, on]) => part(`§7 · ${how} while ${when}`, on, '/monero/attacks', async (page, { same }) => {
    let come;
    const held = new Promise((done) => { come = done; });
    if (n) await page.route('**/assets/AllPages-*.js', (r) => r.abort());
    await page.route(what, async (r) => { await held; await r.continue().catch(() => {}); });
    // asked for now, because Playwright's questions wait for a page that is on its way
    const word = await page.locator('.n-bar a, .n-words a').filter({ hasText: 'Explore', visible: true }).boundingBox();
    await page.evaluate(() => { window.first = true; });
    await Promise.all([page.waitForRequest(what), button(page).click()]);
    if (how === 'Escape') await page.keyboard.press('Escape');
    else { await page.touchscreen.tap(word.x + word.width / 2, word.y + word.height / 2); await page.waitForURL('**/learn'); }
    come();
    await page.waitForTimeout(700); // that nothing comes is no state one could wait for
    same(await page.evaluate(() => [window.first, location.pathname, document.querySelectorAll('[role="dialog"], .n-hold').length, sessionStorage.length]), [true, how === 'Escape' ? '/monero/attacks' : '/learn', 0, 0], `the reader ${how === 'Escape' ? 'stays on this page' : 'goes to the other page and stays there'}, and no map comes unasked`);
  }))),
  ...Object.entries({ DESK, HAND }).map(([name, on]) => part(`§7 · without a connection, ${name === 'HAND' ? 'on a phone' : 'at 1440 px'}`, on, '/monero/attacks', async (page, { log, same }) => {
    await page.context().setOffline(true);
    const failed = page.waitForEvent('requestfailed', { predicate: (r) => r.url().endsWith('/robots.txt'), timeout: 5000 }).catch(() => {});
    await button(page).click();
    await failed;
    await page.waitForTimeout(300); // that nothing comes is no state one could wait for
    const without = [await map(page).count(), log.filter((p) => p === '/monero/attacks').length, await page.evaluate(() => [document.activeElement.className, document.querySelectorAll('.n-hold').length])];
    await page.context().setOffline(false);
    await button(page).click();
    await map(page).waitFor({ timeout: 15000 });
    await still(page);
    same([without, await whole(page)], [[0, 1, ['n-btn n-all', 0]], ['grid', 'Where to?']], 'the page stays, nothing opens, and the button has the focus. Once there is one again the next press opens the map, whole');
  })),
  part('§7 · with reduced motion', { ...DESK, reducedMotion: 'reduce' }, '/monero/attacks', async (page, { same }) => {
    await opened(page);
    await field(page).fill('node');
    const moving = await map(page).evaluate((e) => e.parentElement.getAnimations({ subtree: true }).length);
    await page.keyboard.press('Escape');
    await gone(page);
    same(moving, 0, 'it opens, finds and closes, and nothing in it moves');
  }),
];

// a few at a time: each is a tab of its own
const queue = parts.map((run, i) => ({ run, i })), said = [];
await Promise.all(Array.from({ length: 4 }, async () => { for (let next; (next = queue.shift()); ) said[next.i] = await next.run(); }));
said.forEach((f) => f());

await browser.close();
process.exit(R.finish());
