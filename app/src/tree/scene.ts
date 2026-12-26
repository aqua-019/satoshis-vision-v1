/* The living tree: what is drawn, how much of it, and when. A frame is drawn only while the stage can be seen and something on
   it moves. Where frames come too slowly, the governor's dial takes grains and picture points away, and gives them back. Where
   that is not enough, the tree ends. */

import { governorReset, governorSample, NO_BASELINE, RESUME_GAP_MS, type GovernorState } from "../design/governor.ts";
import { observeDrawable } from "../design/usePageActive.ts";
import { openEye, type Eye, type View } from "./camera.ts";
import type { Clock } from "./clock.ts";
import type { Facts } from "./facts.ts";
import type { Shape } from "./geometry.ts";
import { openPen } from "./gl.ts";
import { clamp } from "./time.ts";
import { placesOf, type Places } from "./where.ts";

declare global {
  interface Window {
    /** TEST-ONLY. A gate puts an object here before the page starts: then the tree is drawn without a graphics card, too, and the
     *  scene stands in it. `hold` stops the dial at so many eighths of the filling and so many million picture points. Never set
     *  in production code. */
    __XMR_TREE__?: { hold?: [eighths: number, points: number]; scene?: Scene };
  }
}

/** How much there is of what only fills, and how close the grains stand on a fibre: 2.25 million grains, or 0.7 on a phone. */
export const amount = (phone: boolean): [rho: number, pd: number] => (phone ? [0.5, 1] : [1, 2.157]);
/** The dial in five steps: how many eighths of the filling are drawn, and how many million picture points. */
const DESK = [[8, 6.3], [6, 5], [5, 3.5], [3, 2.1], [2, 1.2]], PHONE = [[8, 1.4], [7, 1.2], [6, 1], [5, 0.85], [4, 0.7]];

/** Is asked before each frame, and answers whether it moved something. */
export type Mover = (now: number, dt: number) => boolean;

export interface Scene {
  clock: Clock; eye: Eye; where: Places; shape: Shape;
  /** What is shown, and whether the light moves. */
  on: Record<"room" | "talk" | "boxes" | "light", boolean>;
  /** The named place the eye is at. Empty once somebody has moved it. */
  view: View | "";
  /** Seconds since somebody did something here. After four of them the tree begins to sway a little. */
  idle: number;
  /** Whether a finger or the mouse has hold of the tree. It does not turn on by itself then. */
  held: boolean;
  /** Whether a pulse runs up from the roots, as it does with each recorded day. */
  beat: boolean;
  movers: Mover[];
  /** Is told after each frame but the first three. */
  after: (() => void)[];
  /** Begins to draw. `shown` hears of the first frame. */
  begin(shown: () => void): void;
  go(view: View, ms?: number): void;
  /** Draws a frame, and more for as long as something moves. */
  wake(): void;
  /** For the gates: whether it is drawing, the frames so far, and how much stands in one. */
  stats(): { busy: boolean; frames: number; grains: number; ends: number; w: number; h: number; dial: number };
}

export async function raiseTree({ gl, stage, clock, F, grow, end, signal }: {
  gl: WebGL2RenderingContext; stage: HTMLElement; clock: Clock; F: Facts; grow: (rho: number, pd: number) => Promise<Shape>; end: () => void; signal: AbortSignal;
}): Promise<Scene> {
  const cv = gl.canvas as HTMLCanvasElement, phone = stage.clientWidth <= 820, [rho, pd] = amount(phone), steps = phone ? PHONE : DESK;
  // The worker begins at once, and what takes the page itself some time is done in small pieces.
  const [shape, pen] = await Promise.all([grow(rho, pd), openPen(gl)]);
  await pen.load(shape, signal);
  signal.throwIfAborted();

  const free = stage.querySelector<HTMLElement>(".t-free")!, eye = openEye(), where = placesOf(F, shape), most = Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), gl.getParameter(gl.MAX_VIEWPORT_DIMS)[0], 8192);
  const research = Math.max(0, F.limbs.findIndex((L) => L.id === "lab"));
  const held = window.__XMR_TREE__?.hold;
  let step = 0, [eighths, points] = held ?? steps[0], pr = 1, stale = true;
  let light = 0, pulse = 0, room = 0.45, frames = 0;

  const place = (view: View) => eye.place(view, where.tip(view === "lab" ? research : 0, clock.T));
  /** The tree is fitted into what the bars and panels leave free, and stands in the middle of it. */
  function measure(): void {
    const W = stage.clientWidth, H = stage.clientHeight, before = eye.fit(1, 1), { offsetLeft: l, offsetTop: t, offsetWidth: w, offsetHeight: h } = free;
    eye.size(W, H, { l, t, r: W - l - w, b: H - t - h });
    if (scene.view) eye.fly(place(scene.view), 0);
    else eye.at.d *= eye.fit(1, 1) / before;
    stale = true;
    scene.wake();
  }
  /** As many picture points as the dial allows, three for each px at most. */
  function resize(): void {
    const k = Math.min(Math.sqrt((points * 1e6) / (eye.W * eye.H)), 3, most / Math.max(eye.W, eye.H));
    cv.width = Math.max(2, Math.round(eye.W * k));
    cv.height = Math.max(2, Math.round(eye.H * k));
    pr = cv.width / eye.W;
    stale = false;
  }

  /* ---------- the dial ---------- */
  const dial: GovernorState = { scale: 1, ema: 60, lastTs: NO_BASELINE };
  let time = 0, slow = 0;
  function sample(ms: number): void {
    if (held) return;
    // Nothing is left to take away, and frame after frame still takes a fifth of a second. The still does better then.
    slow = step === steps.length - 1 && ms > 200 ? slow + 1 : 0;
    if (slow === 8) setTimeout(end);
    // The governor takes a long gap for a pause. Here every gap is a frame that took so long, and a very long one counts for
    // several, or a tree that the processor draws would need minutes to thin out.
    let moved = false;
    for (let n = Math.min(8, Math.ceil(ms / 50)); n > 0; n--) moved = governorSample(dial, (time += Math.min(ms, RESUME_GAP_MS - 1))) || moved;
    if (!moved) return;
    const at = (1 - dial.scale) * 8;
    if (Math.abs(at - step) <= 0.75) return;
    step = Math.round(at);
    [eighths, points] = steps[step];
    stale = true;
  }

  /* ---------- the loop ---------- */
  let raf = 0, last = 0, seen = false, again = false, first: (() => void) | null = null;
  const tick = (now: number): void => {
    again = false;
    if (last) sample(now - last);
    let dt = last ? (now - last) / 1000 : 0.016;
    if (dt > 1.5) dt = 0.016;
    last = now;
    const dtc = Math.min(dt, 0.034), near = (rate: number): number => Math.min(1, dtc * rate);
    scene.beat = false;
    if (scene.on.light) light += dtc;
    scene.idle += dtc;
    for (const move of scene.movers) if (move(now, dt)) again = true;
    if (eye.step(now, dtc, scene.held)) [again, scene.idle] = [true, 0];
    if (scene.held || !scene.on.light || scene.view === "top") scene.idle = 0;
    if (stale) resize();

    const { T } = clock, beat = scene.beat && scene.on.light ? 1 : 0, ahead = scene.on.room ? (scene.view === "room" || T > F.now ? 1 : 0.42) : 0;
    const sway = scene.idle > 4 ? Math.min(1, (scene.idle - 4) / 6) * 0.09 * Math.sin(light * 0.13) : 0;
    if (Math.abs(ahead - room) > 0.002 || Math.abs(beat - pulse) > 0.002 || Math.abs(sway - eye.sway) > 1e-4) again = true;
    eye.sway += (sway - eye.sway) * near(2);
    pulse += (beat - pulse) * near(beat > pulse ? 9 : 2.5);
    room += (ahead - room) * near(4);
    eye.set();

    const top = where.tip(0, Math.min(T, F.now)), c1 = eye.see(0, Math.max(120, top.y * 0.6), 0) ?? [eye.W / 2, eye.H / 2], c2 = eye.see(0, 0, 0) ?? [eye.W / 2, eye.H];
    pen.draw({
      vp: eye.vp, T, clock: light, front: -320 + (T - Math.floor(T)) * 1700, pulse, pr, fpx: (eye.lens * cv.height) / 2, mo: scene.on.light ? 1 : 0,
      room, talk: scene.on.talk ? 1 : 0, fog: eye.at.d, pd, eighths, c1: [c1[0] * pr, (eye.H - c1[1]) * pr], c2: [c2[0] * pr, (eye.H - c2[1]) * pr],
    });
    frames++;
    // The words on it come a few frames after the tree itself, or the first ones would have too much to do.
    if (frames < 4) again = true;
    else for (const tell of scene.after) tell();
    first?.();
    first = null;
    raf = seen && (again || scene.on.light) ? requestAnimationFrame(tick) : 0;
  };

  const scene: Scene = {
    clock, eye, where, shape, on: { room: true, talk: true, boxes: true, light: true }, view: "tree", idle: 0, held: false, beat: false, movers: [], after: [],
    begin(shown) {
      first = shown;
      measure();
      clock.follow(scene.wake, signal);
      let soon = 0;
      const sizes = new ResizeObserver(() => {
        clearTimeout(soon);
        soon = window.setTimeout(measure, 120);
      });
      sizes.observe(free);
      const unwatch = observeDrawable(stage, (on) => {
        seen = on;
        cancelAnimationFrame(raf);
        raf = 0;
        if (on) scene.wake();
      });
      signal.addEventListener("abort", () => {
        unwatch();
        seen = false;
        cancelAnimationFrame(raf);
        raf = 0;
        sizes.disconnect();
        clearTimeout(soon);
      });
    },
    go(view, ms = 900) {
      scene.view = view;
      eye.fly(place(view), ms);
      scene.wake();
    },
    wake() {
      again = true;
      if (raf || !seen) return;
      last = 0;
      governorReset(dial);
      raf = requestAnimationFrame(tick);
    },
    stats: () => ({ busy: raf > 0, frames, ...pen.count(eighths), w: cv.width, h: cv.height, dial: dial.scale }),
  };

  if (window.__XMR_TREE__) window.__XMR_TREE__.scene = scene;
  return scene;
}
