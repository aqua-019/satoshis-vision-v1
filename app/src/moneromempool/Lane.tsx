/**
 * moneromempool/Lane.tsx — the tracked lane: up to five transactions, from the
 * pool through ten confirmations (MM-3, XMRIRISH-20261222-32).
 *
 * WHAT IS TRACKED LIVES IN THIS COMPONENT'S MEMORY AND NOWHERE ELSE: not in the
 * address, the title, the history, storage or the console. A reload forgets it.
 * What a transaction's state is, and when the node may be asked about it, is
 * decided in `track.ts`; the requests are in `reads.ts`.
 *
 * The transaction that is open in the inspector is followed here as well, whether it
 * is tracked or not (`guest`). Nobody asks the node about it unless it is tracked.
 * Once one of them is in a block, that block's weights say whether it has a lock of its
 * own, and they are read for it (`lockDue`). `stateOf` says what the lane and the
 * inspector show of one, so both say the same.
 * The fee strata show the one that was tracked last (`latest`).
 */

import * as React from "react";
import type { Track } from "./Field";
import type { Blocks } from "./field";
import type { QueueAnswer, QueueTier } from "./model";
import { weighedRow } from "./insp";
import { nowS, type Lookups, type MmReads } from "./reads";
import {
  LANE_FULL_WORDS,
  NONE_TO_TRY_WORDS,
  askDue,
  inQuestion,
  laneAdd,
  laneNews,
  laneSee,
  laneState,
  lastOf,
  lockDue,
  measuresOf,
  railOf,
  sightedWords,
  weighedIn,
  type First,
  type LaneKind,
  type LaneState,
  type Tracked,
} from "./track";
import { Chip, Tier, type OnOpen } from "./bits";

/** Where a press came from, so that a refusal is written where it was made. */
export type From = "row" | "find" | "lane" | "open";
export interface Following {
  lane: readonly Tracked[];
  /** The open transaction, with everything the page knows about it. `n` is 0. */
  guest: Tracked | null;
  /** The same array until one is added or removed. */
  tracks: readonly Track[];
  /** Of those in the lane the one that was tracked last. */
  latest: Tracked | null;
  look: Lookups;
  /** How far the chain and its lists have come. */
  chain: Blocks;
  /** The node's own four, in the newest answer. */
  tiers: readonly QueueTier[] | null;
  /** `id`: what was asked for. A new object for each try. */
  refused: { from: From; id: string | null; words: string } | null;
  /** `last`: the row it was picked from, if a row was. */
  track(id: string, from: From, last?: Tracked["last"]): void;
  /** Takes the first untracked row of the next block. */
  tryOne(a: QueueAnswer | null): void;
  stop(id: string): void;
  /** The table is let go: what one of its rows was told has been read. */
  leaveRow(): void;
  /** `id` was opened, out of block `height` where there is one. Null: none is open. Says whether the page has a row of it. */
  visit(id: string | null, height?: number): boolean;
}

/** What the lane says of `t`, and the inspector as well. `refS`: seconds a block, `listAt` and `unlisted`: as in `LaneProps`. */
export const stateOf = ({ look, chain }: Following, t: Tracked, { refS, ...s }: Pick<LaneProps, "now" | "unlock" | "refS" | "listAt" | "unlisted">): LaneState =>
  laneState(t, look.asked.get(t.id), { ...chain, ...s, ref: refS, read: look });

/** `newest`: the newest block of the block list. */
export function useLane(reads: MmReads, newest: number | null, look: Lookups): Following {
  const [lane, setLane] = React.useState<readonly Tracked[]>([]);
  const [guest, setGuest] = React.useState<Tracked | null>(null);
  const [refused, setRefused] = React.useState<Following["refused"]>(null);
  const current = React.useRef(lane);
  current.current = lane;
  /** The ids in the order in which they were tracked, the last one first. */
  const order = React.useRef<readonly string[]>([]);
  const { asked, blocks, weights, tx, readWeights, renew } = look;

  const { last } = reads.queue;
  const read = React.useMemo(() => ({ blocks, weights }), [blocks, weights]);
  const page = React.useMemo(
    () => ({ answer: last?.answer ?? null, at: last?.at ?? 0, newest: last?.newest ?? null, mined: reads.mined, asked, read }),
    [last, reads.mined, asked, read],
  );
  /** What the page itself can say, shown at once and kept a moment later. */
  const seen = React.useMemo(() => laneSee(lane, page), [lane, page]);
  const visitor = React.useMemo(() => guest && laneSee([guest], page)[0], [guest, page]);
  React.useEffect(() => {
    if (visitor !== guest) setGuest((g) => g && laneSee([g], page)[0]);
  }, [visitor, guest, page]);
  const now = React.useRef({ page, newest, saw: reads.saw, visitor });
  now.current = { page, newest, saw: reads.saw, visitor };

  React.useEffect(() => {
    if (seen !== lane) {
      // nobody is asked before that
      setLane((l) => laneSee(l, page));
      return;
    }
    const sees = { newest, settled: reads.settled, now: nowS() };
    for (const t of lane) if (askDue(t, asked.get(t.id), sees)) void tx(t.id);
    // the queue itself, because a wait of 15 s ends with an answer and not with a change
  }, [lane, seen, page, reads.queue, reads.settled, asked, newest, tx]);
  React.useEffect(() => {
    for (const t of [...seen, visitor]) {
      const b = t && lockDue(t, asked.get(t.id), read, newest);
      if (b) readWeights(b);
    }
  }, [seen, visitor, asked, read, newest, readWeights]);

  const ways = React.useMemo(() => {
    const track: Following["track"] = (id, from, last = null) => {
      const { visitor } = now.current;
      const known = visitor?.id === id ? visitor : null;
      const next = laneAdd(current.current, id, last, known);
      setRefused(next ? null : { from, id, words: LANE_FULL_WORDS });
      if (!next) return;
      renew(id);
      order.current = [id, ...order.current.filter((x) => x !== id)];
      // a second press can come before this one is drawn, and so can an update made without it
      current.current = next;
      setLane((l) => laneAdd(l, id, last, known) ?? l);
    };
    return {
      track,
      tryOne(a: QueueAnswer | null) {
        const row = a?.rows.find((r) => r.block === 1 && !current.current.some((t) => t.id === r.txid));
        if (row) track(row.txid, "lane");
        else setRefused({ from: "lane", id: null, words: NONE_TO_TRY_WORDS });
      },
      stop(id: string) {
        setRefused(null);
        current.current = current.current.filter((t) => t.id !== id);
        setLane((l) => l.filter((t) => t.id !== id));
      },
      leaveRow() {
        setRefused((r) => (r?.from === "row" ? null : r));
      },
      visit(id: string | null, height?: number) {
        setRefused((r) => (r?.from === "open" ? null : r));
        if (id === null) {
          setGuest(null);
          return false;
        }
        const { page, newest, saw } = now.current;
        const { answer } = page;
        const i = answer ? answer.rows.findIndex((r) => r.txid === id) : -1;
        const row = saw.get(id);
        const last = answer && i >= 0 ? lastOf(answer, i, newest) : row ? { row, place: "", source: row.by, newest: null } : null;
        const known = current.current.find((t) => t.id === id) ?? { id, last, here: i >= 0, left: null, height: null, lock: null };
        setGuest({ ...known, n: 0, ...(height && known.height === null ? { height, here: false } : null) });
        return known.last !== null;
      },
    };
  }, [renew]);

  const sig = lane.map((t) => `${t.n}${t.id}`).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the lane is a new array with every answer; its numbers and ids are not
  const tracks = React.useMemo(() => lane.map(({ n, id }) => ({ n, id })), [sig]);
  const chain: Blocks = { tip: page.answer?.tip ?? null, newest, settled: reads.settled };
  const latest = order.current.flatMap((id) => seen.filter((t) => t.id === id))[0] ?? null;
  return { lane: seen, guest: visitor, tracks, latest, look, chain, tiers: page.answer?.tiers ?? null, refused, ...ways };
}

/** `seen`, `+2`, `+1`, `mined`, ten ticks and `3/10`. The state beside it says the same in words. */
function RailView({ t, state, modelled, unlock }: { t: Tracked; state: LaneState; modelled: boolean; unlock: number }) {
  const r = railOf(t, state, modelled, unlock);
  const at = (k: number) => (r.stage === k ? 1 : undefined);
  return (
    <span className="mm-rail" data-stage={r.stage ?? "none"} data-done={state.kind === "unlocked" ? 1 : undefined} aria-hidden="true">
      <span className="mm-rs" data-on={at(0)}>
        seen
      </span>
      <span className="mm-rs mm-rs--q" data-on={at(1)}>
        {r.mid}
      </span>
      <span className="mm-rs mm-rs--q" data-on={at(2)}>
        +1
      </span>
      <i className="mm-rd" />
      <span className="mm-rs mm-rs--m" data-on={at(3)}>
        {t.height === null ? "mined" : `·${String(t.height).slice(-3)}`}
      </span>
      <span className="mm-rk">
        {Array.from({ length: unlock }, (_, i) => (
          <i key={i} data-on={i < r.ticks ? 1 : undefined} />
        ))}
      </span>
      <span className="mm-rn">{r.count}</span>
    </span>
  );
}

export interface LaneProps {
  follow: Following;
  now: number;
  unlock: number;
  /** Seconds a block: the page's mean, or the target. */
  refS: number | null;
  answer: QueueAnswer | null;
  /** When the newest list came, unix s. */
  listAt: number;
  /** Why there is no usable list; "" when there is one. */
  unlisted: string;
  /** How old the list is, once it is worth saying. */
  held: string;
  first: First | null;
  onOpen: OnOpen;
}

/** How long the hidden status line keeps what it said: a place in the pool is soon another one. */
const NEWS_MS = 6_000;

export function Lane({ follow, now, unlock, refS, answer, listAt, unlisted, held, first, onOpen }: LaneProps) {
  const { lane, look, tiers, refused, stop, tryOne } = follow;
  const titleId = React.useId();
  const box = React.useRef<HTMLElement>(null);
  const rows = lane.map((t) => ({ n: t.n, id: t.id, t, asked: look.asked.get(t.id), state: stateOf(follow, t, { now, unlock, refS, unlisted, listAt }) }));

  // each change of state is said once, and so is each refusal, wherever it was made. `k`: the same words again are new ones
  const [news, setNews] = React.useState({ words: "", k: 0 });
  const say = React.useCallback((words: string) => setNews((n) => ({ words, k: n.k + 1 })), []);
  const was = React.useRef<ReadonlyMap<string, LaneKind>>(new Map());
  const kinds = rows.map((r) => r.id + r.state.kind + inQuestion(r.state)).join();
  React.useEffect(() => {
    const words = laneNews(was.current, rows);
    // what is not announced yet does not count as said
    was.current = new Map(rows.flatMap((r) => (inQuestion(r.state) ? [...was.current].filter(([id]) => id === r.id) : [[r.id, r.state.kind]])));
    if (words) say(words);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new kind of state is news, not every second of it
  }, [kinds]);
  React.useEffect(() => {
    if (refused) say(refused.words);
  }, [refused, say]);
  React.useEffect(() => {
    if (!news.words) return;
    // its own words only: others can have come by then
    const t = window.setTimeout(() => setNews((n) => (n === news ? { words: "", k: n.k + 1 } : n)), NEWS_MS);
    return () => clearTimeout(t);
  }, [news]);

  /** The place in the list whose row was just stopped: the focus goes to the one that takes it. */
  const stopped = React.useRef<number | null>(null);
  React.useLayoutEffect(() => {
    const i = stopped.current;
    stopped.current = null;
    if (i === null || !box.current) return;
    const all = box.current.querySelectorAll<HTMLElement>("[data-mm-stop]");
    (all[i] ?? all[i - 1] ?? box.current.querySelector<HTMLElement>("[data-mm-try]"))?.focus();
  }, [lane]);

  return (
    <section className="mm-lane" ref={box} aria-labelledby={titleId} data-mm-lane={lane.length}>
      <div className="mm-hd">
        <h2 className="mm-t" id={titleId}>
          tracked
        </h2>
        <span className="mm-from" role="group" aria-label="Sources in this list">
          <Chip src="session" />
          <Chip src="node" />
          <Chip src="model" />
        </span>
        {held && lane.some((t) => t.here) ? (
          <span className="mm-note" data-mm-note="">
            {held}
          </span>
        ) : null}
        <span className="mm-rt">
          {refused?.from === "lane" ? (
            <span className="mm-note" data-mm-refused="lane">
              {refused.words}
            </span>
          ) : null}
          <button type="button" className="mm-btn" data-mm-try="" disabled={!answer} onClick={() => tryOne(answer)}>
            try one from the pool
          </button>
        </span>
      </div>
      {rows.length ? (
        <ul className="mm-ll">
          {rows.map(({ t, asked, state }, i) => {
            const mine = weighedIn(t, look);
            const m = measuresOf(t, asked, mine && weighedRow(t.id, mine, tiers));
            return (
              <li key={t.id} className="mm-lr" data-mm-tracked={t.n} data-state={state.kind} data-now={state.now ? 1 : 0}>
                <b className="mm-n">{t.n}</b>
                <button type="button" className="mm-id" data-mm-lane-open="" aria-label={`open tracked ${t.n}, ${t.id.slice(0, 10)}`} onClick={(e) => onOpen({ kind: "tx", id: t.id }, e.currentTarget)}>
                  {t.id.slice(0, 10)} … {t.id.slice(-4)}
                </button>
                <span className="mm-lt">
                  <Tier tier={m.tier} />
                </span>
                <span className="mm-lf" data-mm-k="rate">
                  {m.rate}
                </span>
                <span className="mm-ls" data-mm-k="state">
                  <i aria-hidden="true" />
                  {state.words}
                </span>
                <button
                  type="button"
                  className="mm-x"
                  data-mm-stop={t.n}
                  aria-label={`stop tracking ${t.n}`}
                  onClick={() => {
                    stopped.current = i;
                    stop(t.id);
                  }}
                >
                  ×
                </button>
                <span className="mm-l2">
                  <span data-mm-k="size">{m.size}</span>
                  <span data-mm-k="seen">{sightedWords(t, asked, now, first)}</span>
                  <RailView t={t} state={state} modelled={answer ? answer.model !== null : true} unlock={unlock} />
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mm-le" data-mm-lane-empty="">
          Nothing is tracked. Press <kbd>t</kbd> on a row of the table, use <b>track</b> in a row or in find&apos;s answer, or try one from the
          pool. Up to five are followed here to ten confirmations and lit in the field. They are kept in this page&apos;s memory only: a reload
          forgets them.
        </p>
      )}
      <p className="sr-only" role="status" data-mm-news="">
        <span key={news.k}>{news.words}</span>
      </p>
    </section>
  );
}
