/**
 * moneromempool/seen.ts — when a transaction was first seen (MM-4,
 * XMRIRISH-20261222-36; what the recorder knows of it is MM-5b's,
 * XMRIRISH-20261223-40). Pure, like `model.ts`.
 *
 * Every instance of the server remembers its own first sightings, so an answer from
 * a fresh one has none and one from a slow one has later ones. Here the earliest that
 * any answer gave is kept for as long as the transaction is on the page, and written
 * back into the answer, so the strip, the table, the lane and the inspector agree.
 * The recorder looks every minute, whoever visits, so its time is often the earliest.
 *
 * TWO CLOCKS, NEVER MIXED. The node's time is when it received the transaction, the
 * site's when it first listed it. They are held apart, and one of them is shown for
 * all rows: the one that the first time came from, until nothing in the pool has a
 * time by it any more. What has left keeps the clock of its last row (`Tracked`,
 * `Saw`). The page's own time and the recorder's are the site's kind.
 */

import { isObj, isPos, sameFields, type QueueAnswer } from "./model.ts";
import { LEFT_WAIT_S, earlier, firstAt, type First } from "./track.ts";

type Clock = "node" | "first_seen";
type Sighting = Record<Clock, number | null> & {
  /** `first_seen` is when the recorder began, and it was there by then: it may be longer. */
  longer: boolean;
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

const FIRST_FIELDS: readonly string[] = Object.freeze(["id16", "t"]);
/** `first` of the recorder's minutes, or null: the store has none, or it is not in the form that this page knows. */
export function parseFirst(raw: unknown): First | null {
  const f = isObj(raw) ? raw.first : null;
  if (!isObj(f) || !isPos(f.since) || !sameFields(f.fields, FIRST_FIELDS) || !Array.isArray(f.rows)) return null;
  const { since } = f;
  const times = new Map<string, number>();
  for (const r of f.rows as unknown[]) {
    if (!Array.isArray(r) || typeof r[0] !== "string" || !/^[0-9a-f]{16}$/.test(r[0]) || !isPos(r[1]) || r[1] < since) return null;
    times.set(r[0], r[1]);
  }
  return { since, times };
}

/**
 * `answer`, which came at `at`, with the times the page keeps. One that left is kept while the field waits for it, and
 * for as long as `tracked` says. `first`: what the recorder knows. The same answer may come again once that has changed.
 */
export function sighted(s: Sightings, answer: QueueAnswer, at: number, tracked: (id: string) => boolean, first: First | null = null): { held: Sightings; answer: QueueAnswer } {
  const { rows, seenSource } = answer;
  const listed = new Set(rows.map((r) => r.txid));
  const times = new Map<string, Sighting>();
  for (const [id, x] of s.times) {
    const gone = listed.has(id) ? null : x.gone ?? at;
    if (gone === null || at - gone <= LEFT_WAIT_S || tracked(id)) times.set(id, { ...x, gone });
  }
  for (const r of rows) {
    const x = { ...(times.get(r.txid) ?? { node: null, first_seen: s.whole ? at : null, longer: false, gone: null }) };
    const was = x.first_seen;
    if (seenSource) x[seenSource] = earlier(x[seenSource], r.seen);
    const theirs = firstAt(first, r.txid);
    x.first_seen = earlier(x.first_seen, theirs);
    x.longer = (x.longer && x.first_seen === was) || (theirs !== null && theirs === x.first_seen && theirs === first?.since);
    times.set(r.txid, x);
  }
  // one that is long gone and only remembered decides nothing for the rows that are there
  const any = (c: Clock) => [...times.values()].some((x) => x[c] !== null && (x.gone === null || at - x.gone <= LEFT_WAIT_S));
  const clock = s.clock && any(s.clock) ? s.clock : seenSource && any(seenSource) ? seenSource : any("first_seen") ? "first_seen" : null;
  return {
    held: { clock, times, whole: s.whole || (!answer.truncated && answer.complete !== false) },
    answer: {
      ...answer,
      seenSource: clock ?? seenSource,
      ...(first && clock === "first_seen" ? { recorded: true } : null),
      rows: rows.map((row) => {
        const { longer: was, ...r } = row;
        const x = times.get(r.txid) as Sighting;
        const seen = clock && x[clock];
        const longer = clock === "first_seen" && x.longer;
        return r.seen === seen && !was === !longer ? row : { ...r, seen, ...(longer ? { longer } : null) };
      }),
    },
  };
}
