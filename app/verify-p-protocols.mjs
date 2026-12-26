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
//
// Every answer comes from here, so the gate needs no network. Run against serve-dist, not `vite preview`:
//   npm run build && (node scripts/serve-dist.mjs &) && npm run wait-preview && node verify-p-protocols.mjs [id …]
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import { BASE, coldBootOff, launchChromium, makeReporter } from './verify-lib.mjs';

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
const number = (text) => +(text.match(/\d[\d,]*(?:\.\d+)?/)?.[0] ?? 'NaN').replace(/,/g, '');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (iso) => { const d = new Date(iso); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const minute = (iso) => `${day(iso)}, ${iso.slice(11, 16)} UTC`;
/** All words of a figure. */
const all = (x) => [x.name, x.value, x.note];
const change = (f, id) => f.changes?.find((c) => c.id === id);
const steps = (f) => (f.stages ?? []).flatMap((s) => [s.name, s.state, s.text]);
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
  },
};
const IDS = Object.keys(PAGES).filter((id) => !only.length || only.includes(id));
const address = (id) => (id === 'protocols' ? '/future/protocol' : `/future/protocol?p=${id}`);

/* ── the browser ───────────────────────────────────────────────────────────────────────────────────────────────────────── */

const { browser } = await launchChromium({ gl: true });
const answer = (facts, part) => ({ source: 'upgrade', status: 'live', facts: part ? { schema: facts.schema, checkedAt: facts.checkedAt, [part]: facts[part] ?? null } : facts, file: null });
const PULSE = (repo) => ({ source: 'ghrepo', fetchedAt: new Date().toISOString(), repo, stars: 4242, pushed: new Date(Date.now() - 200 * 86_400_000).toISOString(), issues: 1717, issueAt: null });

/** A page of its own, with an answer for the parts, one for the whole feed, and one for the repositories. No answer is a 503. */
async function open(id, { facts = null, whole = facts, pulse = null, calm = true, width = 1440, touch = false, path = address(id) } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: calm ? 'reduce' : 'no-preference', hasTouch: touch });
  await coldBootOff(ctx);
  const page = await ctx.newPage(), asked = [], wrong = [], files = [];
  page.on('pageerror', (e) => wrong.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) wrong.push(m.text()); });
  page.on('request', (r) => { if (r.url().includes('/assets/')) files.push(r.url().split('/').pop()); });
  await ctx.route('**/api/**', (route) => {
    const u = new URL(route.request().url()), src = u.pathname === '/api/feeds' ? u.searchParams.get('src') : '', part = u.searchParams.get('part');
    asked.push(u.pathname + u.search);
    const body = src === 'ghrepo' && pulse ? pulse(u.searchParams.get('repo')) : src !== 'upgrade' ? null : part ? facts && answer(facts, part) : whole && answer(whole);
    return route.fulfill(body ? { json: body } : { status: 503, json: { error: 'silent' } });
  });
  await page.goto(BASE + path, { waitUntil: 'load' });
  await page.waitForSelector(`.p-${id} section.b`);
  return { page, asked, wrong, files, close: () => ctx.close() };
}
/** Each section once near the window, as for a reader who goes down the page. */
const down = (page) => page.evaluate(async () => { for (const s of document.querySelectorAll('.v7 section.b')) { s.scrollIntoView(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); } });
/** What a reader finds: words, links, pictures. */
const read = (page) => page.evaluate(() => {
  const v = document.querySelector('.v7'), words = (e) => e.textContent.replace(/\s+/g, ' ').trim();
  return {
    text: words(v), h1: [...document.querySelectorAll('h1')].map((h) => [h.id, words(h)]), links: [...v.querySelectorAll('a[href^="http"]')].map((a) => a.getAttribute('href')),
    out: [...v.querySelectorAll('a[href^="http"]')].filter((a) => a.target !== '_blank' || a.rel !== 'noopener noreferrer').length,
    photos: Object.fromEntries([...v.querySelectorAll('[data-photo]')].map((i) => [i.dataset.photo, { src: i.src, alt: i.alt }])),
    empty: [...v.querySelectorAll('.card, .pin, li, td, th, h2, b, .chip')].filter((e) => !words(e) && !e.querySelector('img')).map((e) => e.outerHTML.slice(0, 80)),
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
const TYPED = /\b38[34]\b|\bv1[5-9]\b|\bkB\b|\d\s?ms\b|\bBeta\b|\b20[0-3]\d\b|no date set/i;
R.group('§1 what is typed');
{
  const files = ['protocols', 'fcmp', 'jamtis', 'seraphis', 'carrot', 'cuprate'].flatMap((d) => (existsSync(join(V7, d)) ? walk(join(V7, d)) : [])).filter((f) => /\.tsx?$/.test(f) && !f.endsWith('.d.ts'));
  const typed = files.filter((f) => !f.endsWith('/facts.ts')).flatMap((f) => literals(f).filter((t) => TYPED.test(t)).map((t) => `${f.slice(V7.length + 1)}: ${t.trim()}`));
  R.ok(files.length > 10 && !typed.length, `no size, fork, version or year of the upgrade is typed in the ${files.length} files of the six folders${few(typed)}`);
  const away = files.filter((f) => !f.endsWith('/facts.ts')).flatMap((f) => literals(f).filter((t) => /https?:\/\/(?!github\.com\/$)\S/.test(t)).map((t) => `${f.slice(V7.length + 1)}: ${t}`));
  R.ok(!away.length, `an address outside the site stands in the facts or in a facts.ts${few(away)}`);
}
const FIXED = {};
for (const id of IDS) {
  const file = join(V7, id, 'facts.ts');
  FIXED[id] = existsSync(file) ? (await import(pathToFileURL(file).href)).FACTS : {};
  const facts = Object.entries(FIXED[id]);
  const loose = facts.filter(([, f]) => !/^\d{4}(-\d\d-\d\d)?$/.test(f.day) || !/^(https:\/\/|\/)\S+$/.test(f.href)).map(([k]) => k);
  R.ok(!loose.length, `${id}: each of its ${facts.length} fixed facts has a day and a link${few(loose)}`);
}

/* ── §2 the facts of the build ─────────────────────────────────────────────────────────────────────────────────────────── */

R.group('§2 the facts of the build, with a silent feed');
for (const id of IDS) {
  const p = PAGES[id], { page, asked, wrong, close } = await open(id);
  await down(page);
  const it = await read(page), gone = lacking(it.text, p.shows(FACTS));
  R.ok(it.h1.length === 1 && it.h1[0][0] === 'page-title', `${id}: one title, "${it.h1[0]?.[1]}"`);
  R.ok(!gone.length, `${id}: it says all ${new Set(p.shows(FACTS)).size} things that the facts have for it${few(gone)}`);
  const links = p.links(FACTS).filter((l) => !it.links.includes(l));
  R.ok(!links.length && !it.out, `${id}: their ${new Set(p.links(FACTS)).size} sources are linked, and each link out opens a tab of its own${few(links)}`);
  const mine = new Set([...JSON.stringify(FACTS).matchAll(/"(https:[^"]+)"/g)].map((m) => m[1]).concat(Object.values(FIXED[id]).map((f) => f.href)));
  const strange = it.links.filter((l) => !mine.has(l) && !/^https:\/\/github\.com\/[\w-]+\/[\w.-]+$/.test(l));
  R.ok(!strange.length, `${id}: no link leads anywhere else${few(strange)}`);
  R.ok(!BAD.test(it.text) && !it.empty.length && !wrong.length, `${id}: no hole in the words, no empty card, no error${few([...(it.text.match(BAD) ?? []), ...it.empty, ...wrong])}`);
  if (it.pulse.length) R.ok(it.pulse.slice(1).every((x) => x === '—'), `${id}: a repository that does not answer leaves dashes`);
  // both ways: each fixed fact stands on the page with its day and its link, and each mark on the page is one of them
  const marks = await page.evaluate(() => [...document.querySelectorAll('.v7 [data-fact]')].map((e) => [e.dataset.fact, [...e.querySelectorAll('a')].map((a) => a.getAttribute('href')), [...e.querySelectorAll('time')].map((t) => t.dateTime)]));
  const bad = Object.entries(FIXED[id]).filter(([k, f]) => !marks.some(([m, hrefs, days]) => m === k && hrefs.includes(f.href) && days.includes(f.day))).map(([k]) => k).concat(marks.filter(([m]) => !FIXED[id][m]).map(([m]) => `?${m}`));
  R.ok(!bad.length && marks.length >= Object.keys(FIXED[id]).length, `${id}: its ${Object.keys(FIXED[id]).length} fixed facts stand there with day and link${few(bad)}`);
  R.ok(asked.every((a) => a.startsWith('/api/')), `${id}: it asks the site alone`);
  await close();
}

/* ── §3 other facts ────────────────────────────────────────────────────────────────────────────────────────────────────── */

R.group('§3 other facts, in motion');
for (const id of IDS) {
  const p = PAGES[id], { page, wrong, close } = await open(id, { facts: OTHER, pulse: PULSE, calm: false });
  await page.waitForFunction((s) => document.querySelector('.v7').textContent.includes(s), minute(OTHER.checkedAt));
  await down(page);
  await page.waitForFunction((list) => { const t = document.querySelector('.v7').textContent.replace(/\s+/g, ' '); return list.every((s) => t.includes(s)); }, [...new Set(p.shows(OTHER).map(norm))], { timeout: 8000 }).catch(() => {});
  const it = await read(page), gone = lacking(it.text, p.shows(OTHER));
  R.ok(!gone.length, `${id}: all ${new Set(p.shows(OTHER)).size} things are the others${few(gone)}`);
  // a word of the copy that the other facts hold too is no leftover: "Now " stands before each text, so its rest may be the same
  const now = p.shows(OTHER).map(norm), old = [...new Set(p.shows(FACTS).map(norm))].filter((s) => s.length > 3 && !now.some((n) => n.includes(s)) && it.text.includes(s));
  R.ok(!old.length, `${id}: nothing of the copy is left${few(old)}`);
  const links = p.links(OTHER).filter((l) => !it.links.includes(l)), stay = p.links(FACTS).filter((l) => it.links.includes(l) && !Object.values(FIXED[id]).some((f) => f.href === l));
  R.ok(!links.length && !stay.length, `${id}: and so are their sources${few([...links, ...stay])}`);
  if (it.pulse.length) R.ok(same(it.pulse.slice(1, 4), ['200d ago, quiet', '1,717', '4,242']), `${id}: the pulse of its code is the repository's${few(it.pulse)}`);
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
    await calm.page.waitForFunction((s) => document.querySelector('.v7').textContent.includes(s), minute(OTHER.checkedAt));
    await down(calm.page);
    const seen = Object.keys((await read(calm.page)).photos).filter((k) => p.photos[k]);
    R.ok(!seen.length, `${id}: where nothing is drawn, a picture of other figures steps back${few(seen)}`);
    await calm.close();
  }
}

/* ── §4 lacking facts ──────────────────────────────────────────────────────────────────────────────────────────────────── */

R.group('§4 facts that lack something');
for (const id of IDS) {
  const p = PAGES[id], none = { ...OTHER, protocols: null, fork: null, stages: null, phases: null, decisions: null, changes: null }, less = structuredClone(OTHER);
  less.protocols = less.protocols.filter((x) => x.id !== id);
  for (const x of less.protocols) x.figures = x.parts = x.tiers = x.links = [];
  for (const [what, facts] of [['without its protocol, and the others without figures', less], ['with every key null', none]]) {
    const { page, wrong, close } = await open(id, { facts });
    await page.waitForFunction((s) => !document.querySelector('.v7').textContent.includes(s), of(FACTS, id === 'protocols' ? 'fcmp' : id).state).catch(() => {});
    await down(page);
    await page.waitForTimeout(150);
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
  // the parts are silent: what is new can only come from the whole feed, and only its own keys may
  const { page, asked, close } = await open(id, { whole: OTHER });
  await page.waitForTimeout(400);
  const early = asked.filter(isWhole).length;
  await down(page);
  await page.waitForFunction((s) => document.querySelector('.v7').textContent.includes(s), norm(p.near(OTHER))).catch(() => {});
  const it = await read(page);
  R.ok(!early && asked.filter(isWhole).length === 1, `${id}: the whole feed is asked once, and not before its section comes near (${early} before, ${asked.filter(isWhole).length} in all)`);
  R.ok(it.text.includes(norm(p.near(OTHER))) && !it.text.includes(of(OTHER, 'fcmp').line), `${id}: of the whole feed it takes ${p.keys.join(' and ')}, and nothing else`);
  await close();
  const odd = { ...OTHER, ...Object.fromEntries(p.keys.map((k) => [k, [{ id: 'audits', name: 7, points: 'none' }]])) }, two = await open(id, { whole: odd });
  await down(two.page);
  await two.page.waitForTimeout(300);
  const kept = await read(two.page), gone = lacking(kept.text, p.shows(FACTS));
  R.ok(!gone.length, `${id}: a key with another form changes nothing, the copy stays${few(gone)}`);
  await two.close();
}

/* ── §6 the controls ───────────────────────────────────────────────────────────────────────────────────────────────────── */

R.group('§6 the controls, with reduced motion');
for (const id of IDS.filter((i) => PAGES[i].presses)) {
  const presses = PAGES[id].presses(FACTS);
  for (const how of ['key', 'touch']) {
    const { page, wrong, close } = await open(id, { touch: how === 'touch', width: how === 'touch' ? 390 : 1440 }), bad = [];
    for (const [name, says] of presses) {
      const button = page.locator('.v7 .stage').getByRole('button', { name, exact: true });
      if (how === 'key') { await button.focus(); await page.keyboard.press('Enter'); } else await button.tap();
      const said = await page.waitForFunction((s) => [...document.querySelectorAll('.v7 [role="status"]')].some((e) => e.textContent.replace(/\s+/g, ' ').includes(s)), norm(says), { timeout: 3000 }).then(() => true, () => false);
      const pressed = await button.getAttribute('aria-pressed');
      if (!said || pressed === 'false') bad.push(`${name}${said ? ' is not pressed' : ' is not read out'}`);
    }
    R.ok(!bad.length && !wrong.length, `${id}: ${presses.length} buttons work by ${how}, and what they change is read out${few([...bad, ...wrong])}`);
    await close();
  }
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
  if (p.scene && file.length === 1) {
    // the scene as it was built, laid out twice into a list of points; the text is for the page, whose own import() it uses
    const count = (data) => page.evaluate(`(async () => {
      const s = (await import(${JSON.stringify(`/assets/${file[0]}`)})).default(), kinds = [], G = { n: 0, P: [], Q: [], C: [], K: [], L: [], T: [], pt(x, y, z, c, size, k = 0) { if (![x, y, z].every(Number.isFinite)) kinds.push('bad'); kinds.push(k); return this.n++; }, ln() {}, tri() {} };
      const run = s.build(G, ${JSON.stringify(data)}); if (run) for (const _ of run);
      return { n: kinds.filter((k) => k === ${p.scene.kind}).length, bad: kinds.includes('bad'), all: G.n, cap: s.cap };
    })()`);
    const [a, b] = [await count(p.scene.data(FACTS)), await count(p.scene.data(OTHER))];
    R.ok(a.n === p.scene.count(FACTS) && b.n === p.scene.count(OTHER) && a.n !== b.n && !a.bad && !b.bad && Math.max(a.all, b.all) <= a.cap, `${id}: its picture follows the figures (${a.n} dots, then ${b.n}, of ${b.all}; room for ${a.cap})`);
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

await browser.close();
R.finish();
