/** landing/Learn.tsx — for a reader who is new: the upgrades of the network on one line, four ways in, and Node and Mine. */
import * as React from "react";
import { Link } from "react-router-dom";
import { useHydrated } from "@/design/useHydrated";
import { Arrow } from "./bits";
import type { DoorFacts } from "./door-facts";
import * as page from "./names";

const FIRST_YEAR = 2014;
const YEARS = 14;
const share = (year: number) => ((year - FIRST_YEAR) / YEARS) * 100;
const yearOf = (at: Date) => at.getUTCFullYear() + (at.getTime() - Date.UTC(at.getUTCFullYear(), 0)) / 31_557_600_000;

/** Each upgrade that has happened, with where in the years it stands. */
const PAST = [
  { on: "Apr 2014", at: 2014.3, name: "Launch", text: "A fork of Bytecoin without the premine. Renamed Monero within days." },
  { on: "Jan 2017", at: 2017.03, name: "RingCT", text: "Transaction amounts become hidden." },
  { on: "Oct 2018", at: 2018.8, name: "Bulletproofs", text: "Range proofs shrink by about 80%, and fees fall with them." },
  { on: "Nov 2019", at: 2019.92, name: "RandomX", text: "Mining moves to ordinary CPUs." },
  { on: "Oct 2020", at: 2020.8, name: "CLSAG", text: "Smaller, faster ring signatures." },
  { on: "Aug 2022", at: 2022.62, name: "Ring size 16", text: "With Bulletproofs+ and view tags." },
];
/** What comes next stands near the end of the line. That is no date. */
const NEXT_AT = 98.2;

const lower = (s: string) => s.toLowerCase();

export const Learn = React.memo(function Learn({ door }: { door: DoorFacts }) {
  // the static page draws the line up to the day of the last check of the facts, and the page then to today
  const today = share(yearOf(useHydrated() ? new Date() : new Date(door.checkedAt)));
  const cards = [
    {
      kind: "History",
      title: "From Bitcoin's first block to private money",
      text: "The journey in ten chapters: where privacy went missing, and how Monero put it back.",
      go: "Read the story",
      to: page.journey.to,
    },
    {
      kind: page.timeline.name,
      title: "Every upgrade, in order",
      text: "2014 to today: what each fork changed, and what it answered.",
      go: `Open the ${lower(page.timeline.name)}`,
      to: page.timeline.to,
    },
    {
      kind: `Monero, in ${page.chapters} chapters`,
      title: [page.origin.name, ...[page.tech, page.legality, page.attacks].map((p) => lower(p.name))].join(", "),
      text: "Short chapters you can read in any order, ending with the bottom line.",
      go: `Start with ${page.origin.name}`,
      to: page.origin.to,
    },
    {
      kind: "Hands on",
      title: `${page.simulators} simulators`,
      text: "Rings, stealth addresses and Dandelion++, run in the browser. Each one says MODEL.",
      go: page.simulate.name,
      to: page.simulate.to,
    },
  ];
  return (
    <section className="h-sec" id="learn" aria-labelledby="h-learn">
      <span className="h-eyebrow">{page.learn.name}</span>
      <h2 id="h-learn">New to Monero? Start with the story</h2>
      <div className="h-line">
        <div className="h-axis" aria-hidden="true">
          <i style={{ width: `${today}%` }} />
          {Array.from({ length: YEARS + 1 }, (_, i) => (
            <span key={i} className={i % 2 ? "h-tick" : "h-tick h-even"} style={{ left: `${(i / YEARS) * 100}%` }} />
          ))}
          <span className="h-now" style={{ left: `${today}%` }}>
            <em>today</em>
          </span>
        </div>
        <ol aria-label="Monero's network upgrades, 2014 to today">
          {PAST.map((step, i) => (
            <li key={step.name} className={i % 2 ? "h-dn" : "h-up"} style={{ left: `${share(step.at)}%` }}>
              <Link to={page.timeline.to}>
                <span className="h-k">{step.on}</span>
                <b>{step.name}</b>
                <span>{step.text}</span>
              </Link>
            </li>
          ))}
          <li className="h-up h-next" style={{ left: `${NEXT_AT}%` }}>
            <Link to={page.updates.to}>
              <span className="h-k">Next</span>
              <b>FCMP++</b>
              <span>Proposed: every spend hides among all outputs. {door.fork}.</span>
            </Link>
          </li>
        </ol>
      </div>
      <div className="h-cards">
        {cards.map((card) => (
          <Link key={card.kind} className="h-card" to={card.to}>
            <span className="h-k">{card.kind}</span>
            <b>{card.title}</b>
            <span>{card.text}</span>
            <span className="h-to">
              {card.go} <Arrow />
            </span>
          </Link>
        ))}
      </div>
      <div className="h-quick">
        <Link to={page.node.to}>
          <b>{page.node.name}</b>
          <span>The only version of this that needs no trust at all.</span>
        </Link>
        <Link to={page.mine.to}>
          <b>{page.mine.name}</b>
          <span>RandomX on a CPU, four platforms.</span>
        </Link>
      </div>
    </section>
  );
});
