/** What stands over the picture. The release is the fact of the day. */
import { capital, figure, type Five } from "../protocols/lib/today";
import type { Words } from "../protocols/kit";
import { FACTS } from "./facts";

export const SINCE = FACTS.launch.day.slice(0, 4);

export function words(five: Five): Words {
  const release = figure(five.of.cuprate, "release");
  return {
    title: <>Two engines, <em>one verdict.</em></>,
    lede: <>Cuprate is a second Monero node, written from the ground up in Rust. Both check the same blocks.</>,
    says: "The blocks here are a picture, not live ones.",
    pins: [
      ["steel", <><span className="m">monerod · C++</span><b>The node of today</b><p>Monero has run on it since {SINCE}.</p></>],
      ["copper", <><span className="m">Cuprate · Rust</span><b>{release?.value ?? "The second node"}</b><p>{release ? (release.note ? `${capital(release.note)}.` : release.name) : "Its code was written apart."}</p></>],
      ["verdict", <><span className="m">The verdict</span><b>Valid, or not</b><p>If the two ever disagree on a block, one of them has a bug.</p></>],
    ],
  };
}
