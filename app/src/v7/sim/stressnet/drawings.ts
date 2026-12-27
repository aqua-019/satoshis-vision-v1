/** The two drawings below the stage. Their code comes after the page, which has no room for it in its first load. */
import { dotg, glowline, lin, txt, type Draw } from "@/stage/draw";
import { axis, inkOf } from "../parts";
import { rng } from "../random";
import { FREE, REWARD, loss } from "./rules";
import { BLOCKS, bytes, type Run } from "./storm";

/** What is free, and what costs the miner a part of his reward. */
const DOTS = ["#7FC4FF", "#FFB070"];

export const days = ({ blocks, all }: Run): Draw => (c, W, H, css) => {
  const base = H - 34, h = base - 26, n = BLOCKS / 10, cw = W / n, R = cw * 0.36, r = rng(6), top = Math.max(1.1 * FREE, all.largest), ink = inkOf(css, 0.74);
  // on a phone a dot is smaller than a pixel, and there are 34,000 of them: squares, all that are as bright in one go
  const lots = DOTS.map(() => Array.from({ length: 10 }, () => new Path2D()));
  for (let i = 0; i < n; i++) {
    const { size, median } = blocks[i * 10 + 5], k = Math.max(1, Math.round(((size / top) * h) / cw));
    for (let j = 0; j < k; j++) {
      const x = (i + 0.5) * cw, y = base - 3 - (j + 0.5) * cw, above = +((((j + 0.5) * cw) / h) * top > median), bright = r();
      if (R < 1) lots[above][Math.floor(bright * 10)].rect(x - R, y - R, 2 * R, 2 * R);
      else dotg(c, x, y, R, DOTS[above], 0.35 + 0.55 * bright);
    }
  }
  lots.forEach((of, above) => of.forEach((path, i) => { c.globalAlpha = 0.38 + 0.055 * i; c.fillStyle = DOTS[above]; c.fill(path); }));
  lin(c, 0, base, W, base, inkOf(css, 0.18));
  axis(c, base + 22, inkOf(css, 0.66), [["now", 0, "left"], ["day 1", W / 3], ["day 2", (W / 3) * 2], ["day 3", W, "right"]]);
  const y = base - (FREE / top) * h;
  lin(c, 0, y, W, y, inkOf(css, 0.34), [3, 5]);
  txt(c, bytes(top), 4, 18, ink);
  if (all.gone) glowline(c, blocks.filter((_, i) => i % 8 === 0).map((b, i) => [(i / (BLOCKS / 8)) * W, base - 4 - (b.wait / Math.max(10, all.longest)) * (h - 10)]), "#FF6B7F", 2.2, 12);
  // the columns are mostly higher than this line, so its word needs a ground of its own
  c.globalAlpha = 0.86;
  c.fillStyle = css("--bg");
  c.fillRect(W - 56, y - 21, 56, 20);
  txt(c, bytes(FREE), W - 4, y - 7, ink, "right");
};

export const cost: Draw = (c, W, _H, css) => {
  // on a phone fewer columns, or their dots run into one another
  const base = 190, x = (times: number) => (times / 2.2) * W, r = rng(6), n = Math.min(190, Math.round(W / 7));
  for (let i = 0; i <= n; i++) {
    const times = (i / n) * 2, k = Math.round((1 - loss(times, 1)) * 24);
    for (let j = 0; j < k; j++) dotg(c, x(times), base - 4 - j * 6.6, 2.1, DOTS[+(times > 1)], 0.3 + 0.55 * r());
  }
  lin(c, 0, base, W, base, inkOf(css, 0.18));
  for (const times of [1, 1.5, 2]) lin(c, x(times), base, x(times), base + 6, inkOf(css, 0.4));
  axis(c, base + 24, inkOf(css, 0.66), [["the median", x(1)], ["1.5 times", x(1.5)], [W < 760 ? "twice" : "twice, and no more", x(2)]]);
  txt(c, `${REWARD} XMR`, 4, 22, inkOf(css, 0.74));
  txt(c, `${((1 - loss(1.5, 1)) * REWARD).toFixed(2)} XMR`, x(1.5) + 8, base - 124, "#FFC9A0");
};
