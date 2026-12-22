/**
 * moneromempool/mm.tsx — the V7 MoneroMempool page: the eight-figure vitals
 * strip, the chrome row, the chain ribbon and the eight-block forecast (MM-1,
 * XMRIRISH-20261221-24), and beside the chain the projected block in its three
 * faces (MM-2, XMRIRISH-20261221-31; `Field.tsx` paints it), on live data.
 * MM-3 (XMRIRISH-20261222-32) adds the find box, the tracked lane, the fee tiers
 * and the pending table, each in its own file.
 *
 * Reached ONLY through `/live/mempool?mm=1` (pages/MempoolPage.tsx), as its own
 * lazy chunk with its own stylesheet; nothing links to it. Every rule in
 * `moneromempool.css` sits under `.mm`, and the mockup's palette is variables
 * on that root — the site's stylesheet does not grow.
 *
 * What a figure says and where it came from is decided in `model.ts` (pure,
 * gated offline); this file only lays it out, draws the bands and runs the
 * settle stroke. The look and the arithmetic are ported from this repo's own
 * mockup (docs/v7-mockups/moneromempool.html); none of its replay data, head
 * or machinery is carried.
 *
 * ── MOTION ──────────────────────────────────────────────────────────────
 * One CSS animation exists: the settle stroke, run when the newest height moves.
 * (The projected block moves on its canvas, by the rules at the top of Field.tsx.)
 * It is a FLIP over each ribbon item's `data-key` — a mined block keeps its
 * height as its key, the projected slab's key is the height it projects, so
 * when that block arrives the projected slab's key becomes a mined slab's and
 * everything slides one pitch. 1,950 ms, `transform` only, one stroke however
 * many blocks arrived. Under `prefers-reduced-motion` no item is ever given a
 * transform; the slabs' 3-D faces are drawn with `clip-path`, never `skew`, so
 * nothing on the page is transformed at rest either.
 */

import * as React from "react";
import { Crumbs } from "@/design/primitives";
import { PageShell } from "@/layout/PageShell";
import { useMoneroLive } from "@/data/DataContext";
import { readReducedMotion } from "@/design/useReducedMotion";
import { isPageActive, onPageActiveChange } from "@/design/usePageActive";
import { R } from "../../scripts/routes.mjs";
import { useMmReads } from "./reads";
import { ProjectedCell, fieldLink } from "./Field";
import { Chip, bring } from "./bits";
import { Find } from "./Find";
import { Lane, useLane } from "./Lane";
import { Table } from "./Table";
import { Tiers } from "./Tiers";
import {
  DASH,
  UNAVAILABLE_WORDS,
  buildPage,
  fAge,
  fI,
  freshFeed,
  ageNote,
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

function Strip({ cells }: { cells: StripCell[] }) {
  return (
    <div className="mm-vit" role="list" aria-label="Vitals">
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
          <div className="mm-s">
            <span data-mm-sub>{c.sub}</span>
            {c.note ? <span className="mm-stale" data-mm-note> · {c.note}</span> : null}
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

function Mined({ s, agg, unlock }: { s: MinedSlab; agg: Agg; unlock: number }) {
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
        <span>
          {s.payouts ? <span data-mm-k="payouts">{s.payouts}</span> : null}
          {s.payouts && s.audit ? " " : null}
          {s.audit ? (
            <span className="mm-aud" data-mm-audit={s.audit.src}>
              ▲<b data-mm-k="up">{s.audit.up}</b> ▼<b data-mm-k="down">{s.audit.down}</b>
            </span>
          ) : null}
        </span>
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

function Ribbon({
  items,
  newest,
  agg,
  unlock,
  medianAt,
  assumptionsId,
  holds,
  found,
}: {
  items: RibbonItem[];
  newest: number | null;
  agg: Agg;
  unlock: number;
  medianAt: number | null;
  assumptionsId: string;
  /** The numbers of the tracked transactions each block holds, by height. */
  holds: ReadonlyMap<number, readonly number[]>;
  /** The block find was asked for. A new object each time. */
  found: { height: number } | null;
}) {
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
      aria-label="Block ribbon: queued, projected, then the last eleven mined blocks"
      tabIndex={0}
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
        if (it.kind === "mined") {
          const ns = holds.get(it.height);
          return (
            <div
              key={it.key}
              className="mm-it"
              data-key={it.key}
              data-kind="mined"
              data-tracked={ns?.join()}
              data-found={found?.height === it.height ? 1 : undefined}
              role="listitem"
              aria-label={it.label + (ns ? `; holds tracked ${and(ns)}` : "")}
              title={it.audit ? it.audit.title : undefined}
              onAnimationEnd={onEnd}
            >
              <Mined s={it} agg={agg} unlock={unlock} />
            </div>
          );
        }
        if (it.kind === "projected") {
          return (
            <div
              key={it.key}
              className="mm-it"
              data-key={it.key}
              data-kind="projected"
              role="listitem"
              aria-label={it.label}
              aria-describedby={it.state === "ok" ? assumptionsId : undefined}
              title={it.title || undefined}
              onAnimationEnd={onEnd}
            >
              <Projected s={it} agg={agg} />
            </div>
          );
        }
        return (
          <div key={it.key} className="mm-it" data-key={it.key} data-kind="queued" role="listitem" aria-label={it.label} onAnimationEnd={onEnd}>
            <Queued s={it} />
          </div>
        );
      })}
    </div>
  );
}

function ForecastRow({ cells }: { cells: ForecastCell[] }) {
  return (
    <div className="mm-fc" role="list" aria-label="Fee forecast for the next eight blocks, minimum fee per weight unit (model)">
      {cells.map((c) => (
        <div role="listitem" key={c.n} data-mm-fc={c.n} title={c.title} style={{ "--w": c.w.toFixed(3) } as CSSVars}>
          <b data-mm-k="floor">{c.floor}</b>
          <span>
            +{c.n} <span data-mm-k="weight">{c.weight}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

/* ── the page ──────────────────────────────────────────────────────────── */

/** `unlock` is mempool/conf.ts's CONF_UNLOCK, handed in by the door. */
export default function MoneroMempool({ unlock }: { unlock: number }) {
  const data = useMoneroLive();
  const newest = data.blocks.length ? data.blocks[0].height : null;
  const reads = useMmReads(newest);
  const now = useNow();
  const [agg, setAgg] = React.useState<Agg>("median");
  const [link] = React.useState(fieldLink);
  const [goal, setGoal] = React.useState<{ id: string } | null>(null);
  const [found, setFound] = React.useState<{ height: number } | null>(null);
  const assumptionsId = React.useId();

  const { blocks: sb, network: sn } = data.status;
  const blocksStaleAt = sb.phase === "stale" ? sb.at / 1000 : null;
  const networkStaleAt = sn.phase === "stale" ? sn.at / 1000 : null;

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
        record: freshFeed(reads.record, now),
        fees: freshFeed(reads.fees, now),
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
      reads.record,
      reads.fees,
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

  // the pool's answer can know a newer block than the block list: confirmations are counted from that one
  const tip = Math.max(newest ?? 0, answer?.tip ?? 0) || null;
  const follow = useLane(reads, newest);
  const inBlocks = follow.lane.flatMap((t) => (t.height === null ? [] : [[t.height, t.n] as const]));
  const inBlocksSig = inBlocks.join(";");
  const holds = React.useMemo(() => {
    const m = new Map<number, number[]>();
    for (const [h, n] of inBlocks) m.set(h, [...(m.get(h) ?? []), n]);
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- its signature says all of it
  }, [inBlocksSig]);
  const onRow = React.useCallback((id: string) => setGoal({ id }), []);
  const onBlock = React.useCallback((height: number | null) => setFound(height === null ? null : { height }), []);

  return (
    <PageShell width="fluid">
    <h1 id="page-title" className="sr-only">
      MoneroMempool
    </h1>
    <div className="mm" data-mm-root="" data-queue={page.queue.kind}>
      <Strip cells={page.strip} />

      <div className="mm-chr">
        <Crumbs path={R.LIVE_MEMPOOL} tail="MoneroMempool" />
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
          newest={tip}
          staleAt={blocksStaleAt}
          now={now}
          look={follow.look}
          follow={follow}
          onRow={onRow}
          onBlock={onBlock}
        />
      </div>

      <div className="mm-row">
        <section className="mm-cell" aria-labelledby={`${assumptionsId}-chain`}>
          <div className="mm-hd">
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
            {page.note ? (
              <span className="mm-note" data-mm-note>
                {page.note}
              </span>
            ) : null}
          </div>
          <p className="mm-gl">
            fill = weight ÷ the limit · heat = median fee · band = every tx by fee tier · dashed = the median · ▲ added ▼ left
            out against the projection
          </p>
          <p className="mm-gl" data-mm-bases>
            Pending rates are fee ÷ weight (pcn/wt), from the queue model. Mined rates are fee ÷ blob bytes (pcn/B), from the
            recorded fee rows. The two are never mixed.
          </p>
          <Ribbon items={page.ribbon} newest={page.newest} agg={agg} unlock={unlock} medianAt={page.medianAt} assumptionsId={assumptionsId} holds={holds} found={found} />
          {page.forecast.kind === "cells" ? (
            <ForecastRow cells={page.forecast.cells} />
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
            newest={tip}
            now={now}
            unlock={unlock}
            refS={refS}
            answer={answer}
            listAt={reads.queue.last?.at ?? 0}
            unlisted={unlisted}
            held={ageNote(qs)}
          />
        </section>
        <ProjectedCell
          answer={answer}
          reason={qs.kind === "unavailable" ? qs.reason : null}
          held={ageNote(qs)}
          note={note}
          height={next}
          mined={reads.mined}
          tracks={follow.tracks}
          link={link}
          chip={MODEL_CHIP}
        />
      </div>

      <Tiers
        answer={answer}
        unlisted={unlisted}
        note={answer ? note : ""}
        refS={refS}
        height={next}
        price={price}
        priceNote={price !== null && market.at !== null && market.phase === "stale" ? `price ${fAge(now - market.at / 1000)} old` : ""}
        link={link}
      />
      <Table
        list={answer ? reads.queue.last : null}
        unlisted={unlisted}
        note={answer ? note : ""}
        refS={refS}
        follow={follow}
        tracks={follow.tracks}
        goal={goal}
        link={link}
      />
    </div>
    </PageShell>
  );
}
