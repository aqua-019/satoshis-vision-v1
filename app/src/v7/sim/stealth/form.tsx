/** The Two-key chamber shows how each payment gets an address of its own. Ported from #stealth in docs/v7-mockups/pages/src/sims. */
import "./form.css";
import * as React from "react";
import { useStage } from "@/stage";
import { Frame, Label, useStill } from "../frame";
import { Btn, Choice, Part, Source, Thousand, nf } from "../parts";
import { address, digits } from "./facts";
import { BOXES, FIRST, PAID, PUBLIC, REST, YOURS, next, roll } from "./secret";

import.meta.glob("./stills/index.ts", { eager: true });

const COUNT = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
/** So many payments has the still. */
const SHOWN = 4;
const DARK = Array.from({ length: BOXES }, () => false), LIT = DARK.map((_, i) => PAID.has(i));

export default function Stealth() {
  const [{ n, wal }, put] = React.useState({ n: SHOWN, wal: 0 });
  const set = useStage(), still = useStill(), past = n !== SHOWN || wal > 0, word = COUNT[n - 1];
  React.useEffect(() => set({ n, wal }));

  return (
    <Frame
      id="stealth" scene={() => import("./scene")} title={<>Two keys make <em>a third.</em></>} wide={9} past={past}
      over={
        <>
          <Label at={[-268, -26, 40]} x={-0.5} className="lab mid">the sender’s dice<span>new for each payment</span></Label>
          <Label at={[268, -26, 40]} x={-0.5} className="lab mid">your address<span>always the same</span></Label>
        </>
      }
      say={
        <>
          {wal ? <><b>{word} of them {n === 1 ? "is" : "are"} yours.</b><p>Your wallet tries its private view key on every new address on the chain. Where it fits, the coins are yours. Spending them takes a second key.</p></>
            : <><b>{word} payment{n === 1 ? "" : "s"} to you.</b><p>From outside {n === 1 ? "it is a new address that has nothing in common with" : `they are ${word.toLowerCase()} new addresses that have nothing in common with each other, or with`} the one you gave out.</p></>}
          {still && past ? <p>The picture stands still and shows {COUNT[SHOWN - 1].toLowerCase()} payments, as the world sees them.</p> : null}
        </>
      }
      score={wal ? <><b>{n}</b> found · one key</> : <><b>{n}</b> paid · <b>0</b> can be tied to you</>}
      dock={
        <>
          <Btn pri onClick={() => put((s) => ({ ...s, n: (s.n % COUNT.length) + 1 }))}>Pay again</Btn>
          <Choice label="Who is looking" list={["What the world sees", "What your wallet sees"]} at={wal} pick={(wal) => put((s) => ({ ...s, wal }))} />
        </>
      }
    >
      <Part title={<>Ten payments, <em>ten addresses</em></>} text="A thousand boxes on the chain, a grain each. Ten of them were paid to the same person." side={<span className="chip model">Model</span>}>
        <div className="two3">
          <div>
            <div className="big3"><b>0</b><span>of the ten can be picked out from the chain alone</span></div>
            <Thousand on={DARK} label="1,000 dots, all alike." />
          </div>
          <div>
            <div className="big3"><b>{PAID.size}</b><span>are found by the wallet that has the private view key</span></div>
            <Thousand on={LIT} label="1,000 dots, ten of them lit." />
          </div>
        </div>
        <p style={{ marginTop: 24 }}><Source of={address}>one address for each payment</Source></p>
      </Part>
      <Part
        title={<>The same number <em>from both ends</em></>}
        text={`Two people work out one secret, and send each other nothing that would give it away. The new address is made from it. Each sum keeps only the rest after dividing by ${nf(REST)}. The real numbers have some ${digits.digits} digits, and the sums run on a curve.`}
        side={<span className="chip model">Toy numbers, real sums</span>}
      >
        <Secret />
        <p style={{ marginTop: 24 }}><Source of={digits}>the curve, and how long its numbers are</Source></p>
      </Part>
    </Frame>
  );
}

/** One throw of the dice, step by step on both sides. */
function Secret() {
  const [q, put] = React.useState(FIRST), { dice, sent, sender, wallet } = roll(q);
  return (
    <>
      <div className="two3">
        <Side name="The sender" color="#FFB27A" steps={[
          ["Rolls the dice", dice, "only the sender knows it"],
          ["Sends along", sent, "2 to the power of the dice"],
          ["Takes your public number", PUBLIC, "to the power of the dice"],
          ["Gets", sender],
        ]} />
        <Side name="Your wallet" color="#C9B6FF" steps={[
          ["Has a private number", YOURS, "only you know it"],
          ["Reads on the chain", sent, "what the sender sent along"],
          ["Takes it", sent, "to the power of the private number"],
          ["Gets", wallet],
        ]} />
      </div>
      <div className="dhs">
        <span>The secret, on both sides</span>
        <b className="num" aria-hidden="true">{nf(sender)} {sender === wallet ? "=" : "≠"} {nf(wallet)}</b>
        <span className="sr-only" role="status">The dice show {nf(dice)}. The sender gets {nf(sender)}, and your wallet gets {nf(wallet)}.</span>
        <Btn onClick={() => put(next)}>Roll the dice again</Btn>
      </div>
    </>
  );
}

function Side({ name, color, steps }: { name: string; color: string; steps: readonly (readonly [what: string, value: number, how?: string])[] }) {
  return (
    <div className="card pad">
      <span className="m" style={{ color }}>{name}</span>
      <dl className="dh">
        {steps.map(([what, value, how]) => <React.Fragment key={what}><dt>{what}{how ? <small>{how}</small> : null}</dt><dd className="num">{nf(value)}</dd></React.Fragment>)}
      </dl>
    </div>
  );
}
