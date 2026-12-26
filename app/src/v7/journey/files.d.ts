/** Goes with standing.ts: two keys of the build's copy of the daily facts, as a module of their own. */
declare module "*?fork" {
  export interface Fork {
    readonly set: boolean;
    readonly date: string | null;
    readonly height: number | null;
    readonly label: string;
    readonly text: string;
    readonly href: string;
    readonly points: readonly { readonly text: string; readonly links: readonly string[] }[];
  }
  export const checkedAt: string;
  export const fork: Fork | null;
}
