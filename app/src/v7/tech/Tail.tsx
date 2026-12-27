/**
 * New coins as a share of all coins, a column of grains for each year from 2014 to 2050. The whole years
 * are as they were, the later ones follow from the rule, and today's is live.
 */
import * as React from "react";
import { dotg, useDrawing } from "@/stage/draw";
import { mulberry32 as rng } from "@/design/prng";
import { YEARS } from "../overview/shared/years";
import { A_YEAR } from "./facts";

const FIRST = YEARS[0][0], END = 2050, LAST = YEARS[YEARS.length - 1];
/** Blocks in a year of 365.25 days, one every two minutes. */
export const BLOCKS_A_YEAR = 262_980;

/** The new coins of a year as a share of what there was in the middle of it. The first year began with nothing, so it has none. */
let all = 0;
const SHARES = Array.from({ length: END - FIRST + 1 }, (_, i) => {
  const n = YEARS[i]?.[1] ?? A_YEAR, share = i ? n / (all + n / 2) : null;
  all += n;
  return { year: FIRST + i, share };
});
/** The year in which the chain is, by how many blocks it has. */
export const yearAt = (height: number): number => LAST[0] + 1 + Math.max(0, Math.floor((height - LAST[2] - 2) / BLOCKS_A_YEAR));

/** 860 wide and 400 high, as in the mockup. Its ground line lies at 346, and the height above it goes with the logarithm of the share. */
const W = 860, H = 400, BASE = 346, ROW = 7.4;
const x = (year: number) => 50 + ((year - FIRST) / (END - FIRST)) * (W - 64);
const high = (share: number) => (Math.log10(share * 1000) / 2.75) * (BASE - 20);
const rows = (share: number) => Math.max(1, Math.round(high(share) / ROW));
const left = (v: number) => `${((v / W) * 100).toFixed(2)}%`, bottom = (up: number) => `${(((H - BASE + up) / H) * 100).toFixed(2)}%`;
const percent = (share: number) => `${(share * 100).toFixed(share < 0.1 ? 2 : 1)}%`;

export function Tail({ height, share }: { height: number; share: number | null }) {
  const now = height ? Math.min(END, yearAt(height)) : null, bright = now ?? LAST[0];
  const box = useDrawing(bright, (c, w) => {
    const r = rng(8);
    c.scale(w / W, w / W);
    for (const { year, share } of SHARES) {
      if (share === null) continue;
      const late = year > bright;
      for (let j = 0; j < rows(share); j++) for (let k = 0; k < 2; k++) dotg(c, x(year) + (k - 0.5) * 7, BASE - 5 - j * ROW, 2.7, late ? "#8a6c3f" : "#FFC46B", (late ? 0.55 : 0.5) + 0.45 * r());
    }
  });
  const end = SHARES[SHARES.length - 1].share!;
  return (
    <figure className="tail">
      <div className="plot">
        {[0.005, 0.01, 0.05, 0.1, 0.5].map((v) => <span key={v} className="y" style={{ bottom: bottom(high(v)) }} aria-hidden="true"><i>{v * 100}%</i></span>)}
        <div ref={box} className="grains" aria-hidden="true" />
        <ol aria-label="New coins of each year as a share of all coins">
          {SHARES.map(({ year, share }) => (
            <li key={year} className={year > bright ? "late" : undefined} style={{ left: left(x(year)), "--n": share === null ? 0 : rows(share) } as React.CSSProperties}>
              <span className="sr-only" role="img" aria-label={`${year}: ${share === null ? "the first year" : percent(share)}${year > LAST[0] ? ", worked out" : ""}`} />
            </li>
          ))}
        </ol>
        {Array.from({ length: 8 }, (_, i) => 2015 + i * 5).map((year) => <span key={year} className={year < END ? "x" : "x end"} style={year < END ? { left: left(x(year)) } : undefined} aria-hidden="true">{year}</span>)}
        {now && share !== null ? <p className="mark" style={{ left: left(x(now)), bottom: bottom(high(share) + 12) }}>today<b data-live="share">{percent(share)}</b></p> : null}
        <p className="mark end" style={{ bottom: bottom(high(end) + 12) }}><b>{percent(end)}</b></p>
      </div>
      <figcaption className="src">New coins of a year as a share of all coins, on a scale that shrinks towards the top. <span className="chip model">Model</span> The dim years are worked out from the rule.</figcaption>
    </figure>
  );
}
