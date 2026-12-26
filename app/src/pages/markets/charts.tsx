/**
 * pages/markets/charts.tsx — hand-rolled SVG chart primitives for the Markets
 * surface. No third-party / CDN chart libraries (privacy invariant).
 *
 * Every chart MEASURES its container (design/useChartMetrics.ts) and sets its
 * viewBox width to that measured CSS width, so ONE USER UNIT IS ONE CSS PIXEL.
 * VB_W survives only as the pre-measurement fallback.
 *
 * That matters because SVG font-size is in USER UNITS: under the old fixed
 * `viewBox="0 0 1000 H"`, a 358px-wide phone render painted a 9.5 axis label at
 * 3.4 CSS px, and raising the attribute to 11 would have painted 3.9. It also
 * fixes a height bug — with a 1000-unit viewBox and no height attribute, the
 * intrinsic ratio squashed a `height={320}` chart to 114px on a phone.
 *
 * Consequence: every gutter that exists to make ROOM FOR TEXT is derived from
 * that text (estTextW/labelStep/tickCount), never a constant — a fixed padL
 * clips the moment the type changes size. Below 420px the y labels move inside
 * the plot entirely. They render REAL data when given
 * it; the source/status badge is the caller's job (see SourceBadge in
 * MarketsPage). prefers-reduced-motion disables the mount fade.
 *
 * Cursor tracking, the hover tooltip box, and the crosshair rule come from
 * @/design/chart-kit — see that module's header for why (this file used to
 * hand-roll the same three things three times over; that duplication is gone
 * now).
 */

import * as React from "react";
import type { Candle, LineSeries, SeriesStatus } from "@/data/useMarketHistory";
import { useReducedMotion } from "@/design/useReducedMotion";
import { useChartMetrics, estTextW, labelStep, tickCount, LABEL_GAP } from "@/design/useChartMetrics";
import { Provenance } from "@/design/primitives";
import {
  VB_W,
  AXIS,
  GRID,
  useSvgCursor,
  nearestIndex,
  slotIndex,
  ChartTip,
  ChartCrosshair,
  useGradientId,
} from "@/design/chart-kit";
import {
  clearTimeCursor, containsT, setTimeCursor, toggleTimeCursorPin, useProjectedCursor, useTimeCursorSync,
} from "@/design/timeCursor";
import {
  normalizeSeries,
  timeDomain,
  xOf as geomXOf,
  yDomain,
  dedupeLabelYs,
  medianStep,
  type NormSeries,
  type NormPoint,
} from "./geometry";

const UP_FILL = "color-mix(in srgb, var(--status-up) 72%, transparent)";
const UP_STROKE = "var(--status-up)";
const DN_FILL = "color-mix(in srgb, var(--status-down) 72%, transparent)";
const DN_STROKE = "var(--status-down)";

/* ── helpers ───────────────────────────────────────────────────────── */

/** Fade the chart in once on mount (skipped under reduced-motion). */
function useMountFade(reduced: boolean): number {
  const [o, setO] = React.useState(reduced ? 1 : 0);
  React.useEffect(() => {
    if (reduced) { setO(1); return; }
    // D0699-EXEMPT: one-shot mount fade
    const id = requestAnimationFrame(() => setO(1));
    return () => cancelAnimationFrame(id);
  }, [reduced]);
  return o;
}

function niceNum(range: number, round: boolean): number {
  const r = range || 1;
  const exp = Math.floor(Math.log10(r));
  const f = r / Math.pow(10, exp);
  const nf = round
    ? f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10
    : f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nf * Math.pow(10, exp);
}

function niceTicks(min: number, max: number, count = 5): number[] {
  if (!isFinite(min) || !isFinite(max) || min === max) return [min];
  const step = niceNum(niceNum(max - min, false) / Math.max(1, count - 1), true);
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const out: number[] = [];
  for (let v = lo; v <= hi + step * 0.5; v += step) out.push(Number(v.toFixed(10)));
  return out;
}

function fmtPrice(v: number): string {
  const a = Math.abs(v);
  if (a >= 1000) return "$" + (v / 1000).toFixed(a >= 100_000 ? 0 : 1) + "k";
  if (a >= 100) return "$" + v.toFixed(0);
  if (a >= 1) return "$" + v.toFixed(2);
  if (a >= 0.01) return "$" + v.toFixed(4);
  return "$" + v.toPrecision(2);
}


function fmtDate(ts: number, days: number): string {
  const d = new Date(ts);
  if (days > 90) return d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function smoothPath(pts: [number, number][]): string {
  if (pts.length === 0) return "";
  if (pts.length < 3) return "M" + pts.map((p) => `${p[0]},${p[1]}`).join(" L ");
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i === 0 ? 0 : i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${cp1x},${cp1y} ${cp2x},${cp2y} ${p2[0]},${p2[1]}`;
  }
  return d;
}

/**
 * Estimated axis-aligned bounding box for an SVG `<text>`, from the same
 * inputs `estTextW`/`labelStep` already use (char count × fontPx, no DOM
 * measurement). `anchorY` is the text BASELINE, as SVG places it; the ascent/
 * descent split (0.8em above, 0.25em below) approximates JetBrains Mono's cap
 * height plus the descenders these labels actually contain (commas, "%",
 * "▲"/"▼"). Used by AreaSeriesImpl to decide whether a high/low marker label
 * would land on top of a y-tick or the change badge — see that call site for
 * the measured collisions this exists to catch.
 */
function textRect(
  anchorX: number, anchorY: number, text: string, fontPx: number,
  anchor: "start" | "middle" | "end",
): { left: number; right: number; top: number; bottom: number } {
  const w = estTextW(text.length, fontPx);
  const left = anchor === "start" ? anchorX : anchor === "end" ? anchorX - w : anchorX - w / 2;
  return { left, right: left + w, top: anchorY - fontPx * 0.8, bottom: anchorY + fontPx * 0.25 };
}

function rectsOverlap(
  a: { left: number; right: number; top: number; bottom: number },
  b: { left: number; right: number; top: number; bottom: number },
): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/**
 * Where AreaSeriesImpl's high/low marker label ends up, or null when nothing
 * clears every collision. Tries the label's natural position first, then
 * flips it to the opposite side of the dot (the same "-6 above / +13 below"
 * offsets the file already uses for hi/lo respectively — reused rather than
 * invented), then a modest horizontal step in from whichever plot edge is
 * closer, then both together. `avoid` is fixed furniture PLUS, when called
 * for lo, hi's own final resolved box — nudging beats dropping, but a label
 * that still can't clear every candidate falls back to not rendering at all.
 *
 * `x` and `y` are the caller's pre-existing natural position (`x` already
 * clamped to the same padL+22/padL+innerW-22 margin the file has always
 * used) and are NEVER re-checked against `bounds` here — that keeps a
 * currently-non-colliding label byte-identical to before this function
 * existed. `xIn` and `altY` are the genuinely new territory this fix adds,
 * so both are bounds-checked before ever being offered as a candidate:
 *   - `xIn` clamps to half the label's OWN estimated width from each edge,
 *     not the raw plot edge — textAnchor is "middle", so a candidate
 *     centred ON the edge would render half its glyphs outside the chart.
 *     Measured against sediment's "1,000,000 p/B" (13 chars, fs.label 12):
 *     half-width ≈48px, wider than the flat step this once used, which
 *     would have let exactly that label escape.
 *   - `altY` has no pre-existing clamp to inherit at all, so a candidate
 *     that would push it past the plot's own top/bottom is dropped from
 *     the search rather than offered. Reachable with baseline="zero" and
 *     tightly-clustered data, where hi and lo can both render close to one
 *     edge instead of the usual near-top/near-bottom split.
 */
function resolveMarkerLabel(
  text: string, x: number, y: number, altY: number,
  bounds: { left: number; right: number; top: number; bottom: number }, fontPx: number,
  avoid: { left: number; right: number; top: number; bottom: number }[],
): { x: number; y: number } | null {
  const half = estTextW(text.length, fontPx) / 2;
  const xIn = x - bounds.left <= bounds.right - x
    ? Math.min(x + 16, bounds.right - half)
    : Math.max(x - 16, bounds.left + half);
  const xInOk = xIn - half >= bounds.left && xIn + half <= bounds.right;
  const altYOk = altY - fontPx * 0.8 >= bounds.top && altY + fontPx * 0.25 <= bounds.bottom;

  const candidates: [number, number][] = [[x, y]];
  if (altYOk) candidates.push([x, altY]);
  if (xInOk) candidates.push([xIn, y]);
  if (xInOk && altYOk) candidates.push([xIn, altY]);

  for (const [cx, cy] of candidates) {
    const r = textRect(cx, cy, text, fontPx, "middle");
    if (!avoid.some((f) => rectsOverlap(r, f))) return { x: cx, y: cy };
  }
  return null;
}

/* ════════════════════════════════════════════════════════════════════
   CandleChart LIVED HERE and is gone (p3·12). The Markets hero is
   pages/markets/CandleCanvas.tsx now — canvas geometry plus a DOM label layer,
   a brush, and the accessible table a canvas cannot do without. It was deleted
   rather than left exported: the only call site was MarketsPage, and a second
   candle implementation that nothing renders is the thing that drifts out of
   agreement with the one that does.
   `EmptyBox` stayed — MultiLine, AreaSeries and BarSeries all mount through it,
   and its reasoning (the v6.0.12 ref-identity bug) governs CandleCanvas too.
   ════════════════════════════════════════════════════════════════════ */

/**
 * The empty/loading state of a measured chart — and the reason it exists is
 * subtle enough to be worth stating.
 *
 * useChartMetrics measures in a layout effect keyed on the ref OBJECT, whose
 * identity never changes. So the effect runs exactly once, on the component's
 * first render. If that first render bails out before the measured box is in
 * the tree (`return null` while history is still in flight), `ref.current` is
 * null when the effect fires, it returns early, and no ResizeObserver is ever
 * attached — the element that mounts a moment later is never measured, `ready`
 * stays false, and the <svg> never renders at all. Nothing recovers it: the
 * window resize listener lives in that same skipped effect, so even a resize
 * doesn't help. Only a remount does, which is why the charts appeared on a
 * second visit (warm cache → box present on first render) and never on a cold
 * one.
 *
 * Keeping the same `div.chart-box` root in BOTH branches means React reuses
 * one DOM node, the ref is attached from the very first render, and the
 * transition to the populated chart is an update rather than a remount.
 *
 * `children` carries whatever the chart wants to say while it has nothing to
 * draw; charts that just render nothing pass none.
 */
function EmptyBox({
  boxRef, height, children,
}: {
  boxRef: React.RefObject<HTMLDivElement>;
  height: number;
  children?: React.ReactNode;
}) {
  return (
    <div ref={boxRef} className="chart-box" style={{ width: "100%", minHeight: height }}>
      {children}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════
   THE SYNCED CURSOR (D0834 · D1534 · D0385) — the receiving half
   ════════════════════════════════════════════════════════════════════

   A time-axis chart on /live/markets has TWO cursors and they are not the same
   thing. The one it WRITES comes from `useSvgCursor` and is React state — that
   is unchanged, and it is why the chart under the pointer still re-renders
   exactly as often as it did before this feature existed. The one it READS is
   the shared timestamp, and it renders through the refs below WITHOUT a
   re-render, which is what keeps a pointermove over the hero from rebuilding
   several hundred SVG nodes in three other charts.

   Node counts are fixed for a given render: one rule, one focus dot per series,
   one readout row per series plus a date row. So React builds the skeleton once
   and `applySync` only ever writes attributes and text into it. If the SERIES
   change, that is a real re-render and the skeleton is rebuilt — which is also
   why `useProjectedCursor` re-applies after every render (see its docblock).

   THE READOUT IS HTML, not `ChartTip`. Three reasons, in order of weight: SVG
   `<text>` is the one glyph family `verify-legibility` cannot police (it is
   excluded by design, and "SVG <text> below 12px on mobile" is a standing
   known issue in this repo); the hero's `.cc-tip` already established the HTML
   idiom for exactly this readout, so this matches its sibling rather than
   inventing a third convention; and `ChartTip` derives its own box size from
   its rows, which is precisely the thing that cannot work when the text is
   written imperatively. `ChartTip` is still what BarSeries uses, and chart-kit
   still exports it. */

interface SyncNodes {
  line: React.RefObject<SVGLineElement>;
  dots: React.MutableRefObject<(SVGCircleElement | null)[]>;
  tip: React.RefObject<HTMLDivElement>;
  rows: React.MutableRefObject<(HTMLElement | null)[]>;
}

function useSyncNodes(): SyncNodes {
  return {
    line: React.useRef<SVGLineElement>(null),
    dots: React.useRef<(SVGCircleElement | null)[]>([]),
    tip: React.useRef<HTMLDivElement>(null),
    rows: React.useRef<(HTMLElement | null)[]>([]),
  };
}

export interface SyncRow { value: string; x?: number; y?: number }

/**
 * Write one cursor state into a chart's skeleton. `x == null` means this chart
 * does not cover the cursor's moment — every node goes away together, because
 * a focus dot without its rule, or a readout without either, would each be a
 * separate claim about a moment the chart cannot see.
 *
 * `TIP_W` is fixed rather than derived. A tooltip that resizes as its text is
 * mutated would jitter under the pointer, and the whole readout is monospace
 * and tabular, so a fixed box is the honest shape anyway.
 */
const TIP_W = 178;

/**
 * The synced readout's date, and it is DELIBERATELY NOT `fmtDate`.
 *
 * `fmtDate` switches to `{month:"short", year:"2-digit"}` above 90 days, so a
 * cursor in February 2026 renders as **"Feb 26"** — which reads as the
 * twenty-sixth of February. That was harmless while it appeared only on an
 * axis, where neighbouring ticks disambiguate it. The synced cursor breaks
 * that: at a one-year window the hero's readout says "2026-02-12" and this one
 * said "Feb 26", so two charts reporting THE SAME MOMENT printed two strings
 * that a reader compares and reads as two different dates. Caught by looking
 * at the render, not by any gate.
 *
 * So the readout prints an unambiguous ISO day and all four surfaces agree on
 * screen. The AXIS is untouched — changing `fmtDate` would move every tick on
 * every chart in the app, which is its own change.
 */
function isoDay(ts: number): string {
  return new Date(ts).toISOString().slice(0, 10);
}

/** Clearing reads no bounds — see `applySync`'s early branch. Named so a call
 *  site cannot be misread as clamping to the left edge. */
const NO_BOUNDS = { left: 0, right: 0 };

function applySync(
  n: SyncNodes, x: number | null, dateText: string, rows: SyncRow[],
  bounds: { left: number; right: number },
): void {
  const line = n.line.current;
  const tip = n.tip.current;
  if (x == null) {
    if (line) line.style.display = "none";
    for (const d of n.dots.current) if (d) d.style.display = "none";
    if (tip) { tip.hidden = true; for (const r of n.rows.current) if (r) r.textContent = ""; }
    return;
  }
  if (line) {
    line.style.display = "";
    line.setAttribute("x1", String(x));
    line.setAttribute("x2", String(x));
  }
  rows.forEach((r, i) => {
    const d = n.dots.current[i];
    if (!d) return;
    if (r.x == null || r.y == null) { d.style.display = "none"; return; }
    d.style.display = "";
    d.setAttribute("cx", String(r.x));
    d.setAttribute("cy", String(r.y));
  });
  if (tip) {
    tip.hidden = false;
    // Clamped inside the plot, ChartTip's own rule — see chart-kit:184.
    tip.style.left = `${Math.max(bounds.left, Math.min(x + 8, bounds.right - TIP_W))}px`;
    const cells = n.rows.current;
    if (cells[0]) cells[0].textContent = dateText;
    rows.forEach((r, i) => { const c = cells[i + 1]; if (c) c.textContent = r.value; });
  }
}

const pctTick = (t: number) => (t > 0 ? "+" : "") + t.toFixed(0) + "%";

/** How far a figure reaches above its baseline, in em. */
const CAP = 0.75;

/** The baseline of a value of the y axis: `base`, or up to 4 px further in, where it stands whole in the drawing and
    clear of the dates below it. NaN when that is too far. `niceTicks` rounds outwards, so its outermost values can lie
    beyond the plot: the edge of the drawing cut them in two, or they lay on the first date. The candle chart leaves
    out all of them. */
function yLabelAt(base: number, size: number, bottom: number): number {
  const at = Math.min(Math.max(base, Math.ceil(size * CAP)), bottom);
  return Math.abs(at - base) <= 4 ? at : NaN;
}

/** Where the date of the tick at `x` stands: under it, or moved in from an edge of the drawing that would cut it,
    as far as its neighbour, `step` away, leaves the room. */
function dateX(x: number, text: string, size: number, W: number, step: number): number {
  const half = (text.length * size * 0.6) / 2, room = Math.max(0, step - 2 * half - 4);
  return x + Math.min(room, Math.max(0, half + 1 - x)) - Math.min(room, Math.max(0, x + half + 1 - W));
}

/** A text that stands inside the plot: a value of the y axis where there is no margin for it (a phone), or
    the name of a marker. It is drawn over the bars and curves, on a plate of the panel's own ground.
    `mid`: x is its middle and not where it begins. */
function OnPlate({ x, y, size, fill = AXIS, mid = false, children }: { x: number; y: number; size: number; fill?: string; mid?: boolean; children: string }) {
  const w = estTextW(children.length, size);
  return (
    <>
      <rect x={x - 3 - (mid ? w / 2 : 0)} y={y - size + 1} width={w + 6} height={size + 2} rx="2" fill="var(--surface-ground)" opacity="0.92" />
      <text x={x} y={y} textAnchor={mid ? "middle" : undefined} fontFamily="var(--f-mono)" fontSize={size} fill={fill}>{children}</text>
    </>
  );
}

/* ════════════════════════════════════════════════════════════════════
   MultiLine — normalized %-gain lines + axes + area + smoothing
   ════════════════════════════════════════════════════════════════════ */

export interface MultiLineProps {
  series: LineSeries[];
  days: number;
  height?: number;
  labels?: boolean;
  /** Rendered under the empty-state badge when nothing is usable to plot. */
  emptyNote?: React.ReactNode;
  /**
   * True when the group's own fetch attempt has settled with nothing usable
   * (its SeriesStatus is "error") — the empty-state badge then renders
   * COINGECKO · unavailable. Omit (or false) while the group is merely still
   * arriving, which is the honest default: a series with no data yet is not
   * yet broken, and rendering "error" unconditionally (the previous literal
   * `fresh="error"`) claimed a failure the caller had no way to know about.
   */
  emptyIsError?: boolean;
}

const ML_X_TICKS = 7;

/** Hover tolerance: a series answers the cursor only within 3× its own median
 *  sampling step — the same "3× median step" rule splitSegments uses to decide
 *  a time gap is too wide to draw a line across. `floor` (a fraction of the
 *  domain span) keeps single-point series, whose median step is 0, reachable. */
function hoverTolerance(pts: NormPoint[], floor: number): number {
  return Math.max(3 * medianStep(pts), floor);
}

/**
 * The point of `pts` closest in time to `t`, or null when nothing lies within
 * `tol` of it. Returning null rather than the closest-at-any-distance is the
 * honest answer for a series that doesn't cover the hovered moment: a coin
 * listed three weeks ago has no value to report at day 1 of a 90-day window.
 * Segments are scanned flat — a gap breaks the LINE, not the lookup.
 */
function pointAtTime(pts: NormPoint[], t: number, tol: number): NormPoint | null {
  let best: NormPoint | null = null;
  let bestDt = Infinity;
  for (const p of pts) {
    const dt = Math.abs(p.t - t);
    if (dt < bestDt) { bestDt = dt; best = p; }
  }
  return best !== null && bestDt <= tol ? best : null;
}

function MultiLineImpl({ series, days, height = 280, labels = true, emptyNote, emptyIsError }: MultiLineProps) {
  const reduced = useReducedMotion();
  const fade = useMountFade(reduced);
  const boxRef = React.useRef<HTMLDivElement>(null);
  const { w: measured, ready, fs } = useChartMetrics(boxRef);
  const vbW = measured || VB_W;
  const [svgRef, vx, cursorHandlers] = useSvgCursor(vbW);
  const gid = useGradientId("ml");
  const sync = useSyncNodes();

  const W = vbW;
  const padT = 16;
  // padR was a flat 100 units — a guess that "ETH +23.0%" fits, which it does
  // not at a real 12px. Derive it, and if the inline legend would eat more than
  // ~28% of the plot, drop it (callers pair `labels={false}` with their own
  // SeriesSwatchLegend below the plot, which is the narrow-width answer).
  const legendChars = Math.max(8, ...(series ?? []).map((s) => s.label.length + 9));
  const needPadR = Math.ceil(estTextW(legendChars, fs.label)) + 12;
  const inlineLegend = labels && W >= 520 && needPadR <= W * 0.28;
  const yInside = W < 420;
  const padL = yInside ? 8 : Math.ceil(estTextW(6, fs.tick)) + 8;
  const padR = inlineLegend ? needPadR : 14;
  const innerW = Math.max(10, W - padL - padR);
  // seven dates stand in two rows by turns where one row has no room for them (a phone)
  const dateStep = innerW / (ML_X_TICKS - 1);
  const rowH = dateStep < estTextW(6, fs.tick) + 8 ? fs.tick + 3 : 0;
  const innerH = height - padT - 26 - rowH;

  const norm: NormSeries[] = React.useMemo(
    () => (series ?? []).map((s) => normalizeSeries(s, days)),
    [series, days],
  );
  const domain = timeDomain(norm);

  /* ── the synced cursor (D0834) ─────────────────────────────────────
     BOTH HOOKS SIT ABOVE THE `!domain` EARLY RETURN, and they have to: the
     empty branch below returns before `X`, `y`, `span` and `cursorT` exist, so
     calling them after it would make this component's hook order depend on
     whether a fetch had landed — a rules-of-hooks violation React only reports
     once the branch actually flips, which on this page means once an upstream
     fails. Both callbacks close over consts declared BELOW; a closure captures
     the binding rather than the value and neither body runs during render, so
     there is no temporal-dead-zone hazard — but each guards the null-domain
     render, which is the one where those bindings are never initialised at all.
     `domain?.t0 ?? 0` collapses the read side to an empty interval, and
     `containsT` is false on an empty interval for every t, so the receiving
     path clears itself instead of drawing into a chart with no axis. */

  /* THE WRITE HALF. `cursorT` is already a timestamp — this chart has resolved
     hover in the time domain since v6.0.5 — so publishing it is a hand-off, not
     a conversion, and `design/timeCursor.ts` never sees a pixel. Guarded on
     `vx` so a chart that is not under the pointer never writes. */
  React.useEffect(() => {
    if (!domain || vx == null) return;
    setTimeCursor(cursorT);
  });

  /* THE READ HALF. Every series answers with ITS OWN nearest sample at the
     shared moment — a peer listed three weeks ago still reports "—" at day 1
     of a 90-day window, and a daily group point beside the hero's 4h candle is
     two honest readings of one moment rather than a disagreement. */
  useProjectedCursor(domain?.t0 ?? 0, domain?.t1 ?? 0, (t) => X(t), (x, t) => {
    if (x == null || t == null) { applySync(sync, null, "", [], NO_BOUNDS); return; }
    const rows: SyncRow[] = norm.map((s) => {
      const pts = s.segments.flat();
      const p = pointAtTime(pts, t, hoverTolerance(pts, span * 0.02));
      return p == null
        ? { value: "—" }
        : {
            value: (p.v >= 0 ? "+" : "") + p.v.toFixed(1) + "%" + (s.status === "stale" ? " ·stale" : ""),
            x: X(p.t), y: y(p.v),
          };
    });
    applySync(sync, x, isoDay(t), rows, { left: padL, right: padL + innerW });
  });

  if (!domain) {
    return (
      <EmptyBox boxRef={boxRef} height={height}>
        <div style={{ height, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <Provenance source="coingecko" fresh={emptyIsError ? "error" : "loading"} />
          {emptyNote ? <div className="mono dim" style={{ fontSize: "var(--fs-label)" }}>{emptyNote}</div> : null}
        </div>
      </EmptyBox>
    );
  }

  const { min, max } = yDomain(norm);
  const rng = max - min || 1;
  const y = (v: number) => padT + innerH - ((v - min) / rng) * innerH;
  const X = (t: number) => geomXOf(t, domain, padL, innerW);

  const yLabel = (v: number) => yLabelAt(yInside ? y(v) - 4 : y(v) + 3, fs.tick, height - 8 - rowH - fs.tick * CAP);
  const yTicks = niceTicks(min, max, tickCount(innerH, fs.tick)).filter((v) => !Number.isNaN(yLabel(v)));
  const xTicks = Array.from({ length: ML_X_TICKS }, (_, i) =>
    domain.t0 + (i / (ML_X_TICKS - 1)) * (domain.t1 - domain.t0),
  );

  // One label y-position per series (in series order), de-collided so up to
  // 9 simultaneous series stay legibly spaced.
  const rawLabelYs = norm.map((s) => y(s.last ?? 0));
  const labelYs = labels ? dedupeLabelYs(rawLabelYs) : rawLabelYs;

  /* Hover, resolved in the TIME domain — not with chart-kit's nearestIndex.
     nearestIndex assumes one shared, evenly-spaced index spanning the plot,
     and the whole point of this chart's geometry is that series no longer
     share an index (17 daily points can sit beside 720 hourly ones). So the
     cursor's viewBox x is inverted back through geometry.xOf into a
     timestamp, and every series then answers with its OWN nearest point in
     time. Everything below is index-free. */
  const span = domain.t1 - domain.t0 || 1;
  const cursorT =
    vx == null || vx < padL - 4 || vx > padL + innerW + 4
      ? null
      : domain.t0 + ((Math.min(padL + innerW, Math.max(padL, vx)) - padL) / innerW) * span;

  return (
    <div ref={boxRef} className="chart-box mk-syncbox" style={{ width: "100%", minHeight: height }}>
    {ready ? (
    <>
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${height}`}
      width="100%"
      style={{ display: "block", touchAction: "pan-y", opacity: fade, transition: reduced ? "none" : "opacity var(--d-3) var(--e-standard)" /* D0651: 0.35s → --d-3 (closer to 300ms than 500ms) */ }}
      {...cursorHandlers}
      onPointerLeave={() => { cursorHandlers.onPointerLeave(); clearTimeCursor(); }}
      onClick={() => { if (cursorT != null) toggleTimeCursorPin(cursorT, span * 0.01); }}
    >
      <defs>
        {norm.map((s, i) => (
          <linearGradient key={"g" + i} id={`${gid}-${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={s.color} stopOpacity="0.18" />
            <stop offset="100%" stopColor={s.color} stopOpacity="0" />
          </linearGradient>
        ))}
      </defs>

      {/* y gridlines + % labels */}
      {yTicks.map((t) => (
        <g key={"y" + t}>
          <line x1={padL} y1={y(t)} x2={padL + innerW} y2={y(t)} stroke={t === 0 ? "var(--line)" : GRID} strokeDasharray={t === 0 ? undefined : "2 4"} />
          {yInside ? null : <text x={padL - 6} y={yLabel(t)} textAnchor="end" fontFamily="var(--f-mono)" fontSize={fs.tick} fill={AXIS}>{pctTick(t)}</text>}
        </g>
      ))}

      {/* x date ticks — 7 evenly spaced by TIME across the common domain,
          not by index of whichever series happens to be longest. */}
      {xTicks.map((t, i) => (
        <text key={"x" + i} x={dateX(X(t), fmtDate(t, days), fs.tick, W, rowH ? 2 * dateStep : dateStep)} y={height - 6 - (i % 2 ? 0 : rowH)} textAnchor="middle" fontFamily="var(--f-mono)" fontSize={fs.tick} fill={AXIS}>{fmtDate(t, days)}</text>
      ))}

      {/* area + line per series, one path pair per honest segment — a
          series covering only part of the window simply stops there. */}
      {norm.map((s, si) => {
        const isStale = s.status === "stale";
        return (
          <g key={si}>
            {s.segments.map((seg, gi) => {
              if (seg.length >= 2) {
                const pts = seg.map((p) => [X(p.t), y(p.v)] as [number, number]);
                const line = smoothPath(pts);
                const area = `${line} L ${pts[pts.length - 1][0]},${y(min)} L ${pts[0][0]},${y(min)} Z`;
                return (
                  <g key={gi} opacity={isStale ? 0.6 : 1}>
                    <path d={area} fill={`url(#${gid}-${si})`} stroke="none" />
                    <path
                      d={line}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={isStale ? 1.1 : 1.5}
                      strokeDasharray={isStale ? "4 3" : undefined}
                      style={{ filter: `drop-shadow(0 0 2px ${s.color})` }}
                    />
                  </g>
                );
              }
              // isolated real datum — keep it visible as a dot rather than
              // letting a single point silently vanish.
              const [dx, dy] = [X(seg[0].t), y(seg[0].v)];
              return <circle key={gi} cx={dx} cy={dy} r="1.6" fill={s.color} opacity={isStale ? 0.6 : 1} />;
            })}
            {inlineLegend ? (
              <text x={padL + innerW + 5} y={labelYs[si] + 3} fontFamily="var(--f-mono)" fontSize={fs.label} fill={s.color}>
                {s.label} {s.last == null ? "—" : (s.last >= 0 ? "+" : "") + s.last.toFixed(1) + "%"}{isStale ? " ·stale" : ""}
              </text>
            ) : null}
          </g>
        );
      })}

      {yInside ? yTicks.map((t) => <OnPlate key={"y" + t} x={padL + 3} y={yLabel(t)} size={fs.tick}>{pctTick(t)}</OnPlate>) : null}

      {/* crosshair + per-series focus dots — the SKELETON. The rule sits at the
          cursor's own time rather than snapping to a sample: with mixed
          cadences there is no single sample to snap to. Each series' dot shows
          where ITS nearest sample actually falls, so a sparse series visibly
          answers from a point beside the rule. Every node here is written by
          `applySync`; nothing about it is derived during render. */}
      <g pointerEvents="none" data-sync-cursor="">
        <line
          ref={sync.line} y1={padT} y2={padT + innerH}
          stroke="var(--line)" strokeWidth={0.8} strokeDasharray="3 3"
          style={{ display: "none" }}
        />
        {norm.map((s, si) => (
          <circle
            key={si} r="2.5" fill={s.color}
            ref={(el) => { sync.dots.current[si] = el; }}
            style={{ display: "none" }}
          />
        ))}
      </g>
    </svg>
    {/* The readout. Carries the series names, which is the only labelling this
        chart has when `labels={false}` drops the right-hand gutter. */}
    <div ref={sync.tip} className="mk-tip" data-sync-tip="" hidden style={{ top: padT + 6, width: TIP_W }}>
      <b ref={(el) => { sync.rows.current[0] = el; }} />
      {norm.map((s, si) => (
        <span key={si} className="mk-tip-row">
          <i aria-hidden="true" style={{ background: s.color }} />
          <span className="mk-tip-k">{s.label}</span>
          <span className="mk-tip-v" ref={(el) => { sync.rows.current[si + 1] = el; }} />
        </span>
      ))}
    </div>
    </>
    ) : null}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════
   AreaSeries — single line + filled area + real axes + value pill + hover.
   Hi-fi replacement for the stretched Sparkline (no preserveAspectRatio).
   Pass `data`+`days` (timestamps derived evenly over the window) or `t[]`.
   ════════════════════════════════════════════════════════════════════ */

export interface AreaSeriesProps {
  /** values; OR pass `t[]` for explicit per-point timestamps. */
  data: number[];
  /** window length in days — derives evenly-spaced x timestamps when `t` omitted. */
  days?: number;
  /** explicit per-point ms timestamps (length must match `data`). */
  t?: number[];
  height?: number;
  color?: string;
  /** y-value → display string for ticks, pill, hover, markers. */
  format?: (v: number) => string;
  /** "auto" = tight min/max ±8% pad; "zero" = include 0. */
  baseline?: "auto" | "zero";
  /** dim + "STALE" watermark, mirroring CandleChart's stale treatment. */
  stale?: boolean;
  /** subtle high/low dot markers on the line. */
  markers?: boolean;
  /** x-axis date labels. */
  xLabels?: boolean;
  /**
   * Join the /live/markets shared time cursor (D0834). OPT-IN, and the default
   * has to be false: this component also draws sediment's fee depth-profile and
   * three panels on /live/network, none of which share a time axis with the
   * markets hero — an always-on sync would have a mempool chart reacting to a
   * price cursor from a page it has never been on. When true the local
   * index-based readout is replaced by the synced one; when false nothing about
   * this component changes at all.
   */
  sync?: boolean;
  /** Series name in the synced readout. Only read when `sync` is true. */
  syncLabel?: string;
  /**
   * Optional threshold band drawn BEHIND the series (D0832, /live/network).
   *
   * OPT-IN and undefined by default, so every existing caller — all of markets
   * and the three network panels that do not band — is untouched by
   * construction rather than by a default that happens to be falsy.
   *
   * The band PARTICIPATES IN THE Y-DOMAIN. A band computed from a threshold can
   * legitimately sit wholly outside the observed data (a chain running exactly
   * on target has every sample inside a band, but a degraded one may have none),
   * and a band clipped out of view is worse than no band: the reader sees a
   * series with no context and no indication that context existed. So `lo`/`hi`
   * join the min/max the scale is built from.
   *
   * The zones are drawn, never inferred from colour alone — `classify()` in
   * pages/network/bands.ts is the single authority on which zone a value is in,
   * and the panel prints the band's own `source` sentence underneath. This prop
   * carries geometry only; it deliberately cannot express a label, so a band
   * can never be rendered here without its receipts being rendered there.
   */
  band?: { lo: number; hi: number; warnLo?: number | null; warnHi?: number | null };
}

function AreaSeriesImpl({
  data,
  days = 7,
  t,
  height = 200,
  color = "var(--tk-accent)",
  format = (v) => String(Math.round(v)),
  baseline = "auto",
  stale = false,
  markers = true,
  xLabels = true,
  sync: synced = false,
  syncLabel = "value",
  band,
}: AreaSeriesProps) {
  const reduced = useReducedMotion();
  const fade = useMountFade(reduced);
  const boxRef = React.useRef<HTMLDivElement>(null);
  const { w: measured, ready, fs } = useChartMetrics(boxRef);
  const vbW = measured || VB_W;
  const [svgRef, vx, cursorHandlers] = useSvgCursor(vbW);
  const gradId = "area-grad-" + React.useId().replace(/:/g, "");
  const sync = useSyncNodes();

  /* ── the synced cursor (D0834) ─────────────────────────────────────
     ABOVE THE EMPTY-DATA EARLY RETURN, for the reason MultiLine's copy states
     at length: a hook after a conditional return makes hook ORDER depend on
     whether data has landed. Both callbacks close over consts declared below
     and both bail before touching one on the render where they do not exist.

     THE X AXIS HERE IS INDEX-LINEAR, NOT TIME-LINEAR, and that is the whole
     reason this projection is not a one-liner. `xOf(i)` spaces samples evenly
     regardless of when they were taken, so t -> x has to find the bracketing
     pair and interpolate between them; a naive `(t - t0)/(t1 - t0)` would place
     the crosshair correctly only while the samples happen to be evenly spaced
     in time, which is exactly the assumption `windowSamples`' stride breaks. */
  const xAtTime = (tt: number): number => {
    if (n <= 1) return xOf(0);
    if (tt <= tAt(0)) return xOf(0);
    if (tt >= tAt(n - 1)) return xOf(n - 1);
    let lo2 = 0, hi2 = n - 1;
    while (hi2 - lo2 > 1) { const m = (lo2 + hi2) >> 1; if (tAt(m) <= tt) lo2 = m; else hi2 = m; }
    const a = tAt(lo2), b = tAt(hi2);
    return xOf(lo2) + (b > a ? (tt - a) / (b - a) : 0) * (xOf(hi2) - xOf(lo2));
  };
  /** The inverse, so the WRITE side publishes a moment rather than snapping to
   *  a sample — a coarse-strided ratio series would otherwise drag the hero's
   *  crosshair in visible jumps. */
  const tAtX = (px: number): number => {
    const f = Math.min(1, Math.max(0, (px - padL) / Math.max(1, innerW)));
    const fi = f * (n - 1);
    const i0 = Math.floor(fi), i1 = Math.min(n - 1, i0 + 1);
    return tAt(i0) + (fi - i0) * (tAt(i1) - tAt(i0));
  };

  React.useEffect(() => {
    if (!synced || !data?.length || vx == null) return;
    setTimeCursor(tAtX(vx));
  });

  /* `useTimeCursorSync` rather than `useProjectedCursor`, and the difference is
     forced rather than stylistic: this chart's domain is `tAt(0) .. tAt(n-1)`,
     and `tAt` is declared BELOW the early return. Passing those as arguments
     would evaluate them during render, in the temporal dead zone — TS catches
     it, and the fix is not to hoist a dozen consts but to do the guard where it
     is already safe, inside the post-render callback. `containsT` is still the
     single predicate and there is still no clamp anywhere near it. */
  useTimeCursorSync((s) => {
    if (!synced || !data?.length || !containsT(s.t, tAt(0), tAt(n - 1))) {
      applySync(sync, null, "", [], NO_BOUNDS);
      return;
    }
    const tt = s.t;
    // Nearest sample IN TIME, which on an index-linear axis is not the nearest
    // sample in x whenever the stride is uneven.
    let bi = 0, bd = Infinity;
    for (let i = 0; i < n; i++) { const d = Math.abs(tAt(i) - tt); if (d < bd) { bd = d; bi = i; } }
    applySync(
      sync, xAtTime(tt), isoDay(tt),
      [{ value: format(data[bi]), x: xOf(bi), y: py(data[bi]) }],
      { left: padL, right: padL + innerW },
    );
  });

  // Empty state still mounts the MEASURED box — see EmptyBox.
  if (!data?.length) return <EmptyBox boxRef={boxRef} height={height} />;
  const n = data.length;
  const W = vbW;
  const padT = 14;
  const dateH = xLabels ? 22 : 8;
  const innerH = height - padT - dateH - 10;

  /* The band joins the extent BEFORE the scale is built — see the `band` prop's
     docblock. `warnLo`/`warnHi` are deliberately NOT included: the warn edges
     are open-ended by design (a null side never escalates), and letting them
     drive the domain would zoom a healthy chart out until its own series was a
     flat line across the middle. Healthy edges bound the domain; warn edges are
     clipped to it, which is the honest way round — the reader can always see
     where healthy ends. */
  const lo = Math.min(...data, ...(band ? [band.lo, band.hi] : []));
  const hi = Math.max(...data, ...(band ? [band.lo, band.hi] : []));
  let yMin: number, yMax: number;
  if (baseline === "zero") {
    yMin = Math.min(0, lo);
    yMax = hi * 1.05 || 1;
  } else {
    const pad = (hi - lo || Math.abs(hi) || 1) * 0.08;
    yMin = lo - pad;
    yMax = hi + pad;
  }
  const yRng = yMax - yMin || 1;
  const py = (v: number) => padT + innerH - ((v - yMin) / yRng) * innerH;
  const xOf = (i: number) => padL + (n <= 1 ? innerW / 2 : (i / (n - 1)) * innerW);

  const now = Date.now();
  const stepMs = (days * 86_400_000) / Math.max(1, n - 1);
  const tAt = (i: number) => (t && t[i] != null ? t[i] : now - (n - 1 - i) * stepMs);

  // Derived, as in CandleChart. `yInside` matters most here: sediment renders
  // AreaSeries at height 84, where a 54px left gutter is most of the chart.
  const yInside = W < 420;
  const yLabel = (v: number) => yLabelAt(yInside ? py(v) - 4 : py(v) + 3, fs.tick, xLabels ? height - 8 - fs.tick * CAP : height - 2);
  const yTicks = niceTicks(yMin, yMax, tickCount(innerH, fs.tick)).filter((v) => !Number.isNaN(yLabel(v)));
  const padL = yInside ? 8 : Math.ceil(estTextW(Math.max(0, ...yTicks.map((tk) => format(tk).length)), fs.tick)) + 10;
  const padR = Math.ceil(estTextW(format(data[n - 1]).length, fs.label)) + 14;
  const innerW = Math.max(10, W - padL - padR);
  const xStep = labelStep(n, innerW, fs.tick, 6);

  const hiIdx = data.reduce((m, v, i) => (v > data[m] ? i : m), 0);
  const loIdx = data.reduce((m, v, i) => (v < data[m] ? i : m), 0);
  const first = data[0], last = data[n - 1];
  const up = last >= first;
  const changePct = ((last - first) / (Math.abs(first) || 1)) * 100;
  const tickRects = yTicks.map((tk) => textRect(yInside ? padL + 3 : padL - 8, yLabel(tk), format(tk), fs.tick, yInside ? "start" : "end"));
  const change = (changePct >= 0 ? "▲ +" : "▼ ") + changePct.toFixed(1) + "%", changeFs = Math.round(fs.label * 1.15);
  // the change badge: in its corner, or beside a value of the axis that stands there
  const badgeX = tickRects.some((r) => rectsOverlap(r, textRect(padL + 4, padT + 4, change, changeFs, "start"))) ? Math.max(...tickRects.map((r) => r.right)) + 6 : padL + 4;

  const pts = data.map((v, i) => [xOf(i), py(v)] as [number, number]);
  const line = smoothPath(pts);
  const baseY = py(yMin);
  const area = `${line} L ${pts[n - 1][0]},${baseY} L ${pts[0][0]},${baseY} Z`;

  const cross = nearestIndex(vx, { padL, innerW, n });
  const cv = cross != null ? data[cross] : null;

  return (
    <div ref={boxRef} className={synced ? "chart-box mk-syncbox" : "chart-box"} style={{ width: "100%", minHeight: height }}>
    {ready ? (
    <>
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${height}`}
      width="100%"
      style={{ display: "block", touchAction: "pan-y", opacity: fade, transition: reduced ? "none" : "opacity var(--d-3) var(--e-standard)" /* D0651: 0.35s → --d-3 (closer to 300ms than 500ms) */ }}
      {...cursorHandlers}
      onPointerLeave={() => { cursorHandlers.onPointerLeave(); if (synced) clearTimeCursor(); }}
      onClick={() => { if (synced && vx != null) toggleTimeCursorPin(tAtX(vx), 0); }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Threshold band (D0832), FIRST so every later mark draws over it — a
          band that occludes its own series would be decoration winning over
          data. Rects are clamped to the plot box: the warn edges are
          open-ended by design, so an unclamped rect would paint outside the
          axes. `aria-hidden` because the band is restated as text in the
          panel's source note, and a screen reader should hear that sentence
          once rather than a pair of undescribed rectangles. */}
      {band ? (() => {
        const top = padT, bot = padT + innerH;
        const clampY = (y: number) => Math.max(top, Math.min(bot, y));
        const rect = (yA: number, yB: number, fill: string, op: number, k: string) => {
          const a = clampY(Math.min(yA, yB)), b = clampY(Math.max(yA, yB));
          return b - a > 0.5
            ? <rect key={k} x={padL} y={a} width={innerW} height={b - a} fill={fill} opacity={op} />
            : null;
        };
        return (
          <g aria-hidden="true" data-band="1">
            {band.warnHi != null ? rect(py(band.hi), py(band.warnHi), "var(--y-50)", 0.07, "wh") : null}
            {band.warnLo != null ? rect(py(band.warnLo), py(band.lo), "var(--y-50)", 0.07, "wl") : null}
            {rect(py(band.lo), py(band.hi), "var(--g-50)", 0.09, "ok")}
            <line x1={padL} y1={clampY(py(band.lo))} x2={padL + innerW} y2={clampY(py(band.lo))}
              stroke="var(--g-50)" strokeOpacity="0.34" strokeDasharray="3 3" />
            <line x1={padL} y1={clampY(py(band.hi))} x2={padL + innerW} y2={clampY(py(band.hi))}
              stroke="var(--g-50)" strokeOpacity="0.34" strokeDasharray="3 3" />
          </g>
        );
      })() : null}

      {/* y gridlines + labels */}
      {yTicks.map((tk) => (
        <g key={"y" + tk}>
          <line x1={padL} y1={py(tk)} x2={padL + innerW} y2={py(tk)} stroke={GRID} strokeDasharray="2 4" />
          {yInside ? null : <text x={padL - 8} y={yLabel(tk)} textAnchor="end" fontFamily="var(--f-mono)" fontSize={fs.tick} fill={AXIS}>{format(tk)}</text>}
        </g>
      ))}

      {/* x date ticks */}
      {xLabels ? data.map((_, i) => (i % xStep === 0 ? (
        <g key={"x" + i}>
          <line x1={xOf(i)} y1={padT + innerH} x2={xOf(i)} y2={padT + innerH + 4} stroke="var(--mark)" />
          <text x={dateX(xOf(i), fmtDate(tAt(i), days), fs.tick, W, (innerW * xStep) / (n - 1 || 1))} y={height - 6} textAnchor="middle" fontFamily="var(--f-mono)" fontSize={fs.tick} fill={AXIS}>{fmtDate(tAt(i), days)}</text>
        </g>
      ) : null)) : null}

      {/* area + line */}
      <g opacity={stale ? 0.5 : 1}>
        <path d={area} fill={`url(#${gradId})`} stroke="none" />
        <path d={line} fill="none" stroke={color} strokeWidth="1.6" style={{ filter: `drop-shadow(0 0 3px ${color})` }} />
      </g>

      {yInside ? yTicks.map((tk) => <OnPlate key={"y" + tk} x={padL + 3} y={yLabel(tk)} size={fs.tick}>{format(tk)}</OnPlate>) : null}

      {/* high / low markers — the dot is unconditional (there IS a high/low
          point there); the text label is a nicety that yields when it can't
          be shown without colliding. Measured on sediment's "Fee depth-
          profile" AreaSeries (fees sorted high→low, so hiIdx is always 0 —
          the dot sits right at the y-axis, clamped to padL+22 same as every
          width) at 390, 1440 AND 2560 — reproduces at every width because
          it's driven by hiIdx/data shape, not viewport: intersecting pairs
          against the fixed furniture, e.g. "1,000,000 p/B" (top y-tick) ∥
          "908,857 p/B" (hi-marker label), and "908,857 p/B" (hi-marker
          label) ∥ "▼ -98.3%" (the change badge, also anchored top-left).

          ROUND 3: dropping the label outright cost the max/min value
          itself whenever the peak sits at a series index the edge-clamp
          pins next to fixed furniture — measured on NetworkPage's
          difficulty chart at 1440×900 with the peak at index 0 (oldest
          block, leftmost): hiX clamps to padL+22, landing hi's label on
          both the change badge (padL+4, padT+4) and, independently, lo's
          label on the last-value pill — both markers vanished, including
          the chart's own maximum. `resolveMarkerLabel` now tries the
          natural position, then flips to the opposite side of the dot,
          then steps in from whichever plot edge is closer, then both
          together — the same four-way search for hi and lo through one
          function, so the geometry exists once. lo is resolved against
          hi's FINAL chosen box (post-nudge), not hi's original one — if hi
          moved, lo's obstacle moved with it. Dropping remains the fallback
          when no candidate clears every collision, and the two things that
          were never geometric collisions — a label verbatim-matching a
          tick, and hi/lo verbatim-matching each other — are still resolved
          by dropping, never nudging: repeating the same text elsewhere in
          the box is not new information regardless of position.

          None of the three things a marker label can collide with there
          should move to make room: a tick's position IS the value it
          names, the change badge is a fixed corner annotation, and the dot
          is the only unambiguous "this is the high/low point" marker. So
          the LABEL is what yields — using estTextW/fontPx-derived boxes
          rather than a guessed pixel constant — and (ROUND 3, below) it
          yields by MOVING first: nudged to the opposite side of the dot,
          then stepped horizontally inward, before ever being dropped. An
          exact text duplicate of a TICK is suppressed outright, never
          nudged: a marker repeating a tick verbatim is not new information
          regardless of where it lands, so there is nowhere nudging could
          put it that would help.

          ROUND 2: the round-1 fix above still shipped a live
          "15,000 p/B" ∥ "15,000 p/B" collision on the same chart, at all
          four widths — a first pass assumed that pair was lo-vs-tick, same
          shape as the hi-vs-tick case above, and reused this comment's own
          reasoning instead of rendering it. It was wrong. Dumping every
          <text> in this chart's own <svg> (viewBox "0 0 1155.375 188") at
          1440 via a live probe: the six y-tick labels sit at x=91 (left
          edge, text-anchor=end) — nowhere near x=1044, and none of them
          reads "15,000". hi's label is correctly ABSENT (it collides with
          the top tick and the badge, per the paragraph above — round 1 got
          that part right). The only "15,000 p/B" pair rendered is: the LO
          marker (x=1044.375, text-anchor=middle, fill=AXIS — this is
          `loX`/`loY` below, clamped to padL+innerW-22 same as every width
          since the fee series is sorted high→low and lo is always the
          LAST point) and the LAST-VALUE PILL text (fill=var(--surface-base)
          — the one drawn in the "last-value line + pill" block further
          down, at local coords (padR-6)/2, 3.5 inside a
          `translate(padL+innerW+3, py(last))` group). Because this
          series is sorted descending, `last === data[loIdx]` structurally
          — the pill always shows the SAME number as the lo marker, and
          both sit in the same right-edge gutter. The pill was never in
          `fixedRects`; only ticks and the badge were. Fixed by adding it. */}
      {markers && n > 1 ? (() => {
        const hiText = format(data[hiIdx]);
        const hiX = Math.min(Math.max(xOf(hiIdx), padL + 22), padL + innerW - 22);
        const hiY = py(data[hiIdx]) - 6;
        const loText = format(data[loIdx]);
        const loX = Math.min(Math.max(xOf(loIdx), padL + 22), padL + innerW - 22);
        const loY = py(data[loIdx]) + 13;

        // Everything a marker label must not collide with: every y-tick
        // label, the change badge, and the last-value pill (all three are
        // fixed furniture — their position IS the value/meaning they
        // carry, so on a collision the MARKER label is what yields, never
        // these). The pill's box is read straight off the same geometry
        // its own JSX below uses (translate(padL+innerW+3, py(last)),
        // width padR-6, height 16) rather than re-deriving a text rect for
        // it — it's a solid rect with light text, so the collision that
        // matters is the box, not just the glyphs inside it.
        // Beside a tick it keeps a distance too: "420 sat 424 sat" reads as one text.
        const fixedRects = [...tickRects.map((r) => ({ ...r, left: r.left - 8, right: r.right + 8 })), textRect(badgeX, padT + 4, change, changeFs, "start")];
        fixedRects.push({
          left: padL + innerW + 3,
          right: padL + innerW + 3 + (padR - 6),
          top: py(last) - 8,
          bottom: py(last) + 8,
        });

        // A verbatim match of a y-tick is not a geometric collision — it's
        // the same number appearing twice — so it is dropped outright,
        // never a nudge candidate (see ROUND 3 above).
        const hiIsTickDup = yTicks.some((tk) => format(tk) === hiText);
        const loIsTickDup = yTicks.some((tk) => format(tk) === loText);
        const plotBox = { left: padL, right: padL + innerW, top: padT, bottom: padT + innerH };

        const hiPos = hiIsTickDup ? null
          : resolveMarkerLabel(hiText, hiX, hiY, py(data[hiIdx]) + 13, plotBox, fs.label, fixedRects);
        const showHi = hiPos != null;

        // lo yields to hi first — its dot already renders at opacity 0.65
        // against hi's full-strength 1 (see the two <circle> below), so the
        // file already treats lo as the secondary marker. It is resolved
        // against hi's FINAL chosen box, not hi's original one — if hi
        // nudged, lo's obstacle nudged with it. hiText === loText is a
        // duplicate of hi's own rendered label, not a collision (nudging
        // can't fix "these are the same word"), so it drops lo outright —
        // but only when hi is actually shown; an unshown hi leaves nothing
        // for lo to repeat.
        const loDup = loIsTickDup || (showHi && hiText === loText);
        const loAvoid = showHi
          ? [...fixedRects, textRect(hiPos!.x, hiPos!.y, hiText, fs.label, "middle")]
          : fixedRects;
        const loPos = loDup ? null
          : resolveMarkerLabel(loText, loX, loY, py(data[loIdx]) - 6, plotBox, fs.label, loAvoid);
        const showLo = loPos != null;

        return (
          <g fontFamily="var(--f-mono)" fontSize={fs.label}>
            <circle cx={xOf(hiIdx)} cy={py(data[hiIdx])} r="2" fill={color} />
            {/* on the side of its dot that the curve is on, a label needs a plate */}
            {!showHi ? null : hiPos!.y === hiY ? <text x={hiPos!.x} y={hiPos!.y} textAnchor="middle" fill={AXIS}>{hiText}</text>
              : <OnPlate mid x={hiPos!.x} y={hiPos!.y} size={fs.label}>{hiText}</OnPlate>}
            <circle cx={xOf(loIdx)} cy={py(data[loIdx])} r="2" fill={color} opacity={0.65} />
            {!showLo ? null : loPos!.y === loY ? <text x={loPos!.x} y={loPos!.y} textAnchor="middle" fill={AXIS}>{loText}</text>
              : <OnPlate mid x={loPos!.x} y={loPos!.y} size={fs.label}>{loText}</OnPlate>}
          </g>
        );
      })() : null}

      {/* last-value line + pill */}
      <line x1={padL} y1={py(last)} x2={padL + innerW} y2={py(last)} stroke={color} strokeWidth="0.8" strokeDasharray="1 3" opacity={0.8} />
      <g transform={`translate(${padL + innerW + 3}, ${py(last)})`}>
        <rect x="0" y="-8" width={padR - 6} height="16" rx="2" fill={color} />
        <text x={(padR - 6) / 2} y="3.5" textAnchor="middle" fontFamily="var(--f-mono)" fontSize={fs.label} fill="var(--surface-base)" fontWeight={600}>{format(last)}</text>
      </g>

      {/* period-change badge */}
      {n > 1 ? (
        <g transform={`translate(${badgeX}, ${padT + 4})`}>
          <text fontFamily="var(--f-mono)" fontSize={changeFs} fill={up ? UP_STROKE : DN_STROKE} fontWeight={600}>
            {change}
          </text>
        </g>
      ) : null}

      {stale ? (
        <text data-decorative x={W / 2} y={padT + innerH / 2} textAnchor="middle" fontFamily="var(--f-mono)" fontSize={Math.max(fs.label * 2, Math.min(34, W * 0.09))} fill="var(--ink-20)" opacity={0.25} letterSpacing="0.3em">STALE</text>
      ) : null}

      {/* crosshair + readout. UNSYNCED callers (sediment's fee depth-profile,
          /live/network's three panels) keep this exactly as it was — index
          hover, ChartTip, no shared cursor. A synced caller renders the
          skeleton below instead, so the two never draw at once. */}
      {!synced && cv != null ? (
        <g pointerEvents="none">
          <line x1={xOf(cross!)} y1={padT} x2={xOf(cross!)} y2={padT + innerH} stroke="var(--mark)" strokeDasharray="2 3" />
          <line x1={padL} y1={py(cv)} x2={padL + innerW} y2={py(cv)} stroke="var(--mark)" strokeDasharray="2 3" />
          <circle cx={xOf(cross!)} cy={py(cv)} r="2.5" fill={color} />
          <ChartTip
            x={xOf(cross!)}
            y={padT + 6}
            bounds={{ left: padL, right: padL + innerW }}
            width={130}
            height={xLabels ? 32 : 20}
            rows={xLabels
              ? [{ value: fmtDate(tAt(cross!), days), color: AXIS }, { value: format(cv), color: "var(--ink-80)" }]
              : [{ value: format(cv), color: "var(--ink-80)" }]}
          />
        </g>
      ) : null}

      {synced ? (
        <g pointerEvents="none" data-sync-cursor="">
          <line
            ref={sync.line} y1={padT} y2={padT + innerH}
            stroke="var(--line)" strokeWidth={0.8} strokeDasharray="3 3"
            style={{ display: "none" }}
          />
          <circle
            r="2.5" fill={color}
            ref={(el) => { sync.dots.current[0] = el; }}
            style={{ display: "none" }}
          />
        </g>
      ) : null}
    </svg>
    {synced ? (
      <div ref={sync.tip} className="mk-tip" data-sync-tip="" hidden style={{ top: padT + 6, width: TIP_W }}>
        <b ref={(el) => { sync.rows.current[0] = el; }} />
        <span className="mk-tip-row">
          <i aria-hidden="true" style={{ background: color }} />
          <span className="mk-tip-k">{syncLabel}</span>
          <span className="mk-tip-v" ref={(el) => { sync.rows.current[1] = el; }} />
        </span>
      </div>
    ) : null}
    </>
    ) : null}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════
   BarSeries — responsive bars + real axes + gridlines + hover value.
   Hi-fi replacement for the fixed-pixel MiniBar.
   ════════════════════════════════════════════════════════════════════ */

export interface BarSeriesProps {
  data: number[];
  /** optional per-bar x labels (e.g. piconero/B bin edges). */
  labels?: string[];
  /** low/high captions at the axis ends when per-bar labels are omitted. */
  endLabels?: [string, string];
  t?: number[];
  days?: number;
  height?: number;
  color?: string;
  format?: (v: number) => string;
  baseline?: "auto" | "zero";
  stale?: boolean;
  /** optional on-chart vertical marker at a fractional bucket index (e.g. the
   *  median fee bucket). Drawn at the center of bucket `index`. */
  marker?: { index: number; label?: string };
}

function BarSeriesImpl({
  data,
  labels,
  endLabels,
  t,
  days = 7,
  height = 200,
  color = "var(--p-50)",
  format = (v) => String(Math.round(v)),
  baseline = "zero",
  stale = false,
  marker,
}: BarSeriesProps) {
  const reduced = useReducedMotion();
  const fade = useMountFade(reduced);
  const boxRef = React.useRef<HTMLDivElement>(null);
  const { w: measured, ready, fs } = useChartMetrics(boxRef);
  const vbW = measured || VB_W;
  const [svgRef, vx, cursorHandlers] = useSvgCursor(vbW);

  // Empty state still mounts the MEASURED box — see EmptyBox.
  if (!data?.length) return <EmptyBox boxRef={boxRef} height={height} />;
  const n = data.length;
  const W = vbW;
  const padT = 14;
  const dateH = 22;
  const innerH = height - padT - dateH - 10;

  const lo = Math.min(0, ...data);
  const hi = Math.max(0, ...data);
  const yMin = baseline === "zero" ? Math.min(0, lo) : lo - (hi - lo || 1) * 0.08;
  const yMax = hi * 1.05 || 1;
  const yRng = yMax - yMin || 1;
  const py = (v: number) => padT + innerH - ((v - yMin) / yRng) * innerH;

  const yInside = W < 420;
  const yLabel = (v: number) => yLabelAt(yInside ? py(v) - 4 : py(v) + 3, fs.tick, labels || endLabels || t ? height - 8 - fs.tick * CAP : height - 2);
  const yTicks = niceTicks(yMin, yMax, tickCount(innerH, fs.tick)).filter((v) => !Number.isNaN(yLabel(v)));
  const padL = yInside ? 8 : Math.ceil(estTextW(Math.max(0, ...yTicks.map((tk) => format(tk).length)), fs.tick)) + 10;
  const padR = 16;
  const innerW = Math.max(10, W - padL - padR);

  const slot = innerW / n;
  const bw = Math.max(1, slot - Math.max(1.5, slot * 0.2));
  const bx = (i: number) => padL + i * slot + (slot - bw) / 2;

  const maxIdx = data.reduce((m, v, i) => (v > data[m] ? i : m), 0);
  const xStep = labelStep(n, innerW, fs.tick, labels ? Math.max(...labels.map((l) => l.length)) : 6);
  const now = Date.now();
  const baseY = py(Math.max(0, yMin));

  // The strided sequence (every xStep'th label) always leaves room for
  // itself by construction — labelStep derives xStep from the same
  // estTextW this uses. The FINAL label is the odd one out: it is worth
  // showing (it's the newest bar) even when it doesn't land on the stride,
  // but forcing it unconditionally — the old `|| i === n - 1` — collided
  // with the last strided label whenever (n-1) wasn't itself a multiple of
  // xStep. Measured on sediment's 20-block "Stratigraphy log" BarSeries at
  // 390px: strided labels rendered #3700104 #3700106 … #3700120 #3700122,
  // then the unconditional clause forced #3700123 right beside #3700122
  // and the two bounding boxes intersected (at 1440/2560 the stride
  // collapses to 1, so every index is "strided" and the clause is a no-op —
  // this is a narrow-width defect only). Rather than eyeball a pixel gap,
  // compare the two labels' estTextW widths against their actual
  // center-to-center distance, with the same breathing room
  // labelStep already budgets between strided neighbours, and only add the
  // final label when it clears the last strided one — otherwise the
  // strided sequence is left to stand alone, same trade as the AreaSeries
  // marker-label fix below: a nicety yields rather than colliding.
  const lastStrideIdx = Math.floor((n - 1) / xStep) * xStep;
  // `labels` is expected to have one entry per `data` point, but nothing
  // enforces that at the type level (no current call site mismatches —
  // NetworkPage.tsx:443,465 both pass a full-length array). A short
  // `labels[]` used to just render `undefined` for the missing indices
  // (React drops a nullish child silently — a cosmetic degradation, not a
  // crash). Indexing straight into `.length` below turned that into a
  // throw that unmounts the whole chart. Guard restores the old
  // degradation: skip the collision math (so the final label renders
  // unconditionally, same as before this existed) when either index it
  // needs isn't actually in the array.
  const finalLabelCollides = !!(
    labels && lastStrideIdx !== n - 1 &&
    labels[lastStrideIdx] != null && labels[n - 1] != null &&
    (() => {
      const wPrev = estTextW(labels[lastStrideIdx].length, fs.tick);
      const wLast = estTextW(labels[n - 1].length, fs.tick);
      const gapNeeded = (wPrev + wLast) / 2 + fs.tick * LABEL_GAP; // the breathing room of labelStep
      const gapActual = (bx(n - 1) + bw / 2) - (bx(lastStrideIdx) + bw / 2);
      return gapActual < gapNeeded;
    })()
  );

  // Slot-based, same shape as CandleChart (each datum owns a `slot`-wide
  // column, bar narrower than the slot) — see chart-kit's slotIndex doc.
  const cross = slotIndex(vx, { padL, slot, cw: bw, n });
  const cv = cross != null ? data[cross] : null;
  /** Bucket label at hover: a "lo–hi" range when per-bar edge labels are
   *  available (histogram bars), else the bare "#N" index as before. */
  const crossLabel = (i: number): string => {
    if (!labels) return `#${i + 1}`;
    const edgeLo = labels[i];
    const edgeHi = i + 1 < labels.length ? labels[i + 1] : undefined;
    return edgeHi ? `${edgeLo}–${edgeHi}` : edgeLo;
  };

  return (
    <div ref={boxRef} className="chart-box" style={{ width: "100%", minHeight: height }}>
    {ready ? (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${height}`}
      width="100%"
      style={{ display: "block", touchAction: "pan-y", opacity: fade, transition: reduced ? "none" : "opacity var(--d-3) var(--e-standard)" /* D0651: 0.35s → --d-3 (closer to 300ms than 500ms) */ }}
      {...cursorHandlers}
    >
      {/* y gridlines + labels */}
      {yTicks.map((tk) => (
        <g key={"y" + tk}>
          <line x1={padL} y1={py(tk)} x2={padL + innerW} y2={py(tk)} stroke={GRID} strokeDasharray="2 4" />
          {yInside ? null : <text x={padL - 8} y={yLabel(tk)} textAnchor="end" fontFamily="var(--f-mono)" fontSize={fs.tick} fill={AXIS}>{format(tk)}</text>}
        </g>
      ))}

      {/* x labels */}
      {labels ? data.map((_, i) => (i % xStep === 0 || (i === n - 1 && !finalLabelCollides) ? (
        <text key={"x" + i} x={bx(i) + bw / 2} y={height - 6} textAnchor="middle" fontFamily="var(--f-mono)" fontSize={fs.tick} fill={AXIS}>{labels[i]}</text>
      ) : null)) : endLabels ? (
        <>
          <text x={padL} y={height - 6} textAnchor="start" fontFamily="var(--f-mono)" fontSize={fs.tick} fill={AXIS}>{endLabels[0]}</text>
          <text x={padL + innerW} y={height - 6} textAnchor="end" fontFamily="var(--f-mono)" fontSize={fs.tick} fill={AXIS}>{endLabels[1]}</text>
        </>
      ) : t ? data.map((_, i) => (i % xStep === 0 ? (
        <text key={"x" + i} x={bx(i) + bw / 2} y={height - 6} textAnchor="middle" fontFamily="var(--f-mono)" fontSize={fs.tick} fill={AXIS}>{fmtDate(t[i] ?? now, days)}</text>
      ) : null)) : null}

      {/* bars */}
      <g opacity={stale ? 0.5 : 1}>
        {data.map((v, i) => {
          const y = py(v);
          const h = Math.max(0, baseY - y);
          const isMax = i === maxIdx;
          return (
            <rect key={i} x={bx(i)} y={Math.min(y, baseY)} width={bw} height={h}
              rx={Math.min(1.5, bw / 3)} fill={color}
              opacity={cross === i ? 1 : 0.4 + (v / (hi || 1)) * 0.55}
              style={{ filter: isMax ? `drop-shadow(0 0 4px ${color})` : undefined }} />
          );
        })}
      </g>

      {yInside ? yTicks.map((tk) => <OnPlate key={"y" + tk} x={padL + 3} y={yLabel(tk)} size={fs.tick}>{format(tk)}</OnPlate>) : null}

      {/* optional median (or other) marker, anchored to a bucket center */}
      {marker && marker.index >= 0 && marker.index <= n ? (() => {
        const mx = padL + (marker.index + 0.5) * slot, label = marker.label ?? "", w = estTextW(label.length, fs.tick);
        // right of its line, or left of it, or over it where neither side has the room; and below an axis value that stands there
        const lx = mx + 4 + w <= W - 3 ? mx + 4 : mx - 4 - w >= 3 ? mx - 4 - w : Math.max(3, W - 3 - w);
        const values = yTicks.map((tk) => textRect(yInside ? padL + 3 : padL - 8, yLabel(tk), format(tk), fs.tick, yInside ? "start" : "end"));
        let ly = padT + 10;
        while (ly < padT + innerH && values.some((r) => rectsOverlap(r, textRect(lx - 3, ly - 1, label, fs.tick, "start")))) ly += 1;
        return (
          <g pointerEvents="none">
            <line x1={mx} y1={padT} x2={mx} y2={padT + innerH}
              stroke="var(--tk-accent)" strokeWidth="1" strokeDasharray="4 3" opacity={0.85} />
            {marker.label ? (
              <OnPlate x={lx} y={ly} size={fs.tick} fill="var(--tk-accent)">{label}</OnPlate>
            ) : null}
          </g>
        );
      })() : null}

      {stale ? (
        <text data-decorative x={W / 2} y={padT + innerH / 2} textAnchor="middle" fontFamily="var(--f-mono)" fontSize={Math.max(fs.label * 2, Math.min(34, W * 0.09))} fill="var(--ink-20)" opacity={0.25} letterSpacing="0.3em">STALE</text>
      ) : null}

      {/* crosshair + hover readout */}
      {cv != null ? (
        <g pointerEvents="none">
          <ChartCrosshair x={bx(cross!) + bw / 2} y1={padT} y2={padT + innerH} />
          <ChartTip
            x={bx(cross!) + bw}
            y={padT + 6}
            bounds={{ left: padL, right: padL + innerW }}
            rows={[
              { value: crossLabel(cross!), color: AXIS },
              { value: format(cv), color: "var(--ink-80)" },
            ]}
          />
        </g>
      ) : null}
    </svg>
    ) : null}
    </div>
  );
}

/* ── memo boundaries (v6.0.8) ───────────────────────────────────────
   MarketsPage subscribes to the live feed, so every tick re-renders it — and
   with no memo boundary anywhere, re-invoked every chart body above. That is
   a per-point normalise + domain scan over up to 7 series × 365 points
   (MultiLine/AreaSeries/BarSeries), producing byte-identical output.

   No dep-array surgery was needed: every data prop is a direct read of
   `hist.<series>.data`, and useMarketHistory's base effect is keyed
   [wantDeep, retryNonce] — independent of the feed AND, since p3·12, of the
   range — so those arrays keep a stable identity across a preset click. The
   one prop that was NOT stable was the `format` callback, passed as an inline
   arrow at several call sites; those are hoisted to module scope so this
   boundary actually holds. */
export const MultiLine = React.memo(MultiLineImpl);
export const AreaSeries = React.memo(AreaSeriesImpl);
export const BarSeries = React.memo(BarSeriesImpl);
