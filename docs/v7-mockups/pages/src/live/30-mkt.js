/* Markets : the same price as five mountain ranges, this week in front and twelve years at the back. Every ridge ends today. */
const HR=MK.h.p, DP=MK.d.p, SPOT=396.57, ATH=797.73, ATHT=Date.UTC(2026,0,14,11,34);
const RG=[ // name, prices, first and last time, z, height, foot, depth, near colour, far colour
 {k:'7',n:'7 days',p:HR.slice(-169),z:300,h:92,y:-118,dz:150,a:[1.65,.74,.30],b:[.58,.16,.20]},
 {k:'30',n:'30 days',p:HR.slice(-721).filter((_,i)=>i%2===0),z:90,h:150,y:-84,dz:170,a:[1.55,.62,.44],b:[.46,.14,.28]},
 {k:'90',n:'90 days',p:HR.filter((_,i)=>i%5===0),z:-150,h:205,y:-46,dz:190,a:[1.30,.52,.70],b:[.34,.13,.36]},
 {k:'365',n:'1 year',p:DP,z:-430,h:268,y:0,dz:220,a:[1.02,.52,1.02],b:[.22,.14,.42]},
 {k:'max',n:'since 2014',p:[1],z:-800,h:350,y:52,dz:260,a:[.72,.62,1.28],b:[.14,.15,.42],all:1}];
{const R=RG[4],T0=MK.m.t0,T1=MK.m.t1;R.p=Array.from({length:2400},(_,i)=>priceAt(T0+(T1-T0)*i/2399))}
RG.forEach((r,k)=>{r.p[r.p.length-1]=SPOT;r.x0=[-640,-640,-450,-385,-372][k];r.x1=[318,405,482,545,566][k];const lo=Math.min(...r.p),hi=Math.max(...r.p);r.lo=lo;r.hi=hi;const f=r.all?v=>Math.log(v/lo)/Math.log(hi/lo):v=>(v-lo)/(hi-lo);r.f=v=>.16+.84*f(v);r.chg=r.p[r.p.length-1]/r.p[0]-1;r.at=x=>{const q=clamp((x-r.x0)/(r.x1-r.x0))*(r.p.length-1),i=Math.floor(q),b=r.p[Math.min(i+1,r.p.length-1)];return r.p[i]+(b-r.p[i])*(q-i)};r.top=x=>r.y+r.h*r.f(r.at(x))});
App.pages.markets={hue:'#FFAA5C',hue2:'#FFE3C4',cap:330000,still:8,sel:-1,
 cam:Camera({yaw:-.05,pitch:.135,d:1180,tx:-6,ty:74,tz:-60,fov:36}),
 glsl:`
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.78+.42*sin(u_t*(.5+1.5*fract(seed*7.3))+seed*60.)*u_mo; int id=int(aux+.5);
  float on=id<5?u_a[id]:1.; float dim=id<5?mix(1.,.34,u_a[8]*(1.-on)):1.;
  if(kind<.5){ float gl=pow(max(0.,sin(p.x*.0065-u_t*.35+p.z*.004)),24.); c*=dim*(.72+.36*tw+.55*gl*q.x)*(1.+.35*on); }                 // rock
  else if(kind<1.5){ float r=gs(abs(mod(u_t*.17+float(id)*.13,1.35)-q.x),.022); c*=dim*(.9+.3*tw)*(1.+3.2*r+.8*on); size*=1.+.9*r+.25*on; }  // the crest: the price itself
  else if(kind<2.5){ p.x+=mod(u_t*q.x*7.+seed*2200.,2200.)-1100.; p.y+=sin(u_t*.2+seed*40.)*7.; c*=.55+.5*tw; }                            // mist
  else if(kind<3.5){ c*=.45+.75*tw; }                                                                                                    // stars
  else if(kind<4.5){ float f=fract(u_t*.10+seed); p.y+=f*q.y; c*=(1.-f)*(.5+.6*tw); }                                                     // light over a summit, and today
  else { float w=sin(p.x*.05+u_t*1.2+seed*9.)*.5+.5; p.x+=sin(p.y*.09+u_t*1.3)*2.2; c*=(.45+.7*w)*tw*.9; }                               // the lake
}`,
 build(G){const r=rng(397),nz=noise3(21);this.an=new Float32Array(64);const wh=[1.5,1.30,1.10];
  RG.forEach((R,k)=>{const n=[17000,24000,30000,38000,46000][k];
   for(let i=0;i<n;i++){const x=R.x0+r()*(R.x1-R.x0),s=Math.pow(r(),1.45),top=R.top(x)-R.y,rg=1-Math.abs(nz(x*.018+k*9,s*2.6,k*3.1)*2-1),rg2=1-Math.abs(nz(x*.055,s*7,k*5.3)*2-1);const y=R.y+top*Math.pow(1-s,1.12)+(rg*30+rg2*11-20)*Math.sin(Math.min(1,s*2.4)*1.5708)*(1-s*.6)*(top/R.h+.25);const z=R.z+s*R.dz*(.55+top/R.h*.7)+(rg-.5)*46*s;
    const lit=clamp(.18+.95*rg*rg+.35*rg2-.55*s),fade=Math.pow(1-s,1.25)*(k>1?sm(R.x0-10,R.x0+250,x):1);G.pt(x,y,z,mul(mix3(R.b,R.a,clamp(1.15-s*1.9)*.8+.2*lit),(.10+.78*lit)*(.10+.90*fade)),1.35+.35*(1-k/5),0,r(),k,rg)}
   const m=R.p.length,st=k===4?1500:900;for(let i=0;i<=st;i++){const x=R.x0+i/st*(R.x1-R.x0),y=R.top(x),fd=k>1?sm(R.x0-10,R.x0+220,x):1;for(let j=0;j<2;j++)G.pt(x+(r()-.5)*1.2,y+(r()-.5)*1.6,R.z+(r()-.5)*2,mul(mix3(R.a,wh,.55),(j?.42:.95)*fd),j?3.2:1.9,1,r(),k,i/st)}
   /* a small light where the ridge ends: today */
   const e=[R.x1,R.top(R.x1),R.z];G.pt(...e,mul(mix3(R.a,wh,.7),2.2),12,1,r(),k,9);for(let i=0;i<60;i++)G.pt(e[0]+(r()-.5)*2,e[1],e[2],mul(R.a,.5),1.5,4,r(),k,0,34+k*12)});
  /* the highest summit */
  const T=RG[4],sx=T.x0+(ATHT-MK.m.t0)/(MK.m.t1-MK.m.t0)*(T.x1-T.x0),Y=RG[3],yx=Y.x0+(ATHT-MK.d.t0)/(DP.length*864e5)*(Y.x1-Y.x0);let by=-1e9,bx=sx;for(let x=sx-12;x<sx+12;x++)if(T.top(x)>by){by=T.top(x);bx=x}this.ath=[bx,by,T.z];let cy=-1e9,cx=yx;for(let x=yx-20;x<yx+20;x++)if(Y.top(x)>cy){cy=Y.top(x);cx=x}this.ath1=[cx,cy,Y.z];
  for(let i=0;i<420;i++){G.pt(this.ath[0]+(r()-.5)*2.4,by,T.z,[1.5,1.2,.9],2.0,4,r(),9,0,230)}
  for(let i=0;i<9000;i++){const b=r()*5|0,z=[210,-20,-290,-620,-900][b];G.pt(0,[-112,-78,-34,20,70][b]+Math.pow(r(),2)*46,z+(r()-.5)*150,mul([[.62,.30,.30],[.50,.26,.36],[.36,.24,.46],[.26,.24,.52],[.20,.24,.52]][b],.10+.13*r()),3.4+r()*5,2,r(),9,.5+r())}
  for(let i=0;i<5200;i++){const y=190+Math.pow(r(),.75)*980;G.pt((r()-.5)*3600,y,-1800-r()*500,mul(mix3([1,.86,.8],[.8,.85,1.25],r()),.12+1.25*Math.pow(r(),10)),1.6+r()*2,3,r(),9)}
  /* the lake in front */
  const F=RG[0];for(let i=0;i<15000;i++){const x=F.x0+r()*(F.x1-F.x0),d=Math.pow(r(),.8),top=F.top(x)-F.y;G.pt(x,F.y-6-d*top*.9,F.z+F.dz*.85+d*150,mul(mix3(F.a,F.b,d*.8),.15*(1-d)+.025),1.7,5,r(),0)}
  for(let i=0;i<9000;i++)G.pt((r()-.5)*2100,-126-Math.pow(r(),.7)*70,470+r()*330,mul([.50,.32,.34],.06+.10*r()),1.7,5,r(),9)
 },
 state(t){const A=this.an,k=window.__film?.10:MANUAL?1:.08;for(let i=0;i<5;i++)A[i]+=((i===this.sel?1:0)-A[i])*k;A[8]+=((this.sel<0?0:1)-A[8])*k;const s=this.sel,c=this.cam,R=s<0?null:RG[s];const go=R?{d:[560,700,830,1000,1230][s],ty:R.y+R.h*.52,tz:R.z+R.dz*.3,tx:-40,pitch:[.10,.13,.13,.12,.10][s]}:{d:c.d,ty:c.ty,tz:c.tz,tx:c.tx,pitch:c.pitch};const v=this.cv=this.cv||Object.assign({},go);for(const q in go)v[q]+=(go[q]-v[q])*k;
  return{a:A,exp:1.10,ap:4,focus:v.d+60,fog:[2300,4600],bloom:1.05,cam:Object.assign({},c,v,{yaw:-.05+Math.sin(t*.06)*.07}),glow:[[.72,.36,3.2,2.0,[.100,.036,.030]],[.5,.62,1.2,3.2,[.050,.018,.040]],[.5,.1,1,2,[.012,.010,.030]]],bg:[.0125,.0090,.0170]}},
 pins:[{el:'#k-ath',at:()=>{const A=App.pages.markets;return A.sel===3?A.ath1:A.ath},show:()=>{const s=App.pages.markets.sel;return s<0||s>2}}],
 tick(){follow(this.tags||(this.tags=RG.map((R,k)=>[$('#k-t'+k),()=>[R.x1,R.top(R.x1),R.z],12,0])))}
};
