/**
 * pages/_education/tabs.ts — the education hub's tab ids + resolver. Their names stand in nav/ia.ts.
 *
 * The Education surface is a tabbed hub routed via /education and
 * /education/:tab (journey, timeline, quotes, simulators).
 */

export interface EduTabMeta {
  id: string;
}

export const EDU_TABS: readonly EduTabMeta[] = [
  { id: "journey" },
  { id: "timeline" },
  { id: "quotes" },
  { id: "simulators" },
];

/** Resolve a (possibly undefined) :tab param to a valid tab id, defaulting to journey. */
export function resolveTab(tab: string | undefined): string {
  return EDU_TABS.some((t) => t.id === tab) ? (tab as string) : "journey";
}
