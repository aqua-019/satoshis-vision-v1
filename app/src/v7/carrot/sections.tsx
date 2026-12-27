/** Below the picture: a wallet opened with each level, the lines of its code, Carrot beside Jamtis, and where it stands. */
import * as React from "react";
import { decisions } from "@/updates/snapshot/updates.json?decisions";
import { Day, Figures, Head, Links, Others, Picture, Source, Versus, type Cell } from "../protocols/below";
import { Now } from "../protocols/now";
import { Levels } from "../protocols/panes";
import { decisionsOf, useWhole } from "../protocols/lib/whole";
import { figure, withCommas, type Five } from "../protocols/lib/today";
import { FACTS } from "./facts";

const WHICH = decisionsOf(["jamtis-instead-of-carrot"]);
const LINES = { core: FACTS.code.core, tests: FACTS.code.tests };

function Code({ five }: { five: Five }) {
  const { code } = FACTS, core = withCommas(code.core), tests = withCommas(code.tests), sum = withCommas(code.core + code.tests), review = figure(five.of.carrot, "review");
  // what became of the pull request whose lines were counted, and of no other
  const [, pull, state] = /#(\d+), (.+)/.exec(figure(five.of.carrot, "pull-request")?.value ?? "") ?? [], known = pull === code.pull;
  return (
    <section className="b">
      <div className="card tagc code">
        <Picture id="ccode" scene={() => import("./code")} data={LINES} alt={`A carrot made of ${sum} grains. The orange root has ${core} of them, the green leaves ${tests}.`} />
        <div>
          <h2 className="t">{sum} lines{known ? "," : ""} <em>{known ? state : "of code"}</em></h2>
          <p>One grain is one line. The root is Carrot’s core with <b>{core}</b> lines, the leaves are its tests with <b>{tests}</b>.</p>
          {review ? <p>{review.name}: {review.value}{review.note ? `, ${review.note}` : ""}.</p> : null}
          <p className="src" data-fact="code">Counted in <Source of={code} /> as of <Day of={code} /></p>
        </div>
      </div>
    </section>
  );
}

function OrJamtis({ five }: { five: Five }) {
  const [ref, { value }] = useWhole("decisions", decisions, WHICH), { carrot: c, jamtis: j } = five.of, lean = value?.[0];
  if (!c || !j) return null;
  const levels = figure(c, "tiers"), more = figure(j, "tiers"), old = figure(c, "addresses"), length = figure(j, "length"), review = figure(c, "review");
  const rows: [string, Cell, Cell][] = [];
  if (levels && more) rows.push([levels.name, { b: levels.value, small: levels.note }, { b: more.value, small: more.note }]);
  if (old) rows.push([old.name, { b: old.value, small: old.note }, { b: `new ones${length ? `, ${length.value}` : ""}`, small: length?.note }]);
  // no figure has these two: they stand for as long as the sentences of the day say just that
  if (/\bsubaddresses (?:do not|don.t|will not|won.t|cannot|can.t) work on the new curves\b/i.test(c.now)) rows.push(["On the new curves", { b: "its subaddresses don’t work" }, { b: "made for them" }]);
  if (review && /\bno audit (?:of it )?(?:is|has been) booked\b/i.test(j.now)) rows.push([review.name, { b: review.value, small: review.note }, { b: "not yet", small: "no audit is booked" }]);
  rows.push(["Where it stands", { b: c.state }, { b: j.state }]);
  return (
    <section className="b" ref={ref}>
      <Head title="Carrot" em="or Jamtis" text={lean ? <><b>{lean.title}.</b> {lean.text}</> : null} side={lean ? <span className="src">{lean.by ? `${lean.by} · ` : ""}<Links of={lean.links} /></span> : null} />
      <Versus label="Carrot and Jamtis" left="Carrot" right="Jamtis" rows={rows} />
    </section>
  );
}

/** `alone`: without the way to the others. */
export default function Sections({ five, alone }: { five: Five; alone?: boolean }) {
  const p = five.of.carrot;
  return (
    <>
      <Levels of={p} makes={["4Ahk2 8BmQ", "8Bt3v Rk6P", "86Yc1 dXw9"]} text="The same example wallet, opened with each of them." spec={(url) => (/\/carrot\.md(?=[?#]|$)/.test(url) ? "The specification" : undefined)} />
      <Code five={five} />
      <OrJamtis five={five} />
      <section className="b two"><Now id="carrot" five={five} /><Figures of={p?.figures.filter((f) => f.id !== "tiers") ?? []} /></section>
      {alone ? null : <Others five={five} but="carrot" />}
    </>
  );
}
