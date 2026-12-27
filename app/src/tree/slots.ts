/* The places of the page that hold words from the record, and what stands in them in the static page. The prerenderer
   fills this from the record (src/entry-ssr.tsx) and renders the page. In a browser it stays empty: there the words are in
   the document already, or the worker sends them. */

/** `twelve` is the table of the years. */
export type Words = Record<"years" | "now" | "merges" | "real" | "stats" | "days" | "twelve" | "limbs" | "roots" | "foot", string>;

export const standing: Partial<Words> = {};
