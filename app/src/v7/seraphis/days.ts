/**
 * A picture for the page: one dot is one day, one column a week, from the first event to the last check.
 * Ported line by line from docs/v7-mockups/pages/src/protocols/41-seraphis-page.js.
 */
import { mul, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";
import { CAM, STEMS, ribbon, type Days } from "./lib/ribbon";

const glsl = `void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){ if(kind<.5)c*=.55+.75*fract(seed*91.7); else if(kind<1.5)c*=.9; else {p.y+=sin(p.x*.01+seed*40.)*6.;c*=.5+.6*fract(seed*7.7);} }`;

const LINE: V3[] = [[1.35, 0.72, 0.34], [0.92, 0.72, 1.55], [0.4, 1.25, 0.7]];

function build(G: Geo, days: Days) {
  const r = rng(3), { x: at, y: height } = ribbon(days), { to } = days, split = days.at[3], end = days.at[4];
  /** Where day `d` of a line stands: a line is seven days high, and turns as it goes on. */
  const place = (d: number, l: number): V3 => { const x = at(d), row = (d % 7) - 3, ph = 0.75 * Math.sin(x * 0.0052 + l * 1.3); return [x, height(x, l) + Math.cos(ph) * row * 5.1, Math.sin(ph) * row * 5.1]; };
  const put = (d: number, l: number) => {
    const [x, y, z] = place(d, l), on = l ? d === to : days.at.includes(d), fade = !l && d > split ? 1 - (0.75 * (d - split)) / (end - split) : 1;
    G.pt(x, y, z, mul(LINE[l], (on ? 3.4 : 0.95) * fade), on ? 9 : 3.5, 0, on ? 0.99 : r());
    for (let j = 0; j < 5; j++) G.pt(x + (r() - 0.5) * 9, y + (r() - 0.5) * (26 + 40 * Math.pow(r(), 3)), z + (r() - 0.5) * 40, mul(LINE[l], 0.16 * fade), 1.3 + r() * 1.2, 2, r());
  };
  for (let d = 0; d <= to; d++) { if (d <= end) put(d, 0); if (d > split) { put(d, 1); put(d, 2); } }
  days.at.forEach((d, i) => {
    const [x, y] = place(d, 0);
    for (let k = 0; k < 150; k++) { const f = k / 150; G.pt(x, y + (STEMS[i] - y) * f, 0, mul(LINE[0], 0.75 * (1 - f * 0.55)), 1.15, 1, r()); }
  });
}

export default (): Scene<Days> => ({
  cap: 60000, still: 1, cam: CAM, glsl, build,
  state: () => ({
    exp: 1.1, ap: 0, focus: 1500, fog: [4000, 9000], bloom: 0.95, vig: 0.25,
    glow: [[0.25, 0.52, 4, 3, [0.05, 0.02, 0.006]], [0.8, 0.36, 4, 3, [0.026, 0.018, 0.055]], [0.8, 0.72, 4, 3, [0.004, 0.032, 0.016]]],
    bg: [0.0145, 0.013, 0.0135],
  }),
});
