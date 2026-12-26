/**
 * updates/field.ts — the moving model at the top of the page: its two small fields, and the hand that draws them.
 *
 * Every dot is a point of y² = x³ − 3x + 7 over a field of 251 numbers, or of 389 for the curves that are proposed. A key is made
 * on it as on the real ones: the start point is added to itself, hop by hop. Four stages cross over into one another, because
 * nothing is switched on or off: each part has a level that glides to where the stage wants it.
 *
 * The canvas holds no text. What stands in the drawing is HTML, and is only put in its place here. Nothing moves in a tab that is
 * behind another, out of view, at `Pause`, or for a reader who asked for less motion.
 */

import { observeDrawable } from "@/design/usePageActive";

export type Stage = 1 | 2 | 3 | 4;

/** Their sizes are the model's own and say nothing of the real ones. */
export const FIELDS = { today: 251, next: 389 } as const;

/** The labels in the drawing, by the names the engine moves them by. */
export const LABELS = ["start", "ring", "front", "real", "old", "all"] as const;
export type Label = (typeof LABELS)[number];

type Point = readonly [x: number, y: number];

const mod = (a: number, p: number) => ((a % p) + p) % p;

function inverse(a: number, p: number): number {
  let [t, tNext, r, rNext] = [0, 1, p, mod(a, p)];
  while (rNext) {
    const q = Math.floor(r / rNext);
    [t, tNext] = [tNext, t - q * tNext];
    [r, rNext] = [rNext, r - q * rNext];
  }
  return mod(t, p);
}

/** The curve's own rule for adding two points. Null is the point at infinity. */
function add([x1, y1]: Point, [x2, y2]: Point, p: number): Point | null {
  if (x1 === x2 && (y1 + y2) % p === 0) return null;
  const slope = mod(x1 === x2 ? (3 * x1 * x1 - 3) * inverse(2 * y1, p) : (y2 - y1) * inverse(x2 - x1, p), p);
  const x = mod(slope * slope - x1 - x2, p);
  return [x, mod(slope * (x1 - x) - y1, p)];
}

/** After how many hops of `g` the way begins again. */
function hopsOf(g: Point, p: number): number {
  let n = 1;
  for (let at: Point | null = g; at; n++) at = add(at, g, p);
  return n;
}

class Curve {
  readonly points: readonly Point[];
  readonly start: Point;
  readonly hops: number;
  /** The ring of 16 a spend hides in, and the one of them that is spent. */
  readonly ring: readonly Point[];
  readonly real: Point;
  /** How far each point is from the ring, 0 to 1. */
  readonly far: readonly number[];

  /** The key that is being made: how many hops, and the last 18 places it was at. */
  hop = 1;
  trail: Point[];
  since = 0;

  constructor(readonly p: number) {
    const roots: number[][] = Array.from({ length: p }, () => []);
    for (let y = 0; y < p; y++) roots[(y * y) % p].push(y);
    const points: Point[] = [];
    for (let x = 0; x < p; x++) for (const y of roots[mod(x * x * x - 3 * x + 7, p)]) points.push([x, y]);
    this.points = points;

    let start = points[0];
    let hops = 0;
    for (const g of points.slice(0, 60).filter((_, i) => i % 4 === 0)) {
      const n = hopsOf(g, p);
      if (n > hops) [start, hops] = [g, n];
    }
    this.start = start;
    this.hops = hops;
    this.trail = [start];

    const away = ([x, y]: Point) => Math.hypot(x - 0.36 * p, y - 0.52 * p);
    const near = [...points].sort((a, b) => away(a) - away(b));
    this.ring = near.slice(0, 16);
    this.real = near[5];
    const most = away(near[near.length - 1]);
    this.far = points.map((q) => away(q) / most);
  }

  go(now: number) {
    const next = add(this.trail[this.trail.length - 1], this.start, this.p);
    this.trail = next ? [...this.trail.slice(-17), next] : [this.start];
    this.hop = next ? this.hop + 1 : 1;
    this.since = now;
  }
}

/** How long a stage stands, how often the dot hops, and how long it is on its way. */
const STAGE_MS = 8_200;
const HOP_MS = 800;
const FLIGHT_MS = 560;

/** What each stage wants: the ring, the attack and its search, the larger field, and every output lit. */
interface Levels {
  ring: number;
  attack: number;
  risk: number;
  grow: number;
  all: number;
}
const WANTED: Record<Stage, Levels> = {
  1: { ring: 1, attack: 0, risk: 0, grow: 0, all: 0 },
  2: { ring: 1, attack: 1, risk: 1, grow: 0, all: 0 },
  3: { ring: 1, attack: 1, risk: 1, grow: 1, all: 0 },
  4: { ring: 0, attack: 0, risk: 0, grow: 1, all: 1 },
};
const LEVELS = Object.keys(WANTED[1]) as (keyof Levels)[];

const GREY = { rest: "178,186,181", lit: "245,239,230", taken: "rgba(255,102,0,.8)", sought: "255,140,59", front: 0.9 };
const GREEN = { rest: "43,214,115", lit: "140,255,184", taken: "rgba(43,214,115,.17)", sought: "140,255,184", front: 0.5 };

const TURN = Math.PI * 2;
const smooth = (u: number) => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};

/** One soft round light, painted once and then only copied. */
function glow(rgb: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  if (g) {
    const light = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    light.addColorStop(0, `rgba(${rgb},.4)`);
    light.addColorStop(0.4, `rgba(${rgb},.12)`);
    light.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = light;
    g.fillRect(0, 0, 64, 64);
  }
  return c;
}

export interface Parts {
  readonly ctx: CanvasRenderingContext2D;
  readonly labels: Record<Label, HTMLElement>;
  readonly field: HTMLElement;
  readonly hop: HTMLElement;
  /** The line under each of the four captions that shows how long its stage still stands. */
  readonly bars: readonly HTMLElement[];
}

export class Model {
  private readonly today = new Curve(FIELDS.today);
  private readonly next = new Curve(FIELDS.next);
  private readonly glows = { [GREY.lit]: glow(GREY.lit), [GREEN.lit]: glow(GREEN.lit) };
  private readonly at: Levels = { ...WANTED[1] };
  private readonly sized: ResizeObserver;
  private readonly unwatch: () => void;
  private w = 0;
  private h = 0;
  private stage: Stage = 1;
  private playing = false;
  private reduced = false;
  private drawable = false;
  /** The model's own time, which stands while it does, and that of its stage. */
  private time = 0;
  private stood = 0;
  /** A stage that was picked while the model stands shows its end at once. */
  private settled = false;
  private last = 0;
  private raf = 0;

  constructor(
    private readonly parts: Parts,
    private readonly onStage: (stage: Stage) => void,
  ) {
    this.sized = new ResizeObserver(() => this.measure());
    this.sized.observe(parts.ctx.canvas);
    this.unwatch = observeDrawable(parts.ctx.canvas, (on) => {
      this.drawable = on;
      this.wake();
    });
  }

  stop() {
    this.unwatch();
    this.sized.disconnect();
    cancelAnimationFrame(this.raf);
  }

  play(on: boolean, reduced: boolean) {
    // with less motion the trail does not grow before the reader's eyes, so it stands there from the start
    if (reduced && !this.reduced) for (const c of [this.today, this.next]) for (let i = c.trail.length; i < 15; i++) c.go(-FLIGHT_MS);
    if (on && this.settled) this.stood = 0;
    this.settled = !on && (this.settled || reduced);
    this.playing = on;
    this.reduced = reduced;
    this.wake();
  }

  go(stage: Stage) {
    this.turn(stage);
    this.wake();
  }

  private turn(stage: Stage) {
    this.stage = stage;
    this.stood = 0;
    this.settled = !this.playing;
  }

  private measure() {
    const { ctx } = this.parts;
    const { canvas } = ctx;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    this.w = width;
    this.h = height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.draw();
  }

  /** Begins to draw, from now on: the time it stood does not count. */
  private wake() {
    if (this.raf || !this.drawable) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this.frame);
  }

  private readonly frame = (now: number) => {
    this.raf = 0;
    if (!this.drawable) return;
    const dt = this.last ? Math.min(100, now - this.last) : 0;
    this.last = now;

    const wanted = WANTED[this.stage];
    const glide = 1 - Math.exp(-dt / 420);
    let gliding = false;
    for (const k of LEVELS) {
      const left = wanted[k] - this.at[k];
      if (this.reduced || Math.abs(left) < 0.002) this.at[k] = wanted[k];
      else {
        this.at[k] += left * glide * (k === "all" || k === "grow" ? 0.55 : 1);
        gliding = true;
      }
    }

    if (this.playing) {
      this.time += dt;
      this.stood += dt;
      for (const c of [this.today, this.next]) if (this.time - c.since > HOP_MS) c.go(this.time);
    }
    this.draw();
    if (this.playing && this.stood > STAGE_MS) {
      this.turn(((this.stage % 4) + 1) as Stage);
      this.onStage(this.stage);
    }
    if (this.playing || gliding) this.raf = requestAnimationFrame(this.frame);
  };

  private draw() {
    const { w, h, at, parts, today, next } = this;
    const { ctx } = parts;
    if (!w) return;
    const grow = smooth(at.grow);
    /** Where today's whole field ends up in the larger one: at a single point. */
    const home: Point = [w * 0.76, 22 + (h - 42) * 0.72];
    ctx.clearRect(0, 0, w, h);
    this.drawField(next, GREEN, grow, 0, home);
    this.drawField(today, GREY, 1 - grow, grow, home);

    const big = grow > 0.5;
    const front = 22 + (1 - 0.34 * at.attack) * (w - 44);
    const seen = Math.abs(1 - 2 * grow);
    const curve = big ? next : today;
    const [cx, cy, r] = this.ringOf(curve);
    const [sx, sy] = this.place(curve, curve.start);
    const edge = sx > w - 70;
    this.put("start", sx + (edge ? -12 : 12), sy, edge ? -100 : 0, seen);
    this.put("ring", cx, cy + r + 14, -50, seen * at.ring);
    this.put("front", Math.min(front + 8, w - 200), 54, 0, at.attack > 0.6 ? seen * at.attack : 0);
    this.put("real", Math.max(170, Math.min(cx, w - 170)), Math.max(36, cy - r - 14), -50, this.found ? seen * at.risk * at.ring : 0);
    this.put("old", home[0], home[1] - 18, -50, smooth((grow - 0.3) / 0.7));
    this.put("all", w * 0.5, h - 30, -50, big ? smooth((at.all * 1.08 - 1) * 12) : 0);
    if (grow > 0.3) {
      ctx.strokeStyle = `rgba(245,239,230,${0.85 * grow})`;
      ctx.lineWidth = 1.25;
      this.circle(home, 6);
      ctx.stroke();
    }

    const { p, points, hop, hops } = curve;
    write(parts.field, `Field of ${p} · ${points.length} points`);
    write(parts.hop, `Stage ${this.stage} of 4 · hop ${hop} of ${hops}`);
    parts.bars[this.stage - 1].style.transform = `scaleX(${this.settled ? 0 : Math.min(1, this.stood / STAGE_MS)})`;
  }

  /** Whether the attack has gone through the ring and stands at the output that is spent. */
  private get found() {
    return this.settled || this.stood * 0.0055 >= 16;
  }

  /** One field, at a strength, and drawn together towards `home` by a share of its way there. */
  private drawField(c: Curve, ink: typeof GREY, strength: number, drawn: number, home: Point) {
    if (strength < 0.01) return;
    const { w, h, at } = this;
    const { ctx } = this.parts;
    const to = (q: Point): Point => {
      const [x, y] = this.place(c, q);
      return [x + (home[0] - x) * drawn, y + (home[1] - y) * drawn];
    };
    ctx.save();
    ctx.globalAlpha = strength;

    const front = 1 - 0.34 * at.attack;
    const lit = at.all * 1.08;
    const size = (w < 420 ? 1.3 : 1.7) * (1 - 0.45 * drawn);
    const taken = (x: number) => at.attack > 0.02 && x / (c.p - 1) > front;
    for (const [fill, more, holds] of [
      [`rgba(${ink.rest},.46)`, 0, (i: number) => !taken(c.points[i][0]) && !(lit > 0 && c.far[i] <= lit)],
      [`rgba(${ink.lit},.92)`, 0.25, (i: number) => !taken(c.points[i][0]) && lit > 0 && c.far[i] <= lit],
      [ink.taken, 0, (i: number) => taken(c.points[i][0])],
    ] as const) {
      ctx.beginPath();
      c.points.forEach((q, i) => {
        if (!holds(i)) return;
        const [x, y] = to(q);
        ctx.moveTo(x + size + more, y);
        ctx.arc(x, y, size + more, 0, TURN);
      });
      ctx.fillStyle = fill;
      ctx.fill();
    }

    this.drawHops(c, ink, to);
    ctx.strokeStyle = "rgb(255,140,59)";
    ctx.lineWidth = 1.5;
    this.circle(to(c.start), 7 * (1 - 0.4 * drawn));
    ctx.stroke();
    if (at.ring > 0.01) this.drawRing(c, ink, to, drawn, home);
    if (at.attack > 0.05) {
      const x = 22 + front * (w - 44);
      const fx = x + (home[0] - x) * drawn;
      ctx.strokeStyle = `rgba(${ink.sought},${ink.front * at.attack})`;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([3, 5]);
      this.line([fx, 44], [fx, h - 14]);
    }
    ctx.restore();
  }

  /** The dot on its way, and where it was before. */
  private drawHops(c: Curve, ink: typeof GREY, to: (q: Point) => Point) {
    const { ctx } = this.parts;
    const flown = this.reduced ? 1 : 1 - (1 - Math.min(1, (this.time - c.since) / FLIGHT_MS)) ** 3;
    const strength = 1 - 0.55 * this.at.all;
    const spots = c.trail.map(to);
    spots.slice(1).forEach((end, i) => {
      const from = spots[i];
      const newest = i === spots.length - 2;
      const a = (0.08 + (0.5 * (i + 1)) / spots.length) * strength;
      const tip: Point = newest ? [from[0] + (end[0] - from[0]) * flown, from[1] + (end[1] - from[1]) * flown] : end;
      ctx.strokeStyle = `rgba(${ink.lit},${a})`;
      ctx.lineWidth = newest ? 1.6 : 1;
      this.line(from, tip);
      ctx.fillStyle = `rgba(${ink.lit},${Math.min(1, a + 0.25)})`;
      this.circle(from, 2.4);
      ctx.fill();
      if (newest) this.light(ink.lit, tip, 4.2, 20, strength);
    });
  }

  private drawRing(c: Curve, ink: typeof GREY, to: (q: Point) => Point, drawn: number, home: Point) {
    const { at } = this;
    const { ctx } = this.parts;
    ctx.save();
    ctx.globalAlpha *= at.ring;
    for (const q of c.ring) this.light(ink.lit, to(q), 2.8 * (1 - 0.5 * drawn), 13 * (1 - 0.5 * drawn), 1);
    const [cx, cy, r] = this.ringOf(c);
    ctx.strokeStyle = `rgba(${ink.lit},.75)`;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 4]);
    this.circle([cx + (home[0] - cx) * drawn, cy + (home[1] - cy) * drawn], r * (1 - 0.8 * drawn));
    ctx.stroke();
    if (at.risk > 0.02 && drawn < 0.6) {
      // the attack tries the outputs of the ring one after the other, and stays at the one that is spent
      const scan = Math.floor(this.stood * 0.0055);
      const target = to(this.found ? c.real : c.ring[scan]);
      ctx.globalAlpha *= at.risk * (1 - drawn / 0.6);
      ctx.strokeStyle = `rgba(${ink.sought},.55)`;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([2, 5]);
      this.line(to(c.start), target);
      ctx.strokeStyle = `rgb(${ink.sought})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([]);
      this.circle(target, 8 + (this.found && !this.reduced ? 2.5 * Math.sin(this.time / 420) : 0));
      ctx.stroke();
    }
    ctx.restore();
  }

  private place(c: Curve, [x, y]: Point): Point {
    return [22 + (x / (c.p - 1)) * (this.w - 44), this.h - 20 - (y / (c.p - 1)) * (this.h - 64)];
  }

  /** The circle round the ring of 16: its middle and its radius. */
  private ringOf(c: Curve): [x: number, y: number, r: number] {
    const spots = c.ring.map((q) => this.place(c, q));
    const x = spots.reduce((sum, q) => sum + q[0], 0) / spots.length;
    const y = spots.reduce((sum, q) => sum + q[1], 0) / spots.length;
    return [x, y, 10 + Math.max(...spots.map((q) => Math.hypot(q[0] - x, q[1] - y)))];
  }

  private circle([x, y]: Point, r: number) {
    const { ctx } = this.parts;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TURN);
  }

  private line(from: Point, to: Point) {
    const { ctx } = this.parts;
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.lineTo(...to);
    ctx.stroke();
  }

  private light(rgb: string, q: Point, r: number, reach: number, strength: number) {
    const { ctx } = this.parts;
    const before = ctx.globalAlpha;
    ctx.globalAlpha = before * strength;
    ctx.drawImage(this.glows[rgb], q[0] - reach, q[1] - reach, reach * 2, reach * 2);
    ctx.fillStyle = `rgb(${rgb})`;
    this.circle(q, r);
    ctx.fill();
    ctx.globalAlpha = before;
  }

  /** Puts a label at a place in the drawing. `shift` says how much of its own width it stands to the left of it, in percent. */
  private put(name: Label, x: number, y: number, shift: number, strength: number) {
    const { style } = this.parts.labels[name];
    style.visibility = strength > 0.02 ? "visible" : "hidden";
    style.opacity = String(Math.round(strength * 100) / 100);
    style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(${shift}%, -50%)`;
  }
}

function write(el: HTMLElement, text: string) {
  if (el.textContent !== text) el.textContent = text;
}
