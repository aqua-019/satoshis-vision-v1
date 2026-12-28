/**
 * moneromempool/Storm.tsx — the storm behind the vitals. How full the pool is makes how many streaks there are and how wildly they
 * turn, the median fee rate how fast they go and how hot they are. A payment that came in is a comet, a block that was found an arc
 * that clears the air. Where the browser gives no WebGL 2, the streaks of Weather.tsx stand there.
 */
import * as React from "react";
import { getDeviceTier } from "@/design/deviceTier";
import { governorScale, useAnimationSeconds } from "@/design/useAnimationClock";
import { observeDrawable } from "@/design/usePageActive";
import { readReducedMotion, useReducedMotion } from "@/design/useReducedMotion";
import type { StripCell } from "./model";
import { seeded } from "./pics";
import type { Box, Wind } from "./storm";
import { Sky, useStopped } from "./Weather";

/** The shared clock gives a slower device a part of what it is asked for: 60 pictures a second on a fast one, 30 on the others. */
const ASKED = { high: 60, mid: 50, low: 100 };
/** The most streaks that a slower device gets. */
const FEWER = 2800;

function Clock({ on, tick }: { on: boolean; tick: () => void }) {
  const t = useAnimationSeconds({ fps: ASKED[getDeviceTier()], enabled: on });
  React.useEffect(() => {
    if (on) tick();
  }, [on, t, tick]);
  return null;
}

/** Where the words of these elements stand in the ribbon, line by line. */
function lines(els: Iterable<Element>, from: DOMRect): Box[] {
  const out: Box[] = [];
  for (const el of els) {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const r = document.createRange();
      r.selectNodeContents(walk.currentNode);
      for (const q of r.getClientRects()) if (q.width > 1) out.push({ x: q.left - from.left + q.width / 2, y: q.top - from.top + q.height / 2, w: q.width / 2 + 3, h: q.height / 2 - 1 });
    }
  }
  return out;
}
function around(all: Box[]): Box[] {
  if (!all.length) return [];
  const [l, r, t, b] = [Math.min(...all.map((o) => o.x - o.w)), Math.max(...all.map((o) => o.x + o.w)), Math.min(...all.map((o) => o.y - o.h)), Math.max(...all.map((o) => o.y + o.h))];
  return [{ x: (l + r) / 2, y: (t + b) / 2, w: (r - l) / 2, h: (b - t) / 2 }];
}

export interface StormProps {
  /** The pending weight over one block's median, or null without a list that counts (`fullness`). */
  full: number | null;
  /** The median fee rate that the ribbon says. */
  rate: number | null;
  /** The ids of the last list. */
  ids: readonly string[] | null;
  newest: number | null;
  /** What the ribbon says: when it changes, words can stand elsewhere. */
  cells: readonly StripCell[];
}

export function Storm({ full, rate, ids, newest, cells }: StormProps) {
  const box = React.useRef<HTMLSpanElement>(null);
  const [wind, setWind] = React.useState<Wind | "none" | null>(null);
  const [seen, setSeen] = React.useState(false);
  const stopped = useStopped();
  const still = useReducedMotion() || readReducedMotion();

  React.useEffect(() => {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, failIfMajorPerformanceCaveat: true });
    if (!gl || !box.current) {
      setWind("none");
      return;
    }
    box.current.append(canvas);
    let left = false;
    const lost = () => setWind("none");
    canvas.addEventListener("webglcontextlost", lost);
    const off = observeDrawable(canvas, setSeen);
    import("./storm").then(({ storm }) => left || setWind(storm(canvas, seeded(1), getDeviceTier() === "high" ? undefined : FEWER) ?? "none")).catch(() => left || lost());
    return () => {
      left = true;
      off();
      canvas.removeEventListener("webglcontextlost", lost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, []);

  const w = wind === "none" ? null : wind;
  const [size, setSize] = React.useState("");
  React.useEffect(() => {
    if (!w || !box.current) return;
    const watch = new ResizeObserver(([e]) => setSize(`${e.contentRect.width} ${e.contentRect.height}`));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [w]);
  /** The room for the words, once the letters are there and whenever they stand elsewhere. */
  const stands = React.useRef("");
  const room = React.useCallback(() => {
    const el = box.current, tiles = el?.parentElement;
    if (!w || !el || !tiles) return;
    const from = el.getBoundingClientRect();
    const big = [...tiles.querySelectorAll(".mm-v")].flatMap((v) => around(lines([v], from)));
    const small = lines(tiles.querySelectorAll(".mm-l, .mm-s"), from);
    // orange as the numbers are, and with less to spare than the light words: all of their line, and a little more
    const notes = lines(tiles.querySelectorAll(".mm-stale"), from).map((o) => ({ ...o, h: o.h + 3 }));
    const now = JSON.stringify([size, [...big, ...small, ...notes].map((o) => [o.x, o.y, o.w, o.h].map(Math.round))]);
    if (now === stands.current) return;
    stands.current = now;
    w.room(big, small, notes);
  }, [w, size]);
  React.useEffect(room, [room, cells]);
  React.useEffect(() => void document.fonts?.ready.then(room), [room]);

  const on = w !== null && size !== "" && full !== null && seen && !stopped && !still;
  React.useEffect(() => w?.set(full, rate), [w, full, rate]);

  // payments that came in since the last list, and a new block
  const before = React.useRef<{ ids: ReadonlySet<string>; at: number } | null>(null);
  React.useEffect(() => {
    if (!ids) return;
    const now = performance.now(), last = before.current;
    before.current = { ids: new Set(ids), at: now };
    if (last && on && w) w.pay(ids.filter((id) => !last.ids.has(id)).length, Math.min(10, (now - last.at) / 1000));
  }, [ids]); // eslint-disable-line react-hooks/exhaustive-deps -- a list counts once
  const tip = React.useRef(newest);
  React.useEffect(() => {
    if (on && w && newest !== null && tip.current !== null && newest > tip.current) w.block();
    tip.current = newest;
  }, [newest]); // eslint-disable-line react-hooks/exhaustive-deps -- a block counts once

  // While it does not move, one picture stands: the one that was there when the reader stopped it, or one made for standing.
  const drawn = React.useRef("");
  React.useEffect(() => {
    if (!w || !size || on || !seen) return;
    w.still(drawn.current !== size);
    drawn.current = size;
  }, [w, size, on, seen, full, rate]);

  const last = React.useRef(0);
  React.useEffect(() => {
    if (!on) last.current = 0;
  }, [on]);
  const tick = React.useCallback(() => {
    const now = Number(document.timeline.currentTime) / 1000, dt = last.current ? now - last.current : 0.016;
    if (dt < 0.004) return;
    last.current = now;
    drawn.current = size;
    w?.step(Math.min(0.05, dt), governorScale());
  }, [w, size]);

  if (wind === "none") return <Sky seed={1} />;
  return (
    <span ref={box} className="mm-sky mm-storm" data-mm-storm={w ? (on ? "on" : "still") : ""} aria-hidden="true">
      <Clock on={on} tick={tick} />
    </span>
  );
}
