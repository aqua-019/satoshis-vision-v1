/* Mission : an open field at night. No gate, no ticket. The wind goes through some thousands of clovers, and one of them has four leaves. */
const MN=noise3(31), MY=(x,z)=>MN(x*.0021+4,z*.0021,1)*96*sm(520,-900,z)-54+MN(x*.012,z*.012,3)*10;
App.pages.mission={hue:'#7CF2A6',hue2:'#D9FFE6',cap:440000,still:8,found:0,L:[296,0,60],
 cam:Camera({yaw:.04,pitch:.235,d:640,tx:80,ty:26,tz:-96,fov:43}),
 glsl:`
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.80+.30*sin(u_t*(.6+1.5*fract(seed*7.3))+seed*60.)*u_mo; float far=1.-smoothstep(1500.,3300.,length(p-u_eye));
  float g=.5+.5*sin(p.x*.0052+p.z*.0034-u_t*.95+sin(p.z*.004+u_t*.23)*1.2); g=g*g*g; float w=(g*1.05+.13*sin(u_t*2.1+p.x*.045+p.z*.03)+.12)*u_mo;
  if(kind<1.5){ vec3 v=q; float h=max(q.y,0.); v.x+=w*h*.62; v.y-=w*w*h*.16; v.z+=w*h*.14; p+=v; float moon=.70+.55*smoothstep(-.4,1.,sin(p.x*.004+.6)); c*=(.62+.22*tw)*(1.+1.5*g*(kind>.5?.25:1.))*moon*far; if(aux>.5){ float f=u_a[0]; float wh=u_a[1]; c=mix(c,vec3(1.9,1.35,.42)*(.55+.5*tw)*dot(c,vec3(1.1)),f); c*=1.+.35*wh; size*=1.+.35*f; } }                       // clovers
  else if(kind<2.5){ c*=(.55+.35*tw)*(1.+1.3*g)*far; }                                                                                        // the far field
  else if(kind<3.5){ float f=fract(u_t*(.012+.02*fract(seed*3.))+seed*9.); p+=vec3(sin(u_t*.5+seed*50.)*40.+f*260.*u_mo,f*90.+sin(u_t*.9+seed*20.)*9.,cos(u_t*.4+seed*31.)*30.); c*=(.4+.8*tw)*sin(f*3.14159)*far; }     // seeds in the wind
  else if(kind<4.5){ c*=.92+.10*sin(u_t*.7+seed*20.); }                                                                                        // the moon
  else if(kind<5.5){ float f=u_a[0]; p.y+=fract(u_t*.22+seed)*q.y; c*=f*(1.-fract(u_t*.22+seed))*tw*1.4; }                                       // light over the lucky one
  else { c*=.5+.7*tw; }
}`,
 leaf(G,r,bx,by,bz,H,S,n,luck,near){const rot=r()*6.283,tl=.30+r()*.26,lean=(r()-.5)*H*.34,ln2=(r()-.5)*H*.34,N=near===1?210:24,g0=(near===1?.13+.23*sm(-90,330,bz):.095+.06*sm(-900,-60,bz))*(.62+.75*r()),gr=mix3([.16,.60,.30],[.40,.78,.30],r());
  const inn=(u,v)=>{v=Math.abs(v);return u>0&&((u<.66&&v<.585*Math.pow(u/.66,.80))||((u-.66)**2+(v-.275)**2<.107))},ph=.62+r()*.42,cp=Math.cos(ph),sp=Math.sin(ph),rl=(r()-.5)*.5,cr=Math.cos(rl),sr=Math.sin(rl);
  for(let l=0;l<n;l++){const a=rot+l/n*6.283,ca=Math.cos(a),sa=Math.sin(a);for(let i=0;i<N;i++){/* a heart with its point at the stem, a crease down the middle and the pale mark across it */let u,v,k=0;do{u=r();v=(r()*2-1)*.62}while(k++<14&&!inn(u,v));const edge=!inn(u*1.05+.012,v*1.13)||!inn(u,v*1.13+Math.sign(v)*.02),av=Math.abs(v),mk=Math.abs(u-(.40+.42*av))<.050&&av<.44,cre=av<.030;const b=g0*(edge?1.55:cre?.10:.36+.24*u),wq=mk?g0*.60:0;let x=(u*.97+.07)*S,z=v*S*1.02,y=x*tl-u*u*S*.18-(av<.3?(.3-av)*S*.22:0);const X=ca*x-sa*z,Z=sa*x+ca*z;/* turned to the light, so that you see its face */const Y1=y*cp-Z*sp,Z1=y*sp+Z*cp,X2=X*cr-Y1*sr,Y2=X*sr+Y1*cr;G.pt(bx,by,bz,[gr[0]*b+wq*.85,gr[1]*b+wq,gr[2]*b+wq*.85],near===1?1.5:1.4,0,r(),luck,lean+X2,H+Y2,ln2+Z1)}}
  const m=near===1?20:4;for(let i=0;i<m;i++){const f=r();G.pt(bx,by,bz,mul([.12,.40,.18],near===1?.24+.2*r():.14),1.2,1,r(),luck,lean*f*f,H*f,ln2*f*f)}},
 build(G){const r=rng(3),A=this;this.an=new Float32Array(64);let n=0;
  /* near ones keep their distance from each other, so that each can be seen */
  const cell={},ok=(x,z,d)=>{const i=Math.floor(x/60),j=Math.floor(z/60);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const p of cell[(i+a)+','+(j+b)]||[])if(Math.hypot(p[0]-x,p[1]-z)<d)return false;(cell[i+','+j]=cell[i+','+j]||[]).push([x,z]);return true};ok(this.L[0],this.L[2],1);
  for(let i=0;i<5200&&n<330;i++){const z=360-r()*430,x=80+(r()*2-1)*(250+(350-z)*.92);if(!ok(x,z,47+r()*15))continue;this.leaf(G,r,x,MY(x,z),z,22+r()*28,19.5+r()*7,3,0,1);n++}
  for(let i=0,m=0;i<9000&&m<1750;i++){const z=-70-Math.pow(r(),1.05)*760,x=80+(r()*2-1)*(560+(150-z)*.80);if(!ok(x,z,20+r()*8))continue;this.leaf(G,r,x,MY(x,z),z,15+r()*17,14+r()*6,3,0,2);n++;m++}
  this.L[1]=MY(this.L[0],this.L[2]);const lr=rng(9);this.leaf(G,lr,this.L[0],this.L[1],this.L[2],36,19,4,1,1);this.LT=[this.L[0],this.L[1]+36,this.L[2]];
  for(let i=0;i<420;i++){const h=Math.pow(r(),.8);G.pt(this.L[0]+(r()+r()-1)*(5+h*22),this.L[1]+34,this.L[2]+(r()-.5)*12,mul([1.8,1.3,.45],.42*(1-h)),1.9+h*2,5,r(),1,0,330*h+20,0)}
  for(let i=0;i<60000;i++){const z=-420-Math.pow(r(),1.35)*2500,x=70+(r()*2-1)*(760+(-z)*.78);G.pt(x,MY(x,z)+8+r()*18,z,mul(mix3([.09,.42,.20],[.24,.62,.26],MN(x*.006,z*.006,6)),.085+.15*r()),1.45,2,r(),0)}
  for(let i=0;i<520;i++){const z=320-r()*1300,x=70+(r()*2-1)*900;G.pt(x,MY(x,z)+34,z,mul([1.05,1.2,.92],.5),1.9,3,r(),0)}
  {const M=[640,352,-2500],R=92;for(let i=0;i<6800;i++){const a=r()*6.283,q=Math.sqrt(r())*R,x=Math.cos(a)*q,y=Math.sin(a)*q,cr=MN(x*.03+7,y*.03,2);G.pt(M[0]+x,M[1]+y,M[2],mul([1.0,.96,.86],.10+.42*Math.pow(cr,1.8)),3.1,4,r(),0)}G.pt(M[0],M[1],M[2],[.050,.054,.052],560,4,.5,0);G.pt(M[0],M[1],M[2],[.012,.016,.016],1700,4,.5,0)}
  for(let i=0;i<8200;i++)G.pt((r()-.5)*8200,60+Math.pow(r(),.85)*2700,-3900+r()*300,mul(mix3([1,.94,.86],[.78,.88,1.2],r()),.14+1.4*Math.pow(r(),9)),2.4+r()*3,6,r(),0);
  this.n=n+1},
 state(t){const A=this.an,k=window.__film?.07:MANUAL?1:.05;this.fg=(this.fg||0)+((this.found?1:0)-(this.fg||0))*k;A[0]=this.fg;A[1]=this.hv?1:0;const n=this.fg*.55;return{a:A,exp:1.14,ap:1.7,focus:430-n*60,fog:[2300,4300],bloom:.92,cam:Object.assign({},this.cam,{tx:80+(this.L[0]-90-80)*n,ty:26-20*n,tz:-96+90*n,d:640-260*n,yaw:.04+Math.sin(t*.06)*.07,pitch:.235+Math.sin(t*.05)*.016}),glow:[[.77,.16,1.6,2.2,[.034,.044,.044]],[.5,.44,2.6,5,[.014,.040,.034]],[.5,1.0,1.4,2.6,[.006,.026,.014]]],bg:[.0066,.0118,.0160]}},
 pins:[]
};
