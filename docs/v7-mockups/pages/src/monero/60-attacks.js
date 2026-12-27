/* Attacks : a vessel that was cracked ten times. Nine cracks are mended with gold, one is still open. */
const AT=[['4 Sep 2014','A forged block','Somebody makes a block that splits the chain in two. The flaw behind it came with the original CryptoNote code.','Fixed in days'],
['19 Feb 2017','Coins from nothing','A researcher finds a way to make coins that nobody would notice. The whole chain is searched, and nobody had used it.','Fixed in 3 days'],
['Apr 2017','Payments without cover','Two studies show that early payments, sent without decoys, can be followed. By then every payment has to carry some.','Closed since March 2016'],
['5 Sep 2018','One deposit, counted twice','A wallet fault lets a thief make an exchange believe that it received more than it did.','Fixed in 0.12.3.0'],
['25 Sep 2018','Coins that burn','Paid in a certain way, an exchange’s coins could become impossible to spend. The exchanges are warned first.','Fixed before it was told'],
['20 Sep 2021','Decoys badly chosen','A fault gives some payments away when coins are spent soon after they came.','Fixed in 0.17.2.3'],
['6 Dec 2021','Shared wallets','In a wallet with several owners, one of them could steal. Everybody is told to stop until the repair is out.','Fixed'],
['1 Sep 2023','A stolen purse','2,675.73 XMR vanish from the wallet that holds donations. The protocol was not touched, and the general fund pays.','Made good'],
['26 Aug 2025','A wallet that told too much','For seven years a wallet could tell a stranger’s node which payments were its own.','Fixed in 0.18.4.2'],
['14 Sep 2025','Eighteen blocks rewritten','A pool with enough computers replaces the last 18 blocks. A rule against it is still being worked out.','Still open']];
const VPR=[[0,.40],[.035,.43],[.09,.38],[.20,.62],[.34,.90],[.50,1.0],[.64,.93],[.76,.66],[.85,.42],[.91,.385],[.965,.45],[1,.53]],VR=v=>{v=clamp(v);let i=0;while(i<VPR.length-2&&VPR[i+1][0]<v)i++;const a=VPR[Math.max(0,i-1)],b=VPR[i],c=VPR[i+1],d=VPR[Math.min(VPR.length-1,i+2)],t=(v-b[0])/(c[0]-b[0]),m0=(c[1]-a[1])/(c[0]-a[0])*(c[0]-b[0]),m1=(d[1]-b[1])/(d[0]-b[0])*(c[0]-b[0]),t2=t*t,t3=t2*t;return((2*t3-3*t2+1)*b[1]+(t3-2*t2+t)*m0+(-2*t3+3*t2)*c[1]+(t3-t2)*m1)*172},VH=430,VY=-232,VP=(a,v,o=0)=>{const R=VR(v)+o;return[Math.cos(a)*R,VY+v*VH,Math.sin(a)*R]};
App.pages.attacks={hue:'#FFD06A',hue2:'#FFF0CC',cap:300000,still:9,sel:1,th:0,
 cam:Camera({yaw:.10,pitch:.10,d:1000,tx:-96,ty:-10,tz:0,fov:36}),
 glsl:`
vec3 spin(vec3 v){ float a=u_a[0]; return vec3(v.x*cos(a)-v.z*sin(a),v.y,v.x*sin(a)+v.z*cos(a)); }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.80+.40*sin(u_t*(.5+1.6*fract(seed*7.3))+seed*60.)*u_mo; int id=int(aux+.5);
  if(kind<.5){ vec3 n=spin(q); p=spin(p); float f=dot(n,normalize(u_eye-p)); float rim=pow(max(0.,1.-abs(f)),2.4); vec3 L=normalize(vec3(-.45,.75,.55)); float d=max(0.,dot(n,L)); vec3 H=normalize(L+normalize(u_eye-p)); float sp=pow(max(0.,dot(n,H)),46.); float v=smoothstep(-.10,.16,f); c*=(.14+.66*d+1.0*rim)*tw*mix(.04,1.,v); c+=vec3(1.,.98,.92)*sp*.9*v; }                                    // glaze
  else if(kind<2.5){ vec3 n=spin(q); p=spin(p); float f=dot(n,normalize(u_eye-p)); float v=smoothstep(-.12,.16,f); float on=u_a[4+id]; float run=.6+.5*sin(seed*38.-u_t*2.3); if(kind<1.5)c*=mix(.10,1.,v)*(.62+.55*run)*(1.+1.9*on); else { float fl=.55+.45*sin(u_t*7.+seed*30.)*sin(u_t*3.1); c*=mix(.10,1.,v)*(.7+.6*fl)*(1.+1.3*on); } size*=1.+.40*on; }                                     // the seams, gold or still open
  else if(kind<3.5){ vec3 tg=spin(p),n=spin(q); float f=fract(u_t*.085+seed)-aux*.028; float a=step(0.,f)*step(f,.56), b=step(.56,f); float g=clamp(f/.56,0.,1.); vec3 st=tg+n*560.+vec3(sin(seed*50.)*170.,cos(seed*31.)*150.+90.,sin(seed*77.)*120.); vec3 bo=tg+(reflect(normalize(tg-st),n)*300.)*(f-.56)*1.6-vec3(0.,190.,0.)*(f-.56)*(f-.56); p=mix(mix(st,tg,g*g),bo,b); float fr=smoothstep(-.1,.2,dot(n,normalize(u_eye-tg))); c*=(1.-aux)*mix(.35+.65*g,max(0.,1.-(f-.56)*5.),b)*mix(.25,1.,fr); size*=(1.-.6*aux); }    // what is thrown at it
  else if(kind<4.5){ vec3 tg=spin(p),n=spin(q); float f=fract(u_t*.085+seed)-.56; float a=aux*6.283; vec3 u=normalize(cross(n,vec3(.1,1.,.2))),w=cross(n,u); float g=clamp(f*9.,0.,1.); p=tg+(u*cos(a)+w*sin(a))*g*46.+n*g*14.; c*=step(0.,f)*(1.-g)*1.8*smoothstep(-.1,.2,dot(n,normalize(u_eye-tg))); }                                            // the flash where it lands
  else if(kind<5.5){ vec3 tg=spin(p); float f=fract(u_t*.13+seed); p=tg+vec3(sin(seed*60.)*9.*f,-f*f*190.,cos(seed*41.)*9.*f)+spin(q)*f*12.; c*=(1.-f)*tw; }                                                       // dust out of the open one
  else if(kind<6.5){ p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.045+seed*31.),sin(u_t*.055+seed*17.))*14.; c*=tw; }
  else { c*=.6+.55*tw; }
}`,
 build(G){const r=rng(108),nz=noise3(31);this.an=new Float32Array(64);
  /* a fine net of craquelure in the glaze */
  const CS=[];for(let i=0;i<230;i++){const v=r(),a=r()*6.283;CS.push(VP(a,v))}
  for(let i=0;i<92000;i++){let v=r();while(r()>VR(v)/174)v=r();const a=r()*6.283,p=VP(a,v),dr=(VR(Math.min(1,v+.01))-VR(Math.max(0,v-.01)))/(.02*VH)*1,n=[Math.cos(a),-dr,Math.sin(a)],l=Math.hypot(...n);let d1=1e9,d2=1e9;for(const s of CS){const d=(s[0]-p[0])**2+(s[1]-p[1])**2+(s[2]-p[2])**2;if(d<d1){d2=d1;d1=d}else if(d<d2)d2=d}const cr=Math.exp(-Math.pow((Math.sqrt(d2)-Math.sqrt(d1))/1.7,2));const band=(Math.abs(v-.215)<.006||Math.abs(v-.735)<.006||Math.abs(v-.75)<.004)?1.6:1;const c=mix3([.36,.70,.72],[.62,.84,.98],nz(p[0]*.012+3,p[1]*.012,p[2]*.012));G.pt(...p,mul(c,(.62+.35*r()+.9*cr)*band),1.45+.4*cr,0,r(),0,n[0]/l,n[1]/l,n[2]/l)}
  /* the inside of the neck */
  for(let i=0;i<4200;i++){const v=.90+.10*r(),a=r()*6.283,p=VP(a,v,-6);G.pt(...p,[.16,.28,.30],1.4,0,r(),0,-Math.cos(a),.2,-Math.sin(a))}
  this.S=[];AT.forEach((A,i)=>{const a0=i*.628+(i%2)*.10,v0=[.52,.40,.62,.33,.55,.44,.63,.36,.58,.47][i],open=i===9,rr=rng(300+i*7);this.S.push([a0,v0]);const br=4+(rr()*2|0);for(let b=0;b<br;b++){let a=a0,v=v0,th=b/br*6.283+rr()*.7;const L=46+rr()*84|0;const walk=(a,v,th,L,dp)=>{for(let k=0;k<L;k++){th+=(rr()-.5)*.62;if(rr()<.06)th+=(rr()-.5)*1.7;const R=VR(v);a+=Math.cos(th)*2.0/R;v+=Math.sin(th)*2.0/VH;if(v<.10||v>.84)break;const w=(1-k/L)*(dp?.8:1.5)+.35;for(let j=0;j<(dp?3:6);j++){const A2=a+(rr()-.5)*w*1.9/R,V2=v+(rr()-.5)*w*1.9/VH,p=VP(A2,V2,1.2);G.pt(...p,open?mul([1.9,.26,.16],.50+.3*rr()):mul([1.75,1.02,.24],.30+.26*rr()),1.35+rr()*.6,open?2:1,rr(),i,Math.cos(A2),0,Math.sin(A2))}if(k%5===0){const p=VP(a,v,2);G.pt(...p,open?[.16,.022,.014]:[.085,.050,.012],8*(1-k/L)+3,open?2:1,rr(),i,Math.cos(a),0,Math.sin(a))}if(!dp&&rr()<.030)walk(a,v,th+(rr()<.5?-1:1)*(.6+rr()*.6),L*.38|0,1)}};walk(a,v,th,L,0)}
   const p=VP(a0,v0,2),n=[Math.cos(a0),0,Math.sin(a0)];for(let j=0;j<60;j++){const q=VP(a0+(rr()-.5)*.05,v0+(rr()-.5)*.022,1.5);G.pt(...q,open?[1.3,.22,.14]:[1.2,.76,.22],1.6,open?2:1,rr(),i,...n)}
   for(let s=0;s<2;s++){const sd=rr();for(let j=0;j<34;j++)G.pt(...p,mul(open?[1.9,.4,.3]:[.95,1.15,1.6],1.0),3.4,3,sd,j/34,...n);for(let j=0;j<46;j++)G.pt(...p,[1.6,1.35,1.0],1.9,4,sd,j/46,...n)}
   if(open)for(let j=0;j<900;j++){const q=VP(a0+(rr()-.5)*.5,v0+(rr()-.5)*.20,2);G.pt(...q,[.62,.34,.30],1.4+rr(),5,rr(),0,...n)}});
  /* a stone plinth and a ring of light on it */
  for(let i=0;i<24000;i++){const a=r()*6.283,q=Math.sqrt(r()),top=r()<.55,R=top?250*q:250,y=VY-6-(top?0:r()*60);const L=top?Math.exp(-Math.pow((R-96)/120,2)):.35;G.pt(Math.cos(a)*R,y,Math.sin(a)*R,mul([.46,.42,.40],(.10+.32*L)*(.5+.7*nz(Math.cos(a)*R*.03,y*.05,Math.sin(a)*R*.03))),1.4,7,r(),0)}
  for(let i=0;i<4200;i++)G.pt((r()-.5)*1300,(r()-.5)*800,(r()-.5)*900,mul(mix3([1.0,.80,.45],[.5,.7,.9],r()),.05+.10*r()),1.4+r()*3.4,6,r(),0);
  for(let i=0;i<3400;i++)G.pt((r()-.5)*4200,(r()-.35)*2300,-1700-r()*600,mul(mix3([1,.92,.8],[.72,.85,1.15],r()),.10+1.0*Math.pow(r(),10)),1.5+r()*2,7,r(),0)
 },
 state(t){const A=this.an,k=window.__film?.07:MANUAL?1:.05;if(this.sel>=0){const tg=1.45-this.S[this.sel][0]+Math.sin(t*.25)*.12;let d=((tg-A[0]+Math.PI)%(6.2832)+6.2832)%6.2832-Math.PI;A[0]+=d*k}else A[0]=(this.lt===undefined?0:A[0]+Math.min(.1,Math.abs(t-this.lt))*.17);this.lt=t;for(let i=0;i<10;i++)A[4+i]+=((i===this.sel?1:0)-A[4+i])*(MANUAL&&!window.__film?1:.10);
  return{a:A,exp:1.10,ap:4,focus:880,fog:[2400,4600],bloom:1.08,cam:Object.assign({},this.cam,{yaw:.10+Math.sin(t*.06)*.07,pitch:.10+Math.sin(t*.05)*.02}),glow:[[.60,.46,2.2,2.0,[.024,.034,.040]],[.60,.86,1.6,3.6,[.050,.034,.016]],[.60,.10,3,3,[.018,.022,.030]]],bg:[.0100,.0095,.0125]}},
 pins:[{el:'#a-card',at:()=>{const A=App.pages.attacks,s=A.S[Math.max(0,A.sel)],p=VP(s[0],s[1],3),a=A.an[0];return[p[0]*Math.cos(a)-p[2]*Math.sin(a),p[1],p[0]*Math.sin(a)+p[2]*Math.cos(a)]},show:()=>App.pages.attacks.sel>=0}]
};
