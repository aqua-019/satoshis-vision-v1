/**
 * updates/sections.ts — the sections the page has, in their order: what the strip at its top names, and what a stage or a
 * number can lead to. A section that comes gets its line here.
 */

export const SECTIONS: readonly (readonly [id: string, name: string])[] = [
  ["status", "Status"],
  ["when", "When"],
  ["story", "Story"],
  ["decisions", "Decisions"],
];

export const isSection = (id: string) => SECTIONS.some(([known]) => known === id);
