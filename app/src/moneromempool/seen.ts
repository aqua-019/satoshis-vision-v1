/**
 * moneromempool/seen.ts — when a transaction was first seen (MM-4,
 * XMRIRISH-20261222-36). Pure, like `model.ts`.
 *
 * Every instance of the server remembers its own first sightings, so an answer from
 * a fresh one has none and one from a slow one has later ones. Here the earliest that
 * any answer gave is kept for as long as the transaction is on the page, and written
 * back into the answer, so the strip, the table, the lane and the inspector agree.
 *
 * TWO CLOCKS, NEVER MIXED. The node's time is when it received the transaction, the
 * site's when it first listed it. They are held apart, and one of them is shown for
 * all rows: the one that the first time came from, until nothing in the pool has a
 * time by it any more. What has left keeps the clock of its last row (`Tracked`,
 * `Saw`). The page's own time is the site's kind.
 */

import type { QueueAnswer } from "./model.ts";
import { LEFT_WAIT_S } from "./track.ts";

type Clock = "node" | "first_seen";
type Sighting = Record<Clock, number | null> & {
  /** When it left the list, unix s. */
  gone: number | null;
};
export interface Sightings {
  clock: Clock | null;
  times: ReadonlyMap<string, Sighting>;
  /** An earlier answer listed the whole pool, so what it did not list was not there. */
  whole: boolean;
}
export const NO_SIGHTINGS: Sightings = { clock: null, times: new Map(), whole: false };

const earlier = (a: number | null, b: number | null): number | null => (a === null ? b : b === null ? a : Math.min(a, b));

/** `answer`, which came at `at`, with the times the page keeps. One that left is kept while the field waits for it, and for as long as `tracked` says. */
export function sighted(s: Sightings, answer: QueueAnswer, at: number, tracked: (id: string) => boolean): { held: Sightings; answer: QueueAnswer } {
  const { rows, seenSource } = answer;
  const listed = new Set(rows.map((r) => r.txid));
  const times = new Map<string, Sighting>();
  for (const [id, x] of s.times) {
    const gone = listed.has(id) ? null : x.gone ?? at;
    if (gone === null || at - gone <= LEFT_WAIT_S || tracked(id)) times.set(id, { ...x, gone });
  }
  for (const r of rows) {
    const x = times.get(r.txid) ?? { node: null, first_seen: s.whole ? at : null, gone: null };
    times.set(r.txid, seenSource ? { ...x, [seenSource]: earlier(x[seenSource], r.seen) } : x);
  }
  // one that is long gone and only remembered decides nothing for the rows that are there
  const any = (c: Clock) => [...times.values()].some((x) => x[c] !== null && (x.gone === null || at - x.gone <= LEFT_WAIT_S));
  const clock = s.clock && any(s.clock) ? s.clock : seenSource && any(seenSource) ? seenSource : any("first_seen") ? "first_seen" : null;
  const seenOf = (id: string) => clock && (times.get(id) as Sighting)[clock];
  return {
    held: { clock, times, whole: s.whole || (!answer.truncated && answer.complete !== false) },
    answer: { ...answer, seenSource: clock ?? seenSource, rows: rows.map((r) => (r.seen === seenOf(r.txid) ? r : { ...r, seen: seenOf(r.txid) })) },
  };
}
