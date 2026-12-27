/* The time panel: the buttons for the day and two rails, one for the whole history and one for the recorded season. It works
   without the living tree, too: then it moves the log and the tables. What lets time run by itself is ./play.ts's. */

import type { Clock } from "./clock.ts";
import type { Facts } from "./facts.ts";
import { clamp, dateText, monthOf, MONTHS, monthStart, yearOf, yearOfMonth, yearStart } from "./time.ts";
import { kindOf, spanText } from "./words.ts";

/** Who moves the day. The living tree puts its own ways in, which take their time. */
export interface Hand {
  /** Goes on, or back, by so many days. */
  by(days: number): void;
  /** Somebody takes the day in hand: what runs by itself stops. */
  rest(): void;
}

/** Days for one press of a key, by its name. */
export const KEYS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, PageDown: -30, PageUp: 30 };

const icon = (d: string, line = ""): string => `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${d}"${line}/></svg>`;
export const PLAY = "M2 1l9 5-9 5z", PAUSE = "M2 1h3v10H2zM7 1h3v10H7z";
/** The speeds: days in each second, as they are called and as they are read out. Without one the tree finds its own. */
const SPEEDS: [days: number, name: string, said: string][] = [
  [0, "Auto", "Auto: its own speed"], [1, "1 d", "1 d: one day"], [7, "1 w", "1 w: one week"], [30.44, "1 mo", "1 mo: one month"], [365.25, "1 y", "1 y: one year"],
];

/* ---------- the rails' pictures, 100 high ---------- */
const bar = (x: number, y: number, w: number, h: number): string => `M${x.toFixed(2)} ${y.toFixed(1)}h${w.toFixed(2)}v${h.toFixed(1)}h${(-w).toFixed(2)}z`;
const ink = (bars: string[], color: string, opacity: number): string => `<path d="${bars.join("")}" fill="${color}" opacity="${opacity}"/>`;
const chart = (width: number, inks: string[]): string => `<svg viewBox="0 0 ${width} 100" preserveAspectRatio="none" aria-hidden="true">${inks.join("")}</svg>`;

/** Commits a month, the merges among them, the years and the network upgrades. */
function history(F: Facts): string {
  const x = (t: number): number => (t / F.fut) * 1000, most = Math.max(...F.mC), w = x(30.4 * 0.82), commits: string[] = [], merges: string[] = [], years: string[] = [];
  F.mC.forEach((n, i) => {
    if (!n) return;
    const h = (n / most) * 78, m = (F.mM[i] / most) * 78;
    commits.push(bar(x(monthStart(i)), 100 - h, w, h - m));
    merges.push(bar(x(monthStart(i)), 100 - m, w, m));
  });
  for (let y = yearOf(0) + 1; y < F.nowYear + 4; y++) years.push(bar(x(yearStart(y)), 0, 0.7, 100));
  return chart(1000, [ink(commits, "#2BD673", 0.8), ink(merges, "#FF6600", 0.9), ink(years, "#F5EFE6", 0.14), ink(F.upgrades.map((u) => bar(x(u.tt), 0, 1.2, 26)), "#FFD173", 0.9)]);
}

/** Messages a day, and over them what was merged, committed straight and opened. Then the months and the statements. */
function season(F: Facts, starts: number[]): string {
  const talk = Math.max(1, ...F.days.map((d) => d.msg)), work = Math.max(1, ...F.days.map((d) => d.mg + d.dc + d.op));
  const messages: string[] = [], [merged, direct, opened] = [[], [], []] as string[][];
  F.days.forEach((d, i) => {
    if (d.msg) messages.push(bar(i + 0.08, 100 - Math.sqrt(d.msg / talk) * 92, 0.84, Math.sqrt(d.msg / talk) * 92));
    let y = 100;
    for (const [n, to] of [[d.mg, merged], [d.dc, direct], [d.op, opened]] as const) {
      const h = (n / work) * 62;
      if (n) to.push(bar(i + 0.26, (y -= h), 0.48, h));
    }
  });
  return chart(F.seaDays, [
    ink(messages, "#8FC8FF", 0.34), ink(merged, "#FF6600", 0.95), ink(direct, "#2BD673", 0.95), ink(opened, "#8CFFB8", 0.95),
    ink(starts.slice(1).map((t) => bar(t - F.sea0, 0, 0.1, 100)), "#F5EFE6", 0.16), ink(F.out.map((o) => bar(o.tt - F.sea0, 0, 0.16, 30)), "#CFC4FF", 0.9),
  ]);
}

const share = (part: number): string => `${(part * 100).toFixed(3)}%`;

/** The years under the first rail. A narrow panel has room for every second one. */
const yearMarks = (F: Facts): string => Array.from({ length: F.nowYear + 4 - yearOf(0) }, (_, i) => {
  const y = yearOf(0) + i, names = `${y % 2 ? "t-more" : ""}${y > F.nowYear ? " fut" : ""}`.trim();
  return `<span${names && ` class="${names}"`} style="left:${share(Math.max(0, yearStart(y)) / F.fut)}">${y}</span>`;
}).join("");

/** The months under the second rail, as many as there is room for, and the day of the last check. */
function monthMarks(F: Facts, starts: number[]): string {
  const WIDE = 1300, sized = (text: string): number => text.length * 8 + 6, at = (t: number): number => ((t - F.sea0) / F.seaDays) * WIDE;
  const check = [dateText(F.now, false), " · last check-in"], room = sized(check.join("")), left = at(F.now) + room > WIDE, from = at(F.now) - (left ? room : 0);
  const marks = starts.map((t, i): string => {
    const month = MONTHS[(monthOf(t) + 3) % 12], text = i === 0 || month === "Jan" ? `${month} ${yearOfMonth(monthOf(t))}` : month;
    if (i % Math.ceil(starts.length / 16)) return "";
    const under = at(t) + sized(text) > from && at(t) < from + room;
    return `<span class="${under ? "t-under" : ""}${i % Math.ceil(starts.length / 5) ? " t-more" : ""}" style="left:${share((t - F.sea0) / F.seaDays)}">${text}</span>`;
  });
  return `${marks.join("")}<span class="t-check${left ? " t-left" : ""}" style="left:${share((F.now - F.sea0) / F.seaDays)}">${check[0]}<i>${check[1]}</i></span>`;
}

const rail = (name: "era" | "sea", picture: string, about: string, ahead: string, from: number, marks: string, label: string, [min, max]: [number, number], more = ""): string =>
  `<div class="t-track" data-rail="${name}">${picture}<div class="t-fill"></div><p>${about}</p>${more}<div class="t-ahead" style="left:${share(from)}"><p>${ahead}</p></div><div class="t-thumb" role="slider" tabindex="0" aria-label="${label}" aria-valuemin="${min}" aria-valuemax="${max}"></div></div><div class="t-axis" data-axis="${name}" aria-hidden="true">${marks}</div>`;

/** Its buttons marked t-alive need a tree that can move. They wait for it, and go where there is none. */
export function timePanel(F: Facts): string {
  const starts = Array.from({ length: monthOf(F.sea0 + F.seaDays - 1) - monthOf(F.sea0) + 1 }, (_, i) => Math.max(F.sea0, monthStart(monthOf(F.sea0) + i)));
  const speeds = SPEEDS.map(([days, name, said]) => `<button data-speed="${days}" aria-label="${said}" aria-pressed="${!days}" disabled>${name}</button>`).join("");
  return `<section class="t-time t-glass" aria-label="Time"><div class="t-row">
<button class="t-tb t-grow t-alive" data-time="grow" aria-pressed="false" disabled>${icon("M6 11V5M6 5C6 2 4 1 1 1c0 3 2 4 5 4zM6 7c0-2 2-3 5-3 0 2-2 3-5 3z", ' fill="none" stroke="currentColor" stroke-width="1.3"')}<span>Grow<i> from ${yearOf(0)}</i></span></button>
<button class="t-tb t-alive" data-time="back" aria-pressed="false" aria-label="Rewind: play backwards" disabled>${icon("M6 1v10L0 6zM12 1v10L6 6z")}</button>
<button class="t-tb" data-step="-1" aria-label="Back one day">${icon("M9 1v10L2 6z")}<i>Day</i></button>
<button class="t-tb t-play t-alive" data-time="play" disabled>${icon(PLAY)}<span>Play</span></button>
<button class="t-tb" data-step="1" aria-label="Forward one day"><i>Day</i>${icon("M3 1v10l7-5z")}</button>
<button class="t-tb" data-latest title="The last recorded day">Latest</button>
<span class="t-lab t-alive" id="t-each">Each second</span><div class="t-seg t-alive" role="group" aria-labelledby="t-each">${speeds}</div>
<span class="t-hint t-alive">drag turns · shift-drag slides · ← → one day · space plays</span></div>${
    rail("era", history(F), "Git history · commits a month", "Room<i> ahead</i>", F.now / F.fut, yearMarks(F), `Date shown, ${yearOf(0)} to ${F.nowYear + 3}`, [0, F.fut - 2],
      `<div class="t-win" style="left:${share(F.sea0 / F.fut)};width:${share((F.now - F.sea0) / F.fut)}"></div>`)}${
    rail("sea", season(F, starts), "The recorded season · merges and messages a day", "<i>Not yet read</i>", (F.now - F.sea0) / F.seaDays, monthMarks(F, starts),
      `Day shown, ${spanText(F.sea0, F.sea0 + F.seaDays - 1)}`, [1, F.seaDays])}</section>`;
}

/** Joins the panel to the clock. */
export function openRails(panel: HTMLElement, F: Facts, clock: Clock, hand: Hand, signal: AbortSignal): void {
  const $ = (s: string): HTMLElement => panel.querySelector<HTMLElement>(s)!, [back, on] = [$('[data-step="-1"]'), $('[data-step="1"]')] as HTMLButtonElement[];
  const era = $('[data-rail="era"]'), sea = $('[data-rail="sea"]'), ends = F.sea0 + F.seaDays, last = F.fut - 2;
  const part = (track: HTMLElement, name: string): HTMLElement => track.querySelector<HTMLElement>(name)!;
  const thumbs = { era: part(era, ".t-thumb"), sea: part(sea, ".t-thumb") }, fills = { era: part(era, ".t-fill"), sea: part(sea, ".t-fill") };

  clock.follow((T, turned) => {
    const inSeason = clamp((T - F.sea0) / F.seaDays, 0, 1);
    thumbs.era.style.left = share(T / F.fut);
    fills.era.style.width = share(Math.min(T, F.now) / F.fut);
    thumbs.sea.style.left = share(inSeason);
    fills.sea.style.width = share(clamp((Math.min(T, F.now) - F.sea0) / F.seaDays, 0, 1));
    thumbs.sea.classList.toggle("off", T < F.sea0 || T >= ends);
    // A button that somebody has just pressed stays one, or the keyboard would lose its place.
    back.setAttribute("aria-disabled", String(T <= 0));
    on.setAttribute("aria-disabled", String(T >= last));
    if (!turned) return;
    const said = `${dateText(T)}, ${{ git: "git history", rec: "recorded day", model: "MODEL" }[kindOf(F, T)]}`;
    thumbs.era.setAttribute("aria-valuenow", String(Math.min(clock.day, last)));
    thumbs.sea.setAttribute("aria-valuenow", String(clamp(clock.day - F.sea0 + 1, 1, F.seaDays)));
    for (const thumb of [thumbs.era, thumbs.sea]) thumb.setAttribute("aria-valuetext", said);
  }, signal);

  panel.addEventListener("click", (e) => {
    const { step, latest }: DOMStringMap = (e.target as Element).closest("button")?.dataset ?? {};
    if (latest !== undefined) {
      hand.rest();
      clock.set(F.now);
    } else if (step && (+step < 0 ? clock.T > 0 : clock.T < last)) hand.by(+step);
  }, { signal });

  /* A rail is taken anywhere along it. A finger that goes up or down it scrolls the page, and leaves the day as it is. */
  for (const [track, thumb, at] of [[era, thumbs.era, (f) => f * last], [sea, thumbs.sea, (f) => F.sea0 + f * F.seaDays]] as [HTMLElement, HTMLElement, (f: number) => number][]) {
    let from: number | null = null, moved = false;
    const take = (e: PointerEvent): void => {
      const { left, width } = track.getBoundingClientRect();
      moved = true;
      hand.rest();
      clock.set(at(clamp((e.clientX - left) / width, 0, 1)));
    };
    track.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      track.setPointerCapture(e.pointerId);
      [from, moved] = [e.clientX, false];
      if (e.pointerType === "mouse") take(e);
      thumb.focus({ preventScroll: true });
      e.preventDefault(); // the focus is on the thumb, and stays there
    }, { signal });
    track.addEventListener("pointermove", (e) => {
      if (from !== null && (moved || Math.abs(e.clientX - from) > 3)) take(e);
    }, { signal });
    track.addEventListener("pointerup", (e) => {
      if (from !== null && !moved) take(e);
      from = null;
      if (clock.T >= F.sea0 && clock.T < F.now) clock.settle(clock.day);
    }, { signal });
    track.addEventListener("pointercancel", () => { from = null; }, { signal });
    thumb.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = { ArrowDown: "ArrowLeft", ArrowUp: "ArrowRight" }[e.key] ?? e.key;
      if (key === "Home" || key === "End") {
        hand.rest();
        clock.set(at(key === "Home" ? 0 : 1));
      } else if (KEYS[key]) hand.by(KEYS[key] * (e.shiftKey ? 7 : 1));
      else return;
      e.preventDefault();
    }, { signal });
  }
}
