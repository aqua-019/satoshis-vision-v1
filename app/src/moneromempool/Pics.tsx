/**
 * moneromempool/Pics.tsx — the six small pictures of a transaction, and its receipt
 * (MM-5b, XMRIRISH-20261223-40). `pics.ts` decides what is drawn, and where.
 *
 * NO PICTURE STANDS FOR A FIGURE THAT IS NOT THERE. What was not read says so in its place,
 * and so does what could not be read. The canvases hold no text: every word is the page's own.
 *
 * All six run on one subscription to the site's shared clock. It draws those that are in view,
 * at most 30 times a second, and there is none while none of them is. Under reduced motion each
 * stands complete, and no frame is asked for.
 */

import * as React from "react";
import { useAnimationSeconds } from "@/design/useAnimationClock";
import { observeDrawable } from "@/design/usePageActive";
import { readReducedMotion, useReducedMotion } from "@/design/useReducedMotion";
import { fI, type QueueAnswer, type QueueRow } from "./model";
import { fExact } from "./insp";
import { AGE_MARKS, INKS, LINES, MOST_OUTS, MOST_RINGS, PIC_H, PILE, RECEIPT, STRIP, agesArt, agesWords, byFeeWords, feeName, fogArt, outsArt, outsName, poolStrip, receiptArt, ringsArt, ringsName, statusArt, stripArt, stripOf, type Ink, type Paint } from "./pics";
import { RINGS_READ, plural } from "./track";

/** The inks in this page's colours. Those never change, so they are read once. */
let inks: Record<Ink, readonly [string, number]> | null = null;
function inksOf(el: Element) {
  if (inks) return inks;
  const cs = getComputedStyle(el);
  const colour = (name: string) => {
    const v = cs.getPropertyValue(name).trim();
    return v.includes(",") ? `rgb(${v})` : v;
  };
  return (inks = Object.fromEntries(Object.entries(INKS).map(([k, [name, strong]]) => [k, [colour(name), strong]])) as Record<Ink, [string, number]>);
}
/** `t`: seconds, or null for a picture that stands. */
function paint(cv: HTMLCanvasElement, w: number, h: number, art: Paint, t: number | null) {
  const c = cv.getContext("2d");
  if (!c) return;
  const colours = inksOf(cv);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const [pw, ph] = [Math.round(w * dpr), Math.round(h * dpr)];
  if (cv.width !== pw || cv.height !== ph) [cv.width, cv.height] = [pw, ph];
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  let last: Ink | null = null;
  art((x, y, wide, high, ink, fade = 1) => {
    if (ink !== last) c.fillStyle = colours[ink][0];
    last = ink;
    c.globalAlpha = colours[ink][1] * fade;
    c.fillRect(x, y, wide, high);
  }, t);
}

/** Null while no clock runs. */
type Draw = (t: number | null) => void;
/** It draws nothing itself, so that a frame lays out nothing anew. */
function Clock({ on, tick }: { on: boolean; tick: (t: number) => void }) {
  const t = useAnimationSeconds({ fps: 30, enabled: on });
  React.useEffect(() => {
    if (on) tick(t);
  }, [on, t, tick]);
  return null;
}

interface PicProps {
  /** For `data-mm-p`. */
  name: string;
  /** The line under it. */
  title: string;
  /** Its main figures. */
  label: string;
  /** What is drawn, or in words why there is nothing to draw. */
  art: Paint | string;
  /** How wide all of them are, px: 0 before that is known. */
  w: number;
  /** Says that it is in view, or no more. */
  show: (name: string, draw: Draw | null) => void;
  /** Where the clock stands: null under reduced motion. That can come while they are open, so `still` says so too. */
  at: React.MutableRefObject<number | null>;
  still: boolean;
  /** The words in it. */
  children?: React.ReactNode;
}
const Pic = React.memo(function Pic({ name, title, label, art, w, show, at, still, children }: PicProps) {
  const cv = React.useRef<HTMLCanvasElement>(null);
  const words = typeof art === "string";
  const draw = React.useRef<Draw>(() => undefined);
  draw.current = (t) => {
    if (cv.current && !words && w) paint(cv.current, w, PIC_H, art, t);
  };
  React.useEffect(() => draw.current(at.current), [art, w, at, still]);
  React.useEffect(() => {
    if (!cv.current) return;
    const off = observeDrawable(cv.current, (on) => show(name, on ? (t) => draw.current(t) : null));
    return () => {
      off();
      show(name, null);
    };
  }, [words, name, show]);
  return (
    <figure data-mm-p={name}>
      <div className="mm-pc">
        {words ? (
          <p>{art}</p>
        ) : (
          <>
            <canvas ref={cv} role="img" aria-label={label} />
            {children}
          </>
        )}
      </div>
      <figcaption>{title}</figcaption>
    </figure>
  );
});

export interface PicsProps {
  id: string;
  /** How many of the ten parts are filled, how much of the wait is over, 0 to 1, and whether it can be spent. */
  parts: number;
  hard: number;
  done: boolean;
  /** `3 of 10 confirmations` */
  waits: string;
  /** A miner's own transaction spends nothing and pays no fee. */
  reward: boolean;
  /** What stands where the node's own record of it would, while nobody has read that: why not. */
  blank: string;
  /** Each input's ring size, and how old its members are. Or in words why nobody can say. */
  rings: readonly number[];
  ages: readonly (readonly number[])[] | string;
  /** The ages are of the first inputs only. */
  cut: boolean;
  /** From before RingCT, when amounts were public. */
  old: boolean;
  /** Piconero. */
  fee: number | null;
  outs: number | null;
  /** Its outputs as the node gives them, or null while that was not read. */
  keys: readonly { key: string | null; tag: string | null }[] | null;
  /** What it stands among by fee: the pool, or its own block. Or in words why it cannot be shown. */
  among: QueueAnswer | readonly QueueRow[] | string;
}

/** Before the width is known. */
const BLANK: Paint = () => undefined;
/**
 * Where a name stands beside a line at `at`, 0 to 1 between the picture's two margins of `side` px: at its left, or `after` it.
 * In the stylesheet's own terms, so that it is right before the width is known here.
 */
const beside = (at: number, side: number, after = false): React.CSSProperties =>
  after ? { left: `calc(${100 * at}% + ${side * (1 - 2 * at) + 5}px)` } : { right: `calc(${100 * (1 - at)}% + ${4 - side * (1 - 2 * at)}px)` };

/** The boxes are there from the start, each with its height, so nothing that comes later moves what is read. */
export function Pics({ id, parts, hard, done, waits, reward, blank, rings, ages, cut, old, fee, outs, keys, among }: PicsProps) {
  const box = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion() || readReducedMotion();
  const [w, setW] = React.useState(0);
  // it says so a moment after the sheet has opened, so the pictures are worked out and drawn in a task of their own
  React.useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>(".mm-pc");
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const inView = React.useRef(new Map<string, Draw>());
  const [any, setAny] = React.useState(false);
  const at = React.useRef<number | null>(reduced ? null : 0);
  if (reduced) at.current = null;
  const show = React.useCallback((name: string, draw: Draw | null) => {
    if (draw) inView.current.set(name, draw);
    else inView.current.delete(name);
    setAny(inView.current.size > 0);
  }, []);
  const tick = React.useCallback((t: number) => {
    at.current = t;
    for (const draw of inView.current.values()) draw(t);
  }, []);

  const status = React.useMemo(() => (w ? statusArt(id, { parts, hard, done }, w, PIC_H) : BLANK), [id, parts, hard, done, w]);
  const orbits = React.useMemo(() => (typeof ages === "string" ? ages : w ? ringsArt(ages, w, PIC_H) : BLANK), [ages, w]);
  const piles = React.useMemo(() => (typeof ages === "string" ? ages : w ? agesArt(id, ages, w, PIC_H) : BLANK), [id, ages, w]);
  const fog = React.useMemo(() => (w ? fogArt(id, w) : BLANK), [id, w]);
  const sparks = React.useMemo(() => (outs ? (w ? outsArt(id, outs, w) : BLANK) : blank), [id, outs, w, blank]);
  const rows = typeof among === "string" ? null : "rows" in among ? among.rows : among;
  const strip = React.useMemo(() => (typeof among === "string" ? among : (("rows" in among ? poolStrip(among, id) : stripOf(among, id)) ?? NOT_LISTED)), [among, id]);
  const barcode = React.useMemo(() => (typeof strip === "string" ? strip : w ? stripArt(strip, w, PIC_H) : BLANK), [strip, w]);

  const shared = { w, show, at, still: reduced };
  const told = typeof ages === "string" ? "" : agesWords(ages, cut);
  const drawn = keys?.slice(0, MOST_OUTS) ?? [];
  const chars = drawn.length < 3 ? 8 : drawn.length < 4 ? 6 : 4;
  const paid = fee === null ? NOT_READ : `${fExact(fee)} XMR`;
  const end = typeof strip === "string" ? null : strip.end;
  const where = typeof strip === "string" ? null : typeof among === "object" && "total" in among ? "pool" : "block";
  return (
    <>
      <div className="mm-pics" ref={box} data-mm-pics="">
        <Clock on={any && !reduced} tick={tick} />
        <Pic {...shared} name="status" title="status" label={`Status: ${waits}`} art={status} />
        {reward ? null : (
          <>
            <Pic {...shared} name="rings" title={ringsName(rings)} label={`${ringsName(rings)}, every member drawn alike, the farther out the older: ${told}`} art={orbits}>
              {rings.length > MOST_RINGS ? <span className="mm-pl mm-pl--r">+{fI(rings.length - MOST_RINGS)} more</span> : null}
            </Pic>
            <Pic {...shared} name="ages" title="ring ages · log scale" label={`Ring ages on a log scale: ${told}`} art={piles}>
              <span className="mm-pl mm-pl--b" style={{ left: PILE.side / 2 }}>
                new
              </span>
              {AGE_MARKS.map((m) => (
                <span key={m.name} className="mm-pl mm-pl--b" style={beside(m.at, PILE.side)}>
                  {m.name}
                </span>
              ))}
              <span className="mm-pl mm-pl--b" style={{ right: PILE.side / 2 }}>
                old
              </span>
            </Pic>
            <Pic {...shared} name="observer" title="observer view" label={`What an observer sees: the fee, ${paid}. The amounts, the receivers and the real spend are hidden`} art={old ? OPEN : fog}>
              {["fee", "amounts", "receivers", "real spend"].map((line, i) => (
                <span key={line} className="mm-pl mm-pl--o" style={{ top: LINES.first + i * LINES.step - 8 }}>
                  <span>{line}</span>
                  {i ? null : <b>{paid}</b>}
                </span>
              ))}
            </Pic>
          </>
        )}
        <Pic {...shared} name="outputs" title={outsName(outs)} label={`${plural(outs ?? 0, "one-time key")}${drawn.length ? `, view tag${drawn.length === 1 ? "" : "s"} ${drawn.map((o) => o.tag ?? "none").join(", ")}` : ""}`} art={sparks}>
          {drawn.map((o, i) => (
            <span key={i} className="mm-pl mm-pl--k" style={{ left: `${(100 * i) / drawn.length}%`, width: `${100 / drawn.length}%` }}>
              <span>{o.tag === null ? "" : `tag ${o.tag}`}</span>
              <span>{o.key === null ? "" : `${o.key.slice(0, chars)}…`}</span>
            </span>
          ))}
          {keys ? null : <span className="mm-pl mm-pl--n">{blank === NOT_READ ? `keys and tags ${NOT_READ}` : blank}</span>}
          {(outs ?? 0) > MOST_OUTS ? <span className="mm-pl mm-pl--r mm-pl--b">+{fI((outs as number) - MOST_OUTS)} more</span> : null}
        </Pic>
        {reward ? null : (
          <Pic {...shared} name="fee" title={feeName(where)} label={rows ? byFeeWords(rows, id, typeof among === "object" && "total" in among ? among.total : null) : ""} art={barcode}>
            {end === null ? null : (
              <span className="mm-pl mm-pl--e" style={beside(end, STRIP.side, end <= 0.5)}>
                block +1
              </span>
            )}
          </Pic>
        )}
      </div>
      {reward ? null : (
        <>
          <p className="mm-why">Every ring member is drawn alike: its distance is its age and nothing else. Nothing here marks the true spend.</p>
          <p className="mm-why mm-al" data-mm-i="ages" data-two={rings.length > RINGS_READ ? 1 : undefined}>
            {told}
          </p>
        </>
      )}
    </>
  );
}
export const NOT_READ = "not read";
const NOT_LISTED = "not in the list here";
const OPEN = "its amounts are public: it is from before RingCT";

/** `line`: what is said beside it. */
export function Receipt({ id, line }: { id: string; line: string }) {
  const cv = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    if (cv.current) paint(cv.current, RECEIPT, RECEIPT, receiptArt(id), null);
  }, [id]);
  return (
    <p className="mm-rcp" data-mm-receipt="">
      <canvas ref={cv} role="img" aria-label="A pattern of small squares, drawn from the transaction id" />
      <span>{line}</span>
    </p>
  );
}
