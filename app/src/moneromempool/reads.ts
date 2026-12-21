/**
 * moneromempool/reads.ts — every request the MoneroMempool page makes (MM-1).
 *
 * Exactly three kinds, and nothing else (the handoff's cost line):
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
 */

import * as React from "react";
import { usePolling } from "@/data/usePolling";
import { getJSON } from "@/data/http";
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
}

const nowS = () => Date.now() / 1000;

/** Projections held for the session audit: ~150 s of fast-tier answers. */
const MAX_PROJECTIONS = 64;
/** Session audits kept: the ribbon shows eleven mined blocks. */
const MAX_AUDITS = 24;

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
    setQueue({ last: { answer: parsed.answer, at }, outcome: "ok" });
    const h = newestRef.current;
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
    if (newest === null || prev === null || newest <= prev) return;
    const H = newest;
    const t0 = nowS();
    if (!projections.current.some((p) => p.height === H && t0 - p.t <= QUEUE_MAX_AGE_S)) return;
    const ctrl = new AbortController();
    inFlight.current.add(ctrl);
    void (async () => {
      const raw = await getJSON<{ height?: unknown; tx_count?: unknown; tx_hashes?: unknown }>(`/api/xmr/block/${H}`, {
        signal: ctrl.signal,
      });
      inFlight.current.delete(ctrl);
      if (ctrl.signal.aborted || raw === null || typeof raw !== "object") return;
      // The list must be the block's whole list: an absent `tx_hashes` reads
      // as [] on the wire, so its length is checked against the header count
      // (the recorder's `blockFacts` rule).
      if (raw.height !== H || !Array.isArray(raw.tx_hashes) || raw.tx_hashes.length !== raw.tx_count) return;
      const mined = raw.tx_hashes as unknown[];
      const t = nowS();
      const ids = mined.filter((x): x is string => typeof x === "string");
      const p = pickProjection(projections.current, H, ids, t);
      const a = p ? auditSession(p, H, mined, t) : null;
      projections.current = projections.current.filter((x) => x.height > H);
      if (!a) return;
      setSessionAudits((m) => {
        const next = new Map(m);
        next.set(H, a);
        const keys = [...next.keys()].sort((x, y) => y - x);
        for (const k of keys.slice(MAX_AUDITS)) next.delete(k);
        return next;
      });
    })();
  }, [newest]);

  return { queue, record, fees, sessionAudits };
}
