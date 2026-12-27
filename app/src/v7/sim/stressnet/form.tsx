/** Wind tunnel shows that a block grows with the crowd, how fast, and who pays for it. Ported from docs/v7-mockups/pages/src/sims/65-stressnet.js. */
import * as React from "react";
import { useStage } from "@/stage";
import { useDrawing, type Draw } from "@/stage/draw";
import { useStanding } from "../../standing";
import { Frame, useStill } from "../frame";
import { Choice, Part, Slider, Source, WorkedOut, nf } from "../parts";
import { payment, penalty, rules } from "./facts";
import { FREE, REWARD } from "./rules";
import { HOUR, about, bytes, kB, rate, storm, sum, waits, type Block, type Run } from "./storm";

import.meta.glob("./stills/index.ts", { eager: true });

const PAY = ["Slow", "Normal", "Fast", "Fastest"];
/** The block of the still. */
const FIRST = 20 * HOUR;

export default function Stressnet() {
  const [{ at, fee, next, turn }, put] = React.useState({ at: 46, fee: 1, next: false, turn: 0 });
  const size = useStanding("protocols")?.find((p) => p.id === "fcmp")?.figures.find((f) => f.id === "size"), larger = kB(size?.value);
  const big = next && larger !== null, kb = big ? larger : payment.kb, set = useStage(), still = useStill(), past = at !== 46 || fee !== 1 || big;
  const often = nf(about(rate(at))), tick = React.useRef<(block: number) => void>(() => {});
  const run = React.useMemo((): Run => { const blocks = storm(rate(at), kb, fee); return { blocks, all: sum(blocks, often) }; }, [at, kb, fee]), { all } = run, drawn = React.useDeferredValue(run);
  React.useEffect(() => set({ at, fee, kb, turn }));
  // whatever is changed, the three days begin again
  const blow = (now: { at?: number; fee?: number; next?: boolean }) => put((s) => ({ ...s, ...now, turn: s.turn + 1 }));

  return (
    <Frame
      id="stressnet" scene={() => import("./scene")} title={<>How much wind <em>can it take?</em></>} wide={11} card={360} past={past}
      onFrame={(v, place) => tick.current(v.moving ? Math.floor(place("hour")![0] * HOUR) : FIRST)}
      say={
        <>
          <span className="sr-only">{often} payments a minute of {big ? size!.value : `${payment.kb} kB`}, at the fee {PAY[fee]}. </span>
          <b>{all.says}</b>
          <p>{all.why}</p>
          {still && past ? <p>The picture stands still and shows the first wind.</p> : null}
        </>
      }
      running={<Now blocks={run.blocks} tick={tick} />}
      dock={
        <>
          <Slider label="Payments a minute" min={0} max={100} at={at} says={often} move={(to) => blow({ at: to })} />
          <Choice label="What they pay" list={PAY} at={fee} pick={(i) => blow({ fee: i })} />
          {larger === null ? null : <Choice label="What kind" list={[`Today, ${payment.kb} kB`, `FCMP++, ${size!.value}`]} at={+big} pick={(i) => blow({ next: i === 1 })} />}
        </>
      }
    >
      <Part
        title={<>Three days <em>in this wind</em></>}
        text={`One column is twenty minutes. The light is what a block holds, the red line how long a payment waits.${all.gone ? "" : " Here nobody waits, so there is no red line."}`}
        side={<WorkedOut />}
      >
        <Drawing
          height={320} data={drawn.all} by={(d) => d.days(drawn)}
          says={`The blocks of three days, the largest with ${bytes(drawn.all.largest)}, and the queue: the longest wait is ${drawn.all.gone ? waits(drawn.all.longest) : "for the next block"}.`}
        />
        <div className="three" style={{ marginTop: 28 }}>
          {[
            [bytes(all.largest), "the largest block in three days."],
            [waits(all.longest), "the longest wait."],
            [!all.lost ? "0%" : all.lost < 0.0005 ? "under 0.1%" : `${(all.lost * 100).toFixed(1)}%`, "of his reward is the most that a miner gave up for a larger block."],
          ].map(([is, what]) => <div key={what}><b className="fig">{is}</b><p>{what}</p></div>)}
        </div>
      </Part>
      <Part
        title={<>What a larger block <em>costs the miner</em></>}
        text={`Up to the median of the last ${rules.blocks} blocks it costs nothing, and ${bytes(FREE)} are always free. Above that he loses a part of his ${REWARD} XMR, and at twice the median all of it. So a block only grows when the fees in it make up for the loss.`}
        side={
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 22px" }}>
            <Source of={rules}>The rules</Source><Source of={penalty}>The loss</Source><Source of={payment}>{payment.kb} kB a payment</Source>
          </div>
        }
      >
        <Drawing height={230} by={(d) => d.cost} says={`The reward of the miner falls from ${REWARD} to zero between one and two times the median.`} />
      </Part>
    </Frame>
  );
}

/** The block that the picture has come to. It runs with it, five times in an hour, and by itself, so that the rest of the page rests. Always two lines, or the card jumps. */
function Now({ blocks, tick }: { blocks: readonly Block[]; tick: React.MutableRefObject<(block: number) => void> }) {
  const [i, put] = React.useState(FIRST), { size, wait } = blocks[i];
  React.useEffect(() => { tick.current = (block) => put(block - (block % 6)); }, [tick]);
  return <>Hour <b>{Math.floor(i / HOUR)}</b> · block <b>{bytes(size)}</b><br />wait <b>{waits(wait)}</b></>;
}

type Drawings = typeof import("./drawings");
/** Where its code does not come, what it says stands in its place. */
function Drawing({ height, data, by, says }: { height: number; data?: unknown; by: (d: Drawings) => Draw; says: string }) {
  const [d, put] = React.useState<Drawings | null>();
  React.useEffect(() => { import("./drawings").then(put, () => put(null)); }, []);
  const box = useDrawing(d && [data], (...on) => d && by(d)(...on));
  return <div ref={box} className="cv" style={{ height }} role="img" aria-label={says}>{d === null ? says : null}</div>;
}
