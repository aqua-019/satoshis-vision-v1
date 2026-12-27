/**
 * landing/boot/gl.ts — the one WebGL 2 context of Home. Each picture is points of light added up in a 16-bit buffer, then a bloom, then the
 * tone map, as in the mockup. The first screen and the doors have buffers of their own size each, so that going from one to the other
 * makes none anew.
 */
import { CONTEXT } from "./gate";
import { BLUR, POINT, SCREEN, TONE } from "./shaders";

export type Values = Readonly<Record<string, number | readonly number[]>>;

export interface Program {
  readonly id: WebGLProgram;
  /** Its uniforms by name, once it has been looked at. */
  at: Map<string, WebGLUniformLocation> | null;
}
export interface Points {
  readonly seats: WebGLVertexArrayObject;
  readonly buffer: WebGLBuffer;
  n: number;
}
interface Buffer {
  readonly frame: WebGLFramebuffer;
  readonly texture: WebGLTexture;
  w: number;
  h: number;
}
/** The picture itself, and what is blurred of it at a half, a quarter and an eighth of its size. */
export interface Chain {
  readonly scene: Buffer;
  readonly half: Buffer;
  readonly q1: Buffer;
  readonly q2: Buffer;
  readonly e1: Buffer;
  readonly e2: Buffer;
  /** How far the second step of each blur reaches, or none. */
  readonly reach: readonly [quarter: number | null, eighth: number];
}
/** Where the ground glows: a centre and a radius in pixels, counted from the lower left, and how much. */
export interface Glow {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly much: number;
  /** How much darker the ground is towards the corners. */
  readonly edge?: number;
  /** How much of the bloom comes on top. */
  readonly haze?: number;
  /** From this light on a colour turns towards white. Below 2 it does so more strongly. */
  readonly hot?: number;
}

/** So many numbers go to the card in one slice. */
const PIECE = 1 << 17;

export type GL = ReturnType<typeof contextOn>;

export function contextOn(canvas: HTMLCanvasElement) {
  const found = canvas.getContext("webgl2", CONTEXT) as WebGL2RenderingContext | null;
  if (!found) throw new Error("no WebGL 2");
  const gl = found;
  const giveBack = gl.getExtension("WEBGL_lose_context");
  const beside = gl.getExtension("KHR_parallel_shader_compile");
  let deep = !!gl.getExtension("EXT_color_buffer_float") || !!gl.getExtension("EXT_color_buffer_half_float");

  function program(vertex: string, fragment = POINT): Program {
    const id = gl.createProgram() as WebGLProgram;
    for (const [type, text] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type) as WebGLShader;
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(id, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(id);
    return { id, at: null };
  }
  /** Whether a program can be used without waiting for it. Where the browser cannot tell, it is asked for, and that waits. */
  const isReady = (p: Program) => p.at !== null || !beside || gl.getProgramParameter(p.id, beside.COMPLETION_STATUS_KHR) === true || gl.isContextLost();

  function use(p: Program): void {
    const isNew = !p.at;
    if (!p.at) {
      if (!gl.getProgramParameter(p.id, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p.id) ?? "a shader does not link");
      p.at = new Map();
      for (let i = gl.getProgramParameter(p.id, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
        const name = gl.getActiveUniform(p.id, i)?.name ?? "";
        const place = gl.getUniformLocation(p.id, name);
        if (place) p.at.set(name, place);
      }
    }
    gl.useProgram(p.id);
    // the picture and its two blurs lie at these places for good
    if (isNew) for (const [unit, name] of ["u_s", "u_b1", "u_b2"].entries()) gl.uniform1i(p.at.get(name) ?? null, unit);
  }
  function set(p: Program, values: Values): void {
    for (const name in values) {
      const place = p.at?.get(name);
      const v = values[name];
      if (!place) continue;
      if (typeof v === "number") gl.uniform1f(place, v);
      else if (v.length === 2) gl.uniform2fv(place, v);
      else if (v.length === 3) gl.uniform3fv(place, v);
      else gl.uniform4fv(place, v);
    }
  }

  const buffer = (): Buffer => ({ frame: gl.createFramebuffer() as WebGLFramebuffer, texture: gl.createTexture() as WebGLTexture, w: 0, h: 0 });
  const chain = (reach: Chain["reach"]): Chain => ({ scene: buffer(), half: buffer(), q1: buffer(), q2: buffer(), e1: buffer(), e2: buffer(), reach });
  function fit(b: Buffer, w: number, h: number): void {
    if (b.w === w && b.h === h) return;
    b.w = w;
    b.h = h;
    gl.bindTexture(gl.TEXTURE_2D, b.texture);
    if (deep) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, b.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, b.texture, 0);
    if (deep && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) {
      deep = false;
      b.w = 0;
      fit(b, w, h);
    }
  }

  const blur = program(SCREEN, BLUR);
  const tone = program(SCREEN, TONE);
  function copy(from: Buffer, to: Buffer, dx: number, dy: number): void {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame);
    gl.viewport(0, 0, to.w, to.h);
    gl.bindTexture(gl.TEXTURE_2D, from.texture);
    set(blur, { u_size: [to.w, to.h], u_dir: [dx, dy] });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const smear = (from: Buffer, by: Buffer, reach: number) => {
    copy(from, by, reach / from.w, 0);
    copy(by, from, 0, reach / from.h);
  };

  /** Draws a picture of w by h pixels into the lower left of the canvas. */
  function picture(c: Chain, w: number, h: number, draw: () => void, glow: Glow): void {
    fit(c.scene, w, h);
    fit(c.half, Math.max(2, w >> 1), Math.max(2, h >> 1));
    for (const q of [c.q1, c.q2]) fit(q, Math.max(2, w >> 2), Math.max(2, h >> 2));
    for (const e of [c.e1, c.e2]) fit(e, Math.max(2, w >> 3), Math.max(2, h >> 3));

    gl.bindFramebuffer(gl.FRAMEBUFFER, c.scene.frame);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    draw();
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);

    use(blur);
    gl.activeTexture(gl.TEXTURE0);
    copy(c.scene, c.half, 0, 0);
    copy(c.half, c.q2, 0, 0);
    smear(c.q2, c.q1, 1);
    if (c.reach[0]) smear(c.q2, c.q1, c.reach[0]);
    copy(c.q2, c.e2, 0, 0);
    smear(c.e2, c.e1, 1);
    smear(c.e2, c.e1, c.reach[1]);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    use(tone);
    [c.scene, c.q2, c.e2].forEach(({ texture }, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    });
    set(tone, { u_res: [w, h], u_c: [glow.x, glow.y], u_rad: glow.radius, u_glow: glow.much, u_edge: glow.edge ?? 0.45, u_haze: glow.haze ?? 1, u_hot: glow.hot ?? 2.4, u_exp: deep ? 1.25 : 1.5 });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
  }

  /** Leaves nothing but the ground on the canvas. */
  function clear(): void {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clearColor(0.043, 0.039, 0.035, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  /** Points whose numbers lie one after the other: so many for the first attribute, so many for the next. */
  function* points(layout: readonly number[], { data, n }: { data: Float32Array; n: number }): Generator<void, Points> {
    const made: Points = { seats: gl.createVertexArray() as WebGLVertexArrayObject, buffer: gl.createBuffer() as WebGLBuffer, n };
    gl.bindVertexArray(made.seats);
    gl.bindBuffer(gl.ARRAY_BUFFER, made.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, Math.max(4, data.byteLength), gl.STATIC_DRAW);
    const stride = layout.reduce((a, b) => a + b, 0) * 4;
    let from = 0;
    layout.forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, from);
      from += size * 4;
    });
    gl.bindVertexArray(null);
    for (let at = 0; at < data.length; at += PIECE) {
      yield;
      gl.bindBuffer(gl.ARRAY_BUFFER, made.buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, at * 4, data, at, Math.min(PIECE, data.length - at));
    }
    return made;
  }
  function drop(old: Points | null): void {
    if (!old) return;
    gl.deleteVertexArray(old.seats);
    gl.deleteBuffer(old.buffer);
  }
  /** Draws points, or, without any, so many whose place the shader finds by their number alone. */
  function dots(of: Points | null, n = of?.n ?? 0, first = 0): void {
    if (n <= 0) return;
    gl.bindVertexArray(of ? of.seats : null);
    gl.drawArrays(gl.POINTS, first, n);
  }

  /** How long the card is busy with what was drawn, in milliseconds. The page is not held up by it. */
  async function busy(): Promise<number> {
    const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    const from = performance.now();
    gl.flush();
    while (mark && !gl.isContextLost() && gl.getSyncParameter(mark, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - from < 1000)
      await new Promise((again) => setTimeout(again, 1));
    gl.deleteSync(mark);
    return performance.now() - from;
  }

  return {
    /** The screen programs, which every picture needs. */
    own: [blur, tone] as readonly Program[],
    /** 1 in a 16-bit buffer. In an 8-bit one the light is halved, so that it does not run full. */
    get light() {
      return deep ? 1 : 0.5;
    },
    program,
    isReady,
    use,
    set,
    chain,
    picture,
    clear,
    points,
    drop,
    dots,
    busy,
    isLost: () => gl.isContextLost(),
    giveBack: () => giveBack?.loseContext(),
  };
}
