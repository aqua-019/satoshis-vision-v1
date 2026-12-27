/** Where one of the five stands: the sentences of the day, and the pulse of its code. */
import type * as React from "react";
import { agoStr, isStale, useRepoPulse } from "@/data/useCachedFeed";
import { Links } from "./below";
import { Checked } from "./kit";
import { withCommas, type Five, type Id } from "./lib/today";

/** The repositories that the feed can ask about, and what each of them is to the protocol. */
const REPO: Record<Id, readonly [repo: string, is: string]> = {
  fcmp: ["kayabaNerve/fcmp-plus-plus", "Where its code began"], seraphis: ["seraphis-migration/wallet3", "Talks on a wallet for it"], jamtis: ["UkoeHB/Seraphis", "The papers of Seraphis"],
  carrot: ["jeffro256/carrot", "Its specification"], cuprate: ["Cuprate/cuprate", "Its code"],
};

/** What GitHub says of the repository. Until it answers, and where it does not, there are dashes, and nothing moves. */
export function Pulse({ id, children }: { id: Id; children?: React.ReactNode }) {
  const [repo, is] = REPO[id], { pulse: p, at } = useRepoPulse(repo);
  const rows = [
    ["Last push", p && agoStr(p.pushed) + (isStale(p.pushed) ? ", quiet" : "")],
    ["Open issues and pull requests", p && withCommas(p.issues)],
    ["Stars", p && withCommas(p.stars)],
    ["Asked at GitHub", at && agoStr(new Date(at).toISOString())],
  ] as const;
  return (
    <dl className="src pulse" data-pulse={repo}>
      <div><dt>{is}</dt><dd><Links of={[`https://github.com/${repo}`]} name={repo} />{children}</dd></div>
      {rows.map(([what, value]) => <div key={what}><dt>{what}</dt><dd>{value || "—"}</dd></div>)}
    </dl>
  );
}

/** What is known today: the sentences of the facts with their sources, when they were checked, and the pulse of the code. */
export function Now({ id, five }: { id: Id; five: Five }) {
  const p = five.of[id];
  return (
    <div>
      <h2 className="t">Where it <em>stands</em></h2>
      <p className="mut now">{p?.now || "The daily facts have nothing on it today."}</p>
      {p?.links.length ? <p className="src">From <Links of={p.links} /></p> : null}
      <p className="on"><Checked at={five.checkedAt} /></p>
      <Pulse id={id} />
    </div>
  );
}
