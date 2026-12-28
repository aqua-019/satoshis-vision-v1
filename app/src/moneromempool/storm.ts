/**
 * moneromempool/storm.ts — the storm behind the vitals, as approved on 28 Dec 2026 (docs/v7-mockups/fee-storm).
 *
 * Two numbers make it, and both stand in the ribbon as words:
 * how full the pool is  -> how many streaks there are, and how wildly they turn
 * the median fee rate   -> how fast they go, and how hot they are
 * Two events show in it:
 * a new payment         -> one comet with a long tail
 * a new block           -> a soft arc sweeps through, and the air clears behind it
 *
 * Nothing here knows the page. `room` says where words stand: the wind goes round the big numbers, and the finished picture
 * is dark enough behind every word that it can be read in the worst storm. No text is ever drawn on the canvas.
 */

const TAU = Math.PI * 2;
const between = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => { const k = between((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

/* ---- the sums: no canvas in them, so that a test can ask them ---------------------------------------------------------- */

/** How full the pool is, as 0 to 1. `share`: pending weight over one block's median. 3 % of a block is 0, six blocks are 1. */
export const fullOf = (share: number) => between((share * 100 - 3) / 597, 0, 1) ** (1 / 2.2);
/** The median fee rate as 0 to 1. 20,000 piconero per weight, the slowest tier, is 0 and 900,000 is 1. */
export const feeOf = (rate: number) => between(Math.log(rate / 20_000) / Math.log(45), 0, 1);
/** What both make of the wind. `air` is 1, and less for some seconds after a block. */
export function weather(full: number, fee: number, air: number) {
  const storm = smooth(0.04, 0.95, full) * air;
  const wind = 24 + 215 * fee * (0.55 + 0.45 * storm);
  return {
    storm,
    /** px a second, to the right */
    wind,
    /** how much of that turns */
    swirl: wind * (0.1 + 0.95 * storm),
    /** part of the most streaks that there can be */
    share: 0.04 + 0.96 * storm ** 1.15,
    /** light of one streak: more streaks, less light each, so that a storm is dense and not white */
    light: 1.45 / (1 + 3 * storm + 14 * storm * storm),
    /** seconds until a trail has faded to a third */
    trail: 1.25 - 0.8 * storm,
  };
}

/* ---- light: lines and dots are added up in 16-bit float, bloom is laid over them, and the sum is brought into 0 to 1 --- */

/** Middle and half sizes, CSS px. `most`: how bright it may get there. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
interface Target { t: WebGLTexture; f: WebGLFramebuffer; w: number; h: number }

function glow(canvas: HTMLCanvasElement, { ground, bloom, exposure }: { ground: readonly number[]; bloom: number; exposure: number }) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return null;
  // an iPhone can have the second alone
  let deep = !!gl.getExtension("EXT_color_buffer_float") || !!gl.getExtension("EXT_color_buffer_half_float");

  const program = (vertex: string, fragment: string) => {
    const p = gl.createProgram()!, at: Record<string, WebGLUniformLocation | null> = {};
    for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, "#version 300 es\nprecision highp float;" + text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "a shader");
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    return { p, at: (name: string) => (at[name] ??= gl.getUniformLocation(p, name)) };
  };
  const WHOLE = "out vec2 u; void main(){ u = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(u * 2. - 1., 0, 1); }";
  const HEAD = "in vec2 u; out vec4 o; uniform sampler2D s, b, m; uniform vec2 d, k; uniform vec3 c;";
  const down = program(WHOLE, HEAD + `void main(){
    o = (texture(s, u) * 4. + texture(s, u + d) + texture(s, u - d) + texture(s, u + vec2(d.x, -d.y)) + texture(s, u - vec2(d.x, -d.y))) / 8.; }`);
  const up = program(WHOLE, HEAD + `void main(){ vec2 e = d * 2.;
    o = (texture(s, u + vec2(e.x, 0)) + texture(s, u - vec2(e.x, 0)) + texture(s, u + vec2(0, e.y)) + texture(s, u - vec2(0, e.y))
      + 2. * (texture(s, u + d) + texture(s, u - d) + texture(s, u + vec2(d.x, -d.y)) + texture(s, u - vec2(d.x, -d.y)))) / 12.; }`);
  const fade = program(WHOLE, HEAD + "void main(){ o = texture(s, u) * k.x; }");
  const last = program(WHOLE, HEAD + `void main(){
    vec3 q = 1. - exp(-(texture(s, u).rgb + texture(b, u).rgb * k.x) * k.y);
    float most = max(q.r, max(q.g, q.b)), limit = texture(m, vec2(u.x, 1. - u.y)).r;
    q /= 1. + most * (1. / limit - 1.);                                                 // never brighter than the limit, and the faint is left as it is
    q += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9, 78.2))) * 43758.5) - .5) / 200.;   // no steps in the dark
    o = vec4(c + q * (1. - c), 1); }`);

  /** sizes[0..5]: the picture, each half as large as the one before. trail[0..1]: what the streaks leave behind. */
  let sizes: Target[] = [], trail: Target[] = [], W = 0, H = 0, D = 1;
  /** A quarter of the size: how bright each place may get. */
  const shade = gl.createTexture();
  const target = (w: number, h: number): Target => {
    const t = gl.createTexture()!, f = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, deep ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, deep ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    if (deep && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      deep = false; gl.deleteTexture(t); gl.deleteFramebuffer(f);
      return target(w, h);
    }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, f, w, h };
  };
  const forget = () => [...sizes, ...trail].forEach((x) => { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); });
  const size = () => {
    D = Math.min(2, devicePixelRatio || 1); W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.max(1, Math.round(W * D)); canvas.height = Math.max(1, Math.round(H * D));
    forget();
    sizes = Array.from({ length: 6 }, (_, i) => target(Math.max(1, canvas.width >> i), Math.max(1, canvas.height >> i)));
    trail = [target(canvas.width, canvas.height), target(canvas.width, canvas.height)];
  };
  const pass = (p: ReturnType<typeof program>, from: Target, to: Target | null, add = false, k = 1) => {
    gl.useProgram(p.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null);
    gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height);
    if (add) gl.enable(gl.BLEND); else gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, from.t); gl.uniform1i(p.at("s"), 0);
    gl.uniform2f(p.at("d"), 0.5 / from.w, 0.5 / from.h);
    if (p === fade) gl.uniform2f(p.at("k"), k, 0);
    if (p === last) {
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sizes[1].t); gl.uniform1i(p.at("b"), 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, shade); gl.uniform1i(p.at("m"), 2);
      gl.uniform3fv(p.at("c"), ground); gl.uniform2f(p.at("k"), bloom, exposure);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const marks = program(
    `layout(location=0) in vec2 at; layout(location=1) in vec4 ink; uniform vec2 S; uniform float D; out vec3 c;
     void main(){ c = ink.rgb; gl_Position = vec4(at.x / S.x * 2. - 1., 1. - at.y / S.y * 2., 0, 1); gl_PointSize = ink.a * D; }`,
    `in vec3 c; out vec4 o; uniform float R, D; void main(){ float r = length(gl_PointCoord - .5) * 2.; o = vec4(c * (R > .5 ? exp(-r * r * 3.5) : D), 1); }`); // a line is one pixel of the screen wide: the finer the screen, the brighter, so that a storm is as bright on each
  const buffer = gl.createBuffer(), array = gl.createVertexArray();
  gl.bindVertexArray(array); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8);
  gl.bindVertexArray(null);
  /** `n` points of six numbers each: x, y, red, green, blue, size. */
  const put = (list: Float32Array, n: number, mode: number) => {
    if (!n) return;
    gl.useProgram(marks.p); gl.uniform2f(marks.at("S"), W, H); gl.uniform1f(marks.at("D"), D); gl.uniform1f(marks.at("R"), mode === gl.POINTS ? 1 : 0);
    gl.bindVertexArray(array); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, list.subarray(0, n * 6), gl.DYNAMIC_DRAW);
    gl.drawArrays(mode, 0, n); gl.bindVertexArray(null);
  };

  return {
    size,
    /** `boxes`: { x, y, w, h, most }, middle and half sizes in CSS px, and how bright it may get there. */
    limit(boxes: readonly (Box & { most: number })[]) {
      const w = Math.max(1, W >> 2), h = Math.max(1, H >> 2), out = new Uint8Array(w * h);
      for (let j = 0, i = 0; j < h; j++) for (let l = 0; l < w; l++, i++) {
        const x = (l + 0.5) * (W / w), y = (j + 0.5) * (H / h);
        let k = 1;
        for (const o of boxes) k = Math.min(k, o.most + (1 - o.most) * smooth(0, SOFT, Math.hypot(Math.max(0, Math.abs(x - o.x) - o.w), Math.max(0, Math.abs(y - o.y) - o.h))));
        out[i] = Math.round(k * 255);
      }
      gl.bindTexture(gl.TEXTURE_2D, shade); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, out);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    },
    get w() { return W; },
    get h() { return H; },
    /** One picture. `keep`: how much of the trails is left. */
    draw(keep: number, lines: Float32Array, nl: number, dots: Float32Array, nd: number) {
      gl.blendFunc(gl.ONE, gl.ONE);
      pass(fade, trail[0], trail[1], false, keep);
      gl.enable(gl.BLEND); put(lines, nl, gl.LINES);
      trail.reverse();
      pass(fade, trail[0], sizes[0]);
      gl.enable(gl.BLEND); put(dots, nd, gl.POINTS);
      for (let i = 0; i < 5; i++) pass(down, sizes[i], sizes[i + 1]);
      for (let i = 5; i > 1; i--) pass(up, sizes[i], sizes[i - 1], true);
      pass(last, sizes[0], null);
    },
    /** The same picture once more, after `limit`. */
    again() { pass(last, sizes[0], null); },
    /** The context goes back. A browser has only a few. */
    free() { forget(); gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}

/* ---- the wind ----------------------------------------------------------------------------------------------------------- */

/** Dark, orange, red, pale: in this order from the foot of the ribbon to its top, as the fee tiers are. */
const HEAT = [[0.42, 0.17, 0.06], [1, 0.35, 0.06], [1, 0.19, 0.012], [1, 0.66, 0.32]];
/** Streaks for 1,000 square px in the wildest storm, and the most that any window gets. */
const DENSE = 67, MOST = 9000;
/** How far from a number the wind begins to give way, px. */
const ROUND = 30;
/** How bright it may get behind small words, and behind the numbers and the notes, which are orange. With the page's colours that is 4.5 to 1 or more,
    whatever the storm does. And how softly the limit ends, px. */
const LIMIT = { words: 0.3, numbers: 0.2 }, SOFT = 12;
/** The wind is worked out at the corners of a net, px from one to the next, and in between it is what lies between them. So a storm of
    9,000 streaks costs little more than a calm. */
const NET = 6, FROM = -72;
/** The arc of a new block: how fast it goes, and how it bends. */
const SWEEP = 820, bend = (y: number, h: number) => 70 * Math.cos((y / h - 0.5) * 2.6);

/** `random`: a seeded one, so the same storm at each load. `most`: fewer streaks for a slower device. */
export function storm(canvas: HTMLCanvasElement, random: () => number, most = MOST) {
  const made = glow(canvas, { ground: [0.05, 0.041, 0.034], bloom: 0.9, exposure: 0.95 });
  if (!made) return null;
  const light = made;
  const N = most;
  const X = new Float32Array(N), Y = new Float32Array(N), age = new Float32Array(N), life = new Float32Array(N), pace = new Float32Array(N), heat = new Uint8Array(N);
  const lines = new Float32Array((N + 400) * 12), dots = new Float32Array(500 * 6);

  /* The wind is the curl of a sum of waves, so nothing is squeezed together and nothing thins out. */
  const waves = Array.from({ length: 11 }, (_, i) => {
    const long = 330 * 0.78 ** i, way = (random() - 0.5) * 2.4;
    return { x: (TAU / long) * Math.cos(way), y: (TAU / long) * Math.sin(way), high: (long / TAU) * (i < 2 ? 0.55 : i < 6 ? 0.42 : 0.26), turn: (random() - 0.5) * (0.5 + i * 0.16), from: random() * TAU, now: 0 };
  });

  /* The net: across, down, and at each corner which way the wind goes, px a second, and its sine and cosine tables. */
  let across = 0, down = 0, vxs = new Float32Array(0), vys = vxs, side: { s: Float32Array; c: Float32Array }[] = [];
  const net = () => {
    across = Math.ceil((W + 40 - FROM) / NET) + 2; down = Math.ceil(H / NET) + 2;
    vxs = new Float32Array(across * down); vys = new Float32Array(across * down);
    side = waves.map((v) => ({ s: Float32Array.from({ length: down }, (_, j) => Math.sin(v.y * j * NET)), c: Float32Array.from({ length: down }, (_, j) => Math.cos(v.y * j * NET)) }));
  };
  const sums = { s: new Float32Array(0), a: new Float32Array(0), b: new Float32Array(0) };
  function blow(w: ReturnType<typeof weather>) {
    if (sums.s.length !== vxs.length) for (const k of ["s", "a", "b"] as const) sums[k] = new Float32Array(vxs.length);
    const { s, a, b } = sums;
    s.fill(0); a.fill(0); b.fill(0);
    waves.forEach((v, k) => {
      const { s: sj, c: cj } = side[k], ka = v.x * v.high * w.swirl, kb = v.y * v.high * w.swirl, ks = v.high * w.swirl;
      for (let i = 0; i < across; i++) {
        const q = v.x * (FROM + i * NET) + v.now, S = Math.sin(q), C = Math.cos(q);
        for (let j = 0, at = i; j < down; j++, at += across) { const sin = S * cj[j] + C * sj[j], cos = C * cj[j] - S * sj[j]; s[at] += ks * sin; a[at] += ka * cos; b[at] += kb * cos; }
      }
    });
    for (let j = 0, at = 0; j < down; j++) {
      // along the edges it blows straight
      const y = j * NET, e0 = between(y / 20, 0, 1), e1 = between((H - y) / 20, 0, 1), edge = e0 * e1, slope = (y < 20 ? 1 / 20 : 0) * e1 - (H - y < 20 ? 1 / 20 : 0) * e0;
      for (let i = 0; i < across; i++, at++) {
        const x = FROM + i * NET, here = w.wind * y + s[at] * edge;
        let gx = a[at] * edge, gy = w.wind + b[at] * edge + s[at] * slope;
        for (const o of numbers) {
          const dx = Math.abs(x - o.x) - o.w, dy = Math.abs(y - o.y) - o.h;
          if (dx > ROUND || dy > ROUND) continue;
          const ox = Math.max(dx, 0), oy = Math.max(dy, 0), far = Math.hypot(ox, oy);
          if (far < 0.5) gx = gy = 0;
          else if (far < ROUND) { // the nearer to a number, the more of the stream is that of the number itself: no streak crosses it
            const q = far / ROUND, r = q * q * (3 - 2 * q), R = (6 * q * (1 - q)) / ROUND, z = here - o.stream;
            gx = r * gx + ((z * R * ox) / far) * Math.sign(x - o.x);
            gy = r * gy + ((z * R * oy) / far) * Math.sign(y - o.y);
          }
        }
        vxs[at] = gy; vys[at] = -gx;
      }
    }
  }
  const inNumber = (x: number, y: number) => { for (const o of numbers) if (Math.abs(x - o.x) < o.w && Math.abs(y - o.y) < o.h) return true; return false; };

  let t = 0, W = 0, H = 0, room = N;
  /** Where the big numbers stand: middle and half sizes. */
  let numbers: (Box & { stream: number })[] = [];
  let full = 0, fee = 0, fullTo = 0, feeTo = 0, air = 1, clearing = 0, inkNow = 0.6, front = -1e4;
  /** Whether there was a wind in the last picture, or null before the first. */
  let stood: boolean | null = null;
  let due: number[] = [], comets: { x: number; y: number; size: number; ink: number }[] = [], flash: { x: number; y: number; t: number } | null = null, on = false;

  const born = (i: number, anywhere: boolean) => {
    const u = random() + fee * 0.55 - 0.28, k = u < 0.3 ? 0 : u < 0.74 ? 1 : u < 1.02 ? 2 : 3;
    heat[i] = k;
    X[i] = anywhere ? random() * (W + 60) - 40 : -20 * random();
    Y[i] = between(H * (0.94 - 0.29 * k) + (random() - 0.5) * H * (0.42 + 0.3 * full), 2, H - 2);
    age[i] = 0; life[i] = 1.6 + 3.4 * random(); pace[i] = 0.65 + 0.7 * random();
  };
  const stream = (x: number, y: number, swirl: number) => { let s = 0; for (const v of waves) s += v.high * Math.sin(v.x * x + v.y * y + v.now); return s * swirl; };
  /** Nothing is cut off at the upper and the lower edge. */
  const dim = (y: number) => Math.min(1, y / 16) * Math.min(1, (H - y) / 16);

  /** `part`: how much of its streaks a slow machine gets now. */
  function step(dt: number, part = 1) {
    t += dt; stood = on;
    full += (fullTo - full) * Math.min(1, dt * 2); fee += (feeTo - fee) * Math.min(1, dt * 2);
    if (clearing > 0) { clearing -= dt; air += (0.14 - air) * Math.min(1, dt * 3.4); } else air += (1 - air) * dt * 0.16;
    const w = weather(full, fee, air), n = on ? Math.floor(room * w.share * part) : 0;
    inkNow += (w.light - inkNow) * Math.min(1, dt * (w.light > inkNow ? 0.7 : 5));
    for (const v of waves) v.now = v.from + t * (v.turn * (1 + 2 * w.storm) - v.x * w.wind * 0.72);
    for (const o of numbers) o.stream = w.wind * o.y + stream(o.x, o.y, w.swirl);
    if (n) blow(w);

    /* in a strong storm a part of it lights up now and then, softly */
    if (w.storm > 0.55 && !flash && random() < dt * 0.42 * w.storm) flash = { x: W * (0.08 + 0.84 * random()), y: H * random(), t: 0 };
    if (flash && (flash.t += dt) > 0.5) flash = null;
    const flashing = flash ? Math.exp(-flash.t * 8) * (random() * 0.5 + 0.6) : 0;

    let nl = 0;
    const line = (x0: number, y0: number, x1: number, y1: number, r: number, g: number, b: number) => {
      let o = nl * 6; nl += 2;
      lines[o++] = x0; lines[o++] = y0; lines[o++] = r; lines[o++] = g; lines[o++] = b; lines[o++] = 1;
      lines[o++] = x1; lines[o++] = y1; lines[o++] = r; lines[o++] = g; lines[o++] = b; lines[o] = 1;
    };
    const sweeping = front > -1e3;
    for (let i = 0; i < n; i++) {
      age[i] += dt;
      if (age[i] > life[i] || X[i] > W + 30 || X[i] < -60) born(i, age[i] > life[i]);
      const x = X[i], y = Y[i];
      if (inNumber(x, y)) { age[i] = 1e3; continue; }
      const u = (x - FROM) / NET, v = y / NET, l = u | 0, k = v | 0, fu = u - l, fv = v - k, at = k * across + l;
      const c00 = (1 - fu) * (1 - fv), c10 = fu * (1 - fv), c01 = (1 - fu) * fv, c11 = fu * fv;
      const past = sweeping ? x - front - bend(y, H) : 0, near = sweeping ? Math.exp(-((past / 38) ** 2)) : 0;
      const vx = (vxs[at] * c00 + vxs[at + 1] * c10 + vxs[at + across] * c01 + vxs[at + across + 1] * c11) * pace[i] + near * 230;
      const vy = (vys[at] * c00 + vys[at + 1] * c10 + vys[at + across] * c01 + vys[at + across + 1] * c11) * pace[i];
      if (sweeping && past < -20 && age[i] < life[i] - 0.35 && random() < dt * 12) age[i] = life[i] - 0.35; // behind the arc they go out
      const nx = x + vx * dt, ny = between(y + vy * dt, 1, H - 1), fast = Math.hypot(vx, vy);
      const lit = flash && flashing ? flashing * Math.exp(-((x - flash.x) ** 2 + ((y - flash.y) * 1.7) ** 2) / 9000) * 7 : 0;
      const ink = Math.min(1, age[i] * 2.2) * Math.min(1, (life[i] - age[i]) * 2.5) * inkNow * dim(y)
        * (0.05 + 0.17 * Math.min(1.3, fast / 300)) * (0.3 + 3.1 * (pace[i] - 0.65) ** 2 * (pace[i] > 1.12 ? 2.4 : 1)) * (1 + near * 3.2 + lit);
      const c = HEAT[heat[i]];
      line(x, y, nx, ny, c[0] * ink, c[1] * ink, c[2] * ink);
      X[i] = nx; Y[i] = ny;
    }

    /* a new payment: a comet, faster than the wind, that keeps clear of the numbers */
    due = due.filter((at) => { if (at > t) return true; comets.push({ x: -10, y: H * (0.12 + 0.76 * random()), size: 0.8 + random() * 0.6, ink: 0.35 + random() * 0.6 }); return false; });
    let nd = 0;
    const dot = (x: number, y: number, r: number, g: number, b: number, size: number) => { if (nd < 499) dots.set([x, y, r, g, b, size], nd++ * 6); };
    comets = comets.filter((c) => {
      let a = 0, b = 0;
      for (const v of waves) { const q = v.x * c.x + v.y * c.y + v.now, k = v.high * Math.cos(q) * w.swirl; a += v.x * k; b += v.y * k; }
      const x = c.x, y = c.y;
      c.x += (w.wind * 1.5 + 70 + b * 0.6) * dt; c.y = between(c.y - a * 0.6 * dt, 8, H - 9);
      for (const o of numbers) { const dx = Math.abs(c.x - o.x) - o.w - 6, dy = Math.abs(c.y - o.y) - o.h - 7; if (dx < 0 && dy < 0) c.y += Math.sign(c.y - o.y || 1) * Math.min(4, -dy); }
      const k = c.ink * dim(c.y);
      if (nl < (N + 390) * 2) for (const o of [-0.5, 0, 0.5]) line(x, y + o, c.x, c.y + o, k * 0.34, k * 0.18, k * 0.06);
      dot(c.x, c.y, k, 0.62 * k, 0.26 * k, 3.2 * c.size);
      return c.x < W + 20;
    });

    /* a new block: the arc */
    if (sweeping) {
      for (let y = 2; y < H; y += 3.2) { const k = 0.2 * Math.sin((Math.PI * y) / H) * dim(y); dot(front + bend(y, H), y, k, 0.42 * k, 0.1 * k, 16); }
      front += dt * SWEEP;
      if (front > W + 400) front = -1e4;
    }
    light.draw(on ? Math.exp(-dt / w.trail) : 0, lines, nl, dots, nd); // without a list that counts, no trail stays either
  }

  return {
    /** After the canvas has another size, or the words stand elsewhere. All lists hold boxes in CSS px: { x, y, w, h }, x and y the middle, w and h half.
        `notes`: which of the small ones say how old a number is. */
    room(big: readonly Box[], small: readonly Box[], notes: readonly Box[]) {
      numbers = big.map((o) => ({ ...o, stream: 0 }));
      if (canvas.clientWidth !== W || canvas.clientHeight !== H) {
        light.size(); W = light.w; H = light.h; net(); room = Math.min(N, Math.round((DENSE * W * H) / 1000));
        for (let i = 0; i < N; i++) { born(i, true); age[i] = random() * life[i]; }
      }
      light.limit([...small.map((o) => ({ ...o, most: LIMIT.words })), ...[...big, ...notes].map((o) => ({ ...o, most: LIMIT.numbers }))]);
      if (stood !== null) light.again(); // a picture that stands has to be dark behind new words too
    },
    /** `share`: pending weight over one block's median, null without a fresh list. `rate`: the median fee rate, piconero per weight. */
    set(share: number | null, rate: number | null) {
      on = share !== null;
      if (share !== null) [fullTo, feeTo] = [fullOf(share), rate ? feeOf(rate) : 0];
    },
    /** `n` payments came in, and the next answer is `within` seconds away: so long they take to come by. */
    pay(n: number, within: number) { for (let i = 0; i < Math.min(n, 60); i++) due.push(t + random() * within); },
    /** A block was found. */
    block() { front = -120; clearing = 1.1; },
    step,
    /** One picture that stands, for a reader who wants no motion. There is another one only when the pool or the fee has moved
        by a twentieth of its scale, or with `anew`: after another size the canvas is empty. */
    still(anew = false) {
      if (!anew && stood === on && (!on || Math.max(Math.abs(fullTo - full), Math.abs(feeTo - fee)) < 0.05)) return;
      full = fullTo; fee = feeTo; air = 1; clearing = 0; front = -1e4; due = []; comets = [];
      for (let i = 0; i < 90; i++) step(0.03);
    },
    free: light.free,
  };
}

export type Wind = NonNullable<ReturnType<typeof storm>>;
