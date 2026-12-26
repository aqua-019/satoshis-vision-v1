/**
 * landing/tail.ts — the live tail: what the feeds have brought since the page was opened, a payment or a block when it comes.
 * `step` takes one reading after the other and is pure. The first reading of the blocks stands there at once, because those
 * are the newest there are; the payments of the first reading are only known, for nobody saw them come.
 */
import type { Block, Tx } from "../data/types.ts";

export interface BlockRow {
  readonly kind: "block";
  readonly key: string;
  readonly height: number;
  readonly txs: number;
  readonly bytes: number;
  /** By the block's own clock, in seconds. */
  readonly at: number | null;
  /** It came while the page was open. */
  readonly fresh: boolean;
}
export interface PaymentRow {
  readonly kind: "payment";
  readonly key: string;
  readonly bytes: number;
  readonly rate: number;
  /** When the site's server first saw it, in seconds, or else when this page did. */
  readonly at: number;
  readonly fresh: true;
}
export type Row = BlockRow | PaymentRow;

export interface Reading {
  /** Newest first, or null while no answer has come. */
  readonly blocks: readonly Block[] | null;
  readonly payments: readonly Tx[] | null;
  /** The list of payments is the whole pool. */
  readonly whole: boolean;
  /** When the payments were read, in seconds. */
  readonly at: number;
}
export interface Tail {
  readonly rows: readonly Row[];
  /** The hashes and the ids that have been read, so that nothing comes twice. */
  readonly blocks: ReadonlySet<string> | null;
  readonly payments: ReadonlySet<string> | null;
  readonly whole: boolean;
  /** The latest time at which the server says that it first saw one of them. */
  readonly latest: number;
  /** The lowest block of the first reading that stands in the tail. */
  readonly from: number;
}

/** So many blocks stand there at first, the same as in the chart beside them, and so many rows at most. */
export const FIRST = 22;
export const MOST = 40;
/** So many ids are kept in mind. A pool that is larger than that sends no more than 100 of them. */
const KNOWN = 4000;

export const EMPTY: Tail = { rows: [], blocks: null, payments: null, whole: false, latest: 0, from: 0 };

const rowOf = (b: Block, fresh: boolean): BlockRow => ({
  kind: "block",
  key: b.hash,
  height: b.height,
  txs: b.txs,
  bytes: b.sizeKB * 1000,
  at: b.timestamp,
  fresh,
});

function known(before: ReadonlySet<string> | null, ids: readonly string[]): ReadonlySet<string> {
  const all = new Set(before);
  // one that is read again goes to the end, so that what has been gone the longest is forgotten first
  for (const id of ids) {
    all.delete(id);
    all.add(id);
  }
  for (const id of all) {
    if (all.size <= KNOWN) break;
    all.delete(id);
  }
  return all;
}

const same = (before: ReadonlySet<string> | null, ids: readonly string[]) => before !== null && ids.every((id) => before.has(id));

export function step(tail: Tail, { blocks, payments, whole, at }: Reading): Tail {
  let next = tail;
  if (payments) {
    const seen = (tx: Tx) => tx.seen ?? null;
    // In a list that is only a part, a payment that was not there before may only have been left out. Then it counts as new
    // if the server says that it saw it later than all that it had listed.
    const arrived =
      next.payments === null
        ? []
        : payments.filter((tx) => !next.payments!.has(tx.id) && ((whole && next.whole) || (seen(tx) ?? 0) > next.latest));
    const ids = payments.map((tx) => tx.id);
    if (arrived.length || !same(next.payments, ids) || whole !== next.whole) {
      const rows = arrived
        .map((tx): PaymentRow => ({ kind: "payment", key: tx.id, bytes: tx.size, rate: tx.perB, at: seen(tx) ?? at, fresh: true }))
        .sort((a, b) => a.at - b.at);
      next = {
        ...next,
        rows: [...next.rows, ...rows].slice(-MOST),
        payments: known(next.payments, ids),
        whole,
        latest: Math.max(next.latest, ...payments.map((tx) => seen(tx) ?? 0)),
      };
    }
  }
  if (blocks?.length && !same(next.blocks, blocks.map((b) => b.hash))) {
    const first = next.blocks === null;
    const come = first ? blocks.slice(0, FIRST) : blocks.filter((b) => !next.blocks!.has(b.hash) && b.height >= next.from);
    const rows = [...come].sort((a, b) => a.height - b.height).map((b) => rowOf(b, !first));
    next = {
      ...next,
      // the blocks of the first reading are older than any payment that came before it
      rows: (first ? [...rows, ...next.rows] : [...next.rows, ...rows]).slice(-MOST),
      blocks: known(next.blocks, blocks.map((b) => b.hash)),
      from: first ? rows[0].height : next.from,
    };
  }
  return next;
}
