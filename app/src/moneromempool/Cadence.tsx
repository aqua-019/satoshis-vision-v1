/**
 * moneromempool/Cadence.tsx — how long the last blocks took, and the coins they made
 * (MM-5, XMRIRISH-20261223-37). `cells.ts` decides every shape and every figure.
 *
 * BY THE MINERS' OWN CLOCKS. One of them can be behind the one before it: then the block has
 * no bar, and its value has a minus.
 */

import * as React from "react";
import { DASH, fClk, fI, type FeeRow, type RecordFeed } from "./model";
import { barsArt, cadenceOf, fGap, gapWords, gapsOf, stairsArt, stairsOf, stepWords } from "./cells";
import { fExact } from "./insp";
import { px } from "./past";
import { plural } from "./track";
import { Head, Plot, Switch, Word, type Draw } from "./Plot";
import type { Facts } from "./Sheet";

/** Room for the scale on the left, and under it for the heights, px. */
const LEFT = 44;
const UNDER = 22;
const Y0 = 10;
/** Room for the dot at the end of the stairs. */
const DOT = 6;
const frame = (w: number, h: number, right = 0) => ({ x0: LEFT, x1: w - right, y0: Y0, y1: h - UNDER });
/** So much of a line's height that two words on the scale do not meet. */
const LINE = 16;
type Face = "cadence" | "emission";

function Figures({ all }: { all: readonly (readonly [key: string, label: string, value: string])[] }) {
  return (
    <dl className="mm-sum">
      {all.map(([key, label, value]) => (
        <div key={key}>
          <dt>{label}</dt> <dd data-mm-k={key}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
const Ends = ({ of }: { of: readonly { height: number }[] }) => (
  <>
    <Word left={LEFT} bottom={3}>{fI(of[0].height)}</Word>
    <Word right={5} bottom={3}>{fI(of[of.length - 1].height)}</Word>
  </>
);

/** `fees`: null while there are none. `lost`: and there will be none, for now. `out`: the same of the block list. */
export function Cadence({ f, fees, target, note, out, lost }: { f: Facts; fees: RecordFeed<FeeRow> | null; target: number | null; note: string; out: boolean; lost: boolean }) {
  const id = React.useId();
  const [face, setFace] = React.useState<Face>("cadence");
  const [on, setOn] = React.useState<string | null>(null);
  const { blocks, median, onOpen } = f;
  const gaps = React.useMemo(() => gapsOf(blocks), [blocks]);
  const c = React.useMemo(() => cadenceOf(gaps), [gaps]);
  const stairs = React.useMemo(() => stairsOf(blocks, fees, median), [blocks, fees, median]);
  const bars = face === "cadence";

  const drawBars = React.useCallback<Draw>(
    (w, h) => {
      const y1 = h - UNDER;
      const art = barsArt(gaps, c.top, frame(w, h));
      const aim = target === null ? null : art.y(target);
      const { band } = c;
      return (
        <>
          <svg width={w} height={h} aria-hidden="true">
            <path className="mm-hair" d={`M${LEFT} ${Y0}H${w}M${LEFT} ${y1 + 0.5}H${w}`} />
            {band ? (
              <rect className="mm-std" data-mm-std={`${band.mean} ${band.within}`} x={w - 30 * art.each} width={30 * art.each} y={px(art.y(band.mean + band.within))} height={px(art.y(Math.max(0, band.mean - band.within)) - art.y(band.mean + band.within))} />
            ) : null}
            <path className="mm-iv" d={art.short} />
            <path className="mm-iv" data-long="1" d={art.long} />
            {aim === null ? null : <path className="mm-dash" data-mm-target={target} d={`M${LEFT} ${px(aim)}H${w}`} />}
          </svg>
          <Word right={w - LEFT + 6} top={0}>{fClk(c.top)}</Word>
          {aim === null ? null : <Word right={w - LEFT + 6} top={aim - LINE / 2}>{fClk(target as number)}</Word>}
          {aim !== null && y1 - aim < LINE ? null : <Word right={w - LEFT + 6} top={y1 - LINE / 2}>0:00</Word>}
          <Ends of={gaps} />
        </>
      );
    },
    [gaps, c, target],
  );
  const drawStairs = React.useCallback<Draw>(
    (w, h) => {
      const y1 = h - UNDER;
      const art = stairsArt(stairs, frame(w, h, DOT));
      return (
        <>
          <svg width={w} height={h} aria-hidden="true">
            <path className="mm-hair" d={`M${LEFT} ${y1 + 0.5}H${w}`} />
            <path className="mm-under" d={art.under} />
            <path className="mm-stair" d={art.line} />
            <circle className="mm-own" cx={w - DOT} cy={px(art.y)} r={3.5} />
          </svg>
          {art.unknown.map((u) => (
            <i key={u.height} className="mm-gap" data-mm-gap={u.height} style={{ left: u.x, top: u.y, width: u.w, height: u.h }} />
          ))}
          <Word right={w - LEFT + 6} top={art.y - LINE / 2}>{(stairs.coins / 1e12).toFixed(1)}</Word>
          <Word right={w - LEFT + 6} top={art.y + LINE / 2}>XMR</Word>
          <Word right={w - LEFT + 6} top={y1 - LINE / 2}>0</Word>
          <Ends of={stairs.steps} />
        </>
      );
    },
    [stairs],
  );

  const i = (bars ? gaps : stairs.steps).findIndex((g) => String(g.height) === on);
  const mark = React.useCallback<Draw>(
    (w, h) => {
      if (i < 0) return null;
      const { each } = barsArt(gaps, c.top, frame(w, h));
      const { at } = stairsArt(stairs, frame(w, h, DOT));
      const from = bars ? LEFT + i * each : i ? at[i - 1] : LEFT;
      const to = bars ? from + each : at[i];
      return <i className="mm-here" style={{ left: from, width: Math.max(2, to - from), top: Y0, bottom: UNDER }} />;
    },
    [i, bars, gaps, c.top, stairs],
  );

  const all = bars ? gaps : stairs.steps;
  const none = !blocks.length
    ? out ? "no block list" : "reading the blocks"
    : !all.length
      ? "a single block has no interval"
      : bars
        ? c.known ? undefined : "no block has a time"
        : stairs.counted ? undefined : lost ? "the fee record does not answer" : fees ? "no fees are recorded for these blocks" : "reading the fees";
  const { band } = c;
  return (
    <section className="mm-cell mm-c mm-cad" aria-labelledby={id} data-mm-cadence={face}>
      <Head
        id={id}
        title="block cadence"
        src={bars ? ["node"] : ["node", "recorded"]}
        gloss={bars ? `the last ${gaps.length || DASH} intervals, by the miners' clocks` : `the new coins of the last ${stairs.steps.length || DASH} blocks`}
        note={note}
      >
        <Switch label="What it shows" name="face" all={["cadence", "emission"] as const} on={face} set={(to) => {
          setFace(to);
          setOn(null);
        }} />
      </Head>
      <Plot
        key={face}
        name={face}
        label={
          bars
            ? `Block cadence: the last ${gaps.length} intervals. Median ${fGap(c.median)}, mean ${fGap(c.mean)}, longest ${fGap(c.longest)}`
            : `Emission: ${fExact(stairs.coins)} XMR of new coins in ${stairs.counted} of the last ${plural(stairs.steps.length, "block")}`
        }
        ids={all.map((g) => String(g.height))}
        latest
        words={(key) => {
          const g = gaps.find((q) => String(q.height) === key);
          const s = stairs.steps.find((q) => String(q.height) === key);
          return bars ? (g ? gapWords(g) : "") : s ? stepWords(s) : "";
        }}
        part={(x, _, w, h) => {
          if (bars) return gaps[Math.max(0, Math.min(gaps.length - 1, Math.floor((x - LEFT) / barsArt(gaps, c.top, frame(w, h)).each)))]?.height.toString();
          const { at } = stairsArt(stairs, frame(w, h, DOT));
          const k = at.findIndex((q) => x <= q);
          return stairs.steps[k < 0 ? at.length - 1 : k]?.height.toString();
        }}
        on={on}
        setOn={setOn}
        onOpen={(key, from) => onOpen({ kind: "block", height: Number(key) }, from)}
        hint={bars ? "a bar is the time since the block before it" : "a step is a block's new coins, its tread the wait for it"}
        none={none}
        draw={bars ? drawBars : drawStairs}
        mark={mark}
      />
      {bars ? (
        <Figures all={[
          ["median", "median", fGap(c.median)],
          ["mean", "mean", fGap(c.mean)],
          ["over", "over 5 min", c.over === null ? DASH : String(c.over)],
          ["longest", "longest", fGap(c.longest)],
        ]} />
      ) : (
        <Figures all={[
          ["coins", "coins", stairs.counted ? `${fExact(stairs.coins)} XMR` : DASH],
          ["counted", "blocks", fees && stairs.steps.length ? `${stairs.counted} of ${stairs.steps.length}` : DASH],
          ["lost", "forfeited", stairs.counted ? `${fExact(stairs.lost)} XMR` : DASH],
        ]} />
      )}
      <p className="mm-gl mm-cp" data-mm-k="caption">
        {bars
          ? `Dashed: the target, ${target === null ? DASH : fClk(target)}. Band: the mean of the last 30, ${band ? fClk(band.mean) : DASH}, with twice its standard error, ±${band ? fClk(band.within) : DASH}. Past five minutes a bar is brighter.`
          : "A block makes 0.6 XMR, less what its miner forfeits when it weighs more than the median. A hatched step has no recorded fees and is in no sum."}
      </p>
    </section>
  );
}
