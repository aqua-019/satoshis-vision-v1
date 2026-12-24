/**
 * moneromempool/Inspector.tsx — the one panel that says what is known about a block, a
 * projected block or a transaction (MM-4, XMRIRISH-20261222-36).
 *
 * From 1,700 px it is a column of its own, which shows the next block while nothing else
 * is open. From 700 px it lies over the page's right edge, and below that it is a sheet
 * above the site's tab bar. It covers nothing but its own place and does not hold the
 * focus: the page behind it goes on, and can be used. When the focus goes on to something
 * that the panel hides, the panel makes way for it and closes.
 *
 * WHAT IS OPEN IS IN THIS COMPONENT'S MEMORY AND NOWHERE ELSE: not in the address, the
 * title, the history, storage or the console. A reload closes it.
 *
 * It never scrolls anything but itself. An answer that comes while it is open changes
 * figures where they stand.
 */

import * as React from "react";
import type { Following } from "./Lane";
import { reach, type OnOpen, type Open } from "./bits";
import { InspBlock } from "./InspBlock";
import { InspNext } from "./InspNext";
import { InspTx } from "./InspTx";
import type { Facts } from "./Sheet";
import { WEIGHTS_BACK, type Asked } from "./track";

export interface Inspected {
  /** Null: nothing was opened, or it was closed. A new object each time something is. */
  open: Open | null;
  /** What is open is a row of the table, which then holds still. */
  reading: boolean;
  show: OnOpen;
  close: () => void;
}

const PANEL = "[data-mm-insp]";

/** The own record of a transaction is here, and it was in a block by then. */
const readMined = (a: Asked | undefined): boolean => !!a?.got && typeof a.got === "object" && a.got.height !== null;

/** What is open, how it is opened and closed, and where the focus goes then. */
export function useInspected({ look, visit, chain }: Following): Inspected {
  const [open, setOpen] = React.useState<Open | null>(null);
  const [reading, setReading] = React.useState(false);
  /** What was pressed. `pic`: a picture of the column at rest, which is another element by the time the panel is closed. */
  const opener = React.useRef<{ el: HTMLElement; pic?: string } | null>(null);
  const { asked, tx, readWeights } = look;
  const { newest } = chain;
  const known = React.useRef(asked);
  known.current = asked;

  /** One out of a mined block's list of which the page holds nothing: neither how it stood in the pool nor its own record. */
  const [bare, setBare] = React.useState<{ id: string; height: number } | null>(null);
  const block = bare ? look.blocks.get(bare.height) : undefined;
  const weighed = block?.hash ? look.weights.get(block.hash)?.got : undefined;
  React.useEffect(() => {
    // what its block weighs says enough of it, and is waited for while it is on its way (null)
    if (!bare || weighed === null) return;
    // pressed in the moment in which the list came, before the block's sheet could ask for that
    if (weighed === undefined && block?.hash && block.ids && newest !== null && newest - block.height < WEIGHTS_BACK) return readWeights(block);
    setBare(null);
    // the reader may have asked for it meanwhile
    if (typeof weighed !== "object" && !readMined(known.current.get(bare.id))) void tx(bare.id);
  }, [bare, block, weighed, newest, readWeights, tx]);

  const show = React.useCallback<OnOpen>(
    (what, from) => {
      const panel = from.closest<HTMLElement>(PANEL);
      // something opened out of the panel itself leads back to what opened the panel
      if (!panel || panel.dataset.mmInsp === "rest") opener.current = { el: from, pic: panel ? from.dataset.mmPic : undefined };
      setReading(!!from.closest("[data-mm-table]"));
      setOpen({ ...what });
      setBare(null);
      if (what.kind !== "tx") return void visit(null);
      const row = visit(what.id, what.height);
      if (what.height !== undefined && !row && !readMined(known.current.get(what.id))) setBare({ id: what.id, height: what.height });
    },
    [visit],
  );

  /** Set by closing: the focus goes back once the panel is gone. */
  const back = React.useRef(false);
  const close = React.useCallback(() => {
    const at = document.activeElement;
    // a reader who has gone on to something else on the page stays there
    back.current = !at || at === document.body || !!at.closest(PANEL);
    setOpen(null);
    setBare(null);
    setReading(false);
    visit(null);
  }, [visit]);
  React.useLayoutEffect(() => {
    if (open || !back.current) return;
    back.current = false;
    const { el, pic } = opener.current ?? {};
    opener.current = null;
    const to = el?.isConnected ? el : document.querySelector<HTMLElement>((pic && `${PANEL} [data-mm-pic="${pic}"]`) || ".mm-rib [data-stop][tabindex='0']");
    to?.focus({ preventScroll: true });
    if (to?.matches(":focus-visible")) reach(to);
  }, [open]);

  return { open, reading, show, close };
}

const WIDE = "(min-width: 1700px)";
/** Wide enough for a column of its own. */
function useWide(): boolean {
  const [wide, setWide] = React.useState(() => window.matchMedia(WIDE).matches);
  React.useEffect(() => {
    const m = window.matchMedia(WIDE);
    const on = () => setWide(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return wide;
}

/** Tells the panel how much of the page shows, because it is as high as that: the page itself scrolls on a wide screen, and the window on a narrow one. */
function place(el: HTMLElement | null) {
  const page = el?.closest<HTMLElement>("[data-mm-root]");
  if (!el || !page) return;
  const r = page.getBoundingClientRect();
  const top = Math.max(0, r.top);
  const put = (name: string, px: number) => el.style.setProperty(name, `${Math.max(0, Math.round(px))}px`);
  put("--y0", top);
  put("--y1", window.innerHeight - r.bottom);
  // the site's notice about a feed that is down lies over the first lines of the page, and over a sheet that is as high
  const notice = document.querySelector(".degraded-banner")?.getBoundingClientRect().bottom ?? 0;
  put("--y2", notice - top);
  put("--y3", notice);
}

/** With fewer px of it to be seen than the smallest control has, a reader does not see where the focus is. */
const SEEN = 24;
/** Whether the panel hides `el`, all of it or nearly. */
function hides(panel: HTMLElement, el: Element): boolean {
  const p = panel.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  if (r.right <= p.left || r.left >= p.right || r.bottom <= p.top || r.top >= p.bottom) return false;
  const top = Math.max(0, r.top, panel.closest("[data-mm-root]")?.getBoundingClientRect().top ?? 0);
  return p.left - r.left < SEEN && p.top - top < SEEN;
}

const AT_REST: Open = { kind: "next", n: 1 };
const keyOf = (o: Open): string => (o.kind === "tx" ? o.id : o.kind === "block" ? `b${o.height}` : `n${o.n}`);

export function Inspector({ inspected: { open, close }, f }: { inspected: Inspected; f: Facts }) {
  const box = React.useRef<HTMLElement>(null);
  const titleId = React.useId();
  const wide = useWide();
  const shown = open ?? (wide ? AT_REST : null);

  React.useLayoutEffect(() => place(box.current));
  React.useEffect(() => {
    const on = () => place(box.current);
    // the site's header and footer can change their height after the window has changed its own
    const page = document.querySelector("[data-mm-root]");
    const ro = new ResizeObserver(on);
    if (page) ro.observe(page);
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);

  React.useLayoutEffect(() => {
    if (!open || !box.current) return;
    // the same thing opened again is still scrolled to where it was
    box.current.querySelector("[data-mm-body]")?.scrollTo(0, 0);
    box.current.querySelector<HTMLElement>("[data-mm-heading]")?.focus({ preventScroll: true });
  }, [open]);

  const isOpen = open !== null;
  React.useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || e.isComposing || document.querySelector("[role='dialog']")) return;
      // in the site's header or footer it is theirs: a menu may be open there
      const at = e.target as Element;
      if (at !== document.body && !at.closest("[data-mm-root]")) return;
      e.preventDefault();
      close();
    };
    // by keyboard only, and once the browser and the page have scrolled to it
    // D0699-EXEMPT: one deferred look after a focus has moved, not a loop
    const onFocus = ({ target }: FocusEvent) =>
      requestAnimationFrame(() => {
        const el = target as Element;
        const panel = box.current;
        if (panel && el === document.activeElement && el.matches("[data-mm-root] :focus-visible") && !panel.contains(el) && hides(panel, el)) close();
      });
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocus);
    };
  }, [isOpen, close]);

  if (!shown) return null;
  const key = keyOf(shown);
  const common = { f, titleId };
  return (
    <aside className="mm-insp" ref={box} aria-labelledby={titleId} data-mm-insp={open ? open.kind : "rest"}>
      {shown.kind === "tx" ? (
        <InspTx key={key} id={shown.id} from={shown.height} {...common} onClose={close} />
      ) : shown.kind === "block" ? (
        <InspBlock key={key} height={shown.height} {...common} onClose={close} />
      ) : (
        <InspNext key={key} n={shown.n} {...common} onClose={open ? close : null} />
      )}
    </aside>
  );
}
