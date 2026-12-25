/* verify-bounded.mjs — offline unit test for api/_bounded.js (X5 / audit M2).
   Run: node api/_tests/verify-bounded.mjs

   Proves the four required behaviours with zero network egress:
     1. Valid multi-chunk JSON and text streams resolve cleanly.
     2. Timeout mid-body cancels the stream promptly and rejects with AbortError.
     3. Over-cap bodies (both custom cap and > 2 MB MAX_UPSTREAM_BYTES) cancel
        the stream mid-flight and reject with code === 'BODY_TOO_LARGE'.
     4. Invalid JSON rejects with SyntaxError.
     5. An answer that states a size over the cap (`content-length`) is refused with
        nothing read, and what it states never lets a longer one through.

   And who may read how much (XMRIRISH-20261221-26): MAX_TX_LIST_BYTES reads up to
   exactly 8 MB, every reader still defaults to 2 MB, and in the source under api/
   every bounded read names an approved cap, exactly three name the larger one, and no
   body is read past these readers (`.json()`, `.text()` and their kind, `getReader`, a
   pipe, `for await`) except in three known places, none a node's answer. */

import { createRequire } from 'module';
import { readFileSync, readdirSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { MAX_UPSTREAM_BYTES, MAX_TX_LIST_BYTES, boundedBuffer, boundedJson, boundedText } = require('../_bounded.js');

let failed = 0;
function ok(cond, msg) {
  if (cond) {
    console.log(`✅ ${msg}`);
  } else {
    console.log(`❌ ${msg}`);
    failed++;
  }
}

function streamFromChunks(chunks) {
  const enc = new TextEncoder();
  let idx = 0;
  let cancelled = false;
  const body = new ReadableStream({
    pull(controller) {
      if (idx < chunks.length) {
        const c = chunks[idx++];
        controller.enqueue(typeof c === 'string' ? enc.encode(c) : c);
      } else {
        controller.close();
      }
    },
    cancel() {
      cancelled = true;
    },
  });
  return { res: { body }, wasCancelled: () => cancelled };
}

ok(MAX_UPSTREAM_BYTES === 2 * 1024 * 1024, `MAX_UPSTREAM_BYTES === 2 MB (${MAX_UPSTREAM_BYTES})`);
ok(MAX_TX_LIST_BYTES === 8 * 1024 * 1024, `MAX_TX_LIST_BYTES === 8 MB (${MAX_TX_LIST_BYTES})`);

// 1) Valid multi-chunk JSON
{
  const { res } = streamFromChunks(['{"ok":true,', '"height":3828493,', '"nettype":"mainnet"}']);
  const ctrl = new AbortController();
  const parsed = await boundedJson(res, { maxBytes: MAX_UPSTREAM_BYTES, signal: ctrl.signal });
  ok(parsed && parsed.ok === true && parsed.height === 3828493 && parsed.nettype === 'mainnet',
    'valid multi-chunk JSON resolves cleanly');
}

// 2) Timeout mid-body: first chunk lands, second chunk hangs; AbortController fires at 25ms
{
  const enc = new TextEncoder();
  let sentFirst = false;
  let cancelled = false;
  const hangingBody = new ReadableStream({
    pull(controller) {
      if (!sentFirst) {
        sentFirst = true;
        controller.enqueue(enc.encode('{"partial":'));
      }
      // Deliberately never enqueue chunk 2 or close
    },
    cancel() {
      cancelled = true;
    },
  });
  const ctrl = new AbortController();
  const t0 = Date.now();
  const timer = setTimeout(() => ctrl.abort(), 25);
  let caught = null;
  try {
    await boundedJson({ body: hangingBody }, { maxBytes: MAX_UPSTREAM_BYTES, signal: ctrl.signal });
  } catch (err) {
    caught = err;
  } finally {
    clearTimeout(timer);
  }
  const elapsed = Date.now() - t0;
  ok(caught && caught.name === 'AbortError', `timeout mid-body rejects with AbortError (got ${caught?.name})`);
  ok(cancelled === true, 'timeout mid-body cancels the underlying stream');
  ok(elapsed < 1000, `timeout mid-body aborts promptly (${elapsed}ms < 1000ms)`);
}

// 3) Over-cap body: custom cap AND real > 2 MB MAX_UPSTREAM_BYTES cap
{
  const { res, wasCancelled } = streamFromChunks(['{"data":"', 'a'.repeat(50), 'b'.repeat(50), '"}']);
  let caught = null;
  try {
    await boundedJson(res, { maxBytes: 64 });
  } catch (err) {
    caught = err;
  }
  ok(caught && caught.code === 'BODY_TOO_LARGE',
    `over-cap body (custom 64 B) rejects with BODY_TOO_LARGE (got ${caught?.code})`);
  ok(wasCancelled() === true, 'over-cap body cancels the stream immediately');
}

{
  // Stream 2.25 MB in 64 KB chunks; must stop as soon as 2 MB is crossed without reading everything
  const chunk = new Uint8Array(64 * 1024).fill(97); // 'a'
  let pulls = 0;
  let cancelled = false;
  const bigBody = new ReadableStream({
    pull(controller) {
      pulls++;
      if (pulls <= 40) controller.enqueue(chunk);
      else controller.close();
    },
    cancel() {
      cancelled = true;
    },
  });
  let caught = null;
  try {
    await boundedText({ body: bigBody }, { maxBytes: MAX_UPSTREAM_BYTES });
  } catch (err) {
    caught = err;
  }
  ok(caught && caught.code === 'BODY_TOO_LARGE',
    `over-cap body (> 2 MB default) rejects with BODY_TOO_LARGE (got ${caught?.code})`);
  ok(cancelled === true && pulls <= 35,
    `over-cap 2 MB stream cancels mid-flight (cancelled=${cancelled}, pulls=${pulls}/40)`);
}

// 4) Invalid JSON
{
  const { res } = streamFromChunks(['{"broken": 123']);
  let caught = null;
  try {
    await boundedJson(res, { maxBytes: MAX_UPSTREAM_BYTES });
  } catch (err) {
    caught = err;
  }
  ok(caught instanceof SyntaxError, `invalid JSON rejects with SyntaxError (got ${caught?.name})`);
}

// 5) Minimal test-double fallback (`{ json() }` only, no stream/text)
{
  const okDouble = { json: async () => ({ status: 'OK', items: [1, 2, 3] }) };
  const val = await boundedJson(okDouble, { maxBytes: 256 });
  ok(val.status === 'OK' && val.items.length === 3, 'minimal json()-only test double resolves within cap');

  const bigDouble = { json: async () => ({ pad: 'x'.repeat(200) }) };
  let caught = null;
  try {
    await boundedJson(bigDouble, { maxBytes: 64 });
  } catch (err) {
    caught = err;
  }
  ok(caught && caught.code === 'BODY_TOO_LARGE',
    `minimal json()-only test double enforces maxBytes (got ${caught?.code})`);
}

/* A body of exactly `size` bytes of valid JSON, served in 64 KB pieces and generated here.
   `st` records how much of it the reader took and whether it cancelled the stream. */
function jsonBody(size) {
  const PIECE = 64 * 1024;
  const head = '{"status":"OK","pad":"';
  const tail = '"}';
  const bytes = Buffer.alloc(size, 0x61);
  bytes.write(head, 0, 'latin1');
  bytes.write(tail, size - tail.length, 'latin1');
  const st = { size, sent: 0, cancelled: false, padLength: size - head.length - tail.length };
  const body = new ReadableStream({
    pull(controller) {
      if (st.sent >= size) { controller.close(); return; }
      const next = Math.min(size, st.sent + PIECE);
      controller.enqueue(bytes.subarray(st.sent, next));
      st.sent = next;
    },
    cancel() { st.cancelled = true; },
  });
  return { st, res: { body } };
}
const settle = async (promise) => {
  try { return { value: await promise, err: null }; } catch (err) { return { value: null, err }; }
};

// 6) The transaction-list cap: 8 MB to the byte, only where it is named
{
  const exact = jsonBody(MAX_TX_LIST_BYTES);
  const whole = await settle(boundedJson(exact.res, { maxBytes: MAX_TX_LIST_BYTES }));
  ok(whole.value?.status === 'OK' && whole.value.pad.length === exact.st.padLength && !exact.st.cancelled,
    `a body of exactly MAX_TX_LIST_BYTES (${exact.st.size}) is read whole (got ${whole.err?.code ?? whole.err?.name ?? 'a value'})`);

  const over = jsonBody(MAX_TX_LIST_BYTES + 1);
  const refused = await settle(boundedJson(over.res, { maxBytes: MAX_TX_LIST_BYTES }));
  ok(refused.err?.code === 'BODY_TOO_LARGE', `one byte more is refused (got ${refused.err?.code})`);

  const far = jsonBody(3 * MAX_TX_LIST_BYTES);
  const cut = await settle(boundedJson(far.res, { maxBytes: MAX_TX_LIST_BYTES }));
  ok(cut.err?.code === 'BODY_TOO_LARGE' && far.st.cancelled && far.st.sent <= MAX_TX_LIST_BYTES + 3 * 64 * 1024,
    `a longer body is cancelled at the cap, not read to its end (cancelled=${far.st.cancelled}, took ${far.st.sent} of ${far.st.size})`);

  for (const [name, reader] of Object.entries({ boundedBuffer, boundedText, boundedJson })) {
    const three = jsonBody(3 * 1024 * 1024);
    const byDefault = await settle(reader(three.res));
    ok(byDefault.err?.code === 'BODY_TOO_LARGE' && three.st.cancelled && three.st.sent <= MAX_UPSTREAM_BYTES + 3 * 64 * 1024,
      `${name} with no cap named still stops at 2 MB (got ${byDefault.err?.code ?? 'a value'}, took ${three.st.sent} of ${three.st.size})`);
  }
}

// 6b) A stated size over the cap: refused with nothing read. It is never a reason to accept.
{
  const PIECE = 64 * 1024;
  /* `stated`: the answer's own content-length. The stream hands over nothing it is not asked for. */
  const answer = (size, stated, headers = new Headers(stated === null ? {} : { 'content-length': stated })) => {
    const st = { sent: 0, cancelled: false };
    const bytes = Buffer.alloc(size, 0x20);
    bytes.write('{"n":1}', 0, 'latin1');
    const body = new ReadableStream({
      pull(c) {
        if (st.sent >= size) { c.close(); return; }
        const next = Math.min(size, st.sent + PIECE);
        c.enqueue(bytes.subarray(st.sent, next));
        st.sent = next;
      },
      cancel() { st.cancelled = true; },
    }, { highWaterMark: 0 });
    return { st, res: { headers, body } };
  };
  for (const [name, reader] of Object.entries({ boundedBuffer, boundedText, boundedJson })) {
    const long = answer(4 * PIECE, String(MAX_TX_LIST_BYTES + 1));
    const r = await settle(reader(long.res, { maxBytes: MAX_TX_LIST_BYTES }));
    ok(r.err?.code === 'BODY_TOO_LARGE' && long.st.sent === 0 && long.st.cancelled,
      `${name} refuses an answer that states one byte over the cap, reads none of it and cancels it (got ${r.err?.code ?? 'a value'}, took ${long.st.sent}, cancelled=${long.st.cancelled})`);
  }
  const exact = answer(PIECE, String(PIECE));
  ok((await settle(boundedJson(exact.res, { maxBytes: PIECE }))).value?.n === 1, 'an answer that states exactly the cap is read whole');
  const small = answer(3 * PIECE, '10');
  const lied = await settle(boundedJson(small.res, { maxBytes: PIECE }));
  ok(lied.err?.code === 'BODY_TOO_LARGE' && small.st.cancelled && small.st.sent === 2 * PIECE,
    `an answer longer than it states is still cut at the cap (got ${lied.err?.code ?? 'a value'}, took ${small.st.sent})`);
  const odd = [null, '', 'abc', '-9999999999', '1e99', '9999999999, 9999999999', '0x2540be400'];
  const read = [];
  for (const stated of odd) read.push((await settle(boundedJson(answer(100, null, { get: () => stated }).res, { maxBytes: PIECE }))).value?.n);
  read.push((await settle(boundedJson(answer(100, null, { 'content-length': '9999999999' }).res, { maxBytes: PIECE }))).value?.n);
  read.push((await settle(boundedJson(answer(100, null, undefined).res, { maxBytes: PIECE }))).value?.n);
  ok(read.length === 9 && read.every((n) => n === 1), `a header that is missing or no plain number says nothing: the body decides (${read.filter((n) => n === 1).length} of 9 read)`);
  const aborted = new AbortController();
  aborted.abort();
  const late = [];
  for (const reader of [boundedBuffer, boundedText, boundedJson]) late.push((await settle(reader(answer(PIECE, '9999999999').res, { maxBytes: PIECE, signal: aborted.signal }))).err?.name);
  ok(late.length === 3 && late.every((n) => n === 'AbortError'), `an aborted read says so, whatever the header states (got ${late.join(', ')})`);
}

// 7) The source under api/: every bounded read names an approved cap, exactly three name the larger one, and no body is read past them
{
  /* Comments out, strings kept: this file's own subject is named in several comments, and a URL
     holds a `//` that is not one. */
  function stripComments(src) {
    let out = '';
    let quote = null;
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (quote) {
        out += c;
        if (c === '\\') { out += src[++i] ?? ''; } else if (c === quote || (c === '\n' && quote !== '`')) quote = null;
      } else if (c === '/' && src[i + 1] === '*') {
        i = src.indexOf('*/', i + 2);
        if (i < 0) break;
        i += 1;
        out += ' ';
      } else if (c === '/' && src[i + 1] === '/') {
        i = src.indexOf('\n', i);
        if (i < 0) break;
        out += '\n';
      } else {
        if (c === "'" || c === '"' || c === '`') quote = c;
        out += c;
      }
    }
    return out;
  }
  const APPROVED = ['MAX_UPSTREAM_BYTES', 'MAX_TX_LIST_BYTES', 'AVATAR_MAX_BYTES', 'POOL_LIST_MAX_BYTES', 'FACTS_MAX_BYTES', 'OBSERVER_MAX_BYTES'];
  const count = (code, rx) => (code.match(rx) || []).length;
  /* What one source says about caps. `named`: every cap handed over as `maxBytes: X`. `inherited`: a
     read that takes a local `maxBytes`, which must come from `deps.maxBytes ?? MAX_UPSTREAM_BYTES`. */
  const capsOf = (src) => {
    const code = stripComments(src);
    return {
      reads: count(code, /\bbounded(?:Json|Text|Buffer)\(/g),
      named: [...code.matchAll(/\bmaxBytes\s*:\s*([^,}\n]+)/g)].map((m) => m[1].trim()),
      inherited: count(code, /\bbounded(?:Json|Text|Buffer)\([^)]*\{\s*maxBytes\s*[,}]/g),
      defaults: count(code, /\bconst maxBytes = deps\.maxBytes \?\? MAX_UPSTREAM_BYTES;/g),
      mentions: count(code, /\bMAX_TX_LIST_BYTES\b/g),
      raw: count(code, /\.(?:json|text|arrayBuffer|blob|bytes|formData)\(\s*\)|\.getReader\(|\.body\??\.pipe\w+\(|\bof\s+[\w.?]+\.body\b/g),
    };
  };

  const apiDir = fileURLToPath(new URL('../', import.meta.url));
  const files = readdirSync(apiDir, { recursive: true })
    .map((f) => String(f).split(sep).join('/'))
    .filter((f) => f.endsWith('.js') && !/(^|\/)_(tests|fixtures)\//.test(f))
    .sort();
  const caps = new Map(files.map((f) => [f, capsOf(readFileSync(join(apiDir, f), 'utf8'))]));
  const readers = [...caps].filter(([f]) => f !== '_bounded.js');
  const show = (o) => JSON.stringify(o);

  const larger = Object.fromEntries(readers
    .map(([f, c]) => [f, c.named.filter((n) => n === 'MAX_TX_LIST_BYTES').length])
    .filter(([, n]) => n > 0));
  ok(show(larger) === show({ 'cron/record.js': 1, 'xmr.js': 2 }),
    `MAX_TX_LIST_BYTES is the cap of exactly three reads: two in xmr.js, one in cron/record.js (got ${show(larger)})`);

  /* An alias (`const cap = MAX_TX_LIST_BYTES`) would be a fourth use that names nothing above. */
  const mentions = Object.fromEntries([...caps].map(([f, c]) => [f, c.mentions]).filter(([, n]) => n > 0));
  ok(show(mentions) === show({ '_bounded.js': 2, 'cron/record.js': 2, 'xmr.js': 3 }),
    `and nothing else in api/ mentions it: its definition and export, one import in each reader (got ${show(mentions)})`);

  const strange = readers.flatMap(([f, c]) => c.named.filter((n) => !APPROVED.includes(n)).map((n) => `${f}: ${n}`));
  ok(strange.length === 0, `every cap named in api/ is one of ${APPROVED.join(', ')} (strangers: ${show(strange)})`);

  /* reads = those that name a cap themselves + those that inherit one. The recorder names a cap for a
     read that happens inside xmr.js, so it has a name and no read of its own. */
  const reads = readers.reduce((n, [, c]) => n + c.reads, 0);
  const inherited = readers.reduce((n, [, c]) => n + c.inherited, 0);
  const defaults = readers.reduce((n, [, c]) => n + c.defaults, 0);
  const uncapped = readers.filter(([f, c]) => f !== 'cron/record.js' && c.reads !== c.named.length + c.inherited).map(([f]) => f);
  ok(reads >= 15 && uncapped.length === 0, `each of the ${reads} bounded reads in api/ names or inherits a cap (without one: ${show(uncapped)})`);
  ok(inherited === 2 && defaults === 2,
    `the two that inherit theirs (rpc, rpcHttp) fall back to MAX_UPSTREAM_BYTES (inherited ${inherited}, 2 MB fallbacks ${defaults})`);

  /* A body read without these readers has no cap at all. Three are older than this rule: the release
     ledger's own store, and GitHub's pulls and commits. */
  const raw = Object.fromEntries(readers.map(([f, c]) => [f, c.raw]).filter(([, n]) => n > 0));
  ok(show(raw) === show({ '_releases-core.js': 3 }), `no body in api/ is read past the bounded readers, but for the release ledger's three (got ${show(raw)})`);

  // Controls: the scan sees a use and does not see a mention
  const seen = capsOf("const u = 'https://x/'; await boundedJson(r, { maxBytes: MAX_TX_LIST_BYTES, signal });");
  const unseen = capsOf('/* maxBytes: MAX_TX_LIST_BYTES */ f(); // boundedJson(r, { maxBytes: MAX_TX_LIST_BYTES })\ng();');
  const loose = capsOf('await boundedText(r, { signal });');
  ok(seen.named.length === 1 && seen.reads === 1 && seen.mentions === 1, 'control: a use after a URL in the same line is counted');
  ok(unseen.named.length === 0 && unseen.reads === 0 && unseen.mentions === 0, 'control: the same words in comments are not');
  ok(loose.reads === 1 && loose.named.length + loose.inherited === 0, 'control: a read that names no cap is caught as one');
  const past = capsOf('const a = await r.json(); const b = await (await fetch(u)).text(); const c = r.body.getReader(); r.body.pipeTo(w); for await (const d of r.body) f(d); // r.json()');
  const sent = capsOf('res.status(200).json(a); await r.body.cancel(); for (const x of rows) g(x.body);');
  ok(past.raw === 5 && sent.raw === 0, `control: a read past them is caught in each of its forms, an answer sent and a body cancelled are not (saw ${past.raw} of 5, ${sent.raw} of 0)`);
}

if (failed > 0) {
  console.log(`\n❌ verify-bounded: ${failed} check(s) FAILED`);
  process.exit(1);
}
console.log('\n✅ verify-bounded: all assertions passed');
