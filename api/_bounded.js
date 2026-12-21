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
       accumulate and cancels the stream immediately once `maxBytes` is crossed. */

const MAX_UPSTREAM_BYTES = 2 * 1024 * 1024; // 2 MB cap for JSON-RPC, pool, market, feed, census reads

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
 * Streams via `res.body.getReader()` when available so an over-cap body is cancelled
 * mid-flight instead of buffered in full. Falls back to `res.arrayBuffer()` then `res.text()`.
 */
async function boundedBuffer(res, { maxBytes = MAX_UPSTREAM_BYTES, signal } = {}) {
  if (signal && signal.aborted) throw makeAbortError(signal);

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
 * Streams via `res.body.getReader()` when available so an over-cap body is cancelled
 * mid-flight instead of buffered in full.
 */
async function boundedText(res, { maxBytes = MAX_UPSTREAM_BYTES, signal } = {}) {
  if (signal && signal.aborted) throw makeAbortError(signal);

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
  boundedBuffer,
  boundedText,
  boundedJson,
};
