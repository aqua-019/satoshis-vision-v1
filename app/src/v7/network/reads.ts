/**
 * What this page asks the site's own server for, beside what every page has from the live feed: the
 * record of the blocks with what they paid, who found them, and the difficulty since 2014. One timer,
 * once a minute, and none while the tab is hidden.
 *
 * What was read stays when a later answer fails or says that there is nothing, because it is still
 * true of its time. `at` is that time, and the page says it.
 */
import * as React from "react";
import { getJSON } from "@/data/http";
import { usePolling } from "@/data/usePolling";
import { joined, parseFees, parsePast, parseRecord, type FeeRow, type Point, type Row } from "./day";
import { foundBy, joinedNames, parseNames, type Names } from "./names";

export interface Held<T> {
  /** Null until the first good answer. */
  value: T | null;
  /** When the last good one came, unix ms. */
  at: number;
  /** The last time, it did not answer, or had nothing to say. */
  silent: boolean;
}
export interface Reads { record: Held<Row[]>; fees: Held<FeeRow[]>; names: Held<Names>; past: Held<Point[]> }

const none = { value: null, at: 0, silent: false };
/** Names come late: while the newest block has none they are read every minute, else every five. */
const NAMES_MS = 300_000;
const PAST_MS = 3_600_000;

export function useReads(newest: { height: number; hash: string } | undefined): Reads {
  const [reads, setReads] = React.useState<Reads>({ record: none, fees: none, names: none, past: none });
  const now = React.useRef(reads);
  now.current = reads;

  usePolling("record", async (signal) => {
    const { names, past } = now.current, t = Date.now();
    const old = (h: Held<unknown>, ms: number) => h.silent || t - h.at >= ms;
    // the name is the only one of its kind in app/src, so that `api/_tests/verify-addresses.mjs` can read each address here
    const readFeed = <T,>(src: string, parse: (raw: unknown) => T | null, due = true) => (due ? getJSON<unknown>(`/api/feeds?src=${src}`, { signal }).then(parse) : undefined);
    const next = <T,>(h: Held<T>, value: T | null | undefined, join: (old: T | null, value: T) => T = (_, v) => v): Held<T> =>
      value ? { value: join(h.value, value), at: Date.now(), silent: false } : value === undefined || h.silent ? h : { ...h, silent: true };
    // the years are long and can come late; the three that belong to the day come in one step, so that the page moves once
    const years = Promise.resolve(readFeed("chainrecord", parsePast, old(past, PAST_MS))).then((v) => { setReads((h) => ({ ...h, past: next(h.past, v) })); return v !== null; });
    const named = (due: boolean) => readFeed("blockattr", parseNames, due);
    const early = named(!newest || !names.value || !foundBy(names.value, newest.height, newest.hash).pool || old(names, NAMES_MS));
    const [record, fees] = await Promise.all([readFeed("blockrecord", parseRecord), readFeed("blockfees", parseFees)]);
    // the recorder can have a block before the list has it: then it comes with its finder
    const who = await (early ?? named(!!record && !names.value?.rows.has(Math.max(...record.map((r) => r.h)))));
    setReads((h) => ({ ...h, record: next(h.record, record, joined), fees: next(h.fees, fees, joined), names: next(h.names, who, joinedNames) }));
    return (await years) && !!record && !!fees && who !== null;
  });
  return reads;
}
