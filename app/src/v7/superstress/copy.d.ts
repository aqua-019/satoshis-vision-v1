/** The build's own copy of the daily facts, of which the query takes only what is imported. */
declare module "*updates.json?standing" {
  import type { Parts } from "@/v7/superstress/standing";
  export const checkedAt: string;
  export const fork: Parts["fork"];
  export const protocols: Parts["protocols"];
}
