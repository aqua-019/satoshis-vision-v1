/**
 * moneromempool/reads.ts — every request the MoneroMempool page makes (MM-1; the
 * lookups are MM-3's; the names, the lists of several blocks and what is kept of a
 * read are MM-4's, XMRIRISH-20261222-36).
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
 *
 * Every timer belongs to `usePolling`, which stops on `visibilitychange`; the
 * block read is a one-off fetch started by an arrival, not a timer. Parsing
 * and every judgement about what an answer means live in `model.ts`, `who.ts` and
 * `track.ts`, which have no network; this file only holds answers and the time each
 * arrived.
 *
 * What a reader asks for (`useLookups`, which sends the block reads above as well):
 *
 *   /api/xmr/tx/<64 hex>                      find, for an id that is not on the page;
 *                                             the lane, when `track.ts` says it is due;
 *                                             the inspector, for a transaction out of a
 *                                             block's list that was not seen pending here,
 *                                             when `read it from the node` is pressed, and
 *                                             for a block's own transaction when its proof
 *                                             is opened
 *   /api/xmr/block/<height or 64 hex>         find, for a block the feed does not hold;
 *                                             the inspector, for the block that is open
 *
 * None of these is sent twice within 15 s, whoever asks. A block that was read is not
 * read again, and neither is its own transaction. Ids and answers stay in memory:
 * nothing is stored or logged, and `no-store` keeps them out of the browser's own cache.
 */

import * as React from "react";
import { usePolling } from "@/data/usePolling";
import { getJSON } from "@/data/http";
import { ASK_GAP_S, keepRead, parseChainTx, parseFoundBlock, replaced, type Asked, type ChainTx, type FeedBlock, type FoundBlock } from "./track";
import { NO_SIGHTINGS, sighted } from "./seen";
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
  names: HeldNames;
  sessionAudits: ReadonlyMap<number, Audit>;
  /** Each block that arrived this session, by height, with its own list of ids: the
   *  audit's read, handed on whole (MM-2). No second request is made for it. */
  mined: ReadonlyMap<number, readonly string[]>;
  /** Up to this height every block's list has come, has failed, or is not going to be read. */
  settled: number | null;
  /** The last row of each transaction that was seen pending here: a node does not say what a mined one weighs. */
  saw: ReadonlyMap<string, Saw>;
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
 * for the block after that one.
 */
export function useMmReads(top: FeedBlock | null, block: Lookups["block"], kept: Kept): MmReads {
  const [queue, setQueue] = React.useState<QueueHeld>({ last: null, outcome: null });
  const [record, setRecord] = React.useState<Held<BlockRecRow> | null>(null);
  const [fees, setFees] = React.useState<Held<FeeRow> | null>(null);
  const [names, setNames] = React.useState<HeldNames>(null);
  const [sessionAudits, setSessionAudits] = React.useState<ReadonlyMap<number, Audit>>(() => new Map());
  const [mined, setMined] = React.useState<ReadonlyMap<number, readonly string[]>>(() => new Map());
  const [settled, setSettled] = React.useState<number | null>(null);
  const [saw] = React.useState(() => new Map<string, Saw>());

  const newest = top?.height ?? null;
  const now = React.useRef({ top, names });
  now.current = { top, names };
  const projections = React.useRef<Projection[]>([]);
  const sightings = React.useRef(NO_SIGHTINGS);

  usePolling("fast", async (signal) => {
    const raw = await getJSON<unknown>("/api/xmr/mempool/queue", { signal });
    if (signal.aborted) return false;
    const at = nowS();
    const parsed = raw === null ? ({ ok: false, why: "failed" } as const) : parseQueue(raw);
    if (!parsed.ok) {
      setQueue((q) => ({ last: q.last, outcome: parsed.why }));
      return false;
    }
    const { held, answer } = sighted(sightings.current, parsed.answer, at, kept.current);
    sightings.current = held;
    for (const r of answer.rows) {
      saw.delete(r.txid);
      saw.set(r.txid, { ...r, by: answer.seenSource });
    }
    for (const id of saw.keys()) {
      if (saw.size <= MAX_SAW) break;
      saw.delete(id);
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

  return { queue, record, fees, names, sessionAudits, mined, settled, saw };
}

/* ── one id at a time ──────────────────────────────────────────────────── */

/** `none` for a 404, `failed` for everything that is no answer: the two must never read alike. */
export type Heard<T> = T | "none" | "failed";
/** What was heard, and when it was asked for: up to 15 s ago, when nothing new was sent. */
export interface Lookup<T> {
  at: number;
  got: Heard<T>;
}
export interface Lookups {
  /** The last word on each id as a transaction. */
  asked: ReadonlyMap<string, Asked>;
  /** What each block that was read said, by height: the last 24 of them. */
  blocks: ReadonlyMap<number, FoundBlock>;
  /** Nothing is sent for the own transaction of a block in `blocks` when it was read: nothing about it changes. */
  tx(id: string): Promise<Lookup<ChainTx>>;
  /** Nothing is sent for a block that is in `blocks`. */
  block(ref: number | string): Promise<Lookup<FoundBlock>>;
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
  const now = React.useRef({ list, blocks, asked });
  now.current = { list, blocks, asked };
  const sent = React.useRef(new Map<string, { at: number; done: boolean; got: Promise<unknown> }>());

  React.useEffect(() => {
    setBlocks((m) => {
      const same = [...m].filter(([h, r]) => !replaced(r, list.find((b) => b.height === h)));
      return same.length === m.size ? m : new Map(same);
    });
  }, [list]);

  // made once: an answer must not hand every component that can ask a new function
  const ways = React.useMemo(() => {
    /** The one place a lookup is sent from. */
    const once = <T,>(path: string, read: (raw: unknown) => T | null) => {
      const t = nowS();
      for (const [p, s] of sent.current) if (s.done && t - s.at >= ASK_GAP_S) sent.current.delete(p);
      const had = sent.current.get(path);
      if (had) return { at: had.at, got: had.got as Promise<Heard<T>>, fresh: false };
      const got = ask(path, read);
      const s = { at: t, done: false, got };
      sent.current.set(path, s);
      void got.then(() => (s.done = true));
      return { at: t, got, fresh: true };
    };
    const isOwn = (id: string) => [...now.current.blocks.values()].some((b) => b.coinbase === id);
    const note = (id: string, t: number, a: Partial<Asked>) =>
      setAsked((m) => {
        const next = new Map([...m].filter(([k, v]) => v.busy || t - v.at < ASK_GAP_S || kept.current(k) || isOwn(k)));
        next.set(id, { at: t, newest: null, got: null, busy: false, ...m.get(id), ...a });
        return next;
      });
    return {
      async tx(id: string) {
        const had = now.current.asked.get(id);
        if (had && typeof had.got === "object" && had.got && isOwn(id)) return { at: had.at, got: had.got };
        const s = once(`/api/xmr/tx/${id}`, (raw) => parseChainTx(raw, id));
        if (s.fresh) note(id, s.at, { at: s.at, newest: now.current.list[0]?.height ?? null, busy: true });
        const got = await s.got;
        if (s.fresh) note(id, s.at, { got, busy: false });
        return { at: s.at, got };
      },
      async block(ref: number | string) {
        const had = [...now.current.blocks.values()].find((b) => b.height === ref || b.hash === ref);
        if (had) return { at: nowS(), got: had };
        const s = once(`/api/xmr/block/${ref}`, (raw) => parseFoundBlock(raw, ref));
        const got = await s.got;
        if (typeof got === "string") return { at: s.at, got };
        // the node can be behind the block list or before it, and give the block that it has there itself
        const dropped = replaced(got, now.current.list.find((b) => b.height === got.height));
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
  return { ...ways, asked, blocks };
}
