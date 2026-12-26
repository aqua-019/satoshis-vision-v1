/* Simulator page, shown with "Time tide": a night sea, the age of an output is its distance, and one of 16 buoys is yours.
   The ages come from the curve in Monero's own wallet: a gamma curve over the logarithm of the age in seconds, shape 19.28, rate 1.61. */
const TD={k:19.28,r:1.61,L0:Math.log(1200),L1:Math.log(12.69*365.25*86400)};
const gamma=R=>{const d=TD.k-1/3,c=1/Math.sqrt(9*d);for(;;){let x,v;do{const u=Math.max(1e-9,R());x=Math.sqrt(-2*Math.log(u))*Math.cos(6.28318*R());v=1+c*x}while(v<=0);v=v*v*v;const u=R();if(u<1-.0331*x*x*x*x||Math.log(u)<.5*x*x+d*(1-v+Math.log(v)))return d*v/TD.r}};
const pickL=(R,even)=>{for(;;){const L=even?Math.log(Math.max(1200,R()*Math.exp(TD.L1))):gamma(R);if(L>TD.L0&&L<TD.L1)return L}};
const LZ=L=>-30-(L-TD.L0)/(TD.L1-TD.L0)*1980;
const swell=(()=>{const lg=L=>(TD.k-1)*Math.log(L)-TD.r*L,m=lg((TD.k-1)/TD.r);return L=>Math.exp(lg(Math.max(.1,L))-m)})();
const agew=L=>{const s=Math.exp(L);return s<5400?Math.round(s/60)+' minutes':s<129600?Math.round(s/3600)+' hours':s<5184000?Math.round(s/86400)+' days':s<63072000?Math.round(s/2629800)+' months':(s/31557600).toFixed(1)+' years'};
App.pages.sim={hue:'#B99BFF',hue2:'#EDE4FF',cap:320000,still:8,even:0,mx:0,seed:47,n:0,hit:0,
 cam:Camera({yaw:.05,pitch:.315,d:960,tx:70,ty:10,tz:-420,fov:41}),
 glsl:`
float sw(float z){ float L=7.09+(-30.-z)/1980.*12.71; if(L<7.09) return .02; float a=exp(18.28*log(L)-1.61*L-26.133); float b=exp(L-19.80)*1.0; return mix(a,min(1.,b*1.0),u_a[3]); }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.76+.44*sin(u_t*(.6+1.7*fract(seed*7.3))+seed*60.)*u_mo; float far=1.-smoothstep(1700.,3300.,length(p-u_eye));
  if(kind<.5){ float s=sw(p.z); float w=sin(p.x*.012+p.z*.021-u_t*1.05)*4.+sin(p.x*.03-p.z*.013+u_t*1.4+seed*2.)*2.4+sin(p.z*.055+u_t*1.9)*1.6; p.y+=w+s*78.; float cr=pow(max(0.,sin(p.x*.012+p.z*.021-u_t*1.05+seed*.8)),7.); c=c*(.42+.45*tw)*(1.+s*2.4+cr*1.2); c+=vec3(.16,.10,.42)*s*s*(.4+.8*tw)*q.x; c+=vec3(1.5,.86,.40)*.30*exp(-length(p.xz-vec2(22.,96.))/86.)*q.x; c*=far; }      // the sea, high where wallets pick most
  else if(kind<1.5){ p.y+=sw(p.z)*78.+3.+sin(p.x*.012+p.z*.021-u_t*1.05)*4.; c*=(.5+.4*tw)*far; }                                                                                            // marks of time across the water
  else if(kind<4.5){ int k=int(aux+.5); vec2 B=vec2(u_a[16+2*k],u_a[17+2*k]); float real=gs(aux-u_a[1],.3), g=gs(aux-u_a[4],.3), hv=gs(aux-u_a[2],.3), rv=u_a[0]; float s=1.05+(-B.y)*.00072; float y=sw(B.y)*78.+sin(B.x*.012+B.y*.021-u_t*1.05)*4.+sin(u_t*1.3+aux*2.)*1.6; float up=u_a[5];
     vec3 col=mix(vec3(.78,.60,1.35),vec3(1.7,.86,.30),real*rv); float dim=mix(1.,mix(.34,1.6,real),rv)*(1.+1.1*hv)*(1.-.0*g);
     if(kind<2.5){ float ro=sin(u_t*1.1+aux)*.10; p=vec3(p.x*cos(ro)-p.y*sin(ro),p.x*sin(ro)+p.y*cos(ro),p.z)*s+vec3(B.x,y+(1.-up)*-60.,B.y); c*=col*dim*(.8+.3*tw); size*=1.+.25*hv; }              // the buoys
     else if(kind<3.5){ float f=q.x; vec3 A=vec3(34.,96.,78.),E=vec3(B.x,y+30.*s,B.y); vec3 P=mix(A,E,f); P.y+=sin(f*3.14159)*(46.+.055*length(E-A)); p=P; float run=gs(fract(f-u_t*.22-aux*.13),.03); c*=col*dim*(.30+.35*tw+1.5*run)*step(f,up)*far; }                                                                                                     // the lines from your boat
     else { p=vec3(p.x*s+B.x,y+p.y*mix(.02,1.,rv*real),B.y+p.z*s); c*=vec3(1.7,.90,.34)*rv*real*tw; } }                                                                                                 // a light over the real one, once you ask
  else if(kind<5.5){ float ro=sin(u_t*.9)*.05; p=vec3(p.x*cos(ro)-p.y*sin(ro),p.x*sin(ro)+p.y*cos(ro),p.z); p+=vec3(22.,8.+sin(u_t*1.05)*3.,96.); c*=.85+.2*tw; }                                          // your boat
  else { c*=.5+.7*tw; }
}`,
 cast(){let s=this.seed*7919+13;const R=()=>{s=(s*1664525+1013904223)%4294967296;return s/4294967296};for(let i=0;i<9;i++)R();const L=[];for(let i=0;i<16;i++)L.push(i?pickL(R,this.even):pickL(R,0));const slot=[...Array(16).keys()];for(let i=15;i>0;i--){const j=Math.floor(R()*(i+1));[slot[i],slot[j]]=[slot[j],slot[i]]}
  this.L=[];this.X=[];L.forEach((v,i)=>{const k=slot[i],z=LZ(v),w=(k+.5)/16;this.L[k]=v;const d=470-z;this.X[k]=[(w-.44)*d*.86+(R()-.5)*14,z]});this.real=slot[0];this.rev=0;this.guess=-9;this.up=window.__film||MANUAL?1:0},
 build(G){const r=rng(16);this.an=new Float32Array(64);this.cast();
  for(let i=0;i<150000;i++){const u=Math.pow(r(),1.25),z=300-u*2500,x=(r()*2-1)*(420+(300-z)*.86)+60;G.pt(x,0,z,mul(mix3([.14,.24,.44],[.24,.42,.60],r()),.20+.34*r()),1.45+.9*u,0,r(),0,.5+r()*.5,0,0)}
  [3600,86400,604800,2629800,31557600].forEach(t=>{const z=LZ(Math.log(t));for(let i=0;i<900;i++)G.pt((r()*2-1)*(420+(300-z)*.80)+60,0,z,mul([.80,.88,1.1],.30+.3*r()),1.7,1,r(),0)});
  for(let k=0;k<16;k++){for(let i=0;i<560;i++){const f=r(),a=r()*6.283;let x,y,z,b=.5+.5*r();if(f<.46){const h=r()*2-1,q=Math.sqrt(1-h*h);x=Math.cos(a)*q*11;y=h*8;z=Math.sin(a)*q*11}else if(f<.74){const h=r();const w=6.5*(1-h)+1.6;x=Math.cos(a)*w;y=6+h*19;z=Math.sin(a)*w;b*=.8}else{const h=r()*2-1,q=Math.sqrt(1-h*h),R=4.2*Math.cbrt(r());x=Math.cos(a)*q*R;y=29+h*R;z=Math.sin(a)*q*R;b*=2.1}G.pt(x,y,z,[b*.62,b*.62,b*.62],1.55,2,r(),k)}G.pt(0,29,0,[1.0,1.0,1.0],11,2,.5,k);G.pt(0,29,1,[.085,.085,.085],86,2,.5,k);
   for(let i=0;i<240;i++)G.pt(0,0,0,[.62,.62,.62],1.3,3,r(),k,i/240,0,0);for(let i=0;i<260;i++){const h=Math.pow(r(),.8);G.pt((r()+r()-1)*(3+h*17),30+h*330,(r()-.5)*8,mul([1,1,1],.46*(1-h)),1.9+h*2,4,r(),k)}}
  /* a small boat, you in it, a lantern on a pole */
  for(let i=0;i<5200;i++){const u=r()*2-1,w=15*Math.pow(1-Math.pow(Math.abs(u),2.3),.62),v=r(),y=-4+v*15+Math.pow(Math.abs(u),2.4)*13,e=v>.86;const side=r()<.5?-1:1;G.pt(u*52,y,side*w*(.35+.65*Math.sqrt(v)),mul([.95,.66,.44],(e?.62:.20)+.22*r()),1.45,5,r(),0)}
  for(let i=0;i<1500;i++){const t=r(),w=(t<.55?7.2-1.4*t:t<.80?7.6-4*(t-.55):t<.85?2.4:4.3*Math.sqrt(Math.max(.05,1-Math.pow((t-.925)/.075,2))))*Math.sqrt(r()),a=r()*6.283;G.pt(-16+Math.cos(a)*w,6+t*42,Math.sin(a)*w*.75,mul([.86,.72,.62],.22+.26*r()),1.4,5,r(),0)}
  for(let i=0;i<220;i++){const f=r();G.pt(10+f*2,10+f*78,-18*f,mul([.8,.6,.45],.35),1.3,5,r(),0)}for(let i=0;i<160;i++){const h=r()*2-1,a=r()*6.283,q=Math.sqrt(1-h*h);G.pt(12+Math.cos(a)*q*4,88+h*5,-18+Math.sin(a)*q*4,[2.0,1.25,.55],1.8,5,r(),0)}G.pt(12,88,-18,[2.2,1.3,.55],15,5,.5,0);G.pt(12,88,-18,[.24,.13,.05],150,5,.5,0);
  for(let i=0;i<7500;i++)G.pt((r()-.5)*7600,150+Math.pow(r(),.85)*2700,-4300+r()*300,mul(mix3([1,.93,.86],[.76,.87,1.2],r()),.16+1.5*Math.pow(r(),9)),2.4+r()*3,6,r(),0)
 },
 state(t){const A=this.an,k=window.__film?.10:MANUAL?1:.075;A[1]=this.real;this.rv=(this.rv||0)+((this.rev?1:0)-(this.rv||0))*k;A[0]=this.rv;A[2]=this.hv===undefined?-9:this.hv;this.mx+=(this.even-this.mx)*k;A[3]=this.mx;A[4]=this.guess;this.up=Math.min(1,this.up+(window.__film?.05:.022));A[5]=this.up;if(!this.cx)this.cx=this.X.map(x=>[...x]);this.X.forEach((x,i)=>{const c=this.cx[i];c[0]+=(x[0]-c[0])*k*1.4;c[1]+=(x[1]-c[1])*k*1.4;A[16+2*i]=c[0];A[17+2*i]=c[1]});return{a:A,exp:1.13,ap:3,focus:880,fog:[2400,4200],bloom:1.08,cam:Object.assign({},this.cam,{yaw:.05+Math.sin(t*.06)*.045,pitch:.315+Math.sin(t*.05)*.012}),glow:[[.55,.40,2.6,3.4,[.030,.026,.070]],[.32,.80,1.4,2.4,[.034,.020,.012]]],bg:[.0072,.0098,.0200]}},
 by(k){const L=TD.L0+(-30-this.cx[k][1])/1980*(TD.L1-TD.L0),s=swell(L)*(1-this.mx)+Math.min(1,Math.exp(L-19.80))*this.mx;return s*78+34*(1.05-this.cx[k][1]*.00072)},
 tick(){if(!App.V||!this.cx)return;let ly=-99;[3600,86400,604800,2629800,31557600].forEach((t,i)=>{const e=$('#d-m'+i),L=Math.log(t),s=swell(L)*(1-this.mx)+Math.min(1,Math.exp(L-19.80))*this.mx,z=LZ(L),p=App.V.proj(330+(-z)*.40,s*78+10,z);if(!p||Math.abs(p[1]-ly)<16){e.style.opacity=0;return}ly=p[1];e.style.opacity=1;e.style.transform='translate('+p[0].toFixed(1)+'px,'+p[1].toFixed(1)+'px)'})},
 near(x,y){let d=46,m=-9;this.X.forEach((_,k)=>{const c=this.cx[k],s=App.V.proj(c[0],this.by(k)-12,c[1]);if(!s)return;const q=Math.hypot(s[0]-x,s[1]-y);if(q<d){d=q;m=k}});return m}
};
