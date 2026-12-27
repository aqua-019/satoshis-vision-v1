import type { V3 } from "./types";

/** Which of the two stills a screen gets. The camera steps back on a narrow stage, so there are two. */
export const TALL = "(max-aspect-ratio: 1/1)";

/** How far the camera steps back on a stage that is narrower than the picture was composed for. */
export const stepBack = (w: number, h: number): number => Math.min(2.1, Math.max(1, 1.42 / (w / h)));

export interface Pose {
  src: string;
  w: number;
  h: number;
  /** The camera of the still, how far it stepped back, and where the scene's places stood. */
  M?: number[];
  back?: number;
  places?: Record<string, V3 | null>;
}
export interface Still {
  /** The second at which it was taken. */
  t?: number;
  wide: Pose;
  tall?: Pose;
  /** For a Photo: pixels of the still for one CSS pixel, and a mark of the data it was taken with. */
  pr?: number;
  data?: string;
}

const all: Record<string, Still> = {};

/** Called by stills/index.ts of a page folder, which scripts/take-stills.mjs writes. */
export const addStills = (s: Record<string, Still>): void => { Object.assign(all, s); };
export const stillOf = (id: string): Still | undefined => all[id];

/** A short mark for a Photo's data. The script writes it beside the still, the page compares. */
export function markOf(data: unknown): string {
  const s = JSON.stringify(data) ?? "";
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
