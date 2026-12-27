/* What lies over a living tree, as HTML: the rail at its side, the panel for the view, what takes the pointer and the keys, and
   the lines, names and boxes that stand on it. */

import { VIEWS } from "./camera.ts";
import { panel, panelButton } from "./panels.ts";

const places = Object.entries(VIEWS).map(([view, name]) => `<button data-view="${view}" aria-pressed="false">${name}</button>`).join("");
/** What can be switched off, by its name in the scene. */
const LAYERS = { room: "Room ahead", talk: "Chat motes", boxes: "Boxes on the tree", light: "Moving light" };
const layers = Object.entries(LAYERS).map(([name, words]) => `<span class="t-lab" id="t-on-${name}">${words}</span><div class="t-seg" role="group" aria-labelledby="t-on-${name}">${
  [["On", 1], ["Off", 0]].map(([word, on]) => `<button data-layer="${name}" data-to="${on}" aria-pressed="${!!on}">${word}</button>`).join("")}</div>`).join("");

export const viewButton = panelButton("view", "View");
/** On a narrow stage the places are here, because its rail has no room for them. */
export const viewPanel = panel("view", "View", "What is shown", `<div class="t-places"><span class="t-lab" id="t-goto">Go to</span><div class="t-seg" role="group" aria-labelledby="t-goto">${places}</div></div><div class="t-layers">${layers}</div>`);

const KEYS: [keys: string, does: string][] = [
  ["← →", "a day"], ["Shift ← →", "a week"], ["Space", "play"], ["+ −", "zoom"], ["A D W S", "turn"], ["Shift A D W S", "slide"], ["L T R M", "next limb, twig, root, motes"], ["0", "whole tree"], ["Esc", "let go"],
];
export const overTree = `<div class="t-hit" role="application" tabindex="0" aria-label="The Monero tree in three dimensions" aria-describedby="t-keys"></div>
<p class="t-keys t-glass" id="t-keys">${KEYS.map(([keys, does]) => `<span><b>${keys}</b> ${does}</span>`).join(" ")}</p>
<svg class="t-leads" aria-hidden="true"><path/><path/></svg><div class="t-labels" aria-hidden="true"></div><div class="t-pin"></div>
<div class="t-rail t-glass" role="group" aria-label="Zoom and places"><button data-zoom="1.6" aria-label="Zoom in">+</button><div class="t-stops">${places}</div><button data-zoom="0.625" aria-label="Zoom out">−</button><p aria-hidden="true">×1.0</p></div>`;
