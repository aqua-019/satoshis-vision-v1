/** One grain for every day since the paper. Ported from drawDays in docs/v7-mockups/pages/src/learn/22-timeline-page.js. */
import { dotg, txt, type Draw } from "@/stage/draw";
import { EVENTS, KINDS } from "./facts";
import { START, type Stop } from "./river";

const DAY = 864e5, year = (t: number) => new Date(t).getUTCFullYear();
const [PAPER, MONERO] = [0, START].map((i) => Date.parse(EVENTS[i].day));

/** How many days it has been since the paper, and since Monero's first block. */
export const daysOf = (today: number): [number, number] => [(today - PAPER) / DAY, (today - MONERO) / DAY];
/** How many years stand side by side: all of them, or seven where it is narrow. page.css has the same numbers. */
export const yearsOf = (today: number | null): number => Math.max(19, year(today ?? 0) - year(PAPER) + 1);

export const drawDays = (today: number | null, river: readonly Stop[]): Draw => (c, W, _h, css) => {
  if (today === null) return;
  const small = W < 700, per = small ? 7 : yearsOf(today), bw = (W + 10) / per, g = (bw - (small ? 8 : 13)) / 8, bh = 46 * g + 30, first = year(PAPER);
  const at = (t: number): [number, number] => { const y = year(t), i = y - first, n = (t - Date.UTC(y, 0, 1)) / DAY; return [(i % per) * bw + ((n % 8) + 0.5) * g, Math.floor(i / per) * bh + 26 + (Math.floor(n / 8) + 0.5) * g]; };
  for (let y = first; y <= year(today); y++) { const o = at(Date.UTC(y, 0, 1)); txt(c, String(y), o[0] - g / 2, o[1] - 14, y === year(MONERO) ? KINDS.monero[1] : css("--low")); }
  for (let t = PAPER; t <= today; t += DAY) {
    const [x, y] = at(t), h = Math.abs(Math.sin((t / DAY) * 12.9898) * 43758.5453) % 1;
    dotg(c, x, y, g * (0.26 + 0.12 * h), t >= MONERO ? (h > 0.86 ? "#DCCBFF" : "#9C7DF0") : h > 0.86 ? "#FFC38E" : "#D9803B", 0.40 + 0.45 * h);
  }
  c.globalCompositeOperation = "lighter";
  for (const e of river) {
    const t = Date.parse(e.day ?? "");
    if (!(t <= today) || e.day!.length < 10) continue;
    const [x, y] = at(t), hue = KINDS[e.kind][1], R = g * 2.6, light = c.createRadialGradient(x, y, 0, x, y, R);
    light.addColorStop(0, hue + "ee"); light.addColorStop(1, hue + "00");
    c.globalAlpha = 1; c.fillStyle = light; c.fillRect(x - R, y - R, R * 2, R * 2);
    dotg(c, x, y, g * 0.52, "#fff");
  }
  c.globalCompositeOperation = "source-over";
};
