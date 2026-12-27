/* Joins the living tree to all one can do with it: turn it, pick from it, let it grow, and go to a place on it from the log, from
   the sources and from the tables under it. */

import { openBoxes } from "./boxes.ts";
import type { View } from "./camera.ts";
import type { Clock } from "./clock.ts";
import type { Facts, Merges } from "./facts.ts";
import type { Shape } from "./geometry.ts";
import { takeInHand } from "./hands.ts";
import { openLabels, type Held } from "./labels.ts";
import { overTree, viewButton, viewPanel } from "./over.ts";
import { pause } from "./pause.ts";
import { openThings, type Thing } from "./pick.ts";
import { letItPlay } from "./play.ts";
import type { Hand } from "./rails.ts";
import { raiseTree, type Scene } from "./scene.ts";

/** How much of the tree one sees round a thing one goes to, in its units: so high and so wide. */
const ROUND: Record<Thing["ty"], [high: number, wide: number]> = {
  b: [70, 130], n: [70, 130], c: [60, 110], m: [60, 110], v: [60, 110], d: [50, 90], t: [60, 110], w: [150, 330], k: [110, 240], l: [260, 380], g: [360, 700], r: [120, 220], u: [200, 300], y: [200, 300],
};

export async function bringToLife({ gl, stage, layer, clock, F, M, hand, held, grow, say, end, signal }: {
  gl: WebGL2RenderingContext; stage: HTMLElement; layer: HTMLElement; clock: Clock; F: Facts; M: Merges; hand: Hand; held: Held;
  grow: (rho: number, pd: number) => Promise<Shape>; say: (text: string) => void; end: () => void; signal: AbortSignal;
}): Promise<{ begin: Scene["begin"]; goTo: (code: string, far: boolean) => void }> {
  const scene = await raiseTree({ gl, stage, clock, F, grow, end, signal }), { eye, on } = scene, $ = (s: string): HTMLElement => layer.querySelector<HTMLElement>(s)!;
  const rest = async (): Promise<void> => { await pause(); signal.throwIfAborted(); };
  await rest();

  /* ---------- what lies over it ---------- */
  const time = $(".t-time"), bar = $(".t-top"), before = new Set(layer.children);
  bar.insertAdjacentHTML("afterbegin", viewButton);
  bar.insertAdjacentHTML("afterend", viewPanel);
  time.insertAdjacentHTML("beforebegin", overTree);
  signal.addEventListener("abort", () => {
    for (const part of [...layer.children]) if (!before.has(part)) part.remove();
    $('[data-open="view"]').remove();
    held.pin = held.hover = null;
  });
  await rest();
  const things = openThings(F, scene.shape, scene.where, eye), boxes = openBoxes(F, M, scene.shape);
  await rest();
  const labels = openLabels({ scene, F, things, boxes, held, stage, layer, signal });
  await rest();
  const play = letItPlay({ scene, F, hand, panel: time, signal }), hit = $(".t-hit");

  /* ---------- the ways to a place ---------- */
  function pick(x: Thing | null): void {
    held.pin = x;
    held.hover = null;
    labels.renew();
    if (x) say(boxes.words(boxes.of(x, clock.T, 2)));
  }
  /** Goes near a thing and picks it. */
  function show(x: Thing): void {
    const at = things.at(x, clock.T);
    if (x.ty === "g") scene.go("roots");
    else if (at) {
      scene.view = "";
      eye.look(at, eye.fit(...ROUND[x.ty]), 700);
    }
    play.letGo();
    pick(x);
  }
  const goTo = (code: string, far: boolean): void => {
    if (far) {
      // Up from the tables. The one who comes with the keyboard goes on with it on the tree.
      for (const box of [document.scrollingElement, stage.closest("main")]) box?.scrollTo({ top: 0, behavior: "smooth" });
      hit.focus({ preventScroll: true });
    }
    if (code[0] === "D") {
      hand.rest();
      clock.settle(+code.slice(2));
      pick(null);
      scene.go("crown");
      return;
    }
    const [x, to] = things.named(code, clock.T);
    // From the log one stays on the day shown, if the thing stands there on it.
    if ((far || !things.at(x, clock.T)) && to !== clock.T) {
      hand.rest();
      clock.set(to);
    }
    show(x);
  };

  /* ---------- the rail and the panel for the view ---------- */
  const [nearer, farther] = layer.querySelectorAll<HTMLElement>("[data-zoom]"), read = $(".t-rail p"), stops = layer.querySelectorAll<HTMLElement>("[data-view]");
  let view = "";
  scene.after.push(labels.follow, () => {
    const by = `×${eye.near.toFixed(eye.near >= 9.95 ? 0 : 1)}`;
    if (read.textContent !== by) read.textContent = by;
    nearer.setAttribute("aria-disabled", String(eye.at.d <= eye.closest * 1.001));
    farther.setAttribute("aria-disabled", String(eye.at.d >= eye.farthest * 0.999));
    if (view !== scene.view) for (const b of stops) b.setAttribute("aria-pressed", String(b.dataset.view === scene.view));
    view = scene.view;
  });
  layer.addEventListener("click", (e) => {
    const { view: to, zoom, layer: name, to: state }: DOMStringMap = (e.target as Element).closest("button")?.dataset ?? {};
    if (to) {
      // Before the recorded season there is nothing there yet.
      if ((to === "crown" || to === "lab") && clock.T < F.sea0) {
        hand.rest();
        clock.set(F.now);
      }
      play.letGo();
      scene.go(to as View);
    } else if (zoom) {
      eye.zoom(+zoom, 220, held.pin && things.at(held.pin, clock.T));
      scene.view = "";
      play.letGo();
      scene.wake();
    } else if (name) {
      on[name as keyof typeof on] = state === "1";
      for (const b of layer.querySelectorAll<HTMLElement>(`[data-layer="${name}"]`)) b.setAttribute("aria-pressed", String(b.dataset.to === state));
      labels.renew();
    }
  }, { signal });

  takeInHand({ scene, F, things, held, labels, play, hand, hit, stage, show, pick, signal });
  return { begin: scene.begin, goTo };
}
