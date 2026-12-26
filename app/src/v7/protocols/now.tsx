/** Where one of the five stands: the sentences of the day, and the pulse of its code. */
import { agoStr, isStale, useRepoPulse } from "@/data/useCachedFeed";
import { Links } from "./below";
import { Checked } from "./kit";
import { withCommas, type Five, type Id } from "./lib/today";

/** Where each of them is worked on. */
const REPO: Record<Id, string> = {
  fcmp: "kayabaNerve/fcmp-plus-plus", seraphis: "seraphis-migration/wallet3", jamtis: "UkoeHB/Seraphis", carrot: "jeffro256/carrot", cuprate: "Cuprate/cuprate",
};

/** What GitHub says of the repository. Until it answers, and where it does not, there are dashes, and nothing moves. */
export function Pulse({ id }: { id: Id }) {
  const repo = REPO[id], { pulse: p, at } = useRepoPulse(repo);
  const rows = [
    ["Last push", p && agoStr(p.pushed) + (isStale(p.pushed) ? ", quiet" : "")],
    ["Open issues and pull requests", p && withCommas(p.issues)],
    ["Stars", p && withCommas(p.stars)],
    ["Asked at GitHub", at && agoStr(new Date(at).toISOString())],
  ] as const;
  return (
    <dl className="src pulse" data-pulse={repo}>
      <div><dt>Its code</dt><dd><Links of={[`https://github.com/${repo}`]} name={repo} /></dd></div>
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
