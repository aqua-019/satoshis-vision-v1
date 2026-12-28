/**
 * moneromempool/Weather.tsx — the fee weather: fine streaks behind the fee tiers and the next block, more of them,
 * longer and faster the fuller the pool is (MM-5c, XMRIRISH-20261224-42). Behind the vitals stands the storm of
 * Storm.tsx, and these only where the browser gives no WebGL 2 (XMRIRISH-20261228-86).
 *
 * IT SAYS ONE THING, and the tiers' last line says it in words: how much of one block is pending. Without a list that
 * counts there is no weather: not from none, from an empty one, or from one that is over 30 s old.
 *
 * All three run on one subscription to the site's shared clock. It draws those that are in view, at most 30 times a
 * second. They stand, and no frame is asked for, while a reader has stopped them, under reduced motion, and while none
 * is in view. What stands is drawn anew when a list with another weight comes, and then no streak goes on along its way.
 */

import * as React from "react";
import { getDeviceTier } from "@/design/deviceTier";
import { useAnimationSeconds } from "@/design/useAnimationClock";
import { observeDrawable } from "@/design/usePageActive";
import { readReducedMotion, useReducedMotion } from "@/design/useReducedMotion";
import { QUEUE_STALE_S, pendingWeight, type QueueStatus } from "./model";
import { seeded } from "./pics";

/** The pending weight over one block's median, which can be more than 1. Null without a list that counts. */
export function fullness(qs: QueueStatus, median: number | null): number | null {
  if (qs.kind === "unavailable" || qs.age > QUEUE_STALE_S) return null;
  const pending = pendingWeight(qs.answer);
  const block = qs.answer.model?.medianWeight ?? median;
  return pending && block ? pending / block : null;
}

/** The brown ones lie over the orange ones: text is easier to read over such a crossing than over the other. */
const COLOURS = ["rgba(255, 102, 0, 0.22)", "rgba(138, 90, 43, 0.28)"];
/** A whole wave, px. */
const WAVE = 290;
/** The longest a streak of size 1 gets, px. */
const LONGEST = 20;
/** From an empty pool to a full block, or back, s. */
const CHANGE_S = 1.5;
/** The most that one drawing takes them on, s: longer than between two of them on a slower device, and after a stall no leap. */
const STEP_S = 0.12;
/** The shared clock sends its first frames right after one another. What comes sooner than this is not drawn. */
const SOON_S = 0.02;
/** For the colours: as many parts of a whole as there are streaks, evenly spread at any number of them. */
const GOLDEN = 0.618034;

/** What is drawn now. One for all three: how full the pool is, how far a streak of size 1 has come, px, and the wave's phase. */
const air = { p: null as number | null, way: 0, phase: 0 };
/** Those in view, and how each is drawn. */
const inView = new Map<Element, () => void>();
const paint = () => inView.forEach((draw) => draw());
/** A reader stopped them. It is remembered here until the page is closed, and written nowhere. */
let stopped = false;

/** Goes up when one of them has come into view or gone, and when a reader has pressed the button. */
let turns = 0;
const ears = new Set<() => void>();
const hear = (ear: () => void) => {
  ears.add(ear);
  return () => void ears.delete(ear);
};
const tell = () => {
  turns++;
  ears.forEach((ear) => ear());
};

/** Whether a reader has stopped them, for the storm behind the vitals too. */
export function useStopped(): boolean {
  React.useSyncExternalStore(hear, () => turns, () => 0);
  return stopped;
}

/** One cell's streaks. Always the same ones by `seed`: each has its place, its size and what it takes to be orange. */
export function Sky({ seed }: { seed: number }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const cv = ref.current;
    const c = cv?.getContext("2d");
    if (!cv || !c) return;
    const rnd = seeded(seed);
    const streaks: { x: number; y: number; s: number; hue: number }[] = [];
    let [w, h] = [0, 0];
    const draw = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const [pw, ph] = [Math.round(w * dpr), Math.round(h * dpr)];
      if (cv.width !== pw || cv.height !== ph) [cv.width, cv.height] = [pw, ph];
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      const { p, way, phase } = air;
      if (p === null) return;
      const n = Math.round(((9 + 36 * p) * w * h) / 10_000);
      while (streaks.length < n) streaks.push({ x: rnd(), y: rnd(), s: 0.6 + 0.8 * rnd(), hue: (streaks.length * GOLDEN) % 1 });
      const long = 5 + 15 * p;
      const rise = 3 + 8 * p;
      const turn = (2 * Math.PI) / WAVE;
      COLOURS.forEach((colour, brown) => {
        c.strokeStyle = colour;
        c.beginPath();
        for (let i = 0; i < n; i++) {
          const { x, y, s, hue } = streaks[i];
          if (hue < 0.25 + 0.45 * p === !!brown) continue;
          // it comes in from the left and goes out on the right, each time by as much as it can be long
          const out = LONGEST * s;
          const left = ((x * (w + out) + way * s) % (w + out)) - out;
          const at = left * turn + phase;
          const steep = rise * turn * Math.cos(at);
          const wide = (long * s) / Math.sqrt(1 + steep * steep);
          const top = y * h + rise * Math.sin(at);
          c.moveTo(left, top);
          c.lineTo(left + wide, top + steep * wide);
        }
        c.stroke();
      });
    };
    const size = new ResizeObserver(() => {
      [w, h] = [cv.clientWidth, cv.clientHeight];
      if (inView.has(cv)) draw();
    });
    size.observe(cv);
    const show = (on: boolean) => {
      inView.delete(cv);
      if (on) {
        inView.set(cv, draw);
        draw();
      }
      tell();
    };
    const off = observeDrawable(cv, show);
    return () => {
      off();
      size.disconnect();
      show(false);
    };
  }, [seed]);
  return <canvas ref={ref} className="mm-sky" data-mm-sky={seed} aria-hidden="true" />;
}

/**
 * The shared clock gives a slower device a part of what it is asked for, so it is asked for more there: 30 drawings a
 * second on each. A phone at 9 a second saves next to nothing, since the clock asks for every frame anyway.
 */
const ASKED = { high: 30, mid: 50, low: 100 };
/** It has nothing on the page, so that a frame lays out nothing anew. */
function Clock({ on, tick }: { on: boolean; tick: () => void }) {
  const t = useAnimationSeconds({ fps: ASKED[getDeviceTier()], enabled: on });
  React.useEffect(() => {
    if (on) tick();
  }, [on, t, tick]);
  return null;
}

/** What the streaks say, in words, and what stops them. `full`: how much of one block is pending, or null. */
export function Weather({ full }: { full: number | null }) {
  const still = useReducedMotion() || readReducedMotion();
  React.useSyncExternalStore(hear, () => turns, () => 0);
  const p = full === null ? null : Math.min(1, full);
  const on = p !== null && inView.size > 0 && !stopped && !still;
  const goal = React.useRef(p);
  goal.current = p;
  /** When they were drawn last, s, or 0 while they stand: what comes first after that takes them no further. */
  const last = React.useRef(0);

  // Another weight while they stand. A press of the button is none: it leaves them as they are, also on the way to one.
  // Without motion they are never on the way.
  const given = React.useRef<number | null>();
  React.useEffect(() => {
    if (!on) {
      last.current = 0;
      if ((still ? air.p : given.current) !== p) {
        air.p = p;
        paint();
      }
    }
    given.current = p;
  }, [on, p, still]);

  const tick = React.useCallback(() => {
    // when this frame began. The shared clock's own seconds run ahead at each start
    const now = Number(document.timeline.currentTime) / 1000;
    const dt = last.current && now - last.current;
    if (last.current && dt < SOON_S) return;
    last.current = now;
    const to = goal.current ?? 0;
    air.p = air.p === null ? to : air.p + Math.max(-dt / CHANGE_S, Math.min(dt / CHANGE_S, to - air.p));
    // summed up, so that another weight changes how fast they go and not where they are
    const step = Math.min(dt, STEP_S);
    air.way += (14 + 50 * air.p) * step;
    air.phase += 0.35 * step;
    paint();
  }, []);

  if (full === null) return null;
  return (
    <p className="mm-wx" data-mm-wx={still ? "still" : stopped ? "stopped" : "on"}>
      <Clock on={on} tick={tick} />
      <span>streaks: {Math.round(full * 100)} % of one block pending</span>
      {still ? null : (
        <button
          type="button"
          data-mm-sky-stop=""
          onClick={() => {
            stopped = !stopped;
            tell();
          }}
        >
          {stopped ? "play" : "pause"}
          <span className="sr-only"> the streaks</span>
        </button>
      )}
    </p>
  );
}
