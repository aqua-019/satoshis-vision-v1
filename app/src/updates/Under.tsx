/**
 * updates/Under.tsx — what stands under the sections: the links to the pages about single protocols and to the Superstress hub,
 * and the rail of the hard forks. Both have the site's own look.
 */

import { Link } from "react-router-dom";
import { IA } from "@/nav/ia";
import { R } from "../../scripts/routes.mjs";
import { useFacts } from "./useFacts";

/** Names and addresses are the menu's own. */
const PAGES = IA.flatMap(({ cols }) => cols.flatMap(({ items }) => items)).filter(
  ({ p }) => p === R.OPERATE_SUPERSTRESS || p.startsWith(`${R.FUTURE_PROTOCOL}?p=`),
);

/** What the menu calls a protocol. */
export const nameOf = (id: string) => PAGES.find(({ p }) => p === `${R.FUTURE_PROTOCOL}?p=${id}`)?.l;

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

/** The colour of each stop, by its place in the row. */
const STOPS = ["var(--g-50)", "#b87aff", "var(--tk-accent)", "#ffd400", "var(--c-50)", "var(--ink-80)"];

/** One stop for each hard fork: the one that runs, the next one, and what is thought of after it. */
export function Rail() {
  const { phases } = useFacts();
  return (
    <ol className="u-rail" aria-label="Hard forks" style={{ ["--stops" as never]: phases.length }}>
      {phases.map(({ fork, brings, state, next }, i) => (
        <li key={fork} style={{ ["--stop" as never]: STOPS[i] }}>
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
