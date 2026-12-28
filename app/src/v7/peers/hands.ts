/**
 * What a hand does on the picture: a click on a galaxy or a planet flies there, and on nothing one level out. Dragging turns it, two
 * fingers and Ctrl with the wheel bring it nearer, and the wheel alone scrolls the page, as everywhere.
 */
import * as React from "react";

/** What stands in the picture now: where its middle is, and how large it is, CSS px. */
export interface Spot {
  readonly peer: number;
  readonly planet: number;
  readonly x: number;
  readonly y: number;
  readonly r: number;
}
export interface Hands {
  /** What the last picture shows. */
  spots: readonly Spot[];
  /** Whether the picture moves. Of a still nothing can be turned. */
  moving: boolean;
  /** The two levels that are open now. */
  peer: number;
  planet: number;
  /** `by` a click on the thing itself. */
  fly(peer: number, planet: number, by?: "click"): void;
  /** One level out. */
  out(): void;
  set(dials: Record<string, number>): void;
}

const keep = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** The thing at a place of the picture: a planet before a galaxy, and the galaxy whose middle is nearest. */
function hit(spots: readonly Spot[], x: number, y: number): Spot | undefined {
  const far = (s: Spot) => Math.hypot(s.x - x, s.y - y) / Math.max(s.planet < 0 ? s.r * 0.95 : s.r * 1.3 + 9, 1);
  return spots.filter((s) => far(s) < 1).sort((a, b) => Number(a.planet < 0) - Number(b.planet < 0) || far(a) - far(b))[0];
}

/** `live` holds the still and the canvas. What it gives back brings the picture nearer (below 0) or farther, for the two buttons. */
export function useHands(live: () => HTMLElement, now: React.MutableRefObject<Hands>): (by: number, x?: number, y?: number) => void {
  /** How near it is, in the scene's own measure, and until when a flight lasts. */
  const near = React.useRef(0), busy = React.useRef(0), was = React.useRef("");

  const zoom = React.useCallback((by: number, x?: number, y?: number) => {
    const h = now.current, level = `${h.peer} ${h.planet}`, t = performance.now();
    if (!h.moving) return;
    if (was.current !== level) { was.current = level; near.current = 0; }
    if (t < busy.current) return;
    const go = (peer: number, planet: number) => { busy.current = t + 1_900; near.current = 0; h.fly(peer, planet); };
    near.current = keep(near.current + by, -0.75, 0.7);
    if (near.current < -0.6 && h.planet < 0) {
      // near enough: on to what is nearest to the fingers
      const box = live(), at = [x ?? box.clientWidth / 2, y ?? box.clientHeight / 2], to = [...h.spots].sort((a, b) => Math.hypot(a.x - at[0], a.y - at[1]) - Math.hypot(b.x - at[0], b.y - at[1]))[0];
      if (to) return go(to.peer, to.planet);
    }
    if (near.current > 0.45 && h.peer >= 0) return go(h.planet >= 0 ? h.peer : -1, -1);
    near.current = keep(near.current, h.planet >= 0 ? -0.45 : -0.75, h.peer < 0 ? 0.25 : 0.7);
    h.set({ zoom: near.current });
  }, [live, now]);

  React.useEffect(() => {
    const el = live(), fingers = new Map<number, [number, number]>();
    let moved = 0, turnX = 0, turnY = 0;
    const local = (e: MouseEvent): [number, number] => { const b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const down = (e: PointerEvent) => { if (e.button) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; };
    const move = (e: PointerEvent) => {
      const h = now.current, from = fingers.get(e.pointerId), [x, y] = local(e);
      if (!from) {
        if (e.pointerType === "touch") return;
        h.set({ leanX: keep((x / el.clientWidth) * 2 - 1, -1, 1), leanY: keep((y / el.clientHeight) * 2 - 1, -1, 1) });
        el.style.cursor = el.contains(e.target as Node) && hit(h.spots, x, y) ? "pointer" : "";
        return;
      }
      if (fingers.size === 2) {
        const apart = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }, before = apart();
        fingers.set(e.pointerId, [e.clientX, e.clientY]);
        const [a, b] = [...fingers.values()], o = el.getBoundingClientRect();
        moved = 99;
        return zoom(-Math.log(apart() / before) * 1.2, (a[0] + b[0]) / 2 - o.left, (a[1] + b[1]) / 2 - o.top);
      }
      const dx = e.clientX - from[0], dy = e.clientY - from[1];
      moved += Math.hypot(dx, dy); fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (moved <= 4 || !h.moving) return;
      el.toggleAttribute("data-turning", true);
      turnX -= dx * 0.0062; if (e.pointerType !== "touch") turnY += dy * 0.005;
      h.set({ turnX, turnY });
    };
    const lift = (e: PointerEvent) => {
      if (!fingers.delete(e.pointerId)) return;
      el.removeAttribute("data-turning");
      if (moved > 4 || e.type !== "pointerup") return;
      const h = now.current, to = hit(h.spots, ...local(e));
      if (to) h.fly(to.peer, to.planet, "click"); else h.out();
    };
    const wheel = (e: WheelEvent) => { if (!e.ctrlKey || !now.current.moving) return; e.preventDefault(); zoom(e.deltaY * 0.012, ...local(e)); };
    const still = (e: Event) => e.preventDefault();
    el.addEventListener("pointerdown", down); el.addEventListener("wheel", wheel, { passive: false }); el.addEventListener("dragstart", still);
    addEventListener("pointermove", move); addEventListener("pointerup", lift); addEventListener("pointercancel", lift);
    return () => {
      el.removeEventListener("pointerdown", down); el.removeEventListener("wheel", wheel); el.removeEventListener("dragstart", still);
      removeEventListener("pointermove", move); removeEventListener("pointerup", lift); removeEventListener("pointercancel", lift);
    };
  }, [live, now, zoom]);

  return zoom;
}
