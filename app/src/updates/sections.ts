/**
 * updates/sections.ts — the sections the page has, in their order: what the strip at its top names, and what a stage or a
 * number can lead to. A section that comes gets its line here.
 */

export const SECTIONS: readonly (readonly [id: string, name: string])[] = [
  ["status", "Status"],
  ["when", "When"],
  ["story", "Story"],
  ["decisions", "Decisions"],
  ["changes", "Changes"],
  ["curves", "Curves"],
  ["work", "The work"],
  ["sources", "Sources"],
];

/** The name of a section, if the page has it. */
export const sectionOf = (id: string) => SECTIONS.find(([known]) => known === id)?.[1];
