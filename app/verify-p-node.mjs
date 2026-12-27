// verify-p-node.mjs — Node (/operate/node), the page in src/v7/node.
//
// The chain, the facts and the commands of the page stand in three files that need nothing else of the
// site. This gate reads them as they are and holds them against lists of its own: a flag, a port, a path
// or a day that changes there has to change here too. Then it opens the page: without a script, with two answers of the
// site's server, with none, by keyboard alone, by touch alone, and with a picture that moves.
//
// It opens this one page and no other: verify-coldboot-live §0 reads the file for that.
// ci-seconds: 60
import { readFileSync } from 'node:fs';
import { BASE, launchChromium, makeReporter } from './verify-lib.mjs';
import { COMMANDS } from './src/v7/node/lists/commands.ts';
import { FACTS } from './src/v7/node/lists/facts.ts';
import { STARTS, dotsOf, fit, synced, years } from './src/v7/node/chain.ts';

const R = makeReporter('verify-p-node');
const PAGE = BASE + '/operate/node', ROOT = '[data-v7-page="node"]';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** What is in one and not in the other, for the line of a red. */
const differ = (got, want) => [...new Set([...Object.keys(got), ...Object.keys(want)])].filter((k) => !same(got[k], want[k])).map((k) => `${k}: ${JSON.stringify(got[k])}, wanted ${JSON.stringify(want[k])}`).join('\n     ');

/* ══ §1 · the lists ═══════════════════════════════════════════════════════ */
R.group('§1 · commands, facts and arithmetic, against a list of this gate');

const IMAGE = 'ghcr.io/sethforprivacy/simple-monerod:latest';
const RUN = {
  imageCheck: `cosign verify ${IMAGE} --certificate-oidc-issuer https://token.actions.githubusercontent.com --certificate-identity https://github.com/sethforprivacy/simple-monerod-docker/.github/workflows/update-image-on-push.yml@refs/heads/main`,
  imageRun: `sudo docker run -d --restart unless-stopped --name="monerod" -p 127.0.0.1:18089:18089 -v bitmonero:/home/monero/.bitmonero ${IMAGE} --rpc-restricted-bind-ip=0.0.0.0 --rpc-restricted-bind-port=18089 --no-igd --no-zmq --enable-dns-blocklist --prune-blockchain`,
  imageLog: 'sudo docker logs -f monerod',
  piGet: 'wget -O linuxarm8 https://downloads.getmonero.org/cli/linuxarm8',
  piList: 'wget -O hashes.txt https://www.getmonero.org/downloads/hashes.txt && wget -O binaryfate.asc https://raw.githubusercontent.com/monero-project/monero/master/utils/gpg_keys/binaryfate.asc',
  piCheck: `gpg --import binaryfate.asc && gpg --decrypt hashes.txt | grep "$(sha256sum linuxarm8 | cut -d ' ' -f 1)"`,
  piOpen: 'tar xf linuxarm8 --one-top-level=monero-cli --strip-components=1 && cd monero-cli',
  piRun: './monerod --data-dir=/YOUR_DRIVE/monero --prune-blockchain --no-igd --rpc-restricted-bind-ip=127.0.0.1 --rpc-restricted-bind-port=18089 --detach',
  sourceGet: 'git clone --recursive https://github.com/monero-project/monero',
  sourceCheck: 'cd monero && gpg --import utils/gpg_keys/*.asc && git verify-tag vVERSION',
  sourceTag: 'git checkout vVERSION && git submodule update --init --force',
  sourceMake: 'make -j$(nproc)',
  sourceRun: 'cd build/*/*vVERSION*/release/bin && ./monerod --prune-blockchain --no-igd --rpc-restricted-bind-ip=127.0.0.1 --rpc-restricted-bind-port=18089 --detach',
  onionDir: 'HiddenServiceDir /var/lib/tor/monero',
  onionPort: 'HiddenServicePort 18084 127.0.0.1:18084',
  onionStart: 'sudo systemctl restart tor',
  onionName: 'sudo cat /var/lib/tor/monero/hostname',
  stop: './monerod exit',
  outTor: 'tx-proxy=tor,127.0.0.1:9050,16',
  outI2p: 'tx-proxy=i2p,127.0.0.1:4447,16',
  inTor: 'anonymous-inbound=YOUR_ADDRESS.onion:18084,127.0.0.1:18084,16',
  onionAsk: 'curl --socks5-hostname 127.0.0.1:9050 http://YOUR_ADDRESS.onion:18084',
  ask: `curl -s http://localhost:18089/get_info | jq '.height, .target, .nettype'`,
};
const KEY = '81AC 591F E9C4 B65C 5806 AFC3 F0AF 4D46 2A0B DF92', SIGNER = '8777 AB8F 778E E894 87A2 F8E7 F4AC A018 3641 E010';
const listed = Object.fromEntries(Object.entries(COMMANDS).map(([k, c]) => [k, c.run]));
R.ok(same(listed, RUN), `all ${Object.keys(RUN).length} commands are the ones this gate knows, byte for byte`, differ(listed, RUN));

/** The rules of the list. Each gives the reason why a command breaks it, or nothing. */
const RULES = {
  'no command opens a port to the world': ({ run }) => {
    const open = [...run.matchAll(/\s(?:-p|--publish)[ =](\S+)/g)].map((m) => m[1]).filter((p) => !p.startsWith('127.0.0.1:'));
    // inside a container that publishes to this machine alone, the node may listen on every address
    const wide = /0\.0\.0\.0|\[::\]/.test(run) && !/^sudo docker run /.test(run);
    const says = /--(public-node|confirm-external-bind|rpc-login)/.exec(run);
    const upnp = /(^|&& )\.\/monerod (?!exit$)|^sudo docker run /.test(run) && !/ --no-igd\b/.test(run);
    return open.length ? `publishes ${open}` : wide ? 'listens on every address' : says ? says[0] : upnp ? 'asks the router for a port' : '';
  },
  'none runs as root without need': ({ run, root }) => {
    const as = run.includes('sudo ');
    if (as !== !!root) return as ? 'runs as root and gives no reason' : 'gives a reason and does not run as root';
    return as && !/^sudo (docker |systemctl restart tor$|cat \/var\/lib\/tor\/)/.test(run) ? 'runs as root' : '';
  },
  'none fetches a program without the one that checks it': ({ run, check }) => {
    // lists of hashes and keys are what the others are checked with, and a node of one's own is asked, not fetched
    const got = (run.match(/https?:\/\/\S+|ghcr\.io\/\S+/g) ?? []).filter((u) => /^(wget|git clone|sudo docker run|curl)\b/.test(run) && !/\.(txt|asc)$|\/\/localhost|\.onion/.test(u));
    return got.length && !COMMANDS[check] ? `fetches ${got}` : '';
  },
  // wget puts a second file beside the first, and the check and the start would go on with the old one
  'what is fetched a second time takes the place of the first': ({ run }) => {
    const part = run.split(' && ').find((p) => (/^wget /.test(p) ? !/^wget -O (\S+) https:\S+\/\1$/.test(p) : /^cd .*\*/.test(p) && !p.includes('VERSION')));
    return part ? `leaves the old one there: ${part}` : '';
  },
};
for (const [rule, broken] of Object.entries(RULES)) {
  const bad = Object.entries(COMMANDS).map(([k, c]) => [k, broken(c)]).filter(([, why]) => why);
  R.ok(!bad.length, rule, bad.map(([k, why]) => `${k} ${why}`).join(', '));
}

const READ = '2026-12-26', MONERO = 'https://github.com/monero-project/monero', UMBREL = 'https://github.com/getumbrel/umbrel-apps/blob/master/monero/umbrel-app.yml';
const GUIDE = 'https://www.getmonero.org/resources/user-guides/verification-allos-advanced.html', UPGRADES = MONERO + '#scheduled-softwarenetwork-upgrades';
/** Each fact: its day, its source, what the link is called, and what it says. */
const KNOWN = {
  years: [READ, '/live/mempool?block=3577876', 'The first block of 2026', 'how many blocks each year has'],
  twoMinutes: ['2016-03-22', UPGRADES, 'Monero’s upgrades', 'a block every 2 minutes from March'],
  randomx: ['2019-11-30', UPGRADES, 'Monero’s upgrades', 'RandomX in November'],
  ring16: ['2022-08-13', UPGRADES, 'Monero’s upgrades', 'ring size 16 in August'],
  image: [READ, 'https://github.com/sethforprivacy/simple-monerod-docker', 'Image and its notes', 'kept by Seth For Privacy, built from Monero’s source, not official'],
  key: [READ, GUIDE, 'How to check a download', KEY],
  signer: [READ, MONERO + '/tree/master/utils/gpg_keys', 'Monero’s list of keys', SIGNER],
  umbrel: [READ, 'https://github.com/deverickapollo/umbrel-monero', 'The app', 'Monero Node, by deverickapollo'],
  umbrelSpace: [READ, UMBREL, 'What it says of itself', 'about 300 GB'],
  power: [READ, MONERO + '#on-the-raspberry-pi', 'Notes for the Pi', 'a setting for the power of an external drive'],
  jobs: [READ, MONERO + '#compiling-monero-from-source', 'Build notes', 'about 2 GB of memory'],
  pruned: [READ, MONERO + '#pruning', 'Monero’s own notes', 'how much a full and a pruned chain take'],
  memory: [READ, 'https://guides.monero.com/docs/tutorials/monero-node', 'Monero’s guide', '2 GB at least, 4 GB is better'],
  traffic: ['2026-12-27', 'https://guides.monero.com/docs/tutorials/monero-node', 'Monero’s guide', '100 GB a month at least, on a line of 10 Mbps or more'],
  firstSync: [READ, UMBREL, 'Umbrel’s Monero app', 'up to several days'],
  networks: [READ, MONERO + '/blob/master/docs/ANONYMITY_NETWORKS.md', 'Monero’s notes on Tor and I2P', 'only your own transactions go over Tor or I2P'],
};
/** Every link that leaves the site: what it is called, and where it goes. */
const LINKS = [
  ...Object.values(KNOWN).map(([, to, name]) => [name, to]).filter(([, to]) => to[0] !== '/'),
  ['Cosign', 'https://docs.sigstore.dev/cosign/system_config/installation/'], ['Downloads', 'https://www.getmonero.org/downloads/'],
  ['Signed hashes', 'https://www.getmonero.org/downloads/hashes.txt'], ['How to check them', GUIDE],
].map(([name, to]) => `${name} → ${to}`);
const facts = Object.fromEntries(Object.entries(FACTS).map(([k, f]) => [k, [f.day, f.link, f.of, f.says]]));
R.ok(same(facts, KNOWN), `all ${Object.keys(KNOWN).length} fixed facts have the words, the day and the source this gate knows`, differ(facts, KNOWN));

R.ok(same(STARTS, [0, 372369, 892866, 1213861, 1477201, 1738923, 2001315, 2264584, 2527316, 2789763, 3051991, 3315383, 3577876]), 'each year begins with the block read from the chain');
// 720 blocks a day, and 2028 has a day more
const later = years(4400000).slice(13).map((y) => [y.year, y.from, y.guess]);
R.ok(same(later, [[2027, 3840676, true], [2028, 4103476, true], [2029, 4366996, true]]) && years(3836622).length === 13, 'years after the last one read are worked out, and marked as such', JSON.stringify(later));
const FITS = [[311.385, 256, false], [311.385, 512, true, 61, 201], [311.385, 1000, true, 31, 689], [311.385, 2000, true, 16, 1689], [100, 256, true, 39, 156], [0.4, 256, true, 1, 256], [511.4, 512, true, 99, 1], [512, 512, false]];
const wrong = FITS.filter(([gb, drive, fits, percent, left]) => { const f = fit(gb, drive); return f.fits !== fits || (fits && (f.percent !== percent || f.left !== left)); });
R.ok(!wrong.length, `${FITS.length} chains on a drive come out as by hand`, JSON.stringify(wrong));
R.ok(same([0, 5.25, 10.5, 12, 13].map(synced), [0, 0.5, 1, 1, 0]) && dotsOf(3836622) === 38366, 'the model of a first sync runs from none to all, rests, and begins again');

/* ══ the page ═════════════════════════════════════════════════════════════ */
const hex = (c) => c.repeat(64), NOW = Math.floor(Date.now() / 1000);
const version = (id, value, on) => ({ id, name: id, value, on, note: '', links: [] });
/** Later than any copy of the daily facts that a build can have in it, so the page takes the answer. */
const checkedAt = new Date((NOW + 86400) * 1000).toISOString();
/** What the site's server says. `facts: false` leaves the daily facts out, `chain: false` the node. */
const answer = ({ height, db, monero, on, app, full, pruned, chain = true }) => ({
  ...(chain ? {
    '/api/xmr/tip': { height: height - 1, hash: hex('a'), timestamp: NOW - 40 },
    '/api/xmr/network': { height, difficulty: 8e11, hashrate_ghs: 6.7, target_seconds: 120, major_version: 16, version: '0', database_size: db, synchronized: true, nettype: 'mainnet', adjusted_time: NOW, top_block_hash: hex('a') },
    '/api/xmr/blocks': [{ height: height - 1, hash: hex('a'), timestamp: NOW - 40, reward: 6e11, difficulty: 8e11, block_weight: 9e4, tx_count: 30 }],
  } : {}),
  '/api/feeds?src=upgrade&part=versions': monero && { source: 'upgrade', status: 'live', facts: { schema: 1, checkedAt, versions: [version('monero', monero, on), version('monero-node', app, on)] } },
  '/api/feeds?src=upgrade&part=sizes': full && { source: 'upgrade', status: 'live', facts: { schema: 1, checkedAt, sizes: { full, pruned, on: '2026-12-01', note: '', links: [] } } },
});
const A = { height: 3836622, db: 311385128960, monero: '0.18.5.5', on: '2026-12-07', app: '0.18.5.6', full: 300, pruned: 100 };
/** A tenth more of everything, and newer versions. */
const B = { height: 4220284, db: 342523641856, monero: '0.19.1', on: '2027-02-03', app: '0.19.0.2', full: 330, pruned: 110 };

const { browser } = await launchChromium({ gl: true });
async function open(what, { width = 1440, height = 900, to = '', scripts = true, moving = false, touch = false, before } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, javaScriptEnabled: scripts, reducedMotion: moving ? 'no-preference' : 'reduce', hasTouch: touch, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage(), says = what ? answer(what) : {};
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.route('**/api/**', (r) => {
    const u = new URL(r.request().url()), body = says[Object.keys(says).find((k) => (u.pathname + u.search).startsWith(k))];
    return body ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }) : r.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
  });
  await before?.(page);
  await page.goto(PAGE + to, { waitUntil: 'load' });
  if (scripts) await page.waitForFunction(() => document.documentElement.dataset.boot === 'ok');
  return page;
}
const live = (page) => page.$$eval(`${ROOT} [data-live]`, (all) => Object.fromEntries(all.map((e) => [e.dataset.live, e.textContent])));
/** Every answer has reached the page, or a while has passed: what is missing then, the line that asks for it says. */
const settled = (page, want) => page.waitForFunction(([root, want]) => Object.entries(want).every(([k, v]) => document.querySelector(`${root} [data-live="${k}"]`)?.textContent === v), [ROOT, want], { timeout: 15000 }).catch(() => {});
const text = (page) => page.$eval(ROOT, (e) => e.innerText.replace(/\s+/g, ' '));
/** Words that a figure leaves behind when it isn't there. */
const BROKEN = /NaN|undefined|null|Infinity|\[object|\b0 GB/;

/**
 * What stands there when nobody answers, and in the static file: the build's own copy of the daily facts. As long as it has
 * neither versions nor sizes, that is an em-dash for each figure, and the commands have the reader's own word in them.
 */
const COPY = JSON.parse(readFileSync(new URL('./src/updates/snapshot/updates.json', import.meta.url), 'utf8'));
const inCopy = (id) => COPY.versions?.find((v) => v.id === id), had = COPY.sizes && fit(COPY.sizes.full, 512);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (iso) => { const [y, m, d] = iso.slice(0, 10).split('-'); return `${+d} ${MONTHS[m - 1]} ${y}`; };
const SILENT = {
  newest: '—', year: '—', height: '—', app: inCopy('monero-node')?.value ?? '—',
  monero: `Monero ${inCopy('monero') ? `${inCopy('monero').value}, ${day(inCopy('monero').on)}` : '—'}`,
  ...(inCopy('monero') ? { build: inCopy('monero').value } : {}),
  drive: !had ? '—' : had.fits ? `${had.percent}% full` : 'too small',
  ...(had ? { size: `${Math.round(COPY.sizes.full)} GB` } : {}),
};
const runs = (v) => Object.values(RUN).map((run) => run.replace('VERSION', v ?? 'VERSION')).sort();
/** Each terminal: whose lines they are, and its steps and commands in the order in which somebody types them. */
const TERMS = [
  ['Terminal', '1 · Check who built the image', 'imageCheck', '2 · Start your node', 'imageRun', '3 · Watch it sync', 'imageLog'],
  ['What to get', 'Monero GUI from getmonero.org', 'Check the hash against the signed list before you open it'],
  ['App Store', `Monero Node ${SILENT.app}, by deverickapollo`, 'It asks for about 300 GB and warns that the first sync can take several days'],
  ['Terminal, on the Pi', '1 · Get Monero, the list of hashes and its key', 'piGet', 'piList', '2 · Check them', 'piCheck', '3 · Start your node', 'piOpen', 'piRun'],
  ['Terminal', '1 · Get the source', 'sourceGet', '2 · Check who signed it', 'sourceCheck', '3 · Build it', 'sourceTag', 'sourceMake', '4 · Start your node', 'sourceRun'],
  ['/etc/tor/torrc', 'onionDir', 'onionPort'],
  ['Terminal', 'onionStart', 'onionName'],
  ['~/.bitmonero/bitmonero.conf', 'outTor', 'outI2p', 'inTor'],
  ['Terminal', 'Stop your node, and start it as before', 'stop', 'Then ask for its onion address', 'onionAsk'],
  ['Terminal', 'ask', '—120"mainnet"'],
];
/** The labels beside the tower, but for the year that still runs. */
const FULL = ['2014 372,369', '2015 520,497', '2016 320,995 a block every 2 minutes from March', '2017 263,340', '2018 261,722', '2019 262,392 RandomX in November', '2020 263,269', '2021 262,732', '2022 262,447 ring size 16 in August', '2023 262,228', '2024 263,392', '2025 262,493'];

const WANT = [
  [A, { newest: '3,836,621', year: '258,746', monero: 'Monero 0.18.5.5, 7 Dec 2026', app: '0.18.5.6', build: '0.18.5.5', drive: '61% full', size: '311 GB', height: '3836622' }, ['2026 258,746'], 201],
  [B, { newest: '4,220,283', year: 'about 116,808', monero: 'Monero 0.19.1, 3 Feb 2027', app: '0.19.0.2', build: '0.19.1', drive: '67% full', size: '343 GB', height: '4220284' }, ['2026 about 262,800', '2027 about 262,800', '2028 about 116,808'], 169],
];

/** What each button over the picture says about the tower. */
const SAYS = ['One dot is 100 blocks, one floor is a year.', 'A pruned node keeps one part in eight whole, and the newest blocks.', 'A first sync fetches and checks every block, oldest first.'];

/**
 * Every word of the page, line by line and in order. A figure of a feed stands there by its name, and the terminals and the
 * years beside the tower have lists of their own. Whoever changes a sentence there has to change it here too: on this page
 * a word left out can cost somebody an evening, his coins or his privacy.
 */
const wordsOf = (build, drive) => `Every block, checked by you.
A full Monero node keeps the whole chain and checks all of it. Yours, not someone else’s.
Newest block
{newest}
It lands on top, and your node checks it against the whole chain.
The other nodes
Each one checks for itself
No node takes another one’s word for it. That is what keeps the rules in place.
Full node
Pruned node
Play the first sync
Pick a way in ↓
One dot is 100 blocks, one floor is a year.
A pruned node keeps one part in eight whole, and the newest blocks.
A first sync fetches and checks every block, oldest first.
Blocks of each year, read from the chain: The first block of 2026 · Monero’s upgrades ↗
Five ways in
The first sync then runs on its own.
{monero}
Docker
a server or a home box
The app
Windows, macOS or Linux
Umbrel
one click on a home server
Raspberry Pi 5
quiet, on all day
From source
bare metal, nothing taken on trust
Docker
One container that keeps itself running. This one starts a pruned node. Leave out --prune-blockchain for the full chain.
The image is kept by Seth For Privacy and built from Monero’s source. It is not an official one. Cosign ↗ tells you whether yours was really built there.
Port 18089 stays on your own machine here. Docker opens ports past your firewall, so publish it only on purpose.
Your node finds others by itself. If others should find yours too, publish port 18080 as well.
Image and its notes ↗
The app
The official wallet brings its own node. Install it, pick Simple mode (bootstrap) or Advanced mode, and it starts to sync. A good first node.
Plain Simple mode uses other people’s nodes and never gets you one of your own.
Downloads ↗ · Signed hashes ↗ · How to check them ↗
Umbrel
Monero Node in the official app store, with a page of its own for peers, sync and the mempool.
Transactions you send go out over Tor. Blocks still sync over your normal connection.
The app ↗ · What it says of itself ↗
Raspberry Pi 5
A quiet box that stays on all day. Put the chain on an external NVMe drive, not on the card.
Go on only if the check says Good signature with the key 81AC 591F E9C4 B65C 5806 AFC3 F0AF 4D46 2A0B DF92, and ends with the line of your file.
In place of /YOUR_DRIVE goes the folder that lsblk lists under MOUNTPOINTS for your drive.
Give an external drive enough power. Monero’s own notes name the setting for it.
Downloads ↗ · How to check a download ↗ · Notes for the Pi ↗
From source
Build it yourself. The notes name the packages that your system needs first.
Go on after step 2 only if it says Good signature with the key 8777 AB8F 778E E894 87A2 F8E7 F4AC A018 3641 E010. Now and then another maintainer signs. Then find that key in Monero’s own list first.
Give each parallel job about 2 GB of memory, or lower the number.
${build ? 'These lines build {build}, the newest one.' : 'Put the number of the newest version in the place of VERSION.'}
Monero’s list of keys ↗ · Build notes ↗
Will it fit on your drive?
One grain is one gigabyte.
Full
Pruned
256 GB
512 GB
1 TB
2 TB
{drive}
${drive}
Full and pruned: Monero’s own notes ↗
What it asks for
Memory
2 GB
at least. 4 GB is better.
Monero’s guide ↗
Traffic
100 GB a month
at least, on a line of 10 Mbps or more.
Monero’s guide ↗
First sync
up to several days
until it has caught up. Then it stays in step.
Umbrel’s Monero app ↗
Behind Tor and I2P
The transactions you send leave through Tor or I2P, so the nodes that get them don’t see your address. Only those go that way. Blocks still sync over your normal connection.
Install tor and i2pd, and let them start with the system. The ports your node uses are open to your own machine only.
Two lines in Tor’s own file give your node an onion address. Start Tor again and read it.
Add three lines to ~/.bitmonero/bitmonero.conf, with your own onion address. Make the folder and the file if they aren’t there.
Stop your node in the folder of monerod, and start it as before. A second start alone changes nothing.
Ask for your onion address through Tor. An empty reply is the right one: your node is there, and it is no website.
This is for a node that runs on the machine itself, as from source or on the Pi. If no other node can be reached that way, your transactions wait. Monero’s own notes still call it experimental.
Monero’s notes on Tor and I2P ↗
Is it in step?
Ask it for its height. That is the number of blocks it holds, one more than the number of the newest one. It grows by one about every two minutes.
You need curl and jq for it. The app’s own node, and one that you start without options, answer on port 18081.
If nothing comes back, start your node once without --detach. It then says what is wrong.`.split('\n');
/** Two lines go with the answers. When nobody answers, and in the static file, they go with the build's own copy. */
const WAITS = wordsOf(!!inCopy('monero'), !had ? 'The size of the chain hasn’t come through.'
  : `The whole chain takes about {size}, as of ${new Date(COPY.sizes.on).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}. ${had.fits ? `That leaves ${had.left} GB on this drive.` : `It doesn’t fit on this drive.${fit(COPY.sizes.pruned, 512).fits ? ' A pruned node does.' : ''}`}`);
/** The page as such lines: a new one begins wherever the page itself begins one. */
const lines = (page) => page.$eval(ROOT, (root) => {
  const out = [''], walk = (n) => {
    if (n.nodeType === 3) out[out.length - 1] += n.data;
    if (n.nodeType !== 1 || n.matches('.term, .ytags, svg')) return;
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
    const at = document.querySelector(root), shown = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getBoundingClientRect().width > 0;
    return {
      titles: document.querySelectorAll('h1#page-title').length,
      hidden: [...at.querySelectorAll('.way, .way :is(h3, p, li, .ln), section h2, section p, .ask li, .st li, .ytag')].filter((e) => !shown(e)).map((e) => e.textContent.slice(0, 40)),
      says: [...at.querySelectorAll('.says p')].filter(shown).map((e) => e.textContent),
      terms: [...at.querySelectorAll('.term')].map((t) => [t.querySelector('.tb').textContent, ...[...t.querySelectorAll('.ln')].filter(shown).map((l) => (l.querySelector('code') ?? l).textContent)]),
      unmarked: [...at.querySelectorAll('.ln code')].filter((e) => [...e.querySelectorAll('mark')].map((m) => m.textContent).join() !== (e.textContent.match(/\/YOUR_DRIVE|YOUR_[A-Z_]+|VERSION|192\.168[\d.]+/g) ?? []).join()).map((e) => e.textContent),
      links: [...at.querySelectorAll('a')].filter((a) => new URL(a.href).origin !== location.origin).map((a) => `${a.textContent.replace(' ↗', '')} → ${a.getAttribute('href')}`),
      facts: [...at.querySelectorAll('a[data-fact]')].filter(shown).flatMap((a) => a.dataset.fact.split(' ').map((id) => [id, a.getAttribute('href')])),
      years: [...at.querySelectorAll('.ytag')].map((e) => [...e.children].map((c) => c.textContent).join(' ')),
    };
  }, ROOT);
  R.ok(seen.titles === 1 && !seen.hidden.length, 'one title, and every way, line and paragraph stands there', JSON.stringify(seen.hidden));
  R.ok(same(seen.says, SAYS), 'and what each button over the picture would say', JSON.stringify(seen.says));
  const terms = TERMS.map((t) => t.map((l) => RUN[l]?.replace('VERSION', inCopy('monero')?.value ?? 'VERSION') ?? l));
  R.ok(!differ(seen.terms, terms) && same(TERMS.flat().filter((l) => RUN[l]).sort(), Object.keys(RUN).sort()), `each of the ${Object.keys(RUN).length} commands stands there once, in its terminal and its place`, differ(seen.terms, terms));
  R.ok(!seen.unmarked.length, 'and what the reader puts his own word for is marked in it', seen.unmarked.join('\n     '));
  R.ok(same([...new Set(seen.links)].sort(), [...new Set(LINKS)].sort()), `${new Set(LINKS).size} links leave the site, and each goes where its name says`, [...seen.links.filter((l) => !LINKS.includes(l)), ...LINKS.filter((l) => !seen.links.includes(l)).map((l) => 'not there: ' + l)].join('\n     '));
  R.ok(same(seen.facts.map(([id]) => id).sort(), Object.keys(KNOWN).sort()) && seen.facts.every(([id, href]) => href === KNOWN[id][1]), `${Object.keys(KNOWN).length} facts, and each links its source`, JSON.stringify(seen.facts.filter(([id, href]) => href !== KNOWN[id]?.[1])));
  holds(await lines(page), WAITS, 'as long as nobody answers');
  R.ok(same(seen.years, [...FULL, '2026 —']), 'the blocks of each full year are there with what happened in it, and the running one waits', JSON.stringify(seen.years));
  const figures = await live(page), words = await text(page);
  R.ok(!Object.keys({ ...figures, ...SILENT }).some((k) => figures[k] !== SILENT[k]) && !BROKEN.test(words), 'no figure stands there but those of the build’s own copy', differ(figures, SILENT));
  await page.context().close();
}

R.group('§2b · the sections and their script, which comes after the picture');
for (const comes of [true, false]) {
  let free;
  const held = new Promise((done) => (free = done));
  const page = await open(A, { before: (p) => p.route('**/assets/node-below-*.js', async (r) => (comes ? (await held, r.continue()) : r.abort())) });
  const shows = () => page.$$eval(`${ROOT} .way`, (all) => all.filter((e) => e.checkVisibility()).length);
  if (comes) {
    // figures have come and a button is pressed while they still wait: either could make React throw their text away
    await page.waitForFunction(() => performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/')).length > 3);
    await settled(page, { newest: WANT[0][1].newest });
    await page.click('text=Pruned node');
    await page.waitForSelector('.dock [aria-pressed=true] >> text=Pruned node');
    const waiting = [await page.locator(`${ROOT} .ln code`).count(), await shows()];
    free();
    await settled(page, WANT[0][1]);
    await page.click('#tab-pi');
    const kept = await page.evaluate(() => window.__XMR_BOOT__.recoverable.length);
    R.ok(same(waiting, [28, 1]) && await page.isVisible('#pi') && !kept && !page.errors.length, 'they stand while it is on its way, and answer once it is there', JSON.stringify({ waiting, kept, errors: page.errors }));
  } else {
    await page.waitForSelector(`${ROOT} .bare`, { timeout: 20000 }).catch(() => {});
    const words = await text(page).catch(() => '');
    R.ok(await shows() === 5 && runs(inCopy('monero')?.value).every((run) => words.includes(run)), 'if it never comes they stay, with every way open', words.slice(0, 120) || 'the page is gone');
  }
  await page.context().close();
}

/* ══ §3 · the figures ═════════════════════════════════════════════════════ */
R.group('§3 · every live figure is what the server says');
for (const [what, want, last, left] of WANT) {
  const page = await open(what);
  await settled(page, want);
  const got = await live(page), words = await text(page);
  R.ok(same(got, want), `${Object.keys(want).length} figures at ${want.newest} blocks`, differ(got, want));
  R.ok(!BROKEN.test(words) && !page.errors.length, 'and no broken word round them', BROKEN.exec(words)?.[0] ?? page.errors[0]);
  holds(await lines(page), wordsOf(true, `The whole chain takes about {size}, read from the node behind this site. That leaves ${left} GB on this drive.`), 'with those figures');
  // the picture rests here: it shows the tower of the day on which its still was taken, and no year that began later
  const tags = await page.$$eval(`${ROOT} .ytag`, (all) => all.map((e) => { const r = e.getBoundingClientRect(); return [[...e.children].map((c) => c.textContent).join(' '), r.right > 0 ? Math.round(r.top) : null]; }));
  R.ok(same(tags.map(([says]) => says), [...FULL, ...last]) && tags.every(([, y], k) => (k < 13 ? !k || y < tags[k - 1][1] : y === null)), `${tags.length} years, those worked out say “about”, and each stands above the one before or is not in the picture`, JSON.stringify(tags));
  await page.context().close();
}
{
  const page = await open({ ...A, monero: '0.18.5.5; echo x' });
  await settled(page, { monero: 'Monero 0.18.5.5; echo x, 7 Dec 2026' });
  const code = await page.$$eval(`${ROOT} .ln:not(.out) code`, (all) => all.map((e) => e.textContent));
  R.ok((await live(page)).monero.includes('echo') && same(code.sort(), runs(null)), 'nothing but a version gets into a command', JSON.stringify(code.filter((c) => c.includes('echo'))));
  await page.context().close();
}
{
  const page = await open({ ...A, db: 600e9, full: 600, pruned: 270 });
  await settled(page, { size: '600 GB' });
  const says = async (gb) => { await page.click(`[aria-label="Size of the drive"] >> text=${gb}`); return page.$eval('.dr [role=status] .mut', (e) => e.textContent); };
  const both = [await says('512 GB'), await says('256 GB')];
  R.ok(both[0].endsWith(' It doesn’t fit on this drive. A pruned node does.') && both[1].endsWith(' It doesn’t fit on this drive.'), 'a pruned node is named only for a drive on which it fits', JSON.stringify(both));
  await page.context().close();
}
{
  const page = await open(null);
  // the feed says that it has failed before the page can say that it has nothing
  await page.waitForFunction(() => performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/')).length > 3);
  const got = await live(page), words = await text(page), code = await page.$$eval(`${ROOT} .ln:not(.out) code`, (all) => all.map((e) => e.textContent));
  R.ok(!Object.keys({ ...got, ...SILENT }).some((k) => got[k] !== SILENT[k]), 'a silent feed leaves an em-dash for each that the copy hasn’t either', differ(got, SILENT));
  holds(await lines(page), WAITS, 'when nobody answers');
  R.ok(!BROKEN.test(words) && !page.errors.length, 'and no broken word, and nothing thrown', BROKEN.exec(words)?.[0] ?? page.errors[0]);
  R.ok(same([...code].sort(), runs(inCopy('monero')?.value)), 'and the commands wait for the reader’s own words');
  await page.context().close();
}
{
  const page = await open({ ...A, chain: false });
  await settled(page, { size: '300 GB' });
  const words = await text(page);
  R.ok(words.includes('The whole chain takes about 300 GB, as of December 2026. That leaves 212 GB on this drive.') && !words.includes('read from the node'), 'without a node, the size is that of the notes, with its month');
  await page.context().close();
}

/* ══ §4 · a chain that grows ══════════════════════════════════════════════ */
R.group('§4 · a tenth more blocks, in the tower and on the drive');
const seen = [];
for (const [what, want] of WANT) {
  const page = await open(what, { width: 1200, height: 760, moving: true });
  await settled(page, want);
  // both the chain and its picture have to be there: a tag without a place has never been moved by the scene
  await page.waitForSelector(`${ROOT} .live canvas.on`, { timeout: 60000 });
  await page.waitForFunction((root) => [...document.querySelectorAll(`${root} .ytag`)].every((e) => e.style.transform), ROOT, { timeout: 20000 }).catch(() => {});
  const tower = await page.$$eval(`${ROOT} .ytag`, (all) => Object.fromEntries(all.map((e) => [e.dataset.at, +(/, ([-\d.]+)px/.exec(e.style.transform)?.[1] ?? NaN)])));
  await page.locator('.drive').scrollIntoViewIfNeeded();
  await page.waitForSelector('.drive canvas');
  const grains = await page.$eval('.drive canvas', (cv) => {
    const c = cv.getContext('2d'), px = cv.width / 40;
    let lit = 0;
    for (let i = 0; i < 512; i++) { const d = c.getImageData(((i % 40) + 0.5) * px, cv.height - (Math.floor(i / 40) + 0.5) * px, 1, 1).data; if (d[3] > 200 && d[0] > 120) lit++; }
    return lit;
  });
  seen.push({ floors: Object.keys(tower).length, high: tower.y2015 - tower.y2025, order: Object.values(tower).every((y, k, all) => !k || y < all[k - 1]), grains, says: await page.$eval('.drive [role=img]', (e) => e.getAttribute('aria-label')) });
  await page.context().close();
}
const [a, b] = seen, shrunk = b.high / a.high;
R.ok(a.floors === 13 && b.floors === 15 && a.order && b.order, 'two more years are two more floors, each above the one before', JSON.stringify(seen));
// the camera steps back as the tower grows, from 780 to 864: ten years take nine tenths of the room they had
R.ok(Math.abs(shrunk - 0.903) < 0.03, 'and the old floors make room for them', shrunk.toFixed(3));
R.ok(a.grains === 311 && b.grains === 343, 'the drive has as many grains as the chain has gigabytes', `${a.grains} and ${b.grains}`);
R.ok(a.says.endsWith('61% full') && b.says.endsWith('67% full'), 'and says so to those who don’t see it', a.says);

/* ══ §5 · the keyboard alone ══════════════════════════════════════════════ */
R.group('§5 · by keyboard, with a picture that rests');
{
  const page = await open(A), key = (k) => page.keyboard.press(k);
  await settled(page, WANT[0][1]);
  const says = () => page.$eval('.says [role=status]', (e) => e.textContent), pressed = (group) => page.$$eval(`[aria-label="${group}"] button`, (all) => all.map((e) => e.getAttribute('aria-pressed')).join());
  const states = [];
  await page.focus('.dock button');
  for (let k = 0; k < 3; k++) { if (k) await key('Tab'); await key('Enter'); states.push([await pressed('What the tower shows'), await says(), await page.locator('.says .chip').count(), await page.locator('.says p:visible').count()]); }
  R.ok(same(states.map(([p, , c, n]) => [p, c, n]), [['true,false,false', 0, 1], ['false,true,false', 0, 1], ['false,false,true', 1, 1]]) && states.every(([, s], k) => s.startsWith(SAYS[k])), 'three states of the tower, each read out, one at a time, and only the first sync is a model', JSON.stringify(states));
  R.ok(states.slice(1).every(([, s]) => s.endsWith('The picture stands still.')), 'and a picture that rests says so');
  await key('Tab'); await key('Enter');
  const down = await page.waitForFunction(() => document.querySelector('#ways').getBoundingClientRect().top < innerHeight / 2, null, { timeout: 5000 }).then(() => true, () => false);
  R.ok(down && await page.$eval('.n-head', (e) => e.getBoundingClientRect().top === 0), 'the button leads down to the ways, and the site’s header stays where it is');

  // every way by its arrow, every command by its button, and what the clipboard holds
  const copied = {}, order = [];
  await page.focus('[role=tab][aria-selected=true]');
  for (let w = 0; w < 5; w++) {
    if (w) await key('ArrowRight');
    order.push(await page.evaluate(() => { const t = document.activeElement, on = [...document.querySelectorAll('[role=tabpanel]')].filter((e) => e.checkVisibility()); return on.length === 1 && on[0].id === t.getAttribute('aria-controls') && t.getAttribute('aria-selected') === 'true' ? on[0].id : 'none'; }));
  }
  R.ok(same(order, ['docker', 'app', 'umbrel', 'pi', 'source']), 'five ways, one at a time', order.join());
  const byRun = Object.fromEntries(Object.entries(RUN).map(([k, run]) => [run.replace('VERSION', A.monero), k]));
  const copyAll = async (scope) => {
    for (const button of await page.locator(`${scope} .cp`).all()) {
      const shown = await button.evaluate((e) => document.getElementById(e.getAttribute('aria-describedby')).textContent);
      await button.focus(); await key('Enter');
      await page.waitForFunction((e) => e.textContent === 'Copied', await button.elementHandle(), { timeout: 3000 }).catch(() => {});
      const got = await page.evaluate(() => navigator.clipboard.readText());
      copied[byRun[shown] ?? shown] = got === shown && await button.evaluate((e) => e.closest('.term').querySelector('[role=status]').textContent === 'Copied.');
    }
  };
  for (const id of ['docker', 'pi', 'source']) { await page.focus('[role=tab][aria-selected=true]'); await key('Home'); for (let k = 0; k < order.indexOf(id); k++) await key('ArrowRight'); await copyAll('#' + id); }
  await copyAll('section:not(#ways)');
  R.ok(same(Object.keys(copied).sort(), Object.keys(RUN).sort()) && Object.values(copied).every(Boolean), 'each command is copied as it is shown, with the newest version in its place', JSON.stringify(Object.keys(RUN).filter((k) => !copied[k])));

  const drive = async () => [await page.$eval('.big', (e) => e.textContent), await page.$eval('.dr [role=status] .mut', (e) => e.textContent)];
  const sizes = [];
  await page.focus('[aria-label="Size of the drive"] button');
  for (let k = 0; k < 4; k++) { if (k) await key('Tab'); await key('Space'); sizes.push((await drive())[0]); }
  R.ok(same(sizes, ['too small', '61% full', '31% full', '16% full']), 'four drives against the full chain', sizes.join());
  await page.focus('[aria-label="Size of the drive"] button'); await key('Enter');
  const [, small] = await drive();
  await page.focus('[aria-label="Kind of node"] button:last-child'); await key('Enter');
  const [much, pruned] = await drive();
  R.ok(small.endsWith('It doesn’t fit on this drive. A pruned node does.') && much === '39% full' && pruned === 'A pruned chain takes about 100 GB, as of December 2026. The checks are the same. That leaves 156 GB on this drive.', 'and against a pruned one, in words that are read out', JSON.stringify([small, much, pruned]));

  // a browser that does not let the page copy
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); });
  await page.focus('section:last-of-type .cp'); await key('Enter');
  await page.waitForFunction(() => getSelection().toString(), null, { timeout: 3000 }).catch(() => {});
  const chosen = await page.evaluate(() => [getSelection().toString(), document.activeElement.textContent]);
  R.ok(same(chosen, [RUN.ask, 'Selected']), 'where copying is refused, the command is selected instead', JSON.stringify(chosen));
  R.ok(!page.errors.length, 'and nothing broke on the way', page.errors[0]);
  await page.context().close();
}

{
  const page = await open(A, { height: 800 });
  const [hit, bare] = await page.evaluate((root) => {
    const ground = (e) => +(/^rgba\(.*, ([\d.]+)\)$/.exec(getComputedStyle(e).backgroundColor)?.[1] ?? 1);
    return [
      [...document.querySelectorAll(`${root} .dock :is(a, button)`)].map((e) => { const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.x + r.width / 2, r.bottom - 1)); }),
      [...document.querySelectorAll(`${root} .ytag`)].filter((e) => ground(e) < 0.7).map((e) => e.textContent),
    ];
  }, ROOT);
  R.ok(same(hit, [true, true, true, true]), 'the buttons over the picture stand on the first screen of a window 800 px high', JSON.stringify(hit));
  R.ok(!bare.length, 'and each year has a ground of its own, because blocks on their way in fly past behind it', bare.join(' | '));
  await page.context().close();
}
for (const [what, want, width, height] of [[A, WANT[0][1], 1280, 800], [B, WANT[1][1], 1000, 1300]]) {
  const at = [];
  for (const scripts of [true, false]) {
    const page = await open(what, { width, height, scripts });
    if (scripts) await settled(page, want);
    at.push(await page.evaluate((root) => {
      const box = (e) => e.getBoundingClientRect(), top = box(document.querySelector(`${root} .stage`)).top, panes = [...document.querySelectorAll(`${root} .pin`)].map(box);
      return [...document.querySelectorAll(`${root} .ytag`)].map((e) => [e.dataset.at, box(e)]).filter(([, r]) => r.right > 0).map(([year, r]) => [year, Math.round(r.left), Math.round(r.top - top), r.left > innerWidth / 2 && !panes.some((q) => r.right > q.left && r.left < q.right && r.bottom > q.top && r.top < q.bottom)]);
    }, ROOT));
    await page.context().close();
  }
  const [run, still] = at;
  R.ok(run.length === 13 && run.every(([, , , free]) => free), `${width} × ${height} px: thirteen years beside the tower, and no pane lies on one`, JSON.stringify(run));
  R.ok(same(still.map(([year]) => year), run.map(([year]) => year)) && still.every(([, x, y], k) => Math.abs(x - run[k][1]) < 3 && Math.abs(y - run[k][2]) < 3), 'and each stands in the same place without a script', JSON.stringify(still));
}
{
  const page = await open(A, { to: '#pi', before: async (p) => (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: 4 }) });
  const there = await page.waitForFunction(() => { const r = document.querySelector('#pi').getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.top < innerHeight / 2; }, null, { timeout: 15000 }).then(() => true, () => false);
  R.ok(there, 'an address that names a way opens it and leads there, on a slow computer too', `${await page.$eval('#pi', (e) => Math.round(e.getBoundingClientRect().top))} px`);
  await page.context().close();
}

/* ══ §6 · touch, and a picture that moves ═════════════════════════════════ */
R.group('§6 · by touch, 390 px, and the first sync as it plays');
{
  // the words of a button stand in one line, and all three in one row. From 375 px on the row shows them whole, and on a smaller phone it can be pushed until the last stands in it
  const phone = await open(A, { width: 390, height: 844, touch: true }), rows = [];
  await settled(phone, WANT[0][1]);
  for (const width of [390, 375, 320]) {
    await phone.setViewportSize({ width, height: 844 });
    rows.push(await phone.$eval(`${ROOT} .dock .seg`, async (seg) => {
      const all = [...seg.children], line = (b) => { const r = document.createRange(); r.selectNodeContents(b); return new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size; }, right = (e) => Math.round(e.getBoundingClientRect().right);
      const out = { page: innerWidth, wide: document.documentElement.scrollWidth, names: all.map((b) => b.textContent).join(), one: all.every((b) => line(b) === 1) && new Set(all.map((b) => b.getBoundingClientRect().top)).size === 1, size: getComputedStyle(all[0]).fontSize, ends: right(seg), last: right(all.at(-1)) };
      seg.scrollLeft = seg.scrollWidth; await new Promise((r) => requestAnimationFrame(r));
      return { ...out, pushed: right(all.at(-1)) };
    }));
  }
  R.ok(rows.every((r) => r.names === 'Full node,Pruned node,Play the first sync' && r.one && r.ends <= r.page - 16 && r.pushed <= r.ends && r.wide === r.page && parseFloat(r.size) >= 12) && rows[0].last <= rows[0].ends && rows[1].last <= rows[1].ends,
    `the three buttons stand in one line each and in one row: at 390 and 375 px the last ends at ${rows[0].last} and ${rows[1].last}, inside the row, and at 320 it can be pushed there`, JSON.stringify(rows));
  await phone.context().close();
  const page = await open(A, { width: 390, height: 844, touch: true, moving: true });
  await settled(page, WANT[0][1]);
  await page.waitForSelector(`${ROOT} .live canvas.on`, { timeout: 60000 });
  await page.tap('text=Pruned node');
  const says = () => page.$eval('.says [role=status]', (e) => e.textContent);
  await page.waitForFunction((s) => document.querySelector('.says [role=status]').textContent.startsWith(s), SAYS[1]);
  R.ok(await says() === `${SAYS[1]} They stay bright.`, 'a pruned node whose picture moves says what stays bright, and not that it stands still', await says());
  await page.tap('text=Play the first sync');
  const count = () => page.$eval('.says .num', (e) => e.textContent);
  await page.waitForFunction(() => /^[1-9]/.test(document.querySelector('.says .num')?.textContent ?? ''));
  const one = await count();
  await page.waitForFunction(() => !document.querySelector('.says .num').textContent.endsWith('2014'));
  const two = await count(), blocks = (s) => +s.split(' ')[0].replaceAll(',', ''), year = (s) => 2014 + STARTS.findLastIndex((from) => from <= blocks(s));
  R.ok([one, two].every((s) => s.endsWith(` of 3,836,622 blocks, ${year(s)}`)) && blocks(two) > blocks(one), 'the first sync counts up to the newest block, and says which year it is in', `${one} → ${two}`);
  R.ok(await page.locator('.says .chip').textContent() === 'Model' && !(await text(page)).includes('stands still'), 'and says that it is a model');
  await page.tap('#tab-pi');
  await page.tap('#pi .cp >> nth=2');
  await page.waitForFunction(() => document.querySelector('#pi [role=status]').textContent === 'Copied.', null, { timeout: 3000 }).catch(() => {});
  R.ok(await page.evaluate(() => navigator.clipboard.readText()) === RUN.piCheck, 'a way and its command answer to a finger');
  await page.tap('text=2 TB');
  await page.tap('[aria-label="Kind of node"] >> text=Pruned');
  R.ok(await page.$eval('.big', (e) => e.textContent) === '5% full', 'and so do the drives');
  const small = await page.$$eval(`${ROOT} .cp, ${ROOT} .seg button, ${ROOT} [role=tab]`, (all) => all.filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect()).filter((r) => r.height < 32 || r.width < 40).length);
  R.ok(!small && !page.errors.length, 'nothing to hit is too small for one', `${small} are`);
  await page.context().close();
}

/* ══ §7 · what was ruled ══════════════════════════════════════════════════ */
R.group('§7 · the words that were ruled');
{
  const page = await open(A, { scripts: false }), words = await text(page);
  const gone = /takes minutes|\d+ minutes on top|12 minutes|60 seconds|Your time|GB a day|\d+ to \d+ hours|monerod\.conf|official image|neither your IP/i.exec(words);
  R.ok(!gone, 'none of those that nobody has measured, or that are wrong', gone?.[0]);
  const sizes = await page.$$eval(`${ROOT} *`, (all) => Math.min(...all.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize))));
  R.ok(sizes >= 12, 'no text is under 12 px at 1,440 px either', `${sizes} px`);
  await page.context().close();
}

/* ══ §8 · what is read stays where it is ══════════════════════════════════
 * verify-nav §3h asked the old page for this and still asks Updates. The browser sees to it, as long as nothing
 * in the page takes itself out: a bar for a late feed, say, comes in above what somebody reads. */
R.group('§8 · what is read stays where it is when something above it grows');
for (const width of [390, 768, 1440]) {
  const page = await open(A, { width, height: 844 });
  await settled(page, WANT[0][1]);
  const [by, grown] = await page.evaluate(async () => {
    const main = document.querySelector('main.main'), box = innerWidth > 768 ? main : document.scrollingElement;
    const frames = async () => { for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); };
    box.scrollTop = 1600;
    await frames();
    const read = document.elementFromPoint(innerWidth / 2, innerHeight / 2), was = read.getBoundingClientRect().top, high = box.scrollHeight;
    const more = document.createElement('div');
    more.style.cssText = 'flex: none; height: 120px';
    main.prepend(more);
    await frames();
    return [Math.round(read.getBoundingClientRect().top - was), box.scrollHeight - high];
  });
  R.ok(Math.abs(by) <= 2 && grown >= 120, `${width} px: it moved by ${by} px when the page above it grew by ${grown}`);
  await page.context().close();
}

await browser.close();
process.exit(R.finish());
