/** Balance shows that a payment adds up without showing how much it is. Ported from #balance in docs/v7-mockups/pages/src/sims. */
import "./form.css";
import * as React from "react";
import { useStage } from "@/stage";
import { dotg, lin, txt, useDrawing } from "@/stage/draw";
import { Frame, Label, useStill } from "../frame";
import { Btn, Choice, Part, Source, inkOf, nf } from "../parts";
import { most, range } from "./facts";
import { HONEST, letters, weigh } from "./letters";

import.meta.glob("./stills/index.ts", { eager: true });

/** The payment of the still. */
const FIRST = 12;
const xmr = (hundredths: number) => (hundredths < 0 ? "−" : "") + (Math.abs(hundredths) / 100).toFixed(2);
const MILLIONS = (most.xmr / 1e6).toFixed(1);

export default function Balance() {
  const [{ n, sender, open }, put] = React.useState({ n: FIRST, sender: HONEST, open: false });
  const set = useStage(), still = useStill(), past = n !== FIRST || sender !== HONEST || open;
  const l = letters(n, sender), w = weigh(l), all = [...l.in, l.pay, l.change, l.fee].map(xmr);
  React.useEffect(() => set({ sender, open: +open, cast: n - FIRST }));

  return (
    <Frame
      id="balance" scene={() => import("./scene")} data={all.join("|")} title={<>It adds up, <em>unseen.</em></>} wide={9} card={348} past={past}
      over={<><Label at="in" x={-0.5}>what goes in</Label><Label at="out" x={-0.5}>what comes out, and the fee</Label></>}
      say={
        <>
          {/* with closed letters another payment looks like the one before */}
          <span className="sr-only">Payment {n - FIRST + 1}. </span>
          {!w.level ? <><b>Five coins too many.</b><p>The sender has put more in the right pan than lies in the left one. Nobody has to read the letters: everybody sees the scale tip. The payment is refused.</p></>
            : !w.proven ? <><b>The scale is fooled.</b><p>It balances, for one letter holds less than nothing. The range proof isn’t fooled: nobody can make one for minus three. The payment is refused.</p></>
            : <><b>It balances.</b><p>Everybody can see that as much goes in as comes out. How much that is stays in the letters. Only the fee is open to everybody.</p></>}
          {still && past ? <p>The picture stands still and shows an honest payment with its letters closed.</p> : null}
        </>
      }
      score={open ? <><b>{all[0]}</b> + <b>{all[1]}</b> in · <b>{all[2]}</b> + <b>{all[3]}</b> + {all[4]} out</> : <>in: <b>?</b> · out: <b>?</b> · fee: <b>{all[4]}</b></>}
      dock={
        <>
          <Choice label="What the sender tries" list={["An honest payment", "Make up some coins", "A box with less than nothing"]} at={sender} pick={(sender) => put((s) => ({ ...s, sender }))} />
          <Btn onClick={() => put((s) => ({ ...s, open: !s.open }))}>{open ? "Close the letters" : "Open the letters"}</Btn>
          <Btn onClick={() => put((s) => ({ ...s, n: s.n + 1 }))}>Another payment</Btn>
        </>
      }
    >
      <Part
        title={<>Weigh them <em>yourself</em></>}
        text="Each hidden amount is locked into a number that gives nothing away, because a random one goes in with it. Multiply the locks on both sides, and they agree exactly when the amounts do: the random ones are picked so that they cancel out. The numbers are small here, and the random ones never change. In Monero they are new for every payment, and the sums run on a curve, where points are added."
        side={<span className="chip model">Toy numbers, real sums</span>}
      >
        <div className="lck">
          <Pan name="In" open={open} list={[["Letter 1", l.in[0], w.in[0]], ["Letter 2", l.in[1], w.in[1]]]} says="Multiplied" product={w.left} />
          <Pan name="Out" open={open} list={[["Payment", l.pay, w.pay], ["Change", l.change, w.change], [FEE, l.fee, w.fee]]} says={w.level ? "Multiplied, and the same" : "Multiplied, and not the same"} product={w.right} color={w.level ? "#8CFFB8" : "#FF7A8E"} />
        </div>
      </Part>
      <Part
        title={<>Why a scale <em>isn’t enough</em></>}
        text="A box of minus three and one that is three too heavy weigh as much as they should. The scale is fooled, and somebody has three coins that never existed."
        side={<Source of={range}>Bulletproofs</Source>}
      >
        <div className="two3">
          <div className="card pad">
            <Fooled />
            <p className="mut" style={{ marginTop: 14 }}>The sum is right: 8 and −3 make 5. Only the box with 8 will ever be spent.</p>
          </div>
          <div className="card pad">
            <Line />
            <p className="mut" style={{ marginTop: 14 }}>So a payment carries a second proof, that each box that comes out holds between 0 and {MILLIONS} million XMR. Minus three has no place on that line.</p>
            <p style={{ marginTop: 10 }}><Source of={most}>the most that a box can hold</Source></p>
          </div>
        </div>
      </Part>
    </Frame>
  );
}

const FEE = "Fee";
/** One side of the scale: what is in it, the lock on each amount, and the locks multiplied. An amount stands on the page only when its letter is open. */
function Pan({ name, list, open, says, product, color }: { name: string; list: readonly (readonly [what: string, amount: number, lock: number])[]; open: boolean; says: string; product: number; color?: string }) {
  return (
    <ul>
      <li className="hd"><span>{name}</span><i>Amount</i><b>Its lock</b></li>
      {list.map(([what, amount, lock]) => (
        <li key={what}>
          <span>{what}</span>
          <i className="num">{open || what === FEE ? xmr(amount) : <><span aria-hidden="true">· · ·</span><span className="sr-only">sealed</span></>}</i>
          <b className="num">{nf(lock)}</b>
        </li>
      ))}
      <li className="sum"><span>{says}</span><i /><b className="num" style={{ color }}>{nf(product)}</b></li>
    </ul>
  );
}

const WORDS = '500 16px "Geist"';
/** A row of grains for each side. The sum is right, and one box holds less than nothing. */
function Fooled() {
  const box = useDrawing(null, (c, W, _H, css) => {
    // on a phone the words at the left need more room than the bars leave them
    const u = Math.min(W / 14.5, (W - 94) / 11), x0 = Math.max(u * 4.9, 64 + 3 * u), ink = inkOf(css, 1);
    const bar = (y: number, x: number, n: number, color: string, says: string, to: 1 | -1) => {
      for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) for (let j = 0; j < 4; j++) dotg(c, x + (i + (k + 0.5) / 5) * u * to, y + j * 9, 2.6, color, 0.9);
      txt(c, says, x + to * (n * u + 10), y + 18, ink, to > 0 ? "left" : "right", WORDS);
    };
    txt(c, "in", 0, 40, inkOf(css, 0.62));
    txt(c, "out", 0, 110, inkOf(css, 0.62));
    bar(24, x0, 5, "#C9B6FF", "5", 1);
    bar(94, x0, 8, "#FF9A4A", "8", 1);
    bar(94, x0 - 2, 3, "#FF5B72", "−3", -1);
    lin(c, x0, 8, x0, 142, inkOf(css, 0.4));
  });
  return <div ref={box} className="cv" style={{ height: 150 }} role="img" aria-label="Bars: in 5, out 8 and minus 3." />;
}

/** From nothing to the most that a box can hold. Minus three lies outside of it. */
function Line() {
  const box = useDrawing(null, (c, W, _H, css) => {
    const x0 = W * 0.26, ink = inkOf(css, 1), green = "#8CFFB8", red = "#FF5B72";
    for (let i = 0; i < 260; i++) dotg(c, x0 + ((W - x0 - 8) * i) / 259, 76, 2.1, green, 0.9);
    dotg(c, x0, 76, 6, green);
    dotg(c, W - 8, 76, 6, green);
    txt(c, "0", x0, 108, ink, "center", WORDS);
    txt(c, `${nf(most.xmr)} XMR`, W - 4, 108, ink, "right", WORDS);
    dotg(c, x0 * 0.36, 76, 8, red);
    txt(c, "−3", x0 * 0.36, 108, "#FF9AAA", "center", WORDS);
    for (let i = 0; i < 9; i++) dotg(c, x0 * 0.36 + 18 + (i * (x0 * 0.64 - 34)) / 9, 76, 1.3, red, 0.6);
  });
  return <div ref={box} className="cv" style={{ height: 150 }} role="img" aria-label={`A line from zero to ${MILLIONS} million, with minus three outside of it.`} />;
}
