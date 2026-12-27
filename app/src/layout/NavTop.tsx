/**
 * layout/NavTop.tsx: the header. The mark leads Home, five words lead to the
 * first page of each list, and under them stands a row with the pages of one
 * word. "All pages" opens the map (nav/AllPages.tsx). Up to 900 px the words
 * stand in a bar at the foot of the window, and the row is there to be swiped.
 *
 * The row is that of the open page. A word that is pointed at for a moment, or
 * that the keyboard comes to, shows its own pages there instead, until a moment
 * after the header is left. Nothing opens over the page.
 *
 * Words and row are links, and they stand in the static page as they do here.
 * There "All pages" leads to the list in the foot. `--head` and `--bar` on the
 * root say how high the header and the bar are (styles-nav.css).
 */

import * as React from "react";
import { flushSync } from "react-dom";
import { Link, useLocation } from "react-router-dom";

import { ChromeStatus } from "@/design/ChromeStatus";
import { HOME, NAV_IA, pageAt, wordOf, type IaSection } from "@/nav/ia";
import { SIMULATORS } from "@/nav/simulators";
import { MAP, useMapKey } from "@/nav/useMapKey";
import { callOff, cameFor, forget, mayFetchAhead, POINT_MS, reloadOnce } from "@/nav/usePrefetch";
import { shellFor } from "@/routes/shell";
import { R } from "../../scripts/routes.mjs";

const LEAVE_MS = 260;

/** For each word how far its row is moved to the right, in pixels, so that it hangs under it. verify-nav holds them to that. */
const UNDER: Record<string, number> = { live: 174, learn: 233, explore: 302, updates: 385, part: 474 };

/** The sign of each word in the bar. */
const SIGNS: Record<string, string> = {
  live: "M3 12h4l3-8 4 16 3-8h4",
  learn: "M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14",
  explore: "M21 12a9 9 0 11-18 0 9 9 0 0118 0zM15.5 8.5l-2 5-5 2 2-5z",
  updates: "M12 21V8M12 12c-5 0-7-3-7-7 5 0 7 3 7 7zM12 9c0-3 2-5 6-5 0 4-2 6-6 6",
  part: "M7 11V7a2 2 0 014 0v5m0-6a2 2 0 014 0v6m0-4a2 2 0 014 0v6a6 6 0 01-6 6h-2c-3 0-4-1-6-4l-3-4a2 2 0 013-2l2 2",
};

/** `useLayoutEffect` warns on the server, which runs this for the static pages. */
const useIsoLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

const colour = (c: string) => ({ "--c": c }) as React.CSSProperties;

/** One promise, kept when it fails too: some browsers do not ask a second time for a script that failed, and Vite's helper not for
 *  a stylesheet. */
let map: Promise<typeof import("@/nav/AllPages")> | undefined;
const loadMap = () => (map ??= import("@/nav/AllPages"));
const mapAhead = () => void (mayFetchAhead() && loadMap().then((m) => m.warm(), () => {}));

export function NavTop() {
  const { pathname, search, hash } = useLocation();
  const here = pageAt(pathname, search);
  const own = wordOf(here);
  const { rolls } = shellFor(pathname);
  const hue = colour((here ?? HOME).hue);
  const head = React.useRef<HTMLElement>(null);

  // The word that was asked for by pointing or by keyboard, as long as the page is the same.
  const [last, ask] = React.useState<{ word: IaSection; at: typeof here } | null>(null);
  const asked = last && last.at === here ? last.word : undefined;
  const shown = asked ?? own;
  const timer = React.useRef(0);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const later = (word: IaSection | null, ms: number) => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      // a row that the keyboard is in stays
      if (!head.current!.querySelector(".n-row :focus-visible")) ask(word && { word, at: here });
    }, ms);
  };

  const settle = useRoll(head, pathname + hash, rolls, asked !== undefined);

  // Where the row is wider than the window, the open page is brought to its middle.
  useIsoLayoutEffect(() => {
    const row = head.current!.querySelector<HTMLElement>(".n-row");
    const open = row?.querySelector<HTMLElement>("[aria-current]");
    if (row && open) row.scrollLeft = open.offsetLeft - (row.clientWidth - open.offsetWidth) / 2;
  }, [here, shown]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const at = e.target as HTMLElement;
    const line = at.closest(".n-words, .n-row");
    if (!line || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const links = [...line.querySelectorAll("a")];
    const n = links.indexOf(at as HTMLAnchorElement);
    const inRow = line.matches(".n-row");
    const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? links.length - 1 : 0;
    let to: HTMLElement | null | undefined;
    if (by) {
      to = links[(n + by) % links.length];
    } else if (inRow) {
      if (e.key === "Escape" || e.key === "ArrowUp") to = head.current!.querySelectorAll("a")[1 + NAV_IA.indexOf(shown!)];
    } else if (e.key === "ArrowDown") {
      flushSync(() => ask({ word: NAV_IA[n]!, at: here }));
      const row = head.current!.querySelector(".n-row")!;
      to = row.querySelector<HTMLElement>("[aria-current]") ?? row.querySelector("a");
    }
    if (!to) return;
    e.preventDefault();
    to.focus();
  };

  // The map's script comes with the first press, or when its button is pointed at. If it cannot be had but the site answers, the
  // page is loaded anew and tries once by itself. Where that fails, or the site does not answer, the page stays until the next press.
  // Whoever presses something else before the map is there goes on without it, and the new load is stopped before that begins.
  const [mapOpen, setMapOpen] = useMapKey();
  const [AllPages, setAllPages] = React.useState<Awaited<ReturnType<typeof loadMap>>["AllPages"] | null>(null);
  const button = React.useRef<HTMLButtonElement>(null);
  const hold = React.useRef<HTMLInputElement | null>(null);
  const press = () => {
    // Safari on a phone brings its keyboard only for a focus that is given within the press, and the script comes after that. So a
    // field that nobody sees takes the focus now, and the map's own takes it over.
    if (!AllPages && matchMedia("(pointer: coarse)").matches) {
      hold.current ??= document.body.appendChild(Object.assign(document.createElement("input"), { className: "n-hold", ariaLabel: "Where to?" }));
      hold.current.focus({ preventScroll: true });
    }
    setMapOpen(true);
  };
  React.useEffect(() => {
    // the map's effects ran before this one, so its field has the focus; or the map could not be had
    if (!hold.current || (mapOpen && !AllPages)) return;
    if (document.activeElement === hold.current) button.current!.focus({ preventScroll: true });
    hold.current.remove();
    hold.current = null;
  }, [mapOpen, AllPages]);
  // A layout effect, because it has to end in the very moment in which the map is there: a press that comes then is one in the map.
  useIsoLayoutEffect(() => {
    if (!mapOpen || AllPages) return;
    let wanted = true;
    let anew = false;
    const goOn = () => flushSync(() => setMapOpen(false));
    window.addEventListener("click", goOn, true);
    loadMap().then(
      (m) => {
        forget(MAP);
        if (wanted) setAllPages(() => m.AllPages);
      },
      async () => {
        const again = cameFor(MAP);
        forget(MAP);
        const answers = !again && (await fetch("/robots.txt", { cache: "no-store" }).then((r) => r.ok, () => false)); // its smallest file
        if (!wanted) return;
        anew = answers && reloadOnce(MAP);
        if (!anew) setMapOpen(false);
      },
    );
    return () => {
      wanted = false;
      window.removeEventListener("click", goOn, true);
      if (anew) callOff();
    };
  }, [mapOpen, AllPages, setMapOpen]);

  const running = new URLSearchParams(search).get("p") || SIMULATORS[0]!.id;
  const simulator = pathname === R.LEARN_SIM && shown === own ? SIMULATORS.find((x) => x.id === running) : undefined;

  return (
    <>
      <header
        ref={head}
        className={`n-head${rolls ? " is-rolling" : ""}${own ? "" : " is-bare"}`}
        style={hue}
        onPointerEnter={() => clearTimeout(timer.current)}
        onPointerLeave={() => later(null, LEAVE_MS)}
        onFocus={settle}
        onBlur={(e) => {
          settle();
          if (!e.currentTarget.contains(e.relatedTarget)) later(null, LEAVE_MS);
        }}
        onKeyDown={onKeyDown}
      >
        <div className="n-top">
          <Link to={R.HOME} className="n-mark" aria-label="XMR.IRISH, home">
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <path d="M20 18c-5-9-15-5-11 2 2 3 7 2 11-2zM22 20c9-5 5-15-2-11-3 2-2 7 2 11zM20 22c5 9 15 5 11-2-2-3-7-2-11 2zM18 20c-9 5-5 15 2 11 3-2 2-7-2-11zM21 23c1 6 3 10 7 13" />
              <circle cx="20" cy="20" r="2.6" />
            </svg>
            XMR.IRISH
          </Link>
          <nav className="n-words" aria-label="Site">
            {NAV_IA.map((s) => (
              <Link
                key={s.key}
                to={s.path}
                aria-current={s === own ? "true" : undefined}
                className={s === shown ? "is-shown" : undefined}
                onPointerEnter={(e) => void (e.pointerType !== "touch" && later(s, POINT_MS))}
                onPointerLeave={() => clearTimeout(timer.current)}
                onFocus={(e) => void (e.currentTarget.matches(":focus-visible") && ask({ word: s, at: here }))}
              >
                {s.label}
              </Link>
            ))}
          </nav>
          <ChromeStatus />
          <button
            ref={button}
            type="button"
            className="n-btn n-all"
            aria-haspopup="dialog"
            onPointerEnter={() => void (timer.current = window.setTimeout(mapAhead, POINT_MS))}
            onPointerLeave={() => clearTimeout(timer.current)}
            onFocus={() => ask(null)}
            onClick={press}
          >
            All pages <kbd aria-hidden="true">⌘K</kbd>
          </button>
          <noscript>
            <a className="n-btn n-all" href="#pages">All pages</a>
          </noscript>
        </div>
        {shown ? (
          <nav className="n-row" aria-label={shown.label} style={{ "--under": `${UNDER[shown.key] ?? 0}px` } as React.CSSProperties}>
            {shown.cols.flatMap((c) => c.items).map((x) => (
              <Link key={x.id} to={x.p} style={colour(x.hue)} aria-current={x === here ? "page" : undefined}>{x.l}</Link>
            ))}
            {simulator ? <span>{simulator.name}</span> : null}
          </nav>
        ) : null}
      </header>
      <nav className="n-bar" aria-label="Site" style={hue}>
        {NAV_IA.map((s) => (
          <Link key={s.key} to={s.path} aria-current={s === own ? "true" : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={SIGNS[s.key]} /></svg>
            {s.label}
          </Link>
        ))}
      </nav>
      {AllPages ? <AllPages open={mapOpen} onClose={() => setMapOpen(false)} back={button} /> : null}
    </>
  );
}

/** What scrolls: the document on a phone, `main` on a wide screen, and the Mempool by itself. */
const boxOf = (t: EventTarget | null): Element | null =>
  t === document ? document.scrollingElement : t instanceof Element && t.matches("#main, [data-mm-root]") ? t : null;

/**
 * Whether the page stands at its top (`data-top` on the header), and whether the row is rolled up (`data-up` on the root).
 * Both are written by hand, so nothing renders while the page scrolls. The static page has neither. Handed back is what
 * looks again whether the row has to be there, because it is while a word is pointed at or the keyboard is in the header.
 */
function useRoll(head: React.RefObject<HTMLElement>, place: string, rolls: boolean, asked: boolean) {
  const now = React.useRef({ last: 0, long: 0, down: false, asked }).current;
  const put = React.useCallback(() => {
    const held = now.asked || head.current!.querySelector(":focus-visible");
    document.documentElement.toggleAttribute("data-up", now.down && !held);
  }, [head, now]);

  useIsoLayoutEffect(() => {
    now.asked = asked;
    put();
  }, [now, asked, put]);

  useIsoLayoutEffect(() => {
    const look = (box: Element | null | undefined) => {
      if (!box) return;
      const long = box.scrollHeight;
      const top = Math.min(Math.max(box.scrollTop, 0), long - box.clientHeight);
      head.current!.toggleAttribute("data-top", top <= 24);
      // What grows above the reader moves the page too, and that is no reading.
      if (long !== now.long) now.last = top;
      now.long = long;
      if (Math.abs(top - now.last) > 8) {
        now.down = rolls && top > now.last;
        now.last = top;
      }
      if (top <= 44) now.down = false;
      put();
    };
    now.down = false;
    now.last = now.long = 0;
    const boxes = [document.scrollingElement, document.querySelector("#main"), document.querySelector("[data-mm-root]")];
    look(boxes.find((box) => box?.scrollTop) ?? boxes[0]);
    now.long = 0; // where the page is put next, by its address, by a link to a place on it or by going back, the reading begins
    const onScroll = (e: Event) => look(boxOf(e.target));
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", onScroll, true);
  }, [head, now, place, rolls, put]);

  return put;
}
