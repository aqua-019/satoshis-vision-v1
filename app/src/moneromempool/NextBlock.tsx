/**
 * moneromempool/NextBlock.tsx — when the next block comes, and how full it will be
 * (MM-5, XMRIRISH-20261223-37). `cells.ts` decides every figure.
 *
 * It moves once a second, with the page's own clock, and asks for no animation frame.
 */

import * as React from "react";
import { DASH, fAge, fClk, fI, pendingWeight } from "./model";
import { beatsOf, dialOf, fGap, gapsOf, waitOf } from "./cells";
import { nearest, px } from "./past";
import { Drawn, Head, Plot, Word, useSeen, type Draw } from "./Plot";
import type { Facts } from "./Sheet";
import { Sky } from "./Weather";

/** Round from the top, `from` and `to` as shares of the ring. */
const RING = "M52 6a46 46 0 1 1 0 92a46 46 0 1 1 0 -92";
const arc = (from: number, to: number): string => `0 ${from} ${to - from} 2`;
const Ring = React.memo(function Ring({ on, late, from, to }: { on: number; late: boolean; from: number | null; to: number | null }) {
  return (
    <svg viewBox="0 0 104 104" aria-hidden="true">
      <path className="mm-rg" d={RING} />
      {from === null || to === null ? null : <path className="mm-rp" data-mm-span={`${from.toFixed(4)} ${to.toFixed(4)}`} d={RING} pathLength={1} strokeDasharray={arc(from, to)} />}
      {on > 0 ? <path className="mm-ra" data-late={late ? 1 : undefined} data-mm-ring={on.toFixed(4)} d={RING} pathLength={1} strokeDasharray={arc(0, on)} /> : null}
    </svg>
  );
});

/** The dial: half a circle, 0 at its left end and twice the median at its right. */
const CX = 100;
const CY = 92;
const R = 70;
const point = (v: number, r: number): string => `${px(CX - r * Math.cos(Math.PI * v))} ${px(CY - r * Math.sin(Math.PI * v))}`;
const bow = (a: number, b: number): string => `M${point(a, R)}A${R} ${R} 0 0 1 ${point(b, R)}`;
const Gauge = React.memo(function Gauge({ needle, mark }: { needle: number | null; mark: number | null }) {
  return (
    <svg viewBox="0 0 200 100" aria-hidden="true">
      <path className="mm-g0" d={bow(0, 0.5)} />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} className="mm-g1" data-at={i} d={bow(0.5 + i / 8, 0.5 + (i + 1) / 8)} />
      ))}
      <path className="mm-gt" d={[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `M${point(i / 8, R - 8)}L${point(i / 8, R - (i % 4 ? 13 : 18))}`).join("")} />
      {mark === null ? null : <path className="mm-gm" data-mm-mark={mark.toFixed(4)} d={`M${point(mark, R + 7)}L${point(mark, R + 16)}`} />}
      {needle === null ? null : (
        <>
          <path className="mm-gn" data-mm-needle={needle.toFixed(4)} d={`M${CX} ${CY}L${point(needle, R - 20)}`} />
          <circle className="mm-gh" cx={CX} cy={CY} r={5} />
        </>
      )}
    </svg>
  );
});

/** The heartbeat: the line it goes back to is so far from its foot, and the highest spike so far from its top, px. */
const UNDER = 24;
const OVER = 6;
/** Half the dot at its end. */
const DOT = 4;

/** `over`: how many blocks the mean is from, null while there is none. `out`: there is no block list, for now. */
export function NextBlock({ f, over, note, out }: { f: Facts; over: number | null; note: string; out: boolean }) {
  const id = React.useId();
  const [box, seen] = useSeen<HTMLDivElement>();
  const [on, setOn] = React.useState<string | null>(null);
  const { now, blocks, median, answer, refS, onOpen } = f;
  const top = blocks[0] ?? null;
  const at = top?.timestamp ?? null;
  const wait = waitOf(at === null ? null : now - at, refS);
  const pending = React.useMemo(() => answer && pendingWeight(answer), [answer]);
  const dial = dialOf(pending, top ? top.sizeKB * 1000 : null, median);
  const last = React.useMemo(() => gapsOf(blocks.slice(0, 2))[0]?.s ?? null, [blocks]);

  const second = Math.floor(now);
  const beats = React.useMemo(() => beatsOf(blocks, second), [blocks, second]);
  const draw = React.useCallback<Draw>(
    (w, high) => {
      const wide = w - DOT;
      const base = high - UNDER;
      const spike = ({ x, h }: { x: number; h: number }) => {
        const c = x * wide;
        return `L${px(c - 6)} ${base}L${px(c - 3)} ${base + 4}L${px(c)} ${px(base - h * (base - OVER))}L${px(c + 3)} ${base + 6}L${px(c + 6)} ${base}`;
      };
      return (
        <>
          <svg width={w} height={high} aria-hidden="true">
            <path className="mm-hair" d={[0, 1, 2, 3, 4].map((i) => `M${px((i / 4) * wide)} 2V${base}`).join("")} />
            <path className="mm-beat" d={`M0 ${base}${beats.map(spike).join("")}L${wide} ${base}`} />
            <circle className="mm-own" cx={wide} cy={base} r={DOT - 0.5} />
          </svg>
          <Word left={5} bottom={1}>20 min ago</Word>
          <Word right={5} bottom={1}>now</Word>
        </>
      );
    },
    [beats],
  );
  const here = beats.find((b) => String(b.height) === on);
  const x = here?.x;
  const h = here?.h;
  const mark = React.useCallback<Draw>((w, high) => (x === undefined || h === undefined ? null : <i className="mm-spot" style={{ left: x * (w - DOT), top: high - UNDER - h * (high - UNDER - OVER) }} />), [x, h]);

  const elapsed = `${wait.elapsed} since the newest block.`;
  const ring = React.useCallback(() => <Ring on={wait.ring} late={wait.late} from={wait.span?.[0] ?? null} to={wait.span?.[1] ?? null} />, [wait.ring, wait.late, wait.span?.[0], wait.span?.[1]]);
  const gauge = React.useCallback(() => <Gauge needle={dial.needle} mark={dial.mark} />, [dial.needle, dial.mark]);
  const none = !blocks.length ? (out ? "no block list" : "reading the blocks") : !beats.length ? "no block in twenty minutes" : undefined;
  return (
    <section className="mm-cell mm-c mm-nx" aria-labelledby={id} data-mm-next="">
      <Sky seed={3} />
      <Head id={id} title="next block" src={["model"]} gloss="when it comes, and how full" note={note} />
      <div className="mm-dials" ref={box}>
        <div className="mm-ring" role="img" aria-label={`${elapsed} ${wait.span ? `Eight blocks of ten come between ${wait.most.replace("–", " and ")}.` : ""}`} data-mm-k="ring">
          <Drawn seen={seen} make={ring} />
          <p>
            <b data-mm-k="elapsed">{wait.elapsed}</b>
            <span>elapsed</span>
          </p>
        </div>
        <div className="mm-dial">
          <div className="mm-dg" role="img" aria-label={`Pending weight: ${dial.pending === DASH ? "not known" : `${dial.pending} of the median`}. Last block: ${dial.last === DASH ? "not known" : `${dial.last} of it`}.`} data-mm-k="gauge">
            <Drawn seen={seen} make={gauge} />
            <span data-at="0">0</span>
            <span data-at="1">lip</span>
            <span data-at="2">2×</span>
          </div>
          <p className="mm-dw">
            pending <b className="mm-voice" data-mm-k="pending">{dial.pending}</b>
          </p>
          <p className="mm-dw">
            last block <b data-mm-k="weight">{dial.last}</b>
          </p>
          <p className="mm-dw">of the median</p>
        </div>
      </div>
      <p className="mm-gl">past the lip a miner pays to grow the block</p>
      <dl className="mm-rows">
        <div>
          <dt>last</dt>
          <dd data-mm-k="last">{fGap(last)}</dd>
        </div>
        <div>
          <dt>mean</dt>
          <dd data-mm-k="mean">{refS === null ? DASH : over === null ? `${DASH} · by the ${fClk(refS)} target` : `${fClk(refS)} · over ${fI(over)} blocks`}</dd>
        </div>
        <div>
          <dt>half come within</dt>
          <dd data-mm-k="half">{wait.half}</dd>
        </div>
        <div>
          <dt>10–90 %</dt>
          <dd data-mm-k="most">{wait.most}</dd>
        </div>
      </dl>
      <p className="mm-gl">The wait has no memory: five minutes without a block are ordinary.</p>
      <h3 className="mm-t3">block heartbeat · 20 min</h3>
      <Plot
        name="beats"
        label={`Block heartbeat: ${beats.length === 1 ? "one block" : `${beats.length} blocks`} in the last twenty minutes`}
        ids={beats.map((b) => String(b.height))}
        latest
        words={(key) => {
          const b = blocks.find((q) => String(q.height) === key);
          return b && b.timestamp !== null ? `block ${fI(b.height)} · ${fI(b.txs)} tx · ${fAge(now - b.timestamp)} ago` : "";
        }}
        part={(at, _, w) => nearest(beats.map((b) => ({ t: b.x, height: b.height })), at / (w - DOT))?.height.toString()}
        on={on}
        setOn={setOn}
        onOpen={(key, from) => onOpen({ kind: "block", height: Number(key) }, from)}
        hint="a spike is a block, as high as the square root of its tx count"
        none={none}
        draw={draw}
        mark={mark}
      />
    </section>
  );
}
