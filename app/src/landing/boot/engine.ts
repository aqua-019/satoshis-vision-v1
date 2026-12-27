/**
 * landing/boot/engine.ts — draws Home: the boot, the orb of the first screen, the pictures in the three doors and the river, all on one canvas
 * with one WebGL 2 context. It is a script of its own and comes after the page. Phases, camera, light and geometry are the mockup's
 * (docs/v7-mockups/boot-home.html).
 *
 * A door is drawn into the lower left of the canvas and copied from there into the door's own canvas before the first screen is drawn over
 * it, all in one frame, so nobody sees it there. The river is drawn as a fourth door.
 */
import { mulberry32 } from "@/design/prng";
import { byTier, getDeviceTier } from "@/design/deviceTier";
import { governorScale, resetFrameBudgetBaseline, sampleFrameBudget } from "@/design/useAnimationClock";
import { isPageActive, onPageActiveChange } from "@/design/usePageActive";
import type { DoorFacts } from "../door-facts";
import { full as digits, type Waiting } from "../figures";
import { formOf, dayOf } from "../river";
import { archOf, archView, DOOR_POINT, grown, mempoolGrains, mempoolRoom, mempoolView, treeOf, treePlay, treeView, type Piece } from "./doors";
import { camera, clamp, ease, K, lerp, SECONDS, wound } from "./flight";
import { contextOn, type Chain, type Points, type Program } from "./gl";
import { beltOf, ORB_POINT, orbOf, type Cloud, type Nodes, type Vector } from "./orb";
import { boxOf, GRAIN, lies, LIFE, PACE, RIPPLE as WAVES, riverOf } from "./river";
import { ARCH, MEMPOOL, ORB, RIVER, STORM, TREE } from "./shaders";
import { slices } from "./slices";

export interface Live {
  readonly nodes: Nodes | null;
  /** What waits, and what of it the next block takes, by tier. */
  readonly waiting: readonly Waiting[] | null;
  readonly next: readonly Waiting[] | null;
  /** The most that a block may weigh, in bytes. */
  readonly limit: number | null;
  /** The last blocks, newest first. */
  readonly blocks: readonly { readonly height: number; readonly bytes: number }[];
  readonly door: DoorFacts;
}

export type DoorName = "mempool" | "updates" | "tree" | "river";
/** What of the page is read or written here. */
export interface Stage {
  readonly canvas: HTMLCanvasElement;
  readonly hero: HTMLElement;
  /** The place of the orb. */
  readonly slot: HTMLElement;
  readonly doors: Readonly<Record<DoorName, HTMLCanvasElement | null>>;
  /** What lies under the boot and comes up at its end, and the strip with the bar at its foot. */
  readonly under: readonly HTMLElement[];
  readonly strip: HTMLElement;
  readonly bar: HTMLElement;
  /** The name once more, glowing. */
  readonly glow: HTMLElement;
}
export interface Told {
  /** The storm is being made, or no longer. */
  readonly makes: (on: boolean) => void;
  /** The boot could begin. True if it shall, and then the canvas is on the screen; false if it was ended before, or has kept the page waiting. */
  readonly begins: () => boolean;
  /** The boot has come to its end by itself. */
  readonly landed: () => void;
  /** The glow of the name has died down. */
  readonly cooled: () => void;
  /** The first picture of the landing stands. */
  readonly stands: () => void;
  /** The context was taken away, or something does not work with it. */
  readonly lost: (why: unknown) => void;
}
export interface Engine {
  readonly set: (live: Live) => void;
  /** Ends the boot at once, with everything in its place. */
  readonly land: () => void;
  /** Stops all motion, or lets it go on. */
  readonly still: (on: boolean) => void;
  /** Gives the context back. Nothing is drawn after that. */
  readonly close: () => void;
}

/** What a gate reads of all this, and by which it can hold the boot at a moment. */
interface Report {
  phase: "making" | "boot" | "rest" | "lost" | "closed";
  /** Why it was lost. */
  why: string | null;
  T: number;
  seconds: number;
  frames: number;
  /** Grains of the whole storm on a screen of this width. */
  whole: number;
  /** Grains of the storm in the last frame, and points of the orb and its belt. */
  grains: number;
  points: number;
  /** One for each node that the census can reach. */
  lights: number;
  /** How sharp the canvas is, in pixels for each of the page's. */
  sharp: number;
  /** When the making of the boot began and when it could begin to run, in the page's own time. */
  made: readonly [from: number, to: number] | null;
  /** What one picture costs the card without the storm and what a million grains cost more, in milliseconds, before anything is thinned. */
  cost: readonly [bare: number, million: number] | null;
  /** The least time between two frames of the landing, in seconds. */
  gap: number;
  /** When the orb was ready. */
  orbAt: number | null;
  /** How often each door was drawn. */
  doors: Partial<Record<DoorName, number>>;
}
interface Hold {
  readonly T: number;
  readonly seconds: number;
  /** Without these the machine's own measure counts. */
  readonly grains?: number;
  readonly sharp?: number;
  readonly share?: number;
}
interface Seams {
  __XMR_STAGE__?: Report;
  __XMR_STAGE_HOLD__?: Hold;
}
const seams = window as unknown as Seams;

const WIDE = 760; // from here on a screen gets the whole storm
const DESK_GRAINS = 1_600_000;
const PHONE_GRAINS = 400_000;
/** The storm is thinned out to so few grains, and drawn so coarse against what the screen could show. Where even that comes too slowly, to the second. */
const LEAST = [
  { grains: 24_000, scale: 0.3 },
  { grains: 12_000, scale: 0.22 },
] as const;
/** So many of them make the ring of 16, as a share of the whole. */
const RING_SHARE = 0.02;
/** So much of the orb's points a narrow screen gets. */
const NARROW_SHARE = 0.4;
/** No sharper than this, in pixels for each of the page's. */
const SHARP = 1.5;
const DOOR_SHARP = 2;
/** What the card may take for one frame of the boot, in milliseconds. It leaves room for the page itself at thirty frames a second. */
const CARD_MS = 20;
/** What of that the orb may take, and how many points it has when it is whole. */
const ORB_MS = 6;
const ORB_POINTS = 157_000;
/** Slower than this the storm is thinned out, in seconds for a frame, as in the mockup. */
const SLOW = 0.0235;
const FAST = 0.0185;
/** A node lights up now and then, this many seconds apart. */
const RIPPLE = 13;

interface Door {
  readonly name: DoorName;
  readonly canvas: HTMLCanvasElement;
  readonly x: CanvasRenderingContext2D;
  readonly chain: Chain;
  program: Program | null;
  parts: Points[];
  /** Its own clock, how much it is pointed at, and whether it is on the screen or close to it. */
  t: number;
  hot: boolean;
  hover: number;
  seen: boolean;
  near: boolean;
  stale: boolean;
  /** Its size on the page. */
  w: number;
  h: number;
}

export function drawHome(stage: Stage, first: Live, how: { readonly boots: boolean; readonly still: boolean }, told: Told): Engine {
  const { canvas, hero, slot } = stage;
  const card = contextOn(canvas);
  const work = slices();
  const random = mulberry32(57);
  const main = hero.closest("main") ?? document.documentElement;
  const narrow = window.innerWidth < WIDE;
  const full = narrow ? PHONE_GRAINS : DESK_GRAINS;
  const tier = getDeviceTier();

  let live = first;
  let over = false;
  let booting = how.boots;
  let still = how.still;
  let T = booting ? 0 : 1;
  let time = 0;
  let rot = 0.6;
  let heat = 0;

  const report: Report = (seams.__XMR_STAGE__ = {
    phase: "making",
    why: null,
    T,
    seconds: 0,
    frames: 0,
    whole: full,
    grains: 0,
    points: 0,
    lights: 0,
    sharp: 0,
    made: null,
    cost: null,
    gap: 0,
    orbAt: null,
    doors: {},
  });

  /* ---------- where things are. Read rarely, never between two writes ---------- */
  const at = { W: 1, H: 1, high: 1, x: 0, y: 0, r: 100 };
  const doors: Door[] = [];
  let moved = true;
  let scrolled = 0;
  const readScroll = () => (scrolled = main.scrollTop + window.scrollY);
  function measure(): void {
    moved = false;
    readScroll();
    at.W = canvas.clientWidth || window.innerWidth;
    at.H = canvas.clientHeight || window.innerHeight;
    at.high = window.innerHeight;
    const s = slot.getBoundingClientRect();
    at.x = s.left + s.width / 2;
    at.y = s.top + s.height / 2 + scrolled;
    at.r = Math.max(28, Math.min(s.width, s.height) / 2 / 1.5);
    for (const d of doors) [d.w, d.h] = [d.canvas.clientWidth, d.canvas.clientHeight];
    const frame = main.getBoundingClientRect();
    canvas.style.setProperty("--h-top", `${Math.max(0, frame.top)}px`);
    canvas.style.setProperty("--h-foot", `${Math.max(0, at.H - frame.bottom)}px`);
  }

  /* ---------- how much the machine can take ---------- */
  let grains = full * byTier(tier, { high: 1, mid: 1, low: 0.5 });
  /** Never more than this again, once it was too much. */
  let most = grains;
  /** How sharp the canvas is, against what the screen could show. */
  let scale = 1;
  let share = narrow ? NARROW_SHARE : byTier(tier, { high: 1, mid: 1, low: 0.4 });
  const shareOf = () => seams.__XMR_STAGE_HOLD__?.share ?? share;
  /** The least time between two frames of the landing, in seconds. */
  let gap = 1 / 62;
  const sharpness = () => seams.__XMR_STAGE_HOLD__?.sharp ?? Math.min(window.devicePixelRatio || 1, SHARP) * scale;
  function fitCanvas(): number {
    const sharp = sharpness();
    const [w, h] = [Math.round(at.W * sharp), Math.round(at.H * sharp)];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    report.sharp = sharp;
    return sharp;
  }

  /* ---------- the first screen ---------- */
  const big = card.chain([2.2, 2.4]);
  const storm = booting ? card.program(STORM) : null;
  const orbProgram = card.program(ORB);
  /** `lift` is how much brighter each point is where the machine gets fewer of them. */
  let orb: { points: Points; lights: readonly Vector[]; lift: number } | null = null;
  let belt: Points | null = null;
  let where: { x: number; y: number; r: number } | null = null;
  let snap = true;
  /** The orb has been drawn once, unseen. The first time is slow, and it is not to fall into the landing. */
  let warm = false;
  /** When the newest block came, on the landing's clock. Its grains come in one after the other. */
  let settledFrom = -1;
  let beltTip = 0;
  const ripple = { from: -99, last: -1, v: [0, 0, 1] as Vector };

  function drawHero(dt: number, n: number): void {
    if (over) return;
    const { W, H, high } = at;
    const sharp = fitCanvas();
    const m = Math.min(W, high);
    const [bx, by, br] = [W / 2, high * 0.47, m * 0.3];
    const k = ease((T - 0.8) / 0.115);
    const y = T < 0.9 ? at.y : at.y - scrolled;
    const to = { x: lerp(bx, at.x, k), y: lerp(by, y, k), r: lerp(br, at.r, k) };
    const a = snap || booting || still || !where ? 1 : 1 - Math.exp(-K * dt);
    where = where ? { x: lerp(where.x, to.x, a), y: lerp(where.y, to.y, a), r: lerp(where.r, to.r, a) } : to;
    snap = false;
    const { x, y: oy, r } = where;
    const place = [(x / W) * 2 - 1, 1 - (oy / H) * 2, (r / W) * 2, (r / H) * 2] as const;
    const mo = still ? 0 : 1;

    const since = time - ripple.from;
    const settle = T < 1 ? ease((T - 0.9) / 0.1) : settledFrom < 0 ? 1 : ease((time - settledFrom) / 0.75);
    const points = (orb?.points.n ?? 0) + (belt?.n ?? 0);
    const seen = T >= 1 ? 1 : clamp((T - 0.82) / 0.18, 0, 1) * 0.72;
    const count = T < 1 && storm ? Math.floor(n * (1 - 0.85 * ease((T - 0.885) / 0.08))) : 0;
    card.picture(
      big,
      canvas.width,
      canvas.height,
      () => {
        if (count && storm) {
          const [pitch, zoom, perspective, yaw] = camera(T);
          card.use(storm);
          const ring = Math.floor(Math.min(full * RING_SHARE, n * 0.1) / 16) * 16;
          card.set(storm, {
            u_T: T,
            u_time: time,
            u_tau: wound(T),
            u_mo: mo,
            u_k: card.light,
            u_ringN: ring,
            u_pitch: pitch,
            u_zoom: zoom,
            u_pk: perspective,
            u_yaw: yaw,
            u_ext: [W / m, H / m],
            u_ctr: [(bx / W) * 2 - 1, 1 - (by / H) * 2],
            u_sc: [m / W, m / H],
            u_orb: place,
          });
          // The light is that of the whole storm, however few grains there are: each is up to four times as bright, and larger from there on.
          const some = (missing: number, first: number, end: number) => {
            card.set(storm, { u_nk: Math.min(missing, 4), u_pr: sharp * Math.sqrt(Math.max(1, missing / 4)) });
            card.dots(null, Math.min(end, count) - first, first);
          };
          // the ring takes the first of them, and in a thin storm a larger share, so that all of its 16 are there
          some((DESK_GRAINS * RING_SHARE) / ring, 0, ring * 1.25);
          some(DESK_GRAINS / n, ring * 1.25, count);
        }
        if ((seen > 0 || !warm) && points && card.isReady(orbProgram)) {
          card.use(orbProgram);
          card.set(orbProgram, {
            u_orb: place,
            u_rip: [...ripple.v, since * 1.15],
            u_T: seen,
            u_time: time,
            u_rot: rot,
            u_pr: sharp,
            u_mo: mo,
            u_dim: 1,
            u_settle: settle,
            u_ripa: mo && since >= 0 && since < 3.2 ? Math.exp(-since / 1.4) : 0,
            u_k: seen > 0 ? card.light * (orb?.lift ?? 1) : 0,
            u_os: clamp(r / 230, 0.1, 1.2),
          });
          warm = true;
          if (!seen) return card.dots(orb?.points ?? belt, 1);
          card.dots(orb?.points ?? null);
          // the belt is whole everywhere, one grain for 100 bytes, and on a narrow screen it has as little light as the orb
          card.set(orbProgram, { u_k: card.light * (narrow ? NARROW_SHARE : 1) });
          card.dots(belt);
        }
      },
      { x: x * sharp, y: (H - oy) * sharp, radius: r * sharp, much: ease((T - 0.82) / 0.13) * clamp(r / 200, 0.25, 1) },
    );
    report.grains = count;
    report.points = seen > 0 ? points : 0;
  }

  /* ---------- the doors ---------- */
  for (const name of ["mempool", "updates", "tree", "river"] as const) {
    const own = stage.doors[name];
    const x = own?.getContext("2d", { alpha: false });
    if (own && x)
      doors.push({ name, canvas: own, x, chain: card.chain([null, 2.2]), program: null, parts: [], t: name === "tree" ? 2 : 0, hot: false, hover: 0, seen: false, near: false, stale: true, w: 0, h: 0 });
  }
  const theDoor = (name: DoorName) => doors.find((d) => d.name === name);

  /**
   * The next block in the mempool's door. It fills when the door is first seen, and again after a block was found, dearest first, over as many
   * seconds as in the mockup. In between a payment falls onto what lies there. `play` is the clock of that filling.
   */
  const box = { play: -0.05, pieces: [] as Piece[], tip: 0, fade: 1, leaves: false };
  const tipOf = ({ blocks }: Live) => blocks[0]?.height ?? 0;
  const FILL = 1.14 / 10.5;
  function stack(fresh: boolean): void {
    const next = live.next ?? [];
    const all = next.reduce((sum, w) => sum + w.bytes, 0);
    let sum = 0;
    box.pieces = [...next.keys()].reverse().flatMap((tier) => {
      const { txs, bytes } = next[tier];
      return Array.from({ length: bytes ? Math.max(1, txs) : 0 }, () => {
        const piece = { tier, bytes: bytes / Math.max(1, txs), from: fresh ? box.play + 0.05 + sum / all : -9 };
        sum += piece.bytes;
        return piece;
      });
    });
  }
  /** Takes the newest answer into the box: what came lies on top, and if anything went it is stacked anew. */
  function restack(): void {
    const next = live.next ?? [];
    const had = next.map((_, tier) => box.pieces.reduce((sum, p) => (p.tier === tier ? sum + p.bytes : sum), 0));
    if (!box.pieces.length) return stack(!still);
    if (next.length !== 4 || next.some((w, tier) => w.bytes < had[tier] - 1)) return stack(false);
    let from = box.play + 0.01;
    for (const tier of [3, 2, 1, 0]) {
      const more = next[tier].bytes - had[tier];
      if (more >= 1) box.pieces.push({ tier, bytes: more, from: still ? -9 : (from += 0.02) });
    }
  }

  /** Whether the grains that the river has now are those of the one that runs down the page. */
  const water = { down: false };
  function drawDoor(d: Door, dt: number): void {
    const { w: wide, h: high } = d;
    if (!wide || !d.program || !d.parts.length) return;
    const wanted = seams.__XMR_STAGE_HOLD__?.sharp ?? Math.min(window.devicePixelRatio || 1, DOOR_SHARP) * Math.max(scale, 0.7);
    const sharp = Math.min(wanted, canvas.width / wide, canvas.height / high);
    const [w, h] = [Math.round(wide * sharp), Math.round(high * sharp)];
    const mo = still ? 0 : 1;
    d.t += dt * mo;
    d.hover = still ? 0 : lerp(d.hover, d.hot ? 1 : 0, 1 - Math.exp(-K * dt));
    const { program, t, hover } = d;
    const base = { u_asp: [h / w, 1], u_time: t, u_pr: sharp, u_px: high / 2, u_mo: mo, u_k: card.light, u_hov: hover, u_mir: 0, u_sweep: -9, u_fade: 1, u_play: 1.2 };
    const all = () => d.parts.forEach((p) => card.dots(p));
    const mirrored = () => {
      card.set(program, { u_mir: 1 });
      all();
      card.set(program, { u_mir: 0 });
      all();
    };
    if (d.name === "mempool") {
      if (!still) box.play += dt * FILL;
      if (box.leaves) {
        box.fade = Math.max(0, box.fade - dt / 0.8);
        if (!box.fade) void tend();
      }
      const view = mempoolView(t, w / h, hover);
      card.picture(
        d.chain,
        w,
        h,
        () => {
          card.use(program);
          card.set(program, { ...base, ...view, u_play: box.play, u_fade: ease(box.fade), u_sweep: mo ? view.u_sweep : -9 });
          mirrored();
        },
        { x: 0.5 * w, y: 0.45 * h, radius: 0.9 * h, much: 0.8 + 0.3 * hover },
      );
    } else if (d.name === "tree") {
      const { play, fade } = mo ? treePlay(t) : { play: 1.2, fade: 1 };
      card.picture(
        d.chain,
        w,
        h,
        () => {
          card.use(program);
          card.set(program, { ...base, ...treeView(t, hover), u_play: play, u_fade: fade });
          all();
        },
        { x: 0.5 * w, y: 0.42 * h, radius: 0.8 * h, much: 1 + 0.3 * hover },
      );
      sayGrown(d, play);
    } else if (d.name === "river")
      card.picture(
        d.chain,
        w,
        h,
        () => {
          card.use(program);
          card.set(program, { u_way: [...boxOf(wide, water.down), +water.down], u_box: [wide, high], u_time: t, u_mo: mo, u_pr: sharp, u_k: card.light * 1.6, u_life: LIFE, u_pace: PACE, u_rip: WAVES });
          all();
        },
        { x: 0, y: 0, radius: 1, much: 0, edge: 0, haze: 0.5, hot: 1.9 },
      );
    else
      card.picture(
        d.chain,
        w,
        h,
        () => {
          card.use(program);
          card.set(program, { ...base, ...archView(t, hover) });
          mirrored();
        },
        { x: 0.5 * w, y: 0.42 * h, radius: 0.9 * h, much: 0.9 + 0.3 * hover },
      );
    if (d.canvas.width !== w || d.canvas.height !== h) [d.canvas.width, d.canvas.height] = [w, h];
    d.x.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
    if (d.stale) d.canvas.dataset.drawn = "";
    d.stale = false;
    report.doors[d.name] = (report.doors[d.name] ?? 0) + 1;
  }

  /** The words beside the tree follow it: the year it has grown to, and how many commits there were by then. */
  const said = { year: "", commits: "", turn: 0 };
  function sayGrown(d: Door, play: number): void {
    const { year, commits } = grown(play);
    const say = (name: "year" | "commits", text: string) => {
      if (said[name] === text) return;
      said[name] = text;
      const word = d.canvas.parentElement?.querySelector(`[data-hm-tree="${name}"]`)?.firstChild;
      if (word) word.nodeValue = text;
    };
    say("year", year);
    if (play >= 1 || ++said.turn % 3 === 0) say("commits", `${digits(commits)} commits`);
  }

  /* ---------- making what is missing or out of date, one thing after the other ---------- */
  const have: Record<string, string> = {};
  const near = (name: DoorName) => !booting && theDoor(name)?.near === true;
  const blocksKey = (n: number) => live.blocks.slice(0, n).map((b) => b.height + ":" + b.bytes).join();
  const put = async (layout: readonly number[], cloud: Cloud) => work.run(card.points(layout, cloud));
  async function opened(d: Door, shader: string): Promise<void> {
    if (d.program) return;
    const program = card.program(shader);
    await until(() => card.isReady(program));
    card.use(program);
    d.program = program;
  }
  /** Puts new points into a door, in the place of the old ones. */
  function refill(d: Door, i: number, points: Points): void {
    card.drop(d.parts[i] ?? null);
    d.parts[i] = points;
    d.stale = true;
  }

  const things: readonly { readonly name: string; readonly key: () => string | null; readonly make: () => Promise<void> }[] = [
    {
      name: "orb",
      // during the boot there is time: it waits for the census as long as the orb is far off
      key: () => (booting && T < 0.45 && !live.nodes ? null : JSON.stringify([shareOf(), live.nodes])),
      make: async () => {
        const made = await work.run(orbOf(shareOf(), live.nodes));
        const points = await put(ORB_POINT, made);
        card.drop(orb?.points ?? null);
        orb = { points, lights: made.lights, lift: (narrow ? NARROW_SHARE : 1) / shareOf() };
        report.lights = made.lights.length;
        report.orbAt ??= performance.now();
      },
    },
    {
      name: "belt",
      key: () => (booting && T < 0.45 && !live.blocks.length ? null : `${live.waiting?.map((w) => w.bytes).join()}|${blocksKey(99)}`),
      make: async () => {
        const tip = tipOf(live);
        const points = await put(ORB_POINT, await work.run(beltOf(live.waiting, live.blocks)));
        card.drop(belt);
        belt = points;
        if (!booting && beltTip && beltTip < tip) settledFrom = time;
        beltTip = tip;
      },
    },
    {
      name: "room",
      key: () => (near("mempool") ? "1" : null),
      make: async () => {
        const d = theDoor("mempool") as Door;
        await opened(d, MEMPOOL);
        refill(d, 0, await put(DOOR_POINT, await work.run(mempoolRoom())));
      },
    },
    {
      name: "pool",
      key: () => {
        if (!near("mempool") || !have.room || !live.limit || !live.next) return null;
        // a block was found: what lies there goes first, then the frame fills with what waits now
        if (box.leaves && box.fade > 0) return null;
        return `${live.limit}|${live.next.map((w) => w.bytes).join()}|${blocksKey(6)}`;
      },
      make: async () => {
        const d = theDoor("mempool") as Door;
        if (box.leaves) box.pieces = [];
        restack();
        const points = await put(DOOR_POINT, await work.run(mempoolGrains(box.pieces, live.blocks, live.limit as number)));
        refill(d, 1, points);
        box.tip = tipOf(live);
        box.leaves = false;
        box.fade = 1;
      },
    },
    {
      name: "arch",
      key: () => (near("updates") ? JSON.stringify([live.door.done, live.door.lean, live.door.open]) : null),
      make: async () => {
        const d = theDoor("updates") as Door;
        await opened(d, ARCH);
        refill(d, 0, await put(DOOR_POINT, await work.run(archOf(live.door))));
      },
    },
    {
      name: "tree",
      key: () => (near("tree") ? "1" : null),
      make: async () => {
        const d = theDoor("tree") as Door;
        await opened(d, TREE);
        refill(d, 0, await put(DOOR_POINT, await work.run(treeOf())));
      },
    },
    {
      name: "river",
      key: () => (near("river") ? `${lies()}|${dayOf(Date.now())}` : null),
      make: async () => {
        const [d, down] = [theDoor("river") as Door, !lies()];
        await opened(d, RIVER);
        const points = await put(GRAIN, await work.run(riverOf(formOf(dayOf(Date.now()), down))));
        water.down = down;
        refill(d, 0, points);
      },
    },
  ];
  let tending = false;
  async function tend(): Promise<void> {
    if (tending || over || !ready) return;
    tending = true;
    try {
      for (;;) {
        const thing = things.find(({ name, key }) => {
          const wanted = key();
          return wanted !== null && wanted !== have[name];
        });
        if (!thing || over) break;
        const key = thing.key() as string;
        await thing.make();
        have[thing.name] = key;
        wake();
      }
    } catch (why) {
      lost(why);
    } finally {
      tending = false;
    }
  }

  /* ---------- the clock ---------- */
  let ready = false;
  let stood = false;
  let asked = 0;
  let last = 0;
  let paced = 0;
  let smooth = 0.016;
  let heroSeen = true;
  function lost(why: unknown): void {
    if (over) return;
    report.why = String(why);
    told.lost(why);
    report.phase = "lost";
  }
  const runs = () => ready && !over && isPageActive() && (booting || (still ? moved || stale() : heroSeen || doors.some((d) => d.seen)));
  const stale = () => !stood || doors.some((d) => d.near && d.stale && d.parts.length > 0);
  function wake(): void {
    if (still) moved = true;
    if (asked || !runs()) return;
    last = 0;
    resetFrameBudgetBaseline();
    asked = requestAnimationFrame(frame);
  }

  /** Thins the storm out where frames come too slowly, by as much as they are too slow, and lets it grow again where there is room. */
  function pace(raw: number, now: number): void {
    smooth = lerp(smooth, Math.min(raw, 0.2), 0.14);
    if (now - paced < 0.3 || T < 0.02 || T > 0.9) return;
    if (smooth > SLOW) {
      const least = LEAST[grains > LEAST[0].grains || scale > LEAST[0].scale ? 0 : 1];
      most = grains * 0.8;
      if (grains > full * 0.12) grains = Math.max(least.grains, grains * clamp(SLOW / smooth, 0.4, 0.9));
      else if (scale > least.scale) scale = Math.max(least.scale, scale * 0.82);
      else grains = Math.max(least.grains, grains * 0.8);
      paced = now;
      smooth = SLOW * 0.9;
    } else if (smooth < FAST && grains < most) {
      grains = Math.min(most, grains * 1.2);
      paced = now + 0.2;
    }
  }

  /** If one of them fails, the page stands without its stage. Under the boot nobody else would show it again. */
  function frame(ms: number): void {
    asked = 0;
    try {
      if (runs()) turn(ms);
    } catch (why) {
      lost(why);
    }
  }
  function turn(ms: number): void {
    const now = ms / 1000;
    const raw = last ? now - last : 0;
    if (!booting && raw && raw < gap / governorScale() - 0.002) {
      asked = requestAnimationFrame(frame);
      return;
    }
    last = now;
    sampleFrameBudget(ms);
    if (moved || report.frames % 20 === 0) measure();

    const hold = seams.__XMR_STAGE_HOLD__;
    // everything runs by the clock on the wall, so a slow machine sees the same seven and a half seconds
    const dt = Math.min(0.25, raw);
    if (booting) {
      pace(raw, now);
      T = Math.min(1, T + dt / SECONDS);
    }
    if (!still) {
      time += dt;
      rot += dt * 0.075;
    }
    if (hold) [T, time, rot, snap] = [hold.T, hold.seconds, 0.6 + hold.seconds * 0.075, true];
    if (booting) {
      if (T >= 1) {
        rest();
        told.landed();
      } else follow();
    }
    if (booting && T >= 0.45 && !have.orb) void tend();
    glowOn(dt);
    if (!still) {
      if (booting ? T > 0.96 && ripple.last < 0 : T >= 1 && time - ripple.last > RIPPLE) {
        ripple.last = ripple.from = time;
        if (orb?.lights.length) ripple.v = orb.lights[Math.floor(random() * orb.lights.length)];
      }
    }

    if (!booting) {
      fitCanvas();
      for (const d of doors) if (still ? d.near && d.stale : d.seen) drawDoor(d, dt);
    }
    if (booting || heroSeen || still) drawHero(dt, hold?.grains ?? Math.floor(grains));
    else card.clear();
    if (!booting && !still && !weighing && report.frames % 24 === 0) void weighFrame();
    report.frames++;
    report.T = T;
    report.seconds = time;
    if (!stood && T >= 1 && have.orb) {
      stood = true;
      told.stands();
    }
    if (runs()) asked = requestAnimationFrame(frame);
  }

  /** The page follows the boot's clock. A style is written only where it changes, and only on the element that shows it. */
  const wrote = new Map<HTMLElement, string>();
  function fade(el: HTMLElement, to: number): void {
    const text = to.toFixed(3);
    if (wrote.get(el) === text) return;
    wrote.set(el, text);
    el.style.opacity = text;
  }
  function follow(): void {
    // not to be seen, and then all but unseen, so that the browser has it painted before it comes up
    const up = T < 0.8 ? 0 : Math.max(0.004, ease((T - 0.9) / 0.1));
    for (const el of stage.under) fade(el, up);
    fade(stage.strip, 1 - ease((T - 0.82) / 0.07));
    stage.bar.style.transform = `scaleX(${T.toFixed(4)})`;
    heat = ease((T - 0.895) / 0.09);
  }
  function glowOn(dt: number): void {
    if (heat > 0) fade(stage.glow, heat);
    if (booting || heat <= 0) return;
    heat *= Math.exp(-dt / 0.7);
    if (heat < 0.004) {
      heat = 0;
      told.cooled();
    }
  }
  function rest(): void {
    T = 1;
    booting = false;
    report.phase = "rest";
    void tend();
  }

  /* ---------- the beginning ---------- */
  const until = async (is: () => boolean) => {
    while (!over && !is()) await new Promise((again) => setTimeout(again, 4));
  };
  const task = () => new Promise<void>((next) => setTimeout(next));
  /** Lets the page show what it has, if somebody sees it. */
  const shown = () =>
    Promise.race([new Promise<void>((next) => requestAnimationFrame(() => setTimeout(next))), new Promise<void>((next) => setTimeout(next, 200))]);
  /** Waits until the page is in front of somebody. */
  const looked = () =>
    new Promise<void>((yes) => {
      if (isPageActive()) return yes();
      const off = onPageActiveChange((active) => {
        if (!active) return;
        off();
        yes();
      });
    });
  /** Draws a few pictures that nobody sees, and takes the storm as thin and the canvas as coarse as the machine needs them. */
  async function weigh(): Promise<void> {
    const trial = async (n: number) => {
      const was = T;
      T = 0.6;
      drawHero(0, n);
      T = was;
      where = null;
      return card.busy();
    };
    await trial(1000); // the first picture takes longer than any after it
    const bare = await trial(1000);
    let n = 50_000;
    let cost = (await trial(n)) - bare;
    while (cost < 10 && n < grains) {
      n = Math.min(grains, n * 4);
      cost = (await trial(n)) - bare;
    }
    const each = Math.max(cost, 0) / n;
    report.cost = [bare, each * 1e6];
    share = clamp(ORB_MS / (each * ORB_POINTS + 1e-9), Math.min(0.15, share), share);
    if (bare + each * grains <= CARD_MS) return;
    const fits = (s: number) => (CARD_MS - bare * s * s) / Math.max(each, 1e-9);
    const [least, last] = LEAST;
    scale =
      [1, 0.8, 0.65, 0.5].find((s) => fits(s) >= grains * 0.35) ??
      (fits(0.5) >= full * 0.04 ? 0.5 : ([0.4, least.scale].find((s) => fits(s) >= least.grains) ?? last.scale));
    grains = clamp(fits(scale), last.grains, grains);
  }
  /** The picture of the landing takes less than the storm did, so it is weighed by itself. A slow machine draws it coarser. */
  async function weighRest(): Promise<void> {
    if (still) return;
    drawHero(0, 0);
    await card.busy();
    drawHero(0, 0);
    scale = clamp(Math.sqrt(12 / (await card.busy())), 0.5, 1);
  }
  /** And it draws less often what takes long, whether that is the orb or the doors, so that the card has time for the page as well. */
  let weighing = false;
  async function weighFrame(): Promise<void> {
    weighing = true;
    const cost = (await card.busy()) / 1000;
    weighing = false;
    report.gap = gap = clamp(cost * 1.8, 1 / 62, 0.15);
  }
  async function begin(): Promise<void> {
    if (storm) {
      told.makes(true);
      await shown();
    }
    const from = performance.now();
    // one thing at a time, so that the page answers in between
    for (const program of [...card.own, storm ?? orbProgram]) {
      await task();
      await until(() => card.isReady(program));
      card.use(program);
    }
    await task();
    measure();
    await task();
    if (storm) {
      await weigh();
      await task();
      if (card.isReady(orbProgram)) card.use(orbProgram); // a card that does not take it is to find that out before the boot begins
      report.made = [from, performance.now()];
      await task();
      told.makes(false);
      await looked();
      if (over) return;
      ready = true;
      if (booting) {
        drawHero(0, 1000); // black, in the place of what was weighed
        if (told.begins()) report.phase = "boot";
        else rest();
      }
      wake();
      await tend();
      await until(() => !booting);
    } else {
      ready = true;
      await tend();
    }
    if (over) return;
    report.phase = "rest";
    await weighRest();
    wake();
  }

  /* ---------- what the page does ---------- */
  const shifted = () => {
    moved = true;
    for (const d of doors) d.stale = true;
    wake();
  };
  const onScroll = () => {
    readScroll();
    if (still) shifted();
  };
  const cut = new AbortController();
  const { signal } = cut;
  window.addEventListener("scroll", onScroll, { capture: true, passive: true, signal });
  window.addEventListener("resize", () => (shifted(), void tend()), { signal });
  canvas.addEventListener("webglcontextlost", () => lost("the context was taken away"), { signal });
  const sizes = new ResizeObserver(shifted);
  sizes.observe(slot);
  sizes.observe(hero);
  const screen = new IntersectionObserver((seen) => {
    for (const { target, isIntersecting } of seen) {
      if (target === hero) heroSeen = isIntersecting;
      const door = doors.find((d) => d.canvas === target);
      if (door) door.seen = isIntersecting;
    }
    wake();
  });
  const approach = new IntersectionObserver(
    (seen) => {
      for (const { target, isIntersecting } of seen) {
        const door = doors.find((d) => d.canvas === target);
        if (door) door.near = isIntersecting;
      }
      void tend();
    },
    { root: /auto|scroll/.test(getComputedStyle(main).overflowY) ? main : null, rootMargin: "400px 0px" },
  );
  screen.observe(hero);
  for (const d of doors) {
    screen.observe(d.canvas);
    approach.observe(d.canvas);
    sizes.observe(d.canvas);
    const link = d.canvas.closest("a");
    for (const [on, off] of [
      ["pointerenter", "pointerleave"],
      ["focus", "blur"],
    ]) {
      link?.addEventListener(on, () => (d.hot = true), { signal });
      link?.addEventListener(off, () => (d.hot = false), { signal });
    }
  }
  const offActive = onPageActiveChange(wake);

  begin().catch(lost);

  return {
    set(next) {
      live = next;
      if (box.tip && tipOf(live) > box.tip && !still) box.leaves = true;
      void tend();
    },
    land() {
      if (!booting) return;
      rest();
      if (!have.orb) canvas.dataset.hidden = "";
      heat = 0;
      snap = true;
      wake();
    },
    still(on) {
      if (still === on) return;
      still = on;
      shifted();
    },
    close() {
      if (over) return;
      over = true;
      if (asked) cancelAnimationFrame(asked);
      cut.abort();
      offActive();
      sizes.disconnect();
      screen.disconnect();
      approach.disconnect();
      work.stop();
      card.giveBack();
      report.phase = "closed";
    },
  };
}
