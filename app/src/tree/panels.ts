/* What the app adds to the stage, as HTML: the buttons over it and the panels they open. A living tree brings one more, the
   panel for the view (./over.ts). */

import type { Facts } from "./facts.ts";
import { capital, esc, inWords } from "./words.ts";

const CROSS = '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>';
const DOWN = '<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 1v7M2 5.5L5 8.5 8 5.5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';

export const panelButton = (id: string, name: string): string => `<button class="t-btn" data-open="${id}" aria-expanded="false" aria-controls="t-${id}">${name}</button>`;
/** `body` is scrolled where it is too long. */
export const panel = (id: string, name: string, title: string, body: string, before = ""): string =>
  `<section class="t-panel t-glass" id="t-${id}" aria-labelledby="t-${id}-name" hidden><div class="t-title"><h2 id="t-${id}-name">${title}</h2><button data-close="${id}" aria-label="Close: ${name}">${CROSS}</button></div>${before}<div class="t-scroll">${body}</div></section>`;

export function panelsOf(F: Facts): string {
  const tasks = F.tasks.map(([name, time, what, , on]) => `<li${on ? "" : ' class="off"'}><b>${esc(time)}</b><span><b>${esc(name)}</b>${esc(what)}</span></li>`);
  return `<div class="t-top">${panelButton("key", "Key")}${panelButton("log", "Log")}${panelButton("src", "Sources")}<a class="t-btn" href="#record">Record${DOWN}</a></div>${
    panel("key", "Key", "How to read it", "")}${
    panel("log", "Log", "", '<ol class="t-log"></ol>', '<p class="note" hidden></p>')}${
    panel("src", "Sources", "Sources and check-ins", `<p class="note">${capital(inWords(F.tasks.length))} scheduled tasks read the sources below. The tree is drawn from what they wrote down.</p><ol class="t-tasks">${tasks.join("")}</ol><ul class="t-groups">${groups(F, false)}</ul>`)}`;
}
/** The groups of sources. One is shown on a living tree, or, where there is none, in its table. */
export const groups = (F: Facts, living: boolean): string => F.groups.map((g) => {
  const words = `<span>${esc(g.name)}<small>${esc(g.sub)}</small></span><i>${g.kids.length}</i>`;
  return `<li>${living ? `<button data-go="g:${g.id}">${words}</button>` : `<a href="#roots-${g.id}">${words}</a>`}</li>`;
}).join("");
