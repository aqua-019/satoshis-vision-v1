/** Botanical bloom shows how Dandelion++ hides where a payment began. Ported from docs/v7-mockups/pages/src/sims/10-dandelion.js. */
import * as React from "react";
import { useStage, type View } from "@/stage";
import { Frame, Label, useStill } from "../frame";
import { Btn, Choice, Grains, Part, Source, Thousand, WorkedOut, nf } from "../parts";
import { own, rule } from "./facts";
import { COMPUTERS, FIRST, LISTEN, LONGEST, PAYMENTS, STEMS, guesses, stem, type Guesses } from "./stem";

import.meta.glob("./stills/index.ts", { eager: true });

/** After so many seconds the next payment comes by itself. */
const NEXT = 19;

export default function Dandelion() {
  const [{ seed, sum, lis }, put] = React.useState({ seed: FIRST, sum: stem(FIRST).hops, lis: 0 });
  const set = useStage(), still = useStill(), t = React.useRef({ now: 0, from: 0 });
  const { hops } = stem(seed), n = seed - FIRST + 1;
  React.useEffect(() => set({ seed, lis }));

  const send = () => {
    t.current.from = t.current.now;
    put((s) => ({ ...s, seed: s.seed + 1, sum: s.sum + stem(s.seed + 1).hops }));
  };
  const onFrame = (v: View) => {
    t.current.now = v.t;
    if (v.moving && v.t - t.current.from > NEXT) send();
  };

  return (
    <Frame
      id="dandelion" scene={() => import("./scene")} onFrame={onFrame} title={<>Where did it <em>begin?</em></>} wide={9} past={n > 1 || lis > 0} aloud={false}
      over={
        <>
          {still && lis ? null : <Label at="sender" dx={16} dy={10}>the sender</Label>}
          <Label at="heard" dx={96} dy={-104}>heard here first</Label>
        </>
      }
      say={
        <>
          <span className="sr-only">Payment {n}. </span>
          <b>{hops === 1 ? "One hop" : `${hops} hops`} in the dark.</b>
          <p>Each computer hands it to one other, until one of them tells everybody. {lis ? "A listener hears the bloom. What came before it, he doesn’t, unless he stands on the stem." : "From outside, only the bloom can be seen."}</p>
          {still && (n > 1 || lis) ? <p>The picture stands still and shows the first payment, with its stem.</p> : null}
        </>
      }
      score={n > 1 ? <>{nf(n)} payments · on average <b>{(sum / n).toFixed(1)}</b> hops</> : <>On average <b>{100 / rule.tells}</b> hops</>}
      dock={
        <>
          <Btn pri onClick={send}>Send another</Btn>
          <Choice label="Who is looking" list={["All of it", "What a listener sees"]} at={lis} pick={(i) => put((s) => ({ ...s, lis: i }))} />
        </>
      }
    >
      <Below />
    </Frame>
  );
}

/** Kept while the site is open: it is the same network each time. */
let known: Guesses | null = null;

/** Worked out a few milliseconds at a time, and the page answers in between. */
function useGuesses(): Guesses | null {
  const [all, put] = React.useState(known);
  React.useEffect(() => {
    if (known) return;
    const work = guesses();
    let next = window.setTimeout(function go() {
      const end = performance.now() + 8;
      do {
        const { done, value } = work.next();
        if (done) return put((known = value));
      } while (performance.now() < end);
      next = window.setTimeout(go);
    });
    return () => window.clearTimeout(next);
  }, []);
  return all;
}

const NONE = new Array<boolean>(PAYMENTS).fill(false);
/** Every fifth column has its number, and the last one holds all that are longer still. The one beside it has a number only where there is room for both. */
const names = (wide: boolean) => Array.from({ length: LONGEST }, (_, i) => (i === 0 ? "1 hop" : i === LONGEST - 1 ? `${LONGEST}+` : (i + 1) % 5 === 0 && (wide || i < LONGEST - 2) ? String(i + 1) : ""));
const WIDE = "(min-width: 1100px)";
const onWide = (tell: () => void) => {
  const m = matchMedia(WIDE);
  m.addEventListener("change", tell);
  return () => m.removeEventListener("change", tell);
};

function Below() {
  const all = useGuesses(), mean = 100 / rule.tells, wide = React.useSyncExternalStore(onWide, () => matchMedia(WIDE).matches, () => true);
  return (
    <>
      <Part
        title={<>Does the listener <em>guess right?</em></>} side={<WorkedOut />}
        text={`A made-up network of ${COMPUTERS} computers, and ${LISTEN} of them listen. A thousand payments each way. A grain lights up when their first guess is the sender. With a stem, that happens almost only when the sender hands it straight to one of them.`}
      >
        <div className="two3">
          <Given on={all?.flood}>of {nf(PAYMENTS)} given away when the sender tells everybody at once</Given>
          <Given on={all?.stem}>of {nf(PAYMENTS)} given away with a stem before the bloom</Given>
        </div>
      </Part>
      <Part
        title={<>How long is <em>a stem?</em></>} side={<Source of={rule}>{rule.tells} in 100, {rule.alarm} seconds</Source>}
        text={<>{nf(STEMS)} stems, a grain each. The first hop is certain, because <a href={own.href}>a sender always passes it on</a>. One in five blooms right after it, and one in ten goes on past the tenth. Should one get stuck, an alarm goes off after {rule.alarm} seconds on average, and the payment is told to everybody.</>}
      >
        {all ? (
          <Grains counts={all.long} names={names(wide)} color="#A98CF5" top="#EDE4FF" mark={[mean - 1, `average ${mean}`]} label={`Histogram of ${nf(STEMS)} simulated stem lengths, from one hop to ${LONGEST} and more. One hop is the most common, ${mean} the average.`} />
        ) : <div className="cv" style={{ height: 300 }} role="img" aria-label={`A histogram of ${nf(STEMS)} stem lengths. It is being worked out.`} />}
      </Part>
    </>
  );
}

function Given({ on, children }: { on?: boolean[]; children: React.ReactNode }) {
  const n = on ? nf(on.filter(Boolean).length) : null;
  return (
    <div>
      <div className="big3"><b>{n ?? "—"}</b><span>{children}</span></div>
      <Thousand on={on ?? NONE} label={n ? `${nf(PAYMENTS)} grains, ${n} of them lit.` : `${nf(PAYMENTS)} grains. They are being worked out.`} />
    </div>
  );
}
