/* Market thesis : twelve years of price as a wall of fire. Its height is the price, each step up ten times more. You scroll, it burns. */
const TX0=MK.m.t0, TX1=MK.m.t1, TW=2160, TH=650, tx=t=>(t-TX0)/(TX1-TX0)*TW-TW/2, xt=x=>TX0+(x+TW/2)/TW*(TX1-TX0), PY=v=>Math.log(v/.17)/Math.log(900/.17)*TH;
const MARK={low1:[U(2015,1,13)+576e5,.216],top1:[U(2018,1,9),542.33],low2:[U(2020,3,13),33.38],top2:[U(2021,5,8),456.46],low3:[U(2022,6,19),104.21],bin:[U(2024,2,7),104.71],top3:[ATHT_,797.73],low4:[U(2026,12,5)+82800e3,241.47],now:[TX1,396.57]};
/* scroll position -> the moment the fire has reached, and how close the camera is */
const KEY=[[0,TX1,0],[.045,TX1,0],[.10,TX0+4e9,1],[.15,MARK.low1[0],1],[.205,MARK.low1[0],1],[.27,MARK.top1[0],1],[.335,MARK.top1[0],1],[.395,MARK.low2[0],1],[.455,MARK.low2[0],1],[.515,MARK.top2[0],1],[.575,MARK.top2[0],1],[.63,MARK.low3[0],1],[.67,MARK.bin[0],1],[.73,MARK.bin[0],1],[.785,MARK.top3[0],1],[.845,MARK.top3[0],1],[.885,MARK.low4[0],1],[.915,MARK.low4[0],1],[.94,TX1,1],[.985,TX1,0],[1,TX1,0]];
const along=P=>{let i=0;while(i<KEY.length-2&&KEY[i+1][0]<P)i++;const a=KEY[i],b=KEY[i+1],f=clamp((P-a[0])/(b[0]-a[0])),e=f*f*(3-2*f);return[a[1]+(b[1]-a[1])*e,a[2]+(b[2]-a[2])*e]};
App.pages.thesis={hue:'#FF8A47',hue2:'#FFD9B8',cap:330000,still:7,nav:'Learn',
 cam:Camera({yaw:0,pitch:.06,d:2330,tx:0,ty:500,tz:0,fov:36}),
 glsl:`
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.74+.5*sin(u_t*(1.1+2.6*fract(seed*7.3))+seed*60.)*u_mo; float hd=u_a[0], near=u_a[1]; float lit=1.-near*smoothstep(-6.,10.,p.x-hd)*.985;
  if(kind<.5){ float sp=.20+.22*fract(seed*5.7), f=fract(aux+u_t*sp+seed*13.), fl=.80+.26*sin(u_t*(2.2+2.*fract(seed*3.3))+seed*44.); float y=f*q.x*fl; float sw=sin(y*.018-u_t*2.9+seed*21.)+.55*sin(y*.047-u_t*4.7+seed*33.); float w=q.y*(1.-f)*(1.-f*.4); p.x+=sw*(1.5+17.*f*f+3.*f)+w; p.y=y; p.z+=cos(y*.03-u_t*2.3+seed*17.)*9.*f+q.z*(1.-f*.7); vec3 a=vec3(1.75,1.02,.38), b=vec3(1.35,.34,.05), d=vec3(.80,.07,.02); vec3 k=mix(a,b,smoothstep(.02,.38,f)); k=mix(k,d,smoothstep(.40,1.,f)); float hot=gs(p.x-hd,60.)*near; c=k*c.x*(1.-.80*f)*smoothstep(0.,.03,f)*(.55+.6*tw)*lit*(1.+2.2*hot*smoothstep(.03,.30,f))*(1.+.45*near); size*=1.15-.40*f; }     // the fire: tongues, each one leaning as one
  else if(kind<1.5){ float hot=gs(p.x-hd,60.)*near; c*=(.85+.35*tw)*lit*(1.+2.2*hot); size*=1.+.7*hot; }                                                                                                               // the price
  else if(kind<2.5){ float f=fract(u_t*(.07+.10*fract(seed*3.7))+seed*9.); p.y+=f*f*q.x; p.x+=sin(u_t*.9+seed*40.+f*7.)*(8.+26.*f)+f*22.; p.z+=cos(u_t*.7+seed*23.)*20.*f; c*=pow(1.-f,1.4)*tw*lit*1.3; }                    // sparks going up
  else if(kind<3.5){ c*=.8; }                                                                                                                                                                                              // years on the ground
  else if(kind<4.5){ float f=fract(u_t*.024+seed*9.); p.y+=f*230.; p.x+=f*90.+sin(u_t*.2+seed*30.)*22.; c*=sin(f*3.1416)*lit; size*=1.+f; }                                                                                  // smoke
  else if(kind<5.5){ c*=.4+.8*tw; }                                                                                                                                                                                        // stars
  else if(kind<6.5){ float f=fract(u_t*(.55+.6*fract(seed*3.1))+seed*7.); float a=seed*77.; vec3 v=vec3(cos(a)*.75+.25,sin(a)*.9+.45,sin(a*1.7)*.8); p=vec3(hd,u_a[2],0.)+v*f*(34.+70.*fract(seed*11.))-vec3(0.,58.*f*f,0.); c*=(1.-f)*near*1.5; }   // where it burns now
  else { c*=u_a[3]*(.75+.35*sin(u_t*3.-p.x*.02)); }                                                                                                                                                                        // the rising floor
}`,
 build(G){const r=rng(2014),nz=noise3(5);this.an=new Float32Array(64);
for(let k=0;k<1750;k++){const x=-TW/2+(k+r())/1750*TW,h=PY(priceAt(xt(x))),sd=r(),m=Math.round(40+104*h/TH),wd=5+9*r(),big=r()<.34?1.04:.45+.5*r();for(let i=0;i<m;i++)G.pt(x,0,(r()-.5)*4,[.42+.24*r(),0,0],2.0+1.7*r(),0,sd,(i+r())/m,h*big,(r()+r()-1)*wd,(r()-.5)*46)}
  const N=5200;let pv=null;for(let i=0;i<=N;i++){const x=-TW/2+i/N*TW,h=PY(priceAt(xt(x))),f=h/TH;const c=mix3([1.35,.42,.12],[1.9,1.5,1.0],clamp(f*1.25-.2));for(let j=0;j<4;j++)G.pt(x+(r()-.5),h+(r()-.5)*(pv===null?1:Math.max(1.4,Math.abs(h-pv))),(r()-.5)*3,mul(c,.62),2.0,1,r(),0);if(i%3===0)G.pt(x,h,0,mul(c,.20),6.5,1,r(),0);pv=h}
  for(let i=0;i<15000;i++){const x=-TW/2+r()*TW,h=PY(priceAt(xt(x)));G.pt(x,h,(r()-.5)*24,mul([1.6,.62,.18],.45+.6*r()),1.7+1.3*r(),2,r(),0,90+h*.5,0,0)}
  for(let y=2015;y<=2026;y++){const x=tx(U(y,1,1));for(let i=0;i<150;i++)G.pt(x,-2,-60+i*4,mul([1,.72,.5],.34*(1-i/150)),1.4,3,r(),0)}
  for(let i=0;i<13000;i++){const x=(r()*2-1)*1900,z=-240+r()*820;G.pt(x,-3+nz(x*.01,z*.01,1)*5,z,mul([.80,.42,.26],.05+.12*r()*Math.exp(-Math.abs(z)/300)),1.5,3,r(),0)}
  for(let i=0;i<4600;i++){const x=-TW/2+r()*TW,h=PY(priceAt(xt(x)));G.pt(x,h+20+r()*110,-30+(r()-.5)*90,mul([.30,.17,.20],.10+.10*r()),7+r()*9,4,r(),0)}
  for(let i=0;i<5200;i++)G.pt((r()-.5)*7000,60+Math.pow(r(),.8)*2100,-1700-r()*900,mul(mix3([1,.84,.74],[.78,.85,1.2],r()),.13+1.25*Math.pow(r(),10)),1.6+r()*2,5,r(),0);
  for(let i=0;i<900;i++)G.pt(0,0,0,[1.7,1.0,.42],1.7+r()*1.6,6,r(),0);
  const L=[MARK.low1,MARK.low2,MARK.low3,MARK.low4].map(m=>[tx(m[0]),PY(m[1])]);for(let k=0;k<3;k++){const [a,b]=L[k],[c,d]=L[k+1],m=Math.round((c-a)/6);for(let i=0;i<m;i++){const f=i/m;G.pt(a+(c-a)*f,b+(d-b)*f-7,14,[1.0,2.1,2.7],i%2?2.2:3.6,7,r(),0)}}for(const [a,b] of L)for(let i=0;i<120;i++){const t=i/120*6.283;G.pt(a+Math.cos(t)*13,b-7+Math.sin(t)*13,14,[1.2,2.4,3.0],2.6,7,r(),0)}
 },
 prog(){const R=this.runEl||(this.runEl=$('#t-run'));if(!R)return 0;const b=R.getBoundingClientRect();return clamp((54-b.top)/Math.max(1,b.height-App.stageH()))},
 state(t){const A=this.an,k=window.__film?.16:MANUAL?1:.10;this.P=(this.P===undefined?0:this.P)+(this.prog()-(this.P||0))*k;const [tm,near]=along(this.P),hx=tx(tm),hp=priceAt(tm),hy=PY(hp);this.hd=[hx,hy,0];this.hp=hp;this.ht=tm;this.near=near;A[0]=hx;A[1]=near;A[2]=hy;A[3]=sm(.955,.99,this.P);
  const w=this.cam,sw=Math.sin(t*.07)*.03,cx=clamp(hx+120,-1000,1010),n=ease(near);return{a:A,exp:1.08,ap:5*(1-n)+3*n,focus:w.d+(690-w.d)*n,fog:[3800,7600],bloom:1.1,
   cam:Object.assign({},w,{d:w.d+(720-w.d)*n,tx:w.tx+(cx-150-w.tx)*n,ty:w.ty+(hy*.72+58-w.ty)*n,yaw:sw-.30*n,pitch:w.pitch+.02*n}),glow:[[.60,.92,1.3,3.2,[.130,.036,.010]],[.75,.55,2.4,2.0,[.060,.016,.012]],[.5,.05,1,2,[.008,.010,.024]]],bg:[.0115,.0075,.0105]}},
 pins:[],
 tick(){const V=App.V,e=$('#t-head'),s=V&&V.proj(...this.hd);if(e){e.style.opacity=this.near>.6&&s?1:0;if(s&&this.near>.6){e.style.transform='translate('+(s[0]+16).toFixed(1)+'px,'+(s[1]-34).toFixed(1)+'px)';e.firstChild.textContent='$'+(this.hp>=1?this.hp.toFixed(this.hp>=100?0:2):this.hp.toFixed(2));e.lastChild.textContent=dmy(this.ht,1)}}
  follow(this.tags||(this.tags=[2015,2016,2017,2018,2019,2020,2021,2022,2023,2024,2025,2026].map(y=>[$('#t-y'+y),[tx(U(y,1,1)),-3,96],-14,4]).concat([['low1','$0.22'],['top1','$542'],['low2','$33'],['top2','$456'],['low3','$104'],['top3','$798'],['low4','$241']].map(m=>[$('#t-m-'+m[0]),[tx(MARK[m[0]][0]),PY(MARK[m[0]][1]),0],m[0][0]==='l'?-16:-18,m[0]==='low1'?44:m[0][0]==='l'?26:-22]))));$$('.wide',this.root).forEach(x=>x.style.opacity=clamp(1-this.near*3)*(x.classList.contains('intro')&&this.P>.5?0:1))},
 enter(){this.P=undefined}
};
App.stageH=()=>App.cur&&App.cur.stage?App.cur.stage.clientHeight:800;
