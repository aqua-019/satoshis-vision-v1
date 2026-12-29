/**
 * moneromempool/Field.tsx — the projected-block cell (MM-2,
 * XMRIRISH-20261221-31): one canvas, one loop, three painters.
 *
 * Every position, word and flight is decided in `field.ts`; this file paints
 * them and moves them. The look and the motion are ported from this repo's own
 * mockup (docs/v7-mockups/moneromempool.html, cell `data-k="7"`).
 *
 * ── WHEN IT MOVES ───────────────────────────────────────────────────────
 * One `requestAnimationFrame` loop, at most 30 frames a second, for whichever
 * face is on show. Block and tiles stop it as soon as nothing moves. The storm
 * keeps it while it is on show. `observeDrawable` stops it for all three in a
 * hidden tab and off screen; reduced motion and a held (stale) answer never
 * start it. Whenever the loop may not run, the picture is one still drawing of
 * the answer, and a block that arrives simply replaces it: a flight that was
 * missed is not replayed.
 *
 * ── WHAT FLIES ──────────────────────────────────────────────────────────
 * Only ids from a mined block's own list (`mined`), matched to the field by id,
 * and each to the slab of its own block. The queue answer usually loses them
 * seconds before the live feed learns of the block, so what left keeps its seat
 * until a list names it, or until no list is left that could (`waitOver`).
 *
 * ── WHAT IS ON THE CANVAS ───────────────────────────────────────────────
 * `stand` is the newest answer laid out around what waits (`waitingSet`), and
 * `pic` is what is drawn: `stand` where the field may move, the plain answer
 * where it may not. The labels, the hash and the pointer all go by `pic`.
 *
 * The canvas draws no text: every word is DOM, laid over it. So is the one button that
 * opens a transaction: the canvas has no parts that a keyboard could reach.
 */

import * as React from "react";
import { mulberry32 } from "@/design/prng";
import { observeDrawable } from "@/design/usePageActive";
import { readReducedMotion, useReducedMotion } from "@/design/useReducedMotion";
import { DASH, NO_MODEL_WORDS, UNAVAILABLE_WORDS, fI, type QueueAnswer, type QueueStatus } from "./model";
import {
  FACES,
  NARROW_W,
  PAD,
  REMEMBER_MS,
  TILE_COLS,
  drawnSet,
  faceLabel,
  figuresOf,
  flightList,
  fnv,
  geometryOf,
  joinSeat,
  labelTops,
  layoutHash,
  MARK_H,
  markTops,
  nextEndRows,
  placeAt,
  placeBeside,
  pointWords,
  restWords,
  runBox,
  seatOf,
  stateWord,
  strengthOf,
  tileParts,
  txAtSeat,
  waitOver,
  waitWord,
  waitingSet,
  type Blocks,
  type Box,
  type Drawn,
  type DrawnTx,
  type Face,
  type Figures,
  type Geometry,
  type Left,
  type TilePart,
} from "./field";
import { useSteps, type OnOpen } from "./bits";

/* ── helpers ported from the mockup ────────────────────────────────────── */

type XY = { x: number; y: number };

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** The storm's wind. */
const wind = (x: number, y: number, t: number): [number, number] => [
  Math.sin(y * 0.031 + t * 0.7) + Math.cos(x * 0.023 - t * 0.5) * 0.8,
  Math.cos(x * 0.027 - t * 0.6) - Math.sin(y * 0.019 + t * 0.4) * 0.8,
];

/** The vessel's current: the curl of a seeded value noise. */
const NOISE = (() => {
  const r = mulberry32(0x5bd1e995);
  return Float32Array.from({ length: 512 }, r);
})();
function noise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx);
  const at = (a: number, b: number) => NOISE[((a * 73856093) ^ (b * 19349663)) & 511];
  const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * sx;
  const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * sx;
  return a + (b - a) * fy * fy * (3 - 2 * fy);
}
const swell = (x: number, y: number, t: number) => noise(x * 0.016 + t * 0.11, y * 0.016) * 0.7 + noise(x * 0.041 + 7.3, y * 0.041 - t * 0.07) * 0.3;
const current = (x: number, y: number, t: number): XY => ({
  x: (swell(x, y + 1.5, t) - swell(x, y - 1.5, t)) / 3,
  y: -(swell(x + 1.5, y, t) - swell(x - 1.5, y, t)) / 3,
});

const FRAME_MS = 33;
const FADE_S = 0.33;
/** The ribbon's settle stroke (moneromempool.css `--T`): a flight ends with it. */
const STROKE_MS = 1950;
const FLIGHT_MIN_MS = 600;
/** The critically damped spring that seats a grain. */
const SPRING = 6.638 / 0.6;

const FLY = 0;
const SETTLE = 1;
const SEATED = 2;

/** One transaction's grains. */
interface Grains {
  t: DrawnTx;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  tx: Float32Array;
  ty: Float32Array;
  /** A seeded number per grain: its delay, its jitter. */
  r: Float32Array;
  st: Uint8Array;
  still: boolean;
  born: number;
  /** 1, falling to 0 once the transaction has left. */
  alpha: number;
  gone: boolean;
  fly: Flight | null;
}
interface Flight {
  t0: number;
  /** s */
  T: number;
  to: XY;
}
/** One transaction's storm cluster. */
interface Cluster {
  t: DrawnTx;
  hx: number;
  hy: number;
  x: number;
  y: number;
  phase: number;
  dots: { a: number; r: number; s: number; tx: number; ty: number }[];
  alpha: number;
  gone: boolean;
  fly: { t0: number; delay: number; T: number } | null;
}

export interface FieldInfo {
  word: string | null;
  hash: string;
  geo: Geometry | null;
  /** What is on the canvas. */
  pic: Drawn | null;
}

/** What the painter is told: the answer's drawn set, every id it lists, its figures and its tip. */
interface Scene {
  drawn: Drawn | null;
  listed: ReadonlySet<string>;
  fig: Figures;
  tip: number | null;
  held: boolean;
}

/** A tracked transaction and its label in the vessel. */
export interface Track {
  n: number;
  id: string;
}
interface Mark extends Track {
  el: HTMLElement | null;
  w: number;
  h: number;
  css: string;
  /** Block: the row it stands on and the top of its number, px. */
  y: number | null;
  top: number;
  /** Storm: the place beside the cluster it took last, and the label's box while it has one. */
  k: number;
  box: Box | null;
  /** Block and tiles: the word at what is drawn of it, and its size, which it keeps. */
  tag: HTMLElement | null;
  tagW: number;
  tagH: number;
  tagCss: string;
}

/** A fee tier as the rate line needs it. */
export type Join = { rate: number; block: number | null };
/** What the tiers and the table can light in the field. The cell fills it while it stands. */
export interface FieldLink {
  point(id: string | null): void;
  join(t: Join | null): void;
}
export const fieldLink = (): FieldLink => ({ point: () => {}, join: () => {} });

class Painter {
  private c: CanvasRenderingContext2D;
  private k = 1;
  private W = 0;
  private H = 0;
  private geo: Geometry | null = null;
  private base: HTMLCanvasElement | null = null;
  private col: string[] = [];
  private org = "";
  private ink = "";
  private ground = "";
  private trk = "";

  private scene: Scene = { drawn: null, listed: new Set(), fig: figuresOf(null), tip: null, held: false };
  private chain: Omit<Blocks, "tip"> = { newest: null, settled: null };
  private stand: Drawn | null = null;
  private pic: Drawn | null = null;
  private face: Face = "block";
  private drawable = false;
  /** Under the pointer in the vessel, and under it in the table. */
  private hover: string | null = null;
  private lit: string | null = null;
  private joins: Join | null = null;
  private marks: Mark[] = [];
  private labels: Box[] = [];

  private raf = 0;
  private running = false;
  private last = 0;
  /** Seconds of motion so far; stands still while the loop does. */
  private T = 0;

  private grains = new Map<string, Grains>();
  private clusters = new Map<string, Cluster>();
  private parts: TilePart[] = [];
  private fade: { from: HTMLCanvasElement; t: number; T: number } | null = null;
  private gusts: { x: number; y: number; age: number }[] = [];
  private gustSeed = mulberry32(7);
  private barFill = 0;

  /** What left the picture, with the seat it had. `waits`: it left the pool, and a list that is still to come may say why. */
  private left = new Map<string, Left & { t: DrawnTx; waits: boolean }>();
  /** What a block took: not drawn again while a late answer still lists it. */
  private taken = new Map<string, number>();

  constructor(
    private cv: HTMLCanvasElement,
    private onInfo: (i: FieldInfo) => void,
  ) {
    this.c = cv.getContext("2d") as CanvasRenderingContext2D;
  }

  destroy() {
    this.stop();
  }

  /* ── what the page tells it ─────────────────────────────────────────── */

  resize() {
    const w = this.cv.clientWidth;
    const h = this.cv.clientHeight;
    const k = Math.min(2, window.devicePixelRatio || 1);
    if (w < 10 || h < 10 || (w === this.W && h === this.H && k === this.k)) return;
    this.W = w;
    this.H = h;
    this.k = k;
    this.cv.width = Math.round(w * k);
    this.cv.height = Math.round(h * k);
    const cs = getComputedStyle(this.cv);
    const v = (n: string) => cs.getPropertyValue(n).trim();
    this.col = [v("--t1"), v("--t2"), v("--t3"), v("--t4"), v("--i35")];
    this.org = v("--d");
    this.ink = v("--tx");
    this.ground = v("--sk");
    this.trk = v("--trk");
    this.relay();
  }

  show(scene: Scene) {
    const was = this.scene.drawn;
    const stood = this.stand;
    const elsewhere = this.pic !== stood;
    this.scene = scene;
    const now = performance.now();
    for (const [id, x] of this.left) {
      if (now - x.at > REMEMBER_MS) this.left.delete(id);
      else x.later ||= scene.drawn !== was;
    }
    for (const [id, at] of this.taken) if (now - at > REMEMBER_MS) this.taken.delete(id);
    if (!scene.drawn) {
      this.left.clear();
      this.stand = null;
      this.relay();
      return;
    }
    const here = new Set(scene.drawn.txs.map((t) => t.id));
    for (const t of stood?.txs ?? []) {
      // a row that richer ones pushed past the collar is still pending: it does not wait
      if (!t.waits && !here.has(t.id) && !this.taken.has(t.id)) this.left.set(t.id, { t, at: now, known: this.chain.newest, later: false, waits: !scene.listed.has(t.id) });
    }
    for (const id of here) this.left.delete(id);
    const stand = waitingSet(scene.drawn, this.waiting(now));
    this.stand = stand;
    // what found no place in it is not brought back later
    const placed = new Set(stand.txs.map((t) => t.id));
    for (const [id, x] of this.left) x.waits &&= placed.has(id);
    // the first answer, and any answer that may not move, is laid out at once; so is the first after a plain picture
    if (!was || elsewhere || !this.W || !this.mayMove()) {
      this.relay();
      return;
    }
    const geo = geometryOf(this.W, this.H, scene.drawn.median, scene.drawn.limit, scene.drawn.grains);
    if (!this.geo || geo.pitch !== this.geo.pitch || geo.cols !== this.geo.cols || geo.lipY !== this.geo.lipY || geo.colY !== this.geo.colY) {
      this.relay();
      return;
    }
    this.pic = stand;
    if (this.face === "block") this.layGrains(stand, geo);
    else if (this.face === "storm") this.layClusters(stand, true);
    else {
      const sig = (d: Drawn | null) => d?.txs.map((t) => t.id).join();
      if (sig(was) !== sig(scene.drawn) || sig(stood) !== sig(stand)) this.crossFade(stood?.txs.filter((t) => !placed.has(t.id) && !this.taken.has(t.id)).length ?? 0);
      this.parts = tileParts(stand);
    }
    this.wake();
  }

  setFace(face: Face) {
    if (face === this.face) return;
    this.face = face;
    this.hover = null;
    this.relay();
  }

  setDrawable(on: boolean) {
    if (on === this.drawable) return;
    this.drawable = on;
    this.still();
  }

  /** Whether it may move has changed. */
  still() {
    if (!this.mayMove() || this.pic !== this.stand) this.relay();
    else this.wake();
  }

  /** What left and may still turn out to be in a block. The wait of the others ends here. */
  private waiting(now: number): DrawnTx[] {
    const b = { ...this.chain, tip: this.scene.tip };
    const out: DrawnTx[] = [];
    for (const x of this.left.values()) if ((x.waits &&= !waitOver(x, b, now))) out.push(x.t);
    return out;
  }

  /**
   * How far the chain and its lists have come, and the lists that came with it. What a list names flies to its own
   * slab, what no list can explain any more fades, the rest settles around those that still wait.
   */
  blocks(chain: Omit<Blocks, "tip">, lists: readonly { ids: readonly string[]; to: XY }[], sinceStroke: number) {
    this.chain = chain;
    const d = this.scene.drawn;
    const stood = this.stand;
    if (!d || !stood) return;
    const now = performance.now();
    const shown = new Map(stood.txs.filter((t) => !this.taken.has(t.id)).map((t) => [t.id, t]));
    const off = lists.flatMap(({ ids, to }) => {
      const list = flightList(ids, shown, this.left, now).map((id) => ({ t: shown.get(id) ?? (this.left.get(id) as { t: DrawnTx }).t, to }));
      for (const id of ids) this.taken.set(id.toLowerCase(), now);
      for (const { t } of list) this.left.delete(t.id);
      return list;
    });
    const waited = stood.txs.filter((t) => t.waits).length;
    const waiting = this.waiting(now);
    // nothing flies, and nobody's wait has ended
    if (!off.length && waiting.length === waited) return;
    const stand = waitingSet(d, waiting);
    this.stand = stand;
    if (!this.mayMove() || !this.geo) {
      this.relay();
      return;
    }
    const T = Math.max(FLIGHT_MIN_MS, STROKE_MS - sinceStroke) / 1000;
    if (this.face === "block") {
      for (const { t, to } of off) {
        let g = this.grains.get(t.id);
        if (!g || g.fly) {
          g = this.newGrains(t, this.geo);
          this.grains.set(t.id, g);
        }
        // from the seat it had, on the way out if it had started to fade
        g.gone = false;
        g.still = false;
        g.alpha = 1;
        g.fly = { t0: this.T, T, to };
        for (let i = 0; i < g.x.length; i++) {
          g.vx[i] = g.x[i];
          g.vy[i] = g.y[i];
        }
      }
      if (stand !== stood) this.layGrains(stand, this.geo);
    } else if (this.face === "storm") {
      off.forEach(({ t }, i) => {
        const c = this.clusters.get(t.id) ?? this.newCluster(t, false);
        this.clusters.set(t.id, c);
        c.gone = false;
        c.alpha = 1;
        const delay = Math.min(T * 0.35, i * 0.012);
        c.fly = { t0: this.T, delay, T: T - delay };
      });
      if (stand !== stood) this.layClusters(stand, true);
    } else {
      const stay = new Set(stand.txs.map((t) => t.id));
      const out = [...shown.keys()].filter((id) => this.taken.has(id) || !stay.has(id)).length;
      if (out) this.crossFade(out);
      this.parts = tileParts(stand);
    }
    this.pic = stand;
    this.wake();
  }

  /** The drawn transactions, in the order of their seats. */
  ids(): string[] {
    return this.pic?.txs.filter((t) => !this.taken.has(t.id)).map((t) => t.id) ?? [];
  }

  /** Where one is drawn. */
  where(id: string): XY | null {
    const t = this.find(id);
    if (!t || !this.geo || !this.pic) return null;
    if (this.face === "block") return seatOf(this.geo, t.start);
    if (this.face === "storm") return this.clusters.get(id) ?? null;
    const { cw, top, k } = this.tileBox(this.pic);
    const p = this.parts.find((q) => this.pic?.txs[q.tx].id === id);
    return p ? { x: (p.col + 0.5) * cw, y: top + p.y * k } : null;
  }

  /** A drawn transaction by its id. */
  find(id: string): DrawnTx | null {
    return this.pic?.txs.find((t) => t.id === id && !this.taken.has(id)) ?? null;
  }

  /** The transaction under a point, or null. */
  pick(x: number, y: number): DrawnTx | null {
    const d = this.pic;
    if (!d || !this.geo) return null;
    let hit: DrawnTx | null = null;
    if (this.face === "block") hit = txAtSeat(this.geo, d, x, y);
    else if (this.face === "storm") {
      let best = 22;
      for (const c of this.clusters.values()) {
        const r = Math.hypot(c.x - x, c.y - y);
        if (r < best && !c.fly && !c.gone) {
          best = r;
          hit = c.t;
        }
      }
    } else {
      const { cw, top, k } = this.tileBox(d);
      const col = Math.floor(x / cw);
      const p = this.parts.find((q) => q.col === col && y >= top + q.y * k && y < top + (q.y + q.h) * k);
      hit = p ? d.txs[p.tx] : null;
    }
    return hit && !this.taken.has(hit.id) ? hit : null;
  }

  point(id: string | null, by: "hover" | "lit" = "hover") {
    if (id === this[by]) return;
    this[by] = id;
    if (!this.running) this.draw();
  }

  /** The rate line of the tier under the pointer. */
  join(t: Join | null) {
    this.joins = t;
    if (!this.running) this.draw();
  }

  /** The tracked transactions, after every commit of the cell: its labels may have changed as well. */
  track(list: readonly Track[], ves: HTMLElement) {
    const boxOf = (e: HTMLElement): Box => ({ x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight });
    this.labels = [...ves.querySelectorAll<HTMLElement>(".mm-vl:not(.mm-mk)")].map(boxOf);
    const was = this.marks;
    this.marks = list.map((t) => {
      // no number in the tiles, which have no edge for it
      const el = ves.querySelector<HTMLElement>(`[data-mm-mark="${t.n}"]`);
      const tag = ves.querySelector<HTMLElement>(`[data-mm-tag="${t.n}"]`);
      const old = was.find((m) => m.el === el && m.tag === tag && m.id === t.id);
      return old ?? { ...t, el, w: el?.offsetWidth ?? 0, h: el?.offsetHeight ?? 0, css: "", y: null, top: 0, k: 0, box: null, tag, tagW: tag?.offsetWidth ?? 0, tagH: tag?.offsetHeight ?? 0, tagCss: "" };
    });
    if (!this.running && (was.length || this.marks.length)) this.draw();
  }

  /* ── the loop ───────────────────────────────────────────────────────── */

  private mayMove(): boolean {
    return this.drawable && !this.scene.held && !readReducedMotion();
  }

  /** Starts the loop when something is to move; otherwise one drawing. */
  private wake() {
    if (this.W && !this.running) {
      if (this.mayMove() && this.moving()) {
        this.running = true;
        this.last = 0;
        this.raf = requestAnimationFrame(this.frame);
      } else this.draw();
    }
    this.tell();
  }

  private stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private frame = (ts: number) => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.frame);
    if (this.last && ts - this.last < FRAME_MS) return;
    const dt = this.last ? Math.min(0.1, (ts - this.last) / 1000) : FRAME_MS / 1000;
    this.last = ts;
    this.T += dt;
    this.step(dt);
    this.draw(dt);
    if (!this.moving()) {
      this.stop();
      this.tell();
    }
  };

  private moving(): boolean {
    if (this.face === "storm") return this.clusters.size > 0;
    if (this.face === "tiles") return this.fade !== null;
    for (const g of this.grains.values()) if (!g.still) return true;
    return false;
  }

  private step(dt: number) {
    if (this.face === "block") this.stepGrains(dt);
    else if (this.face === "storm") this.stepStorm(dt);
    else if (this.fade && (this.fade.t += dt) >= this.fade.T) this.fade = null;
  }

  /** Lays the whole scene out at once, stops the loop, and starts it again if it may. */
  private relay() {
    this.stop();
    this.fade = null;
    this.grains.clear();
    this.clusters.clear();
    this.parts = [];
    this.T = 0;
    const a = this.scene.drawn;
    this.geo = a && this.W ? geometryOf(this.W, this.H, a.median, a.limit, a.grains) : null;
    const d = (this.pic = this.mayMove() ? this.stand : a);
    if (this.W) this.paintBase();
    if (d && this.geo) {
      if (this.face === "block") this.layGrains(d, this.geo, true);
      else if (this.face === "storm") {
        this.gustSeed = mulberry32(7);
        this.gusts = Array.from({ length: 130 }, () => ({ x: this.gustSeed() * this.W, y: this.gustSeed() * this.H, age: this.gustSeed() * 140 }));
        this.barFill = this.barTarget();
        this.layClusters(d, false);
      } else this.parts = tileParts(d);
    }
    // the loop's first frame is a moment away, and a resized canvas is blank until then
    if (this.W && this.mayMove() && this.moving()) this.draw();
    this.wake();
  }

  private tell() {
    const d = this.pic;
    const hash = d && this.geo ? layoutHash(this.geo, d) : "";
    const ds = this.cv.dataset;
    ds.face = this.face;
    ds.hash = hash;
    ds.moving = String(this.running);
    this.onInfo({
      word: stateWord({ drawn: d !== null, face: this.face, reduced: readReducedMotion(), drawable: this.drawable, moving: this.running }),
      hash,
      geo: this.geo,
      pic: d,
    });
  }

  /* ── the tracked transactions' labels ───────────────────────────────── */

  /** Puts each number level with its row, or each storm label beside its cluster. A label with no place is not shown. */
  private place() {
    const { geo } = this;
    const on = this.marks.map((m) => (geo ? this.find(m.id) : null));
    if (this.face !== "storm" && geo) this.name(on, geo);
    if (this.face === "block" && geo) {
      const seats = on.map((t) => (t && !this.grains.get(t.id)?.fly ? seatOf(geo, t.start).y : null));
      const here = seats.filter((y): y is number => y !== null);
      const tops = markTops(here, 0, this.H);
      this.marks.forEach((m, i) => {
        m.y = seats[i];
        if (m.y !== null) m.top = tops.shift() as number;
        this.set(m, m.y === null ? "" : `visibility:visible;right:0;top:${m.top.toFixed(1)}px`);
      });
      return;
    }
    const b = this.bar();
    const area = { x: 4, y: 4, w: b.x - 14, h: this.H - 8 };
    const taken = [...this.labels];
    const at = this.marks.map((m, i) => {
      const c = on[i] && this.face === "storm" ? this.clusters.get(m.id) : undefined;
      return c && !c.fly && !c.gone ? c : null;
    });
    this.marks.forEach((m, i) => {
      const c = at[i];
      // clear of the other rings where there is such a place close by, for a label's ground would cut them
      const rings = at.flatMap((o) => (o && o !== c ? [{ x: o.x - 18, y: o.y - 18, w: 36, h: 36 }] : []));
      const p = c && (placeBeside(c, m.w, m.h, [...taken, ...rings], area, m.k, 14) ?? placeBeside(c, m.w, m.h, taken, area, m.k));
      m.box = p && p.box;
      if (p) {
        m.k = p.k;
        taken.push(p.box);
      }
      this.set(m, p ? `visibility:visible;left:${p.box.x.toFixed(1)}px;top:${p.box.y.toFixed(1)}px` : "");
    });
  }

  /** Puts the word `tracked` at what is drawn of each. Where there is no room for it, the number at the edge and the outline have to do. */
  private name(on: readonly (DrawnTx | null)[], geo: Geometry) {
    const block = this.face === "block", d = this.pic;
    const own = on.map((t): Box | null => {
      if (!t || !d) return null;
      if (block) return this.grains.get(t.id)?.fly ? null : runBox(geo, t);
      const { cw, top, k } = this.tileBox(d), at = d.txs.indexOf(t), parts = this.parts.filter((p) => p.tx === at);
      if (!parts.length) return null;
      const [l, r] = [parts[0].col, parts[parts.length - 1].col], [t0, t1] = [Math.min(...parts.map((p) => p.y)), Math.max(...parts.map((p) => p.y + p.h))];
      return { x: l * cw, y: top + t0 * k, w: (r - l + 1) * cw, h: (t1 - t0) * k };
    });
    const area = block ? { x: 4, y: 4, w: this.W - PAD.r - 6, h: this.H - 8 } : { x: 4, y: 46, w: this.W - 8, h: this.H - 50 };
    const taken = [...this.labels];
    this.marks.forEach((m, i) => {
      const o = own[i], w = m.tagW, h = m.tagH;
      // clear of what is drawn of the others where there is such a place, for the word's ground hides what is under it
      const others = own.flatMap((x) => (x && x !== o ? [x] : []));
      const p = o && (placeAt(o, w, h, [...taken, ...others], area) ?? placeAt(o, w, h, taken, area));
      if (p) taken.push(p);
      const css = p ? `visibility:visible;left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px` : "";
      if (m.tag && css !== m.tagCss) m.tag.style.cssText = m.tagCss = css;
    });
  }

  private set(m: Mark, css: string) {
    if (m.el && css !== m.css) m.el.style.cssText = m.css = css;
  }

  /* ── block: one grain for about 100 bytes ───────────────────────────── */

  private newGrains(t: DrawnTx, geo: Geometry): Grains {
    const f = () => new Float32Array(t.n);
    const rnd = mulberry32(fnv(t.id));
    const g: Grains = { t, x: f(), y: f(), vx: f(), vy: f(), tx: f(), ty: f(), r: f(), st: new Uint8Array(t.n).fill(SEATED), still: true, born: 0, alpha: 1, gone: false, fly: null };
    for (let i = 0; i < t.n; i++) {
      const s = seatOf(geo, t.start + i);
      g.x[i] = g.tx[i] = s.x;
      g.y[i] = g.ty[i] = s.y;
      g.r[i] = rnd();
    }
    return g;
  }

  private layGrains(d: Drawn, geo: Geometry, atOnce = false) {
    const here = new Set<string>();
    for (const t of d.txs) {
      if (this.taken.has(t.id)) continue;
      here.add(t.id);
      const g = this.grains.get(t.id);
      if (!g || g.gone) {
        const n = this.newGrains(t, geo);
        this.grains.set(t.id, n);
        if (atOnce) continue;
        // poured from the mouth
        const sx = PAD.l + 16 + mulberry32(fnv(t.id) ^ 0x9e3779b9)() * Math.max(8, geo.fw - 32);
        for (let i = 0; i < t.n; i++) {
          n.x[i] = sx + (n.r[i] - 0.5) * geo.pitch * 3;
          n.y[i] = PAD.t - 6 - i * 2.6 - n.r[i] * 8;
          n.vx[i] = (n.r[i] - 0.5) * 30;
          n.vy[i] = 70 + n.r[i] * 40;
          n.st[i] = FLY;
        }
        n.born = this.T;
        n.still = false;
        continue;
      }
      if (g.fly || (g.t.start === t.start && g.t.n === t.n)) {
        g.t = t;
        continue;
      }
      if (g.t.n !== t.n) {
        this.grains.set(t.id, this.newGrains(t, geo));
        continue;
      }
      g.t = t;
      g.still = false;
      for (let i = 0; i < t.n; i++) {
        const s = seatOf(geo, t.start + i);
        g.tx[i] = s.x;
        g.ty[i] = s.y;
        if (g.st[i] === SEATED) g.st[i] = SETTLE;
      }
    }
    for (const [id, g] of this.grains) {
      if (here.has(id) || g.fly) continue;
      g.gone = true;
      g.still = false;
    }
  }

  private stepGrains(dt: number) {
    const geo = this.geo as Geometry;
    const e = Math.exp(-SPRING * dt);
    for (const [id, g] of this.grains) {
      if (g.gone) {
        g.alpha -= dt / FADE_S;
        if (g.alpha <= 0) this.grains.delete(id);
        continue;
      }
      if (g.fly) {
        if (this.T - g.fly.t0 >= g.fly.T) this.grains.delete(id);
        else this.stepFlight(g, g.fly, geo);
        continue;
      }
      if (g.still) continue;
      let live = false;
      for (let i = 0; i < g.x.length; i++) {
        if (g.st[i] === SEATED) continue;
        live = true;
        if (g.st[i] === FLY) {
          const c = current(g.x[i], g.y[i], this.T);
          const pull = Math.min(1, 2.2 * dt);
          g.vx[i] += (c.x * 2600 - g.vx[i]) * pull;
          g.vy[i] += (c.y * 2600 + 95 - g.vy[i]) * pull;
          g.x[i] += g.vx[i] * dt;
          g.y[i] += g.vy[i] * dt;
          const lo = PAD.l + 2;
          const hi = PAD.l + geo.fw - 2;
          if (g.x[i] < lo || g.x[i] > hi) {
            g.vx[i] = Math.abs(g.vx[i]) * (g.x[i] < lo ? 0.5 : -0.5);
            g.x[i] = g.x[i] < lo ? lo : hi;
          }
          if (g.y[i] >= g.ty[i] - geo.pitch * 3 || this.T - g.born > 2.4) g.st[i] = SETTLE;
          continue;
        }
        const ux = g.x[i] - g.tx[i];
        const uy = g.y[i] - g.ty[i];
        const cx = g.vx[i] + SPRING * ux;
        const cy = g.vy[i] + SPRING * uy;
        g.x[i] = g.tx[i] + (ux + cx * dt) * e;
        g.y[i] = g.ty[i] + (uy + cy * dt) * e;
        g.vx[i] = (g.vx[i] - SPRING * cx * dt) * e;
        g.vy[i] = (g.vy[i] - SPRING * cy * dt) * e;
        if (Math.abs(g.x[i] - g.tx[i]) < 0.25 && Math.abs(g.y[i] - g.ty[i]) < 0.25 && Math.abs(g.vx[i]) < 3 && Math.abs(g.vy[i]) < 3) {
          g.x[i] = g.tx[i];
          g.y[i] = g.ty[i];
          g.vx[i] = g.vy[i] = 0;
          g.st[i] = SEATED;
        }
      }
      g.still = !live;
    }
  }

  /** In flight `vx`/`vy` hold the point it left from; the path is a function of time, so it ends on time. */
  private stepFlight(g: Grains, f: Flight, geo: Geometry) {
    const t = this.T - f.t0;
    for (let i = 0; i < g.x.length; i++) {
      const delay = f.T * 0.4 * clamp01(((g.vx[i] - PAD.l) / geo.fw) * 0.7 + g.r[i] * 0.3);
      const q = clamp01((t - delay) / (f.T - delay));
      const p = ease(q);
      const sway = Math.sin(q * Math.PI) * (g.r[i] - 0.5) * 70;
      g.tx[i] = g.x[i];
      g.ty[i] = g.y[i];
      g.x[i] = g.vx[i] + (f.to.x - g.vx[i]) * p + sway * 0.4;
      g.y[i] = g.vy[i] + (f.to.y - g.vy[i]) * p + sway;
    }
  }

  /** The vessel behind the grains: drawn once per layout, copied per frame. */
  private paintBase() {
    const b = (this.base ??= document.createElement("canvas"));
    b.width = this.cv.width;
    b.height = this.cv.height;
    const c = b.getContext("2d") as CanvasRenderingContext2D;
    c.setTransform(this.k, 0, 0, this.k, 0, 0);
    c.strokeStyle = this.ink;
    c.globalAlpha = 0.16;
    c.strokeRect(PAD.l - 0.5, PAD.t - 0.5, this.W - PAD.l - PAD.r + 1, this.H - PAD.t - PAD.b + 1);
    const geo = this.geo;
    if (!geo) return;
    const right = PAD.l + geo.fw;
    const deep = geo.lipY - geo.colY;
    c.save();
    c.beginPath();
    c.rect(PAD.l, geo.colY, geo.fw, deep);
    c.clip();
    c.globalAlpha = 0.07;
    c.beginPath();
    for (let x = -deep; x < geo.fw + deep; x += 9) {
      c.moveTo(PAD.l + x, geo.colY);
      c.lineTo(PAD.l + x + deep, geo.lipY);
    }
    c.stroke();
    c.restore();
    c.globalAlpha = 0.16;
    c.beginPath();
    c.moveTo(PAD.l, geo.colY + 0.5);
    c.lineTo(right, geo.colY + 0.5);
    c.stroke();
    // the current's threads, above the lip
    c.strokeStyle = this.org;
    c.globalAlpha = 0.08;
    c.beginPath();
    for (let i = 0; i < 54; i++) {
      let x = PAD.l + ((i * 97) % geo.fw);
      let y = PAD.t + 6 + ((i * 53) % Math.max(20, geo.colY - PAD.t - 12));
      c.moveTo(x, y);
      for (let s = 0; s < 10; s++) {
        const f = current(x, y, 0);
        x += f.x * 180;
        y += f.y * 180 + 3.2;
        if (x < PAD.l || x > right || y > geo.lipY) break;
        c.lineTo(x, y);
      }
    }
    c.stroke();
  }

  private drawBlock() {
    const { c, geo } = this;
    if (this.base) c.drawImage(this.base, 0, 0, this.W, this.H);
    const d = this.pic;
    if (!geo || !d) return;
    const s = geo.g;
    const half = s / 2;
    for (const g of this.grains.values()) {
      c.fillStyle = this.col[g.t.rank ?? 4];
      if (!g.still) c.globalAlpha = Math.max(0, g.alpha);
      for (let i = 0; i < g.x.length; i++) {
        if (g.still && (!i || (g.t.start + i) % geo.cols === 0)) c.globalAlpha = strengthOf(geo, g.t.start, g.t.start + i);
        c.fillRect(g.x[i] - half, g.y[i] - half, s, s);
      }
      if (g.still || g.gone) continue;
      // a short trail behind whatever is quick
      c.strokeStyle = this.col[g.t.rank ?? 4];
      c.lineWidth = Math.max(1.5, s * 0.8);
      c.globalAlpha = 0.35;
      c.beginPath();
      for (let i = 0; i < g.x.length; i++) {
        const vx = g.fly ? (g.x[i] - g.tx[i]) * 30 : g.vx[i];
        const vy = g.fly ? (g.y[i] - g.ty[i]) * 30 : g.vy[i];
        const v = Math.hypot(vx, vy);
        const len = Math.min(9, v * 0.012);
        if (len <= 1.5) continue;
        c.moveTo(g.x[i] - (vx / v) * len, g.y[i] - (vy / v) * len);
        c.lineTo(g.x[i], g.y[i]);
      }
      c.stroke();
    }
    c.lineWidth = 1;
    const right = PAD.l + geo.fw;
    const line = (y: number) => {
      c.beginPath();
      c.moveTo(PAD.l, Math.round(y) + 0.5);
      c.lineTo(right, Math.round(y) + 0.5);
      c.stroke();
    };
    c.strokeStyle = this.org;
    c.globalAlpha = 0.75;
    c.setLineDash([4, 3]);
    line(geo.lipY);
    c.setLineDash([]);
    // the fill's own level
    c.globalAlpha = 0.35;
    if (d.grains) line(PAD.t + geo.fh - Math.ceil(d.grains / geo.cols) * geo.pitch);
    c.globalAlpha = 0.75;
    const end = nextEndRows(geo, d);
    if (end !== null) {
      c.strokeStyle = this.ink;
      line(PAD.t + geo.fh - end * geo.pitch);
    }
    const seat = this.joins && joinSeat(d, this.joins);
    if (seat !== null) {
      c.strokeStyle = this.ink;
      c.setLineDash([2, 2]);
      line(PAD.t + geo.fh - Math.floor(seat / geo.cols) * geo.pitch);
      c.setLineDash([]);
    }
    c.fillStyle = c.strokeStyle = this.trk;
    for (const m of this.marks) {
      const g = this.grains.get(m.id);
      if (!g || g.gone) continue;
      for (const [r, a] of [[half + 1.5, 0.35], [half, 1]]) {
        c.globalAlpha = a;
        for (let i = 0; i < g.x.length; i++) c.fillRect(g.x[i] - r, g.y[i] - r, 2 * r, 2 * r);
      }
      if (m.y === null) continue;
      // a caret at the right edge, joined to its number where that had to make room
      c.beginPath();
      c.moveTo(right + 0.5, m.y);
      c.lineTo(right + 4.5, m.y - 3.5);
      c.lineTo(right + 4.5, m.y + 3.5);
      c.fill();
      c.beginPath();
      c.moveTo(right + 4, m.y);
      c.lineTo(right + 4, m.top + MARK_H / 2);
      c.stroke();
    }
    c.strokeStyle = this.ink;
    c.globalAlpha = 0.95;
    for (const id of [this.hover, this.lit]) {
      const h = id === null ? undefined : this.grains.get(id);
      if (h && !h.fly && !h.gone) for (let i = 0; i < h.x.length; i++) c.strokeRect(h.x[i] - half - 0.5, h.y[i] - half - 0.5, s + 1, s + 1);
    }
    c.globalAlpha = 1;
  }

  /* ── storm: one cluster per transaction ─────────────────────────────── */

  /** The next-block bar at the right: twice the median high, the lip half way. */
  private bar() {
    const w = 58;
    return { x: this.W - w - 14, y: 28, w, h: this.H - 56 };
  }

  private barTarget(): number {
    const d = this.scene.drawn;
    return d ? Math.min(1, this.scene.fig.nextWeight / (2 * d.median)) : 0;
  }

  private newCluster(t: DrawnTx, enter: boolean): Cluster {
    const r = mulberry32(fnv(t.id));
    const b = this.bar();
    const n = Math.min(420, Math.max(5, Math.round(t.weight / 110)));
    const hx = 30 + r() * Math.max(20, b.x - 90);
    const hy = 36 + r() * (this.H - 62);
    return {
      t, hx, hy, x: enter ? 6 + r() * 20 : hx, y: hy, phase: r() * 6.28,
      dots: Array.from({ length: n }, () => ({
        a: r() * 6.283, r: 2 + r() * Math.sqrt(n) * 2.1, s: 0.4 + r() * 1.1,
        tx: b.x + 3 + r() * (b.w - 6), ty: b.y + b.h * 0.5 + 3 + r() * (b.h * 0.5 - 6),
      })),
      alpha: 1, gone: false, fly: null,
    };
  }

  private layClusters(d: Drawn, enter: boolean) {
    const here = new Set<string>();
    for (const t of d.txs) {
      if (this.taken.has(t.id)) continue;
      here.add(t.id);
      const c = this.clusters.get(t.id);
      if (c && !c.gone) c.t = t;
      else this.clusters.set(t.id, this.newCluster(t, enter));
    }
    for (const [id, c] of this.clusters) if (!here.has(id) && !c.fly) c.gone = true;
  }

  private stepStorm(dt: number) {
    const b = this.bar();
    const k = dt * 60;
    const push = clamp01(this.scene.fig.fullness);
    for (const [id, c] of this.clusters) {
      if (c.fly) {
        if (this.T - c.fly.t0 - c.fly.delay >= c.fly.T) this.clusters.delete(id);
        continue;
      }
      if (c.gone && (c.alpha -= dt / FADE_S) <= 0) {
        this.clusters.delete(id);
        continue;
      }
      const v = wind(c.x, c.y, this.T * 0.6 + c.phase);
      c.x = Math.max(12, Math.min(b.x - 28, c.x + (v[0] * 0.22 + push * 0.15 + (c.hx - c.x) * 0.01) * k));
      c.y = Math.max(30, Math.min(this.H - 16, c.y + (v[1] * 0.18 + (c.hy - c.y) * 0.01) * k));
    }
    this.barFill += (this.barTarget() - this.barFill) * Math.min(1, dt * 4);
  }

  /** `dt` is 0 for a still drawing, which moves nothing. */
  private drawStorm(dt: number) {
    const { c, W, H } = this;
    const b = this.bar();
    const k = dt * 60;
    c.fillStyle = this.ground;
    c.globalAlpha = dt ? 0.36 : 1;
    c.fillRect(0, 0, W, H);
    if (!this.pic) return;
    const { fig } = this.scene;
    const push = clamp01(fig.fullness);

    c.globalCompositeOperation = "lighter";
    c.lineWidth = 1;
    for (const p of this.gusts) {
      let dx = 6;
      let dy = 0;
      let quick = false;
      if (dt) {
        const v = wind(p.x, p.y, this.T * (0.6 + push * 1.4));
        const vx = (0.4 + push * 1.8 + v[0] * (0.3 + push * 1.4)) * k;
        const vy = v[1] * (0.25 + push) * k;
        p.x += vx;
        p.y += vy;
        p.age += k;
        if (p.x > b.x - 10 || p.y < -4 || p.y > H + 4 || p.age > 140) {
          p.x = this.gustSeed() * W * 0.3;
          p.y = this.gustSeed() * H;
          p.age = 0;
        }
        dx = vx * 2.2;
        dy = vy * 2.2;
        quick = Math.hypot(vx, vy) / Math.max(k, 0.2) >= 1.6;
      }
      if (p.x > b.x - 10) continue;
      c.strokeStyle = this.col[quick ? 0 : 2];
      c.globalAlpha = quick ? 0.19 : 0.15;
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(p.x - dx, p.y - dy);
      c.stroke();
    }
    c.globalCompositeOperation = "source-over";

    // the bar: past the lip hatched, block 1's weight stacked by tier from the bottom
    c.save();
    c.beginPath();
    c.rect(b.x, b.y, b.w, b.h / 2);
    c.clip();
    c.strokeStyle = this.ink;
    c.globalAlpha = 0.07;
    c.beginPath();
    for (let i = -b.h; i < b.w; i += 7) {
      c.moveTo(b.x + i, b.y);
      c.lineTo(b.x + i + b.h / 2, b.y + b.h / 2);
    }
    c.stroke();
    c.restore();
    c.globalAlpha = 0.55;
    const tot = fig.nextTiers.reduce((s, x) => s + x, 0);
    let y = b.y + b.h;
    fig.nextTiers.forEach((w, i) => {
      if (!w) return;
      const h = (w / tot) * this.barFill * b.h;
      c.fillStyle = this.col[i];
      c.fillRect(b.x + 1, y - h, b.w - 2, h);
      y -= h;
    });
    let landing = false;
    for (const cl of this.clusters.values()) landing ||= cl.fly !== null;
    c.strokeStyle = landing ? this.org : this.ink;
    c.globalAlpha = landing ? 0.95 : 0.3;
    c.setLineDash(landing ? [] : [3, 3]);
    c.strokeRect(b.x + 0.5, b.y + 0.5, b.w, b.h);
    c.setLineDash([4, 4]);
    c.strokeStyle = this.org;
    c.globalAlpha = 0.75;
    c.beginPath();
    c.moveTo(b.x - 6, Math.round(b.y + b.h / 2) + 0.5);
    c.lineTo(b.x + b.w + 4, Math.round(b.y + b.h / 2) + 0.5);
    c.stroke();
    c.setLineDash([]);

    for (const [id, cl] of this.clusters) {
      const q = cl.fly ? ease(clamp01((this.T - cl.fly.t0 - cl.fly.delay) / cl.fly.T)) : 0;
      const rank = cl.t.rank ?? 4;
      const s = rank === 0 ? 2.2 : 1.6;
      c.fillStyle = this.hover === id || this.lit === id ? this.ink : this.col[rank];
      c.globalAlpha = Math.max(0, cl.alpha);
      for (const o of cl.dots) {
        const a = o.a + this.T * o.s * (4 - Math.min(3, rank)) * 0.5;
        const x = cl.x + Math.cos(a) * o.r;
        const yy = cl.y + Math.sin(a) * o.r * 0.8;
        c.fillRect(x + (o.tx - x) * q - s / 2, yy + (o.ty - yy) * q - s / 2, s, s);
      }
    }
    c.strokeStyle = this.trk;
    c.lineWidth = 1.5;
    for (const m of this.marks) {
      const cl = this.clusters.get(m.id);
      if (!cl || cl.fly) continue;
      c.globalAlpha = Math.max(0, cl.alpha);
      c.beginPath();
      c.arc(cl.x, cl.y, 16 + 1.5 * Math.sin(this.T * 3), 0, 6.2832);
      c.stroke();
      if (!m.box || m.k < 2) continue;
      // a label that is not level with its ring is joined to it
      const [dx, dy] = [m.box.x + (m.k % 2 ? m.w : 0) - cl.x, m.box.y + m.h / 2 - cl.y];
      const r = 18 / Math.hypot(dx, dy);
      c.beginPath();
      c.moveTo(cl.x + dx * r, cl.y + dy * r);
      c.lineTo(cl.x + dx, cl.y + dy);
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  /* ── tiles: area by weight ──────────────────────────────────────────── */

  private tileBox(d: Drawn) {
    // two rows of DOM labels stand above the tiles
    const top = 46;
    const deep = this.H - top - 6;
    return { top, deep, cw: this.W / TILE_COLS, k: deep / (d.median / (TILE_COLS / 2)) };
  }

  private crossFade(gone: number) {
    const from = document.createElement("canvas");
    from.width = this.cv.width;
    from.height = this.cv.height;
    from.getContext("2d")?.drawImage(this.cv, 0, 0);
    this.fade = { from, t: 0, T: gone > 3 ? 0.7 : 0.24 };
  }

  private drawTiles() {
    const { c, W, H } = this;
    const d = this.pic;
    if (!d) return;
    const tracked = new Set(this.marks.map((m) => m.id));
    const { top, deep, cw, k } = this.tileBox(d);
    const mid = W / 2;
    c.save();
    c.beginPath();
    c.rect(mid, top, mid, deep);
    c.clip();
    c.strokeStyle = this.ink;
    c.globalAlpha = 0.06;
    c.beginPath();
    for (let i = -deep; i < mid; i += 8) {
      c.moveTo(mid + i, top + deep);
      c.lineTo(mid + i + deep, top);
    }
    c.stroke();
    c.restore();
    const first = new Map<number, number>();
    const last = new Map<number, number>();
    this.parts.forEach((p, i) => {
      if (!first.has(p.tx)) first.set(p.tx, p.col);
      last.set(p.tx, i);
    });
    this.parts.forEach((p, i) => {
      const t = d.txs[p.tx];
      if (this.taken.has(t.id)) return;
      const e = last.get(p.tx) === i ? 1 : 0;
      c.globalAlpha = (first.get(p.tx) as number) >= TILE_COLS / 2 ? 0.42 : 1;
      c.fillStyle = this.col[t.rank ?? 4];
      c.fillRect(p.col * cw + 0.5, top + p.y * k + 0.5, cw - e, Math.max(1, p.h * k - e));
      const at = t.id === this.hover || t.id === this.lit;
      if (!at && !tracked.has(t.id)) return;
      const rim = (ink: string, wide: number, inset: number) => {
        c.strokeStyle = ink;
        c.lineWidth = wide;
        c.strokeRect(p.col * cw + inset, top + p.y * k + inset, cw - 2 * inset, Math.max(1, p.h * k - 2 * inset));
      };
      c.globalAlpha = 1;
      // a dark line inside the ring, which alone does not stand out from `fast`. In a narrow column the two are as wide as the ring, or they would hide the tier
      const lined = !at && p.h * k > 6, slim = lined && cw <= 9;
      rim(at ? this.ink : this.trk, at || slim ? 1 : 2, slim ? 0.5 : 1);
      if (lined) rim(this.ground, 1, slim ? 1.5 : 2.5);
    });
    c.lineWidth = 1;
    c.globalAlpha = 0.9;
    c.setLineDash([4, 4]);
    c.strokeStyle = this.org;
    c.beginPath();
    // from under the labels that stand across it
    c.moveTo(Math.round(mid) + 0.5, W < NARROW_W ? 44 : 22);
    c.lineTo(Math.round(mid) + 0.5, H - 2);
    c.stroke();
    c.setLineDash([]);
    c.globalAlpha = 1;
    if (this.fade) {
      // both pictures let the ground through, so each is given its share and the two are added: what is the same in both does not change
      const p = clamp01(this.fade.t / this.fade.T);
      const old = 1 - p * p * (3 - 2 * p);
      c.fillStyle = "#000";
      c.globalAlpha = 1 - old;
      c.globalCompositeOperation = "destination-in";
      c.fillRect(0, 0, W, H);
      c.globalAlpha = old;
      c.globalCompositeOperation = "lighter";
      c.drawImage(this.fade.from, 0, 0, W, H);
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = 1;
    }
  }

  private draw(dt = 0) {
    const { c } = this;
    c.setTransform(this.k, 0, 0, this.k, 0, 0);
    c.lineWidth = 1;
    if (this.face !== "storm" || !dt) c.clearRect(0, 0, this.W, this.H);
    if (this.marks.length) this.place();
    if (this.face === "block" || !this.pic) this.drawBlock();
    else if (this.face === "storm") this.drawStorm(dt);
    else this.drawTiles();
  }
}

/* ── the cell ──────────────────────────────────────────────────────────── */

/** A mined slab's face centre at rest, in the vessel's own coordinates. */
function landingOf(ves: HTMLElement, height: number): XY {
  const it = ves.closest(".mm")?.querySelector<HTMLElement>(`.mm-rib > [data-key="${height}"]`);
  const face = it?.querySelector<HTMLElement>(".mm-face");
  const rib = it?.parentElement;
  if (!it || !face || !rib) return { x: -60, y: -60 };
  const v = ves.getBoundingClientRect();
  const f = face.getBoundingClientRect();
  // `offsetLeft`, not the rect: the slab is still sliding to where it will stand
  const x = rib.getBoundingClientRect().left + it.offsetLeft - rib.scrollLeft + it.offsetWidth / 2;
  return { x: x - v.left, y: f.top + f.height / 2 - v.top };
}

const sameInfo = (a: FieldInfo, b: FieldInfo) => a.word === b.word && a.hash === b.hash && a.geo === b.geo && a.pic === b.pic;
const NO_IDS: ReadonlySet<string> = new Set();

export interface ProjectedCellProps {
  /** The held answer, or null. The same object until the next answer. */
  answer: QueueAnswer | null;
  /** Why there is none. */
  reason: Extract<QueueStatus, { kind: "unavailable" }>["reason"] | null;
  /** The held answer's age in the page's words, "" when it is live. */
  held: string;
  /** The page's own words for the state of the list, "" when it is live and whole. */
  note: string;
  /** The projected height, as on the slab. */
  height: number | null;
  /** The id list of each block that arrived this session, and how far those lists have come (`MmReads`). */
  mined: ReadonlyMap<number, readonly string[]>;
  settled: number | null;
  /** The tracked transactions. The same array until one is added or removed. */
  tracks: readonly Track[];
  link: FieldLink;
  chip: React.ReactNode;
  onOpen: OnOpen;
}

/**
 * Memoised: the page re-renders every second for its ages, and nothing here
 * depends on the second.
 */
export const ProjectedCell = React.memo(function ProjectedCell({ answer, reason, held, note, height, mined, settled, tracks, link, chip, onOpen }: ProjectedCellProps) {
  const id = React.useId();
  const cv = React.useRef<HTMLCanvasElement>(null);
  const ves = React.useRef<HTMLDivElement>(null);
  const tip = React.useRef<HTMLSpanElement>(null);
  const painter = React.useRef<Painter | null>(null);
  const [face, setFace] = React.useState<Face>("block");
  const [info, setInfo] = React.useState<FieldInfo>({ word: null, hash: "", geo: null, pic: null });
  const reduced = useReducedMotion();

  const drawn = React.useMemo(() => (answer ? drawnSet(answer) : null), [answer]);
  const fig = React.useMemo(() => figuresOf(answer), [answer]);
  const listed = React.useMemo(() => (answer ? new Set(answer.rows.map((r) => r.txid)) : NO_IDS), [answer]);

  React.useEffect(() => {
    const c = cv.current;
    if (!c) return;
    const p = new Painter(c, (n) => setInfo((o) => (sameInfo(o, n) ? o : n)));
    painter.current = p;
    const ro = new ResizeObserver(() => p.resize());
    ro.observe(c);
    const off = observeDrawable(c, (on) => p.setDrawable(on));
    link.point = (x) => p.point(x, "lit");
    link.join = (t) => p.join(t);
    return () => {
      Object.assign(link, fieldLink());
      off();
      ro.disconnect();
      p.destroy();
      painter.current = null;
    };
  }, [link]);

  const still = held !== "";
  const tipHeight = answer?.tip ?? null;
  const newest = height === null ? null : height - 1;
  React.useEffect(() => painter.current?.show({ drawn, listed, fig, tip: tipHeight, held: still }), [drawn, listed, fig, tipHeight, still]);
  React.useEffect(() => painter.current?.setFace(face), [face]);
  React.useEffect(() => painter.current?.still(), [reduced]);
  // no list of dependencies: a commit of this cell can move the labels that the marks keep clear of
  React.useEffect(() => {
    if (ves.current) painter.current?.track(tracks, ves.current);
  });

  // The stroke starts in the commit that moves the height; the block's own list
  // comes a read later, and a flight ends when the stroke does.
  const strokeAt = React.useRef(0);
  React.useEffect(() => {
    strokeAt.current = performance.now();
  }, [height]);
  const flown = React.useRef<typeof mined>(new Map());
  React.useEffect(() => {
    const was = flown.current;
    flown.current = mined;
    const v = ves.current;
    if (!v) return;
    const lists = [...mined].filter(([h, ids]) => was.get(h) !== ids).map(([h, ids]) => ({ ids, to: landingOf(v, h) }));
    painter.current?.blocks({ newest, settled }, lists, performance.now() - strokeAt.current);
  }, [mined, newest, settled]);

  /** Where the pointer or the arrow keys are, in the vessel's coordinates; null while neither is in it. `id`: what they stand on, where that may move. */
  const at = React.useRef<(XY & { by: "mouse" | "touch" | "keys"; id?: string }) | null>(null);
  const under = React.useCallback((): DrawnTx | null => {
    const p = at.current;
    return (p && (p.id ? painter.current?.find(p.id) : painter.current?.pick(p.x, p.y))) || null;
  }, []);
  /** Lights what is pointed at, and returns its words. */
  const point = React.useCallback((): string => {
    const el = tip.current;
    const v = ves.current;
    if (!el || !v) return "";
    const p = at.current;
    const t = under();
    // a finger is gone after its tap, so what it found is kept by id (a cluster drifts
    // away from the point), and a tap that found nothing leaves no point behind
    if (p?.by === "touch" && t) p.id = t.id;
    else if (p?.by === "touch") at.current = null;
    painter.current?.point(t ? t.id : null);
    v.dataset.on = t ? "1" : "0";
    el.hidden = !t;
    if (!p || !t) return "";
    const words = pointWords(t);
    el.textContent = words;
    el.style.left = `${Math.max(4, Math.min(v.clientWidth - el.offsetWidth - 4, p.x - el.offsetWidth / 2))}px`;
    el.style.top = `${p.y - el.offsetHeight - 12 > 2 ? p.y - el.offsetHeight - 12 : p.y + 18}px`;
    return words;
  }, [under]);
  const onPoint = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    at.current = { x: e.clientX - r.left, y: e.clientY - r.top, by: e.pointerType === "touch" ? "touch" : "mouse" };
    point();
  };
  const steps = useSteps(
    () => painter.current?.ids() ?? [],
    (id) => {
      const p = id === null ? null : painter.current?.where(id);
      if (p && id !== null) at.current = { x: p.x, y: p.y, by: "keys", id };
      else if (at.current?.by === "keys") at.current = null;
      return point();
    },
    (id, el) => onOpen({ kind: "tx", id }, el),
  );
  // a finger that lifts has not gone elsewhere: its line stays until the next touch
  const onLeave = (e: React.PointerEvent) => {
    if (e.type === "pointerleave" && e.pointerType === "touch") return;
    at.current = null;
    point();
  };
  // another face or a new answer puts something else under a pointer that stands still
  React.useEffect(() => {
    if (at.current) at.current.id = undefined;
  }, [face]);
  React.useEffect(() => void point(), [point, face, drawn]);

  const onKey = (e: React.KeyboardEvent) => {
    const step = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number | undefined>)[e.key];
    if (!step) return;
    e.preventDefault();
    const next = FACES[(FACES.indexOf(face) + step + FACES.length) % FACES.length];
    setFace(next);
    e.currentTarget.querySelector<HTMLElement>(`[data-mm-face="${next}"]`)?.focus();
  };

  const words = !answer
    ? UNAVAILABLE_WORDS[reason ?? "loading"]
    : !drawn
      ? NO_MODEL_WORDS
      : answer.total === 0
        ? "nothing pending"
        : "";
  const h = height === null ? DASH : fI(height);
  const { geo } = info;
  const pic = drawn && info.pic;
  const rest = pic ? restWords(pic) : "";
  const tops = geo && pic ? labelTops(geo, nextEndRows(geo, pic)) : null;
  const word = (pic && waitWord(pic.txs.filter((t) => t.waits).length, { tip: tipHeight, newest, settled })) || info.word;
  const lip = drawn ? `lip · the median · ${fig.median}` : "";
  const narrow = geo !== null && geo.w < NARROW_W;
  const collar = drawn ? `collar · the limit · ${(drawn.limit / 1000).toFixed(1)} KB` : "";

  return (
    <section className="mm-cell mm-proj" aria-labelledby={`${id}-t`} data-mm-field={drawn ? face : "none"} data-held={held ? "1" : undefined}>
      <div className="mm-hd">
        <h2 className="mm-t" id={`${id}-t`}>
          projected block
        </h2>
        {chip}
        <span className="mm-fig mm-hold">
          <span>
            <span data-mm-f="height">{h}</span> · 1 grain ≈ 100 B · <span data-mm-f="grains">{drawn ? fI(drawn.grains) : DASH}</span> grains
          </span>
        </span>
        <span className="mm-rt">
          <span className="mm-seg" role="radiogroup" aria-label="Projected block face" onKeyDown={onKey}>
            {FACES.map((f) => (
              <button key={f} type="button" role="radio" aria-checked={face === f} tabIndex={face === f ? 0 : -1} data-mm-face={f} onClick={() => setFace(f)}>
                {f}
              </button>
            ))}
          </span>
          <span className="mm-fig mm-word">{word ? <span data-mm-f="state">{word}</span> : null}</span>
        </span>
      </div>

      <div className="mm-ves" ref={ves} onPointerMove={onPoint} onPointerDown={onPoint} onPointerLeave={onLeave} onPointerCancel={onLeave}>
        <canvas ref={cv} role="img" aria-label={faceLabel(face, h, fig, words)} />
        {words ? (
          <span className="mm-vw" data-mm-f="words">
            {words}
          </span>
        ) : null}
        {tops && face === "block" ? (
          <>
            {held ? null : <span className="mm-vl mm-vl--l" style={{ top: 5 }}>mouth · arrivals pour here</span>}
            <span className="mm-vl mm-vl--r mm-vl--lip" data-mm-f="lip" style={{ top: tops.lip }}>{lip}</span>
            <span className="mm-vl mm-vl--r" data-mm-f="collar" style={{ top: tops.collar }}>{collar}</span>
            {tops.end !== null ? (
              <span className="mm-vl mm-vl--l mm-vl--end" data-mm-f="end" data-y={tops.endY?.toFixed(1)} style={{ top: tops.end }}>
                next block ends here
              </span>
            ) : null}
            {rest ? <span className="mm-vl mm-vl--r mm-vl--end" data-mm-f="rest" style={{ top: tops.rest }}>{rest}</span> : null}
          </>
        ) : null}
        {tops && face === "storm" ? (
          <>
            <span className="mm-vl mm-vl--bar" style={{ top: 6 }}>next block</span>
            <span className="mm-vl mm-vl--lip mm-vl--bl">lip</span>
            <span className="mm-vl mm-vl--bar" data-mm-f="bar" style={{ bottom: 5 }}>
              {Math.round(fig.nextWeight / 1000)}/{Math.round((drawn as Drawn).median / 1000)} KB
            </span>
            {rest ? <span className="mm-vl mm-vl--l mm-vl--end" data-mm-f="rest" style={{ bottom: 5 }}>{rest}</span> : null}
          </>
        ) : null}
        {tops && face === "tiles" ? (
          <>
            <span className="mm-vl mm-vl--l" style={{ top: narrow ? 24 : 3 }}>
              {narrow ? "← fee" : "← highest fee first"}
            </span>
            <span className="mm-vl mm-vl--r" data-mm-f="collar" style={{ top: 3 }}>{collar}</span>
            <span className={`mm-vl mm-vl--lip ${narrow ? "mm-vl--r" : "mm-vl--mid"}`} data-mm-f="lip" style={{ top: 24 }}>{lip}</span>
            {rest ? <span className="mm-vl mm-vl--r mm-vl--end" data-mm-f="rest" style={{ bottom: 8 }}>{rest}</span> : null}
          </>
        ) : null}
        {held && drawn ? (
          <span className="mm-vl mm-vl--l mm-stale" data-mm-f="mark" style={face === "tiles" ? { bottom: !rest ? 8 : narrow ? 44 : 28 } : { top: 5 }}>
            {held}
          </span>
        ) : null}
        {tops
          ? tracks.map((t) => (
              <React.Fragment key={`${face}-${t.n}-${t.id}`}>
                {face === "tiles" ? null : (
                  <span className={`mm-vl mm-mk ${face === "block" ? "mm-mk--n" : "mm-tag"}`} data-mm-mark={t.n}>
                    {face === "block" ? t.n : `tracked · ${t.n}`}
                  </span>
                )}
                {face === "storm" ? null : (
                  <span className="mm-vl mm-mk mm-tag" data-mm-tag={t.n}>
                    tracked · {t.n}
                  </span>
                )}
              </React.Fragment>
            ))
          : null}
        {pic?.txs.length ? (
          <button
            type="button"
            className="mm-over"
            data-mm-field-open=""
            aria-label="Transactions in the field: the arrow keys step through them, Enter opens one"
            {...steps.on}
            onClick={(e) => steps.press(e, under()?.id)}
          />
        ) : null}
        <span className="mm-tip" ref={tip} hidden />
        <span className="sr-only" role="status">
          {steps.said}
        </span>
      </div>

      <div className="mm-foot">
        <span className="mm-hold">
          <span data-mm-f="foot">
            <b>{fig.kb}</b> of {fig.median} median · <b>{fig.full}</b> full · <b>{fig.pending}</b> pending{fig.next ? ` · ${fig.next}` : ""}
          </span>
        </span>
        <span className={note ? "mm-stale" : undefined} data-mm-f="queue">
          {note || "live"}
        </span>
        <span data-mm-f="hash">draw {info.hash || DASH}</span>
      </div>
      <div className="mm-cap-w" aria-hidden="true">
        {fig.bar ? (
          <div className="mm-bar" data-mm-f="bar-row">
            {fig.bar.map((w, i) => (w > 0 ? <i key={i} data-tier={i} style={{ width: `${w.toFixed(3)}%` }} /> : null))}
            <span />
          </div>
        ) : null}
      </div>
    </section>
  );
});
