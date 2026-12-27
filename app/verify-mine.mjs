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
/** The terminal of each system: its title, and its steps and lines in the order in which somebody types them. */
const TERMS = {
  windows: ['Command prompt', '1 · Your node', 'winNode', '2 · P2Pool, once the node is synced', 'winPool', '3 · The miner', 'winMiner'],
  linux: ['Terminal', '1 · Large pages for all three', 'pages', '2 · Your node', 'node', '3 · P2Pool, once the node is synced', 'pool', '4 · The miner', 'miner', '5 · A quiet answer here is a good one', 'log'],
  macos: ['Terminal', '1 · What the build needs', 'macNeeds', '2 · Get P2Pool', 'macGet', '3 · See which commit you have', 'macCheck', '4 · Build it', 'macBuild', '5 · Your node', 'node', '6 · P2Pool, once the node is synced', 'pool', '7 · The miner', 'miner'],
  android: ['Termux', '1 · What the build needs', 'phoneNeeds', '2 · Get the miner', 'phoneGet', '3 · Check who signed it', 'phoneCheck', '4 · Build it', 'phoneBuild', '5 · Point it at a P2Pool you run at home', 'phoneMiner'],
};
const KEY = '9AC4 CEA8 E66E 35A5 C7CD DC1B 446A 5363 8BE9 4409';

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
const NOTES = [RANDOMX + '#readme', 'RandomX’s own notes'], WAYS = [P2POOL + '#pool-mining-vs-solo-mining-vs-p2pool-mining', 'P2Pool’s comparison'], STEPS = [P2POOL + '#mining-on-gnulinux', 'P2Pool’s own steps'];
/** Each fact: its day, its source, what the link is called, and what it says. */
const KNOWN = {
  memory: [READ, ...NOTES, '2,080 MiB'],
  light: [READ, ...NOTES, '256 MiB'],
  cache: [READ, ...NOTES, '2 MiB'],
  speeds: [READ, RANDOMX + '#cpu-performance', 'RandomX’s own table', 'how fast four processors are'],
  pool: [READ, ...WAYS, '0 to 3%, from 0.001 to 0.01 XMR'],
  alone: [READ, ...WAYS, 'no fee, from 0.6 XMR'],
  p2pool: [READ, ...WAYS, 'no fee, from about 0.00027 XMR'],
  sixHours: [READ, ...WAYS, 'shares go unpaid if P2Pool needs more than six hours for a block'],
  sync: [READ, 'https://github.com/getumbrel/umbrel-apps/blob/master/monero/umbrel-app.yml', 'Umbrel’s Monero app', 'several days'],
  tips: [READ, P2POOL + '#general-considerations', 'Its authors’ advice', 'a new wallet, and a user account with few rights'],
  firstSync: [READ, ...STEPS, 'no more than ten minutes'],
  upload: [READ, ...STEPS, '10 Mbit'],
  unsigned: [READ, P2POOL + '/commits/master', 'P2Pool’s list of commits', 'P2Pool doesn’t sign its source'],
  termux: [READ, 'https://github.com/termux/termux-app#installation', 'Termux’s own notes', 'from F-Droid or its own GitHub page, not from Google Play'],
  key: [READ, XMRIG + '/blob/master/doc/gpg_keys/xmrig.asc', 'XMRig’s key', KEY],
  superbrain: [READ, '/operate/superstress', 'Superbrain', 'P2Pool and XMRig in one app'],
  tail: [READ, 'https://www.getmonero.org/resources/moneropedia/tail-emission.html', 'Tail emission', '0.6 XMR'],
  since: ['2019-11-30', 'https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades', 'Monero’s upgrades', '30 November 2019'],
  reviews: ['2019-08', RANDOMX + '#audits', 'The four reviews', 'four outside reviews'],
  donation: [READ, XMRIG + '#donations', 'XMRig’s notes', '1%'],
};
/** Every link that leaves the site: what it is called, and where it goes. The one of `sync` stands in the sentence itself. */
const LINKS = [
  ...Object.entries(KNOWN).map(([id, [, to, name, says]]) => [id === 'sync' ? says : name, to]).filter(([, to]) => to[0] !== '/'),
  ['Monero', 'https://www.getmonero.org/downloads/'], ['P2Pool', P2POOL + '/releases/latest'], ['XMRig', XMRIG + '/releases/latest'],
  ['P2Pool’s own steps', P2POOL + '#mining-on-windows'], ['Open research', 'https://github.com/monero-project/research-lab/issues'],
].map(([name, to]) => `${name} → ${to}`);
/** And every link inside the site, in the order of the page. */
const INSIDE = ['The Mempool page → /live/mempool', 'Will it fit on your drive? → /operate/node', 'Node → /operate/node', 'Superbrain → /operate/superstress'];
const facts = Object.fromEntries(Object.entries(FACTS).map(([k, f]) => [k, [f.day, f.link, f.of, f.says]]));
R.ok(same(facts, KNOWN), `all ${Object.keys(KNOWN).length} fixed facts have the words, the day and the source this gate knows`, differ(facts, KNOWN));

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
const answer = ({ difficulty, size, rewards, price, p2pool, xmrig }) => ({
  ...(difficulty ? {
    '/api/xmr/tip': { height: 3836621, hash: hex('a'), timestamp: NOW - 40 },
    '/api/xmr/network': { height: 3836622, difficulty, hashrate_ghs: difficulty / 120 / 1e9, target_seconds: 120, major_version: 16, version: '0', database_size: size, synchronized: true, nettype: 'mainnet', adjusted_time: NOW, top_block_hash: hex('a') },
  } : {}),
  '/api/xmr/blocks': rewards?.map((reward, k) => ({ height: 3836621 - k, hash: hex('abc'[k]), timestamp: NOW - 40 - 120 * k, reward: reward * 1e12, difficulty, block_weight: 9e4, tx_count: 30 })),
  '/api/coingecko': price && { monero: { usd: price, usd_24h_change: 1.2 }, bitcoin: { usd: 9e4, usd_24h_change: 0.4 } },
  '/api/feeds?src=upgrade&part=versions': p2pool && { source: 'upgrade', status: 'live', facts: { schema: 1, checkedAt, versions: [version('p2pool', ...p2pool), version('xmrig', ...xmrig)] } },
});
const A = { difficulty: 815733328494, size: 311385128960, rewards: [0.6012, 0.604, 0.6068], price: 412.5, p2pool: ['4.19', '2026-12-01'], xmrig: ['6.27.0', '2026-11-23'] };
/** Twice the network, other rewards, another price, newer versions. */
const B = { difficulty: 1.6e12, size: 342523641856, rewards: [0.7, 0.75, 0.8], price: 88, p2pool: ['5.0.1', '2027-02-03'], xmrig: ['7.1', '2027-03-04'] };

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
  [A, { network: '6.80 GH/s', chain: '311 GB', p2pool: 'P2Pool 4.19, 1 Dec 2026', xmrig: 'XMRig 6.27.0, 23 Nov 2026' }, [['1,178,000', '0.00037 XMR', '$0.15'], ['1,658,000', '0.00026 XMR', '$0.11'], ['3,999,000', '0.00011 XMR', '$0.04'], ['13,329,000', '0.000033 XMR', '$0.01']]],
  [B, { network: '13.33 GH/s', chain: '343 GB', p2pool: 'P2Pool 5.0.1, 3 Feb 2027', xmrig: 'XMRig 7.1, 4 Mar 2027' }, [['2,311,000', '0.00023 XMR', '$0.02'], ['3,252,000', '0.00017 XMR', '$0.01'], ['7,843,000', '0.000069 XMR', 'less than a cent'], ['26,144,000', '0.000021 XMR', 'less than a cent']]],
];
/** The page as it opens: the third processor is picked. */
const asOpened = (k) => ({ ...WANT[k][1], equals: WANT[k][2][2][0], wait: `${HAND[k][1][2].toFixed(1)} years`, earns: WANT[k][2][2][1], worth: WANT[k][2][2][2] });
const shown = Object.values(TERMS).flat().filter((l) => RUN[l]).map((k) => RUN[k]);

/**
 * Every word of the page, line by line and in order. A figure of a feed stands there by its name, and the terminals have
 * lists of their own. Whoever changes a sentence there has to change it here too: on this page a word left out can cost
 * somebody an evening, his coins or his privacy. The size of the chain stands there only once it has come.
 */
const wordsOf = (chain) => `Mine Monero. On the computer you already own.
RandomX is proof of work made for ordinary processors, so yours stays in the race.
Memory
2,080 MiB
Every program reads from it at random. One dot is 32 KiB.
256 MiB
Light mode needs an eighth of it and is much slower. It is meant for checking blocks.
A hit
0.6 XMR and the fees
A hash under the target is a block. Any core can find one.
Your cores
Random programs, all day
Each thread wants 2 MiB of the shared cache. That is what a processor is good at.
Fast mode
Light mode
Start mining ↓
Network
{network}
Model
Memory and cache: RandomX’s own notes ↗
You and the rest of them
One grain is 1,000 computers like the one you pick. All of them together are as fast as the network is now.
Intel i9-9900K
AMD Ryzen 7 1700
Intel i7-8550U
Intel i3-3220
The network equals
{equals}
of the Intel i7-8550U
A block of your own
{wait}
on average, mining alone
What it earns in a day
{earns}
on average, before the power bill
At today’s price: {worth}
Speeds from RandomX’s own table ↗ · the rest from the live feed
Three ways to point it
They are not the same for the network. The steps below all go to P2Pool.
Figures from P2Pool’s comparison ↗
A hosted pool
The easiest. You point a miner at someone’s server. They hold your unpaid coins and decide what you mine, and with enough miners they could attack the network.
Fee
0 to 3%
Paid from
0.001 to 0.01 XMR
Alone
Your own node builds the block, so nobody else chooses anything. You are paid when you find one, and the silences in between are long.
Fee
none
Paid from
0.6 XMR
P2Pool
Our pick
A pool without an operator. It is a chain of its own beside Monero’s, and its blocks pay each miner directly. No one holds your coins.
Fee
none
Paid from
about 0.00027 XMR
The weak spot of P2Pool. If it can’t find a block about every six hours, some of your shares go unpaid. Over time it evens out. That is no promise for your week.
Who found a block can’t be read from the chain alone. The Mempool page marks the pools that prove their blocks with a published key.
Before you paste an address
On P2Pool, your address is public.
P2Pool’s chain is open to read, and it pays miners directly. So make a new wallet just for mining. Monero’s own privacy stays the same. What shows is that this address belongs to a miner, and what it was paid.
Two more tips from its authors: mine from a separate user account with few rights, and use Tor or I2P if you need to.
Its authors’ advice ↗
Start on what you have
Windows, Linux and macOS get all three programs: your node, P2Pool, a miner. A phone gets the miner. Give each one a window of its own, and put the address of a wallet made just for mining, the kind that starts with 4, in place of YOUR_WALLET_ADDRESS.
Your node comes first. It fetches the whole chain${chain}, and that can take several days ↗. Will it fit on your drive? If not, add --prune-blockchain to the line that starts your node. P2Pool works with a pruned one too.
{p2pool}
{xmrig}
Windows
ready-made programs
Linux
ready-made or from source
macOS
P2Pool is a short build
Android
Termux and a compiler
Windows
Get the newest P2Pool and XMRig, unpack both into one folder, and put Monero’s programs into a folder named Monero inside it. Run XMRig once as administrator, so that it gets large memory pages.
Before you unpack a file, compare its SHA-256 with the one on the page you got it from. In PowerShell, Get-FileHash shows yours.
Windows may still block files from the internet. Open each program once, choose More info, then Run anyway, and close it again. If its firewall asks, choose Allow.
Open a command prompt for each step in the folder with P2Pool in it. Typing cmd into its address bar does that.
XMRig shows its own speed, and P2Pool logs each share it takes from you. Both together mean that it works.
The address in the P2Pool line is the one that gets paid.
Nothing here opens your router. For more peers, open ports 18080 and 37888 yourself. Leave 3333 closed, because that is where P2Pool waits for your own miners.
Monero ↗ · P2Pool ↗ · XMRig ↗ · P2Pool’s own steps ↗
Linux
Get Monero, P2Pool and XMRig, and start each one in its own folder. All three want large memory pages, so set them aside first.
Before you unpack a file, compare its SHA-256 with the one on the page you got it from. sha256sum shows yours.
P2Pool’s first sync should take no more than ten minutes. With less than 10 Mbit of upload, use --out-peers 8 --in-peers 16.
XMRig shows its own speed, and P2Pool logs each share it takes from you. Both together mean that it works.
The address in the P2Pool line is the one that gets paid.
Nothing here opens your router. For more peers, open ports 18080 and 37888 yourself. Leave 3333 closed, because that is where P2Pool waits for your own miners.
Monero ↗ · P2Pool ↗ · XMRig ↗ · P2Pool’s own steps ↗
macOS
Monero and XMRig come ready-made. P2Pool is built from source here, in a few commands. Start each one in its own folder.
If P2Pool’s newest release has a file for your Mac, take that instead, compare its SHA-256 too, and go on with step 5.
P2Pool doesn’t sign its source. What you can compare is the commit: step 3 has to print the newest one on its own list.
Before you unpack a file, compare its SHA-256 with the one on the page you got it from. shasum -a 256 shows yours.
macOS may still block a program from the internet. If its SHA-256 was right, go to System Settings, Privacy & Security, and choose Open Anyway.
A laptop gets hot and loud. Give XMRig fewer threads if the fans bother you.
XMRig shows its own speed, and P2Pool logs each share it takes from you. Both together mean that it works.
The address in the P2Pool line is the one that gets paid.
Nothing here opens your router. For more peers, open ports 18080 and 37888 yourself. Leave 3333 closed, because that is where P2Pool waits for your own miners.
Monero ↗ · P2Pool ↗ · XMRig ↗ · P2Pool’s list of commits ↗
Android
To take part, not to earn. The phone must be 64-bit. Install Termux from F-Droid or its own GitHub page, not from Google Play, and don’t mix the two.
Full load means heat, and heat ages a battery. Mine on a charger, somewhere cool, for short stretches.
Go on after step 3 only if it says Good signature with the key 9AC4 CEA8 E66E 35A5 C7CD DC1B 446A 5363 8BE9 4409.
In place of 192.168.1.10 goes the address of the computer that runs your P2Pool.
XMRig shows its own speed, and P2Pool logs each share it takes from you. Both together mean that it works.
The address in the P2Pool line on that computer is the one that gets paid.
Termux’s own notes ↗ · XMRig’s key ↗
Running the node in Docker? Leave out --no-zmq, because P2Pool needs that channel. Open it to your own machine with -p 127.0.0.1:18083:18083 before the image and --zmq-pub=tcp://0.0.0.0:18083 after it, and give P2Pool --rpc-port 18089. More ways to run a node stand under Node. On Umbrel, Superbrain brings P2Pool and XMRig in one app.
Always something to mine for
Every block pays 0.6 XMR and its fees, with no end date. That half is written into the protocol.
The other half is a choice the network keeps making: that RandomX stays kind to processors. It has done so since 30 November 2019, after four outside reviews that year.
Open research ↗ · Tail emission ↗ · Monero’s upgrades ↗ · The four reviews ↗
Good to know
XMRig gives 1% of your mining time to its authors, one minute in every hundred.
An option can raise that. Turning it off takes a change in the source code.
XMRig’s notes ↗`.split('\n');
/** The page as such lines: a new one begins wherever the page itself begins one. */
const lines = (page) => page.$eval(ROOT, (root) => {
  const out = [''], walk = (n) => {
    if (n.nodeType === 3) out[out.length - 1] += n.data;
    if (n.nodeType !== 1 || n.matches('.term, svg')) return;
    const alone = getComputedStyle(n).display !== 'inline';
    if (alone) out.push('');
    if (n.dataset.live) out[out.length - 1] += `{${n.dataset.live}}`; else n.childNodes.forEach(walk);
    if (alone) out.push('');
  };
  walk(root);
  return out.map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
});
const holds = (got, want, when) => R.ok(same(got, want), `every word is the one this gate knows, in ${want.length} lines, ${when}`, [...want.filter((l) => !got.includes(l)).map((l) => 'not there: ' + l), ...got.filter((l) => !want.includes(l)).map((l) => 'there instead: ' + l), 'or in another order'].join('\n     '));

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
      memory: [...at.querySelectorAll('[data-pin=mem] :is(b, p)')].filter(visible).map((e) => e.textContent),
      terms: Object.fromEntries([...at.querySelectorAll('.way')].map((w) => [w.id, [...w.querySelectorAll('.tb, .ln')].filter(visible).map((e) => (e.querySelector('code') ?? e).textContent)])),
      unmarked: [...at.querySelectorAll('.ln code')].filter((e) => [...e.querySelectorAll('mark')].map((m) => m.textContent).join() !== (e.textContent.match(/\/YOUR_DRIVE|YOUR_[A-Z_]+|VERSION|192\.168[\d.]+/g) ?? []).join()).map((e) => e.textContent),
      links: [...at.querySelectorAll('a')].filter((a) => new URL(a.href).origin !== location.origin).map((a) => `${a.textContent.replace(' ↗', '')} → ${a.getAttribute('href')}`),
      facts: [...at.querySelectorAll('a[data-fact]')].filter(visible).flatMap((a) => a.dataset.fact.split(' ').map((id) => [id, a.getAttribute('href')])),
      warned: visible(warning) && !!(warning.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING),
      fields: at.querySelectorAll('input, textarea, select, form, [contenteditable]').length,
      inside: [...at.querySelectorAll('a[href^="/"]')].map((a) => `${a.textContent} → ${a.getAttribute('href')}`),
      small: Math.min(...[...at.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize))),
    };
  }, ROOT);
  R.ok(seen.titles === 1 && !seen.hidden.length, 'one title, and every pin, system, line and paragraph stands there', JSON.stringify(seen.hidden));
  R.ok(same(seen.memory, ['2,080 MiB', 'Every program reads from it at random. One dot is 32 KiB.', '256 MiB', 'Light mode needs an eighth of it and is much slower. It is meant for checking blocks.']), 'and what each of the two modes would say', JSON.stringify(seen.memory));
  const terms = Object.fromEntries(Object.entries(TERMS).map(([id, all]) => [id, all.map((l) => RUN[l] ?? l)]));
  R.ok(!differ(seen.terms, terms) && Object.values(RUN).every((run) => shown.includes(run)), `${shown.length} lines of four systems, each from the list, in its terminal and its place`, differ(seen.terms, terms));
  R.ok(!seen.unmarked.length, 'and what the reader puts his own word for is marked in it', seen.unmarked.join('\n     '));
  R.ok(same([...new Set(seen.links)].sort(), [...new Set(LINKS)].sort()), `${new Set(LINKS).size} links leave the site, and each goes where its name says`, [...seen.links.filter((l) => !LINKS.includes(l)), ...LINKS.filter((l) => !seen.links.includes(l)).map((l) => 'not there: ' + l)].join('\n     '));
  holds(await lines(page), wordsOf(''), 'as long as nobody answers');
  R.ok(same(seen.facts.map(([id]) => id).sort(), Object.keys(KNOWN).sort()) && seen.facts.every(([id, href]) => href === KNOWN[id][1]), `${Object.keys(KNOWN).length} facts, and each links its source`, JSON.stringify(Object.keys(KNOWN).filter((id) => !seen.facts.some(([had]) => had === id))));
  R.ok(seen.warned, 'the warning that an address is public stands before the first line that asks for one');
  R.ok(!seen.fields, 'and the page has no field to put one in', `${seen.fields} are there`);
  R.ok(same(seen.inside, INSIDE) && INSIDE.every((l) => ROUTES.includes(l.split(' → ')[1])), 'the page leads on to Node, and each link inside the site to the page it names', seen.inside.join('\n     '));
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
    await page.click('.dock >> text=Light mode');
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
  holds(await lines(page), wordsOf(', about {chain} today'), 'with those figures');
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
  // with the systems that are closed at the moment
  const all = await page.$eval(ROOT, (e) => e.textContent);
  R.ok(all.match(/H\/s/gi)?.length === 1, 'the network’s is the only speed in the text: how fast a computer is, the table says', `${all.match(/.{0,30}H\/s/gi)}`);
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
  if (!what) holds(await lines(page), wordsOf(''), 'when nobody answers');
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
{
  let free;
  const held = new Promise((done) => (free = done));
  const page = await open(A, { before: (p) => p.route('**/api/xmr/network', async (r) => { await held; await r.fallback(); }) }), said = () => page.$eval('.dr [role=status]', (e) => e.textContent);
  await page.click('text=Intel i9-9900K');
  const early = await page.waitForSelector('.dr [role=status]:not(:empty)', { state: 'attached' }).then(said);
  free();
  await page.waitForFunction((many) => document.querySelector('[data-live=equals]').textContent === many, WANT[0][2][0][0], { timeout: 15000 }).catch(() => {});
  R.ok(early.endsWith('hasn’t come through.') && await said() === '' && (await live(page)).equals === WANT[0][2][0][0], 'which is gone as soon as the figures have come', `${early} → ${await said()}`);
  await page.context().close();
}

/** The button over the picture has led to the warning: all of it is on the screen, below the site's header, and the heading after it too. */
const lands = (page) => page.waitForFunction(() => {
  const box = (e) => e.getBoundingClientRect(), bar = document.querySelector('.topbar'), top = Math.max(0, box(bar).bottom), after = document.querySelector('.warn').closest('section').nextElementSibling.querySelector('h2');
  return box(document.querySelector('.warn')).top >= top - 1 && box(after).bottom <= innerHeight;
}, null, { timeout: 5000 }).then(() => true, () => false);

/* ══ §5 · the other controls, by keyboard ═════════════════════════════════ */
R.group('§5 · by keyboard, with a picture that rests');
{
  const page = await open(A), key = (k) => page.keyboard.press(k);
  await settled(page, asOpened(0));
  const pin = () => page.$eval('[data-pin=mem]', (e) => e.innerText.replace(/\s+/g, ' ')), states = [];
  await page.focus('.dock button');
  for (const go of [['Tab', 'Enter'], ['Shift+Tab', 'Space']]) { for (const k of go) await key(k); states.push([await pressed(page, 'How RandomX runs'), await pin()]); }
  const chip = await page.$$eval('.dock .chip.model', (all) => all.map((e) => e.textContent));
  R.ok(same(chip, ['Model']) && same(states, [['false,true', 'MEMORY 256 MiB Light mode needs an eighth of it and is much slower. It is meant for checking blocks.'], ['true,false', 'MEMORY 2,080 MiB Every program reads from it at random. One dot is 32 KiB.']]), 'light mode and back, each read out and alone in its pane, and the picture is a model', JSON.stringify([chip, states]));
  await key('Tab'); await key('Tab'); await key('Enter');
  const down = await lands(page);
  R.ok(down && await page.$eval('.topbar', (e) => e.getBoundingClientRect().top === 0), 'the button leads down to the warning, with the four systems right below, and the site’s header stays where it is');

  // every system by its arrow, every line by its button, and what the clipboard holds
  const order = [], copied = [];
  await page.focus('[role=tab][aria-selected=true]');
  for (const [w, id] of Object.keys(TERMS).entries()) {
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
  R.ok(same(order, Object.keys(TERMS)), 'four systems, one at a time', order.join());
  R.ok(same(copied, shown), 'each line is copied as it is shown', copied.filter((s, k) => s !== shown[k]).join('\n     '));

  // a browser that does not let the page copy
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); });
  await page.focus('#android .cp'); await key('Enter');
  await page.waitForFunction(() => getSelection().toString(), null, { timeout: 3000 }).catch(() => {});
  const chosen = await page.evaluate(() => [getSelection().toString(), document.activeElement.textContent]);
  R.ok(same(chosen, [RUN.phoneNeeds, 'Selected']) && !page.errors.length, 'where copying is refused, the line is selected instead', JSON.stringify(chosen));
  await page.context().close();
}

{
  const page = await open(A, { height: 800 });
  const hit = await page.$$eval(`${ROOT} .dock :is(a, button)`, (all) => all.map((e) => { const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.x + r.width / 2, r.bottom - 1)); }));
  R.ok(same(hit, [true, true, true]), 'the buttons over the picture stand on the first screen of a window 800 px high', JSON.stringify(hit));
  await page.context().close();
}

/* ══ §6 · touch, and a picture that moves ═════════════════════════════════ */
R.group('§6 · by touch, 390 px, with a picture that moves');
{
  const page = await open(A, { width: 390, height: 844, touch: true, moving: true });
  await settled(page, asOpened(0));
  await page.waitForSelector(`${ROOT} .live canvas.on`, { timeout: 60000 });
  await page.tap('.dock >> text=Light mode');
  await page.tap('text=Start mining');
  const warned = await lands(page);
  await page.tap('text=Intel i9-9900K');
  await page.tap('#tab-android');
  await page.tap('#android .cp >> nth=2');
  await page.waitForFunction(() => document.querySelector('#android [role=status]').textContent === 'Copied.', null, { timeout: 3000 }).catch(() => {});
  const got = [await page.$eval('[data-pin=mem] b', (e) => e.textContent), (await live(page)).wait, await page.isVisible('#android') && !(await page.isVisible('#windows')), await page.evaluate(() => navigator.clipboard.readText())];
  R.ok(warned && same(got, ['256 MiB', '4.5 years', true, RUN.phoneCheck]), 'the mode, the way to the warning, a processor, a system and its line answer to a finger', JSON.stringify([warned, ...got]));
  const small = await page.$$eval(`${ROOT} .cp, ${ROOT} .seg button, ${ROOT} [role=tab]`, (all) => all.filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect()).filter((r) => r.height < 32 || r.width < 40).length);
  R.ok(!small && !page.errors.length, 'nothing to hit is too small for one', `${small} are`);
  await page.context().close();
}

/* ══ §7 · what was ruled ══════════════════════════════════════════════════ */
R.group('§7 · the words that were ruled');
{
  const page = await open(A, { scripts: false }), words = (await text(page)).toLowerCase();
  const gone = /can be turned down|configuration option|randomx 2|guarantee|will earn|you earn|profit|cannot be measured|network share|share of (the )?network|% of the network|yellow words|each one is complete|(randomx|proof of work)[^.]{0,80}\b(will|guaranteed|forever|always)\b/.exec(words);
  R.ok(!gone, 'none of those that are wrong, or that promise something', gone?.[0]);
  await page.context().close();
}

await browser.close();
process.exit(R.finish());
