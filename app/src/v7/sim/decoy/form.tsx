/** Time tide shows how a wallet picks the 15 others. Ported from #sim in docs/v7-mockups/pages/src/learn. */
import * as React from "react";
import { useStage } from "@/stage";
import { dotg, lin, useDrawing } from "@/stage/draw";
import { Frame, Label, useStill } from "../frame";
import { simAddress } from "../list";
import { Btn, Choice, Part, Source, Thousand, WorkedOut, axis, inkOf, nf } from "../parts";
import { lcg, rng } from "../random";
import { curve } from "./facts";
import { DAY, HOUR, MONTH, OLDEST, WEEK, YEAR, YOUNGEST, age, buoy, cast, newest, pick } from "./tide";

import.meta.glob("./stills/index.ts", { eager: true });

/** The cast of the still. */
const FIRST = 47;

export default function Decoy() {
  const [{ seed, even, told, guess, n, hit }, put] = React.useState({ seed: FIRST, even: false, told: false, guess: -9, n: 0, hit: 0 });
  const set = useStage(), still = useStill();
  const now = React.useMemo(() => cast(seed, even), [seed, even]);
  const { ages, real } = now, right = guess === real, past = seed !== FIRST;
  React.useEffect(() => set({ seed, even: +even, told: +told }));

  const again = (more?: { even: boolean; n: number; hit: number }) => put((s) => ({ ...s, ...more, seed: s.seed + 1, told: false, guess: -9 }));
  const tap = (k: number) => (told ? again() : put((s) => ({ ...s, told: true, guess: k, n: s.n + 1, hit: s.hit + +(k === real) })));

  return (
    <Frame
      id="decoy" scene={() => import("./scene")} title={<>Which one <em>is real?</em></>} wide={9} past={past}
      over={["an hour old", "a day", "a week", "a month", "a year"].map((t, i) => <Label key={t} at={`m${i}`} apart={16} className="dmk m">{t}</Label>)}
      spots={{
        label: "The 16 buoys", far: 46, pick: tap,
        // the sea of the still is the wallet's
        list: ages.map((_, k) => ({ at: buoy(now, k, even && !still ? 1 : 0), name: `Buoy ${k + 1} of 16, ${age(ages[k])} old`, on: told && k === real })),
      }}
      say={
        <>
          <span className="sr-only">Cast {seed - FIRST + 1}. </span>
          {told ? (
            <>
              <b>{guess < 0 ? "This one." : !right ? "No. It was the orange one." : even ? "Right." : "Right. That was luck."}</b>
              <p>
                It is {age(ages[real])} old, number {ages.filter((L) => L <= ages[real]).length} of 16 by age.{guess < 0 || right ? "" : ` Yours was ${age(ages[guess])} old.`}
                <span className="sr-only"> It is buoy {real + 1}.</span>
              </p>
            </>
          ) : <><b>One of these 16 is yours.</b><p>Your boat has a line to every buoy. The signature proves that one of them is spent, and not which. Tap the one that you think is real.</p></>}
          {still && past ? <p>The picture stands still and shows the first cast. The rings are the new one.</p> : null}
        </>
      }
      score={n ? <><b>{hit}</b> right of <b>{n}</b>{even ? "" : " · luck alone: 1 in 16"}</> : "No guess yet"}
      dock={
        <>
          <Btn pri onClick={() => again()}>Cast again</Btn>
          <Btn onClick={() => put((s) => ({ ...s, told: true, guess: -9 }))}>Show me</Btn>
          <Choice label="How the other 15 are picked" list={["Picked as wallets do", "Picked evenly from all years"]} at={+even} pick={(i) => again({ even: i === 1, n: 0, hit: 0 })} />
        </>
      }
    >
      <Part title={<>Why the choice <em>matters</em></>} text="A thousand payments each way. A grain lights up when the newest of the 16 was the real one, which is what a guesser would try first." side={<WorkedOut />}>
        <div className="two3">
          <Given seed={33}>of 1,000 given away when the others are picked the way people spend</Given>
          <Given seed={77} even>of 1,000 given away when they are picked evenly from all years</Given>
        </div>
      </Part>
      <Part
        title={<>The curve <em>in the wallet</em></>} side={<Source of={curve}>gamma, shape {curve.shape}, rate {curve.rate}</Source>}
        text={<>3,000 picks, one grain each. A pick is an age, and a coin that is about as old is then taken. The wallet expects most coins to be spent again within days, so most of the others come from there too. Whether people really spend like that is another question. <a href={simAddress("ospead")}>Open the OSPEAD simulator →</a></>}
      >
        <Curve />
      </Part>
    </Frame>
  );
}

function Given({ seed, even, children }: { seed: number; even?: boolean; children: React.ReactNode }) {
  const on = React.useMemo(() => newest(seed, even), [seed, even]), n = on.filter(Boolean).length;
  return (
    <div>
      <div className="big3"><b>{nf(n)}</b><span>{children}</span></div>
      <Thousand on={on} label={`1,000 grains, ${n} of them lit.`} />
    </div>
  );
}

function Curve() {
  const picks = React.useMemo(() => { const r = lcg(9); return Array.from({ length: 3000 }, () => pick(r)); }, []);
  const box = useDrawing(null, (c, W, H, css) => {
    const base = H - 40, r = rng(8), cols = Math.floor(W / 9.2), counts = new Array<number>(cols).fill(0), x = (L: number) => ((L - YOUNGEST) / (OLDEST - YOUNGEST)) * W;
    for (const L of picks) counts[Math.min(cols - 1, Math.floor(x(L) / 9.2))]++;
    const h = Math.min(9.2, (base - 24) / Math.max(...counts));
    counts.forEach((k, i) => { for (let j = 0; j < k; j++) dotg(c, (i + 0.5) * 9.2 + (r() - 0.5) * 1.2, base - 4 - (j + 0.5) * h, Math.min(3.3, h * 0.42), j === k - 1 ? "#EDE4FF" : "#A98CF5", 0.45 + 0.45 * r()); });
    lin(c, 0, base, W, base, inkOf(css, 0.18));
    const marks: [string, number][] = [["an hour", HOUR], ["a day", DAY], ["a week", WEEK], ["a month", MONTH], ["a year", YEAR], ["10 years", Math.log(315576000)]];
    for (const [, L] of marks) lin(c, x(L), base, x(L), base + 6, inkOf(css, 0.4));
    axis(c, base + 22, inkOf(css, 0.66), marks.map(([t, L], i) => (i === 5 ? [t, W, "right"] : [t, x(L)])));
  });
  return <div ref={box} className="cv" style={{ height: 310 }} role="img" aria-label="Histogram of 3,000 simulated ages between 20 minutes and 12 years. The top is near one day." />;
}
