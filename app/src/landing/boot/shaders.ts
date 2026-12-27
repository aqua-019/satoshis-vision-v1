/**
 * landing/boot/shaders.ts — the light of Home, word for word from the mockup (docs/v7-mockups/boot-home.html): additive points in a 16-bit
 * buffer, a bloom, and one tone map that keeps the hue. Left out is what drew the landing called Chain, which is not built, and added is
 * EVEN, for a canvas that is coarser than the mockup's ever was.
 */

/** Where a slow machine draws fewer pixels than the page has, a small point still takes a whole one of them. It gets less light for that. */
const EVEN = `float even(float size,float px){ float a=max(size,1.)*u_pr/max(px,1.); return u_pr<1.?a*a:1.; }`;

/** The orb: the lights of the nodes, the arcs between them, its grid and its dust, and the belt of the pool and the last blocks. */
export const ORB = `#version 300 es
precision highp float;
layout(location=0) in vec3 a_o; layout(location=1) in vec4 a_m;
uniform vec4 u_orb,u_rip; uniform float u_T,u_time,u_rot,u_pr,u_mo,u_dim,u_settle,u_ripa,u_k,u_os;
out vec3 v_col; out float v_soft;
const vec3 ORG=vec3(1.,.40,.02),HOT=vec3(1.,.74,.38),WHT=vec3(1.,.93,.80),EMB=vec3(.62,.27,.05),CRM=vec3(1.,.84,.60);
float ease(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
${EVEN}
vec3 rY(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z); }
vec3 rX(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z); }
void main(){
  float kind=a_m.x, seed=a_m.y, t=a_m.z, size=a_m.w, vis=1.; vec3 c=vec3(0.); vec2 pos;
  if(kind<2.5||kind>3.5){
    float t0=kind<.5?seed*.22:(kind<1.5?.17+seed*.19+t*.11:.06+seed*.30);
    float e=ease((u_T-t0)/.17);
    vec3 far=normalize(a_o+vec3(sin(seed*91.),cos(seed*57.),sin(seed*33.))*.9)*(2.4+2.2*fract(seed*7.3));
    vec3 q=rX(rY(mix(far,a_o,e),u_rot),.38);
    float s=1.55/(2.35-q.z); pos=u_orb.xy+q.xy*s*u_orb.zw;
    float back=mix(.20,1.,smoothstep(-.9,.9,q.z));
    float ang=acos(clamp(dot(normalize(a_o),u_rip.xyz),-1.,1.)), rd=(ang-u_rip.w)/.08, rip=exp(-rd*rd)*u_ripa;
    if(kind<.5){ float tw=1.+.32*sin(u_time*(1.1+fract(seed*3.7))+seed*40.)*u_mo; c=mix(ORG,CRM,step(.5,t))*(.50*tw)*back+HOT*rip*1.3+WHT*e*(1.-e)*2.4; }
    else if(kind<1.5){ float w=.55+.5*fract(seed*5.1), gl=pow(max(0.,sin(t*6.2832-u_time*w+seed*40.)),26.)*u_mo; c=(EMB*.060+HOT*gl*.55)*back+HOT*rip*.3; }
    else if(kind<2.5){ c=EMB*(t>.5?.050:.024)*back+ORG*rip*.14; }
    else { c=ORG*.028*back; }
    c*=mix(.16,1.,smoothstep(.15,.95,u_os)); size*=clamp(u_os*1.15,.55,1.);
    vis=e;
  } else {
    float ring=a_o.z, an=a_o.x+u_time*(.045+.011*ring)*u_mo;
    vec3 q=vec3(cos(an)*a_o.y,sin(seed*50.)*.03,sin(an)*a_o.y);
    q=rX(rY(rY(rX(q,.5+ring*.27),ring*1.1),u_rot*.3),.38);
    float s=1.55/(2.35-q.z); pos=u_orb.xy+q.xy*s*u_orb.zw; float back=mix(.3,1.,smoothstep(-1.6,1.6,q.z));
    c=(t<.5?EMB*1.25:t<1.5?ORG:t<2.5?HOT:t<3.5?WHT:t<4.5?ORG*.50:ORG*.95)*.30*back;
    vis=ease((u_T-(.20+seed*.26))/.15); if(t>5.5)vis*=smoothstep(0.,.10,u_settle-seed*.45);
  }
  float px=size*u_pr; gl_PointSize=max(px,1.); v_soft=clamp((px/u_pr-1.4)/2.4,0.,1.);
  v_col=c*vis*u_dim*u_k*even(size,px); gl_Position=vis<.002?vec4(2.,2.,2.,1.):vec4(pos,0.,1.);
}`;

/** The boot: a vortex, a ring of 16, one tree over the whole field, and the way into the orb. No buffer feeds it; a grain is its number. */
export const STORM = `#version 300 es
precision highp float;
uniform float u_T,u_time,u_tau,u_pr,u_ringN,u_k,u_nk,u_mo,u_pitch,u_yaw,u_zoom,u_pk;
uniform vec2 u_ext,u_ctr,u_sc; uniform vec4 u_orb;
out vec3 v_col; out float v_soft;
const vec3 ORG=vec3(1.,.40,.02),HOT=vec3(1.,.74,.38),WHT=vec3(1.,.93,.80),EMB=vec3(.62,.27,.05),CRM=vec3(1.,.84,.60),ROOT=vec3(0.,0.,.80);
uint hu(uint x){ x^=x>>16; x*=0x7feb352du; x^=x>>15; x*=0x846ca68bu; x^=x>>16; return x; }
float h1(uint n){ return float(hu(n)>>8)/16777216.; }
${EVEN}
float ease(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
float sq(float x){ return x*x; }
vec3 nodeP(float l,float j){ float n=l<1.5?1296.:l<2.5?216.:l<3.5?36.:6., rad=l<1.5?.47:l<2.5?.37:l<3.5?.255:.13, z=l<1.5?.06:l<2.5?.20:l<3.5?.39:.60;
  float a=(j+.5)/n*6.2832; return vec3(cos(a)*rad,sin(a)*rad,z); }
void main(){
  uint id=uint(gl_VertexID), b=id*7u;
  float r1=h1(b+1u),r2=h1(b+2u),r3=h1(b+3u),r4=h1(b+4u),r5=h1(b+5u),r6=h1(b+6u), T=u_T, fid=float(id);
  // 1 · out of black: a few dots, then more, then a vortex that winds itself up
  vec2 p0=(vec2(r1,r2)*2.-1.)*u_ext*1.3; float rho=length(p0), th=atan(p0.y,p0.x);
  float arm=pow(.5+.5*sin(3.*th+r4*.9),3.);
  th+=u_tau*(.22+.50/(.20+rho)); rho*=1.-.08*sin(u_tau*.9+r4*6.2832);
  vec3 P=vec3(vec2(cos(th),sin(th))*rho+.03*vec2(sin(p0.y*9.+u_tau*3.1+r5*6.2832),cos(p0.x*8.-u_tau*2.7+r4*6.2832)),(r5-.5)*.34*smoothstep(0.,.7,rho));
  float dens=pow(smoothstep(.022,.25,T),2.0), vis=smoothstep(0.,.07,dens-r6*.93)*smoothstep(.012,.12,T);
  vec3 c=(mix(EMB,ORG,r3)*(.012+.085*r3*r3)*(.22+2.3*arm)+WHT*step(.9985,r5)*.45)*smoothstep(.02,.30,rho)*(1.-.55*smoothstep(1.,2.1,rho));
  float size=1.+1.3*r3*r3;
  // 2 · the ring of 16; later it shrinks to a small ghost out on the plane, 16 against everything
  float wR=smoothstep(.33,.40,T)*(1.-smoothstep(.50,.565,T)), wG=ease((T-.51)/.10);
  if(fid<u_ringN*1.25){ float wRi=ease(smoothstep(.33,.40,T)*1.4-r6*.4); vec2 rp; vec3 rc;
    if(fid<u_ringN){ float k=float(id%16u), ang=k/16.*6.2832-1.5708+u_tau*.02; float kr=.004+.034*r3*r3, ka=r4*6.2832+u_time*(1.2+2.4*r5)*u_mo;
      rp=vec2(cos(ang),sin(ang))*.40+vec2(cos(ka),sin(ka))*kr; rc=mix(HOT,WHT,r5*r5)*(.55-.4*r3); }
    else { float a=r1*6.2832; rp=vec2(cos(a),sin(a))*(.40+(r2-.5)*.004); rc=EMB*.5; }
    rp=mix(rp,vec2(1.04,-.36)+rp*.15,wG);
    P=mix(P,vec3(rp,.004),wRi); c=mix(c,rc*mix(1.,.42,wG),wRi)*(1.-smoothstep(.83,.875,T)); size=mix(size,size*mix(1.,.8,wG),wRi);
  } else {
    float l=length(P.xy), nl=l<.60?mix(l,.60+.10*(l/.60),wR):l; P.xy*=nl/max(l,1e-4); c*=1.-.94*wR;
    // 3 · FCMP++: the whole field becomes one tree. leaves on the plane, five layers rising to a root
    float L=r3<.80?0.:r3<.90?1.:r3<.96?2.:r3<.988?3.:r3<.997?4.:5., ja=-1., jd=1.; vec3 q; vec3 tc;
    if(L<.5){ float al=r1*6.2832, rr=sqrt(mix(.3136,7.3,r2)); q=vec3(cos(al)*rr,sin(al)*rr,(r5-.5)*.02);
      float la=pow(.5+.5*sin(3.*al-2.6*log(rr+.2)),2.), twk=.55+.9*pow(.5+.5*sin(u_time*(1.+3.*r5)*u_mo+r4*40.),3.);
      tc=(mix(EMB,ORG,r4)*(.020+.105*r4*r4)*(.45+1.2*la)+WHT*step(.998,r5)*.45)*twk*(1.-smoothstep(2.15,2.7,rr)); ja=floor(r1*1296.);
      if(r5<.08){ q=mix(q,nodeP(1.,ja),r4*r4*.97); tc=mix(EMB,ORG,.6)*.0085*(1.-r4*r4*.75); } }
    else if(L<1.5){ float j=floor(r1*1296.); ja=j; q=nodeP(1.,j)+vec3(vec2(r2,r4)-.5,0.)*.005; tc=ORG*.020; if(r5<.6){ q=mix(nodeP(1.,j),nodeP(2.,floor(j/6.)),r4); tc=ORG*.0042; } }
    else if(L<2.5){ float j=floor(r1*216.); ja=j; jd=6.; q=nodeP(2.,j)+vec3(vec2(r2,r4)-.5,0.)*.008; tc=CRM*.034; if(r5<.6){ q=mix(nodeP(2.,j),nodeP(3.,floor(j/6.)),r4); tc=CRM*.0065; } }
    else if(L<3.5){ float j=floor(r1*36.); ja=j; jd=36.; q=nodeP(3.,j)+vec3(vec2(r2,r4)-.5,0.)*.010; tc=HOT*.085; if(r5<.6){ q=mix(nodeP(3.,j),nodeP(4.,floor(j/6.)),r4); tc=HOT*.011; } }
    else if(L<4.5){ float j=floor(r1*6.); ja=j; jd=216.; q=nodeP(4.,j)+vec3(vec2(r2,r4)-.5,0.)*.012; tc=CRM*.10; if(r5<.6){ q=mix(nodeP(4.,j),ROOT,r4); tc=CRM*.014; } }
    else { float a=r1*6.2832, e=acos(2.*r2-1.); q=ROOT+vec3(cos(a)*sin(e),sin(a)*sin(e),cos(e))*.020*r4; tc=WHT*.085; jd=0.; }
    float m=length(q.xy)-q.z*1.25, lit=0.;                       // a proof climbs one path, from some leaf up to the root
    for(int k=0;k<8;k++){ float fk=float(k), cl=u_time*.34+fk*.125, ph=fract(cl), js=floor(h1(uint(k)*31u+uint(floor(cl))*7u+3u)*1296.);
      float hit=jd<.5?.12:step(abs(ja-floor(js/jd)),.5), wv=(m-mix(2.75,-1.15,ph))/.13;
      lit+=hit*(.5+3.6*exp(-wv*wv))*smoothstep(0.,.07,ph)*(1.-smoothstep(.88,1.,ph)); }
    tc*=1.+lit*(L<.5?4.5:2.4)*u_mo;
    tc*=1.+(L>.5?1.7:0.)*exp(-sq((T-.785)/.018))+(L<.5?2.2*exp(-sq((length(q.xy)-(T-.785)*30.)/.10))*step(.785,T):0.);   // the root closes; one ripple runs out over the leaves
    float st=L<.5?.50:.54+.04*(L-1.), wF=ease(clamp((T-st)/(L<.5?.13:.09),0.,1.)*1.4-r6*.4);
    P=mix(P,q,wF); c=mix(c,tc,wF); size=mix(size,1.+1.4*step(.5,L)+r3,wF);
  }
  // the camera: yaw, pitch, a little perspective
  float ya=u_yaw+u_time*.025*u_mo*step(.50,T), cy=cos(ya), sy=sin(ya); P.xy=vec2(cy*P.x-sy*P.y,sy*P.x+cy*P.y);
  float cp=cos(u_pitch), sp=sin(u_pitch), ys=P.y*cp+P.z*sp, zs=-P.y*sp+P.z*cp, s=1./max(.4,1.-zs*u_pk);
  vec2 scr=vec2(P.x,ys-.24*sp)*s*u_zoom; size*=clamp(s,.75,1.7);
  // 4 · resolve: the tree folds into the orb
  float wZ=ease(clamp((T-.83)/.14,0.,1.)*1.3-r6*.3);
  vec2 clip=mix(u_ctr+scr*u_sc,u_orb.xy+scr*u_orb.zw*.62,wZ);
  vis*=1.-smoothstep(.885,.975,T);
  float px=size*u_pr; gl_PointSize=max(px,1.); v_soft=clamp((px/u_pr-1.4)/2.4,0.,1.);
  v_col=c*vis*u_k*u_nk*even(size,px); gl_Position=vis<.002?vec4(2.,2.,2.,1.):vec4(clip,0.,1.);
}`;

export const POINT = `#version 300 es
precision highp float; in vec3 v_col; in float v_soft; out vec4 o;
void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard; float s=1.-d; o=vec4(v_col*mix(1.,min(1.,s*s*1.5+pow(s,6.)*1.2),v_soft),1.); }`;
export const SCREEN = `#version 300 es
void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(p*2.-1.,0.,1.); }`;
export const BLUR = `#version 300 es
precision highp float; uniform sampler2D u_tex; uniform vec2 u_size,u_dir; out vec4 o;
void main(){ vec2 uv=gl_FragCoord.xy/u_size; vec3 c=texture(u_tex,uv).rgb*.227;
  c+=(texture(u_tex,uv+u_dir*1.385).rgb+texture(u_tex,uv-u_dir*1.385).rgb)*.316;
  c+=(texture(u_tex,uv+u_dir*3.231).rgb+texture(u_tex,uv-u_dir*3.231).rgb)*.070; o=vec4(c,1.); }`;
export const TONE = `#version 300 es
precision highp float; uniform sampler2D u_s,u_b1,u_b2; uniform vec2 u_res,u_c; uniform float u_rad,u_glow,u_edge,u_haze,u_hot,u_exp; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 f=gl_FragCoord.xy, uv=f/u_res; vec3 s=texture(u_s,uv).rgb, b=texture(u_b1,uv).rgb*.6+texture(u_b2,uv).rgb*.95;
  vec3 x=(s+b*u_haze)*u_exp; float L=max(x.r,max(x.g,x.b)); vec3 c=L>1e-5?x*((1.-exp(-L))/L):vec3(0.); c=mix(c,vec3(1.),smoothstep(u_hot,u_hot*3.75,L)*(u_hot<2.?.9:.6));
  vec3 bg=vec3(.043,.039,.035); vec2 d=(f-u_c)/max(u_rad,1.); bg+=vec3(.050,.019,.004)*exp(-dot(d,d)*.9)*u_glow; vec2 v=uv-.5; bg*=1.-dot(v,v)*u_edge;
  c=bg+c*(1.-bg*.5); c+=(h(f)-.5)/255.; o=vec4(c,1.); }`;

const HEAD = `#version 300 es
precision highp float;
layout(location=0) in vec3 a_p; layout(location=1) in vec4 a_m; layout(location=2) in vec3 a_c;
uniform vec3 u_cam,u_r,u_u,u_f; uniform vec2 u_asp;
uniform float u_foc,u_time,u_play,u_fade,u_pr,u_px,u_mo,u_k,u_mir,u_sweep,u_hov;
out vec3 v_col; out float v_soft;
const vec3 ORG=vec3(1.,.40,.02),HOT=vec3(1.,.74,.38),WHT=vec3(1.,.93,.80),EMB=vec3(.62,.27,.05),CRM=vec3(1.,.84,.60),SAP=vec3(.10,.82,.35),MINT=vec3(.42,.95,.76),TIP=vec3(.72,1.,.82),GOLD=vec3(1.,.78,.30);
float ease(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
float sq(float x){ return x*x; }`;
const TAIL = (fog0: string, fogk: string) => `
  vec3 v=p-u_cam; float zc=dot(v,u_f); vec2 s=vec2(dot(v,u_r),dot(v,u_u))*u_foc/max(zc,.2);
  float px=size*u_px*u_foc/max(zc,.3)*u_pr, fog=exp(-max(zc-${fog0},0.)*${fogk});
  gl_PointSize=max(px,1.); v_soft=clamp((px/u_pr-1.3)/2.2,0.,1.);
  v_col=c*vis*fog*min(1.,px*px)*u_k*(1.+.2*u_hov); gl_Position=(vis<.002||zc<.25)?vec4(2.,2.,2.,1.):vec4(s*u_asp,0.,1.);
}`;

/** The mempool's door: the next block as a box of grains stacked by fee, and the last blocks behind it. One grain is 100 bytes. */
export const MEMPOOL = `${HEAD}
void main(){
  float kind=a_m.x, seed=a_m.y, t=a_m.z, size=a_m.w, vis=1.; vec3 p=a_p, c;
  float sw=exp(-sq((p.x-u_sweep)/.30))*u_mo;
  if(kind<.5){ float e=ease((u_play-a_c.y)/.045-seed*.3);
    p.y+=(1.-e)*(1.+a_c.z*.7); vis=smoothstep(0.,.2,e)*u_fade;
    vec3 tc=a_c.x<.5?mix(EMB,ORG,.35+.4*seed):a_c.x<1.5?HOT:WHT;
    c=tc*(.42+.10*sin(u_time*(1.+seed*2.)+seed*40.)*u_mo)*(a_c.x<.5?1.:1.6)*(t>1.5?1.25:t>.5?.80:.10)+WHT*e*(1.-e)*1.2; }
  else if(kind<1.5){ c=mix(mix(EMB,ORG,.25+.3*seed)*.92,ORG*1.15,step(a_c.x,.5))*(.40+.08*sin(u_time*(.8+seed)+seed*31.)*u_mo)*(t>1.5?1.25:t>.5?.80:.10)+HOT*sw*.40*step(.5,t); }
  else if(kind<2.5){ c=vec3(.62,.50,.38)*.17*(t>.5?step(.5,fract(a_c.x*8.))*1.6:1.)+HOT*sw*.20; }
  else if(kind<3.5){ c=vec3(.80,.74,.66)*.13*step(.5,fract(a_c.x*14.)); }
  else if(kind<4.5){ float d=length(vec2((p.x-3.4)*.5,p.z)); c=EMB*.085*exp(-d*d*.11)*(.45+.55*t); }
  else if(kind<5.5){ float pu=pow(max(0.,sin(a_c.x*5.-u_time*1.1)),14.)*u_mo; c=ORG*.06+HOT*pu*.55; }
  else { p+=vec3(sin(u_time*.21+seed*40.),cos(u_time*.17+seed*31.),sin(u_time*.19+seed*17.))*.07*u_mo; c=mix(EMB,HOT,step(.93,seed))*.07*(.3+seed); }
  if(u_mir>.5){ if(kind>2.5)vis=0.; c*=.20*exp(-p.y*2.2); p.y=-p.y-.015; }
${TAIL("6.5", ".085")}`;

/** The tree's door: one dot for every commit; height is time. */
export const TREE = `${HEAD}
void main(){
  float kind=a_m.x, seed=a_m.y, birth=a_m.z, size=a_m.w, g=a_c.x, vis=1.; vec3 p=a_p, c;
  float age=u_play-birth, born=smoothstep(0.,.006,age), flash=age>0.?exp(-age/.012):0.;
  float fresh=1.-smoothstep(.0,.085,age);
  float tw=1.+.24*sin(u_time*(1.1+.9*fract(seed*3.7))+seed*40.)*u_mo;
  float pu=exp(-sq((g-fract(u_time*.11)*1.2)/.05))*u_mo;
  p.xz+=vec2(sin(u_time*.55+p.y*1.7),cos(u_time*.47+p.y*1.3))*.007*max(p.y,0.)*u_mo;
  if(kind<.5){ c=mix(mix(EMB,ORG,seed*.7)*.034,SAP*.060,fresh)*tw+TIP*flash*.22+HOT*pu*.05; vis=born; }
  else if(kind<1.5){ c=mix(mix(ORG,HOT,seed*seed)*.17,MINT*.30,fresh)*tw+TIP*flash*.8; vis=born; }
  else if(kind<2.5){ c=mix(mix(EMB,ORG,.45)*.075,SAP*.12,fresh)*tw+TIP*flash*.3+HOT*pu*.05; vis=born; }
  else if(kind<3.5){ c=mix(mix(ORG,HOT,seed)*.18,MINT*.36,fresh)*tw+TIP*flash*1.0; vis=born; }
  else if(kind<4.5){ float gl=pow(max(0.,sin(g*13.+u_time*1.4+seed*6.2832)),20.)*u_mo; c=mix(EMB,ORG,.2)*.050+HOT*gl*.30; vis=smoothstep(0.,.25,u_play*40.-g*1.2); }
  else if(kind<5.5){ c=GOLD*(.26+1.4*flash)*tw; vis=born; }
  else if(kind<6.5){ c=EMB*.030*(.4+seed); }
  else { p+=vec3(sin(u_time*.21+seed*40.),cos(u_time*.17+seed*31.),sin(u_time*.19+seed*17.))*.06*u_mo; c=mix(EMB,SAP,step(.72,seed))*.040*(.4+fract(seed*9.)); }
  vis*=u_fade;
${TAIL("4.2", ".10")}`;

/** Half the span of the arch, and its rise. */
export const AA = 1.18;
export const BB = 1.46;
/** The updates' door: decided stones are set, leaning ones hover at their seats, open ones are loose. The keystone is the fork's date. */
export const ARCH = `${HEAD}
vec2 rot(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(c*v.x-s*v.y,s*v.x+c*v.y); }
void main(){
  float status=a_m.x, seed=a_m.y, sph=a_m.z, size=a_m.w, edge=a_c.z, vis=1., tt=u_time*u_mo; vec3 lp=a_p, p, c; vec2 ctr=a_c.xy;
  if(status<3.5){
    vec2 nrm=normalize(vec2(ctr.x/${(AA * AA).toFixed(4)},ctr.y/${(BB * BB).toFixed(4)})+vec2(0.,1e-4)); float zo=0.;
    if(status<.5){ float pu=exp(-sq((sph-fract(tt*.06)*1.4)/.08))*u_mo; c=mix(EMB,ORG,.5+.35*seed)*(edge>.5?.36:.105)*(1.+pu*1.1)+HOT*pu*(edge>.5?.22:.03); }
    else if(status<1.5){ float off=.12+.07*sin(tt*.7+sph*40.); ctr+=nrm*off; lp.xy=rot(lp.xy,.12*sin(tt*.5+sph*31.)); c=mix(ORG,CRM,.55)*(edge>.5?.27:.042)*(.82+.18*sin(tt*1.1+sph*50.)); }
    else if(status<2.5){ float off=.40+.15*sin(tt*.29+sph*60.); ctr+=nrm*off+vec2(sin(tt*.23+sph*17.),cos(tt*.19+sph*29.))*.09; zo=sin(tt*.27+sph*47.)*.34;
      lp.xy=rot(lp.xy,tt*(.20+.25*fract(sph*7.))+sph*20.); lp.yz=rot(lp.yz,tt*(.17+.2*fract(sph*13.))+sph*9.); c=CRM*(edge>.5?.18:.014)*(.75+.25*sin(tt*.9+sph*70.)); }
    else { ctr=vec2(0.,${BB.toFixed(3)}+.34+.04*sin(tt*.8)); lp.xz=rot(lp.xz,tt*.45+.5); c=WHT*(edge>.5?.38:.055)*(.72+.28*sin(tt*2.1)); }
    p=vec3(ctr,zo)+lp;
  } else if(status<4.5){ p=lp; float d=length(p.xz*vec2(.8,1.)); c=EMB*.085*exp(-d*d*.10)*(.45+.55*sph); }
  else if(status<5.5){ p=lp; p.z=mod(lp.z+tt*(.35+.5*seed),8.)-4.6; float thr=exp(-sq(p.z/.9)); c=mix(EMB,HOT,step(.9,seed))*(.030+.11*thr)*(.4+seed); }
  else if(status<6.5){ p=lp; c=vec3(.62,.50,.38)*.075*step(.5,fract(sph*5.)); }
  else { p=lp+vec3(sin(tt*.21+seed*40.),cos(tt*.17+seed*31.),sin(tt*.19+seed*17.))*.07; c=EMB*.06*(.3+seed); }
  if(u_mir>.5){ if((status>3.5&&status<4.5)||status>6.5)vis=0.; c*=.22*exp(-max(p.y,0.)*1.5); p.y=-p.y-.015; }
${TAIL("5.2", ".09")}`;

/**
 * The river under "Learn": every grain drifts along its current for a while and begins anew, and the ripples drift with them. In the trough of a
 * ripple there are fewer grains. The bloom does some of the glow here, so the soft light under the water is less than without.
 */
export const RIVER = `#version 300 es
precision highp float;
layout(location=0) in vec4 a_p; layout(location=1) in vec4 a_m; layout(location=2) in vec3 a_c;
uniform vec4 u_way; uniform vec2 u_box; uniform float u_time,u_mo,u_pr,u_k,u_life,u_pace,u_rip;
out vec3 v_col; out float v_soft;
void main(){
  float on=step(1.,a_m.x), q=fract(u_time/u_life+a_m.z), run=(q-.5)*u_life*u_pace*on*u_mo;
  vec2 g=a_p.xy+a_p.zw*run; float s=u_way.x+u_way.y*g.x, e=u_way.z+g.y;
  vec2 p=mix(vec2(s,e),vec2(e,s),u_way.w);
  float wave=u_rip*(a_m.x+run-u_time*u_pace), o=mix(step(a_m.w,12.)*.6+.4,smoothstep(-.1,.1,.64+.23*sin(wave+4.5*a_m.y+2.*sin(.149*wave))+.13*sin(.43*wave-3.*a_m.y+1.3)-fract(a_m.z*97.)),on);
  o*=mix(1.,smoothstep(0.,.18,q)*(1.-smoothstep(.82,1.,q))*1.22,on*u_mo)*(1.+2.1*on);
  float px=a_m.w*u_pr; gl_PointSize=max(px,1.); v_soft=clamp((a_m.w-6.)/8.,.45,1.);
  v_col=a_c*mix(vec3(1.),a_c.b>a_c.r?vec3(.8,.72,1.):vec3(.95,.86,.42),on)*o*u_k*min(1.,px*px); gl_Position=vec4(p/u_box*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;
