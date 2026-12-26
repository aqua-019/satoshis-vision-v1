/* What the page can do beyond its words. It stands in a layer of its own over the still, and the page's own markup stays as it
   came. The record and everything that takes long to make is the worker's (./tree.worker.ts). */

import type { Facts, Merges } from "./facts.ts";
import { logOf, logRows } from "./log.ts";
import { keyPanel, logPanel, sourcesPanel, topRow, type Panel } from "./panels.ts";
import { toPlace } from "./place.ts";
import type { Words } from "./slots.ts";
import type { Answer, Answers, Question } from "./tree.worker.ts";

/** Lets the page answer its reader between two pieces of work. */
const pause = (): Promise<void> => new Promise((go) => setTimeout(go));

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

export function start(stage: HTMLElement): () => void {
  const gone = new AbortController();
  run(stage, gone.signal).catch((e: unknown) => {
    if (!gone.signal.aborted) console.warn("The Tree:", e);
  });
  return () => gone.abort();
}

async function run(stage: HTMLElement, signal: AbortSignal): Promise<void> {
  const page = stage.parentElement!, record = page.querySelector<HTMLElement>("#record")!;
  const ask = askWorker(signal);
  const layer = document.createElement("div");
  signal.addEventListener("abort", () => layer.remove());

  let F: Facts, M: Merges;
  try {
    [F, M] = [await ask("facts"), await ask("merges")];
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
  const panels: Panel[] = ["key", "log", "src"];
  layer.innerHTML = topRow(panels) + logPanel() + keyPanel() + sourcesPanel(F, false);
  stage.append(layer);
  stage.dataset.app = "still";
  const at = (selector: string): HTMLElement => layer.querySelector<HTMLElement>(selector)!;
  const narrow = (): boolean => stage.clientWidth <= 820;

  function writeLog(): void {
    const { head, note, rows } = logOf(F, M, F.now), said = at("#t-log .note");
    at("#t-log-name").innerHTML = head;
    said.hidden = !note;
    said.textContent = note;
    at(".t-log").innerHTML = logRows(rows, false);
  }
  /** On a wide stage the key stays beside one other panel. On a narrow one there is one panel at a time. */
  function toggle(id: Panel, open: boolean): void {
    if (open) {
      for (const other of panels) if (other !== id && !at(`#t-${other}`).hidden && (narrow() || (id !== "key" && other !== "key"))) toggle(other, false);
      if (id === "log") writeLog();
      if (id === "key") at("#t-key .t-scroll").replaceChildren(...[".t-key", ".t-real"].map((s) => record.querySelector(s)!.cloneNode(true)));
    }
    at(`#t-${id}`).hidden = !open;
    at(`[data-open="${id}"]`).setAttribute("aria-expanded", String(open));
  }
  layer.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-open], [data-close]");
    if (!button) return;
    const { open, close } = button.dataset as { open?: Panel; close?: Panel };
    if (open) toggle(open, at(`#t-${open}`).hidden);
    else if (close) {
      toggle(close, false);
      at(`[data-open="${close}"]`).focus();
    }
  }, { signal });
  if (stage.clientWidth >= 1700) {
    toggle("log", true);
    if (stage.clientHeight >= 900) toggle("key", true);
  }
}
