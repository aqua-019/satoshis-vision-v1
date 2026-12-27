/* The drawing. One vertex shader decides what every grain is on the day shown. Its light adds up in a buffer of 16-bit floats,
   glows, and is brought down to what a screen can show. The shaders are those of docs/v7-mockups/tree.html, line for line, but
   for `u_share`: where only a part of the filling is drawn (./parts.ts), it carries the light of all of it. */

import { AHEAD } from "./facts.ts";
import type { Shape } from "./geometry.ts";
import { pause } from "./pause.ts";

const GRAINS = `#version 300 es
precision highp float;
layout(location=0) in vec3 a_p; layout(location=1) in vec2 a_t; layout(location=2) in vec4 a_k;
uniform mat4 u_vp; uniform float u_T,u_clock,u_front,u_pulse,u_mode,u_pr,u_fpx,u_mo,u_room,u_talk,u_fog,u_wood,u_pd,u_share;
out vec3 v_col; out float v_soft;
const vec3 HEART=vec3(.62,.27,.05),SAP=vec3(.10,.82,.35),DEEP=vec3(.04,.36,.15),OPEN=vec3(.14,1.,.44),TIP=vec3(.72,1.,.82),MERG=vec3(1.,.40,.02),HOT=vec3(1.,.74,.38),CLSD=vec3(.34,.40,.38),MINT=vec3(.42,.95,.76),ROOT=vec3(.55,.25,.06),TAG=vec3(1.,.85,.72),COOL=vec3(.50,.78,1.),SKY=vec3(.80,.74,1.),GHOST=vec3(1.,.62,.36);
void main(){
  float kind=a_k.x, seed=a_k.y, g=a_k.z, size=a_k.w;
  float age=u_T-a_t.x, vis=smoothstep(0.,.25,age);
  float endDay=abs(a_t.y); bool hasEnd=endDay<9000.&&kind>.5&&(kind<12.5||kind>13.5); float mgd=(hasEnd&&a_t.y>0.)?1.:0., cld=(hasEnd&&a_t.y<0.)?1.:0.;
  vec3 p=a_p, c=vec3(0.); float line=0., ex=.5, dens=0., share=1.;
  vec4 cp=u_vp*vec4(p,1.); float zc=u_fpx/max(cp.w,1.)/u_pr;
  float s3=fract(seed*7.13), w=s3<.333?.861:(s3<.666?.662:.537);
  float gl=pow(max(0.,sin(g*.011-u_clock*w+seed*18.85)),28.)*u_mo;
  float pu=exp(-pow((g-u_front)/85.,2.))*u_pulse;
  float tw=1.+.24*sin(u_clock*(1.1+.9*fract(seed*3.7))+seed*40.)*u_mo;
  float rec=exp(-max(age,0.)/16.), flash=age>0.?exp(-age/.7):0.;
  if(kind<.5){ float young=exp(-max(age,0.)/430.), tipg=age>0.?exp(-age/2.5):0.; share=u_share;
    float lim=size>1.5?4.5:(size>1.2?1.7:1.), wg=clamp(a_t.y,.05,1.), old=smoothstep(1400.,3600.,age); vec3 b=mix(mix(DEEP,SAP,young),HEART*.55,old*.55); c=(b*(.014+.040*young)*u_wood*lim*clamp(zc/2.2,.3,1.)+TIP*tipg*.22)*wg+(fract(seed*5.3)<.3?HOT:TIP)*gl*.34+HOT*pu*.3; line=1.; dens=1.; }
  else if(kind<5.5){ float f=g, since=max(u_T-endDay,0.), m=mgd*step(endDay,u_T), cl=cld*step(endDay,u_T), fl=m*exp(-since/1.3), cool=exp(-since/110.);
    if(cld>.5)vis*=1.-smoothstep(endDay+(1.-f)*4.-.2,endDay+1.+(1.-f)*4.,u_T);
    vec3 mc=mix(HEART*.8,MERG,cool); float mi=mix(.30,1.,cool), far=clamp(zc/1.4,.5,1.)*smoothstep(-.03,.3,f)*.8;
    if(kind<1.5){ c=(mix(mix(OPEN*(.40*(.5+.8*rec)),mc*.42*mi,m),CLSD*.2,cl)+MERG*1.1*fl+TIP*flash*.5)*far; line=1.; dens=1.; if(u_mode<.5)share=u_share; }
    else if(kind<2.5){ c=mix(mix(MINT,mc*mi,m),CLSD,cl)*(.50*(.55+.7*rec+1.2*flash)); }
    else if(kind<3.5){ c=(mix(mix(TIP*(.8*(.6+.4*rec+.8*flash)),mix(HEART,HOT,cool)*(.25+.6*cool),m),CLSD*.5,cl)+HOT*fl)*tw*far; }
    else if(kind<4.5){ c=mix(mix(SAP*.58*(.5+rec+flash),mc*.3*mi,m),CLSD*.25,cl); line=1.; ex=.6; }
    else { c=mix(mix(TIP*(.85*(.55+.5*rec+1.1*flash)),mix(HEART,HOT,cool)*(.3+.6*cool),m),CLSD,cl)*tw; } }
  else if(kind<6.5){ c=ROOT*.12+HOT*pu*.6+HOT*gl*.2; if(size>2.)c=HOT*.7*tw; else { dens=1.; share=u_share; } line=1.; vis=1.; }
  else if(kind<7.5){ float h=fract(g*.37); c=mix(COOL,vec3(.62,.95,.90),h)*(.05+.62*exp(-max(age,0.)/11.)+1.2*flash)*tw*u_talk*clamp(zc/2.,.22,1.); }
  else if(kind<8.5){ float cool=exp(-max(age,0.)/260.); c=mix(HEART*.9,MERG,cool)*((g>.5?.6:.45)*(.22+.78*cool)+2.2*flash)*tw*clamp(zc/1.5,.35,1.); }
  else if(kind<9.5){ if(g<.5)c=TAG*(.6*(.6+2.*flash))*tw; else if(g<1.5)c=vec3(.30,.78,.52)*.10; else if(g<2.5)c=vec3(1.,.82,.45)*(.16+flash); else c=SKY*(.16+.4*exp(-max(age,0.)/14.)+1.6*flash)*tw*clamp(zc/1.5,.4,1.); dens=1.; }
  else if(kind<10.5){ c=vec3(.10,.24,.17)*.6*tw; p+=vec3(sin(u_clock*.07+seed*40.),cos(u_clock*.05+seed*31.),sin(u_clock*.06+seed*17.))*9.*u_mo; vis=1.; cp=u_vp*vec4(p,1.); }
  else if(kind<11.5){ float ah=a_t.x-u_T, wn=(ah>0.&&ah<${AHEAD}.)?1.:0.;
    if(g>-.5){ vis=wn*(1.-ah/${AHEAD}.)*step(g,u_T); c=GHOST*.5*(.35+.65*u_room)*(.6+.4*tw); }
    else if(g>-1.5){ vis=wn*(1.-.55*ah/${AHEAD}.); c=GHOST*(fract(seed*3.)>.5?.22:.11)*u_room; }
    else { vis=wn; c=GHOST*.24*(.4+.6*u_room); } }
  else if(kind<12.5){ c=TIP*(.5*(.5+.5*rec+1.4*flash))*tw; }
  else if(kind<13.5){ c=GHOST*.03*clamp(zc/2.2,.3,1.)+HOT*gl*.1; line=1.; dens=1.; share=u_share; }
  else { c=vec3(.16,.30,.22)*.34; vis=1.; }
  float px=size*pow(zc,ex)*.84*u_pr;
  float mn=u_pr*1.05; c*=clamp(px/mn,.30,1.);
  float ps=clamp(px,mn,64.*u_pr); gl_PointSize=ps; v_soft=clamp((ps/u_pr-2.)/5.,0.,1.);
  if(u_mode>.5)c*=line*.62*min(1.6,u_pr/1.7)*clamp(zc*.9,.3,1.)/share; else if(dens>.5)c*=mix(1./(u_pd*share),1.,smoothstep(2.5,11.,zc));   // more points on the same fibre carry the same light
  c*=mix(1.,.5,smoothstep(u_fog*.85,u_fog*1.7,cp.w));
  v_col=c*vis;
  gl_Position=(u_mode<.5&&vis<.002)?vec4(2.,2.,2.,1.):cp;
}`;
const GRAIN = `#version 300 es
precision highp float;
in vec3 v_col; in float v_soft; uniform float u_mode; out vec4 o;
void main(){ float a=1.;
  if(u_mode<.5){ float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard; float s=1.-d; a=mix(1.,min(1.,s*s*1.5+pow(s,6.)*1.2),v_soft); }
  o=vec4(v_col*a,1.); }`;
const SHEET = `#version 300 es
void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(p*2.-1.,0.,1.); }`;
const GLOW = `#version 300 es
precision highp float;
uniform sampler2D u_tex; uniform vec2 u_size,u_dir; out vec4 o;
void main(){ vec2 uv=gl_FragCoord.xy/u_size; vec3 c=texture(u_tex,uv).rgb*.227;
  c+=(texture(u_tex,uv+u_dir*1.385).rgb+texture(u_tex,uv-u_dir*1.385).rgb)*.316;
  c+=(texture(u_tex,uv+u_dir*3.231).rgb+texture(u_tex,uv-u_dir*3.231).rgb)*.070;
  o=vec4(c,1.); }`;
const SCREEN = `#version 300 es
precision highp float;
uniform sampler2D u_s,u_b1,u_b2; uniform vec2 u_res,u_c1,u_c2; uniform float u_exp; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 f=gl_FragCoord.xy, uv=f/u_res; vec3 s=texture(u_s,uv).rgb, b=texture(u_b1,uv).rgb*.6+texture(u_b2,uv).rgb*.95;
  vec3 x=(s+b)*u_exp; float L=max(x.r,max(x.g,x.b)); vec3 c=L>1e-5?x*((1.-exp(-L))/L):vec3(0.); c=mix(c,vec3(1.),smoothstep(2.2,9.,L)*.7);
  vec3 bg=vec3(.0196,.0196,.0235); vec2 d=(f-u_c1)/u_res.y; bg+=vec3(.004,.018,.010)*exp(-dot(d,d)*3.2); d=(f-u_c2)/u_res.y; d.y*=2.4; bg+=vec3(.028,.011,.002)*exp(-dot(d,d)*9.);
  vec2 v=uv-.5; bg*=1.-dot(v,v)*.6;
  c=bg+c*(1.-bg*.5); c+=(h(f)-.5)/255.;
  o=vec4(c,1.); }`;

const FLOATS = ["T", "clock", "front", "pulse", "pr", "fpx", "mo", "room", "talk", "fog", "pd"] as const;
/** What a frame shows: the numbers the shaders ask for, how many eighths of the filling, and the middles of the two glows behind. */
export interface Frame extends Record<(typeof FLOATS)[number], number> { vp: Float32Array; eighths: number; c1: readonly number[]; c2: readonly number[] }
interface Buffer { fb: WebGLFramebuffer; tx: WebGLTexture; w: number; h: number }

/** In pieces of a megabyte, so that no piece holds the page up. */
const PIECE = 1 << 18;

export async function openPen(gl: WebGL2RenderingContext) {
  /* ---------- the buffers light is gathered in ---------- */
  let deep = !!(gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float"));
  const buffer = (): Buffer => ({ fb: gl.createFramebuffer()!, tx: gl.createTexture()!, w: 0, h: 0 });
  const size = (b: Buffer, w: number, h: number): void => {
    if (b.w === w && b.h === h) return;
    b.w = w; b.h = h;
    gl.bindTexture(gl.TEXTURE_2D, b.tx);
    if (deep) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, b.tx, 0);
  };
  const [scene, half, q1, q2, e1, e2] = Array.from({ length: 6 }, buffer);
  if (deep) {
    // Asked once, of a buffer of four points: whoever asks waits for everything the card still has to do.
    size(scene, 2, 2);
    deep = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    scene.w = 0;
  }

  /* ---------- the programs, which the browser makes at the same time and beside the page ---------- */
  const ready = gl.getExtension("KHR_parallel_shader_compile");
  const program = (vertex: string, fragment: string): WebGLProgram => {
    const p = gl.createProgram()!;
    for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    return p;
  };
  const made: WebGLProgram[] = [];
  for (const [vertex, fragment] of [[GRAINS, GRAIN], [SHEET, GLOW], [SHEET, SCREEN]]) {
    await pause();
    made.push(program(vertex, fragment));
  }
  const [grains, glow, screen] = await Promise.all(made.map(async (p) => {
    while (ready && !gl.getProgramParameter(p, ready.COMPLETION_STATUS_KHR)) await pause(20);
    await pause();
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`a shader did not link: ${gl.getProgramInfoLog(p) ?? "the context is lost"}`);
    // looked up now, for the first one asked waits for the card
    const at = new Map(Array.from({ length: gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) }, (_, i) => gl.getActiveUniform(p, i)!.name).map((name) => [name.slice(2), gl.getUniformLocation(p, name)]));
    return { p, at: (name: string) => at.get(name) ?? null };
  }));

  const vao = gl.createVertexArray();
  let points: number[] = [], lines: number[] = [];

  /** Draws one buffer into another, blurred along a direction. */
  const spread = (from: Buffer, to: Buffer, dx: number, dy: number): void => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb);
    gl.viewport(0, 0, to.w, to.h);
    gl.bindTexture(gl.TEXTURE_2D, from.tx);
    gl.uniform2f(glow.at("size"), to.w, to.h);
    gl.uniform2f(glow.at("dir"), dx, dy);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return {
    /** Gives the grains to the graphics card, and lets go of them here. */
    async load(shape: Shape, signal: AbortSignal): Promise<void> {
      const put = async (target: number, data: Float32Array | Uint32Array): Promise<void> => {
        const b = gl.createBuffer();
        gl.bindBuffer(target, b);
        gl.bufferData(target, data.byteLength, gl.STATIC_DRAW);
        for (let a = 0; a < data.length && !signal.aborted; a += PIECE) {
          gl.bufferSubData(target, a * 4, data, a, Math.min(PIECE, data.length - a));
          await pause();
        }
      };
      gl.bindVertexArray(vao);
      for (const [slot, name, width] of [[0, "Ap", 3], [1, "At", 2], [2, "Ak", 4]] as const) {
        await put(gl.ARRAY_BUFFER, shape[name]);
        gl.enableVertexAttribArray(slot);
        gl.vertexAttribPointer(slot, width, gl.FLOAT, false, 0, 0);
        shape[name] = new Float32Array();
      }
      await put(gl.ELEMENT_ARRAY_BUFFER, shape.Ix);
      shape.Ix = new Uint32Array();
      gl.bindVertexArray(null);
      ({ points, lines } = shape);
    },

    draw(f: Frame): void {
      const { width: W, height: H } = gl.canvas, share = f.eighths / 8;
      size(scene, W, H);
      gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fb);
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(grains.p);
      gl.uniformMatrix4fv(grains.at("vp"), false, f.vp);
      for (const k of FLOATS) gl.uniform1f(grains.at(k), f[k]);
      gl.uniform1f(grains.at("wood"), deep ? 1 : 0.55);
      gl.uniform1f(grains.at("share"), share);
      gl.bindVertexArray(vao);
      gl.uniform1f(grains.at("mode"), 1);
      gl.drawElements(gl.LINES, lines[f.eighths] * 2, gl.UNSIGNED_INT, 0);
      gl.uniform1f(grains.at("mode"), 0);
      gl.drawArrays(gl.POINTS, 0, points[f.eighths]);
      gl.bindVertexArray(null);
      gl.disable(gl.BLEND);

      const at = (n: number): [number, number] => [Math.max(2, W >> n), Math.max(2, H >> n)], [qw, qh] = at(2), [ew, eh] = at(3);
      size(half, ...at(1));
      for (const b of [q1, q2]) size(b, qw, qh);
      for (const b of [e1, e2]) size(b, ew, eh);
      gl.useProgram(glow.p);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(glow.at("tex"), 0);
      spread(scene, half, 0, 0);
      spread(half, q1, 1 / qw, 0); spread(q1, q2, 0, 1 / qh); spread(q2, q1, 2.2 / qw, 0); spread(q1, q2, 0, 2.2 / qh);
      spread(q2, e1, 1 / ew, 0); spread(e1, e2, 0, 1 / eh); spread(e2, e1, 2.4 / ew, 0); spread(e1, e2, 0, 2.4 / eh);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.useProgram(screen.p);
      [["s", scene], ["b1", q2], ["b2", e2]].forEach(([name, b], i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, (b as Buffer).tx);
        gl.uniform1i(screen.at(name as string), i);
      });
      gl.uniform2f(screen.at("res"), W, H);
      gl.uniform2f(screen.at("c1"), f.c1[0], f.c1[1]);
      gl.uniform2f(screen.at("c2"), f.c2[0], f.c2[1]);
      gl.uniform1f(screen.at("exp"), deep ? 1.05 : 1.4);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
    },
    /** How many grains, and how many ends of lines, so many eighths of the filling make. */
    count: (eighths: number): { grains: number; ends: number } => ({ grains: points[eighths], ends: lines[eighths] * 2 }),
  };
}
export type Pen = Awaited<ReturnType<typeof openPen>>;
