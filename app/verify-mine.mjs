// verify-mine.mjs — Mine (/operate/mine), the page in src/v7/mine.
//
// The commands, the facts and the arithmetic of the page stand in three files that need nothing else of the
// site. This gate reads them as they are and holds them against lists of its own, typed from the sources and
// worked out by hand: a flag, a port, a day or a speed that changes there has to change here too. Then it opens
// the page: without a script, with two answers of the site's server, with parts of one, with none, by keyboard
// alone, and by touch alone with a picture that moves.
//
// It cannot say whether a command mines, only that it is the one its source gives. The stage and its stills
// belong to verify-stage, colours to verify-contrast, and the width of a phone to verify-mobile.
//
// NO COLD-BOOT BYPASS HERE, and none is to be added: this gate never goes to `/`, holds no array with '/' in
// it, names no R.HOME and does not iterate the canonical ROUTES (it asks that list whether a link is in it).
// verify-coldboot-live §0 reads this file for that.
import { readFileSync } from 'node:fs';
import { BASE, launchChromium, makeReporter } from './verify-lib.mjs';
import { ROUTES } from './scripts/routes.mjs';
import { COMMANDS } from './src/v7/mine/lists/commands.ts';
import { FACTS } from './src/v7/mine/lists/facts.ts';
import { CPUS, dollars, equals, speed, wait } from './src/v7/mine/rig.ts';

const R = makeReporter('verify-mine');
const PAGE = BASE + '/operate/mine', ROOT = '[data-v7-page="mine"]';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** What is in one and not in the other, for the line of a red. */
const differ = (got, want) => [...new Set([...Object.keys(got), ...Object.keys(want)])].filter((k) => !same(got[k], want[k])).map((k) => `${k}: ${JSON.stringify(got[k])}, wanted ${JSON.stringify(want[k])}`).join('\n     ');

/* ══ §1 · the lists ═══════════════════════════════════════════════════════ */
R.group('§1 · commands, facts and arithmetic, against a list of this gate');

const RUN = {
  winNode: '.\\Monero\\monerod.exe --zmq-pub tcp://127.0.0.1:18083 --out-peers 32 --in-peers 64 --add-priority-node=p2pmd.xmrvsbeast.com:18080 --add-priority-node=nodes.hashvault.pro:18080 --enforce-dns-checkpointing --enable-dns-blocklist --no-igd',
  winPool: '.\\p2pool.exe --host 127.0.0.1 --wallet YOUR_WALLET_ADDRESS --mini --no-upnp',
  winMiner: '.\\xmrig.exe -o 127.0.0.1:3333',
  pages: 'sudo sysctl vm.nr_hugepages=3072',
  node: './monerod --zmq-pub tcp://127.0.0.1:18083 --out-peers 32 --in-peers 64 --add-priority-node=p2pmd.xmrvsbeast.com:18080 --add-priority-node=nodes.hashvault.pro:18080 --enforce-dns-checkpointing --enable-dns-blocklist --no-igd',
  pool: './p2pool --host 127.0.0.1 --wallet YOUR_WALLET_ADDRESS --mini --no-upnp',
  miner: './xmrig -o 127.0.0.1:3333',
  log: "grep -E 'WARNING|ERROR' p2pool.log",
  macNeeds: 'brew update && brew install git cmake libuv zmq libpgm curl',
  macGet: 'git clone --recursive https://github.com/SChernykh/p2pool',
  macCheck: 'git -C p2pool log -1 --format=%H',
  macBuild: 'cd p2pool && mkdir build && cd build && cmake .. && make -j$(sysctl -n hw.logicalcpu)',
  phoneNeeds: 'pkg install git build-essential cmake libuv libzmq libcurl openssl',
  phoneGet: 'git clone https://github.com/xmrig/xmrig && mkdir xmrig/build && cd xmrig/build',
  phoneCheck: 'pkg install gnupg && gpg --import ../doc/gpg_keys/xmrig.asc && git verify-commit HEAD',
  phoneBuild: 'cmake .. -DWITH_HWLOC=OFF && make -j$(nproc)',
  phoneMiner: './xmrig -o 192.168.1.10:3333',
};
/** Where each of them stands, in the order in which somebody types them. */
const ON = {
  windows: ['winNode', 'winPool', 'winMiner'],
  linux: ['pages', 'node', 'pool', 'miner', 'log'],
  macos: ['macNeeds', 'macGet', 'macCheck', 'macBuild', 'node', 'pool', 'miner'],
  android: ['phoneNeeds', 'phoneGet', 'phoneCheck', 'phoneBuild', 'phoneMiner'],
};
/** The flags, ports and names that stand in the sentences. */
const CODE = ['--no-zmq', '--out-peers 8 --in-peers 16', '--rpc-port 18089', '--zmq-pub=tcp://0.0.0.0:18083', '-p 127.0.0.1:18083:18083', '192.168.1.10', '9AC4 CEA8 E66E 35A5 C7CD DC1B 446A 5363 8BE9 4409', 'Get-FileHash', 'Monero', 'YOUR_WALLET_ADDRESS', 'sha256sum', 'shasum -a 256'];

const listed = Object.fromEntries(Object.entries(COMMANDS).map(([k, c]) => [k, c.run]));
R.ok(same(listed, RUN), `all ${Object.keys(RUN).length} commands are the ones this gate knows, byte for byte`, differ(listed, RUN));

/** The rules of the list. Each gives the reason why a command breaks it, or nothing. */
const RULES = {
  'no command opens a port to the world': ({ run }) => {
    if (/0\.0\.0\.0|\[::\]|--(public-node|confirm-external-bind|rpc-login|upnp-stratum|rpc-bind-ip|rpc-restricted-bind-ip)/.test(run)) return 'listens for the world';
    // both ask the router for a port unless they are told not to
    if (/^\S*monerod\S* /.test(run) && !/ --no-igd\b/.test(run)) return 'lets the node ask the router';
    return /^\S*p2pool(\.exe)? -/.test(run) && !/ --no-upnp\b/.test(run) ? 'lets P2Pool ask the router' : '';
  },
  'none runs as root without need': ({ run, root }) => {
    const as = /\b(sudo|su|doas)\b/.test(run);
    if (as !== !!root) return as ? 'runs as root and gives no reason' : 'gives a reason and does not run as root';
    return as && run !== 'sudo sysctl vm.nr_hugepages=3072' ? 'runs as root' : '';
  },
  'none fetches a program without the one that checks it': ({ run, check }) => {
    const got = /https?:\/\/\S+|\b(brew|pkg|apt|pip) install\b/.exec(run)?.[0];
    if (!got || /^pkg install gnupg /.test(run)) return ''; // what the check itself is made with, by Termux, which checks it
    if (check === 'itself') return /^(brew update && brew install|pkg install) [\w -]+$/.test(run) ? '' : `fetches ${got} and says that it checks itself`;
    return COMMANDS[check] ? '' : `fetches ${got}`;
  },
  'and each word that is the reader’s own is marked as one': ({ run, own }) => {
    const word = /YOUR_\w+|192\.168\.[\d.]+/.exec(run)?.[0];
    return word === own ? /\b[48][1-9A-HJ-NP-Za-km-z]{94}/.test(run) ? 'has somebody’s address in it' : '' : `has ${word} and marks ${own}`;
  },
};
for (const [rule, broken] of Object.entries(RULES)) {
  const bad = Object.entries(COMMANDS).map(([k, c]) => [k, broken(c)]).filter(([, why]) => why);
  R.ok(!bad.length, rule, bad.map(([k, why]) => `${k} ${why}`).join(', '));
}

const READ = '2026-12-26', RANDOMX = 'https://github.com/tevador/RandomX', P2POOL = 'https://github.com/SChernykh/p2pool', XMRIG = 'https://github.com/xmrig/xmrig';
const WAYS = P2POOL + '#pool-mining-vs-solo-mining-vs-p2pool-mining';
const KNOWN = {
  memory: [READ, RANDOMX + '#readme'],
  light: [READ, RANDOMX + '#readme'],
  cache: [READ, RANDOMX + '#readme'],
  speeds: [READ, RANDOMX + '#cpu-performance'],
  pool: [READ, WAYS],
  alone: [READ, WAYS],
  p2pool: [READ, WAYS],
  sixHours: [READ, WAYS],
  tips: [READ, P2POOL + '#general-considerations'],
  firstSync: [READ, P2POOL + '#mining-on-gnulinux'],
  upload: [READ, P2POOL + '#mining-on-gnulinux'],
  unsigned: [READ, P2POOL + '/commits/master'],
  termux: [READ, 'https://github.com/termux/termux-app#installation'],
  key: [READ, XMRIG + '/blob/master/doc/gpg_keys/xmrig.asc'],
  superbrain: [READ, '/operate/superstress'],
  tail: [READ, 'https://www.getmonero.org/resources/moneropedia/tail-emission.html'],
  since: ['2019-11-30', 'https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades'],
  reviews: ['2019-08', RANDOMX + '#audits'],
  donation: [READ, XMRIG + '#donations'],
};
const facts = Object.fromEntries(Object.entries(FACTS).map(([k, f]) => [k, [f.day, f.link]]));
R.ok(same(facts, KNOWN), `all ${Object.keys(KNOWN).length} fixed facts have the day and the source this gate knows`, differ(facts, KNOWN));

// RandomX's own table, in hashes a second: i9-9900K 5770, Ryzen 7 1700 4100, i7-8550U 1700, i3-3220 510
R.ok(same(CPUS.map((c) => [c.name, c.rate]), [['Intel i9-9900K', 5770], ['AMD Ryzen 7 1700', 4100], ['Intel i7-8550U', 1700], ['Intel i3-3220', 510]]), 'four processors are as fast as in RandomX’s table', JSON.stringify(CPUS));
/** Years until a block, by hand: difficulty / hashes a second / 31,557,600 seconds. In the order of CPUS. */
const HAND = [[815733328494, [4.48, 6.305, 15.205, 50.684]], [1.6e12, [8.787, 12.366, 29.824, 99.414]]];
const off = HAND.flatMap(([d, years]) => years.map((y, k) => [wait(d, CPUS[k].rate), y])).filter(([got, y]) => !/^\d+\.\d years$/.test(got) || Math.abs(parseFloat(got) - y) > 0.0501);
R.ok(!off.length, 'the time to a block is right to a tenth, for four processors and two network rates', JSON.stringify(off));
// 1 H/s against small difficulties, and networks no larger than a room
const SMALL = [[wait(31557600, 1), '1.0 years'], [wait(31557599, 1), '12.0 months'], [wait(864000, 1), '10.0 days'], [wait(9000, 1), '2.5 hours'], [wait(90, 1), '1.5 minutes'], [wait(3, 1), '3.0 seconds'], [equals(51000, 510), '100'], [equals(100, 510), '1'], [speed(6797777737), '6.80 GH/s'], [speed(1.25e6), '1.25 MH/s'], [dollars(0.0099), 'less than a cent'], [dollars(12.345), '$12.35']];
R.ok(SMALL.every(([got, want]) => got === want), 'and stays a sentence for a network of any size', JSON.stringify(SMALL.filter(([got, want]) => got !== want)));

/* ══ the page ═════════════════════════════════════════════════════════════ */
const hex = (c) => c.repeat(64), NOW = Math.floor(Date.now() / 1000);
const version = (id, value, on) => ({ id, name: id, value, on, note: '', links: [] });
/** Later than any copy of the daily facts that a build can have in it, so the page takes the answer. */
const checkedAt = new Date((NOW + 86400) * 1000).toISOString();
/** What the site's server says. What is left out goes unanswered. */
const answer = ({ difficulty, rewards, price, p2pool, xmrig }) => ({
  ...(difficulty ? {
    '/api/xmr/tip': { height: 3836621, hash: hex('a'), timestamp: NOW - 40 },
    '/api/xmr/network': { height: 3836622, difficulty, hashrate_ghs: difficulty / 120 / 1e9, target_seconds: 120, major_version: 16, version: '0', database_size: 3e11, synchronized: true, nettype: 'mainnet', adjusted_time: NOW, top_block_hash: hex('a') },
  } : {}),
  '/api/xmr/blocks': rewards?.map((reward, k) => ({ height: 3836621 - k, hash: hex('abc'[k]), timestamp: NOW - 40 - 120 * k, reward: reward * 1e12, difficulty, block_weight: 9e4, tx_count: 30 })),
  '/api/coingecko': price && { monero: { usd: price, usd_24h_change: 1.2 }, bitcoin: { usd: 9e4, usd_24h_change: 0.4 } },
  '/api/feeds?src=upgrade&part=versions': p2pool && { source: 'upgrade', status: 'live', facts: { schema: 1, checkedAt, versions: [version('p2pool', ...p2pool), version('xmrig', ...xmrig)] } },
});
const A = { difficulty: 815733328494, rewards: [0.6012, 0.604, 0.6068], price: 412.5, p2pool: ['4.19', '2026-12-01'], xmrig: ['6.27.0', '2026-11-23'] };
/** Twice the network, other rewards, another price, newer versions. */
const B = { difficulty: 1.6e12, rewards: [0.7, 0.75, 0.8], price: 88, p2pool: ['5.0.1', '2027-02-03'], xmrig: ['7.1', '2027-03-04'] };

const { browser } = await launchChromium({ gl: true });
async function open(what, { width = 1440, height = 900, scripts = true, moving = false, touch = false, before } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, javaScriptEnabled: scripts, reducedMotion: moving ? 'no-preference' : 'reduce', hasTouch: touch, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage(), says = what ? answer(what) : {};
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.route('**/api/**', (r) => {
    const u = new URL(r.request().url()), body = says[Object.keys(says).find((k) => (u.pathname + u.search).startsWith(k))];
    return body ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }) : r.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
  });
  await before?.(page);
  await page.goto(PAGE, { waitUntil: 'load' });
  if (scripts) await page.waitForFunction(() => document.documentElement.dataset.boot === 'ok');
  return page;
}
const live = (page) => page.$$eval(`${ROOT} [data-live]`, (all) => Object.fromEntries(all.map((e) => [e.dataset.live, e.textContent])));
/** Every answer has reached the page, or a while has passed: what is missing then, the line that asks for it says. */
const settled = (page, want) => page.waitForFunction(([root, want]) => Object.entries(want).every(([k, v]) => document.querySelector(`${root} [data-live="${k}"]`)?.textContent === v), [ROOT, want], { timeout: 15000 }).catch(() => {});
const text = (page) => page.$eval(ROOT, (e) => e.innerText.replace(/\s+/g, ' '));
/** Words that a figure leaves behind when it isn't there. */
const BROKEN = /NaN|undefined|null|Infinity|\[object|— (XMR\b|years|GH)/i;

/** What stands there when nobody answers, and in the static file: an em-dash, or the version in the build's own copy of the daily facts. */
const COPY = JSON.parse(readFileSync(new URL('./src/updates/snapshot/updates.json', import.meta.url), 'utf8'));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (iso) => { const [y, m, d] = iso.slice(0, 10).split('-'); return `${+d} ${MONTHS[m - 1]} ${y}`; };
const inCopy = (id) => { const v = COPY.versions?.find((x) => x.id === id); return v ? `${v.value}, ${day(v.on)}` : '—'; };
const SILENT = { network: '—', equals: '—', wait: '—', earns: '—', worth: '—', p2pool: `P2Pool ${inCopy('p2pool')}`, xmrig: `XMRig ${inCopy('xmrig')}` };

/** By hand, for each processor: how many the network is, a day's part of 720 blocks in XMR, and in dollars. */
const WANT = [
  [A, { network: '6.80 GH/s', p2pool: 'P2Pool 4.19, 1 Dec 2026', xmrig: 'XMRig 6.27.0, 23 Nov 2026' }, [['1,178,000', '0.00037 XMR', '$0.15'], ['1,658,000', '0.00026 XMR', '$0.11'], ['3,999,000', '0.00011 XMR', '$0.04'], ['13,329,000', '0.000033 XMR', '$0.01']]],
  [B, { network: '13.33 GH/s', p2pool: 'P2Pool 5.0.1, 3 Feb 2027', xmrig: 'XMRig 7.1, 4 Mar 2027' }, [['2,311,000', '0.00023 XMR', '$0.02'], ['3,252,000', '0.00017 XMR', '$0.01'], ['7,843,000', '0.000069 XMR', 'less than a cent'], ['26,144,000', '0.000021 XMR', 'less than a cent']]],
];
/** The page as it opens: the third processor is picked. */
const asOpened = (k) => ({ ...WANT[k][1], equals: WANT[k][2][2][0], wait: `${HAND[k][1][2].toFixed(1)} years`, earns: WANT[k][2][2][1], worth: WANT[k][2][2][2] });
const shown = Object.values(ON).flat().map((k) => RUN[k]);

/* ══ §2 · without a script ════════════════════════════════════════════════ */
for (const width of [390, 1440]) {
  R.group(`§2 · scripts blocked, ${width} px`);
  const page = await open(A, { width, scripts: false });
  const seen = await page.evaluate((root) => {
    const at = document.querySelector(root), visible = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getBoundingClientRect().width > 0;
    const first = [...at.querySelectorAll('code')].find((e) => e.textContent.includes('YOUR_WALLET_ADDRESS')), warning = at.querySelector('.warn');
    return {
      titles: document.querySelectorAll('h1#page-title').length,
      hidden: [...at.querySelectorAll('.pin, .way, .way :is(h3, p, li, .ln), section h2, section :is(p, dt, dd):not(.sr-only)')].filter((e) => !visible(e)).map((e) => e.textContent.slice(0, 40)),
      lines: Object.fromEntries([...at.querySelectorAll('.way')].map((w) => [w.id, [...w.querySelectorAll('.ln code')].filter(visible).map((e) => e.textContent)])),
      code: [...at.querySelectorAll('code')].filter((e) => !e.closest('.term')).map((e) => e.textContent),
      facts: [...at.querySelectorAll('a[data-fact]')].filter(visible).flatMap((a) => a.dataset.fact.split(' ').map((id) => [id, a.getAttribute('href')])),
      warned: visible(warning) && !!(warning.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING),
      fields: at.querySelectorAll('input, textarea, select, form, [contenteditable]').length,
      inside: [...at.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute('href')),
      small: Math.min(...[...at.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize))),
    };
  }, ROOT);
  R.ok(seen.titles === 1 && !seen.hidden.length, 'one title, and every pin, system, line and paragraph stands there', JSON.stringify(seen.hidden));
  const lines = Object.fromEntries(Object.entries(ON).map(([id, all]) => [id, all.map((k) => RUN[k])]));
  R.ok(!differ(seen.lines, lines), `${shown.length} lines of four systems, each from the list and in its order`, differ(seen.lines, lines));
  R.ok(same([...new Set(seen.code)].sort(), CODE), `${CODE.length} flags, ports and names in the sentences are the ones this gate knows`, JSON.stringify(seen.code));
  R.ok(same(seen.facts.map(([id]) => id).sort(), Object.keys(KNOWN).sort()) && seen.facts.every(([id, href]) => href === KNOWN[id][1]), `${Object.keys(KNOWN).length} facts, and each links its source`, JSON.stringify(Object.keys(KNOWN).filter((id) => !seen.facts.some(([had]) => had === id))));
  R.ok(seen.warned, 'the warning that an address is public stands before the first line that asks for one');
  R.ok(!seen.fields, 'and the page has no field to put one in', `${seen.fields} are there`);
  R.ok(['/operate/node', '/live/mempool', '/operate/superstress'].every((href) => seen.inside.includes(href)) && seen.inside.every((href) => ROUTES.includes(href)), 'the page leads on to Node, and every link inside the site to a page', seen.inside.join());
  R.ok(seen.small >= 12, 'no text is under 12 px', `${seen.small} px`);
  const figures = await live(page), words = await text(page);
  R.ok(!differ(figures, SILENT) && !BROKEN.test(words), 'no figure stands there but those of the build’s own copy', differ(figures, SILENT));
  await page.context().close();
}

R.group('§2b · the sections and their script, which comes after the picture');
for (const comes of [true, false]) {
  let free;
  const held = new Promise((done) => (free = done));
  const page = await open(A, { before: (p) => p.route('**/assets/mine-below-*.js', async (r) => (comes ? (await held, r.continue()) : r.abort())) });
  const open4 = () => page.$$eval(`${ROOT} .way`, (all) => all.filter((e) => e.checkVisibility()).length);
  if (comes) {
    // figures have come and a button is pressed while they still wait: either could make React throw their text away
    await page.waitForFunction(() => performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/')).length > 3);
    await page.click('text=Light mode');
    await page.waitForSelector('.dock [aria-pressed=true] >> text=Light mode');
    const waiting = [await page.locator(`${ROOT} .ln code`).count(), await open4()];
    free();
    await settled(page, asOpened(0));
    await page.click('#tab-android');
    const kept = await page.evaluate(() => window.__XMR_BOOT__.recoverable.length);
    R.ok(same(waiting, [shown.length, 1]) && await page.isVisible('#android') && !kept && !page.errors.length, 'they stand while it is on its way, and answer once it is there', JSON.stringify({ waiting, kept, errors: page.errors }));
  } else {
    await page.waitForSelector(`${ROOT} .bare`, { timeout: 20000 }).catch(() => {});
    const words = await text(page).catch(() => '');
    R.ok(await open4() === 4 && shown.every((run) => words.includes(run)), 'if it never comes they stay, with every system open', words.slice(0, 120) || 'the page is gone');
  }
  await page.context().close();
}

/* ══ §3 · the figures, and the keyboard ═══════════════════════════════════ */
R.group('§3 · every live figure is what the server says, for each processor, by keyboard');
const pressed = (page, group) => page.$$eval(`[aria-label="${group}"] button`, (all) => all.map((e) => e.getAttribute('aria-pressed')).join());
for (const [k, [what, , rows]] of WANT.entries()) {
  const page = await open(what);
  await settled(page, asOpened(k));
  const got = await live(page);
  R.ok(!differ(got, asOpened(k)) && await pressed(page, 'Your processor') === 'false,false,true,false', `${Object.keys(got).length} figures at ${got.network}`, differ(got, asOpened(k)));
  const seen = [], want = rows.map(([many, xmr, usd], c) => { const years = HAND[k][1][c].toFixed(1) + ' years'; return [many, years, xmr, usd, `${CPUS[c].name}. The network equals ${many} of them. A block of your own: ${years}, on average. In a day: ${xmr}, on average.`]; });
  await page.focus('[aria-label="Your processor"] button');
  for (let c = 0; c < 4; c++) {
    if (c) await page.keyboard.press('Tab');
    await page.keyboard.press(c % 2 ? 'Space' : 'Enter');
    const f = await live(page);
    seen.push([f.equals, f.wait, f.earns, f.worth, await page.$eval('.dr [role=status]', (e) => e.textContent)]);
  }
  R.ok(same(seen, want), 'four processors, each as by hand, and read out', differ(seen, want));
  const words = await text(page);
  R.ok(!BROKEN.test(words) && !page.errors.length, 'and no broken word round them', BROKEN.exec(words)?.[0] ?? page.errors[0]);
  R.ok(words.match(/H\/s/gi)?.length === 1, 'the network’s is the only speed in the text: how fast a computer is, the table says', `${words.match(/.{0,30}H\/s/gi)}`);
  await page.context().close();
}
for (const [what, gone, name] of [
  [null, SILENT, 'a silent feed leaves an em-dash for each that the copy hasn’t either'],
  [{ ...A, price: 0 }, { ...asOpened(0), worth: '—' }, 'without a price only the dollars are missing'],
  [{ ...A, rewards: undefined }, { ...asOpened(0), earns: '—', worth: '—' }, 'without the blocks only what a day earns'],
  [{ ...A, difficulty: 0 }, { ...SILENT, ...Object.fromEntries(['p2pool', 'xmrig'].map((id) => [id, WANT[0][1][id]])) }, 'without the network nothing is worked out from the rest'],
]) {
  const page = await open(what);
  await settled(page, gone);
  // the feed says that it has failed before the page can say that it has nothing
  await page.waitForFunction(() => performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/')).length > 3);
  const got = await live(page), words = await text(page), dot = await page.locator('.dock .dot').count();
  R.ok(!differ(got, gone) && dot === +(gone.network !== '—') && !BROKEN.test(words) && !page.errors.length, name, differ(got, gone));
  await page.context().close();
}

/* ══ §4 · the disc ════════════════════════════════════════════════════════ */
R.group('§4 · a grain for each thousand computers');
/** How many grains of the disc are lit where the spiral puts them, and how many beyond the last one of them. */
const count = (page, grains, most) => page.waitForSelector('.crowd canvas').then((cv) => cv.evaluate((cv, [grains, most]) => {
  const c = cv.getContext('2d'), w = cv.getBoundingClientRect().width, pr = cv.width / w, k = w / 620, mid = w / 2;
  const step = Math.min(2.6 * k, (Math.min(mid - 8 * k, (mid - 30 * k - 27) / 0.814 - 16 * k)) / Math.sqrt(most));
  const all = c.getImageData(0, 0, cv.width, cv.height).data;
  let inside = 0, beyond = 0;
  for (let i = 1; i <= grains + 400; i++) {
    const a = i * 2.399963, r = step * Math.sqrt(i), dx = Math.cos(a) * r, dy = Math.sin(a) * r, at = 4 * (Math.floor((mid + dy) * pr) * cv.width + Math.floor((mid + dx) * pr));
    if (all[at + 3] < 70) continue; // the glow behind them is at most 51
    if (i <= grains) inside++; else if (Math.abs(Math.atan2(dy, dx) + 0.62) > 0.4) beyond++; // up there on the right stands "you"
  }
  return [inside, beyond];
}, [grains, most]));
for (const [what, k, many, most] of [[A, 0, [3999, 13329], 13329], [B, 1, [7843, 26144], 26144]]) {
  const page = await open(what);
  await settled(page, asOpened(k));
  await page.locator('.crowd').scrollIntoViewIfNeeded();
  const first = await count(page, many[0], most);
  await page.click('text=Intel i3-3220');
  await page.waitForFunction((want) => document.querySelector('[data-live=equals]').textContent === want, WANT[k][2][3][0]);
  const last = await count(page, many[1], most);
  R.ok(same([first, last], [[many[0], 0], [many[1], 0]]), `${many.join(' and ')} grains for two processors at ${WANT[k][1].network}`, JSON.stringify([first, last]));
  await page.context().close();
}
{
  const page = await open(null), label = () => page.$eval('.crowd', (e) => e.getAttribute('aria-label'));
  await page.locator('.crowd').scrollIntoViewIfNeeded();
  const orange = await page.waitForSelector('.crowd canvas').then((cv) => cv.evaluate((cv) => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 9 && d[i] - d[i + 2] > 60) n++; return n; }));
  R.ok(!orange && await label() === 'One small dot that is you. How large the network is hasn’t come through.', 'none without the network, and the picture’s label says so', `${orange} points of a disc · ${await label()}`);
  await page.click('text=Intel i9-9900K');
  const said = await page.waitForSelector('.dr [role=status]:not(:empty)', { state: 'attached' }).then((e) => e.textContent());
  R.ok(said === 'Intel i9-9900K. How large the network is hasn’t come through.', 'and a processor picked meanwhile is read out without a figure', said);
  await page.context().close();
}

/* ══ §5 · the other controls, by keyboard ═════════════════════════════════ */
R.group('§5 · by keyboard, with a picture that rests');
{
  const page = await open(A), key = (k) => page.keyboard.press(k);
  await settled(page, asOpened(0));
  const pin = () => page.$eval('[data-pin=mem] [role=status]', (e) => e.innerText.replace(/\s+/g, ' ')), states = [];
  await page.focus('.dock button');
  for (const go of [['Tab', 'Enter'], ['Shift+Tab', 'Space']]) { for (const k of go) await key(k); states.push([await pressed(page, 'How RandomX runs'), await pin()]); }
  R.ok(same(states, [['false,true', '256 MiB Light mode needs an eighth of it and is much slower. It is meant for checking blocks.'], ['true,false', '2,080 MiB Every program reads from it at random. One dot is 32 KiB.']]), 'light mode and back, each read out', JSON.stringify(states));
  await key('Tab'); await key('Tab'); await key('Enter');
  const down = await page.waitForFunction(() => document.querySelector('#start').getBoundingClientRect().top < innerHeight / 2, null, { timeout: 5000 }).then(() => true, () => false);
  R.ok(down && await page.$eval('.topbar', (e) => e.getBoundingClientRect().top === 0), 'the button leads down to the four systems, and the site’s header stays where it is');

  // every system by its arrow, every line by its button, and what the clipboard holds
  const order = [], copied = [];
  await page.focus('[role=tab][aria-selected=true]');
  for (const [w, id] of Object.keys(ON).entries()) {
    if (w) await key('ArrowRight');
    order.push(await page.evaluate(() => { const t = document.activeElement, on = [...document.querySelectorAll('[role=tabpanel]')].filter((e) => e.checkVisibility()); return on.length === 1 && on[0].id === t.getAttribute('aria-controls') && t.getAttribute('aria-selected') === 'true' ? on[0].id : 'none'; }));
    for (const button of await page.locator(`#${id} .cp`).all()) {
      const line = await button.evaluate((e) => document.getElementById(e.getAttribute('aria-describedby')).textContent);
      await button.focus(); await key('Enter');
      await page.waitForFunction((e) => e.textContent === 'Copied', await button.elementHandle(), { timeout: 3000 }).catch(() => {});
      const got = await page.evaluate(() => navigator.clipboard.readText());
      copied.push(got === line && await button.evaluate((e) => e.closest('.term').querySelector('[role=status]').textContent === 'Copied.') ? got : `not ${line}`);
    }
    await page.focus('[role=tab][aria-selected=true]');
  }
  R.ok(same(order, Object.keys(ON)), 'four systems, one at a time', order.join());
  R.ok(same(copied, shown), 'each line is copied as it is shown', copied.filter((s, k) => s !== shown[k]).join('\n     '));

  // a browser that does not let the page copy
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); });
  await page.focus('#android .cp'); await key('Enter');
  await page.waitForFunction(() => getSelection().toString(), null, { timeout: 3000 }).catch(() => {});
  const chosen = await page.evaluate(() => [getSelection().toString(), document.activeElement.textContent]);
  R.ok(same(chosen, [RUN.phoneNeeds, 'Selected']) && !page.errors.length, 'where copying is refused, the line is selected instead', JSON.stringify(chosen));
  await page.context().close();
}

/* ══ §6 · touch, and a picture that moves ═════════════════════════════════ */
R.group('§6 · by touch, 390 px, with a picture that moves');
{
  const page = await open(A, { width: 390, height: 844, touch: true, moving: true });
  await settled(page, asOpened(0));
  await page.waitForSelector(`${ROOT} .live canvas.on`, { timeout: 60000 });
  await page.tap('text=Light mode');
  await page.tap('text=Intel i9-9900K');
  await page.tap('#tab-android');
  await page.tap('#android .cp >> nth=2');
  await page.waitForFunction(() => document.querySelector('#android [role=status]').textContent === 'Copied.', null, { timeout: 3000 }).catch(() => {});
  const got = [await page.$eval('[data-pin=mem] b', (e) => e.textContent), (await live(page)).wait, await page.isVisible('#android') && !(await page.isVisible('#windows')), await page.evaluate(() => navigator.clipboard.readText())];
  R.ok(same(got, ['256 MiB', '4.5 years', true, RUN.phoneCheck]), 'the mode, a processor, a system and its line answer to a finger', JSON.stringify(got));
  const small = await page.$$eval(`${ROOT} .cp, ${ROOT} .seg button, ${ROOT} [role=tab]`, (all) => all.filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect()).filter((r) => r.height < 32 || r.width < 40).length);
  R.ok(!small && !page.errors.length, 'nothing to hit is too small for one', `${small} are`);
  await page.context().close();
}

/* ══ §7 · what was ruled ══════════════════════════════════════════════════ */
R.group('§7 · the words that were ruled');
{
  const page = await open(A, { scripts: false }), words = (await text(page)).toLowerCase();
  const there = ['On P2Pool, your address is public.', 'So make a new wallet just for mining.', 'on average, mining alone', 'on average, before the power bill', 'That is no promise for your week.', 'An option can raise that. Turning it off takes a change in the source code.', 'because P2Pool needs that channel', 'Leave 3333 closed', '0 to 3%', '0.001 to 0.01 XMR', 'about 0.00027 XMR', 'about every six hours', 'can’t be read from the chain alone', 'the rest from the live feed', 'To take part, not to earn.', ...['memory', 'cache', 'firstSync', 'upload', 'unsigned', 'termux', 'key', 'superbrain', 'tail', 'since', 'reviews', 'donation'].map((k) => FACTS[k].says)];
  const missing = there.filter((s) => !words.includes(s.toLowerCase()));
  R.ok(!missing.length, `${there.length} sentences and facts are said`, missing.join(' | '));
  const gone = /can be turned down|configuration option|randomx 2|guarantee|will earn|you earn|profit|cannot be measured|(share|\d%) of the network|yellow words|each one is complete/.exec(words);
  R.ok(!gone, 'and none of those that are wrong, or that promise something', gone?.[0]);
  await page.context().close();
}

await browser.close();
process.exit(R.finish());
