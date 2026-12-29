/**
 * moneromempool/mm.tsx — the V7 MoneroMempool page: the eight-figure vitals
 * strip, the chrome row, the chain ribbon and the eight-block forecast (MM-1,
 * XMRIRISH-20261221-24), and beside the chain the projected block in its three
 * faces (MM-2, XMRIRISH-20261221-31; `Field.tsx` paints it), on live data.
 * MM-3 (XMRIRISH-20261222-32) adds the find box, the tracked lane, the fee tiers
 * and the pending table, each in its own file. MM-4 (XMRIRISH-20261222-36) adds who
 * mined each block, and the inspector, which says what is known about whatever is
 * opened (`Inspector.tsx`). MM-5 (XMRIRISH-20261223-37) adds the six cells round the
 * tiers and the table, each in its own file on top of `Plot.tsx`, and the grid that
 * all of them stand in: the order here is the order on the page.
 *
 * THE ROOT IS THE SCROLLER, and it holds two things: `.mm-main`, whose width every
 * cell is laid out by, and the inspector over or beside it.
 *
 * It stands at `/live/mempool` and at `/live/mempool/tx/<id>`, as its own lazy chunk with
 * its own stylesheet, and `scripts/prerender.mjs` links that one in the page's static file.
 * Nothing is read, measured or opened while the static page is made: a figure is an em-dash
 * there, and what an address names is opened once the browser has taken the page over. Every
 * rule in `moneromempool.css` sits under `.mm`, and the mockup's palette is variables on that
 * root — the site's stylesheet does not grow.
 *
 * What a figure says and where it came from is decided in `model.ts` (pure,
 * gated offline); this file only lays it out, draws the bands and runs the
 * settle stroke. The look and the arithmetic are ported from this repo's own
 * mockup (docs/v7-mockups/moneromempool.html); none of its replay data, head
 * or machinery is carried.
 *
 * ── MOTION ──────────────────────────────────────────────────────────────
 * One CSS animation exists: the settle stroke, run when the newest height moves.
 * (The projected block moves on its canvas, by the rules at the top of Field.tsx, and the
 * storm behind the vitals on its own, by those of Storm.tsx.)
 * It is a FLIP over each ribbon item's `data-key` — a mined block keeps its
 * height as its key, the projected slab's key is the height it projects, so
 * when that block arrives the projected slab's key becomes a mined slab's and
 * everything slides one pitch. 1,950 ms, `transform` only, one stroke however
 * many blocks arrived. Under `prefers-reduced-motion` no item is ever given a
 * transform; the slabs' 3-D faces are drawn with `clip-path`, never `skew`, so
 * nothing on the page is transformed at rest either.
 */

import * as React from "react";
import { PageShell } from "@/layout/PageShell";
import { Footer } from "@/layout/Footer";
import { Door } from "@/nav/Door";
import { useMoneroLive } from "@/data/DataContext";
import { readReducedMotion } from "@/design/useReducedMotion";
import { isPageActive, onPageActiveChange } from "@/design/usePageActive";
import { useLookups, useMmReads, type Kept } from "./reads";
import { Cadence } from "./Cadence";
import { ProjectedCell, fieldLink } from "./Field";
import { Chip, Pip, bring, reach, useRoving, useSteady, type OnOpen, type Open } from "./bits";
import { DEFAULT_SHAPE, TX_SHAPES } from "./list";
import { Find } from "./Find";
import { Hashrate } from "./Hashrate";
import { Inspector, useInspected } from "./Inspector";
import { Lane, useLane } from "./Lane";
import { NextBlock } from "./NextBlock";
import { Nodes } from "./Nodes";
import { Payouts } from "./Payouts";
import { useSeen } from "./Plot";
import type { Facts } from "./Sheet";
import { Strata } from "./Strata";
import { Table } from "./Table";
import { Tiers } from "./Tiers";
import { Storm, type StormProps } from "./Storm";
import { fullness } from "./Weather";
import { MARK_WORDS, whoMined, whoWords, type Who } from "./who";
import {
  DASH,
  RIBBON_MINED,
  UNAVAILABLE_WORDS,
  buildPage,
  fAge,
  fI,
  freshFeed,
  ageNote,
  partOf,
  pendingMedianRate,
  pendingWeight,
  poolNote,
  queueNote,
  type Agg,
  type Band,
  type ForecastCell,
  type MinedSlab,
  type ProjectedSlab,
  type QueuedSlab,
  type RibbonItem,
  type StripCell,
} from "./model";
import "./moneromempool.css";

/** A one-second clock that stops while the tab is hidden. */
function useNow(): number {
  const [now, setNow] = React.useState(() => Date.now() / 1000);
  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const tick = () => {
      setNow(Date.now() / 1000);
      timer = setTimeout(tick, 1000 - (Date.now() % 1000));
    };
    const stop = () => {
      if (timer !== null) clearTimeout(timer);
      timer = null;
    };
    if (isPageActive()) tick();
    const off = onPageActiveChange((active) => {
      stop();
      if (active) tick();
    });
    return () => {
      off();
      stop();
    };
  }, []);
  return now;
}

/** One element for good: the projected cell is memoised on its props. */
const MODEL_CHIP = <Chip src="model" />;

function Strip({ cells, ...air }: Omit<StormProps, "cells"> & { cells: StripCell[] }) {
  return (
    <div className="mm-vit" role="list" aria-label="Vitals">
      <Storm cells={cells} {...air} />
      {cells.map((c) => (
        <div className="mm-vt" role="listitem" key={c.key} data-mm-fig={c.key} data-src={c.src}>
          <div className="mm-l">
            <span>{c.label}</span>
            <Chip src={c.src} />
          </div>
          <div className={"mm-v" + (c.key === "next" && !c.na ? " mm-v--voice" : "") + (c.na ? " mm-v--na" : "")}>
            <span data-mm-value>{c.value}</span>
            {c.unit ? <small>{c.unit}</small> : null}
          </div>
          <div className="mm-s mm-hold">
            <div>
              <span data-mm-sub title={c.rest && c.sub.replace("+", "") + c.rest}>
                {c.rest ? (
                  <>
                    {c.sub.split("+")[0]}
                    <span aria-hidden="true">+</span>
                    {c.sub.split("+")[1]}
                    <span className="sr-only">{c.rest}</span>
                  </>
                ) : (
                  c.sub
                )}
              </span>
              {c.note ? <span className="mm-stale" data-mm-note> · {c.note}</span> : null}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── bands ─────────────────────────────────────────────────────────────── */

const TIER_VARS = ["--t1", "--t2", "--t3", "--t4"];
const bandSig = (b: Band): string => {
  const n = [0, 0, 0, 0];
  for (const r of b.ranks) n[r]++;
  return `${n.join(",")}/${b.total}`;
};

/**
 * One dot per transaction by tier, highest first, in the mockup's grid; what
 * does not fit is a DOM `+n` (canvas draws no text on this site). Redrawn when
 * the band's tier counts or the canvas's size change, never on a timer.
 */
function BandView({ band }: { band: Band | null }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const bandRef = React.useRef(band);
  bandRef.current = band;
  const [over, setOver] = React.useState(0);
  const sig = band ? bandSig(band) : "none";

  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const draw = () => {
      const b = bandRef.current;
      const k = Math.min(2, window.devicePixelRatio || 1);
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (!b || w <= 4 || h <= 4) return;
      cv.width = Math.round(w * k);
      cv.height = Math.round(h * k);
      const c = cv.getContext("2d");
      if (!c) return;
      c.setTransform(k, 0, 0, k, 0, 0);
      c.clearRect(0, 0, w, h);
      const n = b.total;
      if (!n) {
        setOver(0);
        return;
      }
      const p = Math.max(2, Math.min(6, Math.floor(Math.sqrt(((w - 4) * (h - 4)) / n))));
      const dot = p - 1;
      const cols = Math.floor((w - 4) / p);
      const rows = Math.max(1, Math.floor((h - 4) / p));
      const cap = cols * rows;
      const cs = getComputedStyle(cv);
      const fills = TIER_VARS.map((v) => cs.getPropertyValue(v).trim() || "#888");
      const shown = b.ranks.slice(0, cap);
      shown.forEach((rank, i) => {
        const r = Math.floor(i / cols);
        const cc = i - r * cols;
        c.fillStyle = fills[rank];
        c.fillRect(2 + cc * p, h - 2 - (r + 1) * p + 1, dot, dot);
      });
      cv.dataset.dots = String(shown.length);
      setOver(Math.max(0, n - shown.length));
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(cv);
    return () => ro.disconnect();
  }, [sig]);

  if (!band) return <span className="mm-band mm-band--none" data-band="none" aria-hidden="true" />;
  return (
    <span className="mm-band" data-band={sig} aria-hidden="true">
      <canvas ref={ref} />
      {over > 0 ? <span className="mm-more">+{fI(over)}</span> : null}
    </span>
  );
}

/* ── slabs ─────────────────────────────────────────────────────────────── */

type CSSVars = React.CSSProperties & Record<`--${string}`, string | number>;

function Mined({ s, agg, unlock, who }: { s: MinedSlab; agg: Agg; unlock: number; who: Who }) {
  const { mark, name } = whoWords(who);
  const style: CSSVars = { "--fill": s.fill === null ? 0 : s.fill.toFixed(3), "--heat": (s.heat ?? 0).toFixed(3) };
  return (
    <div
      className="mm-slab"
      data-conf={Math.min(s.conf, unlock)}
      data-c6={s.conf >= 6 && !s.unlocked ? 1 : 0}
      data-fill={s.fill === null ? "none" : "ok"}
      data-heat={s.heat === null ? "none" : "ok"}
      style={style}
    >
      <span className="mm-top" />
      <span className="mm-side" />
      <span className="mm-face">
        <span className="mm-txt">
          <span className="mm-sz" data-mm-k="size">
            {s.size}
            {s.size !== DASH ? <small>KB</small> : null}
          </span>
          <span className="mm-fee" data-mm-k="fees">
            {s.fees}
            {s.fees !== DASH ? " XMR" : null}
          </span>
          <span className="mm-med" data-mm-k="rate">
            {s.rate}
            {s.rate !== DASH && s.rate !== "empty" ? ` ${agg === "median" ? "med" : "mean"}` : null}
          </span>
          <span className="mm-txs" data-mm-k="txs">{s.txs}</span>
          <span className="mm-age" data-mm-k="age">{s.age}</span>
        </span>
      </span>
      <BandView band={s.band} />
      <span className="mm-h">
        <b data-mm-k="height">{fI(s.height)}</b>
        <span className="mm-cf">
          <span data-mm-k="conf">
            {s.conf} conf{s.unlocked ? " · unlocked" : ""}
          </span>
          <span className="mm-dt">
            {" · Δ "}
            <b data-mm-k="delta">{s.delta}</b>
          </span>
        </span>
        {/* a name alone would sound like a proof: the slab's label says how it is known */}
        <span className="mm-by" data-mm-who={who.how} aria-hidden="true">
          {mark ? <Pip mark={mark} /> : null}
          <span data-mm-k="who">{name}</span>
        </span>
        {s.audit ? (
          <span>
            <span className="mm-aud" data-mm-audit={s.audit.src}>
              ▲<b data-mm-k="up">{s.audit.up}</b> ▼<b data-mm-k="down">{s.audit.down}</b>
            </span>
          </span>
        ) : null}
      </span>
    </div>
  );
}

function Projected({ s, agg }: { s: ProjectedSlab; agg: Agg }) {
  const style: CSSVars = { "--fill": s.fill === null ? 0 : s.fill.toFixed(3) };
  if (s.stops) s.stops.forEach((v, i) => (style[`--s${i + 1}`] = `${v}%`));
  return (
    <div className="mm-slab mm-slab--proj" data-state={s.state} style={style}>
      <span className="mm-top" />
      <span className="mm-side" />
      <span className="mm-face">
        {s.state === "ok" ? (
          <span className="mm-txt">
            <span className="mm-sz" data-mm-k="size">
              {s.size}
              <small>KB</small>
            </span>
            <span className="mm-fee" data-mm-k="fees">{s.fees} XMR</span>
            <span className="mm-med" data-mm-k="rate">
              {s.rate}
              {s.rate !== DASH && s.rate !== "empty" ? ` ${agg === "median" ? "med" : "mean"}` : null}
            </span>
            <span className="mm-txs" data-mm-k="txs">{s.txs}</span>
            <span className="mm-age mm-voice" data-mm-k="eta">{s.eta}</span>
          </span>
        ) : (
          <span className="mm-txt mm-txt--words" data-mm-k="words">{s.words}</span>
        )}
        <span className="mm-teeth" />
      </span>
      <BandView band={s.band} />
      <span className="mm-h">
        <b data-mm-k="height">{s.height === null ? DASH : fI(s.height)}</b>
        <span>projected · model</span>
        <span>fee-sorted</span>
      </span>
    </div>
  );
}

function Queued({ s }: { s: QueuedSlab }) {
  return (
    <div className={"mm-slab mm-slab--q" + (s.state === "ok" ? " mm-slab--of" : "")} data-state={s.state}>
      <span className="mm-top" />
      <span className="mm-side" />
      <span className="mm-face">
        {s.state === "ok" ? (
          <span className="mm-txt">
            <span className="mm-sz" data-mm-k="size">
              {s.size}
              <small>KB</small>
            </span>
            <span className="mm-fee" data-mm-k="txs">{s.txs}</span>
            <span className="mm-txs" data-mm-k="words">{s.words}</span>
          </span>
        ) : s.state === "empty" ? (
          <span className="mm-txt">
            <span className="mm-sz" data-mm-k="size">{s.size}</span>
            <span className="mm-txs" data-mm-k="words">{DASH}</span>
          </span>
        ) : (
          <span className="mm-txt mm-txt--words" data-mm-k="words">{s.words}</span>
        )}
      </span>
      <BandView band={s.band} />
      <span className="mm-h">
        <b data-mm-k="height">{s.height === null ? DASH : fI(s.height)}</b>
        <span>queued</span>
        <span data-mm-k="sub">{s.sub}</span>
      </span>
    </div>
  );
}

/* ── the ribbon and its stroke ─────────────────────────────────────────── */

/** The horizontal offset an item is currently drawn at by a running stroke. */
function residualX(el: HTMLElement): number {
  const t = getComputedStyle(el).transform;
  if (!t || t === "none") return 0;
  try {
    return new DOMMatrixReadOnly(t).m41;
  } catch {
    return 0;
  }
}

function endStroke(el: HTMLElement) {
  el.classList.remove("mm-sh");
  el.style.removeProperty("--dx");
}

const and = (ns: readonly number[]): string => (ns.length < 2 ? ns.join() : `${ns.slice(0, -1).join(", ")} and ${ns[ns.length - 1]}`);
const holding = (ns: readonly number[] | undefined): string => (ns ? `; holds tracked ${and(ns)}` : "");
/** The word over a slab that holds what is tracked. Its button says the same. */
const Held = ({ ns }: { ns: readonly number[] | undefined }) =>
  ns ? (
    <span className="mm-tag" data-mm-held={ns.join()} aria-hidden="true">
      {ns.length > 2 ? `${ns.length} tracked` : `tracked · ${ns.join(", ")}`}
    </span>
  ) : null;

/** What a slab opens. */
const openOf = (it: Exclude<RibbonItem, { kind: "divider" }>): Open => (it.kind === "mined" ? { kind: "block", height: it.height } : { kind: "next", n: it.kind === "projected" ? 1 : 2 });
const same = (a: Open | null, b: Open): boolean => (a?.kind === "block" && b.kind === "block" ? a.height === b.height : a?.kind === "next" && b.kind === "next" && a.n === b.n);

/** The button over a slab or a cell. One of its row is a stop for the Tab key. */
function Over({ what, open, label, describedby, stop, tab, onOpen }: {
  what: Open;
  open: Open | null;
  label: string;
  describedby?: string;
  stop: string;
  tab: 0 | -1;
  onOpen: OnOpen;
}) {
  return (
    <button
      type="button"
      className="mm-over"
      data-stop={stop}
      tabIndex={tab}
      aria-label={label}
      aria-describedby={describedby}
      aria-current={same(open, what) || undefined}
      onClick={(e) => onOpen(what, e.currentTarget)}
    />
  );
}

function Ribbon({
  items,
  newest,
  agg,
  unlock,
  medianAt,
  assumptionsId,
  holds,
  found,
  miners,
  open,
  onOpen,
}: {
  items: RibbonItem[];
  newest: number | null;
  agg: Agg;
  unlock: number;
  medianAt: number | null;
  assumptionsId: string;
  /** The numbers of the tracked transactions each block holds, by height, and those on their way into the next one and into a later one. */
  holds: ReadonlyMap<number | "projected" | "queued", readonly number[]>;
  /** The block find was asked for. A new object each time. */
  found: { height: number } | null;
  /** Who mined each block of the ribbon, by height. */
  miners: ReadonlyMap<number, Who>;
  /** What the inspector shows. */
  open: Open | null;
  onOpen: OnOpen;
}) {
  const roving = useRoving(
    items.flatMap((it) => (it.kind === "divider" ? [] : [it.key])),
    reach,
  );
  const ref = React.useRef<HTMLDivElement>(null);
  const pos = React.useRef(new Map<string, number>());
  const lastNewest = React.useRef<number | null>(null);
  const strokes = React.useRef(0);

  React.useLayoutEffect(() => {
    const rb = ref.current;
    if (!rb) return;
    const els = Array.from(rb.children) as HTMLElement[];
    const prevNewest = lastNewest.current;
    if (newest !== null) lastNewest.current = newest;
    const arrived = prevNewest !== null && newest !== null && newest > prevNewest;
    if (arrived && pos.current.size > 0 && !readReducedMotion()) {
      const slabs = els.filter((e) => e.dataset.kind !== "divider");
      const pitch = slabs.length > 1 ? Math.abs(slabs[1].offsetLeft - slabs[0].offsetLeft) || 136 : 136;
      let moved = 0;
      for (const el of slabs) {
        const k = el.dataset.key as string;
        const was = pos.current.get(k);
        const dx = was === undefined ? -pitch : was - el.offsetLeft + residualX(el);
        endStroke(el);
        if (Math.abs(dx) < 1) continue;
        void el.offsetWidth; // restart the animation if one was running
        el.style.setProperty("--dx", `${dx.toFixed(1)}px`);
        el.classList.add("mm-sh");
        moved++;
      }
      if (moved) rb.dataset.strokes = String(++strokes.current);
    }
    pos.current = new Map(els.map((e) => [e.dataset.key as string, e.offsetLeft]));
  });

  React.useEffect(() => {
    const rb = ref.current;
    const slab = found && rb?.querySelector<HTMLElement>(`[data-key="${found.height}"]`);
    if (!rb || !slab) return;
    const r = rb.getBoundingClientRect();
    const s = slab.getBoundingClientRect();
    rb.scrollBy((s.left + s.right - r.left - r.right) / 2, 0);
    bring(slab);
  }, [found]);

  const onEnd = React.useCallback((e: React.AnimationEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) endStroke(e.currentTarget);
  }, []);

  return (
    <div
      className="mm-rib"
      ref={ref}
      role="list"
      aria-label="Block ribbon: queued, projected, then the last eleven mined blocks. The arrow keys move between them, Enter opens one"
      {...roving.on}
      data-strokes="0"
      data-median={medianAt === null ? "none" : "ok"}
      style={medianAt === null ? undefined : ({ "--med": medianAt.toFixed(4) } as CSSVars)}
    >
      {items.map((it) => {
        if (it.kind === "divider") {
          return (
            <div key={it.key} className={"mm-it mm-dv" + (it.unlock ? " mm-dv--un" : "")} data-key={it.key} data-kind="divider" role="listitem">
              <span className="mm-cap">{it.caption}</span>
              <span className="mm-rule" aria-hidden="true" />
            </div>
          );
        }
        const over = { what: openOf(it), open, stop: it.key, tab: roving.tab(it.key), onOpen };
        if (it.kind === "mined") {
          const ns = holds.get(it.height);
          const who = miners.get(it.height) as Who;
          return (
            <div
              key={it.key}
              className="mm-it"
              data-key={it.key}
              data-kind="mined"
              data-tracked={ns?.join()}
              data-found={found?.height === it.height ? 1 : undefined}
              role="listitem"
              title={it.audit ? it.audit.title : undefined}
              onAnimationEnd={onEnd}
            >
              <Mined s={it} agg={agg} unlock={unlock} who={who} />
              <Held ns={ns} />
              <Over {...over} label={`${it.label}; ${whoWords(who).label}${holding(ns)}`} />
            </div>
          );
        }
        const ns = holds.get(it.kind);
        if (it.kind === "projected") {
          return (
            <div
              key={it.key}
              className="mm-it"
              data-key={it.key}
              data-kind="projected"
              data-holds={ns?.join()}
              role="listitem"
              title={it.title || undefined}
              onAnimationEnd={onEnd}
            >
              <Projected s={it} agg={agg} />
              <Held ns={ns} />
              <Over {...over} label={it.label + holding(ns)} describedby={it.state === "ok" ? assumptionsId : undefined} />
            </div>
          );
        }
        return (
          <div key={it.key} className="mm-it" data-key={it.key} data-kind="queued" data-holds={ns?.join()} role="listitem" onAnimationEnd={onEnd}>
            <Queued s={it} />
            <Held ns={ns} />
            <Over {...over} label={it.label + holding(ns)} />
          </div>
        );
      })}
    </div>
  );
}

/** A cell with something in it opens that block. */
function ForecastRow({ cells, open, onOpen }: { cells: ForecastCell[]; open: Open | null; onOpen: OnOpen }) {
  const roving = useRoving(
    cells.flatMap((c) => (c.w > 0 ? [String(c.n)] : [])),
    bring,
  );
  return (
    <div className="mm-fc" role="list" aria-label="Fee forecast for the next eight blocks, minimum fee per weight unit (model)" {...roving.on}>
      {cells.map((c) => (
        <div role="listitem" key={c.n} data-mm-fc={c.n} title={c.title} style={{ "--w": c.w.toFixed(3) } as CSSVars}>
          <b data-mm-k="floor">{c.floor}</b>
          <span>
            +{c.n} <span data-mm-k="weight">{c.weight}</span>
          </span>
          {c.w > 0 ? <Over what={{ kind: "next", n: c.n }} open={open} label={`open projected ${c.title}`} stop={String(c.n)} tab={roving.tab(String(c.n))} onOpen={onOpen} /> : null}
        </div>
      ))}
    </div>
  );
}

/* ── the page ──────────────────────────────────────────────────────────── */

/** `unlock` is mempool/conf.ts's CONF_UNLOCK, handed in by App.tsx. */
export default function MoneroMempool({ unlock }: { unlock: number }) {
  const data = useMoneroLive();
  const top = data.blocks[0] ?? null;
  const newest = top?.height ?? null;
  const kept: Kept = React.useRef(() => false);
  const look = useLookups(data.blocks, kept);
  const [strata, strataNear] = useSeen<HTMLElement>();
  const reads = useMmReads(top, look.block, kept, strataNear);
  const follow = useLane(reads, newest, look);
  const inspected = useInspected(follow);
  const { open, show } = inspected;
  const about = React.useRef<string | number | null>(null);
  const shown = open?.kind === "tx" ? open.id : open?.kind === "block" ? open.height : null;
  kept.current = (what) => what === about.current || what === shown || [...follow.lane, follow.guest].some((t) => t !== null && (t.id === what || t.height === what));
  const now = useNow();
  const [agg, setAgg] = React.useState<Agg>("median");
  const [shape, setShape] = React.useState(DEFAULT_SHAPE);
  const [link] = React.useState(fieldLink);
  const [goal, setGoal] = React.useState<{ id: string } | null>(null);
  const [found, setFound] = React.useState<{ height: number } | null>(null);
  const assumptionsId = React.useId();

  const { blocks: sb, network: sn } = data.status;
  const blocksStaleAt = sb.phase === "stale" ? sb.at / 1000 : null;
  const networkStaleAt = sn.phase === "stale" ? sn.at / 1000 : null;

  const blocksNote = blocksStaleAt === null ? "" : `block list ${fAge(now - blocksStaleAt)} old`;
  const blocksOut = sb.phase === "error";
  const record = freshFeed(reads.record, now);
  const fees = freshFeed(reads.fees, now);

  const page = React.useMemo(
    () =>
      buildPage({
        now,
        blocks: data.blocks,
        difficulty: data.difficulty,
        target: data.blockTarget,
        weightLimit: data.blockWeightLimit,
        weightMedian: data.blockWeightMedian,
        queue: reads.queue,
        record,
        fees,
        sessionAudits: reads.sessionAudits,
        agg,
        blocksStaleAt,
        networkStaleAt,
        unlock,
      }),
    [
      now,
      data.blocks,
      data.difficulty,
      data.blockTarget,
      data.blockWeightLimit,
      data.blockWeightMedian,
      reads.queue,
      record,
      fees,
      reads.sessionAudits,
      agg,
      blocksStaleAt,
      networkStaleAt,
      unlock,
    ],
  );

  const qs = page.queue;
  const answer = qs.kind === "unavailable" ? null : qs.answer;
  const unlisted = qs.kind === "unavailable" ? UNAVAILABLE_WORDS[qs.reason] : "";
  const note = queueNote(qs);
  const next = page.newest === null ? null : page.newest + 1;
  const refS = page.mean ?? (data.blockTarget > 0 ? data.blockTarget : null);
  const { market } = data.status;
  const price = market.at !== null && data.price > 0 ? data.price : null;

  const pool = React.useMemo(() => answer && { txs: answer.total, weight: pendingWeight(answer), part: partOf(answer) }, [answer]);
  const sums = poolNote(qs);
  const ids = React.useMemo(() => answer && answer.rows.map((r) => r.txid), [answer]);
  /** A gauge without a needle says why, and one with a needle how old its list is. */
  const gauge = sums || (sn.phase !== "loading" && !(data.blockWeightMedian > 0) ? "the median is not known" : "");

  const miners = new Map(data.blocks.slice(0, RIBBON_MINED).map((b) => [b.height, whoMined(reads.names, now, b.height, b.hash)]));
  const inBlocks = follow.lane.flatMap((t): (readonly [number | "projected" | "queued", number])[] => {
    if (t.height !== null) return [[t.height, t.n]];
    return answer && t.here && t.last ? [[t.last.row.block === 1 ? "projected" : "queued", t.n]] : [];
  });
  const inBlocksSig = inBlocks.join(";");
  const holds = React.useMemo(() => {
    const m = new Map<number | "projected" | "queued", number[]>();
    for (const [h, n] of inBlocks) m.set(h, [...(m.get(h) ?? []), n]);
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- its signature says all of it
  }, [inBlocksSig]);
  const onRow = React.useCallback((id: string) => setGoal({ id }), []);
  const onBlock = React.useCallback((height: number | null) => setFound(height === null ? null : { height }), []);
  const main = React.useRef<HTMLDivElement>(null);
  useSteady(main);
  const facts: Facts = {
    now,
    newest,
    staleAt: blocksStaleAt,
    unlock,
    refS,
    refWords: page.mean === null ? "the network's target" : "the mean of the recorded blocks",
    blocks: data.blocks,
    median: data.blockWeightMedian > 0 ? data.blockWeightMedian : null,
    reads,
    follow,
    answer,
    unlisted,
    note: answer ? note : "",
    held: ageNote(qs),
    sums,
    price,
    shape: TX_SHAPES[shape],
    onOpen: show,
  };

  return (
    <PageShell width="fluid">
    <h1 id="page-title" className="sr-only">
      MoneroMempool
    </h1>
    <div className="mm" data-mm-root="" data-queue={page.queue.kind}>
    <div className="mm-main" ref={main}>
      <Strip cells={page.strip} full={fullness(qs, facts.median)} rate={answer && pendingMedianRate(answer)} ids={ids} newest={newest} />

      <div className="mm-chr">
        <span className="mm-chip">
          <span className="mm-dim" id={`${assumptionsId}-agg`}>
            aggregates
          </span>
          <span className="mm-seg" role="group" aria-labelledby={`${assumptionsId}-agg`}>
            {(["mean", "median"] as const).map((a) => (
              <button key={a} type="button" aria-pressed={agg === a} data-mm-agg={a} onClick={() => setAgg(a)}>
                {a}
              </button>
            ))}
          </span>
        </span>
        <Find
          answer={answer}
          blocks={data.blocks}
          newest={newest}
          staleAt={blocksStaleAt}
          now={now}
          unlock={unlock}
          look={look}
          follow={follow}
          about={about}
          onAsk={(id) => {
            if (id === null || id !== shown) inspected.close();
          }}
          onRow={onRow}
          onBlock={onBlock}
          onOpen={show}
        />
      </div>

      <div className="mm-row">
        <section className="mm-cell" aria-labelledby={`${assumptionsId}-chain`}>
          <div className="mm-hd mm-hd--chain">
            <h2 className="mm-t" id={`${assumptionsId}-chain`}>
              chain
            </h2>
            <span className="mm-srcs" role="group" aria-label="Sources in this cell">
              <Chip src="node" />
              <Chip src="network" />
              <Chip src="model" />
              <Chip src="recorded" />
              <Chip src="session" />
            </span>
            <span className="mm-note mm-hold">{page.note ? <span data-mm-note>{page.note}</span> : null}</span>
          </div>
          <p className="mm-gl">
            fill = weight ÷ the limit · heat = median fee · band = every tx by fee tier · dashed = the median · ▲ added ▼ left
            out against the projection
          </p>
          <p className="mm-gl mm-marks" data-mm-marks="">
            mined by:{" "}
            {MARK_WORDS.map(([mark, words]) => (
              <span key={mark}>
                <Pip mark={mark} /> {words}
              </span>
            ))}
          </p>
          <p className="mm-gl" data-mm-bases>
            Pending rates are fee ÷ weight (pcn/wt), from the queue model. Mined rates are fee ÷ blob bytes (pcn/B), from the
            recorded fee rows. The two are never mixed.
          </p>
          <Ribbon items={page.ribbon} newest={page.newest} agg={agg} unlock={unlock} medianAt={page.medianAt} assumptionsId={assumptionsId} holds={holds} found={found} miners={miners} open={open} onOpen={show} />
          {page.forecast.kind === "cells" ? (
            <ForecastRow cells={page.forecast.cells} open={open} onOpen={show} />
          ) : (
            <p className="mm-fc-words" data-mm-fc-words>
              {page.forecast.words}
            </p>
          )}
          <details className="mm-asm" id={assumptionsId}>
            <summary>the projection&apos;s assumptions</summary>
            {page.assumptions ? (
              <>
                {page.rule ? <p>{page.rule}</p> : null}
                <ul>
                  {page.assumptions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </>
            ) : (
              <p>No projection is held, so there are no assumptions to show.</p>
            )}
          </details>
          <Lane
            follow={follow}
            now={now}
            unlock={unlock}
            refS={refS}
            answer={answer}
            listAt={reads.queue.last?.at ?? 0}
            unlisted={unlisted}
            held={ageNote(qs)}
            first={reads.first}
            onOpen={show}
          />
        </section>
        <ProjectedCell
          answer={answer}
          reason={qs.kind === "unavailable" ? qs.reason : null}
          held={ageNote(qs)}
          note={note}
          height={next}
          mined={reads.mined}
          settled={reads.settled}
          tracks={follow.tracks}
          link={link}
          chip={MODEL_CHIP}
          onOpen={show}
        />
      </div>

      <div className="mm-r3">
        <div className="mm-col">
          <Tiers
            answer={answer}
            unlisted={unlisted}
            note={answer ? note : ""}
            refS={refS}
            height={next}
            price={price}
            priceNote={price !== null && market.at !== null && market.phase === "stale" ? `price ${fAge(now - market.at / 1000)} old` : ""}
            link={link}
            shape={shape}
            onShape={setShape}
            full={fullness(qs, facts.median)}
          />
          <Strata f={facts} record={record} near={strata} />
        </div>
        <NextBlock f={facts} over={page.meanOf} note={[blocksNote, gauge].filter(Boolean).join(" · ")} out={blocksOut} />
        <Payouts f={facts} record={record} out={!record && reads.looked} look={look} />
      </div>
      <div className="mm-r2">
        <Cadence f={facts} fees={fees} target={data.blockTarget > 0 ? data.blockTarget : null} note={blocksNote} out={blocksOut} lost={!fees && reads.looked} />
        <Hashrate f={facts} difficulty={data.difficulty} old={blocksNote !== "" || networkStaleAt !== null} />
      </div>
      <div className="mm-r2">
        <Table
          list={answer ? reads.queue.last : null}
          unlisted={unlisted}
          note={answer ? note : ""}
          refS={refS}
          follow={follow}
          tracks={follow.tracks}
          goal={goal}
          link={link}
          onOpen={show}
          reading={inspected.reading}
        />
        <Nodes
          f={facts}
          facts={{ ...data, read: sn.phase === "live", feeTiers: sn.phase === "live" || data.status.fees.phase === "live" ? data.feeTiers : [], pool, unlisted, mean: page.mean === null || page.meanOf === null ? null : { s: page.mean, of: page.meanOf } }}
          tipAt={data.status.tip.at === null ? null : data.status.tip.at / 1000}
          note={networkStaleAt === null ? (sn.phase === "error" ? "the nodes do not answer" : "") : `the nodes last answered ${fAge(now - networkStaleAt)} ago`}
        />
      </div>
    </div>
    <Inspector inspected={inspected} f={facts} />
    <Door />
    <Footer />
    </div>
    </PageShell>
  );
}
