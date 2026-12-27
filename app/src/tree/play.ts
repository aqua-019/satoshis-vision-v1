/* Time that runs by itself: from day to day, forward and backward, and from 2014 on. It is one of the scene's movers, so it only
   goes on while the tree can be seen. */

import type { Facts } from "./facts.ts";
import { PAUSE, PLAY, type Hand } from "./rails.ts";
import type { Scene } from "./scene.ts";
import { clamp } from "./time.ts";

const STEP_MS = 520;

export function letItPlay({ scene, F, hand, panel, signal }: { scene: Scene; F: Facts; hand: Hand; panel: HTMLElement; signal: AbortSignal }) {
  const { clock } = scene, today = Math.floor(F.now), last = F.fut - 2;
  const $ = (s: string): HTMLButtonElement => panel.querySelector<HTMLButtonElement>(s)!;
  const [growButton, backButton, playButton] = ["grow", "back", "play"].map((name) => $(`[data-time="${name}"]`));
  let way: -1 | 0 | 1 = 0, speed = 0, growing = false, step: { t0: number; from: number; day: number } | null = null;

  const inSeason = (T: number): boolean => T >= F.sea0 && T <= F.sea0 + F.seaDays;
  /** Days in each second. By itself the tree hurries through the history and takes its time in the season. */
  const rate = (): number => speed || (clock.T < F.sea0 - 1 ? 235 : clock.T < F.now ? (growing ? 7 : 4) : 150);

  function show(): void {
    growButton.setAttribute("aria-pressed", String(growing));
    backButton.setAttribute("aria-pressed", String(way < 0));
    playButton.querySelector("span")!.textContent = way > 0 ? "Pause" : "Play";
    playButton.querySelector("path")!.setAttribute("d", way > 0 ? PAUSE : PLAY);
    for (const b of panel.querySelectorAll<HTMLElement>("[data-speed]")) b.setAttribute("aria-pressed", String(+b.dataset.speed! === speed));
  }
  const rest = (): void => {
    [way, growing, step] = [0, false, null];
    show();
  };
  const play = {
    /** Whether time runs by itself just now. */
    get runs(): boolean { return way !== 0; },
    run(to: -1 | 1): void {
      const goes = way === to;
      rest();
      if (goes) return;
      if (to > 0 && clock.T >= last) clock.set(0);
      // From the last recorded day it goes on into the room ahead, which begins with the next one.
      else if (to > 0 && clock.T === F.now) clock.set(today + 1);
      else if (to < 0 && clock.T <= 0) clock.set(F.now);
      way = to;
      show();
      scene.wake();
    },
    grow(): void {
      const goes = growing;
      rest();
      if (goes) return;
      clock.set(0);
      scene.go("tree", 700);
      [way, growing, speed] = [1, true, 0];
      show();
    },
    /** Somebody has turned the tree: the eye stays where they put it, and the tree grows on. */
    letGo(): void {
      if (!growing) return;
      growing = false;
      show();
    },
  };

  scene.movers.push((now, dt) => {
    if (step) {
      const u = clamp((now - step.t0) / STEP_MS, 0, 1);
      if (u < 1) clock.set(step.from + (step.day + 0.48 - step.from) * u * u * (3 - 2 * u));
      else {
        const { day } = step;
        step = null;
        clock.settle(day);
      }
    } else if (way) {
      // It goes to the last recorded day, from there to the last one of the room ahead, and back to the first.
      const { T } = clock, to = T + way * rate() * dt, end = way < 0 ? 0 : T < F.now ? F.now : last;
      if (way > 0 ? to >= end : to <= end) {
        rest();
        clock.set(end);
      } else {
        if (growing && T < F.sea0 && to >= F.sea0) scene.go("crown", 2600);
        clock.set(to);
      }
    } else return false;
    scene.idle = 0;
    scene.beat = inSeason(clock.T) && (!way || rate() < 12);
    return true;
  });

  const ways: Hand = {
    rest,
    /** A second press goes on from the day the first one leads to. */
    by(days) {
      const day = clamp((step ? step.day : clock.day) + days, 0, last);
      rest();
      step = { t0: performance.now(), from: clock.T, day };
      scene.wake();
    },
  };
  const before = { ...hand };
  Object.assign(hand, ways);
  const buttons = panel.querySelectorAll<HTMLButtonElement>("button.t-alive, .t-alive button");
  for (const b of buttons) b.disabled = false;
  panel.addEventListener("click", (e) => {
    const { time, speed: days }: DOMStringMap = (e.target as Element).closest("button")?.dataset ?? {};
    if (time === "grow") play.grow();
    else if (time) play.run(time === "back" ? -1 : 1);
    else if (days) {
      speed = +days;
      show();
    }
  }, { signal });
  signal.addEventListener("abort", () => {
    rest();
    Object.assign(hand, before);
    for (const b of buttons) b.disabled = true;
  });
  return play;
}
export type Play = ReturnType<typeof letItPlay>;
