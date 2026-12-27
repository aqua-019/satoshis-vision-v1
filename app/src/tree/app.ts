/* What the page can do beyond its words. It stands in a layer of its own over the still, and the page's own markup stays as it
   came. The record and everything that takes long to make is the worker's (./tree.worker.ts), and the living tree has a script of
   its own (./life.ts), which is only asked for where the tree can live. */

import { readReducedMotion } from "../design/useReducedMotion.ts";
import { startClock } from "./clock.ts";
import type { Facts, Merges } from "./facts.ts";
import { followDay } from "./follow.ts";
import type { Held } from "./labels.ts";
import { groups, panelsOf } from "./panels.ts";
import { pause } from "./pause.ts";
import { toPlace } from "./place.ts";
import { openRails, timePanel, type Hand } from "./rails.ts";
import { standing, type Words } from "./slots.ts";
import type { Answer, Answers, Question } from "./tree.worker.ts";

/** A question to the worker is a promise of its answer. */
function askWorker(signal: AbortSignal) {
  const worker = new Worker(new URL("./tree.worker.ts", import.meta.url), { type: "module" });
  const open = new Map<number, { yes: (answer: never) => void; no: (e: Error) => void }>();
  let last = 0;
  worker.onmessage = ({ data: [id, answer, failed] }: MessageEvent<Answer>) => {
    const { yes, no } = open.get(id)!;
    open.delete(id);
    if (failed === undefined) yes(answer as never);
    else no(new Error(failed));
  };
  worker.onerror = () => {
    for (const { no } of open.values()) no(new Error("the worker did not start"));
    open.clear();
  };
  signal.addEventListener("abort", () => worker.terminate());
  return <K extends keyof Answers>(want: K, ...details: number[]): Promise<Answers[K]> => new Promise((yes, no) => {
    open.set(++last, { yes, no });
    worker.postMessage([last, want, ...details] satisfies Question);
  });
}

/** A tree lives only where motion is welcome and data is not saved. */
const mayLive = (): boolean => !readReducedMotion() && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData && "WebGL2RenderingContext" in window;

/** What it is drawn on. There is none without a graphics card, where the browser says so: a tree that the processor draws would take
 *  up to two seconds a frame. Not every browser does, and ./scene.ts ends such a tree. */
function openCanvas(): WebGL2RenderingContext | null {
  const canvas = document.createElement("canvas");
  canvas.className = "t-gl";
  canvas.setAttribute("aria-hidden", "true");
  return canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: !window.__XMR_TREE__ });
}

export interface App {
  stop(): void;
  /** Motion is no longer welcome: from now on the still stands there. */
  rest(): void;
}
export function start(stage: HTMLElement): App {
  const gone = new AbortController(), life = new AbortController();
  gone.signal.addEventListener("abort", () => life.abort());
  run(stage, gone.signal, life).catch((e: unknown) => {
    if (!gone.signal.aborted) console.warn("The Tree:", e);
  });
  return { stop: () => gone.abort(), rest: () => life.abort() };
}

async function run(stage: HTMLElement, signal: AbortSignal, life: AbortController): Promise<void> {
  const page = stage.parentElement!, record = page.querySelector<HTMLElement>("#record")!;
  const ask = askWorker(signal);
  const layer = document.createElement("div");
  signal.addEventListener("abort", () => layer.remove());

  let F: Facts, M: Merges;
  try {
    [F, M] = [await ask("facts"), await ask("merges")];
    await pause();
  } catch (e) {
    // The static page has its words. A reader who came from another page has none yet, and gets them from the static page.
    for (const said of page.querySelectorAll(".t-wait")) said.innerHTML = 'The record could not be read. <a href="/future/tree">Load the page again</a>';
    throw e;
  }
  if (signal.aborted) return;

  /* ---------- the words ---------- */
  if (record.querySelector<HTMLTimeElement>(".t-foot time")?.dateTime !== F.readAt) {
    const words = await ask("words");
    for (const slot of page.querySelectorAll<HTMLElement>("[data-slot]")) {
      if (signal.aborted) return;
      const [first, ...more] = words[slot.dataset.slot as keyof Words];
      slot.innerHTML = first;
      for (const part of more) {
        slot.insertAdjacentHTML("beforeend", part);
        await pause();
      }
    }
    toPlace(location.hash);
  }
  // Who comes back has the words at once, and with them the place that was read. Those under the title follow the day shown: they are kept as they began.
  const slots = [...page.querySelectorAll<HTMLElement>("[data-slot]")], now = slots.find((slot) => slot.dataset.slot === "now")!.innerHTML;
  signal.addEventListener("abort", () => {
    for (const slot of slots) standing[slot.dataset.slot as keyof Words] = slot.innerHTML;
    standing.now = now;
  });

  /** A year's merges come when its fold is opened. */
  async function showMerges(fold: HTMLElement): Promise<void> {
    if (fold.dataset.full) return;
    fold.dataset.full = "yes";
    for (const [month, html] of await ask("year", +fold.dataset.year!)) {
      const at = fold.querySelector(`[data-month="${month}"] .bd`);
      if (at) at.innerHTML = html;
      await pause();
    }
  }
  const openFolds = (): void => record.querySelectorAll<HTMLElement>("[data-year][open]").forEach((fold) => void showMerges(fold));
  record.addEventListener("toggle", openFolds, { capture: true, signal });
  openFolds();

  /* ---------- the panels ---------- */
  const at = (selector: string): HTMLElement => layer.querySelector<HTMLElement>(selector)!;
  layer.innerHTML = `<div class="t-free"></div>${panelsOf(F)}`;
  await pause();
  layer.insertAdjacentHTML("beforeend", `${timePanel(F)}<p class="t-sr" aria-live="polite"></p>`);
  await pause();
  if (signal.aborted) return;
  stage.dataset.app = mayLive() && !life.signal.aborted ? "soon" : "still";
  stage.append(layer);
  const isOpen = (id: string): boolean => !at(`#t-${id}`).hidden, narrow = (): boolean => stage.clientWidth <= 820;
  const all = (): string[] => [...layer.querySelectorAll(".t-panel")].map((p) => p.id.slice(2));
  /* How much of the stage's end is the time panel's, and how much of its top lies under the site's bar for missing data, which is as
     high as its text is long: the panels keep clear of both. */
  const measure = (): void => {
    const bar = document.querySelector<HTMLElement>(".degraded-banner");
    layer.style.setProperty("--tb", `${stage.clientHeight - at(".t-time").offsetTop + 8}px`);
    if (narrow()) for (const id of all().filter(isOpen).slice(0, -1)) toggle(id, false); // it was wide before
    if (!bar) return;
    sizes.observe(bar);
    for (const part of [stage, page.querySelector<HTMLElement>(".t-bar")!]) part.style.setProperty("--degraded-h", `${bar.offsetHeight}px`);
  };
  let soon = 0;
  const sizes = new ResizeObserver(() => { // it changes the size of what is observed, so not at once
    clearTimeout(soon);
    soon = window.setTimeout(measure);
  });
  measure();
  for (const part of [stage, at(".t-time"), at(".t-free")]) sizes.observe(part); // `t-free` changes when that bar comes or goes
  signal.addEventListener("abort", () => {
    sizes.disconnect();
    clearTimeout(soon);
  });
  await pause();

  const clock = startClock(F, signal), held: Held = { pin: null, hover: null, touched: false };
  const hand: Hand = { by: (days) => clock.settle(Math.min(Math.max(clock.day + days, 0), F.fut - 2)), rest() {} };
  openRails(at(".t-time"), F, clock, hand, signal);
  const day = followDay({ F, M, page, layer, clock, signal });

  /** On a wide stage the key stays beside one other panel. On a narrow one there is one panel at a time. */
  function toggle(id: string, open: boolean): void {
    if (open) {
      for (const other of all()) if (other !== id && isOpen(other) && (narrow() || (id !== "key" && other !== "key"))) toggle(other, false);
      if (id === "key") at("#t-key .t-scroll").replaceChildren(...[".t-key", ".t-real"].map((s) => record.querySelector(s)!.cloneNode(true)));
    }
    at(`#t-${id}`).hidden = !open;
    at(`[data-open="${id}"]`).setAttribute("aria-expanded", String(open));
    if (open && id === "log") day.writeLog();
  }
  let tree: { goTo(code: string, far: boolean): void } | null = null;
  page.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-open], [data-close], [data-go]"), { open, close, go } = button?.dataset ?? {};
    if (open) toggle(open, !isOpen(open));
    else if (close) {
      toggle(close, false);
      at(`[data-open="${close}"]`).focus();
    } else if (go && tree) {
      const far = record.contains(button);
      if (narrow() && !far) for (const id of all()) toggle(id, false); // they hide the tree there
      tree.goTo(go, far);
    }
  }, { signal });
  // Escape closes the panel one is in, then lets go of what is picked (./hands.ts), and then closes the other panels.
  stage.addEventListener("keydown", (e) => {
    const inside = (e.target as Element).closest(".t-panel")?.id.slice(2), open = inside ? [inside] : held.pin ? [] : all().filter(isOpen);
    if (e.key !== "Escape" || !open.length) return;
    for (const id of open) toggle(id, false);
    if (inside) at(`[data-open="${inside}"]`).focus();
    e.preventDefault();
  }, { signal });
  if (stage.clientWidth >= 1700) {
    toggle("log", true);
    if (stage.clientHeight >= 900) toggle("key", true);
  }

  /* ---------- the living tree ---------- */
  await pause();
  const gl = life.signal.aborted || stage.dataset.app !== "soon" ? null : openCanvas();
  if (!gl) {
    stage.dataset.app = "still";
    return;
  }
  const canvas = gl.canvas as HTMLCanvasElement, end = (): void => life.abort();
  life.signal.addEventListener("abort", () => {
    tree = null;
    stage.dataset.app = "still";
    record.removeAttribute("data-lives");
    if (!gl.isContextLost()) gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
    at(".t-groups").innerHTML = groups(F, false);
    day.live(false);
  });
  // A lost context does not come back during this visit: the still stands in for it.
  canvas.addEventListener("webglcontextlost", end);
  try {
    await pause();
    performance.mark("tree:start");
    const { bringToLife } = await import("./life.ts");
    await pause();
    layer.prepend(canvas);
    const { begin, goTo } = await bringToLife({ gl, stage, layer, clock, F, M, hand, held, grow: (rho, pd) => ask("grow", rho, pd), say: day.say, end, signal: life.signal });
    begin(() => {
      performance.measure("tree", "tree:start");
      void pause().then(async () => {
        if (life.signal.aborted) return;
        stage.dataset.app = "scene";
        tree = { goTo };
        at(".t-groups").innerHTML = groups(F, true);
        day.live(true);
        await pause(200);
        // Thousands of elements hear of this, so it waits until the first words stand on the tree.
        if (!life.signal.aborted) record.setAttribute("data-lives", "");
      });
    });
  } catch (e) {
    if (life.signal.aborted) return;
    end();
    throw e;
  }
}
