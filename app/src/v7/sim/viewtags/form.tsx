/** Lighthouse in fog shows what one byte saves a wallet. Ported from docs/v7-mockups/pages/src/sims/15-viewtags.js. */
import * as React from "react";
import { useStage } from "@/stage";
import { dotg, txt, useDrawing } from "@/stage/draw";
import { Frame, Label, useStill } from "../frame";
import { Btn, Choice, Part, Source, Thousand, WorkedOut, inkOf, nf } from "../parts";
import { saves } from "./facts";
import { BOATS, BYTE, FIRST, MANY, chance, night, payments, word } from "./night";

import.meta.glob("./stills/index.ts", { eager: true });

export default function ViewTags() {
  const [seed, cast] = React.useState(FIRST), [no, see] = React.useState(0);
  const set = useStage(), still = useStill(), data = React.useMemo(() => ({ seed }), [seed]), { open } = React.useMemo(() => night(seed), [seed]);
  React.useEffect(() => set({ no }));

  return (
    <Frame
      id="viewtags" scene={() => import("./scene")} data={data} title={<>Let {BYTE - 1} <em>go by.</em></>} wide={8} past={seed !== FIRST || no > 0}
      over={still && no ? null : <Label at="mine" dx={-15} dy={-22}>yours</Label>}
      say={
        <>
          <span className="sr-only">Night {seed - FIRST + 1}. </span>
          <b>{no ? `All ${nf(BOATS)} of them.` : `${word(open)} to open.`}</b>
          <p>
            {no
              ? "Without the byte the wallet works out the whole address of every single payment, to find the one that is yours."
              : `Every payment carries one byte. Your wallet knows which byte yours would have, and lets ${nf(BOATS - open)} go by. ${chance(open)}`}
          </p>
          {still && (seed !== FIRST || no) ? <p>The picture stands still and shows the first night, with the byte.</p> : null}
        </>
      }
      score={<>{nf(BOATS)} seen · <b>{nf(no ? BOATS : open)}</b> opened</>}
      dock={
        <>
          <Choice label="What the wallet can see" list={["With the byte", "Without it"]} at={no} pick={see} />
          <Btn onClick={() => cast(seed + 1)}>Another night</Btn>
        </>
      }
    >
      <Below />
    </Frame>
  );
}

const ON = payments(), ALL = ON.map(() => true), OPENED = ON.filter(Boolean).length;

function Below() {
  return (
    <>
      <Part title={<>What has to <em>be opened</em></>} text={`${nf(MANY)} payments, a grain each. A grain lights up when the wallet has to work out the whole address to see whether it is yours.`} side={<WorkedOut />}>
        <div className="two3">
          <div>
            <div className="big3"><b>{nf(MANY)}</b><span>of {nf(MANY)} without the byte</span></div>
            <Thousand on={ALL} row={64} label={`${nf(MANY)} grains, all of them lit.`} />
          </div>
          <div>
            <div className="big3"><b>{OPENED}</b><span>of {nf(MANY)} with it. One in {BYTE} has the right byte by chance</span></div>
            <Thousand on={ON} row={64} label={`${nf(MANY)} grains, ${OPENED} of them lit.`} />
          </div>
        </div>
      </Part>
      <Part
        title={<>Where the <em>time goes</em></>} side={<Source of={saves}>{saves.from} to {saves.to}%</Source>}
        text={`For each payment the wallet first finds a secret that only you and the sender can know. That step stays. The byte saves the second one, ${BYTE - 1} times out of ${BYTE}. All in all a wallet needs ${saves.from} to ${saves.to}% less time, and ${saves.drawn} is drawn here.`}
      >
        <Time />
      </Part>
    </>
  );
}

/** A hundred columns of grains are the time without the byte: violet for the first step, orange for the second. */
function Time() {
  const first = 100 - saves.drawn, box = useDrawing(saves.drawn, (c, W, _h, css) => {
    const wide = W >= 640, x0 = wide ? 170 : 0, g = (W - x0) / 100, second = x0 + g * (first + 0.2);
    const row = (y: number, b: number, says: string) => {
      txt(c, says, 0, wide ? y + 22 : y - 12, inkOf(css, 0.8), "left", "500 15px Geist");
      for (let i = 0; i < 100; i++) for (let j = 0; j < 4; j++) {
        const s = i < first ? 1 : i < first + b && (b >= 1 || j === 1) ? 2 : 0;
        dotg(c, x0 + (i + 0.5) * g, y + j * g, g * (s ? 0.34 : 0.14), s === 1 ? "#A98CF5" : s === 2 ? "#FF9A4A" : "#8F86A8", s ? 0.9 : 0.5);
      }
    };
    // beside the second step there is no room on a phone, so its words end where the drawing ends
    const beside = (says: string, y: number, color: string) => txt(c, says, wide ? second : W, y, color, wide ? "left" : "right");
    row(34, saves.drawn, "Without the byte");
    row(138, saves.drawn / BYTE, "With it");
    txt(c, "find the secret", x0 + g * 0.2, 34 + g * 4 + 16, "#C9B6FF");
    beside("work out the address", 34 + g * 4 + 16, "#FFB27A");
    beside("time saved", 138 + g * 4 + 16, inkOf(css, 0.62));
  });
  return <div ref={box} className="cv" style={{ height: 230 }} role="img" aria-label={`Two rows of grains. Without the byte: ${first} for the first step and ${saves.drawn} for the second. With it: only the ${first}.`} />;
}
