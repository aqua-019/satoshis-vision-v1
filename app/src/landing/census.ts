/** landing/census.ts — the figures of the census of public nodes (/api/nodes), as text. Without an answer each is an em-dash. */
import type { SeriesStatus } from "@/data/useMarketHistory";
import type { NodePopulation } from "@/data/useNodePopulation";
import { DASH, full } from "./figures";

export interface Census {
  /** How far the census can be relied on: the server also hands out one that is some minutes too old, and says so. */
  readonly phase: SeriesStatus;
  readonly reach: string;
  readonly seen: string;
  readonly clear: string;
  readonly tor: string;
}

export function censusOf(answer: NodePopulation | null, phase: SeriesStatus): Census {
  if (!answer || answer.status === "unavailable") return { phase, reach: DASH, seen: DASH, clear: DASH, tor: DASH };
  const { counts, split } = answer;
  return { phase, reach: full(counts.reachable), seen: full(counts.seen), clear: full(split.clear), tor: full(split.tor) };
}

/** The same as numbers, for what is drawn of it. */
export const nodesOf = (answer: NodePopulation | null) =>
  !answer || answer.status === "unavailable" ? null : { reachable: answer.counts.reachable, seen: answer.counts.seen, tor: answer.split.tor };
