/** The new engine shows why Seraphis took the signature apart. Ported from docs/v7-mockups/pages/src/sims/45-seraphis.js. */
import * as React from "react";
import { useStage } from "@/stage";
import { Frame, Label, useStill } from "../frame";
import { Btn, Choice, Part, Source } from "../parts";
import { FIRST, QUESTIONS, RING, STILL_S, card, change, choose, picture } from "./engine";
import { clsag } from "./facts";
import { Figures, State, now, useProtocol } from "./now";

import.meta.glob("./stills/index.ts", { eager: true });

export default function Seraphis() {
  const [e, put] = React.useState(FIRST), words = React.useRef<HTMLDivElement>(null);
  const set = useStage(), still = useStill(), facts = useProtocol("seraphis");
  const { head, text, score } = card(e, facts?.state), past = e.kind === "one" || e.changed;
  React.useEffect(() => set(picture(e)));
  React.useEffect(() => {
    if (!e.tries) return;
    const t = window.setTimeout(() => put((was) => choose(was, "one")), STILL_S * 1000);
    return () => window.clearTimeout(t);
  }, [e.tries]);

  return (
    <Frame
      id="seraphis" scene={() => import("./scene")} title={<>One engine, <em>three parts.</em></>} wide={9} card={352} past={past}
      // that it runs again after a while is not read out, only what follows a control is
      aloud={false}
      onFrame={(_, place) => { if (words.current) words.current.style.opacity = String(place("words")?.[0] ?? 1); }}
      over={
        <div ref={words}>
          <Over at="chain" asks={QUESTIONS[0]}>{e.changed && !still ? "every one of them" : `one of ${RING}`}</Over>
          <Over at="yours" asks={QUESTIONS[1]}>the key image</Over>
          <Over at="sum" asks={QUESTIONS[2]}>the amounts</Over>
        </div>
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
          <Choice label="Which engine" list={["Today: one piece", "Seraphis: three parts"]} at={+(e.kind === "three")} pick={(i) => put((was) => choose(was, i ? "three" : "one"))} />
          <Btn pri onClick={() => put(change)}>Change the first part</Btn>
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
            `Today the ring says it: one of these ${RING}. A full-chain proof says it for every coin there is.`,
            "Each coin leaves a mark when it is spent, the same one every time. A second mark is refused.",
            "As much goes in as comes out, and nothing lies below zero. No amount is shown.",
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
