/**
 * Peers: nine galaxies round a small glass clover, each with the pages of its project as planets. Approved on 28 Dec 2026, ported from
 * docs/v7-mockups/peers-galaxies/scene.js. The shaders are the same text.
 *
 * In the order of drawing: the sky, far stars and the streaks of a flight, the two orbits with their dust, the threads of light from the
 * clover, then from the farthest to the nearest galaxy its volume (gas and dust, marched through in 10 to 20 steps), the rings of its
 * planets and its stars, the clover in its place among them, the bridge of the two with one developer, the planets, motes in front of the
 * camera. All of it is added up in 16-bit float. Then six blooms, one tone curve, and that is the picture.
 *
 * What the page says with useStage(): peer and planet, by their place in the lists, or -1 · turnX and turnY, all that was ever dragged ·
 * zoom, from -0.75 (nearer) to 0.7 · leanX and leanY, where the pointer is, -1 to 1 · l, t, r, b and soft: behind this box of words, CSS px,
 * the picture stays dark enough to read them.
 */
import type { Lens } from "@/stage/camera";
import type { Moment } from "@/stage/engine";
import { TALL, stillOf, type Pose } from "@/stage/stills";
import type { Own, V3 } from "@/stage/types";
import { SKY } from "./sky";

/** From this width on the words stand in the picture, on its left. page.css says the same. */
const WIDE = 1200;

/* How each is drawn, in the order of sky.ts. `arms`: how many, how tightly wound, where the ring lies (0: none), and a seed · `light` of arms,
   ring, cloud and core · `ring`: the inner circle (0) or the outer one, and `angle` on it, degrees · `tall`: the angle on a narrow screen ·
   `lean` on x and z · `view`: how steeply one looks at it, and the roll. */
type Four = readonly [number, number, number, number];
interface Drawn { arms: Four; light: Four; size: number; ring: 0 | 1; angle: number; tall: number; lean: readonly [number, number]; view: readonly [number, number] }
const DRAWN: readonly Drawn[] = [
  { arms: [2, 3.1, 0, 1], light: [1, 0, 0, 1], size: 0.86, ring: 1, angle: -120, tall: -115, lean: [0.3, -0.3], view: [0.5, 0.1] },
  { arms: [1, 1.15, 0.42, 2], light: [1, 1.15, 0, 1], size: 0.8, ring: 1, angle: -151, tall: -153, lean: [0.5, 0.25], view: [0.6, -0.08] },
  { arms: [2, 7.5, 0, 3], light: [1, 0, 0, 0.9], size: 0.8, ring: 1, angle: 178, tall: 153, lean: [0.25, -0.2], view: [0.42, 0.12] },
  { arms: [5, 1.7, 0, 4], light: [1, 0, 0, 0.8], size: 0.82, ring: 1, angle: 147, tall: 115, lean: [0.55, 0.1], view: [0.7, -0.1] },
  { arms: [2, 2, 0.68, 5], light: [0.12, 1.5, 0, 0.8], size: 0.8, ring: 1, angle: 116, tall: 76, lean: [0.45, -0.25], view: [0.46, -0.12] },
  { arms: [3, 2.5, 0, 6], light: [1, 0, 0, 1], size: 0.8, ring: 0, angle: 74, tall: 43, lean: [0.3, 0.3], view: [0.6, 0.1] },
  { arms: [2, 1.2, 0, 7], light: [0.6, 0, 0.4, 0.5], size: 0.58, ring: 1, angle: 29.5, tall: 5, lean: [0.45, -0.1], view: [0.55, -0.1] },
  { arms: [2, 2.6, 0, 8], light: [1, 0, 0, 1], size: 0.68, ring: 1, angle: -28, tall: -35, lean: [0.3, 0.2], view: [0.52, 0.08] },
  { arms: [2, 1, 0, 9], light: [0, 0, 1, 0.35], size: 0.86, ring: 0, angle: -74, tall: -67, lean: [0.3, -0.2], view: [0.55, -0.1] },
];

interface Prog { p: WebGLProgram; u: (name: string) => WebGLUniformLocation | null }
interface Target { t: WebGLTexture; f: WebGLFramebuffer; w: number; y: number }
/** A galaxy at one moment: its middle, its two axes as long as it is large, its normal, its size, and where it is on its circle. */
interface Body { o: V3; x: V3; y: V3; n: V3; s: number; a: number; q: number; c: V3 }
/** The camera at one moment: right, up, towards it, where it is, px at a distance of 1, how far from what it looks at, and what `look` goes on from. */
interface Eye { R: V3; U: V3; c: V3; C: V3; f: number; d: number; s: number[] }

const TAU = 6.28318, pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const mix = (a: number, b: number, k: number) => a + (b - a) * k, cl = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], times = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k], add = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cr = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nm = (a: V3) => times(a, 1 / Math.hypot(...a));

async function galaxies(g: WebGL2RenderingContext) {
  const cv = g.canvas as HTMLCanvasElement;
  // an iPhone can have the second alone
  let HF = !!g.getExtension("EXT_color_buffer_float") || !!g.getExtension("EXT_color_buffer_half_float");
  const progs: { p: WebGLProgram; shaders: WebGLShader[] }[] = [], bufs: WebGLBuffer[] = [], arrays: WebGLVertexArrayObject[] = [];
  /** Only asked for here. Whether it worked is looked at once all of them are under way, so that the page answers meanwhile. */
  const prog = (v: string, f: string): Prog => {
    const p = g.createProgram()!, shaders: WebGLShader[] = [];
    for (const [t, text] of [[35633, v], [35632, f]] as const) {
      const h = g.createShader(t)!;
      g.shaderSource(h, "#version 300 es\nprecision highp float;precision highp sampler3D;" + text);
      g.compileShader(h);
      g.attachShader(p, h);
      shaders.push(h);
    }
    g.linkProgram(p);
    progs.push({ p, shaders });
    const at: Record<string, WebGLUniformLocation | null> = {};
    return { p, u: (n) => (at[n] ??= g.getUniformLocation(p, n)) };
  };
  const FS = `out vec2 u;void main(){u=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(u*2.-1.,0,1);}`, H0 = `in vec2 u;out vec4 o;uniform sampler2D s,b;uniform vec2 d,k;`;
  const dn = prog(FS, H0 + `void main(){o=(texture(s,u)*4.+texture(s,u+d)+texture(s,u-d)+texture(s,u+vec2(d.x,-d.y))+texture(s,u-vec2(d.x,-d.y)))/8.;}`);
  const up = prog(FS, H0 + `void main(){vec2 e=d*2.;o=(texture(s,u+vec2(e.x,0))+texture(s,u-vec2(e.x,0))+texture(s,u+vec2(0,e.y))+texture(s,u-vec2(0,e.y))+2.*(texture(s,u+d)+texture(s,u-d)+texture(s,u+vec2(d.x,-d.y))+texture(s,u-vec2(d.x,-d.y))))/12.;}`);
  const fin = prog(FS, H0 + `uniform vec4 w;uniform vec3 l;void main(){vec3 x=1.-exp(-(texture(s,u).rgb+texture(b,u).rgb*k.x)*k.y);x=mix(x,x*x*(3.-2.*x),.22);vec2 e=max(abs(u-w.xy)-w.zw,0.)*vec2(l.y,1.);float q=mix(l.x,1.,smoothstep(0.,l.z,length(e)));x/=1.+max(x.r,max(x.g,x.b))*(1./q-1.);vec2 v=u-.5;x*=1.-dot(v,v)*.8;x+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)-.5)/170.;vec3 c=vec3(.024,.021,.027);o=vec4(c+x*(1.-c),1);}`);
  let TX: Target[] = [], D = 1, W = 0, H = 0;
  const forget = () => { for (const t of TX) { g.deleteTexture(t.t); g.deleteFramebuffer(t.f); } TX = []; };
  const target = (w: number, y: number): Target => {
    const t = g.createTexture()!, f = g.createFramebuffer()!;
    g.bindTexture(3553, t);
    g.texImage2D(3553, 0, HF ? 34842 : 32856, w, y, 0, 6408, HF ? 5131 : 5121, null);
    for (const [k, v] of [[10241, 9729], [10240, 9729], [10242, 33071], [10243, 33071]]) g.texParameteri(3553, k, v);
    g.bindFramebuffer(36160, f);
    g.framebufferTexture2D(36160, 36064, 3553, t, 0);
    if (HF && g.checkFramebufferStatus(36160) !== 36053) { HF = false; g.deleteTexture(t); g.deleteFramebuffer(f); return target(w, y); }
    return { t, f, w, y };
  };
  /** One picture as large as the canvas, and six more, each half as large as the one before. */
  const size = () => {
    forget();
    g.activeTexture(33984);
    for (let i = 0, w = cv.width, y = cv.height; i < 7; i++, w = Math.max(1, w >> 1), y = Math.max(1, y >> 1)) TX.push(target(w, y));
  };
  /** Left, top, right and bottom of the page's words, px, how bright the picture may get behind them, and over how many px that ends. It follows `darkTo`. */
  let dark = [0, 0, 1, 1, 1, 60], darkTo = dark, light = 1;
  const pass = (p: Prog, a: Target, b?: Target, add2 = false) => {
    g.useProgram(p.p);
    g.bindFramebuffer(36160, b ? b.f : null);
    g.viewport(0, 0, b ? b.w : cv.width, b ? b.y : cv.height);
    if (add2) g.enable(3042); else g.disable(3042);
    g.activeTexture(33984);
    g.bindTexture(3553, a.t);
    g.uniform1i(p.u("s"), 0);
    g.uniform2f(p.u("d"), 0.5 / a.w, 0.5 / a.y);
    if (p === fin) {
      g.activeTexture(33985);
      g.bindTexture(3553, TX[1].t);
      g.uniform1i(p.u("b"), 1);
      g.uniform2f(p.u("k"), 0.62, 1.2 * light);
      g.uniform4f(p.u("w"), (dark[0] + dark[2]) / 2 / W, 1 - (dark[1] + dark[3]) / 2 / H, (dark[2] - dark[0]) / 2 / W, (dark[3] - dark[1]) / 2 / H);
      g.uniform3f(p.u("l"), dark[4], W / H, dark[5] / H);
    }
    g.drawArrays(4, 0, 3);
  };
  /* One block of noise that repeats, made on the graphics card: soft, finer, ridges, finest. Everything takes its grain from it. */
  const NS = 96, nt = g.createTexture()!;
  g.activeTexture(33986);
  g.bindTexture(32879, nt);
  g.texStorage3D(32879, 7, 32856, NS, NS, NS);
  g.texParameteri(32879, 10241, 9987);
  g.texParameteri(32879, 10240, 9729);
  const grain = prog(FS, `in vec2 u;out vec4 o;uniform float z;float h(vec3 p,float m){p=mod(p,m);p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n(vec3 p,float m){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);vec2 e=vec2(0,1);return mix(mix(mix(h(i,m),h(i+e.yxx,m),f.x),mix(h(i+e.xyx,m),h(i+e.yyx,m),f.x),f.y),mix(mix(h(i+e.xxy,m),h(i+e.yxy,m),f.x),mix(h(i+e.xyy,m),h(i+e.yyy,m),f.x),f.y),f.z);}
void main(){vec3 p=vec3(u,z);float a=0.,b=0.,c=0.,w=.52,m=4.;for(int i=0;i<4;i++){a+=w*n(p*m,m);b+=w*n(p*m*2.+7.,m*2.);c+=w*(1.-abs(2.*n(p*m+3.3,m)-1.));w*=.5;m*=2.;}o=vec4(a,b,c*c,n(p*48.,48.));}`);
  const VB = `uniform mat4 V;uniform vec3 O,A,U;out vec2 q;void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;gl_Position=V*vec4(O+A*q.x+U*q.y,1);}`;
  const sky = prog(`out vec2 q;void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(q,0,1);}`, `in vec2 q;out vec4 o;uniform mat3 M;uniform vec2 a;uniform sampler3D N;void main(){vec3 d=normalize(M*vec3(q*a,-1.));float s=texture(N,d*.32+.2).r,t=texture(N,d*.61+s*.35).g,r=texture(N,d*1.35+t*.2).b,l=dot(d,normalize(vec3(.34,.86,-.38))),b=exp(-l*l*14.);
vec3 c=vec3(.010,.010,.021)*pow(s*1.55,5.)*.42+vec3(.06,.022,.008)*pow(t*1.5,8.)*.16+vec3(.05,.042,.05)*b*pow(t*1.6,5.)*(1.-.85*smoothstep(.3,.75,r))*.22;o=vec4(c,1);}`);
  /* The gas and the dust of a galaxy: a flat box that a ray goes through. */
  const vol = prog(
    `uniform mat4 V;uniform vec3 O,A,U,X,Y,Z;out vec3 P;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec3 v=A*q.x+U*q.y;P=vec3(dot(v,X),dot(v,Y),dot(v,Z))/dot(X,X);gl_Position=V*vec4(O+v,1);}`,
    `in vec3 P;out vec4 o;uniform vec4 a,b;uniform vec3 c,e;uniform float w,k,n,f;uniform sampler3D N;
void main(){vec3 d=normalize(P-e);float C=cos(w),S=sin(w),s=a.w;mat2 m=mat2(C,-S,S,C);vec3 q0=vec3(m*e.xy,e.z),r0=vec3(m*d.xy,d.z);if(abs(r0.z)<1e-4)r0.z=1e-4;
float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),g=sign(r0.z);vec3 L=vec3(0),T=vec3(1),wm=vec3(1.,.72,.43);
for(float i=0.;i<n;i++){float u=(i+j)/n*2.-1.,z=.2*u*(.2+.8*abs(u))*g;float tt=(z-q0.z)/r0.z;vec3 p=q0+r0*tt;float r=length(p.xy);if(r>1.05||tt<0.)continue;
float ds=min(.2*(.2+1.6*abs(u))*2./n/abs(r0.z),.3),v2=abs(p.z),W=.6*sin(3.1*p.x+2.3*p.y+s)+.5*sin(3.9*p.y-4.7*p.x+1.7*s),ph=a.x*(atan(p.y,p.x)-a.y*log(r+.06))+W;
vec4 x=texture(N,vec3(p.xy*.55,p.z*.9)+s*.37,f),y=texture(N,vec3(p.xy*1.9,p.z*2.2)-s*.21,f),h=texture(N,vec3(p.xy*4.7,p.z*5.)+s*.11,f),t=n>10.?texture(N,vec3(p.xy*12.,p.z*9.)-s*.17,f):h;
float ar=pow(.5+.5*cos(ph+(x.r-.5)*1.5),mix(1.2,3.4,smoothstep(0.,.55,r))),ed=smoothstep(1.03,.5,r),cl=pow(max(0.,x.r*.45+y.g*.55+h.g*.5+t.r*.3-.42),2.6)*9.*(.45+1.5*pow(t.a,2.));if(a.z>0.&&a.z<.5)ar*=smoothstep(a.z-.02,a.z+.14,r)*1.6;
float rg=exp(-pow((r-a.z+(x.g-.5)*.09)/.075,2.)),cd=smoothstep(.42,.72,x.r+.35*(y.g-.5))*smoothstep(1.,.15,r)*(.25+1.6*cl);
float em=(.075*exp(-r*2.4)+b.x*ar*exp(-r*1.75)*cl*1.25+b.y*rg*cl*.85+b.z*cd*.5)*exp(-v2*mix(26.,13.,b.z))*smoothstep(.2,.09,v2)*ed;
float du=(b.x*pow(.5+.5*cos(ph+1.15+(x.g-.5)*1.7),2.4)*1.15+b.y*exp(-pow((r-a.z+.1)/.09,2.))+b.z*.8)*smoothstep(.36,.66,y.b*.5+h.b*.4+t.b*.22)*exp(-v2*36.)*smoothstep(.06,.19,r)*ed;
float qd=dot(p,p),bl=(exp(-qd*420.)*10.+exp(-sqrt(qd)*15.)*1.25)*b.w*(.8+.4*t.a);
vec3 co=mix(c*c*.85+c*.42,mix(c,wm,.7),exp(-r*4.4));co=mix(co,vec3(1.,.3,.4),.6*smoothstep(.6,.78,y.r)*ar*smoothstep(.18,.4,r)*(1.-b.z));co=mix(co,vec3(.75,.88,1.),.35*smoothstep(.62,.8,h.g)*smoothstep(.3,.7,r));
L+=T*(co*em*5.2+mix(c,wm,.82)*bl)*ds;T*=exp(-du*ds*vec3(34.,50.,72.));}
o=vec4(L*k,(1.-dot(T,vec3(.333)))*min(1.,k*1.2));}`
  );
  /* The orbits: thin lines, and light that runs along them. */
  const disc = prog(VB, `in vec2 q;out vec4 o;uniform vec4 a,b;uniform vec3 c;uniform float w,k,h;uniform sampler3D N;void main(){float r=length(q)*a.w,t=atan(q.y,q.x),f=fwidth(r)*1.05,L=0.;if(r>a.w)discard;for(int i=0;i<3;i++){float g=h<0.?1.:pow(fract((t*sign(h-1.5)+w)/6.2832*b.w),5.)*2.6+.25;L+=exp(-pow((r-a[i])/f,2.))*b[i]*g;}if(h<0.)L+=.011*exp(-r*.25)*(.2+1.6*texture(N,vec3(r*.42,sin(t)*.12,cos(t)*.12)).g)*smoothstep(a.w,2.,r)*smoothstep(.4,1.2,r);o=vec4(c*L*k*min(1.,.02/f),0);}`);
  const VT = `uniform mat4 V;uniform vec3 O,A,U;uniform vec2 F;uniform float w,k,f,D,T,G;out vec3 c;out float z;void put(vec4 a,vec4 b){vec3 p=a.xyz;if(b.a>=0.){float C=cos(w),S=sin(w);p.xy=vec2(C*p.x-S*p.y,S*p.x+C*p.y);}float s=length(A);vec4 P=V*vec4(O+A*p.x+U*p.y+cross(A,U)/s*p.z,1);gl_Position=P;float m=f/P.w*D,x=a.w<0.?-a.w*s*m:max(a.w*s*m*.0105,a.w*.6*D),l=F.x*D*abs(1.-F.y/P.w);z=a.w;if(a.w>4.)x*=3.;float y=max(sqrt(x*x+l*l),1.5);gl_PointSize=min(y,G);c=b.rgb*k*(x*x)/(y*y)*(a.w<0.?1.:.74+.26*sin(T*1.6+b.a*60.));if(l>x*1.5)z=99.;}`, FT = `in vec3 c;in float z;out vec4 o;uniform float L;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p),v;if(L>.5)v=1.;else if(z<0.)v=exp(-r*r*5.)*smoothstep(1.,.6,r);else if(z>90.)v=smoothstep(1.,.8,r)*(.55+.45*r);else if(z>4.)v=exp(-r*r*46.)+.3*(exp(-abs(p.y)*46.-abs(p.x)*4.6)+exp(-abs(p.x)*46.-abs(p.y)*4.6))*smoothstep(1.,.5,r);else v=exp(-r*r*3.2)*smoothstep(1.,.7,r);o=vec4(c*v,0);}`;
  const dots = prog(VT + `layout(location=0)in vec4 a;layout(location=1)in vec4 b;void main(){put(a,b);}`, FT);
  /* The stars of a galaxy are worked out from their number alone, so no list of them is sent: 70,000 in the one that is visited, 30,000 on a phone. */
  const star = prog(VT + `uniform vec4 a,b;uniform vec3 e;uniform float H;uint s;float R(){s=s*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return float((w>>22u)^w)/4294967296.;}float N(){return(R()+R()+R()-1.5)*.82;}float W(vec2 p){return .6*sin(3.1*p.x+2.3*p.y+a.w)+.5*sin(3.9*p.y-4.7*p.x+1.7*a.w);}
void main(){s=uint(gl_VertexID)*1973u+uint(a.w)*92771u+26699u;R();R();float u=R(),t=6.28318*R(),r,d=1.,v=R(),g=R(),l=R(),i;vec3 p=vec3(0,0,N()*.03),wm=vec3(1.,.86,.66),q;
if(u<.13){r=.2*pow(R(),1.5);float y=2.*R()-1.,h=sqrt(1.-y*y);put(vec4(r*h*cos(t),r*h*sin(t),r*y*.75,.4+.6*l*l),vec4((v<.7?wm:vec3(1.,.56,.3))*(.05+.5*g*g*g)*b.w,l));return;}
if(H>1.5&&H<2.5&&u>.98){float h=R();p=vec3(-mix(.35,1.25,h),.55*h*h+N()*.03*(1.2-h),.12*sin(3.1*h)+N()*.02);put(vec4(p,.5+.6*l),vec4((e*.45+.55)*(.1+.5*g*g),-l-.01));return;}
float y=R()*(b.x+b.y+b.z);
if(y<b.z){r=sqrt(R())*.92;p=vec3(r*cos(t)*(.75+.25*sin(t*3.)),r*sin(t)*(.8+.2*cos(t*2.)),N()*.2*(1.-r));}
else if(y<b.z+b.y){r=a.z+N()*.08;p.xy=r*vec2(cos(t),sin(t));}
else{r=a.z>0.&&a.z<.5?a.z+(.98-a.z)*pow(R(),.8):.05+.95*pow(R(),.75);float j=floor(R()*a.x)*6.28318/a.x,o=N()*(.32+.1/(r+.15))*(R()<.34?2.5:1.)/sqrt(a.x),A=0.;for(int n=0;n<4;n++){p.xy=r*vec2(cos(A),sin(A));A=a.y*log(r+.06)-W(p.xy)/a.x+j+o;}p.xy=r*vec2(cos(A),sin(A));d=1.-.8*pow(.5+.5*cos(a.x*o+1.15),3.)*step(.12,r);}
i=l<.0012?4.4+1.4*g:l<.012?1.6+1.4*g:.36+.5*g*g;q=v<.55?e*.8+.06:v<.8?e*.45+.55:v<.9?vec3(1.,.4,.42):v<.97?vec3(.7,.85,1.):wm;if(H>.5&&H<1.5&&v>.25)q=.55+.55*cos(6.28318*(g*3.+vec3(0.,.33,.67)));
put(vec4(p,i),vec4(q*(l<.0012?1.9:l<.012?.95:.14+1.25*pow(R(),5.))*(1.12-r*.5)*d*(H>2.5?.5:1.),R()));}`, FT);
  /* What the far stars leave behind them in a flight. */
  const strk = prog(`layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform mat4 V,Q;uniform vec2 S;uniform float k;out vec3 c;void main(){vec4 x=V*vec4(a.xyz,1),y=Q*vec4(a.xyz,1);gl_Position=gl_VertexID==0?x:y;float l=length((x.xy/x.w-y.xy/y.w)*S);c=x.w<.1||y.w<.1?vec3(0):b.rgb*k*min(1.,3./(l+1.))*smoothstep(1.5,8.,l);}`, `in vec3 c;out vec4 o;void main(){o=vec4(c,0);}`);
  /* Planets: banded, with seas and clouds and the lights of cities, icy, or rough. Some have a ring, and its shadow. */
  const orb = prog(
    `layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 d;uniform mat4 V;uniform mat3 M;uniform vec2 F;uniform float f,D;out vec2 q;flat out vec3 c,l;flat out vec3 z;void main(){q=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*2.3;vec4 P=V*vec4(a.xyz+(M[0]*q.x+M[1]*q.y)*a.w,1);gl_Position=P;c=b.rgb;l=normalize(normalize(d.xyz-a.xyz)*M*.62+vec3(-.62,.5,.6)*.9);z=vec3(b.a,F.x*abs(1.-F.y/P.w)/(a.w*f/P.w),d.w);}`,
    `in vec2 q;flat in vec3 c,l,z;out vec4 o;uniform float T;uniform sampler3D N;mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){vec2 p=q;float r=length(p),bl=z.y,x=fwidth(r)*1.1+bl,cv=smoothstep(1.+x,1.-x,r),s=z.x,ty=floor(s*4.),fa=log2(1.+bl*14.);if(r>2.3)discard;vec3 L=l,n=vec3(p,sqrt(max(0.,1.-r*r))),m=n;m.xy=R(s*1.4-.5)*m.xy;m.xz=R(T*(.1+.12*fract(s*7.))+s*40.)*m.xz;
vec4 a=texture(N,m*.36+s*3.1,fa),b=texture(N,m*1.15+s*5.7,fa),e=texture(N,m*3.4-s*2.3,fa);vec3 dk=c*c*.34+c*.05,md=c*.72+.05,lt=mix(c,vec3(1.,.93,.82),.45)*.72,al;float sp=0.,em=0.,d0=dot(n,L);
vec3 Lm=L;Lm.xy=R(s*1.4-.5)*Lm.xy;Lm.xz=R(T*(.1+.12*fract(s*7.))+s*40.)*Lm.xz;vec2 E=vec2(.03,0);float h0=b.r+e.g*.4;vec3 gr=vec3(texture(N,(m+E.xyy)*1.15+s*5.7,fa).r+texture(N,(m+E.xyy)*3.4-s*2.3,fa).g*.4-h0,texture(N,(m+E.yxy)*1.15+s*5.7,fa).r+texture(N,(m+E.yxy)*3.4-s*2.3,fa).g*.4-h0,texture(N,(m+E.yyx)*1.15+s*5.7,fa).r+texture(N,(m+E.yyx)*3.4-s*2.3,fa).g*.4-h0)/E.x;gr-=m*dot(gr,m);float bm=-dot(gr,Lm);
if(ty<1.){float y=m.y*2.6+(a.r-.5)*1.15+(b.g-.5)*.34+(e.g-.5)*.09;float s1=texture(N,vec3(.13,y*.2,s),fa).r,s2=texture(N,vec3(.61,y*.43,s*2.),fa).g;al=mix(md,lt,smoothstep(.38,.62,s1));al=mix(al,dk*1.7,smoothstep(.52,.68,s2)*.75);vec3 st=normalize(vec3(.72,-.34,.6));float sd=length((m-st)*vec3(1.,1.9,1.))+(b.r-.5)*.12;al=mix(al,lt*1.2,smoothstep(.34,.1,sd)*.85);al*=.9+.25*e.g;}
else if(ty<2.){float h=a.r*.72+b.r*.3+e.r*.08,ld=smoothstep(.535,.555,h),cl=smoothstep(.5,.74,texture(N,m*.62+vec3(T*.006,s,0.),fa).g+.18*(e.g-.5));al=mix(dk*.8+vec3(0.,.012,.035),mix(md,lt,smoothstep(.56,.7,h)),ld);sp=(1.-ld)*(1.-cl);al=mix(al,vec3(.95,.96,1.),cl*.82);em=ld*(1.-cl)*smoothstep(.6,.86,e.a)*smoothstep(.45,.62,b.g);d0+=bm*.02*ld*(1.-cl);}
else if(ty<3.){float f=smoothstep(.45,.95,a.b)*.7+smoothstep(.5,.95,b.b)*.45;al=mix(lt,md*.75,min(1.,f));sp=.3;d0+=bm*.011;}
else{al=mix(dk*1.8,md*1.05,smoothstep(.3,.7,a.r))*(.5+.95*b.g)*(.8+.4*e.g);d0+=bm*.022;}
float hr=step(.75,fract(s*4.)),sh=1.;vec3 rn=normalize(vec3(.3*(fract(s*13.)>.5?1.:-1.),.88,.36));if(hr>0.){float t=-dot(n,rn)/dot(L,rn);if(t>0.){float R2=length(n+L*t);sh=1.-.7*smoothstep(1.32,1.42,R2)*smoothstep(2.1,2.,R2)*smoothstep(.25,.65,texture(N,vec3(R2*1.3,.3,s)).r);}}
float day=smoothstep(-.07,.34,d0)*sh;vec3 at=mix(c,vec3(.72,.88,1.),.35),u=al*(day*.95+.012+.03*c*(1.-n.z*.6));u+=vec3(1.,.95,.86)*sp*pow(max(0.,dot(reflect(-L,n),vec3(0,0,1))),30.)*1.3*day;u+=vec3(1.,.68,.3)*em*(1.-smoothstep(-.12,.08,d0))*1.7;u+=at*pow(1.-n.z,3.4)*(.02+.75*smoothstep(-.3,.6,dot(n,L)));
vec3 k=u*cv+at*exp(-max(r-1.,0.)*(9.+5.*fract(s*5.)))*(1.-cv)*.17*smoothstep(2.,1.45,r)*(.1+smoothstep(-.35,.8,dot(p/max(r,.01),L.xy)));float A=cv;
if(hr>0.){float zz=-dot(p,rn.xy)/rn.z;vec3 rp=vec3(p,zz);float R2=length(rp),de=smoothstep(1.32,1.36,R2)*smoothstep(2.1,2.04,R2)*smoothstep(.24,.66,texture(N,vec3(R2*1.3,.3,s),fa).r)*(.75+.5*texture(N,vec3(R2*5.,.7,s),fa).a),dl=dot(rp,L),sw=1.-smoothstep(1.05,.95,length(rp-L*dl))*step(dl,0.),ra=min(1.,de*.95)*(zz>0.?1.:1.-cv);k=mix(k,mix(md,lt,de)*(.3+.95*abs(dot(rn,L)))*sw,ra);A=max(A,ra);}
k*=1./(1.+bl*.8);o=vec4(k*z.z,A*min(1.,z.z*3.));}`
  );
  /* The clover: glass, with light that is bent through it, and a small orange heart. */
  const clo = prog(VB, `in vec2 q;out vec4 o;uniform mat3 M;uniform float k,X,h;
float Q(vec2 p){vec2 s=abs(p),a=vec2(abs(s.x-s.y),s.x+s.y)*.7071-vec2(0,.05),b=vec2(.148,.585);a.x=mix(max(a.x,.253*a.y),a.x,smoothstep(.56,.72,a.y));float h=clamp(dot(a,b)/dot(b,b),0.,1.),y=clamp(-p.y,0.,.98);return min(length(a-b*h)-mix(.03,.238,h),length(p-vec2(.26*y*y,-y))-.03-.014*y);}
float S(vec3 p){float d=Q(p.xy);vec2 s=abs(p.xy);float ax=abs(s.x-s.y);vec2 w=vec2(d,abs(p.z)-.035-.1*smoothstep(.0,-.18,d)+.035*exp(-ax*ax*900.)*step(-.6,p.y))+.04;return(min(max(w.x,w.y),0.)+length(max(w,0.))-.04)*.72;}
vec3 nr(vec3 p){vec2 e=vec2(.005,-.005);return normalize(e.xyy*S(p+e.xyy)+e.yyx*S(p+e.yyx)+e.yxy*S(p+e.yxy)+e.xxx*S(p+e.xxx));}
vec3 en(vec3 d){d=d*M;float a=max(dot(d,normalize(vec3(-.5,.75,.45))),0.),b=max(dot(d,normalize(vec3(.85,.1,.4))),0.),c=max(dot(d,normalize(vec3(-.3,-.8,.2))),0.);return vec3(1.,.93,.8)*(pow(a,30.)*3.+pow(a,4.)*.22+.6*smoothstep(.09,0.,abs(d.y-.42-.2*d.x))*smoothstep(-.6,.3,d.z))+vec3(1.,.36,.05)*(pow(b,14.)*1.4+pow(b,3.)*.12)+vec3(.12,.9,.42)*pow(c,5.)*.34+.012;}
vec4 sh(vec2 q){vec3 d=M*vec3(0,0,-1),p=M*vec3(q*1.12,1.);float t=0.,s=1.,m=1.;for(int i=0;i<56;i++){s=S(p+d*t);m=min(m,s);if(s<.0015||t>2.2)break;t+=s;}float cv=smoothstep(X*1.4,0.,m);if(cv<=0.)return vec4(0);p+=d*t;vec3 n=nr(p),v=refract(d,n,.68);float nv=max(dot(n,-d),0.),fr=(.05+.95*pow(1.-nv,4.))*smoothstep(0.,.35,nv),l=.03;for(int i=0;i<16;i++){float x=-S(p+v*l);if(x<.001)break;l+=x*1.3;}vec3 p2=p+v*l,n2=nr(p2),u=refract(v,-n2,1.47);if(dot(u,u)<.1)u=reflect(v,-n2);
vec3 c=en(reflect(d,n))*(fr*2.+.13)+en(u)*exp(-vec3(3.2,.55,1.9)*l*1.6)*(1.-fr)*1.1*smoothstep(.02,.45,nv);c=min(c,vec3(1.6));c+=vec3(.008,.085,.03)*(.35+.65*smoothstep(.0,-.12,Q(p.xy)))*(.5+.5*n.z);c+=vec3(1.,.3,.01)*(exp(-dot(p.xy,p.xy)*150.)*2.8+exp(-dot(p.xy,p.xy)*16.)*.2);return vec4(c*k*cv,cv*.88);}
void main(){vec2 a=dFdx(q)*.25,b=dFdy(q)*.25;o=h<.5?sh(q):(sh(q+a+b)+sh(q+a-b)+sh(q-a+b)+sh(q-a-b))*.25;}`);
  // the programs are made beside the page where the browser can do that, and else one after the other with a breath between them
  const beside = g.getExtension("KHR_parallel_shader_compile"), drop = () => { for (const { p, shaders } of progs) { shaders.forEach((h) => g.deleteShader(h)); g.deleteProgram(p); } g.deleteTexture(nt); };
  for (const { p, shaders } of progs) {
    if (beside) while (!g.getProgramParameter(p, beside.COMPLETION_STATUS_KHR) && !g.isContextLost()) await pause(16); else await pause(0);
    if (!g.getProgramParameter(p, 35714) && !g.isContextLost()) {
      const why = shaders.map((h) => g.getShaderInfoLog(h)).join(" ") || g.getProgramInfoLog(p);
      drop();
      throw new Error(`shader: ${why}`);
    }
    for (const h of shaders) g.deleteShader(h);
  }
  /** The noise, layer by layer. */
  {
    const f = g.createFramebuffer();
    g.activeTexture(33986); g.bindTexture(32879, nt);
    g.useProgram(grain.p); g.bindFramebuffer(36160, f); g.viewport(0, 0, NS, NS); g.disable(3042);
    for (let i = 0; i < NS; i++) { g.framebufferTextureLayer(36160, 36064, nt, 0, i); g.uniform1f(grain.u("z"), (i + 0.5) / NS); g.drawArrays(4, 0, 3); }
    g.bindFramebuffer(36160, null); g.deleteFramebuffer(f); g.generateMipmap(32879);
  }
  const rgb = (h: string) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2) as V3, G = SKY.map(([, hue, planets], i) => ({ ...DRAWN[i], planets, colour: rgb(hue) }));
  let q0 = 11;
  const r = () => (q0 = q0 * 16807 % 2147483647) / 2147483647, ga = () => (r() + r() + r() - 1.5) * 0.82;
  const pt = (A: number[], x: number, y: number, z: number, s: number, c: readonly number[], b: number, t: number) => A.push(x, y, z, s, c[0] * b, c[1] * b, c[2] * b, t), CR = [1, 0.9, 0.74], KP = [[1, 0.16, 0.36], [1, 0.66, 0.1], [0.5, 0.3, 1], [0.15, 1, 0.5], [1, 0.3, 0.8]], HN = 34, li: number[] = [], lk: number[] = [], sf: number[] = [], rn: number[] = [];
  G.forEach((_, gi) => {
    for (let i = 0; i < HN; i++) {
      const a = TAU * r(), b = (r() - 0.4) * 1.5, R = 0.62 + 0.62 * r(), x = R * Math.cos(b) * Math.cos(a), y = R * Math.cos(b) * Math.sin(a), z = R * Math.sin(b) * 0.8, k = gi === 8 ? 0.4 : 1;
      pt(li, x * 0.12, y * 0.12, z * 0.12, 1, CR, 0, 0.5);
      pt(li, x, y, z, 1, CR, 0.075 * k, 0.5);
      pt(lk, x, y, z, 1.8 + 1.9 * r(), CR, (0.35 + 0.6 * r()) * k, r());
    }
  });
  for (let i = 0; i < 2600; i++) {
    const a = TAU * r(), b = Math.asin(2 * r() - 1), R = i < 900 ? 5 + 13 * r() : 24 + 6 * r(), v = r();
    pt(sf, R * Math.cos(b) * Math.cos(a), R * Math.sin(b), R * Math.cos(b) * Math.sin(a), i < 900 ? 0.9 + 0.7 * r() : 1.1 + 1.9 * r() ** 6, v < 0.3 ? [0.7, 0.82, 1] : v < 0.4 ? [1, 0.6, 0.42] : CR, i < 900 ? 0.1 + 0.3 * r() ** 4 : 0.09 + 0.95 * r() ** 7, -r() - 0.01);
  }
  for (let i = 0; i < 70; i++) {
    const a = TAU * r(), b = Math.asin(2 * r() - 1);
    pt(sf, 22 * Math.cos(b) * Math.cos(a), 22 * Math.sin(b), 22 * Math.cos(b) * Math.sin(a), -(0.05 + 0.16 * r()), r() < 0.5 ? [0.6, 0.7, 1] : [1, 0.72, 0.5], 0.06 + 0.1 * r(), -0.5);
  }
  for (let i = 0; i < 14e3; i++) {
    const o = i % 5 < 3, R = (o ? 3.5 : 2.3) + ga() * (i % 7 ? 0.05 : 0.3), a = TAU * r();
    pt(rn, R * Math.cos(a), R * Math.sin(a), ga() * (i % 7 ? 0.02 : 0.09), i % 97 ? 0.4 + 0.6 * r() ** 3 : 1.7, r() < 0.7 ? CR : [1, 0.55, 0.25], i % 97 ? 0.13 + 1.1 * r() ** 5 : 0.9, r());
  }
  const vao = (arr: number[] | null, dynBytes: number, cols: number, st: number, div = false) => {
    const a = g.createVertexArray()!, b = g.createBuffer()!;
    arrays.push(a); bufs.push(b);
    g.bindVertexArray(a);
    g.bindBuffer(34962, b);
    if (arr) g.bufferData(34962, new Float32Array(arr), 35044); else g.bufferData(34962, dynBytes, 35048);
    for (let i = 0; i < cols; i++) {
      g.enableVertexAttribArray(i);
      g.vertexAttribPointer(i, 4, 5126, false, st, i * 16);
      if (div) g.vertexAttribDivisor(i, 1);
    }
    g.bindVertexArray(null);
    return { a, b, n: arr ? arr.length / 8 : 0 };
  };
  const none = g.createVertexArray()!, ml = vao(li, 0, 2, 32), mk = vao(lk, 0, 2, 32), ms = vao(sf, 0, 2, 32), mr = vao(rn, 0, 2, 32), dy = vao(null, 49152, 2, 32), oq = vao(null, 4096, 3, 48, true), si = g.createVertexArray()!;
  arrays.push(none, si);
  g.bindVertexArray(si);
  g.bindBuffer(34962, ms.b);
  [0, 1].forEach((i) => {
    g.enableVertexAttribArray(i);
    g.vertexAttribPointer(i, 4, 5126, false, 32, i * 16);
    g.vertexAttribDivisor(i, 1);
  });
  g.bindVertexArray(null);
  const br = [...Array(1300)].map(() => [r(), ga(), ga(), ga(), r()]), mote = [...Array(26)].map(() => [r() * 2 - 1, r() * 2 - 1, r(), r(), r()]);
  const cam3 = (az: number, el: number): V3 => [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)];
  /** `wide`: words stand on the left of the picture. `tall`: the order for a narrow screen. */
  let tall = false, wide = false, wx = 1, B: Body[] = [], V: number[] = [], VH: number[][] = [], cam = {} as Eye, pick = -1, pn = -1, from: number[] | null = null, u = 1, T = 0, yaw = 0, pit = 0, zm = 0, yt = 0, ptt = 0, zt = 0, sx = 0, sy = 0, near1 = 0, far1 = 1, lvl = [false, false];
  const RR = [2.3, 3.5];
  /** The outer circle is as wide as the room for it. */
  const broad = (w: number, h: number, wide: boolean) => cl((wide ? w * 0.8 + 8 : w) / (wide ? h - 60 : h) / 1.07, 1, 1.5);
  const stand = () => {
    wx = broad(W, H, wide);
    if (cut > 0 && still) wx = mix(wx, broad(still.w, still.h, !tall), ease(cut));
    B = G.map((v, i) => {
      const o1 = v.ring, R = RR[o1], q = (tall ? v.tall : v.angle) * Math.PI / 180 + (o1 ? 0.08 : -0.1) * Math.sin(T * 0.09 + o1), y = 0.06 * Math.sin(T * 0.21 + i * 1.9), o: V3 = tall ? [2.05 * Math.sin(q), y, 4.5 * Math.cos(q)] : [R * wx * Math.sin(q), y, R * Math.cos(q)], s = v.size * (tall ? 0.76 : 1), n = nm([v.lean[1] + 0.05 * Math.sin(T * 0.11 + i), 1, v.lean[0] + 0.05 * Math.cos(T * 0.09 + i * 2)]), x = nm(cr([0, 0, 1], n)), y2 = cr(n, x);
      return { o, x: times(x, s), y: times(y2, s), n, s, a: Math.atan2(o[0], o[2]), q, c: v.colour };
    });
  };
  const planet = (i: number, j: number) => {
    const b = B[i], n = G[i].planets, z = pick === i ? mix(1, 0.76, far1) : 0.76, a = j * TAU / n + i * 0.9 + T * 0.022 * (i % 2 ? 1 : -1) + (n > 5 ? 0.12 * (j % 2) : 0), R = (j % 2 ? 1.42 : 1.18) * z;
    return { p: add(add(b.o, b.x, Math.cos(a) * R), b.y, Math.sin(a) * R), r: b.s * (0.06 + 0.034 * ((j * 7 + i * 3) % 5) / 4), z: (j * 37 + i * 53 + 11) % 100 / 100 };
  };
  /** The part of the stage that words leave free, for all nine and for one of them, and what it makes of the picture: how far its middle
      is moved, in halves of the stage, and how many px one unit takes at a distance of 1. */
  const view = (w: number, h: number, one: boolean, wide: boolean): V3 => {
    // where the words stand under the picture, one of them hangs lower and keeps its size: whoever scrolls to its words still sees it
    const [l, t, r2, b] = !wide ? [0, one ? h * 0.32 : 0, w, h] : one ? [430, 44, w, h - 40] : [w * 0.2, 40, w + 8, h - (w < 1400 ? 64 : 20)];
    return [(l + r2) / w - 1, 1 - (t + b) / h, tall ? h * 1.24 : Math.min((r2 - l) * 1.46, (wide ? b - t : h) * 1.56)];
  };
  /* Where the camera wants to be: middle, distance, direction, lean, roll, and how the free part of the stage moves and scales it. */
  const aim = () => {
    const v = aims(), o = view(W, H, pick >= 0, wide);
    if (cut > 0 && still) {
      const { w, h } = still, z = Math.max(W / w, H / h), s = view(w, h, false, !tall), k = ease(cut);
      o[0] = mix(o[0], (s[0] * w * z) / W, k); o[1] = mix(o[1], (s[1] * h * z) / H, k); o[2] = mix(o[2], s[2] * z, k);
    }
    v[8] += o[0];
    v[6] += o[1];
    v.push(o[2]);
    return v;
  };
  const aims = (): number[] => {
    if (pick < 0) return tall ? [0, 0, 0, 13.4, 0, 0.84, 0.06, 0, 0] : [0, 0, 0, 10.9, 0, 0.57, 0, 0, 0];
    const b = B[pick], v = G[pick].view;
    if (pn >= 0) {
      const p = planet(pick, pn), k = nm(add(b.o, p.p, -1)), sd = pn % 2 ? 1 : -1, rt = nm(cr(k, b.n)), c = times(nm(add(add(k, rt, -0.15 * sd), b.n, -0.37)), -1), R0 = nm(cr([0, 1, 0], c));
      return [p.p[0], p.p[1], p.p[2], p.r * (tall ? 9.6 : 7.9), Math.atan2(c[0], c[2]), Math.asin(c[1]), -0.27, -Math.atan2(dot(b.n, R0), dot(b.n, cr(c, R0))) + sd * 0.16, (tall ? -0.08 : -0.2) * sd];
    }
    const az = Math.abs(b.q) < 1.75 ? b.a : (b.a - Math.sign(b.a) * Math.PI) * 0.5;
    let el = 1.05;
    for (; el > 0.16; el -= 0.02) if (dot(b.n, cam3(az, el)) < v[0] + (tall ? 0.12 : 0)) break;
    return [b.o[0], b.o[1], b.o[2], b.s * (tall ? 7.4 : 5), az, el, 0.02, v[1], 0];
  };
  const ease = (x: number) => x < 0.5 ? 16 * x ** 5 : 1 - (-2 * x + 2) ** 5 / 2;
  /* Where it is now. A flight starts slowly, rises a little, and ends slowly. */
  const look = () => {
    const to = aim(), k = ease(u), s = from ? from.map((v, i) => i === 3 || i === 9 ? Math.exp(mix(Math.log(v), Math.log(to[i]), k)) : mix(v, to[i], k)) : to, h = Math.sin(Math.PI * k) * (u < 1 ? 1 : 0);
    far1 = mix(lvl[0] ? 0 : 1, pick < 0 ? 1 : 0, k);
    near1 = mix(lvl[1] ? 1 : 0, pn >= 0 ? 1 : 0, k);
    const az = s[4] + yaw + (0.06 * Math.sin(T * 0.13) + sx * 0.05) * (1 - near1 * 0.5), el = cl(s[5] + pit + 0.025 * Math.sin(T * 0.17) + sy * 0.04 + 0.12 * h * (lvl[1] || pn >= 0 ? 0.4 : 1), -1.3, 1.45), d = s[3] * Math.exp(zm) * (1 + 0.012 * Math.sin(T * 0.19)) * (1 + 0.3 * h * (lvl[1] || pn >= 0 ? 0.2 : 1)), c = cam3(az, el), C = add([s[0], s[1], s[2]], c, d), ro = s[7] + 0.03 * h;
    let R = nm(cr([0, 1, 0], c)), U = cr(c, R);
    [R, U] = [add(times(R, Math.cos(ro)), U, Math.sin(ro)), add(times(U, Math.cos(ro)), R, -Math.sin(ro))];
    const f = s[9], X = 2 * f / W, Y = 2 * f / H, w = [-c[0], -c[1], -c[2], dot(c, C)], m = (v: V3, q: number, o: number) => [v[0] * q + w[0] * o, v[1] * q + w[1] * o, v[2] * q + w[2] * o, -dot(v, C) * q + w[3] * o], a = m(R, X, s[8]), b = m(U, Y, s[6]);
    V = [0, 1, 2, 3].flatMap((i) => [a[i], b[i], 0, w[i]]);
    VH.push(V);
    if (VH.length > 5) VH.shift();
    cam = { R, U, c, C, f, d, s: [s[0], s[1], s[2], s[3] * Math.exp(zm), s[4] + yaw, cl(s[5] + pit, -1.3, 1.45), s[6], s[7], s[8], s[9]] };
  };
  const pr = (p: V3): [number, number, number, number] => {
    const h = (i: number) => V[i] * p[0] + V[i + 4] * p[1] + V[i + 8] * p[2] + V[i + 12], w = h(3);
    return [(h(0) / w * 0.5 + 0.5) * W, (0.5 - h(1) / w * 0.5) * H, cam.f / w, w];
  };
  const uni = (p: Prog, O: V3 | null, A: V3 | null, U: V3 | null, o: Record<string, number | readonly number[]>) => {
    g.useProgram(p.p);
    g.uniformMatrix4fv(p.u("V"), false, V);
    if (O && A && U) {
      g.uniform3fv(p.u("O"), O);
      g.uniform3fv(p.u("A"), A);
      g.uniform3fv(p.u("U"), U);
    }
    for (const k in o) {
      const v = o[k];
      if (typeof v === "number") g.uniform1f(p.u(k), v);
      else if (v.length === 9) g.uniformMatrix3fv(p.u(k), false, v);
      else if (v.length === 16) g.uniformMatrix4fv(p.u(k), false, v);
      else (v.length === 2 ? g.uniform2fv : v.length === 3 ? g.uniform3fv : g.uniform4fv).call(g, p.u(k), v as number[]);
    }
    if (p.u("N") !== null) g.uniform1i(p.u("N"), 2);
  };
  const E0: [V3, V3, V3] = [[0, 0, 0], [1, 0, 0], [0, 1, 0]], PM = (g.getParameter(33901) as Float32Array)[1], dyn = (A: number[], mode: number, o = {}) => {
    if (!A.length) return;
    g.bindVertexArray(dy.a);
    g.bindBuffer(34962, dy.b);
    g.bufferSubData(34962, 0, new Float32Array(A));
    uni(dots, ...E0, { w: 0, k: 1, f: cam.f, D, T, L: mode, F: [0, 1], G: PM, ...o });
    g.drawArrays(mode, 0, A.length / 8);
    g.bindVertexArray(null);
  };
  const bez = (t: number): V3 => {
    const a = B[1].o, b = B[2].o, m = [(a[0] + b[0]) * 0.545, 0.36, (a[2] + b[2]) * 0.545], u2 = 1 - t;
    return [0, 1, 2].map((i) => u2 * u2 * a[i] + 2 * u2 * t * m[i] + t * t * b[i]) as V3;
  };
  /* One picture. */
  const paint = () => {
    const ap = 9 * (1 - far1) + 5 * near1, F = [ap, cam.d], ord = B.map((b, i) => [i, pr(b.o)] as const).sort((a, b) => b[1][3] - a[1][3]), zc = pr([0, 0, 0]), dimO = mix(0.5, 1, far1);
    g.bindFramebuffer(36160, TX[0].f);
    g.viewport(0, 0, cv.width, cv.height);
    g.clearColor(0, 0, 0, 0);
    g.clear(16384);
    g.disable(3042);
    uni(sky, null, null, null, { M: [...cam.R, ...cam.U, ...cam.c], a: [W / 2 / cam.f, H / 2 / cam.f] });
    g.drawArrays(4, 0, 3);
    g.enable(3042);
    g.blendFunc(1, 771);
    uni(dots, ...E0, { w: 0, k: 1, f: cam.f, D, T, L: 0, F: [ap * 0.25, cam.d], G: PM });
    g.bindVertexArray(ms.a);
    g.drawArrays(0, 0, ms.n);
    if (VH.length > 4 && u < 1) {
      uni(strk, null, null, null, { Q: VH[0], S: [W * D / 2, H * D / 2], k: 0.9 });
      g.bindVertexArray(si);
      g.drawArraysInstanced(1, 0, 2, 2600);
    }
    g.bindVertexArray(null);
    const ex = tall ? 2.05 / 3.5 : wx, ez = tall ? 4.5 / 3.5 : 1;
    uni(disc, [0, -0.02, 0], [4.6 * ex, 0, 0], [0, 0, 4.6 * ez], { a: [1, RR[0], RR[1], 4.6], b: [0.07, 0.12, 0.16, 1], c: [1, 0.86, 0.7], w: 0, h: -1, k: mix(0.4, 1, far1) });
    g.drawArrays(5, 0, 4);
    uni(dots, [0, 0, 0], [ex, 0, 0], [0, 0, ez], { w: -T * 0.012, k: dimO, f: cam.f, D, T, L: 0, F, G: PM });
    g.bindVertexArray(mr.a);
    g.drawArrays(0, 0, mr.n);
    g.bindVertexArray(null);
    if (far1 > 0.02) {
      const Y: number[] = [], Q: number[] = [];
      B.forEach((b, i) => {
        const n = 26, q = (T * 0.11 + i * 0.37) % 1.6, f = (j: number): V3 => {
          const t = j / n;
          return [b.o[0] * t, 0.1 * (1 - t) + b.o[1] * t + 0.42 * t * (1 - t), b.o[2] * t];
        }, c = (j: number): [number[], number] => {
          const t = j / n, z = (0.2 + 1.1 * Math.exp(-(((t - q) * 10) ** 2))) * Math.min(1, t * 4) * Math.min(1, (1 - t) * 4) * far1;
          return [b.c.map((v, k) => mix([1, 0.5, 0.12][k], v, t)), z];
        };
        for (let j = 0; j < n; j++) [j, j + 1].forEach((k) => pt(Y, ...f(k), 1, ...c(k), -1));
        if (q > 0.06 && q < 0.96) pt(Q, ...f(q * n), 3.6, b.c.map((v, k) => (v + [1, 0.6, 0.25][k]) / 2), 1.9 * far1 * Math.min(1, (1 - q) * 6), -1);
      });
      dyn(Y, 1);
      dyn(Q, 0);
    }
    const one = (i: number) => {
      const b = B[i], v = G[i], w = T * (0.05 + 0.01 * (i % 4)) * (i % 2 ? 1 : -1) + i, on = pick === i, p = pr(b.o), fog = cl(1.28 - 0.028 * p[3], 0.72, 1.12) * (pick < 0 || on ? 1 : dimO * (p[3] < cam.d * 0.9 ? mix(0.55, 1, far1) : 1)), coc = ap * Math.abs(1 - cam.d / p[3]), k = fog * (on ? mix(1, 0.62, near1) : 1);
      if (p[3] < 0.1) return;
      const put = (o: V3, z: number, a: readonly number[], b1: readonly number[], w2: number, k2: number) => {
        const s = b.s * z, e = add(cam.C, o, -1), ds = Math.hypot(...e) / s, q = s * (1.05 / Math.sqrt(1 - 1 / Math.max(1.35, ds) ** 2) + 0.02);
        uni(vol, o, times(cam.R, q), times(cam.U, q), { X: times(b.x, z), Y: times(b.y, z), Z: times(b.n, s), e: [dot(e, b.x) * z, dot(e, b.y) * z, dot(e, b.n) * s].map((v2) => v2 / s / s), a, b: b1, c: b.c, w: w2, k: k2, n: on && z > 0.9 ? mix(mix(20, 10, near1), 11, far1) : on ? 10 : 9, f: Math.log2(1 + coc * 0.7) + (on ? 0 : 0.4) });
        g.drawArrays(5, 0, 4);
      };
      put(b.o, 1, v.arms, v.light, w, k * mix(1.05, 1.2, far1));
      if (i === 7) put(add(add(b.o, b.x, -1.25), b.y, 0.55), 0.34, [2, 2.2, 0, 12], v.light, -w * 2, k * 1.2);
      if (v.planets) {
        const z = 1.6 * (on ? mix(1, 0.76, far1) : 0.76);
        uni(disc, b.o, times(b.x, z), times(b.y, z), { a: [1.18, 1.42, 9, 1.6], b: [0.34, 0.28, 0, Math.ceil(v.planets / 2)], c: b.c.map((q) => q * 0.6 + 0.3), w: -(i * 0.9 + T * 0.022 * (i % 2 ? 1 : -1)) * (i % 2 ? 1 : -1), h: i % 2 ? 2 : 1, k: (on ? mix(0.7, 0.4, far1) : 0.4 * far1) * (1 - 0.6 * near1) });
        g.drawArrays(5, 0, 4);
      }
      const nu = on ? mix(tall ? 3e4 : 7e4, 9e3, far1) : mix(5e3, 9e3, far1);
      uni(star, b.o, b.x, b.y, { a: v.arms, b: v.light, e: b.c, H: i === 6 ? 1 : i === 7 ? 2 : i === 8 ? 3 : 0, w, k: k * mix(on ? mix(0.62, 0.42, near1) : 1.5, 1.75, far1), f: cam.f, D, T, L: 0, F, G: PM });
      g.bindVertexArray(none);
      g.drawArrays(0, 0, nu | 0);
      uni(dots, b.o, b.x, b.y, { w, k, f: cam.f, D, T, L: 0, F, G: PM });
      g.bindVertexArray(mk.a);
      g.drawArrays(0, i * HN, HN);
      g.uniform1f(dots.u("L"), 1);
      g.uniform1f(dots.u("k"), k * mix(0.4, 1, far1));
      g.bindVertexArray(ml.a);
      g.drawArrays(1, i * HN * 2, HN * 2);
      g.bindVertexArray(null);
    };
    let done = false;
    const mid = () => {
      done = true;
      const z = 0.6 * (zc[3] < cam.d * 1.1 ? far1 : 1);
      if (zc[3] < 0.3 || z < 0.03) return;
      const y = Math.atan2(cam.c[0], cam.c[2]) + 0.35 * Math.sin(T * 0.21) + sx * 0.2, cy = Math.cos(y), s2 = Math.sin(y), ti = 0.3, ct = Math.cos(ti), st = Math.sin(ti), loc = (v: V3) => {
        const a = cy * v[0] - s2 * v[2], c = s2 * v[0] + cy * v[2];
        return [a, ct * v[1] - st * c, st * v[1] + ct * c];
      };
      uni(clo, [0, 0.1, 0], times(cam.R, z), times(cam.U, z), { h: far1 > 0.6 ? 1 : 0, k: mix(0.3, 1, far1), X: 1.12 * 2 / (zc[2] * z * D * 2) * (1 + (1 - far1) * 7), M: [...loc(cam.R), ...loc(cam.U), ...loc(cam.c)] });
      g.drawArrays(5, 0, 4);
    };
    ord.forEach(([i, p]) => {
      if (!done && p[3] < zc[3]) mid();
      one(i);
    });
    if (!done) mid();
    const Z: number[] = [], kb = pick < 0 || pick === 1 || pick === 2 ? 1 : dimO;
    br.forEach(([a, x, y, z, s]) => {
      const t = (a + T * 0.02 * (s > 0.5 ? 1 : -1) + 9) % 1, p = bez(t), w = 0.095 * (1.2 - Math.sin(3.14 * t) * 0.72);
      pt(Z, p[0] + x * w, p[1] + y * w, p[2] + z * w, 0.45 + 1.5 * s * s * s, B[1].c.map((v, i) => mix(v, B[2].c[i], t) * 0.75 + 0.2), (0.2 + 1.1 * s ** 5) * kb, -s - 0.01);
    });
    dyn(Z, 0, { F });
    const O: number[] = [];
    ord.forEach(([i]) => {
      const on = pick === i;
      if (!on && far1 < 0.02) return;
      Array.from({ length: G[i].planets }, (_, j) => { const p = planet(i, j); return [p, j, pr(p.p)[3]] as const; }).sort((a, b) => b[2] - a[2]).forEach(([p, j, w]) => {
        if (w < 0.06) return;
        O.push(...p.p, p.r * (on ? mix(1, 0.62, far1) : 0.62 * far1), ...i === 6 ? KP[j % 5] : B[i].c.map((v, k) => mix(v, (p.z < 0.5 ? [1, 0.72, 0.42] : [0.6, 0.78, 1])[k], Math.abs(p.z - 0.5) * 1.1)), p.z, ...B[i].o, (on ? 1 : Math.max(0.02, far1)) * mix(1, 0.62, far1));
      });
    });
    if (O.length) {
      g.bindVertexArray(oq.a);
      g.bindBuffer(34962, oq.b);
      g.bufferSubData(34962, 0, new Float32Array(O));
      uni(orb, null, null, null, { f: cam.f, D, T, F: [ap * mix(0.3, 1, near1), cam.d], M: [...cam.R, ...cam.U, ...cam.c] });
      g.drawArraysInstanced(5, 0, 4, O.length / 12);
      g.bindVertexArray(null);
    }
    const Mo: number[] = [];
    mote.forEach(([x, y, z, s, h]) => {
      const zz = cam.d * (0.18 + 0.42 * z), k = zz / cam.f * 0.5, xx = ((x + T * 6e-3 * (s - 0.5) + 3) % 2 - 1) * W * 1.1, p = add(add(add(cam.C, cam.c, -zz), cam.R, xx * k), cam.U, (y + 0.05 * Math.sin(T * 0.2 + h * 9)) * H * k);
      pt(Mo, ...p, -(18 + 44 * s) * k * 2, h < 0.5 ? [1, 0.62, 0.3] : [0.6, 0.7, 1], 0.012 + 0.016 * s, -1);
    });
    dyn(Mo, 0);
    g.bindVertexArray(null);
    for (let i = 0; i < 6; i++) pass(dn, TX[i], TX[i + 1]);
    g.blendFunc(1, 1);
    for (let i = 6; i > 1; i--) pass(up, TX[i], TX[i - 1], true);
    pass(fin, TX[0]);
  };
  /** It flies to a galaxy (i), or to one of its planets (j), and back out with -1. */
  const fly = (i: number, j: number) => {
    from = cam.s.slice();
    lvl = [u < 1 ? far1 < 0.5 : pick >= 0 || far1 < 0.5, near1 > 0.5];
    pick = i; pn = j; u = 0;
    yaw = yt = pit = ptt = zm = zt = 0;
    const to = aim();
    from[4] += Math.round((to[4] - from[4]) / TAU) * TAU;
    VH = [];
  };

  let was = -1, turned = [0, 0], still: Pose | undefined;
  /** How much of the still's own cut is left in the picture: it goes on from the still, and is itself after 1.6 s. */
  let cut = 0;
  const draw = (m: Moment, set: Record<string, number>): Lens => {
    const first = was < 0, d = first || !m.moving ? 0 : cl(m.t - was, 0, 0.1);
    was = T = m.t; D = m.pr; light = m.inn * m.inn;
    if (TX[0]?.w !== cv.width || TX[0]?.y !== cv.height) { size(); VH = []; }
    if (W !== m.w || H !== m.h) { W = m.w; H = m.h; VH = []; }
    tall = matchMedia(TALL).matches; wide = !tall && W >= WIDE;
    if (first) { const s = stillOf("peers"); still = tall ? s?.tall : s?.wide; cut = m.moving && still ? 1 : 0; }
    cut = Math.max(0, cut - d / 1.6);
    // the first picture is that of all nine, as on the still, whatever is picked
    if (!first && m.moving) {
      const i = set.peer ?? -1, j = set.planet ?? -1;
      if (i !== pick || j !== pn) fly(i, j);
      const most = pick < 0 ? 0.55 : 2.6, [x, y] = [set.turnX ?? 0, set.turnY ?? 0];
      yt = cl(yt + x - turned[0], -most, most); ptt = cl(ptt + y - turned[1], -0.45, 0.6); turned = [x, y];
      zt = cl(set.zoom ?? 0, pn >= 0 ? -0.45 : -0.75, pick < 0 ? 0.25 : 0.7);
      u = Math.min(1, u + d / (pn >= 0 || lvl[1] ? 1.9 : 2.3));
      const e = Math.min(1, d * 7), l = Math.min(1, d * 2.4);
      yaw += (yt - yaw) * e; pit += (ptt - pit) * e; zm += (zt - zm) * e;
      sx += ((set.leanX ?? 0) - sx) * l; sy += ((set.leanY ?? 0) - sy) * l;
    }
    darkTo = set.r > 0 ? [set.l, set.t, set.r, set.b, 0.22, set.soft] : [...dark.slice(0, 4), 1, 60];
    dark = m.moving && !first ? dark.map((v, i) => mix(v, darkTo[i], Math.min(1, d * 5))) : darkTo;
    stand(); look(); paint();
    return { M: new Float32Array(V), eye: cam.C, fpx: cam.f * D, proj: (x, y, z) => { const p = pr([x, y, z]); return p[3] < 0.1 ? null : [p[0], p[1], p[3]]; } };
  };

  /** Whether planet j of the visited galaxy can be seen: in the picture, and not behind the one that is looked at. */
  const seen = (j: number) => {
    const p = pr(planet(pick, j).p), o = near1 > 0.4 && pn >= 0 ? planet(pick, pn) : null, m = o && pr(o.p);
    return p[3] > 0.1 && p[0] > 10 && p[0] < W - 10 && p[1] > 10 && p[1] < H - 24 && !(o && m && (j === pn || (p[3] > m[3] && Math.hypot(p[0] - m[0], p[1] + 16 - m[1]) < o.r * m[2] * 1.25)));
  };
  /* What the page hangs its names on. `id`: a galaxy, and `id^`: the place of its name, 0.8 of its size over it or 0.68 under it. `p0` and
     `p0^`: a planet, and the place under it, 1.05 of its size away. So the page also knows how large each is on the screen. `~id`, and 0.8 of
     its size over it `~id^`: a galaxy while one is open. */
  const all = (f: () => V3) => () => (pick < 0 && far1 >= 0.6 ? f() : null), one = (j: number, f: (p: ReturnType<typeof planet>) => V3) => () => (pick >= 0 && far1 <= 0.12 && j < G[pick].planets && seen(j) ? f(planet(pick, j)) : null);
  const places: Record<string, (t: number) => V3 | null> = { hub: all(() => [0, -0.5, 0]) };
  SKY.forEach(([id], i) => {
    places[id] = all(() => B[i].o);
    for (const [name, up] of [[`~${id}`, 0], [`~${id}^`, 0.8]] as const) places[name] = () => (pick >= 0 && far1 <= 0.12 && pr(B[i].o)[3] > 0.3 ? add(B[i].o, cam.U, B[i].s * up) : null);
    places[`${id}^`] = all(() => add(B[i].o, cam.U, B[i].s * (Math.abs(B[i].q) > (tall ? 2.4 : 1.9) ? 0.8 : -0.68)));
  });
  for (let j = 0; j < 7; j++) { places[`p${j}`] = one(j, (p) => p.p); places[`p${j}^`] = one(j, (p) => add(p.p, cam.U, -1.05 * p.r)); }

  return {
    draw, places,
    free() {
      forget(); drop();
      for (const b of bufs) g.deleteBuffer(b);
      for (const a of arrays) g.deleteVertexArray(a);
      g.bindVertexArray(null); g.bindFramebuffer(36160, null); g.disable(3042); g.activeTexture(33984);
    },
  };
}

/** The picture is not points alone, so it draws itself, with the stage's one context (`own` in stage/types.ts). */
export default function peers(): Own {
  const places: Own["places"] = {};
  return { still: 7, places, async own(gl) { const { places: all, ...act } = await galaxies(gl); Object.assign(places, all); return act; } };
}
