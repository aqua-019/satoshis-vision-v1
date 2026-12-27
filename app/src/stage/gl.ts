/**
 * Light added up from points, lines and veils in 16-bit float, with depth of field and two blooms.
 * Taken over one to one from docs/v7-mockups/pages/kit/gl.js; the shaders are the same text.
 * What is new: a scene's buffers are an object that is given back, and a picture can be drawn off
 * the screen for a Photo.
 */
import type { Geo, V3 } from "./types";

const VHEAD = `#version 300 es
precision highp float;
layout(location=0) in vec3 a_p; layout(location=1) in vec3 a_q; layout(location=2) in vec3 a_c; layout(location=3) in vec4 a_k;
uniform mat4 u_vp; uniform vec3 u_eye; uniform float u_t,u_mode,u_pr,u_fpx,u_focus,u_ap,u_fn,u_ff,u_in; uniform float u_a[64];
#define u_mo 1.
#define u_m vec4(u_a[56],u_a[57],u_a[58],u_a[59])
#define u_n vec4(u_a[60],u_a[61],u_a[62],u_a[63])
out vec3 v_col; out float v_soft,v_ring;
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 bez(vec3 a,vec3 b,vec3 c,float t){float u=1.-t;return a*u*u+b*2.*u*t+c*t*t;}
float gs(float x,float w){x/=w;return exp(-x*x);}
`;
const VMAIN = `
void main(){
  float size=a_k.w, dof=1.; vec3 p=a_p,c=a_c;
  scene(a_k.x,a_k.y,a_k.z,p,a_q,c,size,dof);
  float z_=1.-u_in; if(z_>.001){ float s_=a_k.y; vec3 d_=vec3(h1(s_*91.7+a_p.x*.013)-.5,h1(s_*37.1+a_p.y*.017)-.36,h1(s_*53.3+a_p.z*.011)-.5); p+=d_*z_*z_*(260.+1200.*h1(s_*17.9)); c*=u_in; }
  vec4 cp=u_vp*vec4(p,1.); float w=max(cp.w,1.), zc=u_fpx/w, px=size*zc, mn=u_pr*1.05;
  float core=max(px,mn), coc=u_ap*u_pr*abs(w-u_focus)/w*dof, ps=min(core+coc,110.*u_pr), k=core/ps;
  c*=clamp(px/mn,.22,1.); if(u_mode<.5)c*=mix(1.,k*k,.94);
  c*=1.-smoothstep(u_fn,u_ff,w);
  gl_PointSize=ps; v_soft=clamp((core/u_pr-2.)/5.,0.,1.); v_ring=clamp((coc/u_pr-2.5)/6.,0.,1.);
  v_col=c; gl_Position=(u_mode<.5&&max(c.r,max(c.g,c.b))<.0012)||cp.w<1.?vec4(2.,2.,2.,1.):cp;
}`;
const FPT = `#version 300 es
precision highp float;
in vec3 v_col; in float v_soft,v_ring; uniform float u_mode; out vec4 o;
void main(){ float a=1.;
  if(u_mode<.5){ float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard; float s=1.-d;
    float soft=mix(1.,min(1.,s*s*1.5+pow(s,6.)*1.2),v_soft), disc=smoothstep(1.,.84,d)*(.72+.5*smoothstep(.5,.92,d)); a=mix(soft,disc,v_ring); }
  o=vec4(v_col*a,1.); }`;
const VQ = `#version 300 es
void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(p*2.-1.,0.,1.); }`;
const FB = `#version 300 es
precision highp float;
uniform sampler2D u_tex; uniform vec2 u_size,u_dir; uniform float u_k; out vec4 o;
void main(){ vec2 uv=gl_FragCoord.xy/u_size; vec3 c=texture(u_tex,uv).rgb*.227;
  c+=(texture(u_tex,uv+u_dir*1.385).rgb+texture(u_tex,uv-u_dir*1.385).rgb)*.316;
  c+=(texture(u_tex,uv+u_dir*3.231).rgb+texture(u_tex,uv-u_dir*3.231).rgb)*.070;
  o=vec4(c*u_k,1.); }`;
const FC = `#version 300 es
precision highp float;
uniform sampler2D u_s,u_b1,u_b2,u_b3; uniform vec2 u_res; uniform float u_bloom,u_exp,u_vig; uniform vec4 u_g[4]; uniform vec3 u_gc[4]; uniform vec3 u_bg; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 f=gl_FragCoord.xy, uv=f/u_res; vec3 s=texture(u_s,uv).rgb, b=texture(u_b1,uv).rgb*.55+texture(u_b2,uv).rgb*.8+texture(u_b3,uv).rgb*.7;
  vec3 x=(s+b*u_bloom)*u_exp; float L=max(x.r,max(x.g,x.b)); vec3 c=L>1e-5?x*((1.-exp(-L))/L):vec3(0.); c=mix(c,vec3(1.),smoothstep(2.2,9.,L)*.7);
  vec3 bg=u_bg; for(int i=0;i<4;i++){ vec2 d=(f-u_g[i].xy)/u_res.y; d.y*=u_g[i].w; bg+=u_gc[i]*exp(-dot(d,d)*u_g[i].z); }
  vec2 v=uv-.5; float vg=1.-dot(v,v)*u_vig; bg*=vg; c*=mix(1.,vg,.5);
  c=bg+c*(1.-bg*.5); c+=(h(f)-.5)/170.;
  o=vec4(c,1.); }`;

export interface Prog { p: WebGLProgram; U: Record<string, WebGLUniformLocation | null> }
/** The buffers of one scene. */
export interface Mesh { vao: WebGLVertexArrayObject; all: WebGLBuffer[]; n: number; nl: number; nt: number }
/** All that one picture needs beside its points. */
export interface Shot {
  vp: Float32Array; eye: V3; fpx: number; pr: number; t: number; inn: number; a: Float32Array;
  exp: number; ap: number; focus: number; fog: [number, number]; bloom: number; vig: number; bg: V3;
  glow: [number, number, number, number, V3][];
}
interface Target { fb: WebGLFramebuffer; tx: WebGLTexture; w: number; h: number }

export function makeStage(gl: WebGL2RenderingContext) {
  const sh = (t: number, s: string) => {
    const x = gl.createShader(t)!;
    gl.shaderSource(x, s); gl.compileShader(x);
    if (gl.getShaderParameter(x, gl.COMPILE_STATUS)) return x;
    const why = gl.getShaderInfoLog(x) ?? "";
    gl.deleteShader(x);
    throw new Error("shader: " + why.trim().split("\n")[0]);
  };
  const prog = (v: string, f: string): Prog => {
    const a = sh(gl.VERTEX_SHADER, v), b = sh(gl.FRAGMENT_SHADER, f), p = gl.createProgram()!;
    gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); gl.deleteShader(a); gl.deleteShader(b);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { const why = gl.getProgramInfoLog(p) ?? ""; gl.deleteProgram(p); throw new Error("shader: " + why.trim().split("\n")[0]); }
    const U: Prog["U"] = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i)!; U[a.name.replace(/\[0\]$/, "")] = gl.getUniformLocation(p, a.name); }
    return { p, U };
  };
  const QP = prog(VQ, FB), CP = prog(VQ, FC);
  let hdr = !!gl.getExtension("EXT_color_buffer_float") || !!gl.getExtension("EXT_color_buffer_half_float");
  const F = (): Target => ({ fb: gl.createFramebuffer()!, tx: gl.createTexture()!, w: 0, h: 0 });
  const scene = F(), half = F(), q1 = F(), q2 = F(), e1 = F(), e2 = F(), s1 = F(), s2 = F();
  const size = (f: Target, w: number, h: number, deep = hdr) => {
    if (f.w === w && f.h === h) return;
    f.w = w; f.h = h; gl.bindTexture(gl.TEXTURE_2D, f.tx);
    if (deep) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.tx, 0);
    if (deep && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { hdr = false; f.w = 0; size(f, w, h); }
  };
  const quad = (a: Target, b: Target, dx: number, dy: number) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.viewport(0, 0, b.w, b.h); gl.useProgram(QP.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.tx);
    gl.uniform1i(QP.U.u_tex, 0); gl.uniform2f(QP.U.u_size, b.w, b.h); gl.uniform2f(QP.U.u_dir, dx, dy); gl.uniform1f(QP.U.u_k, 1); gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  function draw(P: Prog, m: Mesh, st: Shot, W: number, H: number, to: WebGLFramebuffer | null): void {
    const U = P.U; size(scene, W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fb); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.p);
    const f1 = (k: string, v: number) => { if (U[k]) gl.uniform1f(U[k], v); };
    gl.uniformMatrix4fv(U.u_vp, false, st.vp); if (U.u_eye) gl.uniform3fv(U.u_eye, st.eye); if (U.u_a) gl.uniform1fv(U.u_a, st.a);
    f1("u_t", st.t); f1("u_pr", st.pr); f1("u_fpx", st.fpx); f1("u_focus", st.focus); f1("u_ap", st.ap); f1("u_fn", st.fog[0]); f1("u_ff", st.fog[1]); f1("u_in", st.inn);
    gl.bindVertexArray(m.vao);
    if (m.nt) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.all[5]); f1("u_mode", 2); gl.drawElements(gl.TRIANGLES, m.nt, gl.UNSIGNED_INT, 0); }
    if (m.nl) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.all[4]); f1("u_mode", 1); gl.drawElements(gl.LINES, m.nl, gl.UNSIGNED_INT, 0); }
    f1("u_mode", 0); gl.drawArrays(gl.POINTS, 0, m.n); gl.bindVertexArray(null); gl.disable(gl.BLEND);
    const h = (n: number) => [Math.max(2, W >> n), Math.max(2, H >> n)], [hw, hh] = h(1), [qw, qh] = h(2), [ew, eh] = h(3), [sw, sh2] = h(5);
    size(half, hw, hh); size(q1, qw, qh); size(q2, qw, qh); size(e1, ew, eh); size(e2, ew, eh); size(s1, sw, sh2); size(s2, sw, sh2);
    quad(scene, half, 0, 0); quad(half, q1, 1 / qw, 0); quad(q1, q2, 0, 1 / qh); quad(q2, q1, 2.2 / qw, 0); quad(q1, q2, 0, 2.2 / qh);
    quad(q2, e1, 1 / ew, 0); quad(e1, e2, 0, 1 / eh); quad(e2, e1, 2.4 / ew, 0); quad(e1, e2, 0, 2.4 / eh);
    quad(e2, s1, 1 / sw, 0); quad(s1, s2, 0, 1 / sh2); quad(s2, s1, 2.2 / sw, 0); quad(s1, s2, 0, 2.2 / sh2);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, W, H); gl.useProgram(CP.p); const C = CP.U;
    ([[scene, "u_s"], [q2, "u_b1"], [e2, "u_b2"], [s2, "u_b3"]] as const).forEach((a, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, a[0].tx); gl.uniform1i(C[a[1]], i); });
    gl.uniform2f(C.u_res, W, H); gl.uniform1f(C.u_bloom, st.bloom); gl.uniform1f(C.u_exp, hdr ? st.exp : 1.3); gl.uniform1f(C.u_vig, st.vig);
    const g = new Float32Array(16), gc = new Float32Array(12);
    for (let i = 0; i < 4; i++) { const v = st.glow[i]; if (v) { g.set([v[0] * W, (1 - v[1]) * H, v[2], v[3]], i * 4); gc.set(v[4], i * 3); } else g.set([0, 0, 99, 1], i * 4); }
    gl.uniform4fv(C.u_g, g); gl.uniform3fv(C.u_gc, gc); gl.uniform3fv(C.u_bg, st.bg);
    gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
  }

  return {
    draw,
    program: (glsl: string): Prog => prog(VHEAD + glsl + VMAIN, FPT),
    upload(G: Geo): Mesh {
      const vao = gl.createVertexArray()!, all = [0, 1, 2, 3, 4, 5].map(() => gl.createBuffer()!);
      gl.bindVertexArray(vao);
      ([[G.P, 3], [G.Q, 3], [G.C, 3], [G.K, 4]] as const).forEach((d, i) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, all[i]); gl.bufferData(gl.ARRAY_BUFFER, d[0].subarray(0, G.n * d[1]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, d[1], gl.FLOAT, false, 0, 0);
      });
      gl.bindVertexArray(null);
      [G.L, G.T].forEach((d, i) => { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, all[4 + i]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(d), gl.STATIC_DRAW); });
      return { vao, all, n: G.n, nl: G.L.length, nt: G.T.length };
    },
    /** A scene's buffers, if it got that far, and its program go back. */
    free(m: Mesh | null, p?: Prog): void {
      if (m) { gl.deleteVertexArray(m.vao); m.all.forEach((b) => gl.deleteBuffer(b)); }
      if (p) gl.deleteProgram(p.p);
    },
    /** No stage is open: the big textures go back, too. */
    small(): void { [scene, half, q1, q2, e1, e2, s1, s2].forEach((f) => size(f, 1, 1)); },
    /** One picture off the screen, top row first. */
    read(P: Prog, m: Mesh, st: Shot, W: number, H: number): Uint8ClampedArray<ArrayBuffer> {
      const o = F(), px = new Uint8Array(W * H * 4), out = new Uint8ClampedArray(px.length);
      size(o, W, H, false); draw(P, m, st, W, H, o.fb);
      gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      gl.deleteFramebuffer(o.fb); gl.deleteTexture(o.tx);
      for (let y = 0; y < H; y++) out.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
      return out;
    },
  };
}
