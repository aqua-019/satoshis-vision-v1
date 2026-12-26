/* The still: the tree on the last recorded day, as a picture for a wide stage and as one for a tall one. The day stands in the
   files' names, so a newer still is two files and nothing else. */

declare global {
  interface ImportMeta {
    glob(pattern: string, options: { eager: true; query: "?url"; import: "default" }): Record<string, string>;
  }
}

const FILES = import.meta.glob("./still/*.webp", { eager: true, query: "?url", import: "default" });
const DAY = Object.keys(FILES).map((name) => name.slice(8, 18)).sort().pop()!;

export const still = { day: DAY, wide: FILES[`./still/${DAY}-wide.webp`], tall: FILES[`./still/${DAY}-tall.webp`] };
