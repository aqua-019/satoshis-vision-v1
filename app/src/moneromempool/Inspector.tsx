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
 * AN OPEN BLOCK STANDS IN THE ADDRESS, by `address.ts`'s rules, and the back button closes
 * it. Anything else that is open is in this component's memory and nowhere else: not in the
 * address, the title, the history, storage or the console. A reload closes it. The address is
 * written past the site's router: for the site it is one page, whatever is open in it.
 * `⌘K` hands over in memory what it wants opened (`wanted` in `routes/shell.ts`).
 *
 * What an address names is opened as if it was pressed, and what the page does not hold of it
 * is asked for at once, because the address has named it already. The static page knows of no
 * address, so that is opened once the browser has taken it over, before anything is painted anew.
 *
 * It never scrolls anything but itself. An answer that comes while it is open changes
 * figures where they stand.
 */

import * as React from "react";
import { useLocation } from "react-router-dom";
import { isMempool, wanted } from "@/routes/shell";
import type { Following } from "./Lane";
import { addressOf, isNamed, namedIn, stepsTo, type Named } from "./address";
import { reach, topOf, type OnOpen, type Open } from "./bits";
import { InspBlock } from "./InspBlock";
import { InspNext } from "./InspNext";
import { InspTx } from "./InspTx";
import type { Facts } from "./Sheet";
import { FIND_WORDS, READ_FAILED, WEIGHTS_BACK, droppedWords, type Asked } from "./track";

export interface Inspected {
  /** Null: nothing was opened, or it was closed. A new object each time something is. */
  open: Open | null;
  /** An id out of the address of which the page holds nothing. `words`: what the node said of it as a block's hash, or null as long as it has not. */
  sought: { id: string; words: string | null } | null;
  /** Asks the node for such an id, once more. */
  seek: (id: string) => void;
  /** What is open is a row of the table, which then holds still. */
  reading: boolean;
  show: OnOpen;
  close: () => void;
}

const PANEL = "[data-mm-insp]";
/** In the history's state, beside what the site's router keeps there: the page added this entry when a block was opened. */
const MARK = "mmBlock";
/** The address is this page's. A reader who leaves has that of the next page at once, and this one is still there, hidden, until the script of that one has come. */
const ours = (): boolean => isMempool(window.location.pathname);

/** The own record of a transaction is here, and it was in a block by then. */
const readMined = (a: Asked | undefined): boolean => !!a?.got && typeof a.got === "object" && a.got.height !== null;

/** What is open, how it is opened and closed, what the address says of it, and where the focus goes then. */
export function useInspected({ look, visit, chain }: Following): Inspected {
  const [open, setOpen] = React.useState<Open | null>(null);
  const [reading, setReading] = React.useState(false);
  const [sought, setSought] = React.useState<Inspected["sought"]>(null);
  /** `open`, from the moment on in which it is set. */
  const current = React.useRef(open);
  const put = React.useCallback((what: Open | null) => {
    current.current = what;
    setOpen(what);
    setSought(null);
  }, []);
  /** What was pressed. `pic`: a picture of the column at rest, which is another element by the time the panel is closed. */
  const opener = React.useRef<{ el: HTMLElement; pic?: string } | null>(null);
  const { asked, tx, block: readBlock, readWeights } = look;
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
      put({ ...what });
      setBare(null);
      if (what.kind !== "tx") return void visit(null);
      const row = visit(what.id, what.height);
      if (what.height !== undefined && !row && !readMined(known.current.get(what.id))) setBare({ id: what.id, height: what.height });
    },
    [visit, put],
  );

  /** Set by closing: the focus goes back once the panel is gone. */
  const back = React.useRef(false);
  const close = React.useCallback(() => {
    const at = document.activeElement;
    // a reader who has gone on to something else on the page stays there
    back.current = !at || at === document.body || !!at.closest(PANEL);
    put(null);
    setBare(null);
    setReading(false);
    visit(null);
  }, [visit, put]);
  React.useLayoutEffect(() => {
    if (open || !back.current) return;
    back.current = false;
    const { el, pic } = opener.current ?? {};
    opener.current = null;
    const to = el?.isConnected ? el : document.querySelector<HTMLElement>((pic && `${PANEL} [data-mm-pic="${pic}"]`) || ".mm-rib [data-stop][tabindex='0']");
    to?.focus({ preventScroll: true });
    if (to?.matches(":focus-visible")) reach(to);
  }, [open]);

  /** An id out of the address is asked for as find does it: as a transaction, and then as the hash of a block. */
  const seek = React.useCallback(
    (id: string) => {
      if (visit(id)) return;
      setSought({ id, words: null });
      void tx(id);
    },
    [visit, tx],
  );
  const said = sought && sought.words === null ? asked.get(sought.id) : undefined;
  const unknown = sought && said?.got === "none" && !said.busy ? sought.id : null;
  React.useEffect(() => {
    if (!unknown) return;
    // the pool's list may have come meanwhile, with it
    if (visit(unknown)) return setSought(null);
    void readBlock(unknown).then(({ got }) => {
      if (current.current?.kind !== "tx" || current.current.id !== unknown) return;
      const words = got === "none" ? FIND_WORDS.none : got === "failed" ? READ_FAILED : got.dropped ? droppedWords(got.height) : null;
      if (typeof got === "string" || words) return setSought({ id: unknown, words });
      // it was the block that the address meant. That is said there by `settle`: the reader may have gone to another page by now
      put({ kind: "block", height: got.height, hash: unknown });
      visit(null);
    });
  }, [unknown, visit, readBlock, put]);
  /** Opens what was named outside the page: in its address, or in `⌘K`. */
  const enter = React.useCallback(
    (is: NonNullable<Named>) => {
      const at = document.activeElement;
      if (!current.current) opener.current = at instanceof HTMLElement && at.closest("[data-mm-root]") ? { el: at } : null;
      setReading(false);
      setBare(null);
      put(is);
      if (is.kind === "tx") seek(is.id);
      else visit(null);
    },
    [put, seek, visit],
  );
  /** What `⌘K` wants opened, once. */
  const take = React.useCallback((): boolean => {
    const { what } = wanted;
    wanted.what = null;
    if (what) enter(what);
    return !!what;
  }, [enter]);
  React.useEffect(() => {
    wanted.take = take;
    return () => {
      wanted.take = null;
    };
  }, [take]);
  /** What came with the page has been opened. React runs this again when the page is shown after it was hidden, and by then the reader may have opened something else. */
  const came = React.useRef(false);
  React.useLayoutEffect(() => {
    if (came.current) return;
    came.current = true;
    const is = namedIn(window.location);
    if (take() || !is) return;
    // what the site has heard before the browser took the static page over comes with the next render, and says whether anything must be asked
    if (newest === null) React.startTransition(() => enter(is));
    else enter(is);
  }, [take, enter, newest]);

  /** What the address named when it was last looked at. */
  const named = React.useRef<Named>(null);
  /** One entry back is on its way. */
  const going = React.useRef(false);
  /** The address is made to say what is open, here and nowhere else: in an effect, so only while the page is shown. */
  const settle = React.useCallback(() => {
    // the browser is not there yet: `popstate` goes on from there
    if (going.current || !ours()) return;
    const { history, location } = window;
    const what = current.current;
    const height = what?.kind === "block" ? what.height : null;
    for (const step of stepsTo(namedIn(location), history.state?.[MARK] === 1, what)) {
      if (step === "back") {
        going.current = true;
        history.back();
      } else if (step === "add") history.pushState({ ...history.state, idx: (history.state?.idx ?? 0) + 1, [MARK]: 1 }, "", addressOf(location, height));
      else history.replaceState(history.state, "", addressOf(location, step === "set" ? height : null));
    }
    named.current = namedIn(location);
  }, []);
  React.useEffect(settle, [open, settle]);
  /** The address is another one, and not by this page: what it names now is opened, and what it does not name any more is closed. */
  const arrive = React.useCallback(
    (e?: PopStateEvent) => {
      // a step to another page: this one goes
      if (!ours()) return;
      if (going.current) {
        if (!e) return;
        going.current = false;
        return settle();
      }
      const [was, is, what] = [named.current, namedIn(window.location), current.current];
      named.current = is;
      if (take()) return;
      if (!is) return isNamed(was, what) ? close() : undefined;
      if (!isNamed(is, what)) enter(is);
    },
    [settle, close, take, enter],
  );
  React.useEffect(() => {
    window.addEventListener("popstate", arrive);
    return () => window.removeEventListener("popstate", arrive);
  }, [arrive]);
  // a link inside the site changes the address without that event
  const at = useLocation();
  React.useEffect(() => arrive(), [at, arrive]);

  return { open, reading, sought, seek, show, close };
}

const WIDE = "(min-width: 1700px)";
const onWide = (tell: () => void) => {
  const m = window.matchMedia(WIDE);
  m.addEventListener("change", tell);
  return () => m.removeEventListener("change", tell);
};
/** Wide enough for a column of its own. The static page has that column at any width, and the stylesheet hides it on a narrower one. */
const useWide = (): boolean =>
  React.useSyncExternalStore(
    onWide,
    () => window.matchMedia(WIDE).matches,
    () => true,
  );

/** Tells the panel how much of the page shows, because it is as high as that: the page itself scrolls on a wide screen, and the window on a narrow one. */
function place(el: HTMLElement | null) {
  const page = el?.closest<HTMLElement>("[data-mm-root]");
  if (!el || !page) return;
  const top = topOf(page);
  const put = (name: string, px: number) => el.style.setProperty(name, `${Math.max(0, Math.round(px))}px`);
  put("--y0", top);
  put("--y1", window.innerHeight - page.getBoundingClientRect().bottom);
  // The site's notice about a feed that is down lies over the first lines of the page, and over a sheet that is as high. Where it
  // ends while the header's row is there: the stylesheet moves both with the row.
  const bar = document.querySelector<HTMLElement>(".degraded-banner");
  const notice = bar ? bar.parentElement!.getBoundingClientRect().top + bar.offsetTop + bar.offsetHeight : 0;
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
  return p.left - r.left < SEEN && p.top - Math.max(r.top, topOf(panel.closest("[data-mm-root]")!)) < SEEN;
}

const AT_REST: Open = { kind: "next", n: 1 };
const keyOf = (o: Open): string => (o.kind === "tx" ? o.id : o.kind === "block" ? `b${o.height}` : `n${o.n}`);

export function Inspector({ inspected: { open, sought, seek, close }, f }: { inspected: Inspected; f: Facts }) {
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
        <InspTx key={key} id={shown.id} from={shown.height} sought={sought} onSeek={seek} {...common} onClose={close} />
      ) : shown.kind === "block" ? (
        <InspBlock key={key} height={shown.height} {...common} onClose={close} />
      ) : (
        <InspNext key={key} n={shown.n} {...common} onClose={open ? close : null} />
      )}
    </aside>
  );
}
