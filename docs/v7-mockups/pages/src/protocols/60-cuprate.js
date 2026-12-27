/* Cuprate : the same blocks go through two engines built apart from each other, and one verdict comes out. */
const EA=[6,176,0], EB=[-190,-186,60], VR0=[452,-14,-40], EX=(()=>{const l=Math.hypot(.80,.02,.60);return[-.80/l,.02/l,.60/l]})();
App.pages.cuprate={hue:'#F0B27A',hue2:'#FFE0C2',cap:330000,still:7.05,
 cam:Camera({yaw:.05,pitch:.075,d:1500,tx:0,ty:0,tz:0,fov:34}),
 glsl:`
const vec3 EA=vec3(${EA}.0),EB=vec3(${EB}.0),VR=vec3(${VR0}.0),AX=vec3(${EX.map(v=>v.toFixed(5))});
vec3 C(float i){return i<.5?EA:EB;}
mat3 B(){vec3 z=AX,x=normalize(cross(vec3(0.,1.,0.),z)),y=cross(z,x);return mat3(x,y,z);}
vec3 lane(float i,float f){ vec3 s=vec3(-1000.,-196.,330.),m=vec3(-560.,-104.,250.),e=C(i)+AX*96.,c1=m+vec3(150.,i<.5?46.:-6.,20.),c2=e+AX*170.; if(f<.42)return mix(s,m,f/.42); float u=(f-.42)/.58,v=1.-u; return m*v*v*v+c1*3.*v*v*u+c2*3.*v*u*u+e*u*u*u; }
vec3 outp(float i,float f){ vec3 a=C(i)-AX*250.,b=VR+vec3(-14.,i<.5?30.:-30.,0.); return bez(a,C(i)-AX*470.+vec3(0.,i<.5?-10.:20.,0.),b,f); }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.78+.4*sin(u_t*(.6+1.5*fract(seed*7.3))+seed*60.)*u_mo, beat=fract(u_t/${(2.4).toFixed(1)}), i=step(.5,aux);
  if(kind<1.5){ vec3 n=q; if(kind>.5){ float w=u_t*(i>.5?1.55:1.15); p.xy=rot(w)*p.xy; n.xy=rot(w)*n.xy; } mat3 b=B(); float dep=p.z, rr=length(p.xy); p=C(i)+b*p; n=b*n; vec3 E=normalize(u_eye-p); if(dot(n,E)<0.&&kind>.5)n=-n;
    vec3 K=normalize(vec3(-.62,.62,.52)),R=normalize(vec3(.75,.15,.25)),Hf=normalize(K+E); float f=max(0.,dot(n,E)),d=max(0.,dot(n,K)),sp=pow(max(0.,dot(n,Hf)),18.),rim=pow(1.-f,3.)*max(0.,.35+dot(n,R));
    float heat=smoothstep(40.,-200.,dep)*(.6+.4*gs(beat-.62,.22)); c*=(.05+.62*d+2.4*sp+.85*rim)*(kind>.5?1.05:.9); c+=(i>.5?vec3(1.5,.52,.16):vec3(1.35,1.05,.72))*heat*(kind>.5?.10:.045); }
  else if(kind<2.5){ float L=aux,f=fract(seed+u_t/${(2.4*6).toFixed(1)}), k=smoothstep(0.,.05,f)*(1.-smoothstep(.955,1.,f)); vec3 d=p; d.xz=rot(u_t*.5+seed*6.)*d.xz; d.xy=rot(.35)*d.xy; p=lane(L,f)+d*(1.-.35*smoothstep(.5,1.,f))*k; c*=k*(f<.44?.5:1.)*1.25; c=mix(c,c*(L>.5?vec3(1.35,.78,.5):vec3(1.05,1.,.9)),smoothstep(.42,.8,f)); }     // the blocks
  else if(kind<3.5){ float f=fract(seed*7.+u_t*(.12+.12*fract(seed*13.1))); vec3 o=vec3(fract(seed*17.3)-.5,fract(seed*37.7)-.5,fract(seed*71.1)-.5); p=outp(i,f)+o*mix(118.,14.,smoothstep(0.,.75,f))*(.35+.65*fract(seed*5.7)); c*=tw*smoothstep(0.,.08,f)*(1.-smoothstep(.95,1.,f))*(.55+1.9*gs(f-(beat-.05)*1.2,.12)); }          // what comes out
  else if(kind<4.5){ float a=aux,g=gs(beat-.86,.10)+gs(beat+.14,.10); vec3 d=p-VR; d.xz=rot(.42)*d.xz; p=VR+d; c=c*(.75+.35*tw)+vec3(.25,1.6,.75)*g*a; }                        // the ring
  else if(kind<5.5){ float k=p.z; vec3 d=q; float s=aux+smoothstep(.80,1.,beat); vec3 dir=vec3(66.,7.,-44.); d.xz=rot(.42)*d.xz; float g=gs(s-1.,.35)*0.+smoothstep(1.35,1.,s); p=VR+dir*(s-.0)+vec3(30.,0.,-20.)+d; c*=exp(-s*.16)*(.7+.35*tw)*smoothstep(0.,.9,s); }   // the chain that grows
  else if(kind<6.5){ float g=gs(beat-.90,.13)+gs(beat+.10,.13); vec3 d=p-VR; d.xz=rot(.42)*d.xz; p=VR+d; c*=.14+1.8*g; }                                                     // the tick
  else if(kind<7.5){ p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*22.; c*=tw; }
  else { float a=gs(length(p.xz-EA.xz)-0.,340.),b2=gs(length(p.xz-EB.xz),300.),g=gs(length(p.xz-VR.xz),190.); c*=.30+1.0*a+1.1*b2; c+=vec3(.10,.55,.28)*g*(gs(beat-.88,.14)+gs(beat+.12,.14))*.25; }
}`,
 build(G){const r=rng(41),nz=noise3(6),STEEL=[1.10,1.03,.92],COP=[1.50,.74,.36],VER=[.30,1.05,.84],nm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
  for(const e of [0,1]){const M=e?COP:STEEL,aux=e?1:.1,put=(x,y,z,n,c,s,k)=>G.pt(x,y,z,c,s,k,r(),aux,...n);
   /* the lip and the cowling */
   for(let i=0;i<17000;i++){const a=r()*6.283,b=r()*6.283,R=138+11*Math.cos(b)*(1+.2*Math.sin(b));put(Math.cos(a)*R,Math.sin(a)*R,46+15*Math.sin(b),[Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b)],mul(M,.50),1.2,0)}
   for(let i=0;i<20000;i++){const z=44-r()*290,t=(44-z)/290,R=149+10*Math.sin(t*3.1)-46*t*t,a=r()*6.283,seam=Math.abs(((t*7)%1)-.5)>.475||Math.abs(((a/6.283*18)%1)-.5)>.488;put(Math.cos(a)*R,Math.sin(a)*R,z,[Math.cos(a),Math.sin(a),.12-.4*t],mul(e&&nz(a*3,z*.02,1)>.62?mix3(COP,VER,.75):M,seam?.75:.27+.2*nz(a*6,z*.03,4)),1.2,0)}
   for(let k=0;k<7;k++)for(let i=0;i<620;i++){const t=(k+.5)/7,z=44-t*290,R=151+10*Math.sin(t*3.1)-46*t*t,a=i/620*6.283;put(Math.cos(a)*R,Math.sin(a)*R,z,[Math.cos(a),Math.sin(a),.2],mul(M,.55),1.25,0)}
   /* the big fan */
   const NB=e?22:26;for(let k=0;k<NB;k++){const th=k/NB*6.283;for(let i=0;i<1250;i++){const s=Math.pow(r(),.75),u=(r()-.5),w=16+24*s,tau=.42+.72*s,R=32+s*99,sw=.16*s*s,a=th+sw,T=[-Math.sin(a),Math.cos(a)],eg=Math.abs(u)>.47||s>.985;const tg=u*w*Math.cos(tau),ax=u*w*Math.sin(tau)+5*(1-4*u*u);put(Math.cos(a)*R+T[0]*tg,Math.sin(a)*R+T[1]*tg,18+ax,nm([-T[0]*Math.sin(tau)+Math.cos(a)*.15,-T[1]*Math.sin(tau)+Math.sin(a)*.15,Math.cos(tau)]),mul(M,eg?1.0:.40),1.2,1)}}
   /* the nose with its spiral */
   for(let i=0;i<4600;i++){const t=Math.sqrt(r()),a=r()*6.283,R=31*t,z=62-34*t*t,sp=Math.abs(((a/6.283+t*1.35)%1+1)%1-.5)<.10;put(Math.cos(a)*R,Math.sin(a)*R,z,nm([Math.cos(a)*t,Math.sin(a)*t,.75]),mul(sp?(e?VER:[1.6,.72,.26]):M,sp?1.0:.42),1.2,1)}
   /* the stages behind it */
   for(let g=0;g<5;g++){const R0=26,R1=116-g*13,z=-34-g*38,n=34+g*4;for(let k=0;k<n;k++){const th=k/n*6.283;for(let i=0;i<46;i++){const s=r(),R=R0+(R1-R0)*s,u=(r()-.5)*8,a=th;put(Math.cos(a)*R-Math.sin(a)*u*.7,Math.sin(a)*R+Math.cos(a)*u*.7,z+u*.7,nm([Math.sin(a)*.7,-Math.cos(a)*.7,.7]),mul(M,.40),1.15,1)}}}
   for(let i=0;i<9000;i++)G.pt(0,0,0,mul(e?[1.5,.62,.22]:[1.35,1.12,.80],.30),1.2+r()*1.3,3,r(),aux)}
  /* blocks: six on the way, each twice */
  const cube=(S,n,f)=>{for(let i=0;i<n;i++){const ax=r()*3|0,p=[0,0,0];for(let j=0;j<3;j++)p[j]=j===ax?(r()*2-1)*S:(r()<.5?-S:S);f(p,1)}for(let i=0;i<n*.8;i++){const ax=r()*3|0,p=[(r()*2-1)*S,(r()*2-1)*S,(r()*2-1)*S];p[ax]=r()<.5?-S:S;f(p,0)}};
  for(let b=0;b<6;b++)for(const l of [0,1])cube(15,520,(p,ed)=>G.pt(...p,mul([1.6,.88,.42],ed?.95:.22),ed?1.35:1.2,2,b/6,l));
  /* the ring of the verdict */
  for(let i=0;i<9000;i++){const a=r()*6.283,b=r()*6.283,R=84+5*Math.cos(b),up=Math.sin(a)>0;G.pt(VR0[0]+Math.cos(a)*R,VR0[1]+Math.sin(a)*R,VR0[2]+5*Math.sin(b),mul(up?STEEL:COP,.52+.3*Math.cos(b-1)),1.25,4,r(),1)}
  for(const [R,k] of [[70,.35],[98,.42],[106,.25]])for(let i=0;i<900;i++){const a=i/900*6.283;if(Math.floor(i/15)%4===3)continue;G.pt(VR0[0]+Math.cos(a)*R,VR0[1]+Math.sin(a)*R,VR0[2],mul(mix3(COP,STEEL,.5+.5*Math.sin(a)),k),1.2,4,r(),.6)}
  for(let i=0;i<3400;i++){const s=r(),w=(r()-.5)*11,A=[-34,2],BB=[-9,-25],CC=[38,30],k=s<.32,t=k?s/.32:(s-.32)/.68,P=k?[A[0]+(BB[0]-A[0])*t,A[1]+(BB[1]-A[1])*t]:[BB[0]+(CC[0]-BB[0])*t,BB[1]+(CC[1]-BB[1])*t],d=k?[.73,.68]:[-.76,.65];G.pt(VR0[0]+P[0]+d[0]*w,VR0[1]+P[1]+d[1]*w,VR0[2]+(r()-.5)*8,mul([.42,1.6,.85],.8),1.4,6,r())}
  for(let k=0;k<11;k++)cube(15,300,(p,ed)=>G.pt(0,0,0,mul([.42,1.45,.80],ed?.72:.15),ed?1.3:1.1,5,r(),k,...p));
  /* the floor, and dust */
  for(let i=0;i<30000;i++){const x=(r()*2-1)*1300,z=700-Math.pow(r(),1.3)*2100;G.pt(x,-372+(nz(x*.01,z*.01,2)-.5)*6,z,mul(mix3([.85,.55,.36],[.8,.76,.7],nz(x*.004,z*.004,7)),.05+.13*r()),1.15,8,r())}
  for(let i=0;i<2600;i++)G.pt((r()*2-1)*1400,(r()*2-1)*620,r()*1700-1100,mul([1,.82,.66],.07+.36*Math.pow(r(),7)),1.1+r()*1.8,7,r());
 },
 state(t){return{exp:1.08,ap:9,focus:1470,fog:[2300,4400],bloom:.95,cam:Object.assign({},this.cam,{yaw:.05+Math.sin(t*.08)*.05,pitch:.075+Math.sin(t*.06)*.015}),
  glow:[[.49,.31,5,1.2,[.032,.024,.015]],[.37,.71,5,1.2,[.044,.018,.006]],[.79,.52,16,1,[.004,.030,.016]],[.5,.6,1.2,1,[.010,.007,.005]]],bg:[.0150,.0135,.0130]}},
 pins:[{el:'#u-a',at:()=>[EA[0]+118,EA[1]+92,-70]},{el:'#u-b',at:()=>[EB[0]-84,EB[1]-96,110]},{el:'#u-v',at:()=>[VR0[0]+40,VR0[1]-92,VR0[2]]}]
};
