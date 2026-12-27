/**
 * ChromeStatus.tsx: what the header says when the live numbers have stopped (XMRIRISH-20261227-84). A small light and a few words stand
 * before "All pages" and lead to the page that shows which thread is broken. They take room that is free, so nothing moves when they come
 * or go. Whoever hears the page is told once, in a whole sentence.
 *
 * Offline outranks everything: the nodes are not to blame for a reader's own connection.
 *
 * `feedDegraded` speaks for the whole site, and so does the header. A panel must not ask it: one that has its numbers from a single
 * address is late when that one is (`verify-provenance.mjs`).
 */

import * as React from "react";
import { Link } from "react-router-dom";
import { useMoneroLive } from "../data/DataContext";
import { feedDegraded } from "../data/feed-status";
import { R } from "../../scripts/routes.mjs";
import { useOnline } from "./useOnline";

/** The words, by the room there is: styles-nav.css shows one of the three. */
const LATE = ["The numbers are late. See what is broken", "Numbers are late", "Late"];
const OFFLINE = ["You are offline", "You are offline", "Late"];

export function ChromeStatus() {
  const { status } = useMoneroLive();
  const kind = !useOnline() ? "offline" : feedDegraded(status) ? "degraded" : null;
  return (
    <>
      {kind ? (
        <Link to={R.ABOUT_SOURCES} className="n-late" data-kind={kind}>
          {(kind === "offline" ? OFFLINE : LATE).map((words, i) => <span key={i}>{words}</span>)}
        </Link>
      ) : null}
      {/* always there: some screen readers say nothing of a place that comes together with its words */}
      <span className="sr-only" role="status">
        {kind ? `${kind === "offline" ? "You are offline." : "The Monero nodes do not answer."} Every figure is the last good reading, with its age.` : null}
      </span>
    </>
  );
}
