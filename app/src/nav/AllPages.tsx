/**
 * nav/AllPages.tsx: the map of the site, behind "All pages", ⌘K and Ctrl K.
 *
 * Its script, the search words, its styles and its pictures come with the
 * first press, or when the button is pointed at (layout/NavTop.tsx).
 *
 * A block's height or an id opens in the Mempool. An id stands in no address,
 * no history entry, no store and no attribute. React would copy what is typed
 * into the field's `value` attribute, so the field keeps its text to itself.
 * What opens an id is a button and no link, and the Mempool takes the id out of
 * memory (`wanted` in routes/shell.ts).
 */

import * as React from "react";
import { flushSync } from "react-dom";
import { useLocation } from "react-router-dom";

import { useViewTransitionNavigate } from "@/design/useViewTransitionNavigate";
import { useVisual, type ThemeKey } from "@/design/VisualContext";
import { V6Modal } from "@/pages/future/V6Modal";
import { isMempool, wanted } from "@/routes/shell";
import { R } from "../../scripts/routes.mjs";
import { HOME, IA, PAGES, pageAt } from "./ia";
import { WORDS } from "./ia?words";
import { SIMULATORS } from "./simulators";
import "./all-pages.css";

interface Target {
  l: string;
  p: string;
  /** What the Mempool is to open. */
  opens?: NonNullable<typeof wanted.what>;
}
interface Extra extends Target {
  says: string;
}

/** What a simulator is found by, beside its two names. */
const SIMULATOR_WORDS: Record<string, string> = {
  decoy: "ring",
  dandelion: "relay",
  viewtags: "scan",
  ringct: "amount",
  stealth: "one-time",
  fcmp: "curve",
  bloodhound: "trace",
  carrot: "view key",
  cuprate: "node",
  stressnet: "test",
  metronome: "time",
  ospead: "decoys",
  silo: "new coins supply",
};

const COLOURS: readonly [ThemeKey, string, string][] = [
  ["classic", "Classic", "#FF6600"],
  ["indigo", "Indigo", "#A99CF5"],
  ["phosphor", "Phosphor", "#33FF66"],
];

const colour = (c: string) => ({ "--c": c }) as React.CSSProperties;
const words = (text: string) => text.toLowerCase().split(/[^a-z0-9+]+/).filter(Boolean);

/** Each word that was typed begins a word of the text. */
function fits(typed: string, text: string): boolean {
  const has = words(text);
  const asked = words(typed);
  return asked.length > 0 && asked.every((x) => has.some((w) => w.startsWith(x)));
}

/** What is no page and can be found all the same. */
function extras(q: string): Extra[] {
  if (/^[0-9a-f]{64}$/i.test(q)) {
    return [{
      l: `Payment or block ${q.slice(0, 8)}…`,
      says: "opens in the Mempool, and stays out of the address",
      p: R.LIVE_MEMPOOL,
      opens: { kind: "tx", id: q.toLowerCase() },
    }];
  }
  const out: Extra[] = [];
  const digits = q.replace(/^#\s*/, "").replace(/,/g, "");
  if (/^\d{1,8}$/.test(digits)) {
    const height = Number(digits);
    out.push({
      l: `Block ${height.toLocaleString("en-US")}`,
      says: "opens in the Mempool",
      p: `${R.LIVE_MEMPOOL}?block=${height}`,
      opens: { kind: "block", height },
    });
  }
  if (fits(q, `${HOME.l} start boot`)) out.push({ l: HOME.l, says: "where the line begins", p: HOME.p });
  for (const { id, name, what } of SIMULATORS) {
    if (fits(q, `${name} ${what} ${SIMULATOR_WORDS[id] ?? ""} simulator`)) {
      out.push({ l: name, says: what, p: `${R.LEARN_SIM}?p=${id}` });
    }
  }
  return out;
}

/** Fetches the pictures before the map is there to show them. */
export const warm = () => PAGES.forEach(({ id }) => void (new Image().src = `/nav/th-${id}.webp`));

interface Props {
  open: boolean;
  onClose: () => void;
  /** The button that opens it. */
  back: React.RefObject<HTMLElement>;
}

export function AllPages({ open, onClose, back }: Props) {
  const title = React.useId();
  const field = React.useRef<HTMLInputElement>(null);

  // After V6Modal, which gives the focus to its box. Wherever the focus is, what is typed goes into the field.
  React.useEffect(() => {
    if (!open) return;
    field.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key.length === 1 && e.key !== " " && !e.metaKey && !e.ctrlKey && !e.altKey) field.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // a reader who goes elsewhere before the page is there does not find it open the next time
  const { pathname } = useLocation();
  React.useEffect(() => {
    if (!isMempool(pathname)) wanted.what = null;
  }, [pathname]);

  return (
    <V6Modal open={open} onClose={onClose} labelledBy={title} variant="map" back={back}>
      <Pages title={title} field={field} onClose={onClose} />
    </V6Modal>
  );
}

function Pages({ title, field, onClose }: { title: string; field: React.RefObject<HTMLInputElement>; onClose: () => void }) {
  const [typed, setTyped] = React.useState("");
  const { theme, setTheme } = useVisual();
  const navigate = useViewTransitionNavigate();
  const { pathname, search } = useLocation();
  const here = pageAt(pathname, search);

  const q = typed.trim();
  const found = PAGES.filter((x) => fits(q, `${x.l} ${x.line} ${WORDS[x.id]}`));
  const top = found.find((x) => x.l.toLowerCase().startsWith(q.toLowerCase())) ?? found[0];
  const more = extras(q);
  const best: Target | undefined = more[0]?.opens ? more[0] : top ?? more[0];
  const some = matchMedia("(max-width: 900px)").matches ? 3 : 6; // a phone's keyboard leaves half of the window to them and to the pages

  const go = ({ p, opens }: Target) => {
    // closed first, because the dialog gives the focus back then, and what is opened takes it
    flushSync(onClose);
    const there = isMempool(pathname);
    if (opens && (there || opens.kind === "tx")) wanted.what = opens;
    if (opens && there) wanted.take?.();
    else if (p !== pathname + search) navigate(p);
  };
  const press = (x: Target) => (e: React.MouseEvent) => {
    // a new tab is the browser's, but an id has no address to open there
    if (x.opens?.kind !== "tx" && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) return;
    e.preventDefault();
    go(x);
  };

  return (
    <div
      className={q ? "ap is-asked" : "ap"}
      style={colour((here ?? HOME).hue)}
      data-no-vt // `press` changes the page
      onTouchMove={() => field.current?.blur()} // a phone's keyboard lies over half of the pages, and goes when they are pulled at
    >
      <h2 id={title} className="sr-only">All pages</h2>
      <div className="ap-ask">
        <input
          ref={field}
          type="text"
          placeholder="Where to?"
          aria-label="Where to?"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="go"
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            e.preventDefault(); // or it presses the button that gets the focus back
            if (best) go(best);
          }}
        />
        <button type="button" className="n-btn" onClick={onClose}>Close</button>
      </div>

      <div className="ap-more" role="status">
        {more.slice(0, some).map((x) => {
          const inside = <>{x.l} <small>{x.says}</small></>;
          const className = x.opens ? "n-btn is-first" : "n-btn";
          return x.opens?.kind === "tx"
            ? <button key={x.l} type="button" className={className} onClick={press(x)}>{inside}</button>
            : <a key={x.p} href={x.p} className={className} onClick={press(x)}>{inside}</a>;
        })}
        {more.length > some ? <span>and {more.length - some} more simulators</span> : null}
        {!q ? <span>Type a word, a block’s height or a payment’s id.</span> : null}
        {q && !best ? <span>Nothing here has that name. Try fee, node, price or ring.</span> : null}
        {best ? <span className="sr-only">Enter opens {best.l}.</span> : null}
      </div>

      <div className="ap-words">
        {IA.map((s) => (
          <section key={s.key}>
            <h3>{s.label}</h3>
            <p>{s.blurb}</p>
            <ul>
              {s.cols.flatMap((c) => c.items).map((x) => (
                <li key={x.id}>
                  <a
                    href={x.p}
                    onClick={press(x)}
                    style={colour(x.hue)}
                    className={x === top ? "is-hit is-top" : found.includes(x) ? "is-hit" : undefined}
                    aria-current={x === here ? "page" : undefined}
                  >
                    <img src={`/nav/th-${x.id}.webp`} width={186} height={132} alt="" />
                    <span><b>{x.l}</b> <small>{x.line}</small></span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <fieldset className="ap-colours">
        <legend>Colours</legend>
        {COLOURS.map(([key, name, c]) => (
          <label key={key} style={colour(c)}>
            <input type="radio" name="colours" value={key} checked={theme === key} onChange={() => setTheme(key)} />
            <i aria-hidden="true" />
            {name}
          </label>
        ))}
        <span>Words and lines change. The pictures keep their colours.</span>
      </fieldset>
    </div>
  );
}
