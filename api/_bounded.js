/* api/_bounded.js — shared size- and timeout-bounded upstream body reader (X5 / audit M2).
   CommonJS with literal object exports so both CommonJS handlers (xmr.js, feeds.js,
   nodes.js) and ESM handlers (coingecko.js, markets.js) load the single copy cleanly
   under Node 22 and Node 24. Underscore-prefixed so Vercel excludes it from routing.

   Why this exists:
     • `clearTimeout(timer)` right after `fetch()` resolves leaves the body download
       and JSON parse completely unbounded — a slow-loris upstream can hold a function
       until maxDuration kills it.
     • `res.json()` / `res.text()` buffers arbitrarily large responses in memory before
       returning. Reading chunks through `res.body.getReader()` caps bytes BEFORE they
       accumulate and cancels the stream immediately once `maxBytes` is crossed.
     • An answer that SAYS it is over the cap (`content-length`) is dropped before any
       of it is read: pulling 8 MB from a volunteer's node only to throw them away
       cost a slow read all its time. The header is a reason to refuse and never one
       to accept: the bytes are counted whatever it says. */

const MAX_UPSTREAM_BYTES = 2 * 1024 * 1024; // 2 MB cap for JSON-RPC, pool stats and hashes, market, feed, census reads

/* 8 MB cap for a node's TRANSACTION LISTS and nothing else: the whole pool
   (`/get_transaction_pool`) and one batch of full transactions (`/get_transactions`,
   100 ids, `decode_as_json`). Such an answer weighs several times the transactions in
   it, so 2 MB refused honest answers (measured 2026-12-21 on public nodes):
     • `/get_transaction_pool`, 5.4 answer bytes per transaction byte: 2 MB is reached
       at a pool of roughly 320 to 390 KB, 8 MB at roughly 1.3 to 1.5 MB.
     • `/get_transactions`, 9.6 to 9.9: 2 MB is reached at about 212 KB of transactions,
       8 MB at about 850 KB. A block's weight limit is 600,000 today, so one batch from
       one block stays under 6 MB.
   A pool above that has no readable whole list, and a batch of transactions that
   average over 8.6 KB is too long at 100 ids: api/xmr.js then reads ids and batches,
   and sizes the batches to fit. It is still a cap: a longer body is refused at its
   header, or cancelled mid-flight when the node does not state its size. Every
   reader's default stays MAX_UPSTREAM_BYTES, so a read gets this one only by naming
   it; api/_tests/verify-bounded.mjs pins the three call sites that do. */
const MAX_TX_LIST_BYTES = 8 * 1024 * 1024;

function makeAbortError(signal) {
  const reason = signal && signal.reason;
  if (reason && typeof reason === 'object' && reason.name === 'AbortError') return reason;
  const err = new Error('The operation was aborted');
  err.name = 'AbortError';
  return err;
}

function makeTooLargeError(maxBytes, seenBytes) {
  const err = new Error(`Upstream body exceeded ${maxBytes} bytes (saw ${seenBytes})`);
  err.name = 'BodyTooLargeError';
  err.code = 'BODY_TOO_LARGE';
  return err;
}

/** Refuse an answer whose own `content-length` is over `maxBytes`, dropping its stream unread.
 *  A missing or malformed header says nothing. Under a content-encoding the stated size is the
 *  compressed one, so an answer refused here is over the cap unpacked as well. */
function refuseStatedTooLong(res, maxBytes) {
  const stated = res && res.headers && typeof res.headers.get === 'function' ? res.headers.get('content-length') : null;
  if (typeof stated !== 'string' || !/^\d+$/.test(stated) || !(Number(stated) > maxBytes)) return;
  try { Promise.resolve(res.body.cancel()).catch(() => {}); } catch (_) {}
  throw makeTooLargeError(maxBytes, Number(stated));
}

function raceWithSignal(promise, signal, onAbort) {
  if (!signal) return promise;
  if (signal.aborted) {
    if (onAbort) {
      try { onAbort(); } catch (_) {}
    }
    return Promise.reject(makeAbortError(signal));
  }
  let listener = null;
  const abortPromise = new Promise((_, reject) => {
    listener = () => {
      if (onAbort) {
        try { onAbort(); } catch (_) {}
      }
      reject(makeAbortError(signal));
    };
    signal.addEventListener('abort', listener, { once: true });
  });
  return Promise.race([promise, abortPromise]).finally(() => {
    if (listener) signal.removeEventListener('abort', listener);
  });
}

async function readStreamBounded(body, { maxBytes = MAX_UPSTREAM_BYTES, signal } = {}) {
  const reader = body.getReader();
  const chunks = [];
  let total = 0;
  let onAbort = null;
  let abortPromise = null;

  if (signal) {
    abortPromise = new Promise((_, reject) => {
      onAbort = () => {
        reject(makeAbortError(signal));
        try { Promise.resolve(reader.cancel()).catch(() => {}); } catch (_) {}
      };
      if (signal.aborted) onAbort();
      else signal.addEventListener('abort', onAbort, { once: true });
    });
  }

  try {
    while (true) {
      const step = abortPromise
        ? await Promise.race([reader.read(), abortPromise])
        : await reader.read();
      if (signal && signal.aborted) throw makeAbortError(signal);
      if (step.done) break;
      const val = step.value;
      const buf = Buffer.isBuffer(val)
        ? val
        : (typeof val === 'string'
          ? Buffer.from(val, 'utf8')
          : (val == null ? Buffer.alloc(0) : Buffer.from(val)));
      total += buf.byteLength;
      if (total > maxBytes) {
        try { await reader.cancel(); } catch (_) {}
        throw makeTooLargeError(maxBytes, total);
      }
      chunks.push(buf);
    }
    if (signal && signal.aborted) throw makeAbortError(signal);
  } finally {
    if (signal && onAbort) signal.removeEventListener('abort', onAbort);
    try { reader.releaseLock(); } catch (_) {}
  }

  return Buffer.concat(chunks, total);
}

/**
 * Read a Response body as a Buffer while enforcing both `maxBytes` and `signal`.
 * An answer that states a longer body is refused unread.
 * Streams via `res.body.getReader()` when available so an over-cap body is cancelled
 * mid-flight instead of buffered in full. Falls back to `res.arrayBuffer()` then `res.text()`.
 */
async function boundedBuffer(res, { maxBytes = MAX_UPSTREAM_BYTES, signal } = {}) {
  if (signal && signal.aborted) throw makeAbortError(signal);
  refuseStatedTooLong(res, maxBytes);

  if (res && res.body && typeof res.body.getReader === 'function') {
    return readStreamBounded(res.body, { maxBytes, signal });
  }

  if (res && typeof res.arrayBuffer === 'function') {
    const ab = await raceWithSignal(Promise.resolve().then(() => res.arrayBuffer()), signal);
    const buf = Buffer.isBuffer(ab)
      ? ab
      : (ArrayBuffer.isView(ab)
        ? Buffer.from(ab.buffer, ab.byteOffset, ab.byteLength)
        : Buffer.from(ab));
    if (buf.byteLength > maxBytes) throw makeTooLargeError(maxBytes, buf.byteLength);
    return buf;
  }

  if (res && typeof res.text === 'function') {
    const text = await raceWithSignal(Promise.resolve().then(() => res.text()), signal);
    const buf = Buffer.from(String(text), 'utf8');
    if (buf.byteLength > maxBytes) throw makeTooLargeError(maxBytes, buf.byteLength);
    return buf;
  }

  throw new TypeError('Response has neither stream body, arrayBuffer(), nor text()');
}

/**
 * Read a Response body as UTF-8 text while enforcing both `maxBytes` and `signal`.
 * An answer that states a longer body is refused unread.
 * Streams via `res.body.getReader()` when available so an over-cap body is cancelled
 * mid-flight instead of buffered in full.
 */
async function boundedText(res, { maxBytes = MAX_UPSTREAM_BYTES, signal } = {}) {
  if (signal && signal.aborted) throw makeAbortError(signal);
  refuseStatedTooLong(res, maxBytes);

  if (res && res.body && typeof res.body.getReader === 'function') {
    const buf = await readStreamBounded(res.body, { maxBytes, signal });
    return buf.toString('utf8');
  }

  if (res && typeof res.text === 'function') {
    const text = await raceWithSignal(Promise.resolve().then(() => res.text()), signal);
    const str = String(text);
    const bytes = Buffer.byteLength(str, 'utf8');
    if (bytes > maxBytes) throw makeTooLargeError(maxBytes, bytes);
    return str;
  }

  throw new TypeError('Response has neither stream body nor text()');
}

/**
 * Read a Response body as text up to `maxBytes` under `signal`, then parse JSON.
 * Falls back cleanly for minimal offline test doubles that expose only `res.json()`.
 */
async function boundedJson(res, { maxBytes = MAX_UPSTREAM_BYTES, signal } = {}) {
  if (signal && signal.aborted) throw makeAbortError(signal);

  const hasStream = Boolean(res && res.body && typeof res.body.getReader === 'function');
  if (!hasStream && res && typeof res.text !== 'function' && typeof res.json === 'function') {
    const val = await raceWithSignal(Promise.resolve().then(() => res.json()), signal);
    const raw = JSON.stringify(val);
    const bytes = raw ? Buffer.byteLength(raw, 'utf8') : 0;
    if (bytes > maxBytes) throw makeTooLargeError(maxBytes, bytes);
    return val;
  }

  const text = await boundedText(res, { maxBytes, signal });
  return JSON.parse(text);
}

module.exports = {
  MAX_UPSTREAM_BYTES,
  MAX_TX_LIST_BYTES,
  boundedBuffer,
  boundedText,
  boundedJson,
};
