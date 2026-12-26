import type * as React from "react";
import type { V3 } from "@/stage";
import { stillOf } from "@/stage/stills";

/**
 * Where a place of the scene stands on the wide still, as a share of the picture from its middle: the
 * stylesheet makes left and top of it (.tags). So what is written on the picture stands there in the
 * static file, before a script moves it, and when none does.
 */
export function onStill(id: string, at: string | V3 | null): React.CSSProperties | undefined {
  const s = stillOf(id)?.wide, M = s?.M, v = typeof at === "string" ? s?.places?.[at] : at;
  if (!M || !v) return undefined;
  const [x, y, , w] = [0, 1, 2, 3].map((i) => M[i] * v[0] + M[i + 4] * v[1] + M[i + 8] * v[2] + M[i + 12]);
  return { "--x": (x / w / 2).toFixed(4), "--y": (-y / w / 2).toFixed(4) } as React.CSSProperties;
}
export const placeOn = (id: string, name: string): V3 | null | undefined => stillOf(id)?.wide.places?.[name];
