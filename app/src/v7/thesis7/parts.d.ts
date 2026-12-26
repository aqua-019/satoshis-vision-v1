/** One key of the facts' file taken by a query, as section 7 of -48's handoff says. Goes together with ./standing. */
declare module "*?fork" {
  import type { Facts } from "@/updates/facts";
  export const fork: Facts["fork"];
}
declare module "*?protocols" {
  import type { Facts, Protocol } from "@/updates/facts";
  export const protocols: readonly (Facts["protocols"][number] & Protocol & { readonly figures?: readonly { readonly id: string; readonly value: string; readonly note: string; readonly links: readonly string[] }[] })[];
}
