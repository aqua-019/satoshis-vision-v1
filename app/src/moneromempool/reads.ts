/**
 * moneromempool/reads.ts — every request the MoneroMempool page makes (MM-1; the
 * lookups are MM-3's).
 *
 * What the page reads by itself (`useMmReads`), and nothing else:
 *
 *   /api/xmr/mempool/queue                   the "fast" tier, the pool cadence
 *                                             the live feed already polls at;
 *                                             paused with the tab hidden, slowed
 *                                             (never sped up) by backoff
 *   /api/feeds?src=blockrecord               the "record" tier, every 60 s
 *   /api/feeds?src=blockfees                 the same tick
 *   /api/xmr/block/<H>                       once, when block H arrives and this
 *                                             session holds a projection FOR H
 *
 * Every timer belongs to `usePolling`, which stops on `visibilitychange`; the
 * block read is a one-off fetch started by an arrival, not a timer. Parsing
 * and every judgement about what an answer means live in `model.ts`, which has
 * no network; this file only holds answers and the time each arrived.
 *
 * What a reader asks for (`useLookups`):
 *
 *   /api/xmr/tx/<64 hex>                      find, for an id that is not on the page;
 *                                             the lane, when `track.ts` says it is due
 *   /api/xmr/block/<height or 64 hex>         find, for a block the feed does not hold
 *
 * None of these is sent twice within 15 s, whoever asks. Ids and answers stay in
 * memory: nothing is stored or logged, and `no-store` keeps them out of the
 * browser's own cache.
 */

import * as React from "react";
import { usePolling } from "@/data/usePolling";
import { getJSON } from "@/data/http";
import { ASK_GAP_S, parseChainTx, parseFoundBlock, type Asked, type ChainTx, type FoundBlock, type Tracked } from "./track";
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
  type QueueHeld,
  type RecordFeed,
} from "./model";

export interface Held<T> {
  feed: RecordFeed<T> | null;
  /** unix s of the last read that answered at all */
  at: number;
}

export interface MmReads {
  queue: QueueHeld;
  record: Held<BlockRecRow> | null;
  fees: Held<FeeRow> | null;
  sessionAudits: ReadonlyMap<number, Audit>;
  /** Each block that arrived this session, by height, with its own list of ids: the
   *  audit's read, handed on whole (MM-2). No second request is made for it. */
  mined: ReadonlyMap<number, readonly string[]>;
  /** The newest height whose list has come, has failed, or is not going to be read. */
  settled: number | null;
}

export const nowS = () => Date.now() / 1000;

/** Projections held for the session audit: ~150 s of fast-tier answers. */
const MAX_PROJECTIONS = 64;
/** Session audits kept: the ribbon shows eleven mined blocks. */
const MAX_AUDITS = 24;

/** `m` with `h` set, holding the newest MAX_AUDITS heights. */
function withHeight<T>(m: ReadonlyMap<number, T>, h: number, v: T): ReadonlyMap<number, T> {
  const next = new Map(m);
  next.set(h, v);
  const keys = [...next.keys()].sort((x, y) => y - x);
  for (const k of keys.slice(MAX_AUDITS)) next.delete(k);
  return next;
}

/**
 * `newest` is the newest mined height the live feed holds (null before its
 * first block list). It is read through a ref, so a queue answer is tagged
 * with the height that was newest when it ARRIVED — which is what makes it a
 * projection for `newest + 1`.
 */
export function useMmReads(newest: number | null): MmReads {
  const [queue, setQueue] = React.useState<QueueHeld>({ last: null, outcome: null });
  const [record, setRecord] = React.useState<Held<BlockRecRow> | null>(null);
  const [fees, setFees] = React.useState<Held<FeeRow> | null>(null);
  const [sessionAudits, setSessionAudits] = React.useState<ReadonlyMap<number, Audit>>(() => new Map());
  const [mined, setMined] = React.useState<ReadonlyMap<number, readonly string[]>>(() => new Map());
  const [settled, setSettled] = React.useState<number | null>(null);

  const newestRef = React.useRef(newest);
  newestRef.current = newest;
  const projections = React.useRef<Projection[]>([]);

  usePolling("fast", async (signal) => {
    const raw = await getJSON<unknown>("/api/xmr/mempool/queue", { signal });
    if (signal.aborted) return false;
    const at = nowS();
    const parsed = raw === null ? ({ ok: false, why: "failed" } as const) : parseQueue(raw);
    if (!parsed.ok) {
      setQueue((q) => ({ last: q.last, outcome: parsed.why }));
      return false;
    }
    const h = newestRef.current;
    setQueue({ last: { answer: parsed.answer, at, newest: parsed.answer.tip ?? h }, outcome: "ok" });
    if (h !== null) {
      const p = projectionOf(parsed.answer, h + 1, at);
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
    // (model.ts freshFeed); an answer that is not `live`, or whose field list
    // is not the expected one, IS an answer: that feed is unavailable now.
    if (br !== null) setRecord({ feed: parseBlockRecord(br), at });
    if (bf !== null) setFees({ feed: parseBlockFees(bf), at });
    return br !== null && bf !== null;
  });

  // The session audit: one block read per arrival, and only for a block this
  // session holds a projection for.
  const seenNewest = React.useRef<number | null>(null);
  // Aborted on unmount only: a block that lands while the last one's list is still
  // being read must not cost that block its audit.
  const inFlight = React.useRef(new Set<AbortController>());
  React.useEffect(() => {
    const set = inFlight.current;
    return () => {
      for (const c of set) c.abort();
      set.clear();
    };
  }, []);
  React.useEffect(() => {
    const prev = seenNewest.current;
    seenNewest.current = newest;
    if (newest === null) return;
    const H = newest;
    const settle = () => setSettled((h) => Math.max(h ?? 0, H));
    const t0 = nowS();
    if (prev === null || H <= prev || !projections.current.some((p) => p.height === H && t0 - p.t <= QUEUE_MAX_AGE_S)) {
      settle();
      return;
    }
    const ctrl = new AbortController();
    inFlight.current.add(ctrl);
    void (async () => {
      const raw = await getJSON<{ height?: unknown; tx_count?: unknown; tx_hashes?: unknown }>(`/api/xmr/block/${H}`, {
        signal: ctrl.signal,
      });
      inFlight.current.delete(ctrl);
      if (ctrl.signal.aborted) return;
      settle();
      if (raw === null || typeof raw !== "object") return;
      // The list must be the block's whole list: an absent `tx_hashes` reads
      // as [] on the wire, so its length is checked against the header count
      // (the recorder's `blockFacts` rule).
      if (raw.height !== H || !Array.isArray(raw.tx_hashes) || raw.tx_hashes.length !== raw.tx_count) return;
      const list = raw.tx_hashes as unknown[];
      const t = nowS();
      const ids = list.filter((x): x is string => typeof x === "string");
      setMined((m) => withHeight(m, H, ids));
      const p = pickProjection(projections.current, H, ids, t);
      const a = p ? auditSession(p, H, list, t) : null;
      projections.current = projections.current.filter((x) => x.height > H);
      if (a) setSessionAudits((m) => withHeight(m, H, a));
    })();
  }, [newest]);

  return { queue, record, fees, sessionAudits, mined, settled };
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
  tx(id: string): Promise<Lookup<ChainTx>>;
  block(ref: number | string): Promise<Lookup<FoundBlock>>;
  /** An id is tracked now: a word on it from over 15 s ago does not count, unless it named the block. */
  renew(id: string): void;
}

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

/** `lane`: what is tracked now. Whatever else was asked about is forgotten at the next lookup. */
export function useLookups(newest: number | null, lane: React.MutableRefObject<readonly Tracked[]>): Lookups {
  const [asked, setAsked] = React.useState<ReadonlyMap<string, Asked>>(() => new Map());
  const tip = React.useRef(newest);
  tip.current = newest;
  const sent = React.useRef(new Map<string, { at: number; done: boolean; got: Promise<unknown> }>());

  // made once: an answer must not hand every component that can ask a new function
  const ways = React.useMemo(() => {
    /** The one place a lookup is sent from. */
    const once = <T,>(path: string, read: (raw: unknown) => T | null) => {
      const now = nowS();
      for (const [p, s] of sent.current) if (s.done && now - s.at >= ASK_GAP_S) sent.current.delete(p);
      const had = sent.current.get(path);
      if (had) return { at: had.at, got: had.got as Promise<Heard<T>>, fresh: false };
      const got = ask(path, read);
      const s = { at: now, done: false, got };
      sent.current.set(path, s);
      void got.then(() => (s.done = true));
      return { at: now, got, fresh: true };
    };
    const note = (id: string, now: number, a: Partial<Asked>) =>
      setAsked((m) => {
        const next = new Map([...m].filter(([k, v]) => v.busy || now - v.at < ASK_GAP_S || lane.current.some((t) => t.id === k)));
        next.set(id, { at: now, newest: null, got: null, busy: false, ...m.get(id), ...a });
        return next;
      });
    return {
      async tx(id: string) {
        const s = once(`/api/xmr/tx/${id}`, (raw) => parseChainTx(raw, id));
        if (s.fresh) note(id, s.at, { at: s.at, newest: tip.current, busy: true });
        const got = await s.got;
        if (s.fresh) note(id, s.at, { got, busy: false });
        return { at: s.at, got };
      },
      async block(ref: number | string) {
        const s = once(`/api/xmr/block/${ref}`, (raw) => parseFoundBlock(raw, ref));
        return { at: s.at, got: await s.got };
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
  }, [lane]);
  return { ...ways, asked };
}
