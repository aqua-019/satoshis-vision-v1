/* The still: the tree on the last recorded day, as a picture for a wide stage and as one for a tall one. The day stands in the
   files' names, so a newer still is two files and nothing else. */

const FILES = import.meta.glob<string>("./still/*.webp", { eager: true, query: "?url", import: "default" });
const DAY = Object.keys(FILES).map((name) => name.slice(8, 18)).sort().pop()!;

export const still = { day: DAY, wide: FILES[`./still/${DAY}-wide.webp`], tall: FILES[`./still/${DAY}-tall.webp`] };
