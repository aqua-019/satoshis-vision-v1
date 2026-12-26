/**
 * A stand-in for src/v7/standing.ts, with its signature, until that is there: one part of the daily facts, and when it was
 * checked. First the build's own copy, then what `/api/feeds?src=upgrade&part=<part>` answers, if that was checked later. Any
 * other answer changes nothing. What neither of them has is null.
 */
import * as React from "react";
import { getJSON } from "@/data/http";
import { checkedAt, fork, protocols } from "@/updates/snapshot/updates.json?standing";

type Part = "fork" | "protocols";
interface Stands { readonly of: unknown; readonly checkedAt: string }

const COPY: Readonly<Record<Part, Stands>> = { fork: { of: fork ?? null, checkedAt }, protocols: { of: protocols ?? null, checkedAt } };
const stands: Record<Part, Stands> = { ...COPY };
const heard = new Set<() => void>(), asked = new Set<Part>();
const listen = (f: () => void) => { heard.add(f); return () => void heard.delete(f); };

function usePart(part: Part): Stands {
  React.useEffect(() => {
    if (asked.has(part)) return;
    asked.add(part);
    void getJSON<{ status?: string; facts?: Record<string, unknown> | null }>(`/api/feeds?src=upgrade&part=${part}`).then((a) => {
      const on = a?.facts?.checkedAt, of = a?.facts?.[part];
      if (a?.status !== "live" || typeof on !== "string" || typeof of !== "object" || of === null || !(Date.parse(on) > Date.parse(stands[part].checkedAt))) return;
      stands[part] = { of, checkedAt: on };
      heard.forEach((f) => f());
    });
  }, [part]);
  return React.useSyncExternalStore(listen, () => stands[part], () => COPY[part]);
}

export const useStanding = (part: Part): unknown => usePart(part).of;
export const useCheckedAt = (part: Part): string => usePart(part).checkedAt;
