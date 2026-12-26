/* Network : one day of blocks round a 24-hour dial. One grain is one payment. Angle is the real time of each block. */
const TN=BLK.t0+BLK.r[BLK.r.length-1][0], POOLS={s:['SupportXMR','#FF9A4A','proven'],h:['HashVault','#FFD25E','proven'],m:['MoneroOcean','#6FD8FF','proven'],x:['xmrpool.eu','#C4F0FF','proven'],p:['P2Pool','#2BD673','proven'],k:['Kryptex','#B99BFF','claimed'],n:['Nanopool','#FF7A9E','claimed'],c:['C3Pool','#8CFFB8','claimed'],y:['SkyPool','#DCCBFF','claimed'],'-':['Not known','#6b665f','none']};
const angOf=t=>-(TN-t)/86400*Math.PI*2, RD=322;
const ringP=(a,R,y=0)=>[Math.sin(a)*R,y,-Math.cos(a)*R];
App.pages.network={hue:'#7FC4FF',hue2:'#D6EDFF',cap:190000,still:9,mode:0,
 cam:Camera({yaw:-.30,pitch:.50,d:1290,tx:-120,ty:36,tz:26,fov:34}),
 glsl:`
const float TAU=6.2832;
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.78+.42*sin(u_t*(.6+1.7*fract(seed*7.3))+seed*60.)*u_mo;
  float sw=mod(-u_t*.42,TAU); float da=abs(mod(aux-sw+3.14159+TAU*4.,TAU)-3.14159); float beam=gs(da,.10)+.35*gs(mod(sw-aux+TAU*4.,TAU)-.0,.0001)*0.;
  float trail=exp(-mod(aux-sw+TAU*4.,TAU)*1.7);
  if(kind<1.5){ float y=q.x*u_a[60]+q.y*u_a[61]+q.z*u_a[62]; float up=kind<.5?1.:-1.; float grow=clamp((u_a[58]-.2)*1.6-(aux+6.283)*.9,0.,1.); y*=grow*grow*(3.-2.*grow); c*=smoothstep(0.,.25,grow); p.y=up*(y+2.)+(up<0.?-3.:0.); c*=(kind<.5?1.:.20*exp(-y*.012))*(.50+.55*tw)*(1.+2.6*beam+.75*trail); size*=1.+.45*beam; }
  else if(kind<2.5){ c*=.8+1.7*beam+.6*trail; }                                                                              // rings, ticks, pools
  else if(kind<3.5){ float a=sw, R=q.x; vec3 d=vec3(sin(a+q.y*.012),0.,-cos(a+q.y*.012)); p=d*R+vec3(0.,q.z,0.); c*=exp(-abs(q.y)*1.2)*(.35+.65*R/420.); }  // the hand
  else if(kind<4.5){ float w=fract(u_t*.05*(.6+fract(seed*9.7))+seed); p+=vec3(sin(u_t*.07+seed*50.),cos(u_t*.05+seed*31.),0.)*7.; c*=.35+1.1*pow(tw,3.); }   // nodes far around
  else if(kind<5.5){ float f=fract(u_t*.11*(.7+.6*fract(seed*5.1))+seed*7.7); vec3 b=q; p=mix(p,b,ease2(f)); p.y+=sin(f*3.1416)*70.; c*=sin(f*3.1416); }              // word travelling between nodes
  else { p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*16.; c*=tw; }
}`.replace('void scene','float ease2(float t){return t*t*(3.-2.*t);}\nvoid scene'),
 build(G){const r=rng(720),B=BLK.r,N=B.length;this.an=new Float32Array(64);this.an[60]=1;const blue=[.40,.68,1.05],ice=[.80,.95,1.12],hot=[1.6,.80,.30];
  B.forEach((b,i)=>{const [dt,kb,tx,pay]=b,t=BLK.t0+dt,a=angOf(t),lane=i%3,R=RD+lane*15,wait=i?Math.max(0,dt-B[i-1][0]):60,n=tx+1,age=(TN-t)/86400,c0=mix3(hot,ice,sm(0,.045,age)),c1=mix3(c0,blue,sm(.02,.55,age));const s=ringP(a,1),tn=[Math.cos(a),0,Math.sin(a)];
   for(let j=0;j<n;j++){const row=j>>1,side=j%2-.5,f=(j+.5)/n,x=s[0]*(R+side*5.4)+tn[0]*(r()-.5)*1.3,z=s[2]*(R+side*5.4)+tn[2]*(r()-.5)*1.3,k=.52+.5*r();const col=mul(mix3(c1,ice,f*.5),k);G.pt(x,0,z,col,2.25,0,r(),a,row*4.1,f*kb*.62,f*wait*.30);if(j<70)G.pt(x,0,z,mul(col,.8),2.1,1,r(),a,row*4.1,f*kb*.62,f*wait*.30)}
   const pc=i>=N-240?BLK.att[i-(N-240)]:null;for(let j=0;j<(pc?13:3);j++){const q=ringP(a+(r()-.5)*.006,pc?262+j*2.6:270+j*6);G.pt(q[0],1,q[2],pc?mul(hexl(POOLS[pc][1]),pc==='-'?.35:.95):mul(blue,.16),pc?1.7:1.3,2,r(),a)}});
  /* the dial */
  for(const [R,k,n] of [[246,.30,900],[312,.20,1000],[372,.42,1500],[430,.16,1300]])for(let i=0;i<n;i++){const a=i/n*6.2832,q=ringP(a,R);G.pt(q[0],0,q[2],mul(ice,k*(.6+.4*r())),1.25,2,r(),-(6.2832-a))}
  for(let h=0;h<96;h++){const a=-h/96*6.2832,big=h%4===0,L=big?(h%24===0?46:26):10;for(let j=0;j<L/2;j++){const q=ringP(a,378+j*2);G.pt(q[0],0,q[2],mul(h?ice:hot,big?.62:.30),big?1.6:1.2,2,r(),a)}}
  for(let i=0;i<2600;i++){const R=430*Math.sqrt(r()),y=(r()-.5)*4;G.pt(0,0,0,mul(ice,.17),1.5,3,r(),0,R,(r()+r()-1)*3.2,y*(1-R/520)+1)}
  for(let i=0;i<700;i++){const a=r()*6.283,R=60*Math.sqrt(r()),q=ringP(a,R);G.pt(q[0],Math.pow(r(),2.5)*24,q[2],mul(mix3(ice,blue,r()),.22),1.4,6,r(),-9)}
  /* 464 public nodes, one light each: 279 on the open net, 185 behind Tor */
  const NN=this.NN=[];for(let i=0;i<464;i++){const tor=i<185,a=r()*6.283,R=600+Math.pow(r(),.8)*760,y=-70+Math.pow(r(),1.5)*330,p=[Math.sin(a)*R,y,-Math.cos(a)*R];NN.push(p);const c=tor?[.86,.56,1.35]:[.55,.92,1.25];G.pt(...p,mul(c,1.5),5.4,4,r(),tor?1:0);for(let j=0;j<9;j++)G.pt(p[0]+(r()-.5)*13,p[1]+(r()-.5)*13,p[2]+(r()-.5)*13,mul(c,.22),1.4,4,r(),tor?1:0)}
  for(let i=0;i<1500;i++){const a=NN[r()*464|0],b=NN[r()*464|0];if(Math.hypot(a[0]-b[0],a[2]-b[2])>720)continue;G.pt(...a,[.5,.72,1.0],1.7,5,r(),0,...b)}
  for(let i=0;i<5200;i++)G.pt((r()-.5)*3400,-60+Math.pow(r(),1.3)*900,(r()-.5)*3000-300,mul(mix3([.7,.85,1.2],[1,.8,.7],r()),.10+.42*Math.pow(r(),7)),1.3+r(),6,r(),-9);
 },
 state(t){const A=this.an,k=window.__film?.10:MANUAL?1:.08;for(let i=0;i<3;i++)A[60+i]+=((i===this.mode?1:0)-A[60+i])*k;if(this.t0===undefined)this.t0=t;A[58]=MANUAL&&!window.__film?99:t-this.t0;
  return{a:A,exp:1.06,ap:5,focus:1240,fog:[2600,5200],bloom:1.05,cam:Object.assign({},this.cam,{yaw:-.30+Math.sin(t*.05)*.16,pitch:.50+Math.sin(t*.043)*.03}),glow:[[.62,.56,1.5,1.5,[.012,.026,.052]],[.62,.60,5,3,[.020,.034,.060]],[.1,.2,2,2,[.010,.008,.022]]],bg:[.0085,.0100,.0175]}},
 pins:[{el:'#w-nodes',at:()=>{const A=App.pages.network,k=App.W+'x'+App.H;if(A.nk!==k){A.nk=k;let d=1e9;A.NN.forEach(p=>{const q=App.V.proj(...p);if(!q)return;const e=Math.hypot(q[0]-App.W*.865,q[1]-App.H*.60);if(e<d){d=e;A.nn=p}})}return A.nn}},{el:'#w-wait1',at:()=>ringP(App.pages.network.wa,RD+12,4)},{el:'#w-full1',at:()=>ringP(App.pages.network.fa,RD+12,App.pages.network.mode===0?App.pages.network.ft*2:170)}],
 tick(){follow(this.tags||(this.tags=[['h6','6 h ago',-6],['h12','12 h ago',-12],['h18','18 h ago',-18]].map(a=>[$('#w-t-'+a[0]),ringP(a[2]/24*6.2832,a[2]<-15?486:440),a[2]<-15?-6:-20,0]).concat([[$('#w-t-now'),ringP(-.02,214),-14,0],[$('#w-t-pools'),ringP(-.80,214),-8,4],[$('#w-core'),[0,18,10],0,0]])))}
};
{const B=BLK.r,P=App.pages.network;let w=0,wi=0,f=0,fi=0;B.forEach((b,i)=>{const d=i?b[0]-B[i-1][0]:0;if(d>w){w=d;wi=i}if(b[2]>f){f=b[2];fi=i}});P.w=w;P.wi=wi;P.wa=(angOf(BLK.t0+B[wi][0])+angOf(BLK.t0+B[wi-1][0]))/2;P.ft=f;P.fi=fi;P.fa=angOf(BLK.t0+B[fi][0])}
