/** Metronome: two minutes is the beat, and the blocks do not keep it. Ported from #metronome in docs/v7-mockups/pages/src/sims. */
import * as React from "react";
import { useStage, type Place, type View } from "@/stage";
import { Frame, Label, useStill } from "../frame";
import { Btn, Choice, Grains, Part, Source, WorkedOut, nf } from "../parts";
import { BEAT, DAY, columns, day, figures, heard, ms, ofBlock, ofDay, tens, type Heard } from "./beat";
import { beat } from "./facts";

import.meta.glob("./stills/index.ts", { eager: true });

/** The still shows the ninth block. */
const FIRST = heard(9);

/** How many days have gone by, and all their gaps together. */
interface Days { k: number; sum: number }
/** `n` blocks had come when the card said this. `ear` is only read out. */
interface Card { n: number; sum: number; says: [string, string]; ear?: string }
const card = (now: Heard, days: Days, says = ofBlock(now.last)): Card => ({ n: now.n + days.k * DAY, sum: now.sum + days.sum, says });

/** The time beside a block. Darker behind than the other labels, because a block flares up when it is found. */
const TOOK: React.CSSProperties = { display: "block", margin: -5, padding: 5, borderRadius: 3, background: "rgba(5, 5, 6, .6)", color: "#FFB27A", fontWeight: "inherit" };

export default function Metronome() {
  const [s, put] = React.useState(() => { const days: Days = { k: 0, sum: 0 }; return { now: FIRST, days, card: card(FIRST, days), fast: false }; });
  const set = useStage(), still = useStill(), { now, days, card: c, fast } = s;
  React.useEffect(() => set({ fast: +fast }));

  // The next block often comes within a tenth of a second. So the card is left alone for a while, by the clock of the picture.
  const clock = React.useRef({ t: 0, until: 0 });
  const leave = (seconds: number) => { const k = clock.current; k.until = Math.max(k.until, k.t + seconds); };
  const listen = (v: View, place: Place) => {
    const h = v.moving && place("heard"), k = clock.current;
    if (!h) return;
    k.t = v.t;
    const free = v.t >= k.until;
    if (h[0] === now.n && (!free || c.n === now.n + days.k * DAY)) return;
    if (free) k.until = v.t + 1;
    put((s) => { const now = { n: h[0], last: h[1], sum: h[2] }; return { ...s, now, card: free ? card(now, s.days) : s.card }; });
  };

  // Both go on from the card that stands on the page. A block that came in this moment is not on it yet, and with that one the card would change twice, and be read out twice.
  const pass = () => {
    leave(8);
    const gaps = day(days.k + 1), to = { k: days.k + 1, sum: gaps.reduce((a, b) => a + b, days.sum) };
    put((s) => ({ ...s, days: to, card: card(now, to, ofDay(gaps)) }));
  };
  const hurry = (to: boolean) => {
    if (to === fast) return;
    leave(2);
    put((s) => ({ ...s, fast: to, card: { ...c, ear: to ? "The beat is fast now." : "The beat is slow again." } }));
  };
  const next = () => put((s) => { const now = heard(s.now.n + 1); return { ...s, now, card: card(now, s.days) }; });

  return (
    <Frame
      id="metronome" scene={() => import("./scene")} title={<>Two minutes, <em>more or less.</em></>} wide={11} onFrame={listen} aloud={false} past={c.n > FIRST.n}
      over={
        <>
          <Label at="line" dy={-8}>two minutes</Label>
          <Label at="block" dx={6} dy={-22}><b style={TOOK}>{ms((still ? FIRST : now).last)}</b></Label>
        </>
      }
      say={
        <>
          {c.ear ? <span className="sr-only">{c.ear} </span> : null}
          <b>{c.says[0]}</b>
          <p style={{ minHeight: "3lh" }}>{c.says[1]}</p>
          {still && c.n > FIRST.n ? <p>The picture stands still and shows an earlier moment.</p> : null}
        </>
      }
      score={c.n > FIRST.n ? <><b>{nf(c.n)}</b> blocks · on average <b>{ms(c.sum / c.n)}</b></> : <>On average <b>{ms(BEAT)}</b></>}
      dock={
        <>
          <Btn pri onClick={pass}>Let a day go by</Btn>
          {still ? <Btn onClick={next}>Next block</Btn> : <Choice label="How fast" list={["Slow", "Fast"]} at={+fast} pick={(i) => hurry(i === 1)} />}
        </>
      }
    >
      <OneDay k={days.k} />
      <TenBlocks />
    </Frame>
  );
}

const COLORS = { color: "#7FC4FF", top: "#DCEFFF" };

const OneDay = React.memo(({ k }: { k: number }) => {
  const gaps = React.useMemo(() => day(k), [k]);
  return (
    <Part title={<>One day, <em>720 blocks</em></>} text="A grain for each gap between two blocks, sorted by its length. Most are short and some are very long, and that is no fault. It is what luck looks like." side={<WorkedOut />}>
      <Grains
        {...COLORS} counts={columns(gaps, 30, 30)} names={Array.from({ length: 30 }, (_, i) => (i === 0 ? "0" : i === 29 ? "longer" : i % 4 === 0 && i < 28 ? `${i / 2} min` : ""))}
        mark={[3.5, "2 minutes, the average"]} label="Histogram of 720 gaps. The short ones are the most common."
      />
      <div className="three" style={{ marginTop: 28 }}>
        {figures(gaps).map(([n, says]) => <div key={says}><b className="fig">{n}</b><p>{says}</p></div>)}
      </div>
    </Part>
  );
});

const TenBlocks = React.memo(() => {
  const counts = React.useMemo(() => columns(tens(), 60, 50), []);
  return (
    <Part title={<>Ten blocks <em>until you can spend it</em></>} text="Coins that you receive rest for ten blocks. 3,000 payments, a grain each: nine out of ten rest between 11 and 31 minutes." side={<Source of={beat}>2 minutes, 10 blocks</Source>}>
      <Grains
        {...COLORS} height={260} counts={counts} names={Array.from({ length: 50 }, (_, i) => (i % 10 ? "" : i ? `${i} min` : "0"))}
        mark={[19.5, "20 minutes"]} label="Histogram of the time that ten blocks take, with its middle near 20 minutes."
      />
    </Part>
  );
});
