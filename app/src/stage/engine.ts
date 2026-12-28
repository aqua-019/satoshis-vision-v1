/**
 * The part of the stage that is fetched after the text. It builds scenes and draws them, and knows
 * nothing of pages: whose picture is due, and when, is decided in host.ts.
 * It imports nothing outside this folder, so that it stays one small download.
 */
import { camMat, type Lens } from "./camera";
import { Geo } from "./geo";
import { makeStage, type Mesh, type Shot } from "./gl";
import { stepBack } from "./stills";
import type { Own, Scene, V3, View } from "./types";

/** One picture that is asked for. */
export interface Moment extends Omit<View, "project"> {
  /** Pixels of the picture for one CSS pixel. */
  pr: number;
  /** 1: the picture stands. Towards 0 its grains fly apart. */
  inn: number;
  /** How much larger than usual, and how far the camera steps back when not as far as the stage asks. */
  zoom?: number;
  back?: number;
}
/** A scene that is built and can be drawn. */
export interface Act {
  readonly scene: Pick<Scene<any>, "still" | "places">;
  draw(m: Moment, set: Record<string, number>): Lens;
  /** The data changed: build once more. The old picture goes on until the new one is there. */
  again(data: unknown): Promise<void>;
  free(): void;
}
export type Make = () => Scene<any> | Own;
export type Engine = ReturnType<typeof engine>;

const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export default function engine(gl: WebGL2RenderingContext) {
  const S = makeStage(gl);

  /** What the scene wants to see at one moment, in the engine's words. */
  function look(scene: Scene<any>, data: unknown, a: Float32Array, m: Moment, set: Record<string, number>, before?: Lens): [Shot, Lens] {
    const project = (p: V3): [number, number] | null => { const s = before?.proj(p[0], p[1], p[2]); return s ? [s[0], s[1]] : null; };
    const st = scene.state({ t: m.t, w: m.w, h: m.h, scroll: m.scroll, moving: m.moving, project }, a, set, data);
    const fit = m.back ?? stepBack(m.w, m.h);
    let cam = st.cam ?? scene.cam, focus = st.focus, fog = st.fog;
    if (fit > 1) {
      cam = { ...cam, d: cam.d * fit, ox: 0, oy: (cam.oy ?? 0) + 0.16, ...scene.phone };
      if (focus) focus *= fit;
      if (fog) fog = [fog[0] * fit, fog[1] * fit];
    }
    const V = camMat(cam, m.w, m.h, m.zoom);
    return [{
      vp: V.M, eye: V.eye, fpx: V.fpx * m.pr, pr: m.pr, t: m.t, inn: m.inn, a,
      exp: st.exp ?? 1, ap: st.ap ?? 0, focus: focus ?? cam.d, fog: fog ?? [4000, 9000], bloom: st.bloom ?? 1,
      vig: st.vig ?? 0.9, bg: st.bg ?? [0.0196, 0.0196, 0.0235], glow: st.glow ?? [],
    }, V];
  }

  /**
   * `build` may be a generator (`*build(g, data) { … yield; … }`). It then works in slices of 12 ms,
   * and the page answers in between. A scene that takes longer than a moment should do that.
   */
  async function points(scene: Scene<any>, data: unknown, wanted: () => boolean): Promise<Mesh | null> {
    const G = Geo(scene.cap), run = scene.build(G, data) as unknown as Iterator<unknown> | undefined;
    if (run && typeof run.next === "function") {
      for (let from = performance.now(); !run.next().done;) if (performance.now() - from > 12) {
        await pause(0);
        if (!wanted()) return null;
        from = performance.now();
      }
    }
    return S.upload(G);
  }

  async function act(make: Make, data: unknown): Promise<Act> {
    const scene = make();
    if ("own" in scene) {
      S.small();
      return { scene, ...(await scene.own(gl)), again: async () => {} };
    }
    const prog = S.program(scene.glsl), a = new Float32Array(64);
    // glyph() draws letters from this face, and build() cannot wait for it
    await Promise.race([document.fonts?.load('500 60px "JetBrains Mono"').catch(() => 0), pause(3000)]);
    let mesh: Mesh | null = null, lens: Lens | undefined, turn = 0, gone = false;
    const again = async (d: unknown): Promise<void> => {
      const mine = ++turn, next = await points(scene, d, () => !gone && mine === turn);
      if (!next) return;
      if (gone || mine !== turn) return S.free(next);
      if (mesh) S.free(mesh);
      mesh = next; data = d;
    };
    try { await again(data); } catch (e) { S.free(null, prog); throw e; }
    return {
      scene, again,
      draw(m, set) {
        const [st, V] = look(scene, data, a, m, set, lens);
        lens = V;
        S.draw(prog, mesh!, st, gl.canvas.width, gl.canvas.height, null);
        return V;
      },
      free() { gone = true; if (mesh) S.free(mesh, prog); mesh = null; },
    };
  }

  return {
    act,
    /** One picture beside the stage, as an address for an <img>. */
    async photo(make: Make, data: unknown, w: number, h: number, pr: number, lossless: boolean): Promise<string> {
      const scene = make() as Scene<any>, prog = S.program(scene.glsl), W = Math.round(w * pr), H = Math.round(h * pr), c = document.createElement("canvas");
      let mesh: Mesh | null = null;
      try {
        await Promise.race([document.fonts?.load('500 60px "JetBrains Mono"').catch(() => 0), pause(3000)]);
        mesh = (await points(scene, data, () => true))!;
        const [st] = look(scene, data, new Float32Array(64), { t: scene.still, w, h, scroll: 0, moving: false, pr, inn: 1, back: 1 }, {});
        c.width = W; c.height = H;
        c.getContext("2d")!.putImageData(new ImageData(S.read(prog, mesh, st, W, H), W, H), 0, 0);
      } finally { S.free(mesh, prog); }
      return lossless ? c.toDataURL() : c.toDataURL("image/webp", 0.9);
    },
    /** No stage is open: what is big goes back. The context stays for the next page. */
    rest(): void { S.small(); gl.canvas.width = gl.canvas.height = 1; },
  };
}
