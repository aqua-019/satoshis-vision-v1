/**
 * A stand-in for `useStanding` of ../standing.ts, which comes with XMRIRISH-20261226-54. It goes as soon as that is there.
 *
 * One part of the daily facts: first from the build's own copy, then from the site's own server. Where that does not answer,
 * the copy stays. A part that the facts lack is null, and the page then says so.
 */
import * as React from "react";
import { getJSON } from "@/data/http";
import { checkedAt, fork, protocols } from "@/updates/snapshot/updates.json?standing";

export interface Figure { readonly id: string; readonly name: string; readonly value: string; readonly note: string; readonly links: readonly string[] }
export interface Parts {
  fork: { readonly label: string; readonly href: string };
  protocols: readonly { readonly id: string; readonly now: string; readonly links: readonly string[]; readonly figures: readonly Figure[] }[];
  versions: readonly { readonly id: string; readonly value: string }[];
}
export interface Standing<K extends keyof Parts> { readonly checkedAt: string; readonly part: Parts[K] | null }

const COPY: { [K in keyof Parts]: Parts[K] | null } = { fork, protocols, versions: null };

export function useStanding<K extends keyof Parts>(part: K): Standing<K> {
  const [now, setNow] = React.useState<Standing<K>>({ checkedAt, part: COPY[part] });
  React.useEffect(() => {
    const request = new AbortController();
    void getJSON<{ status: string; facts: ({ checkedAt: string } & Partial<Parts>) | null }>(`/api/feeds?src=upgrade&part=${part}`, { signal: request.signal }).then((answer) => {
      const facts = answer?.status === "live" ? answer.facts : null;
      if (facts && facts.checkedAt >= checkedAt) setNow({ checkedAt: facts.checkedAt, part: (facts[part] ?? null) as Parts[K] | null });
    });
    return () => request.abort();
  }, [part]);
  return now;
}
