/**
 * moneromempool/Table.tsx — the pending transactions, grouped by the block each
 * one is projected into (MM-3, XMRIRISH-20261222-32). `list.ts` decides the
 * groups, their figures and every sentence.
 *
 * IT HOLDS STILL WHILE IT IS READ. With the pointer or the focus in it, the rows,
 * the figures and the ages stay those of the answer they were drawn from, and one
 * button counts what has changed since. Leaving it, or that button, brings it up
 * to date. It is drawn when an answer comes, never by the page's second.
 *
 * It holds still as well while a row that was opened from it is in the inspector.
 *
 * Each row is memoised on plain values, so an answer costs the rows that changed
 * and not the 1,500 that can be open.
 */

import * as React from "react";
import type { FieldLink, Track } from "./Field";
import { DASH, fAge, fI, fXMR, type QueueAnswer, type QueueRow, type TierLabel } from "./model";
import { MORE_ROWS, buildGroups, changedSince, changedWords, fFee, openedFor, pendingFees, rangeWords, rateBar, seenBy, sentenceOf, shownOf } from "./list";
import { LANE_FULL_WORDS, lastOf } from "./track";
import type { Following } from "./Lane";
import { Chip, Tier, bring, scrollPage, type OnOpen } from "./bits";

/** An answer and when it came, unix s. */
export interface List {
  answer: QueueAnswer;
  at: number;
  /** The newest block it knew of. */
  newest: number | null;
}

interface RowProps {
  id: string;
  /** Its number when it is tracked. */
  n: number | undefined;
  weight: number | null;
  fee: number | null;
  rate: number | null;
  tier: TierLabel | null;
  io: string;
  age: string;
  /** It was pending when that time was noted first. */
  longer: boolean;
  /** The one row the Tab key stops at. */
  stop: boolean;
  /** Its `track` was refused. */
  full: boolean;
}
const Row = React.memo(function Row({ id, n, weight, fee, rate, tier, io, age, longer, stop, full }: RowProps) {
  const tab = stop ? 0 : -1;
  return (
    <div role="row" className="mm-tr" tabIndex={tab} data-mm-row={id} data-n={n}>
      <span role="gridcell" className="mm-c-id">
        {n ? (
          <>
            <b className="mm-n mm-tag">
              <span>tracked </span>
              {n}
            </b>{" "}
          </>
        ) : null}
        <b>{id.slice(0, 10)}</b>
        <span className="mm-tail"> … {id.slice(-6)}</span>
      </span>
      <span role="gridcell" className="mm-c-wt">
        {weight === null ? DASH : fI(weight)}
      </span>
      <span role="gridcell" className="mm-c-fee">
        {fee === null ? DASH : fFee(fee)}
      </span>
      <span role="gridcell" className="mm-c-rate" style={{ "--w": rate === null ? 0 : rateBar(rate).toFixed(3) } as React.CSSProperties}>
        {rate === null ? DASH : fI(rate)}
      </span>
      <span role="gridcell" className="mm-c-tier">
        <Tier tier={tier} />
      </span>
      <span role="gridcell" className="mm-c-io">
        {io}
      </span>
      <span role="gridcell" className="mm-c-age" title={longer ? `${age} or longer` : undefined}>
        {age}
        {longer ? (
          <>
            <span aria-hidden="true">+</span>
            <span className="sr-only"> or longer</span>
          </>
        ) : null}
      </span>
      <span role="gridcell" className="mm-c-act">
        <button type="button" tabIndex={tab} data-mm-act="" aria-label={`${n ? "stop" : "track"} ${id.slice(0, 10)}`}>
          {n ? "stop" : "track"}
        </button>
      </span>
      {full ? (
        <span className="mm-no" data-mm-refused="row">
          {LANE_FULL_WORDS}
        </span>
      ) : null}
    </div>
  );
});

export interface GridProps {
  /** The list to draw: the newest one, or for a moment the one before it. */
  list: List;
  newest: React.MutableRefObject<List | null>;
  refS: number | null;
  tracks: readonly Track[];
  /** A transaction to show: its group opens and its row gets the focus. A new object each time. */
  goal: { id: string } | null;
  /** The last one shown. Kept by the parent too: rows that come back after a break do not take the focus again. */
  met: React.MutableRefObject<object | null>;
  link: FieldLink;
  track: Following["track"];
  stop: Following["stop"];
  leaveRow: Following["leaveRow"];
  onOpen: OnOpen;
  /** A row of it is in the inspector. */
  reading: boolean;
  /** The row whose `track` was refused. */
  full: string | null;
  /** How many more rows each group was asked for. Kept by the parent, so that a break in the lists does not fold them. */
  opened: Readonly<Record<string, number>>;
  setOpened: React.Dispatch<React.SetStateAction<Readonly<Record<string, number>>>>;
}

/**
 * While the rows are read, what stands above them can change its height: an answer turns one fee card into four, or
 * `track` gives the lane a line. The page then scrolls by as much, so that no row moves under the pointer or the focus.
 *
 * It does so right after the change, and not when the browser reports a new size: by then the browser has looked for
 * what is under the pointer, has found the tiers there, and has told the table that it was left.
 */
function useStill(box: React.RefObject<HTMLElement>, read: boolean, over: React.RefObject<boolean>, byMouse: React.RefObject<boolean>) {
  React.useLayoutEffect(() => {
    const el = box.current;
    const page = el?.closest<HTMLElement>("[data-mm-root]");
    if (!read || !el || !page) return;
    const scrolled = () => page.scrollTop + window.scrollY;
    /** Where the table is on the page, wherever that is scrolled to. */
    const place = () => el.getBoundingClientRect().top + scrolled();
    let was = place();
    let y = scrolled();
    /** The reader has scrolled since the last tap: the focus that a tap leaves behind no longer says what is read. */
    let gone = false;
    const onScroll = () => {
      if (scrolled() === y) return; // it was the page itself
      y = scrolled();
      gone = true;
    };
    const onDown = () => {
      gone = false;
    };
    const mo = new MutationObserver(() => {
      let by = Math.round(place() - was);
      if (!by) return;
      was += by;
      // a page that is now shorter than it was scrolled has gone back by itself, by a part of it or by all
      if (by < 0) by = Math.min(0, by - Math.min(0, scrolled() - y));
      const h = window.innerHeight;
      /** Whether it reached into this part of the window before the change. */
      const stood = (e: Element, from: number, to: number) => {
        const r = e.getBoundingClientRect();
        return r.top - by < to && r.bottom - by > from;
      };
      const at = document.activeElement;
      if (over.current || stood(el, h / 2, h / 2) || (at && el.contains(at) && !(gone && byMouse.current) && stood(at, 0, h))) scrollPage(page, by);
      y = scrolled();
    });
    page.style.overflowAnchor = "none"; // the sign for `useSteady`, which would do it once more
    mo.observe(page, { childList: true, characterData: true, subtree: true });
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      page.style.overflowAnchor = "";
      mo.disconnect();
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [box, read, over, byMouse]);
}

/** Fifty rows at a time: the browser leaves out those that are out of view (`.mm-tk`). */
const parts = (rows: readonly QueueRow[]): (readonly QueueRow[])[] =>
  Array.from({ length: Math.ceil(rows.length / MORE_ROWS) }, (_, i) => rows.slice(i * MORE_ROWS, (i + 1) * MORE_ROWS));

/** Where the focus goes once the next rows stand: a row, or a group's button. */
type Next = { row: string; centre?: boolean } | { group: string } | null;

const Grid = React.memo(function Grid({ list, newest, refS, tracks, goal, met, link, track, stop, leaveRow, onOpen, reading, full, opened, setOpened }: GridProps) {
  /** The list that stands while the table is read. */
  const [held, setHeld] = React.useState<List | null>(null);
  const [active, setActive] = React.useState<string | null>(null);
  const box = React.useRef<HTMLDivElement>(null);
  const over = React.useRef(false);
  /** The focus was put here by the mouse: it leaves with the pointer. */
  const byMouse = React.useRef(false);
  const next = React.useRef<Next>(null);

  const drawn = held ?? list;
  const a = drawn.answer;
  const groups = React.useMemo(() => buildGroups(a, refS), [a, refS]);
  const numbers = React.useMemo(() => new Map(tracks.map((t) => [t.id, t.n])), [tracks]);
  const shown = groups.map((g, i) => ({ g, ...shownOf(g, i, opened[g.key] ?? 0, numbers) }));
  const count = shown.reduce((s, x) => s + x.rows.length, 0);
  const first = shown.find((x) => x.rows.length)?.rows[0].txid ?? null;
  const stops = active !== null && shown.some((x) => x.rows.some((r) => r.txid === active)) ? active : first;
  const seats = React.useMemo(
    () => tracks.map((t) => ({ n: t.n, seat: a.rows.findIndex((r) => r.txid === t.id) + 1 })).filter((s) => s.seat > 0),
    [tracks, a],
  );
  const changed = React.useMemo(() => (drawn === list ? "" : changedWords(changedSince(drawn.answer, list.answer))), [drawn, list]);
  const fees = pendingFees(a);

  useStill(box, held !== null, over, byMouse);

  /** Someone reads it: what is drawn now stays. */
  const hold = () => setHeld((h) => h ?? drawn);
  const open = React.useRef(reading);
  open.current = reading;
  /** Nobody does any more. */
  const letGo = () => {
    if (open.current) return;
    setHeld(null);
    leaveRow();
  };
  React.useEffect(() => {
    // a click that comes without a pointer or the focus, as some screen readers send one, holds it too
    if (reading) hold();
    else if (!over.current && !box.current?.contains(document.activeElement)) letGo();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once each time one of its rows is opened, and once when the inspector goes on to something else
  }, [reading]);

  React.useEffect(() => {
    const now = newest.current;
    if (!goal || goal === met.current || !now) return;
    met.current = goal;
    const gs = buildGroups(now.answer, refS);
    const i = gs.findIndex((g) => g.rows.some((r) => r.txid === goal.id));
    if (i < 0) return;
    const { key, rows } = gs[i];
    const open = openedFor(i, rows.findIndex((r) => r.txid === goal.id));
    setHeld(now);
    setOpened((o) => ({ ...o, [key]: Math.max(o[key] ?? 0, open) }));
    byMouse.current = false;
    next.current = { row: goal.id, centre: true };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each thing found
  }, [goal]);

  React.useLayoutEffect(() => {
    const to = next.current;
    next.current = null;
    if (!to || !box.current) return;
    const el =
      box.current.querySelector<HTMLElement>("row" in to ? `[data-mm-row="${to.row}"]` : `[data-mm-open="${to.group}"]`) ??
      box.current.querySelector<HTMLElement>("[data-mm-row]");
    if (!el) return;
    el.focus({ preventScroll: true });
    bring(el, "centre" in to && to.centre);
  });

  React.useEffect(
    () => () => {
      link.point(null);
      leaveRow();
    },
    [link, leaveRow],
  );

  const rowOf = (t: EventTarget | null): string | null => (t instanceof Element ? (t.closest<HTMLElement>("[data-mm-row]")?.dataset.mmRow ?? null) : null);
  const light = () => link.point(box.current?.contains(document.activeElement) ? rowOf(document.activeElement) : null);
  const leave = (mouse: boolean) => {
    const el = document.activeElement;
    over.current = false;
    if (mouse) {
      if (byMouse.current && el instanceof HTMLElement && box.current?.contains(el)) el.blur();
      byMouse.current = false;
    }
    light();
    if (!box.current?.contains(document.activeElement)) letGo();
  };
  const left = React.useRef(leave);
  left.current = leave;
  // What is taken from under the pointer, like the button that has folded a group, takes the pointer's leaving with it.
  // If the table is not there any more, the next thing that the pointer is over says so.
  React.useEffect(() => {
    const onOver = (e: PointerEvent) => {
      if (over.current && !box.current?.contains(e.target as Node)) left.current(e.pointerType === "mouse");
    };
    document.addEventListener("pointerover", onOver);
    return () => document.removeEventListener("pointerover", onOver);
  }, []);
  const toggle = (id: string, only = false) => {
    if (!numbers.has(id)) {
      track(id, "row", lastOf(a, a.rows.findIndex((r) => r.txid === id), drawn.newest));
    } else if (!only) stop(id);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    byMouse.current = false;
    if (e.ctrlKey || e.metaKey || e.altKey || !(e.target instanceof Element)) return;
    const here = e.target.closest("[data-mm-row], [data-mm-open]");
    if (!here || !box.current) return;
    const row = e.target === here ? rowOf(here) : null;
    if (row && e.key === "t") return toggle(row, true);
    if (row && e.key === "Enter") return onOpen({ kind: "tx", id: row }, here as HTMLElement);
    const all = [...box.current.querySelectorAll<HTMLElement>("[data-mm-row], [data-mm-open]")];
    const i = all.indexOf(here as HTMLElement);
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const el = all[Math.max(0, Math.min(all.length - 1, to))];
    el.focus({ preventScroll: true });
    bring(el);
  };

  /** `keys`: pressed from the keyboard, so the focus has to be somewhere afterwards. */
  const more = (key: string, rows: readonly QueueRow[], all: readonly QueueRow[], keys: boolean) => {
    const had = new Set(rows.map((r) => r.txid));
    if (keys) next.current = { row: (all.find((r) => !had.has(r.txid)) as QueueRow).txid };
    setOpened((o) => ({ ...o, [key]: (o[key] ?? 0) + MORE_ROWS }));
  };
  const fold = (key: string, keys: boolean) => {
    if (keys) next.current = { group: key };
    setOpened((o) => ({ ...o, [key]: 0 }));
  };

  return (
    <div
      className="mm-tw"
      ref={box}
      data-mm-held={drawn === list ? 0 : 1}
      onPointerEnter={() => {
        over.current = true;
        hold();
      }}
      onPointerDown={() => (byMouse.current = true)}
      onPointerLeave={(e) => leave(e.pointerType === "mouse")}
      onPointerOver={(e) => link.point(rowOf(e.target))}
      onFocus={(e) => {
        hold();
        const id = rowOf(e.target);
        if (id) setActive(id);
        if (!over.current || !byMouse.current) link.point(id);
      }}
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget)) return;
        link.point(null);
        if (!over.current) letGo();
      }}
      onKeyDown={onKeyDown}
      onClick={(e) => {
        const on = e.target as Element;
        const id = rowOf(on);
        if (!id) return;
        if (on.closest("[data-mm-act]")) toggle(id);
        else onOpen({ kind: "tx", id }, on.closest("[data-mm-row]") as HTMLElement);
      }}
    >
      <div className="mm-pw">
        {changed ? (
          <button
            type="button"
            className="mm-pill"
            data-mm-show=""
            onClick={(e) => {
              if (e.detail === 0 && stops) next.current = { row: stops };
              setHeld(list);
            }}
          >
            {changed}
          </button>
        ) : null}
        {/* the same words for as long as it stands, so that they are said once and not with every answer */}
        <span className="sr-only" role="status" data-mm-changed="">
          {changed ? "The list has changed. The button before it shows the new one." : ""}
        </span>
      </div>
      <div role="grid" aria-label="Pending transactions by projected block" aria-colcount={8} aria-keyshortcuts="t">
        <div role="row" className="mm-th">
          <span role="columnheader" className="mm-c-id">id</span>
          <span role="columnheader" className="mm-c-wt">weight</span>
          <span role="columnheader" className="mm-c-fee">fee XMR</span>
          <span role="columnheader" className="mm-c-rate">pcn/wt</span>
          <span role="columnheader" className="mm-c-tier">tier</span>
          <span role="columnheader" className="mm-c-io">in/out</span>
          <span role="columnheader" className="mm-c-age">{seenBy(a.seenSource)}</span>
          <span role="columnheader" className="mm-c-act"><span className="sr-only">track</span></span>
        </div>
        {shown.map(({ g, rows, more: rest, folds }) => (
          <div role="rowgroup" key={g.key} data-mm-group={g.key}>
            <div role="row" className="mm-tg">
              <span role="rowheader" aria-colspan={8}>
                <b>{g.name}</b>
                {g.facts.map((f) => (
                  <React.Fragment key={f}> · {f.startsWith("~") || f === "next" ? <em>{f}</em> : f}</React.Fragment>
                ))}
              </span>
            </div>
            {parts(rows).map((part, i) => (
              <div key={i} className="mm-tk" style={{ "--n": part.length } as React.CSSProperties}>
                {part.map((r) => (
                  <Row
                    key={r.txid}
                    id={r.txid}
                    n={numbers.get(r.txid)}
                    weight={r.weight}
                    fee={r.fee}
                    rate={r.rate}
                    tier={r.tier}
                    io={`${r.inputs ?? DASH}/${r.outputs ?? DASH}`}
                    age={r.seen === null ? DASH : fAge(drawn.at - r.seen)}
                    longer={r.longer === true}
                    stop={r.txid === stops}
                    full={r.txid === full}
                  />
                ))}
              </div>
            ))}
            {rest || folds || g.unlisted ? (
              <div role="row" className="mm-tm">
                <span role="gridcell" aria-colspan={8}>
                  {rest ? (
                    <button type="button" data-mm-open={g.key} title={`shows ${Math.min(MORE_ROWS, rest)} more`} onClick={(e) => more(g.key, rows, g.rows, e.detail === 0)}>
                      + {fI(rest)} more{g.name.startsWith("block") ? ` in ${g.name}` : g.name.startsWith("past") ? ` ${g.name}` : ""}
                    </button>
                  ) : null}
                  {folds ? (
                    <button type="button" data-mm-fold={g.key} aria-label={`fold ${g.name}`} onClick={(e) => fold(g.key, e.detail === 0)}>
                      fold
                    </button>
                  ) : null}
                  {g.unlisted ? <span>{fI(g.unlisted)} not listed</span> : null}
                </span>
              </div>
            ) : null}
          </div>
        ))}
      </div>
      <div className="mm-foot">
        <span data-mm-k="range">{rangeWords(a, count)}</span>
        {fees === null ? null : (
          <span data-mm-k="fees">
            <b>{fXMR(fees)}</b> XMR in pending fees
          </span>
        )}
      </div>
      <p className="mm-say" data-mm-k="sentence">
        {sentenceOf(a, seats)}
      </p>
    </div>
  );
});

export interface TableProps extends Omit<GridProps, "list" | "newest" | "met" | "opened" | "setOpened" | "track" | "stop" | "leaveRow" | "full"> {
  /** The newest list the page goes by, or null. */
  list: List | null;
  /** Why there is none. */
  unlisted: string;
  note: string;
  follow: Following;
}

export function Table({ list, unlisted, note, follow, ...rest }: TableProps) {
  const id = React.useId();
  const [opened, setOpened] = React.useState<Readonly<Record<string, number>>>({});
  const newest = React.useRef(list);
  newest.current = list;
  const met = React.useRef<object | null>(null);
  // 1,500 rows are drawn between the field's frames, not in front of them
  const late = React.useDeferredValue(list);
  // without a list its place stays as high as the last one was at this width, before anybody opened more of it
  const box = React.useRef<HTMLDivElement>(null);
  const was = React.useRef([0, 0]);
  const none = !list?.answer.total;
  React.useLayoutEffect(() => {
    const b = box.current;
    if (b && !none && !Object.values(opened).some(Boolean)) was.current = [b.offsetWidth, b.offsetHeight];
  });
  const tall = none && box.current?.offsetWidth === was.current[0] ? was.current[1] : 0;
  return (
    <section className="mm-cell mm-c mm-table" aria-labelledby={id} data-mm-table={list ? "ok" : "none"}>
      <div className="mm-hd">
        <h2 className="mm-t" id={id}>
          pending
        </h2>
        <span className="mm-from" role="group" aria-label="Sources: transactions from the node, groups from the model">
          <Chip src="node" />
          <Chip src="model" />
        </span>
        {/* without rows it keeps its place, and says nothing */}
        <span className="mm-keys" hidden={!list?.answer.total}>
          arrow keys move · Enter opens · t tracks
        </span>
      </div>
      <p className="mm-gs">
        {note ? (
          <span className="mm-note" data-mm-note="">
            {note}
          </span>
        ) : (
          "every pending transaction, by projected block"
        )}
      </p>
      <div className="mm-tb" ref={box} style={tall ? { minHeight: tall } : undefined}>
      {!list ? (
        <p className="mm-fc-words" data-mm-table-words="">
          {unlisted}
        </p>
      ) : list.answer.total === 0 ? (
        <p className="mm-fc-words" data-mm-table-words="">
          nothing pending
        </p>
      ) : (
        <Grid {...rest} list={late?.answer.total ? late : list} newest={newest} met={met} track={follow.track} stop={follow.stop} leaveRow={follow.leaveRow} full={follow.refused?.from === "row" ? follow.refused.id : null} opened={opened} setOpened={setOpened} />
      )}
      </div>
    </section>
  );
}
