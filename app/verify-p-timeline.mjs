#!/usr/bin/env node
/**
 * verify-p-timeline.mjs: Timeline, /learn/timeline. A river from 2008 to now, and its lanterns: 48 events, today, the next upgrade, and Jamtis
 * while the facts tie it to that.
 *
 *   §1  what the page says and where it leads, against the table below, and that it says nothing else
 *   §2  the static page with scripts blocked, at 390 and 1440 px: every word can be seen
 *   §3  each lantern hangs at its day, or as close behind the one before as lanterns may hang, and is in the picture there
 *   §4  the days since the paper and since Monero's first block, the years in the title, and the grains under their years
 *   §5  slider, arrows, names, list and kinds: by keys, by touch, and in a still. The picture goes along
 *   §6  the links of the old page
 *   §7  the start of FCMP++ is what the daily check says, whatever that is
 *
 * The table is written out here once more, so that a change on the page alone turns this red.
 * WHAT IT CANNOT SEE: how the picture looks, and that it runs. That is verify-stage's.
 *
 * Run from app/, with the built site served by scripts/serve-dist.mjs: node verify-p-timeline.mjs
 */
// ci-seconds: 37
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { BASE, launchChromium, makeReporter } from './verify-lib.mjs';

// the page's own modules, as Node reads them
registerHooks({ resolve: (s, c, next) => next(s.startsWith('@/') ? new URL(`./src/${s.slice(2)}.ts`, import.meta.url).href : /^\..*\/[\w-]+$/.test(s) ? `${s}.ts` : s, c) });
const { EVENTS } = await import('./src/v7/timeline/facts.ts');
const { riverOf, pictureOf } = await import('./src/v7/timeline/river.ts');
const { OLD: MEANS } = await import('./src/v7/timeline/after/old.ts');
const { default: scene } = await import('./src/v7/timeline/scene.ts');
const { startOf } = await import('./src/v7/timeline/shared/when.ts');
const { jamtisOf } = await import('./src/v7/timeline/shared/jamtis.ts');
const { STONES } = await import('./src/v7/journey/facts.ts');
const COPY = JSON.parse(readFileSync(new URL('./src/updates/snapshot/updates.json', import.meta.url), 'utf8'));
const OLD = [...readFileSync(new URL('./src/data/timeline.ts', import.meta.url), 'utf8').matchAll(/\bslug: ?"([^"]+)"/g)].map((m) => m[1]);

/** Day, kind, title and words of each event, and its sources. */
const EVENT = [
  ['2008-10-31', 'Bitcoin', 'The paper', 'Satoshi Nakamoto posts nine pages: electronic cash without a bank.', 'Nakamoto Institute https://satoshi.nakamotoinstitute.org/emails/cryptography/1/'],
  ['2009-01-03', 'Bitcoin', 'The first block', 'It holds a newspaper headline about the second rescue of the banks.', 'Bitcoin’s source code https://github.com/bitcoin/bitcoin/blob/master/src/kernel/chainparams.cpp'],
  ['2009-01-12', 'Bitcoin', 'The first payment', 'Hal Finney receives ten bitcoins in block 170.', 'Guinness World Records https://guinnessworldrecords.com/world-records/696243-first-bitcoin-transaction'],
  ['2009-10-05', 'Bitcoin', 'The first price', 'One dollar buys 1,309 bitcoins, worked out from the cost of the electricity.', 'New Liberty Standard, archived https://web.archive.org/web/20091229132610/http://newlibertystandard.wetpaint.com/page/Exchange+Rate'],
  ['2009-11-25', 'Bitcoin', 'How anonymous is it?', 'Satoshi answers on the forum: only as long as nobody knows which addresses are yours.', 'Nakamoto Institute https://satoshi.nakamotoinstitute.org/posts/bitcointalk/11/'],
  ['2010-05-22', 'Bitcoin', 'Two pizzas', 'Laszlo Hanyecz pays 10,000 bitcoins for them.', 'Bitcoin Forum https://bitcointalk.org/index.php?topic=137.0'],
  ['2010-08-13', 'Bitcoin', '“Not a suggestion”', 'In this thread Satoshi thinks aloud about hiding who signs and who receives.', 'Nakamoto Institute https://satoshi.nakamotoinstitute.org/posts/bitcointalk/356/'],
  ['2010-08-15', 'Bitcoin', '184 billion too many', 'A fault makes coins out of nothing. It is repaired within hours.', 'Nakamoto Institute https://satoshi.nakamotoinstitute.org/posts/bitcointalk/376/', 'Bitcoin Wiki https://en.bitcoin.it/wiki/CVE-2010-5139'],
  ['2010-12-11', 'Bitcoin', 'The hornet’s nest', 'WikiLeaks looks at Bitcoin, and Satoshi is worried about the attention.', 'Nakamoto Institute https://satoshi.nakamotoinstitute.org/posts/bitcointalk/542/'],
  ['2010-12-12', 'Bitcoin', 'The last public post', 'It is about protection against floods of data.', 'Nakamoto Institute https://satoshi.nakamotoinstitute.org/posts/bitcointalk/543/'],
  ['2011-04-23', 'Bitcoin', '“Other things”', 'Satoshi writes to a developer that it is in good hands, and is gone.', 'The emails to Mike Hearn https://plan99.net/~mike/satoshi-emails/thread5.html'],
  ['2011-06-14', 'Both', 'WikiLeaks takes bitcoin', 'The banks have shut it out. Every donation can be seen by anyone.', 'Nonprofit Quarterly https://nonprofitquarterly.org/wikileaks-on-a-bitcoin-raising-campaign/'],
  ['2012-12-12', 'Monero', 'CryptoNote, first paper', 'Nicolas van Saberhagen describes payments that can’t be traced.', 'The paper, archived https://web.archive.org/web/20170709190317/https://cryptonote.org/whitepaper_v1.pdf'],
  ['2013-10-02', 'Bitcoin', 'Silk Road is closed', 'The man who ran it is arrested, and the bitcoins of its buyers and sellers are found.', 'ICE, press release https://ice.gov/news/releases/hsi-seizes-biggest-anonymous-drug-black-market-website-and-assists-arrest-operator'],
  ['2013-10-17', 'Monero', 'CryptoNote 2.0', 'Rings of signers and addresses used once: Monero is built on this one.', 'The paper, with notes https://www.getmonero.org/resources/research-lab/pubs/whitepaper_annotated.pdf'],
  ['2013-11-28', 'Bitcoin', 'A thousand dollars', 'Bitcoin reaches it for the first time, on the average of the exchanges.', 'CoinGecko https://www.coingecko.com/en/coins/bitcoin/historical_data'],
  ['2014-02-28', 'Bitcoin', 'Mt. Gox falls', 'About 850,000 bitcoins are missing.', 'TechCrunch https://techcrunch.com/2014/02/28/mt-gox-files-for-bankruptcy'],
  ['2014-03-12', 'Monero', 'Bytecoin appears', 'It says that it is two years old. 82 of 100 coins are already mined.', 'Bitcoin Forum https://bitcointalk.org/index.php?topic=512747.0'],
  ['2014-04-18', 'Monero', 'Monero’s first block', 'The same idea, started again in the open.', 'Bitcoin Forum https://bitcointalk.org/index.php?topic=563821.0'],
  ['2014-04-23', 'Monero', 'The users take over', 'The founder is outvoted, and the coin gets the name it has today.', 'Bitcoin Forum https://bitcointalk.org/index.php?topic=563821.msg6362485#msg6362485'],
  ['2014-09-04', 'Monero', 'A forged block', 'The first attack splits the chain. It is repaired within days.', 'Monero Research Lab https://www.getmonero.org/resources/research-lab/pubs/MRL-0002.pdf'],
  ['2014', 'Both', 'Tracing becomes a business', 'Chainalysis starts. It reads open ledgers for whoever pays.', 'Wikipedia https://en.wikipedia.org/wiki/Chainalysis'],
  ['2016-03-22', 'Monero', 'No payment without cover', 'Every payment has to carry decoys, and a block comes every two minutes.', 'getmonero.org https://www.getmonero.org/2016/03/22/monero-0.9.3-released.html', 'Monero’s upgrades https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades'],
  ['2017-01-05', 'Monero', 'RingCT', 'Amounts can be hidden. In September it becomes the rule.', 'getmonero.org https://www.getmonero.org/2016/12/14/monero-0.10.1-released.html', 'Monero’s upgrades https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades'],
  ['2017-05-12', 'Both', 'WannaCry', 'The blackmailers later change their bitcoins into Monero.', 'CyberScoop https://cyberscoop.com/wannacry-monero-bitcoin/'],
  ['2018-06-18', 'Rules', 'Japan', 'The exchange Coincheck drops Monero and three other coins.', 'Business Insider Japan https://www.businessinsider.jp/article/167666/'],
  ['2018-10-18', 'Monero', 'Bulletproofs', 'A payment shrinks by about 80%, and so does its fee.', 'getmonero.org https://www.getmonero.org/2018/10/11/monero-0.13.0-released.html', 'The 80% https://www.getmonero.org/2017/12/07/Monero-Compatible-Bulletproofs.html'],
  ['2019-11-30', 'Monero', 'RandomX', 'Mining comes back to ordinary processors.', 'getmonero.org https://www.getmonero.org/2019/11/12/monero-0.15-released.html'],
  ['2020-08-31', 'Both', '“We can trace it”', 'CipherTrace says so. No proof is shown in public.', 'BankInfoSecurity https://www.bankinfosecurity.com/irs-seeks-fresh-ways-to-trace-cryptocurrency-transactions-a-14992'],
  ['2020-09-30', 'Rules', '$625,000 for a trace', 'The American tax office hires two companies.', 'SAM.gov https://sam.gov/opp/5ab94eae1a8d422e88945b64181c6018/view'],
  ['2020-10-17', 'Monero', 'CLSAG', 'Signatures become smaller and faster to check.', 'getmonero.org https://www.getmonero.org/2020/08/18/network-upgrade-october-2020.html'],
  ['2021-03-25', 'Rules', 'South Korea', 'Exchanges may no longer handle it.', 'Financial Services Commission, in Korean https://www.fsc.go.kr/no010101/75591'],
  ['2021-11-14', 'Bitcoin', 'Taproot', 'Bitcoin’s complicated payments look more like simple ones. Sender, receiver and amount stay open.', 'The Block https://www.theblock.co/linked/124276/bitcoin-taproot-activated'],
  ['2022-06-09', 'Monero', '0.6 for good', 'From now on every block makes 0.6 new coins, without an end.', 'getmonero.org https://www.getmonero.org/get-started/faq/#max-supply'],
  ['2022-08-13', 'Monero', 'A ring of 16', 'And view tags, which let a wallet skip 255 of 256 outputs.', 'getmonero.org https://www.getmonero.org/2022/04/20/network-upgrade-july-2022.html'],
  ['2023-06-29', 'Rules', 'MiCA is in force', 'The European Union has a law for the market in crypto.', 'European Parliament https://oeil.europarl.europa.eu/oeil/en/document-summary?id=1747059'],
  ['2023-09-01', 'Monero', 'The donations are stolen', '2,675.73 XMR vanish. The general fund pays.', 'getmonero.org https://www.getmonero.org/2023/11/04/ccs-wallet-incident.html'],
  ['2024-02-20', 'Rules', 'Binance', 'The largest exchange stops trading it. The price recovers within a year.', 'Binance https://www.binance.com/en/support/articles/f73b083ba6834771b07dbe5319917ae5', 'CoinGecko https://www.coingecko.com/en/coins/monero'],
  ['2024-04-27', 'Monero', 'FCMP++ is explained', 'A payment could hide in the whole chain instead of a ring.', 'getmonero.org https://www.getmonero.org/2024/04/27/fcmps.html'],
  ['2024-10-31', 'Rules', 'Kraken in Europe', 'It drops Monero in the European Economic Area.', 'Kraken https://support.kraken.com/articles/support-for-monero-xmr-in-europe'],
  ['2024-11-07', 'Both', 'LocalMonero closes', 'The best known market from person to person is gone. Its team points to Haveno.', 'Decrypt https://decrypt.co/229844/monero-exchange-localmonero-is-winding-down-its-operations'],
  ['2025-09-14', 'Monero', 'Eighteen blocks rewritten', 'One pool has enough computers to replace them.', 'The Block https://www.theblock.co/news/ecosystems/2025-09-15-monero-shaken-by-block-reorg-reviving-tensions-with-qubic-370628'],
  ['2025-10-03', 'Monero', 'The first test network', 'FCMP++ runs outside a laboratory for the first time.', 'GitHub https://github.com/seraphis-migration/monero/releases'],
  ['2026-01-01', 'Rules', 'DAC8', 'Companies in the EU collect their customers’ trades for the tax office.', 'European Commission https://taxation-customs.ec.europa.eu/taxation/tax-transparency-cooperation/administrative-co-operation-and-mutual-assistance/directive-administrative-cooperation-dac/dac8_en'],
  ['2026-01-12', 'Rules', 'Dubai’s financial centre', 'The ban on coins that hide their users stays, and now covers funds, too.', 'Simmons & Simmons https://www.simmons-simmons.com/en/publications/cmkpciqym00h8u7k8g0i8q6ao/changes-to-the-difc-crypto-token-regulation-from-12-january-2026'],
  ['2026-01-14', 'Monero', '$797.73', 'The highest price so far.', 'CoinGecko https://www.coingecko.com/en/coins/monero'],
  ['2026-05-06', 'Monero', 'The second test network', 'The beta of FCMP++ starts.', 'GitHub https://github.com/seraphis-migration/monero/releases'],
  ['2026-09-15', 'Rules', 'CLARITY fails', 'The American Senate does not take up the law on the crypto market.', 'The Block https://www.theblock.co/news/regulation/2026-09-15-this-one-stings-clarity-act-fails-senate-is-cryptos-biggest-regulatory-push-dead-415135'],
];
const HERE = ['Both', 'You are here', 'More than 66 million payments so far, and a block every two minutes.', 'The payments of today /live/mempool'];
const NEXT = (start) => ['Monero', 'FCMP++', `Rings end. A payment hides among every output there is. Its start: ${start}.`, 'Where it stands /future'];
/** The last lantern, by what ties Jamtis to the next fork: 1, the developers lean that way, or 2, it comes with it. With 0 it is not there. */
const LAST = ({ line, state }, tie) => (tie ? [[tie === 2 ? 'On its way' : 'Leaning that way', 'Monero', 'Jamtis', `${line} ${state}. ${tie === 2 ? 'The next fork brings it.' : 'The next fork may bring it: the developers lean that way.'}`, 'What Jamtis is /future/protocol?p=jamtis']] : []);
const DRAFT = COPY.protocols.find((p) => p.id === 'jamtis'), TIED = /leaning for the next fork/.test(DRAFT.when) ? 1 : /(^| )in the next fork/.test(DRAFT.when) ? 2 : 0;
const AFTER = LAST(DRAFT, TIED), N = 50 + AFTER.length, INWORDS = ['fifty', 'fifty-one'][N - 50];
/** What a link says: one that leads out of the site has an arrow. */
const named = (link) => link.replace(/ (\S+)$/, (_, to) => (to.startsWith('/') ? '' : ' ↗'));
/** No source names the day, and its lantern hangs here. */
const HANGS = { 2014: '2014-10-15' };
/** The parts of the list: their years, their name, and the last year of each. */
const ERA = [['2008 to 2011', 'Bitcoin', 2011], ['2012 to 2014', 'A second source', 2014], ['2015 to 2021', 'Everything gets covered', 2021], ['2022 to 2025', 'The doors close', 2025], ['2026 and on', 'Now', 9999]];
/** The years since the paper, as the static page has them: those of the day of the build, which is the day of this run. */
const AGE = ((d) => ['Eighteen', 'Nineteen', 'Twenty', 'Twenty-one', 'Twenty-two', 'Twenty-three', 'Twenty-four', 'Twenty-five'][+d.slice(0, 4) - 2026 - (d.slice(5, 10) < '10-31' ? 1 : 0)])(new Date().toISOString());
/** Every word of the page, from the first to the last, as long as nobody knows the day. */
const ALL = (list) => [
  `${AGE} years, one river.`,
  'Bitcoin is the first current. Monero joins it from the side in 2014. Every lantern on the water is an event, every rock a rule.',
  '18 Apr 2014 · Monero', ...EVENT[18].slice(2, 4), ...EVENT[18].slice(4).map(named), `← → 19 of ${N}`,
  'One grain is one day', '— days since the paper. Monero has been there for — of them, the violet ones. A bright grain is the day of an event. Each year reads from top to bottom.',
  `All ${INWORDS}, on the bank`, 'Pick one and the river takes you there.',
  'Bitcoin 15', `Monero ${20 + AFTER.length}`, 'Rules 9', 'Both 6', `${N} of ${N} events in the list`,
  ...ERA.flatMap(([years, name, to], k) => [years, name, ...list.filter((_, i) => { const year = +(EVENT[i]?.[0].slice(0, 4) ?? 9999); return year <= to && !(year <= ERA[k - 1]?.[2]); }).flatMap(([when, , title, words, ...links]) => [when, title, words, ...links.map(named)])]),
];
/** What the old page said and this one does not: section 7 of XMRIRISH-20261226-67 says why. Their links open the page where it opens. */
const GONE = ['sub-address-system', 'coinbase-refuses-to-list-xmr', 'exchange-delisting-wave', 'eu-bans-anonymous-crypto-1000', 'zcash-governance-crisis', '73-exchanges-delist-xmr', 'cuprate-rust-node', 'seraphis-and-jamtis-in-beta'];

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const written = (day) => { const [y, m, d] = day.split('-'); return d ? `${+d} ${MON[m - 1]} ${y}` : y; };
/** What stands in place of a day for the next upgrade, until the daily check knows one. */
const WHEN = COPY.fork.set && COPY.fork.date ? written(COPY.fork.date) : 'Next';
const NONE = { set: false, date: null, label: 'No date set' }, SET = (date) => ({ set: true, date, label: 'Block 3,900,000', href: 'https://example.org/', text: '', points: [], height: null });

const R = makeReporter('verify-p-timeline');
const { browser } = await launchChromium(), said = [];
/** The same for each of a list, all at the same time. What each one finds is told in the order of the list. */
const atOnce = async (list, look) => {
  const told = await Promise.all(list.map(async (x) => { const t = []; await look(x, (...a) => t.push(a)); return t; }));
  for (const a of told.flat()) R.ok(...a);
};
const tight = (s) => s.replace(/\s/g, '');
const differ = (got, want) => want.map((w, i) => (got[i] === w ? '' : `${i + 1}: ${JSON.stringify(got[i])} for ${JSON.stringify(w)}`)).filter(Boolean).slice(0, 3).join('\n     ');
/** The place where two texts part. */
const apart = (got, want) => { let k = 0; while (k < want.length && got[k] === want[k]) k++; return [got, want].map((s) => `“…${s.slice(Math.max(0, k - 24), k + 48)}…”`).join(' for '); };

/** Keeps the numbers that the picture was told last. Runs in the page before anything else. */
const told = () => { const P = WebGL2RenderingContext.prototype, { uniform1fv } = P; P.uniform1fv = function (at, v) { if (v.length === 64) window.__told = [...v]; return uniform1fv.call(this, at, v); }; };

/** The page at a width. `fork` and `protocols` are what the daily check answers; without them no feed does. `now`: what the clock says. */
async function open({ width = 1440, js = true, reduce = false, fork, protocols, now, zone = 'UTC', at = '', before } = {}) {
  const phone = width < 700;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 844 : 900 }, isMobile: phone, hasTouch: phone, javaScriptEnabled: js, reducedMotion: reduce ? 'reduce' : 'no-preference', timezoneId: zone });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => said.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) said.push(m.text()); });
  if (now) await page.clock.setFixedTime(now);
  if (before) await page.addInitScript(before);
  // the rest is still on its way: where a feed has failed, the site lays a notice over the top of every page
  await page.route('**/api/**', (r) => (!r.request().url().includes('src=upgrade') ? undefined
    : !(fork || protocols) ? r.fulfill({ status: 503, json: {} })
    : r.fulfill({ json: { source: 'upgrade', status: 'live', facts: { schema: 1, checkedAt: '2099-01-01T00:00:00Z', fork, protocols } } })));
  await page.goto(`${BASE}/learn/timeline${at}`, { waitUntil: 'load' });
  // the names come with the day, which the static page does not know
  if (js) await page.waitForSelector('[data-v7-page="timeline"] .tags', { state: 'attached' });
  return page;
}

/** Text nodes under `sel` that a reader cannot see in full: outside the view, under something, or faded. Runs in the page. */
const hiddenWords = (sel) => {
  const out = [];
  for (const root of document.querySelectorAll(sel)) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement;
      if (!n.data.trim() || el.closest('.sr-only, [aria-hidden="true"]')) continue;
      let seen = 1, from = 0, to = innerWidth;
      for (let e = el; e; e = e.parentElement) {
        const s = getComputedStyle(e), b = e.getBoundingClientRect();
        seen *= s.visibility === 'hidden' ? 0 : +s.opacity;
        // what sticks out of such a box is cut off, with or without an ellipsis
        if (s.overflowX !== 'visible') [from, to] = [Math.max(from, b.left - 1), Math.min(to, b.right + 1)];
      }
      const range = document.createRange(); range.selectNodeContents(n);
      const free = (x, y) => { const hit = document.elementFromPoint(x, y); return hit && (el === hit || el.contains(hit) || (hit.contains(el) && getComputedStyle(el).pointerEvents === 'none')); };
      const rects = [...range.getClientRects()], bad = seen < 0.99 || !rects.length || rects.some((r) => {
        if (r.left < from || r.right > to || r.top < 0 || r.bottom > innerHeight) return true;
        // from end to end, no two points more than 16 px apart, high and low in the line
        const long = Math.max(0, r.width - 4), n = Math.ceil(long / 16) || 1;
        return Array.from({ length: n + 1 }, (_, k) => r.left + 2 + (k * long) / n).some((x) => [0.25, 0.75].some((at) => !free(x, r.top + at * r.height)));
      });
      if (bad) out.push(n.data.trim());
    }
  }
  return out;
};

/** The lines of the names on the water that cannot be read: under 12 px, or under 4.5 to 1 on what this photograph has behind them, em by em. Runs in the page. */
const faint = async (png) => {
  const img = await createImageBitmap(new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))])), x = new OffscreenCanvas(img.width, img.height).getContext('2d');
  x.drawImage(img, 0, 0);
  const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), light = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const lines = [...document.querySelectorAll('.rtag:not([hidden])')].flatMap((e) => {
    const r = e.getBoundingClientRect(), first = parseFloat(getComputedStyle(e, '::before').height);
    return [['::before', r.top, first], ['::after', r.top + first, r.height - first]].map(([side, top, high]) => {
      const s = getComputedStyle(e, side), size = parseFloat(s.fontSize), ink = s.color.match(/[\d.]+/g).slice(0, 3).map(Number), n = Math.max(1, Math.round(r.width / size)), w = r.width / n;
      const ratios = Array.from({ length: n }, (_, k) => {
        const px = x.getImageData(Math.floor(r.left + k * w), Math.floor(top), Math.ceil(w), Math.ceil(high)).data, on = [0, 1, 2].map((j) => px.filter((_, i) => i % 4 === j).reduce((a, v) => a + v, 0) / (px.length / 4));
        const [A, B] = [light(on), light(on.map((v, j) => ink[j] * s.opacity + v * (1 - s.opacity)))];
        return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05);
      });
      return { say: `${e.dataset[side === '::before' ? 'name' : 'when']}: ${size.toFixed(1)} px, ${Math.min(...ratios).toFixed(2)} to 1`, ok: size >= 12 && Math.min(...ratios) >= 4.5 };
    });
  });
  return { n: lines.length, bad: lines.filter((l) => !l.ok).map((l) => l.say) };
};

/** The list as the page has it: day, title and words of each event, and the name and address of each link. Runs in the page. */
const listed = () => [...document.querySelectorAll('.eras li')].map((l) => [l.querySelector('.num').textContent, l.querySelector('b').textContent, l.querySelector('.say').textContent, ...[...l.querySelectorAll('.src a')].map((a) => `${a.textContent.replace(/ ↗$/, '')} ${a.getAttribute('href')}`)].join(' | '));
const row = ([when, , ...rest]) => [when, ...rest].join(' | ');
/** What the card says, and the slider. With `want`, only once they say it. Runs in the page. */
const card = (want) => {
  const c = document.querySelector('.pin'), s = document.querySelector('.scrub input');
  const now = [c.querySelector('.m').textContent, c.querySelector('b').textContent, c.querySelector('p').textContent, ...[...c.querySelectorAll('.src a')].map((a) => `${a.textContent.replace(/ ↗$/, '')} ${a.getAttribute('href')}`), s.getAttribute('aria-valuetext')].join(' | ');
  return (!want || (now === want && +s.value + 1 === parseInt(want.split(' | ').pop()))) && now;
};
const NOW = '2026-12-26T12:00:00Z';
/** What the card has to say of each of them on that day. */
const cards = (last) => [...EVENT.map((e) => [written(e[0]), ...e.slice(1)]), ['26 Dec 2026', ...HERE], [WHEN, ...NEXT(startOf(COPY.fork))], ...last].map(([when, kind, ...rest], i, { length }) => [`${when} · ${kind}`, ...rest, `${i + 1} of ${length}`].join(' | '));
const EVERY = cards(AFTER);
/** Nothing if the card comes to say it, and what it says if not. */
const says = (page, i, all = EVERY) => page.waitForFunction(card, all[i], { timeout: 8000 }).then(() => '', () => page.evaluate(card));

R.group('§1 · what is said, and where it leads');
{
  const flat = EVENTS.map((e) => [e.day, ...e.links.map((l) => l.join(' '))].join(' ')), want = EVENT.map(([day, , , , ...to]) => [day, ...to].join(' '));
  R.ok(want.length === 48 && EVENT.flatMap((e) => e.slice(4)).length === 53 && flat.join() === want.join(), '48 fixed facts with 53 links, each with its day, the name of its source and the link to it', differ(flat, want));
  R.ok(EVENTS.every((e) => /^\d{4}(-\d\d-\d\d)?$/.test(e.day) && !Number.isNaN(Date.parse(e.day)) && e.links.every(([, href]) => href.startsWith('https://'))), 'each day is one, or as much of it as its source names');
  const same = STONES.flatMap((s) => s.facts).filter((f) => EVENTS.some((e) => e.day === f.day)), days = [...new Set(same.map((f) => f.day))];
  const other = days.filter((d) => !same.some((f) => f.day === d && EVENTS.some((e) => e.day === d && e.links.some((l) => l[1] === f.href))));
  R.ok(days.length === 13 && !other.length, `${days.length} days stand in the Journey, too, with the same link`, `${days.length} · ${other.join()}`);

  const page = await open({ js: false }), got = await page.evaluate(listed);
  const list = [...EVENT.map((e) => [written(e[0]), ...e.slice(1)]), ['Today', ...HERE], [WHEN, ...NEXT(startOf(COPY.fork))], ...AFTER], wanted = list.map(row);
  R.ok(got.length === N && got.join('\n') === wanted.join('\n'), `the static page lists all ${N} in their order, word for word and each with its link`, differ(got, wanted));
  const text = tight(await page.$eval('[data-v7-page="timeline"]', (e) => e.textContent)), every = tight(ALL(list).join(''));
  R.ok(text === every, 'and with the title, the card and the names of the eras that is every word of the page', apart(text, every));
  R.ok((await page.$$eval('h1', (e) => e.map((h) => h.id))).join() === 'page-title', 'one h1, and it is #page-title');
  await page.context().close();
}

R.group('§2 · every word can be seen with scripts blocked');
await atOnce([390, 1440], async (width, ok) => {
  const page = await open({ width, js: false });
  const parts = await page.$$eval('[data-v7-page="timeline"] :is(h1, .lede, .pin, .sh > *, .eras h3, .eras li)', (e) => e.map((x, i) => { x.dataset.part = i; return i; }));
  const hidden = [];
  for (const i of parts) {
    const part = `[data-part="${i}"]`;
    await page.$eval(part, (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    hidden.push(...await page.evaluate(hiddenWords, part));
  }
  const empty = await page.$eval('.grains', (e) => e.offsetHeight);
  ok(parts.length === 11 + N && !hidden.length && !empty, `${width} px: ${parts.length} parts, and each can be scrolled to and read whole, with no empty box between them`, [...hidden.slice(0, 5), `${parts.length} parts, and an empty box of ${empty} px`].join(' · '));
  await page.context().close();
});

R.group('§3 · each lantern at its day');
{
  const at = (day) => { const [y, m, d] = day.split('-').map(Number), a = Date.UTC(y, 0, 1); return -330 * (y - 2008.6 + (Date.UTC(y, m - 1, d) - a) / (Date.UTC(y + 1, 0, 1) - a)); };
  const WEEK = 330 / 52, off = [];
  for (const [today, fork, tie = 1] of [['2026-12-26', NONE], ['2027-03-01', NONE, 0], ['2028-02-29', SET('2028-06-01'), 2], ['2029-07-04', SET('2028-06-01')], [null, null]]) {
    const over = fork?.set && fork.date < today, river = riverOf(today && Date.parse(today), fork, { ...DRAFT, tie }), days = [...EVENT.map((e) => HANGS[e[0]] ?? e[0]), ...(over ? [fork.date, today] : [today, fork?.date])];
    river.forEach(({ z, title }, i) => {
      const before = i ? river[i - 1].z : Infinity, want = Math.min(days[i] ? at(days[i]) : Infinity, before - 104);
      if (!(z < before) || Math.abs(z - want) > WEEK) off.push(`${today}: ${title} at ${z.toFixed(0)} for ${want.toFixed(0)}`);
    });
    // the picture hangs them there
    const hung = [], s = scene(), work = s.build({ pt(x, y, z, c, size, kind, seed, k) { if (kind === 3 && size === 13) hung[k] = z; } }, pictureOf(river));
    while (work && !work.next().done);
    river.forEach(({ z, title }, i) => { const pin = s.places[`e${i}`]?.(7)?.[2]; if (hung[i] !== z || pin !== z) off.push(`${today}: ${title} shines at ${hung[i]}, with the line of the card to ${pin}, for ${z}`); });
    if (river.length !== (tie ? 51 : 50) || (river.at(-1).title === 'Jamtis') !== !!tie) off.push(`${today}: ${river.length} lanterns`);
  }
  R.ok(!off.length, 'on five days, with and without a day for the upgrade and with and without Jamtis at the end: in order, within a week of its day, or one lantern behind the one before, and it shines there in the picture', off.slice(0, 3).join(' · '));
}

R.group('§4 · the days that are counted');
/** Keeps what the grains are drawn with. Runs in the page before anything else. */
const record = () => {
  const P = CanvasRenderingContext2D.prototype, { arc, fillText, clearRect } = P, mine = (c) => c.canvas.closest?.('.grains');
  P.clearRect = function (...a) { if (mine(this)) window.__grains = { years: [], all: [] }; return clearRect.apply(this, a); };
  P.fillText = function (s, x, y, ...a) { if (mine(this)) window.__grains.years.push([s, x, y]); return fillText.call(this, s, x, y, ...a); };
  P.arc = function (x, y, ...a) { if (mine(this)) window.__grains.all.push([this.fillStyle, `${x.toFixed(1)} ${y.toFixed(1)}`]); return arc.call(this, x, y, ...a); };
};
await atOnce([
  ['2026-12-26T12:00:00Z', 'UTC', 'Eighteen', '6,630', '4,635', 1440],
  ['2027-01-01T00:00:10Z', 'Pacific/Honolulu', 'Eighteen', '6,636', '4,641', 390],
  ['2027-01-02T23:59:50Z', 'Pacific/Kiritimati', 'Eighteen', '6,637', '4,642', 1440],
  ['2027-10-30T23:59:50Z', 'Pacific/Kiritimati', 'Eighteen', '6,938', '4,943', 1440],
  ['2027-10-31T00:00:10Z', 'Pacific/Honolulu', 'Nineteen', '6,939', '4,944', 1440],
  ['2028-02-29T23:59:50Z', 'Pacific/Kiritimati', 'Nineteen', '7,060', '5,065', 1440],
  ['2028-03-01T00:00:10Z', 'Pacific/Honolulu', 'Nineteen', '7,061', '5,066', 390],
], async ([now, zone, age, paper, monero, width], ok) => {
  const page = await open({ width, now, zone, before: record, reduce: true });
  await page.$eval('.grains', (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const drawn = await page.waitForFunction(() => document.fonts.status === 'loaded' && window.__grains?.all.length && window.__grains, null, { timeout: 8000 }).then((h) => h.jsonValue(), () => ({ years: [], all: [] }));
  const title = await page.$eval('h1', (e) => e.textContent), text = await page.$eval('.grains', (e) => e.parentElement.querySelector('p').textContent);
  ok(title === `${age} years, one river.` && text.startsWith(`${paper} days since the paper. Monero has been there for ${monero} of them, the violet ones.`), `${now.slice(0, 19)} UTC, read at ${width} px in ${zone}: ${age} years, ${paper} days and ${monero}`, `${title} ${text}`);
  // today has a grain of its own, and so has the first day
  const n = (s) => +s.replace(',', '') + 1, count = (...of) => drawn.all.filter(([c]) => of.includes(c)).length, violet = count('#dccbff', '#9c7df0'), days = violet + count('#ffc38e', '#d9803b'), year = +now.slice(0, 4);
  const all = drawn.all.filter(([c]) => c !== '#ffffff').map((g) => g[1]), places = new Set(all), day = now.slice(0, 10);
  // the first grain is the day of the paper, and so each bright one tells its own day
  const lit = drawn.all.filter(([c]) => c === '#ffffff').map((g) => all.indexOf(g[1])), over = COPY.fork.set && COPY.fork.date <= day ? [COPY.fork.date] : [];
  const want = [...EVENT.map((e) => e[0]).filter((d) => d.length > 4), ...over, day].map((d) => (Date.parse(d) - Date.parse(EVENT[0][0])) / 864e5);
  ok(days === n(paper) && violet === n(monero) && places.size === days && lit.join() === want.join(), `and one grain for each day from the first to today, both of them too, with ${want.length} bright ones on the days of the events`, `${days} grains at ${places.size} places, ${violet} violet, ${lit.length} bright: ${differ(lit, want)}`);
  // each name stands over the grain of its first of January. The first year has none: its name stands as far from the second as that one from the third
  const [a, b, c] = drawn.years, off = drawn.years.filter(([y, x, top], i) => {
    if (+y !== 2008 + i) return true;
    if (!i) return !(Math.abs(b?.[1] - x - (c?.[1] - b?.[1])) < 0.5 && b?.[2] === top);
    const [gx, gy] = (all[(Date.UTC(+y, 0, 1) - Date.parse(EVENT[0][0])) / 864e5] ?? '').split(' ').map(Number);
    return !(gx > x && gx - x < 12 && Math.abs(gy - top - 14) < 0.5);
  });
  ok(a && drawn.years.length === year - 2007 && !off.length, `with the names of all ${year - 2007} years, each over its own first day`, `${drawn.years.length} names, ${off.length} not at their place: ${off.slice(0, 3).map(([y, x, top]) => `${y} at ${x.toFixed()}, ${top.toFixed()}`).join(' · ')}`);
  await page.context().close();
});
{
  const page = await browser.newPage();
  await page.route('**/api/**', () => {});
  await page.clock.install({ time: '2027-12-31T23:59:30Z' });
  await page.goto(`${BASE}/learn/timeline`, { waitUntil: 'load' });
  const count = (n) => page.waitForFunction((n) => document.querySelector('.sh p').textContent.startsWith(`${n} days`), n, { timeout: 8000, polling: 100 }).then(() => true, () => page.$eval('.sh p', (e) => e.textContent));
  const before = await count('7,000');
  await page.clock.fastForward(60_000);
  const after = await count('7,001');
  R.ok(before === true && after === true, 'a page that is open at midnight counts on', `${before} · ${after}`);
  await page.context().close();
}

R.group('§5 · what can be pressed');
{
  const page = await open({ now: NOW, reduce: true }), bad = [];
  const press = async (sel, key, i) => { await page.focus(sel); await page.keyboard.press(key); const now = await says(page, i); if (now) bad.push(`${sel} ${key}: ${now}`); };
  await press('.scrub input', 'Home', 0);
  for (let i = 1; i < N && !bad.length; i++) await press('.scrub input', 'ArrowRight', i);
  R.ok(!bad.length, 'the slider goes through all of them by the arrow keys, and the card tells each with its link', bad.splice(0).slice(0, 2).join('\n     '));
  const [earlier, later] = ['Earlier', 'Later'].map((n) => `.scrub [aria-label="${n}"]`);
  await press(later, 'Enter', N - 1);
  await press(earlier, 'Enter', N - 2);
  await press(later, 'Space', N - 1);
  await press('.scrub input', 'Home', 0);
  await press(earlier, 'Space', 0);
  R.ok(!bad.length, 'the two arrows go one back and one on, and not past the ends', bad.splice(0).slice(0, 2).join('\n     '));

  const top = () => page.evaluate(() => { const at = (sel) => Math.round(document.querySelector(sel).getBoundingClientRect().top); return { focus: document.activeElement.getAttribute('aria-label'), stage: at('.stage') - at('main'), header: at('.n-head') }; });
  for (const i of [30, 49]) {
    await press(`.eras li:nth-child(1 of :has([href="${i === 49 ? '/future' : EVENT[i][4].split(' ').pop()}"])) button`, 'Enter', i);
    const now = await top();
    if (now.focus !== 'Event' || now.stage || now.header) bad.push(JSON.stringify(now));
  }
  R.ok(!bad.length, 'an event picked in the list is on the card, the stage is there at once under the header, and the slider has the focus', bad.splice(0).join('\n     '));
  R.ok(await page.evaluate(() => { const c = document.querySelector('.pin'); return c.getAttribute('aria-live') === 'polite' && c.getAttribute('aria-atomic') === 'true' && !!document.querySelector('.fil [role="status"]'); }), 'what the card says is read out, and so is how much of the list is left');

  // the names on the water
  const start = async () => { await press('.scrub input', 'Home', 0); for (let i = 1; i <= 18 && !bad.length; i++) await press('.scrub input', 'ArrowRight', i); };
  await start();
  // the names follow the card in the picture after it
  const names = () => page.waitForFunction(() => { const all = document.querySelectorAll('.rtag'); return all[18].hidden && [...all].some((e) => !e.hidden); }, null, { timeout: 8000 }).catch(() => {}).then(() => page.evaluate(() => [...document.querySelectorAll('.rtag')].flatMap((e, i) => {
    const r = e.getBoundingClientRect(), s = e.closest('[data-stage]').getBoundingClientRect();
    return e.hidden ? [] : [{ i, x: r.left - s.left, y: (r.top + r.bottom) / 2 - s.top, box: [r.left, r.top, r.right, r.bottom] }];
  })));
  const shown = await names(), over = shown.flatMap((a) => shown.filter((b) => b.i > a.i && a.box[0] < b.box[2] && b.box[0] < a.box[2] && a.box[1] < b.box[3] && b.box[1] < a.box[3]).map((b) => `${a.i} and ${b.i}`));
  R.ok(shown.length > 5 && !shown.some((n) => n.i === 18) && !over.length, `${shown.length} names stand on the water, none over another, and not that of the card`, over.join(' · '));
  for (const n of [shown[0], shown.at(-1)]) {
    await page.mouse.click((n.box[0] + n.box[2]) / 2, (n.box[1] + n.box[3]) / 2);
    const now = await says(page, n.i), at = await page.waitForFunction((n) => { const c = document.querySelector('.leads circle'), x = +c?.getAttribute('cx'), y = +c?.getAttribute('cy'); return Math.abs(x + 14 - n.x) < 1 && Math.abs(y + 11 - n.y) < 1; }, n, { timeout: 8000 }).then(() => true, () => false);
    if (now || !at) bad.push(`${n.i}: ${now || 'not at its lantern'}`);
    await start();
  }
  R.ok(!bad.length, 'a name stands beside its own lantern, and a click on it takes you there', bad.splice(0).join('\n     '));
  await page.context().close();
}
{
  // here the picture moves, and the camera is never quite still
  const page = await open({ now: NOW, before: told }), bad = [], left = [], river = riverOf(Date.parse(NOW.slice(0, 10)), COPY.fork);
  await page.waitForSelector('[data-stage] canvas.on');
  await page.addStyleTag({ content: '.rtag::before, .rtag::after { -webkit-text-fill-color: transparent !important; } .rtag { transition: none !important; }' });
  let lines = 0;
  for (const i of [18, 8, 37]) {
    await page.fill('.scrub input', String(i));
    await page.waitForFunction((z) => Math.abs(window.__told[0] - z) < 2, river[i].z, { timeout: 15000 }).catch(() => left.push(i + 1));
    await page.waitForFunction((i) => {
      const c = document.querySelector('.leads circle'), at = [c?.getAttribute('cx'), c?.getAttribute('cy')], w = (window.__rest ??= { at, n: 0 });
      w.n = c && document.querySelectorAll('.rtag')[i].hidden && Math.hypot(at[0] - w.at[0], at[1] - w.at[1]) < 1.5 ? w.n + 1 : 0; w.at = at;
      return w.n > 6 && delete window.__rest;
    }, i, { timeout: 15000, polling: 60 }).catch(() => bad.push(`${i}: it does not come to rest`));
    // the darkest ink on the water is that of a rule, and the pointer gives it to the name, too
    const rule = await page.evaluate(() => { const r = [...document.querySelectorAll('.rtag:not([hidden])')].find((e) => e.style.getPropertyValue('--c') === '#FF6B7F')?.getBoundingClientRect(); return r && [r.x + r.width / 2, r.y + r.height / 2]; });
    if (rule) await page.mouse.move(...rule);
    const got = await page.evaluate(faint, (await page.screenshot()).toString('base64'));
    lines += got.n;
    bad.push(...got.bad.map((b) => `${i}: ${b}`));
  }
  R.ok(!left.length, 'the picture goes along to the event on the card', `not to number ${left.join(' and ')}`);
  R.ok(lines > 20 && !bad.length, `at three places of the river ${lines} lines of names, none under 12 px or under 4.5 to 1`, bad.splice(0).join('\n     '));
  await page.context().close();
}
/** What is switched off, and what is left of it: in the list and on the water. Runs in the page. */
const left = () => ({
  off: [...document.querySelectorAll('.fil button[aria-pressed="false"]')].map((b) => b.textContent.split(' ')[0]).join(),
  list: [...document.querySelectorAll('.eras li')].flatMap((l, i) => (l.checkVisibility() ? [i] : [])),
  names: [...document.querySelectorAll('.rtag')].flatMap((e, i) => (e.hidden ? [] : [i])),
  read: document.querySelector('.fil [role="status"]').textContent,
});
const KIND = [...EVENT.map((e) => e[1]), 'Both', 'Monero', ...AFTER.map((e) => e[1])];
await atOnce([[1440, 'by keys'], [390, 'by touch']], async ([width, how], ok) => {
  const page = await open({ now: NOW, width }), bad = [], want = (...off) => KIND.flatMap((k, i) => (off.includes(k) ? [] : [i])), under = await page.evaluate(hiddenWords, 'h1, .lede, .scrub');
  if (width < 700) ok(!under.length, 'the first screen of a phone has the title, what it is about, and the slider clear of the bar at the foot', under.join(' · '));
  for (const kinds of [['Bitcoin'], ['Monero'], ['Rules'], ['Both'], ['Bitcoin', 'Monero', 'Rules', 'Both']]) {
    for (const on of [false, true]) {
      for (const k of kinds) { const chip = page.locator('.fil button', { hasText: k }); if (width > 700) { await chip.focus(); await page.keyboard.press('Space'); } else await chip.tap(); }
      const now = await page.evaluate(left), rest = want(...(on ? [] : kinds));
      if (now.off !== (on ? '' : kinds.join()) || now.list.join() !== rest.join() || now.read !== `${rest.length} of ${N} events in the list` || now.names.some((i) => !rest.includes(i))) bad.push(`${kinds} ${on ? 'on' : 'off'}: ${JSON.stringify(now)}`);
    }
  }
  ok(!bad.length, `${width} px: each kind goes and comes back ${how}, and all four together, and it is said how many are left`, bad.slice(0, 2).join('\n     '));
  if (width > 700) return page.context().close();
  const tap = async (sel, i, o) => { const lost = await page.locator(sel).tap({ timeout: 8000, ...o }).then(() => '', () => 'cannot be touched'), now = lost || await says(page, i); if (now) bad.push(`${sel}: ${now}`); };
  await tap('.scrub [aria-label="Later"]', 19);
  await tap('.scrub [aria-label="Earlier"]', 18);
  const box = await page.locator('.scrub input').boundingBox();
  await tap('.scrub input', 0, { position: { x: 3, y: box.height / 2 } });
  ok(!bad.length, 'and the slider and its arrows can be used by touch', bad.splice(0).slice(0, 2).join('\n     '));
  await tap(`.eras li:has([href="${EVENT[30][4].split(' ').pop()}"]) button`, 30);
  // it passes the card on its way up, so only where it comes to rest counts
  await page.evaluate(() => new Promise((rest) => { let y = -1, n = 0; const look = () => { n = scrollY === y ? n + 1 : 0; y = scrollY; if (n > 12) rest(); else requestAnimationFrame(look); }; look(); }));
  const whole = await page.evaluate(hiddenWords, '.pin');
  ok(!bad.length && !whole.length, 'an event tapped in the list brings the river back, with the card whole on the screen', [...bad, ...whole].join(' · '));
  await page.context().close();
});

R.group('§6 · the links of the old page');
{
  const was = Object.keys(MEANS), known = [...was, ...GONE], days = [...EVENT.map((e) => e[0]), 'Next'], nowhere = was.filter((s) => !days.includes(MEANS[s]));
  R.ok(OLD.length === 49 && [...known].sort().join() === [...OLD].sort().join() && !nowhere.length, `${was.length} of the 49 events of the old page are here, each at the day of one of these, and the other ${GONE.length} are known`, [...OLD.filter((s) => !known.includes(s)), ...known.filter((s, i) => !OLD.includes(s) || known.indexOf(s) !== i), ...nowhere].join());
  await atOnce([['randomx-activated', 27], ['fcmp-mainnet-hard-fork', 49], [GONE[0], 18], ['constructor', 18], ['2018-10-18', 26], ['next', 49], ...AFTER.map(() => ['jamtis', 50])], async ([e, i], ok) => {
    const page = await open({ now: NOW, at: `?e=${e}` }), now = await says(page, i);
    await page.evaluate(() => { history.pushState(null, '', '?e=bitcoin-pizza-day'); dispatchEvent(new PopStateEvent('popstate', { state: null })); });
    const next = await says(page, 5);
    ok(!now && !next, `${e} opens at the ${i + 1}th, and the next such link goes on to its own`, `${now} ${next}`);
    await page.context().close();
  });
}

R.group('§7 · the start of FCMP++');
await atOnce([
  ['a silent feed leaves what the build knew', undefined, WHEN, startOf(COPY.fork), 49],
  ['other words come through', { ...NONE, label: 'No date set, talks go on' }, 'Next', 'no date set, talks go on', 49],
  ['so does a day', SET('2031-06-05'), '5 Jun 2031', '5 June 2031', 49],
  ['and once it is past, it stands before today', SET('2026-12-01'), '1 Dec 2026', '1 December 2026', 48],
], async ([what, fork, when, start, i], ok) => {
  const page = await open({ fork, now: NOW }), rows = [row(['26 Dec 2026', ...HERE]), row([when, ...NEXT(start)])];
  if (i === 48) rows.reverse();
  rows.push(...AFTER.map(row));
  await page.waitForFunction(([i, r]) => [...document.querySelectorAll('.eras li .say')][i]?.textContent === r, [i, NEXT(start)[2]], { timeout: 8000 }).catch(() => {});
  const got = (await page.evaluate(listed)).slice(48);
  await page.focus('.scrub input'); await page.keyboard.press('End');
  for (let k = N - 1; k > i; k--) await page.keyboard.press('ArrowLeft');
  const all = [...EVERY]; all[i] = [`${when} · Monero`, ...NEXT(start).slice(1), `${i + 1} of ${N}`].join(' | ');
  const now = await says(page, i, all);
  ok(got.join('\n') === rows.join('\n') && !now, what, [differ(got, rows), now].join(' · '));
  await page.context().close();
});

R.group('§8 · Jamtis comes after it, while the facts tie the two');
await atOnce([['leaning for the next fork', 'lean', 1], ['in the next fork', 'done', 2], ['not in the next fork', 'open', 0]], async ([tied, tone, tie], ok) => {
  const words = { ...DRAFT, line: 'Another line.', state: 'Another state', tone, when: `no date set · ${tied}` }, last = LAST({ line: 'Another line.', state: 'Another state' }, tie).map(([w, k, t, x, l]) => [w, k, t, x.replace('line..', 'line.'), l]);
  const all = cards(last), page = await open({ now: NOW, at: '?e=jamtis', protocols: COPY.protocols.map((p) => (p.id === 'jamtis' ? words : p)) });
  await page.waitForFunction(([n, t]) => document.querySelectorAll('.eras li').length === n && document.querySelector('.eras').textContent.includes(t), [all.length, tie ? 'Another state.' : ''], { timeout: 8000 }).catch(() => {});
  // the page opened at the lantern that the build knew. Where that one is gone, the one before it is the last
  const now = await says(page, all.length - 1, all), got = (await page.evaluate(listed)).slice(50), counts = await page.evaluate(() => [document.querySelectorAll('.eras li').length, +document.querySelector('.scrub input').max + 1, document.querySelectorAll('.rtag').length, document.querySelector('.fil [role="status"]').textContent, [...document.querySelectorAll('h2')].at(-1).textContent, [...document.querySelectorAll('.fil button')][1].textContent].join(' | '));
  const n = all.length, want = [n, n, n, `${n} of ${n} events in the list`, `All ${n === 51 ? 'fifty-one' : 'fifty'}, on the bank`, `Monero ${n - 30}`].join(' | ');
  ok(!now && got.join('\n') === last.map(row).join('\n') && counts === want && jamtisOf([words, { id: 'fcmp', when: 'no date set · fork v17', tone: 'lean' }]).tie === tie, `“${tied}”: ${tie ? 'it hangs at the end, with its line, its state and what ties it' : 'it is not there'}, and every count on the page says ${n}`, [now, differ(got, last.map(row)), counts].join(' · '));
  await page.context().close();
});

R.group('§9 · in all of this');
R.ok(!said.length, 'nothing went wrong on any of these pages', said.slice(0, 3).join(' · '));

await browser.close();
process.exit(R.finish());
