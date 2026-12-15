/* verify-bounded.mjs — offline unit test for api/_bounded.js (X5 / audit M2).
   Run: node api/_tests/verify-bounded.mjs

   Proves the four required behaviours with zero network egress:
     1. Valid multi-chunk JSON and text streams resolve cleanly.
     2. Timeout mid-body cancels the stream promptly and rejects with AbortError.
     3. Over-cap bodies (both custom cap and > 2 MB MAX_UPSTREAM_BYTES) cancel
        the stream mid-flight and reject with code === 'BODY_TOO_LARGE'.
     4. Invalid JSON rejects with SyntaxError. */

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { MAX_UPSTREAM_BYTES, boundedJson, boundedText } = require('../_bounded.js');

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

if (failed > 0) {
  console.log(`\n❌ verify-bounded: ${failed} check(s) FAILED`);
  process.exit(1);
}
console.log('\n✅ verify-bounded: all assertions passed');
