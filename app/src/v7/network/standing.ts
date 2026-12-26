/**
 * Stands in for app/src/v7/standing.ts until XMRIRISH-20261226-54 brings it, with the same signature.
 * One part of the daily facts: first the copy that the build holds, then what the site's server has. If
 * that does not answer, the copy stays. A part that the copy lacks is null.
 */
import * as React from "react";
import { fork } from "@/updates/snapshot/updates.json?fork";
import { getJSON } from "@/data/http";

const COPY = { fork };

export function useStanding<P extends keyof typeof COPY>(part: P): (typeof COPY)[P] {
  const [now, setNow] = React.useState(COPY[part]);
  React.useEffect(() => {
    const asked = new AbortController();
    void getJSON<{ facts: Record<string, (typeof COPY)[P] | null> | null }>(`/api/feeds?src=upgrade&part=${part}`, { signal: asked.signal }).then((a) => {
      const got = a?.facts?.[part];
      if (got && !asked.signal.aborted) setNow(got);
    });
    return () => asked.abort();
  }, [part]);
  return now;
}
