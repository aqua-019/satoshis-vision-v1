/* The eye. It circles a point and looks at it, and the point stands in the middle of what the title and the time panel leave
   free of the stage. Each number is the mockup's (docs/v7-mockups/tree.html), so the same place shows the same picture. */

import { clamp } from "./time.ts";

/** Half of what the eye takes in from top to bottom, 30 degrees. */
const TAN = Math.tan(Math.PI / 12);
const TURN = 0.0052;

export interface Point { x: number; y: number; z: number }
/** Where the eye is: round the point, above it, how far away, and the point. */
export interface Place extends Point { yaw: number; pitch: number; d: number }
/** The six places one can go to by name. */
export const VIEWS = { tree: "Tree", room: "Room", crown: "Crown", lab: "Research", roots: "Roots", top: "Above" } as const;
export type View = keyof typeof VIEWS;
/** What the panels cover at each side of the stage. */
export interface Cover { l: number; r: number; t: number; b: number }

const tilt = (pitch: number): number => clamp(pitch, -0.3, 1.52);

export function openEye() {
  const at: Place = { yaw: 0.55, pitch: 0.12, d: 2600, x: 0, y: 265, z: 0 };
  const vp = new Float32Array(16), spin = { yaw: 0, pitch: 0 };
  let W = 1, H = 1, cover: Cover = { l: 0, r: 0, t: 0, b: 0 }, cx = 0, cy = 0, whole = at.d;
  let right = [1, 0, 0], up = [0, 1, 0];
  let flight: { t0: number; ms: number; a: Place; b: Place } | null = null;

  /** How far the eye has to be for so many units to fit into what is free. */
  const fit = (high: number, wide: number): number =>
    Math.max((high * H) / (2 * TAN * Math.max(120, H - cover.t - cover.b)), (wide * H) / (2 * TAN * Math.max(160, W - cover.l - cover.r)));
  const inside = (): void => {
    at.x = clamp(at.x, -520, 520); at.z = clamp(at.z, -520, 520); at.y = clamp(at.y, -200, 900); at.pitch = tilt(at.pitch);
  };
  /** Moves the point by so many units along the stage. */
  const shift = (from: Point, a: number, b: number): Point =>
    ({ x: from.x + right[0] * a - up[0] * b, y: from.y + right[1] * a - up[1] * b, z: from.z + right[2] * a - up[2] * b });

  const eye = {
    at, vp,
    /** A little turn of its own, while nobody touches the tree. */
    sway: 0,
    get W() { return W; },
    get H() { return H; },
    /** The middle of what is free. */
    get middle(): readonly [number, number] { return [cx, cy]; },
    /** The direction to the right on the stage. */
    get right(): readonly number[] { return right; },
    /** How near the eye is: 1 from where the whole tree fits. */
    get near() { return whole / at.d; },
    /** Units of the tree in one px, where the eye looks, and the other way round. */
    get unit() { return (2 * TAN * at.d) / H; },
    get px() { return H / (2 * TAN * at.d); },
    /** For the shader: how large a unit is at a distance of one. */
    lens: 1 / TAN,
    get closest() { return whole / 140; },
    get farthest() { return whole * 2.4; },
    fit,

    size(w: number, h: number, covered: Cover): void {
      W = w; H = h; cover = covered;
      whole = eye.place("tree", at).d;
    },
    /** `tip` is where the trunk ends on the day shown, or the limb of the research. */
    place(view: View, tip: Point): Place {
      const phone = W <= 820;
      switch (view) {
        case "tree": return { yaw: 0.55, pitch: 0.12, d: fit(760, phone ? 520 : 1020), x: 0, y: 265, z: 0 };
        case "room": return { yaw: 0.55, pitch: 0.14, d: fit(960, phone ? 700 : 1400), x: 0, y: 330, z: 0 };
        case "crown": return { yaw: 0.75, pitch: 0.36, d: fit(150, phone ? 200 : 300), x: tip.x, y: tip.y - 14, z: tip.z };
        case "lab": return { yaw: 0.2, pitch: 0.22, d: fit(90, phone ? 90 : 150), x: tip.x, y: tip.y + 8, z: tip.z };
        case "roots": return { yaw: 0.9, pitch: 0.34, d: fit(360, phone ? 430 : 700), x: 0, y: -40, z: 0 };
        case "top": return { yaw: 0, pitch: 1.5, d: fit(820, phone ? 700 : 900), x: 0, y: 380, z: 0 };
      }
    },

    /** Goes to a place, the short way round, or stands there at once. */
    fly(to: Partial<Place>, ms: number): void {
      spin.yaw = spin.pitch = 0;
      flight = null;
      if (!ms) {
        Object.assign(at, to);
        return;
      }
      const a = { ...at }, b = { ...at, ...to };
      let turn = (b.yaw - a.yaw) % (Math.PI * 2);
      if (turn > Math.PI) turn -= Math.PI * 2;
      if (turn < -Math.PI) turn += Math.PI * 2;
      b.yaw = a.yaw + turn;
      flight = { t0: performance.now(), ms, a, b };
    },
    /** Stands still where it is. */
    hold(): void {
      flight = null;
      spin.yaw = spin.pitch = 0;
    },
    /** Turns by a drag of so many px, which took so many ms, and goes on turning a little when it is let go. */
    turn(dx: number, dy: number, ms: number): void {
      at.yaw -= dx * TURN;
      at.pitch = tilt(at.pitch + dy * TURN);
      spin.yaw = spin.yaw * 0.6 - ((dx * TURN) / ms) * 1000 * 0.4;
      spin.pitch = spin.pitch * 0.6 + ((dy * TURN) / ms) * 1000 * 0.4;
    },
    slide(dx: number, dy: number): void {
      Object.assign(at, shift(at, -dx * eye.unit, -dy * eye.unit));
      inside();
    },
    /** Goes nearer to a point of the stage, which stays where it is. */
    zoomAt(sx: number, sy: number, by: number, ms = 0): void {
      const before = eye.unit, d = clamp(at.d / by, eye.closest, eye.farthest), k = before - (2 * TAN * d) / H;
      eye.fly({ d, ...shift(at, (sx - cx) * k, (sy - cy) * k) }, ms);
      if (!ms) inside();
    },
    /** Goes nearer to the middle, and towards what is picked. */
    zoom(by: number, ms: number, to: Point | null): void {
      const p = to && by > 1 ? eye.see(to.x, to.y, to.z) : null, go: Partial<Place> = { d: clamp(at.d / by, eye.closest, eye.farthest) };
      if (to && p && p[0] > 0 && p[0] < W && p[1] > 0 && p[1] < H) for (const k of ["x", "y", "z"] as const) go[k] = at[k] + (to[k] - at[k]) * 0.6;
      eye.fly(go, ms);
    },
    /** Looks at a point, from so near at least. */
    look(to: Point, d: number, ms: number): void {
      eye.fly({ x: to.x, y: to.y, z: to.z, ...(at.d > d && { d }) }, ms);
    },

    /** One step of a flight, or of turning on. True while there is another. */
    step(now: number, dt: number, held: boolean): boolean {
      if (flight) {
        const { t0, ms, a, b } = flight, u = clamp((now - t0) / ms, 0, 1), e = 1 - Math.pow(1 - u, 4);
        at.d = Math.exp(Math.log(a.d) + (Math.log(b.d) - Math.log(a.d)) * e);
        for (const k of ["yaw", "pitch", "x", "y", "z"] as const) at[k] = a[k] + (b[k] - a[k]) * e;
        if (u >= 1) flight = null;
        return true;
      }
      if (held || Math.abs(spin.yaw) + Math.abs(spin.pitch) <= 0.002) return false;
      at.yaw += spin.yaw * dt;
      at.pitch = tilt(at.pitch + spin.pitch * dt);
      const f = Math.pow(0.92, dt * 60);
      spin.yaw *= f;
      spin.pitch *= f;
      return true;
    },

    /** Works out the picture's matrix from where the eye is now. */
    set(): void {
      cx = (cover.l + W - cover.r) / 2;
      cy = (cover.t + H - cover.b) / 2;
      const ox = (cx - W / 2) / (W / 2), oy = -(cy - H / 2) / (H / 2), yaw = at.yaw + eye.sway;
      const cp = Math.cos(at.pitch), sp = Math.sin(at.pitch), cw = Math.cos(yaw), sw = Math.sin(yaw);
      const from = [at.x + at.d * cp * sw, at.y + at.d * sp, at.z + at.d * cp * cw], ahead = [-cp * sw, -sp, -cp * cw];
      right = [cw, 0, -sw];
      up = [-sw * sp, cp, -cw * sp];
      const fy = 1 / TAN, fx = (fy * H) / W, near = Math.max(2, at.d * 0.02), far = at.d * 6 + 6000;
      const A = (far + near) / (near - far), B = (2 * far * near) / (near - far);
      const along = (v: number[]): number => v[0] * from[0] + v[1] * from[1] + v[2] * from[2];
      for (let j = 0; j < 4; j++) {
        const r = j < 3 ? right[j] : -along(right), u = j < 3 ? up[j] : -along(up), b = j < 3 ? -ahead[j] : along(ahead);
        vp[j * 4] = fx * r - ox * b;
        vp[j * 4 + 1] = fy * u - oy * b;
        vp[j * 4 + 2] = A * b + (j === 3 ? B : 0);
        vp[j * 4 + 3] = -b;
      }
    },
    /** Where a point stands on the stage, and how far it is. Null behind the eye. */
    see(x: number, y: number, z: number): [number, number, number] | null {
      const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
      if (w < 1) return null;
      return [(((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w) * 0.5 + 0.5) * W, (1 - (((vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w) * 0.5 + 0.5)) * H, w];
    },
  };
  return eye;
}
export type Eye = ReturnType<typeof openEye>;
