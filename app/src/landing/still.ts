/**
 * landing/still.ts — the three doors as still pictures, for a reader whose browser has no WebGL2 or who saves data. Each shows
 * what its door says in words: how full the next block is and how full the last six were, the choices by where they stand, and
 * the commits of twelve years. The words are in the document and not in the picture.
 */
import { mulberry32 } from "@/design/prng";
import type { DoorFacts } from "./door-facts";
import { TIERS, type Figures } from "./figures";
import { LIMBS, TREE_FROM, TREE_UNTIL, TRUNK } from "./tree-data";

type Draw = (x: CanvasRenderingContext2D, w: number, h: number) => void;

/** Gives a canvas the pixels of its box, and draws. */
export function paint(canvas: HTMLCanvasElement | null, draw: Draw): void {
  const x = canvas?.getContext("2d");
  if (!canvas || !x || !canvas.clientWidth) return;
  const sharp = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(canvas.clientWidth * sharp);
  canvas.height = Math.round(canvas.clientHeight * sharp);
  x.scale(sharp, sharp);
  draw(x, canvas.clientWidth, canvas.clientHeight);
}

/** What the labels at the top and the bottom of a picture need. */
const EDGE = 40;

export const mempoolPicture =
  (f: Figures): Draw =>
  (x, w, h) => {
    const random = mulberry32(7);
    const high = h - 2 * EDGE;
    const wide = w * 0.36;
    const box = (left: number, width: number, dashed: boolean) => {
      x.strokeStyle = dashed ? "#5a4f41" : "#3b342b";
      x.setLineDash(dashed ? [5, 4] : []);
      x.strokeRect(left + 0.5, EDGE + 0.5, width, high);
    };
    const grains = (left: number, width: number, from: number, to: number, bytesPerGrain: number, limit: number, hue: string) => {
      x.fillStyle = hue;
      for (let i = Math.round(((to - from) * limit) / bytesPerGrain); i > 0; i--)
        x.fillRect(left + 3 + random() * (width - 7), EDGE + high - 2 - (from + random() * (to - from)) * (high - 4), 1.6, 1.6);
    };
    box(12, wide, true);
    const { limitBytes: limit, next: block, weights } = f;
    if (limit && block) {
      // the dearest go first
      let filled = 0;
      for (let tier = TIERS.length - 1; tier >= 0; tier--) {
        const next = filled + block[tier].bytes / limit;
        grains(12, wide, filled, next, 100, limit, TIERS[tier].hue);
        filled = next;
      }
    }
    const last = weights.bars.slice(-6).reverse();
    const step = (w - wide - 40) / 6;
    for (let i = 0; i < 6; i++) {
      const left = 12 + wide + 16 + i * step;
      box(left, step - 8, false);
      if (limit && last[i]) grains(left, step - 8, 0, last[i].high / 100, 500, limit, i ? "#9e4a14" : "#ff6600");
    }
  };

export const updatesPicture =
  (door: DoorFacts): Draw =>
  (x, w, h) => {
    const states = [...Array(door.done).fill("done"), ...Array(door.lean).fill("lean"), ...Array(door.open).fill("open")] as string[];
    const seats = states.length + 1;
    const key = Math.floor(seats / 2);
    const foot = h - EDGE - 2;
    const [rx, ry] = [Math.min(w * 0.36, 190), foot - EDGE - 26];
    const thick = 15;
    const width = Math.min(15, (Math.PI * ((rx + ry) / 2)) / seats - 2);
    const stone = (seat: number, state: string) => {
      const a = Math.PI * (1 - (seat + 0.5) / seats);
      const lift = state === "done" ? 0 : state === "lean" ? 5 : state === "open" ? 11 : 15;
      x.save();
      x.translate(w / 2 + Math.cos(a) * (rx + lift), foot - Math.sin(a) * (ry + lift));
      x.rotate(Math.atan2(Math.cos(a) * ry, Math.sin(a) * rx));
      if (state === "done" || state === "lean") {
        x.fillStyle = state === "done" ? "#ff6600" : "#ffbd61";
        x.fillRect(-width / 2, -thick / 2, width, thick);
      } else {
        x.strokeStyle = "#fff1dc";
        x.setLineDash(state === "open" ? [] : [3, 2]);
        x.strokeRect(-width / 2, -thick / 2, width, thick);
      }
      x.restore();
    };
    // the lowest seats are laid first, on both sides
    const order = [...Array(seats).keys()].filter((s) => s !== key).sort((a, b) => Math.abs(b - key) - Math.abs(a - key) || a - b);
    order.forEach((seat, i) => stone(seat, states[i]));
    stone(key, "key");
    x.fillStyle = "#3b342b";
    x.fillRect(w / 2 - rx - 24, foot + 10, 2 * rx + 48, 1);
  };

export const treePicture: Draw = (x, w, h) => {
  const random = mulberry32(3);
  const foot = h - EDGE;
  const high = foot - EDGE + 8;
  const days = (Date.parse(TREE_UNTIL) - Date.parse(TREE_FROM)) / 864e5;
  const dots = (n: number, left: number, top: number, spread: number, hue: string) => {
    x.fillStyle = hue;
    for (let i = 0; i < n; i++) x.fillRect(left + (random() - 0.5) * spread, top + (random() - 0.5) * spread * 0.6, 1.5, 1.5);
  };
  // the trunk, a twig for each month and a dot for every eighth commit on it
  TRUNK.forEach((commits, month) => {
    const y = foot - (month / TRUNK.length) * high;
    const reach = Math.sqrt(commits / 291) * w * 0.1 * (1 - (0.4 * month) / TRUNK.length);
    const side = month % 2 ? 1 : -1;
    x.fillStyle = "#9e4a14";
    x.fillRect(w / 2 - 2.5 + month / TRUNK.length, y - 1, 5 - (2.5 * month) / TRUNK.length, high / TRUNK.length + 1);
    x.strokeStyle = "rgba(200,100,26,.55)";
    x.beginPath();
    x.moveTo(w / 2, y);
    x.lineTo(w / 2 + side * reach, y - reach * 0.55);
    x.stroke();
    dots(commits / 8, w / 2 + side * reach * 0.8, y - reach * 0.5, reach * 0.7, random() < 0.5 ? "#ffb066" : "#ff6600");
  });
  // the other repositories leave it at the height of their first commit and reach today
  LIMBS.forEach(([, day, commits, months], i) => {
    const side = i % 2 ? 1 : -1;
    const start = foot - (day / days) * high;
    const end = foot - high * (0.98 - (i % 3) * 0.04);
    const out = side * w * (0.1 + 0.3 * Math.sqrt(1 - day / days)) * (0.75 + (i % 4) * 0.09);
    const at = (u: number) => [w / 2 + out * (2 * u - u * u), start + (end - start) * u * u] as const;
    x.strokeStyle = "#9e4a14";
    x.lineWidth = 1 + Math.sqrt(commits) / 18;
    x.beginPath();
    x.moveTo(w / 2, start);
    for (let u = 0.1; u <= 1.001; u += 0.1) x.lineTo(...at(u));
    x.stroke();
    x.lineWidth = 1;
    const first = (day / days) * TRUNK.length;
    for (const [month, n] of months) dots(Math.ceil(n / 4), ...at(Math.min(1, Math.max(0, (month - first) / (TRUNK.length - first)))), 16, "#35c477");
  });
  x.fillStyle = "#3b342b";
  x.fillRect(12, foot + 1, w - 24, 1);
};
