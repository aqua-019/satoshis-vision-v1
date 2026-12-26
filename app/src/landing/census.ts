/** landing/census.ts — the figures of the census of public nodes (/api/nodes), as text. Without an answer each is an em-dash. */
import type { NodePopulation } from "@/data/useNodePopulation";
import { DASH, full } from "./figures";

export interface Census {
  readonly reach: string;
  readonly seen: string;
  readonly clear: string;
  readonly tor: string;
}

export function censusOf(answer: NodePopulation | null): Census {
  if (!answer || answer.status === "unavailable") return { reach: DASH, seen: DASH, clear: DASH, tor: DASH };
  const { counts, split } = answer;
  return { reach: full(counts.reachable), seen: full(counts.seen), clear: full(split.clear), tor: full(split.tor) };
}
