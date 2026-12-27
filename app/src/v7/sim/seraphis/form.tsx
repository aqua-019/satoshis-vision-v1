/** The new engine shows why Seraphis took the signature apart. Ported from docs/v7-mockups/pages/src/sims/45-seraphis.js. */
import * as React from "react";
import { useStage } from "@/stage";
import { Frame, Label, useStill } from "../frame";
import { Btn, Choice, Part, Source } from "../parts";
import { FIRST, QUESTIONS, STILL_S, card, change, choose, picture, type Engine } from "./engine";
import { clsag, ring } from "./facts";
import { Figures } from "./figures";
import { State, now, useProtocol } from "./now";

import.meta.glob("./stills/index.ts", { eager: true });

export default function Seraphis() {
  // `clock`: it is as it is because time went by, and not because of a control
  const [{ e, clock }, put] = React.useState({ e: FIRST, clock: false }), press = (to: (was: Engine) => Engine) => put((was) => ({ e: to(was.e), clock: false }));
  const set = useStage(), still = useStill(), facts = useProtocol("seraphis");
  const { head, text, score } = card(e, facts?.state), past = e.kind === "one" || e.changed;
  React.useEffect(() => set(picture(e)));
  React.useEffect(() => {
    if (!e.tries) return;
    const t = window.setTimeout(() => put((was) => ({ e: choose(was.e, "one"), clock: true })), STILL_S * 1000);
    return () => window.clearTimeout(t);
  }, [e.tries]);

  return (
    <Frame
      id="seraphis" scene={() => import("./scene")} title={<>One engine, <em>three parts.</em></>} wide={9} card={352} past={past}
      // what follows a control is read out, and that it runs again after a while is not
      aloud={!clock}
      over={
        <>
          <Over at="chain" asks={QUESTIONS[0]}>{e.changed && !still ? "every one of them" : `one of ${ring.size}`}</Over>
          <Over at="yours" asks={QUESTIONS[1]}>the key image</Over>
          <Over at="sum" asks={QUESTIONS[2]}>the amounts</Over>
        </>
      }
      say={
        <>
          <b>{head}</b>
          <p>{text}{e.tries > 1 ? <span className="sr-only"> That was try number {e.tries}.</span> : null}</p>
          {still && past ? <p>The picture stands still and shows the three parts as they were at first.</p> : null}
        </>
      }
      score={score}
      dock={
        <>
          <Choice label="Which engine" list={["Today: one piece", "Seraphis: three parts"]} at={+(e.kind === "three")} pick={(i) => press((was) => choose(was, i ? "three" : "one"))} />
          <Btn pri onClick={() => press(change)}>Change the first part</Btn>
        </>
      }
    >
      <Part title={<>What has become <em>of it</em></>} text={now(facts)} side={<State of={facts} />}>
        <Figures of={facts} ids={["split", "lives-on", "repositories"]} />
      </Part>
      <Part
        title={<>Three questions, <em>one or three answers</em></>} side={<Source of={clsag}>{clsag.name}, in use since {clsag.day.slice(0, 4)}</Source>}
        text="Every payment has to answer all three. It makes a difference whether one proof does it or three."
      >
        <div className="three">
          {[
            `Today the ring says it: one of these ${ring.size}. A full-chain proof says it for every coin there is.`,
            "Each coin leaves a mark when it is spent, the same one every time. A second mark is refused.",
            "As much goes in as comes out, and no amount is shown. That none lies below zero has a proof of its own, today as well.",
          ].map((says, i) => <div key={says}><b>{QUESTIONS[i]}</b><p>{says}</p></div>)}
        </div>
      </Part>
    </Frame>
  );
}

/** A question in the middle over its wheel, and what answers it. */
const Over = ({ at, asks, children }: { at: string; asks: string; children: React.ReactNode }) => (
  <Label at={at} x={-0.5} y={-1}><b style={{ display: "block", font: "inherit", textAlign: "center" }}>{asks}<span>{children}</span></b></Label>
);
