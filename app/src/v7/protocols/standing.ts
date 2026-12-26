/**
 * A stand-in for `useStanding` of src/v7/standing.ts, until that is there: one part of the daily facts. First the build's own
 * copy, then what `/api/feeds?src=upgrade&part=<part>` answers, if that was checked later. If it does not answer, the copy
 * stays. A part that the file lacks is null.
 */
import * as React from "react";
import { getJSON } from "@/data/http";
import { fork } from "@/updates/snapshot/updates.json?fork";
import { checkedAt, protocols } from "@/updates/snapshot/updates.json?protocols";

type Part = "fork" | "protocols";
/** What stands now, and when the check that wrote it was. */
export interface Standing { readonly value: unknown; readonly checkedAt: string }

const copy: Record<Part, Standing> = { fork: { value: fork ?? null, checkedAt }, protocols: { value: protocols ?? null, checkedAt } };
const stands: Record<Part, Standing> = { ...copy };
const heard = new Set<() => void>(), asked = new Set<Part>();

const listen = (f: () => void) => { heard.add(f); return () => void heard.delete(f); };

export function useStanding(part: Part): Standing {
  React.useEffect(() => {
    if (asked.has(part)) return;
    asked.add(part);
    void getJSON<{ status?: string; facts?: Record<string, unknown> | null }>(`/api/feeds?src=upgrade&part=${part}`).then((a) => {
      const on = a?.facts?.checkedAt;
      if (!a) asked.delete(part);
      if (a?.status !== "live" || typeof on !== "string" || !(Date.parse(on) >= Date.parse(stands[part].checkedAt))) return;
      stands[part] = { value: a.facts![part] ?? null, checkedAt: on };
      heard.forEach((f) => f());
    });
  }, [part]);
  return React.useSyncExternalStore(listen, () => stands[part], () => copy[part]);
}
