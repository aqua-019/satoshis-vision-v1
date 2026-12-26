/* What the app adds to the stage, as HTML: the buttons over it and the panels they open. */

import type { Facts } from "./facts.ts";
import { capital, esc, inWords } from "./words.ts";

export type Panel = "key" | "log" | "src" | "layers";
const NAMES: Record<Panel, [name: string, title: string]> = {
  key: ["Key", "How to read it"], log: ["Log", ""], src: ["Sources", "Sources and check-ins"], layers: ["Layers", "Layers"],
};
const CROSS = '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>';
const DOWN = '<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 1v7M2 5.5L5 8.5 8 5.5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';

export const topRow = (panels: Panel[]): string =>
  `<div class="t-top">${panels.map((p) => `<button class="t-btn" data-open="${p}" aria-expanded="false" aria-controls="t-${p}">${NAMES[p][0]}</button>`).join("")}<a class="t-btn" href="#record">Record${DOWN}</a></div>`;

const panel = (p: Panel, body: string): string =>
  `<section class="t-panel t-glass" id="t-${p}" aria-labelledby="t-${p}-name" hidden><div class="t-title"><h2 id="t-${p}-name">${NAMES[p][1]}</h2><button data-close="${p}" aria-label="Close: ${NAMES[p][0]}">${CROSS}</button></div>${body}</section>`;

export const keyPanel = (): string => panel("key", '<div class="t-scroll"></div>');
export const logPanel = (): string => panel("log", '<p class="note" hidden></p><ol class="t-log t-scroll"></ol>');

/** The checks and what they read. A group of sources is shown on the tree, or, without one that can move, in its table. */
export function sourcesPanel(F: Facts, living: boolean): string {
  const tasks = F.tasks.map(([name, time, what, , on]) => `<li${on ? "" : ' class="off"'}><b>${esc(time)}</b><span><b>${esc(name)}</b>${esc(what)}</span></li>`);
  const groups = F.groups.map((g) => {
    const words = `<span>${esc(g.name)}<small>${esc(g.sub)}</small></span><i>${g.kids.length}</i>`;
    return `<li>${living ? `<button data-go="g:${g.id}">${words}</button>` : `<a href="#roots-${g.id}">${words}</a>`}</li>`;
  });
  return panel("src", `<div class="t-scroll"><p class="note">${capital(inWords(F.tasks.length))} scheduled tasks read the sources below. The tree is drawn from what they wrote down.</p><ol class="t-tasks">${tasks.join("")}</ol><ul class="t-groups">${groups.join("")}</ul></div>`);
}
