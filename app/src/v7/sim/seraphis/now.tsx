/**
 * What the daily facts say of one protocol, for The new engine, Address loom and The keyhole. Where they do
 * not have it, its state is a dash and the rest of it is left out.
 */
import { useStanding, type Facts } from "@/v7/standing";

export type Protocol = Facts["protocols"][number];

export const useProtocol = (id: Protocol["id"]): Protocol | undefined => useStanding("protocols")?.find((p) => p.id === id);

/** Its state, beside the title of a part. */
export const State = ({ of }: { of?: Protocol }) => (
  <span className="chip on">{of?.state || <><span aria-hidden="true">—</span><span className="sr-only">its state is not known right now</span></>}</span>
);

/** Its sentence of the day. */
export const now = (of?: Protocol): string => of?.now || "The daily facts say nothing about it right now.";
