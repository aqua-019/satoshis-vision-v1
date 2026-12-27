// verify-superstress.mjs: /operate/superstress, the page in the folder src/v7/superstress.
//
//   §1  the address, and what stands there without a script
//   §2  five apps, in the cards and in the stage
//   §3  what each app needs, by the manifests of the store
//   §4  the way to install them
//   §5  MoneroSpace by what it does, and by nothing else
//   §6  there is no live panel, and no sentence promises one
//   §7  every link leads somewhere
//   §8  390 px
//
// The figures, the fixed facts and the controls are in verify-p-superstress, the wind tunnel is in verify-explorer.
//
// It looks at the page with reduced motion, where the still stands for the moving picture and every word is the same.
//
// None of the three opens the front page, so none installs the bypass of the cold boot: verify-coldboot-live §0
// checks that only those have it that need it.
//
// NOT SEEN HERE: whether the apps install and work, and whether the addresses on GitHub answer.
//
// Run from app/, with the built site served (scripts/serve-dist.mjs).

import { BASE, launch } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';
import { ROUTES } from './scripts/routes.mjs';

const R = makeReporter('verify-superstress');
const HUB = '/operate/superstress', PAGE = '[data-v7-page="superstress"]';
const STORE = 'https://github.com/brainchainz/Monero-Superbrain';
const NUMBER = ['none', 'one', 'two', 'three', 'four', 'five'];

/** By the `dependencies` in the manifests of the store, 5 Dec 2026. Superstress has none: it brings a node of its own. */
const NEEDS = {
  Superbrain: 'Needs Monero',
  SuperPay: 'Needs Monero',
  MoneroSpace: 'Needs Monero',
  Superstress: 'Needs no other app',
  SuperAtomic: 'Needs Monero, Bitcoin and Electrs',
};

/** What an element says: one entry for each element with words of its own. */
const words = (el) => {
  const out = [];
  (function walk(e) {
    const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join('').replace(/\s+/g, ' ').trim();
    if (own) out.push(own);
    for (const c of e.children) walk(c);
  })(el);
  return out;
};

const { browser } = await launch();
const context = (options) => browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ...options });

/** The page once React has it. Nothing under /api/ answers: the versions are dashes, the rest is the build's own copy. */
async function open(options) {
  const page = await (await context(options)).newPage();
  await page.route('**/api/**', (r) => r.fulfill({ status: 503, body: '' }));
  await page.goto(BASE + HUB, { waitUntil: 'load' });
  await page.waitForFunction((s) => Object.keys(document.querySelector(s) ?? {}).some((k) => k.startsWith('__react')), `${PAGE} .dock button`);
  return page;
}
const cardsOf = (page) => page.$$eval(`${PAGE} li[data-app]`, (els) => els.filter((e) => e.checkVisibility()).map((li) => {
  const said = (s) => li.querySelector(s)?.textContent.trim() ?? '';
  return { name: li.querySelector('h3')?.firstChild.data.trim() ?? '', version: said('h3 .m'), head: said('h3 + b'), text: said('h3 + b + p'), why: said('div:last-child p'), needs: said('.need') };
}));

try {
  R.group('§1 · the address, and what stands there without a script');
  const answer = await fetch(BASE + HUB, { redirect: 'manual' });
  R.ok(answer.status === 200, `${HUB} answers 200, and not by a redirect (${answer.status})`);
  const dry = await (await context({ javaScriptEnabled: false })).newPage();
  await dry.goto(BASE + HUB, { waitUntil: 'load' });
  const still = await cardsOf(dry);
  R.ok(still.length === 5 && still.every((c) => Object.values(c).every(Boolean)),
    `without a script each of the five cards says its name, its version, what it is, what it does, why and what it needs (${still.length})`, JSON.stringify(still).slice(0, 300));
  const top = await dry.$$eval('h1', (els) => els.map((e) => `${e.id} ${e.textContent}`));
  R.ok(top.join() === 'page-title Run the whole stack yourself.', `one h1#page-title: “${top.join(' | ')}”`);
  await dry.context().close();

  const page = await open();
  const cards = await cardsOf(page), names = cards.map((c) => c.name);
  const text = await page.$eval(PAGE, (e) => e.innerText);

  R.group('§2 · five apps, in the cards and in the stage');
  const picker = `${PAGE} .dock [role="group"][aria-label="Which app"] button`;
  const onButtons = await page.$$eval(picker, (els) => els.map((e) => e.textContent.trim()));
  R.ok(names.join() === Object.keys(NEEDS).join() && onButtons.join() === names.join(),
    `cards and buttons name the same apps in the same order (${names.join(', ')})`, `on the buttons: ${onButtons.join(', ')}`);
  const counts = [await page.$eval(`${PAGE} .lede`, (e) => e.textContent), await page.$eval(`${PAGE} section h2`, (e) => e.textContent)];
  R.ok(counts.every((s) => s.toLowerCase().startsWith(`${NUMBER[cards.length]} `)), `the lede and the heading count as many apps as there are cards (${counts.map((s) => s.split(' ')[0]).join(', ')}, ${cards.length})`);
  const pressed = () => page.$$eval(picker, (els) => els.flatMap((e, k) => (e.getAttribute('aria-pressed') === 'true' ? [k] : [])));
  R.ok((await pressed()).join() === String(names.indexOf('Superstress')), 'the page opens with one app picked, Superstress');
  const wrong = [];
  for (const [k, card] of cards.entries()) {
    await page.locator(picker).nth(k).click();
    const now = await pressed(), pin = await page.$eval(`${PAGE} .pin.app`, words);
    if (now.join() !== String(k) || pin.join('|') !== [`${card.name} ${card.version}`, card.head, card.text].join('|')) wrong.push(`${card.name}: pressed ${now.join()}, “${pin.join(' | ')}”`);
  }
  R.ok(cards.length > 0 && !wrong.length, `each button picks its app alone, and the card in the stage says what the app's own card says (${cards.length - wrong.length} of ${cards.length})`, wrong.join('\n'));
  const pictures = await page.$$eval(`${PAGE} li[data-app] img`, (els) => Promise.all(els.map(async (i) => { i.loading = 'eager'; await i.decode().catch(() => {}); return i.naturalWidth > 0 && i.alt === '' && new URL(i.currentSrc).origin === location.origin; })));
  R.ok(pictures.length === cards.length && pictures.every(Boolean), `each card has its picture from this site, and none of them claims to be more than one (${pictures.filter(Boolean).length} of ${cards.length})`);

  R.group('§3 · what each app needs, by the manifests of the store');
  const needs = cards.filter((c) => c.needs !== NEEDS[c.name]);
  R.ok(cards.length > 0 && !needs.length, 'each card names what its app needs, and Superstress needs no other', needs.map((c) => `${c.name}: “${c.needs}”`).join(' · '));
  const steps = await page.$$eval(`${PAGE} [data-install-steps] > li`, (els) => els.map((e) => e.textContent.trim()));
  const readers = NUMBER[cards.filter((c) => /\bMonero\b/.test(c.needs)).length], node = (await page.$eval(`${PAGE} .pin.node`, words)).join(' ');
  R.ok(new RegExp(`\\b${readers} of the five read it, and Superstress brings its own\\b`, 'i').test(steps[0] ?? '') && new RegExp(`\\bnode ${readers} of them\\b`).test(node),
    `the first step and the card in the stage count the apps that read the node as the cards do (${readers})`, `“${steps[0]}” · “${node}”`);
  const btc = cards.filter((c) => /Bitcoin and Electrs/.test(c.needs)).map((c) => c.name);
  R.ok(btc.length === 1 && new RegExp(`\\bOnly ${btc[0]} wants Bitcoin and Electrs\\b`).test(steps.at(-1) ?? ''), `the last step sends for Bitcoin and Electrs the one app that wants them (${btc.join()})`, `“${steps.at(-1)}”`);
  R.ok(/\bmainnet node, not the test chain\b/.test(node), 'the node to install first is said to be a mainnet node and not the test chain');

  R.group('§4 · the way to install them');
  const lists = await page.$$eval(`${PAGE} [data-install-steps]`, (els) => els.map((e) => e.tagName));
  R.ok(lists.join() === 'OL', `the steps stand in one numbered list (${lists.join() || 'none'})`);
  const order = [/^Install Monero Node from Umbrel’s own store\b/, /^Open App Store, then Community App Stores\b/, new RegExp(`^Choose Add and paste ${STORE}$`), /^Install what you want from the Brainchainz store\b/];
  R.ok(steps.length === order.length && order.every((rx, k) => rx.test(steps[k])), `there are ${order.length} of them, in the order in which they work, and Monero Node comes first`, steps.join('\n'));
  const command = await page.$eval(`${PAGE} .term .ln code`, (e) => e.textContent.trim());
  R.ok(command === '$ xmrig -o umbrel.local:8888 -u "Rig Name" -p x', `the command for a miner stands there whole (${command})`);
  // a miner that follows the command alone works for somebody else, and 1% is a figure: so it has its source beside it
  const WHOSE = 'Set your own wallet first. Until then it mines for its makers, and after that 1% goes to them unless you switch it off.';
  const NOTES = `${STORE}/blob/b1701aa4da37114cd58102bcc6f9568e169b2ae5/brainchainz-monero-superbrain/umbrel-app.yml#L62-L63`;
  const box = await page.$eval(`${PAGE} .term`, (e) => ({ says: e.innerText.replace(/\s+/g, ' '), leads: [...e.querySelectorAll('a')].map((a) => a.href) }));
  R.ok(box.says.includes(` Points a miner at Superbrain ${WHOSE} `) && box.leads.join() === NOTES, 'right under it stands whom a fresh Superbrain mines for and what its makers take after that, with the link to where the store says so', `“${box.says}” ${box.leads}`);

  R.group('§5 · MoneroSpace by what it does, and by nothing else');
  /* This is the whole of what the page may say of it. Where its design comes from is a question that its maintainer has not
     answered, so the site takes no side: one word more or less turns this red, whatever the word is. The claims themselves
     must not be spelled here, because verify-future §15 walks over this file, too. */
  const ALL = {
    card: ['MoneroSpace', '—', 'A block explorer at home', 'Blocks, transactions, fees and the mempool, read from your own node.', 'Why it matters', 'Looking up your own payment on someone else’s site tells them that it is yours. At home it tells no one.', 'Needs Monero'],
    pin: ['MoneroSpace —', 'A block explorer at home', 'Blocks, transactions, fees and the mempool, read from your own node.'],
  };
  const card = async (id) => (await page.$eval(`${PAGE} li[data-app="${id}"]`, words)).map((s) => s.replace(/^[\d.]+$/, '—'));
  const said = await card('monerospace'), other = await card('superbrain');
  await page.locator(picker).nth(names.indexOf('MoneroSpace')).click();
  const pinned = (await page.$eval(`${PAGE} .pin.app`, words)).map((s) => s.replace(/ [\d.]+$/, ' —'));
  R.ok(said.join('|') === ALL.card.join('|'), 'its card says what it does and nothing more', said.filter((s) => !ALL.card.includes(s)).join(' | ') || `${said.length} entries`);
  R.ok(pinned.join('|') === ALL.pin.join('|'), 'and so does the card in the stage', pinned.join(' | '));
  R.ok(other.length === ALL.card.length && other.every((s, k) => k === 1 || k === 4 || k === 6 || s !== ALL.card[k]), 'control: the same reading of another card finds other words', other.join(' | '));
  const hints = await page.$$eval(`${PAGE} li[data-app="monerospace"], ${PAGE} li[data-app="monerospace"] *`, (els) => els.flatMap((e) => ['title', 'alt', 'aria-label', 'aria-description'].map((a) => e.getAttribute(a)).filter(Boolean)));
  R.ok(!hints.length, 'nor does anything there that is not seen', hints.join(' | '));
  const elsewhere = (await page.$eval(PAGE, words)).filter((s) => /MoneroSpace/i.test(s)).length;
  R.ok(elsewhere === 3, `no other sentence of the page speaks of it: its name stands on its button and on its two cards (${elsewhere})`);
  R.ok(await page.locator(`${PAGE} a[href="${STORE}"]`).count() > 0, 'the repository that it comes from is linked');

  R.group('§6 · there is no live panel, and no sentence promises one');
  const rows = await page.$$eval(`${PAGE} [data-fig="panel"]`, (els) => els.map((e) => e.textContent));
  R.ok(rows.length === 1 && /won’t be one/.test(rows[0]), `the question is asked once, and the answer is for good (“${rows[0]?.slice(0, 40)}…”)`);
  R.ok(/no public address, on purpose/.test(rows[0] ?? '') && /reads their own node/.test(rows[0] ?? ''), 'with the reason: Superstress has no public address on purpose, and everyone reads their own node');
  const sentences = text.split(/(?<=[.!?])\s+|\n+/).filter((s) => s.trim());
  const about = sentences.filter((s) => /live panel|public address|endpoint|telemetry/i.test(s));
  const soon = /\bpending\b|awaiting|landing soon|coming soon|to be wired|not wired|still to come|\bwhen (?:the |a )?live\b|\bonce (?:the )?(?:endpoint|node|panel) (?:is |lands)\b|\bfeature flag\b/i;
  R.ok(sentences.length > 40 && about.length > 1 && !sentences.some((s) => soon.test(s)), `no sentence says that one is to come (${sentences.length} read, ${about.length} of them about it)`, sentences.filter((s) => soon.test(s)).join(' | '));
  R.ok((await page.$eval(`${PAGE} .pin.storm`, words)).includes('Not mainnet. Test coins only.'), 'the test chain is marked in the stage: not mainnet, test coins only');
  // whoever reads a port of the node here copies it, and theirs can be another: the settings of the app say it
  const ports = ['18080', '18081', '18083', '18089'].filter((p) => text.includes(p));
  R.ok(!ports.length && text.includes(':8888'), 'no port of the node stands on the page, only the one in the miner’s command', ports.join());
  const ways = await page.$$eval(`${PAGE} .routes li`, (els) => els.map((e) => e.textContent));
  R.ok(ways.length === 3 && /\bTor\b/.test(ways[2]) && !/\bI2P\b/i.test(text), 'of the three ways to the apps Tor is one, and I2P, which the node app does not have, is none', ways.join(' | '));

  R.group('§7 · every link leads somewhere');
  const links = await page.$$eval(`${PAGE} a`, (els) => els.map((a) => ({ href: a.getAttribute('href') ?? '', target: a.target, rel: a.rel })));
  const lost = [];
  for (const { href, target, rel } of links) {
    if (href.startsWith('#')) { if (!await page.evaluate((id) => document.getElementById(id) !== null, href.slice(1))) lost.push(`${href}: no such place`); }
    else if (href.startsWith('/')) { const path = href.split(/[?#]/)[0]; if (!ROUTES.includes(path) || (await fetch(BASE + href)).status !== 200) lost.push(`${href}: no such page`); }
    else if (!/^https:\/\/[\w.-]+\//.test(href) || target !== '_blank' || rel !== 'noopener noreferrer') lost.push(`${href}: ${target} ${rel}`);
  }
  R.ok(links.length >= 9 && !lost.length, `all ${links.length} links have their place on the page, their page on the site, or an address of their own with nothing sent along`, lost.join('\n'));
  await page.context().close();

  R.group('§8 · 390 px');
  const phone = await open({ viewport: { width: 390, height: 844 } });
  // by the boxes and not by scrollWidth, which says nothing of what .main cuts off
  const over = await phone.$$eval(`${PAGE} *`, (els) => els.filter((e) => {
    const r = e.getBoundingClientRect();
    for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth && p.closest('.v7')) return false;
    return e.checkVisibility() && r.width > 0 && (r.right > innerWidth + 0.5 || r.left < -0.5);
  }).map((e) => `${e.tagName} ${e.getAttribute('class')} “${e.textContent.slice(0, 24)}”`));
  R.ok(!over.length, `nothing is wider than the screen (${over.length})`, over.slice(0, 5).join(' | '));
  const [seen, small] = await phone.$$eval(`${PAGE} *`, (els) => {
    const own = els.filter((e) => !(e instanceof SVGElement) && !e.closest('.sr-only') && e.checkVisibility() && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()));
    return [own.length, own.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 12).map((e) => `${e.className} “${e.textContent.slice(0, 24)}”`)];
  });
  R.ok(seen > 60 && !small.length, `no text is under 12 px (${seen} read)`, small.join(' | '));
  const moving = await phone.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  R.ok(moving === 0, `with reduced motion nothing moves (${moving})`);
  await phone.context().close();
} catch (error) {
  R.ok(false, `the gate stopped: ${error.message}`, error.stack);
} finally {
  await browser.close();
}
process.exit(R.finish());
