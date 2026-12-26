// verify-p-node.mjs — Node (/operate/node), the page in src/v7/node.
//
// The chain, the facts and the commands of the page stand in three files that need nothing else of the
// site. This gate reads them as they are and holds them against lists of its own: a flag, a port, a path
// or a day that changes there has to change here too. Then it opens the page: without a script, with two answers of the
// site's server, with none, by keyboard alone, by touch alone, and with a picture that moves.
//
// It opens this one page and no other: verify-coldboot-live §0 reads the file for that.
// ci-seconds: 45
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
  piGet: 'wget https://downloads.getmonero.org/cli/linuxarm8',
  piList: 'wget https://www.getmonero.org/downloads/hashes.txt https://raw.githubusercontent.com/monero-project/monero/master/utils/gpg_keys/binaryfate.asc',
  piCheck: `gpg --import binaryfate.asc && gpg --decrypt hashes.txt | grep "$(sha256sum linuxarm8 | cut -d ' ' -f 1)"`,
  piOpen: 'tar xf linuxarm8 && cd monero-*',
  piRun: './monerod --prune-blockchain --no-igd --rpc-restricted-bind-ip=127.0.0.1 --rpc-restricted-bind-port=18089 --detach',
  sourceGet: 'git clone --recursive https://github.com/monero-project/monero',
  sourceTag: 'cd monero && git checkout vVERSION && git submodule update --init --force',
  sourceCheck: 'gpg --import utils/gpg_keys/*.asc && git verify-tag vVERSION',
  sourceMake: 'make -j$(nproc)',
  onionDir: 'HiddenServiceDir /var/lib/tor/monero',
  onionPort: 'HiddenServicePort 18084 127.0.0.1:18084',
  onionStart: 'sudo systemctl restart tor',
  onionName: 'sudo cat /var/lib/tor/monero/hostname',
  outTor: 'tx-proxy=tor,127.0.0.1:9050,16',
  outI2p: 'tx-proxy=i2p,127.0.0.1:4447,16',
  inTor: 'anonymous-inbound=YOUR_ADDRESS.onion:18084,127.0.0.1:18084,16',
  onionAsk: 'curl --socks5-hostname 127.0.0.1:9050 http://YOUR_ADDRESS.onion:18084',
  ask: `curl -s http://localhost:18089/get_info | jq '.height, .target, .nettype'`,
};
/** The flags, paths and names that stand in the sentences. */
const CODE = ['--prune-blockchain', '81AC 591F E9C4 B65C 5806 AFC3 F0AF 4D46 2A0B DF92', 'VERSION', 'build', 'curl', 'i2pd', 'jq', 'monerod', 'release/bin', 'tor', '~/.bitmonero/bitmonero.conf'];
const listed = Object.fromEntries(Object.entries(COMMANDS).map(([k, c]) => [k, c.run]));
R.ok(same(listed, RUN), `all ${Object.keys(RUN).length} commands are the ones this gate knows, byte for byte`, differ(listed, RUN));

/** The three rules of the list. Each gives the reason why a command breaks it, or nothing. */
const RULES = {
  'no command opens a port to the world': ({ run }) => {
    const open = [...run.matchAll(/\s(?:-p|--publish)[ =](\S+)/g)].map((m) => m[1]).filter((p) => !p.startsWith('127.0.0.1:'));
    // inside a container that publishes to this machine alone, the node may listen on every address
    const wide = /0\.0\.0\.0|\[::\]/.test(run) && !/^sudo docker run /.test(run);
    const says = /--(public-node|confirm-external-bind|rpc-login)/.exec(run);
    const upnp = /^(\.\/monerod |sudo docker run )/.test(run) && !/ --no-igd\b/.test(run);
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
};
for (const [rule, broken] of Object.entries(RULES)) {
  const bad = Object.entries(COMMANDS).map(([k, c]) => [k, broken(c)]).filter(([, why]) => why);
  R.ok(!bad.length, rule, bad.map(([k, why]) => `${k} ${why}`).join(', '));
}

const READ = '2026-12-26', MONERO = 'https://github.com/monero-project/monero', UMBREL = 'https://github.com/getumbrel/umbrel-apps/blob/master/monero/umbrel-app.yml';
const KNOWN = {
  years: [READ, '/live/mempool?block=3577876'],
  twoMinutes: ['2016-03-22', MONERO + '#scheduled-softwarenetwork-upgrades'],
  randomx: ['2019-11-30', MONERO + '#scheduled-softwarenetwork-upgrades'],
  ring16: ['2022-08-13', MONERO + '#scheduled-softwarenetwork-upgrades'],
  image: [READ, 'https://github.com/sethforprivacy/simple-monerod-docker'],
  key: [READ, 'https://www.getmonero.org/resources/user-guides/verification-allos-advanced.html'],
  umbrel: [READ, 'https://github.com/deverickapollo/umbrel-monero'],
  umbrelSpace: [READ, UMBREL],
  power: [READ, MONERO + '#on-the-raspberry-pi'],
  jobs: [READ, MONERO + '#compiling-monero-from-source'],
  pruned: [READ, MONERO + '#pruning'],
  memory: [READ, 'https://guides.monero.com/docs/tutorials/monero-node'],
  firstSync: [READ, UMBREL],
  networks: [READ, MONERO + '/blob/master/docs/ANONYMITY_NETWORKS.md'],
};
const facts = Object.fromEntries(Object.entries(FACTS).map(([k, f]) => [k, [f.day, f.link]]));
R.ok(same(facts, KNOWN), `all ${Object.keys(KNOWN).length} fixed facts have the day and the source this gate knows`, differ(facts, KNOWN));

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

const WANT = [
  [A, { newest: '3,836,621', year: '258,746', monero: 'Monero 0.18.5.5, 7 Dec 2026', app: '0.18.5.6', build: '0.18.5.5', drive: '61% full', size: '311 GB', height: '3836622' }],
  [B, { newest: '4,220,283', year: 'about 116,808', monero: 'Monero 0.19.1, 3 Feb 2027', app: '0.19.0.2', build: '0.19.1', drive: '67% full', size: '343 GB', height: '4220284' }],
];

/* ══ §2 · without a script ════════════════════════════════════════════════ */
for (const width of [390, 1440]) {
  R.group(`§2 · scripts blocked, ${width} px`);
  const page = await open(A, { width, scripts: false });
  const seen = await page.evaluate((root) => {
    const at = document.querySelector(root), shown = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getBoundingClientRect().width > 0;
    return {
      titles: document.querySelectorAll('h1#page-title').length,
      hidden: [...at.querySelectorAll('.way, .way :is(h3, p, li, .ln), section h2, section p, .ask li, .st li, .ytag')].filter((e) => !shown(e)).map((e) => e.textContent.slice(0, 40)),
      code: [...at.querySelectorAll('.ln:not(.out) code')].filter(shown).map((e) => e.textContent),
      facts: [...at.querySelectorAll('a[data-fact]')].filter(shown).flatMap((a) => a.dataset.fact.split(' ').map((id) => [id, a.getAttribute('href')])),
      words: [...at.querySelectorAll('code')].filter((e) => !e.closest('.term') && shown(e)).map((e) => e.textContent),
      years: [...at.querySelectorAll('.ytag')].map((e) => `${e.querySelector('b').textContent} ${e.querySelector('span').textContent}`),
    };
  }, ROOT);
  R.ok(seen.titles === 1 && !seen.hidden.length, 'one title, and every way, line and paragraph stands there', JSON.stringify(seen.hidden));
  R.ok(same([...seen.code].sort(), runs(inCopy('monero')?.value)), `each of the ${Object.keys(RUN).length} commands stands there once`, `${seen.code.length} are shown`);
  R.ok(same(seen.facts.map(([id]) => id).sort(), Object.keys(KNOWN).sort()) && seen.facts.every(([id, href]) => href === KNOWN[id][1]), `${Object.keys(KNOWN).length} facts, and each links its source`, JSON.stringify(seen.facts.filter(([id, href]) => href !== KNOWN[id]?.[1])));
  R.ok(same([...new Set(seen.words)].sort(), CODE), `${CODE.length} flags, paths and names in the sentences are the ones this gate knows`, JSON.stringify(seen.words));
  R.ok(same(seen.years, ['2014 372,369', '2015 520,497', '2016 320,995', '2017 263,340', '2018 261,722', '2019 262,392', '2020 263,269', '2021 262,732', '2022 262,447', '2023 262,228', '2024 263,392', '2025 262,493', '2026 —']), 'the blocks of each full year are there, and the running one waits', JSON.stringify(seen.years));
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
    await page.click('text=Pruned node');
    await page.waitForSelector('.dock [aria-pressed=true] >> text=Pruned node');
    const waiting = [await page.locator(`${ROOT} .ln code`).count(), await shows()];
    free();
    await settled(page, WANT[0][1]);
    await page.click('#tab-pi');
    const kept = await page.evaluate(() => window.__XMR_BOOT__.recoverable.length);
    R.ok(same(waiting, [26, 1]) && await page.isVisible('#pi') && !kept && !page.errors.length, 'they stand while it is on its way, and answer once it is there', JSON.stringify({ waiting, kept, errors: page.errors }));
  } else {
    await page.waitForSelector(`${ROOT} .bare`, { timeout: 20000 }).catch(() => {});
    const words = await text(page).catch(() => '');
    R.ok(await shows() === 5 && runs(inCopy('monero')?.value).every((run) => words.includes(run)), 'if it never comes they stay, with every way open', words.slice(0, 120) || 'the page is gone');
  }
  await page.context().close();
}

/* ══ §3 · the figures ═════════════════════════════════════════════════════ */
R.group('§3 · every live figure is what the server says');
for (const [what, want] of WANT) {
  const page = await open(what);
  await settled(page, want);
  const got = await live(page), words = await text(page);
  R.ok(same(got, want), `${Object.keys(want).length} figures at ${want.newest} blocks`, differ(got, want));
  R.ok(!BROKEN.test(words) && !page.errors.length, 'and no broken word round them', BROKEN.exec(words)?.[0] ?? page.errors[0]);
  await page.context().close();
}
{
  const page = await open(null);
  // the feed says that it has failed before the page can say that it has nothing
  await page.waitForFunction(() => performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/')).length > 3);
  const got = await live(page), words = await text(page), code = await page.$$eval(`${ROOT} .ln:not(.out) code`, (all) => all.map((e) => e.textContent));
  R.ok(!Object.keys({ ...got, ...SILENT }).some((k) => got[k] !== SILENT[k]), 'a silent feed leaves an em-dash for each that the copy hasn’t either', differ(got, SILENT));
  R.ok(words.includes('The size of the chain hasn’t come through.') === !had && /That leaves|doesn’t fit/.test(words) === !!had && !BROKEN.test(words) && !page.errors.length, 'and no wrong sentence');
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
  for (let k = 0; k < 3; k++) { if (k) await key('Tab'); await key('Enter'); states.push([await pressed('What the tower shows'), await says(), await page.locator('.says .chip').count()]); }
  R.ok(same(states.map(([p, , c]) => [p, c]), [['true,false,false', 0], ['false,true,false', 0], ['false,false,true', 1]]) && new Set(states.map(([, s]) => s)).size === 3, 'three states of the tower, each read out, and only the first sync is a model', JSON.stringify(states));
  R.ok(states.slice(1).every(([, s]) => s.endsWith('The picture stays still on this device.')), 'and a picture that rests says so');
  await key('Tab'); await key('Enter');
  const down = await page.waitForFunction(() => document.querySelector('#ways').getBoundingClientRect().top < innerHeight / 2, null, { timeout: 5000 }).then(() => true, () => false);
  R.ok(down && await page.$eval('.topbar', (e) => e.getBoundingClientRect().top === 0), 'the button leads down to the ways, and the site’s header stays where it is');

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
  const first = await page.$$eval(`${ROOT} .ln:not(.out) code`, (all) => all.map((e) => e.textContent)), at = (k) => first.indexOf(RUN[k].replace('VERSION', A.monero));
  R.ok(at('imageCheck') < at('imageRun') && at('piGet') < at('piCheck') && at('piCheck') < at('piOpen') && at('sourceGet') < at('sourceCheck') && at('sourceCheck') < at('sourceMake'), 'each check stands before what it is for');

  const drive = async () => [await page.$eval('.big', (e) => e.textContent), await page.$eval('.dr [role=status] .mut', (e) => e.textContent)];
  const sizes = [];
  await page.focus('[aria-label="Size of the drive"] button');
  for (let k = 0; k < 4; k++) { if (k) await key('Tab'); await key('Space'); sizes.push((await drive())[0]); }
  R.ok(same(sizes, ['too small', '61% full', '31% full', '16% full']), 'four drives against the full chain', sizes.join());
  await page.focus('[aria-label="Size of the drive"] button'); await key('Enter');
  const [, small] = await drive();
  await page.focus('[aria-label="Kind of node"] button:last-child'); await key('Enter');
  const [much, pruned] = await drive();
  R.ok(small.endsWith('It doesn’t fit on this drive. A pruned node does.') && much === '39% full' && pruned.startsWith('A pruned chain takes about 100 GB, as of December 2026.'), 'and against a pruned one, in words that are read out', JSON.stringify([small, much, pruned]));

  // a browser that does not let the page copy
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); });
  await page.focus('section:last-of-type .cp'); await key('Enter');
  await page.waitForFunction(() => getSelection().toString(), null, { timeout: 3000 }).catch(() => {});
  const chosen = await page.evaluate(() => [getSelection().toString(), document.activeElement.textContent]);
  R.ok(same(chosen, [RUN.ask, 'Selected']), 'where copying is refused, the command is selected instead', JSON.stringify(chosen));
  R.ok(!page.errors.length, 'and nothing broke on the way', page.errors[0]);
  await page.context().close();
}

/* ══ §6 · touch, and a picture that moves ═════════════════════════════════ */
R.group('§6 · by touch, 390 px, and the first sync as it plays');
{
  const page = await open(A, { width: 390, height: 844, touch: true, moving: true });
  await settled(page, WANT[0][1]);
  await page.waitForSelector(`${ROOT} .live canvas.on`, { timeout: 60000 });
  await page.tap('text=Play the first sync');
  const count = () => page.$eval('.says .num', (e) => e.textContent);
  await page.waitForFunction(() => /^[1-9]/.test(document.querySelector('.says .num')?.textContent ?? ''));
  const one = await count();
  await page.waitForFunction((had) => document.querySelector('.says .num').textContent !== had, one);
  const two = await count(), blocks = (s) => +s.split(' ')[0].replaceAll(',', '');
  R.ok([one, two].every((s) => /^[\d,]+ of 3,836,622 blocks, 20\d\d$/.test(s)) && blocks(two) > blocks(one), 'the first sync counts up to the newest block', `${one} → ${two}`);
  R.ok(await page.locator('.says .chip').textContent() === 'Model' && !(await text(page)).includes('stays still'), 'and says that it is a model');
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
  const there = ['It is not an official one.', 'Docker opens ports past your firewall, so publish it only on purpose.', 'A quiet box that stays on all day.', '2 GB at least. 4 GB is better.', FACTS.firstSync.says, FACTS.jobs.says, FACTS.umbrelSpace.says, FACTS.key.says, 'Only those go that way. Blocks still sync over your normal connection.', FACTS.twoMinutes.says, FACTS.randomx.says, FACTS.ring16.says];
  const missing = there.filter((s) => !words.toLowerCase().includes(s.toLowerCase()));
  R.ok(!missing.length, `${there.length} sentences and facts are said`, missing.join(' | '));
  const gone = /takes minutes|\d+ minutes on top|12 minutes|60 seconds|Your time|Traffic|GB a day|\d+ to \d+ hours|monerod\.conf|official image|neither your IP/i.exec(words);
  R.ok(!gone, 'and none of those that nobody has measured, or that are wrong', gone?.[0]);
  const sizes = await page.$$eval(`${ROOT} *`, (all) => Math.min(...all.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize))));
  R.ok(sizes >= 12, 'no text is under 12 px at 1,440 px either', `${sizes} px`);
  await page.context().close();
}

await browser.close();
process.exit(R.finish());
