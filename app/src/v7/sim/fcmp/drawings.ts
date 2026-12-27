/** The two drawings below the stage of Murmuration. Each begins with an empty canvas, for it may be called for once more before it was there. */
import { dotg, type Draw } from "@/stage/draw";
import { rng } from "../random";
import { GRAINS, RING } from "./flock";

/** So many grains are drawn in one piece. All at once would hold up a slow computer. */
const PIECE = 2500;

/** One of them is yours. It is not the number of the bird that the game begins with. */
export const ring: Draw = (c, W, H) => {
  c.clearRect(0, 0, W, H);
  for (let i = 0; i < RING; i++) {
    const x = ((i % 8) + 0.5) * W / 8, y = H * (i < 8 ? 0.32 : 0.68), g = c.createRadialGradient(x, y, 0, x, y, 30);
    g.addColorStop(0, "#B99BFF66"); g.addColorStop(1, "#B99BFF00");
    c.globalAlpha = 1; c.fillStyle = g; c.fillRect(x - 30, y - 30, 60, 60);
    dotg(c, x, y, 7, i === 10 ? "#FF9A4A" : "#CDB8FF");
  }
};

let last = 0;
export const flock: Draw = (c, W, H) => {
  // on a narrow screen they are smaller, or they would run into each other
  const n = 308, w = W / n, h = H / 130, d = Math.min(1.25, 0.6 * w), r = rng(5), me = ++last;
  const some = (from: number) => {
    if (me !== last || !c.canvas.isConnected) return;
    for (let i = from; i < from + PIECE; i++) {
      c.globalAlpha = 0.25 + 0.7 * r();
      c.fillStyle = i === 23117 ? "#FF9A4A" : "#B99BFF";
      c.fillRect(((i % n) + 0.5) * w - d / 2, (Math.floor(i / n) + 0.5) * h - d / 2, d, d);
    }
    if (from + PIECE < GRAINS) window.setTimeout(some, 0, from + PIECE);
  };
  c.clearRect(0, 0, W, H);
  some(0);
};
