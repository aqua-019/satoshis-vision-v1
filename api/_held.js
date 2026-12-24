/* api/_held.js — a finished answer is given again while it is good (XMRIRISH-20261223-38).

   For api/feeds.js, api/releases.js, and what api/xmr.js says of the chain. The copy of the server
   that made an answer holds it in its memory, under the values that the address was found to have,
   for as long as the answer's own `s-maxage` says. What is held is the answer and never what the
   store or a node said: the jobs under api/cron/ ask them themselves, and must not use this.

   CommonJS, like the functions that use it. */

const HELD_MAX = 64;

/** Asks once for all who want the same at the same time: `ask` runs for the first of them, and the
 *  others get what it comes to, a failure too. */
function onceAtATime() {
  const running = new Map();
  return (key, ask) => {
    if (!running.has(key)) running.set(key, ask().finally(() => running.delete(key)));
    return running.get(key);
  };
}

/** `res`, with a copy of what is written to it. */
function copied(res) {
  const answer = { status: 200, headers: new Map(), body: undefined, asJson: false, at: 0, life: 0 };
  const copy = {
    get statusCode() { return answer.status; },
    set statusCode(status) { answer.status = status; res.statusCode = status; },
    setHeader(name, value) { answer.headers.set(name, value); res.setHeader(name, value); },
    end(body) { answer.body = body; return res.end(body); },
    /* The platform's own two, for api/xmr.js. `json` adds headers of its own, so it is called again. */
    status(status) { answer.status = status; res.status(status); return copy; },
    json(body) { answer.body = body; answer.asJson = true; return res.json(body); },
  };
  return { answer, res: copy };
}

/** How many whole seconds of its `life` an answer finished at `at` has left. None when the clock
 *  was put back to before it: then nobody can say how old it is. */
function secondsLeft({ at, life }) {
  const age = (Date.now() - at) / 1000;
  return age < 0 ? 0 : Math.floor(life - age);
}

/** The same `Cache-Control`, its `s-maxage` no more than `left`. */
const withLeft = (cacheControl, left) => cacheControl.replace(/\bs-maxage=(\d+)/, (_, own) => `s-maxage=${Math.min(own, left)}`);

function heldAnswers() {
  const held = new Map(); // the oldest first
  const once = onceAtATime();

  function keep(key, answer) {
    answer.at = Date.now();
    answer.life = Number(/\bs-maxage=(\d+)/.exec(answer.headers.get('Cache-Control'))?.[1] ?? 0);
    held.delete(key);
    if (answer.life < 1) return;
    held.set(key, answer);
    if (held.size > HELD_MAX) held.delete(held.keys().next().value);
  }

  /* The same bytes, and what is left of its `s-maxage`. */
  function give(res, { status, headers, body, asJson }, left) {
    for (const [name, value] of headers) res.setHeader(name, name === 'Cache-Control' ? withLeft(value, left) : value);
    if (asJson) return res.status(status).json(body);
    res.statusCode = status;
    return res.end(body);
  }

  /** Answers the question `key` on `res`: with the answer that is held, or with the one that is
   *  being made, or with what `make` writes. That goes out as it is written and is held once it is
   *  finished, but not when `make` gives back false: nobody stands behind it. When `make` throws
   *  there is no answer, and nothing is held. */
  async function answer(key, res, make) {
    const good = held.get(key);
    const left = good ? secondsLeft(good) : 0;
    if (left >= 1) return give(res, good, left);

    let first = false;
    const made = await once(key, async () => {
      first = true;
      const copy = copied(res);
      const stands = await make(copy.res);
      keep(key, copy.answer);
      if (stands === false) held.delete(key);
      return copy.answer;
    });
    return first ? undefined : give(res, made, secondsLeft(made));
  }

  return { answer, clear: () => held.clear() };
}

module.exports = { HELD_MAX, heldAnswers, onceAtATime, secondsLeft, withLeft };
