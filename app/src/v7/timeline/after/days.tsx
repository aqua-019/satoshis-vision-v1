/** One grain for every day since the paper. Ported from drawDays in docs/v7-mockups/pages/src/learn/22-timeline-page.js. */
import * as React from "react";
import { dotg, txt, useDrawing, type Draw } from "@/stage/draw";
import { KINDS } from "../facts";
import { MONERO, PAPER, yearsOf, type Stop } from "../river";

const DAY = 864e5, year = (t: number) => new Date(t).getUTCFullYear();

const drawDays = (today: number | null, river: readonly Stop[]): Draw => (c, W, _h, css) => {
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

export default function Days({ today, river }: { today: number | null; river: readonly Stop[] }) {
  return <div ref={useDrawing([today, river.map((s) => s.day)], drawDays(today, river))} />;
}
