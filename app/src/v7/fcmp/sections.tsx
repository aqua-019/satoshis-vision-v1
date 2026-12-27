/** Below the picture: how a spend is proven, what it weighs, today against tomorrow, the state of things, and who has checked it. */
import * as React from "react";
import { changes } from "@/updates/snapshot/updates.json?changes";
import { Day, Head, Links, Others, Picture, Source, Swipe, Versus, useShown, type Cell } from "../protocols/below";
import { Checked, css, pageOf } from "../protocols/kit";
import { Pulse } from "../protocols/now";
import { Way, useStages } from "../protocols/way";
import { changeOf, useWhole } from "../protocols/lib/whole";
import { bytesIn, bytesOf, manyIn, numberIn } from "../protocols/lib/read";
import { capital, dayOf, figure, inWords, withCommas, type Figure, type Five } from "../protocols/lib/today";
import { FACTS } from "./facts";
import { ringOf } from "./words";
import type { Bytes } from "./weigh";
import fc1 from "./fc1.webp";
import fc2 from "./fc2.webp";
import fc3 from "./fc3.webp";
import fc4 from "./fc4.webp";

const audits = changeOf("audits");

const HOW = [
  [fc1, "Every output is a leaf", "All outputs lie in one set. New ones join it as blocks are added."],
  [fc2, "The leaves are folded up", "Groups of leaves become one point, groups of those the next, on two curves that take turns."],
  [fc3, "The proof points at the root", "The wallet proves that its output is under the root and that it may spend it. Not which leaf it is."],
  [fc4, "The ring goes away", "There are no decoys left to tell apart. A key image still stops an output from being spent twice."],
] as const;

function How() {
  return (
    <section className="b">
      <Head title="How one spend" em="is proven" side={<span className="src" data-fact="proof">Background: the <Source of={FACTS.proof} />, <Day of={FACTS.proof} /></span>} />
      <ol className="how">{HOW.map(([src, what, text], i) => <li key={what}><img src={src} alt="" width={640} height={400} loading="lazy" decoding="async" /><b><i>{i + 1}</i>{what}</b><p>{text}</p></li>)}</ol>
    </section>
  );
}

/** The balls hold a grain for each byte. More than this does not fit into the picture, and less is no ball. */
const fits = (n: number | null): n is number => n !== null && n >= 300 && n <= 24000;

function Weigh({ five }: { five: Five }) {
  const p = five.of.fcmp, size = figure(p, "size"), next = figure(p, "size-next"), proof = figure(p, "proof"), verify = figure(p, "verify");
  const { payment } = FACTS, a = bytesIn(size?.value), b = bytesIn(proof?.value), c = bytesIn(next?.value);
  const bytes = React.useMemo<Bytes | null>(() => (fits(a) && fits(c) && b !== null && b < a ? { today: payment.bytes, test: a, proof: b, next: c } : null), [a, b, c]);
  const others = [size, next].filter((f): f is Figure => !!f), shape = size?.name.split(", ")[1] ?? "", shown = useShown("fweigh", bytes);
  const alike = shape === payment.shape ? `${others.length > 1 ? "All three" : "Both"} are the same kind of payment: ${shape}.` : `Today’s has ${payment.shape}${shape ? `, ${others.length > 1 ? "the others have" : "the other has"} ${shape}` : ""}.`;
  return (
    <section className="b">
      <Head title="What a spend" em="weighs" text={`${shown ? "One grain is one byte. " : ""}${others.length ? alike : ""}` || null} side={
        <span className="src" data-fact="payment">Today: <Source of={payment} /> of <Day of={payment} />{others.length ? <>. The others: <Links of={[...new Set(others.flatMap((f) => f.links))]} /></> : null}</span>} />
      <Swipe label="What a spend weighs" className="card weigh">
        <Picture id="fweigh" scene={() => import("./weigh")} data={bytes} alt={bytes ? `Three balls of grains, one grain for each byte. The first holds ${withCommas(bytes.today)}, the second ${withCommas(bytes.test)}, of which ${withCommas(bytes.proof)} are violet, the third ${withCommas(bytes.next)}.` : ""} />
        <div className="wrow" style={css({ "--n": others.length + 1 })}>
          <div style={css({ "--c": "#FFB066" })}><span className="m">Today</span><b>{bytesOf(payment.bytes)}</b><p>As it stands in block {withCommas(payment.block)}.</p></div>
          {size ? <div><span className="m">{size.note || size.name}</span><b>{size.value}</b><p>{proof ? `${shown ? `The violet part, ${proof.value},` : `${proof.value} of it`} is the membership proof. ` : ""}{verify ? `Checking it takes ${verify.value}${verify.note ? `, ${verify.note}` : ""}.` : ""}</p></div> : null}
          {next ? <div><span className="m">{next.name}</span><b>{next.value}</b>{next.note ? <p>{next.note}.</p> : null}</div> : null}
        </div>
      </Swipe>
    </section>
  );
}

function BeforeAfter({ five }: { five: Five }) {
  const p = five.of.fcmp, ring = figure(p, "ring"), set = figure(p, "set"), n = ringOf(five), old = figure(p, "old-coins"), length = figure(five.of.jamtis, "length");
  // "more than 150 million", without the words before the number
  const all = manyIn(set?.note) && /\d.*/.exec(set!.note)![0], before = numberIn(length?.note), moves = /\bmove\b/.test(old?.value ?? "");
  const rows: [string, Cell, Cell][] = [["Hides among", { b: ring?.value ?? "a few outputs", small: ring?.note }, { b: set?.value ?? "every output on the chain", small: set?.note }]];
  if (n && all) rows.push(["A blind guess is right", { b: `1 time in ${n}`, small: "with nothing else to go on" }, { b: `1 time in ${all}`, small: moves ? "in a set as large as today’s. The new one starts empty" : "among as many outputs as today" }]);
  rows.push(["Decoys to pick", { b: n ? n - 1 : "some", small: <span data-fact="decoys">a choice that has leaked patterns before: <Source of={FACTS.decoys} />, <Day of={FACTS.decoys} /></span> }, { b: "none", small: "there is no ring" }]);
  for (const f of [figure(p, "fee"), figure(p, "scan")]) {
    // "Wallet scanning on the new curve": what stands after the "on" is only true of the right side
    const [what, on] = f?.name.split(/ (?=on )/) ?? [];
    if (f && what) rows.push([what, { b: /\btimes\b|×/.test(f.value) ? "1×" : "as it is" }, { b: f.value, small: [on, f.note].filter(Boolean).join(", ") }]);
  }
  if (old) rows.push([old.name, { b: "stay as they are" }, { b: old.value, small: old.note }]);
  if (length) rows.push(["Addresses", { b: before ? `${before} characters` : "as they are" }, { b: length.value, small: <>new ones, with <a href={pageOf("jamtis")}>Jamtis</a>: {five.of.jamtis!.state}</> }]);
  return <section className="b"><Head title="Before" em="and after" /><Versus label="A spend today and with FCMP++" left={n ? `Ring of ${n}, today` : "Today"} right="With FCMP++" rows={rows} /></section>;
}

function Stands({ five }: { five: Five }) {
  const [ref, stages] = useStages(), p = five.of.fcmp;
  // one day for both: the paragraph and the steps may have come in two answers
  const at = Date.parse(stages.checkedAt) < Date.parse(five.checkedAt) ? stages.checkedAt : five.checkedAt;
  return (
    <section className="b" ref={ref}>
      <Head title="Where it" em="stands" side={<Checked at={at} />}
        text={<>{p?.now || "The daily facts have nothing on it today."}{p?.links.length ? <span className="src">From <Links of={p.links} /></span> : null}</>} />
      <Way of={stages.value} at={stages.checkedAt} />
      <Pulse id="fcmp"><span data-fact="moved"> · <Source of={FACTS.moved} />, <Day of={FACTS.moved} /></span></Pulse>
    </section>
  );
}

function CheckedBy({ five }: { five: Five }) {
  const [ref, { value: a }] = useWhole("changes", changes, audits), { review } = FACTS, p = five.of.fcmp;
  return (
    <section className="b two" ref={ref}>
      <div>
        <h2 className="t">Who has <em>checked it</em></h2>
        <p className="mut each">Each review covers one part, at one moment. None of them is a review of a running network{p && p.tone !== "done" ? ": FCMP++ is not on mainnet" : ""}.</p>
        <div className="card pad review" data-fact="review">
          <span className="m hue">Trail of Bits, <Day of={review} /></span>
          <p>{capital(inWords(review.findings))} findings, all of them informational. {capital(inWords(review.resolved))} were resolved, the last one in part.</p>
          <p className="mut">The review ran from {+review.from.slice(8)} to {dayOf(review.to)} and covered the cryptography code, the first phase of the integration.</p>
          <p className="src"><Source of={review} /></p>
        </div>
      </div>
      {a ? (
        <div>
          <p className={`m ${a.tone}`}>{a.name}: {a.state}</p>
          <ul className="aud">{a.points.map((q) => <li key={q.text}><i /><p>{q.text}</p><span className="src"><Links of={q.links} /></span></li>)}</ul>
        </div>
      ) : null}
    </section>
  );
}

/** `alone`: without the way to the others. */
export default function Sections({ five, alone }: { five: Five; alone?: boolean }) {
  return <><How /><Weigh five={five} /><BeforeAfter five={five} /><Stands five={five} /><CheckedBy five={five} />{alone ? null : <Others five={five} but="fcmp" />}</>;
}
