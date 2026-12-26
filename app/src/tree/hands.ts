/* Turning, sliding and going nearer, with a mouse, with fingers and with keys, and picking what grows on the tree. A drag turns,
   with Shift or with two fingers it slides, the wheel or a pinch goes nearer, and a click or a tap picks. A finger that goes up or
   down belongs to the page, which scrolls. */

import type { Facts } from "./facts.ts";
import type { Held, Labels } from "./labels.ts";
import { same, type Thing, type Things } from "./pick.ts";
import type { Play } from "./play.ts";
import { KEYS, type Hand } from "./rails.ts";
import type { Scene } from "./scene.ts";

/** Letters that go to the next thing of a kind. */
const NEXT: Record<string, "l" | "b" | "g" | "k"> = { l: "l", t: "b", r: "g", m: "k" };
/** So far a pointer can stray, in px, and still pick. */
const STRAY = 5;

export function takeInHand({ scene, F, things, held, labels, play, hand, hit, stage, show, pick, signal }: {
  scene: Scene; F: Facts; things: Things; held: Held; labels: Labels; play: Play; hand: Hand; hit: HTMLElement; stage: HTMLElement;
  /** Picks a thing, or lets go of it. */
  pick: (x: Thing | null) => void;
  /** Goes near it, too. */
  show: (x: Thing) => void;
  signal: AbortSignal;
}): void {
  const { eye, clock } = scene, on = { signal };
  const inStage = (e: { clientX: number; clientY: number }): [number, number] => {
    const { left, top } = hit.getBoundingClientRect();
    return [e.clientX - left, e.clientY - top];
  };
  /** Somebody has moved the eye: it is at none of the named places now. */
  const moved = (): void => {
    scene.view = "";
    play.letGo();
    scene.wake();
  };
  const hover = (x: Thing | null): void => {
    if (held.hover === x) return;
    held.hover = x;
    labels.renew();
  };

  /* ---------- pointers ---------- */
  const down = new Map<number, { x: number; y: number }>();
  let drag: { x: number; y: number; x0: number; y0: number; time: number; slides: boolean; touch: boolean; far: boolean; pinch: number } | null = null;
  const middle = (): { x: number; y: number; wide: number } => {
    const [a, b] = [...down.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, wide: Math.hypot(a.x - b.x, a.y - b.y) };
  };
  hit.addEventListener("pointerdown", (e) => {
    hit.setPointerCapture(e.pointerId);
    down.set(e.pointerId, { x: e.clientX, y: e.clientY });
    held.touched = true;
    eye.hold();
    const { clientX: x, clientY: y } = e, base = { x0: x, y0: y, time: performance.now(), slides: e.shiftKey || e.button > 0, touch: e.pointerType !== "mouse" };
    if (down.size === 1) drag = { ...base, x, y, far: false, pinch: 0 };
    else if (down.size === 2) {
      const m = middle();
      drag = { ...base, x: m.x, y: m.y, far: true, pinch: m.wide };
    }
    scene.held = true;
    hit.classList.add("drag");
    scene.wake();
  }, on);
  hit.addEventListener("pointermove", (e) => {
    const p = down.get(e.pointerId);
    if (!p) {
      if (e.pointerType === "mouse") point(...inStage(e));
      return;
    }
    [p.x, p.y] = [e.clientX, e.clientY];
    if (!drag) return;
    const at = down.size > 1 ? middle() : { ...p, wide: 0 }, dx = at.x - drag.x, dy = at.y - drag.y, now = performance.now();
    if (!drag.far && Math.hypot(at.x - drag.x0, at.y - drag.y0) < STRAY) return;
    if (!drag.far && drag.touch && Math.abs(at.y - drag.y0) > Math.abs(at.x - drag.x0)) return; // it is about to scroll the page
    if (!drag.far || drag.pinch) moved();
    drag.far = true;
    hover(null);
    if (down.size > 1) {
      eye.slide(dx, dy);
      eye.zoomAt(...inStage({ clientX: at.x, clientY: at.y }), at.wide / drag.pinch);
      drag.pinch = at.wide;
    } else if (drag.slides) eye.slide(dx, dy);
    else eye.turn(dx, dy, Math.max(1, now - drag.time));
    Object.assign(drag, { x: at.x, y: at.y, time: now });
    scene.wake();
  }, on);
  const lift = (e: PointerEvent): void => {
    if (!down.delete(e.pointerId) || !drag) return;
    if (down.size) {
      const [rest] = down.values();
      drag = { ...drag, x: rest.x, y: rest.y, time: performance.now(), pinch: 0, slides: false };
      return;
    }
    if (!drag.far && e.type === "pointerup") {
      const x = things.near(...inStage(e), clock.T, drag.touch, scene.on.talk);
      pick(same(held.pin, x) ? null : x);
    }
    if (!drag.far || e.type === "pointercancel" || performance.now() - drag.time > 90) eye.hold();
    drag = null;
    scene.held = false;
    hit.classList.remove("drag");
  };
  hit.addEventListener("pointerup", lift, on);
  hit.addEventListener("pointercancel", lift, on);
  hit.addEventListener("contextmenu", (e) => e.preventDefault(), on);
  // Two fingers are the tree's. One alone may be on its way down the page.
  hit.addEventListener("touchstart", (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false, signal });
  scene.movers.push(() => {
    if (held.pin || held.hover) scene.idle = 0;
    return false;
  });

  /* A box opens under the pointer once it rests, and at once while it goes from one to the next. */
  let soon = 0, left = -1e9;
  function point(x: number, y: number): void {
    const found = things.near(x, y, clock.T, false, scene.on.talk);
    if (found && same(found, held.hover) && found.ty !== "l") return;
    clearTimeout(soon);
    if (!found) {
      if (held.hover) left = performance.now();
      hover(null);
    } else if (held.hover || performance.now() - left < 400) hover(found);
    else soon = window.setTimeout(() => hover(found), 125);
  }
  hit.addEventListener("pointerleave", () => {
    clearTimeout(soon);
    left = performance.now();
    hover(null);
  }, on);

  /* The wheel goes nearer and farther. From as far as one can go, and once the page has scrolled, it scrolls the page. */
  const scrolled = (): boolean => Math.max(document.scrollingElement?.scrollTop ?? 0, stage.closest("main")?.scrollTop ?? 0) > 8;
  hit.addEventListener("wheel", (e) => {
    if ((e.deltaY > 0 && !e.ctrlKey && eye.at.d >= eye.farthest * 0.999) || scrolled()) return;
    e.preventDefault();
    eye.zoomAt(...inStage(e), Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : e.deltaMode === 1 ? 0.05 : 0.0016)));
    moved();
  }, { passive: false, signal });
  hit.addEventListener("dblclick", (e) => {
    eye.zoomAt(...inStage(e), 2.2, 420);
    moved();
  }, on);

  /* ---------- keys, while the focus is on the tree or on a button over it ---------- */
  stage.addEventListener("keydown", (e) => {
    const from = e.target as HTMLElement, key = e.key.length === 1 ? e.key.toLowerCase() : e.key, far = e.shiftKey ? 7 : 1;
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || (from.closest(".t-panel, a") && key !== "Escape")) return;
    if ((key === " " || key === "Enter") && from.closest("button")) return;
    if (KEYS[key]) hand.by(KEYS[key] * far);
    else if (key === "Home" || key === "End") {
      hand.rest();
      clock.set(key === "Home" ? 0 : F.now);
    } else if (key === " ") play.run(1);
    else if (key === "+" || key === "=" || key === "-" || key === "_") {
      eye.zoom("+=".includes(key) ? 1.6 : 1 / 1.6, 220, held.pin && things.at(held.pin, clock.T));
      moved();
    } else if (key === "0") scene.go("tree", 600);
    else if ("adws".includes(key) && key.length === 1) {
      const [x, y] = { a: [-1, 0], d: [1, 0], w: [0, 1], s: [0, -1] }[key]!;
      eye.hold();
      if (e.shiftKey) eye.slide(-x * 60, y * 60);
      else [eye.at.yaw, eye.at.pitch] = [eye.at.yaw + x * 0.12, Math.min(1.52, Math.max(-0.3, eye.at.pitch + y * 0.08))];
      moved();
    } else if (NEXT[key]) {
      const all = things.all(NEXT[key], clock.T), at = all.findIndex((x) => same(x, held.pin)), next = all[(at + (e.shiftKey ? (at < 0 ? 0 : -1) : 1) + all.length) % all.length];
      if (next) show(next);
    } else if (key === "Escape" && held.pin) {
      if (from.closest(".t-pin")) hit.focus({ preventScroll: true }); // its link goes with it
      pick(null);
    } else return;
    held.touched = true;
    e.preventDefault();
  }, on);
}
