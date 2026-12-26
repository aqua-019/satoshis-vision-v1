/** Below the picture: the first sync as a dial, the two nodes side by side, and where it stands. */
import * as React from "react";
import { useMoneroLive } from "@/data/DataContext";
import { hasData } from "@/data/feed-status";
import { Day, Figures, Head, Links, Others, Picture, Source, Versus, type Cell } from "../protocols/below";
import { useDraws } from "../protocols/kit";
import { Now } from "../protocols/now";
import { figure, withCommas, type Five } from "../protocols/lib/today";
import { useStages } from "../protocols/way";
import type { Dial } from "./dial";
import { FACTS } from "./facts";
import { SINCE } from "./words";

/** "about an hour" is 60 minutes. The dial can show ten minutes to three hours, and nothing else. */
function minutesIn(text: string): number | null {
  const [, many = "", unit] = /(half an?|an?|one|two|three|\d+(?:\.\d+)?)\s+(hour|min)/i.exec(text) ?? [];
  const n = { half: 0.5, a: 1, an: 1, one: 1, two: 2, three: 3 }[many.toLowerCase().split(" ")[0]] ?? +many, all = Math.round(n * (unit === "hour" ? 60 : 1));
  return all >= 10 && all <= 180 ? all : null;
}

/**
 * The dial is filled with the blocks of the chain as it is now. Where nothing is drawn, or the nodes say nothing, it is the
 * still, and the page says of which block that is.
 */
function FirstSync({ five }: { five: Five }) {
  const { status, height } = useMoneroLive(), draws = useDraws(), sync = figure(five.of.cuprate, "sync");
  const now = hasData(status.network) && height > 0 ? height : null, drawn = draws && now ? now : FACTS.height.blocks;
  const minutes = minutesIn(sync?.value ?? ""), grains = Math.round(drawn / 1000);
  const dial = React.useMemo<Dial | null>(() => (minutes && grains < 20_000 ? { grains, minutes } : null), [grains, minutes]);
  if (!sync) return null;
  return (
    <section className="b">
      <div className="card tagc">
        <Picture id="cdial" scene={() => import("./dial")} data={dial} alt={dial ? `A dial of ${dial.minutes} minutes, filled with ${withCommas(grains)} grains. Each grain stands for 1,000 blocks.` : ""} />
        <div>
          <h2 className="t">The whole chain <em>in {sync.value}</em></h2>
          <p>{dial ? "One grain is 1,000 blocks, one wedge is a minute. " : ""}The chain has <b>{now ? withCommas(now) : "—"}</b> blocks now.</p>
          <p>{sync.name}: {sync.value}{sync.note ? `, ${sync.note}` : ""}.</p>
          <p className="src"><Links of={sync.links} />{dial && drawn !== now ? <span data-fact="height"> · drawn as of <Source of={FACTS.height} />, <Day of={FACTS.height} /></span> : null}</p>
        </div>
      </div>
    </section>
  );
}

const small = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

function SideBySide({ five }: { five: Five }) {
  const [ref, { value }] = useStages(), code = value?.find((s) => s.id === "code"), p = five.of.cuprate, release = figure(p, "release"), { launch } = FACTS;
  // what the state of the day says of FCMP++. When it speaks of something else, the row is gone
  const [, theirs] = /FCMP\+\+\s+(.+)/.exec(p?.state ?? "") ?? [];
  const rows: [string, Cell, Cell][] = [
    ["Written in", { b: "C++" }, { b: "Rust" }],
    ["Out", { b: `since ${SINCE}`, small: <span data-fact="launch">Monero’s launch, <Day of={launch} /> · <Source of={launch} /></span> }, { b: p?.when || "—", small: release ? `${release.name}: ${release.value}` : null }],
    ["Checks the rules itself", { b: "yes" }, { b: "yes" }],
  ];
  if (code && theirs) rows.push(["FCMP++", { b: `${small(code.name)} ${small(code.state)}`, small: <Links of={code.links} /> }, { b: theirs }]);
  return (
    <section className="b" ref={ref}>
      <Head title="Two nodes," em="side by side" text="They share the rules and the network. The code was written apart." />
      <Versus label="monerod and Cuprate" left="monerod" right="Cuprate" rows={rows} />
    </section>
  );
}

/** `alone`: without the way to the others. */
export default function Sections({ five, alone }: { five: Five; alone?: boolean }) {
  return (
    <>
      <FirstSync five={five} />
      <SideBySide five={five} />
      <section className="b two"><Now id="cuprate" five={five} /><Figures of={five.of.cuprate?.figures ?? []} /></section>
      {alone ? null : <Others five={five} but="cuprate" />}
    </>
  );
}
