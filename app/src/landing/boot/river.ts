/**
 * landing/boot/river.ts — the water of Home's river as grains: the two currents, the banks and the rocks of the rules. The stage lets them drift
 * (engine.ts), and where there is no stage `stillRiver` draws the same grains once.
 *
 * A grain is eleven numbers: where it is, as a share of the river's length and in pixels across it, and how much of both a year makes there; its
 * year, or 0 where it lies still, how far it is from the middle of its current, a seed and its size; and its light.
 */
import { mulberry32 } from "@/design/prng";
import { dayOf, formOf, yearOf, type Form } from "../river";
import { events, hues } from "../river-built";
import type { Cloud } from "./orb";

export const GRAIN = [4, 4, 3] as const;
const WIDE = 11;
/** A grain drifts for so many seconds, by so many years in each of them, and then begins anew. */
export const LIFE = 12;
export const PACE = 0.05;
/** The ripples: so many turns to a year. They drift with the grains. */
export const RIPPLE = 16.8;
/** The river is drawn until so many years after today. What is not here yet is mist. */
const AHEAD = 1.9;

const light = (hue: string) => [1, 3, 5].map((i) => parseInt(hue.slice(i, i + 2), 16) / 255);

export function* riverOf(form: Form): Generator<void, Cloud> {
  const R = mulberry32(7), { down, T, share, yearAt, size, mid, half, way, across } = form;
  const many = down ? [1500, 7000, 11000] : [5200, 21600, 35000];
  const data = new Float32Array(WIDE * (many[0] + many[1] + many[2] + 4096));
  let at = 0;
  const put = (s: number, y: number, hue: readonly number[], o: number, wide: number, flows?: readonly [ds: number, dy: number, year: number, v: number]) => {
    const [ds, dy, year, v] = flows ?? [0, 0, 0, 0];
    data.set([s, y, ds, dy, year, v, R(), wide, hue[0] * o, hue[1] * o, hue[2] * o], at);
    at += WIDE;
  };
  // the banks
  const [slate, moss] = ["#7f95ad", "#6fb7a8"].map(light);
  for (let i = 0; i < many[0]; i++) {
    const y = T - 18 + R() * 21, s = size(Math.min(y, T + 2)), d = (R() < 0.5 ? -1 : 1) * (40 + R() ** 1.8 * (down ? 260 : 215));
    put(share(y), mid(y) + d, R() < 0.7 ? slate : moss, (0.1 + 0.24 * R()) * (1 - Math.abs(d) / (down ? 330 : 280)), 0.7 + 1.5 * s * R());
  }
  yield;
  const current = function* (which: "bitcoin" | "monero", n: number, start: number, hues: readonly (readonly number[])[], glow: readonly number[]) {
    const [w, h] = [way[which], half[which]], end = T + AHEAD, lo = share(start), hi = share(end);
    for (let y = start + 0.6; y < T + 0.2; y += 0.4) put(share(y), w(y), glow, 0.32, h(y) * 3.4 + 24);
    const first = (y: number) => (start > T - 16 ? 0.25 + 0.75 * Math.min(1, Math.max(0, (y - start) / 1.3)) : 1);
    for (let i = 0; i < n; ) {
      const s = lo + R() * (hi - lo), y = yearAt(s), k = size(y), later = Math.max(0, y - T), fade = Math.exp(-later * 1.9);
      if (R() > (h(y) / h(end)) * first(y) || (later && R() > fade * 0.62)) continue;
      const v = ((R() + R() + R() - 1.5) / 1.5) * 1.25 * (1 + later * 1.5), y0 = (t: number) => w(t) + v * h(t);
      put(
        s,
        y0(y),
        hues[R() < 0.16 ? 1 : 0],
        (0.1 + 0.46 * R()) * (1 - 0.62 * Math.min(1, Math.abs(v))) * (0.62 + 0.38 * k) * (later ? 0.9 * fade : 1),
        (0.9 + 3.1 * R() ** 3.2) * (0.42 + 1.05 * k),
        [(share(y + 0.05) - share(y - 0.05)) * 10, (y0(y + 0.05) - y0(y - 0.05)) * 10, y, v],
      );
      if (++i % 512 === 0) yield;
    }
  };
  yield* current("bitcoin", many[1], T - 18, ["#D9803B", "#FFC38E"].map(light), light("#9a4a14"));
  yield* current("monero", many[2], 2012.95, ["#8C6BEB", "#DCCBFF"].map(light), light("#4a31b0"));
  const stone = light("#c98a92");
  for (const [day, kind, hangs] of events) {
    if (kind !== "rules") continue;
    const y = yearOf(hangs || day), k = size(y), a = across(kind, false, y), g = 0.5 + k * 0.8;
    for (let i = 0; i < 150; i++) {
      const t = R() * 6.2832, q = Math.sqrt(R()), [along, over] = [Math.cos(t) * q * g, Math.sin(t) * q * g];
      put(share(y) + (down ? 5 * k + over * 6.5 : along * 11) / form.length, a + (down ? along * 11 : 5 * k + over * 6.5), stone, 0.2 + 0.4 * R(), 1 + 1.2 * k * R());
    }
  }
  return { data: data.subarray(0, at), n: at / WIDE };
}

/** Where today is on a river of this width, how long it is up to there, and how far from the left the upright one begins. */
export const boxOf = (w: number, down: boolean): readonly [from: number, length: number, off: number] =>
  down ? [64, 792, Math.max(0, (w - 560) / 2)] : w < 1440 ? [92, w - 368, 0] : [104, w - 408, 0];
/** From this width on the river lies. */
export const lies = () => matchMedia("(min-width: 1200px)").matches;

/** The same grains as one still picture, for a browser without WebGL 2 and for a reader who saves data. */
export function stillRiver(): (x: CanvasRenderingContext2D, w: number, h: number) => void {
  const down = !lies(), making = riverOf(formOf(dayOf(Date.now()), down));
  let made = making.next();
  while (!made.done) made = making.next();
  const { data } = made.value;
  return (x, w, h) => {
    const [from, length, off] = boxOf(w, down);
    x.fillStyle = "#0b0a09";
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = "lighter";
    for (let i = 0; i < data.length; i += WIDE) {
      const [s, across, , , year, v, seed, wide, r, g, b] = data.subarray(i, i + WIDE), along = from + length * s, wave = RIPPLE * year;
      if (year && 0.64 + 0.23 * Math.sin(wave + 4.5 * v + 2 * Math.sin(0.149 * wave)) + 0.13 * Math.sin(0.43 * wave - 3 * v + 1.3) < (seed * 97) % 1) continue; // fewer in the trough of a ripple
      const [px, py] = down ? [off + across, along] : [along, across], hue = `rgb(${r * 255} ${g * 255} ${b * 255})`;
      if (wide > 12) {
        const soft = x.createRadialGradient(px, py, 0, px, py, wide / 2);
        soft.addColorStop(0, hue);
        soft.addColorStop(1, "#000");
        x.fillStyle = soft;
      } else x.fillStyle = hue;
      x.beginPath();
      x.arc(px, py, wide / 2, 0, 6.2832);
      x.fill();
    }
  };
}
