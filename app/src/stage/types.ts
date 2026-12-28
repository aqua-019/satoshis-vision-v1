/** What a page in a folder says to the engine. Types only: nothing here is in a build. */
import type { Lens } from "./camera";
import type { Moment } from "./engine";

/** A point, or a colour. */
export type V3 = [number, number, number];

export interface Cam { yaw: number; pitch: number; d: number; tx: number; ty: number; tz: number; fov: number; ox?: number; oy?: number }

/** What the page and the scene are told about one picture. */
export interface View {
  /** Seconds. A stage begins at its scene's `still`, so that the still and the first picture are the same. */
  t: number;
  /** The stage in CSS pixels. */
  w: number;
  h: number;
  /** How far a long stage is scrolled, 0 to 1. */
  scroll: number;
  /** False for a single picture (a still, a Photo): what eases towards a goal is then there at once. */
  moving: boolean;
  /** Where a point of the scene stands on the stage, in CSS pixels; null when it is behind the camera. */
  project(p: V3): [number, number] | null;
}

export interface Look {
  cam?: Cam;
  exp?: number;
  bloom?: number;
  ap?: number;
  focus?: number;
  fog?: [number, number];
  vig?: number;
  bg?: V3;
  /** Up to four soft lights behind the points: x and y (0 to 1), narrowness, flatness, colour. */
  glow?: [number, number, number, number, V3][];
}

/** Where a scene puts its points. */
export interface Geo {
  readonly n: number;
  /** Place, second place, colour, and (kind, seed, aux, size) of every point. */
  readonly P: Float32Array;
  readonly Q: Float32Array;
  readonly C: Float32Array;
  readonly K: Float32Array;
  /** Pairs of points joined by a line, and threes that make a veil. */
  readonly L: number[];
  readonly T: number[];
  pt(x: number, y: number, z: number, c: V3, size?: number, kind?: number, seed?: number, aux?: number, qx?: number, qy?: number, qz?: number): number;
  ln(a: number, b: number): void;
  tri(a: number, b: number, c: number): void;
}

/**
 * A scene. The function that makes one is called once for each visit, so what `build` finds out can
 * stay in its closure. In each picture `state` runs first, then `places`.
 *
 * `u_m` and `u_n` of the mockups are a[56..59] and a[60..63].
 */
export interface Scene<D = undefined> {
  /** How many points there is room for. More than that makes the engine copy everything once. */
  cap: number;
  /** The second at which the still is taken. */
  still: number;
  cam: Cam;
  /** What is different on a narrow stage, after the camera has stepped back. */
  phone?: Partial<Cam>;
  /** void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof) */
  glsl: string;
  /**
   * Once, and again when `data` changes. A scene that takes longer than a moment writes `*build(g, data)`,
   * with a `yield` every few thousand points: the engine then builds it in slices, and the page answers in between.
   */
  build(g: Geo, data: D): void;
  /** `a` is u_a[64]: zeros at first, and never cleared in between. `set` is what the page gave to useStage(). */
  state(v: View, a: Float32Array, set: Record<string, number>, data: D): Look;
  /** Points that the page can hang something on. Null: there is nothing to point at now. */
  places?: Record<string, (t: number) => V3 | null>;
}

/**
 * A scene that draws itself, with the one context of the site: for a picture that is more than points. It gets the same moments and
 * numbers as the engine and answers with its camera. What it made it gives back in `free`, and leaves the context as it found it.
 */
export interface Own {
  still: number;
  places?: Scene["places"];
  own(gl: WebGL2RenderingContext): Promise<{ draw(m: Moment, set: Record<string, number>): Lens; free(): void }>;
}

/** One place of the scene by its name, for `onFrame`. */
export type Place = (name: string) => V3 | null;
