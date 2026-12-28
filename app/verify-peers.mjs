// verify-peers.mjs: /operate/peers, the page in the folder src/v7/peers.
//
//   §1  nine projects, in the cards and in the picture
//   §2  where each of them can be found
//   §3  what the site may say of a directory that others keep
//   §4  the pictures
//   §5  the browser speaks to this site alone
//   §6  390 px
//
// Picking a light, the addresses with ?p=, the days beside the links and the place of each name are in verify-p-peers,
// the moving picture is in verify-stage.
//
// It looks at the page with reduced motion, where the still stands for the moving picture and every word is the same.
// It does not open the front page, so it does not install the bypass of the cold boot (verify-coldboot-live §0).
//
// NOT SEEN HERE: whether the addresses of others answer, and what stands there today.
//
// Run from app/, with the built site served (scripts/serve-dist.mjs).

import { createHash } from 'node:crypto';
import { BASE, launch } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';
import { ROUTES } from './scripts/routes.mjs';

const R = makeReporter('verify-peers');
const PEERS = '/operate/peers', PAGE = '[data-v7-page="peers"]';

/** Name and addresses, written down here a second time: no project and no link goes, comes or changes unless somebody means it. */
const NINE = {
  xmrhub: ['XMRHUB', ['xmrhub.io', 'https://xmrhub.io/'], ['@XMRHub_org on X', 'https://x.com/XMRHub_org']],
  kycrip: ['kyc.rip', ['kyc.rip', 'https://kyc.rip/'], ['@kyc_rip on X', 'https://x.com/kyc_rip']],
  xmrclub: ['xmr.club', ['xmr.club', 'https://xmr.club/'], ['@xmr_club on X', 'https://x.com/xmr_club']],
  superbrain: ['Superbrain', ['github.com', 'https://github.com/brainchainz/Monero-Superbrain'], ['the five apps, on this site', '/operate/superstress']],
  monerica: ['Monerica', ['monerica.com', 'https://monerica.com/'], ['@MonericaProject on X', 'https://x.com/MonericaProject']],
  privacygateway: ['Privacy Gateway', ['privacygateway.io', 'https://privacygateway.io/'], ['@Privacygateway_ on X', 'https://x.com/Privacygateway_']],
  kathie: ['Kathie', ['xmrbazaar.com', 'https://xmrbazaar.com/user/kafi'], ['xmrchat.com, for tips', 'https://xmrchat.com/kath'], ['@kathiful on X', 'https://x.com/kathiful']],
  cakewallet: ['Cake Wallet', ['cakewallet.com', 'https://cakewallet.com/'], ['its source', 'https://github.com/cake-tech/cake_wallet'], ['the second app', 'https://cupcakewallet.com/'], ['how to pair them', 'https://docs.cakewallet.com/cupcake'], ['monero.com, the build for Monero alone', 'https://monero.com/']],
  mac: ['Monero Arts Culture'],
};
/** The planets of each: its pages, as they stand in the picture and on its card. The ninth has none yet. */
const PAGES = {
  xmrhub: [['Directory', 'https://xmrhub.io/directory'], ['Swap', 'https://xmrhub.io/swap'], ['Market', 'https://xmrhub.io/shop'], ['Jobs', 'https://xmrhub.io/jobs'], ['Learn', 'https://xmrhub.io/learn'], ['Explorer', 'https://xmrhub.io/explorer'], ['Sticker map', 'https://xmrhub.io/sticker-map']],
  kycrip: [['Swap', 'https://kyc.rip/swap'], ['Ghost Protocol', 'https://kyc.rip/ghost'], ['DEX', 'https://kyc.rip/dex'], ['Ripley wallet', 'https://kyc.rip/wallet'], ['Mail', 'https://kyc.rip/mail'], ['Radar', 'https://kyc.rip/radar'], ['Graveyard', 'https://kyc.rip/graveyard']],
  xmrclub: [['Directory', 'https://xmr.club/directory'], ['Picks', 'https://xmr.club/picks'], ['Reviews', 'https://xmr.club/reviews'], ['Guides', 'https://xmr.club/guides'], ['Methodology', 'https://xmr.club/methodology'], ['Incidents', 'https://xmr.club/incidents']],
  superbrain: [['Superbrain', '/operate/superstress'], ['SuperPay', '/operate/superstress'], ['MoneroSpace', '/operate/superstress'], ['Superstress', '/operate/superstress'], ['SuperAtomic', '/operate/superstress']],
  monerica: [['Businesses', 'https://monerica.com/businesses'], ['Jobs', 'https://monerica.com/jobs'], ['Web hosting', 'https://monerica.com/web-hosting'], ['VPNs', 'https://monerica.com/vpns'], ['Exchanges', 'https://monerica.com/exchanges'], ['Non-profits', 'https://monerica.com/non-profits'], ['Wallets', 'https://monerica.com/wallets']],
  privacygateway: [['Swap', 'https://privacygateway.io/'], ['Mining pool', 'https://privacygateway.io/mining-pool'], ['Cards', 'https://privacygateway.io/prepaid-cards'], ['RPC node', 'https://privacygateway.io/rpc-node']],
  kathie: [['Lucky Cats', 'https://xmrbazaar.com/user/kafi'], ['XMR Bear', 'https://xmrbazaar.com/user/kafi'], ['Piggy bank', 'https://xmrbazaar.com/user/kafi'], ['Monerochan', 'https://xmrbazaar.com/user/kafi'], ['Tips', 'https://xmrchat.com/kath']],
  cakewallet: [['Cupcake', 'https://cupcakewallet.com/'], ['Monero.com', 'https://monero.com/'], ['Cake Pay', 'https://cakepay.com/'], ['Swap', 'https://docs.cakewallet.com/features/basic/swap'], ['Docs', 'https://docs.cakewallet.com/']],
  mac: [],
};
const IDS = Object.keys(NINE);
/** What we took of a page of theirs has a day, and what they drew themselves has none. The ninth has nothing to show yet. */
const CAPTURED = ['xmrhub', 'kycrip', 'xmrclub', 'superbrain', 'monerica', 'privacygateway'], DRAWN = ['kathie', 'cakewallet'];
/** The picture of XMRHUB from after its relaunch. */
const XMRHUB = '151240650540c285773d2af0fada9d48e098319f9e02fe9b6b04d2134f9d1898';

const { browser } = await launch(), asked = [];
async function open(options) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ...options });
  context.on('request', (r) => asked.push(r.url()));
  const page = await context.newPage();
  page.setDefaultTimeout(10_000); page.setDefaultNavigationTimeout(30_000);
  await page.goto(BASE + PEERS, { waitUntil: 'load' });
  if (options?.javaScriptEnabled !== false) await page.waitForFunction((s) => Object.keys(document.querySelector(s) ?? {}).some((k) => k.startsWith('__react')), `${PAGE} .htag`);
  return page;
}
const cardsOf = (page) => page.$$eval(`${PAGE} li[data-peer]`, (els) => els.filter((e) => e.checkVisibility()).map((li) => {
  const said = (s) => li.querySelector(s)?.textContent.trim() ?? '';
  return { id: li.dataset.peer, kind: said('.m'), name: said('h3'), head: said('h3 + b'), text: said('h3 + b + p'), src: said('p.src'), pages: [...li.querySelectorAll('.pages a')].map((a) => [a.firstChild.textContent, a.getAttribute('href')]), read: li.querySelector('.pages time')?.dateTime ?? '', links: [...li.querySelectorAll('p.src a')].map((a) => [a.textContent.replace(/\s*↗$/, ''), a.getAttribute('href')]) };
}));
/** Opens the panel of a galaxy. */
async function pick(page, id) {
  await page.locator(`${PAGE} [data-light="${id}"]`).click();
  await page.waitForSelector(`${PAGE} [data-panel="${id}"]`);
}
const close = async (page) => { await page.keyboard.press('Escape'); await page.waitForSelector(`${PAGE} [data-panel]`, { state: 'detached' }); };

try {
  R.group('§1 · nine projects, in the cards and in the picture');
  const answer = await fetch(BASE + PEERS, { redirect: 'manual' });
  R.ok(answer.status === 200, `${PEERS} answers 200, and not by a redirect (${answer.status})`);
  const dry = await open({ javaScriptEnabled: false }), still = await cardsOf(dry);
  R.ok(still.map((c) => c.id).join() === IDS.join() && still.every((c) => c.name === NINE[c.id][0] && c.kind && c.head && c.text && c.src),
    `without a script each of the nine cards says its name, what kind of project it is, what it does and where it is (${still.length})`, still.map((c) => `${c.id}: ${c.name}`).join(' | '));
  const top = await dry.$$eval('h1', (els) => els.map((e) => `${e.id} ${e.textContent}`));
  R.ok(top.join() === 'page-title The projects we stand beside.', `one h1#page-title: “${top.join(' | ')}”`);
  await dry.context().close();
  const page = await open(), cards = await cardsOf(page);
  const names = await page.$$eval(`${PAGE} .tags [data-light]`, (els) => els.map((e) => [e.dataset.light, e.querySelector('b').textContent, e.querySelector('span').textContent].join('|')));
  R.ok(names.join() === cards.map((c) => [c.id, c.name, c.kind].join('|')).join(), `the picture names the same nine in the same order, each with the same kind (${names.length})`, names.join(', '));
  const counts = await page.$eval(PAGE, (root) => ['.lede', '#nine h2', '.dock a'].map((s) => root.querySelector(s).textContent));
  R.ok(cards.length === 9 && counts.every((s) => /\bnine\b/i.test(s)), 'the lede, the heading and the button count as many as there are cards', counts.join(' | '));

  R.group('§2 · where each of them can be found');
  const lines = (list) => list.map((l) => l.join(' → ')), wrong = cards.flatMap((c) => { const has = lines(c.links), wants = lines(NINE[c.id].slice(1)); return has.join() === wants.join() ? [] : [`${c.id}: ${has.join(', ')}`]; });
  R.ok(cards.length === 9 && !wrong.length, `each card has its own links and no other, by their words and to the letter (${cards.flatMap((c) => c.links).length})`, wrong.join('\n'));
  const planets = cards.filter((c) => lines(c.pages).join() !== lines(PAGES[c.id]).join() || !!c.pages.length !== /^\d{4}-\d{2}-\d{2}$/.test(c.read) || c.read > new Date().toISOString().slice(0, 10));
  R.ok(!planets.length, `and each has the pages that are its planets, by name and address, with the day on which they were read (${cards.flatMap((c) => c.pages).length})`, planets.map((c) => `${c.id}: ${lines(c.pages).join(', ')} ${c.read}`).join('\n'));
  const all = await page.$$eval(`${PAGE} a`, (els) => els.map((a) => ({ href: a.getAttribute('href') ?? '', target: a.target, rel: a.rel })));
  const lost = [];
  for (const { href, target, rel } of all) {
    if (href.startsWith('#')) { if (!await page.evaluate((id) => document.getElementById(id) !== null, href.slice(1))) lost.push(`${href}: no such place`); }
    else if (href.startsWith('/')) { if (!ROUTES.includes(href)) lost.push(`${href}: no such page`); }
    else if (target !== '_blank' || rel !== 'noopener noreferrer') lost.push(`${href}: ${target} ${rel}`);
  }
  R.ok(all.length > 60 && !lost.length, `all ${all.length} links lead to a place on the page, to a page of the site, or out of it in a tab of its own with nothing sent along`, lost.join('\n'));
  const mac = cards.at(-1);
  R.ok(mac.id === 'mac' && mac.src === 'no site yet', 'the ninth is our own, and its card says that it has no site yet', mac.src);

  R.group('§3 · what the site may say of a directory that others keep');
  const [rip, club] = ['kycrip', 'xmrclub'].map((id) => Object.values(cards.find((c) => c.id === id)).slice(1, 5).join(' '));
  R.ok(/directory/i.test(club) && !/\d/.test(club) && !/kyc\.rip/i.test(club) && !/xmr\.club/i.test(rip), 'xmr.club is told as a directory, without a count of what is in it, and neither it nor kyc.rip is told by the other', `${club}\n${rip}`);

  R.group('§4 · the pictures');
  const pictures = await page.$$eval(`${PAGE} li[data-peer]`, (els) => Promise.all(els.map(async (li) => {
    const all = li.querySelectorAll('img'), i = all[0], out = { id: li.dataset.peer, count: all.length, says: li.querySelector('figcaption')?.textContent ?? '', day: li.querySelector('figcaption time')?.dateTime ?? '' };
    if (!i) return out;
    const lazy = i.loading === 'lazy';
    i.loading = 'eager'; await i.decode().catch(() => {});
    return { ...out, lazy, alt: i.alt, src: i.currentSrc, here: new URL(i.currentSrc || 'x:').origin === location.origin, size: `${i.naturalWidth}x${i.naturalHeight}`, box: `${i.getAttribute('width')}x${i.getAttribute('height')}` };
  })));
  const shown = pictures.filter((p) => p.count), spoilt = shown.filter((p) => p.count !== 1 || !p.here || !p.lazy || p.size === '0x0' || p.size !== p.box);
  R.ok(shown.map((p) => p.id).join() === [...CAPTURED, ...DRAWN].join() && !spoilt.length, `eight cards have one picture each: it comes from this site, not before it is needed, and has a box of its own size (${[...new Set(shown.map((p) => p.size))].join(', ')})`, spoilt.map((p) => JSON.stringify(p)).join('\n') || shown.map((p) => p.id).join());
  const alts = shown.map((p) => p.alt.trim());
  R.ok(alts.length === 8 && alts.every((a) => a.length > 30) && new Set(alts).size === 8, `each says in words of its own what is to be seen (the shortest in ${Math.min(...alts.map((a) => a.length))} letters)`, alts.join('\n'));
  const today = new Date().toISOString().slice(0, 10), taken = shown.filter((p) => CAPTURED.includes(p.id)), drawn = shown.filter((p) => DRAWN.includes(p.id));
  const stale = taken.filter((p) => !/\bcaptured \d{1,2} \w{3} \d{4}$/i.test(p.says) || !/^\d{4}-\d{2}-\d{2}$/.test(p.day) || p.day > today);
  R.ok(taken.length === 6 && !stale.length, `the six that we took say “captured” and the day (${taken.map((p) => p.day).join(', ')})`, stale.map((p) => `${p.id}: “${p.says}” ${p.day}`).join('\n'));
  const ours = drawn.filter((p) => !/^(?:Her|Its) own \w+$/.test(p.says) || p.day);
  R.ok(drawn.length === 2 && !ours.length, `the two that the projects drew themselves say so, and claim no day (${drawn.map((p) => p.says).join(', ')})`, ours.map((p) => `${p.id}: “${p.says}” ${p.day}`).join('\n'));
  const bare = pictures.filter((p) => !p.count);
  R.ok(bare.map((p) => p.id).join() === 'mac' && bare[0].says === '', 'and where there is no picture nothing promises one', bare.map((p) => `${p.id}: “${p.says}”`).join(' | '));
  const sum = createHash('sha256').update(Buffer.from(await (await fetch(shown[0].src)).arrayBuffer())).digest('hex');
  R.ok(sum === XMRHUB, `XMRHUB’s is the one from after its relaunch (${sum.slice(0, 12)}…)`);

  R.group('§5 · the browser speaks to this site alone');
  for (const id of IDS) { await pick(page, id); await close(page); }
  await page.context().close();

  R.group('§6 · 390 px');
  const phone = await open({ viewport: { width: 390, height: 844 } }), wide = [], small = [];
  let read = 0;
  for (const id of ['', ...IDS]) {
    if (id) await pick(phone, id);
    // by the boxes and not by scrollWidth, which says nothing of what .main cuts off
    const [over, own, tiny] = await phone.$$eval(`${PAGE} *`, (els) => {
      const seen = els.filter((e) => e.checkVisibility() && !e.closest('.sr-only, .stage > :not(.over)')), own = seen.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()));
      const name = (e) => `${e.tagName} ${e.getAttribute('class')} “${e.textContent.slice(0, 24)}”`;
      return [seen.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 0.5 || r.left < -0.5); }).map(name), own.length, own.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 12).map(name)];
    });
    read = Math.max(read, own); wide.push(...over.map((o) => `${id || 'closed'}: ${o}`)); small.push(...tiny.map((o) => `${id || 'closed'}: ${o}`));
    if (id) await close(phone);
  }
  R.ok(!wide.length, `nothing is wider than the screen, with no panel open and with each of the nine (${wide.length})`, wide.slice(0, 5).join('\n'));
  R.ok(read > 80 && !small.length, `no text is under 12 px, the panels included (${read} read)`, small.slice(0, 5).join('\n'));
  const cut = await phone.$$eval(`${PAGE} :is([data-light], li[data-peer] > a)`, (els) => els.map((e) => { const r = e.getBoundingClientRect(); return { is: e.textContent, ok: r.width >= 44 && r.height >= 44 && e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1 }; }));
  R.ok(cut.length === 18 && cut.every((e) => e.ok), `each name and each card has one control of 44 px or more each way, and none cuts off what it says (${cut.length})`, cut.filter((e) => !e.ok).map((e) => e.is).join(' | '));
  const columns = () => phone.$eval(`${PAGE} .peers9`, (e) => getComputedStyle(e).gridTemplateColumns.split(' ').length), one = await columns();
  await phone.setViewportSize({ width: 1440, height: 900 });
  const three = await columns();
  R.ok(one === 1 && three === 3, `the cards stand in one column here, and in three at 1440 px (${one}, ${three})`);
  const moving = await phone.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  R.ok(moving === 0, `with reduced motion nothing moves (${moving})`);
  await phone.context().close();

  const foreign = asked.filter((u) => !/^(?:data|blob):/.test(u) && new URL(u).origin !== new URL(BASE).origin);
  R.ok(asked.length > 60 && !foreign.length, `§5 · in all of this the browser asked nobody but this site (${asked.length} requests)`, [...new Set(foreign)].join('\n'));
} catch (error) {
  R.ok(false, `the gate stopped: ${error.message}`, error.stack);
} finally {
  await browser.close();
}
process.exit(R.finish());
