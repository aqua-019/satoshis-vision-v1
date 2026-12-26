/**
 * updates/useFacts.tsx — the facts that stand on the page, one state of them for all of its parts.
 *
 * It begins with the snapshot. Once the page stands it asks the site's own server, and again every 15 minutes while its tab is
 * in front. A newer state takes the place of the whole of the old one in one step, because every part reads it from here. Any
 * other answer, and none at all, changes nothing: what stands says itself when it was checked.
 */

import * as React from "react";
import { getJSON } from "@/data/http";
import { isPageActive, onPageActiveChange } from "@/design/usePageActive";
import { SNAPSHOT, newer, type Facts } from "./facts";
import { SamePlace } from "./SamePlace";
import { numbered, type Sources } from "./sources";

const ADDRESS = "/api/feeds?src=upgrade";
const EVERY_MS = 15 * 60_000;
const PATIENCE_MS = 20_000;

interface Standing {
  readonly facts: Facts;
  readonly sources: Sources;
}

const stand = (facts: Facts): Standing => ({ facts, sources: numbered(facts) });

/** Kept while the site is open, so a way back to the page begins with the newest it has seen. */
let standing = stand(SNAPSHOT);

const Context = React.createContext<Standing>(standing);

/** The facts that stand. */
export const useFacts = () => React.useContext(Context).facts;
/** Their sources, numbered down the page. */
export const useSources = () => React.useContext(Context).sources;

export function StandingFacts({ children }: { children: React.ReactNode }) {
  const [now, setNow] = React.useState(standing);

  React.useEffect(() => {
    let timer = 0;
    let asked = 0;
    let waiting: AbortController | null = null;
    let gone = false;

    const plan = () => {
      clearTimeout(timer);
      if (gone || waiting || !isPageActive()) return;
      timer = window.setTimeout(ask, Math.min(EVERY_MS, Math.max(0, asked + EVERY_MS - Date.now())));
    };
    async function ask() {
      asked = Date.now();
      const request = (waiting = new AbortController());
      const patience = setTimeout(() => request.abort(), PATIENCE_MS);
      const facts = newer(await getJSON(ADDRESS, { signal: request.signal }), standing.facts);
      clearTimeout(patience);
      waiting = null;
      if (gone) return;
      if (facts) {
        standing = stand(facts);
        React.startTransition(() => setNow(standing));
      }
      plan();
    }

    void ask();
    const off = onPageActiveChange(plan);
    return () => {
      gone = true;
      off();
      clearTimeout(timer);
      waiting?.abort();
    };
  }, []);

  return (
    <Context.Provider value={now}>
      <SamePlace of={now}>{children}</SamePlace>
    </Context.Provider>
  );
}
