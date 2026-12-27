// verify-p-protocols.mjs — the gate of the six protocol pages, /future/protocol and its five ?p=.
//
// What they say of the upgrade comes from the daily facts: first from the copy in the build, then from /api/feeds. So the gate
// reads the same copy and looks for all of it, answers with other facts and looks for all of those, and for none of the old.
//
//   §1 what is typed     nothing of the upgrade; a fixed fact has its day and its link, and the page shows both
//   §2 the facts         each page tells what the copy says, with a feed that is silent
//   §3 other facts       words and links are the others, in motion, standing still and where no picture can be drawn; what stays the same is known by name
//   §4 lacking facts     a protocol that is gone, a key that is null: the page stands, and says nothing wrong
//   §5 when it asks      the whole feed once, near the section that needs it, and nothing but its own keys
//   §6 the controls      by key, by touch, read out, with reduced motion, and in the picture that moves
//   §7 the pictures      six chunks, no page loads another one's scene, and what a page draws has as many dots as its figures say
//   §8 type and width    12 px, nothing hidden, nothing wider than a phone that can't be moved, and words over a picture can be read
//   §9 the way           one page after the other, back and forward again, and a pulse that comes late moves nothing
//
// Every answer comes from here, so the gate needs no network. Run against serve-dist, not `vite preview`:
//   npm run build && (node scripts/serve-dist.mjs &) && npm run wait-preview && node verify-p-protocols.mjs [id …]
//
// Once in many runs the browser itself stands still: a page waits for its own compositor without end and answers nothing any
// more. A run in which that happens ends, and the gate begins again, once, in a new browser.
//
// ci-seconds: 410
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import { BASE, launchChromium, makeReporter } from './verify-lib.mjs';
import { nameOf } from './src/v7/protocols/lib/names.ts';
import { sees } from './src/v7/protocols/lib/sees.ts';
import { tiesOf, wayOf } from './src/v7/protocols/lib/ties.ts';

const APP = dirname(fileURLToPath(import.meta.url));
const V7 = join(APP, 'src/v7');
const R = makeReporter('verify-p-protocols');
const only = process.argv.slice(2);

/* ── the facts, and others ─────────────────────────────────────────────────────────────────────────────────────────────── */

const FACTS = JSON.parse(readFileSync(join(APP, 'src/updates/snapshot/updates.json'), 'utf8'));
const later = (h) => new Date(Date.parse(FACTS.checkedAt) + h * 3_600_000).toISOString().replace('.000Z', 'Z');
const SMALL = { fifteen: 'nineteen', two: 'five', Two: 'Five', one: 'three', One: 'Three' };
/** Each number is a quarter more, with as many decimals, and each text begins with a word of its own. */
const more = (n) => { const [, d = ''] = n.split('.'), x = +n.replace(/,/g, ''), y = Math.max(x * 1.25, x + 10 ** -d.length); return y.toFixed(d.length).replace(/\B(?=(\d{3})+(?!\d))/g, n.includes(',') ? ',' : ''); };
/** Another source at the same place: an issue and a day of the log have other numbers, and `?new` is in no address of the facts. */
const elsewhere = (url) => url.replace(/(?<=\/(?:issues|pull|merge_requests)\/)\d+/, (n) => +n + 1000).replace(/(?<=\/\d{6})\d\d(?=#|$)/, (d) => String((+d % 28) + 1).padStart(2, '0')).replace(/(?=#|$)/, '?new');
const other = (v, key) => {
  if (Array.isArray(v)) return v.map((x) => other(x, key));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, other(x, k)]));
  if (key === 'id' || key === 'schema' || key === 'to' || v === '' || v === null || typeof v === 'boolean') return v;
  if (key === 'tone' || (key === 'state' && ['done', 'lean', 'open'].includes(v))) return { done: 'lean', lean: 'open', open: 'done' }[v];
  if (key === 'href' || key === 'links') return elsewhere(v);
  if (typeof v === 'number') return +more(String(v));
  return `Now ${v.replace(/\d[\d,]*(?:\.\d+)?/g, more).replace(/\b(fifteen|two|one|Two|One)\b/g, (w) => SMALL[w])}`;
};
const OTHER = { ...other(FACTS, ''), checkedAt: later(26) };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const of = (f, id) => f.protocols?.find((p) => p.id === id);
const fig = (f, id, name) => of(f, id)?.figures.find((x) => x.id === name) ?? { name: '', value: '', note: '', links: [] };
// what a quarter more does not try: a level of access more, one whose words no picture fits, and two that say it in other words
for (const p of OTHER.protocols) if (p.tiers.length) p.tiers.push({ name: 'Now a guard', can: 'now see incoming payments', cannot: 'now see the balance' }, { name: 'Now a clerk', can: 'now see everything, spending too', cannot: '' });
Object.assign(of(OTHER, 'jamtis').tiers.find((t) => t.cannot === 'Now spend'), { can: 'Now see everything, every spend too', cannot: 'Now move coins' });
Object.assign(of(OTHER, 'jamtis').tiers.find((t) => /do everything/.test(t.can)), { can: 'Now do everything' });
// a view tag so short that its picture has to be another one, and coins that need not move
fig(OTHER, 'jamtis', 'view-tag').value = 'Now 1 byte';
fig(OTHER, 'fcmp', 'old-coins').value = 'Now they stay in the same set';
// and the pull request of Carrot, whose lines are counted, is the same one a day later, but merged
fig(OTHER, 'carrot', 'pull-request').value = 'Now #9559, merged';
// Cuprate syncs in half as much time again, so its dial has other minutes, and its state still speaks of FCMP++
fig(OTHER, 'cuprate', 'sync').value = 'Now about 90 minutes';
of(OTHER, 'cuprate').state = 'Now its FCMP++ work goes on';
// on the road one gate more, the next one is the third of them, Jamtis comes with it for sure, and Carrot may
OTHER.phases.splice(3, 0, { ...OTHER.phases[2], brings: 'Now fewer rules', state: 'Now an idea', links: ['https://example.org/fewer?new'] });
OTHER.phases.forEach((p, i) => { p.fork = ['v20', 'v21', 'v22', 'v23', 'Much later'][i]; p.next = i === 2; });
// on each page a line in which two sources would be called the same
for (const { links } of [...OTHER.protocols, OTHER.stages[0]]) links.push(`${links[0]}&two`);
for (const i of [0, 1]) OTHER.phases[i].links.push(`https://github.com/monero-project/meta/issues/1600?new&gate=${i}`);
for (const [id, tone, when] of [['fcmp', 'lean', 'no date set · v22'], ['jamtis', 'done', 'no date set · with FCMP++'], ['carrot', 'lean', 'no date set · leaning for the next fork']]) Object.assign(of(OTHER, id), { tone, when });
const number = (text) => +(text.match(/\d[\d,]*(?:\.\d+)?/)?.[0] ?? 'NaN').replace(/,/g, '');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (iso) => { const d = new Date(iso); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const minute = (iso) => `${day(iso)}, ${iso.slice(11, 16)} UTC`;
/** All words of a figure, as they stand one after the other in a row or a card. */
const all = (x) => `${x.name}${x.value}${x.note}`;
const change = (f, id) => f.changes?.find((c) => c.id === id);
const steps = (f) => (f.stages ?? []).map((s) => `${s.name}${s.state}${s.text}`);
const decided = (f, ids) => ids.map((id) => f.decisions.find((d) => d.id === id));
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const thousands = (n) => n.toLocaleString('en-US');
/** A level of access in the pages' words. */
const level = (t) => `${t.name}Can ${t.can}.${t.cannot ? `Can’t ${t.cannot}.` : ''}`;
/** What the example wallet shows over them, by what it is opened with. What it hides has no words. */
const SCREEN = Object.fromEntries(Object.entries({
  makes: ['', '', 'Can’t spend'], finds: ['', 'Likely yoursLikely yours', 'Can’t spend'], receives: ['', 'Received+1.250Received+0.400', 'Can’t spend'],
  sees: ['0.849 XMR', 'Received+1.250Received+0.400Sent−0.800Change+0.449', 'Can’t spend'], spends: ['0.849 XMR', 'Received+1.250Received+0.400Sent−0.800Change+0.449', 'Send'],
}).map(([as, [balance, rows, button]]) => [as, `Balance${balance}${rows}${button}`]));
/** The levels as the page has them. `makes`: how the addresses begin that the first one makes. Where no picture fits, its words come right after those of the level before. */
const levels = (tiers, makes) => [`${cap(WORDS[tiers.length])} levels, ${WORDS[tiers.length]} views`, ...tiers.map((t, i) => {
  const as = sees(t), screen = as === 'makes' ? SCREEN.makes.replace('Balance', `Balance${makes.map((a, k) => `Address ${k + 1}${a}…`).join('')}`) : as ? SCREEN[as] : i ? level(tiers[i - 1]) : '';
  return `${screen}Level ${i + 1}${level(t)}`;
})];
const NAMES = { fcmp: 'FCMP++', seraphis: 'Seraphis', jamtis: 'Jamtis', carrot: 'Carrot', cuprate: 'Cuprate' };
const cards = (f, but) => Object.entries(NAMES).filter(([id]) => id !== but).map(([id, name]) => `${of(f, id).state}${name}${of(f, id).line}`);
const low = (s) => s.charAt(0).toLowerCase() + s.slice(1);

/* ── the pages ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
 * shows    what a page has to say with facts `f`, whole rows and cards, so that each figure stands in its place. `drawn`: the pictures stand
 * links    the sources of all that · keys, near: what it takes from the whole feed, and the first words of it · always: what it says whatever the facts are
 * stays    each text with a figure, or with words of the facts in it, that is the same with other facts, because no day changes it. Given what §2 read
 * scenes   by the name of the file: the data that the page gives it, what sort of dot is counted, and how many there have to be. One beside the
 *          stage has a `photo`, whose `alt` says the figures, and `explains`: words that stand only with it. `keeps`: it stands with other facts too
 * presses  the buttons and what is read out · lit: the same in motion, and what the shader is given at u_m then · aside: what moves sideways on a phone
 */
const kB = (n) => `${(n / 1000).toFixed(1)} kB`;
const PAGES = {
  fcmp: {
    shows: (f, drawn = true) => {
      const g = (name) => fig(f, 'fcmp', name), n = number(g('ring').value), many = g('set').note.match(/\d.*/)[0], dot = (number(many) * 1e6) / 150_000, j = fig(f, 'jamtis', 'length'), a = change(f, 'audits'), proof = g('proof').value;
      const mine = FIXED.fcmp.payment, shape = g('size').name.split(', ')[1], [scan, on] = g('scan').name.split(/ (?=on )/);
      return [
        `From a ring of ${n} to the whole chain.`, `in a ring of ${g('ring').value}. With FCMP++ it hides among ${g('set').value}.${of(f, 'fcmp').state}${of(f, 'fcmp').when}Today${g('ring').value}${cap(g('ring').note)}.`,
        `With FCMP++${cap(g('set').value)}${cap(g('set').note)}. One dot here stands for ${dot === 1000 ? 'a thousand' : `about ${thousands(+dot.toPrecision(2))}`}.`,
        shape === mine.shape ? `All three are the same kind of payment: ${shape}.` : `Today’s has ${mine.shape}, the others have ${shape}.`, `Today${kB(mine.bytes)}As it stands in block ${thousands(mine.block)}.`,
        `${g('size').note}${g('size').value}${drawn ? `The violet part, ${proof},` : `${proof} of it`} is the membership proof. Checking it takes ${g('verify').value}, ${g('verify').note}.`, `${all(g('size-next'))}.`,
        `WhatRing of ${n}, todayWith FCMP++Hides among${g('ring').value}${g('ring').note}${g('set').value}${g('set').note}`,
        `A blind guess is right1 time in ${n}with nothing else to go on1 time in ${many}${/\bmove\b/.test(g('old-coins').value) ? 'in a set as large as today’s. The new one starts empty' : 'among as many outputs as today'}`, `Decoys to pick${n - 1}a choice`,
        `${g('fee').name}1×${g('fee').value}${g('fee').note}`, `${scan}1×${g('scan').value}${on}, ${g('scan').note}`, `${g('old-coins').name}stay as they are${g('old-coins').value}${g('old-coins').note}`, `Addresses${number(j.note)} characters${j.value}new ones, with Jamtis: ${of(f, 'jamtis').state}`,
        of(f, 'fcmp').now, ...steps(f), `${a.name}: ${a.state}`, ...a.points.map((p) => p.text), ...cards(f, 'fcmp'), minute(f.checkedAt),
      ];
    },
    links: (f) => [...of(f, 'fcmp').links, ...['size', 'size-next'].flatMap((x) => fig(f, 'fcmp', x).links), ...f.stages.flatMap((s) => s.links), ...change(f, 'audits').points.flatMap((p) => p.links)],
    keys: ['stages', 'changes'], near: (f) => f.stages[0].text,
    always: ['to the whole chain.', 'A spend proves that its output is under this root. Which one it is stays hidden.', 'Every output is a leaf', 'there is no ring', 'Trail of Bits, 15 Jul 2026', 'Six findings, all of them informational.', 'it hides among every output on the chain.', 'A second Monero node, written in Rust.'],
    stays: () => ['. With FCMP++ it hides among', 'With FCMP++', 'A spend today and with FCMP++', 'Groups of leaves become one point, groups of those the next, on two curves that take turns.', kB(FIXED.fcmp.payment.bytes), thousands(FIXED.fcmp.payment.block), '1×', 'none', 'four'],
    presses: (f) => [['Today', `Today a spend hides among ${fig(f, 'fcmp', 'ring').value}.`], ['With FCMP++', `With FCMP++ a spend hides among ${fig(f, 'fcmp', 'set').value}.`], ['Both', 'Both at once: the ring of today, and all that FCMP++ hides a spend among.']],
    // how much of the sea is there, and how far the ring has gone down. For both in turn they come and go
    lit: (f) => [['Today', [0, 0], `Today a spend hides among ${fig(f, 'fcmp', 'ring').value}.`], ['With FCMP++', [1, 1], `With FCMP++ a spend hides among ${fig(f, 'fcmp', 'set').value}.`], ['Play both', null, 'Both in turn: first today, then FCMP++.']],
    aside: 'What a spend weighs', over: ['.stage .pin', 1440, 1760],
    scenes: {
      // the ring: a light of 1,501 dots for each output that a spend hides among today, and a line of 1,500 through them
      scene: { data: (f) => ({ ring: number(fig(f, 'fcmp', 'ring').value), dots: 150_000 }), sort: "k === 3 && 'ring'", has: ({ ring }) => ({ ring: ring * 1501 + 1500 }) },
      // three balls, a grain for a byte, and in the middle one those of the proof are violet
      weigh: {
        photo: 'fweigh', data: (f) => ({ today: FIXED.fcmp.payment.bytes, ...Object.fromEntries([['test', 'size'], ['proof', 'proof'], ['next', 'size-next']].map(([as, x]) => [as, Math.round(number(fig(f, 'fcmp', x).value) * 1000)])) }),
        sort: "!k && (cx < 0 ? 'today' : cx > 0 ? 'next' : c[2] > c[0] ? 'proof' : 'rest')", has: ({ today, test, proof, next }) => ({ today, rest: test - proof, proof, next }), alt: (d) => Object.values(d).map(thousands), explains: ['One grain is one byte.', 'The violet part'],
      },
    },
    also: [reviewed, standing],
  },
};
/** The review of FCMP++: who, when, what it looked at and what it found, and no word that makes more of it. */
async function reviewed() {
  const { review: r } = FIXED.fcmp, live = structuredClone(OTHER);
  of(live, 'fcmp').tone = 'done';
  for (const [what, facts] of [['is not on mainnet', null], ['is live', live]]) {
    const { page, close } = await open('fcmp', { facts });
    if (facts) await page.waitForFunction((s) => __words().includes(s), minute(facts.checkedAt));
    await down(page);
    const it = await page.evaluate(() => { const card = document.querySelector('.v7 [data-fact="review"]'), flat = (e) => e?.textContent.replace(/\s+/g, ' ') ?? ''; return { card: flat(card), around: flat(card?.closest('section')), all: __words() }; });
    const miss = lacking(it.card, [`Trail of Bits, ${day(r.day)}`, `${cap(WORDS[r.findings])} findings, all of them informational.`, `${cap(WORDS[r.resolved])} were resolved, the last one in part.`, 'covered the cryptography code, the first phase of the integration.']);
    const much = it.all.split(/(?<=[.!?])\s+/).filter((s) => /findings (?:are|were) fixed|all (?:issues|findings) (?:are|were )?resolved|passed the (?:audit|review)|no findings|(?:audited|reviewed) (?:network|protocol)|\b(?:is|are|proven) (?:safe|secure)\b/i.test(s));
    const not = 'Each review covers one part, at one moment. None of them is a review of a running network', said = it.around.includes(`${not}${facts ? '' : ': FCMP++ is not on mainnet'}.`);
    R.ok(!miss.length && !much.length && said, `fcmp: while it ${what}, the review has who, when, what and how many findings, the page says what no review covers, and claims nothing beyond${few([...miss, ...much, ...(said ? [] : [it.around.slice(0, 160)])])}`);
    await close();
  }
}
/** Where the picture of FCMP++ stands still, its buttons work in it all the same: what was not chosen goes dark, the ring or all that is round it. */
async function standing() {
  const { page, close } = await open('fcmp'), at = await page.evaluate(() => { const r = document.querySelector('.v7 .stage .live').getBoundingClientRect(); return { w: r.width, h: r.height, x: r.left, y: r.top }; });
  const [x, y] = onStill('fcmp', 'middle', at), r = y - onStill('fcmp', 'edge', at)[1], box = (left, top, width, height) => ({ x: at.x + left, y: at.y + top, width, height }), was = {};
  for (const name of ['Both', 'Today', 'With FCMP++']) {
    await page.locator('.v7 .seg').getByRole('button', { name, exact: true }).click();
    was[name] = await Promise.all([box(x - r, y - r, 2 * r, 2 * r), box(at.w * 0.62, at.h * 0.55, at.w * 0.2, at.h * 0.2)].map((clip) => light(page, clip)));
  }
  const share = (name) => was[name].map((v, i) => v / was.Both[i]), [ring, sea] = share('Today'), [gone, all] = share('With FCMP++');
  R.ok(ring > 0.8 && sea < 0.6 && gone < 0.7 && all > 0.95, `fcmp: where the picture stands still, "Today" darkens what is round the ring (ring ${ring.toFixed(2)}, sea ${sea.toFixed(2)}), and "With FCMP++" the ring (${gone.toFixed(2)}, ${all.toFixed(2)})`);
  await close();
  // that no picture can be drawn is known from the start, also where no answer comes that would draw the page once more
  const two = await open('fcmp', { calm: false, refuse: true }), names = await two.page.locator('.v7 .seg button').allTextContents();
  R.ok(same(names, ['Both', 'Today', 'With FCMP++']) && !two.wrong.length, `fcmp: in a browser that gives no WebGL2, and with a silent feed, the first button says what can be seen: ${names[0]}${few(two.wrong)}`);
  await two.close();
}
const ABOUT_JAMTIS = ['jamtis-instead-of-carrot', 'key-images-get-their-own-tag', 'address-tags-use-aes-192', 'self-payment-check', 'accounts-and-uuid-address-indices'];
/** How the example address is divided: where its checksum stands, how many characters are compared, and how many there are. */
const lock = (f) => { const [head, check, rest] = of(f, 'jamtis').parts.map((p) => p.length); return { from: head, to: head + check, shown: number(fig(f, 'jamtis', 'prefix').value), all: head + check + rest }; };
PAGES.jamtis = {
  shows: (f, drawn = true) => {
    const g = (name) => fig(f, 'jamtis', name), p = of(f, 'jamtis'), l = lock(f), [head, check, rest] = p.parts, keys = number(g('keys').value), tag = 256 ** number(g('view-tag').value), dot = tag / Math.min(tag, 65_536), chars = (n) => `${n} characters`;
    return [
      `${g('length').value}, and you compare the first ${l.shown}.`, `${p.state}${p.when}The other ${l.all - l.shown}${cap(WORDS[keys])} keys and a tag`, `${head.name}${chars(head.length)}${head.text}. They never change.`, `Checksum${chars(check.length)}${cap(check.text)}.`,
      `First of the rest${chars(l.shown - l.to)}${l.shown % 5 ? 'They are compared too.' : 'They fill the last group of five.'}`, `All ${l.all}, part by part`, 'That is how a wallet notices a typing mistake.', ...[head, check].flatMap((x) => [`${x.name}${chars(x.length)}`, x.text]),
      // three keys and a tag of these sizes fill the last part. Where they don't, it stands as a whole
      ...(keys === 3 ? [...['Spend key', 'Exchange key'].map((x) => `${x}${chars((number(g('keys').note) * 11) / 8)}`), `Address tag${chars((number(g('tag').value) * 11) / 8)}`, `${number(g('keys').note)} bytes, a new one for each address`, `${number(g('keys').note)} bytes, for the shared secret of a payment`, `${g('tag').value}, ${g('tag').note}`] : [`${rest.name}${chars(rest.length)}`, rest.text]),
      ...levels(p.tiers, ['xmr1m KCwPN', 'xmr1m 7TqLe', 'xmr1m Zu4Hd']), `One in ${thousands(tag)} looks like yoursEach output carries a short view tag, ${g('view-tag').value} long.`, `Of ${thousands(tag)} outputs that belong to others, about one`, `${drawn ? `One dot is ${dot === 1 ? 'one output' : `${thousands(dot)} outputs`} · ` : ''}${cap(g('view-tag').note)} ·`,
      p.now, ...decided(f, ABOUT_JAMTIS).map((d) => `${{ done: 'Decided', lean: 'Leaning', open: 'Open' }[d.state]}: ${d.title} ${d.text}${d.by} ·`), ...cards(f, 'jamtis'), minute(f.checkedAt),
    ];
  },
  links: (f) => [...of(f, 'jamtis').links, ...['tiers', 'view-tag'].flatMap((x) => fig(f, 'jamtis', x).links), ...decided(f, ABOUT_JAMTIS).flatMap((d) => d.links)],
  keys: ['decisions'], near: (f) => decided(f, ABOUT_JAMTIS)[0].text,
  always: ['An address you can check at a glance.', 'Nobody has to read them. The checksum is worked out from them.', 'Model', 'Not a real address.', 'Each output carries a short view tag', 'A wallet checks it first and skips everything that doesn’t match.', 'A second Monero node, written in Rust.'],
  stays: () => ['Checksum', 'four'],
  presses: () => [['Change one character', 'characters of the checksum changed with it.']],
  // the picture shows the character that is marked in the map
  lit: () => [['Change one character', 'hot', 'characters of the checksum changed with it.']],
  aside: 'What each level of access sees', over: ['.tagc > div', 1024, 1440],
  scenes: {
    // the edges, the body and the notches of a ring: 520, 1,500 and 220 dots for each character that is compared
    scene: { data: lock, sort: "k === 1 && 'rings'", has: ({ shown }) => ({ rings: shown * 2240 }) },
    // a dot for each output, up to 65,536, and one of them is yours
    tag: {
      photo: 'jtag', data: (f) => ({ side: Math.min(256, Math.sqrt(256 ** number(fig(f, 'jamtis', 'view-tag').value))) }), sort: "!k && 'others'", has: ({ side }) => ({ others: side ** 2 - 1 }), explains: ['One dot is'],
      alt: ({ side }, f) => { const each = 256 ** number(fig(f, 'jamtis', 'view-tag').value) / side ** 2; return [`${thousands(side ** 2)} dots`, `One dot is ${each === 1 ? 'one output' : `${thousands(each)} outputs`}.`]; },
    },
  },
  also: [letters],
};
/** The example address: any character behind the checksum can be changed, and what is read out is what happened. */
async function letters() {
  const l = lock(FACTS), button = '.v7 .stage button.pri';
  /** How the address stands. `press` presses that button right after, before anything else can change it. */
  const look = (page, press = '') => page.evaluate((sel) => { const is = {
    all: [...document.querySelectorAll('.v7 .chs [data-c]')].map((e) => e.textContent), big: [...document.querySelectorAll('.v7 .jbig [data-c]')].map((e) => e.textContent), at: +(document.activeElement.dataset.c ?? -1), hot: +(document.querySelector('.v7 .chs .hot')?.dataset.c ?? -1),
    stops: document.querySelectorAll('.v7 .chs [tabindex="0"]').length, buttons: document.querySelectorAll('.v7 .chs button').length, says: document.querySelector('.v7 .stage [role="status"]').textContent, label: document.activeElement.getAttribute('aria-label'),
  }; if (sel) document.querySelector(sel).click(); return is; }, press);
  /** What is wrong with a change at `i`, given the address before it and after it. */
  const wrong = (was, is, i) => {
    const moved = is.all.flatMap((ch, k) => (ch === was.all[k] ? [] : [k])), check = moved.filter((k) => k >= l.from && k < l.to), n = l.to - l.from, ch = is.all[i];
    return [
      !moved.includes(i) && 'the character is the same', moved.some((k) => k !== i && (k < l.from || k >= l.to)) && 'another one changed too', !check.length && 'the checksum is the same', is.hot !== i && 'it is not marked',
      !same(is.big, is.all.slice(0, l.shown)) && 'the big line says something else', is.says !== `Character ${i + 1} is ${/[A-Z]/.test(ch) ? `capital ${ch}` : ch} now. ${check.length === n ? `All ${n}` : `${check.length} of the ${n}`} characters of the checksum changed with it.` && `it says: ${is.says}`,
    ].filter(Boolean);
  };
  for (const how of ['key', 'touch']) {
    const { page, wrong: errors, close } = await open('jamtis', { touch: how === 'touch', width: how === 'touch' ? 390 : 1440 }), was = await look(page);
    let i = 150, bad = [];
    if (was.all.length !== l.all || was.buttons !== l.all - l.to || was.stops !== 1) bad.push(`${was.all.length} characters, ${was.buttons} to change, ${was.stops} tab stops`);
    if (how === 'key') {
      await page.locator('.v7 .chs [tabindex="0"]').focus();
      for (const [key, right] of [['ArrowRight', (a, b) => b === a + 1], ['End', (a, b) => b === l.all - 1], ['ArrowLeft', (a, b) => b === a - 1], ['ArrowUp', (a, b) => b < a - 1], ['ArrowDown', (a, b) => b > a + 1], ['Home', (a, b) => b === l.to], ['ArrowDown', (a, b) => b > a + 1]]) {
        const a = (await look(page)).at;
        await page.keyboard.press(key);
        i = (await look(page)).at;
        if (!right(a, i)) bad.push(`${key} went from ${a + 1} to ${i + 1}`);
      }
      await page.keyboard.press('Enter');
    } else await page.locator(`.v7 .chs [data-c="${i}"]`).tap();
    await page.waitForFunction(() => document.querySelector('.v7 .stage [role="status"]').textContent, null, { timeout: 3000 }).catch(() => {});
    const is = await look(page);
    bad = [...bad, ...wrong(was, is, i), ...errors];
    if (!is.label?.startsWith(`Character ${i + 1}, `)) bad.push(`the focus stands on ${is.label}`);
    // the picture stands still for these readers, so the card at the checksum has to show it
    const card = await page.evaluate(() => { const e = document.querySelector('.v7 [data-pin="check"] .reads'); return e && getComputedStyle(e).display !== 'none' ? e.textContent.replace(/\s/g, '') : ''; });
    if (card !== `Now${is.all.slice(l.from, l.to).join('')}`) bad.push(`the card shows "${card}"`);
    R.ok(!bad.length, `jamtis: by ${how}, a character changes where the reader picks it, the checksum with it and nothing else, and that is read out${few(bad)}`);
    await close();
  }
  // for these readers nothing changes by itself, however long the page stands
  {
    const { page, wrong: errors, close } = await open('jamtis', { clock: true }), was = await look(page);
    await page.clock.runFor(60_000);
    const is = await look(page);
    R.ok(was.all.length === l.all && same([is.all, is.big, is.says], [was.all, was.big, was.says]) && !errors.length, `jamtis: with reduced motion the address is the same after a minute${few([...errors, ...is.all.flatMap((ch, k) => (ch === was.all[k] ? [] : [`character ${k + 1} is ${ch}`]))])}`);
    await close();
  }
  // in motion: one change that is seen to run in the map, and then one by the button of the stage, when the map is out of sight
  {
    const { page, wrong: errors, close } = await open('jamtis', { calm: false }), rest = () => page.waitForFunction(() => !document.querySelector('.v7 .runs'), null, { timeout: 6000 }).catch(() => {});
    await page.waitForSelector('.v7 .live canvas.on', { timeout: 30_000 }).catch(() => {});
    // a map that has only just come into the window may not know it yet, and then the first change stands there at once
    let ran = false;
    for (let i = 150; i < 154 && !ran; i++) {
      await page.locator(`.v7 .chs [data-c="${i}"]`).click();
      ran = await page.waitForSelector('.v7 .chs .runs', { timeout: 1500 }).then(() => true, () => false);
    }
    await rest();
    const far = await page.evaluate(() => { document.querySelector('#main').scrollTop = 0; return document.querySelector('.v7 .jbox').getBoundingClientRect().top - innerHeight; });
    await settled(page);
    const was = await look(page, button);
    await page.waitForFunction((s) => document.querySelector('.v7 .stage [role="status"]').textContent !== s, was.says, { timeout: 3000 }).catch(() => {});
    const is = await look(page), bad = [...wrong(was, is, is.hot), ...errors, !ran && 'no change ran', far < 200 && `the map stands ${Math.round(far)} px below the window`].filter(Boolean);
    R.ok(!bad.length, `jamtis: in motion, a change that is made while the map is out of sight stands in it at once, also after one that ran there${few(bad)}`);
    await close();
  }
  // by itself it goes on, the letters run and end where the address stands, and nobody is told
  const { page, wrong: errors, close } = await open('jamtis', { calm: false }), was = await look(page);
  await page.locator('.v7 .jbox').scrollIntoViewIfNeeded();
  const ran = await page.waitForSelector('.v7 .chs .runs', { timeout: 12_000 }).then(() => true, () => false);
  await page.waitForFunction(() => !document.querySelector('.v7 .runs'), null, { timeout: 6000 }).catch(() => {});
  const is = await look(page), moved = is.all.flatMap((ch, k) => (ch === was.all[k] ? [] : [k]));
  R.ok(ran && moved.includes(is.hot) && moved.every((k) => k === is.hot || (k >= l.from && k < l.to)) && moved.length > 2 && same(is.big, is.all.slice(0, l.shown)) && !is.says && !errors.length, `jamtis: in motion a character changes by itself, the letters run to the new checksum, and nothing is read out${few([...errors, is.says].filter(Boolean))}`);
  await close();
}
/** The days since the first event of Seraphis, up to an instant. */
const since = (iso) => Math.floor((Date.parse(iso) - Date.parse(FIXED.seraphis.start.day)) / 86_400_000);
PAGES.seraphis = {
  shows: (f) => {
    const g = (name) => fig(f, 'seraphis', name), p = of(f, 'seraphis'), t = fig(f, 'jamtis', 'tiers');
    return [
      'Two parts live on.', `${p.state}FCMP++Split off in ${g('split').value}It was planned`, `The rest${p.state}New key images`, `It goes on by itself, ${g('lives-on').note}.`,
      `A spend that hides among many more outputsFCMP++${fig(f, 'fcmp', 'set').value}`, `Wallets with levels of accessJamtis${t.value} levels, ${t.note}`, `Addresses made anewJamtis${fig(f, 'jamtis', 'length').value}`, `Proofs that can be swapped one by oneThe rest${low(p.state)}`,
      `FCMP++ →${of(f, 'fcmp').state}`, `Jamtis →${of(f, 'jamtis').state}`, p.now, ...p.figures.map(all), ...cards(f, 'seraphis'), minute(f.checkedAt),
    ];
  },
  links: (f) => [...of(f, 'seraphis').links, ...of(f, 'seraphis').figures.flatMap((x) => x.links)],
  keys: [],
  always: ['One plan.', 'FCMP++ and Jamtis both came out of it.', 'A picture of the plan, not of data.', 'New key images and proofs that could be swapped one by one.', 'Addresses made anew', 'every output on the chain', 'koe asks for funding to build a first version. Done by 22 Feb 2022.', 'jeffro256 notes that Seraphis itself is no longer planned.', 'A second Monero node, written in Rust.'],
  // the still has a day of its own, up to which its days and its words go. days() holds them together
  stays: ({ loose }) => { const n = number(loose.find((s) => / days,$/.test(s)) ?? ''), [first, split, end] = ['start', 'split', 'rest'].map((x) => day(FIXED.seraphis[x].day)); return ['Two parts live on.', 'four', `${thousands(n)} days,`, day(new Date(Date.parse(FIXED.seraphis.start.day) + (n - 1) * 86_400_000).toISOString()), `A ribbon of ${thousands(n)} dots, one for each day since ${first}. After ${split} it parts into a violet and a green one, and the orange one ends on ${end}.`]; },
  aside: 'The days of the plan',
  scenes: {
    // a dot for a day: the plan has them up to its end, and after the split each of the two has its own
    days: {
      photo: 'sdays', keeps: true, data: (f) => ({ to: since(f.checkedAt), at: Object.values(FIXED.seraphis).map((x) => since(x.day)) }), sort: "!k && 'days'", has: ({ to }) => ({ days: since(FIXED.seraphis.rest.day) + 1 + 2 * (to - since(FIXED.seraphis.split.day)) }),
      alt: ({ to }) => [`${thousands(to + 1)} dots`], explains: ['One dot is one day, one column is one week.'],
    },
  },
  also: [days],
};
/** The days of Seraphis: the picture, its title and its words count the same ones, and the words stand clear of each other. */
async function days() {
  const look = (page) => page.evaluate(() => {
    const card = document.querySelector('.v7 .sdays'), r = card.getBoundingClientRect(), box = (e) => e.getBoundingClientRect(), at = [...card.querySelectorAll('li')].map(box), img = card.querySelector('img'), p = img && box(img), sec = card.closest('section');
    return {
      title: sec.querySelector('h2').textContent, upTo: sec.querySelector('.sh time').dateTime, alt: img?.alt ?? '', drawn: !!img?.src.startsWith('data:'), events: card.querySelectorAll('li[data-fact]').length, on: at.map((a) => +(!!p && a.top > p.top - 13 && a.bottom < p.bottom && a.left > p.left && a.right < p.right)).join(''), h1: document.querySelector('h1').textContent,
      over: at.flatMap((a, i) => at.slice(i + 1).filter((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)).length, out: at.filter((a) => a.left < r.left - 1 || a.right > r.right + 1 || a.top < r.top - 1 || a.bottom > r.bottom + 1).length,
    };
  });
  const bad = (it, upTo) => {
    const n = thousands(since(it.upTo) + 1);
    return [it.title !== `${n} days, day by day` && it.title, !it.alt.includes(`${n} dots`) && `the picture says "${it.alt}"`, (upTo ? it.upTo !== upTo : it.upTo > FACTS.checkedAt) && `up to ${it.upTo}`, it.over && `${it.over} words lie over others`, it.out && `${it.out} stand outside`].filter(Boolean);
  };
  const on = (page, facts) => page.waitForFunction((s) => __words().includes(s), minute(facts.checkedAt));
  // the days and the two names stand at their places in the picture, where it has room for them. On a narrower one the names do, and on a phone all stand below it
  for (const [width, where, stand] of [[390, '0000000', 'below it'], [1024, '0000011', 'below it, with the names of the two lines in it'], ...[1280, 1440, 1760].map((w) => [w, '1111111', 'in it, and so do the names of the two lines'])]) {
    const { page, close } = await open('seraphis', { width, facts: OTHER }), now = (await on(page, OTHER), await look(page)), was = [...bad(now), ...(now.on === where ? [] : [`in the picture are ${now.on}`])];
    R.ok(!was.length && now.events === 5, `seraphis at ${width}: where nothing is drawn, the title and the picture go up to the day of the still, ${now.upTo}, and five events stand clear of each other ${stand}${few(was)}`);
    await close();
  }
  const { page, close } = await open('seraphis', { facts: OTHER, calm: false });
  await on(page, OTHER);
  await page.locator('.v7 .sdays').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('.v7 .sdays img')?.src.startsWith('data:'), null, { timeout: 45_000 }).catch(() => {});
  const now = await look(page), was = bad(now, OTHER.checkedAt.slice(0, 10));
  R.ok(!was.length && now.drawn, `seraphis: in motion they go up to the day of the check, ${now.upTo}, and the picture is drawn anew${few(was)}`);
  await close();
  // Jamtis goes on because the facts say so
  const gone = structuredClone(OTHER);
  fig(gone, 'seraphis', 'lives-on').value = 'Now the test network';
  const two = await open('seraphis', { facts: gone });
  await on(two.page, gone);
  const then = await look(two.page);
  R.ok(then.h1 === 'One plan. Two parts came out of it.' && !then.alt && then.events === 5 && !then.over, `seraphis: with facts in which Jamtis does not go on, the title says so, the picture of its days steps back and their words stay${few(then.h1 === 'One plan. Two parts came out of it.' ? [] : [then.h1])}`);
  await two.close();
}
/** What Carrot's door does at a level of access, by the words of the facts: 0 the slot, 1 the keyhole, 2 the glass, 3 it opens, -1 nothing. */
const looks = (f) => of(f, 'carrot').tiers.map((t) => ({ makes: 0, finds: 1, receives: 1, sees: 2, spends: 3 })[sees(t)] ?? -1);
const WHICH = ['jamtis-instead-of-carrot'];
PAGES.carrot = {
  shows: (f) => {
    const g = (name) => fig(f, 'carrot', name), p = of(f, 'carrot'), j = of(f, 'jamtis'), more = fig(f, 'jamtis', 'tiers'), length = fig(f, 'jamtis', 'length'), [lean] = decided(f, WHICH), [core, tests] = LINES();
    return [
      `Carrot opens a wallet in ${WORDS[p.tiers.length]} steps.`, `${p.state}Key`, ...p.tiers.map((t) => t.name), ...levels(p.tiers, ['4Ahk2 8BmQ', '8Bt3v Rk6P', '86Yc1 dXw9']),
      `${thousands(core + tests)} lines, ${g('pull-request').value.split(', ')[1]}One grain is one line. The root is Carrot’s core with ${thousands(core)} lines, the leaves are its tests with ${thousands(tests)}.${g('review').name}: ${g('review').value}, ${g('review').note}.`,
      `${lean.title}. ${lean.text}${lean.by} ·`, `WhatCarrotJamtis${all(g('tiers'))}${more.value}${more.note}`, `${all(g('addresses'))}new ones, ${length.value}${length.note}`, 'On the new curvesits subaddresses don’t workmade for them', `${all(g('review'))}not yetno audit is booked`, `Where it stands${p.state}${j.state}`,
      p.now, ...['review', 'addresses', 'pull-request'].map((x) => all(g(x))), ...cards(f, 'carrot'), minute(f.checkedAt),
    ];
  },
  links: (f) => [...of(f, 'carrot').links, ...of(f, 'carrot').figures.flatMap((x) => x.links), ...decided(f, WHICH).flatMap((d) => d.links)],
  keys: ['decisions'], near: (f) => decided(f, WHICH)[0].text,
  always: ['See some of it, not all of it.', 'Each key shows a little more of what is inside.', 'Model', 'One grain is one line.', 'Counted in pull request #9559 ↗ as of 4 Dec 2026', 'A second Monero node, written in Rust.'],
  stays: () => { const [core, tests] = LINES().map(thousands), sum = thousands(LINES()[0] + LINES()[1]); return [sum, core, tests, `A carrot made of ${sum} grains. The orange root has ${core} of them, the green leaves ${tests}.`, 'four']; },
  presses: (f) => [...of(f, 'carrot').tiers.map((t) => [t.name, `${t.name}: can ${t.can}.${t.cannot ? ` Can’t ${t.cannot}.` : ''}`]), ['All in turn', 'All of them in turn.']],
  // the door does one thing at each key
  lit: (f) => of(f, 'carrot').tiers.map((t, i) => [t.name, [0, 1, 2, 3].map((k) => +(k === looks(f)[i])), `${t.name}: can ${t.can}.`]),
  aside: 'What each level of access sees', over: ['.tagc > div', 1024, 1440],
  scenes: {
    // a grain for a line: those of the core and those of the tests
    code: { photo: 'ccode', keeps: true, data: () => { const [core, tests] = LINES(); return { core, tests }; }, sort: "['core', 'tests'][k]", has: (d) => d, explains: ['One grain is one line.'] },
  },
  also: [keys],
};
const LINES = () => [FIXED.carrot.code.core, FIXED.carrot.code.tests];
/** The keys of Carrot: the card, the button and the door are at the same one, by itself and when a reader picks one. */
async function keys() {
  const card = (page) => page.evaluate(() => { const pin = document.querySelector('.v7 .pin'), alt = document.querySelector('.v7 [data-photo="ccode"]'); return { pin: pin?.textContent ?? '', line: getComputedStyle(document.querySelector('.v7 .leads')).visibility, says: document.querySelector('.v7 .stage [role="status"]').textContent, alt: alt?.alt ?? '', on: document.querySelector('.v7 .seg [aria-pressed="true"]')?.textContent }; });
  const at = (f, i) => { const { tiers } = of(f, 'carrot'); return `Key ${i + 1} of ${tiers.length}${level(tiers[i])}`; };
  // where the picture stands still, the card follows the reader, and the line to the picture goes when it would be wrong
  {
    const { page, close } = await open('carrot'), bad = [], n = of(FACTS, 'carrot').tiers.length;
    for (let i = 0; i < n; i++) {
      await page.locator('.v7 .seg button').nth(i + 1).click();
      const it = await card(page);
      if (it.pin !== at(FACTS, i) || it.line !== (looks(FACTS)[i] === 1 ? 'visible' : 'hidden')) bad.push(`${it.pin}, its line is ${it.line}`);
    }
    await page.locator('.v7 .seg button').first().click();
    const back = await card(page), [core, tests] = LINES().map(thousands);
    if (back.pin !== at(FACTS, 1) || back.line !== 'visible') bad.push(back.pin);
    R.ok(!bad.length, `carrot: where the picture stands still, the card shows each of the ${n} keys that is picked, and then the one of the picture again${few(bad)}`);
    R.ok([core, tests, thousands(LINES()[0] + LINES()[1])].every((x) => back.alt.includes(x)), `carrot: the picture of its code says how many lines it shows: ${core} and ${tests}`);
    await close();
  }
  // on a phone the card stands above the rest of the page, and that stays where it is
  {
    const { page, close } = await open('carrot', { width: 390, touch: true }), high = [];
    for (let i = 0; i < of(FACTS, 'carrot').tiers.length; i++) {
      await page.locator('.v7 .seg button').nth(i + 1).tap();
      high.push(await page.evaluate(() => document.querySelector('.v7 section').getBoundingClientRect().top + scrollY));
    }
    R.ok(high.every((y) => Math.abs(y - high[0]) < 1), `carrot at 390: nothing below the card moves when another key comes${few(high.map(Math.round))}`);
    await close();
  }
  // in motion they take turns, and nothing is read out. The last one that the facts have more fits no picture, so the door does nothing at it
  {
    const { page, wrong, close } = await open('carrot', { facts: OTHER, calm: false }), n = of(OTHER, 'carrot').tiers.length, seen = [];
    await page.waitForFunction((s) => __words().includes(s), minute(OTHER.checkedAt));
    await page.waitForSelector('.v7 .live canvas.on', { timeout: 30_000 }).catch(() => {});
    for (let i = 1; i < 3; i++) if (await page.waitForFunction((s) => document.querySelector('.v7 .pin').textContent === s, at(OTHER, i), { timeout: 12_000 }).then(() => true, () => false)) seen.push(i + 1);
    const quiet = !(await card(page)).says;
    await page.locator('.v7 .seg button').nth(n).click();
    await page.waitForFunction((s) => document.querySelector('.v7 .pin').textContent === s, at(OTHER, n - 1), { timeout: 6000 }).catch(() => {});
    const last = await card(page), door = looks(OTHER)[n - 1], shut = await page.waitForFunction(() => __a.length && __a.slice(56, 60).every((x) => x === 0), null, { timeout: 6000 }).then(() => true, () => false);
    R.ok(seen.length === 2 && quiet && door === -1 && shut && last.pin === at(OTHER, n - 1) && last.on === of(OTHER, 'carrot').tiers[n - 1].name && !wrong.length, `carrot: in motion one key follows the other and nobody is told, and the one whose words fit no picture can be picked (${last.pin.slice(0, 10)}), at which the door stays shut${few([...wrong, ...(shut ? [] : [`the door has ${await page.evaluate(() => __a.slice(56, 60).join(', '))}`])])}`);
    await close();
  }
  // what the door does, at each second and for each key
  {
    const { page, close } = await open('carrot'), file = chunk('carrot-scene'), bad = [];
    for (const f of [FACTS, OTHER]) {
      const want = looks(f), n = want.length, got = await page.evaluate(`(async () => {
        const s = (await import(${JSON.stringify(`/assets/${file}`)})).default(), a = new Float32Array(64), data = ${JSON.stringify({ looks: want })}, lit = () => [...a.slice(56, 60)].map((x) => +x.toFixed(3));
        const at = (t, set) => { s.state({ t, w: 1440, h: 811, scroll: 0, moving: true, project: () => null }, a, set, data); return lit(); };
        return { turn: data.looks.map((_, i) => at(6 * i + 3, {})), mine: data.looks.map((_, i) => at(1, { level: i })), still: s.still, half: at(6 * 2 + .55, {}) };
      })()`);
      const only = (k) => JSON.stringify([0, 1, 2, 3].map((x) => +(x === k)));
      want.forEach((k, i) => { if (JSON.stringify(got.turn[i]) !== only(k)) bad.push(`key ${i + 1} in turn: ${got.turn[i]}`); if (JSON.stringify(got.mine[i]) !== only(k)) bad.push(`key ${i + 1} picked: ${got.mine[i]}`); });
      if (Math.abs(got.half.reduce((x, y) => x + y, 0) - 1) > .01) bad.push(`between two keys: ${got.half}`);
      if (Math.floor((got.still % (6 * n)) / 6) !== want.indexOf(1)) bad.push(`the still is of key ${Math.floor((got.still % (6 * n)) / 6) + 1}`);
    }
    R.ok(!bad.length, `carrot: the door does at each key what the facts say of it, in turn and when one is picked, with ${looks(FACTS).length} keys and with ${looks(OTHER).length}${few(bad)}`);
    await close();
  }
  // the lines were counted in one pull request. Of another one the heading says nothing, and what the sentences don't say has no row
  {
    const f = structuredClone(OTHER);
    fig(f, 'carrot', 'pull-request').value = 'Now #9560, merged';
    of(f, 'carrot').now = 'Now its subaddresses work there too.';
    of(f, 'jamtis').now = 'Now an audit has begun.';
    const { page, close } = await open('carrot', { facts: f });
    await page.waitForFunction((s) => __words().includes(s), minute(f.checkedAt));
    const it = await read(page), sum = thousands(LINES()[0] + LINES()[1]);
    R.ok(it.text.includes(`${sum} lines of code`) && !it.text.includes(`${sum} lines, `) && !/subaddresses don’t work|no audit is booked|made for them/.test(it.text) && it.text.includes('Now #9560, merged'), 'carrot: with another pull request the count says nothing of it, and a row that no fact holds any more is gone');
    await close();
  }
}
/** What the state of Cuprate says of FCMP++, and what the step "Code" says of it in monerod. */
const beside = (f) => { const { name, state } = f.stages.find((s) => s.id === 'code'); return [`${low(name)} ${low(state)}`, of(f, 'cuprate').state.match(/FCMP\+\+ (.+)/)[1]]; };
PAGES.cuprate = {
  shows: (f, drawn = true) => {
    const g = (name) => fig(f, 'cuprate', name), p = of(f, 'cuprate'), [code, work] = beside(f);
    return [
      `${p.state}${p.when}monerod`, `Cuprate · Rust${g('release').value}${cap(g('release').note)}.`, `The whole chain in ${g('sync').value}${drawn ? 'One grain is 1,000 blocks, one wedge is a minute. ' : ''}The chain has — blocks now.${g('sync').name}: ${g('sync').value}, ${g('sync').note}.`,
      'WhatmonerodCuprateWritten inC++Rust', `${p.when}${g('release').name}: ${g('release').value}Checks`, `FCMP++${code}`, `${work}Where it stands`, p.now, ...p.figures.map(all), ...cards(f, 'cuprate'), minute(f.checkedAt),
    ];
  },
  links: (f) => [...of(f, 'cuprate').links, ...of(f, 'cuprate').figures.flatMap((x) => x.links), ...f.stages.find((s) => s.id === 'code').links],
  keys: ['stages'], near: (f) => beside(f)[0],
  always: ['Two engines, one verdict.', 'Cuprate is a second Monero node, written from the ground up in Rust. Both check the same blocks.', 'Monero has run on it since 2014.', 'If the two ever disagree on a block, one of them has a bug.', 'Model', 'The blocks here are a picture, not live ones.', 'They share the rules and the network. The code was written apart.', 'Written in', 'since 2014', 'Monero’s launch, Apr 2014'],
  stays: () => ['Two engines,', '2014', 'since 2014', 'If the two ever disagree on a block, one of them has a bug.', 'One grain is 1,000 blocks, one wedge is a minute.', 'Two nodes,', 'four'],
  over: ['.tagc > div', 1024, 1440],
  scenes: {
    // a grain for a thousand blocks
    dial: {
      photo: 'cdial', data: (f) => ({ grains: Math.round(FIXED.cuprate.height.blocks / 1000), minutes: f === OTHER ? 90 : 60 }), sort: "!k && 'grains'", has: ({ grains }) => ({ grains }),
      alt: ({ grains, minutes }) => [`A dial of ${minutes} minutes`, `filled with ${thousands(grains)} grains`], explains: ['one wedge is a minute', 'drawn as of'],
    },
  },
  also: [dial],
};
/** The dial of Cuprate: the blocks are those of the chain now, the wedges are the minutes of the facts, and what it can't show it doesn't. */
async function dial() {
  const TIP = 3_912_345, net = (path) => (path === '/api/xmr/network' ? { height: TIP, difficulty: 6e11, hashrate_ghs: 5, tx_pool_size: 9 } : null), then = FIXED.cuprate.height;
  for (const calm of [false, true]) {
    const { page, wrong, close } = await open('cuprate', { chain: net, calm });
    await page.waitForFunction((s) => __words().includes(s), thousands(TIP)).catch(() => {});
    await page.locator('[data-photo="cdial"]').scrollIntoViewIfNeeded();
    if (!calm) await page.waitForFunction(() => document.querySelector('[data-photo="cdial"]').src.startsWith('data:'), null, { timeout: 45_000 }).catch(() => {});
    const it = await read(page), alt = it.photos.cdial?.alt ?? '', as = it.text.includes(`drawn as of ${then.name}, ${day(then.day)}`), grains = thousands(Math.round((calm ? then.blocks : TIP) / 1000));
    R.ok(it.text.includes(`The chain has ${thousands(TIP)} blocks now.`) && alt.includes(`filled with ${grains} grains`) && it.photos.cdial.src.startsWith('data:') === !calm && as === calm && !wrong.length, `cuprate: with a height from the nodes the words have it, and ${calm ? 'where nothing is drawn the picture says of which block it is' : 'the dial is drawn anew with it'} (${alt.slice(0, 60)})${few(wrong)}`);
    await close();
  }
  const { page: quiet, close: shut } = await open('cuprate');
  R.ok((await read(quiet)).text.includes('The chain has — blocks now.'), 'cuprate: without a height there is a dash');
  await shut();
  // a time that no dial of minutes can show, and a state that says nothing of FCMP++
  {
    const f = structuredClone(OTHER);
    fig(f, 'cuprate', 'sync').value = 'Now less than a day';
    of(f, 'cuprate').state = 'Now on its way';
    const { page, close } = await open('cuprate', { facts: f, calm: false });
    await page.waitForFunction((s) => __words().includes(s), minute(f.checkedAt));
    await down(page);
    const it = await read(page);
    R.ok(!it.photos.cdial && !/wedge|drawn as of/.test(it.text) && it.text.includes('The whole chain in Now less than a day') && !lacking(it.text, [`${fig(f, 'cuprate', 'sync').name}: Now less than a day`]).length, 'cuprate: a time that the dial can’t show takes it away, and the words stay');
    await settled(page);
    const rows = await page.locator('.v7 .ba tbody th').allTextContents();
    R.ok(same(rows, ['Written in', 'Out', 'Checks the rules itself']), `cuprate: a state that says nothing of FCMP++ has no row for it${few(rows.filter((r) => /FCMP/.test(r)))}`);
    await close();
  }
  {
    const { page, close } = await open('cuprate'), bad = [], { height: { blocks, href } } = FIXED.cuprate, [path, search] = href.split('?'), { namedIn } = await import('./src/moneromempool/address.ts');
    for (const minutes of [10, 45, 60, 90, 180]) { const { n, all, cap } = await lay(page, chunk('cuprate-dial'), { grains: 3836, minutes }, '!k && `wedge ${a}`'), w = Object.values(n); if (w.length !== minutes || w.reduce((x, y) => x + y, 0) !== 3836 || all > cap) bad.push(`${w.length} wedges for ${minutes} minutes`); }
    R.ok(!bad.length, `cuprate: the dial has one wedge for each minute, and all its grains${few(bad)}`);
    R.ok(same(namedIn({ pathname: path, search: `?${search}` }), { kind: 'block', height: blocks }), `cuprate: the block of which the still is, is the one that its link opens (${href})`);
    await close();
  }
}
const ORDER = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
const five = (f) => ({ of: Object.fromEntries(f.protocols.map((p) => [p.id, p])) }), ties = (f) => tiesOf(five(f)), keysOf = (f) => [[2, 'on its way'], [1, 'leaning that way']].filter(([t]) => ties(f).includes(t)).map(([, s]) => s);
const nextOf = (f) => f.phases.findIndex((p) => p.next);
const gatesOf = (f) => f.phases.map((p, i) => (i < nextOf(f) ? 0 : p.next ? 1 : /^v\d/.test(p.fork) ? 2 : 3));
const manyAre = (n, are, is) => (n > 1 ? `${WORDS[n]} ${are}` : is);
PAGES.protocols = {
  shows: (f) => {
    const n = nextOf(f);
    return [
      wayOf(five(f)), ...Object.entries(NAMES).map(([id, name]) => `${name}${of(f, id).state}`), `The next fork${f.fork.label}`, ...cards(f),
      `${cap(WORDS[f.phases.length])} gates on one road`, `The first ${manyAre(n, 'are', 'one is')} behind us, the ${ORDER[n]} is next.`, ...f.phases.map((p) => `${p.state}${p.fork}${p.brings}`), ...steps(f), minute(f.checkedAt),
    ];
  },
  links: (f) => [...f.phases, ...f.stages].flatMap((x) => x.links),
  keys: ['phases', 'stages'], near: (f) => f.phases[0].brings, low: 380,
  always: ['Five names. How they fit.', 'One was the plan', 'The next fork', 'Start with FCMP++', 'Back to Updates', 'One at a time', 'on one road', 'Where the next one stands', 'A second Monero node, written in Rust.'],
  stays: () => ['Five names.', 'Start with FCMP++'],
  aside: 'The road of the forks',
  scenes: {
    // the lines: two from Seraphis, one for each that comes with the fork, and a faint one between the two kinds of address
    scene: { data: (f) => ({ ties: ties(f), lock: lock(f) }), sort: "k === 2 && 'lines'", has: ({ ties: [a, b, c] }) => ({ lines: 3 * 421 + 3 * 361 + (a ? 5 * 381 : 0) + (b ? 3 * 361 : 0) + (c ? 3 * 361 : b ? 2 * 201 : 0) }) },
    // its rings and their colours are looked at one by one in overview()
    gates: { photo: 'ogates', data: (f) => ({ gates: gatesOf(f) }), alt: (_, f) => [`${cap(WORDS[f.phases.length])} ring gates`, `The first ${manyAre(nextOf(f), 'are green', 'is green')} and passed, the ${ORDER[nextOf(f)]} glows orange`] },
  },
  also: [overview],
};
/** The page of all five: its addresses, its lines, its road, a date that is set, facts that come early, and a reader without a script. */
async function overview() {
  const text = (page, sel) => page.locator(sel).evaluateAll((all) => all.map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
  const has = (page, s) => page.waitForFunction((x) => __words().includes(x), s, { timeout: 8000 }).then(() => true, () => false);
  // an address that asks for something else is told so, in words that are only ever text
  const odd = '<img src=x onerror=alert(1)>', long = 'n'.repeat(300);
  for (const [ask, says] of [['monero', 'monero'], [odd, odd], ['constructor', 'constructor'], [long, `${long.slice(0, 40)}…`]]) {
    const { page, wrong, close } = await open('protocols', { path: `/future/protocol?p=${encodeURIComponent(ask)}` }), alert = await text(page, '.v7 [role="alert"]'), it = await read(page);
    R.ok(same(alert, [`Nothing here is called ${says}. These are the five.`]) && it.h1[0]?.[1] === 'Five names. How they fit.' && !(await page.locator('.v7 img[src="x"]').count()) && (await page.locator('.v7 a.name').count()) === 5 && !wrong.length, `protocols: ?p=${ask.slice(0, 30)} names what is not there, and stands in for it with nothing${few([...alert, ...wrong])}`);
    await close();
  }
  for (const ask of ['?p=', '?p', '']) {
    const { page, close } = await open('protocols', { path: `/future/protocol${ask}` });
    R.ok(!(await page.locator('.v7 [role="alert"]').count()) && (await page.locator('.v7 .stage .lede').textContent()).includes('One was the plan'), `protocols: /future/protocol${ask} asks for nothing, and is told nothing`);
    await close();
  }
  // the lines and what is said of them: those of the build, those of an earlier day, and with two on their way and a third that stays out
  const sure = structuredClone(OTHER);
  of(sure, 'carrot').when = 'no date set · not in the next fork';
  for (const [calm, facts, keys, old] of [[true, null, keysOf(FACTS), false], [true, OTHER, [], true], [false, sure, ['on its way'], false]]) {
    const { page, close } = await open('protocols', { calm, facts });
    if (facts) await has(page, minute(facts.checkedAt));
    if (!calm) await page.waitForFunction(() => !document.querySelector('.v7 .dock')?.textContent.includes('earlier day'), null, { timeout: 8000 }).catch(() => {});
    const got = await text(page, '.v7 .dock .key'), earlier = (await text(page, '.v7 .dock')).join().includes('The lines are those of an earlier day.');
    R.ok(same(got, keys) && earlier === old, `protocols: ${calm ? 'where nothing is drawn' : 'in motion'}, with ${facts ? 'other facts' : 'those of the build'}, the key has ${keys.length ? keys.join(' and ') : 'no line'}${old ? ', and the picture is said to be of an earlier day' : ''}${few(same(got, keys) ? [] : got)}`);
    await close();
  }
  // each name stands at what it names: by the still's own camera, for the still covers the stage, and the moving picture is as large as the stage is high.
  // It begins as large as the still and then settles, and the names with it. Where the picture leaves no room, a name is moved in, or up over the dock,
  // and when that takes it far up onto the picture, it has a plate behind it
  const { w: W, h: H } = still('protocols');
  const where = () => {
    const box = (e) => e.getBoundingClientRect(), s = box(document.querySelector('.v7 .stage')), names = [...document.querySelectorAll('.v7 .names > *')], words = [...document.querySelectorAll('.v7 .stage h1, .v7 .stage .lede, .v7 .dock > *'), ...names];
    const img = document.querySelector('.v7 .live img'), [i, l] = [box(img), box(img.closest('.live'))], { objectFit, objectPosition } = getComputedStyle(img);
    return { w: s.width, h: s.height, covers: Math.abs(i.width - l.width) + Math.abs(i.height - l.height) < 2 && `${objectFit} ${objectPosition}` === 'cover 50% 50%', foot: box(document.querySelector('.v7 .dock')).top - s.top - 8, names: names.map((e) => {
      const r = box(e), clear = words.every((o) => { const q = box(o); return o === e || q.left >= r.right || q.right <= r.left || q.top >= r.bottom || q.bottom <= r.top; });
      return { id: e.dataset.name, x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height, plate: getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)', clear: clear && r.left >= s.left + 15 && r.right <= s.right + 1 && r.bottom <= s.bottom + 1 };
    }) };
  };
  const astray = (what, at, z) => (!at.covers ? [`${what}: the still does not cover the stage`] : at.names.length === 6 ? at.names.filter((n) => {
    // on a stage that is narrower than the picture was composed for the moving camera steps back, and the still says nothing of it
    if (!n.clear || at.w <= 900 || (at.w / at.h < 1.42 && /first|moving/.test(what))) return !n.clear;
    const [x, y] = onStill('protocols', n.id, at, z(at));
    return Math.hypot(n.x - Math.max(28, Math.min(x, at.w - n.w - 16)), n.y - Math.min(y, at.foot - n.h)) > 40 || (what !== 'first' && y - n.y > 24 && !n.plate);
  }).map((n) => `${what} ${n.id} at ${Math.round(n.x)}, ${Math.round(n.y)}`) : [`${what} ${at.names.length} names`]);
  const covers = (at) => Math.max(at.w / W, at.h / H), high = (at) => at.h / H;
  for (const [width, height = 900] of [[390], [1024, 768], [1440], [1760]]) {
    const off = [];
    for (const script of [false, true]) {
      const { page, close } = await open('protocols', { width, height, script });
      off.push(...astray(script ? 'still' : 'static', await page.evaluate(where), covers));
      await close();
    }
    if (width > 900) {
      const { page, release, close } = await open('protocols', { width, height, calm: false, late: /protocols-scene-/ });
      const first = page.evaluate(`new Promise((done) => { const look = () => (document.querySelector('.v7 .live canvas.on') ? done((${where})()) : requestAnimationFrame(look)); look(); })`);
      release();
      off.push(...astray('first', await first, covers));
      let rest;
      for (const end = Date.now() + 15_000; ;) { rest = astray('moving', await page.evaluate(where), high); if (!rest.length || Date.now() > end) break; }
      off.push(...rest);
      await close();
    }
    R.ok(!off.length, `protocols at ${width}: the six names stand at what they name, in the static page, on the still${width > 900 ? ', and from the first moving frame on' : ''}, and over no other words${few(off)}`);
  }
  // where the window is narrower than the picture was composed for, words come to lie on what shines
  {
    const { page, close } = await open('protocols', { width: 1024, height: 768, calm: false });
    await page.waitForSelector('.v7 .live canvas.on', { timeout: 30_000 }).catch(() => {});
    await settled(page);
    const least = await faintest(page, ':is(.names, .dock .key)');
    R.ok(least?.ratio >= 4.5, `protocols at 1024, in motion: the names and the key stand out against the picture, the faintest words by ${least?.ratio.toFixed(2)} to 1 ("${least?.says}")`);
    await close();
  }
  // the longest words that the facts may have, and the most gates
  {
    const f = structuredClone(OTHER), fill = (n) => 'Waiting for an answer from reviewers and from everybody who has asked'.slice(0, n).trim();
    f.phases = ['v20', 'v21', 'v22', 'v23', 'v24', 'Later'].map((fork, i) => ({ fork, brings: fill(60), state: fill(30), next: i === 2, links: ['https://example.org/?new'] }));
    for (const p of f.protocols) p.state = fill(40);
    f.fork.label = fill(40);
    for (const width of [390, 1440, 1760]) {
      const { page, close } = await open('protocols', { width, facts: f });
      await has(page, minute(f.checkedAt)); await down(page); await has(page, 'Six gates');
      const bad = await page.evaluate(() => ['.names > *', '.gates li', '.way li'].flatMap((sel) => {
        const all = [...document.querySelectorAll(`.v7 ${sel}`)].map((e) => [e.textContent.slice(-40), e.getBoundingClientRect()]);
        return all.flatMap(([a, r], i) => [...(r.right > document.documentElement.clientWidth + 1 || r.left < 0 ? [`${a} goes past the edge`] : []), ...all.slice(i + 1).filter(([, q]) => r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1).map(([b]) => `${a} lies over ${b}`)]);
      }));
      R.ok(!bad.length && (await page.locator('.v7 .gates li').count()) === 6, `protocols at ${width}: six gates and the longest words that the facts may have, and none lies over another${few(bad)}`);
      await close();
    }
  }
  // as many rings as there are gates, each in the colour of what it is to us
  {
    const { page, close } = await open('protocols'), file = chunk('protocols-gates'), HUES = ['green', 'orange', 'violet', 'grey'];
    for (const kinds of [gatesOf(FACTS), gatesOf(OTHER), [0, 0, 0, 0, 0, 1]]) {
      const got = await page.evaluate(`(async () => {
        const s = (await import(${JSON.stringify(`/assets/${file}`)})).default(), part = [0, 0, 0], rings = [], G = { n: 0, pt(x, y, z, c) { c.forEach((v, i) => { part[i] += v; }); return this.n++; } };
        for (const _ of s.build(G, { gates: ${JSON.stringify(kinds)} })) rings.push(part.splice(0, 3, 0, 0, 0));
        return { rings: rings.filter((_, i) => i % 2 === 0).slice(0, ${kinds.length}).map(([r, g, b]) => (g > 1.3 * r ? 'green' : r > 1.3 * g ? 'orange' : b > 1.3 * r ? 'violet' : 'grey')), slices: rings.length, n: G.n };
      })()`);
      R.ok(same(got.rings, kinds.map((k) => HUES[k])) && got.slices >= 2 * kinds.length, `protocols: the road has ${kinds.length} gates, ${got.rings.join(', ')}`);
    }
    await close();
  }
  // a date that is set stands wherever "no date set" stood of the next fork, also when only the newest part has it yet
  const LABEL = '12 Mar 2031', dated = structuredClone(OTHER), next = FACTS.phases[nextOf(FACTS)].fork, line = (f, id) => of(f, id).when.replace(/^no date set/, LABEL);
  dated.fork = { ...dated.fork, set: true, date: '2031-03-12', height: 4_999_999, label: LABEL, text: 'Now it is in a release.' };
  const all = structuredClone(dated), part = { ...FACTS, checkedAt: dated.checkedAt, fork: dated.fork }, out = 'no date set · not in the next fork';
  all.phases[2].state = all.stages[4].state = LABEL; all.stages[4].text = 'Now it is in a release.';
  for (const [id, when] of [['fcmp', `${LABEL}, at block 4,999,999`], ['jamtis', 'no date set · leaning for the next fork'], ['carrot', out]]) of(all, id).when = when;
  for (const id of ['protocols', 'fcmp', 'jamtis']) for (const [what, how, f] of [['in all of them', { facts: all }, all], ['in the part of the fork alone', { chain: (path, q) => (q.get('part') === 'fork' ? answer(part, 'fork') : null) }, FACTS]]) {
    const { page, wrong, close } = await open(id, how), stage = `Fork${LABEL}Now it is in a release.`, want = { protocols: [`The next fork${LABEL}`, `${LABEL}${f === all ? 'v22' : next}`, stage], fcmp: [line(f, 'fcmp'), stage], jamtis: [`${of(f, 'jamtis').state}${line(f, 'jamtis')}`] }[id];
    await has(page, LABEL); await down(page); await has(page, want.at(-1));
    // the fork after it and what stands alone as "no date set" have no date of their own: that stays true
    const it = await read(page), left = [...it.text.matchAll(/no date set(?: · [^A-Z]{0,30})?/gi)].map((m) => m[0]).filter((s) => / · /.test(s) || /^No/.test(s)), miss = lacking(it.text, want);
    R.ok(!miss.length && !left.length && !wrong.length, `${id}: a date that is set ${what} stands in place of "no date set"${few([...miss, ...left, ...wrong])}`);
    await close();
  }
  {
    const f = structuredClone(all);
    of(f, 'jamtis').when = out;
    const { page, close } = await open('jamtis', { facts: f });
    R.ok(await has(page, `${of(f, 'jamtis').state}${out}`), 'jamtis: one that is not in the next fork does not get its date');
    await close();
  }
  // what is said of them over the picture: when the facts have it in other words, when they settle nothing or lack one, and with a date
  const loose = structuredClone(OTHER), gone = structuredClone(OTHER), PLAN = 'One was the plan that FCMP++ and Jamtis came from.';
  of(loose, 'jamtis').when = 'no date set · if the audit passes';
  gone.protocols = gone.protocols.filter((p) => p.id !== 'fcmp');
  for (const [what, facts, says] of [['other lines', OTHER, `Two of them are on their way to the next fork, a third may join them. ${PLAN}`], ['a line that settles nothing', loose, PLAN], ['no word on FCMP++', gone, PLAN], ['a date', all, 'One of them is on its way to the next fork, a second may join it. One was the plan they came from.']]) {
    const { page, close } = await open('protocols', { facts });
    await has(page, minute(facts.checkedAt));
    const [lede] = await text(page, '.v7 .stage .lede');
    R.ok(lede === says, `protocols: with ${what} the page says of them "${says}"${few(lede === says ? [] : [lede])}`);
    await close();
  }
  // facts that come before the sections have been taken over: their words stand as the static page has them, and then they are the new ones
  {
    const { page, wrong, release, close } = await open('protocols', { facts: OTHER, late: /protocols-sections-/ }), came = await has(page, `The next fork${OTHER.fork.label}`);
    await settled(page);
    const before = await read(page), stands = !lacking(before.text, [FACTS.phases[0].brings, FACTS.stages[0].text]).length && !(await page.locator('.v7 .coming').count());
    release();
    const now = await has(page, of(OTHER, 'fcmp').line);
    R.ok(came && stands && now && !wrong.length, `protocols: facts that come before the sections do not disturb them${few(wrong)}`);
    await close();
  }
  // without a script the address of each of the five shows this page, and in it every line of its own
  for (const width of [390, 1440]) {
    const { page: bare, close } = await open('protocols', { width, script: false, path: '/future/protocol?p=jamtis' }), lines = (t) => t.split(/\n+/).map((s) => s.trim()).filter(Boolean), lost = [];
    let n = 0;
    for (const id of Object.keys(NAMES)) {
      const row = bare.locator(`.v7 details.p-${id}`);
      await row.locator('summary').focus();
      await bare.keyboard.press('Enter');
      const there = new Set(lines(await row.evaluate((e) => e.innerText))), own = await open(id, { width });
      // what a press does needs a script, and the other four stand on this page anyway. A headline is one line, however it breaks
      const want = lines(await own.page.evaluate(() => { for (const e of document.querySelectorAll('.v7 button, .v7 .btn, .v7 section:last-of-type:has(.oth)')) e.remove(); for (const e of document.querySelectorAll('.v7 h1 em')) e.style.display = 'inline'; return document.querySelector('.v7').innerText; }));
      n += want.length;
      lost.push(...want.filter((l) => !there.has(l) && !l.startsWith('Tap any character')).map((l) => `${id}: ${l}`));
      if (await row.locator('summary').textContent() !== NAMES[id] || want.length < 40) lost.push(`${id} has ${want.length} lines`);
      await own.close();
    }
    const wide = await bare.evaluate(() => [...document.querySelectorAll('.v7 .whole *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.swipe')).map((e) => `${e.tagName}.${e.className}`).slice(0, 4));
    R.ok(!lost.length && !wide.length, `protocols at ${width}, with scripts blocked: all ${n} lines of the five pages stand in rows that open${few([...lost, ...wide])}`);
    const linked = await lined(bare), alike = misnamed(linked, FACTS);
    R.ok(!alike.length && linked.length > 60, `protocols at ${width}, with scripts blocked: in none of the ${linked.length} lines with links are two called the same${few(alike)}`);
    await close();
  }
}
const IDS = only.length ? only : Object.keys(PAGES), unknown = only.filter((id) => !Object.hasOwn(PAGES, id));
if (unknown.length) { console.error(`verify-p-protocols: no page is called ${unknown.join(' or ')}. There are ${Object.keys(PAGES).join(', ')}.`); process.exit(2); }
const STILL = 75;
if (!process.env.VERIFY_RUN) for (const run of [1, 2]) {
  const { status } = spawnSync(process.execPath, process.argv.slice(1), { stdio: 'inherit', env: { ...process.env, VERIFY_RUN: run } });
  if (status !== STILL || run === 2) process.exit(status ?? 1);
}
const address = (id) => (id === 'protocols' ? '/future/protocol' : `/future/protocol?p=${id}`);

/* ── what was built ────────────────────────────────────────────────────────────────────────────────────────────────────── */

/** The one file that a module of a page became. Without it there is nothing to measure, and the run ends. */
function chunk(name) {
  const all = readdirSync(join(APP, 'dist/assets')).filter((f) => new RegExp(`^${name}-[\\w-]{8}\\.js$`).test(f));
  if (all.length !== 1) throw new Error(`dist/assets has ${all.length} files of ${name}`);
  return all[0];
}
/** A scene as it was built, laid out into nothing but a count: how many of its dots are of each sort, by what `sort` says of one. The text is for the page, whose own import() it uses. */
const lay = (page, file, data, sort = "''") => page.evaluate(`(async () => {
  const s = (await import(${JSON.stringify(`/assets/${file}`)})).default(), n = {};
  let bad = false;
  const G = { n: 0, P: [], Q: [], C: [], K: [], L: [], T: [], pt(x, y, z, c, size, k = 0, seed, a, cx) { bad ||= ![x, y, z].every(Number.isFinite); const as = ${sort}; if (as) n[as] = (n[as] ?? 0) + 1; return this.n++; }, ln() {}, tri() {} }, run = s.build(G, ${JSON.stringify(data)});
  if (run) for (const _ of run);
  return { n, bad, all: G.n, cap: s.cap };
})()`);
/** The still of a page for wide windows: its size, its camera, and its places in the scene. */
const still = (id) => JSON.parse(readFileSync(join(V7, id, 'stills/index.ts'), 'utf8').match(/addStills\((.*)\);/)[1].replace(/:s\d+,/g, ':0,'))[id].wide;
/** Where a place of the scene stands on a stage of this size. The still covers the stage, unless the picture is `z` times as large as it. */
function onStill(id, place, { w, h }, z) {
  const { M, places: { [place]: p }, w: W, h: H } = still(id), [a, b, , q] = [0, 1, 2, 3].map((i) => M[i] * p[0] + M[i + 4] * p[1] + M[i + 8] * p[2] + M[i + 12]), k = z ?? Math.max(w / W, h / H);
  return [w / 2 + (a / q / 2) * W * k, h / 2 - (b / q / 2) * H * k];
}

/* ── the browser ───────────────────────────────────────────────────────────────────────────────────────────────────────── */

const { browser } = await launchChromium({ gl: true });
/** Every open page is asked for a sign of life. One that gives none for 15 seconds ends this run, before a wait of the gate does it as a fault of the page. */
const waiting = new Map();
setInterval(() => {
  for (const page of browser.contexts().flatMap((c) => c.pages())) {
    if (!waiting.has(page)) { waiting.set(page, Date.now()); page.evaluate(() => 0).catch(() => 0).then(() => waiting.delete(page)); }
    else if (Date.now() - waiting.get(page) > 15_000) { console.log(`\n⏳ ${page.url()} gives no sign of life any more: the browser stands still, and this run ends here.\n`); process.exit(STILL); }
  }
}, 2000).unref();
const answer = (facts, part) => ({ source: 'upgrade', status: 'live', facts: part ? { schema: facts.schema, checkedAt: facts.checkedAt, [part]: facts[part] ?? null } : facts, file: null });
const PULSE = (repo) => ({ source: 'ghrepo', fetchedAt: new Date().toISOString(), repo, stars: 4242, pushed: new Date(Date.now() - 200 * 86_400_000).toISOString(), issues: 1717, issueAt: null });

/** A page of its own, with an answer for the parts, one for the whole feed, one for the repositories, and one for the chain. No answer is a 503. */
async function open(id, { facts = null, whole = facts, pulse = null, chain = () => null, calm = true, refuse = false /* the browser knows WebGL2 and gives none */, width = 1440, height = 900, touch = false, path = address(id), script = true, clock = false /* page.clock turns it on */, late = null /* what comes only after release(): a file, or an answer */ } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: calm ? 'reduce' : 'no-preference', hasTouch: touch, javaScriptEnabled: script });
  let release;
  const held = new Promise((r) => { release = r; });
  if (late) await ctx.route(late, async (route) => { await held; await route.continue(); });
  // the words of a page: what stands in <noscript> is text of the file, and nothing that a reader with a script sees
  if (script) await ctx.addInitScript((none) => {
    window.__words = () => { const v = document.querySelector('.v7').cloneNode(true); v.querySelectorAll('noscript').forEach((e) => e.remove()); return v.textContent.replace(/\s+/g, ' ').trim(); };
    const { fetch } = window;
    window.__open = 0;
    window.fetch = (...a) => { window.__open++; return fetch(...a).finally(() => { window.__open--; }); };
    // the next frame. A browser that gives none any more, as it does once in many runs, holds nobody up for good
    window.__frame = () => new Promise((r) => { const end = setTimeout(r, 2000); requestAnimationFrame(() => { clearTimeout(end); r(); }); });
    // what the engine is given: the numbers of its last frame, and how many dots each of its pictures had
    window.__a = []; window.__dots = new Set();
    const gl = WebGL2RenderingContext.prototype, { uniform1fv, drawArrays } = gl, { getContext } = HTMLCanvasElement.prototype;
    gl.uniform1fv = function (at, v, ...more) { if (v.length === 64) window.__a = [...v]; return uniform1fv.call(this, at, v, ...more); };
    gl.drawArrays = function (mode, from, n) { if (mode === this.POINTS) window.__dots.add(n); return drawArrays.call(this, mode, from, n); };
    if (none) HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return /webgl/.test(kind) ? null : getContext.call(this, kind, ...more); };
    // a picture of the screen, to be read dot by dot
    window.__see = async (png) => { const i = Object.assign(new Image(), { src: `data:image/png;base64,${png}` }); await i.decode(); const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); return (...at) => x.getImageData(...(at.length ? at : [0, 0, i.width, i.height])).data; };
  }, refuse);
  const page = await ctx.newPage(), asked = [], wrong = [], files = [], away = [];
  if (clock) await page.clock.install();
  page.on('pageerror', (e) => wrong.push(e.message));
  // what the page's own policy stops is never sent, so the console has to tell of it
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) wrong.push(m.text()); if (/Content Security Policy/.test(m.text())) away.push(m.text()); });
  page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.includes('/assets/')) files.push(u.pathname.split('/').pop()); if (/^(http|ws)/.test(u.protocol) && u.host !== new URL(BASE).host) away.push(u.href); });
  await ctx.route('**/api/**', async (route) => {
    const u = new URL(route.request().url()), src = u.pathname === '/api/feeds' ? u.searchParams.get('src') : '', part = u.searchParams.get('part');
    asked.push(u.pathname + u.search);
    if (late?.test(u.search)) await held;
    const body = src === 'ghrepo' && pulse ? await pulse(u.searchParams.get('repo')) : chain(u.pathname, u.searchParams) ?? (src !== 'upgrade' ? null : part ? facts && answer(facts, part) : whole && answer(whole));
    await route.fulfill(body ? { json: body } : { status: 503, json: { error: 'silent' } }).catch(() => {}); // the page may be gone by then
  });
  await page.goto(BASE + path, { waitUntil: 'load' });
  await page.waitForSelector(`.p-${script ? id : 'protocols'} section.b`);
  return { page, asked, wrong, files, away, release, close: () => ctx.close() };
}
/** Each section once near the window, as for a reader who goes down the page. */
const down = (page) => page.evaluate(async () => { for (const s of document.querySelectorAll('.v7 section.b')) { s.scrollIntoView(); await __frame(); await __frame(); } });
/** Nothing is asked for any more, and the last answer is in the page. What has not happened by now does not happen by itself. */
const settled = async (page) => { await page.waitForFunction(() => !window.__open); await page.evaluate(async () => { for (const _ of [1, 2]) { await __frame(); await new Promise((r) => requestIdleCallback(r, { timeout: 2000 })); } }); };
/** The links of each line, with what they are called and where they lead. Their line is the nearest box that is not itself a part of a text. */
const lined = (page) => page.evaluate(() => {
  const lines = new Map();
  for (const a of document.querySelectorAll('.v7 a[href]')) {
    let box = a.parentElement;
    while (getComputedStyle(box).display.startsWith('inline')) box = box.parentElement;
    lines.set(box, [...(lines.get(box) ?? []), [a.textContent.replace('↗', '').replace(/\s+/g, ' ').trim(), a.getAttribute('href')]]);
  }
  return [...lines.values()];
});
/** What is wrong with their names: two in one line that are called the same, and a source that is called neither by its address nor by the name that the page has for just this one. */
const misnamed = (lines, f) => {
  const plain = (name) => name.replace(/ \(\d+\)$/, ''), names = (to) => [nameOf(to), ...f.phases.filter((p) => p.links[0] === to).map((p) => p.fork), ...(/\/carrot\.md\b/.test(to) ? ['The specification'] : []), ...Object.values(FIXED).flatMap((all) => Object.values(all)).filter((x) => x.href === to).map((x) => x.name)];
  return lines.flatMap((l) => l.flatMap(([name, to], i) => {
    const n = l.slice(0, i).filter(([x]) => plain(x) === plain(name)).length + 1;
    return l.findIndex(([x]) => x === name) < i ? [`two are called ${name}`] : to.startsWith('/') || (names(to).includes(plain(name)) && name === (n > 1 ? `${plain(name)} (${n})` : plain(name))) ? [] : [`${name} leads to ${to}`];
  }));
};
/** What a reader finds: words, links, pictures. `loose` has each piece of text by itself, without the fixed facts, the names of the sources, the pulse, the wallet and the address of the examples, and the numbers of a list. */
const read = (page) => page.evaluate(() => {
  const v = document.querySelector('.v7'), flat = (s) => s.replace(/\s+/g, ' ').trim(), words = (e) => flat(e.textContent), loose = [];
  for (const walk = document.createTreeWalker(v, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT); walk.nextNode();) {
    const n = walk.currentNode, text = n.nodeType === 3;
    if (!(text ? n.parentElement : n).closest('[data-fact], a[href^="http"], noscript, script, style, .pulse, .scr, [data-c], .reads, .pane .m, .how i')) loose.push(...(text ? [n.nodeValue] : ['alt', 'aria-label', 'title'].map((a) => n.getAttribute(a) ?? '')).map(flat).filter((s) => /[a-z\d]/i.test(s)));
  }
  return {
    text: __words(), loose, h1: [...document.querySelectorAll('h1')].map((h) => [h.id, words(h)]), links: [...v.querySelectorAll('a[href^="http"]')].map((a) => ({ to: a.getAttribute('href'), own: !!a.closest('[data-fact], .pulse') })),
    ways: [...v.querySelectorAll('a[href^="/future/protocol?p="]')].map((a) => [a.getAttribute('href').split('=')[1], words(a)]), out: [...v.querySelectorAll('a[href^="http"]')].filter((a) => a.target !== '_blank' || a.rel !== 'noopener noreferrer').length,
    photos: Object.fromEntries([...v.querySelectorAll('[data-photo]')].map((i) => [i.dataset.photo, { src: i.src, alt: i.alt }])), pulse: [...v.querySelectorAll('.pulse > div')].map((d) => [...d.children].map(words)),
    empty: [...v.querySelectorAll('.card, .pin, li, td, th, h2, b, .chip')].filter((e) => !words(e) && !e.querySelector('img') && !e.closest('[aria-hidden="true"]')).map((e) => e.outerHTML.slice(0, 80)),
  };
});
/** How bright a part of the screen is. */
const light = async (page, clip) => page.evaluate(async (png) => { const d = (await __see(png))(); let sum = 0; for (let i = 0; i < d.length; i += 4) sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; return sum / d.length; }, (await page.screenshot({ clip })).toString('base64'));
/** The words in some boxes that stand out least against what is behind them on the screen, and by how much. The ground is read without the words, a letter's width at a time, and see-through ink is mixed with it as a browser does it. `along`: each line as if it were as long as its column, because on another day it can be. */
async function faintest(page, boxes, along = false) {
  const found = [];
  for (const box of await page.locator(`.v7 ${boxes}`).all()) {
    await box.evaluate(async (e) => { e.scrollIntoView({ block: 'center' }); await Promise.all([...document.querySelectorAll('.v7 img')].filter((i) => { const r = i.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }).map((i) => i.decode())); });
    const lines = await box.evaluate((v, along) => {
      const all = [], { left, width } = v.getBoundingClientRect(), pad = getComputedStyle(v), [l, r] = [pad.paddingLeft, pad.paddingRight].map(parseFloat), column = along && { x: left + l, w: width - l - r };
      for (const walk = document.createTreeWalker(v, NodeFilter.SHOW_TEXT); walk.nextNode();) {
        const n = walk.currentNode, e = n.parentElement, cs = getComputedStyle(e), size = parseFloat(cs.fontSize), range = document.createRange();
        if (!n.nodeValue.trim() || e.closest('.sr-only')) continue;
        let shown = 1;
        for (let q = e; q; q = q.parentElement) shown *= +getComputedStyle(q).opacity;
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) if (r.width > 1) all.push({ says: n.nodeValue.trim().slice(0, 40), x: r.x, y: r.y + (r.height - size) / 2, w: r.width, ...column, size, ink: cs.color.match(/[\d.]+/g).map(Number), shown });
      }
      return all;
    }, along);
    const off = await page.addStyleTag({ content: '.v7 * { -webkit-text-fill-color: transparent !important; transition: none !important; }' }), png = (await page.screenshot()).toString('base64');
    await off.evaluate((s) => s.remove());
    found.push(...await page.evaluate(async ([png, lines]) => {
      const at = await __see(png), lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), bright = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
      return lines.map(({ says, x, y, w, size, ink: [r, g, b, a = 1], shown }) => {
        const n = Math.max(1, Math.round(w / size)), all = Array.from({ length: n }, (_, i) => {
          const d = at(Math.floor(x + (i * w) / n), Math.floor(y), Math.max(1, Math.round(w / n)), Math.max(1, Math.round(size))), ink = [0, 0, 0], ground = [0, 0, 0], k = a * shown;
          for (let j = 0; j < d.length; j++) if (j % 4 < 3) { ground[j % 4] += lin(d[j]); ink[j % 4] += lin([r, g, b][j % 4] * k + d[j] * (1 - k)); }
          const [p, q] = [ink, ground].map((all) => bright(all.map((v) => v / (d.length / 4))));
          return Math.max(p, q) / Math.min(p, q);
        });
        return { says, ratio: Math.min(...all) };
      });
    }, [png, lines]));
  }
  return found.sort((a, b) => a.ratio - b.ratio)[0];
}
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const lacking = (text, list) => [...new Set(list.map(norm))].filter((s) => s && !text.includes(s));
const BAD = /undefined|NaN|\[object|\bnull\b/;
const few = (list) => (list.length ? `: ${list.slice(0, 4).map((s) => JSON.stringify(String(s).slice(0, 90))).join(' · ')}${list.length > 4 ? ` and ${list.length - 4} more` : ''}` : '');

/* ── §1 what is typed ──────────────────────────────────────────────────────────────────────────────────────────────────── */

const walk = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? (f === 'stills' ? [] : walk(p)) : [p]; });
/** The literals of a file: texts, templates, the words between tags, and numbers. No comments, no names. */
function literals(file) {
  const found = [], src = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const see = (n) => { if (ts.isStringLiteralLike(n) || ts.isJsxText(n) || ts.isTemplateHead(n) || ts.isTemplateMiddleOrTemplateTail(n) || ts.isNumericLiteral(n)) found.push(n.text); ts.forEachChild(n, see); };
  see(src);
  return found;
}
const TYPED = /\b38[34]\b|\bv1[5-9]\b|\bkB\b|\d\s?ms\b|\bBeta\b|\b20(?:0[1-9]|[1-3]\d)\b|no date set/i;
R.group('§1 what is typed');
{
  const files = ['protocols', 'fcmp', 'jamtis', 'seraphis', 'carrot', 'cuprate'].flatMap((d) => (existsSync(join(V7, d)) ? walk(join(V7, d)) : [])).filter((f) => /\.tsx?$/.test(f) && !f.endsWith('.d.ts'));
  const typed = files.filter((f) => !f.endsWith('/facts.ts')).flatMap((f) => literals(f).filter((t) => TYPED.test(t)).map((t) => `${f.slice(V7.length + 1)}: ${t.trim()}`));
  R.ok(files.length > 10 && !typed.length, `no size, fork, version or year of the upgrade is typed in the ${files.length} files of the six folders${few(typed)}`);
  const away = files.filter((f) => !f.endsWith('/facts.ts')).flatMap((f) => literals(f).filter((t) => /https?:\/\/(?!github\.com\/$)\S/.test(t)).map((t) => `${f.slice(V7.length + 1)}: ${t}`));
  R.ok(!away.length, `an address outside the site stands in the facts or in a facts.ts${few(away)}`);
}
{
  // figures are words in the facts, and what is built on one needs its number
  const say = await import('./src/v7/protocols/lib/read.ts'), NUMBERS = {
    numberIn: [['16 outputs', 16], ['against 95 today', 95], ['#9559, not merged', null], ['', null]], bytesIn: [['7.6 kB', 7600], ['about 14.1 kB', 14_100], ['7,600 bytes', 7600], ['1 byte', 1], ['7 to 8 kB', null], ['37 ms', null]],
    manyIn: [['more than 150 million', 150_000_000], ['2 billion', 2_000_000_000], ['since 2014, more than 150 million', null]], minutesIn: [['about an hour', 60], ['90 minutes', 90], ['1.5 hours', 90], ['an hour and a half', null], ['less than a day', null]],
  };
  const off = Object.entries(NUMBERS).flatMap(([by, list]) => list.filter(([s, n]) => say[by](s) !== n).map(([s]) => `${by} takes "${s}" for ${say[by](s)}`));
  R.ok(!off.length, `a text of the facts gives a number only when it is nothing but that number and what it counts${few(off)}`);
  const CALLED = [
    ['https://github.com/monero-project/monero/pull/11440', '#11440'], ['https://github.com/monero-project/meta/issues/1511#issuecomment-7985624176', '#1511'], ['https://repo.getmonero.org/monero-project/ccs-proposals/-/merge_requests/715', '#715'],
    ['https://github.com/jeffro256/carrot', 'jeffro256/carrot'], ['https://github.com/monero-project/monero/releases/tag/v0.18.5.5', 'v0.18.5.5'], ['https://github.com/apple/apple-root-program/commit/cd39a393402bfaab4c14a982fffab7a03e223b62', 'cd39a39'],
    ['https://libera.monerologs.net/monero-dev/20261222#c741177', 'channel log, 22 Dec'], ['https://libera.monerologs.net/no-wallet-left-behind/20270101', 'channel log, 1 Jan'], ['https://libera.monerologs.net/', 'channel log'],
    ['https://gist.github.com/tevador/779adf19044683ab610393fd0c06cc5a?permalink_comment_id=6532820#gistcomment-6532820', 'gist'], ['https://mrelay.p2pool.observer/e/19j26coLNHhqRU1s', 'relayed message'], ['https://arxiv.org/abs/2612.13694', 'paper'], ['https://hexagonmath.org/pdf/2612.03048v1', 'paper'],
    ['https://www.getmonero.org/2024/04/27/fcmps.html', 'getmonero.org'], ['https://github.com/jeffro256/carrot/blob/master/carrot.md', 'github.com'], ['https://github.com/seraphis-migration/monero/releases', 'github.com'],
  ];
  const strange = CALLED.filter(([url, name]) => nameOf(url) !== name).map(([url, name]) => `${name} is called ${nameOf(url)}`);
  R.ok(!strange.length, `a source is called by what its address says, in ${CALLED.length} addresses of every kind${few(strange)}`);
  const LEVELS = [
    ['do everything, spending too', '', 'spends'], ['do everything', '', 'spends'], ['see everything and spend', '', 'spends'], ['do everything', 'see the balance', null], ['see everything, spending too', '', null], ['spend', '', null],
    ['see everything, but not spend', '', 'sees'], ['do everything but spend', '', 'sees'], ['see everything, every spend too', '', 'sees'], ['see everything, every spend too', 'move coins', 'sees'], ['see the balance and every spend', 'send', 'sees'], ['see everything but the balance', '', null], ['see everything', 'see the outgoing payments', null],
    ['see incoming payments', 'see the balance', 'receives'], ['pick out payments that are likely yours', 'see amounts', 'finds'], ['make addresses', 'see any payment', 'makes'], ['watch the news', '', null],
  ];
  const much = LEVELS.filter(([can, cannot, as]) => sees({ name: '', can, cannot }) !== as).map(([can, cannot]) => `can ${can}, can’t ${cannot}: ${sees({ name: '', can, cannot })}`);
  R.ok(!much.length, `no level of access is shown doing more than its words say, and none less, in ${LEVELS.length} wordings${few(much)}`);
  // the lines that the facts have for the time of FCMP++, Jamtis and Carrot, with a "?" before one that is open, and what is said of the three
  const [F, J, C] = ['no date set · fork v17', 'no date set · leaning for the next fork', '?no date set'], FIRST = 'One of them is on its way to the next fork', WAYS = [
    [F, J, C, `${FIRST}, a second may join it.`], ['no date set', J, C, `${FIRST}, a second may join it.`], ['no date set · v17', J, C, `${FIRST}, a second may join it.`], ['15 Nov 2031, at block 4,999,999', J, C, `${FIRST}, a second may join it.`],
    ['no date set · live on the test network', J, J, `${FIRST}, two more may join it.`], [F, 'no date set · not in the next fork', C, `${FIRST}.`], [F, 'no date set · fork v18', C, `${FIRST}.`], [F, 'no date set · leaning against the next fork', C, `${FIRST}.`],
    ['15 Nov 2031 · fork v17', '15 Nov 2031', J, 'Two of them are on their way to the next fork, a third may join them.'], [F, F, 'no date set · with FCMP++', 'Three of them are on their way to the next fork.'],
    ['live since 15 Nov 2031', J, C, 'None of them is on its way to a fork now, but one may join the next.'], ['15 Nov 2031 · live', C, C, 'None of them is on its way to a fork now.'],
    [F, 'no date set · undecided for the next fork', C, ''], [F, 'no date set', C, ''], [`?${F}`, J, C, ''], [null, J, C, ''], [F, J, null, ''],
  ];
  const told = (lines) => wayOf({ of: Object.fromEntries(['fcmp', 'jamtis', 'carrot'].flatMap((id, i) => (lines[i] === null ? [] : [[id, { when: lines[i].replace(/^\?/, ''), tone: lines[i][0] === '?' ? 'open' : 'lean' }]]))) });
  const wrong = WAYS.filter((w) => told(w) !== w[3]).map((w) => `${w.slice(0, 3).join(' | ')}: ${told(w) || 'nothing'}`);
  R.ok(!wrong.length, `what ties a protocol to the next fork is told only from a line that settles it, in ${WAYS.length} cases${few(wrong)}`);
}
// of all six, whichever were asked for: the overview's static page has the words of the other five as well
const FIXED = {}, OWN = {};
for (const id of Object.keys(PAGES)) {
  const file = join(V7, id, 'facts.ts');
  ({ FACTS: FIXED[id] = {}, ...OWN[id] } = existsSync(file) ? await import(pathToFileURL(file).href) : {});
}
for (const id of IDS) {
  const facts = Object.entries(FIXED[id]);
  const loose = facts.filter(([, f]) => !/^\d{4}(-\d\d){0,2}$/.test(f.day) || !/^(https:\/\/|\/)\S+$/.test(f.href)).map(([k]) => k);
  R.ok(!loose.length, `${id}: each of its ${facts.length} fixed facts has a day and a link${few(loose)}`);
}

/* ── §2 the facts of the build ─────────────────────────────────────────────────────────────────────────────────────────── */

R.group('§2 the facts of the build, with a silent feed');
const titles = [], was = {};
/** Whose pulse a page has, and what that repository is to it. */
const REPOS = { fcmp: ['kayabaNerve/fcmp-plus-plus', 'Where its code began'], seraphis: ['seraphis-migration/wallet3', 'Talks on a wallet for it'], jamtis: ['UkoeHB/Seraphis', 'The papers of Seraphis'], carrot: ['jeffro256/carrot', 'Its specification'], cuprate: ['Cuprate/cuprate', 'Its code'] };
for (const id of IDS) {
  const p = PAGES[id], { page, asked, away, wrong, close } = await open(id);
  await down(page);
  const it = (was[id] = await read(page)), gone = lacking(it.text, p.shows(FACTS));
  R.ok(it.h1.length === 1 && it.h1[0][0] === 'page-title', `${id}: one title, "${it.h1[0]?.[1]}"`);
  R.ok(!gone.length, `${id}: it says all ${new Set(p.shows(FACTS)).size} things that the facts have for it${few(gone)}`);
  const links = p.links(FACTS).filter((l) => !it.links.some((a) => a.to === l));
  R.ok(!links.length && !it.out, `${id}: their ${new Set(p.links(FACTS)).size} sources are linked, and each link out opens a tab of its own${few(links)}`);
  const lines = await lined(page), alike = misnamed(lines, FACTS);
  R.ok(!alike.length, `${id}: no two links in one line are called the same, in ${lines.filter((l) => l.length > 1).length} lines with more than one, and each source by its address${few(alike)}`);
  R.ok(!BAD.test(it.text) && !it.empty.length && !wrong.length, `${id}: no hole in the words, no empty card, no error${few([...(it.text.match(BAD) ?? []), ...it.empty, ...wrong])}`);
  const others = Object.keys(NAMES).filter((x) => x !== id), astray = [...others.filter((x) => !it.ways.some(([to]) => to === x)).map((x) => `no way to ${x}`), ...it.ways.filter(([to, words]) => !others.includes(to) || !words.includes(NAMES[to])).map(([to, words]) => `"${words}" leads to ${to}`)];
  R.ok(!astray.length, `${id}: ${it.ways.length} ways lead to the other ${WORDS[others.length]}, each by its name${few(astray)}`);
  if (REPOS[id]) {
    const [repo, is] = REPOS[id], [first = [], ...rest] = it.pulse;
    R.ok(first[0] === is && first[1].startsWith(`${repo} ↗`) && it.links.some((a) => a.to === `https://github.com/${repo}`) && asked.some((a) => new URLSearchParams(a.split('?')[1]).get('repo') === repo), `${id}: the repository that it asks about is ${repo}, "${is}"${few(first[0] === is ? [] : first)}`);
    R.ok(rest.length === 4 && rest.every(([, x]) => x === '—'), `${id}: a repository that does not answer leaves dashes`);
  }
  // both ways: each fixed fact stands on the page with its day and its link, and each mark on the page is one of them
  const marks = await page.evaluate(() => [...document.querySelectorAll('.v7 [data-fact]')].map((e) => [e.dataset.fact, [...e.querySelectorAll('a')].map((a) => a.getAttribute('href')), [...e.querySelectorAll('time')].map((t) => t.dateTime)]));
  const bad = Object.entries(FIXED[id]).filter(([k, f]) => !marks.some(([m, hrefs, days]) => m === k && hrefs.includes(f.href) && days.includes(f.day))).map(([k]) => k).concat(marks.filter(([m]) => !FIXED[id][m]).map(([m]) => `?${m}`));
  R.ok(!bad.length && marks.length >= Object.keys(FIXED[id]).length, `${id}: its ${Object.keys(FIXED[id]).length} fixed facts stand there with day and link${few(bad)}`);
  R.ok(asked.length && !away.length, `${id}: it asks the site alone${few(away)}`);
  titles.push(it.h1[0]?.[1]);
  const sims = await page.locator('.v7 .stage a[href^="/learn/sim"]').evaluateAll((all) => all.map((a) => a.getAttribute('href')));
  if (id !== 'protocols') R.ok(same(sims, [`/learn/sim?p=${id}`]), `${id}: it leads to its own simulator${few(sims)}`);
  await close();
}
R.ok(new Set(titles).size === IDS.length, `${IDS.length} addresses, ${new Set(titles).size} titles`);

/* ── §3 other facts ────────────────────────────────────────────────────────────────────────────────────────────────────── */

R.group('§3 other facts');
const texts = (v, key) => (Array.isArray(v) ? v.flatMap((x) => texts(x, key)) : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => texts(x, k)) : typeof v === 'string' && !['id', 'to', 'href', 'links', 'tone', 'checkedAt'].includes(key) ? [v.toLowerCase()] : []);
const SAID = [...new Set(texts(Object.fromEntries(['protocols', 'fork', 'phases', 'stages', 'decisions', 'changes'].map((k) => [k, FACTS[k]]))))], COUNTS = new RegExp(`\\d|\\b(?:${WORDS.slice(2).join('|')}|fifteen)\\b`, 'i');
/** Whether a figure stands in a text, or words that the facts have: a whole text of theirs, or two of its words and more within another one. The five names are free. */
const holds = (s) => !Object.values(NAMES).includes(s) && (COUNTS.test(s) || SAID.some((x) => x === s.toLowerCase() || (x.includes(' ') && s.toLowerCase().includes(x))));
for (const id of IDS) {
  const p = PAGES[id], pictures = Object.values(p.scenes ?? {}).filter((s) => s.photo), got = {};
  for (const how of ['in motion', 'standing still', 'without WebGL2']) {
    // in motion the parts come when every section is there already: what has begun with the copy has to follow. Else they come first
    const drawn = how === 'in motion', { page, wrong, release, close } = await open(id, { facts: OTHER, pulse: drawn ? PULSE : null, calm: how === 'standing still', refuse: how === 'without WebGL2', late: drawn ? /part=/ : null }), says = p.shows(OTHER, drawn).map(norm);
    await down(page);
    release();
    await page.waitForFunction((list) => { const t = __words(); return list.every((s) => t.includes(s)); }, says, { timeout: 8000 }).catch(() => {});
    await settled(page);
    const it = (got[how] = await read(page)), stand = Object.keys(it.photos).filter((k) => pictures.some((s) => s.photo === k));
    if (how === 'without WebGL2') {
      const calm = got['standing still'], odd = it.loose.filter((s) => !calm.loose.includes(s)).concat(calm.loose.filter((s) => !it.loose.includes(s)));
      R.ok(!odd.length && same(Object.keys(it.photos), Object.keys(calm.photos)) && !wrong.length, `${id}: a browser that gives no WebGL2 has the words and the pictures of one that stands still${few([...odd, ...wrong])}`);
      await close();
      continue;
    }
    const gone = lacking(it.text, says), lost = p.links(OTHER).filter((l) => !it.links.some((a) => a.to === l)), strange = it.links.filter((a) => !a.own && !a.to.includes('?new') && !Object.values(OWN[id]).includes(a.to)).map((a) => a.to);
    R.ok(!gone.length, `${id}, ${how}: all ${new Set(says).size} things are the others${few(gone)}`);
    R.ok(!lost.length && !strange.length, `${id}, ${how}: and so are their sources, and no link leads anywhere else${few([...lost, ...strange])}`);
    const lines = await lined(page), alike = misnamed(lines, OTHER), second = lines.flat().filter(([name]) => name.endsWith(' (2)')).map(([name]) => name);
    R.ok(!alike.length && second.length, `${id}, ${how}: where two in one line would be called the same, the second one has a number (${second.join(', ')})${few(alike)}`);
    const want = pictures.filter((s) => drawn || s.keeps).map((s) => s.photo), loose = pictures.flatMap((s) => (s.explains ?? []).filter((x) => it.text.includes(x) !== stand.includes(s.photo)));
    if (pictures.length) R.ok(same([...stand].sort(), want.sort()) && !loose.length, `${id}, ${how}: ${drawn ? 'its pictures stand' : 'where nothing is drawn, a picture of other figures steps back'}, and words that explain a picture stand only with it (${stand.join(', ') || 'none'})${few(loose)}`);
    if (drawn && REPOS[id]) { const beats = it.pulse.slice(1, 4).map(([, x]) => x); R.ok(same(beats, ['200d ago, quiet', '1,717', '4,242']), `${id}: the pulse of its code is the repository's${few(same(beats, ['200d ago, quiet', '1,717', '4,242']) ? [] : beats)}`); }
    R.ok(!BAD.test(it.text) && !it.empty.length && !wrong.length, `${id}, ${how}: no hole, no empty card, no error${few([...(it.text.match(BAD) ?? []), ...it.empty, ...wrong])}`);
    await close();
  }
  // place by place: what has a figure in it and is the same with other facts does not come from them, so it has to be known by name
  const stays = p.stays(was[id]), kept = [...new Set([...got['in motion'].loose, ...got['standing still'].loose])].filter((s) => was[id].loose.includes(s) && holds(s)), typed = kept.filter((s) => !stays.includes(s)), idle = stays.filter((s) => !kept.includes(s));
  R.ok(!typed.length && !idle.length, `${id}: of its ${was[id].loose.length} texts ${kept.length} with a figure in them do not follow the facts, and each of them is known${few([...typed, ...idle.map((s) => `not there: ${s}`)])}`);
}

/* ── §4 lacking facts ──────────────────────────────────────────────────────────────────────────────────────────────────── */

R.group('§4 facts that lack something');
for (const id of IDS) {
  const p = PAGES[id], none = { ...OTHER, protocols: [], fork: null, stages: null, phases: null, decisions: null, changes: null }, less = structuredClone(OTHER);
  less.protocols = less.protocols.filter((x) => x.id !== (id === 'protocols' ? 'fcmp' : id));
  for (const x of less.protocols) x.figures = x.parts = x.tiers = x.links = [];
  for (const [what, facts] of [['without its protocol, and the others without figures', less], ['with none of the five and every other key null', none]]) {
    const { page, wrong, close } = await open(id, { facts });
    await page.waitForFunction((s) => !__words().includes(s), of(FACTS, id === 'protocols' ? 'fcmp' : id).state).catch(() => {});
    await down(page);
    await settled(page);
    const it = await read(page), miss = lacking(it.text, p.always);
    const now = p.shows(OTHER).map(norm), left = facts === none ? [...new Set(p.shows(FACTS).map(norm))].filter((s) => s.length > 24 && !now.includes(s) && !p.always.some((a) => s.includes(a) || a.includes(s)) && it.text.includes(s)) : [];
    R.ok(!miss.length && it.h1.length === 1, `${id} ${what}: the words that do not change stand${few(miss)}`);
    R.ok(!left.length && !BAD.test(it.text) && !it.empty.length && !wrong.length, `${id} ${what}: nothing old, no hole, no empty card, no error${few([...left, ...(it.text.match(BAD) ?? []), ...it.empty, ...wrong])}`);
    await close();
  }
}

/* ── §5 when it asks ───────────────────────────────────────────────────────────────────────────────────────────────────── */

R.group('§5 when it asks');
const isWhole = (a) => a.startsWith('/api/feeds') && a.includes('src=upgrade') && !a.includes('part=');
for (const id of IDS.filter((i) => PAGES[i].keys.length)) {
  const p = PAGES[id];
  // the parts are silent: what is new can only come from the whole feed, and only its own keys may. In a low window no
  // section that needs it is near at first; in a higher one the second section can be
  const { page, asked, close } = await open(id, { whole: OTHER, height: p.low ?? 600 });
  await settled(page);
  const early = asked.filter(isWhole).length;
  await down(page);
  await page.waitForFunction((s) => __words().includes(s), norm(p.near(OTHER))).catch(() => {});
  const it = await read(page);
  R.ok(!early && asked.filter(isWhole).length === 1, `${id}: the whole feed is asked once, and not before its section comes near (${early} before, ${asked.filter(isWhole).length} in all)`);
  R.ok(it.text.includes(norm(p.near(OTHER))) && !it.text.includes(of(OTHER, 'fcmp').line), `${id}: of the whole feed it takes ${p.keys.join(' and ')}, and nothing else`);
  await close();
  const odd = { ...OTHER, ...Object.fromEntries(p.keys.map((k) => [k, [{ id: 'audits', name: 7, points: 'none' }]])) }, two = await open(id, { whole: odd });
  await down(two.page);
  await settled(two.page);
  const kept = await read(two.page), gone = lacking(kept.text, p.shows(FACTS));
  R.ok(!gone.length, `${id}: a key with another form changes nothing, the copy stays${few(gone)}`);
  await two.close();
}

/* ── §6 the controls ───────────────────────────────────────────────────────────────────────────────────────────────────── */

R.group('§6 the controls');
for (const id of IDS) {
  const presses = PAGES[id].presses?.(FACTS);
  if (presses) for (const how of ['key', 'touch']) {
    const { page, wrong, close } = await open(id, { touch: how === 'touch', width: how === 'touch' ? 390 : 1440 }), bad = [];
    for (const [name, says] of presses) {
      const button = page.locator('.v7 .stage').getByRole('button', { name, exact: true });
      if (how === 'key') { await button.focus(); await page.keyboard.press('Enter'); } else await button.tap();
      const said = await page.waitForFunction((s) => [...document.querySelectorAll('.v7 [role="status"]')].some((e) => e.textContent.replace(/\s+/g, ' ').includes(s)), norm(says), { timeout: 3000 }).then(() => true, () => false);
      const pressed = await button.getAttribute('aria-pressed');
      if (!said || pressed === 'false') bad.push(`${name}${said ? ' is not pressed' : ' is not read out'}`);
    }
    R.ok(!bad.length && !wrong.length, `${id}: ${presses.length} button${presses.length === 1 ? ' works' : 's work'} by ${how}, and what changes is read out${few([...bad, ...wrong])}`);
    await close();
  }
  const lit = PAGES[id].lit?.(FACTS);
  if (lit) {
    const { page, wrong, close } = await open(id, { calm: false }), bad = [];
    await page.waitForFunction(() => __a.length && document.querySelector('.v7 .live canvas.on'), null, { timeout: 30_000 }).catch(() => {});
    for (const [name, want, says] of lit) {
      await page.locator('.v7 .stage').getByRole('button', { name, exact: true }).focus();
      const before = await page.evaluate(() => __a.slice(56, 60));
      await page.keyboard.press('Enter');
      const said = await page.waitForFunction((s) => document.querySelector('.v7 .stage [role="status"]').textContent.replace(/\s+/g, ' ').includes(s), says, { timeout: 3000 }).then(() => true, () => false);
      const came = await page.waitForFunction(([to, from]) => {
        const a = __a.slice(56, 60), near = (x, y) => Math.abs(x - y) < 0.01;
        return to === 'hot' ? near(a[0], +(document.querySelector('.v7 .chs .hot')?.dataset.c ?? -1)) : to ? to.every((x, i) => near(a[i], x)) : from.some((x, i) => !near(a[i], x));
      }, [want, before], { timeout: 12_000 }).then(() => true, () => false);
      if (!said || !came) bad.push(`${name}: ${came ? 'is not read out' : `the picture has ${(await page.evaluate(() => __a.slice(56, 60))).map((x) => +x.toFixed(2)).join(', ')}`}`);
    }
    R.ok(!bad.length && !wrong.length, `${id}: in motion, the picture does what ${lit.length === 1 ? 'the button says' : `each of ${lit.length} buttons says`}${few([...bad, ...wrong])}`);
    await close();
  }
  for (const one of PAGES[id].also) await one();
}

/* ── §7 the pictures ───────────────────────────────────────────────────────────────────────────────────────────────────── */

R.group('§7 the pictures');
for (const id of IDS) {
  const { page, files, wrong, close } = await open(id, { facts: OTHER, calm: false }), scene = chunk(`${id}-scene`);
  const moves = await page.waitForSelector('.v7 .live canvas.on', { timeout: 30_000 }).then(() => true, () => false), others = files.filter((f) => /-(scene|page)-/.test(f) && !f.startsWith(`${id}-`));
  R.ok(moves && files.includes(chunk(`${id}-page`)) && files.includes(scene) && !others.length && !wrong.length, `${id}: a chunk for the page, one for the scene, which moves, and no other page's${few([...others, ...wrong])}`);
  for (const [name, { photo, data, sort, has, alt }] of Object.entries(PAGES[id].scenes ?? {})) {
    const file = chunk(`${id}-${name}`), sets = [FACTS, OTHER].map(data), laid = [await lay(page, file, sets[0], sort), await lay(page, file, sets[1], sort)], moved = !same(...sets);
    if (has) {
      const off = laid.flatMap(({ n }, i) => Object.entries({ ...n, ...has(sets[i]) }).filter(([k]) => n[k] !== has(sets[i])[k]).map(([k]) => `${k}: ${n[k]} for ${has(sets[i])[k]}`));
      R.ok(!off.length && laid.every((x) => !x.bad && x.all <= x.cap), `${id}: the picture "${name}" has as many dots as its figures say (${[...new Set(laid.map(({ n }) => Object.entries(n).map(([k, x]) => `${k} ${thousands(x)}`).join(', ')))].join(', then ')}; room for ${thousands(laid[0].cap)})${few(off)}`);
    }
    if (!moved) continue;
    // and with these facts that is what the page draws
    if (photo) await page.locator(`[data-photo="${photo}"]`).scrollIntoViewIfNeeded().catch(() => {});
    const drawn = await page.waitForFunction(([n, k]) => __dots.has(n) && (!k || document.querySelector(`[data-photo="${k}"]`)?.src.startsWith('data:')), [laid[1].all, photo], { timeout: 45_000 }).then(() => true, () => false);
    const miss = alt ? lacking((await read(page)).photos[photo]?.alt ?? '', alt(sets[1], OTHER)) : [];
    R.ok(drawn && !miss.length, `${id}: with other facts the page draws "${name}" anew, all ${thousands(laid[1].all)} dots of it${alt ? ', and its words have the figures' : ''}${few([...(drawn ? [] : [`drawn were ${(await page.evaluate(() => [...__dots])).join(', ')}`]), ...miss])}`);
  }
  await close();
}

/* ── §8 type and width ─────────────────────────────────────────────────────────────────────────────────────────────────── */

R.group('§8 type and width');
for (const id of IDS) {
  const { aside, over: [boxes, ...widths] = [] } = PAGES[id];
  for (const [width, calm] of [[390, true], [390, false], [1440, true], [1440, false], [1760, true]]) {
    const { page, close } = await open(id, { width, calm });
    await down(page);
    await settled(page);
    const it = await page.evaluate(() => {
      const v = document.querySelector('.v7'), small = [], wide = [], hidden = [], aside = [], room = document.documentElement.clientWidth;
      for (const e of v.querySelectorAll('*')) {
        const r = e.getBoundingClientRect(), cs = getComputedStyle(e), what = `${e.className || e.tagName} ${e.textContent.slice(0, 30)}`;
        if (/auto|scroll/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 1) aside.push(`${e.getAttribute('aria-label')}${e.tabIndex === 0 && e.getAttribute('role') === 'region' ? '' : ', but not by key'}`);
        if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || e.closest('noscript, script, style, .reads')) continue;
        if (!r.width || !r.height || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) hidden.push(what);
        else if (e.closest('.sr-only')) continue;
        if (parseFloat(cs.fontSize) < 12) small.push(what);
        if (!e.closest('.swipe') && (r.right > room + 1 || r.left < -1 || (e.scrollWidth > e.clientWidth + 1 && cs.overflowX !== 'visible'))) wide.push(`${what} ${Math.round(r.left)}..${Math.round(r.right)}`);
      }
      return { small, wide, hidden, aside };
    }), at = `${id} at ${width}${calm ? '' : ', in motion'}`;
    R.ok(!it.small.length && !it.wide.length && !it.hidden.length, `${at}: no text under 12 px, none hidden, none wider than the window or cut off${few([...it.small, ...it.wide, ...it.hidden])}`);
    R.ok(same(it.aside, width === 390 && aside ? [aside] : []), `${at}: ${width === 390 && aside ? `"${aside}" moves sideways, by touch and by key, and nothing else does` : 'nothing moves sideways'}${few(same(it.aside, width === 390 && aside ? [aside] : []) ? [] : it.aside)}`);
    await close();
  }
  for (const width of widths) {
    const { page, close } = await open(id, { width });
    // a card in the stage steps back when the moving picture has left what it speaks of
    await page.evaluate((sel) => document.querySelectorAll(`.v7 ${sel}`).forEach((e) => e.classList.contains('pin') && e.setAttribute('data-off', '')), boxes);
    const least = await faintest(page, boxes, /tagc/.test(boxes));
    R.ok(least?.ratio >= 4.5, `${id} at ${width}: words over a picture stand out against it, however long a line is, the faintest of them by ${least?.ratio.toFixed(2)} to 1 ("${least?.says}")`);
    await close();
  }
}

/* ── §9 the way ────────────────────────────────────────────────────────────────────────────────────────────────────────── */

if (!only.length) {
  R.group('§9 the way through all six');
  for (const width of [390, 1440]) {
    let come = () => {};
    const held = new Promise((r) => { come = r; }), bad = [], left = [], way = ['protocols', ...Object.keys(NAMES)];
    const { page, wrong, close } = await open(way[0], { width, pulse: async (repo) => { await held; return PULSE(repo); } });
    // the site hears where a page stands that nobody has scrolled yet
    await page.evaluate(() => document.addEventListener('scroll', (e) => { if (!e.isTrusted) window.__heard = document.querySelector('h1').textContent; }, true));
    const at = () => page.evaluate(() => ({ y: Math.round(document.querySelector('#main').scrollTop || scrollY), title: document.querySelector('h1').textContent, focus: document.activeElement.id }));
    const here = (id, y) => page.waitForFunction(([c, n]) => document.querySelector(`${c} section.b`) && Math.abs((document.querySelector('#main').scrollTop || scrollY) - n) < 3, [`.p-${id}`, y], { timeout: 6000 }).then(() => true, () => false);
    // on by the cards, from far down on each page to the top of the next one
    for (const id of way.slice(1)) {
      const card = page.locator(`.v7 section.b a[href$="?p=${id}"]`).last();
      await card.scrollIntoViewIfNeeded();
      left.push((await at()).y);
      await card.click();
      const came = await here(id, 0), is = await at();
      if (!came || is.focus !== 'main' || left.at(-1) < 200) bad.push(`${id} begins at ${is.y}, with the focus on ${is.focus || 'nothing'}, after ${left.at(-1)}`);
    }
    left.push(0);
    await page.waitForFunction(() => window.__heard === document.querySelector('h1').textContent, null, { timeout: 6000 }).catch(() => bad.push('the last page is not heard of'));
    // back to where each was left. On the first of them the answers of GitHub come only then
    for (let i = way.length - 2; i >= 0; i--) {
      await page.goBack();
      if (!await here(way[i], left[i])) bad.push(`back to ${way[i]}: ${(await at()).y}, left at ${left[i]}`);
      if (i === way.length - 2) {
        const none = await page.locator('.v7 .pulse dd').allTextContents();
        come();
        const came = await page.waitForFunction(() => document.querySelector('.v7 .pulse')?.textContent.includes('4,242'), null, { timeout: 6000 }).then(() => true, () => false);
        if (none[1] !== '—' || !came || !await here(way[i], left[i])) bad.push(`with the pulse, ${way[i]} is at ${(await at()).y}, left at ${left[i]}`);
      }
    }
    for (let i = 1; i < way.length; i++) {
      await page.goForward();
      if (!await here(way[i], left[i])) bad.push(`forward to ${way[i]}: ${(await at()).y}, left at ${left[i]}`);
    }
    // and by a card to one that was here before, which has all it needs at once
    const again = page.locator('.v7 section.b a[href$="?p=fcmp"]').last();
    await again.scrollIntoViewIfNeeded();
    await again.click();
    if (!await here('fcmp', 0)) bad.push(`fcmp begins at ${(await at()).y} the second time`);
    R.ok(!bad.length && !wrong.length, `at ${width}: each of the five begins at its top, and back and forward lead to where it was left (${left.join(', ')}), also when the pulse comes late${few([...bad, ...wrong])}`);
    await close();
  }
  const { page, asked, close } = await open('fcmp', { pulse: PULSE });
  let came = 0;
  for (const id of [...Object.keys(NAMES), ...Object.keys(NAMES)]) {
    await page.goto(BASE + address(id), { waitUntil: 'load' });
    came += await page.waitForFunction(() => document.querySelector('.v7 .pulse')?.textContent.includes('4,242'), null, { timeout: 6000 }).then(() => 1, () => 0);
  }
  const repos = asked.filter((a) => a.includes('src=ghrepo'));
  R.ok(came === 10 && repos.length === 5 && new Set(repos).size === 5, `each of the five repositories is asked for once, and a second visit within a day finds its answer (${came} answers, ${repos.length} asked)`);
  await close();
}

await browser.close();
process.exit(R.finish());
