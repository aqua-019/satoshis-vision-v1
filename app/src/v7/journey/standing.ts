/**
 * Stands in for app/src/v7/standing.ts of XMRIRISH-20261226-54 until that is merged: the same name, the
 * same answer. First the build's own copy, then what the site's server says. No answer changes nothing.
 */
import * as React from "react";
import { getJSON } from "@/data/http";
import { checkedAt, fork as copy, type Fork } from "@/updates/snapshot/updates.json?fork";

interface Answer { status: string; facts: { checkedAt: string; fork: Fork | null } | null }
let kept: { at: string; fork: Fork | null } = { at: checkedAt, fork: copy };

export function useStanding(part: "fork"): Fork | null {
  const [now, setNow] = React.useState(kept.fork);
  React.useEffect(() => {
    const request = new AbortController(), patience = setTimeout(() => request.abort(), 20_000);
    void getJSON<Answer>(`/api/feeds?src=upgrade&part=${part}`, { signal: request.signal }).then((a) => {
      clearTimeout(patience);
      if (request.signal.aborted || a?.status !== "live" || !a.facts?.fork || Date.parse(a.facts.checkedAt) < Date.parse(kept.at)) return;
      kept = { at: a.facts.checkedAt, fork: a.facts.fork };
      React.startTransition(() => setNow(kept.fork));
    });
    return () => { clearTimeout(patience); request.abort(); };
  }, [part]);
  return now;
}
