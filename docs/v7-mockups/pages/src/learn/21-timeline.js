/* Timeline : a river from 2008 to now. Bitcoin is one current, Monero joins it from the side. Each lantern on it is an event. */
const W0=EV[12].w-.35,W1=EV[18].w-.10, RX=z=>Math.sin(z*.0017+.4)*200+Math.sin(z*.0043)*62, MOFF=t=>t<W0?520:46+474*Math.pow(1-sm(W0,W1,t),1.5), LANE=e=>e[1]==='B'?-46:e[1]==='M'?MOFF(e.w):e[1]==='R'?-112:0;
App.pages.timeline={hue:'#7FD9FF',hue2:'#DDF4FF',cap:460000,still:7,i:18,off:{},
 cam:Camera({yaw:0,pitch:.40,d:700,tx:0,ty:0,tz:0,fov:42}),
 glsl:`
float rx(float z){return sin(z*.0017+.4)*200.+sin(z*.0043)*62.;}
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.76+.44*sin(u_t*(.6+1.7*fract(seed*7.3))+seed*60.)*u_mo; float hz=u_a[0]; float far=1.-smoothstep(2100.,3900.,length(p-u_eye));
  if(kind<.5){ c*=(.70+.4*tw)*far; }                                                                                                     // the land
  else if(kind<2.5){ float v=q.y*(26.+26.*fract(seed*5.1)); float z=mod(p.z-u_t*v+7600.,7600.)-7400.; float t=2008.6-z/330.; float w=q.x; float X=rx(z);
     if(kind<1.5) X+=-46.+w; else { float k=clamp((t-T_0)/(T_1-T_0),0.,1.); k=k*k*(3.-2.*k); X+=46.+474.*pow(1.-k,1.5)+w; if(t<T_0-.05)c*=0.; }
     p=vec3(X+sin(z*.03+u_t*1.1+seed*7.)*3.,sin(z*.021+u_t*1.3+seed*4.)*2.2+sin(X*.06-u_t*1.7)*1.4,z); float gl=pow(max(0.,sin(z*.046+X*.03-u_t*1.9+seed*2.)),9.); float past=smoothstep(hz-30.,hz+30.,z); c*=(.46+.4*tw+1.3*gl)*mix(.42,1.,past)*(1.-smoothstep(2100.,3900.,length(p-u_eye))); }     // two currents
  else if(kind<4.5){ int id=int(aux+.5); float on=u_a[2+id>62?62:2+id]; float t=aux; float past=smoothstep(hz-24.,hz+8.,p.z); float cur=gs(p.z-hz,26.)*q.z; float bob=sin(u_t*1.4+aux*2.1)*2.4; p.y+=bob; p.x+=sin(u_t*.7+aux*1.3)*1.6; float show=q.y; c*=mix(.16,1.,past)*(.8+.3*sin(u_t*(2.1+fract(aux*.37))+aux))*(1.+.55*cur)*far; size*=1.+.35*cur; }                                                                       // lanterns
  else if(kind<5.5){ float f=fract(u_t*.3+seed); p.y+=f*16.; p.x+=(fract(seed*7.)-.5)*f*36.; c*=(1.-f)*tw*far; }                            // spray at the rocks
  else { c*=.5+.7*tw; }
}`.replace(/T_0/g,W0.toFixed(4)).replace(/T_1/g,W1.toFixed(4)),
 build(G){const r=rng(50),nz=noise3(14);this.an=new Float32Array(64);const zE=-7500;
  for(let i=0;i<120000;i++){const z=520-r()*8000,sd=r()<.5?-1:1,t=2008.6-z/330,m=MOFF(t),w0=sd<0?96:(t<W0-.1?64:100),d=Math.pow(r(),1.35)*1250,x=RX(z)+sd*(w0+d);if(sd>0&&t>W0-.2&&t<W1+.1&&Math.abs(x-RX(z)-m)<62)continue;const h=sm(0,300,d)*(nz(x*.0034+3,z*.0034,1)*250+nz(x*.011,z*.011,4)*42)-6+d*.05;G.pt(x,h,z,mul(mix3([.18,.30,.40],[.34,.38,.32],nz(x*.005,z*.005,7)),(.30+.46*r())*(d<18?1.7:1)),1.5,0,r(),0)}
  for(let i=0;i<62000;i++)G.pt(0,0,200-r()*7600,mul(mix3([1.5,.72,.26],[1.6,1.0,.5],r()),.30+.36*r()),1.55+.5*r(),1,r(),0,(r()+r()-1)*44,1,0);
  for(let i=0;i<62000;i++)G.pt(0,0,200-r()*7600,mul(mix3([.92,.76,1.45],[1.25,1.15,1.5],r()),.30+.36*r()),1.55+.5*r(),2,r(),0,(r()+r()-1)*44,1.15,0);
  this.E=EV.map((e,i)=>{const z=e.z,x=RX(z)+LANE(e),c=hexl(CATS[e[1]][1],1.5);if(e[1]==='R'){for(let k=0;k<620;k++){const h=r()*2-1,a=r()*6.283,q=Math.sqrt(1-h*h),n=nz(Math.cos(a)*2+i,h*2,Math.sin(a)*2);G.pt(x+Math.cos(a)*q*(17+14*n),h*(13+12*n)+2,z+Math.sin(a)*q*(15+12*n),mul([.80,.46,.48],.20+.36*n),1.4,3,r(),i)}for(let k=0;k<60;k++)G.pt(x+(r()-.5)*30,2,z+(r()-.5)*22,[.9,.95,1.1],1.6,5,r(),i)}
   if(e[1]==='C')for(let k=0;k<420;k++){const f=r();G.pt(RX(z)-46+(MOFF(e.w)+46)*f*(e.w<W0?.18:1),4+Math.sin(f*3.1416)*26,z+(r()-.5)*3,mul(c,.45),1.5,3,r(),i)}
   const y=e[1]==='R'?30:e[1]==='C'?34:10;for(let k=0;k<230;k++){const h=r(),a=r()*6.283,R=(7+2.6*Math.sin(h*3.1416))*(r()<.75?1:Math.sqrt(r()));G.pt(x+Math.cos(a)*R,y+h*19,z+Math.sin(a)*R,mul(c,.40+.5*r()),1.6,3,r(),i,0,0,1)}G.pt(x,y+10,z,mul(c,1.5),13,3,r(),i,0,0,1);G.pt(x,y+10,z+2,mul(c,.14),92,3,r(),i,0,0,1);return[x,y+22,z]});
  for(let i=0;i<6500;i++)G.pt((r()-.5)*9000,300+Math.pow(r(),.85)*3000,-9000+r()*400,mul(mix3([1,.93,.86],[.76,.87,1.2],r()),.16+1.5*Math.pow(r(),9)),2.4+r()*3,6,r(),0)
 },
 state(t){const A=this.an,k=window.__film?.07:MANUAL?1:.06,E=this.E[this.i];const v=this.cv=this.cv||{z:E[2]};v.z+=(E[2]-v.z)*k;A[0]=v.z;const z=v.z,x=RX(z-140),dx=RX(z-420)-RX(z+140);return{a:A,exp:1.12,ap:3,focus:720,fog:[2200,4300],bloom:1.08,cam:Object.assign({},this.cam,{tx:x-130,ty:20,tz:z-190,yaw:-clamp(dx/560,-.5,.5)*.55+Math.sin(t*.07)*.03,pitch:.40+Math.sin(t*.05)*.012}),glow:[[.55,.62,2.2,2.4,[.020,.028,.040]],[.5,.05,1,2,[.010,.018,.036]]],bg:[.0085,.0125,.0205]}},
 tick(){if(innerWidth<900||!App.V)return;const z=this.cv?this.cv.z:0,T=this.tg||(this.tg=EV.map((e,i)=>$('#r-g'+i)));const put=[],ord=EV.map((_,i)=>i).sort((a,b)=>Math.abs(z-this.E[a][2]-40)-Math.abs(z-this.E[b][2]-40));if(this.cur!==this.i){this.cur=this.i}
  const cs=App.V.proj(...this.E[this.i]);if(cs)put.push([cs[0]-26,cs[1]-30,cs[0]+26,cs[1]+30]);ord.forEach(i=>{const el=T[i],p=this.E[i],d=z-p[2];let ok=i!==this.i&&d>-150&&d<1180&&!this.off[EV[i][1]];let s=null,k=1;if(ok){s=App.V.proj(...p);k=clamp(1.05-d/2300,.66,1);ok=!!s&&s[0]>440&&s[0]<App.W-230&&s[1]>74&&s[1]<App.stageH()-120}
   if(ok){const w=(el._w||(el._w=el.offsetWidth))*k,r=[s[0]+8,s[1]-14,s[0]+20+w,s[1]+36*k];if(put.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]))ok=false;else put.push(r)}
   if(!ok){el.style.opacity=0;el.style.pointerEvents='none';return}el.style.opacity=clamp(1.08-d/1350)*.95;el.style.pointerEvents='auto';el.style.transform='translate('+(s[0]+14).toFixed(1)+'px,'+(s[1]-9).toFixed(1)+'px) scale('+k.toFixed(3)+')'})},
 pins:[{el:'#r-card',at:()=>{const A=App.pages.timeline;return A.E[A.i]}}]
};
