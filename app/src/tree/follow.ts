/* What follows the day shown: the words under the title, the log, the tables under the tree, and what is read out. */

import type { Clock } from "./clock.ts";
import { grown, type Facts, type Merges } from "./facts.ts";
import { logOf, logRows } from "./log.ts";
import { dateText, monthOf, yearOf } from "./time.ts";
import { dayHead, kindOf } from "./words.ts";

/** The log is not written more often than this, in ms: nobody could read it. */
const LOG_MS = 200;
/** So long after its last change the day counts as chosen: then the tables mark it, and it is read out. */
const SETTLED_MS = 250, SAID_MS = 500;

export function followDay({ F, M, page, layer, clock, signal }: { F: Facts; M: Merges; page: HTMLElement; layer: HTMLElement; clock: Clock; signal: AbortSignal }) {
  const $ = <E extends HTMLElement>(from: HTMLElement, s: string): E | null => from.querySelector<E>(s);
  const head = $(page, '[data-slot="now"]')!, record = $(page, "#record")!, log = $(layer, "#t-log")!, live = $(layer, "[aria-live]")!;
  let living = false;

  /* ---------- the log ---------- */
  let written = "", next = 0, last = -LOG_MS;
  function writeLog(): void {
    next = 0;
    const { T } = clock, key = `${living} ${kindOf(F, T) === "git" ? `month ${monthOf(T)}` : clock.day}`;
    if (log.hidden || key === written) return;
    [written, last] = [key, performance.now()];
    const { head: name, note, rows } = logOf(F, M, T), said = $(log, ".note")!, list = $(log, ".t-log")!;
    $(log, "h2")!.innerHTML = name;
    said.hidden = !note;
    said.textContent = note;
    list.innerHTML = logRows(rows, living);
    list.closest(".t-scroll")!.scrollTop = 0;
  }

  /* ---------- the tables ---------- */
  /** The month that was opened here, and not by the reader. */
  let opened: HTMLDetailsElement | null = null;
  function markTables(): void {
    // Time may have stopped anywhere in the day. The tables say the same of all of it.
    const { day } = clock, T = clock.at(day), band = $(record, `[data-day="${day}"]`), fold = band?.closest("details") ?? null;
    record.querySelectorAll("[aria-current]").forEach((old) => old.removeAttribute("aria-current"));
    band?.setAttribute("aria-current", "date");
    if (opened && opened !== fold) {
      opened.open = false;
      opened = null;
    }
    if (fold && !fold.open) (opened = fold).open = true;
    for (const year of record.querySelectorAll<HTMLElement>("[data-year]")) year.toggleAttribute("data-on", +year.dataset.year! === yearOf(T));
    for (const on of record.querySelectorAll("[data-on]:not([data-year])")) on.textContent = `${dateText(T)}${kindOf(F, T) === "model" ? " · MODEL" : ""}`;
    for (const row of record.querySelectorAll<HTMLElement>("[data-limb]")) {
      const L = F.limbs.find((x) => x.id === row.dataset.limb)!;
      row.toggleAttribute("data-yet", day < Math.floor(L.born));
      $(row, "td span")!.textContent = String(Math.round(grown(L, Math.min(T, L.stop))));
    }
  }

  /* ---------- and all of it ---------- */
  let marks = 0, says = 0;
  const say = (text: string): void => {
    clearTimeout(says);
    live.textContent = text;
  };
  let first = true;
  clock.follow((T, turned) => {
    if (turned && !first) {
      head.innerHTML = dayHead(F, T);
      next ||= window.setTimeout(writeLog, Math.max(0, last + LOG_MS - performance.now()));
    }
    clearTimeout(marks);
    clearTimeout(says);
    marks = window.setTimeout(markTables, SETTLED_MS);
    // A rail that has the focus reads out its day by itself.
    if (!first) says = window.setTimeout(() => { if (document.activeElement?.getAttribute("role") !== "slider") say(`${dateText(T)}, ${$(head, ".t-chip")!.textContent}`); }, SAID_MS);
    first = false;
  }, signal);
  signal.addEventListener("abort", () => [next, marks, says].forEach(clearTimeout));

  return {
    writeLog, say,
    /** With a living tree an entry of the log leads to its place on it, and without one to its source. */
    live(on: boolean): void {
      living = on;
      writeLog();
    },
  };
}
