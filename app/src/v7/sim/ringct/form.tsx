/** The Assembly line shows what each part of a payment hides. Ported from #ringct in docs/v7-mockups/pages/src/sims. */
import "./form.css";
import * as React from "react";
import { useStage } from "@/stage";
import { dmy, dotg, useDrawing } from "@/stage/draw";
import { ADDRESS } from "../../ids";
import { Frame, Label, useStill } from "../frame";
import { Choice, Part, Slider, Source, nf } from "../parts";
import { rng } from "../random";
import { most, range, rings } from "./facts";
import { PARTS, PAYMENT, RING } from "./payment";

import.meta.glob("./stills/index.ts", { eager: true });

/** The amount of the still, in tenths of an XMR. */
const FIRST = 125;
const xmr = (tenths: number) => (tenths / 10).toFixed(1);

const GATES = [
  { says: "The amount is hidden", more: "A number goes in, and a lock comes out that nobody but you and the receiver can read. It can still be added up with others, and that is what the last gate needs." },
  { says: `${RING - 1} others stand around`, more: `The wallet picks ${RING - 1} earlier coins of other people. From here on there are ${RING} that could have been spent, and yours is one.` },
  { says: "One box becomes two", more: "One goes to the receiver, one brings the change back to you. Each has a new address of its own that is used this one time." },
  { says: "Nothing below zero", more: `A proof shows that every amount lies between zero and 2 to the power of ${most.bits} of the smallest unit. It doesn’t say where.` },
  { says: `One signature for ${RING}`, more: `It proves that one of the ${RING} signed, that it wasn’t spent before, and that as much goes in as comes out, the fee included.` },
].map((g, i) => ({ ...g, ...PARTS[i] }));

/** For each of PARTS: its colour, and what its bytes are. */
const BYTES = [
  ["#FFC46B", "Two locks, and what the receiver needs to read them."],
  ["#B99BFF", `The way to ${RING} earlier coins, and the mark of the one that was spent.`],
  ["#6FE8C4", "Two one-time addresses, two bytes for the wallets, the key to them, and a number that only you and the receiver can read."],
  ["#8CFFB8", "The proof that nothing lies below zero. More boxes make it only a little longer."],
  ["#F5EFE6", `The signature of one in ${RING}, and the lock on what goes in.`],
  ["#8F86A8", "counters, types and the fee"],
] as const;

export default function Ringct() {
  const [{ at, amount }, put] = React.useState({ at: 0, amount: FIRST });
  const [built, build] = React.useState(xmr(FIRST));
  const set = useStage(), still = useStill(), past = at > 0 || amount !== FIRST;
  React.useEffect(() => set({ at }));
  // the digits in the boxes are points: they are built anew once the slider rests
  React.useEffect(() => {
    const t = window.setTimeout(() => build(xmr(amount)), 160);
    return () => window.clearTimeout(t);
  }, [amount]);

  return (
    <Frame
      id="ringct" scene={() => import("./scene")} data={built} title={<>In open, <em>out sealed.</em></>} wide={8} card={352} past={past}
      over={GATES.map((g, i) => (at === 0 || at === i + 1 ? <Label key={g.name} at={[-430 + i * 215, 196, 0]} x={-0.5} y={-1}>{i + 1} · {g.name}</Label> : null))}
      say={
        <>
          {/* the slider reads its value out itself */}
          {at ? <><b>{GATES[at - 1].says}.</b><p>{GATES[at - 1].more}</p></>
            : <><b><span aria-live="off">{xmr(amount)}</span> XMR goes in.</b><p>By the last gate nobody else can tell who paid, whom, or how much. What everybody can check is that nothing was made up.</p></>}
          {still && past ? <p>The picture stands still and shows the whole line, with {xmr(FIRST)} XMR.</p> : null}
        </>
      }
      score={at ? <>Gate <b>{at}</b> of {GATES.length}</> : "Five gates · one payment"}
      dock={
        <>
          <Choice label="Where to stand" list={["Whole line", ...GATES.map((g, i) => `${i + 1} ${g.name}`)]} at={at} pick={(at) => put((s) => ({ ...s, at }))} />
          <Slider label="Amount" min={1} max={999} at={amount} says={`${xmr(amount)} XMR`} move={(amount) => put((s) => ({ ...s, amount }))} />
        </>
      }
    >
      <Part
        title={<>{nf(PAYMENT.size)} bytes, <em>and who made them</em></>}
        text={<>A real payment of 26 December 2026, in block {nf(PAYMENT.block)}: one coin in, two boxes out, a grain for each byte. The colour says which gate it comes from. <a href={ADDRESS.tech}>The tools behind the gates, one by one →</a></>}
        side={<Source of={rings}>ring of {rings.ring} and {rings.proof}, since {dmy(Date.parse(rings.since), true)}</Source>}
      >
        <Bytes />
        <div className="three" style={{ marginTop: 34, gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))", gap: 24 }}>
          {GATES.map((g, i) => (
            <div key={g.name} style={{ borderColor: BYTES[i][0] }}>
              <b className="fig" style={{ color: BYTES[i][0] }}>{g.bytes}</b>
              <p><span style={{ color: "var(--tx)" }}>{g.name}.</span> {BYTES[i][1]}</p>
            </div>
          ))}
        </div>
        <p className="mut" style={{ marginTop: 24 }}>The last {PARTS[5].bytes} come from no gate. They stand in the open: {BYTES[5][1]}.</p>
        <p className="src" style={{ marginTop: 14, overflowWrap: "anywhere" }}>Look this payment up anywhere by its id: {PAYMENT.id}</p>
      </Part>
      <Part title={<>Take one <em>away</em></>} text="No gate is enough by itself. Each of them closes what the others leave open.">
        <div className="three">
          <div><b>Without the ring</b><p>Everybody sees which coin was spent, and with it the chain of payments behind it.</p></div>
          <div><b>Without the hidden amount</b><p>Two payments of the same odd sum can be told to belong together.</p></div>
          <div>
            <b>Without the range proof</b>
            <p>A box could hold less than nothing, and somebody could make coins that nobody notices.</p>
            <p><Source of={range}>how the proof keeps it above zero</Source><br /><Source of={most}>2 to the power of {most.bits}: {nf(most.xmr)} XMR at most</Source></p>
          </div>
        </div>
      </Part>
    </Frame>
  );
}

/** A grain for each byte, in the order of the gates. */
function Bytes() {
  const box = useDrawing(null, (c, W, H) => {
    // as few in a row as the height has room for
    let n = 1;
    while (Math.ceil(PAYMENT.size / n) * (W / n) > H) n++;
    const g = W / n, r = rng(4);
    let i = 0;
    PARTS.forEach(({ bytes }, k) => { for (let j = 0; j < bytes; j++, i++) dotg(c, ((i % n) + 0.5) * g, (Math.floor(i / n) + 0.5) * g, g * 0.32, BYTES[k][0], 0.38 + 0.62 * r()); });
  });
  return <div ref={box} className="cv" style={{ height: 168 }} role="img" aria-label={`${nf(PAYMENT.size)} dots in six colours: ${PARTS.map((p) => `${p.name}, ${p.bytes}`).join(". ")}.`} />;
}
