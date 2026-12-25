/**
 * updates/Under.tsx — what stands under the facts: the links to the pages about single protocols and to the Superstress hub, and
 * the rail of the hard forks. Both have the site's own look.
 */

import { Link } from "react-router-dom";
import { IA } from "@/nav/ia";
import { R } from "../../scripts/routes.mjs";

/** Names and addresses are the menu's own. */
const PAGES = IA.flatMap(({ cols }) => cols.flatMap(({ items }) => items)).filter(
  ({ p }) => p === R.OPERATE_SUPERSTRESS || p.startsWith(`${R.FUTURE_PROTOCOL}?p=`),
);

export function Pages() {
  return (
    <nav className="u-pages" aria-labelledby="pages-title">
      <span id="pages-title" className="u-mono">
        Read on
      </span>
      {PAGES.map(({ l, p }) => (
        <Link key={p} to={p}>
          {l}
        </Link>
      ))}
    </nav>
  );
}

/** One stop for each hard fork. What the next ones bring, and that none has a date, is what the facts above say. */
const STOPS: readonly { fork: string; brings: string; state: string; colour: string; next?: boolean }[] = [
  { fork: "v16", brings: "Ring 16 · CLSAG", state: "2022 · live", colour: "var(--g-50)" },
  { fork: "v17", brings: "FCMP++ on larger curves, new addresses", state: "no date set", colour: "#b87aff", next: true },
  { fork: "v18", brings: "Only the new transactions", state: "no date set", colour: "var(--tk-accent)" },
  { fork: "Later", brings: "Post-quantum Monero", state: "research", colour: "#ffd400" },
];

export function Rail() {
  return (
    <ol className="u-rail" aria-label="Hard forks">
      {STOPS.map(({ fork, brings, state, colour, next }) => (
        <li key={fork} style={{ ["--stop" as never]: colour }}>
          <span className="u-mono">
            {fork}
            {next && " ● NEXT"}
          </span>
          <b>{brings}</b>
          <span className="u-mono">{state}</span>
        </li>
      ))}
    </ol>
  );
}
