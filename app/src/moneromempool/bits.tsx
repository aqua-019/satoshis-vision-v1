/**
 * moneromempool/bits.tsx — what more than one cell of the page uses: the small marks, how the page is scrolled, and how
 * things are opened, stepped through and copied.
 */

import * as React from "react";
import { MOSAIC_COLS, type Shape, type Tile } from "./insp";
import { DASH, tierRank, type Src, type TierLabel } from "./model";
import type { Mark } from "./who";

/**
 * What the inspector can show. `height` of a transaction: the mined block whose list it was picked from. `hash`: the id
 * in the address that turned out to be this block's. `n`: the projected block, 1 to 8.
 */
export type Open = { kind: "tx"; id: string; height?: number } | { kind: "block"; height: number; hash?: string } | { kind: "next"; n: number };
/** `from`: what was pressed. The focus goes back to it. */
export type OnOpen = (what: Open, from: HTMLElement) => void;

/** Where a figure came from. */
export function Chip({ src }: { src: Src }) {
  return (
    <span className="mm-pv" data-src={src}>
      <i aria-hidden="true" />
      {src}
    </span>
  );
}

/**
 * Scrolls the page: its own scroller on a wide screen, the window on a narrow one. Only one of the two can move.
 *
 * NEVER BY `scrollIntoView`. That moves every box around the page as well, and those hide what they cut off:
 * the site's header was pushed out of view for good, because no reader can scroll them back.
 */
export function scrollPage(page: HTMLElement, by: number) {
  page.scrollBy(0, by);
  window.scrollBy(0, by);
}

/** After a click the reader waits for a change: until it is drawn, and this long after, what is under it may move. ms. */
const OWN_MS = 400;

/**
 * What is read stays where it is when something above it changes its height: the first row has more to say, or the
 * table has more rows. The page is scrolled by as much as the cell in the middle of the window was moved.
 *
 * The page does this alone. A browser's own scroll anchoring is off at every width (`.mm` in the stylesheet), because it
 * holds on to what is first in view and not to what is read: to the end of the table while the nodes are in the middle,
 * or to `+ 10 more`, and then the rows it brings are out of sight. And Chromium 148 lets go of the page when an answer
 * replaces every row of the table. Only while the table is read it holds itself (`useStill` in Table.tsx).
 */
export function useSteady(main: React.RefObject<HTMLElement>) {
  React.useLayoutEffect(() => {
    const el = main.current;
    const page = el?.closest<HTMLElement>("[data-mm-root]");
    if (!el || !page) return;
    const cells = [...el.querySelectorAll(".mm-c")];
    const top = (e: Element) => e.getBoundingClientRect().top;
    const tops = () => cells.map((c) => top(c) - top(el));
    const scrolled = () => page.scrollTop + window.scrollY;
    /** By the table: that is its sign. */
    const held = () => page.style.overflowAnchor === "none";
    let was = tops();
    let high = el.offsetHeight;
    let y = scrolled();
    /** What the last correction was off by, because the page scrolls by whole pixels: the next one makes up for it. */
    let off = 0;
    let clicked = -OWN_MS;
    const onScroll = () => {
      // not once the page has another height that is not dealt with yet: by then it can have gone back by itself
      if (el.offsetHeight !== high || scrolled() === y) return;
      y = scrolled();
      off = 0;
    };
    const onClick = () => {
      // from when it is drawn: that alone can take longer
      clicked = Infinity;
      // D0699-EXEMPT: double-rAF after a click, ends on its own
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          clicked = performance.now();
        }),
      );
    };
    const ro = new ResizeObserver(() => {
      const now = tops();
      // a page that is now too short for where it was scrolled to has gone back by itself, by a part of it or by all
      const back = Math.min(0, scrolled() - y);
      const middle = window.innerHeight / 2 - top(el) - back;
      const i = was.filter((t) => t <= middle).length - 1;
      const moved = i < 0 ? 0 : now[i] - was[i];
      was = now;
      high = el.offsetHeight;
      if (moved && y > 0 && !held() && performance.now() - clicked > OWN_MS) {
        const by = moved < 0 ? Math.min(0, moved + off - back) : moved + off;
        const from = scrolled();
        scrollPage(page, by);
        off = by - (scrolled() - from);
        // more than that is the end of the page
        if (Math.abs(off) >= 1) off = 0;
      }
      y = scrolled();
    });
    for (const row of [el, ...el.children]) ro.observe(row);
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    page.addEventListener("click", onClick, true);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll, { capture: true });
      page.removeEventListener("click", onClick, true);
    };
  }, [main]);
}

/** Where in the window the page begins to show: at its own top, or under the site's header when it has scrolled past that. */
export const topOf = (page: Element): number =>
  Math.max(page.getBoundingClientRect().top, document.querySelector(".n-head")!.getBoundingClientRect().bottom);

/** Scrolls the page until `el` is well in view, or until it is in the middle. On a phone the bar covers the last 60 px. */
export function bring(el: HTMLElement, middle = false) {
  const page = el.closest<HTMLElement>("[data-mm-root]");
  if (!page) return;
  const p = page.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const above = r.top - topOf(page);
  const below = r.bottom - Math.min(p.bottom, window.innerHeight);
  scrollPage(page, middle ? (above + below) / 2 : Math.min(above - 20, 0) || Math.max(below + 64, 0));
}

/** The same for what may stand in the ribbon, which scrolls sideways. */
export function reach(el: HTMLElement) {
  const rib = el.closest<HTMLElement>(".mm-rib");
  if (rib) {
    const r = rib.getBoundingClientRect();
    const s = el.getBoundingClientRect();
    rib.scrollBy(Math.min(s.left - r.left - 8, 0) || Math.max(s.right - r.right + 8, 0), 0);
  }
  bring(el);
}

/** A fee tier: its colour as a swatch and its name in ink, because two of the four colours are too dark to read as text. */
export function Tier({ tier }: { tier: TierLabel | null }) {
  return tier === null ? (
    <span>{DASH}</span>
  ) : (
    <span className="mm-tier" data-tier={tierRank(tier)}>
      <i aria-hidden="true" />
      {tier}
    </span>
  );
}

/** How sure the name of a miner is. The four differ in shape, not only in colour, and the words beside them say the same. */
export function Pip({ mark }: { mark: Mark }) {
  return (
    <svg className="mm-pip" data-mark={mark} viewBox="0 0 14 14" width="14" height="14" aria-hidden="true">
      {mark === "claim" ? <path className="mm-half" d="M7 1.5a5.5 5.5 0 0 0 0 11z" /> : null}
      <circle cx="7" cy="7" r="5.5" />
      {mark === "proof" ? <path d="M4.2 7.2l2 2 3.6-4.2" /> : null}
    </svg>
  );
}

/* ── the keyboard ──────────────────────────────────────────────────────── */

/** Where an arrow key, Home or End leads from place `i` of `n`; undefined for any other key. */
export function stepOf(key: string, i: number, n: number): number | undefined {
  const to = ({ ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 } as Record<string, number | undefined>)[key];
  return to === undefined ? undefined : Math.max(0, Math.min(n - 1, to));
}

const UPWARDS: Record<string, string | undefined> = { ArrowUp: "ArrowRight", ArrowDown: "ArrowLeft" };

/**
 * A row of buttons that is one stop for the Tab key: the arrow keys, Home and End move between them. Each button has its
 * key in `data-stop`; `keys` are those there are, in order. `reached`: what to do once one has the focus.
 */
export function useRoving(keys: readonly string[], reached: (el: HTMLElement) => void) {
  const [active, setActive] = React.useState<string | null>(null);
  const stop = active !== null && keys.includes(active) ? active : keys[0];
  return {
    tab: (key: string): 0 | -1 => (key === stop ? 0 : -1),
    on: {
      onFocus(e: React.FocusEvent<HTMLElement>) {
        const { stop: key } = (e.target as HTMLElement).dataset;
        if (key) setActive(key);
      },
      onKeyDown(e: React.KeyboardEvent<HTMLElement>) {
        const { stop: key } = (e.target as HTMLElement).dataset;
        if (!key || e.ctrlKey || e.metaKey || e.altKey) return;
        const to = stepOf(e.key, keys.indexOf(key), keys.length);
        if (to === undefined) return;
        e.preventDefault();
        const el = e.currentTarget.querySelector<HTMLElement>(`[data-stop="${keys[to]}"]`);
        el?.focus({ preventScroll: true });
        if (el) reached(el);
      },
    },
  };
}

/**
 * One button over a picture whose parts are too small or too many to be buttons: the arrow keys, Home and End step
 * through them, and Enter opens the one that is stood at.
 *
 * `ids`: the parts, in order. `at`: shows which one is stood at, null for none, and returns its words. `said` is those
 * words, for a status line. `press`: a click, with the part under the pointer. `latest`: the keys start at the last part
 * and not at the first. Without `open` it is a slider: there the up arrow leads on, and the down arrow back.
 */
export function useSteps(ids: () => readonly string[], at: (id: string | null) => string, open?: (id: string, from: HTMLElement) => void, latest = false) {
  const [said, setSaid] = React.useState("");
  /** The part it stood at last, and its place: another one can have that place by now. */
  const cur = React.useRef<{ id: string; i: number } | null>(null);
  const go = (i: number, all: readonly string[]) => {
    cur.current = i < all.length ? { id: all[i], i } : null;
    setSaid(cur.current ? at(cur.current.id) : "");
  };
  const place = (all: readonly string[]) => {
    const i = cur.current ? all.indexOf(cur.current.id) : -1;
    return i >= 0 ? i : cur.current ? Math.min(cur.current.i, all.length - 1) : latest ? all.length : -1;
  };
  return {
    said,
    press(e: React.MouseEvent<HTMLElement>, pointed: string | undefined) {
      // no pointer made this click
      const id = e.detail === 0 ? cur.current?.id : pointed;
      if (!id) return;
      // the keys go on from what was opened, however it was opened
      cur.current = { id, i: ids().indexOf(id) };
      open?.(id, e.currentTarget);
    },
    on: {
      onFocus(e: React.FocusEvent<HTMLElement>) {
        const all = ids();
        if (e.currentTarget.matches(":focus-visible") && all.length) go(Math.max(0, Math.min(all.length - 1, place(all))), all);
      },
      onBlur() {
        setSaid("");
        at(null);
      },
      onKeyDown(e: React.KeyboardEvent<HTMLElement>) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const all = ids();
        const to = stepOf((!open && UPWARDS[e.key]) || e.key, place(all), all.length);
        if (to === undefined) return;
        e.preventDefault();
        if (all.length) go(to, all);
      },
    },
  };
}

/* ── a picture made of boxes ───────────────────────────────────────────── */

const NO_TILES: readonly Tile[] = [];
const NO_SHAPES: readonly Shape[] = [];
const pathOf = (s: Shape): string => `M${s.at.map(([x, y]) => `${+x.toFixed(4)} ${+y.toFixed(4)}`).join("L")}Z`;

/**
 * One box or one shape per transaction, in its fee tier's colour. A click, a tap or Enter on one opens it, and the line
 * under the picture says what the one that is pointed at is. They are elements, so nothing has to be drawn again at
 * another size, and none is a button of its own, because most are far too small to be one.
 */
export function Picture({ name, label, tiles = NO_TILES, shapes = NO_SHAPES, tracked, words, onOpen, className, hint, height, children }: {
  /** For `data-mm-pic`. */
  name: string;
  label: string;
  tiles?: readonly Tile[];
  shapes?: readonly Shape[];
  tracked: { has(id: string): boolean };
  words: (id: string) => string;
  onOpen: OnOpen;
  className: string;
  /** What the line says while nothing is pointed at. */
  hint: string;
  /** The mined block it is of. */
  height?: number;
  children?: React.ReactNode;
}) {
  const [on, setOn] = React.useState<string | null>(null);
  const ids = React.useMemo(() => [...tiles, ...shapes].map((t) => t.id), [tiles, shapes]);
  const steps = useSteps(
    () => ids,
    (id) => {
      setOn(id);
      return id === null ? "" : words(id);
    },
    (id, el) => onOpen({ kind: "tx", id, height }, el),
  );
  const under = (e: { target: EventTarget }): string | undefined => (e.target as HTMLElement).closest<HTMLElement>("[data-id]")?.dataset.id;
  const at = on !== null && ids.includes(on) ? on : null;
  return (
    <>
      <button
        type="button"
        className={`mm-pic ${className}`}
        data-mm-pic={name}
        aria-label={label}
        {...steps.on}
        onPointerOver={(e) => setOn(under(e) ?? null)}
        onPointerLeave={(e) => {
          if (e.pointerType !== "touch") setOn(null);
        }}
        onClick={(e) => steps.press(e, under(e))}
      >
        {children}
        {shapes.length ? (
          <svg viewBox={`0 0 ${MOSAIC_COLS} 1`} preserveAspectRatio="none" aria-hidden="true">
            {shapes.map((s) => (
              <path key={s.id} data-id={s.id} data-tier={s.rank ?? "none"} data-tracked={tracked.has(s.id) ? 1 : undefined} data-on={s.id === at ? 1 : undefined} d={pathOf(s)} />
            ))}
            {/* an outline over all of them, because a later shape would lie over half of it */}
            {shapes.map((s) => (s.id === at || tracked.has(s.id) ? <path key={s.id} className="mm-ol" data-on={s.id === at ? 1 : undefined} d={pathOf(s)} /> : null))}
          </svg>
        ) : null}
        {tiles.map((t) => (
          <i
            key={t.id}
            data-id={t.id}
            data-tier={t.rank ?? "none"}
            data-on={t.id === at ? 1 : undefined}
            data-tracked={tracked.has(t.id) ? 1 : undefined}
            style={{ left: `${t.x * 100}%`, top: `${t.y * 100}%`, width: `${t.w * 100}%`, height: `${t.h * 100}%` }}
          >
            {t.name}
          </i>
        ))}
      </button>
      <p className="mm-pt" data-mm-point={name}>
        {at === null ? hint : words(at)}
      </p>
      <span className="sr-only" role="status">
        {steps.said}
      </span>
    </>
  );
}

/* ── copying ───────────────────────────────────────────────────────────── */

/**
 * Writes `text()` to the clipboard, which is only made when it is pressed. `done` and `refused` are said in its place:
 * a browser can refuse.
 */
export function Copy({ text, label = "copy", what, done = "copied", refused = "the browser refused", className = "mm-btn", name, say }: {
  text: () => string;
  label?: string;
  /** What is copied, for a label that does not say it. */
  what?: string;
  done?: string;
  refused?: string;
  className?: string;
  /** For `data-mm-copy`. */
  name: string;
  /** Reads it out in a line that many of them share. Without it this one has its own. */
  say?: (words: string) => void;
}) {
  const [said, setSaid] = React.useState<{ ok: boolean } | null>(null);
  const tell = (ok: boolean) => {
    setSaid({ ok });
    say?.(`${label} ${what}: ${ok ? done : refused}`);
  };
  React.useEffect(() => {
    if (!said) return;
    const t = window.setTimeout(() => setSaid((s) => (s === said ? null : s)), 4_000);
    return () => clearTimeout(t);
  }, [said]);
  return (
    <span className="mm-cp">
      <button
        type="button"
        className={className}
        data-mm-copy={name}
        aria-label={what ? `${label} ${what}` : undefined}
        onClick={() => {
          const write = async () => navigator.clipboard.writeText(text());
          write().then(
            () => tell(true),
            () => tell(false),
          );
        }}
      >
        {label}
      </button>
      <span className="mm-cs" role={say ? undefined : "status"} data-ok={said ? Number(said.ok) : undefined} data-mm-copied={name}>
        {said ? (said.ok ? done : refused) : ""}
      </span>
    </span>
  );
}
