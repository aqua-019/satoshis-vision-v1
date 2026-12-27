/** Below the picture: the first sync as a dial, the two nodes side by side, and where it stands. */
import * as React from "react";
import { useMoneroLive } from "@/data/DataContext";
import { hasData } from "@/data/feed-status";
import { Day, Figures, Head, Links, Others, Picture, Source, Versus, useShown, type Cell } from "../protocols/below";
import { useDraws } from "../protocols/kit";
import { Now } from "../protocols/now";
import { minutesIn } from "../protocols/lib/read";
import { figure, withCommas, type Five } from "../protocols/lib/today";
import { useStages } from "../protocols/way";
import type { Dial } from "./dial";
import { FACTS } from "./facts";
import { SINCE } from "./words";

/** The dial has a grain for so many blocks. */
const grainsOf = (blocks: number) => Math.round(blocks / 1000);

/**
 * The dial is filled with the blocks of the chain as it is now. Where nothing is drawn, or the nodes say nothing, it is the
 * still, and the page says of which block that is.
 */
function FirstSync({ five }: { five: Five }) {
  const { status, height } = useMoneroLive(), sync = figure(five.of.cuprate, "sync"), minutes = minutesIn(sync?.value) ?? 0, { blocks } = FACTS.height;
  const now = hasData(status.network) && height > 0 ? height : null, same = now !== null && grainsOf(now) === grainsOf(blocks), draws = useDraws(now && !same ? `${now}` : null);
  const drawn = now && (same || draws) ? now : blocks, grains = grainsOf(drawn);
  // it can show ten minutes to three hours, and nothing else
  const dial = React.useMemo<Dial | null>(() => (minutes >= 10 && minutes <= 180 && grains < 20_000 ? { grains, minutes } : null), [grains, minutes]), shown = useShown("cdial", dial);
  if (!sync) return null;
  return (
    <section className="b">
      <div className="card tagc">
        <Picture id="cdial" scene={() => import("./dial")} data={dial} alt={dial ? `A dial of ${dial.minutes} minutes, filled with ${withCommas(grains)} grains. Each grain stands for 1,000 blocks.` : ""} />
        <div>
          <h2 className="t">The whole chain <em>in {sync.value}</em></h2>
          <p>{shown ? "One grain is 1,000 blocks, one wedge is a minute. " : ""}The chain has <b>{now ? withCommas(now) : "—"}</b> blocks now.</p>
          <p>{sync.name}: {sync.value}{sync.note ? `, ${sync.note}` : ""}.</p>
          <p className="src"><Links of={sync.links} />{shown && drawn !== now ? <span data-fact="height"> · drawn as of <Source of={FACTS.height} />, <Day of={FACTS.height} /></span> : null}</p>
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
