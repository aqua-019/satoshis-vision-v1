/**
 * moneromempool/reads.ts — every request the MoneroMempool page makes (MM-1; the
 * lookups are MM-3's; the names, the lists of several blocks and what is kept of a
 * read are MM-4's; the recorder's two series and the payouts are MM-5's,
 * XMRIRISH-20261223-37; the ages of ring members, the weights of a mined block's
 * transactions and the recorder's first sightings are MM-5b's, XMRIRISH-20261223-40;
 * what an address names, and the locks out of a block's weights, are MM-6a's,
 * XMRIRISH-20261224-43).
 *
 * What the page reads by itself (`useMmReads`), and nothing else:
 *
 *   /api/xmr/mempool/queue                   the "fast" tier, the pool cadence
 *                                             the live feed already polls at;
 *                                             paused with the tab hidden, slowed
 *                                             (never sped up) by backoff
 *   /api/feeds?src=blockrecord               the "record" tier, every 60 s
 *   /api/feeds?src=blockfees                 the same tick
 *   /api/feeds?src=blockattr                 the same tier, but a timer of its own:
 *                                             while the newest block has no name yet,
 *                                             else every 5 minutes
 *   /api/xmr/block/<H>                       once, when block H arrives alone and this
 *                                             session holds a projection FOR H; or when
 *                                             several arrive together, for the first five
 *   /api/feeds?src=poolrecord&res=1m         since when each transaction waits: once, and
 *                                             again when two lists of the pool came more
 *                                             than 90 s apart; and a minute after a reading,
 *                                             three times at most, while one that is listed
 *                                             has no time
 *
 * What a cell reads by itself while it is near the screen, and at no other time:
 *
 *   /api/feeds?src=poolrecord&res=1m         the fee strata, once a minute. It is the read
 *                                             above, so there are never two in one minute
 *   /api/feeds?src=chainrecord               the hashrate, once an hour
 *   /api/xmr/block/<H>, /api/xmr/tx/<64 hex>  the payouts: block H, unless it is held, then
 *                                             its own transaction. Once for each newest block
 *                                             that pays more than two outputs, and anew when
 *                                             the block list has another block there
 *
 * What the inspector reads by itself for what is open in it:
 *
 *   /api/xmr/decoys/<64 hex>                  how old the ring members are, once the page has
 *                                             the transaction's own record, and so named its id
 *                                             to this site's server already
 *   /api/xmr/block/<H>/weights                what each transaction of a block weighs, right
 *                                             after the block, if it is one of the newest 720
 *   /api/xmr/tx/<64 hex>                      a block's own transaction, if it pays more than
 *                                             two outputs; and an id out of the page's
 *                                             address, which has named it already, if the page
 *                                             holds nothing of it. If no node knows a
 *                                             transaction by it, it is asked for as a block's
 *                                             hash, by /api/xmr/block/<64 hex>
 *
 * What the lane reads by itself for a transaction that is tracked or open and has been mined:
 *
 *   /api/xmr/block/<H>/weights                its block's, once, while nobody has read the
 *                                             transaction's own record: which of its block's
 *                                             have a lock is there. It names the block and not
 *                                             the transaction
 *
 * Every timer belongs to `usePolling`, which stops on `visibilitychange`; the
 * block read is a one-off fetch started by an arrival, not a timer. Parsing
 * and every judgement about what an answer means live in `model.ts`, `who.ts` and
 * `track.ts`, which have no network; this file only holds answers and the time each
 * arrived.
 *
 * What a reader asks for (`useLookups`, which sends the reads of blocks above as well):
 *
 *   /api/xmr/tx/<64 hex>                      find, for an id that is not on the page;
 *                                             the lane, when `track.ts` says it is due;
 *                                             the inspector, for a transaction out of a
 *                                             block's list of which the page holds nothing:
 *                                             neither its last row in the pool nor what the
 *                                             block's transactions weigh. Any other one only
 *                                             when `read it from the node` is pressed, and
 *                                             for a block's own transaction when its proof
 *                                             is opened; the payouts, when `read them again`
 *                                             is pressed
 *   /api/xmr/block/<height or 64 hex>         find, for a block the feed does not hold;
 *                                             the inspector, for the block that is open
 *
 * None of these is sent twice within 15 s, whoever asks. A block that was read is not
 * read again, and neither are its weights, its own transaction, or the ages of a
 * transaction's ring members; `read it again` asks for what is missing. Ids and answers
 * stay in memory: nothing is stored or logged, and `no-store` keeps them out of the
 * browser's own cache.
 */

import * as React from "react";
import { usePolling } from "@/data/usePolling";
import { getJSON } from "@/data/http";
import { ASK_GAP_S, READS_KEPT, keepRead, parseChainTx, parseFoundBlock, parseRings, parseWeights, replaced, type Asked, type ChainTx, type FeedBlock, type First, type FoundBlock, type Rings, type Weights } from "./track";
import { parseChainRecord, parsePoolRecord, readDue, type ChainPast, type Minute } from "./past";
import { payoutBlock } from "./cells";
import { NO_SIGHTINGS, parseFirst, sighted } from "./seen";
import { namesDue, parseNames, type HeldNames } from "./who";
import {
  QUEUE_MAX_AGE_S,
  auditSession,
  parseBlockFees,
  parseBlockRecord,
  parseQueue,
  pickProjection,
  projectionOf,
  type Audit,
  type BlockRecRow,
  type FeeRow,
  type Projection,
  type QueueAnswer,
  type QueueHeld,
  type QueueRow,
  type RecordFeed,
} from "./model";

export interface Held<T> {
  feed: RecordFeed<T> | null;
  /** unix s of the last read that answered at all */
  at: number;
}

/** A row as it last stood in the pool, and whose clock its `seen` is by. */
export type Saw = QueueRow & { by: QueueAnswer["seenSource"] };

export interface MmReads {
  queue: QueueHeld;
  record: Held<BlockRecRow> | null;
  fees: Held<FeeRow> | null;
  /** The first read of those two has ended, well or not: where there is still none, there is none for now. */
  looked: boolean;
  names: HeldNames;
  sessionAudits: ReadonlyMap<number, Audit>;
  /** Each block that arrived this session, by height, with its own list of ids: the
   *  audit's read, handed on whole (MM-2). No second request is made for it. */
  mined: ReadonlyMap<number, readonly string[]>;
  /** Up to this height every block's list has come, has failed, or is not going to be read. */
  settled: number | null;
  /** The last row of each transaction that was seen pending here: a node does not say what a mined one weighs. */
  saw: ReadonlyMap<string, Saw>;
  /** Since when the recorder has listed what is pending, or was until ten minutes ago. Null when it does not say. */
  first: First | null;
  /** The recorder's minutes, for the fee strata. */
  minutes: Past<readonly Minute[]>;
}

export const nowS = () => Date.now() / 1000;

/** Projections held for the session audit: ~150 s of fast-tier answers. */
const MAX_PROJECTIONS = 64;
/** Session audits kept, and lists of blocks that arrived: the ribbon shows eleven mined ones. */
const MAX_BLOCKS = 24;
/** Lists read when several blocks arrive together. The first of them took what was pending here. */
const MAX_LISTS = 5;
/** `saw`: four whole answers. */
const MAX_SAW = 6_000;
/** Two lists of the pool that came further apart than this, s: nobody looked in between, as after sleep. */
const APART_S = 90;
/** The recorder looks once a minute: what had just come when it was read is there after that. */
const RECORDED_S = 60;
/**
 * How often it is read again for one that has no time. The site's edge holds the record for 60 s and may give it for
 * 120 s more, so the next reading can bring the one before, and so can the one after that. The third has the time.
 */
const MORE_READS = 3;
/** The page remembers how often that was. From this many on it forgets those that are listed no more. */
const MAX_SOUGHT = 1_000;

/** `m` with `h` set, holding the newest MAX_BLOCKS heights. */
function withHeight<T>(m: ReadonlyMap<number, T>, h: number, v: T): ReadonlyMap<number, T> {
  const next = new Map(m);
  next.set(h, v);
  const keys = [...next.keys()].sort((x, y) => y - x);
  for (const k of keys.slice(MAX_BLOCKS)) next.delete(k);
  return next;
}

/**
 * `top` is the newest mined block the live feed holds (null before its first
 * block list). It is read through a ref, so a queue answer is tagged with the
 * height that was newest when it ARRIVED — which is what makes it a projection
 * for the block after that one. `near`: the fee strata are near the screen.
 */
export function useMmReads(top: FeedBlock | null, block: Lookups["block"], kept: Kept, near: boolean): MmReads {
  const [queue, setQueue] = React.useState<QueueHeld>({ last: null, outcome: null });
  const [record, setRecord] = React.useState<Held<BlockRecRow> | null>(null);
  const [fees, setFees] = React.useState<Held<FeeRow> | null>(null);
  const [looked, setLooked] = React.useState(false);
  const [names, setNames] = React.useState<HeldNames>(null);
  const [sessionAudits, setSessionAudits] = React.useState<ReadonlyMap<number, Audit>>(() => new Map());
  const [mined, setMined] = React.useState<ReadonlyMap<number, readonly string[]>>(() => new Map());
  const [settled, setSettled] = React.useState<number | null>(null);
  const [saw] = React.useState(() => new Map<string, Saw>());
  const [first, setFirst] = React.useState<First | null>(null);
  // the opening of the page counts as the first time that nobody had looked
  const [calls, setCalls] = React.useState(1);
  /** When the record was read, or never while it is wanted again. And how often it was read again for each that had no time, listed or not. */
  const recorded = React.useRef(Infinity);
  const sought = React.useRef(new Map<string, number>());
  const readAgain = () => {
    recorded.current = Infinity;
    setCalls((n) => n + 1);
  };

  const newest = top?.height ?? null;
  const now = React.useRef({ top, names, queue });
  now.current = { top, names, queue };
  const projections = React.useRef<Projection[]>([]);
  const sightings = React.useRef(NO_SIGHTINGS);

  /** A list of the pool with the times the page knows. */
  const join = (list: QueueAnswer, at: number): QueueAnswer => {
    const { held, answer } = sighted(sightings.current, list, at, kept.current, first);
    sightings.current = held;
    for (const r of answer.rows) {
      saw.delete(r.txid);
      saw.set(r.txid, { ...r, by: answer.seenSource });
    }
    for (const id of saw.keys()) {
      if (saw.size <= MAX_SAW) break;
      saw.delete(id);
    }
    return answer;
  };
  const minutes = usePast(
    "poolrecord&res=1m",
    60,
    (raw) => {
      const said = parseFirst(raw);
      if (said) setFirst(said);
      const past = parsePoolRecord(raw);
      if (past) recorded.current = nowS();
      return past;
    },
    near,
    calls,
  );
  // what the recorder knows counts at once, and not from the next list on
  React.useEffect(() => {
    const { last } = now.current.queue;
    if (!first || !last) return;
    const answer = join(last.answer, last.at);
    setQueue((q) => (q.last === last ? { ...q, last: { ...last, answer } } : q));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `join` is made anew for each render
  }, [first]);

  usePolling("fast", async (signal) => {
    const raw = await getJSON<unknown>("/api/xmr/mempool/queue", { signal });
    if (signal.aborted) return false;
    const at = nowS();
    const parsed = raw === null ? ({ ok: false, why: "failed" } as const) : parseQueue(raw);
    if (!parsed.ok) {
      setQueue((q) => ({ last: q.last, outcome: parsed.why }));
      return false;
    }
    const { last } = now.current.queue;
    if (last && at - last.at > APART_S) readAgain();
    const answer = join(parsed.answer, at);
    // while the strata are near they read it once a minute themselves
    if (!near && at - recorded.current >= RECORDED_S) {
      const reads = sought.current;
      const bare = answer.rows.filter((r) => r.seen === null && (reads.get(r.txid) ?? 0) < MORE_READS);
      if (bare.length) {
        if (reads.size > MAX_SOUGHT) {
          const listed = new Set(answer.rows.map((r) => r.txid));
          for (const id of reads.keys()) if (!listed.has(id)) reads.delete(id);
        }
        for (const { txid } of bare) reads.set(txid, (reads.get(txid) ?? 0) + 1);
        readAgain();
      }
    }
    // its own `tip` is one node's word, so no height is taken from it
    const h = now.current.top?.height ?? null;
    setQueue({ last: { answer, at, newest: h }, outcome: "ok" });
    if (h !== null) {
      const p = projectionOf(answer, h + 1, at);
      if (p) {
        const keep = projections.current.filter((x) => at - x.t <= QUEUE_MAX_AGE_S);
        keep.push(p);
        projections.current = keep.slice(-MAX_PROJECTIONS);
      }
    }
    return true;
  });

  usePolling("record", async (signal) => {
    const [br, bf] = await Promise.all([
      getJSON<unknown>("/api/feeds?src=blockrecord", { signal }),
      getJSON<unknown>("/api/feeds?src=blockfees", { signal }),
    ]);
    if (signal.aborted) return false;
    const at = nowS();
    // A read that did not answer keeps the last answer, which then ages out
    // (model.ts freshFeed, who.ts); an answer that is not `live`, or whose field
    // list is not the expected one, IS an answer: that feed is unavailable now.
    if (br !== null) setRecord({ feed: parseBlockRecord(br), at });
    if (bf !== null) setFees({ feed: parseBlockFees(bf), at });
    setLooked(true);
    return br !== null && bf !== null;
  });

  // on its own, so that the names hold back no figure of the two above when they are slow
  const askedNames = React.useRef(0);
  usePolling("record", async (signal) => {
    const t = nowS();
    if (!namesDue(now.current.names, now.current.top, t, askedNames.current)) return true;
    const ba = await getJSON<unknown>("/api/feeds?src=blockattr", { signal });
    askedNames.current = t;
    const at = nowS();
    // the first read of the names says that they are out when it fails: until then nobody has looked
    setNames((held) => (ba === null ? (held ?? { feed: null, at }) : { feed: parseNames(ba), at }));
    return ba !== null;
  });

  // One block: its list is read for the session audit, so only when this session
  // holds a projection for it. Several at once: each list is read, because only that
  // list says which of them took what has left the pool.
  const seenNewest = React.useRef<number | null>(null);
  const waiting = React.useRef(new Set<number>());
  React.useEffect(() => {
    const prev = seenNewest.current;
    seenNewest.current = newest;
    if (newest === null) return;
    const t0 = nowS();
    const n = prev === null ? 0 : newest - prev;
    const due = n > 1 || (n === 1 && projections.current.some((p) => p.height === newest && t0 - p.t <= QUEUE_MAX_AGE_S)) ? Math.min(n, MAX_LISTS) : 0;
    const heights = Array.from({ length: due }, (_, i) => (prev as number) + 1 + i);
    for (const h of heights) waiting.current.add(h);
    const settle = () => setSettled((s) => Math.max(s ?? 0, waiting.current.size ? Math.min(...waiting.current) - 1 : (seenNewest.current as number)));
    settle();
    for (const h of heights) {
      void block(h).then(({ got }) => {
        waiting.current.delete(h);
        settle();
        // the list of another block says nothing about this one, no more than a read that failed
        const ids = typeof got === "object" && !got.dropped ? got.ids : null;
        if (!ids) return;
        const t = nowS();
        setMined((m) => withHeight(m, h, ids));
        const p = pickProjection(projections.current, h, ids, t);
        const a = p ? auditSession(p, h, ids, t) : null;
        projections.current = projections.current.filter((x) => x.height !== h);
        if (a) setSessionAudits((m) => withHeight(m, h, a));
      });
    }
  }, [newest, block]);

  return { queue, record, fees, looked, names, sessionAudits, mined, settled, saw, first, minutes };
}

/* ── the recorder's two series ─────────────────────────────────────────── */

/**
 * What the recorder has kept, and whether its last read could be used: null before the first one has ended.
 * What was recorded once stays true, so the last answer stays when a later read fails.
 */
export interface Past<T> {
  last: T | null;
  ok: boolean | null;
}
/** A read that failed, or whose answer cannot be used, is made again after a minute, whatever its pace. */
const PAST_AGAIN_S = 60;

/**
 * `near`: its cell is near the screen. The loop below only looks whether a read is due, so that scrolling to and fro
 * starts none before its time. A read that is on its way is let come home, for the same reason.
 * `calls`: how many times it was wanted beside that. One answer serves for all of them that came before it was sent.
 */
function usePast<T>(src: string, every: number, read: (raw: unknown) => T | null, near: boolean, calls = 0): Past<T> {
  const [past, setPast] = React.useState<Past<T>>({ last: null, ok: null });
  const [served, setServed] = React.useState(0);
  const sent = React.useRef({ at: 0, wait: 0, busy: false });
  usePolling(
    "chain",
    async () => {
      const at = nowS();
      if (sent.current.busy || !readDue(sent.current.at, sent.current.wait, at)) return true;
      sent.current = { at, wait: every, busy: true };
      const raw = await getJSON<unknown>(`/api/feeds?src=${src}`, { signal: AbortSignal.timeout(LOOKUP_LIMIT_MS) });
      const last = raw === null ? null : read(raw);
      sent.current = { at, wait: last ? every : PAST_AGAIN_S, busy: false };
      setPast((p) => ({ last: last ?? p.last, ok: last !== null }));
      if (last !== null) setServed(calls);
      return true;
    },
    near || served < calls,
  );
  return past;
}
export const useChainPast = (near: boolean): Past<ChainPast> => usePast("chainrecord", 3_600, parseChainRecord, near);

/* ── one id at a time ──────────────────────────────────────────────────── */

/** `none` for a 404, `failed` for everything that is no answer: the two must never read alike. */
export type Heard<T> = T | "none" | "failed";
/** What was heard, and when it was asked for: up to 15 s ago, when nothing new was sent. */
export interface Lookup<T> {
  at: number;
  got: Heard<T>;
}
/** What was heard about something that never changes, and when it was asked for. Null while the answer is on its way. */
export interface Told<T> {
  at: number;
  got: Heard<T> | null;
}
export interface Lookups {
  /** The last word on each id as a transaction. */
  asked: ReadonlyMap<string, Asked>;
  /** What each block that was read said, by height: the last 24 of them. */
  blocks: ReadonlyMap<number, FoundBlock>;
  /** Where the members of a transaction's rings come from, by its id: the last 24 again. */
  rings: ReadonlyMap<string, Told<Rings>>;
  /** What the transactions of a block weigh, by its hash: the last 24. */
  weights: ReadonlyMap<string, Told<Weights>>;
  /** Nothing is sent for the own transaction of a block in `blocks` when it was read: nothing about it changes. */
  tx(id: string): Promise<Lookup<ChainTx>>;
  /** Nothing is sent for a block that is in `blocks`. */
  block(ref: number | string): Promise<Lookup<FoundBlock>>;
  /** Nothing is sent for the rings of a transaction, or the weights of a block, that are held. An answer that does not `fit` has failed. */
  readRings(id: string, fits: (r: Rings) => boolean): void;
  readWeights(b: FoundBlock): void;
  /** An id is tracked now: a word on it from over 15 s ago does not count, unless it named the block. */
  renew(id: string): void;
}
/** Whether a transaction, by its id, or a block, by its height, is tracked, open, or in find's answer now, so that what was heard about it stays. */
export type Kept = React.MutableRefObject<(what: string | number) => boolean>;

/** Longer than the route itself may run. */
const LOOKUP_LIMIT_MS = 35_000;

async function ask<T>(path: string, read: (raw: unknown) => T | null): Promise<Heard<T>> {
  try {
    const r = await fetch(path, { cache: "no-store", signal: AbortSignal.timeout(LOOKUP_LIMIT_MS) });
    if (r.status === 404) return "none";
    return (r.ok ? read(await r.json()) : null) ?? "failed";
  } catch {
    return "failed";
  }
}

/** `list`: the block list. What was asked about an id that is not `kept` is forgotten at the next lookup. */
export function useLookups(list: readonly FeedBlock[], kept: Kept): Lookups {
  const [asked, setAsked] = React.useState<ReadonlyMap<string, Asked>>(() => new Map());
  const [blocks, setBlocks] = React.useState<ReadonlyMap<number, FoundBlock>>(() => new Map());
  const [rings, setRings] = React.useState<Lookups["rings"]>(() => new Map());
  const [weights, setWeights] = React.useState<Lookups["weights"]>(() => new Map());
  const now = React.useRef({ list, blocks, asked, rings, weights });
  now.current = { list, blocks, asked, rings, weights };
  /** `hash`: of the block that came, where it was one. */
  const sent = React.useRef(new Map<string, { at: number; done: boolean; got: Promise<unknown>; hash?: string }>());

  React.useEffect(() => {
    setBlocks((m) => {
      const same = [...m].filter(([h, r]) => !replaced(r, list.find((b) => b.height === h)));
      return same.length === m.size ? m : new Map(same);
    });
  }, [list]);

  // made once: an answer must not hand every component that can ask a new function
  const ways = React.useMemo(() => {
    /** The one place a lookup is sent from. `of`: what the path leads to, where that can change: the block at a height. */
    const once = <T,>(path: string, read: (raw: unknown) => T | null, of = "") => {
      const t = nowS();
      const key = `${path} ${of}`;
      for (const [k, s] of sent.current) if (s.done && t - s.at >= ASK_GAP_S) sent.current.delete(k);
      // what was sent before the list had a block there is, while it is on its way, of the one that the list has there
      // now. Once it is here its hash says so: it can be here before it is in `blocks`, which is so from the next render on
      const early = sent.current.get(`${path} `);
      const had = sent.current.get(key) ?? (early?.done && early.hash !== of ? undefined : early);
      if (had) return { at: had.at, got: had.got as Promise<Heard<T>>, fresh: false };
      const got = ask(path, read);
      const s = { at: t, done: false, got };
      sent.current.set(key, s);
      void got.then((x: unknown) => Object.assign(s, { done: true, hash: (x as { hash?: string }).hash }));
      return { at: t, got, fresh: true };
    };
    const isOwn = (id: string) => [...now.current.blocks.values()].some((b) => b.coinbase === id);
    const note = (id: string, t: number, a: Partial<Asked>) =>
      setAsked((m) => {
        const next = new Map([...m].filter(([k, v]) => v.busy || t - v.at < ASK_GAP_S || kept.current(k) || isOwn(k)));
        next.set(id, { at: t, newest: null, got: null, busy: false, ...m.get(id), ...a });
        return next;
      });
    /** What never changes: it is asked for until it is held. */
    const learn = <T,>(held: ReadonlyMap<string, Told<T>>, set: (to: (m: ReadonlyMap<string, Told<T>>) => ReadonlyMap<string, Told<T>>) => void, key: string, path: string, read: (raw: unknown) => T | null) => {
      const had = held.get(key);
      if (had?.got && typeof had.got === "object") return;
      const { at, got } = once(path, read, key);
      // it was asked for, and is on its way or has failed
      if (had?.at === at) return;
      const put = (told: Heard<T> | null) =>
        set((m) => new Map([...[...m].filter(([k]) => k !== key).slice(1 - READS_KEPT), [key, { at, got: told }]]));
      put(null);
      void got.then(put);
    };
    return {
      readRings(id: string, fits: (r: Rings) => boolean) {
        learn(now.current.rings, setRings, id, `/api/xmr/decoys/${id}`, (raw) => {
          const r = parseRings(raw, id);
          return r && fits(r) ? r : null;
        });
      },
      readWeights(b: FoundBlock) {
        const { height, hash } = b;
        if (hash) learn(now.current.weights, setWeights, hash, `/api/xmr/block/${height}/weights`, (raw) => parseWeights(raw, b));
      },
      async tx(id: string) {
        const had = now.current.asked.get(id);
        if (had && typeof had.got === "object" && had.got && isOwn(id)) return { at: had.at, got: had.got };
        const s = once(`/api/xmr/tx/${id}`, (raw) => {
          const t = parseChainTx(raw, id);
          return t && { ...t, raw };
        });
        if (s.fresh) note(id, s.at, { at: s.at, newest: now.current.list[0]?.height ?? null, busy: true });
        const got = await s.got;
        if (s.fresh) note(id, s.at, { got, busy: false });
        return { at: s.at, got };
      },
      async block(ref: number | string) {
        const listed = (height: number) => now.current.list.find((b) => b.height === height);
        const had = [...now.current.blocks.values()].find((b) => (b.height === ref || b.hash === ref) && !replaced(b, listed(b.height)));
        if (had) return { at: nowS(), got: had };
        const s = once(`/api/xmr/block/${ref}`, (raw) => parseFoundBlock(raw, ref), typeof ref === "number" ? listed(ref)?.hash : undefined);
        const got = await s.got;
        if (typeof got === "string") return { at: s.at, got };
        // the node can be behind the block list or before it, and give the block that it has there itself
        const dropped = replaced(got, listed(got.height));
        if (!dropped) setBlocks((m) => keepRead(m, got, kept.current));
        return { at: s.at, got: dropped ? { ...got, dropped } : got };
      },
      renew(id: string) {
        setAsked((m) => {
          const a = m.get(id);
          if (!a || a.busy || nowS() - a.at < ASK_GAP_S || (typeof a.got === "object" && a.got?.height != null)) return m;
          const next = new Map(m);
          next.delete(id);
          return next;
        });
      },
    };
  }, [kept]);
  return { ...ways, asked, blocks, rings, weights };
}

/* ── what a block paid out ─────────────────────────────────────────────── */

/** A block that was read, how many payouts it has, and `pays`: each of them, piconero, or null where the node's answer does not say. */
export interface Paid {
  block: FoundBlock;
  payouts: number | null;
  pays: readonly number[] | null;
}
export interface Payouts {
  /** The newest block that pays its miners in itself. Its number is null while it is only known that another one has taken the place of the recorded one. */
  of: { height: number; payouts: number | null } | null;
  /** The one that is shown: that block once it is read, and until then the one before. */
  shown: Paid | null;
  busy: boolean;
  /** When the read of `of` was sent that failed, unix s, or null. */
  failed: number | null;
  again(): void;
}
/**
 * `list`: the block list. `held`: a reader is at one of the payouts, so another block does not take the place of this one.
 *
 * Its two reads are made once for each block, and not for each height: the list says when another one stands there. A
 * read that failed is made again when a reader asks for it, or when the list has another block there by then.
 */
export function usePayouts(record: RecordFeed<BlockRecRow> | null, list: readonly { height: number; hash: string }[], look: Lookups, near: boolean, held: boolean): Payouts {
  const { block, tx } = look;
  const [read, setRead] = React.useState<ReadonlyMap<number, Paid>>(() => new Map());
  const [failed, setFailed] = React.useState<{ height: number; hash: string | undefined; at: number } | null>(null);
  const [busy, setBusy] = React.useState(false);
  const listed = (height: number) => list.find((b) => b.height === height);
  /** What was read at a height, unless the chain has another block there since. */
  const own = (height: number): Paid | null => {
    const p = read.get(height);
    return p && !replaced(p.block, listed(height)) ? p : null;
  };
  // what a block paid stays true when the record goes out
  const kept = React.useRef(record);
  const rows = (kept.current = record ?? kept.current);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `own` goes by the other two
  const newest = React.useMemo(() => payoutBlock(rows, (height) => own(height)?.payouts ?? null), [rows, list, read]);
  const mine = newest && own(newest.height);
  // without its own word on a height that was read, the number that was recorded is that of a block that is gone
  const of = newest && read.has(newest.height) && !mine ? { height: newest.height, payouts: null } : newest;

  const last = React.useRef<Paid | null>(null);
  if (last.current && own(last.current.block.height) !== last.current) last.current = null;
  if (mine && !(held && last.current)) last.current = mine;

  const here = React.useRef(near);
  here.current = near;
  const send = async () => {
    if (!of) return;
    const { height, payouts } = of;
    const hash = listed(height)?.hash;
    setBusy(true);
    const { at, got } = await block(height);
    // another node can give another block at this height: its payouts are not those of the one in the list
    const b = typeof got === "object" && !got.dropped ? got : null;
    // whoever has scrolled on by now gets the second one when the cell comes back
    const heard = b?.coinbase ? (here.current ? await tx(b.coinbase) : null) : ({ at, got: "failed" } as const);
    setBusy(false);
    if (!heard) return;
    const t = typeof heard.got === "object" ? heard.got : null;
    if (b && t) setRead((m) => new Map(m).set(height, { block: b, payouts: t.outputs ?? payouts, pays: t.pays }));
    setFailed(t ? null : { height, hash, at: heard.at });
  };
  const now = React.useRef(send);
  now.current = send;
  // sent before the list was here, it was of the block that the list then has there
  const there = failed && listed(failed.height)?.hash;
  if (failed && failed.hash === undefined && there) setFailed({ ...failed, hash: there });
  const missed = of !== null && failed?.height === of.height && (listed(of.height)?.hash ?? failed.hash) === failed.hash ? failed.at : null;
  const due = near && of !== null && !busy && missed === null && !mine ? of.height : null;
  React.useEffect(() => {
    if (due !== null) void now.current();
  }, [due]);
  return {
    of,
    shown: last.current,
    busy,
    failed: missed,
    again: () => {
      if (!busy) void send();
    },
  };
}
