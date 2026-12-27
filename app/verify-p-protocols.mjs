// verify-p-protocols.mjs — the gate of the six protocol pages, /future/protocol and its five ?p=.
//
// What they say of the upgrade comes from the daily facts: first from the copy in the build, then from /api/feeds. So the gate
// reads the same copy and looks for all of it, answers with other facts and looks for all of those, and for none of the old.
//
//   §1 what is typed     nothing of the upgrade; a fixed fact has its day and its link, and the page shows both
//   §2 the facts         each page tells what the copy says, with a feed that is silent
//   §3 other facts       words, links and pictures are the others, and nothing of the copy is left
//   §4 lacking facts     a protocol that is gone, a key that is null: the page stands, and says nothing wrong
//   §5 when it asks      the whole feed once, near the section that needs it, and nothing but its own keys
//   §6 the controls      by key, by touch, read out, and with reduced motion
//   §7 the scenes        six chunks, no page loads another one's scene, and a scene follows its figures
//   §8 type and width    12 px, one title, nothing wider than a phone
//   §9 the way           one page after the other, back and forward again, and a pulse that comes late moves nothing
//
// Every answer comes from here, so the gate needs no network. Run against serve-dist, not `vite preview`:
//   npm run build && (node scripts/serve-dist.mjs &) && npm run wait-preview && node verify-p-protocols.mjs [id …]
//
// ci-seconds: 140
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import { BASE, launchChromium, makeReporter } from './verify-lib.mjs';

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
const other = (v, key) => {
  if (Array.isArray(v)) return v.map((x) => other(x, key));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, other(x, k)]));
  if (key === 'id' || key === 'schema' || key === 'to' || v === '' || v === null || typeof v === 'boolean') return v;
  if (key === 'tone' || (key === 'state' && ['done', 'lean', 'open'].includes(v))) return { done: 'lean', lean: 'open', open: 'done' }[v];
  if (key === 'href' || key === 'links') return v.replace('https://', 'https://new.');
  if (typeof v === 'number') return +more(String(v));
  return `Now ${v.replace(/\d[\d,]*(?:\.\d+)?/g, more).replace(/\b(fifteen|two|one|Two|One)\b/g, (w) => SMALL[w])}`;
};
const OTHER = { ...other(FACTS, ''), checkedAt: later(26) };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const of = (f, id) => f.protocols?.find((p) => p.id === id);
const fig = (f, id, name) => of(f, id)?.figures.find((x) => x.id === name) ?? { name: '', value: '', note: '', links: [] };
// what a quarter more does not try: one level of access more, and a view tag so short that its picture has to be another one
for (const p of OTHER.protocols) if (p.tiers.length) p.tiers.push({ name: 'Now a guard', can: 'now see incoming payments', cannot: 'now see the balance' });
fig(OTHER, 'jamtis', 'view-tag').value = 'Now 1 byte';
// and the pull request of Carrot, whose lines are counted, is the same one a day later, but merged
fig(OTHER, 'carrot', 'pull-request').value = 'Now #9559, merged';
// Cuprate syncs in half as much time again, so its dial has other minutes, and its state still speaks of FCMP++
fig(OTHER, 'cuprate', 'sync').value = 'Now about 90 minutes';
of(OTHER, 'cuprate').state = 'Now its FCMP++ work goes on';
// on the road one gate more, the next one is the third of them, and Carrot comes with it, where the other two do not any more
OTHER.phases.splice(3, 0, { ...OTHER.phases[2], brings: 'Now fewer rules', state: 'Now an idea', links: ['https://new.example.org/fewer'] });
OTHER.phases.forEach((p, i) => { p.fork = ['v20', 'v21', 'v22', 'v23', 'Later'][i]; p.next = i === 2; });
of(OTHER, 'carrot').when = 'Now leaning for the next fork';
const number = (text) => +(text.match(/\d[\d,]*(?:\.\d+)?/)?.[0] ?? 'NaN').replace(/,/g, '');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (iso) => { const d = new Date(iso); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const minute = (iso) => `${day(iso)}, ${iso.slice(11, 16)} UTC`;
/** All words of a figure. */
const all = (x) => [x.name, x.value, x.note];
const change = (f, id) => f.changes?.find((c) => c.id === id);
const steps = (f) => (f.stages ?? []).flatMap((s) => [s.name, s.state, s.text]);
const decided = (f, ids) => ids.map((id) => f.decisions.find((d) => d.id === id));
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const thousands = (n) => n.toLocaleString('en-US');
/** A level of access in the pages' words. */
const levels = (tiers) => tiers.flatMap((t) => [t.name, `Can ${t.can}.`, t.cannot && `Can’t ${t.cannot}.`]);
const cards = (f, but) => ['fcmp', 'seraphis', 'jamtis', 'carrot', 'cuprate'].filter((id) => id !== but).flatMap((id) => [of(f, id)?.state, of(f, id)?.line]);

/* ── the pages: what each has to say with facts `f`, and what it says whatever they are ────────────────────────────────── */

const PAGES = {
  fcmp: {
    shows: (f) => {
      const g = (name) => fig(f, 'fcmp', name), n = number(g('ring').value), j = fig(f, 'jamtis', 'length'), a = change(f, 'audits');
      return [
        `From a ring of ${n} to the whole chain.`, `in a ring of ${g('ring').value}.`, `it hides among ${g('set').value}.`, of(f, 'fcmp').state, of(f, 'fcmp').when, `${cap(g('ring').note)}.`, `${cap(g('set').note)}.`,
        g('size').note, g('size').value, `The violet part, ${g('proof').value}, is the membership proof. Checking it takes ${g('verify').value}, ${g('verify').note}.`, ...all(g('size-next')),
        `Ring of ${n}, today`, `1 time in ${n}`, `1 time in ${g('set').note.match(/\d.*/)[0]}`, ...all(g('fee')), ...all(g('scan')), `${number(j.note)} characters`, j.value, of(f, 'jamtis').when,
        of(f, 'fcmp').now, ...steps(f), `${a.name}: ${a.state}`, ...a.points.map((p) => p.text), ...cards(f, 'fcmp'), minute(f.checkedAt),
      ];
    },
    links: (f) => [...of(f, 'fcmp').links, ...['size', 'size-next'].flatMap((x) => fig(f, 'fcmp', x).links), ...f.stages.flatMap((s) => s.links), ...change(f, 'audits').points.flatMap((p) => p.links)],
    keys: ['stages', 'changes'], near: (f) => f.stages[0].text,
    always: ['to the whole chain.', 'A spend proves that its output is under this root. Which one it is stays hidden.', 'Every output is a leaf', 'there is no ring', 'Trail of Bits, 15 Jul 2026', 'Six findings, all of them informational.', 'it hides among every output on the chain.', 'A second Monero node, written in Rust.'],
    presses: (f) => [['Today', `Today a spend hides among ${fig(f, 'fcmp', 'ring').value}.`], ['With FCMP++', `With FCMP++ a spend hides among ${fig(f, 'fcmp', 'set').value}.`], ['Play both', 'Both in turn: first today, then FCMP++.']],
    photos: { fweigh: (f) => [fig(f, 'fcmp', 'size'), fig(f, 'fcmp', 'proof'), fig(f, 'fcmp', 'size-next')].map((x) => Math.round(number(x.value) * 1000).toLocaleString('en-US')) },
    // of kind 3 is the ring: a light of 1,501 dots for each output that a spend hides among today, and a line of 1,500 through them
    scene: { data: (f) => ({ ring: number(fig(f, 'fcmp', 'ring').value), dots: 150_000 }), kind: 3, count: (f) => number(fig(f, 'fcmp', 'ring').value) * 1501 + 1500 },
    also: reviewed,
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
    // a card of what the picture has just left is fainter, but its words can still be read
    if (!facts) {
      const faint = await page.evaluate(() => { const e = document.querySelector('.v7 .pin'); e.setAttribute('data-off', ''); return +getComputedStyle(e).opacity; });
      R.ok(faint >= 0.5 && faint < 1, `fcmp: the card of what the picture has left keeps half its strength (${faint})`);
    }
    await close();
  }
}
const ABOUT_JAMTIS = ['jamtis-instead-of-carrot', 'key-images-get-their-own-tag', 'address-tags-use-aes-192', 'self-payment-check', 'accounts-and-uuid-address-indices'];
/** How the example address is divided: where its checksum stands, how many characters are compared, and how many there are. */
const lock = (f) => { const [head, check, rest] = of(f, 'jamtis').parts.map((p) => p.length); return { from: head, to: head + check, shown: number(fig(f, 'jamtis', 'prefix').value), all: head + check + rest }; };
PAGES.jamtis = {
  shows: (f) => {
    const g = (name) => fig(f, 'jamtis', name), p = of(f, 'jamtis'), l = lock(f), [head, check, rest] = p.parts, keys = number(g('keys').value), tag = 256 ** number(g('view-tag').value), dot = tag / Math.min(tag, 65_536), n = p.tiers.length;
    return [
      `${g('length').value}, and you compare the first ${l.shown}.`, p.state, p.when, `The other ${l.all - l.shown}`, `${cap(WORDS[keys])} keys and a tag`, `${head.length} characters`, head.text, `${check.length} characters`, cap(check.text), `${l.shown - l.to} characters`,
      `All ${l.all}, part by part`, ...[head, check].flatMap((x) => [x.name, x.text]),
      // three keys and a tag of these sizes fill the last part. Where they don't, it stands as a whole
      ...(keys === 3 ? ['Spend key', 'Exchange key', 'Address tag', `${(number(g('keys').note) * 11) / 8} characters`, `${(number(g('tag').value) * 11) / 8} characters`, `${g('tag').value}, ${g('tag').note}`] : [rest.name, rest.text, `${rest.length} characters`]),
      `${cap(WORDS[n])} levels, ${WORDS[n]} views`, ...levels(p.tiers), `One in ${thousands(tag)} looks like yours`, `${g('view-tag').value} long.`, `Of ${thousands(tag)} outputs that belong to others`, `One dot is ${dot === 1 ? 'one output' : `${thousands(dot)} outputs`}`, cap(g('view-tag').note),
      p.now, ...decided(f, ABOUT_JAMTIS).flatMap((d) => [d.title, d.text, d.by]), ...cards(f, 'jamtis'), minute(f.checkedAt),
    ];
  },
  links: (f) => [...of(f, 'jamtis').links, ...['tiers', 'view-tag'].flatMap((x) => fig(f, 'jamtis', x).links), ...decided(f, ABOUT_JAMTIS).flatMap((d) => d.links)],
  keys: ['decisions'], near: (f) => decided(f, ABOUT_JAMTIS)[0].text,
  always: ['An address you can check at a glance.', 'Nobody has to read them. The checksum is worked out from them.', 'Model', 'Not a real address.', 'Each output carries a short view tag', 'A wallet checks it first and skips everything that doesn’t match.', 'A second Monero node, written in Rust.'],
  presses: () => [['Change one character', 'characters of the checksum changed with it.']],
  photos: { jtag: (f) => { const tag = 256 ** number(fig(f, 'jamtis', 'view-tag').value), dots = Math.min(tag, 65_536); return [`${thousands(dots)} dots`, tag === dots ? 'one output' : `${thousands(tag / dots)} outputs`]; } },
  // of kind 1 are the edges, the body and the notches of a ring: 520, 1,500 and 220 dots for each character that is compared
  scene: { data: lock, kind: 1, count: (f) => lock(f).shown * 2240 },
  also: letters,
};
/** The example address: any character behind the checksum can be changed, and what is read out is what happened. */
async function letters() {
  const l = lock(FACTS), look = (page) => page.evaluate(() => ({
    all: [...document.querySelectorAll('.v7 .chs [data-c]')].map((e) => e.textContent), big: [...document.querySelectorAll('.v7 .jbig [data-c]')].map((e) => e.textContent), at: +(document.activeElement.dataset.c ?? -1), hot: +(document.querySelector('.v7 .chs .hot')?.dataset.c ?? -1),
    stops: document.querySelectorAll('.v7 .chs [tabindex="0"]').length, buttons: document.querySelectorAll('.v7 .chs button').length, says: document.querySelector('.v7 .stage [role="status"]').textContent, label: document.activeElement.getAttribute('aria-label'),
  }));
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
  // in motion it goes on by itself, the letters run and end where the address stands, and nobody is told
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
      'Two parts live on.', p.state, `Split off in ${g('split').value}`, `It goes on by itself, ${g('lives-on').note}.`,
      fig(f, 'fcmp', 'set').value, `${t.value} levels, ${t.note}`, fig(f, 'jamtis', 'length').value, `The rest${p.state.charAt(0).toLowerCase()}${p.state.slice(1)}`, `FCMP++ →${of(f, 'fcmp').state}`, `Jamtis →${of(f, 'jamtis').state}`,
      p.now, ...p.figures.flatMap(all), ...cards(f, 'seraphis'), minute(f.checkedAt),
    ];
  },
  links: (f) => [...of(f, 'seraphis').links, ...of(f, 'seraphis').figures.flatMap((x) => x.links)],
  keys: [],
  always: ['One plan.', 'FCMP++ and Jamtis both came out of it.', 'A picture of the plan, not of data.', 'New key images and proofs that could be swapped one by one.', 'Addresses made anew', 'every output on the chain', 'koe asks for funding to build a first version. Done by 22 Feb 2022.', 'jeffro256 notes that Seraphis itself is no longer planned.', 'A second Monero node, written in Rust.'],
  // of kind 0 is a day: the plan has them up to its end, and after the split each of the two has its own
  scene: { file: 'days', data: (f) => ({ to: since(f.checkedAt), at: Object.values(FIXED.seraphis).map((x) => since(x.day)) }), kind: 0, count: (f) => since(FIXED.seraphis.rest.day) + 1 + 2 * (since(f.checkedAt) - since(FIXED.seraphis.split.day)) },
  also: days,
};
/** The days of Seraphis: the picture, its title and its words count the same ones, and the words stand clear of each other. */
async function days() {
  const look = (page) => page.evaluate(() => {
    const card = document.querySelector('.v7 .sdays'), r = card.getBoundingClientRect(), box = (e) => e.getBoundingClientRect(), at = [...card.querySelectorAll('li')].map(box), img = card.querySelector('img'), sec = card.closest('section');
    return {
      title: sec.querySelector('h2').textContent, upTo: sec.querySelector('.sh time').dateTime, alt: img?.alt ?? '', drawn: !!img?.src.startsWith('data:'), events: card.querySelectorAll('li[data-fact]').length, h1: document.querySelector('h1').textContent,
      over: at.flatMap((a, i) => at.slice(i + 1).filter((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)).length, out: at.filter((a) => a.left < r.left - 1 || a.right > r.right + 1 || a.top < r.top - 1 || a.bottom > r.bottom + 1).length,
    };
  });
  const bad = (it, upTo) => {
    const n = thousands(since(it.upTo) + 1);
    return [it.title !== `${n} days, day by day` && it.title, !it.alt.includes(`${n} dots`) && `the picture says "${it.alt}"`, (upTo ? it.upTo !== upTo : it.upTo > FACTS.checkedAt) && `up to ${it.upTo}`, it.over && `${it.over} words lie over others`, it.out && `${it.out} stand outside`].filter(Boolean);
  };
  const on = (page, facts) => page.waitForFunction((s) => __words().includes(s), minute(facts.checkedAt));
  for (const width of [390, 1440, 1760]) {
    const { page, close } = await open('seraphis', { width, facts: OTHER }), now = (await on(page, OTHER), await look(page)), was = bad(now);
    R.ok(!was.length && now.events === 5, `seraphis at ${width}: where nothing is drawn, the title and the picture go up to the day of the still, ${now.upTo}, and five events stand clear of each other${few(was)}`);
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
/** What Carrot's door does at a level of access, by the words of the facts: 0 the slot, 1 the keyhole, 2 the glass, 3 it opens. */
const looks = (f) => of(f, 'carrot').tiers.map((t) => (/spending/.test(t.can) ? 3 : /everything/.test(t.can) ? 2 : /incoming/.test(t.can) ? 1 : 0));
const WHICH = ['jamtis-instead-of-carrot'];
PAGES.carrot = {
  shows: (f) => {
    const g = (name) => fig(f, 'carrot', name), p = of(f, 'carrot'), j = of(f, 'jamtis'), n = p.tiers.length, length = fig(f, 'jamtis', 'length'), [lean] = decided(f, WHICH), [core, tests] = LINES();
    return [
      `Carrot opens a wallet in ${WORDS[n]} steps.`, p.state, `${cap(WORDS[n])} levels, ${WORDS[n]} views`, ...p.tiers.map((t) => t.name), ...levels(p.tiers),
      `${thousands(core + tests)} lines, ${g('pull-request').value.split(', ')[1]}`, `${g('review').name}: ${g('review').value}, ${g('review').note}.`,
      `${lean.title}. ${lean.text}`, lean.by, ...['tiers', 'addresses', 'review'].flatMap((x) => all(g(x))), fig(f, 'jamtis', 'tiers').value, `new ones, ${length.value}`, length.note, j.state,
      p.now, ...all(g('pull-request')), ...cards(f, 'carrot'), minute(f.checkedAt),
    ];
  },
  links: (f) => [...of(f, 'carrot').links, ...of(f, 'carrot').figures.flatMap((x) => x.links), ...decided(f, WHICH).flatMap((d) => d.links)],
  keys: ['decisions'], near: (f) => decided(f, WHICH)[0].text,
  always: ['See some of it, not all of it.', 'Each key shows a little more of what is inside.', 'Model', 'One grain is one line.', 'Counted in pull request #9559 ↗ as of 4 Dec 2026', 'A second Monero node, written in Rust.'],
  presses: (f) => [...of(f, 'carrot').tiers.map((t) => [t.name, `${t.name}: can ${t.can}.${t.cannot ? ` Can’t ${t.cannot}.` : ''}`]), ['All in turn', 'All of them in turn.']],
  // of kind 0 is a line of the core, and of kind 1 a line of the tests
  scene: { file: 'code', data: () => { const [core, tests] = LINES(); return { core, tests }; }, kind: 0, count: () => LINES()[0], and: { kind: 1, count: () => LINES()[1] } },
  also: keys,
};
const LINES = () => [FIXED.carrot.code.core, FIXED.carrot.code.tests];
/** The keys of Carrot: the card, the button and the door are at the same one, by itself and when a reader picks one. */
async function keys() {
  const card = (page) => page.evaluate(() => { const pin = document.querySelector('.v7 .pin'), alt = document.querySelector('.v7 [data-photo="ccode"]'); return { pin: pin?.textContent ?? '', line: getComputedStyle(document.querySelector('.v7 .leads')).visibility, says: document.querySelector('.v7 .stage [role="status"]').textContent, alt: alt?.alt ?? '', on: document.querySelector('.v7 .seg [aria-pressed="true"]')?.textContent }; });
  const at = (f, i) => { const { tiers } = of(f, 'carrot'), t = tiers[i]; return `Key ${i + 1} of ${tiers.length}${t.name}Can ${t.can}.${t.cannot ? `Can’t ${t.cannot}.` : ''}`; };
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
  // in motion they take turns, also one that the facts have more, and nothing is read out
  {
    const { page, wrong, close } = await open('carrot', { facts: OTHER, calm: false }), n = of(OTHER, 'carrot').tiers.length, seen = [];
    await page.waitForFunction((s) => __words().includes(s), minute(OTHER.checkedAt));
    await page.waitForSelector('.v7 .live canvas.on', { timeout: 30_000 }).catch(() => {});
    for (let i = 1; i < 3; i++) if (await page.waitForFunction((s) => document.querySelector('.v7 .pin').textContent === s, at(OTHER, i), { timeout: 12_000 }).then(() => true, () => false)) seen.push(i + 1);
    const quiet = !(await card(page)).says;
    await page.locator('.v7 .seg button').nth(n).click();
    await page.waitForFunction((s) => document.querySelector('.v7 .pin').textContent === s, at(OTHER, n - 1), { timeout: 6000 }).catch(() => {});
    const last = await card(page);
    R.ok(seen.length === 2 && quiet && last.pin === at(OTHER, n - 1) && last.on === of(OTHER, 'carrot').tiers[n - 1].name && !wrong.length, `carrot: in motion one key follows the other and nobody is told, and the one that the facts have more can be picked (${last.pin.slice(0, 10)})${few(wrong)}`);
    await close();
  }
  // what the door does, at each second and for each key
  {
    const { page, close } = await open('carrot'), [file] = readdirSync(join(APP, 'dist/assets')).filter((f) => /^carrot-scene-[\w-]+\.js$/.test(f)), bad = [];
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
const beside = (f) => { const { name, state } = f.stages.find((s) => s.id === 'code'), low = (s) => s.charAt(0).toLowerCase() + s.slice(1); return [`${low(name)} ${low(state)}`, of(f, 'cuprate').state.match(/FCMP\+\+ (.+)/)[1]]; };
const minutes = (f) => (f === OTHER ? 90 : 60);
PAGES.cuprate = {
  shows: (f) => {
    const g = (name) => fig(f, 'cuprate', name), p = of(f, 'cuprate');
    return [p.state, p.when, g('release').value, `${cap(g('release').note)}.`, `The whole chain in ${g('sync').value}`, `${g('sync').name}: ${g('sync').value}, ${g('sync').note}.`, `${p.when}${g('release').name}: ${g('release').value}`, ...beside(f), p.now, ...all(g('release')), ...all(g('sync')), ...cards(f, 'cuprate'), minute(f.checkedAt)];
  },
  links: (f) => [...of(f, 'cuprate').links, ...of(f, 'cuprate').figures.flatMap((x) => x.links), ...f.stages.find((s) => s.id === 'code').links],
  keys: ['stages'], near: (f) => beside(f)[0],
  always: ['Two engines, one verdict.', 'Cuprate is a second Monero node, written from the ground up in Rust. Both check the same blocks.', 'Monero has run on it since 2014.', 'If the two ever disagree on a block, one of them has a bug.', 'Model', 'The blocks here are a picture, not live ones.', 'They share the rules and the network. The code was written apart.', 'Written in', 'since 2014', 'Monero’s launch, Apr 2014'],
  photos: { cdial: (f) => [`A dial of ${minutes(f)} minutes`, `filled with ${thousands(Math.round(FIXED.cuprate.height.blocks / 1000))} grains`] },
  // of kind 0 is a grain: one for a thousand blocks
  scene: { file: 'dial', data: (f) => ({ grains: f === OTHER ? 4_795 : 3_836, minutes: minutes(f) }), kind: 0, count: (f) => (f === OTHER ? 4_795 : 3_836) },
  also: dial,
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
    const { page, close } = await open('cuprate'), [file] = readdirSync(join(APP, 'dist/assets')).filter((f) => /^cuprate-dial-[\w-]+\.js$/.test(f));
    const got = await page.evaluate(`(async () => {
      const s = (await import(${JSON.stringify(`/assets/${file}`)})).default();
      return [10, 45, 60, 90, 180].map((minutes) => { const aux = [], G = { n: 0, pt(x, y, z, c, size, k, seed, a) { if (k === 0) aux.push(a); return this.n++; } }; s.build(G, { grains: 3836, minutes }); return [minutes, new Set(aux).size, aux.length, G.n < s.cap]; });
    })()`);
    R.ok(got.every(([m, wedges, n, fits]) => wedges === m && n === 3836 && fits), `cuprate: the dial has one wedge for each minute, and all its grains${few(got.filter(([m, w, n]) => w !== m || n !== 3836))}`);
    await close();
  }
}
const NAMES = { fcmp: 'FCMP++', seraphis: 'Seraphis', jamtis: 'Jamtis', carrot: 'Carrot', cuprate: 'Cuprate' }, ORDER = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
/** What ties FCMP++, Jamtis and Carrot to the next fork by the words of the facts: 0 nothing, 1 the developers lean that way, 2 it is on its way. */
const ties = (f) => ['fcmp', 'jamtis', 'carrot'].map((id) => { const p = of(f, id); return !p || p.tone === 'open' || !/\bfork\b/.test(p.when) ? 0 : /\blean/.test(p.when) ? 1 : 2; });
const nextOf = (f) => f.phases.findIndex((p) => p.next);
const gatesOf = (f) => f.phases.map((p, i) => (i < nextOf(f) ? 0 : p.next ? 1 : /^v\d/.test(p.fork) ? 2 : 3));
const manyAre = (n, are, is) => (n > 1 ? `${WORDS[n]} ${are}` : is);
PAGES.protocols = {
  shows: (f) => {
    const n = nextOf(f), on = ties(f).filter(Boolean).length;
    return [
      `${cap(WORDS[on])} of them ${on > 1 ? 'are on their' : 'is on its'} way to the next fork.`, ...Object.entries(NAMES).map(([id, name]) => `${name}${of(f, id).state}`), `The next fork${f.fork.label}`, ...cards(f),
      `${cap(WORDS[f.phases.length])} gates on one road`, `The first ${manyAre(n, 'are', 'one is')} behind us, the ${ORDER[n]} is next.`, ...f.phases.map((p) => `${p.state}${p.fork}${p.brings}`), ...steps(f), minute(f.checkedAt),
    ];
  },
  links: (f) => [...f.phases, ...f.stages].flatMap((x) => x.links),
  keys: ['phases', 'stages'], near: (f) => f.phases[0].brings, low: 380,
  always: ['Five names. How they fit.', 'One was the plan', 'The next fork', 'Start with FCMP++', 'Back to Updates', 'One at a time', 'on one road', 'Where the next one stands', 'A second Monero node, written in Rust.'],
  photos: { ogates: (f) => [`${cap(WORDS[f.phases.length])} ring gates`, `The first ${manyAre(nextOf(f), 'are green', 'is green')} and passed, the ${ORDER[nextOf(f)]} glows orange`] },
  // of kind 2 are the lines: two from Seraphis, one for each that comes with the fork, and a faint one between the two kinds of address
  scene: { data: (f) => ({ ties: ties(f), lock: lock(f) }), kind: 2, count: (f) => { const [a, b, c] = ties(f); return 3 * 421 + 3 * 361 + (a ? 5 * 381 : 0) + (b ? 3 * 361 : 0) + (c ? 3 * 361 : b ? 2 * 201 : 0); } },
  also: overview,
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
  // the lines and what is said of them
  for (const [calm, facts, keys, old] of [[true, null, ['on its way', 'leaning that way'], false], [true, OTHER, [], true], [false, OTHER, ['leaning that way'], false]]) {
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
  const { M, places, w: W, h: H } = JSON.parse(readFileSync(join(V7, 'protocols/stills/index.ts'), 'utf8').match(/addStills\((.*)\);/)[1].replace(/:s\d+,/g, ':0,')).protocols.wide;
  const where = () => {
    const box = (e) => e.getBoundingClientRect(), s = box(document.querySelector('.v7 .stage')), names = [...document.querySelectorAll('.v7 .names > *')], words = [...document.querySelectorAll('.v7 .stage h1, .v7 .stage .lede, .v7 .dock > *'), ...names];
    const img = document.querySelector('.v7 .live img'), [i, l] = [box(img), box(img.closest('.live'))], { objectFit, objectPosition } = getComputedStyle(img);
    return { w: s.width, h: s.height, covers: Math.abs(i.width - l.width) + Math.abs(i.height - l.height) < 2 && `${objectFit} ${objectPosition}` === 'cover 50% 50%', foot: box(document.querySelector('.v7 .dock')).top - s.top - 8, names: names.map((e) => {
      const r = box(e), clear = words.every((o) => { const q = box(o); return o === e || q.left >= r.right || q.right <= r.left || q.top >= r.bottom || q.bottom <= r.top; });
      return { id: e.dataset.name, x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height, plate: getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)', clear: clear && r.right <= s.right + 1 && r.bottom <= s.bottom + 1 };
    }) };
  };
  const astray = (what, at, z) => (!at.covers ? [`${what}: the still does not cover the stage`] : at.names.length === 6 ? at.names.filter((n) => {
    if (!n.clear || at.w <= 900) return !n.clear;
    const p = places[n.id], [a, b, , q] = [0, 1, 2, 3].map((i) => M[i] * p[0] + M[i + 4] * p[1] + M[i + 8] * p[2] + M[i + 12]), x = at.w / 2 + (a / q / 2) * W * z(at), y = at.h / 2 - (b / q / 2) * H * z(at);
    return Math.hypot(n.x - Math.max(28, Math.min(x, at.w - n.w - 16)), n.y - Math.min(y, at.foot - n.h)) > 40 || (what !== 'first' && y - n.y > 24 && !n.plate);
  }).map((n) => `${what} ${n.id} at ${Math.round(n.x)}, ${Math.round(n.y)}`) : [`${what} ${at.names.length} names`]);
  const covers = (at) => Math.max(at.w / W, at.h / H), high = (at) => at.h / H;
  for (const width of [390, 1440, 1760]) {
    const off = [];
    for (const script of [false, true]) {
      const { page, close } = await open('protocols', { width, script });
      off.push(...astray(script ? 'still' : 'static', await page.evaluate(where), covers));
      await close();
    }
    if (width > 900) {
      const { page, release, close } = await open('protocols', { width, calm: false, late: /protocols-scene-/ });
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
  // the longest words that the facts may have, and the most gates
  {
    const f = structuredClone(OTHER), fill = (n) => 'Waiting for an answer from reviewers and from everybody who has asked'.slice(0, n).trim();
    f.phases = ['v20', 'v21', 'v22', 'v23', 'v24', 'Later'].map((fork, i) => ({ fork, brings: fill(60), state: fill(30), next: i === 2, links: ['https://new.example.org/'] }));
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
    const { page, close } = await open('protocols'), [file] = readdirSync(join(APP, 'dist/assets')).filter((f) => /^protocols-gates-[\w-]+\.js$/.test(f)), HUES = ['green', 'orange', 'violet', 'grey'];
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
  const LABEL = '12 Mar 2031', dated = structuredClone(OTHER);
  dated.fork = { ...dated.fork, set: true, date: '2031-03-12', height: 4_999_999, label: LABEL, text: 'Now it is in a release.' };
  const all = structuredClone(dated);
  all.phases[2].state = all.stages[4].state = LABEL; all.stages[4].text = 'Now it is in a release.'; of(all, 'fcmp').when = `${LABEL} · fork v22`; of(all, 'jamtis').when = 'no date set · leaning for the next fork';
  const part = { ...FACTS, checkedAt: dated.checkedAt, fork: dated.fork };
  for (const id of ['protocols', 'fcmp']) for (const [what, how] of [['in all of them', { facts: all }], ['in the part of the fork alone', { chain: (path, q) => (q.get('part') === 'fork' ? answer(part, 'fork') : null) }]]) {
    const { page, wrong, close } = await open(id, how), want = id === 'protocols' ? [`The next fork${LABEL}`, `${LABEL}${what === 'in all of them' ? 'v22' : 'v17'}`, `Fork${LABEL}Now it is in a release.`] : [`${LABEL} · fork v${what === 'in all of them' ? 22 : 17}`, `Fork${LABEL}Now it is in a release.`];
    await has(page, LABEL); await down(page); await has(page, want.at(-1));
    // v18 and what stands alone as "no date set" have none of their own: that stays true
    const it = await read(page), left = [...it.text.matchAll(/no date set(?: · [^A-Z]{0,30})?/gi)].map((m) => m[0]).filter((s) => / · /.test(s) || /^No/.test(s)), miss = lacking(it.text, want);
    R.ok(!miss.length && !left.length && !wrong.length, `${id}: a date that is set ${what} stands in place of "no date set"${few([...miss, ...left, ...wrong])}`);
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
    await close();
  }
}
const IDS = Object.keys(PAGES).filter((id) => !only.length || only.includes(id));
const address = (id) => (id === 'protocols' ? '/future/protocol' : `/future/protocol?p=${id}`);

/* ── the browser ───────────────────────────────────────────────────────────────────────────────────────────────────────── */

const { browser } = await launchChromium({ gl: true });
const answer = (facts, part) => ({ source: 'upgrade', status: 'live', facts: part ? { schema: facts.schema, checkedAt: facts.checkedAt, [part]: facts[part] ?? null } : facts, file: null });
const PULSE = (repo) => ({ source: 'ghrepo', fetchedAt: new Date().toISOString(), repo, stars: 4242, pushed: new Date(Date.now() - 200 * 86_400_000).toISOString(), issues: 1717, issueAt: null });

/** A page of its own, with an answer for the parts, one for the whole feed, one for the repositories, and one for the chain. No answer is a 503. */
async function open(id, { facts = null, whole = facts, pulse = null, chain = () => null, calm = true, width = 1440, height = 900, touch = false, path = address(id), script = true, late = null /* what comes only after release(): a file, or an answer */ } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: calm ? 'reduce' : 'no-preference', hasTouch: touch, javaScriptEnabled: script });
  let release;
  const held = new Promise((r) => { release = r; });
  if (late) await ctx.route(late, async (route) => { await held; await route.continue(); });
  // the words of a page: what stands in <noscript> is text of the file, and nothing that a reader with a script sees
  if (script) await ctx.addInitScript(() => {
    window.__words = () => { const v = document.querySelector('.v7').cloneNode(true); v.querySelectorAll('noscript').forEach((e) => e.remove()); return v.textContent.replace(/\s+/g, ' ').trim(); };
    const { fetch } = window;
    window.__open = 0;
    window.fetch = (...a) => { window.__open++; return fetch(...a).finally(() => { window.__open--; }); };
  });
  const page = await ctx.newPage(), asked = [], wrong = [], files = [], away = [];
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
const down = (page) => page.evaluate(async () => { for (const s of document.querySelectorAll('.v7 section.b')) { s.scrollIntoView(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); } });
/** Nothing is asked for any more, and the last answer is in the page. What has not happened by now does not happen by itself. */
const settled = async (page) => { await page.waitForFunction(() => !window.__open); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestIdleCallback(() => requestAnimationFrame(() => requestIdleCallback(r)))))); };
/** What a reader finds: words, links, pictures. */
const read = (page) => page.evaluate(() => {
  const v = document.querySelector('.v7'), words = (e) => e.textContent.replace(/\s+/g, ' ').trim(), free = v.cloneNode(true);
  free.querySelectorAll('[data-fact], noscript').forEach((e) => e.remove());
  return {
    text: __words(), free: words(free), h1: [...document.querySelectorAll('h1')].map((h) => [h.id, words(h)]), links: [...v.querySelectorAll('a[href^="http"]')].map((a) => a.getAttribute('href')), told: [...v.querySelectorAll('a[href^="http"]')].filter((a) => !a.closest('.pulse')).map((a) => a.getAttribute('href')),
    out: [...v.querySelectorAll('a[href^="http"]')].filter((a) => a.target !== '_blank' || a.rel !== 'noopener noreferrer').length,
    photos: Object.fromEntries([...v.querySelectorAll('[data-photo]')].map((i) => [i.dataset.photo, { src: i.src, alt: i.alt }])),
    empty: [...v.querySelectorAll('.card, .pin, li, td, th, h2, b, .chip')].filter((e) => !words(e) && !e.querySelector('img') && !e.closest('[aria-hidden="true"]')).map((e) => e.outerHTML.slice(0, 80)),
    pulse: [...v.querySelectorAll('.pulse dd')].map(words),
  };
});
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
const FIXED = {}, OWN = {};
for (const id of IDS) {
  const file = join(V7, id, 'facts.ts');
  ({ FACTS: FIXED[id] = {}, ...OWN[id] } = existsSync(file) ? await import(pathToFileURL(file).href) : {});
  const facts = Object.entries(FIXED[id]);
  const loose = facts.filter(([, f]) => !/^\d{4}(-\d\d){0,2}$/.test(f.day) || !/^(https:\/\/|\/)\S+$/.test(f.href)).map(([k]) => k);
  R.ok(!loose.length, `${id}: each of its ${facts.length} fixed facts has a day and a link${few(loose)}`);
}

/* ── §2 the facts of the build ─────────────────────────────────────────────────────────────────────────────────────────── */

R.group('§2 the facts of the build, with a silent feed');
const titles = [];
for (const id of IDS) {
  const p = PAGES[id], { page, asked, away, wrong, close } = await open(id);
  await down(page);
  const it = await read(page), gone = lacking(it.text, p.shows(FACTS));
  R.ok(it.h1.length === 1 && it.h1[0][0] === 'page-title', `${id}: one title, "${it.h1[0]?.[1]}"`);
  R.ok(!gone.length, `${id}: it says all ${new Set(p.shows(FACTS)).size} things that the facts have for it${few(gone)}`);
  const links = p.links(FACTS).filter((l) => !it.links.includes(l));
  R.ok(!links.length && !it.out, `${id}: their ${new Set(p.links(FACTS)).size} sources are linked, and each link out opens a tab of its own${few(links)}`);
  const mine = new Set([...JSON.stringify(FACTS).matchAll(/"(https:[^"]+)"/g)].map((m) => m[1]).concat(Object.values(FIXED[id]).map((f) => f.href), Object.values(OWN[id])));
  const strange = it.links.filter((l) => !mine.has(l) && !/^https:\/\/github\.com\/[\w-]+\/[\w.-]+$/.test(l));
  R.ok(!strange.length, `${id}: no link leads anywhere else${few(strange)}`);
  R.ok(!BAD.test(it.text) && !it.empty.length && !wrong.length, `${id}: no hole in the words, no empty card, no error${few([...(it.text.match(BAD) ?? []), ...it.empty, ...wrong])}`);
  if (it.pulse.length) R.ok(it.pulse.slice(1).every((x) => x === '—'), `${id}: a repository that does not answer leaves dashes`);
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

R.group('§3 other facts, in motion');
for (const id of IDS) {
  // the parts come when every section is there already: what has begun with the copy has to follow. In §4 and where nothing is drawn they come first
  const p = PAGES[id], { page, wrong, release, close } = await open(id, { facts: OTHER, pulse: PULSE, calm: false, late: /part=/ });
  await down(page);
  release();
  await page.waitForFunction((s) => __words().includes(s), minute(OTHER.checkedAt));
  await page.waitForFunction((list) => { const t = __words(); return list.every((s) => t.includes(s)); }, [...new Set(p.shows(OTHER).map(norm))], { timeout: 8000 }).catch(() => {});
  const it = await read(page), gone = lacking(it.text, p.shows(OTHER));
  R.ok(!gone.length, `${id}: all ${new Set(p.shows(OTHER)).size} things are the others${few(gone)}`);
  // a word of the copy that the other facts hold too is no leftover: "Now " stands before each text, so its rest may be the same.
  // And a year of the copy may stand in the date of a fixed fact
  const now = p.shows(OTHER).map(norm), old = [...new Set(p.shows(FACTS).map(norm))].filter((s) => s.length > 3 && !now.some((n) => n.includes(s)) && it.free.includes(s));
  R.ok(!old.length, `${id}: nothing of the copy is left${few(old)}`);
  const links = p.links(OTHER).filter((l) => !it.links.includes(l)), stay = p.links(FACTS).filter((l) => it.told.includes(l) && !Object.values(FIXED[id]).some((f) => f.href === l));
  R.ok(!links.length && !stay.length, `${id}: and so are their sources${few([...links, ...stay])}`);
  const beats = same(it.pulse.slice(1, 4), ['200d ago, quiet', '1,717', '4,242']);
  if (it.pulse.length) R.ok(beats, `${id}: the pulse of its code is the repository's${few(beats ? [] : it.pulse)}`);
  for (const [photo, figures] of Object.entries(p.photos ?? {})) {
    await page.locator(`[data-photo="${photo}"]`).scrollIntoViewIfNeeded().catch(() => {});
    const drawn = await page.waitForFunction((k) => document.querySelector(`[data-photo="${k}"]`)?.src.startsWith('data:'), photo, { timeout: 45_000 }).then(() => true, () => false);
    const alt = (await read(page)).photos[photo]?.alt ?? '', miss = lacking(alt, figures(OTHER));
    R.ok(drawn && !miss.length, `${id}: the picture ${photo} is drawn anew, and its words have the figures${few(miss)}`);
  }
  R.ok(!BAD.test(it.text) && !wrong.length, `${id}: no hole, no error${few([...(it.text.match(BAD) ?? []), ...wrong])}`);
  await close();
  if (p.photos) {
    const calm = await open(id, { facts: OTHER });
    await calm.page.waitForFunction((s) => __words().includes(s), minute(OTHER.checkedAt));
    await down(calm.page);
    const seen = Object.keys((await read(calm.page)).photos).filter((k) => p.photos[k]);
    R.ok(!seen.length, `${id}: where nothing is drawn, a picture of other figures steps back${few(seen)}`);
    await calm.close();
  }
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
    const left = facts === none ? [...new Set(p.shows(FACTS).map(norm))].filter((s) => s.length > 24 && !p.always.some((a) => s.includes(a) || a.includes(s)) && it.text.includes(s)) : [];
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

R.group('§6 the controls, with reduced motion');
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
  await PAGES[id].also?.();
}

/* ── §7 the scenes ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

R.group('§7 the scenes');
const built = readdirSync(join(APP, 'dist/assets')).filter((f) => f.endsWith('.js'));
for (const id of IDS) {
  const p = PAGES[id], file = built.filter((f) => new RegExp(`^${id}-scene-[\\w-]+\\.js$`).test(f)), chunk = built.filter((f) => new RegExp(`^${id}-page-[\\w-]+\\.js$`).test(f));
  const { page, files, wrong, close } = await open(id, { calm: false });
  const moves = await page.waitForSelector('.v7 .live canvas.on', { timeout: 30_000 }).then(() => true, () => false);
  const others = files.filter((f) => /-(scene|page)-/.test(f) && !f.startsWith(`${id}-`));
  R.ok(chunk.length === 1 && file.length === 1 && moves && files.includes(file[0]) && !others.length && !wrong.length, `${id}: a chunk for the page, one for the scene, which moves, and no other page's${few([...others, ...wrong])}`);
  const [own] = p.scene ? built.filter((f) => new RegExp(`^${id}-${p.scene.file ?? 'scene'}-[\\w-]+\\.js$`).test(f)) : [];
  if (own) {
    // the scene as it was built, laid out twice into a list of points; the text is for the page, whose own import() it uses
    const count = (data, kind = p.scene.kind) => page.evaluate(`(async () => {
      const s = (await import(${JSON.stringify(`/assets/${own}`)})).default(), kinds = [], G = { n: 0, P: [], Q: [], C: [], K: [], L: [], T: [], pt(x, y, z, c, size, k = 0) { if (![x, y, z].every(Number.isFinite)) kinds.push('bad'); kinds.push(k); return this.n++; }, ln() {}, tri() {} };
      const run = s.build(G, ${JSON.stringify(data)}); if (run) for (const _ of run);
      return { n: kinds.filter((k) => k === ${kind}).length, bad: kinds.includes('bad'), all: G.n, cap: s.cap };
    })()`);
    const [a, b] = [await count(p.scene.data(FACTS)), await count(p.scene.data(OTHER))];
    const fixed = p.scene.count(FACTS) === p.scene.count(OTHER), two = p.scene.and && await count(p.scene.data(FACTS), p.scene.and.kind);
    if (two) R.ok(two.n === p.scene.and.count(FACTS), `${id}: and so do its other dots (${two.n})`);
    R.ok(a.n === p.scene.count(FACTS) && b.n === p.scene.count(OTHER) && (fixed || a.n !== b.n) && !a.bad && !b.bad && Math.max(a.all, b.all) <= a.cap, `${id}: its picture follows the figures (${a.n} dots, then ${b.n}, of ${b.all}; room for ${a.cap})`);
  }
  await close();
}

/* ── §8 type and width ─────────────────────────────────────────────────────────────────────────────────────────────────── */

R.group('§8 type and width');
for (const id of IDS) for (const width of [390, 1440, 1760]) {
  const { page, close } = await open(id, { width });
  await down(page);
  const it = await page.evaluate(() => {
    const v = document.querySelector('.v7'), small = [], wide = [], room = document.documentElement.clientWidth;
    for (const e of v.querySelectorAll('*')) {
      const r = e.getBoundingClientRect(), own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!r.width || e.closest('.sr-only')) continue;
      if (own && parseFloat(getComputedStyle(e).fontSize) < 12) small.push(`${e.className || e.tagName} ${e.textContent.slice(0, 30)}`);
      if (own && !e.closest('.swipe') && (r.right > room + 1 || r.left < -1 || (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible'))) wide.push(`${e.className || e.tagName} ${e.textContent.slice(0, 30)} ${Math.round(r.left)}..${Math.round(r.right)}`);
    }
    return { small, wide };
  });
  R.ok(!it.small.length && !it.wide.length, `${id} at ${width}: no text under 12 px, none wider than the window or cut off${few([...it.small, ...it.wide])}`);
  await close();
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
