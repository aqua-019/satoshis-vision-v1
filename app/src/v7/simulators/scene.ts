/**
 * The wall: 21 screens, a small machine running on each, and somebody who watches.
 * Ported from docs/v7-mockups/pages/src/learn/40-wall.js. `set.sel` says which screen is lit.
 *
 * The shader has a picture for every place of the list, by its number, so a simulator that moves in
 * the list would get another one's picture. verify-p-simulators holds the order.
 */
import { Camera } from "@/stage/camera";
import { hexl, mix3, mul, rng } from "@/stage/geo";
import type { Scene } from "@/stage/types";
import { HUES, SIMS } from "../sim/list";
import { FIRST, HALF, SCREENS, screen } from "./screens";

const cam = Camera({ yaw: 0, pitch: 0.02, d: 1010, tx: 0, ty: 6, tz: 0, fov: 44 });

export default (): Scene => ({
  cap: 260000,
  still: 8,
  cam,
  glsl: `
float hs(float n){return fract(sin(n*12.9898)*43758.5453);}
float sq(float x){return x*x;}
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.82+.34*sin(u_t*(.7+1.6*fract(seed*7.3))+seed*60.)*u_mo; float on=gs(aux-u_a[0],.4);
  if(kind<1.5){ int k=int(aux+.5); float a=q.x,b=q.y,d=q.z,T=u_t; vec2 u=vec2(0.); float L=1.;
    if(k==0){ float x=a*2.-1.; float h=exp(-sq((x+.30)*2.1))*.82+.06; if(d<.86) {u=vec2(x,-.50+b*h); L=.35+.6*(1.-b);} else {float i=floor(a*16.); x=-.86+i*.115+hs(i)*.05; h=exp(-sq((x+.30)*2.1))*.82+.06; float g=b*6.283; u=vec2(x+cos(g)*.030,-.44+h+sin(g)*.040+.03*sin(T*1.6+i)); L=1.9;} }
    else if(k==1){ float f=fract(T*.13); if(d<.22){ u=vec2(-.82+a*.92,-.44+a*.50+sin(a*5.)*.06); L=step(a,f*3.)*1.5; } else { float g=a*6.283,R=pow(b,.6)*.46*smoothstep(.28,.75,f); u=vec2(.10+cos(g)*R,.06+sin(g)*R*.92); L=.9*smoothstep(.28,.4,f)*(1.-smoothstep(.88,1.,f)); } }
    else if(k==2){ vec2 g=vec2(floor(a*26.)/13.-1.,floor(b*13.)/13.*1.1-.52); u=g+vec2(d-.5)*.02; float an=atan(g.y+.62,g.x+1.05),w=.20+.42*(.5+.5*sin(T*.8)); L=.14+1.9*gs(an-w*1.6,.09); }
    else if(k==3){ float i=floor(a*5.),x=mod(i/5.+T*.055,1.)*2.2-1.1; vec2 o=(vec2(b,d)-.5)*.27; if(hs(b*91.)<.5)o=vec2(sign(o.x)*.135,o.y); else o=vec2(o.x,sign(o.y)*.135); u=vec2(x,-.06)+o; L=mix(1.4,.5,step(0.,x)); if(d>.93){u=vec2(a*2.-1.,-.24);L=.5;} }
    else if(k==4){ float s=a<.5?-1.:1.,g=b*6.283,m=.5+.5*cos(T*.7); u=vec2(s*.44*m,0.)+vec2(cos(g),sin(g))*(.21+.02*d); L=1.1+.9*(1.-m); }
    else if(k==5){ float h=a*1.4; vec2 C=vec2(.50*sin(T*.45+h),.24*sin(T*.72+h*1.6)); u=C+vec2((b-.5)*.80*(.55+.45*sin(T*.6+h*2.)),(d-.5)*.55*(.6+.4*cos(T*.8+h))); L=.9; }
    else if(k==6){ float x=-.92+a*1.84,y=sin(a*7.)*.26; float e=smoothstep(.45,.62,a); u=vec2(x+(b-.5)*.5*e,y+(d-.5)*(.03+1.0*e)); L=mix(1.4,.28,e); }
    else if(k==7){ float t2=sin(T*.9)*.16; if(d<.30){u=vec2(a*1.3-.65,.20); u=vec2(u.x*cos(t2)-0.*u.y,.20+u.x*sin(t2)); L=1.2;} else if(d<.42){u=vec2(0.,-.48+a*.68);L=.8;} else {float s=a<.5?-1.:1.,g=b*6.283,R=sqrt(d-.42)*.20; u=vec2(s*.62,.20+s*.62*sin(t2)-.26)+vec2(cos(g),sin(g))*R; L=1.;} }
    else if(k==8){ float g=a*6.283+T*.35,R=.36+.055*sign(sin((g-T*.35)*9.)); u=vec2(cos(g),sin(g))*mix(R,.13,step(.66,d))*(1.-.05*b); if(d>.88){u=vec2(cos(g),sin(g))*b*.36;L=.45;} }
    else if(k==9){ if(d<.55){u=vec2(floor(a*20.)/10.-.95,b*1.04-.52);L=.55;} else {float i=floor(b*9.),y=-.46+i*.105,f=fract(T*.16+i*.11); u=vec2(a*1.9-.95,y+sin(a*62.8)*.018); L=step(a,f)*1.3+gs(a-f,.02)*3.;} }
    else if(k==10){ if(d<.55){float g=a*6.283; if(b<.55)u=vec2(0.,.13)+vec2(cos(g),sin(g))*.17; else {float y=b*2.-1.35; u=vec2((a<.5?-1.:1.)*(.055+.07*(1.-(y+.5)/.6)),-.42+(b-.55)*1.0);} L=1.5;} else {float g=(a-.5)*1.1+sin(T*.4)*.25; u=vec2(sin(g)*b*1.2,.05-cos(g)*b*.55); L=.34*(1.-b);} }
    else if(k==11){ float s=a<.5?-1.:1.,g=b*6.283+s*T*.6,R=.24+.04*sign(sin((g-s*T*.6)*7.)); u=vec2(s*.285,0.)+vec2(cos(g),sin(g))*mix(R,.08,step(.7,d)); L=a<.5?1.2:.8; }
    else if(k==12){ float i=floor(a*15.),h=.14+.62*sq(sin(i*1.7+T*.55)); u=vec2(i/7.5-.94+fract(a*15.)*.09,-.50+b*h); L=h>.52?1.7:.75; }
    else if(k==13){ float t2=sin(T*1.57)*.62; if(d<.6){float s=a*.92; u=vec2(sin(t2)*s,-.46+cos(t2)*s); L=.9;} else {float g=b*6.283,R=sqrt(a)*.09; u=vec2(sin(t2)*.66,-.46+cos(t2)*.66)+vec2(cos(g),sin(g))*R; L=1.8;} }
    else if(k==14){ float t1=.9*sin(T*.5)*exp(-mod(T,9.)*.16)+1.57,t2=.6*sin(T*.63+1.)*exp(-mod(T,9.)*.2)+1.57; if(d<.4){float g=a*3.1416; u=vec2(cos(g)*.62,-.36+sin(g)*.72)*(1.-.03*b); L=.7;} else {float g=d<.7?t1:t2; u=vec2(cos(g)*.56*a,-.36+sin(g)*.64*a); L=d<.7?1.5:.9;} }
    else if(k==15){ float g=T*.9+(b-.5)*.36+(d<.5?0.:3.1416),R=sqrt(a); u=vec2(cos(g)*R*.92,sin(g)*R*.50); L=1.2*(1.-R*.7); }
    else if(k==16){ float i=floor(a*17.),h=.12+.86*pow(hs(i+3.),2.2); u=vec2(i/8.5-.95+floor(fract(a*17.)*5.)/5.*.085,-.50+floor(b*h*26.)/26.); L=.45+step(.55,hs(floor(b*h*26.)+i*7.))*.9; }
    else if(k==17){ float x=a*1.9-.95,m=.5+.5*sin(T*.45); float y1=exp(-sq((x+.38)*2.8))*.78,y2=exp(-sq((x-.10)*1.7))*.52; float y=d<.45?y1:d<.9?mix(y2,y1,m):b*min(y1,mix(y2,y1,m)); u=vec2(x,-.42+y+(d<.9?(b-.5)*.018:0.)); L=d<.45?1.5:d<.9?1.1:.35; }
    else if(k==18){ float f=fract(a+T*.42*(.6+b*.5)); u=vec2((d-.5)*.62*(1.-f)*(1.-f*.3)+sin(f*5.-T*3.6+d*3.)*.05*f*2.,-.50+f*.96*(1.-abs(d-.5)*.9)); L=1.7*(1.-f)+.15; }
    else if(k==19){ if(d<.30){float f=fract(a+T*.32); u=vec2((b-.5)*.05,.56-f*.78);L=1.3;} else {float x=(a*2.-1.),h=.42*(1.-abs(x)); u=vec2(x*.56,-.50+b*h); L=.45+.5*b;} }
    else { float i=floor(a*7.),y=-.18+.34*sq(.5+.5*sin(T*1.1+i*1.9)); if(d<.72){float g=b*6.283,R=sqrt(fract(a*7.))*.092; u=vec2(i/3.5-.86,y+.12)+vec2(cos(g),sin(g)*1.1)*R; L=y>.05?1.7:.8;} else {u=vec2(i/3.5-.86,-.52+b*(y+.55));L=.5;} }
    float A=p.x; vec3 rt=vec3(cos(A),0.,sin(A)); vec3 C=vec3(sin(A)*880.,p.y,-cos(A)*880.+560.); vec3 P=C+rt*u.x*92.+vec3(0.,u.y*92.,0.)+vec3(-sin(A),0.,cos(A))*(3.+on*26.); if(kind>.5){ P.y=-480.-P.y; c*=.15; } p=P; c*=L*tw*(.62+1.1*on); size*=1.+.25*on; }
  else if(kind<2.5){ c*=(.55+1.9*on)*(.8+.3*tw); p+=q*on*26.; }
  else { c*=.6+.5*tw; }
}`,
  *build(G) {
    const r = rng(21);
    for (let k = 0; k < SCREENS; k++) {
      const { a, at: [x, y, z] } = screen(k), c = hexl(HUES[SIMS[k].group][0], 1.4);
      // the machine, and its mirror picture in the floor
      for (let i = 0; i < 3000; i++) G.pt(a, y, 0, mul(c, 0.62 + 0.4 * r()), 1.75, 0, r(), k, r(), r(), r());
      for (let i = 0; i < 620; i++) G.pt(a, y, 0, mul(c, 0.7), 1.8, 1, r(), k, r(), r(), r());
      // the frame of the screen, and a glow on its glass
      const rt = [Math.cos(a), 0, Math.sin(a)], n: [number, number, number] = [-Math.sin(a), 0, Math.cos(a)], [W, H] = HALF;
      for (let i = 0; i < 900; i++) {
        const e = r() * 4, t = r() * 2 - 1;
        const [u, v] = e < 1.3 ? [t * W, H] : e < 2.6 ? [t * W, -H] : e < 3.3 ? [-W, t * H] : [W, t * H];
        G.pt(x + rt[0] * u, y + v, z + rt[2] * u, mul(mix3([0.62, 0.68, 0.82], c, 0.35), 0.62), 1.6, 2, r(), k, ...n);
      }
      for (let i = 0; i < 420; i++) {
        const u = (r() * 2 - 1) * W, v = (r() * 2 - 1) * H;
        G.pt(x + rt[0] * u, y + v, z + rt[2] * u, mul(c, 0.085), 5, 2, r(), k, ...n);
      }
      yield;
    }
    // a floor that mirrors them, and somebody who watches
    for (let i = 0; i < 22000; i++) {
      const x = (r() * 2 - 1) * 1300, z = 480 - r() * 1100;
      G.pt(x, -236, z, mul([0.42, 0.5, 0.66], 0.05 + 0.1 * r()), 1.4, 3, r());
      if (i % 4000 === 0) yield;
    }
    const half = (t: number) => t < 0.8
      ? (0.118 + 0.03 * Math.sin(t * 3.6) - (t < 0.05 ? 0.03 : 0)) * (t > 0.7 ? 1 - Math.pow((t - 0.7) / 0.1, 2) * 0.62 : 1)
      : t < 0.845 ? 0.046 : 0.07 * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.922) / 0.078, 2)));
    for (let i = 0; i < 3400; i++) {
      const t = r(), w = half(t) * 132, side = r() < 0.5 ? -1 : 1, e = 1 - Math.pow(r(), 3) * 0.55;
      G.pt(40 + side * w * e, -236 + t * 132, 322 + (r() - 0.5) * 12, mul(mix3([0.62, 0.74, 1.1], [0.95, 0.86, 0.74], side > 0 ? 0.6 : 0), (0.1 + 0.62 * Math.pow(e, 9)) * (0.5 + 0.6 * r())), 1.35, 3, r());
    }
    for (let i = 0; i < 2200; i++) G.pt((r() - 0.5) * 2000, (r() - 0.5) * 900, (r() - 0.7) * 900, mul([0.7, 0.8, 1.1], 0.03 + 0.06 * r()), 1.4 + r() * 3, 3, r());
  },
  state(v, a, set) {
    a[0] = set.sel ?? FIRST;
    return {
      cam: { ...cam, yaw: Math.sin(v.t * 0.07) * 0.1 },
      exp: 1.12, ap: 2, focus: 1290, fog: [2600, 4600], bloom: 1.06,
      glow: [[0.5, 0.42, 1.5, 2.4, [0.022, 0.026, 0.044]], [0.5, 1, 1.2, 3, [0.02, 0.024, 0.04]]],
      bg: [0.0085, 0.0095, 0.015],
    };
  },
});
